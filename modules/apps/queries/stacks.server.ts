'use server';

import { tmpdir } from 'node:os';
import { npubEncode, shortNpub } from '#lib/utils/npub.ts';
import { readProfiles, type ProfileFields } from '#modules/catalog/profile.server.ts';
import { remoteProfiles } from '#modules/catalog/profile-relays.server.ts';
import type { NostrEvent } from '#modules/catalog/event.server.ts';
import { listedAppIds, listingsById, stackEvent, stackEvents, stackEventsMatching, stackEventsOf, iconSrc } from '#modules/catalog/read.server.ts';
import { foldQuery } from '#modules/apps/search-facts.ts';
import { tagValue, tagValues } from '#modules/apps/tags.ts';
import { appOfCoordinate } from '#modules/apps/activity.ts';
import { withAuthors } from '#modules/apps/queries/authors.server.ts';
import type { SearchHit, StackCard } from '#modules/apps/types.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { catalogPubkey, catalogStackPubkey, catalogStackPubkeys } from '#modules/apps/catalog.server.ts';

const SHELF = 20;
/** Stacks on one page of the Apps shelf: three rows of five, as Android's shelf has three rows. */
const SHELF_PAGE = 15;
const PAGE = 24;
/** Stacks shown on an app's page. */
const APP_STACKS = 6;
/** A cap on the catalog stacks read for the Stacks page, far above what one key publishes. */
const ALL_COMMUNITY = 500;
/** Stacks read per page, since some name no app the catalog shows. */
const READ = 72;

/** The catalog key's stacks that name at least one catalog app, newest first. The shelf takes a few, the Stacks page all. */
export async function communityStacks(): Promise<StackCard[]> {
  const cards = await cardsOf(await stackEvents({ author: catalogStackPubkey(), limit: 60 }));
  return cards.slice(0, SHELF);
}

export interface Shelf {
  stacks: StackCard[];
  /** 1-based, clamped to the pages that exist. */
  page: number;
  /** True on the page that reaches the last catalog stack. */
  last: boolean;
  pages: number;
}

/** The order changes every hour, so the shelf rotates, and holds still while a visitor pages through it. */
const ROTATE_MS = 60 * 60 * 1000;

/** A reproducible shuffle: the same seed and the same stacks give the same order. */
function shuffled<T extends { eventId: string }>(items: T[], seed: number): T[] {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items].sort((a, b) => (a.eventId < b.eventId ? -1 : 1));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * One page of the Apps shelf: the catalog key's stacks in a rotating order, `SHELF_PAGE` slots to a page.
 */
export async function communityShelf(page: number, now = Date.now()): Promise<Shelf> {
  const cards = shuffled(await cardsOf(await stackEvents({ author: catalogStackPubkey(), limit: 200 })), Math.floor(now / ROTATE_MS));
  const pages = Math.max(1, Math.ceil(cards.length / SHELF_PAGE));
  const at = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return { stacks: cards.slice((at - 1) * SHELF_PAGE, at * SHELF_PAGE), page: at, last: at >= pages, pages };
}

const MIN_SEARCH = 2;
/** Stacks a search shows: two rows of four. */
const SEARCH_SHOWN = 8;
/** Stacks read before ranking. */
const SEARCH_READ = 200;

