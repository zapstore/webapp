import { html } from '@webjsdev/core';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import type { IconName } from '#lib/utils/icons.ts';

/** 1200px content column with 20px gutters on phones and 32px from 721px up. */
export const CONTAINER = 'mx-auto w-[min(100%_-_40px,1200px)] md:w-[min(100%_-_64px,1200px)]';

type ButtonVariant = 'primary' | 'outline' | 'tonal';
type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_BASE = 'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border font-semibold transition-[background-color,border-color,transform] duration-140 ease-out active:scale-[0.98]';
const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-action text-white hover:bg-action-hover active:bg-action-pressed',
  outline: 'border-line-strong text-text hover:border-white/22 hover:bg-surface-2',
  tonal: 'border-transparent bg-surface-3 text-text hover:bg-surface-4',
};
const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-10 rounded-control px-[13px] text-body-sm md:h-8',
  md: 'h-11 rounded-control px-[18px] text-body md:h-10',
  lg: 'h-[52px] rounded-control px-[26px] text-body-lg',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = '') {
  return `${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${extra}`;
}

/** A 20px in-flow card: surface-1, hairline, inset top highlight. The caller sets the padding. */
export const CARD = 'rounded-lg border border-line bg-surface-1 shadow-card';
export const CARD_TITLE = 'text-title-4';

/** A link inside running text: action-text with a faint underline that firms on hover. */
export const LINK = 'text-action-text underline decoration-action-text/40 underline-offset-3 transition-colors duration-140 hover:decoration-current';

/**
 * A centered sheet over a blurred scrim, for a native popover. The caller sets its width.
 * The popover does not scroll. A transformed top-layer box drops the touch on phones and the
 * page behind it moves. The content sits in {@link OVERLAY_SCROLL}.
 */
export const OVERLAY = `relative m-auto hidden max-h-[calc(100dvh_-_24px)] flex-col overflow-hidden rounded-xl border border-line-strong bg-surface-1 p-0 text-text shadow-float
  opacity-0 translate-y-3 scale-[0.98] transition-[opacity,translate,scale,display,overlay] duration-220 ease-expo transition-discrete
  open:flex open:opacity-100 open:translate-y-0 open:scale-100 starting:open:opacity-0 starting:open:translate-y-3 starting:open:scale-[0.98]
  backdrop:bg-black/0 backdrop:backdrop-blur-none backdrop:transition-[background-color,backdrop-filter,display,overlay] backdrop:duration-220 backdrop:transition-discrete
  open:backdrop:bg-black/60 open:backdrop:backdrop-blur-[6px] starting:open:backdrop:bg-black/0 starting:open:backdrop:backdrop-blur-none`;

/** The scrolling part of an overlay. The sheet and its close button stay put. */
export const OVERLAY_SCROLL = 'min-h-0 overflow-y-auto overscroll-contain';

/** The 36px round close button of an overlay. `cls` places it. */
export function closeButton(popover: string, cls: string) {
  return html`
    <button type="button" popovertarget=${popover} popovertargetaction="hide" aria-label="Close"
      class="z-10 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-inherit text-text-2 transition-colors duration-140 hover:bg-surface-3 hover:text-text ${cls}">
      ${icon('plus', 'size-5 rotate-45')}
    </button>
  `;
}

/** Inlined artwork decodes with the document. A remote URL stays lazy and does not block first paint. */
function iconTiming(src: string): { loading: 'eager' | 'lazy'; decoding: 'sync' | 'async' } {
  return src.startsWith('data:')
    ? { loading: 'eager', decoding: 'sync' }
    : { loading: 'lazy', decoding: 'async' };
}

/**
 * App artwork on a 22% tile. Falls back to the initial on surface-3 when the listing has no icon.
 * Keyed by app id so a soft nav replaces the node. An inlined icon paints with that node.
 * A remote URL stays lazy: rewriting `src` keeps the previous icon until the next one downloads.
 */
