import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';
import { getZapstoreButton } from '#modules/home/utils/ui/get-zapstore.ts';

const PROOF = [
  'org-thoughtcrime-securesms', 'org-torproject-torbrowser', 'com-x8bit-bitwarden', 'org-schabi-newpipe', 'app-alextran-immich',
];

/** Copy top-left; one unretouched capture of the Android app on a textured plate, cut by the privacy section's rise. */
export function hero() {
  return html`
    <section class="lp-hero" aria-labelledby="hero-heading">
      <div class="${CONTAINER} grid gap-12 lg:grid-cols-[minmax(0,1fr)_clamp(360px,32vw,460px)]">
        <div>
          <h1 id="hero-heading"><span class="block">The most private</span> <span class="block">app store, <span class="mark">period.</span></span></h1>
          <p class="lp-lead mt-6 max-w-[46ch] text-[20px]">Browse and search the entire catalog locally. Know who is behind every app and install with peace of mind.</p>
          <p class="lp-lead mt-4 max-w-[46ch] text-[20px]">Fully open source and built on open protocols.</p>
          <div class="mt-9 flex flex-wrap gap-3">
            ${getZapstoreButton(buttonClass('primary', 'lg', 'max-sm:flex-1'), html`${icon('download', 'size-[18px]')}Download for Android`)}
            <a href="/apps" class=${buttonClass('outline', 'lg', 'max-sm:flex-1')}>Browse apps</a>
          </div>
          <div class="mt-10 flex items-center gap-3.5">
            <span class="lp-icon-stack flex shrink-0" aria-hidden="true">
              ${PROOF.map((id) => html`<img src=${`/public/home/apps/${id}.webp`} alt="" width="36" height="36">`)}
            </span>
            <p class="max-w-[30ch] text-body-lg leading-[1.4] text-text-3">Signal, Tor Browser, Bitwarden, NewPipe, Immich and thousands more</p>
          </div>
        </div>
      </div>
      <div class="lp-stage">
        <div class="lp-device">
          <div class="lp-screen">
            <img src="/public/home/screens/z-home.webp" width="720" height="1600" fetchpriority="high"
              alt="Zapstore on Android: the home screen, with curated stacks and recent activity">
          </div>
        </div>
      </div>
    </section>
  `;
}
