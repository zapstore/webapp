import { html } from '@webjsdev/core';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { appRow, appTile } from '#lib/utils/ui.ts';
import type { ActivityItem, StackCard } from '#modules/apps/types.ts';
import { satsLabel } from '#modules/apps/utils/format.ts';
import { shortNpub } from '#lib/utils/npub.ts';
import { ago } from '#lib/utils/time.ts';

/** The pile's slot. Android's shelf tile is 32 dp on a 16 sp body; the web body is 17 px. */
const STACK_TILE = 36;
/** A stack card's plate: one step up from the page, and one more on hover. On a surface-1 panel use {@link STACK_PLATE_RAISED}. */
export const STACK_PLATE = 'bg-surface-1 hover:bg-surface-2';
export const STACK_PLATE_RAISED = 'bg-surface-2 hover:bg-surface-3';

/** The pile's icon, as a fraction of the slot; a lone icon is larger. */
const PILE_ICON = 0.62;
const PILE_LONE = 0.78;
/** Each icon covers half of the one behind it; the upper row and the right column sit a quarter-icon in. */
const PILE_STEP = 0.5;
const PILE_SHIFT = 0.25;
/** The slot is as wide as a four-icon pile, so rows of stacks line up whatever their size. */
const PILE_SLOT = PILE_ICON * (1 + PILE_STEP + PILE_SHIFT);

/**
 * Up to four app icons, two over two, as on Android. The first app is in front at the bottom left and each icon covers
 * half of the one behind it, to the right and above. A canvas ring keeps them from melting together, and their
 * saturation is a quarter down so a pile reads quieter than a single app icon. `px` is the size the tile was drawn at
 * as a grid, so the slot is about a tenth wider.
 */
export function stackTile(apps: StackCard['apps'], px: number, eager = false) {
  const shown = apps.filter((app) => app?.icon).slice(0, 4);
  const slot = Math.round(px * PILE_SLOT);
  const wrap = `width:${slot}px;height:${slot}px`;
  if (shown.length === 0) {
    const size = Math.round(px * PILE_ICON);
    return html`<span class="grid shrink-0 place-items-center" style=${wrap} aria-hidden="true"><span class="rounded-[22%] bg-surface-2 [corner-shape:squircle]" style=${`width:${size}px;height:${size}px`}></span></span>`;
  }
  const icon = Math.round(px * (shown.length === 1 ? PILE_LONE : PILE_ICON));
  const rows = shown.length > 2 ? 2 : 1;
  const cols = shown.length > 1 ? 2 : 1;
  const step = icon * PILE_STEP;
  const drop = cols > 1 ? icon * PILE_SHIFT : 0;
  const shift = rows > 1 ? icon * PILE_SHIFT : 0;
  const width = icon + step * (cols - 1) + shift;
  const height = icon + step * (rows - 1) + drop;
  const place = (index: number) => (shown.length <= 2 ? { col: index, row: 0 } : index <= 1 ? { col: index, row: 1 } : { col: index - 2, row: 0 });
  // Drawn upper row first and right before left, so the bottom-left icon ends on top.
  const order = shown.map((_, index) => index).sort((a, b) => place(a).row - place(b).row || place(b).col - place(a).col);
  return html`
    <span class="grid shrink-0 place-items-center" style=${wrap} aria-hidden="true">
      <span class="relative block" style=${`width:${width}px;height:${height}px`}>
        ${order.map((index) => {
          const { col, row } = place(index);
          const left = step * col + (row === 0 ? shift : 0);
          const top = step * row + (col === 0 ? drop : 0);
          return html`<img src=${shown[index].icon} alt="" width=${icon} height=${icon} loading=${eager ? 'eager' : 'lazy'} decoding="async"
            class="absolute rounded-[22%] bg-surface-3 object-cover shadow-[0_0_0_1px_var(--color-canvas)] saturate-[0.75] [corner-shape:squircle]"
            style=${`width:${icon}px;height:${icon}px;left:${left}px;top:${top}px`}>`;
        })}
      </span>
    </span>
  `;
}

export function stackHref(stack: Pick<StackCard, 'curator' | 'id'>): string {
  return `/stacks/${stack.curator.npub}/${encodeURIComponent(stack.id)}`;
}

/**
 * A stack card, the one Android draws on Home, a profile, the Stacks list and a stack page: a filled plate, the icon
 * pile and the name over up to two lines. It never carries the stack's description. `count` adds "N apps" under the
 * name and `curator` adds who made it; the shelf leaves both out.
 */
export function stackItem(stack: StackCard, curator = true, eager = false, plate = STACK_PLATE, count = false) {
  return html`
    <a href=${stackHref(stack)} data-webjs-frame="_top" class="flex h-full min-h-[60px] items-center gap-3 rounded-md p-2.5 transition-colors duration-140 ${plate}">
      ${stackTile(stack.apps, STACK_TILE, eager)}
      <span class="min-w-0 flex-1">
        <b class="line-clamp-2 text-body leading-[1.3] font-semibold [overflow-wrap:anywhere]">${stack.name}</b>
        ${count ? html`<small class="mt-0.5 block truncate text-caption text-text-3">${stack.count} ${stack.count === 1 ? 'app' : 'apps'}</small>` : ''}
        ${curator ? html`<span class="mt-1 flex min-w-0 items-center gap-1.5 text-caption text-text-3">
          ${avatar(stack.curator.name, stack.curator.picture, 16)}
          <span class="truncate">${stack.curator.name}</span>
        </span>` : ''}
      </span>
    </a>
  `;
}

