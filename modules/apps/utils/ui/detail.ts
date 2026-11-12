import { html, unsafeHTML } from '@webjsdev/core';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { CARD, CARD_TITLE, CONTAINER, LINK, appRow, appTile, buttonClass, versionPill } from '#lib/utils/ui.ts';
import type { AppPage } from '#modules/apps/types.ts';
import { dateLabel, hostOf } from '#modules/apps/utils/format.ts';
import { catalogSource, securityCard, unclaimedButton, unclaimedDialog, verifiedButton, verifiedDialog } from '#modules/apps/utils/ui/evidence.ts';
import { sourceLine } from '#modules/apps/utils/ui/source.ts';
import { installButton, installModal } from '#modules/apps/utils/ui/install.ts';
import '#modules/apps/components/app-comments.ts';
import '#modules/apps/components/app-zaps.ts';
import { stackHref } from '#modules/apps/utils/ui/browse.ts';
import '#modules/admin/components/app-extras.ts';
import '#modules/admin/components/app-edit.ts';
import '#modules/admin/components/proof-claim.ts';
import '#modules/apps/components/screenshot-gallery.ts';

/** 88px tile, the name level with its top and the byline level with its bottom (as on Android): the claimed author with the seal, an unclaimed signer with the amber mark, or where a catalog app comes from. The version lives in the release card. */
export function appHead(app: AppPage) {
  return html`
    <section class="${CONTAINER} pt-4 md:pt-6" aria-labelledby="app-name">
      <div class="flex flex-wrap items-start gap-x-5 gap-y-3 md:gap-x-7">
        ${appTile(app, 72)}
        <div class="flex min-h-[72px] min-w-[12rem] flex-1 flex-col justify-between gap-1">
          <h1 id="app-name" class="min-w-0 text-[clamp(30px,1.4vw+18px,40px)] leading-[1.08] font-bold tracking-[-0.02em] break-words">${app.name}</h1>
          <div class="min-w-0">
            <div class="min-w-0 text-body-sm text-text-2">${byline(app)}</div>
            <app-extras ident=${app.ident} status class="mt-2 flex flex-wrap items-center gap-2.5 text-[17px] leading-7 text-text-3 empty:hidden"></app-extras>
          </div>
        </div>
        <div class="ml-auto flex shrink-0 items-center gap-2 max-md:w-full max-md:justify-end">
          <app-edit ident=${app.ident} name=${app.name}></app-edit>
          <proof-claim ident=${app.ident} name=${app.name} ?claimed=${!!app.publisher}></proof-claim>
        </div>
      </div>
    </section>
    ${installModal(app)}
    ${verifiedDialog(app)}
    ${unclaimedDialog(app)}
  `;
}

/** One of three: "by [picture] Name [seal]" for a claimed app, "by [picture] Name [amber mark]" for a signer who has not claimed it, or the source line and an info mark for a catalog listing. */
function byline(app: AppPage) {
  const who = (name: string, picture: string, npub: string) => html`
    <span>by</span>
    <a href=${`/profile/${npub}`} class="group flex min-w-0 items-center gap-2">
      ${avatar(name, picture, 22)}
      <b class="truncate font-semibold text-text group-hover:underline">${name}</b>
    </a>
  `;
  const p = app.publisher;
  if (p) return html`<div class="flex min-w-0 flex-wrap items-center gap-2">${who(p.name, p.picture, p.npub)}${verifiedButton()}</div>`;
  if (app.developerListed && app.signer) {
    const s = app.signer;
    return html`<div class="flex min-w-0 flex-wrap items-center gap-2">${who(s.name, s.picture, s.npub)}${unclaimedButton('signer')}</div>`;
  }
  const from = catalogSource(app);
  return html`<div class="flex min-w-0 flex-wrap items-center gap-2">${from ? sourceLine(from, 'text-text-2') : html`<span>Listed by the Zapstore catalog</span>`}${unclaimedButton('catalog')}</div>`;
}

