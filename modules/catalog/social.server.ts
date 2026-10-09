import { appCoordinates, referencePubkey, type ProofCandidate } from '#modules/apps/coordinates.ts';
import { tagValue } from '#modules/apps/tags.ts';
import { parseEvent, type NostrEvent } from '#modules/catalog/event.server.ts';
import { profileEvent, proofEvents } from '#modules/catalog/read.server.ts';
import type { AppComment } from '#modules/apps/types.ts';

const CATALOG_RELAY = 'wss://relay.zapstore.dev';
const BUDGET_MS = 1500;

interface FlatComment {
  id: string;
  parent: string;
  author: string;
  text: string;
  version: string;
  date: number;
}

/** One-shot outbox read of comments and zaps. The catalog relay is always included. */
export async function loadSocial(ident: string, catalogKey: string, signer: string, cert: string): Promise<{
  zaps: number;
  comments: AppComment[];
  commentCount: number;
}> {
  const empty = { zaps: 0, comments: [] as AppComment[], commentCount: 0 };
  try {
    const second = secondPubkey(signer, cert, catalogKey);
    const coordinates = appCoordinates(catalogKey, ident, second ? [second] : []);
    const started = Date.now();
    const catalogRelay = process.env.CATALOG_RELAY?.trim() || CATALOG_RELAY;
    const first = await req(catalogRelay, [
      { kinds: [1111], '#A': coordinates, limit: 400 },
      { kinds: [9735], '#a': coordinates, limit: 400 },
      { kinds: [10002], authors: [signer].filter(Boolean), limit: 1 },
    ], remaining(started));
    const extra = readRelays(first.filter((event) => event.kind === 10002))
      .filter((relay) => relay !== catalogRelay);
    const rest = extra.length && remaining(started) > 200
      ? (await Promise.all(extra.map((relay) => req(relay, [
        { kinds: [1111], '#A': coordinates, limit: 400 },
        { kinds: [9735], '#a': coordinates, limit: 400 },
      ], remaining(started))))).flat()
      : [];
    const events = dedupe([...first, ...rest]);
    const comments = events.filter((event) => event.kind === 1111);
    const authors = [...new Set(comments.map((event) => event.pubkey.toLowerCase()))]
      .filter((pubkey) => !profileEvent(pubkey));
    const profiles = authors.length && remaining(started) > 100
      ? await req(catalogRelay, [{ kinds: [0], authors, limit: authors.length }], remaining(started))
      : [];
    const names = profileNames(profiles);
    const rows = comments.map((event) => comment(event, names)).filter((row) => row !== null);
    return {
      zaps: events.filter((event) => event.kind === 9735).length,
      comments: thread(rows),
      commentCount: rows.length,
    };
  } catch {
    return empty;
  }
}

function secondPubkey(signer: string, cert: string, catalogKey: string): string {
  const proofs = proofEvents(cert).flatMap((event): ProofCandidate[] => {
    if (!event.id || !event.pubkey) return [];
    return [{ id: event.id, pubkey: event.pubkey, createdAt: event.created_at, tags: event.tags }];
  });
  const owner = referencePubkey(proofs, Math.floor(Date.now() / 1000));
  if (owner) return owner;
  return signer.toLowerCase() === catalogKey ? '' : signer;
}

/** NIP-65 read relays: an `r` tag with no marker, or marker `read`. */
export function readRelays(events: NostrEvent[]): string[] {
  const relays = new Set<string>();
  for (const event of events) {
    for (const tag of event.tags) {
      if (tag[0] !== 'r') continue;
      const url = tag[1] ?? '';
      const marker = tag[2] ?? '';
      if (marker && marker !== 'read') continue;
      if (url.startsWith('wss://') || url.startsWith('ws://')) relays.add(url.replace(/\/$/, ''));
    }
  }
  return [...relays];
}

function profileNames(events: NostrEvent[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const event of events) {
    const pubkey = event.pubkey.toLowerCase();
    if (!pubkey || names.has(pubkey)) continue;
    names.set(pubkey, profileName(event.content));
  }
  return names;
}

