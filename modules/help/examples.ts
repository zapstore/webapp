import { html } from '@webjsdev/core';
import { APK_URL, SITE_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { buttonClass } from '#lib/utils/ui.ts';
import { ZSP_BINARIES, ZSP_VERSION } from '#lib/zsp.ts';
import { getZapstoreButton } from '#modules/home/utils/ui/get-zapstore.ts';
import { getZspButton } from '#modules/developers/utils/ui/get-zsp.ts';

// Live pieces of the site inside help articles: the download buttons, and screenshots of a claimed
// app and an unclaimed one for the trust article.
// A listing's claim can change; these show Amethyst and NewPipe as they were captured.

export const EXAMPLE_TEXT: Record<string, string> = {
  'claimed-unclaimed':
    'Amethyst is claimed by its developer, shown with a blue seal beside the name. NewPipe is listed from its source, and nobody has claimed it.',
  'get-zapstore': `A Download for Android button. The latest APK is at ${SITE_URL}${APK_URL}.`,
  'get-zsp': `A Download zsp button. zsp ${ZSP_VERSION}. ${ZSP_BINARIES.map((bin) => `${bin.label} is ${bin.file}, SHA-256 ${bin.sha256}.`).join(' ')} Check a download with shasum -a 256.`,
};

export function example(name: string) {
  if (name === 'get-zapstore') {
    return html`<div class="my-6">${getZapstoreButton(buttonClass('primary', 'lg'), html`${icon('download', 'size-[18px]')}Download for Android`)}</div>`;
  }
  if (name === 'get-zsp') {
    return html`<div class="my-6">${getZspButton(buttonClass('primary', 'lg'), html`${icon('download', 'size-[18px]')}Download zsp`)}</div>`;
  }
  if (name !== 'claimed-unclaimed') return '';
  return html`
    <figure class="my-8" role="group" aria-label=${EXAMPLE_TEXT[name] ?? ''}>
      <div class="grid gap-4 md:grid-cols-2">
        ${side('Claimed', '/public/help/claimed.webp', 'Amethyst, claimed by its developer')}
        ${side('Unclaimed', '/public/help/unclaimed.webp', 'NewPipe, listed from TeamNewPipe/NewPipe')}
      </div>
    </figure>`;
}

function side(label: string, src: string, alt: string) {
  return html`
    <div class="grid content-start gap-2">
      <p class="text-label text-text-3">${label}</p>
      <img src=${src} alt=${alt} width="1080" height="210" class="w-full rounded-lg border border-line">
    </div>`;
}
