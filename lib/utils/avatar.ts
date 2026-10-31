import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';

/**
 * A person's round picture, over their initial on a plain disc. The initial is what shows when there is no
 * picture or it fails to load (the layout drops the source of a picture that errors, so nothing covers it).
 * A person with no name at all gets a user mark. This is the one place a person's picture is drawn.
 */
export function avatar(name: string, picture: string, px: number) {
  const initial = Array.from(name)[0]?.toUpperCase() ?? '';
  const style = `width:${px}px;height:${px}px;font-size:${Math.max(10, Math.round(px * 0.4))}px`;
  return html`<span class="relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-surface-3 font-semibold text-text-2" style=${style} aria-hidden="true">${initial || icon('user', 'size-1/2')}${picture ? html`<img src=${picture} alt="" width=${px} height=${px} loading="lazy" decoding="async" referrerpolicy="no-referrer" class="absolute inset-0 size-full object-cover">` : ''}</span>`;
}
