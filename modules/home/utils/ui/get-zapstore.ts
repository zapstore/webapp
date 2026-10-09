import { html } from '@webjsdev/core';
import { APK_SHARE_URL, APK_URL, DOWNLOAD_URL, GITHUB_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { brandMark, buttonClass } from '#lib/utils/ui.ts';
import type { ZapstoreApk } from '#modules/home/types.ts';

const POPOVER_ID = 'get-zapstore';
const HASH = 'mt-1.5 block rounded-sm bg-surface-2 px-3 py-2 font-mono text-xs leading-[1.6] break-all text-text-2 select-all';

/** A button that opens the download overlay. The overlay is a native popover, so it needs no script. */
export function getZapstoreButton(cls: string, content: unknown, label = '') {
  return label
    ? html`<button type="button" popovertarget=${POPOVER_ID} class=${cls} aria-label=${label}>${content}</button>`
    : html`<button type="button" popovertarget=${POPOVER_ID} class=${cls}>${content}</button>`;
}

/** The download overlay, rendered once by the root layout. Scan on desktop, tap on the phone. */
export function getZapstorePopover(apk: ZapstoreApk | null) {
  const meta = [apk?.version ? `v${apk.version}` : '', apk?.sizeLabel ?? '', apk?.minAndroid ? `Android ${apk.minAndroid}+` : ''].filter(Boolean);
  return html`
    <div id=${POPOVER_ID} popover aria-labelledby="get-zapstore-heading"
      class="m-auto w-[min(100%_-_24px,560px)] max-h-[calc(100dvh_-_24px)] overflow-y-auto rounded-xl border border-line-strong bg-surface-1 p-0 text-text shadow-float
        opacity-0 translate-y-3 scale-[0.98] transition-[opacity,translate,scale,display,overlay] duration-220 ease-expo transition-discrete
        open:opacity-100 open:translate-y-0 open:scale-100 starting:open:opacity-0 starting:open:translate-y-3 starting:open:scale-[0.98]
        backdrop:bg-black/0 backdrop:backdrop-blur-none backdrop:transition-[background-color,backdrop-filter,display,overlay] backdrop:duration-220 backdrop:transition-discrete
        open:backdrop:bg-black/60 open:backdrop:backdrop-blur-[6px] starting:open:backdrop:bg-black/0 starting:open:backdrop:backdrop-blur-none">
      <div class="flex items-center gap-3 border-b border-line px-6 py-4">
        ${brandMark(28)}
        <h2 id="get-zapstore-heading" class="text-lg font-semibold tracking-[-0.015em]">Get Zapstore for Android</h2>
        <button type="button" popovertarget=${POPOVER_ID} popovertargetaction="hide" aria-label="Close"
          class="ml-auto grid size-9 cursor-pointer place-items-center rounded-full text-text-2 transition-colors duration-140 hover:bg-surface-3 hover:text-text">
          ${icon('plus', 'size-5 rotate-45')}
        </button>
      </div>

      <div class="grid gap-6 p-6 md:grid-cols-[176px_minmax(0,1fr)] md:items-center">
        <figure class="hidden md:grid md:gap-2.5">
          <img src="/public/download-qr.svg" alt=${`QR code for ${APK_SHARE_URL}`} width="176" height="176" class="size-44 rounded-md bg-white p-3 [image-rendering:pixelated]">
          <figcaption class="text-center text-[13px] text-text-3">${APK_SHARE_URL}</figcaption>
        </figure>
        <ol class="grid gap-3.5 text-[15px] leading-normal text-text-2">
          ${step(1, html`<span class="md:hidden">Tap <b class="font-semibold text-text">Download APK</b> below.</span><span class="max-md:hidden">Scan the code with your Android phone’s camera.</span>`)}
          ${step(2, html`If Android asks, allow your browser to <b class="font-semibold text-text">install unknown apps</b>.`)}
          ${step(3, html`Open Zapstore. The catalog comes with it, so it’s ready the moment you see it.`)}
        </ol>
      </div>

      <div class="grid gap-3 px-6 pb-6">
        <a href=${APK_URL} class=${buttonClass('primary', 'lg', 'w-full')}>${icon('download', 'size-[18px]')}Download APK</a>
        ${meta.length ? html`<p class="text-center text-[13px] text-text-3 tabular-nums">${meta.join(' · ')}</p>` : ''}
      </div>

      <div class="grid border-t border-line text-[15px]">
        ${apk?.sha256 ? html`
          <details class="group border-b border-line">
            <summary class="flex cursor-pointer items-center gap-2 px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
              Verify the download
              ${icon('chevron-right', 'ml-auto size-4 transition-transform duration-140 group-open:rotate-90')}
            </summary>
            <div class="grid gap-4 px-6 pb-5 text-[13px] leading-normal text-text-2">
              <p>On a computer, run <code class="rounded-xs bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-text">shasum -a 256 ${apk.filename}</code>. It should print:
                <code class=${HASH}>${apk.sha256}</code>
              </p>
              ${apk.certificate ? html`
                <p>On the phone, <a href="https://github.com/soupslurpr/AppVerifier" class="font-medium text-action-text underline decoration-action-text/40 underline-offset-[3px] hover:text-text">AppVerifier</a> should show this signing certificate:
                  <code class=${HASH}>${apk.certificate}</code>
                </p>
              ` : ''}
            </div>
          </details>
        ` : ''}
        <a href=${GITHUB_URL} class="flex items-center gap-2 border-b border-line px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
          ${icon('github', 'size-[18px]')}Source code${icon('chevron-right', 'ml-auto size-4')}
        </a>
        <a href=${DOWNLOAD_URL} class="flex items-center gap-2 px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
          All releases and notes${icon('chevron-right', 'ml-auto size-4')}
        </a>
      </div>
    </div>
  `;
}

function step(n: number, body: unknown) {
  return html`
    <li class="flex gap-3">
      <span class="grid size-6 shrink-0 place-items-center rounded-full bg-surface-3 text-[13px] font-semibold text-text tabular-nums" aria-hidden="true">${n}</span>
      <span class="pt-px">${body}</span>
    </li>
  `;
}
