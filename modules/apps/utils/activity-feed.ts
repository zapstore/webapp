import {
  getProfileContent,
  getZapAmount,
  getZapRequest,
  getZapSender,
  isValidComment,
  isValidZap,
  normalizeURL,
  npubEncode,
  type EventStore,
  type Filter,
} from '../../../lib/vendor/applesauce.browser.js';
import { shortNpub } from '#lib/utils/npub.ts';
import { appOfCoordinate, mentionsIn, notePreview } from '#modules/apps/activity.ts';
import { COMMENT_RELAYS } from '#modules/apps/relays.ts';
import { tagValue, tagValues } from '#modules/apps/tags.ts';
import type { ActivityItem } from '#modules/apps/types.ts';
import { avatarUrl, inboxRelays, mentionName, RELAYS_PER_LIST } from '#modules/apps/utils/social.ts';
import { socialHub } from '#modules/apps/utils/social-hub.ts';

/** Entries on the page at first, and what each Load more adds. */
const SHOWN = 20;
/** Newest entries looked at, since some are on apps the catalog does not show. */
const CANDIDATES = 80;
/** Events asked of each relay, per kind. */
const READ = 60;
/** Apps asked about in one request. */
const ASK = 40;

/** An app the catalog shows, as the feed draws it. */
export interface ShownApp {
  name: string;
  icon: string;
}

/** Which of these app ids the catalog shows, with their names and icons. An id it does not show is left out. */
export type ResolveApps = (ids: string[]) => Promise<Record<string, ShownApp>>;

export interface FeedSource {
  /** The catalog relay. Always queried. */
  relay: string;
  /** The catalog key, whose NIP-65 inboxes also get a REQ, and who zaps are paid to. */
  catalog: string;
  /** Stacks their curators published or changed, which the site hands over. They are not comments or zaps. */
  stacks: ActivityItem[];
  /** When set, only this key's comments and zaps. */
  author?: string;
  /** When set, only comments and zaps on this coordinate, such as one stack. */
  address?: string;
}

export interface FeedState {
  items: ActivityItem[];
  /** True while there may be older entries, here or on the relays. */
  canMore: boolean;
  /** True while older entries are being asked for. */
  loadingMore: boolean;
  /** Until it is true, an empty list means "not heard yet". */
  settled: boolean;
  /** Only on a settled state where no relay answered. */
  unreachable: boolean;
}

/** A comment or a zap on an app, before the catalog has said it shows that app. */
export interface FeedEntry {
  id: string;
  createdAt: number;
  pubkey: string;
  appId: string;
  /** The note as written, so a mention can be named once profiles are in. */
  raw: string;
  /** Sats zapped. 0 for a comment. */
  sats: number;
}

/**
 * Comments and zaps in the store that name an app, newest first, at most `limit`. A comment
 * names it in its root `A` tag. A zap names it in its own `a` tag or only in its zap request's: the
 * recipient's Lightning server writes the receipt and often leaves `a` out. Without a note a comment is
 * nothing, and a zap that pays nothing is not one. `author`, when set, keeps only that key's. `address`,
 * when set, keeps only comments and zaps on that coordinate.
 */
export function feedEntries(store: EventStore, limit = CANDIDATES, author = '', address = ''): FeedEntry[] {
  const out: FeedEntry[] = [];
  for (const event of store.getByFilters({ kinds: [1111] })) {
    if (author && event.pubkey !== author) continue;
    const root = tagValue(event.tags, 'A');
    const appId = appOfCoordinate(root);
    if ((address ? root !== address : !appId) || !event.content.trim() || !isValidComment(event)) continue;
    out.push({ id: event.id, createdAt: event.created_at, pubkey: event.pubkey, appId: address ? '' : appId, raw: event.content, sats: 0 });
  }
  for (const event of store.getByFilters({ kinds: [9735] })) {
    const sats = Math.floor((getZapAmount(event) ?? 0) / 1000);
    if (sats <= 0 || !isValidZap(event)) continue;
    const request = getZapRequest(event);
    const named = [...tagValues(event.tags, 'a'), ...tagValues(request?.tags ?? [], 'a')];
    const appId = named.map(appOfCoordinate).find(Boolean) ?? '';
    const sender = getZapSender(event);
    if ((address ? !named.includes(address) : !appId) || !sender || (author && sender !== author)) continue;
    out.push({ id: event.id, createdAt: event.created_at, pubkey: sender, appId: address ? '' : appId, raw: request?.content ?? '', sats });
  }
  out.sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? -1 : 1));
  return out.slice(0, limit);
}