/** Thumbnails in a scrolling strip; a click opens them full size. */
export function screenshots(app: AppPage) {
  if (app.images.length === 0) return '';
  return html`
    <section class="mt-10" aria-label="Screenshots">
      <div class=${CONTAINER}>
        <screenshot-gallery images=${JSON.stringify(app.images)} label=${app.name} class="block"></screenshot-gallery>
      </div>
    </section>
  `;
}

/** Prose past about 12 lines is clipped behind a Show more toggle; shorter prose shows whole. */
function clampable(id: string, content: unknown, cls: string, long: boolean) {
  if (!long) return html`<div class=${cls}>${content}</div>`;
  return html`
    <input type="checkbox" id=${id} class="see-more sr-only">
    <div class="see-more-body ${cls}">${content}</div>
    <label for=${id} class="mt-3 inline-block cursor-pointer text-body-sm font-medium text-action-text hover:text-text"><span class="more">Show more</span><span class="less">Show less</span></label>
  `;
}

function isLong(markup: string): boolean {
  const text = markup.replace(/<[^>]+>/g, '');
  const blocks = (markup.match(/<(p|li|h[1-6]|pre|blockquote)\b/g) ?? []).length;
  return text.length > 700 || blocks > 8;
}

const ABOUT_CLS = 'about max-w-[68ch] text-lead leading-[1.6] text-text-2';
const SWAP = `cursor-pointer ${LINK}`;

/**
 * The description. When the enricher wrote it from the APK it says so in small type, and where the developer's own listing
 * text also exists a link swaps between the two (a checkbox and sibling selectors, no script).
 */
export function aboutSection(app: AppPage) {
  const note = 'mt-3 text-caption leading-[1.5] text-text-3';
  const generated = clampable('about-more', app.about ? unsafeHTML(app.about) : html`<p>${app.summary || 'The developer hasn’t added a description yet.'}</p>`, ABOUT_CLS, !app.aboutFromApk && isLong(app.about));
  const both = app.aboutFromApk && app.listingAbout;
  return html`
    <section aria-label="About ${app.name}">
      ${both ? html`
        <input type="checkbox" id="about-original" class="about-swap sr-only" aria-label="Show the developer's original description">
        <div class="about-generated">${generated}</div>
        <div class="about-original">${clampable('listing-more', unsafeHTML(app.listingAbout), ABOUT_CLS, false)}</div>
        <p class="about-generated ${note}"><span aria-hidden="true">✨</span> Summary generated by Zapstore from source. <label for="about-original" class=${SWAP}>View original</label></p>
        <p class="about-original ${note}"><span aria-hidden="true">📄</span> Original description, as the developer published it. <label for="about-original" class=${SWAP}>View summary</label></p>
      ` : html`
        ${generated}
        ${app.aboutFromApk ? html`<p class=${note}><span aria-hidden="true">✨</span> Summary generated by Zapstore from source.</p>` : ''}
      `}
    </section>
  `;
}

/** The zap row: the total and the zappers' faces, drawn in the browser once someone is known to have zapped. */
export function zapsRow(app: AppPage) {
  return html`<app-zaps ident=${app.ident} coordinates=${app.social.coordinates.join(',')} lists=${app.social.lists.join(',')} recipients=${app.social.recipients.join(',')} anchor=${app.social.anchor} payee=${app.social.payee} ?catalog=${app.social.catalogPayee} name=${app.name} id="zaps" class="block scroll-mt-24"></app-zaps>`;
}

