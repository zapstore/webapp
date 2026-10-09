import { html } from '@webjsdev/core';
import { DEVELOPER_FAQ } from '#modules/help/developer-faq.ts';
import { docColumns, docHeader, faqMarkdown } from '#modules/help/ui.ts';

export const metadata = {
  title: 'Developer FAQ — Zapstore',
  description: 'Publishing with zsp, signing, indexed and claimed listings, zaps, and what to check when a publish fails.',
};

export default function DeveloperFaq() {
  return docColumns(html`
    ${docHeader('Developer FAQ', 'Publishing, signing, and the usual reasons a release doesn’t show up.')}
    <div class="mt-12 grid gap-12">
      ${DEVELOPER_FAQ.map((group) => html`
        <section id=${group.id} class="scroll-mt-24" aria-labelledby=${`${group.id}-heading`}>
          <h2 id=${`${group.id}-heading`} class="text-[1.375rem] leading-[1.25] font-semibold tracking-[-0.02em]">${group.title}</h2>
          <div class="mt-4">${faqMarkdown(group.items, 'docs')}</div>
        </section>
      `)}
    </div>
  `, DEVELOPER_FAQ.map((group) => ({ id: group.id, label: group.title })));
}