/** The entries on apps the catalog shows, as items, joined by the stacks, newest first, at most `count`. */
export function feedItems(store: EventStore, entries: FeedEntry[], apps: Map<string, ShownApp | null>, stacks: ActivityItem[], count = SHOWN): ActivityItem[] {
  const shown = entries.filter((entry) => !entry.appId || apps.get(entry.appId)).slice(0, count);
  const names: Record<string, string> = {};
  for (const entry of shown) {
    for (const pubkey of mentionsIn(entry.raw)) {
      const name = mentionName(store, pubkey);
      if (name) names[pubkey] = name;
    }
  }
  const items = shown.map((entry): ActivityItem => {
    const app = apps.get(entry.appId);
    return {
      id: entry.id,
      createdAt: entry.createdAt,
      app: app ? { ident: entry.appId, name: app.name, icon: app.icon } : { ident: '', name: '', icon: '' },
      who: who(store, entry.pubkey),
      text: notePreview(entry.raw, names),
      sats: entry.sats,
    };
  });
  return [...items, ...stacks].sort((a, b) => b.createdAt - a.createdAt).slice(0, count);
}

function who(store: EventStore, pubkey: string): ActivityItem['who'] {
  const npub = npubEncode(pubkey);
  const profile = store.getReplaceable(0, pubkey);
  const content = profile ? getProfileContent(profile) : undefined;
  return {
    name: content?.display_name?.trim() || content?.name?.trim() || shortNpub(npub),
    picture: avatarUrl(content?.picture ?? ''),
    npub,
  };
}

/** What the catalog has said about each app id so far. `null` is an id it does not show. It outlives a page, so a return is not asked again. */
const apps = new Map<string, ShownApp | null>();
const asking = new Set<string>();

/** The open feed: `more` shows older entries, asking the relays for them when the page holds no more. */
export interface Feed {
  stop(): void;
  more(): void;
}

/**
 * The newest comments and zaps across apps, as a stream. They go in the page's one {@link socialHub}, so
 * an app page opened from here already has them, and what that page heard is here when the visitor comes
 * back. The catalog relay, the relays the Android app reads, and the catalog key's NIP-65 inboxes are asked,
 * once `start` resolves. `more` pages back in time: it shows {@link SHOWN} more, and when the page holds
 * fewer than that, asks the relays for the comments and zaps before the oldest one it has.
 */
