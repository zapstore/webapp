import { html } from '@webjsdev/core';
import '#modules/home/components/scroll-rail.ts';
import { appTile, buttonClass, horizon, sectionHead, versionPill } from '#lib/utils/ui.ts';
import type { LandingApp, Shelf } from '#modules/home/types.ts';
import { factPill } from '#modules/home/utils/ui/pills.ts';

/** Literal classes so Tailwind sees them: the track whose tab radio is checked is shown. */
const SHOW_TRACK = [
  'group-has-[#shelf-0:checked]/shelves:flex',
  'group-has-[#shelf-1:checked]/shelves:flex',
  'group-has-[#shelf-2:checked]/shelves:flex',
  'group-has-[#shelf-3:checked]/shelves:flex',
  'group-has-[#shelf-4:checked]/shelves:flex',
  'group-has-[#shelf-5:checked]/shelves:flex',
];

const TRACK = 'mx-auto mt-9 hidden w-[min(100%_-_40px,1200px)] snap-x snap-mandatory gap-5 overflow-x-auto pt-1 pb-2 [scrollbar-width:none] md:w-[min(100%_-_64px,1200px)] [&::-webkit-scrollbar]:hidden';

export function shelves(list: Shelf[]) {
  const shown = list.filter((shelf) => shelf.apps.length > 0).slice(0, SHOW_TRACK.length);
  return html`
    <section id="apps" class="group/shelves relative isolate overflow-x-clip bg-canvas pt-12 pb-24 md:pt-16 md:pb-32" aria-labelledby="apps-heading">
      ${horizon('bg-canvas')}
      ${sectionHead('apps-heading', html`Straight from the people<br>who make them`,
        'Wallets, messengers, tools and more. Each one tells you what it does with your data before you install it.')}
      <scroll-rail label="apps" class="mt-10 block">
        <div slot="head" role="radiogroup" aria-label="App categories"
          class="-mx-5 flex min-w-0 flex-1 gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:justify-center md:overflow-visible md:pl-[88px] [&::-webkit-scrollbar]:hidden">
          ${shown.map((shelf, i) => html`
            <label class="relative inline-flex h-[38px] shrink-0 cursor-pointer items-center rounded-full bg-surface-2 px-4 text-[15px] font-medium text-text-2 transition-colors duration-140 hover:bg-surface-3 hover:text-text has-checked:bg-text has-checked:text-canvas has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-action-text">
              <input type="radio" name="shelf" id=${`shelf-${i}`} value=${shelf.id} class="sr-only" ?checked=${i === 0}>
              ${shelf.label}
            </label>
          `)}
        </div>
        ${shown.map((shelf, i) => html`
          <div class="${TRACK} ${SHOW_TRACK[i]}" role="list" aria-label=${shelf.label}>
            ${shelf.apps.map(appCard)}
          </div>
        `)}
      </scroll-rail>
    </section>
  `;
}

function appCard(app: LandingApp) {
  const href = `/apps/${encodeURIComponent(app.ident)}`;
  return html`
    <article role="listitem" class="relative flex min-h-[480px] w-[82vw] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-surface-1 px-7 pt-7 transition-colors duration-140 hover:border-line-strong md:w-[300px]">
      <header class="flex items-center gap-3.5">
        ${appTile(app, 52)}
        <div class="min-w-0">
          <h3 class="truncate text-xl font-semibold tracking-[-0.02em]"><a href=${href} class="after:absolute after:inset-0 after:rounded-2xl">${app.name}</a></h3>
          ${app.tagline ? html`<small class="mt-0.5 block truncate text-sm text-text-3">${app.tagline}</small>` : ''}
        </div>
      </header>
      <p class="mt-[18px] line-clamp-4 text-[15px] leading-[1.55] text-text-2">${app.about || app.description}</p>
      <span class=${buttonClass('outline', 'sm', 'mt-5 self-start')} aria-hidden="true">Get app</span>
      ${cover(app)}
    </article>
  `;
}

/** The app's privacy and security pills over its blurred artwork, or just the version when it has none yet. */
function cover(app: LandingApp) {
  return html`
    <div class="relative isolate -mx-7 mt-7 grid min-h-[170px] flex-1 place-items-center overflow-hidden">
      ${app.icon ? html`<img src=${app.icon} alt="" loading="lazy" decoding="async" class="absolute inset-0 -z-10 size-full scale-125 object-cover opacity-90 blur-2xl saturate-150">` : ''}
      <span class="absolute inset-0 -z-10 bg-linear-to-b from-surface-1 to-transparent to-45%"></span>
      <div class="grid w-[calc(100%_-_56px)] gap-3 rounded-lg border border-white/10 bg-canvas/85 px-4 py-3.5 shadow-float backdrop-blur-[10px]">
        <span class="flex items-center justify-between gap-3 text-[13px] font-semibold text-text-2">
          ${app.pills.length ? 'Privacy and security' : 'Latest release'}${versionPill(app.version)}
        </span>
        ${app.pills.length ? html`<span class="flex flex-wrap gap-1.5">${app.pills.slice(0, 4).map((p) => factPill(p, 'sm'))}</span>` : ''}
      </div>
    </div>
  `;
}
