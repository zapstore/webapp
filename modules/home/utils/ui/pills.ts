import { html } from '@webjsdev/core';
import type { FactPill } from '#modules/apps/facts.ts';

/** The Android fact pill: the feature color for a good fact, the danger color for its inverse. */
export function factPill(pill: FactPill, size: 'sm' | 'md' = 'md') {
  const tone = pill.good ? 'bg-verified-tint text-verified' : 'bg-danger/12 text-danger';
  const box = size === 'sm' ? 'h-6 px-2.5 text-xs' : 'h-7 px-3 text-[13px]';
  return html`<span class="inline-flex shrink-0 items-center rounded-full font-semibold whitespace-nowrap ${box} ${tone}">${pill.label}</span>`;
}
