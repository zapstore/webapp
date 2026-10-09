import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import type { IconName } from '#lib/utils/icons.ts';
import { CONTAINER, grain } from '#lib/utils/ui.ts';
import type { LandingApp } from '#modules/home/types.ts';

const FEATURES: { icon: IconName; label: string; title: string; body: string }[] = [
  { icon: 'shield', label: 'Secure', title: 'Know what you’re installing', body: 'Every app comes with a plain-language privacy and security summary from a scan of the app itself: its permissions, trackers and ads, and anything that looks out of place.' },
  { icon: 'chat', label: 'Social', title: 'A direct line to developers', body: 'Comment on apps, share stacks with friends, and zap the people who make your apps, with no Zapstore fee.' },
  { icon: 'layers', label: 'Open', title: 'No one gets the final say', body: 'Zapstore is open source, and developers publish without asking. Catalogs are interoperable, so your comments and stacks work in other apps. Every catalog has rules, ours included. If one doesn’t suit you, add another or run your own.' },
];

/** Depth of each tile in the isometric stack, back to front. */
const DEPTH = [
  '[transform:translate(-50%,-50%)_rotateX(56deg)_rotateZ(-40deg)_translateZ(-120px)]',
  '[transform:translate(-50%,-50%)_rotateX(56deg)_rotateZ(-40deg)_translateZ(-60px)]',
  '[transform:translate(-50%,-50%)_rotateX(56deg)_rotateZ(-40deg)_translateZ(0px)]',
  '[transform:translate(-50%,-50%)_rotateX(56deg)_rotateZ(-40deg)_translateZ(60px)]',
  '[transform:translate(-50%,-50%)_rotateX(56deg)_rotateZ(-40deg)_translateZ(120px)]',
];

const TILE = 'absolute top-1/2 left-1/2 size-[110px] rounded-[22%] shadow-[0_30px_40px_rgb(0_0_0/55%),inset_0_0_0_1px_rgb(255_255_255/12%)] md:size-[150px]';

export function features(stack: LandingApp[]) {
  return html`
    <section class="relative isolate overflow-hidden bg-linear-to-b from-canvas via-night-2 to-night py-20 md:py-28" aria-labelledby="features-heading">
      <div class="absolute top-[30%] left-[30%] -z-10 h-[680px] w-[min(1100px,150vw)] animate-drift rounded-full glow-cobalt [--glow:0.18]" aria-hidden="true"></div>
      <div class="absolute top-[55%] left-[70%] -z-10 h-[520px] w-[min(800px,120vw)] animate-drift-slow rounded-full glow-green [--glow:0.07]" aria-hidden="true"></div>
      <div class="absolute inset-0 -z-10 bg-stars opacity-50 [mask-image:linear-gradient(to_bottom,transparent,#000_40%)]" aria-hidden="true"></div>
      ${grain()}
      <div class="${CONTAINER} grid items-center gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
        <div class="relative min-h-[300px] [perspective:900px] md:min-h-[380px] lg:min-h-[520px]" aria-hidden="true">
          ${stack.slice(0, 4).map((app, i) => app.icon
            ? html`<img src=${app.icon} alt="" loading="lazy" class="${TILE} ${DEPTH[i]} bg-surface-3 object-cover">`
            : html`<span class="${TILE} ${DEPTH[i]} bg-surface-3"></span>`)}
          <img src="/public/mark.svg" alt="" width="65" height="110" class="absolute top-1/2 left-1/2 h-[72px] w-auto md:h-24 ${DEPTH[4]}">
        </div>
        <div>
          <h2 id="features-heading" class="text-headline font-semibold">Private first.<br>Open everywhere else.</h2>
          <p class="mt-4 max-w-[48ch] text-lg leading-[1.55] text-text-2">Your apps, your catalogs and your conversations aren’t locked to one company, including us.</p>
          <ul class="mt-10 grid">
            ${FEATURES.map((f) => html`
              <li class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 border-t border-white/8 py-7">
                <span class="row-span-2 mt-0.5 grid size-11 place-items-center rounded-control bg-action-tint text-action-text">${icon(f.icon, 'size-5')}</span>
                <h3 class="text-xl font-semibold tracking-[-0.02em]"><span class="sr-only">${f.label}: </span>${f.title}</h3>
                <p class="max-w-[56ch] text-[15px] leading-[1.55] text-text-2">${f.body}</p>
              </li>
            `)}
          </ul>
        </div>
      </div>
    </section>
  `;
}
