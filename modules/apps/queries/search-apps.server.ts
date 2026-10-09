'use server';

import { relay } from '#db/connection.server.ts';
import { artifactBytes, artifactsDb, artifactsPath, safeAppId } from '#modules/apps/artifacts.server.ts';
import { iconUrl } from '#modules/apps/cdn.server.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { encodeQuery } from '#modules/apps/search/encode.server.ts';
import {
  VECTOR_DIMS,
  MIN_SEARCH_LENGTH,
  SEARCH_LIMIT,
  factBitsFromSecurity,
  normalizeSearchQuery,
  parseSearchQuery,
  rankApps,
  type RankedApp,
} from '#modules/apps/search/rank.ts';
import { httpsOnly, readTags, tagValue } from '#modules/apps/tags.ts';
import type { SearchHit } from '#modules/apps/types.ts';

const LATEST = `
  WITH latest AS (
    SELECT d.value AS ident, e.content AS content, CAST(e.tags AS TEXT) AS tags,
      row_number() OVER (PARTITION BY d.value ORDER BY e.created_at DESC) AS rn
    FROM events e
    JOIN tags d ON d.event_id = e.id AND d.key = 'd'
    WHERE e.kind = 32267
  )
  SELECT ident, content, tags FROM latest WHERE rn = 1
`;

let cachedKey = '';
let cached: Loaded[] = [];

/** Same ranking as Android search: exact and prefix names, then the leaf-ir-v1 query vector. */
export async function searchApps(raw: string): Promise<SearchHit[]> {
  const query = normalizeSearchQuery(raw);
  if (query.length < MIN_SEARCH_LENGTH) return [];
  const parsed = parseSearchQuery(query);
  const vector = parsed.residual ? await encodeQuery(parsed.residual) : null;
  const hits = rankApps(catalog(), parsed.residual, vector, parsed.boost, SEARCH_LIMIT, parsed.penalty);
  const icons = await Promise.all(hits.map((hit) => iconUrl(hit.icon)));
  return hits.map((hit, index) => ({
    ident: hit.ident,
    name: hit.name,
    summary: hit.summary,
    icon: icons[index] ?? '',
  }));
}

interface Loaded extends RankedApp {
  summary: string;
  icon: string;
}

function catalog(): Loaded[] {
  const path = artifactsPath();
  const key = `${process.env.DATABASE_URL ?? ''}\0${path ?? ''}`;
  if (key === cachedKey && cached.length > 0) return cached;
  const rows = artifactRows();
  const loaded: Loaded[] = [];
  for (const raw of relay().prepare(LATEST).all()) {
    const ident = text(raw, 'ident');
    const tags = readTags(text(raw, 'tags'));
    if (!tags) continue;
    const name = tagValue(tags, 'name');
    if (!name || !ident) continue;
    const row = safeAppId(ident) ? rows.get(ident) : undefined;
    loaded.push({
      ident,
      name,
      summary: tagValue(tags, 'summary') || plainLead(text(raw, 'content')),
      icon: httpsOnly(tagValue(tags, 'icon')),
      vector: row ? vectorOf(row.vector) : null,
      factBits: row ? factBitsFromSecurity(row.security) : 0,
    });
  }
  cachedKey = key;
  cached = loaded;
  return loaded;
}

function artifactRows(): Map<string, { security: string; vector: unknown }> {
  const out = new Map<string, { security: string; vector: unknown }>();
  const database = artifactsDb();
  if (!database) return out;
  for (const raw of database.prepare('SELECT id, security, vector FROM app').all()) {
    const id = text(raw, 'id');
    if (!id) continue;
    out.set(id, { security: text(raw, 'security'), vector: Reflect.get(raw as object, 'vector') });
  }
  return out;
}

function vectorOf(value: unknown): Int8Array | null {
  const bytes = artifactBytes(value);
  if (!bytes || bytes.length !== VECTOR_DIMS) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Int8Array(VECTOR_DIMS);
  for (let i = 0; i < VECTOR_DIMS; i++) out[i] = view.getInt8(i);
  return out;
}

function text(raw: unknown, key: string): string {
  if (!raw || typeof raw !== 'object') return '';
  const value = Reflect.get(raw, key);
  return typeof value === 'string' ? value : '';
}
