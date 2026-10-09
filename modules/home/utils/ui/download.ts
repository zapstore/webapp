import { html } from '@webjsdev/core';
import { GITHUB_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';
import { getZapstoreButton } from '#modules/home/utils/ui/get-zapstore.ts';

export function download() {
  return html`
    <section id="download" class="bg-[linear-gradient(to_bottom,var(--color-canvas)_50%,var(--color-night)_50%)] pb-4" aria-labelledby="download-heading">
      <div class="${CONTAINER} relative isolate flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-2xl bg-[linear-gradient(120deg,var(--color-action-pressed),var(--color-action))] px-6 py-10 shadow-float md:px-14 md:py-16">
        <img src="/public/mark.svg" alt="" class="pointer-events-none absolute -right-6 -bottom-24 -z-10 h-[340px] w-auto rotate-12 opacity-[0.12]" aria-hidden="true">
        <div>
          <h2 id="download-heading" class="text-headline font-semibold text-white">Take back your apps.</h2>
          <p class="mt-3 max-w-[46ch] text-lg leading-[1.5] text-white/85">One download, no sign-up. The catalog comes with the app, so it’s ready the moment you open it. Works on GrapheneOS, LineageOS and stock Android.</p>
        </div>
        <div class="flex w-full flex-wrap gap-3 md:w-auto">
          ${getZapstoreButton(buttonClass('inverse', 'lg', 'max-md:flex-1'), html`${icon('download', 'size-[18px]')}Download for Android`)}
          <a href=${GITHUB_URL} class=${buttonClass('ghost', 'lg', 'max-md:flex-1')}>${icon('github', 'size-[18px]')}GitHub</a>
        </div>
      </div>
    </section>
  `;
}
