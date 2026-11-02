import {
  EventStore,
  getCommentReplyPointer,
  getInboxes,
  getProfileContent,
  getZapAmount,
  getZapRequest,
  getZapSender,
  isValidComment,
  isValidZap,
  normalizeURL,
  npubEncode,
  verifyEvent,
  type Filter,
  type NostrEvent,
} from '../../../lib/vendor/applesauce.browser.js';
import { iconClass } from '#modules/apps/cdn.ts';
import { embedRefs, loadEmbeds, renderBody } from '#modules/apps/utils/comment-text.ts';
import { socialHub } from '#modules/apps/utils/social-hub.ts';
import { tagValue } from '#modules/apps/tags.ts';
import type { AppComment, SocialState } from '#modules/apps/types.ts';

/** Inbox relays taken from each pubkey's list, so one long list cannot crowd the other out. */
export const RELAYS_PER_LIST = 3;
/** Receipts per relay for the recipients' REQ. Most Lightning servers drop the `a` tag from the receipt, so these are read by `p` and matched here. */
const RECEIPTS = 2000;
/** Longest note shown, in characters. */
const MAX_TEXT = 2000;

export interface SocialSource {
  /** The catalog relay. Always queried. */
  relay: string;
  /** The app id. Comments and reports carry it in `i`, so it finds ones written on any coordinate, other catalogs' included. */
  ident: string;
  /** `32267:<pubkey>:<app id>` for each known pubkey. */
  coordinates: string[];
  /** Pubkeys whose NIP-65 inboxes also get a REQ: the catalog key, and the C1 proof author or else the listing signer. */
  lists: string[];
  /** Pubkeys a zap for this app is paid to: the catalog key, the signer, the C1 owner. */
  recipients: string[];
}

/**
 * Comments and zaps for an app, as a stream (iolite's stream query): the REQs stay open and every
 * change emits the whole picture. `settled` turns true 200 ms after the first EOSE of each step, so before it an empty list means "not heard yet" and after it "nothing there".
 * `unreachable` is set only on a settled state where no relay answered. Returns the stop function.
 *
 * The events go in the page's one {@link socialHub}, and this reads the ones for this app out of it. So
 * what the Apps page's Activity already heard, or an earlier visit saved, is on the first state. The relays
 * are asked once `start` resolves, which lets the page wait until the section is near the screen.
 */
export function openSocial(source: SocialSource, onState: (state: SocialState) => void, start: Promise<void> = Promise.resolve()): () => void {
  const hub = socialHub();
  const relay = normalizeURL(source.relay);
  // Comments are read two ways in one REQ: by the coordinates of the known pubkeys, and by the app id in `i`.
  const social: Filter[] = [
    { kinds: [1111], '#A': source.coordinates, limit: 400 },
    ...(source.ident ? [{ kinds: [1111], '#i': [source.ident], limit: 400 } satisfies Filter] : []),
    { kinds: [9735], '#a': source.coordinates, limit: 400 },
    { kinds: [9735], '#p': source.recipients, limit: RECEIPTS },
  ];
  const coordinates = new Set(source.coordinates);
  const lists: Filter[] = source.lists.length ? [{ kinds: [10002], authors: source.lists, limit: source.lists.length }] : [];
  const stops: Array<() => void> = [];
  let closed = false;
  let answered = false;
  let catalogSettled = false;
  let extraSettled = true;

  const emit = () => {
    if (closed) return;
    askEmbeds();
    const done = catalogSettled && extraSettled;
    onState({ ...view(hub.store, coordinates, source.ident), settled: done, unreachable: done && !answered });
  };
  const answer = () => {
    answered = true;
  };

  // Links to our own stacks and apps become cards. The site answers for them, and the feed is drawn again when it does.
  function askEmbeds() {
    const found = appComments(hub.store, coordinates, source.ident);
    const texts = [
      ...found.main.map((event) => event.content),
      ...found.other.map((event) => event.content),
      ...appZaps(hub.store, coordinates).map((event) => getZapRequest(event)?.content ?? ''),
    ];
    const refs = [...new Set(texts.flatMap((text) => embedRefs(text)))];
    if (!refs.length) return;
    void loadEmbeds(refs).then((arrived) => {
      if (arrived) hub.touch();
    });
  }

  stops.push(hub.listen(emit));
  // What the page already holds shows at once. The saved copy and the relays then add what is new.
  emit();
  void hub.restore([...social, ...lists]);
  void start.then(() => {
    if (closed) return;
    stops.push(hub.watch([relay], [...social, ...lists], {
      answered: answer,
      done: () => {
        catalogSettled = true;
        if (closed) return;
        // The relay lists arrived with that EOSE, so the widened plan is known now.
        const extra = [...new Set(hub.store.getByFilters(lists).flatMap((list) => inboxRelays([list]).filter((url) => url !== relay).slice(0, RELAYS_PER_LIST)))];
        if (!extra.length) return;
        extraSettled = false;
        stops.push(hub.watch(extra, social, {
          answered: answer,
          done: () => {
            extraSettled = true;
          },
        }));
      },
    }));
  });

  return () => {
    closed = true;
    for (const stop of stops) stop();
  };
}

