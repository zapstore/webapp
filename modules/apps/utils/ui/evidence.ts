import { html } from '@webjsdev/core';
import '#components/copy-button.ts';
import { CATALOG_RELAY_HOST } from '#lib/links.ts';
import { avatar } from '#lib/utils/avatar.ts';
import { shortNpub } from '#lib/utils/npub.ts';
import { CARD_TITLE, LINK, OVERLAY, badge, closeButton, factBadge, verifiedMark } from '#lib/utils/ui.ts';
import type { AppPage } from '#modules/apps/types.ts';
import { dateLabel } from '#modules/apps/utils/format.ts';

/** Permissions named on the card before "and N more". */
const PERMISSIONS_SHOWN = 4;

export const VERIFIED_ID = 'verified-author';

/** The Privacy and security report: where the listing stands first, then the fact pills, the text, flags, permissions and prose. */
export function securityCard(app: AppPage) {
  const s = app.security;
  const lead = s.notice || s.body;
  const rest = s.notice ? s.body : '';
  return html`
    <section aria-labelledby="security-heading" class="grid gap-5">
      <div class="grid gap-3">
        <h2 id="security-heading" class=${CARD_TITLE}>Privacy and security report</h2>
        ${standing(app)}
      </div>
      ${s.pills.length ? html`<div class="flex flex-wrap gap-2.5">${s.pills.map((pill) => factBadge(pill))}</div>` : ''}
      ${lead ? html`<p class="text-body leading-[1.6] text-text">${lead}</p>` : ''}
      ${s.flags.length ? html`
        <ul class="grid gap-3.5">
          ${s.flags.map((flag) => html`
            <li class="grid justify-items-start gap-1.5">
              ${badge(flag.label, 'warning')}
              ${flag.note ? html`<span class="text-body-sm leading-[1.55] text-text-2">${flag.note}</span>` : ''}
            </li>
          `)}
        </ul>
      ` : ''}
      ${permissions(app)}
      ${rest ? html`<p class="text-body-sm leading-[1.55] text-text-2">${rest}</p>` : ''}
    </section>
  `;
}

/** The proof owner as [picture] name [seal]: the name goes to their profile, the seal opens how it was checked. Nothing without a proof. */
export function authorWidget(app: AppPage, align: 'start' | 'end' = 'end') {
  const p = app.publisher;
  if (!p) return '';
  return html`
    <span class="flex min-w-0 items-center gap-2 ${align === 'end' ? 'justify-end' : ''}">
      <a href=${`/profile/${p.npub}`} class="group flex min-w-0 items-center gap-2">${avatar(p.name, p.picture, 20)}<b class="truncate font-semibold text-text group-hover:underline">${p.name}</b></a>
      ${verifiedButton()}
    </span>
  `;
}

/** Where the listing stands, first in the card: verified by a certificate proof, published by the developer without one, or indexed. */
function standing(app: AppPage) {
  const line = 'text-body leading-[1.6] text-text-2';
  const claim = html`<span class="text-caption"><span aria-hidden="true">🛠️</span> Are you the developer? <a href="/docs/publish" class="${LINK}">Claim your app</a></span>`;
  if (app.publisher) return '';
  if (app.developerListed && app.signer) {
    const s = app.signer;
    return html`
      <p class=${line}>
        <b class="font-semibold text-text">Published by</b>
        <a href=${`/profile/${s.npub}`} class="mx-1 inline-flex items-baseline gap-1.5 font-semibold text-text hover:underline"><span class="inline-flex self-center">${avatar(s.name, s.picture, 20)}</span>${s.name}</a>
        with their own key, but without a proof that they own the signing certificate.
        ${claim}
      </p>
    `;
  }
  const from = app.releaseSource || app.repository;
  const source = from ? html`<code class="font-mono text-caption break-all">${from}</code>` : '';
  return html`<p class=${line}><span aria-hidden="true">🔒</span> <b class="font-semibold text-text">Indexed.</b> ${app.name} is tracked by the Zapstore indexer${source ? html` from ${source}` : ''} and its releases are signed with the catalog key. ${claim}</p>`;
}

