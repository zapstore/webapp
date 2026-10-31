import { html } from '@webjsdev/core';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { appTile } from '#lib/utils/ui.ts';
import type { ActivityItem, StackCard } from '#modules/apps/types.ts';
import { satsLabel } from '#modules/apps/utils/format.ts';
import { ago } from '#lib/utils/time.ts';

/** Four app icons inside one tile. A stack with fewer apps leaves plain slots. */
export function stackTile(apps: StackCard['apps'], px: number, eager = false) {
  const gap = Math.max(2, Math.round(px * 0.06));
  const inner = Math.floor((px - gap * 3) / 2);
  const box = `width:${px}px;height:${px}px;padding:${gap}px;gap:${gap}px`;
  return html`
    <span class="grid shrink-0 grid-cols-2 content-start rounded-[22%] bg-surface-2 [corner-shape:squircle]" style=${box} aria-hidden="true">
      ${[0, 1, 2, 3].map((i) => {
        const app = apps[i];
        const style = `width:${inner}px;height:${inner}px`;
        return app?.icon
          ? html`<img src=${app.icon} alt="" width=${inner} height=${inner} loading=${eager ? 'eager' : 'lazy'} decoding="async" class="rounded-[28%] bg-surface-3 object-cover" style=${style}>`
          : html`<span class="rounded-[28%] bg-surface-3/70" style=${style}></span>`;
      })}
    </span>
  `;
}

export function stackHref(stack: Pick<StackCard, 'curator' | 'id'>): string {
  return `/stacks/${stack.curator.npub}/${encodeURIComponent(stack.id)}`;
}

/** A stack: its tile, name, a line about it, and who curated it. A list of catalog stacks leaves the curator out, since its heading names it. */
export function stackItem(stack: StackCard, curator = true, eager = false, plate = 'hover:bg-surface-1') {
  return html`
    <a href=${stackHref(stack)} data-webjs-frame="_top" class="-mx-3 flex items-center gap-3.5 rounded-md px-3 py-2.5 transition-colors duration-140 ${plate}">
      ${stackTile(stack.apps, 80, eager)}
      <span class="min-w-0 flex-1">
        <b class="block truncate text-body leading-[1.35] font-semibold">${stack.name}</b>
        <small class="mt-0.5 block truncate text-body-sm leading-[1.45] text-text-2">${stack.description || `${stack.count} ${stack.count === 1 ? 'app' : 'apps'}`}</small>
        ${curator ? html`<span class="mt-1.5 flex min-w-0 items-center gap-1.5 text-caption text-text-3">
          ${avatar(stack.curator.name, stack.curator.picture, 16)}
          <span class="truncate">${stack.curator.name}</span>
        </span>` : ''}
      </span>
    </a>
  `;
}

/** Where the shelf ends: it takes the place of one more stack, and leads to all of them. */
export function seeAllStacks() {
  return html`
    <a href="/stacks" data-webjs-frame="_top" class="-mx-3 flex items-center gap-3.5 rounded-md px-3 py-2.5 transition-colors duration-140 hover:bg-surface-1">
      <span class="grid size-20 shrink-0 place-items-center rounded-[22%] bg-surface-2 text-text-2 [corner-shape:squircle]" aria-hidden="true">${icon('arrow-right', 'size-6')}</span>
      <span class="min-w-0 flex-1">
        <b class="block truncate text-body leading-[1.35] font-semibold">See all</b>
        <small class="mt-0.5 block truncate text-body-sm leading-[1.45] text-text-2">Every stack on Zapstore</small>
      </span>
    </a>
  `;
}

/** The avatar and the app icon in an activity entry share one size. */
const ICON = 20;

/** The newest comments and zaps. The person leads: their picture, then what they did and to which app, then the note. */
export function activityList(items: ActivityItem[]) {
  if (items.length === 0) return html`<p class="mt-4 rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2">No recent comments or zaps.</p>`;
  return html`
    <ul class="mt-3 border-t border-line">
      ${items.map((item) => html`
        <li data-key=${item.id} class="border-b border-line">
          <a href=${item.stack ? item.stack.href : `/apps/${encodeURIComponent(item.app.ident)}#activity`} class="-mx-3 flex gap-2.5 rounded-md px-3 py-3.5 transition-colors duration-140 hover:bg-surface-1">
            <span class="mt-px">${avatar(item.who.name, item.who.picture, ICON)}</span>
            <span class="min-w-0 flex-1">
              <span class="flex items-baseline justify-between gap-3">
                <span class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-body leading-[1.35]">
                  <b class="max-w-full truncate font-semibold">${item.who.name}</b>
                  ${item.stack
                    ? html`
                      <span class="text-text-2">updated the stack</span>
                      <span class="inline-flex min-w-0 items-center gap-1.5">
                        ${stackTile(item.stack.apps, ICON)}
                        <b class="truncate font-semibold">${item.stack.name}</b>
                      </span>`
                    : html`
                      ${item.sats > 0
                        ? html`<span class="text-text-2">zapped</span><span class="inline-flex shrink-0 items-center gap-1 font-semibold text-warning tabular-nums">${icon('zap', 'size-3.5')}${satsLabel(item.sats)}</span><span class="text-text-2">to</span>`
                        : html`<span class="text-text-2">commented on</span>`}
                      <span class="inline-flex min-w-0 items-center gap-1.5">
                        ${appTile({ ident: item.app.ident, name: item.app.name, icon: item.app.icon }, ICON)}
                        <b class="truncate font-semibold">${item.app.name}</b>
                      </span>`}
                </span>
                <time datetime=${new Date(item.createdAt * 1000).toISOString()} class="shrink-0 text-caption text-text-3">${ago(item.createdAt)}</time>
              </span>
              ${item.text ? html`<span class="mt-1.5 line-clamp-3 block text-body leading-[1.5] text-text-2 [overflow-wrap:anywhere]">${item.text}</span>` : ''}
            </span>
          </a>
        </li>
      `)}
    </ul>
  `;
}
