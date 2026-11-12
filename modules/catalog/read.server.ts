import { getRequest } from '@webjsdev/server';
import type { DatabaseSync } from 'node:sqlite';
import { artifactsDB, int, relayDB, rows, text } from '#db/relay.server.ts';
import { catalogPubkey } from '#modules/apps/catalog.server.ts';
import { cdnClass, iconClass } from '#modules/apps/cdn.server.ts';
import { httpsOnly, tagValue, tagValues } from '#modules/apps/tags.ts';
import type { NostrEvent } from '#modules/catalog/event.server.ts';

const HEX64 = /^[0-9a-f]{64}$/;

export interface CatalogApp {
  appId: string;
  pubkey: string;
  name: string;
  summary: string;
  content: string;
  about: string;
  security: string;
  icon: Uint8Array | null;
  iconUrl: string;
  images: string[];
  repository: string;
  website: string;
  license: string;
  tags: string[];
  arches: string[];
  version: string;
  versionCode: number;
  releaseDate: number;
  releaseNotes: string;
  size: number;
  assetUrl: string;
  filename: string;
  sha256: string;
  certificate: string;
  certificateCount: number;
  minPlatform: string;
  sources: string[];
}

/** One kind 32267 event: which app, and where it sits in the relay's order. */
export interface ListingRef {
  appId: string;
  createdAt: number;
  id: string;
}

export interface RefFilter {
  authors?: string[];
  '#t'?: string[];
  until?: number;
  /** Only listings after this one in the newest-first order. */
  after?: { createdAt: number; id: string };
  /** Only listings before this one, nearest first, so a page can be read backwards. */
  before?: { createdAt: number; id: string };
  limit: number;
}

/**
 * Kind 32267 events matching an ordinary filter, newest first, then lowest
 * id. These are raw events, not the selection: pass the ids to
 * `listingsById` to drop apps the catalog does not show.
 */
export async function listingRefs(filter: RefFilter): Promise<ListingRef[]> {
  const where = ['e.kind = 32267'];
  const params: (string | number)[] = [];
  if (filter.authors?.length) {
    where.push(`e.pubkey IN (${marks(filter.authors)})`);
    params.push(...filter.authors);
  }
  if (filter['#t']?.length) {
    // Tags are lowercase everywhere we show them, and a listing may have written one in capitals.
    where.push(`e.id IN (SELECT event_id FROM tags WHERE key = 't' AND lower(value) IN (${marks(filter['#t'])}))`);
    params.push(...filter['#t'].map((tag) => tag.toLowerCase()));
  }
  if (filter.until !== undefined) {
    where.push('e.created_at <= ?');
    params.push(filter.until);
  }
  if (filter.after) {
    where.push('(e.created_at < ? OR (e.created_at = ? AND e.id > ?))');
    params.push(filter.after.createdAt, filter.after.createdAt, filter.after.id);
  }
  if (filter.before) {
    where.push('(e.created_at > ? OR (e.created_at = ? AND e.id < ?))');
    params.push(filter.before.createdAt, filter.before.createdAt, filter.before.id);
  }
  const db = relayDB();
  if (!db) return [];
  const order = filter.before ? 'e.created_at ASC, e.id DESC' : 'e.created_at DESC, e.id ASC';
  return rows(db, `
    SELECT e.id, e.created_at, d.value AS app_id FROM events e
    JOIN tags d ON d.event_id = e.id AND d.key = 'd'
    WHERE ${where.join(' AND ')}
    ORDER BY ${order} LIMIT ?`, ...params, filter.limit)
    .map((row) => ({ appId: text(row, 'app_id'), createdAt: int(row, 'created_at'), id: text(row, 'id') }));
}

/**
 * Kind 30267 stacks that list at least one app, newest first then lowest id. `author` narrows to
 * one key, `exclude` leaves those keys out; `after` is the cursor, the last stack of the page before.
 */
