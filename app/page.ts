import { html } from '@webjsdev/core';
import { CATALOG_CACHE_CONTROL } from '#modules/catalog/cache.ts';
import { voicePosts } from '#modules/home/queries/voices.server.ts';
import { catalogs } from '#modules/home/utils/ui/catalogs.ts';
import { download } from '#modules/home/utils/ui/download.ts';
import { hero } from '#modules/home/utils/ui/hero.ts';
import { privacy } from '#modules/home/utils/ui/privacy.ts';
import { provenance } from '#modules/home/utils/ui/provenance.ts';
import { saying } from '#modules/home/utils/ui/quotes.ts';
import { social } from '#modules/home/utils/ui/social.ts';
export const metadata = {
  title: 'Zapstore — The private app store for Android',
  description: 'An app store for Android that keeps your searches and installed apps on your phone, and shows who signed each app and what it does before you install it. Open source and built on open protocols.',
  cacheControl: CATALOG_CACHE_CONTROL,
};

export default async function Home() {
  const posts = await voicePosts();
  return html`
    <main id="main">
      ${hero()}
      ${privacy()}
      ${provenance()}
      ${catalogs()}
      ${social()}
      ${saying(posts)}
      ${download()}
    </main>
  `;
}
