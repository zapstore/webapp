import { html } from '@webjsdev/core';
import { CATALOG_CACHE_CONTROL } from '#modules/catalog/cache.ts';
import { socialData } from '#modules/home/queries/social.server.ts';
import { voicePosts } from '#modules/home/queries/voices.server.ts';
import { catalogs } from '#modules/home/utils/ui/catalogs.ts';
import { download } from '#modules/home/utils/ui/download.ts';
import { hero } from '#modules/home/utils/ui/hero.ts';
import { privacy } from '#modules/home/utils/ui/privacy.ts';
import { provenance } from '#modules/home/utils/ui/provenance.ts';
import { questions } from '#modules/home/utils/ui/questions.ts';
import { saying } from '#modules/home/utils/ui/quotes.ts';
import { social } from '#modules/home/utils/ui/social.ts';
export const metadata = {
  title: 'Zapstore — The private app store for Android',
  description: 'The private app store for your Android. Search and updates run on your phone. Every install is checked against its developer’s signature and scanned for trackers. Sign in only to comment and share.',
  cacheControl: CATALOG_CACHE_CONTROL,
};

export default async function Home() {
  const [posts, activity] = await Promise.all([voicePosts(), socialData()]);
  return html`
    <main id="main">
      ${hero()}
      ${privacy()}
      ${provenance()}
      ${catalogs()}
      ${social(activity)}
      ${saying(posts)}
      ${questions()}
      ${download()}
    </main>
  `;
}