export async function stackEvents(filter: { author?: string; exclude?: string | string[]; after?: { createdAt: number; id: string }; limit: number }): Promise<NostrEvent[]> {
  const where = [`e.kind = 30267`, `EXISTS (SELECT 1 FROM json_each(e.tags) WHERE json_extract(value, '$[0]') = 'a')`];
  const params: (string | number)[] = [];
  if (filter.author) {
    where.push('e.pubkey = ?');
    params.push(filter.author.toLowerCase());
  }
  const excluded = [...new Set((Array.isArray(filter.exclude) ? filter.exclude : filter.exclude ? [filter.exclude] : []).map((key) => key.toLowerCase()))];
  if (excluded.length) {
    where.push(`e.pubkey NOT IN (${marks(excluded)})`);
    params.push(...excluded);
  }
  if (filter.after) {
    where.push('(e.created_at < ? OR (e.created_at = ? AND e.id > ?))');
    params.push(filter.after.createdAt, filter.after.createdAt, filter.after.id);
  }
  return events(relayDB(), `SELECT e.* FROM events e WHERE ${where.join(' AND ')} ORDER BY e.created_at DESC, e.id ASC LIMIT ?`, ...params, filter.limit);
}

/**
 * Public kind 30267 stacks (they list apps in `a` tags; a private stack has none) whose `name`, `d` or `description`
 * tags hold every one of these words as text, newest first. The `d` is read too since a stack with no name is shown
 * by it. This is a superset of whole-word matches; the caller narrows to the words themselves.
 */
export async function stackEventsMatching(words: string[], limit: number): Promise<NostrEvent[]> {
  if (words.length === 0) return [];
  const has = `EXISTS (SELECT 1 FROM json_each(e.tags)
        WHERE json_extract(value, '$[0]') IN ('name', 'd', 'description') AND lower(json_extract(value, '$[1]')) LIKE ? ESCAPE '\\')`;
  return events(relayDB(), `
    SELECT e.* FROM events e
    WHERE e.kind = 30267
      AND EXISTS (SELECT 1 FROM json_each(e.tags) WHERE json_extract(value, '$[0]') = 'a')
      AND ${words.map(() => has).join(' AND ')}
    ORDER BY e.created_at DESC, e.id ASC LIMIT ?`, ...words.map((word) => `%${word.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`), limit);
}

/** Kind 30267 stacks that list any of these `32267:<pubkey>:<id>` coordinates, newest first then lowest id. */
export async function stackEventsOf(coordinates: string[], limit: number): Promise<NostrEvent[]> {
  const list = [...new Set(coordinates)];
  if (list.length === 0) return [];
  return events(relayDB(), `
    SELECT e.* FROM events e
    WHERE e.kind = 30267
      AND e.id IN (SELECT event_id FROM tags WHERE key = 'a' AND value IN (${marks(list)}))
    ORDER BY e.created_at DESC, e.id ASC LIMIT ?`, ...list, limit);
}

/** One stack by its author and `d` tag. */
export async function stackEvent(pubkey: string, identifier: string): Promise<NostrEvent | null> {
  return events(relayDB(), `
    SELECT e.* FROM events e JOIN tags d ON d.event_id = e.id AND d.key = 'd'
    WHERE e.kind = 30267 AND e.pubkey = ? AND d.value = ?
    ORDER BY e.created_at DESC LIMIT 1`, pubkey.toLowerCase(), identifier)[0] ?? null;
}

/** Which of these app ids the catalog shows: a visible listing with a main release. A cheaper test than `listingsById`. */
export async function listedAppIds(appIds: string[]): Promise<Set<string>> {
  const ids = [...new Set(appIds)];
  const db = relayDB();
  if (!db || ids.length === 0) return new Set();
  return new Set(rows(db, `
    SELECT DISTINCT d.value AS app_id FROM events e JOIN tags d ON d.event_id = e.id AND d.key = 'd'
    WHERE e.kind = 32267 AND d.value IN (${marks(ids)})
      AND EXISTS (SELECT 1 FROM tags i JOIN events r ON r.id = i.event_id AND r.kind = 30063
        WHERE i.key = 'i' AND i.value = d.value)`, ...ids).map((row) => text(row, 'app_id')));
}

/** The newest comments on an app (kind 1111 with an `A` tag naming a kind 32267), newest first. */
export async function recentComments(limit: number): Promise<NostrEvent[]> {
  return events(relayDB(), `
    SELECT e.* FROM events e
    WHERE e.kind = 1111
      AND EXISTS (SELECT 1 FROM tags a WHERE a.event_id = e.id AND a.key = 'A' AND a.value LIKE '32267:%')
    ORDER BY e.created_at DESC, e.id ASC LIMIT ?`, limit);
}

