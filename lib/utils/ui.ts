import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';

/** 1200px content column with 20px gutters on phones and 32px from 721px up. */
export const CONTAINER = 'mx-auto w-[min(100%_-_40px,1200px)] md:w-[min(100%_-_64px,1200px)]';

/** Centered marketing section heading with an optional lead. */
export function sectionHead(id: string, title: unknown, lead: unknown = '') {
  return html`
    <div class="${CONTAINER} grid justify-items-center text-center">
      <h2 id=${id} class="text-headline font-semibold">${title}</h2>
      ${lead ? html`<p class="mt-4 max-w-[54ch] text-lg leading-[1.55] text-text-2">${lead}</p>` : ''}
    </div>
  `;
}

/** Fine noise over a section's glows so their gradients don't band. Place it after the glows. */
export function grain() {
  return html`<div class="pointer-events-none absolute inset-0 -z-10 bg-grain opacity-[0.07]" aria-hidden="true"></div>`;
}

/**
 * A curved top edge in the section's own fill that rises over the previous band, rimmed with cobalt light.
 * The section needs `relative isolate overflow-x-clip` and its own background class passed as `fill`.
 */
export function horizon(fill: string) {
  return html`
    <div class="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[152px] -translate-y-full overflow-hidden md:h-[176px]" aria-hidden="true">
      <div class="absolute inset-x-[-40%] top-[80px] h-[180px] rounded-[50%] ${fill} shadow-[0_-1px_0_rgb(115_170_237/20%),0_-24px_70px_-24px_rgb(75_138_214/22%)] md:inset-x-[-25%] md:h-[240px]"></div>
    </div>
  `;
}

type ButtonVariant = 'primary' | 'outline' | 'tonal' | 'inverse' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_BASE = 'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border font-semibold transition-[background-color,border-color,transform] duration-140 ease-out active:scale-[0.98]';
const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-action text-white hover:bg-action-hover active:bg-action-pressed',
  outline: 'border-line-strong text-text hover:border-white/22 hover:bg-surface-2',
  tonal: 'border-transparent bg-surface-3 text-text hover:bg-surface-4',
  inverse: 'border-transparent bg-white text-night hover:bg-white/90',
  ghost: 'border-white/40 text-white hover:border-white hover:bg-white/10',
};
const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-10 rounded-control px-[13px] text-sm md:h-8',
  md: 'h-11 rounded-control px-[18px] text-[15px] md:h-10',
  lg: 'h-[52px] rounded-md px-[26px] text-base',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = '') {
  return `${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${extra}`;
}

/** App artwork on a 22% tile. Falls back to the initial on surface-3 when the listing has no icon. */
export function appTile(app: { name: string; icon: string }, px: number, cls = '') {
  const box = `shrink-0 rounded-[22%] [corner-shape:squircle] ${cls}`;
  if (app.icon) {
    return html`<img src=${app.icon} alt="" width=${px} height=${px} loading="lazy" decoding="async" class="${box} bg-surface-3 object-cover shadow-[inset_0_0_0_1px_rgb(255_255_255/6%)]" style=${`width:${px}px;height:${px}px`}>`;
  }
  return html`<span class="${box} grid place-items-center bg-surface-3 font-semibold text-text-2" style=${`width:${px}px;height:${px}px;font-size:${Math.round(px * 0.4)}px`} aria-hidden="true">${app.name.slice(0, 1)}</span>`;
}

/** Every version number sits in the navy pill; a pair reads current → next. */
export function versionPill(version: string, next = '') {
  return html`
    <span class="inline-flex h-5 shrink-0 items-center gap-[5px] rounded-full bg-brand px-2 text-xs font-semibold whitespace-nowrap text-white tabular-nums">
      ${version}${next ? html`${icon('arrow-right', 'size-[11px] text-white/70', 2.4)}${next}` : ''}
    </span>
  `;
}

export function brandMark(px = 32) {
  const width = Math.round(px * 19 / 32);
  return html`<img src="/public/mark.svg" alt="" width=${width} height=${px} class="shrink-0" aria-hidden="true">`;
}
