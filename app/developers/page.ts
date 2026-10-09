import { html } from '@webjsdev/core';
import { developerHero, developerPoints, developerTools, protocols } from '#modules/developers/utils/ui/sections.ts';

export const metadata = {
  title: 'Developers — Zapstore',
  description: 'Publish without asking. Sign with your key, keep every zap, and let people see the certificate behind the file.',
};

export default function Developers() {
  return html`
    <main id="main" class="flex-1">
      ${developerHero()}
      ${developerPoints()}
      ${protocols()}
      ${developerTools()}
    </main>
  `;
}
