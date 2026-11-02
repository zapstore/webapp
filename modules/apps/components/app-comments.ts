import { WebComponent, html, signal } from '@webjsdev/core';
import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { versionPill } from '#lib/utils/ui.ts';
import type { AppComment, SocialState } from '#modules/apps/types.ts';
import { dateLabel, satsLabel } from '#modules/apps/utils/format.ts';
import { idle, nearScreen } from '#modules/apps/utils/lazy.ts';

const NOTE = 'mt-4 flex items-center gap-3 rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2';
const PILL = 'inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-label leading-4 font-medium text-warning tabular-nums';
/** Start reading when the section is this far below the screen. */
const NEAR = '1000px';

/**
 * Comments and zaps for an app, as one feed. A zap is an entry of its own: with a note of its own it
 * reads like a comment with the amount beside the name, without one it is a line with the amount.
 * The page around it is cached and public, so the browser opens the relay REQs after load.
 *
 * Nothing here is on the first paint's path. The relay code (`utils/social.ts` and the applesauce
 * bundle under it) is imported when the browser is idle, and the REQs open once the section is near
 * the screen. Until `settled` an empty feed means "not heard yet", after it "nothing there". The REQs
 * stay open, so new comments and zaps appear on their own.
 */
class AppComments extends WebComponent({ ident: String, coordinates: String, lists: String, recipients: String, relay: String, developer: Boolean }) {
  private state = signal<SocialState | null>(null);
  private stop: (() => void) | undefined;
  private near: { stop(): void } | undefined;
  private gone = false;

  constructor() {
    super();
    this.ident = '';
    this.coordinates = '';
    this.lists = '';
    this.recipients = '';
    this.relay = '';
    this.developer = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.gone = false;
    const coordinates = this.coordinates.split(',').filter(Boolean);
    if (!coordinates.length) return;
    const source = {
      relay: this.relay || CATALOG_RELAY_URL,
      ident: this.ident,
      coordinates,
      lists: this.lists.split(',').filter(Boolean),
      recipients: this.recipients.split(',').filter(Boolean),
    };
    // What the page already holds shows once the code is in. The relays are asked when the section is near.
    const near = nearScreen(this, NEAR);
    this.near = near;
    idle().then(() => import('../utils/social.ts')).then((social) => {
      if (!this.gone) this.stop = social.openSocial(source, (state) => this.state.set(state), near.ready);
    }, () => {
      if (!this.gone) this.state.set({ feed: [], comments: 0, zaps: 0, sats: 0, other: [], settled: true, unreachable: true });
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.gone = true;
    this.near?.stop();
    this.stop?.();
    this.stop = undefined;
  }

  render() {
    const s = this.state.get();
    return html`
      <div aria-busy=${s?.settled ? 'false' : 'true'}>
        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="activity-heading" class="text-title-2">Activity</h2>
          ${s && (s.settled || s.feed.length > 0) ? tally(s, this.developer) : ''}
        </div>
        ${feed(s)}
        ${elsewhere(s)}
      </div>
    `;
  }
}
AppComments.register('app-comments');

function plural(n: number, one: string): string {
  return `${n} ${one}${n === 1 ? '' : 's'}`;
}

/** `82 comments · 94 zaps · ⚡ 1.2M sats`, with where the sats went. A count of zero is left out, and with nothing at all there is no line. */
function tally(s: SocialState, developer: boolean) {
  const parts = [
    s.comments > 0 ? html`<span>${plural(s.comments, 'comment')}</span>` : '',
    s.zaps > 0 ? html`<span>${plural(s.zaps, 'zap')}</span>` : '',
    s.sats > 0 ? html`
      <span class="inline-flex items-center gap-1 font-medium text-warning">${icon('zap', 'size-3.5')}${satsLabel(s.sats)}</span>
      ${developer ? html`<span>to the developer</span>` : ''}
    ` : '',
  ].filter((part) => part !== '');
  if (parts.length === 0) return '';
  return html`
    <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-text-3 tabular-nums">
      ${parts.map((part, i) => html`${i > 0 ? html`<span aria-hidden="true">·</span>` : ''}${part}`)}
    </p>
  `;
}

/** Comments and zaps, newest first, with what the relays have not said yet. */
function feed(s: SocialState | null) {
  const comments = s?.feed ?? [];
  if (comments.length) {
    return html`
      <ul class="mt-4 border-t border-line">${comments.map((entry) => item(entry, 0))}</ul>
      ${s?.unreachable ? html`<p class="mt-3 text-caption text-text-3" role="status">Saved on this device. Couldn’t reach the relays.</p>` : ''}
    `;
  }
  if (!s?.settled) return html`<p class=${NOTE} role="status">${icon('chat', 'size-5 text-text-3')}Loading activity…</p>`;
  if (s.unreachable) return html`<p class=${NOTE} role="status">${icon('chat', 'size-5 text-text-3')}Couldn’t reach the relays. Try again in a moment.</p>`;
  return html`<p class=${NOTE}>${icon('chat', 'size-5 text-text-3')}No activity yet.</p>`;
}

/**
 * Comments on this app's id from another coordinate, such as another catalog's: a second list under the first,
 * with its own heading. It is drawn only once there is one, so most apps show nothing here.
 */
function elsewhere(s: SocialState | null) {
  const comments = s?.other ?? [];
  if (!comments.length) return '';
  return html`
    <h3 id="other-comments-heading" class="mt-10 text-title-4">Other comments</h3>
    <p class="mt-1 text-caption text-text-3">Written on this app’s id elsewhere, such as in another catalog.</p>
    <ul class="mt-3 border-t border-line" aria-labelledby="other-comments-heading">${comments.map((entry) => item(entry, 0))}</ul>
  `;
}

/** The picture and name, linked to the author's profile page here. */
function author(c: AppComment) {
  const who = html`${avatar(c.author, c.avatar, 28)}<b class="truncate font-semibold group-hover:underline">${c.author}</b>`;
  return c.npub
    ? html`<a href=${`/profile/${c.npub}`} class="group flex min-w-0 items-center gap-2.5">${who}</a>`
    : html`<span class="group flex min-w-0 items-center gap-2.5">${who}</span>`;
}

function zapPill(sats: number) {
  return html`<span class=${PILL}>${icon('zap', 'size-3')}${satsLabel(sats)}</span>`;
}

function item(c: AppComment, depth: number): ReturnType<typeof html> {
  const zapOnly = c.sats > 0 && !c.text;
  return html`
    <li class=${depth === 0 ? `border-b border-line ${zapOnly ? 'py-3' : 'py-4'}` : 'pt-3'}>
      <article>
        <div class="flex items-center justify-between gap-3 text-body-sm">
          <span class="flex min-w-0 items-center gap-2.5">
            ${author(c)}
            ${zapOnly ? html`<span class="shrink-0 text-text-3">zapped</span>${zapPill(c.sats)}` : ''}
            ${c.sats > 0 && c.text ? zapPill(c.sats) : ''}
            ${c.version ? versionPill(c.version) : ''}
          </span>
          <span class="shrink-0 text-caption text-text-3 tabular-nums">${dateLabel(c.date)}</span>
        </div>
        ${c.text ? html`<div class="mt-2 min-w-0 pl-[38px] text-body leading-[1.5] text-text [overflow-wrap:anywhere]">${c.body}</div>` : ''}
      </article>
      ${c.replies.length ? html`<ul class="${depth < 4 ? 'ml-[13px] border-l border-line pl-4' : ''}">${c.replies.map((reply) => item(reply, depth + 1))}</ul>` : ''}
    </li>
  `;
}
