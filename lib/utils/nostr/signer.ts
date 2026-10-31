import { verifyEvent, type EventTemplate, type NostrEvent } from './event.ts';
import { RemoteSigner, type BunkerSession } from './nip46.ts';

declare global {
  interface Window {
    nostr?: {
      getPublicKey(): Promise<string>;
      signEvent(t: EventTemplate): Promise<NostrEvent>;
    };
  }
}

export interface Signer {
  getPublicKey(): Promise<string>;
  signEvent(t: EventTemplate): Promise<NostrEvent>;
  close(): void;
}

type Saved = { type: 'extension'; user: string } | ({ type: 'connect' } & BunkerSession);

// The throwaway NIP-46 client key, never the admin's key. localStorage matches
// the 12-hour admin cookie (session.server.ts MAX_AGE) so another tab can sign.
// sessionStorage covers a browser that blocks localStorage.
const KEY = 'zapstore-admin-signer';
const MAX_AGE = 12 * 60 * 60;

export function extensionSigner(): Signer | null {
  const nostr = window.nostr;
  if (!nostr) return null;
  return {
    getPublicKey: () => nostr.getPublicKey(),
    signEvent: (t) => nostr.signEvent(t),
    close: () => {},
  };
}

export function connectSigner(remote: RemoteSigner): Signer {
  return {
    getPublicKey: () => remote.getPublicKey(),
    signEvent: (t) => remote.signEvent(t),
    close: () => remote.close(),
  };
}

export function rememberExtension(user: string): void {
  persist({ type: 'extension', user });
}

export function rememberConnect(session: BunkerSession): void {
  persist({ type: 'connect', ...session });
}

export function forgetSigner(): void {
  for (const store of stores()) {
    try {
      store.removeItem(KEY);
    } catch {
      // Already gone, or this store is blocked.
    }
  }
}

/** The signer paired at sign-in, or null when this browser has none or it expired. */
export async function restoreSigner(): Promise<{ signer: Signer; user: string } | null> {
  const saved = load();
  if (!saved) return null;
  if (saved.type === 'extension') {
    const signer = extensionSigner();
    return signer ? { signer, user: saved.user } : null;
  }
  if (saved.type === 'connect') {
    const remote = new RemoteSigner({ client: saved.client, remote: saved.remote, relays: saved.relays });
    await remote.open();
    return { signer: connectSigner(remote), user: saved.user };
  }
  return null;
}

/** Signs and checks the result is a valid event from the expected key. */
export async function signAs(signer: Signer, user: string, t: EventTemplate): Promise<NostrEvent> {
  const event = await signer.signEvent(t);
  if (!verifyEvent(event)) throw new Error('The signature is invalid');
  if (event.pubkey !== user) throw new Error('The signer used a different key than the one signed in');
  return event;
}

function stores(): Storage[] {
  const found: Storage[] = [];
  if (typeof localStorage !== 'undefined') found.push(localStorage);
  if (typeof sessionStorage !== 'undefined') found.push(sessionStorage);
  return found;
}

function persist(saved: Saved): void {
  const value = JSON.stringify({ ...saved, expires: Math.floor(Date.now() / 1000) + MAX_AGE });
  let wrote = false;
  for (const store of stores()) {
    try {
      store.setItem(KEY, value);
      wrote = true;
    } catch {
      // Private mode or blocked storage. The other store may still accept it.
    }
  }
  if (!wrote) throw new Error('This browser blocked saving the signer. Allow site data and sign in again.');
}

function load(): Saved | null {
  const now = Math.floor(Date.now() / 1000);
  for (const store of stores()) {
    let raw: string | null;
    try {
      raw = store.getItem(KEY);
    } catch {
      continue;
    }
    if (!raw) continue;
    const saved = decode(raw, now);
    if (saved) return saved;
    try {
      store.removeItem(KEY);
    } catch {
      // Expired or unreadable. Leave it if the store rejects the delete.
    }
  }
  return null;
}

function decode(raw: string, now: number): Saved | null {
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!body || typeof body !== 'object') return null;
  const rec = body as Record<string, unknown>;
  if (typeof rec.expires === 'number' && rec.expires <= now) return null;
  if (rec.type === 'extension' && typeof rec.user === 'string') return { type: 'extension', user: rec.user };
  if (
    rec.type === 'connect' &&
    typeof rec.client === 'string' &&
    typeof rec.remote === 'string' &&
    typeof rec.user === 'string' &&
    Array.isArray(rec.relays) &&
    rec.relays.every((relay) => typeof relay === 'string')
  ) {
    return { type: 'connect', client: rec.client, remote: rec.remote, relays: rec.relays, user: rec.user };
  }
  return null;
}