/** How many comments on apps and how many stacks the relay holds. 0 for both without relay.db. */
export async function socialCounts(): Promise<{ comments: number; stacks: number }> {
  const db = relayDB();
  if (!db) return { comments: 0, stacks: 0 };
  const count = (sql: string) => int(rows(db, sql)[0] ?? {}, 'n');
  return {
    comments: count(`SELECT COUNT(*) AS n FROM events e WHERE e.kind = 1111
      AND EXISTS (SELECT 1 FROM tags a WHERE a.event_id = e.id AND a.key = 'A' AND a.value LIKE '32267:%')`),
    stacks: count(`SELECT COUNT(*) AS n FROM events e WHERE e.kind = 30267
      AND EXISTS (SELECT 1 FROM tags a WHERE a.event_id = e.id AND a.key = 'a')`),
  };
}

/** The newest zap receipts (kind 9735), newest first. */
export async function recentZaps(limit: number): Promise<NostrEvent[]> {
  return events(relayDB(), `SELECT e.* FROM events e WHERE e.kind = 9735 ORDER BY e.created_at DESC, e.id ASC LIMIT ?`, limit);
}

/** The app ids of kind 3063 assets signed with one of these certificates. */
export async function appIdsByCertificate(certs: string[]): Promise<string[]> {
  const hashes = hex64(certs);
  if (hashes.length === 0) return [];
  const db = relayDB();
  if (!db) return [];
  return rows(db, `
    SELECT DISTINCT i.value AS app_id FROM tags c
    JOIN events e ON e.id = c.event_id AND e.kind = 3063
    JOIN tags i ON i.event_id = e.id AND i.key = 'i'
    WHERE c.key = 'apk_certificate_hash' AND c.value IN (${marks(hashes)})`, ...hashes)
    .map((row) => text(row, 'app_id'));
}

/** One app as the relay selects it, or null when the catalog does not show it. */
export async function listing(appId: string): Promise<CatalogApp | null> {
  return (await listingsById([appId]))[0] ?? null;
}

/**
 * The apps for these ids, in the order given: for each app id, the release
 * with the greatest main-channel version_code, then the newer release, among
 * every pubkey that signed one, with the kind 32267 it belongs to (see
 * `joins`). A release whose certificate is not the one the catalog key's
 * release names, or an ancestor of it, is left out unless the catalog key
 * signed it. An id the catalog does not show is left out.
 */
export async function listingsById(appIds: string[]): Promise<CatalogApp[]> {
  const ids = [...new Set(appIds)];
  if (ids.length === 0) return [];
  const db = relayDB();
  const apps = events(db, `
    SELECT e.* FROM events e JOIN tags d ON d.event_id = e.id AND d.key = 'd'
    WHERE e.kind = 32267 AND d.value IN (${marks(ids)})`, ...ids);
  if (apps.length === 0) return [];
  const releases = events(db, `
    SELECT e.* FROM events e JOIN tags i ON i.event_id = e.id AND i.key = 'i'
    WHERE e.kind = 30063 AND i.value IN (${marks(ids)})
      AND EXISTS (SELECT 1 FROM tags c WHERE c.event_id = e.id AND c.key = 'c' AND c.value = 'main')`, ...ids);
  const assetIds = [...new Set(releases.flatMap((release) => tagValues(release.tags, 'e')))];
  const assets = assetIds.length ? events(db, `SELECT e.* FROM events e WHERE e.kind = 3063 AND e.id IN (${marks(assetIds)})`, ...assetIds) : [];
  const extra = artifacts(ids);
  const candidates = new Map<string, Candidate[]>();
  const coordinates = new Set(apps.map((app) => `32267:${app.pubkey}:${tagValue(app.tags, 'd')}`));
  for (const app of apps) {
    const appId = tagValue(app.tags, 'd');
    let best: Candidate | null = null;
    for (const release of releases) {
      if (tagValue(release.tags, 'i') !== appId || !joins(app, release, appId, coordinates)) continue;
      const named = new Set(tagValues(release.tags, 'e'));
      const own = assets.filter((asset) => named.has(asset.id) && asset.pubkey === release.pubkey && tagValue(asset.tags, 'i') === appId);
      if (own.length === 0) continue;
      const code = Math.max(...own.map((asset) => Number(tagValue(asset.tags, 'version_code')) || -1));
      if (!best || code > best.code || (code === best.code && newer(release, best.release))) best = { app, release, own, code };
    }
    if (best) candidates.set(appId, [...(candidates.get(appId) ?? []), best]);
  }
  const catalog = catalogKey();
  const byId = new Map<string, CatalogApp>();
  for (const [appId, group] of candidates) {
    const chosen = choose(group, catalog);
    if (chosen) byId.set(appId, toApp(chosen.app, chosen.release, chosen.own, extra.get(appId)));
  }
  return ids.flatMap((id) => byId.get(id) ?? []);
}