export function openFeed(source: FeedSource, resolve: ResolveApps, onState: (state: FeedState) => void, start: Promise<void> = Promise.resolve()): Feed {
  const hub = socialHub();
  const relay = normalizeURL(source.relay);
  const others = COMMENT_RELAYS.map(normalizeURL).filter((url) => url !== relay);
  const author = source.author ?? '';
  const address = source.address ?? '';
  const who = author ? { authors: [author] } : {};
  // A stack page asks for that stack. Everything else asks for apps: a profile for one key's, the open feed for the newest.
  const comments: Filter = address
    ? { kinds: [1111], '#A': [address], limit: READ, ...who }
    : { kinds: [1111], '#K': ['32267'], limit: READ, ...who };
  // Zaps are read where they are known to be about this subject: `#a` on a stack, `#P` for one key, the newest receipts otherwise.
  const receipts: Filter = address
    ? { kinds: [9735], '#a': [address], limit: READ }
    : author
      ? { kinds: [9735], '#P': [author], limit: READ }
      : { kinds: [9735], limit: READ };
  const lists: Filter[] = [{ kinds: [10002], authors: [source.catalog], limit: 1 }];
  const stops: Array<() => void> = [];
  /** The catalog key's inbox relays, once known, which an older page asks as well. */
  const inboxes: string[] = [];
  let closed = false;
  let answered = false;
  let catalogSettled = false;
  let othersSettled = false;
  let extraSettled = true;
  let target = SHOWN;
  let loadingMore = false;
  let exhausted = false;

  const emit = () => {
    if (closed) return;
    const limit = Math.max(CANDIDATES, target * 4);
    const entries = feedEntries(hub.store, limit, author, address);
    ask(entries);
    const done = catalogSettled && othersSettled && extraSettled;
    const known = entries.filter((entry) => !entry.appId || apps.get(entry.appId)).length;
    onState({
      items: feedItems(hub.store, entries, apps, source.stacks, target),
      canMore: known > target || entries.length >= limit || !exhausted,
      loadingMore,
      settled: done,
      unreachable: done && !answered,
    });
  };

  /** The apps these entries are on that the catalog has not been asked about. The answer redraws the feed. */
  const ask = (entries: FeedEntry[]) => {
    const ids = [...new Set(entries.map((entry) => entry.appId))].filter((id) => id && !apps.has(id) && !asking.has(id)).slice(0, ASK);
    if (!ids.length) return;
    for (const id of ids) asking.add(id);
    resolve(ids).then((found) => {
      for (const id of ids) apps.set(id, found[id] ?? null);
    }, () => {}).finally(() => {
      for (const id of ids) asking.delete(id);
      hub.touch();
    });
  };

  const answer = () => {
    answered = true;
  };

  /** Older comments and zaps, from what the device saved and from the relays. Nothing new from any of them means there are no more. */
  const older = () => {
    const all = feedEntries(hub.store, Number.MAX_SAFE_INTEGER, author, address);
    const until = all.at(-1)?.createdAt ?? Math.floor(Date.now() / 1000);
    const count = () => hub.store.getByFilters({ kinds: [1111, 9735] }).length;
    const before = count();
    let pending = 2;
    loadingMore = true;
    const finish = () => {
      pending -= 1;
      if (pending > 0) return;
      loadingMore = false;
      if (count() <= before) exhausted = true;
      emit();
    };
    const page = (urls: string[], filters: Filter[]) => {
      const self: { stop?: () => void } = {};
      self.stop = hub.watch(urls, filters, {
        answered: answer,
        // A page asks once. Its REQ is let go as soon as the window closes.
        done: () => {
          finish();
          queueMicrotask(() => self.stop?.());
        },
      });
      stops.push(() => self.stop?.());
    };
    void hub.restore([{ ...comments, until }, { ...receipts, until }]);
    page([relay], [{ ...comments, until }, { ...receipts, until }]);
    page([...others, ...inboxes], [{ ...comments, until }]);
    emit();
  };

  stops.push(hub.listen(emit));
  emit();
  void hub.restore([comments, receipts, ...lists]);
  void start.then(() => {
    if (closed) return;
    stops.push(hub.watch([relay], [comments, receipts, ...lists], {
      answered: answer,
      done: () => {
        catalogSettled = true;
        if (closed) return;
        const extra = [...new Set(hub.store.getByFilters(lists).flatMap((list) => inboxRelays([list]).filter((url) => url !== relay && !others.includes(url)).slice(0, RELAYS_PER_LIST)))];
        inboxes.push(...extra);
        if (!extra.length) return;
        extraSettled = false;
        const paid = address || author ? receipts : { kinds: [9735], '#p': [source.catalog], limit: READ };
        stops.push(hub.watch(extra, [comments, paid], {
          answered: answer,
          done: () => {
            extraSettled = true;
          },
        }));
      },
    }));
    stops.push(hub.watch(others, [comments], {
      answered: answer,
      done: () => {
        othersSettled = true;
      },
    }));
  });

  return {
    stop() {
      closed = true;
      for (const stop of stops) stop();
    },
    more() {
      if (closed) return;
      target += SHOWN;
      const entries = feedEntries(hub.store, Math.max(CANDIDATES, target * 4), author, address);
      const known = entries.filter((entry) => !entry.appId || apps.get(entry.appId)).length;
      // The page already holds enough to fill the next page, or something is already on its way.
      if (known > target || loadingMore || exhausted) return emit();
      older();
    },
  };
}

