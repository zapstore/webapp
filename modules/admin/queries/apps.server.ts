import { appQuality, c1ActiveApps, enrichedIds, listings, tagOf } from './relay.server.ts';
import type { AppsFilter, AdminAppRow, AppsView } from '../types.ts';
export type { AppsFilter, AdminAppRow, AppsView };

export const PER_PAGE = 50;

function rank(q: string, id: string, name: string): number {
  if (!q || id === q || name === q) return 0;
  if (id.startsWith(q) || name.startsWith(q)) return 1;
  if (id.includes(q) || name.includes(q)) return 2;
  return -1;
}

/** An app with an issue sorts above one that only fell back, so the worst of a
 * page is its first row whatever the search did to the order. */
function severity(row: AdminAppRow): number {
  return row.quality === 'failed' ? 0 : row.quality === 'degraded' ? 1 : 2;
}

export function appsView(rawQ: string, rawFilter: string, rawOffset: string, perPage = PER_PAGE): AppsView {
  const q = rawQ.trim();
  const filter: AppsFilter = rawFilter === 'issues' || rawFilter === 'degraded' || rawFilter === 'failed' || rawFilter === 'unlisted' ? rawFilter : '';
  const offset = Math.max(0, Number.parseInt(rawOffset, 10) || 0);
  const listed = listings();
  const enriched = enrichedIds();
  const quality = appQuality();
  const c1 = c1ActiveApps(listed);

  const all: AdminAppRow[] = [];
  const rowFor = (id: string, head: { name: string; tags: string[][]; at: number } | undefined, listedRow: boolean): AdminAppRow => {
    const stamp = quality?.byId.get(id);
    return {
      id,
      name: head?.name ?? '',
      summary: head ? tagOf(head.tags, 'summary') : '',
      updated: head?.at ?? 0,
      listed: listedRow,
      enriched: enriched?.has(id) ?? false,
      quality: stamp?.quality ?? '',
      note: stamp?.note ?? '',
      took: stamp?.took ?? 0,
      c1: listedRow && c1.has(id),
    };
  };
  for (const [id, head] of listed) all.push(rowFor(id, head, true));
  for (const id of enriched ?? []) {
    if (!listed.has(id)) all.push(rowFor(id, undefined, false));
  }
  all.sort((a, b) => b.updated - a.updated || a.id.localeCompare(b.id));

  const counts = { listed: 0, enriched: 0, degraded: 0, failed: 0, issues: 0, unlisted: 0 };
  for (const row of all) {
    if (!row.listed) counts.unlisted++;
    else {
      counts.listed++;
      if (row.enriched) counts.enriched++;
      if (row.quality === 'degraded') counts.degraded++;
      else if (row.quality === 'failed') counts.failed++;
    }
  }
  counts.issues = counts.failed + counts.degraded;

  const keep = (row: AdminAppRow): boolean => {
    if (filter === 'unlisted') return !row.listed;
    if (filter === 'issues') return row.listed && (row.quality === 'failed' || row.quality === 'degraded');
    if (filter === 'degraded' || filter === 'failed') return row.listed && row.quality === filter;
    return true;
  };
  const needle = q.toLowerCase();
  const hits = all
    .filter(keep)
    .map((row) => ({ row, r: rank(needle, row.id.toLowerCase(), row.name.toLowerCase()) }))
    .filter((h) => h.r >= 0)
    // Both sorts are stable, so rows sharing a key keep the newest-first order
    // `all` is in. Severity orders only the view that mixes failed with
    // degraded; every other filter is already one quality or no quality at all.
    .sort((a, b) => a.r - b.r)
    .map((h) => h.row);
  if (filter === 'issues') hits.sort((a, b) => severity(a) - severity(b));

  const page = hits.slice(offset, offset + perPage);
  return {
    q,
    filter,
    rows: page,
    total: hits.length,
    offset,
    next: offset + perPage < hits.length ? offset + perPage : null,
    prev: offset > 0 ? Math.max(0, offset - perPage) : null,
    counts,
    hasArtifacts: enriched !== null,
    hasQuality: quality?.recorded ?? false,
    hasTook: quality?.timed ?? false,
  };
}
