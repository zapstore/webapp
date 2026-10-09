import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import type { IconName } from '#lib/utils/icons.ts';
import { CONTAINER, grain, horizon, sectionHead } from '#lib/utils/ui.ts';

const POINTS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'search', title: 'Search in plain words, on the device', body: 'Ask for “offline maps” or “notes with no ads”. A small model on your phone finds the match, the way an offline map finds a trail with no signal.' },
  { icon: 'refresh', title: 'Updates are checked on your phone', body: 'Zapstore compares versions locally. Your list of installed apps is never uploaded.' },
  { icon: 'user-off', title: 'No account to browse or install', body: 'You only sign in for the social side: comments, stacks and zaps to developers.' },
  { icon: 'lock', title: 'Tor by default', body: 'Every connection the app makes goes through Tor, so catalog relays and download hosts never see your IP address.' },
];

const STAYS = ['Your installed apps', 'Everything you search for', 'Checks for updates'];
const LEAVES = ['Catalog refreshes, the same for everyone', 'The apps you choose to download'];

export function privacy() {
  return html`
    <section id="privacy" class="relative isolate overflow-x-clip bg-canvas pt-10 pb-20 md:pt-12 md:pb-28" aria-labelledby="privacy-heading">
      ${horizon('bg-canvas')}
      ${sectionHead('privacy-heading', html`What you install<br>is nobody’s business`,
        'Zapstore works like an offline trail map. The whole catalog lives on your phone, so searching and browsing are instant, and nobody sees where you’re headed.')}
      <div class="${CONTAINER} mt-14 grid items-start gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        ${ledger()}
        <ul class="grid gap-x-10 sm:grid-cols-2">
          ${POINTS.map((p) => html`
            <li class="grid content-start gap-2 border-t border-line py-7">
              <span class="mb-2 text-action-text">${icon(p.icon, 'size-6')}</span>
              <h3 class="text-lg font-semibold tracking-[-0.015em]">${p.title}</h3>
              <p class="text-[15px] leading-[1.55] text-text-2">${p.body}</p>
            </li>
          `)}
        </ul>
      </div>
    </section>
  `;
}

function ledger() {
  return html`
    <figure class="relative isolate flex flex-col overflow-hidden rounded-2xl border border-line-strong bg-night-2 p-7 md:p-9">
      <div class="absolute -top-24 left-1/2 -z-10 h-[420px] w-[600px] animate-drift-slow rounded-full glow-green [--glow:0.1]" aria-hidden="true"></div>
      ${grain()}
      <figcaption class="text-lg font-semibold tracking-[-0.015em]">What travels, and what doesn’t</figcaption>
      <div class="mt-6 rounded-xl border border-verified/30 bg-verified-tint p-5">
        <b class="flex items-center gap-2 text-[15px] font-semibold text-verified">${icon('lock', 'size-4', 2)}Stays on your phone</b>
        <ul class="mt-4 grid gap-2.5 text-[15px]">
          ${STAYS.map((item) => html`<li class="flex items-center gap-2">${icon('check', 'size-4 text-verified', 2.4)}${item}</li>`)}
        </ul>
      </div>
      <div class="mx-auto h-8 w-px bg-linear-to-b from-verified/40 to-line-strong" aria-hidden="true"></div>
      <div class="rounded-xl border border-line-strong bg-canvas/50 p-5">
        <b class="flex items-center gap-2 text-[15px] font-semibold text-text">${icon('download', 'size-4', 2)}Leaves your phone</b>
        <ul class="mt-4 grid gap-2.5 text-[15px] text-text-2">
          ${LEAVES.map((item) => html`<li class="flex items-center gap-2">${icon('arrow-right', 'size-4 text-text-3', 2)}${item}</li>`)}
        </ul>
        <p class="mt-4 border-t border-line pt-3.5 text-[13px] text-text-3">Both go through Tor unless you turn it off.</p>
      </div>
      <p class="mt-auto pt-6 text-[13px] leading-[1.5] text-text-3">Searching on this website runs on our servers, and queries aren’t logged. Page views are counted through this site, without your IP address. The Android app searches offline.</p>
    </figure>
  `;
}
