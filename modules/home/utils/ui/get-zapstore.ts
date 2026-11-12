import { html } from '@webjsdev/core';
import { ZAPSTORE_APK, apkSize } from '#lib/apk.ts';
import { APK_SHARE_URL, APK_URL, DOWNLOAD_URL, GITHUB_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { LINK, OVERLAY, OVERLAY_SCROLL, brandMark, buttonClass, closeButton } from '#lib/utils/ui.ts';

const POPOVER_ID = 'get-zapstore';

const HASH = 'mt-1.5 block rounded-sm bg-surface-2 px-3 py-2 text-label leading-[1.6] font-medium break-all text-text-2 tabular-nums select-all';

/** A button that opens the download overlay. The overlay is a native popover, so it needs no script. */
export function getZapstoreButton(cls: string, content: unknown, label = '') {
  return label
    ? html`<button type="button" popovertarget=${POPOVER_ID} class=${cls} aria-label=${label}>${content}</button>`
    : html`<button type="button" popovertarget=${POPOVER_ID} class=${cls}>${content}</button>`;
}

/** The download overlay, rendered once by the root layout. Scan on desktop, tap on the phone. */
export function getZapstorePopover() {
  const apk = ZAPSTORE_APK;
  const meta = [`v${apk.version}`, apkSize(apk), `Android ${apk.minAndroid}+`];
  return html`
    <div id=${POPOVER_ID} popover aria-labelledby="get-zapstore-heading" class="w-[min(100%_-_24px,560px)] ${OVERLAY}">
      <div class="flex shrink-0 items-center gap-3 border-b border-line px-6 py-4">
        ${brandMark(28)}
        <h2 id="get-zapstore-heading" class="text-title-4">Get Zapstore for Android</h2>
        ${closeButton(POPOVER_ID, 'ml-auto')}
      </div>
      <div class=${OVERLAY_SCROLL}>

      <div class="grid gap-6 p-6 md:grid-cols-[176px_minmax(0,1fr)] md:items-center">
        <figure class="hidden md:grid md:gap-2.5">
          <img src="/public/download-qr.svg" alt=${`QR code for ${APK_SHARE_URL}`} width="176" height="176" class="size-44 rounded-md bg-white p-3 [image-rendering:pixelated]">
          <figcaption class="text-center text-caption text-text-3">${APK_SHARE_URL}</figcaption>
        </figure>
        <ol class="grid gap-3.5 text-body leading-normal text-text-2">
          ${step(1, html`<span class="md:hidden">Tap <b class="font-semibold text-text">Download APK</b> below.</span><span class="max-md:hidden">Scan the code with your Android phone’s camera.</span>`)}
          ${step(2, html`If Android asks, allow your browser to <b class="font-semibold text-text">install unknown apps</b>.`)}
          ${step(3, html`Open Zapstore and finish the onboarding.`)}
        </ol>
      </div>

      <div class="grid gap-3 px-6 pb-6">
        <a href=${APK_URL} data-no-router class=${buttonClass('primary', 'lg', 'w-full')}>${icon('download', 'size-[18px]')}Download APK</a>
        <p class="text-center text-caption text-text-3 tabular-nums">${meta.join(' · ')}</p>
      </div>

      <div class="grid border-t border-line text-body">
        ${html`
          <details class="group border-b border-line">
            <summary class="flex cursor-pointer items-center gap-2 px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
              Verify the download
              ${icon('chevron-right', 'ml-auto size-4 transition-transform duration-140 group-open:rotate-90')}
            </summary>
            <div class="grid gap-4 px-6 pb-5 text-caption leading-normal text-text-2">
              <p>On a computer, run <code class="rounded-xs bg-surface-2 px-1.5 py-0.5 text-label font-medium text-text tabular-nums">shasum -a 256 &lt;the file you downloaded&gt;</code>. It should print:
                <code class=${HASH}>${apk.sha256}</code>
              </p>
              <p>If you have zsp, Zapstore’s publishing tool, <code class="rounded-xs bg-surface-2 px-1.5 py-0.5 text-label font-medium text-text tabular-nums">zsp utils extract-apk &lt;the file you downloaded&gt;</code> works too. Its <code class="text-text">hash</code> should be the same SHA-256:
                <code class=${HASH}>${apk.sha256}</code>
              </p>
              ${html`
                <p>On the phone, <a href="https://github.com/soupslurpr/AppVerifier" class="font-medium ${LINK}">AppVerifier</a> should show this signing certificate:
                  <code class=${HASH}>${apk.certificate}</code>
                </p>
              `}
            </div>
          </details>
        `}
        <a href=${GITHUB_URL} class="flex items-center gap-2 border-b border-line px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
          ${icon('github', 'size-[18px]')}Source code${icon('chevron-right', 'ml-auto size-4')}
        </a>
        <a href=${DOWNLOAD_URL} class="flex items-center gap-2 px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
          All releases and notes${icon('chevron-right', 'ml-auto size-4')}
        </a>
      </div>
      </div>
    </div>
  `;
}

function step(n: number, body: unknown) {
  return html`
    <li class="flex gap-3">
      <span class="grid size-6 shrink-0 place-items-center rounded-full bg-surface-3 text-caption font-semibold text-text tabular-nums" aria-hidden="true">${n}</span>
      <span class="pt-px">${body}</span>
    </li>
  `;
}