'use server';

import { plainLead } from '#modules/apps/parse.ts';
import { withAuthors } from '#modules/apps/queries/authors.server.ts';
import { iconSrc, listingRefs, listingsById, type CatalogApp, type ListingRef } from '#modules/catalog/read.server.ts';
import type { AppList, SearchHit } from '#modules/apps/types.ts';

/** Latest releases: eight rows of the two-column list. */
const PAGE_SIZE = 16;
/** A tag lists four rows of three, as search does. */
const TAG_PAGE_SIZE = 12;
/** Listings read per page. Some are not shown by the catalog, so it reads well past the page. */
const READ_FACTOR = 4;

/**
 * One page of listings, most recently updated first. `cursor` is the `next` of the page before.
 * `back` is the `prev` of the page after, and reads the page that ends just before it.
 */
export async function listApps(tag: string, cursor: string, back = '', pageSize = 0): Promise<AppList> {
  const before = parseCursor(back);
  const after = before ? null : parseCursor(cursor);
  const size = pageSize || (tag ? TAG_PAGE_SIZE : PAGE_SIZE);
  const limit = size * READ_FACTOR;
  const refs = await listingRefs({
    ...(tag ? { '#t': [tag] } : {}),
    ...(before ? { before } : after ? { after } : {}),
    limit,
  });
  const rows = new Map((await listingsById(refs.map((ref) => ref.appId))).filter((row) => row.name).map((row) => [row.appId, row]));

  const apps: SearchHit[] = [];
  const picked: CatalogApp[] = [];
  const shown = new Set<string>();
  let last: ListingRef | null = null;
  for (const ref of refs) {
    if (apps.length === size) break;
    last = ref;
    const row = rows.get(ref.appId);
    if (!row || shown.has(ref.appId)) continue;
    shown.add(ref.appId);
    picked.push(row);
    apps.push({ ident: row.appId, name: row.name, icon: iconSrc(row.icon, row.iconUrl), summary: row.summary || plainLead(row.content), ...(!tag && row.version ? { version: row.version, releasedAt: row.releaseDate } : {}) });
  }
  await withAuthors(apps, picked);
  // Nothing more lies in the direction read when the walk reached the end of what the database returned.
  const exhausted = last === null || (last === refs.at(-1) && refs.length < limit);
  const near = refs[0] ?? null;
  if (before) {
    // Read nearest first, so the page is the walk reversed. It ends at the listing nearest the one it was read from.
    return { apps: apps.reverse(), next: near ? cursorOf(near) : '', prev: exhausted || !last ? '' : cursorOf(last), first: exhausted };
  }
  return { apps, next: exhausted || !last ? '' : cursorOf(last), prev: after && near ? cursorOf(near) : '', first: !after };
}

function cursorOf(ref: ListingRef): string {
  return `${ref.createdAt}-${ref.id}`;
}

function parseCursor(cursor: string): { createdAt: number; id: string } | null {
  const match = /^(\d{1,12})-([0-9a-f]{64})$/.exec(cursor.trim());
  return match ? { createdAt: Number(match[1]), id: match[2]! } : null;
}
