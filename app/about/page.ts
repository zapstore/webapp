import { html } from '@webjsdev/core';
import { BLOG_URL, GITHUB_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';
import { team } from '#modules/about/utils/ui/team.ts';

export const metadata = {
  title: 'About — Zapstore',
  description: 'Who makes Zapstore, who funds it, and why it is built so your app list stays on your phone.',
};

export default function About() {
  return html`
    <main id="main" class="flex-1">
      <section class="${CONTAINER} py-16 md:py-24">
        <h1 class="text-display font-semibold">About Zapstore</h1>
        <div class="mt-8 grid max-w-[64ch] gap-5 text-lg leading-[1.6] text-text-2">
          <p>Zapstore is an open source app store for Android, built for people who want their phone to stay theirs. Keeping apps up to date shouldn’t mean telling a company every app you have.</p>
          <p>The catalog is open and ungated, so any developer can publish without asking. It’s also open data, so no single company, including us, can lock you in. Zapstore is incubated by And Other Stuff and supported by OpenSats, HRF and Freedom Tech Co.</p>
        </div>
        <div class="mt-9 flex flex-wrap gap-3">
          <a href=${BLOG_URL} class=${buttonClass('outline')}>Read the blog</a>
          <a href=${GITHUB_URL} class=${buttonClass('outline')}>${icon('github', 'size-[18px]')}Source code</a>
        </div>
      </section>
      ${team()}
    </main>
  `;
}
