import { WebComponent, html, signal } from '@webjsdev/core';
import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { npubEncode } from '#lib/utils/npub.ts';
import { buttonClass } from '#lib/utils/ui.ts';
import { whoAmI } from '#modules/admin/utils/account.ts';
import { markSeen, readSeen } from '#modules/admin/utils/inbox-seen.ts';
import type { ActivityItem } from '#modules/apps/types.ts';
import type { Feed, FeedState } from '#modules/apps/utils/activity-feed.ts';
import { idle, nearScreen } from '#modules/apps/utils/lazy.ts';
import { activityList } from '#modules/apps/utils/ui/browse.ts';

const NOTE = 'mt-4 flex items-center gap-3 rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2';
/** Start reading when the section is this far below the screen. */
const NEAR = '1000px';
/** Rows the page shows before the browser has read the comments and zaps, as the feed shows at first. */
const FIRST = 20;
/** Replies and zaps asked of the inbox: enough to cover every page of the feed the visitor can open. */
const INBOX = 80;

/** What others sent to the signed-in key, shown among its own activity on its profile. */
interface Received {
  npub: string;
  since: number;
  items: ActivityItem[];
}

/**
 * The newest comments and zaps across apps, read in the browser from the same copy the app page's
 * comments read, so a comment seen here is on its app's page at once, and the other way round. The
 * releases and stacks come from the site, which holds them: they are not comments or zaps, and they are in the page, so they show before the browser has read anything. `author` keeps one key's.
 * `address` keeps comments and zaps on one coordinate, such as a stack. The page around it is cached
 * and public, so nothing here is on the first paint's path.
 *
 * When the signed-in key is `author`, this is its one Activity: what others sent to it (replies, comments and zaps on its
 * apps) joins its own comments and zaps in one timeline, and what arrived since it last looked carries a dot. Opening the
 * profile marks it all seen, so the header's dot goes out. Anyone else sees the public feed alone. */
class ActivityFeed extends WebComponent({ catalog: String, relay: String, stacks: String, author: String, address: String }) {
  private state = signal<FeedState | null>(null);
  private received = signal<Received | null>(null);
  private feed: Feed | undefined;
  private inbox: { stop(): void } | undefined;
  private near: { stop(): void } | undefined;
  private gone = false;

  constructor() {
    super();
    this.catalog = '';
    this.relay = '';
    this.stacks = '[]';
    this.author = '';
    this.address = '';
  }

  connectedCallback() {
    super.connectedCallback();
    this.gone = false;
    if (!this.catalog) return;
    const source = {
      relay: this.relay || CATALOG_RELAY_URL,
      catalog: this.catalog,
      stacks: parse(this.stacks),
      author: this.author,
      address: this.address,
    };
    const near = nearScreen(this, NEAR);
    this.near = near;
    idle().then(() => import('../utils/activity-feed.ts')).then((feed) => {
      if (!this.gone) this.feed = feed.openFeed(source, feed.shownFromSite, (state) => this.state.set(state), near.ready);
    }, () => {
      if (!this.gone) this.state.set({ items: source.stacks, canMore: false, loadingMore: false, settled: true, unreachable: true });
    });
    if (this.author) void this.openInbox();
  }

  /** Joins what others sent to the signed-in key, when this is its own profile. */
  private async openInbox() {
    const me = await whoAmI();
    if (this.gone || !me || me.pubkey !== this.author) return;
    const since = readSeen(me.pubkey);
    try {
      const feed = await import('../utils/activity-feed.ts');
      if (this.gone) return;
      this.inbox = feed.openInbox({ relay: this.relay || CATALOG_RELAY_URL, me: me.pubkey }, feed.shownFromSite, (items) => {
        this.received.set({ npub: me.npub, since, items });
        if (items[0]) markSeen(me.pubkey, items[0].createdAt);
      }, INBOX);
    } catch {
      this.received.set({ npub: me.npub, since, items: [] });
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.gone = true;
    this.near?.stop();
    this.feed?.stop();
    this.feed = undefined;
    this.inbox?.stop();
    this.inbox = undefined;
  }

  render() {
    const s = this.state.get();
    return html`<div aria-busy=${s?.settled ? 'false' : 'true'}>${body(s, () => this.feed?.more(), !this.author || !!this.received.get(), this.catalog, parse(this.stacks), this.received.get())}</div>`;
  }
}
ActivityFeed.register('activity-feed');

/** The releases and stacks the page hands over. A damaged value is none. */
function parse(text: string): ActivityItem[] {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter((item): item is ActivityItem => !!item && typeof item === 'object' && typeof item.id === 'string') : [];
  } catch {
    return [];
  }
}

/** `seed` is what the site handed over: it is what shows until the browser has the rest, so the first paint is not empty. */
function body(s: FeedState | null, more: () => void, who: boolean, catalog: string, seed: ActivityItem[], got: Received | null) {
  const mine = got ? { npub: got.npub, since: got.since } : undefined;
  if (got && s) {
    // One timeline: what others sent in between what the key did. Received rows older than the last own row wait until Load more reaches them.
    const own = s.items;
    const edge = s.canMore ? (own.at(-1)?.createdAt ?? 0) : 0;
    const ids = new Set(own.map((item) => item.id));
    const merged = [...own, ...got.items.filter((item) => item.createdAt >= edge && !ids.has(item.id))].sort((a, b) => b.createdAt - a.createdAt);
    const sent = new Set(got.items.map((item) => item.id));
    const fresh = merged.filter((item) => sent.has(item.id) && item.createdAt > got.since).length;
    return html`
      ${fresh ? html`<p class="mt-2 text-body-sm text-text-2" role="status"><b class="font-semibold text-text">${fresh} new</b> since you last looked</p>` : ''}
      ${s.settled && got.items.length === 0 ? html`<p class="mt-2 text-body-sm text-text-3">Replies to your comments, and comments and zaps on your apps, show up here with your own.</p>` : ''}
      ${activityList(merged, true, catalogNpub(catalog), mine)}
      ${s.unreachable ? html`<p class="mt-3 text-caption text-text-3" role="status">Saved on this device. Couldn’t reach the relays.</p>` : ''}
      ${s.canMore ? html`<div class="mt-6"><button type="button" class=${buttonClass('outline', 'md')} ?disabled=${s.loadingMore} @click=${more}>${s.loadingMore ? 'Loading…' : 'Load more'}</button></div>` : ''}
    `;
  }
  if (s && s.items.length) {
    return html`
      ${activityList(s.items, who, catalogNpub(catalog), mine)}
      ${s.unreachable ? html`<p class="mt-3 text-caption text-text-3" role="status">Saved on this device. Couldn’t reach the relays.</p>` : ''}
      ${s.canMore && s.settled ? html`<div class="mt-6"><button type="button" class=${buttonClass('outline', 'md')} ?disabled=${s.loadingMore} @click=${more}>${s.loadingMore ? 'Loading…' : 'Load more'}</button></div>` : ''}
    `;
  }
  if (!s?.settled) return seed.length ? activityList([...seed].sort((a, b) => b.createdAt - a.createdAt).slice(0, FIRST), who, catalogNpub(catalog)) : html`<p class=${NOTE} role="status">${icon('chat', 'size-5 text-text-3')}Loading activity…</p>`;
  if (s.unreachable) return html`<p class=${NOTE} role="status">${icon('chat', 'size-5 text-text-3')}Couldn’t reach the relays. Try again in a moment.</p>`;
  return activityList([]);
}

function catalogNpub(pubkey: string): string {
  try {
    return npubEncode(pubkey);
  } catch {
    return '';
  }
}
