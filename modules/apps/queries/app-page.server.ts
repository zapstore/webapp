'use server';

import { cache } from '@webjsdev/server';
import { relay } from '#db/connection.server.ts';
import { catalogPubkey } from '#modules/apps/catalog.server.ts';
import { iconUrl, onBunny } from '#modules/apps/cdn.server.ts';
import { renderMarkdown } from '#modules/apps/markdown.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { appCoordinates, certificateHash, referencePubkey, type ProofCandidate } from '#modules/apps/coordinates.ts';
import { findApp } from '#modules/apps/queries/find-app.server.ts';
import { httpsOnly, readTags, tagValue, tagValues } from '#modules/apps/tags.ts';
import type { AppComment, AppPage, Publisher, ReleaseNote, SearchHit } from '#modules/apps/types.ts';

const LISTING_PUBKEY = `
  SELECT e.pubkey AS pubkey
  FROM tags t JOIN events e ON e.id = t.event_id
  WHERE t.key = 'd' AND t.value = ? AND e.kind = 32267
  ORDER BY e.created_at DESC LIMIT 1
`;

const PROFILE = `SELECT content FROM events WHERE kind = 0 AND pubkey = ? ORDER BY created_at DESC LIMIT 1`;

const RELEASES = `
  SELECT e.created_at AS date, e.content AS content, CAST(e.tags AS TEXT) AS tags
  FROM tags t JOIN events e ON e.id = t.event_id
  WHERE t.key = 'i' AND t.value = ? AND e.kind = 30063
  ORDER BY e.created_at DESC LIMIT 20
`;

const CERTIFICATES = `
  SELECT count(DISTINCT c.value) AS n
  FROM tags t
  JOIN events e ON e.id = t.event_id AND e.kind = 3063
  JOIN tags c ON c.event_id = t.event_id AND c.key = 'apk_certificate_hash'
  WHERE t.key = 'i' AND t.value = ?
`;

const SOURCES = `
  SELECT CAST(e.tags AS TEXT) AS tags
  FROM tags t JOIN events e ON e.id = t.event_id
  WHERE t.key = 'i' AND t.value = ? AND e.kind = 3063
  ORDER BY e.created_at DESC LIMIT 1
`;

const CERT_TABLE = `SELECT 1 AS n FROM sqlite_master WHERE type = 'table' AND name = 'app_certificate'`;

const PINNED_CERT = `SELECT hash FROM app_certificate WHERE app_id = ?`;

const ASSET_CERTS = `
  SELECT e.id AS id, e.pubkey AS pubkey, e.created_at AS date, c.value AS cert
  FROM tags t
  JOIN events e ON e.id = t.event_id AND e.kind = 3063
  JOIN tags c ON c.event_id = e.id AND c.key = 'apk_certificate_hash'
  WHERE t.key = 'i' AND t.value = ?
`;

const PROOFS = `
  SELECT e.id AS id, e.pubkey AS pubkey, e.created_at AS date, CAST(e.tags AS TEXT) AS tags
  FROM tags t JOIN events e ON e.id = t.event_id
  WHERE e.kind = 30509 AND t.key = 'd' AND t.value = ?
`;

const SAME_CATEGORY = `
  SELECT e.content AS content, CAST(e.tags AS TEXT) AS tags
  FROM tags t JOIN events e ON e.id = t.event_id
  WHERE t.key = 't' AND t.value = ? AND e.kind = 32267
  ORDER BY e.created_at DESC LIMIT 60
`;

export const appPage = cache(buildAppPage, { key: 'app-page', ttl: 600 });

async function buildAppPage(ident: string): Promise<AppPage | null> {
  const app = await findApp(ident);
  if (!app) return null;
  const catalog = catalogPubkey();
  const db = relay();

  const pubkey = text(db.prepare(LISTING_PUBKEY).get(ident), 'pubkey');
  const on = appCoordinates(catalog, ident, [pubkey, proofPubkey(db, ident, catalog)]);
  const comments = thread(matching(db, commentSql(on.length), on).map(comment).filter((c) => c !== null));

  return {
    ...app,
    publisher: publisher(catalog, pubkey, ident),
    certificates: count(db.prepare(CERTIFICATES).get(ident)),
    releases: latestPerVersion(db.prepare(RELEASES).all(ident).map(releaseNote).filter((r) => r !== null)).slice(0, 5),
    zaps: counted(db, 9735, 'a', on),
    comments,
    commentCount: counted(db, 1111, 'A', on),
    sources: sources(text(db.prepare(SOURCES).get(ident), 'tags')),
    related: await related(app.categories, ident),
  };
}

function commentSql(n: number): string {
  const marks = Array.from({ length: n }, () => '?').join(', ');
  return `
    SELECT e.id AS id, e.pubkey AS pubkey, e.created_at AS date, e.content AS content, CAST(e.tags AS TEXT) AS tags
    FROM tags t JOIN events e ON e.id = t.event_id
    WHERE t.key = 'A' AND e.kind = 1111 AND t.value IN (${marks}) AND length(trim(e.content)) > 0
    ORDER BY e.created_at DESC LIMIT 400
  `;
}

function matching(db: ReturnType<typeof relay>, sql: string, coordinates: string[]): unknown[] {
  return db.prepare(sql).all(...coordinates);
}

function counted(db: ReturnType<typeof relay>, kind: number, key: string, coordinates: string[]): number {
  const marks = coordinates.map(() => '?').join(', ');
  return count(db.prepare(
    `SELECT count(*) AS n FROM tags t JOIN events e ON e.id = t.event_id WHERE t.key = ? AND e.kind = ? AND t.value IN (${marks})`,
  ).get(key, kind, ...coordinates));
}

