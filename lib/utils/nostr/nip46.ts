import { bytesToHex, hexToBytes, randomBytes } from '../../vendor/noble.browser.js';
import { finalizeEvent, publicKeyOf, randomSecret, verifyEvent, type EventTemplate, type NostrEvent } from './event.ts';
import { conversationKey, decrypt, encrypt } from './nip44.ts';

// NIP-46 client: the browser holds a throwaway key and asks the remote signer
// (Amber, a bunker) to sign. Nothing here ever sees the user's secret key.

export const CONNECT_RELAYS = ['wss://relay.nsec.app', 'wss://relay.primal.net'];
const KIND = 24133;
const HEX64 = /^[0-9a-f]{64}$/;

export interface BunkerSession {
  client: string;
  remote: string;
  relays: string[];
  user: string;
}

export interface BunkerURL {
  remote: string;
  relays: string[];
  secret: string;
}

interface Pending {
  resolve: (result: string) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

interface Reply {
  id?: unknown;
  result?: unknown;
  error?: unknown;
}

export function parseBunkerURL(input: string): BunkerURL | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'bunker:') return null;
  const remote = (url.hostname || url.pathname.replace(/^\/+/, '')).toLowerCase();
  const relays = url.searchParams.getAll('relay').filter((r) => r.startsWith('wss://') || r.startsWith('ws://'));
  if (!HEX64.test(remote) || relays.length === 0) return null;
  return { remote, relays, secret: url.searchParams.get('secret') ?? '' };
}

export class RemoteSigner {
  readonly clientPubkey: string;
  remote: string;
  readonly relays: string[];
  private secret: Uint8Array;
  private sockets: WebSocket[] = [];
  private pending = new Map<string, Pending>();
  private seen = new Set<string>();
  private connectSecret = '';
  private connected: ((remote: string) => void) | null = null;

  constructor(opts: { client?: string; remote?: string; relays: string[] }) {
    this.secret = opts.client ? hexToBytes(opts.client) : randomSecret();
    this.clientPubkey = publicKeyOf(this.secret);
    this.remote = opts.remote ?? '';
    this.relays = opts.relays;
  }

  /** The QR or deep link a signer app scans to pair with this tab. */
  connectURI(secret: string, origin: string): string {
    const query = new URLSearchParams();
    for (const relay of this.relays) query.append('relay', relay);
    query.set('secret', secret);
    query.set('name', 'Zapstore admin');
    query.set('url', origin);
    query.set('perms', 'get_public_key,sign_event:27235');
    return `nostrconnect://${this.clientPubkey}?${query.toString()}`;
  }

  /** Opens every relay; resolves once one is listening. */
  open(): Promise<void> {
    return new Promise((resolve, reject) => {
      let failed = 0;
      let done = false;
      const since = Math.floor(Date.now() / 1000) - 30;
      for (const relay of this.relays) {
        let ws: WebSocket;
        try {
          ws = new WebSocket(relay);
        } catch {
          failed++;
          continue;
        }
        this.sockets.push(ws);
        ws.addEventListener('open', () => {
          ws.send(JSON.stringify(['REQ', 'zs', { kinds: [KIND], '#p': [this.clientPubkey], since }]));
          if (!done) {
            done = true;
            resolve();
          }
        });
        ws.addEventListener('message', (msg) => this.receive(String(msg.data)));
        const giveUp = () => {
          failed++;
          if (!done && failed >= this.relays.length) {
            done = true;
            reject(new Error('Could not reach the signer relays'));
          }
          this.failPending('The bunker connection closed');
        };
        ws.addEventListener('error', giveUp);
        ws.addEventListener('close', () => this.failPending('The bunker connection closed'));
      }
      if (failed >= this.relays.length && !done) reject(new Error('Could not reach the signer relays'));
    });
  }

  /** Waits for a signer to answer the connect link with this secret. */
  waitForConnect(secret: string, signal: AbortSignal): Promise<string> {
    this.connectSecret = secret;
    return new Promise((resolve, reject) => {
      this.connected = (remote) => {
        this.connected = null;
        resolve(remote);
      };
      signal.addEventListener('abort', () => {
        this.connected = null;
        reject(new Error('cancelled'));
      });
    });
  }

  async connectBunker(secret: string): Promise<void> {
    const result = await this.request('connect', [this.remote, secret]);
    if (result !== 'ack' && result !== secret) throw new Error('The signer refused to connect');
  }

  async getPublicKey(): Promise<string> {
    const key = (await this.request('get_public_key', [])).toLowerCase();
    if (!HEX64.test(key)) throw new Error('The signer sent an invalid public key');
    return key;
  }

  async signEvent(t: EventTemplate): Promise<NostrEvent> {
    const raw = await this.request('sign_event', [JSON.stringify(t)]);
    let event: NostrEvent;
    try {
      event = JSON.parse(raw);
    } catch {
      throw new Error('The signer sent an invalid event');
    }
    if (!verifyEvent(event)) throw new Error('The signer sent an invalid signature');
    return event;
  }

  request(method: string, params: string[], timeout = 120_000): Promise<string> {
    if (!this.remote) return Promise.reject(new Error('Not paired with a signer'));
    const id = bytesToHex(randomBytes(8));
    const content = encrypt(JSON.stringify({ id, method, params }), conversationKey(this.secret, this.remote));
    const event = finalizeEvent(
      { kind: KIND, created_at: Math.floor(Date.now() / 1000), tags: [['p', this.remote]], content },
      this.secret,
    );
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('The signer did not answer'));
      }, timeout);
      this.pending.set(id, { resolve, reject, timer });
      const frame = JSON.stringify(['EVENT', event]);
      let sent = false;
      for (const ws of this.sockets) {
        if (ws.readyState !== WebSocket.OPEN) continue;
        ws.send(frame);
        sent = true;
      }
      if (!sent) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(new Error('No signer relay is connected'));
      }
    });
  }

  session(user: string): BunkerSession {
    return { client: bytesToHex(this.secret), remote: this.remote, relays: this.relays, user };
  }

  private failPending(message: string): void {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(new Error(message));
    }
    this.pending.clear();
  }

  close(): void {
    for (const ws of this.sockets) ws.close();
    this.sockets = [];
    this.failPending('closed');
  }

  private receive(data: string): void {
    let frame: unknown;
    try {
      frame = JSON.parse(data);
    } catch {
      return;
    }
    if (!Array.isArray(frame) || frame[0] !== 'EVENT') return;
    const event = frame[2] as NostrEvent;
    if (!event || event.kind !== KIND || this.seen.has(event.id)) return;
    this.seen.add(event.id);
    if (this.remote && !this.connected && event.pubkey !== this.remote) return;
    if (!verifyEvent(event)) return;
    let reply: Reply;
    try {
      reply = JSON.parse(decrypt(event.content, conversationKey(this.secret, event.pubkey)));
    } catch {
      return;
    }
    if (this.connected && this.connectSecret && reply.result === this.connectSecret) {
      this.remote = event.pubkey;
      this.connected(event.pubkey);
      return;
    }
    if (event.pubkey !== this.remote || typeof reply.id !== 'string') return;
    const pending = this.pending.get(reply.id);
    if (!pending) return;
    if (reply.result === 'auth_url' && typeof reply.error === 'string') {
      window.open(reply.error, '_blank', 'noopener');
      return;
    }
    clearTimeout(pending.timer);
    this.pending.delete(reply.id);
    if (typeof reply.error === 'string' && reply.error) pending.reject(new Error(reply.error));
    else pending.resolve(typeof reply.result === 'string' ? reply.result : '');
  }
}
