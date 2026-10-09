import { html } from '@webjsdev/core';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';

const BADGE_HTML = `<a href="/">
  <img src="/public/get-it-on-zapstore.svg" alt="Get it on Zapstore" height="60">
</a>`;

const BADGE_MD = `[![Get it on Zapstore](/public/get-it-on-zapstore.svg)](/)`;

export function assetsPage() {
  return html`
    <main id="main" class="flex-1">
      <section class="${CONTAINER} max-w-[880px] py-10 md:py-14">
        <h1 class="text-headline font-semibold">Badge and logo</h1>
        <p class="mt-3 max-w-[54ch] text-lg leading-[1.55] text-text-2">Download the Zapstore badge and logo for an app website, a GitHub README, or other material.</p>
        <div class="mt-10 grid gap-4">
          ${panel(
            html`<img src="/public/get-it-on-zapstore.svg" alt="Get it on Zapstore" class="h-[72px] w-auto">`,
            'Badge',
            'Link people to your app on Zapstore. Use it on a website, a README, or anywhere you promote the app.',
            html`
              <a href="/public/get-it-on-zapstore.svg" download="get-it-on-zapstore.svg" class=${buttonClass('outline', 'sm')}>Download SVG</a>
              <a href="/public/get-it-on-zapstore.png" download="get-it-on-zapstore.png" class=${buttonClass('outline', 'sm')}>Download PNG</a>
            `,
          )}
          ${panel(
            html`<img src="/public/mark.svg" alt="Zapstore" class="h-16 w-auto">`,
            'Logo',
            'White mark, transparent background.',
            html`<a href="/public/mark.svg" download="zapstore-logo.svg" class=${buttonClass('outline', 'sm')}>Download SVG</a>`,
          )}
        </div>
        <h2 class="mt-12 text-xl font-semibold tracking-[-0.02em]">Embed the badge</h2>
        <div class="mt-4 grid gap-3">
          ${snippet('HTML', BADGE_HTML)}
          ${snippet('Markdown', BADGE_MD)}
        </div>
      </section>
    </main>
  `;
}

function panel(media: ReturnType<typeof html>, title: string, body: string, actions: ReturnType<typeof html>) {
  return html`
    <article class="grid gap-6 rounded-xl border border-line bg-surface-1 p-6 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:items-center">
      <div class="grid min-h-28 place-items-center rounded-lg bg-night px-6 py-8">${media}</div>
      <div>
        <h2 class="text-lg font-semibold">${title}</h2>
        <p class="mt-2 text-[15px] leading-[1.55] text-text-2">${body}</p>
        <div class="mt-4 flex flex-wrap gap-2">${actions}</div>
      </div>
    </article>
  `;
}

function snippet(label: string, code: string) {
  return html`
    <figure>
      <figcaption class="text-sm font-medium text-text-3">${label}</figcaption>
      <pre class="mt-2 overflow-x-auto rounded-lg bg-surface-1 p-4 text-[13px] leading-[1.55] text-text-2"><code>${code}</code></pre>
    </figure>
  `;
}
