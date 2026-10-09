import { html } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';

export default function NotFound() {
  return html`
    <main id="main" class="${CONTAINER} flex-1 pt-16 pb-24">
      <h1 class="text-[28px] leading-[1.2] font-semibold tracking-[-0.025em]">That page is not here.</h1>
      <a href="/" class="mt-6 inline-block font-medium text-action-text hover:text-text">Back home</a>
    </main>
  `;
}
