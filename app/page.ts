import { html } from '@webjsdev/core';
import { landingData } from '../modules/home/queries/landing.server.ts';
import { voicePosts } from '../modules/home/queries/voices.server.ts';
import { download } from '#modules/home/utils/ui/download.ts';
import { features } from '#modules/home/utils/ui/features.ts';
import { hero } from '#modules/home/utils/ui/hero.ts';
import { privacy } from '#modules/home/utils/ui/privacy.ts';
import { saying } from '#modules/home/utils/ui/quotes.ts';
import { shelves } from '#modules/home/utils/ui/shelves.ts';
export const metadata = {
  title: 'Zapstore — The private app store for Android',
  description: 'Zapstore is a private, open app store for Android. Search and update checks happen on your phone, no account is needed, and every app shows what it does with your data.',
};

export const revalidate = 300;

export default async function Home() {
  const data = await landingData();
  const posts = voicePosts();
  return html`
    <main id="main">
      ${hero(data.hero)}
      ${privacy()}
      ${features(data.shelves[0]?.apps ?? [])}
      ${shelves(data.shelves)}
      ${saying(posts)}
      ${download()}
    </main>
  `;
}
