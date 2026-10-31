'use server';

import { npubEncode, shortNpub } from '#lib/utils/npub.ts';
import { readProfiles } from '#modules/catalog/profile.server.ts';
import type { NostrEvent } from '#modules/catalog/event.server.ts';
import { iconSrc, listingsById, recentComments, recentZaps } from '#modules/catalog/read.server.ts';
import { tagValue, tagValues } from '#modules/apps/tags.ts';
import type { ActivityItem, StackCard } from '#modules/apps/types.ts';
import { catalogPubkey } from '#modules/apps/catalog.server.ts';
import { recentStacks } from '#modules/apps/queries/stacks.server.ts';
import { appOfCoordinate, invoiceSats, mentionsIn, notePreview } from '#modules/apps/activity.ts';

/** Stacks read for the feed, newest change first. */
const STACKS = 6;
/** Each kind is read this far down, since some entries are for apps the catalog does not show. */
const READ = 60;
/** A ceiling on the receipts read for the totals, far above what the relay holds. */
const ALL_ZAPS = 200_000;

/**
 * What the site hands the Activity feed: the catalog key, and the stacks their curators published or
 * changed, newest first. The comments and zaps in it are read in the browser, from the same copy the app
 * pages read.
 */
export async function activitySeed(): Promise<{ catalog: string; stacks: ActivityItem[] }> {
  const stacks = (await recentStacks(STACKS).catch(() => [])).flatMap(stackItem);
  return { catalog: catalogPubkey(), stacks };
}

/** A stack its curator published or changed, as an entry. A stack always has an app, or it is not a card. */
function stackItem(stack: StackCard): ActivityItem[] {
  const first = stack.apps[0];
  if (!first) return [];
  return [{
    id: stack.eventId,
    createdAt: stack.createdAt,
    app: first,
    who: stack.curator,
    text: '',
    sats: 0,
    stack: { name: stack.name, href: `/stacks/${stack.curator.npub}/${encodeURIComponent(stack.id)}`, apps: stack.apps, count: stack.count },
  }];
}

/** The newest `count` comments, or zaps, that carry a note, for the home page. */
export async function activityBy(kind: 'comments' | 'zaps', count: number): Promise<ActivityItem[]> {
  const entries = kind === 'comments' ? (await recentComments(READ)).map(commentEntry) : (await recentZaps(READ)).map(zapEntry);
  return present(entries.filter((entry) => entry?.text), count);
}

/** Every zap receipt that names a catalog app coordinate and pays something: how many, and how many sats. */
export async function zapTotals(): Promise<{ count: number; sats: number }> {
  const entries = (await recentZaps(ALL_ZAPS)).map(zapEntry).filter((entry) => entry !== null);
  return { count: entries.length, sats: entries.reduce((sum, entry) => sum + entry.sats, 0) };
}

/** Entries on apps the catalog shows, newest first, up to `count`, with their app and sender. */
async function present(found: (Entry | null)[], count: number): Promise<ActivityItem[]> {
  const entries = found.filter((entry) => entry !== null).sort((a, b) => b.createdAt - a.createdAt);
  const apps = new Map((await listingsById(entries.map((entry) => entry.appId))).map((row) => [row.appId, row]));
  const shown = entries.filter((entry) => apps.has(entry.appId)).slice(0, count);
  const mentioned = shown.flatMap((entry) => mentionsIn(entry.raw));
  const people = await readProfiles([...shown.map((entry) => entry.pubkey), ...mentioned]);
  const names: Record<string, string> = {};
  for (const pubkey of mentioned) {
    const name = people.get(pubkey)?.name;
    if (name) names[pubkey] = name;
  }
  return shown.map((entry) => {
    const app = apps.get(entry.appId)!;
    const profile = people.get(entry.pubkey);
    const npub = npubEncode(entry.pubkey);
    return {
      id: entry.id,
      createdAt: entry.createdAt,
      app: { ident: app.appId, name: app.name, icon: iconSrc(app.icon, app.iconUrl) },
      who: { name: profile?.name || shortNpub(npub), picture: profile?.picture ?? '', npub },
      text: notePreview(entry.raw, names),
      sats: entry.sats,
    };
  });
}

interface Entry {
  id: string;
  createdAt: number;
  pubkey: string;
  appId: string;
  text: string;
  /** The note as written, so a mention can be named once profiles are read. */
  raw: string;
  sats: number;
}

function commentEntry(event: NostrEvent): Entry | null {
  const appId = appOfCoordinate(tagValue(event.tags, 'A'));
  const text = notePreview(event.content);
  if (!appId || !text) return null;
  return { id: event.id, createdAt: event.created_at, pubkey: event.pubkey, appId, text, raw: event.content, sats: 0 };
}

/** A receipt as an entry: the sender and note come from the zap request it carries, the amount from its invoice. */
function zapEntry(event: NostrEvent): Entry | null {
  const request = zapRequest(event);
  if (!request) return null;
  const coordinates = [...tagValues(event.tags, 'a'), ...tagValues(request.tags, 'a')];
  const appId = coordinates.map(appOfCoordinate).find(Boolean) ?? '';
  const sats = invoiceSats(tagValue(event.tags, 'bolt11'));
  if (!appId || sats <= 0) return null;
  return { id: event.id, createdAt: event.created_at, pubkey: request.pubkey, appId, text: notePreview(request.content), raw: request.content, sats };
}

function zapRequest(event: NostrEvent): { pubkey: string; content: string; tags: string[][] } | null {
  try {
    const value: unknown = JSON.parse(tagValue(event.tags, 'description'));
    if (!value || typeof value !== 'object') return null;
    const pubkey = Reflect.get(value, 'pubkey');
    const content = Reflect.get(value, 'content');
    const tags = Reflect.get(value, 'tags');
    if (typeof pubkey !== 'string' || !/^[0-9a-f]{64}$/.test(pubkey)) return null;
    return {
      pubkey,
      content: typeof content === 'string' ? content : '',
      tags: Array.isArray(tags) ? tags.filter((tag): tag is string[] => Array.isArray(tag) && tag.every((part) => typeof part === 'string')) : [],
    };
  } catch {
    return null;
  }
}
