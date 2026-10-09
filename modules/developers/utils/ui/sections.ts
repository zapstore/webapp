import { html } from '@webjsdev/core';
import { DEV_FAQ_URL, GITHUB_URL, PUBLISH_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, brandMark, buttonClass } from '#lib/utils/ui.ts';

const PHRASES = [
  html`couldn't be deleted<br>by Google?`,
  html`shipped the moment<br>you signed it?`,
  html`didn't lose 30% to<br>a middleman?`,
  html`answered only<br>to you?`,
];

const PROTOCOLS = [
  { name: 'Nostr', line: 'Identity without accounts', image: '/public/protocols/nostr.svg', href: 'https://github.com/nostr-protocol/nostr' },
  { name: 'Blossom', line: 'Storage without lock-in', image: '/public/protocols/blossom.svg', href: 'https://github.com/hzrd149/blossom' },
  { name: 'Bitcoin', line: 'Payment without banks', image: '/public/protocols/bitcoin.svg', href: 'https://github.com/bitcoin/bitcoin' },
];

export function developerHero() {
  return html`
    <header class="${CONTAINER} grid justify-items-center pt-14 pb-6 text-center md:pt-20">
      <h1 class="text-[clamp(2rem,4.2vw,3.25rem)] leading-[1.08] font-semibold tracking-[-0.035em]">
        What if your app<br>
        <span class="phrase-cycle text-action-text">${PHRASES.map((phrase) => html`<span>${phrase}</span>`)}</span>
      </h1>
      <p class="mt-8 max-w-[36ch] text-lg leading-[1.55] text-text-2 md:text-xl">On Zapstore, that doesn't have to be a question.</p>
      <div class="mt-8 flex w-full flex-wrap justify-center gap-3 md:w-auto">
        <a href=${PUBLISH_URL} class=${buttonClass('primary', 'lg', 'max-md:flex-1')}>Start publishing</a>
        <a href=${DEV_FAQ_URL} class=${buttonClass('outline', 'lg', 'max-md:flex-1')}>Developer FAQ</a>
      </div>
    </header>
  `;
}

export function developerPoints() {
  return html`
    <section class="${CONTAINER} grid gap-5 py-16 md:grid-cols-3 md:py-20" aria-label="What publishing gives you">
      ${point('Ship the moment you sign', 'Publish from your own releases. No review queue holds the build, and no single catalog can stop it.', published())}
      ${point('Zaps come to you', 'No listing fee and no cut. Payments go to the developer, not through Zapstore.', zaps())}
      ${point('The certificate is the identity', 'Link your APK signing certificate once. People can see the listing and the file were signed by the same developer.', certificate())}
    </section>
  `;
}

export function protocols() {
  return html`
    <section class="border-t border-line py-16 md:py-24" aria-labelledby="protocols-heading">
      <div class="${CONTAINER} grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div class="text-center md:text-left">
          <h2 id="protocols-heading" class="text-headline font-semibold">
            <span class="block text-text-2">Open.</span>
            <span class="block text-action-text">For real.</span>
          </h2>
          <p class="mx-auto mt-4 max-w-[36ch] text-lg leading-[1.55] text-text-2 md:mx-0">Your listing, your files, and your zaps sit on open protocols. Dropped from one catalog, you publish to another. People switch catalogs in the same app.</p>
        </div>
        <div class="overflow-hidden rounded-2xl bg-surface-1">
          ${PROTOCOLS.map((protocol) => html`
            <a href=${protocol.href} target="_blank" rel="noopener noreferrer" class="flex items-center gap-4 border-t border-line px-5 py-4 first:border-t-0 transition-colors duration-140 hover:bg-surface-2">
              <img src=${protocol.image} alt="" width="64" height="64" class="size-16 shrink-0">
              <span class="min-w-0">
                <b class="block text-lg font-semibold">${protocol.name}</b>
                <small class="text-[15px] text-text-2">${protocol.line}</small>
              </span>
              ${icon('chevron-right', 'ml-auto size-4 text-text-3')}
            </a>
          `)}
        </div>
      </div>
    </section>
  `;
}

