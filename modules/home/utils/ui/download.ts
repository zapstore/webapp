import { html } from '@webjsdev/core';
import { GITHUB_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';
import { getZapstoreButton } from '#modules/home/utils/ui/get-zapstore.ts';

/** The closing panel on the social section's ground. */
export function download() {
  return html`
    <section id="download" class="pb-24 md:pb-32" aria-labelledby="download-heading">
      <div class="${CONTAINER} grid justify-items-center rounded-2xl bg-lines px-5 py-[72px] text-center md:px-8 md:py-[104px]">
        <h2 id="download-heading" class="lp-section-title">Take back <span class="mark">your apps</span></h2>
        <p class="lp-lead mt-5 max-w-[40ch]">Install and start browsing right away.</p>
        <div class="mt-9 flex w-full flex-wrap justify-center gap-3">
          ${getZapstoreButton(buttonClass('primary', 'lg', 'max-sm:flex-1'), html`${icon('download', 'size-[18px]')}Download for Android`)}
          <a href=${GITHUB_URL} class=${buttonClass('outline', 'lg', 'max-sm:flex-1')}>${icon('github', 'size-[18px]')}View the source</a>
        </div>
        <p class="mt-6 max-w-[44ch] text-body text-text-2">Ideal for GrapheneOS and LineageOS. It needs no Google account and no Google services.</p>
      </div>
    </section>
  `;
}