function profileName(content: string): string {
  try {
    const parsed: unknown = JSON.parse(content);
    if (!parsed || typeof parsed !== 'object') return '';
    const field = (key: string) => {
      const value = Reflect.get(parsed, key);
      return typeof value === 'string' ? value.trim() : '';
    };
    return field('display_name') || field('name');
  } catch {
    return '';
  }
}

function authorName(pubkey: string, fetched: Map<string, string>): string {
  const key = pubkey.toLowerCase();
  const stored = profileEvent(key);
  if (stored) {
    const name = profileName(stored.content);
    if (name) return name;
  }
  return fetched.get(key) || 'Anonymous';
}

function comment(event: NostrEvent, names: Map<string, string>): FlatComment | null {
  const id = event.id.toLowerCase();
  const content = event.content.replace(/\s+/g, ' ').trim();
  if (!id || !content) return null;
  const parent = tagValue(event.tags, 'e').toLowerCase();
  return {
    id,
    parent: /^[a-f0-9]{64}$/.test(parent) ? parent : '',
    author: authorName(event.pubkey, names),
    text: content.length > 280 ? `${content.slice(0, 277).trimEnd()}…` : content,
    version: tagValue(event.tags, 'v'),
    date: event.created_at,
  };
}

function thread(rows: FlatComment[]): AppComment[] {
  const byId = new Map(rows.map((row) => [row.id, { ...row, replies: [] as AppComment[] }]));
  const roots: AppComment[] = [];
  for (const node of byId.values()) {
    const parent = node.parent ? byId.get(node.parent) : undefined;
    if (parent && !wouldCycle(node.id, parent.id, byId)) parent.replies.push(node);
    else roots.push(node);
  }
  for (const node of byId.values()) node.replies.sort((a, b) => a.date - b.date);
  roots.sort((a, b) => b.date - a.date);
  return roots;
}

function wouldCycle(id: string, parentId: string, byId: Map<string, FlatComment>): boolean {
  const seen = new Set<string>();
  let current = parentId;
  while (current && !seen.has(current)) {
    if (current === id) return true;
    seen.add(current);
    current = byId.get(current)?.parent ?? '';
  }
  return false;
}

function dedupe(events: NostrEvent[]): NostrEvent[] {
  const seen = new Set<string>();
  return events.filter((event) => {
    if (!event.id || seen.has(event.id)) return false;
    seen.add(event.id);
    return true;
  });
}

function remaining(started: number): number {
  return Math.max(0, BUDGET_MS - (Date.now() - started));
}

function req(relay: string, filters: object[], timeoutMs: number): Promise<NostrEvent[]> {
  if (timeoutMs <= 0) return Promise.resolve([]);
  return new Promise((resolve) => {
    const events: NostrEvent[] = [];
    let settled = false;
    let socket: WebSocket | undefined;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { socket?.close(); } catch { /* already closed */ }
      resolve(events);
    };
    const timer = setTimeout(finish, timeoutMs);
    try {
      socket = new WebSocket(relay);
    } catch {
      finish();
      return;
    }
    socket.addEventListener('open', () => {
      socket?.send(JSON.stringify(['REQ', 'social', ...filters]));
    });
    socket.addEventListener('message', (message) => {
      const data = typeof message.data === 'string'
        ? message.data
        : message.data instanceof Uint8Array
          ? Buffer.from(message.data).toString('utf8')
          : '';
      let parsed: unknown;
      try {
        parsed = JSON.parse(data);
      } catch {
        return;
      }
      if (!Array.isArray(parsed)) return;
      if (parsed[0] === 'EVENT') {
        const event = trustedEvent(parsed[2]);
        if (event) events.push(event);
      }
      if (parsed[0] === 'EOSE') finish();
    });
    socket.addEventListener('error', finish);
    socket.addEventListener('close', finish);
  });
}

function trustedEvent(value: unknown): NostrEvent | null {
  if (!value || typeof value !== 'object') return null;
  try {
    return parseEvent(JSON.stringify(value));
  } catch {
    return null;
  }
}