export function developerTools() {
  return html`
    <section class="border-t border-line py-16 md:py-24" aria-labelledby="tools-heading">
      <div class="${CONTAINER}">
        <h2 id="tools-heading" class="text-headline font-semibold">Start with the CLI</h2>
        <p class="mt-3 max-w-[54ch] text-lg leading-[1.55] text-text-2"><code class="rounded-xs bg-surface-2 px-1.5 py-0.5 text-[0.9em]">zsp</code> fetches the APK, fills in metadata, signs the listing, and publishes it. The wizard writes a <code class="rounded-xs bg-surface-2 px-1.5 py-0.5 text-[0.9em]">zapstore.yaml</code> you commit to the repo.</p>
        <div class="mt-8 grid gap-4 md:grid-cols-2">
          <div class="overflow-hidden rounded-xl bg-surface-1">
            <h3 class="px-5 pt-5 text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">Install</h3>
            <a href=${GITHUB_URL} class="mt-2 flex items-center gap-3 px-5 py-4 transition-colors duration-140 hover:bg-surface-2">
              <span class="min-w-0 flex-1">
                <b class="block font-semibold">zsp</b>
                <small class="text-[15px] text-text-2">CLI for publishing and managing apps</small>
              </span>
              ${icon('chevron-right', 'size-4 text-text-3')}
            </a>
            <pre class="mx-5 mb-5 overflow-x-auto rounded-lg bg-night px-4 py-3 text-sm"><code>zsp publish --wizard</code></pre>
          </div>
          <div class="overflow-hidden rounded-xl bg-surface-1">
            <h3 class="px-5 pt-5 text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">Documentation</h3>
            <a href=${PUBLISH_URL} class="mt-2 flex items-center gap-3 px-5 py-4 transition-colors duration-140 hover:bg-surface-2">
              <span class="min-w-0 flex-1">
                <b class="block font-semibold">Publishing guide</b>
                <small class="text-[15px] text-text-2">From a signed APK to a live listing</small>
              </span>
              ${icon('chevron-right', 'size-4 text-text-3')}
            </a>
            <a href=${DEV_FAQ_URL} class="flex items-center gap-3 border-t border-line px-5 py-4 transition-colors duration-140 hover:bg-surface-2">
              <span class="min-w-0 flex-1">
                <b class="block font-semibold">Developer FAQ</b>
                <small class="text-[15px] text-text-2">Keys, certificates, and updates</small>
              </span>
              ${icon('chevron-right', 'size-4 text-text-3')}
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}

function point(title: string, body: string, graphic: ReturnType<typeof html>) {
  return html`
    <article class="flex flex-col overflow-hidden rounded-xl border border-line bg-surface-1">
      <div class="grid min-h-[240px] place-items-center bg-night px-6 py-8" aria-hidden="true">${graphic}</div>
      <div class="p-6">
        <h2 class="text-lg font-semibold tracking-[-0.015em]">${title}</h2>
        <p class="mt-2 text-[15px] leading-[1.55] text-text-2">${body}</p>
      </div>
    </article>
  `;
}

function published() {
  return html`
    <div class="w-full max-w-[260px] rounded-lg border border-line bg-surface-1 p-4">
      <p class="flex items-center gap-2 font-semibold text-verified">${icon('check', 'size-5', 2.2)}Published</p>
      <div class="mt-3 flex items-center gap-3 border-t border-line pt-3">
        ${brandMark(40)}
        <span>
          <b class="block text-sm font-semibold">Video Razor</b>
          <small class="text-xs text-text-3">v1.2.0</small>
        </span>
      </div>
      <ul class="mt-3 grid gap-2 border-t border-line pt-3 text-[13px] text-text-2">
        <li class="flex items-center gap-2">${icon('check', 'size-3.5 text-verified', 2.4)}Signed with your key</li>
        <li class="flex items-center gap-2">${icon('check', 'size-3.5 text-verified', 2.4)}Listed in the catalog</li>
      </ul>
    </div>
  `;
}

function zaps() {
  return html`
    <div class="grid w-full max-w-[280px] gap-2">
      ${zap('A', 'Ada', '100', '')}
      ${zap('Z', 'Zach', '21', 'Great UX on this one.')}
    </div>
  `;
}

function zap(initial: string, name: string, amount: string, note: string) {
  return html`
    <div class="rounded-lg bg-surface-1 px-3 py-2.5">
      <div class="flex items-center gap-2.5">
        <span class="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white">${initial}</span>
        <b class="text-sm font-semibold">${name}</b>
        <span class="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-warning">${bolt()} ${amount}</span>
      </div>
      ${note ? html`<p class="mt-1.5 pl-[42px] text-sm text-text-2">${note}</p>` : ''}
    </div>
  `;
}

function certificate() {
  return html`
    <div class="w-full max-w-[280px] rounded-lg border border-line bg-surface-1 p-4 text-sm">
      <p class="flex items-center justify-between gap-3"><span class="text-text-3">Listing</span><code class="text-text">e7a1…4c90</code></p>
      <p class="mt-2 flex items-center justify-between gap-3"><span class="text-text-3">APK</span><code class="text-text">e7a1…4c90</code></p>
      <p class="mt-3 flex items-center gap-2 border-t border-line pt-3 font-medium text-verified">${icon('check', 'size-4', 2.4)}Same certificate</p>
    </div>
  `;
}

function bolt() {
  return html`<svg class="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`;
}
