import { plainLead } from '#modules/apps/parse.ts';
import { withAuthors } from '#modules/apps/queries/authors.server.ts';
import { iconSrc, listingRefs, listingsById, type CatalogApp } from '#modules/catalog/read.server.ts';
import type { SearchHit } from '#modules/apps/types.ts';

/** Listings read per release wanted. Some are not shown by the catalog, so it reads past the count. */
const READ_FACTOR = 4;

/**
 * The newest releases, one row per app, with the claimed author named. Read in the page's own request, never
 * as an action, so the page does not carry a second copy of them. Icons are not inlined: the rows sit below the fold.
 */
export async function recentReleases(count: number): Promise<SearchHit[]> {
  const refs = await listingRefs({ limit: count * READ_FACTOR });
  const rows = new Map((await listingsById(refs.map((ref) => ref.appId))).filter((row) => row.name).map((row) => [row.appId, row]));
  const hits: SearchHit[] = [];
  const picked: CatalogApp[] = [];
  const seen = new Set<string>();
  for (const ref of refs) {
    if (hits.length === count) break;
    const row = rows.get(ref.appId);
    if (!row || seen.has(ref.appId)) continue;
    seen.add(ref.appId);
    picked.push(row);
    hits.push({ ident: row.appId, name: row.name, icon: iconSrc(row.icon, row.iconUrl, false), summary: row.summary || plainLead(row.content), ...(row.version ? { version: row.version, releasedAt: row.releaseDate } : {}) });
  }
  await withAuthors(hits, picked);
  return hits;
}
