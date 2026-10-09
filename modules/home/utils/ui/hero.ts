import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, appTile, buttonClass, grain, versionPill } from '#lib/utils/ui.ts';
import type { LandingApp } from '#modules/home/types.ts';
import { factPill } from '#modules/home/utils/ui/pills.ts';
import { getZapstoreButton } from '#modules/home/utils/ui/get-zapstore.ts';

export function hero(app: LandingApp | null) {
  return html`
    <section class="relative isolate overflow-hidden bg-night" aria-labelledby="hero-heading">
      <div class="absolute inset-0 -z-10 bg-stars animate-twinkle" aria-hidden="true"></div>
      <div class="absolute top-[8%] left-[72%] -z-10 h-[680px] w-[min(900px,140vw)] animate-drift rounded-full glow-cobalt [--glow:0.24]" aria-hidden="true"></div>
      <div class="absolute bottom-0 left-0 -z-10 h-[420px] w-[min(700px,120vw)] -translate-x-1/3 translate-y-1/2 rounded-full glow-green [--glow:0.06]" aria-hidden="true"></div>
      ${grain()}

      <div class="${CONTAINER} grid items-center gap-14 pt-14 pb-0 md:pt-20 lg:min-h-[min(760px,calc(100dvh_-_64px))] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-10 lg:pt-12 lg:pb-44">
        <div class="max-w-[620px]">
          <h1 id="hero-heading" class="text-display font-semibold">The private app store for Android</h1>
          <p class="mt-6 max-w-[48ch] text-lg leading-[1.55] text-text-2 md:text-xl">
            Find, install and update apps without an account. Zapstore searches and checks for updates on your phone, so what you look for and what you install stay yours.
          </p>
          <div class="mt-9 flex flex-wrap gap-3">
            ${getZapstoreButton(buttonClass('primary', 'lg', 'max-sm:flex-1'), html`${icon('download', 'size-[18px]')}Download for Android`)}
            <a href="/apps" class=${buttonClass('outline', 'lg', 'max-sm:flex-1')}>Explore apps</a>
          </div>
          <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-text-3">
            <li class="inline-flex items-center gap-2">${icon('user-off', 'size-4')}No account needed</li>
            <li class="inline-flex items-center gap-2">${icon('lock', 'size-4')}Tor by default</li>
            <li class="inline-flex items-center gap-2">${icon('code', 'size-4')}Free and open source</li>
          </ul>
        </div>

        ${app ? phone(app) : ''}
      </div>
    </section>
  `;
}

/** The Android app detail screen: identity, about, then the privacy and security section. */
function phone(app: LandingApp) {
  const about = app.about || app.description;
  return html`
    <div class="relative mx-auto w-[300px] translate-y-10 self-end rounded-t-[44px] bg-[#1e1e21] p-[10px] pb-0 [box-shadow:var(--shadow-device),inset_0_0_0_1px_rgb(255_255_255/10%)] lg:mr-6 lg:translate-y-0 lg:self-center lg:rounded-[44px] lg:pb-[10px]" aria-hidden="true">
      <div class="relative h-[540px] overflow-hidden rounded-t-[34px] bg-canvas lg:h-[600px] lg:rounded-[34px]">
        <div class="flex items-center justify-between px-5 pt-3.5 text-xs font-semibold text-text-2 tabular-nums">
          <span>9:41</span>
          <span class="flex gap-1"><i class="h-2 w-3.5 rounded-bar bg-text-3"></i><i class="h-2 w-3.5 rounded-bar bg-text-3"></i></span>
        </div>
        <div class="flex items-center gap-3 px-4 pt-4 text-text-2">
          ${icon('chevron-left', 'size-5')}
          <span class="ml-auto">${icon('search', 'size-[18px]')}</span>
        </div>

        <div class="grid gap-4 px-4 pt-4">
          <div class="flex items-center gap-3.5">
            ${appTile(app, 60)}
            <div class="min-w-0">
              <b class="block truncate text-lg leading-tight font-semibold tracking-[-0.015em]">${app.name}</b>
              ${app.version ? html`<span class="mt-1.5 inline-flex">${versionPill(app.version)}</span>` : ''}
            </div>
          </div>
          <span class=${buttonClass('primary', 'md', 'w-full')}>Install</span>
          ${about ? html`<p class="line-clamp-4 text-sm leading-[1.5] text-text-2">${about}</p>` : ''}

          ${app.pills.length || app.security ? html`
            <div class="mt-1 flex items-center gap-3 text-xs font-semibold text-text-3">
              Privacy and security<span class="h-px flex-1 bg-line-strong"></span>
            </div>
            ${app.pills.length ? html`<div class="flex flex-wrap gap-1.5">${app.pills.map((p) => factPill(p, 'sm'))}</div>` : ''}
            ${app.security ? html`<p class="text-sm leading-[1.5] text-text-2">${app.security}</p>` : ''}
          ` : ''}
        </div>
        <div class="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-canvas to-transparent"></div>
      </div>
    </div>
  `;
}
