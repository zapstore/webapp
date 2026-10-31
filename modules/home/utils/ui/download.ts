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
        <h2 id="download-heading" class="lp-section-title max-w-[14ch]">Take back <span class="mark">your apps</span></h2>
        <p class="lp-lead mt-5 max-w-[40ch]">One download, no sign-up. The catalog arrives with the app, ready the moment you open it.</p>
        <div class="mt-9 flex w-full flex-wrap justify-center gap-3">
          ${getZapstoreButton(buttonClass('primary', 'lg', 'max-sm:flex-1'), html`${icon('download', 'size-[18px]')}Download for Android`)}
          <a href=${GITHUB_URL} class=${buttonClass('outline', 'lg', 'max-sm:flex-1')}>${icon('github', 'size-[18px]')}View the source</a>
        </div>
        <small class="mt-5 block text-body-lg text-text-3">Works on GrapheneOS, LineageOS and stock Android.</small>
      </div>
    </section>
  `;
}