interface Candidate {
  app: NostrEvent;
  release: NostrEvent;
  own: NostrEvent[];
  code: number;
}

function catalogKey(): string {
  try {
    return catalogPubkey();
  } catch {
    return '';
  }
}

/**
 * Whether a release belongs to a kind 32267. Without an `a` tag, to its own signer's. With one, to the one the
 * coordinate names, which another key may have signed: the catalog key's release can carry the developer's app event.
 * A coordinate that names no app event here is stale and joins any with the same app id.
 */
function joins(app: NostrEvent, release: NostrEvent, appId: string, coordinates: Set<string>): boolean {
  const a = tagValue(release.tags, 'a');
  if (!a) return release.pubkey === app.pubkey;
  const [kind, pubkey, ...rest] = a.split(':');
  if (kind !== '32267' || rest.join(':') !== appId) return false;
  return pubkey === app.pubkey || !coordinates.has(a);
}

/** The relay's choice among one app's candidates: greatest version_code, then the newer release. */
function choose(group: Candidate[], catalog: string): Candidate | null {
  const cert = chainOf(group.find((candidate) => candidate.release.pubkey === catalog))?.signer ?? '';
  const eligible = group.filter((candidate) => {
    if (!cert || candidate.release.pubkey === catalog) return true;
    const chain = chainOf(candidate);
    return !!chain && (chain.signer === cert || chain.ancestors.includes(cert));
  });
  let best: Candidate | null = null;
  for (const candidate of eligible) {
    if (!best || candidate.code > best.code || (candidate.code === best.code && newer(candidate.release, best.release))) best = candidate;
  }
  return best;
}

/** A listing's signing certificate and ancestors, from its first asset that names a certificate. */
function chainOf(candidate: Candidate | undefined): { signer: string; ancestors: string[] } | null {
  for (const asset of candidate?.own ?? []) {
    const signer = tagValue(asset.tags, 'apk_certificate_hash').toLowerCase();
    if (signer) return { signer, ancestors: tagValues(asset.tags, 'apk_certificate_ancestor').map((hash) => hash.toLowerCase()) };
  }
  return null;
}

/** The relay's tie-break between releases with the same version_code: newer, then the lower id. */
function newer(a: NostrEvent, b: NostrEvent): boolean {
  return a.created_at !== b.created_at ? a.created_at > b.created_at : a.id < b.id;
}

const memo = new WeakMap<object, Map<string, Promise<unknown>>>();

/** Runs load once per key for the current page request. Outside a request it always runs. */
export function perRequest<T>(key: string, load: () => Promise<T>): Promise<T> {
  const req = getRequest();
  if (!req) return load();
  let values = memo.get(req);
  if (!values) {
    values = new Map();
    memo.set(req, values);
  }
  let pending = values.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = load();
    values.set(key, pending);
  }
  return pending;
}

/** Artifact WebP above this stays on the CDN. A 128px icon lands under it; a bad blob must not inflate the page. */
const INLINE_ICON = 48 * 1024;

