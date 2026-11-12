import { html } from '@webjsdev/core';
import { DEVELOPERS_URL } from '#lib/links.ts';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';

const NARROW = 'mx-auto w-[min(100%_-_40px,1000px)] md:w-[min(100%_-_64px,1000px)]';

/** Three zoomed captures, full-bleed in each tile: a zap and a comment thread on the left, people's public stacks on the right.
 *  The comment capture fills what the stacks tile leaves, so both columns end level. */
export function social() {
  return html`
    <section id="social" class="lp-tone-b bg-lines py-24 md:py-32" aria-labelledby="social-heading">
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="social-heading" class="lp-section-title"><span class="block">Where people who use apps</span> <span class="mark block">meet the people who make them</span></h2>
        <p class="lp-lead mt-6 max-w-[46ch]">Signing in is optional. Once you do, you can comment on apps, share stacks, and send zaps, small private Bitcoin Lightning payments, to support the apps you use.</p>
      </div>
      <div class="${NARROW} mt-10 grid gap-4 md:mt-14 md:grid-cols-2">
        <div class="flex flex-col gap-4">
          <figure class="lp-tile">
            <figcaption><h3>Zap the developer</h3><p>Your zap goes straight to the developer, or to the catalog when an app is unclaimed.</p></figcaption>
            ${shot('z-zaps', 'Zapping an app. The sats go to the developer.', 720, 300)}
          </figure>
          <figure class="lp-tile md:flex-1">
            <figcaption><h3>Ask, report, hear back</h3><p>Comments are public, show which version you ran, and the developer can reply in the thread.</p></figcaption>
            <div class="lp-tile-fill">${shot('z-comments', 'A comment thread on an app, with a reply from the developer.', 720, 600)}</div>
          </figure>
        </div>
        <figure class="lp-tile">
          <figcaption><h3>Share stacks with friends</h3><p>A stack is a list of apps, like a starter kit for a new phone. Anyone can browse and share a public stack.</p></figcaption>
          <div class="lp-tile-fill lp-tile-fit">${shot('z-stacks', 'Public stacks from people on Zapstore, including CypherStore, Elch, and Farran.', 720, 840)}</div>
        </figure>
      </div>
      <div class="${NARROW} mt-10 md:mt-14">
        <div class="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-line-strong bg-canvas px-6 py-9 text-left md:px-12 md:py-12">
          <div class="min-w-0">
            <h2 class="text-[clamp(28px,22.5px+1vw,37px)] leading-[1.15] font-bold">Zapstore for developers</h2>
            <p class="mt-2 max-w-[46ch] text-body leading-[1.5] text-text-2">Publish your Android app in minutes, and keep every zap.</p>
          </div>
          <a href=${DEVELOPERS_URL} class=${buttonClass('primary', 'lg')}>Start publishing</a>
        </div>
      </div>
    </section>
  `;
}

function shot(file: string, alt: string, width: number, height: number) {
  return html`<img class="lp-tile-shot" src="/public/home/screens/${file}.webp" alt=${alt} width=${width} height=${height}>`;
}