/** A few of the sensitive permissions by name, then how many more. The rest are listed in the Zapstore app. */
function permissions(app: AppPage) {
  const { permissions: named, other } = app.security;
  const shown = named.slice(0, PERMISSIONS_SHOWN);
  const more = named.length - shown.length + other.length;
  if (shown.length === 0 && more === 0) return '';
  const count = shown.length ? `and ${more} more` : `${more} ${more === 1 ? 'permission' : 'permissions'}`;
  return html`
    <div>
      <h3 class="text-caption font-semibold text-text-2">Permissions</h3>
      <p class="mt-2.5 flex flex-wrap items-center gap-2 text-body-sm text-text-2">
        ${shown.map((p) => html`<span class="inline-flex h-6 items-center rounded-full bg-surface-2 px-2.5 text-label font-medium text-text" title=${p.note || p.id}>${p.label}</span>`)}
        ${more > 0 ? html`<span>${count}. See all of them in the app.</span>` : ''}
      </p>
    </div>
  `;
}

/** The seal next to the app name. It opens the dialog below. Only apps with an active C1 proof have one. */
export function verifiedButton() {
  return html`
    <button type="button" popovertarget=${VERIFIED_ID} aria-label="Verified author: show how it was checked"
      class="grid shrink-0 cursor-pointer place-items-center rounded-full transition-transform duration-140 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-text">
      ${verifiedMark('size-5')}
    </button>
  `;
}

/** What the C1 proof says: who, which key, which certificate, and when. Native popover, no script. */
export function verifiedDialog(app: AppPage) {
  const p = app.publisher;
  if (!p) return '';
  const certificate = app.release?.certificate ?? '';
  return html`
    <div id=${VERIFIED_ID} popover aria-labelledby="verified-heading" class="w-[min(100%_-_24px,460px)] ${OVERLAY}">
      <div class="relative p-5 md:p-6">
        ${closeButton(VERIFIED_ID, 'absolute top-3 right-3')}
        <div class="flex items-center gap-2.5 pr-10">
          ${verifiedMark('size-7')}
          <h2 id="verified-heading" class="text-title-3">Verified author</h2>
        </div>
        <p class="mt-3 text-body leading-[1.5] text-text-2"><b class="font-semibold text-text">${p.name}</b> proved control of the key that signs ${app.name}. The proof is a NIP-C1 event on Nostr, tied to the certificate below.</p>

        <dl class="mt-4">
          ${row('Developer', html`<a href=${`/profile/${p.npub}`} class="${LINK} truncate">${p.name}</a>`)}
          ${row('Developer key', copyable(p.npub, shortNpub(p.npub), 'Copy public key'))}
          ${certificate ? row('Signing certificate', block(certificate, 'Copy certificate SHA-256')) : ''}
          ${row(app.developerListed ? 'APK checked by' : 'Listed by', html`<span class="font-medium">${CATALOG_RELAY_HOST}</span>${app.developerListed ? html`<span class="mt-0.5 block text-caption leading-[1.4] text-text-2">It read the APK and found it signed with this certificate before listing the release.</span>` : ''}`)}
          ${row('Proof published', dateLabel(p.proof.createdAt) || 'Unknown')}
          ${p.proof.expiry > 0 ? row('Valid until', dateLabel(p.proof.expiry)) : ''}
          ${row('Proof event', html`${copyable(p.proof.id, `${p.proof.id.slice(0, 8)}…${p.proof.id.slice(-8)}`, 'Copy event id')}<span class="mt-0.5 block text-caption text-text-2">in ${CATALOG_RELAY_HOST}</span>`)}
        </dl>

        <a href="/docs/trust" class="${LINK} mt-4 inline-block text-body-sm">How trust works</a>
      </div>
    </div>
  `;
}

function row(term: string, value: unknown) {
  return html`
    <div class="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-3 border-t border-line py-2.5 text-body-sm first:border-t-0">
      <dt class="pt-px text-text-3">${term}</dt>
      <dd class="min-w-0 text-text">${value}</dd>
    </div>
  `;
}

function copyable(value: string, shown: string, label: string) {
  return html`
    <span class="flex min-w-0 items-center justify-between gap-2">
      <span class="min-w-0 truncate text-caption font-medium text-text-2 tabular-nums" title=${value}>${shown}</span>
      <copy-button value=${value} label=${label}></copy-button>
    </span>
  `;
}

/** A long value shown whole, wrapped. */
function block(value: string, label: string) {
  return html`
    <span class="flex min-w-0 items-start justify-between gap-2">
      <span class="min-w-0 text-label leading-[1.6] font-medium break-all text-text-2 tabular-nums select-all">${value}</span>
      <copy-button value=${value} label=${label}></copy-button>
    </span>
  `;
}