export function appTile(app: { ident: string; name: string; icon: string }, px: number, cls = '') {
  const box = `shrink-0 rounded-[22%] [corner-shape:squircle] ${cls}`;
  const size = `width:${px}px;height:${px}px`;
  if (app.icon) {
    const timing = iconTiming(app.icon);
    // The layout drops the source of a picture that fails to load. The initial then shows in its place.
    const letter = `font-size:${Math.round(px * 0.4)}px`;
    return html`<span data-key=${app.ident} class="${box} relative inline-grid place-items-center bg-surface-3 shadow-[inset_0_0_0_1px_rgb(255_255_255/6%)] [&:has(>img:not([src]))>b]:block" style=${size}><b class="hidden font-semibold text-text-2" style=${letter} aria-hidden="true">${app.name.slice(0, 1)}</b><img src=${app.icon} alt="" width=${px} height=${px} loading=${timing.loading} decoding=${timing.decoding} class="absolute inset-0 size-full rounded-[inherit] object-cover [corner-shape:inherit]"></span>`;
  }
  return html`<span data-key=${app.ident} class="${box} grid place-items-center bg-surface-3 font-semibold text-text-2" style=${`${size};font-size:${Math.round(px * 0.4)}px`} aria-hidden="true">${app.name.slice(0, 1)}</span>`;
}

const PILL_VERSION_MAX = 16;

/** A version short enough for the pill: build metadata (`+45`) dropped, then cut past 16 characters. */
export function pillText(version: string): string {
  const core = version.split('+')[0] || version;
  return core.length <= PILL_VERSION_MAX ? core : `${core.slice(0, PILL_VERSION_MAX - 1)}…`;
}

/** Every version number sits in the navy pill, one size everywhere; a pair reads current ▸ next. */
export function versionPill(version: string, next = '') {
  const spoken = next ? `${version} to ${next}` : version;
  return html`
    <span aria-label=${spoken} class="inline-flex h-6 shrink-0 items-center gap-1.5 self-center rounded-full bg-brand px-2.5 align-middle text-2xs leading-none font-[680] whitespace-nowrap text-white tabular-nums">
      <span aria-hidden="true" class="inline-flex items-center gap-1.5">${pillText(version)}${next ? html`<svg viewBox="0 0 8 8" class="size-[7px] shrink-0 text-white/70"><path d="M1.5 0.5 7 4 1.5 7.5Z" fill="currentColor"/></svg>${pillText(next)}` : ''}</span>
    </span>
  `;
}

/**
 * A header or admin-bar link. The current page gets a bar as wide as the label, close
 * under the text. Links have no hover effect. Those bars stay across soft navigations, so it follows aria-current.
 */
export const NAV_CURRENT = "relative inline-flex items-center rounded-md px-2.5 py-[7px] text-caption font-[560] whitespace-nowrap text-text-2 aria-[current=page]:text-text aria-[current=page]:after:absolute aria-[current=page]:after:right-2.5 aria-[current=page]:after:bottom-[3px] aria-[current=page]:after:left-2.5 aria-[current=page]:after:h-[2px] aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-current aria-[current=page]:after:content-['']";

/** A 30px interactive chip. Selected is the action tint with cobalt text and a 55% cobalt edge. */
export function chipClass(selected: boolean) {
  const base = 'inline-flex h-[30px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-caption font-medium transition-colors duration-140';
  return selected
    ? `${base} border-action/55 bg-action-tint text-action-text`
    : `${base} border-transparent bg-surface-2 text-text-2 hover:bg-surface-3 hover:text-text`;
}

/**
 * A catalog row: no box, a 14px hover plate, 48px tile, title and one-line description. The two text lines are 24px
 * each, so together they are exactly as tall as the tile, and the name, pill and byline share one centre line.
 * `plate` is the hover fill, one step up on a surface-1 panel. A release row adds the version pill after the title. A claimed app adds "by", the
 * author's 16px face and name. Nothing overflows: the title is the part that is cut (the face and "by" keep room), the
 * version pill is whole, and the author's name is shown whole or not at all, because that part is a one-line box
 * whose items wrap out of sight when they do not fit.
 */
export function appRow(app: { ident: string; name: string; icon: string; summary: string; version?: string; author?: { name: string; picture: string } }, trailing: unknown = '', plate = 'hover:bg-surface-1') {
  const author = app.author;
  return html`
    <li class="min-w-0" data-key=${app.ident}>
      <a href=${`/apps/${encodeURIComponent(app.ident)}`} data-webjs-frame="_top" class="-mx-3 flex items-center gap-3.5 rounded-md px-3 py-2.5 transition-colors duration-140 ${plate}">
        ${appTile(app, 48)}
        <span class="min-w-0 flex-1">
          <span class="flex h-6 items-center gap-2 text-body leading-6">
            <b class="min-w-0 truncate font-semibold">${app.name}</b>
            ${app.version ? versionPill(app.version) : ''}
            ${author
              ? html`<span class="flex h-6 min-w-[3rem] flex-1 flex-wrap gap-x-1.5 gap-y-4 overflow-hidden text-body-sm leading-6 text-text-2"><span class="flex shrink-0 items-center gap-1.5">by ${avatar(author.name, author.picture, 16)}</span><span class="shrink-0 truncate font-medium">${author.name}</span></span>`
              : ''}
          </span>
          <small class="block h-6 truncate text-body-sm leading-6 text-text-2">${app.summary}</small>
        </span>
        ${trailing}
      </a>
    </li>
  `;
}

