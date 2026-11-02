import { WebComponent, html, signal } from '@webjsdev/core';
import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { buttonClass } from '#lib/utils/ui.ts';
import type { ActivityItem } from '#modules/apps/types.ts';
import type { Feed, FeedState } from '#modules/apps/utils/activity-feed.ts';
import { idle, nearScreen } from '#modules/apps/utils/lazy.ts';
import { activityList } from '#modules/apps/utils/ui/browse.ts';

const NOTE = 'mt-4 flex items-center gap-3 rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2';
/** Start reading when the section is this far below the screen. */
const NEAR = '1000px';

/**
 * The newest comments and zaps across apps, read in the browser from the same copy the app page's
 * comments read, so a comment seen here is on its app's page at once, and the other way round. The
 * stacks come from the site, which holds them: they are not comments or zaps. `author` keeps one key's.
 * `address` keeps comments and zaps on one coordinate, such as a stack. The page around it is cached
 * and public, so nothing here is on the first paint's path.
 */
class ActivityFeed extends WebComponent({ catalog: String, relay: String, stacks: String, author: String, address: String }) {
  private state = signal<FeedState | null>(null);
  private feed: Feed | undefined;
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
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.gone = true;
    this.near?.stop();
    this.feed?.stop();
    this.feed = undefined;
  }

  render() {
    const s = this.state.get();
    return html`<div aria-busy=${s?.settled ? 'false' : 'true'}>${body(s, () => this.feed?.more(), !this.author)}</div>`;
  }
}
ActivityFeed.register('activity-feed');

/** The stacks the page hands over. A damaged value is no stacks. */
function parse(text: string): ActivityItem[] {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter((item): item is ActivityItem => !!item && typeof item === 'object' && typeof item.id === 'string') : [];
  } catch {
    return [];
  }
}

function body(s: FeedState | null, more: () => void, who: boolean) {
  if (s && s.items.length) {
    return html`
      ${activityList(s.items, who)}
      ${s.unreachable ? html`<p class="mt-3 text-caption text-text-3" role="status">Saved on this device. Couldn’t reach the relays.</p>` : ''}
      ${s.canMore && s.settled ? html`<div class="mt-6"><button type="button" class=${buttonClass('outline', 'md')} ?disabled=${s.loadingMore} @click=${more}>${s.loadingMore ? 'Loading…' : 'Load more'}</button></div>` : ''}
    `;
  }
  if (!s?.settled) return html`<p class=${NOTE} role="status">${icon('chat', 'size-5 text-text-3')}Loading activity…</p>`;
  if (s.unreachable) return html`<p class=${NOTE} role="status">${icon('chat', 'size-5 text-text-3')}Couldn’t reach the relays. Try again in a moment.</p>`;
  return activityList([]);
}
