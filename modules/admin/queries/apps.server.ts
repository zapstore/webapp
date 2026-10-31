import { c1ActiveApps, enrichedIds, listings, tagOf } from './relay.server.ts';
import type { AppsFilter, AdminAppRow, AppsView } from '../types.ts';
export type { AppsFilter, AdminAppRow, AppsView };

export const PER_PAGE = 50;

function rank(q: string, id: string, name: string): number {
  if (!q || id === q || name === q) return 0;
  if (id.startsWith(q) || name.startsWith(q)) return 1;
  if (id.includes(q) || name.includes(q)) return 2;
  return -1;
}

export function appsView(rawQ: string, rawFilter: string, rawOffset: string, perPage = PER_PAGE): AppsView {
  const q = rawQ.trim();
  const filter: AppsFilter = rawFilter === 'missing' || rawFilter === 'unlisted' ? rawFilter : '';
  const offset = Math.max(0, Number.parseInt(rawOffset, 10) || 0);
  const listed = listings();
  const enriched = enrichedIds();
  const c1 = c1ActiveApps(listed);

  const all: AdminAppRow[] = [];
  for (const [id, head] of listed) {
    all.push({ id, name: head.name, summary: tagOf(head.tags, 'summary'), updated: head.at, listed: true, enriched: enriched?.has(id) ?? false, c1: c1.has(id) });
  }
  for (const id of enriched ?? []) {
    if (!listed.has(id)) all.push({ id, name: '', summary: '', updated: 0, listed: false, enriched: true, c1: false });
  }
  all.sort((a, b) => b.updated - a.updated || a.id.localeCompare(b.id));

  const counts = { listed: 0, enriched: 0, missing: 0, unlisted: 0 };
  for (const row of all) {
    if (!row.listed) counts.unlisted++;
    else {
      counts.listed++;
      if (row.enriched) counts.enriched++;
      else counts.missing++;
    }
  }

  const needle = q.toLowerCase();
  const hits = all
    .filter((row) => (filter === 'missing' ? row.listed && !row.enriched : filter === 'unlisted' ? !row.listed : true))
    .map((row) => ({ row, r: rank(needle, row.id.toLowerCase(), row.name.toLowerCase()) }))
    .filter((h) => h.r >= 0)
    .sort((a, b) => a.r - b.r)
    .map((h) => h.row);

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
  };
}