/** Inlined artifact WebP, so the tile paints with the page. Above 48KB, our CDN `icon` class. Otherwise the listing's https URL. `inline` false leaves out the inlining, for a list that is mostly below the fold. */
export function iconSrc(icon: Uint8Array | null, url: string, inline = true): string {
  const remote = iconClass(url);
  if (icon && icon.length > 0 && ((inline && icon.length <= INLINE_ICON) || !remote)) {
    return `data:image/webp;base64,${Buffer.from(icon).toString('base64')}`;
  }
  if (remote) return remote;
  return url.startsWith('https://') ? url : '';
}

/** The newest kind 0 of each key. */
export async function profileEvents(pubkeys: string[]): Promise<Map<string, NostrEvent>> {
  const keys = hex64(pubkeys);
  const found = new Map<string, NostrEvent>();
  if (keys.length === 0) return found;
  for (const event of events(relayDB(), `SELECT e.* FROM events e WHERE e.kind = 0 AND e.pubkey IN (${marks(keys)})`, ...keys)) {
    const prev = found.get(event.pubkey);
    if (!prev || event.created_at > prev.created_at) found.set(event.pubkey, event);
  }
  return found;
}

/**
 * Kind 0 events whose text holds `needle`, from keys that authored something the catalog shows: a listing, a release,
 * a proof, a stack or a comment. A key that only has a profile is left out. One key can come back more than once.
 */
export async function authorProfileEvents(needle: string, limit: number): Promise<NostrEvent[]> {
  const like = `%${needle.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`;
  return events(relayDB(), `
    SELECT e.* FROM events e
    WHERE e.kind = 0 AND lower(e.content) LIKE ? ESCAPE '\\'
      AND EXISTS (SELECT 1 FROM events x WHERE x.pubkey = e.pubkey AND x.kind IN (30509, 32267, 30063, 30267, 1111))
    ORDER BY e.created_at DESC LIMIT ?`, like, limit);
}

export async function profileEvent(pubkey: string): Promise<NostrEvent | null> {
  return (await profileEvents([pubkey])).get(pubkey.toLowerCase()) ?? null;
}

/** NIP-C1 proofs for these certificates. */
export async function proofEvents(certs: string[]): Promise<NostrEvent[]> {
  const ds = hex64(certs);
  if (ds.length === 0) return [];
  return events(relayDB(), `
    SELECT e.* FROM events e JOIN tags d ON d.event_id = e.id AND d.key = 'd'
    WHERE e.kind = 30509 AND d.value IN (${marks(ds)})`, ...ds);
}

/** NIP-C1 proofs this key signed. */
export async function proofsBy(pubkey: string): Promise<NostrEvent[]> {
  return events(relayDB(), `SELECT e.* FROM events e WHERE e.kind = 30509 AND e.pubkey = ?`, pubkey.toLowerCase());
}

/** The stored avatar when it was made from this picture URL, or when the kind 0 has no picture. Otherwise the kind 0 URL: our CDN's `icon` class, or the https URL on any other host. */
export function avatarSrc(pubkey: string, picture: string): string {
  const url = picture.trim();
  const db = artifactsDB();
  if (db) {
    try {
      const row = rows(db, 'SELECT picture, webp FROM avatar WHERE pubkey = ?', pubkey.toLowerCase())[0];
      const webp = row?.['webp'];
      const stored = typeof row?.['picture'] === 'string' ? row['picture'] : '';
      if (webp instanceof Uint8Array && webp.length > 0 && (url === '' || stored === url)) {
        return `data:image/webp;base64,${Buffer.from(webp).toString('base64')}`;
      }
    } catch (err) {
      console.error('catalog: avatar read failed', err);
    }
  }
  if (!url.startsWith('https://')) return '';
  return cdnClass(url, 'icon') || url;
}

// events.tags is JSONB; json() turns it back into text. sql selects e.*.
// Without relay.db there are none.
function events(db: DatabaseSync | null, sql: string, ...params: (string | number)[]): NostrEvent[] {
  if (!db) return [];
  const columns = 'e.id, e.pubkey, e.created_at, e.kind, json(e.tags) AS tags, e.content, e.sig';
  return rows(db, sql.replace('e.*', columns), ...params).map((row) => ({
    id: text(row, 'id'),
    pubkey: text(row, 'pubkey'),
    created_at: int(row, 'created_at'),
    kind: int(row, 'kind'),
    tags: JSON.parse(text(row, 'tags')) as string[][],
    content: text(row, 'content'),
    sig: text(row, 'sig'),
  }));
}