/** "Stacked in": one pill per curator whose public stack lists the app, newest first, wrapping. A pill opens the stack. */
export function stackedIn(app: AppPage) {
  if (app.stackedIn.length === 0) return '';
  return html`
    <section class="mt-6" aria-labelledby="stacked-in-heading">
      <h2 id="stacked-in-heading" class="text-label text-text-3 uppercase">Stacked in</h2>
      <ul class="mt-3 flex flex-wrap gap-2.5">
        ${app.stackedIn.map((stack) => html`
          <li class="min-w-0 max-w-full">
            <a href=${stackHref(stack)} class="flex max-w-[280px] items-center gap-2.5 rounded-full bg-surface-2 py-2 pr-5 pl-2 transition-colors duration-140 hover:bg-surface-3">
              ${avatar(stack.curator.name, stack.curator.picture, 28)}
              <span class="min-w-0 leading-[1.25]">
                <b class="block truncate text-caption font-semibold">${stack.curator.name}</b>
                <small class="block truncate text-caption text-text-3">${stack.name}</small>
              </span>
            </a>
          </li>
        `)}
      </ul>
    </section>
  `;
}

/** A value cut in the middle to fit a line, as Android cuts hashes and ids: its start and its end stay. */
function middle(value: string, max = 24): string {
  if (value.length <= max) return value;
  const head = Math.ceil((max - 1) / 2);
  return `${value.slice(0, head)}…${value.slice(value.length - (max - 1 - head))}`;
}

const SECTION_LABEL = 'text-label text-text-3 uppercase';

/**
 * One card in the about column, laid out as Android's Latest release card and its sheet in one: the version and date,
 * a hairline, the claim and the security read with its permissions, the release notes cut with Read more, then
 * Install, so the button comes after the evidence it rests on. There is no popover: the web has the room.
 */
export function installBand(app: AppPage) {
  const latest = app.releases[0];
  return html`
    <section id="latest-release" class="${CARD} scroll-mt-24 p-5" aria-labelledby="latest-release-heading">
      <h2 id="latest-release-heading" class=${CARD_TITLE}>Latest release</h2>
      ${latest ? html`
        <div class="mt-3 flex items-center gap-3">
          ${versionPill(latest.version)}
          <span class="min-w-0 flex-1 truncate text-body-sm text-text-2 tabular-nums">${dateLabel(latest.date)}</span>
        </div>
        <hr class="mt-3 mb-4 border-line">
      ` : html`<div class="mt-3"></div>`}
      ${securityCard(app)}
      ${latest?.notes ? html`
        <div class="mt-4 border-t border-line pt-4">
          <h3 class=${SECTION_LABEL}>Release notes</h3>
          <div class="mt-3">${clampable('release-notes-more', unsafeHTML(latest.notes), 'about notes text-body leading-[1.6] text-text-2 [overflow-wrap:anywhere]', isLong(latest.notes))}</div>
        </div>
      ` : ''}
      <div class="mt-6">${installButton(app.name)}</div>
    </section>
  `;
}

/**
 * The release, the package and the source as one table, as in Android's release sheet: a hairline between rows, the
 * label on the left, the value on the right on one line (cut in the middle when it is long), and for a hash or an id a
 * small copy icon right after the value.
 */
