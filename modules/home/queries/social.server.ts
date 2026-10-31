'use server';

import { activityBy, zapTotals } from '#modules/apps/queries/activity.server.ts';
import { communityStacks } from '#modules/apps/queries/stacks.server.ts';
import { socialCounts } from '#modules/catalog/read.server.ts';
import type { SocialData } from '#modules/home/types.ts';

/** Rows in each tile. */
const ROWS = 4;
/** Stacks in the stacks tile. */
const STACKS = 3;
/** The totals walk every receipt, so a read is reused for this long. */
const FRESH_MS = 5 * 60_000;

const NONE: SocialData = { zaps: [], comments: [], stacks: [], totals: { zaps: 0, sats: 0, comments: 0, stacks: 0 } };

let cached: { at: number; data: Promise<SocialData> } | undefined;

/** Recent zaps and comments, a few catalog stacks, and the totals, all from the relay database. A failed read leaves the tiles empty. */
export async function socialData(): Promise<SocialData> {
  if (cached && Date.now() - cached.at < FRESH_MS) return cached.data;
  const data = load();
  const entry = { at: Date.now(), data };
  cached = entry;
  data.catch(() => {
    if (cached === entry) cached = undefined;
  });
  return data.catch((err: unknown) => {
    console.error('home: social read failed', err);
    return NONE;
  });
}

async function load(): Promise<SocialData> {
  const [zaps, comments, stacks, counts, receipts] = await Promise.all([
    activityBy('zaps', ROWS),
    activityBy('comments', ROWS),
    communityStacks(),
    socialCounts(),
    zapTotals(),
  ]);
  return {
    zaps,
    comments,
    stacks: stacks.slice(0, STACKS),
    totals: { zaps: receipts.count, sats: receipts.sats, comments: counts.comments, stacks: counts.stacks },
  };
}
