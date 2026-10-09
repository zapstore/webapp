import { html, unsafeHTML } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { renderMarkdown } from '#modules/apps/markdown.ts';
import { DOC_PAGES, DOCS_NAV } from '#modules/help/content.ts';
import type { DocLink, Question } from '#modules/help/content.ts';

export function docsPath(url: string): string {
  const path = new URL(url, 'http://localhost').pathname;
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

export function docsNav(path: string) {
  return html`
    <nav aria-label="Documentation" class="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <details class="group border-b border-line lg:hidden">
        <summary class="flex cursor-pointer list-none items-center justify-between py-2.5 text-[15px] font-medium">
          Contents
          ${icon('chevron-right', 'size-4 text-text-2 transition-transform duration-200 ease-out group-open:rotate-90')}
        </summary>
        <div class="grid gap-5 pt-2 pb-4">
          ${DOCS_NAV.map((group) => html`
            <div>
              <p class="px-3 text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">${group.title}</p>
              <ul class="mt-1 grid">
                ${group.links.map((link) => html`<li>${navLink(link, path, true)}</li>`)}
              </ul>
            </div>
          `)}
        </div>
      </details>
      <div class="hidden lg:grid lg:gap-7">
        ${DOCS_NAV.map((group) => html`
          <div>
            <p class="px-3 text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">${group.title}</p>
            <ul class="mt-2 grid gap-0.5">
              ${group.links.map((link) => html`<li>${navLink(link, path, true)}</li>`)}
            </ul>
          </div>
        `)}
      </div>
    </nav>
  `;
}

export function docsPager(path: string) {
  const index = DOC_PAGES.findIndex((page) => page.href === path);
  if (index < 0) return '';
  const prev = DOC_PAGES[index - 1];
  const next = DOC_PAGES[index + 1];
  return html`
    <nav aria-label="Previous and next" class="mt-16 flex max-w-[68ch] items-center justify-between gap-4 border-t border-line pt-6">
      ${prev
        ? html`<a href=${prev.href} class="inline-flex items-center gap-1.5 text-[15px] font-medium text-text-2 transition-colors duration-140 hover:text-text">${icon('chevron-left', 'size-4')}${prev.label}</a>`
        : html`<span></span>`}
      ${next
        ? html`<a href=${next.href} class="inline-flex items-center gap-1.5 text-[15px] font-medium text-text-2 transition-colors duration-140 hover:text-text">${next.label}${icon('chevron-right', 'size-4')}</a>`
        : ''}
    </nav>
  `;
}

export function docHeader(title: string, lead: string) {
  return html`
    <header>
      <h1 class="text-[2rem] leading-[1.15] font-semibold tracking-[-0.03em]">${title}</h1>
      <p class="mt-3 max-w-[68ch] text-lg leading-[1.55] text-text-2">${lead}</p>
    </header>
  `;
}

export function docColumns(body: unknown, outline: { id: string; label: string }[]) {
  return html`
    <div class="xl:grid xl:grid-cols-[minmax(0,68ch)_13rem] xl:justify-between xl:gap-12">
      <div class="min-w-0 max-w-[68ch]">${body}</div>
      ${onThisPage(outline)}
    </div>
  `;
}

export function faqList(questions: Question[], tone: 'card' | 'docs' = 'card') {
  return faqShell(questions, tone, (answer) => html`<p class="${answerClass(tone)}">${answer}</p>`);
}

/** FAQ answers written in markdown. Used for the developer FAQ, where answers include code. */
export function faqMarkdown(questions: Question[], tone: 'card' | 'docs' = 'card') {
  return faqShell(questions, tone, (answer) => html`
    <div class="about ${answerClass(tone)} [&>*:first-child]:mt-0">${unsafeHTML(renderMarkdown(answer, true))}</div>
  `);
}

export function docArticle(title: string, lead: string, body: string, headings: { id: string; text: string }[]) {
  return docColumns(html`
    ${docHeader(title, lead)}
    <div class="about mt-10 text-[17px] leading-[1.7] text-text-2 [&>*:first-child]:mt-0">${unsafeHTML(body)}</div>
  `, headings.map((heading) => ({ id: heading.id, label: heading.text })));
}

function onThisPage(items: { id: string; label: string }[]) {
  if (items.length === 0) return '';
  return html`
    <nav aria-label="On this page" class="sticky top-24 hidden self-start xl:block">
      <p class="text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">On this page</p>
      <ul class="mt-3 grid gap-2 border-l border-line pl-3">
        ${items.map((item) => html`
          <li><a href=${`#${item.id}`} class="block text-[13px] leading-snug text-text-2 transition-colors duration-140 hover:text-text">${item.label}</a></li>
        `)}
      </ul>
    </nav>
  `;
}

function navLink(link: DocLink, path: string, block: boolean) {
  const href = path === '/docs' && link.href.startsWith('/docs#') ? link.href.slice('/docs'.length) : link.href;
  const current = href === path;
  const cls = `${block ? 'flex w-full' : 'inline-flex shrink-0'} h-9 items-center rounded-sm px-3 text-[15px] whitespace-nowrap transition-colors duration-140 ${current ? 'bg-surface-2 font-medium text-text' : 'text-text-2 hover:bg-surface-1 hover:text-text'}`;
  if (current) return html`<a href=${href} aria-current="page" class=${cls}>${link.label}</a>`;
  return html`<a href=${href} class=${cls}>${link.label}</a>`;
}

function faqShell(questions: Question[], tone: 'card' | 'docs', answer: (text: string) => unknown) {
  if (tone === 'docs') {
    return html`
      <div class="divide-y divide-line border-y border-line">
        ${questions.map(({ q, a }) => html`
          <details class="group">
            <summary class="flex cursor-pointer list-none items-start justify-between gap-6 py-4 text-[17px] leading-snug font-medium tracking-[-0.01em]">
              ${q}
              ${icon('plus', 'mt-0.5 size-5 shrink-0 text-text-2 transition-transform duration-220 ease-out group-open:rotate-45')}
            </summary>
            <div class="pb-5">${answer(a)}</div>
          </details>
        `)}
      </div>
    `;
  }
  return html`
    <div class="grid gap-3">
      ${questions.map(({ q, a }) => html`
        <details class="group rounded-lg border border-line bg-canvas transition-colors duration-140 hover:border-line-strong open:border-line-strong">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-6 p-5 text-lg font-medium tracking-[-0.01em] md:px-7 md:py-6 md:text-xl">
            ${q}
            ${icon('plus', 'size-5 text-text-2 transition-transform duration-220 ease-out group-open:rotate-45')}
          </summary>
          <div class="px-5 pb-5 md:px-7 md:pb-[26px]">${answer(a)}</div>
        </details>
      `)}
    </div>
  `;
}

function answerClass(tone: 'card' | 'docs') {
  return tone === 'docs'
    ? 'max-w-[68ch] text-[15px] leading-[1.65] text-text-2'
    : 'max-w-[66ch] leading-[1.6] text-text-2';
}
