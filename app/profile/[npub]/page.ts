import { html, notFound, redirect, unsafeHTML } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { nprofileKey } from '#lib/utils/naddr.ts';
import { npubEncode, pubkeyFrom } from '#lib/utils/npub.ts';
import { CONTAINER, appRow, countBadge } from '#lib/utils/ui.ts';
import { stackItem } from '#modules/apps/utils/ui/browse.ts';
import '#modules/admin/components/own-apps-note.ts';
import '#modules/admin/components/profile-extras.ts';
import '#modules/apps/components/activity-feed.ts';
import { activityCatalog } from '#modules/apps/queries/activity.server.ts';
import { CATALOG_CACHE_CONTROL } from '#modules/catalog/cache.ts';
import { richHtml } from '../../../modules/apps/queries/rich-text.server.ts';
import { profilePage } from '#modules/profile/queries/profile-page.server.ts';

const ABOUT = 'max-w-[680px] text-body leading-[1.6] text-text-2 [overflow-wrap:anywhere]';

/** The about, clipped behind Show more once it runs past about ten lines. */
function aboutBlock(rendered: string, plain: string) {
  if (!rendered) return '';
  const long = plain.length > 500 || (plain.match(/\n/g) ?? []).length > 6;
  if (!long) return html`<div class="mt-5 ${ABOUT}">${unsafeHTML(rendered)}</div>`;
  return html`
    <input type="checkbox" id="profile-about" class="see-more sr-only">
    <div class="see-more-body mt-5 ${ABOUT}">${unsafeHTML(rendered)}</div>
    <label for="profile-about" class="mt-3 inline-block cursor-pointer text-body-sm font-medium text-action-text hover:text-text"><span class="more">Show more</span><span class="less">Show less</span></label>
  `;
}

/** An `npub`, hex, or `nprofile`. Anything but the `npub` goes to the `npub`. */
function keyOf(raw: string): string {
  const pubkey = pubkeyFrom(raw) || nprofileKey(raw);
  if (!pubkey) throw notFound();
  if (raw !== npubEncode(pubkey)) throw redirect(`/profile/${npubEncode(pubkey)}`);
  return pubkey;
}

export async function generateMetadata({ params }: PageProps<'/profile/[npub]'>) {
  const pubkey = pubkeyFrom(params.npub) || nprofileKey(params.npub);
  if (!pubkey) return { title: 'Profile — Zapstore' };
  const p = await profilePage(pubkey);
  return {
    title: `${p.name} — Zapstore`,
    description: p.apps.length ? `${p.apps.length} app${p.apps.length === 1 ? '' : 's'} by ${p.name} on Zapstore.` : `${p.name} on Zapstore.`,
    ...(p.apps.length === 0 && { robots: { index: false, follow: true } }),
    cacheControl: CATALOG_CACHE_CONTROL,
  };
}

export default async function ProfileRoute({ params }: PageProps<'/profile/[npub]'>) {
  const pubkey = keyOf(params.npub);
  const p = await profilePage(pubkey);
  const [[about], catalog] = await Promise.all([
    richHtml([p.about]),
    activityCatalog().catch(() => ''),
  ]);
  return html`
    <main id="main" class="flex-1">
      <section class="${CONTAINER} pt-4 pb-8 md:pt-6">
        <div class="flex items-start gap-5">
          ${avatar(p.hasName ? p.name : '', p.picture, 72)}
          <div class="min-w-0 flex-1">
            <h1 class="truncate text-title-1">${p.name}</h1>
            ${p.nip05 || p.website ? html`
              <p class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-text-2">
                ${p.nip05 ? html`<span class="break-all">${p.nip05.replace(/^_@/, '')}</span>` : ''}
                ${p.website ? html`<a href=${p.website} rel="noopener noreferrer nofollow" target="_blank" class="inline-flex items-center gap-1 break-all text-action-text hover:underline">${p.website.replace(/^https?:\/\//, '')}${icon('external', 'size-3.5')}</a>` : ''}
              </p>
            ` : ''}
          </div>
        </div>
        ${aboutBlock(about, p.about)}
      </section>

      ${p.apps.length ? html`
        <section class="${CONTAINER} pb-10" aria-labelledby="profile-apps">
          <h2 id="profile-apps" class="mb-3 flex items-center gap-2 text-title-4">Apps ${countBadge(p.apps.length)}</h2>
          <own-apps-note pubkey=${pubkey} count=${p.apps.length} class="block"></own-apps-note>
          <ul class="grid gap-x-8 border-t border-line pt-3 sm:grid-cols-2 lg:grid-cols-3">${p.apps.map((app) => appRow(app))}</ul>
        </section>
      ` : html`
        <own-apps-note pubkey=${pubkey} count="0" class="${CONTAINER} block pb-10"></own-apps-note>
      `}
      ${p.stacks.length ? html`
        <section class="${CONTAINER} pb-10" aria-labelledby="profile-stacks">
          <h2 id="profile-stacks" class="mb-3 flex items-center gap-2 text-title-4">Stacks ${countBadge(p.stacks.length)}</h2>
          <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            ${p.stacks.map((stack) => html`<li data-key=${stack.eventId}>${stackItem(stack, false)}</li>`)}
          </ul>
        </section>
      ` : ''}
      <section id="activity" class="${CONTAINER} pb-20 scroll-mt-24" aria-labelledby="activity-heading">
        <h2 id="activity-heading" class="text-title-2">Activity</h2>
        <activity-feed catalog=${catalog} author=${pubkey} stacks=${JSON.stringify(p.activity)} class="block"></activity-feed>
      </section>
      <profile-extras pubkey=${pubkey}></profile-extras>
    </main>
  `;
}