export function detailsCard(app: AppPage) {
  const r = app.release;
  const license = app.license.trim().length <= 48 ? app.license.trim() : '';
  const source = app.security.source;
  const sourceNote = 'The repository could not be read or holds no app code';
  const mark = (name: 'check' | 'alert', cls: string, label: string) => html`<span class="inline-flex shrink-0 ${cls}" title=${label} role="img" aria-label=${label}>${icon(name, 'size-4')}</span>`;
  type Copy = { value: string; label: string };
  const copying = (term: string, value: string, label: string): [string, unknown, Copy?] =>
    [term, value ? middle(value) : '', value ? { value, label: `Copy ${label}` } : undefined];
  const rows: [string, unknown, Copy?][] = [
    ['Size', r?.sizeLabel ?? ''],
    ['Requires', r?.minAndroid ? `${r.minAndroid}+` : ''],
    ['Version code', r?.versionCode ? String(r.versionCode) : ''],
    copying('Package', app.ident, 'package ID'),
    copying('APK SHA-256', app.sha256 ?? '', 'APK SHA-256'),
    copying('Signing certificate', r?.certificate ?? '', 'signing certificate SHA-256'),
    ['License', license || source === true
      ? html`${license || 'None declared'}${source === true && license ? mark('check', 'text-verified', 'License read from the repository') : ''}`
      : ''],
    ['Source code', app.repository || source === false
      ? html`${source === false ? mark('alert', 'text-warning', sourceNote) : ''}${app.repository ? link(app.repository) : 'Not available'}`
      : ''],
    ['Website', app.website ? link(app.website) : ''],
  ];
  return html`
    <section class="${CARD} overflow-hidden" aria-labelledby="details-heading">
      <h2 id="details-heading" class="${CARD_TITLE} px-5 pt-5 pb-2">Details</h2>
      <dl class="text-body-sm">
        ${rows.filter(([, value]) => value).map(([term, value, copy]) => html`
          <div class="relative grid min-h-11 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 border-t border-line px-5">
            <dt class="text-label text-text-3">${term}</dt>
            <dd class="flex min-w-0 items-center justify-end gap-1 text-right text-text"><span class="min-w-0 truncate tabular-nums" title=${copy?.value ?? ''}>${value}</span></dd>
            ${copy ? html`<span class="absolute top-1/2 right-[3px] -translate-y-1/2"><copy-button compact value=${copy.value} label=${copy.label}></copy-button></span>` : ''}
          </div>
        `)}
      </dl>
    </section>
  `;
}

function link(url: string) {
  return html`<a href=${url} rel="noopener noreferrer" class="inline-flex min-w-0 items-center gap-1 ${LINK}"><span class="truncate">${hostOf(url)}</span>${icon('external', 'size-3.5 shrink-0')}</a>`;
}

/** The section is static. `<app-comments>` opens the relay REQs in the browser after load, so a slow relay never holds the page. */
export function commentsSection(app: AppPage) {
  return html`
    <section id="activity" class="scroll-mt-24" aria-labelledby="activity-heading">
      <app-comments ident=${app.ident} coordinates=${app.social.coordinates.join(',')} lists=${app.social.lists.join(',')} recipients=${app.social.recipients.join(',')} anchor=${app.social.anchor} version=${app.releases[0]?.version ?? ''} ?signin=${app.social.signin} class="block"></app-comments>
    </section>
  `;
}

export function relatedApps(app: AppPage) {
  if (app.related.length === 0) return '';
  const slug = app.tags[0] ?? '';
  return html`
    <section class="${CONTAINER} border-t border-line pt-10 pb-16" aria-labelledby="related-heading">
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="related-heading" class="text-title-2">More ${slug.replace(/-/g, ' ')} apps</h2>
        <a href=${`/apps?tag=${encodeURIComponent(slug)}`} class="inline-flex items-center gap-1.5 text-body-sm font-medium text-action-text hover:text-text">See more${icon('arrow-right', 'size-4')}</a>
      </div>
      <ul class="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">${app.related.map((hit) => appRow(hit))}</ul>
    </section>
  `;
}

/** The closing panel, on the same ground as the homepage download card. */
export function getBand(app: AppPage) {
  return html`
    <section class="pb-4" aria-labelledby="get-heading">
      <div class="${CONTAINER} flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-line-strong bg-lines px-6 py-9 md:px-12 md:py-12">
        <div class="flex min-w-0 items-center gap-5">
          ${appTile(app, 64)}
          <div class="min-w-0">
            <h2 id="get-heading" class="text-[clamp(28px,22.5px+1vw,37px)] leading-[1.15] font-bold">Get ${app.name} the private way</h2>
            <p class="mt-2 max-w-[54ch] text-body leading-[1.5] text-text-2">Updates checked on your device, and every release verified before it installs.</p>
          </div>
        </div>
        <div class="flex w-full flex-wrap gap-3 md:w-auto">
          ${installButton('', buttonClass('primary', 'lg', 'max-md:flex-1'))}
        </div>
      </div>
    </section>
  `;
}
