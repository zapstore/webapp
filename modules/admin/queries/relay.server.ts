import { artifactsDB, int, relayDB, rows, text } from '#db/relay.server.ts';

export const KIND = { profile: 0, asset: 3063, release: 30063, proof: 30509, app: 32267 } as const;

export type Tags = string[][];

export interface StoredEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: Tags;
  content: string;
  sig: string;
}

export interface ListingHead {
  eventId: string;
  id: string;
  name: string;
  pubkey: string;
  content: string;
  tags: Tags;
  at: number;
}

export interface C1Slot {
  owner: string;
  delegate: string;
}

export function tagOf(tags: Tags, key: string): string {
  return tags.find((t) => t[0] === key && t.length > 1)?.[1] ?? '';
}

export function tagsOf(tags: Tags, key: string): string[] {
  return tags.filter((t) => t[0] === key && t.length > 1).map((t) => t[1]!);
}

function parseTags(raw: string): Tags {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((t) => Array.isArray(t) && t.every((p) => typeof p === 'string')) : [];
  } catch {
    return [];
  }
}

function toEvent(row: Record<string, unknown>): StoredEvent {
  return {
    id: text(row, 'id'),
    pubkey: text(row, 'pubkey').toLowerCase(),
    created_at: int(row, 'created_at'),
    kind: int(row, 'kind'),
    tags: parseTags(text(row, 'tags')),
    content: text(row, 'content'),
    sig: text(row, 'sig'),
  };
}

// events.tags is JSONB; json() turns it back into text.
export function eventsOfKind(kind: number, where = '', ...params: (string | number)[]): StoredEvent[] {
  const db = relayDB();
  if (!db) return [];
  return rows(db, `SELECT id, pubkey, created_at, kind, json(tags) AS tags, content, sig FROM events WHERE kind = ? ${where}`, kind, ...params).map(toEvent);
}

/** Events of a kind carrying tag key=value, through the relay's tag index. */
export function eventsByTag(kind: number, key: string, value: string, limit = 200): StoredEvent[] {
  const db = relayDB();
  if (!db) return [];
  return rows(
    db,
    `SELECT e.id, e.pubkey, e.created_at, e.kind, json(e.tags) AS tags, e.content, e.sig FROM events e JOIN tags t ON t.event_id = e.id
     WHERE e.kind = ? AND t.key = ? AND t.value = ? ORDER BY e.created_at DESC LIMIT ?`,
    kind, key, value, limit,
  ).map(toEvent);
}

export function eventsByIds(ids: string[]): StoredEvent[] {
  const db = relayDB();
  if (!db || ids.length === 0) return [];
  const out: StoredEvent[] = [];
  for (let i = 0; i < ids.length; i += 500) {
    const chunk = ids.slice(i, i + 500);
    out.push(...rows(db, `SELECT id, pubkey, created_at, kind, json(tags) AS tags, content, sig FROM events WHERE id IN (${chunk.map(() => '?').join(',')})`, ...chunk).map(toEvent));
  }
  return out;
}

function headOf(ev: StoredEvent): ListingHead | null {
  const id = tagOf(ev.tags, 'd');
  if (!id) return null;
  return { eventId: ev.id, id, name: tagOf(ev.tags, 'name'), pubkey: ev.pubkey, content: ev.content, tags: ev.tags, at: ev.created_at };
}

/** The newest listing per app id. */
export function listings(): Map<string, ListingHead> {
  const best = new Map<string, ListingHead>();
  for (const ev of eventsOfKind(KIND.app)) {
    const head = headOf(ev);
    if (!head) continue;
    const cur = best.get(head.id);
    if (!cur || head.at > cur.at) best.set(head.id, head);
  }
  return best;
}

/** The newest listing for one app, and how many publishers list it. */
export function listing(id: string): { head: ListingHead; count: number } | null {
  const evs = eventsByTag(KIND.app, 'd', id, 20);
  let head: ListingHead | null = null;
  for (const ev of evs) {
    const h = headOf(ev);
    if (h && (!head || h.at > head.at)) head = h;
  }
  return head ? { head, count: evs.length } : null;
}