/** Comments and zaps others sent to `me`: replies to their comments, comments on their apps, and zaps paid to them. Newest first. */
export function inboxEntries(store: EventStore, me: string, limit = CANDIDATES): FeedEntry[] {
  const out: FeedEntry[] = [];
  for (const event of store.getByFilters({ kinds: [1111], '#p': [me] })) {
    const appId = appOfCoordinate(tagValue(event.tags, 'A'));
    if (event.pubkey === me || !appId || !event.content.trim() || !isValidComment(event)) continue;
    out.push({ id: event.id, createdAt: event.created_at, pubkey: event.pubkey, appId, raw: event.content, sats: 0 });
  }
  for (const event of store.getByFilters({ kinds: [9735], '#p': [me] })) {
    const sats = Math.floor((getZapAmount(event) ?? 0) / 1000);
    const request = getZapRequest(event);
    const sender = getZapSender(event);
    const named = [...tagValues(event.tags, 'a'), ...tagValues(request?.tags ?? [], 'a')];
    const appId = named.map(appOfCoordinate).find(Boolean) ?? '';
    if (sats <= 0 || !sender || sender === me || !appId || !isValidZap(event)) continue;
    out.push({ id: event.id, createdAt: event.created_at, pubkey: sender, appId, raw: request?.content ?? '', sats });
  }
  out.sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? -1 : 1));
  return out.slice(0, limit);
}

/**
 * What others sent to one key, as items, newest first, redrawn as relays answer: the catalog relay and the relays the
 * Android app reads are asked for kinds 1111 and 9735 that tag `me`. It shares the page's one {@link socialHub}.
 */
export function openInbox(source: { relay: string; me: string }, resolve: ResolveApps, onItems: (items: ActivityItem[]) => void, count = 30): { stop(): void; refresh(): void } {
  const hub = socialHub();
  const relay = normalizeURL(source.relay);
  const urls = [relay, ...COMMENT_RELAYS.map(normalizeURL).filter((url) => url !== relay)];
  const filters: Filter[] = [{ kinds: [1111, 9735], '#p': [source.me], limit: READ }];
  let closed = false;
  const emit = () => {
    if (closed) return;
    const entries = inboxEntries(hub.store, source.me, CANDIDATES);
    const ids = [...new Set(entries.map((entry) => entry.appId))].filter((id) => id && !apps.has(id) && !asking.has(id)).slice(0, ASK);
    if (ids.length) {
      for (const id of ids) asking.add(id);
      resolve(ids).then((found) => {
        for (const id of ids) apps.set(id, found[id] ?? null);
      }, () => {}).finally(() => {
        for (const id of ids) asking.delete(id);
        hub.touch();
      });
    }
    onItems(feedItems(hub.store, entries, apps, [], count));
  };
  const stops = [hub.listen(emit)];
  void hub.restore(filters);
  const ask = () => {
    if (!closed) stops.push(hub.watch(urls, filters, { answered() {}, done() {} }));
  };
  ask();
  emit();
  return {
    /** Asks the relays again, as when the visitor opens the inbox. */
    refresh: ask,
    stop() {
      closed = true;
      for (const stop of stops) stop();
    },
  };
}

/** Asks the site which of these apps the catalog shows. A failed request leaves them unknown, and they are asked again. */
export const shownFromSite: ResolveApps = async (ids) => {
  const res = await fetch(`/shown?${ids.map((id) => `id=${encodeURIComponent(id)}`).join('&')}`);
  if (!res.ok) throw new Error(`shown: ${res.status}`);
  return (await res.json()) as Record<string, ShownApp>;
};