/** The words of a text, lowercase, split on anything that is not a letter or digit. Apostrophes drop out: "Bob's" is "bobs". */
function wordsOf(value: string): string[] {
  return foldQuery(value.replaceAll("'", '').replaceAll('\u2019', '')).match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** True when `words` appear in `text` one after another. */
function inARow(text: string[], words: string[]): boolean {
  for (let at = 0; at + words.length <= text.length; at++) if (words.every((word, i) => text[at + i] === word)) return true;
  return false;
}

/**
 * Public stacks whose name or description holds every word of the query as a whole word ("priv" does not find
 * "privacy"). Best match first: the whole name, the name starting with the words, the words in a row in the
 * name, the words anywhere in the name, then the description. Ties keep newest first. Curators and the apps inside are not searched. A stack that names
 * no catalog app is left out, as everywhere else.
 */
export async function searchStacks(query: string): Promise<StackCard[]> {
  if (Array.from(foldQuery(query)).length < MIN_SEARCH) return [];
  const words = [...new Set(wordsOf(query))];
  if (words.length === 0) return [];
  const cards = await cardsOf(await stackEventsMatching(words, SEARCH_READ));
  const ranked: { rank: number; card: StackCard }[] = [];
  for (const card of cards) {
    const name = wordsOf(card.name);
    const described = wordsOf(card.description);
    const inName = (list: string[]) => words.every((word) => list.includes(word));
    const rank = name.length === words.length && inARow(name, words) ? 0
      : words.every((word, i) => name[i] === word) ? 1
      : inARow(name, words) ? 2
      : inName(name) ? 3
      : inName([...name, ...described]) ? 4
      : -1;
    if (rank >= 0) ranked.push({ rank, card });
  }
  // `cards` is newest first and the sort is stable, so ties keep that order.
  ranked.sort((a, b) => a.rank - b.rank);
  return ranked.slice(0, SEARCH_SHOWN).map((entry) => entry.card);
}

/** The stacks most recently published or changed, one per curator so one person's edits do not fill a feed. */
export async function recentStacks(count: number): Promise<StackCard[]> {
  const cards = await cardsOf(await stackEvents({ limit: count * 6 }));
  const seen = new Set<string>();
  return cards.filter((card) => !seen.has(card.pubkey) && !!seen.add(card.pubkey)).slice(0, count);
}

/** Every catalog-key stack the catalog shows, newest first. */
export async function allCommunityStacks(): Promise<StackCard[]> {
  return cardsOf(await stackEvents({ author: catalogStackPubkey(), limit: ALL_COMMUNITY }));
}

export interface StackList {
  stacks: StackCard[];
  next: string;
  first: boolean;
}

/** Everyone's stacks except the catalog's, newest first, a page at a time. `cursor` is the `next` of the page before. */
export async function allStacks(cursor: string): Promise<StackList> {
  const after = parseCursor(cursor);
  const raw = await stackEvents({ exclude: catalogStackPubkeys(), ...(after ? { after } : {}), limit: READ });
  const cards = await cardsOf(raw);
  const shown = cards.slice(0, PAGE);
  const more = cards.length > PAGE || raw.length >= READ;
  const tail = cards.length > PAGE ? shown.at(-1) : undefined;
  const last = tail ? { createdAt: tail.createdAt, id: tail.eventId } : raw.length ? { createdAt: raw.at(-1)!.created_at, id: raw.at(-1)!.id } : null;
  return { stacks: shown, next: more && last ? `${last.createdAt}-${last.id}` : '', first: !after };
}

function parseCursor(cursor: string): { createdAt: number; id: string } | null {
  const match = /^(\d{1,12})-([0-9a-f]{64})$/.exec(cursor.trim());
  return match ? { createdAt: Number(match[1]), id: match[2]! } : null;
}

/** App ids a stack lists, in its order. */
function appIds(event: NostrEvent): string[] {
  return [...new Set(tagValues(event.tags, 'a').map(appOfCoordinate).filter(Boolean))];
}

/** A stack whose apps are encrypted: no public `a` tags, and a NIP-44 payload as its content. */
function isPrivate(event: NostrEvent): boolean {
  return appIds(event).length === 0 && /^[A-Za-z0-9+/]{44,}={0,2}$/.test(event.content.trim());
}

/** Kind 0 from the catalog relay, then the profile relays for a key that has neither a name nor a picture there. */
async function curatorProfiles(pubkeys: string[]): Promise<Map<string, ProfileFields>> {
  const people = await readProfiles(pubkeys);
  const missing = [...new Set(pubkeys.map((key) => key.toLowerCase()))].filter((key) => {
    const profile = people.get(key);
    return !profile?.name && !profile?.picture;
  });
  // A temp DATA_DIR is a unit test. Those keys are not on the profile relays.
  const temp = tmpdir();
  const dir = process.env.DATA_DIR ?? '';
  if (missing.length === 0 || dir === temp || dir.startsWith(`${temp}/`)) return people;
  for (const [key, profile] of await remoteProfiles(missing)) {
    if (profile.name || profile.picture) people.set(key, profile);
  }
  return people;
}

/** The card of a private stack: its name and curator, and no apps, since they are encrypted. */
async function privateCard(event: NostrEvent): Promise<StackCard> {
  const npub = npubEncode(event.pubkey);
  const profile = (await curatorProfiles([event.pubkey])).get(event.pubkey);
  return {
    eventId: event.id,
    createdAt: event.created_at,
    pubkey: event.pubkey,
    id: tagValue(event.tags, 'd'),
    name: tagValue(event.tags, 'name') || tagValue(event.tags, 'd'),
    description: '',
    count: 0,
    apps: [],
    curator: { name: profile?.name || shortNpub(npub), picture: profile?.picture ?? '', npub },
    private: true,
  };
}

/** Cards for stacks, in order. A stack that names no catalog app is dropped. */
async function cardsOf(events: NostrEvent[]): Promise<StackCard[]> {
  const listed = await listedAppIds(events.flatMap(appIds));
  const picked = events.map((event) => ({ event, ids: appIds(event).filter((id) => listed.has(id)) })).filter((item) => item.ids.length > 0);
  const tiles = new Map((await listingsById(picked.flatMap((item) => item.ids.slice(0, 4)))).map((row) => [row.appId, row]));
  const people = await curatorProfiles(picked.map((item) => item.event.pubkey));
  return picked.map(({ event, ids }) => {
    const npub = npubEncode(event.pubkey);
    const profile = people.get(event.pubkey);
    return {
      eventId: event.id,
      createdAt: event.created_at,
      pubkey: event.pubkey,
      id: tagValue(event.tags, 'd'),
      name: tagValue(event.tags, 'name') || tagValue(event.tags, 'd'),
      description: tagValue(event.tags, 'description'),
      count: ids.length,
      apps: ids.slice(0, 4).flatMap((id) => tiles.get(id) ?? []).map((row) => ({ ident: row.appId, name: row.name, icon: iconSrc(row.icon, row.iconUrl) })),
      curator: { name: profile?.name || shortNpub(npub), picture: profile?.picture ?? '', npub },
    };
  });
}

/** The stacks one key published that name a catalog app, newest first. */
export async function stacksBy(pubkey: string): Promise<StackCard[]> {
  return cardsOf(await stackEvents({ author: pubkey, limit: 60 }));
}

/** Stacks that list an app, by any of its coordinates, newest first. */
export async function stacksOf(coordinates: string[]): Promise<StackCard[]> {
  return (await cardsOf(await stackEventsOf(coordinates, APP_STACKS * 3))).slice(0, APP_STACKS);
}

export interface StackPage {
  stack: StackCard;
  apps: SearchHit[];
  /** The catalog key the page's activity feed asks about. Empty when it is not configured. */
  catalog: string;
}

/** One stack and every app in it the catalog shows, in the stack's order. Null when there is no such stack. */
export async function stackPage(pubkey: string, identifier: string): Promise<StackPage | null> {
  const event = await stackEvent(pubkey, identifier);
  if (!event) return null;
  const stack = isPrivate(event) ? await privateCard(event) : (await cardsOf([event]))[0];
  if (!stack) return null;
  const catalog = catalogKey();
  if (stack.private) return { stack, apps: [], catalog };
  const rows = await listingsById(appIds(event));
  const apps: SearchHit[] = rows.map((row) => ({ ident: row.appId, name: row.name, icon: iconSrc(row.icon, row.iconUrl), summary: row.summary || plainLead(row.content) }));
  await withAuthors(apps, rows);
  return { stack, apps, catalog };
}

/** The catalog key, or '' when the site has none configured. */
function catalogKey(): string {
  try {
    return catalogPubkey();
  } catch {
    return '';
  }
}