/** NIP-65 read relays (inboxes) from relay list events: normalized, `wss://`, public hostnames only. */
export function inboxRelays(events: NostrEvent[]): string[] {
  const relays = new Set<string>();
  for (const event of events) {
    for (const url of getInboxes(event)) if (publicRelay(url)) relays.add(url);
  }
  return [...relays];
}

/** A page must not make a visitor's browser open a socket to their own machine or network. */
function publicRelay(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'wss:') return false;
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return false;
    return host.includes('.') && !host.includes(':') && !/^[\d.]+$/.test(host);
  } catch {
    return false;
  }
}

/**
 * Zap receipts for this app. The receipt names the app in its own `a` tag, or only in the zap request
 * it carries: the recipient's Lightning server writes the receipt and often leaves `a` out.
 */
function appZaps(store: EventStore, coordinates: Set<string>): NostrEvent[] {
  return store.getByFilters({ kinds: [9735] }).filter((event) => {
    if (!isValidZap(event)) return false;
    const named = (tags: string[][]) => tags.some((tag) => tag[0] === 'a' && coordinates.has(tag[1] ?? ''));
    return named(event.tags) || named(getZapRequest(event)?.tags ?? []);
  });
}

/**
 * Comments on this app, in two lists. The main list is the ones whose root is a coordinate of a known pubkey.
 * The other list is the ones that name the app id in `i` on any other coordinate, such as another catalog's.
 * The store holds every app's comments, so this is what keeps another app's comment, or a reply to it, out.
 */
function appComments(store: EventStore, coordinates: Set<string>, ident: string): { main: NostrEvent[]; other: NostrEvent[] } {
  const main: NostrEvent[] = [];
  const other: NostrEvent[] = [];
  for (const event of store.getByFilters({ kinds: [1111] })) {
    if (!isValidComment(event)) continue;
    const root = tagValue(event.tags, 'A');
    if (coordinates.has(root)) main.push(event);
    else if (root && ident && tagValue(event.tags, 'i') === ident) other.push(event);
  }
  return { main, other };
}

/** Comments threaded and zaps as entries of their own, newest first, with the tally. Comments elsewhere are a list of their own. */
function view(store: EventStore, coordinates: Set<string>, ident: string): Pick<SocialState, 'feed' | 'comments' | 'zaps' | 'sats' | 'other'> {
  const names = (pubkey: string) => mentionName(store, pubkey);
  const found = appComments(store, coordinates, ident);
  const rows = found.main
    .map((event) => comment(event, person(store, event.pubkey), names))
    .filter((row) => row !== null);
  const elsewhere = found.other
    .map((event) => comment(event, person(store, event.pubkey), names))
    .filter((row) => row !== null);
  const zaps = appZaps(store, coordinates)
    .map((event) => zap(event, person(store, getZapSender(event) ?? ''), names))
    .filter((row) => row !== null);
  const feed = [...thread(rows), ...zaps];
  feed.sort((a, b) => b.date - a.date);
  return {
    feed,
    comments: rows.length,
    zaps: zaps.length,
    sats: zaps.reduce((total, row) => total + row.sats, 0),
    other: thread(elsewhere),
  };
}

