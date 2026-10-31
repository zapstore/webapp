import { iconSrc, listingsById } from '#modules/catalog/read.server.ts';

/** Apps asked about in one request, at most. */
const MAX_IDS = 40;

/** The apps the catalog shows among these ids, by id, with the name and icon the Activity feed draws. */
export async function shownApps(ids: string[]): Promise<Record<string, { name: string; icon: string }>> {
  const out: Record<string, { name: string; icon: string }> = {};
  const rows = await listingsById([...new Set(ids)].slice(0, MAX_IDS)).catch(() => []);
  for (const row of rows) if (row.name) out[row.appId] = { name: row.name, icon: iconSrc(row.icon, row.iconUrl) };
  return out;
}
