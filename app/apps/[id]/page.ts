import { html, notFound, redirect } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { SITE_URL } from '#lib/links.ts';
import { addressOf } from '#lib/utils/naddr.ts';
import { CONTAINER } from '#lib/utils/ui.ts';
import { appJsonLd, appUrl } from '#modules/apps/agent.ts';
import { appPage } from '../../../modules/apps/queries/app-page.server.ts';
import { CATALOG_CACHE_CONTROL } from '#modules/catalog/cache.ts';
import {
  aboutSection, appHead, commentsSection, detailsCard, getBand, installBand, relatedApps, screenshots, zapsRow,
} from '#modules/apps/utils/ui/detail.ts';
import '#modules/admin/components/app-extras.ts';

export async function generateMetadata({ params }: PageProps<'/apps/[id]'>) {
  const app = await appPage(identOf(params.id));
  const title = app ? `${app.name} for Android — Zapstore` : 'App — Zapstore';
  const description = app?.summary || 'An app on Zapstore.';
  if (!app) return { title, description, cacheControl: CATALOG_CACHE_CONTROL };
  const url = appUrl(SITE_URL, app.ident);
  const image = app.images[0] || (app.icon.startsWith('http') ? app.icon : '');
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', siteName: 'Zapstore', images: image ? [image] : undefined },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, images: image ? [image] : undefined },
    jsonLd: appJsonLd(app, SITE_URL),
    cacheControl: CATALOG_CACHE_CONTROL,
  };
}

export default async function AppPageRoute({ params }: PageProps<'/apps/[id]'>) {
  // An `naddr` of the listing goes to the app's own page.
  const address = addressOf(identOf(params.id), 32267);
  if (address) redirect(`/apps/${encodeURIComponent(address.identifier)}`, 308);
  const app = await appPage(identOf(params.id));
  if (!app) notFound();
  return html`
    <main id="main" class="flex-1">
      ${appHead(app)}
      ${screenshots(app)}
      <div class="${CONTAINER} grid grid-cols-[minmax(0,1fr)] items-start gap-10 pt-8 pb-16 lg:grid-cols-[minmax(0,1fr)_368px] lg:gap-x-14 lg:gap-y-10">
        <div class="max-lg:order-1 lg:col-span-2">${aboutSection(app)}${zapsRow(app)}</div>
        <div class="contents lg:grid lg:min-w-0 lg:grid-cols-[minmax(0,1fr)] lg:content-start lg:gap-10">
          <div class="min-w-0 max-lg:order-2">${installBand(app)}</div>
          <div class="min-w-0 max-lg:order-4">${commentsSection(app)}</div>
        </div>
        <aside class="min-w-0 max-lg:order-3" aria-label="Details">${detailsCard(app)}</aside>
      </div>
      <app-extras ident=${app.ident}></app-extras>
      ${relatedApps(app)}
      ${getBand(app)}
    </main>
  `;
}

function identOf(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
