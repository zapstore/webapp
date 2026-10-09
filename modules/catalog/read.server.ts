import { catalog, catalogStamp } from '#db/connection.server.ts';
import type { NostrEvent } from '#modules/catalog/event.server.ts';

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
  categories: string[];
  arches: string[];
  vector: Uint8Array | null;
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

let cacheKey = '';
let cacheRows: CatalogApp[] = [];

export function listings(): CatalogApp[] {
  const key = catalogStamp();
  if (key === cacheKey && cacheRows.length > 0) return cacheRows;
  const rows: CatalogApp[] = [];
  for (const raw of catalog().prepare(`
    SELECT app_id, pubkey, name, summary, content, about, security, icon, icon_url, images,
      repository, website, license, categories, arches, vector, version, version_code,
      release_date, release_notes, size, asset_url, filename, sha256, certificate,
      certificate_count, min_platform, sources
    FROM apps
  `).all()) {
    const appId = text(raw, 'app_id');
    if (!appId) continue;
    rows.push({
      appId,
      pubkey: text(raw, 'pubkey'),
      name: text(raw, 'name'),
      summary: text(raw, 'summary'),
      content: text(raw, 'content'),
      about: text(raw, 'about'),
      security: text(raw, 'security'),
      icon: bytes(raw, 'icon'),
      iconUrl: text(raw, 'icon_url'),
      images: list(raw, 'images'),
      repository: text(raw, 'repository'),
      website: text(raw, 'website'),
      license: text(raw, 'license'),
      categories: list(raw, 'categories'),
      arches: list(raw, 'arches'),
      vector: bytes(raw, 'vector'),
      version: text(raw, 'version'),
      versionCode: num(raw, 'version_code'),
      releaseDate: num(raw, 'release_date'),
      releaseNotes: text(raw, 'release_notes'),
      size: num(raw, 'size'),
      assetUrl: text(raw, 'asset_url'),
      filename: text(raw, 'filename'),
      sha256: text(raw, 'sha256'),
      certificate: text(raw, 'certificate'),
      certificateCount: num(raw, 'certificate_count'),
      minPlatform: text(raw, 'min_platform'),
      sources: list(raw, 'sources'),
    });
  }
  rows.sort((a, b) => b.releaseDate - a.releaseDate || (a.appId < b.appId ? -1 : 1));
  cacheKey = key;
  cacheRows = rows;
  return rows;
}

export function listing(appId: string): CatalogApp | null {
  return listings().find((row) => row.appId === appId) ?? null;
}

/** Bundle WebP when the import stored one, otherwise the listing's https icon URL. */
export function iconSrc(icon: Uint8Array | null, url: string): string {
  if (icon && icon.length > 0) return `data:image/webp;base64,${Buffer.from(icon).toString('base64')}`;
  return url.startsWith('https://') ? url : '';
}

export function profileEvent(pubkey: string): NostrEvent | null {
  const row = catalog().prepare('SELECT event FROM replaceable WHERE kind = 0 AND pubkey = ?').get(pubkey.toLowerCase());
  return eventOf(text(row, 'event'));
}

export function bans(): { appId: string; reason: string }[] {
  return catalog().prepare('SELECT app_id, reason FROM bans ORDER BY app_id').all().flatMap((row) => {
    const appId = text(row, 'app_id');
    const reason = text(row, 'reason');
    return appId ? [{ appId, reason }] : [];
  });
}

export function proofEvents(cert: string): NostrEvent[] {
  if (!cert) return [];
  return catalog().prepare('SELECT event FROM replaceable WHERE kind = 30509 AND d = ?').all(cert.toLowerCase())
    .map((row) => eventOf(text(row, 'event')))
    .filter((event) => event !== null);
}

function eventOf(raw: string): NostrEvent | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const tags = Reflect.get(value, 'tags');
    const created = Reflect.get(value, 'created_at');
    const kind = Reflect.get(value, 'kind');
    if (!Array.isArray(tags) || typeof created !== 'number' || typeof kind !== 'number') return null;
    return {
      id: text(value, 'id'),
      pubkey: text(value, 'pubkey'),
      created_at: created,
      kind,
      tags: tags.filter((tag) => Array.isArray(tag)).map((tag) => tag.map((part) => (typeof part === 'string' ? part : ''))),
      content: text(value, 'content'),
      sig: text(value, 'sig'),
    };
  } catch {
    return null;
  }
}

function list(raw: unknown, key: string): string[] {
  try {
    const value: unknown = JSON.parse(text(raw, key));
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function bytes(raw: unknown, key: string): Uint8Array | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = Reflect.get(raw, key);
  return value instanceof Uint8Array ? value : null;
}

function num(raw: unknown, key: string): number {
  if (!raw || typeof raw !== 'object') return 0;
  const value = Reflect.get(raw, key);
  return typeof value === 'number' ? value : 0;
}

function text(raw: unknown, key: string): string {
  if (!raw || typeof raw !== 'object') return '';
  const value = Reflect.get(raw, key);
  return typeof value === 'string' ? value : '';
}