export type BadgeTone = 'verified' | 'danger' | 'warning' | 'neutral';

const BADGE_TONES: Record<BadgeTone, string> = {
  verified: 'bg-verified-tint text-verified',
  danger: 'bg-danger-tint text-danger',
  warning: 'bg-warning-tint text-warning',
  neutral: 'bg-surface-2 text-text-2',
};
const BADGE_ICONS: Partial<Record<BadgeTone, IconName>> = { verified: 'check', danger: 'close' };

/** A 26px semantic badge. It always carries words; good facts check, warnings lead with ⚠️, errors cross. */
export function badge(label: string, tone: BadgeTone = 'neutral', size: 'sm' | 'md' = 'md') {
  const box = size === 'sm' ? 'h-6 gap-1 px-2.5 text-label' : 'h-[26px] gap-1.5 px-3 text-caption';
  const glyph = BADGE_ICONS[tone];
  const lead = tone === 'warning'
    ? html`<span aria-hidden="true" class="text-[0.8em] leading-none">⚠️</span>`
    : glyph ? icon(glyph, size === 'sm' ? 'size-3' : 'size-3.5', 2.4) : '';
  return html`<span class="inline-flex shrink-0 items-center rounded-full font-semibold whitespace-nowrap ${box} ${BADGE_TONES[tone]}">${lead}${label}</span>`;
}

/** A count beside a heading: a tiny round badge on surface-2, as wide as its digits need. */
export function countBadge(count: number) {
  return html`<span class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-2 px-1.5 text-label leading-none font-semibold text-text-2 tabular-nums">${count}</span>`;
}

/** A security fact as a badge: verified when good for the user, a warning when bad, neutral when neither. Never red. */
export function factBadge(pill: { label: string; tone: 'good' | 'bad' | 'neutral' }, size: 'sm' | 'md' = 'md') {
  return badge(pill.label, pill.tone === 'good' ? 'verified' : pill.tone === 'bad' ? 'warning' : 'neutral', size);
}

const MARK_PATH = 'M18.8379 13.9711L8.84956 0.356086C8.30464 -0.386684 7.10438 0.128479 7.30103 1.02073L9.04686 8.94232C9.16268 9.46783 8.74887 9.96266 8.19641 9.9593L0.871032 9.91477C0.194934 9.91066 -0.223975 10.6293 0.126748 11.1916L7.69743 23.3297C7.99957 23.8141 7.73264 24.4447 7.16744 24.5816L5.40958 25.0076C4.70199 25.179 4.51727 26.0734 5.10186 26.4974L12.4572 31.8326C12.9554 32.194 13.6711 31.9411 13.8147 31.3529L15.8505 23.0152C16.0137 22.3465 15.3281 21.7801 14.6762 22.0452L13.0661 22.7001C12.5619 22.9052 11.991 22.6092 11.8849 22.0877L10.7521 16.5224C10.6486 16.014 11.038 15.5365 11.5704 15.5188L18.1639 15.2998C18.8529 15.2769 19.2383 14.517 18.8379 13.9711Z';

/** Inlined so a page does not request `/public/mark.svg`. The file stays for the brand download. */
export function brandMark(px = 32, cls = '', label = '') {
  const width = Math.round(px * 19 / 32);
  const shape = html`<path d=${MARK_PATH} fill="white"/>`;
  if (label) {
    return html`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 19 32" fill="none" width=${width} height=${px} class="shrink-0 ${cls}" role="img" aria-label=${label}>${shape}</svg>`;
  }
  return html`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 19 32" fill="none" width=${width} height=${px} class="shrink-0 ${cls}" aria-hidden="true">${shape}</svg>`;
}

/** The verified-author seal: a blue scalloped badge with a white tick. */
export function verifiedMark(cls = 'size-[18px]') {
  return html`<svg viewBox="0 0 24 24" class="shrink-0 ${cls}" role="img" aria-label="Verified author"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" fill="#3d82d6"/><path d="m8.5 12.2 2.4 2.4 4.6-4.9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
