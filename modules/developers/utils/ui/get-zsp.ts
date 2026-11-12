import { html } from '@webjsdev/core';
import '#components/copy-button.ts';
import { ZSP_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { OVERLAY, OVERLAY_SCROLL, brandMark, buttonClass, closeButton } from '#lib/utils/ui.ts';
import { ZSP_BINARIES, ZSP_VERSION, zspSize, zspUrl } from '#lib/zsp.ts';

const POPOVER_ID = 'get-zsp';

const INSTALL_COMMAND = 'go install github.com/zapstore/zsp/v2/cmd/zsp@latest';
const RELEASES_URL = `${ZSP_URL}/releases`;

const HASH = 'mt-1.5 block rounded-sm bg-surface-2 px-3 py-2 text-label leading-[1.6] font-medium break-all text-text-2 tabular-nums select-all';
const CODE = 'rounded-xs bg-surface-2 px-1.5 py-0.5 text-label font-medium text-text tabular-nums';

/** A button that opens the zsp download overlay. The overlay is a native popover, so it needs no script. */
export function getZspButton(cls: string, content: unknown) {
  return html`<button type="button" popovertarget=${POPOVER_ID} class=${cls}>${content}</button>`;
}

/** The zsp download overlay, rendered once by the root layout. Same shape as the Android one, with one button per platform. */
export function getZspPopover() {
  const meta = [`v${ZSP_VERSION}`, 'macOS and Linux'];
  return html`
    <div id=${POPOVER_ID} popover aria-labelledby="get-zsp-heading" class="w-[min(100%_-_24px,560px)] ${OVERLAY}">
      <div class="flex shrink-0 items-center gap-3 border-b border-line px-6 py-4">
        ${brandMark(28)}
        <h2 id="get-zsp-heading" class="text-title-4">Get zsp</h2>
        ${closeButton(POPOVER_ID, 'ml-auto')}
      </div>
      <div class=${OVERLAY_SCROLL}>

      <div class="grid gap-4 p-6">
        <ol class="grid gap-3.5 text-body leading-normal text-text-2">
          ${step(1, html`Download the file for your computer.`)}
          ${step(2, html`Make it executable and put it on your <b class="font-semibold text-text">PATH</b>.`)}
          ${step(3, html`In your project folder, run <code class=${CODE}>zsp</code>.`)}
        </ol>
        <p class="text-caption leading-normal text-text-2">Have Go? This does the same:</p>
        <div class="relative -mt-2">
          <pre class="rounded-lg bg-canvas py-3.5 pr-12 pl-4 text-body-sm leading-[1.55] whitespace-pre-wrap [overflow-wrap:anywhere]"><code>${INSTALL_COMMAND}</code></pre>
          <span class="absolute top-[18px] right-4"><copy-button compact value=${INSTALL_COMMAND} label="Copy the install command"></copy-button></span>
        </div>
      </div>

      <div class="grid gap-3 px-6 pb-6">
        ${ZSP_BINARIES.map((bin) => html`
          <a href=${zspUrl(bin)} class=${buttonClass('primary', 'lg', 'w-full')}>${icon('download', 'size-[18px]')}${bin.label}</a>
        `)}
        <p class="text-center text-caption text-text-3 tabular-nums">${meta.join(' · ')}</p>
      </div>

      <div class="grid border-t border-line text-body">
        <details class="group border-b border-line">
          <summary class="flex cursor-pointer items-center gap-2 px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
            Verify the download
            ${icon('chevron-right', 'ml-auto size-4 transition-transform duration-140 group-open:rotate-90')}
          </summary>
          <div class="grid gap-4 px-6 pb-5 text-caption leading-normal text-text-2">
            <p>On your computer, run <code class=${CODE}>shasum -a 256 &lt;the file you downloaded&gt;</code>. It should print the SHA-256 for the one you chose.</p>
            ${ZSP_BINARIES.map((bin) => html`
              <p>${bin.label} · ${zspSize(bin)}
                <code class=${HASH}>${bin.sha256}</code>
              </p>
            `)}
          </div>
        </details>
        <a href=${ZSP_URL} class="flex items-center gap-2 border-b border-line px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
          ${icon('github', 'size-[18px]')}Source code${icon('chevron-right', 'ml-auto size-4')}
        </a>
        <a href=${RELEASES_URL} class="flex items-center gap-2 px-6 py-3.5 text-text-2 transition-colors duration-140 hover:text-text">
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
