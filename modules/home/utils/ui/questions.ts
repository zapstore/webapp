import { html } from '@webjsdev/core';
import { USER_FAQ_URL } from '#lib/links.ts';
import { CONTAINER, LINK } from '#lib/utils/ui.ts';
import { FAQ } from '#modules/help/content.ts';
import { faqList } from '#modules/help/ui.ts';

const ASK = [
  'Is Zapstore free?',
  'Do I need an account?',
  'Does Zapstore work without Google Play?',
  'What does a changed certificate mean?',
  'What does Zapstore know about me?',
];

/** Questions the docs already answer, above the download card. */
export function questions() {
  const items = ASK.map((q) => {
    const found = FAQ.find((item) => item.q === q);
    if (!found) throw new Error(`missing FAQ: ${q}`);
    return found;
  });
  return html`
    <section id="questions" class="pb-8 md:pb-16" aria-labelledby="questions-heading">
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="questions-heading" class="lp-section-title max-w-[14ch]">Before you <span class="mark">download</span></h2>
      </div>
      <div class="${CONTAINER} mt-10 md:mt-14">${faqList(items, 'docs')}</div>
      <p class="${CONTAINER} mt-6 text-body text-text-2"><a href=${USER_FAQ_URL} class=${LINK}>More questions</a></p>
    </section>
  `;
}