/** Apps the enricher has artifacts for, or null when artifacts.db is missing. */
export function enrichedIds(): Set<string> | null {
  const db = artifactsDB();
  if (!db) return null;
  return new Set(rows(db, 'SELECT id FROM app').map((r) => text(r, 'id')));
}

export type EnrichQuality = 'ok' | 'degraded' | 'failed';

export interface AppQuality {
  /** False when this artifacts.db was written before quality was stored. */
  recorded: boolean;
  /** False when this artifacts.db was written before run durations were stored. */
  timed: boolean;
  byId: Map<string, { quality: EnrichQuality; note: string; took: number }>;
}

function hasColumn(db: NonNullable<ReturnType<typeof artifactsDB>>, column: string): boolean {
  return rows(db, `SELECT 1 AS ok FROM pragma_table_info('app') WHERE name = ?`, column).length > 0;
}

/** How the last enrich finished and how long it took, or null when artifacts.db is missing. */
export function appQuality(): AppQuality | null {
  const db = artifactsDB();
  if (!db) return null;
  const byId = new Map<string, { quality: EnrichQuality; note: string; took: number }>();
  if (!hasColumn(db, 'quality')) return { recorded: false, timed: false, byId };
  const timed = hasColumn(db, 'took_ms');
  const took = timed ? 'took_ms' : '0 AS took_ms';
  for (const r of rows(db, `SELECT id, quality, quality_note, ${took} FROM app WHERE quality IN ('ok', 'degraded', 'failed')`)) {
    const quality = text(r, 'quality');
    if (quality !== 'ok' && quality !== 'degraded' && quality !== 'failed') continue;
    byId.set(text(r, 'id'), { quality, note: text(r, 'quality_note'), took: int(r, 'took_ms') });
  }
  return { recorded: true, timed, byId };
}

export function proofActive(ev: StoredEvent, at: number): boolean {
  if (ev.tags.some((t) => t[0] === 'revoked')) return false;
  const expiry = Number(tagOf(ev.tags, 'expiry'));
  return Number.isInteger(expiry) && expiry > at;
}

function newerProof(next: StoredEvent, cur: StoredEvent): boolean {
  if (next.created_at !== cur.created_at) return next.created_at > cur.created_at;
  return next.id < cur.id;
}

/** The current active proof per certificate: newest event per pubkey, then the newest one still active. */
export function c1Slots(proofs: StoredEvent[], at: number): Map<string, C1Slot> {
  const byCert = new Map<string, Map<string, StoredEvent>>();
  for (const ev of proofs) {
    const cert = tagOf(ev.tags, 'd').toLowerCase();
    if (!cert) continue;
    const per = byCert.get(cert) ?? new Map<string, StoredEvent>();
    byCert.set(cert, per);
    const prev = per.get(ev.pubkey);
    if (!prev || newerProof(ev, prev)) per.set(ev.pubkey, ev);
  }
  const out = new Map<string, C1Slot>();
  for (const [cert, current] of byCert) {
    let best: StoredEvent | null = null;
    for (const ev of current.values()) {
      if (proofActive(ev, at) && (!best || newerProof(ev, best))) best = ev;
    }
    if (best) out.set(cert, { owner: best.pubkey, delegate: tagOf(best.tags, 'delegation').toLowerCase() });
  }
  return out;
}

/** The newest apk_certificate_hash each listing's publisher signed for that app. */
export function listingCerts(listed: Map<string, ListingHead>): Map<string, string> {
  const best = new Map<string, { at: number; cert: string }>();
  for (const ev of eventsOfKind(KIND.asset)) {
    const id = tagOf(ev.tags, 'i');
    const hash = tagOf(ev.tags, 'apk_certificate_hash');
    const head = listed.get(id);
    if (!head || !hash || head.pubkey !== ev.pubkey) continue;
    const cur = best.get(id);
    if (cur && ev.created_at <= cur.at) continue;
    best.set(id, { at: ev.created_at, cert: hash.toLowerCase() });
  }
  return new Map([...best].map(([id, v]) => [id, v.cert]));
}

