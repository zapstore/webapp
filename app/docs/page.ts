import { html } from '@webjsdev/core';
import { GITHUB_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { FAQ, GUIDE } from '#modules/help/content.ts';
import type { GuideSection } from '#modules/help/content.ts';
import { docColumns, docHeader, faqList } from '#modules/help/ui.ts';

const HEADING = 'text-[1.375rem] leading-[1.25] font-semibold tracking-[-0.02em]';

export const metadata = {
  title: 'Help and FAQ — Zapstore',
  description: 'How to install Zapstore, keep apps updated privately, read trust signals, choose catalogs, and publish your own app.',
};

export default function DocsPage() {
  return docColumns(html`
    ${docHeader('Help and FAQ', 'Everything you need to install apps privately, read what Zapstore tells you about them, and get help when you’re stuck.')}
    <div class="mt-12 grid gap-14">
      ${GUIDE.map(section)}
      <section id="faq" class="scroll-mt-24" aria-labelledby="faq-heading">
        <h2 id="faq-heading" class=${HEADING}>Frequently asked questions</h2>
        <div class="mt-6">${faqList(FAQ, 'docs')}</div>
      </section>
      <p class="max-w-[68ch] text-[15px] leading-[1.65] text-text-2">The guides above cover installing and trust. Developers should start with the <a href="/docs/publish" class="font-medium text-action-text underline decoration-action-text/40 underline-offset-[3px] hover:text-text">publishing guide</a>. For a bug, open a <a href=${GITHUB_URL} class="font-medium text-action-text underline decoration-action-text/40 underline-offset-[3px] hover:text-text">GitHub issue</a>.</p>
    </div>
  `, [
    ...GUIDE.map((section) => ({ id: section.id, label: section.title })),
    { id: 'faq', label: 'FAQ' },
  ]);
}

function section(s: GuideSection) {
  return html`
    <section id=${s.id} class="scroll-mt-24" aria-labelledby=${`${s.id}-heading`}>
      <h2 id=${`${s.id}-heading`} class=${HEADING}>${s.title}</h2>
      <p class="mt-3 text-lg leading-[1.55] text-text-2">${s.lead}</p>
      <div class="mt-8 grid gap-8">
        ${s.topics.map((topic) => html`
          <div>
            <h3 class="text-[1.0625rem] font-semibold tracking-[-0.015em]">${topic.title}</h3>
            <p class="mt-2 text-[15px] leading-[1.65] text-text-2">${topic.body}</p>
          </div>
        `)}
      </div>
      ${s.link ? html`<a href=${s.link.href} class="mt-6 inline-flex items-center gap-1.5 text-[15px] font-medium text-action-text hover:text-text">${s.link.label}${icon('arrow-right', 'size-4')}</a>` : ''}
    </section>
  `;
}
