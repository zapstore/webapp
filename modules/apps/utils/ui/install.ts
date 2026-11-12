import { html } from '@webjsdev/core';
import { renderSVG } from 'uqr';
import { APK_SHARE_URL, APK_URL, SITE_URL } from '#lib/links.ts';
import { OVERLAY, OVERLAY_SCROLL, appTile, buttonClass, closeButton } from '#lib/utils/ui.ts';
import type { AppPage } from '#modules/apps/types.ts';

const MODAL_ID = 'install-app';
const STEP_CARD = 'overflow-hidden rounded-xl border border-line bg-surface-2';
const STEP_TITLE = 'text-body-lg font-semibold';

/** Install with Zapstore opens the two-step overlay. A name reads "Install <name> with Zapstore"; none reads "Install with Zapstore". */
export function installButton(name = '', cls = buttonClass('primary', 'md', 'px-5! text-body-sm! max-md:w-full')) {
  const label = name ? `Install ${name} with Zapstore` : 'Install with Zapstore';
  // A long name stays inside the button. The shared button is one line at a fixed height, which paints past its edges.
  const fit = name ? 'block! h-auto! max-w-full min-h-11 w-fit min-w-0! py-2.5 text-center whitespace-normal! md:h-auto! md:min-h-10' : '';
  return html`<button type="button" popovertarget=${MODAL_ID} class="${cls} ${fit}"><span class="[overflow-wrap:anywhere]">${label}</span></button>`;
}

/** A QR code for a URL, as an inline image. The quiet zone is part of the drawing. */
function qr(url: string, alt: string) {
  const svg = renderSVG(url, { whiteColor: '#ffffff', blackColor: '#000000' });
  return html`<img src=${`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} alt=${alt} width="144" height="144" class="size-36 rounded-md bg-white [image-rendering:pixelated]">`;
}

/** Each item is its text, or `[text, cls]` to show it on one screen size only. */
function bullets(items: (unknown | [unknown, string])[]) {
  return html`
    <ul class="grid gap-2 text-body-sm leading-[1.45] text-text-2">
      ${items.map((item) => Array.isArray(item) ? html`
        <li class="flex items-start gap-2.5 ${item[1]}"><span class="mt-[0.5em] size-[5px] shrink-0 rounded-full bg-text-3" aria-hidden="true"></span><span>${item[0]}</span></li>
      ` : html`
        <li class="flex items-start gap-2.5"><span class="mt-[0.5em] size-[5px] shrink-0 rounded-full bg-text-3" aria-hidden="true"></span><span>${item}</span></li>
      `)}
    </ul>
  `;
}

function step(n: number, title: unknown, mobileAction: unknown, code: unknown, body: unknown) {
  return html`
    <div class=${STEP_CARD}>
      <div class="flex items-center gap-2.5 border-b border-line px-4 py-3">
        <span class="grid size-8 shrink-0 place-items-center rounded-full bg-surface-4 text-body-sm font-semibold tabular-nums" aria-hidden="true">${n}</span>
        <h3 class=${STEP_TITLE}>${title}</h3>
        <span class="ml-auto md:hidden">${mobileAction}</span>
      </div>
      <div class="flex items-stretch">
        <div class="grid place-items-center p-4 max-md:hidden">${code}</div>
        <div class="w-px self-stretch bg-line max-md:hidden"></div>
        <div class="min-w-0 flex-1 px-5 py-4">${body}</div>
      </div>
    </div>
  `;
}

const strong = (text: string) => html`<b class="font-semibold text-text">${text}</b>`;

/** The overlay: get Zapstore, then open this app's page in it. Native popover, no script. */
export function installModal(app: AppPage) {
  const pageUrl = `${SITE_URL}/apps/${encodeURIComponent(app.ident)}`;
  return html`
    <div id=${MODAL_ID} popover aria-labelledby="install-heading" class="w-[min(100%_-_24px,512px)] ${OVERLAY}">
      ${closeButton(MODAL_ID, 'absolute top-3 right-3')}
      <div class="p-5 md:p-6 ${OVERLAY_SCROLL}">
        <div class="flex justify-center">${appTile(app, 72)}</div>
        <h2 id="install-heading" class="mt-4 mb-5 text-center text-figure">Install ${app.name}</h2>

        <div class="grid gap-4">
          ${step(1, 'Download Zapstore',
            html`<a href=${APK_URL} data-no-router class=${buttonClass('primary', 'sm')}>Download</a>`,
            html`<img src="/public/download-qr.svg" alt=${`QR code for ${APK_SHARE_URL}`} width="144" height="144" class="size-36 rounded-md bg-white p-1 [image-rendering:pixelated]">`,
            bullets([
              [html`Scan the code with your phone’s camera`, 'max-md:hidden'],
              html`Tap ${strong('Download anyway')} if the browser warns about the file`,
              html`Allow your browser to ${strong('install unknown apps')} if Android asks`,
              html`Open Zapstore and finish the onboarding`,
            ]))}
          ${step(2, `Open ${app.name} in Zapstore`,
            html`<a href=${pageUrl} class=${buttonClass('primary', 'sm')}>Open</a>`,
            qr(pageUrl, `QR code to open ${app.name} in Zapstore`),
            bullets([
              [html`Scan the code to open ${strong(app.name)} in Zapstore, or search for it there`, 'max-md:hidden'],
              html`Tap ${strong('Install')}, and ${strong('Download')} if Zapstore asks you to confirm the developer`,
              html`Confirm in Android’s install dialog. Allow Zapstore to ${strong('install unknown apps')} if Android asks`,
            ]))}
        </div>
      </div>
    </div>
  `;
}
