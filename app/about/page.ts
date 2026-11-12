import { html } from '@webjsdev/core';
import { BLOG_URL, GITHUB_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';
import { team } from '#modules/about/utils/ui/team.ts';

const PRINCIPLES = [
  { title: 'Private by default', body: 'The catalog lives on your phone, so we never learn what you search for or install.' },
  { title: 'No gatekeepers', body: 'Nobody needs permission to publish an app or run a store, us included.' },
  { title: 'Developers in charge', body: 'Developers publish on their own terms, and people can zap them directly.' },
  { title: 'An identity that is yours', body: 'You sign in with a key you hold, not an account we grant.' },
  { title: 'Trust you can verify', body: 'It is open source and everything is signed, so you never take anyone’s word for it.' },
  { title: 'A phone you own', body: 'The device in your pocket should answer to you.' },
];

export const metadata = {
  title: 'About — Zapstore',
  description: 'What Zapstore believes, who makes it, and who funds it.',
};

export default function About() {
  return html`
    <main id="main" class="flex-1">
      <section class="${CONTAINER} py-16 md:py-24">
        <h1 class="text-display">About Zapstore</h1>
        <p class="mt-8 max-w-[64ch] text-lead leading-[1.6] text-text-2">Our mission is to keep software distribution open. Zapstore is an open source app store for Android where people install what they choose, developers publish without asking permission, and nobody sits in the middle.</p>
        <ul class="mt-12 grid max-w-[60rem] gap-x-16 gap-y-8 md:grid-cols-3">
          ${PRINCIPLES.map((item) => html`
            <li>
              <h2 class="text-title-4 font-semibold">${item.title}</h2>
              <p class="mt-2 max-w-[34ch] text-body leading-[1.55] text-text-2">${item.body}</p>
            </li>
          `)}
        </ul>
        <p class="mt-12 max-w-[64ch] text-lead leading-[1.6] text-text-2">Zapstore is incubated by And Other Stuff and supported by OpenSats, HRF and Freedom Tech Co.</p>
        <div class="mt-9 flex flex-wrap gap-3">
          <a href=${BLOG_URL} class=${buttonClass('outline')}>Read the blog</a>
          <a href=${GITHUB_URL} class=${buttonClass('outline')}>${icon('github', 'size-[18px]')}Source code</a>
        </div>
      </section>
      ${team()}
    </main>
  `;
}