/** The avatar and the app icon in an activity entry share one size. */
const ICON = 21;
/** Where the main feed's note starts: beside the avatar, past the row gap. */
const NOTE_INDENT = 'pl-[31px]';

/**
 * The newest comments and zaps. A person leads with their avatar and name, then "on" and the app; the catalog's own
 * key reads "The catalog". A zap leads with its amount in place of a name, then "to" and the app. A stack update reads
 * "<name> updated [tile] <stack>". The note is one italic line. On a person's own page (`who` false) nobody is named
 * and the verb leads ("Commented on", "Updated"). `catalogNpub` is the catalog key's npub, when the caller knows it.
 * `mine` is the signed-in key reading its own profile: its own rows read "You", and rows after `since` carry a dot.
 */
export function activityList(items: ActivityItem[], who = true, catalogNpub = '', mine?: { npub: string; since: number }) {
  const lead = (text: string) => who ? text : `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
  if (items.length === 0) return html`<p class="mt-4 rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2">No recent comments or zaps.</p>`;
  const name = (item: ActivityItem) => mine && item.who.npub === mine.npub ? 'You' : catalogNpub && item.who.npub === catalogNpub ? 'The catalog' : item.who.name === shortNpub(item.who.npub) ? 'Someone' : item.who.name;
  const amount = (sats: number) => html`<span class="inline-flex shrink-0 items-center gap-1 font-semibold text-warning tabular-nums">${icon('zap', 'size-3.5')}${satsLabel(sats)}</span>`;
  const app = (item: ActivityItem) => html`
    <span class="inline-flex min-w-0 items-center gap-1.5">
      ${appTile({ ident: item.app.ident, name: item.app.name, icon: item.app.icon }, ICON)}
      <b class="truncate font-semibold">${item.app.name}</b>
    </span>`;
  const action = (item: ActivityItem) => {
    if (item.stack) {
      return html`
        ${who ? html`<b class="max-w-full truncate font-semibold">${name(item)}</b>` : ''}
        <span class="text-text-2">${lead('updated')}</span>
        <span class="inline-flex min-w-0 items-center gap-1.5">
          ${stackTile(item.stack.apps, ICON)}
          <b class="truncate font-semibold">${item.stack.name}</b>
        </span>`;
    }
    const zap = item.sats > 0;
    const person = who ? html`<b class="max-w-full truncate font-semibold">${name(item)}</b>` : '';
    if (zap) {
      // The name leads, then what they did. On a person's own page the verb leads.
      return html`
        ${person}
        <span class="text-text-2">${lead('zapped')}</span>
        ${amount(item.sats)}
        ${item.app.ident ? html`<span class="text-text-2">to</span>${app(item)}` : ''}`;
    }
    return html`
      ${person}
      ${item.app.ident
        ? html`<span class="text-text-2">${who ? 'on' : 'Commented on'}</span>${app(item)}`
        : html`<span class="text-text-2">${lead('commented')}</span>`}`;
  };
  return html`
    <ul class="mt-2">
      ${items.map((item) => item.release ? releaseEntry(item, item.release) : html`
        <li data-key=${item.id}>
          <a href=${item.stack ? item.stack.href : item.app.ident ? `/apps/${encodeURIComponent(item.app.ident)}${item.sats > 0 ? '#zaps' : '#activity'}` : '#activity'} class="-mx-3 flex gap-2.5 rounded-md px-3 py-3 transition-colors duration-140 hover:bg-surface-1">
            ${who ? html`<span class="mt-px">${avatar(item.who.name, item.who.picture, ICON)}</span>` : ''}
            <span class="min-w-0 flex-1">
              <span class="flex items-baseline justify-between gap-3">
                <span class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-body-sm leading-[1.35]">${action(item)}</span>
                <span class="flex shrink-0 items-center gap-1.5">
                  ${mine && item.who.npub !== mine.npub && item.createdAt > mine.since ? html`<span class="size-2 rounded-full bg-action" role="img" aria-label="New"></span>` : ''}
                  <time datetime=${new Date(item.createdAt * 1000).toISOString()} class="text-caption text-text-3">${ago(item.createdAt)}</time>
                </span>
              </span>
              ${item.text ? html`<span class="mt-1 line-clamp-1 text-body-sm leading-[1.5] text-text-2 italic [overflow-wrap:anywhere] ${who ? '' : NOTE_INDENT}">${item.text}</span>` : ''}
            </span>
          </a>
        </li>
      `)}
    </ul>
  `;
}

/** The time at the right of a row, level with its first line. */
export function rowTime(seconds: number) {
  return html`<time datetime=${new Date(seconds * 1000).toISOString()} class="shrink-0 self-start text-caption leading-6 text-text-3">${ago(seconds)}</time>`;
}

/** A release in the feed: the app row of the Releases list, with the time at the right. */
function releaseEntry(item: ActivityItem, release: NonNullable<ActivityItem['release']>) {
  return appRow({ ...item.app, summary: release.summary, version: release.version, ...(release.author ? { author: release.author } : {}) }, rowTime(item.createdAt));
}