/** The same view from a list of events, signatures checked. */
export function socialView(events: NostrEvent[], coordinates: string[], ident = ''): Pick<SocialState, 'feed' | 'comments' | 'zaps' | 'sats' | 'other'> {
  const store = new EventStore({ verifyEvent });
  for (const event of events) {
    try {
      store.add(event);
    } catch { /* malformed event */ }
  }
  return view(store, new Set(coordinates), ident);
}

interface FlatComment {
  id: string;
  parent: string;
  author: string;
  avatar: string;
  npub: string;
  sats: number;
  text: string;
  body: AppComment['body'];
  version: string;
  date: number;
}

interface Person {
  name: string;
  avatar: string;
  /** For the link to their profile page. Empty when the key is unknown. */
  npub: string;
}

function person(store: EventStore, pubkey: string): Person {
  const profile = store.getReplaceable(0, pubkey);
  const content = profile ? getProfileContent(profile) : undefined;
  return {
    name: content?.display_name?.trim() || content?.name?.trim() || 'Anonymous',
    avatar: avatarUrl(content?.picture ?? ''),
    npub: /^[0-9a-f]{64}$/.test(pubkey) ? npubEncode(pubkey) : '',
  };
}

/** https only, and our CDN's small `icon` class where the picture is ours. Anything else is the author's own URL. */
export function avatarUrl(picture: string): string {
  const url = picture.trim();
  if (!url.startsWith('https://')) return '';
  try {
    return iconClass(url) || new URL(url).href;
  } catch {
    return '';
  }
}

/** The name a profile carries, empty while it has not arrived. A mention falls back to the short npub then. */
export function mentionName(store: EventStore, pubkey: string): string {
  const profile = store.getReplaceable(0, pubkey);
  const content = profile ? getProfileContent(profile) : undefined;
  return content?.display_name?.trim() || content?.name?.trim() || '';
}

function comment(event: NostrEvent, who: Person, names: (pubkey: string) => string): FlatComment | null {
  const id = event.id.toLowerCase();
  const content = event.content.trim();
  if (!id || !content) return null;
  const reply = getCommentReplyPointer(event);
  return {
    id,
    parent: reply?.type === 'event' ? reply.id.toLowerCase() : '',
    author: who.name,
    avatar: who.avatar,
    npub: who.npub,
    sats: 0,
    text: clip(content),
    body: renderBody(clip(content), names),
    version: tagValue(event.tags, 'v'),
    date: event.created_at,
  };
}

/** A zap is an entry of its own. Its text is the zap request's comment, which may be empty. */
function zap(event: NostrEvent, who: Person, names: (pubkey: string) => string): AppComment | null {
  const sats = Math.floor((getZapAmount(event) ?? 0) / 1000);
  if (sats <= 0) return null;
  const note = clip((getZapRequest(event)?.content ?? '').trim());
  return { author: who.name, avatar: who.avatar, npub: who.npub, text: note, body: renderBody(note, names), version: '', date: event.created_at, sats, replies: [] };
}

/** A cap against abuse, not a design limit. It cuts at a space so a link or an npub is not cut in half. */
function clip(text: string): string {
  if (text.length <= MAX_TEXT) return text;
  const cut = text.slice(0, MAX_TEXT - 1);
  const space = cut.search(/\s\S*$/);
  return `${(space > MAX_TEXT / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

function thread(rows: FlatComment[]): AppComment[] {
  const byId = new Map(rows.map((row) => [row.id, { ...row, replies: [] as AppComment[] }]));
  const roots: AppComment[] = [];
  for (const node of byId.values()) {
    const parent = node.parent ? byId.get(node.parent) : undefined;
    if (parent && !wouldCycle(node.id, parent.id, byId)) parent.replies.push(node);
    else roots.push(node);
  }
  for (const node of byId.values()) node.replies.sort((a, b) => a.date - b.date);
  roots.sort((a, b) => b.date - a.date);
  return roots;
}

function wouldCycle(id: string, parentId: string, byId: Map<string, FlatComment>): boolean {
  const seen = new Set<string>();
  let current = parentId;
  while (current && !seen.has(current)) {
    if (current === id) return true;
    seen.add(current);
    current = byId.get(current)?.parent ?? '';
  }
  return false;
}
