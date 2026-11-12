import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';

// Diagrams for the help pages. Each is HTML, so it scales with the type and the theme, and each has a plain sentence for the
// Markdown twin and for the figure's label. A diagram shows how a thing works; it never carries facts only the picture holds.

export const DIAGRAM_TEXT: Record<string, string> = {
  'update-check':
    'Diagram. Your phone keeps your installed apps, your search terms and your update checks. They are never uploaded. The phone asks the Zapstore catalog for public catalog data, and downloads app files from the developer’s release source or the catalog.',
  certificate:
    'Diagram. Releases 1.4 and 1.5 of an example app are signed with the same certificate, so Android installs the update. Release 1.6 is signed with a different certificate, and Android will not install it over 1.5.',
  'publish-flow':
    'Diagram. Publishing: your APK source (a repository, F-Droid or a local file) goes to zsp, which reads it and signs the listing with your pubkey. The catalog relay checks your pubkey and the file. The app then appears in the catalog, in the Android app and on the website.',
  catalogs:
    'Diagram. Your phone reads a list of catalogs in order. It starts with the catalog it ships with, unless you replace it. A catalog you add comes after it, and supplies only the apps the earlier ones do not have.',
  protocols:
    'Nostr is identity without accounts. Blossom is storage without lock-in. Bitcoin is payment without banks.',
};

const CARD = 'rounded-lg border border-line bg-surface-2 px-4 py-3';

function figure(name: string, body: unknown) {
  return html`
    <figure class="my-8 rounded-xl border border-line bg-surface-1 p-4 md:p-6" role="group" aria-label=${DIAGRAM_TEXT[name] ?? ''}>
      ${body}
    </figure>`;
}

/** An arrow with a short label. It points right from the medium breakpoint up and down below it. */
function arrow(label: string) {
  return html`
    <div class="flex flex-col items-center justify-center gap-1 px-1 py-1 text-center text-caption text-text-2 md:px-3" aria-hidden="true">
      <span>${label}</span>
      <span class="text-text-3">${icon('arrow-right', 'size-5 rotate-90 md:rotate-0')}</span>
    </div>`;
}

function node(title: string, lines: string[] = [], tone = '') {
  return html`
    <div class="${CARD} ${tone}">
      <p class="text-body-sm font-semibold text-text">${title}</p>
      ${lines.map((line) => html`<p class="mt-0.5 text-caption leading-[1.45] text-text-2">${line}</p>`)}
    </div>`;
}

function updateCheck() {
  const keeps = ['Installed apps', 'Search terms', 'Update checks'];
  return figure('update-check', html`
    <div class="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)] md:grid-rows-2 md:items-center md:gap-y-4">
      <div class="${CARD} md:row-span-2">
        <p class="text-body-sm font-semibold text-text">Your phone</p>
        <ul class="mt-2 grid gap-1.5">
          ${keeps.map((line) => html`<li class="flex items-center gap-2 text-body-sm text-text-2">${icon('lock', 'size-4 text-verified')}${line}</li>`)}
        </ul>
        <p class="mt-3 rounded-sm bg-verified-tint px-2 py-1 text-caption font-medium text-verified">Never uploaded</p>
      </div>
      ${arrow('Asks for public catalog data')}
      ${node('Zapstore catalog', ['Apps, releases and their certificates'])}
      ${arrow('Downloads the app file')}
      ${node('Release source', ['The developer’s own, or the catalog'])}
    </div>`);
}

function certificate() {
  const release = (version: string, cert: string, ok: boolean, line: string) => html`
    <div class="rounded-lg border px-4 py-3 ${ok ? 'border-line bg-surface-2' : 'border-warning/30 bg-warning-tint'}">
      <p class="flex items-center justify-between gap-2 text-body-sm font-semibold text-text">Release ${version}${icon(ok ? 'check' : 'alert', `size-4 ${ok ? 'text-verified' : 'text-warning'}`)}</p>
      <p class="mt-1 text-caption text-text-3">Certificate</p>
      <p class="text-body-sm font-medium tabular-nums ${ok ? 'text-text' : 'text-warning'}">${cert}</p>
      <p class="mt-2 text-caption leading-[1.45] ${ok ? 'text-text-2' : 'text-warning'}">${line}</p>
    </div>`;
  return figure('certificate', html`
    <div class="grid gap-3 md:grid-cols-3">
      ${release('1.4', '09fd0d52…c4a1', true, 'Installed')}
      ${release('1.5', '09fd0d52…c4a1', true, 'Same certificate: installs as an update')}
      ${release('1.6', 'b71e6a30…09d2', false, 'Different certificate: Android will not install it over 1.5')}
    </div>
    <p class="mt-3 text-caption text-text-3">Example values.</p>`);
}

function publishFlow() {
  const step = (n: string, title: string, lines: string[]) => html`
    <div class="${CARD} h-full">
      <p class="text-body-sm font-semibold text-text"><span class="mr-1.5 text-text-3 tabular-nums">${n}</span>${title}</p>
      ${lines.map((line) => html`<p class="mt-0.5 text-caption leading-[1.45] text-text-2">${line}</p>`)}
    </div>`;
  return figure('publish-flow', html`
    <div class="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
      ${step('1', 'Your APK', ['Repository, F-Droid, a URL or a local file'])}
      ${step('2', 'zsp', ['Reads it, fills in metadata, signs the listing with your pubkey'])}
      ${step('3', 'Catalog relay', ['Checks your pubkey and the file'])}
      ${step('4', 'The catalog', ['In the Android app and on the website'])}
    </div>`);
}

function catalogs() {
  return figure('catalogs', html`
    <div class="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">
      ${node('Your phone', ['Reads its catalogs in order'])}
      <div class="grid place-items-center text-text-3" aria-hidden="true">${icon('arrow-right', 'size-5 rotate-90 md:rotate-180')}</div>
      <div class="grid gap-3">
        ${node('1. The catalog it ships with', ['Unless you replace it'], 'border-action/55')}
        ${node('2. A catalog you add', ['Supplies the apps the first does not have'])}
      </div>
    </div>`);
}

const PROTOCOL_MARKS = [
  { name: 'Nostr', line: 'Identity without accounts', image: '/public/protocols/nostr.svg', href: 'https://github.com/nostr-protocol/nostr' },
  { name: 'Blossom', line: 'Storage without lock-in', image: '/public/protocols/blossom.svg', href: 'https://github.com/hzrd149/blossom' },
  { name: 'Bitcoin', line: 'Payment without banks', image: '/public/protocols/bitcoin.svg', href: 'https://github.com/bitcoin/bitcoin' },
];

function protocols() {
  return figure('protocols', html`
    <ul class="grid gap-3">
      ${PROTOCOL_MARKS.map((protocol) => html`
        <li>
          <a href=${protocol.href} target="_blank" rel="noopener noreferrer" class="flex items-center gap-4 rounded-lg border border-line bg-surface-2 p-3 transition-colors duration-140 hover:border-line-strong">
            <img src=${protocol.image} alt="" width="56" height="56" class="size-14 shrink-0 rounded-md">
            <span class="min-w-0">
              <b class="block text-body text-text">${protocol.name}</b>
              <span class="text-body text-text-2">${protocol.line}</span>
            </span>
          </a>
        </li>
      `)}
    </ul>
  `);
}

const DIAGRAMS: Record<string, () => unknown> = {
  'update-check': updateCheck,
  certificate,
  'publish-flow': publishFlow,
  catalogs,
  protocols,
};

export function diagram(name: string) {
  return DIAGRAMS[name]?.() ?? '';
}
