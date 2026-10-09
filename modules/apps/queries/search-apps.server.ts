'use server';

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
import { catalogStamp } from '#db/connection.server.ts';
import { iconSrc, listings } from '#modules/catalog/read.server.ts';
import type { SearchHit } from '#modules/apps/types.ts';

let cachedKey = '';
let cached: Loaded[] = [];

/** Same ranking as Android search: exact and prefix names, then the leaf-ir-v1 query vector. */
export async function searchApps(raw: string): Promise<SearchHit[]> {
  const query = normalizeSearchQuery(raw);
  if (query.length < MIN_SEARCH_LENGTH) return [];
  const parsed = parseSearchQuery(query);
  const vector = parsed.residual ? await encodeQuery(parsed.residual) : null;
  const hits = rankApps(catalog(), parsed.residual, vector, parsed.boost, SEARCH_LIMIT, parsed.penalty);
  return hits.map((hit) => ({
    ident: hit.ident,
    name: hit.name,
    summary: hit.summary,
    icon: hit.icon,
  }));
}

interface Loaded extends RankedApp {
  summary: string;
  icon: string;
}

function catalog(): Loaded[] {
  const key = catalogStamp();
  if (key === cachedKey && cached.length > 0) return cached;
  const loaded: Loaded[] = [];
  for (const row of listings()) {
    if (!row.name) continue;
    loaded.push({
      ident: row.appId,
      name: row.name,
      summary: row.summary || plainLead(row.content),
      icon: iconSrc(row.icon, row.iconUrl),
      vector: vectorOf(row.vector),
      factBits: factBitsFromSecurity(row.security),
    });
  }
  cachedKey = key;
  cached = loaded;
  return loaded;
}

function vectorOf(bytes: Uint8Array | null): Int8Array | null {
  if (!bytes || bytes.length !== VECTOR_DIMS) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Int8Array(VECTOR_DIMS);
  for (let i = 0; i < VECTOR_DIMS; i++) out[i] = view.getInt8(i);
  return out;
}
