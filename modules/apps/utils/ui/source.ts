import { html } from '@webjsdev/core';
import { installSource } from '#modules/apps/source.ts';

/**
 * Where an unclaimed app comes from: a known forge's round logo and `owner/repo`, else the host. Not a link.
 * The owner keeps its room and the repository gives way first.
 */
export function sourceLine(url: string, cls = '') {
  const { forge, label } = installSource(url);
  const slash = forge ? label.indexOf('/') : -1;
  const name = slash > 0
    ? html`<span class="max-w-[160px] shrink-0 truncate">${label.slice(0, slash)}</span><span class="min-w-0 truncate">${label.slice(slash)}</span>`
    : html`<span class="min-w-0 truncate">${label}</span>`;
  return html`
    <span class="inline-flex min-w-0 items-center gap-1.5 align-middle ${cls}" title=${url}>
      ${forge ? html`<img src=${forge.logo} alt=${forge.title} width="16" height="16" class="size-4 shrink-0 rounded-full">` : ''}
      <span class="flex min-w-0 ${forge ? 'font-semibold' : ''}">${name}</span>
    </span>
  `;
}