/** Listed apps whose signing certificate has an active proof for the listing publisher, as owner or delegate. */
export function c1ActiveApps(listed: Map<string, ListingHead>, at = Math.floor(Date.now() / 1000)): Set<string> {
  if (listed.size === 0) return new Set();
  const certs = listingCerts(listed);
  const slots = c1Slots(eventsOfKind(KIND.proof), at);
  const out = new Set<string>();
  for (const [id, head] of listed) {
    const slot = slots.get(certs.get(id) ?? '');
    if (slot && (head.pubkey === slot.owner || (slot.delegate && head.pubkey === slot.delegate))) out.add(id);
  }
  return out;
}

export interface Profile {
  name: string;
  nip05: string;
  website: string;
  picture: string;
}

function profileFrom(content: string): Profile {
  try {
    const meta = JSON.parse(content);
    const str = (k: string) => (typeof meta?.[k] === 'string' ? meta[k].trim() : '');
    return { name: str('display_name') || str('name'), nip05: str('nip05'), website: str('website'), picture: str('picture') };
  } catch {
    return { name: '', nip05: '', website: '', picture: '' };
  }
}

export function profile(pubkey: string): Profile | null {
  const evs = eventsOfKind(KIND.profile, 'AND pubkey = ? ORDER BY created_at DESC LIMIT 1', pubkey);
  return evs[0] ? profileFrom(evs[0].content) : null;
}

export function profileNames(pubkeys: Iterable<string>): Map<string, string> {
  const want = new Set(pubkeys);
  const at = new Map<string, number>();
  const names = new Map<string, string>();
  if (want.size === 0) return names;
  for (const ev of eventsOfKind(KIND.profile)) {
    if (!want.has(ev.pubkey) || ev.created_at <= (at.get(ev.pubkey) ?? -1)) continue;
    at.set(ev.pubkey, ev.created_at);
    names.set(ev.pubkey, profileFrom(ev.content).name);
  }
  return names;
}

export interface BanRow {
  kind: string;
  id: string;
  reason: string;
  created: number;
}

export function blacklist(): BanRow[] {
  const db = relayDB();
  if (!db) return [];
  return rows(db, 'SELECT kind, id, reason, created_at FROM blacklist ORDER BY created_at DESC').map((r) => ({
    kind: text(r, 'kind'), id: text(r, 'id'), reason: text(r, 'reason'), created: int(r, 'created_at'),
  }));
}

export function bannedHashes(): { hash: string; reason: string }[] {
  const db = relayDB();
  if (!db) return [];
  return rows(db, 'SELECT hash, reason FROM banned_hashes ORDER BY hash').map((r) => ({ hash: text(r, 'hash'), reason: text(r, 'reason') }));
}

export function whitelist(): { id: string; created: number }[] {
  const db = relayDB();
  if (!db) return [];
  return rows(db, "SELECT id, created_at FROM whitelist WHERE kind = 'nostr' ORDER BY created_at DESC").map((r) => ({ id: text(r, 'id'), created: int(r, 'created_at') }));
}

export function banReason(kind: string, id: string): string | null {
  const db = relayDB();
  if (!db) return null;
  const r = rows(db, 'SELECT reason FROM blacklist WHERE kind = ? AND lower(id) = lower(?)', kind, id)[0];
  return r ? text(r, 'reason') : null;
}

export function hashBanReason(hash: string): string | null {
  const db = relayDB();
  if (!db) return null;
  const r = rows(db, 'SELECT reason FROM banned_hashes WHERE hash = ?', hash.toLowerCase())[0];
  return r ? text(r, 'reason') : null;
}
