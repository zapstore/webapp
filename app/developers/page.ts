import { html } from '@webjsdev/core';
import { developerHero, developerPoints, developerTools } from '#modules/developers/utils/ui/sections.ts';

export const metadata = {
  title: 'Developers — Zapstore',
  description: 'Publish your Android app on Zapstore in minutes, with no KYC. Thousands of people find and update apps here every day, and their zaps go straight to you.',
};

export default function Developers() {
  return html`
    <main id="main" class="flex-1">
      ${developerHero()}
      ${developerPoints()}
      ${developerTools()}
    </main>
  `;
}
