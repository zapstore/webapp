import { html } from '@webjsdev/core';
import '#components/copy-button.ts';
import '#modules/admin/components/proof-claim.ts';
import { CATALOG_RELAY_HOST } from '#lib/links.ts';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { LINK, OVERLAY, OVERLAY_SCROLL, badge, closeButton, factBadge, verifiedMark } from '#lib/utils/ui.ts';
import type { AppPage } from '#modules/apps/types.ts';
import { dateLabel } from '#modules/apps/utils/format.ts';
import { sourceLine } from '#modules/apps/utils/ui/source.ts';

/** This many permissions or fewer are listed in full; more are chips with a "What they allow" link, as on Android. */
const PERMISSIONS_IN_FULL = 3;

export const VERIFIED_ID = 'verified-author';

/** Where the app comes from, for an unclaimed app the catalog lists: the release source, else the repository, else the file's host. */
export function catalogSource(app: AppPage): string {
  return app.releaseSource || app.repository || app.release?.apkUrl || '';
}

/** The Privacy and security report: claimed or unclaimed first, then flags, fact badges, the text and permissions. */
export function securityCard(app: AppPage) {
  const s = app.security;
  const lead = s.notice || s.body;
  const rest = s.notice ? s.body : '';
  const empty = !s.pills.length && !s.flags.length && !lead && !s.permissions.length;
  return html`
    <section aria-label="Privacy and security report" class="grid gap-4">
      <div class="grid gap-3">
        <div class="flex flex-wrap gap-2.5">
          ${app.publisher ? badge('Claimed app', 'verified') : badge('Unclaimed app', 'warning')}
          ${s.flags.map((flag) => badge(flag.label, 'warning'))}
          ${s.pills.map((pill) => factBadge(pill))}
        </div>
        ${standing(app)}
      </div>
      ${s.flags.some((flag) => flag.note) ? html`
        <ul class="grid gap-2.5">
          ${s.flags.filter((flag) => flag.note).map((flag) => html`
            <li class="text-body-sm leading-[1.55] text-text-2"><b class="font-semibold text-text">${flag.label}.</b> ${flag.note}</li>
          `)}
        </ul>
      ` : ''}
      ${empty ? html`<p class="text-body leading-[1.6] text-text-2">No privacy and security report for this app yet.</p>` : ''}
      ${lead ? html`<p class="text-body leading-[1.6] text-text">${lead}</p>` : ''}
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

/** For an unclaimed app, one sentence that says nobody has claimed it, and where it comes from. Nothing for a claimed one. */
function standing(app: AppPage) {
  if (app.publisher) return '';
  const line = 'text-body-sm leading-[1.6] text-text-2';
  const claim = html`<span class="mt-1 block text-caption">Are you the developer? <a href="/help/publish#claim-from-the-app-page" class="${LINK}">Claim your app</a></span>`;
  const from = catalogSource(app);
  if (app.developerListed && app.signer) {
    return html`<p class=${line}>Whoever published this has not claimed the app as theirs. ${claim}</p>`;
  }
  return html`
    <p class=${line}>
      The catalog lists this app${from ? html` from ${sourceLine(from, 'font-medium text-text')}` : ''} and signs its releases. The developer has not claimed it.
      ${claim}
    </p>
  `;
}

/**
 * The permissions that have plain words. A few read in full on one plate, a row each: the chip, the Android name
 * small, what it lets the app do, and what was found. More than that show as chips, and "What they allow" opens the
 * plate in their place.
 */
function permissions(app: AppPage) {
  const lines = app.security.permissions;
  if (lines.length === 0) return '';
  const plate = html`
    <ul class="overflow-hidden rounded-md border border-line">
      ${lines.map((line) => html`
        <li class="grid gap-1.5 px-3 py-3 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-line">
          <span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            ${badge(line.label, 'neutral', 'sm')}
            <span class="min-w-0 truncate text-label text-text-3">${line.id}</span>
          </span>
          <span class="text-body-sm text-text">${line.does}</span>
          ${line.note ? html`<span class="text-caption leading-[1.5] text-text-2">${line.note}</span>` : ''}
        </li>
      `)}
    </ul>
  `;
  const body = lines.length <= PERMISSIONS_IN_FULL
    ? plate
    : html`
      <details class="group">
        <summary class="grid cursor-pointer list-none gap-2.5 marker:hidden [&::-webkit-details-marker]:hidden">
          <span class="flex flex-wrap gap-2 group-open:hidden">${lines.map((line) => badge(line.label, 'neutral', 'sm'))}</span>
          <span class="text-body-sm font-semibold text-action-text hover:underline"><span class="group-open:hidden">What they allow</span><span class="hidden group-open:inline">Show less</span></span>
        </summary>
        <div class="mt-3">${plate}</div>
      </details>
    `;
  return html`
    <div class="border-t border-line pt-4">
      <h3 class="text-label text-text-3 uppercase">Permissions</h3>
      <div class="mt-3">${body}</div>
    </div>
  `;
}

/** The seal next to the author of a claimed app. It opens the dialog below. */
export function verifiedButton() {
  return html`
    <button type="button" popovertarget=${VERIFIED_ID} aria-label="Claimed app: show how the claim was checked"
      class="grid shrink-0 cursor-pointer place-items-center rounded-full transition-transform duration-140 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-text">
      ${verifiedMark('size-5')}
    </button>
  `;
}

export const UNCLAIMED_ID = 'unclaimed-app';

/** The amber mark beside a signer who has not claimed the app, or the info mark beside where a catalog app comes from. */
export function unclaimedButton(kind: 'signer' | 'catalog') {
  const label = kind === 'signer' ? 'Unclaimed app: what that means' : 'About this listing';
  return html`
    <button type="button" popovertarget=${UNCLAIMED_ID} aria-label=${label}
      class="grid shrink-0 cursor-pointer place-items-center rounded-full transition-transform duration-140 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-text ${kind === 'signer' ? 'text-warning' : 'text-text-3 hover:text-text'}">
      ${icon(kind === 'signer' ? 'alert' : 'info', 'size-5')}
    </button>
  `;
}

/** What "unclaimed" means, where the app comes from, and how to claim it. */
export function unclaimedDialog(app: AppPage) {
  if (app.publisher) return '';
  const from = catalogSource(app);
  const signer = app.developerListed ? app.signer : null;
  return html`
    <div id=${UNCLAIMED_ID} popover aria-labelledby="unclaimed-heading" class="w-[min(100%_-_24px,460px)] ${OVERLAY}">
      ${closeButton(UNCLAIMED_ID, 'absolute top-3 right-3')}
      <div class="p-5 md:p-6 ${OVERLAY_SCROLL}">
        <div class="flex items-center gap-2.5 pr-10">
          <span class="text-warning">${icon('alert', 'size-7')}</span>
          <h2 id="unclaimed-heading" class="text-title-3">Unclaimed app</h2>
        </div>
        <p class="mt-3 text-body leading-[1.5] text-text-2">
          ${signer
            ? html`<b class="font-semibold text-text">${signer.name}</b> published this listing, but nobody has cryptographically proved they hold the key that signs ${app.name}.`
            : html`The catalog lists ${app.name}${from ? html` from ${sourceLine(from, 'font-medium text-text')}` : ''} and signs its releases. The developer has not claimed it.`}
          The file is still checked before you install it.
        </p>
        <p class="mt-3 text-body-sm text-text-2">Are you the developer? Cryptographically prove you hold the key that signs it.</p>
        <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <proof-claim ident=${app.ident} name=${app.name} inline></proof-claim>
          <a href="/help/security" class="${LINK} text-body-sm">How trust works</a>
        </div>
      </div>
    </div>
  `;
}

/** What the claim says: who, which key, which certificate, and when. Native popover, no script. */
export function verifiedDialog(app: AppPage) {
  const p = app.publisher;
  if (!p) return '';
  const certificate = app.release?.certificate ?? '';
  return html`
    <div id=${VERIFIED_ID} popover aria-labelledby="verified-heading" class="w-[min(100%_-_24px,760px)] ${OVERLAY}">
      ${closeButton(VERIFIED_ID, 'absolute top-3 right-3')}
      <div class="p-5 md:p-6 ${OVERLAY_SCROLL}">
        <div class="flex items-center gap-2.5 pr-10">
          ${verifiedMark('size-7')}
          <h2 id="verified-heading" class="text-title-3">Claimed by the developer</h2>
        </div>
        <p class="mt-3 text-body leading-[1.5] text-text-2"><b class="font-semibold text-text">${p.name}</b> cryptographically proved they hold the key that signs ${app.name}. The claim is a signed proof on Nostr, tied to the certificate below.</p>

        <dl class="mt-4">
          ${row('Developer', html`<a href=${`/profile/${p.npub}`} class="${LINK} truncate">${p.name}</a>`)}
          ${row('Developer key', hash(p.npub), { value: p.npub, label: 'Copy public key' })}
          ${certificate ? row('Signing certificate', hash(certificate), { value: certificate, label: 'Copy certificate SHA-256' }) : ''}
          ${row(app.developerListed ? 'APK checked by' : 'Listed by', html`<span class="font-medium">${CATALOG_RELAY_HOST}</span>${app.developerListed ? html`<span class="mt-0.5 block text-caption leading-[1.4] text-text-2">It read the APK and found it signed with this certificate before listing the release.</span>` : ''}`)}
          ${row('Claim published', dateLabel(p.proof.createdAt) || 'Unknown')}
          ${p.proof.expiry > 0 ? row('Valid until', dateLabel(p.proof.expiry)) : ''}
          ${row('Proof event', html`${hash(p.proof.id)}<span class="mt-0.5 block text-caption text-text-2">in ${CATALOG_RELAY_HOST}</span>`, { value: p.proof.id, label: 'Copy event id' })}
        </dl>

        <a href="/help/security" class="${LINK} mt-4 inline-block text-body-sm">How trust works</a>
      </div>
    </div>
  `;
}

/**
 * A row of the claim table: the label and the value right-aligned. The copy button hangs in the dialog's right padding, so
 * the text keeps the same padding on both sides and every row ends at the same edge, button or not.
 */
function row(term: string, value: unknown, copy?: { value: string; label: string }) {
  return html`
    <div class="relative grid grid-cols-[132px_minmax(0,1fr)] items-start gap-x-3 border-t border-line py-2.5 text-body-sm first:border-t-0">
      <dt class="pt-px text-text-3">${term}</dt>
      <dd class="min-w-0 text-right text-text">${value}</dd>
      ${copy ? html`<span class="absolute top-[13px] -right-[18px]"><copy-button compact value=${copy.value} label=${copy.label}></copy-button></span>` : ''}
    </div>
  `;
}

/** A key, hash or id shown whole. It wraps when the row is too narrow. */
function hash(value: string) {
  return html`<span class="text-label leading-[1.6] font-medium break-all text-text-2 tabular-nums select-all">${value}</span>`;
}