function marks(values: unknown[]): string {
  return values.map(() => '?').join(',');
}

function hex64(values: string[]): string[] {
  return [...new Set(values.map((value) => value.toLowerCase()).filter((value) => HEX64.test(value)))].sort();
}

interface Artifact {
  about: string;
  security: string;
  icon: Uint8Array | null;
  apk: string;
}

/** `artifacts.db` rows for these apps. */
function artifacts(ids: string[]): Map<string, Artifact> {
  const out = new Map<string, Artifact>();
  const db = artifactsDB();
  if (!db || ids.length === 0) return out;
  try {
    for (const row of rows(db, `SELECT id, about, security, icon, apk FROM app WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids)) {
      const icon = row['icon'];
      out.set(String(row['id'] ?? ''), {
        about: typeof row['about'] === 'string' ? row['about'] : '',
        security: typeof row['security'] === 'string' ? row['security'] : '',
        icon: icon instanceof Uint8Array && icon.length > 0 ? icon : null,
        apk: typeof row['apk'] === 'string' ? row['apk'].toLowerCase() : '',
      });
    }
  } catch (err) {
    console.error('catalog: artifacts read failed', err);
  }
  return out;
}

function toApp(app: NostrEvent, release: NostrEvent, assets: NostrEvent[], artifact: Artifact | undefined): CatalogApp {
  const asset = topAsset(assets);
  const counts = !!artifact?.apk && assets.some((item) => tagValue(item.tags, 'x').toLowerCase() === artifact.apk);
  const hashes = asset.tags
    .filter((tag) => tag[0] === 'apk_certificate_hash' && HEX64.test((tag[1] ?? '').toLowerCase()))
    .map((tag) => tag[1]!.toLowerCase());
  const urls = tagValues(asset.tags, 'url').map(httpsOnly).filter(Boolean);
  const versionCode = Number(tagValue(asset.tags, 'version_code'));
  const size = Number(tagValue(asset.tags, 'size'));
  return {
    appId: tagValue(app.tags, 'd'),
    pubkey: app.pubkey,
    name: tagValue(app.tags, 'name'),
    summary: tagValue(app.tags, 'summary').replace(/\s+/g, ' ').trim(),
    content: app.content,
    about: counts ? artifact.about : '',
    security: counts ? artifact.security : '',
    icon: artifact?.icon ?? null,
    iconUrl: httpsOnly(tagValue(app.tags, 'icon')),
    images: tagValues(app.tags, 'image').map(httpsOnly).filter(Boolean),
    repository: httpsOnly(tagValue(app.tags, 'repository')),
    website: httpsOnly(tagValue(app.tags, 'url')),
    license: tagValue(app.tags, 'license'),
    tags: [...new Set(tagValues(app.tags, 't').map((tag) => tag.toLowerCase()))],
    arches: tagValues(app.tags, 'f').map((name) => name.replace(/^android-/, '')),
    version: tagValue(asset.tags, 'version') || tagValue(release.tags, 'version'),
    versionCode: Number.isSafeInteger(versionCode) ? versionCode : 0,
    releaseDate: release.created_at,
    releaseNotes: release.content,
    size: Number.isSafeInteger(size) && size > 0 ? size : 0,
    assetUrl: urls.find((url) => url.endsWith('.apk')) ?? urls[0] ?? '',
    filename: tagValue(asset.tags, 'filename'),
    sha256: tagValue(asset.tags, 'x'),
    certificate: hashes[0] ?? '',
    certificateCount: new Set(hashes).size,
    minPlatform: tagValue(asset.tags, 'min_platform_version'),
    sources: [...new Set(urls.map((url) => URL.parse(url)?.hostname ?? '').filter(Boolean))],
  };
}

/** The asset with the greatest version_code; the lowest event id on a tie, as the relay picks. */
function topAsset(assets: NostrEvent[]): NostrEvent {
  const code = (asset: NostrEvent) => Number(tagValue(asset.tags, 'version_code')) || 0;
  return [...assets].sort((a, b) => code(b) - code(a) || (a.id < b.id ? -1 : 1))[0]!;
}