function proofPubkey(db: ReturnType<typeof relay>, ident: string, catalog: string): string {
  const pinned = count(db.prepare(CERT_TABLE).get()) ? text(db.prepare(PINNED_CERT).get(ident), 'hash') : '';
  const cert = pinned || certificateHash(catalog, assetCertificates(db, ident));
  if (!cert) return '';
  const proofs = db.prepare(PROOFS).all(cert).flatMap((row): ProofCandidate[] => {
    const tags = readTags(text(row, 'tags'));
    const id = text(row, 'id');
    const pubkey = text(row, 'pubkey');
    if (!tags || !id || !pubkey) return [];
    return [{ id, pubkey, createdAt: num(row, 'date'), tags }];
  });
  return referencePubkey(proofs, Math.floor(Date.now() / 1000));
}

function assetCertificates(db: ReturnType<typeof relay>, ident: string) {
  return db.prepare(ASSET_CERTS).all(ident).map((row) => ({
    id: text(row, 'id'),
    pubkey: text(row, 'pubkey'),
    cert: text(row, 'cert'),
    date: num(row, 'date'),
  }));
}

function publisher(catalog: string, pubkey: string, ident: string): Publisher {
  if (pubkey.toLowerCase() === catalog) {
    return ident.startsWith('dev.zapstore.')
      ? { name: 'Zapstore', about: 'Published and signed by the Zapstore developers.', indexed: false }
      : { name: 'Zapstore indexer', about: 'Tracked from the developer’s own release source. The developer hasn’t claimed this listing yet.', indexed: true };
  }
  const profile = readProfile(pubkey);
  return {
    name: profile.name || `${pubkey.slice(0, 8)}…`,
    about: profile.about ? plainLead(profile.about) : 'Published and signed with the developer’s own key.',
    indexed: false,
  };
}

function profileName(pubkey: string): string {
  return readProfile(pubkey).name || 'Anonymous';
}

function readProfile(pubkey: string): { name: string; about: string } {
  const raw = text(relay().prepare(PROFILE).get(pubkey), 'content');
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { name: '', about: '' };
    const field = (key: string) => {
      const value = Reflect.get(parsed, key);
      return typeof value === 'string' ? value.trim() : '';
    };
    return { name: field('display_name') || field('name'), about: field('about') };
  } catch {
    return { name: '', about: '' };
  }
}

function releaseNote(raw: unknown): ReleaseNote | null {
  const tags = readTags(text(raw, 'tags'));
  if (!tags) return null;
  const version = tagValue(tags, 'version');
  if (!version) return null;
  const content = text(raw, 'content').trim();
  return { version, date: num(raw, 'date'), notes: content ? renderMarkdown(content) : '' };
}

/** A version can be republished; keep its newest event, which arrives first. */
function latestPerVersion(notes: ReleaseNote[]): ReleaseNote[] {
  const seen = new Set<string>();
  return notes.filter((note) => !seen.has(note.version) && seen.add(note.version));
}

interface FlatComment {
  id: string;
  parent: string;
  author: string;
  text: string;
  version: string;
  date: number;
}

function comment(raw: unknown): FlatComment | null {
  const id = text(raw, 'id').toLowerCase();
  const content = text(raw, 'content').replace(/\s+/g, ' ').trim();
  if (!id || !content) return null;
  const tags = readTags(text(raw, 'tags')) ?? [];
  const parent = tagValue(tags, 'e').toLowerCase();
  return {
    id,
    parent: /^[a-f0-9]{64}$/.test(parent) ? parent : '',
    author: profileName(text(raw, 'pubkey')),
    text: content.length > 280 ? `${content.slice(0, 277).trimEnd()}…` : content,
    version: tagValue(tags, 'v'),
    date: num(raw, 'date'),
  };
}

/** Roots are newest first. Replies sit under the comment they answer, oldest first. */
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

function sources(tagsJson: string): string[] {
  const tags = readTags(tagsJson) ?? [];
  const hosts = tagValues(tags, 'url').map(httpsOnly).map((url) => URL.parse(url)?.hostname ?? '');
  return [...new Set(hosts.filter(Boolean))];
}

async function related(categories: string[], ident: string): Promise<SearchHit[]> {
  const category = categories[0];
  if (!category) return [];
  const seen = new Set([ident]);
  const candidates: SearchHit[] = [];
  for (const raw of relay().prepare(SAME_CATEGORY).all(category)) {
    const tags = readTags(text(raw, 'tags'));
    if (!tags) continue;
    const id = tagValue(tags, 'd');
    const name = tagValue(tags, 'name');
    const icon = httpsOnly(tagValue(tags, 'icon'));
    if (!id || !name || !icon || seen.has(id)) continue;
    seen.add(id);
    candidates.push({ ident: id, name, icon, summary: tagValue(tags, 'summary') || plainLead(text(raw, 'content')) });
    if (candidates.length === 12) break;
  }
  const resolved = await Promise.all(candidates.map(async (hit) => ({ ...hit, icon: await iconUrl(hit.icon) })));
  return resolved.filter((hit) => onBunny(hit.icon)).slice(0, 6);
}

function text(raw: unknown, key: string): string {
  if (!raw || typeof raw !== 'object') return '';
  const value = Reflect.get(raw, key);
  return typeof value === 'string' ? value : '';
}

function num(raw: unknown, key: string): number {
  if (!raw || typeof raw !== 'object') return 0;
  const value = Reflect.get(raw, key);
  return typeof value === 'number' ? value : 0;
}

function count(raw: unknown): number {
  return num(raw, 'n');
}
