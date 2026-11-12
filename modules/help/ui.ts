import { html, unsafeHTML } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { diagram } from '#modules/help/diagrams.ts';
import { example } from '#modules/help/examples.ts';
import { GROUPS, PAGES, neighbours, pageHref } from '#modules/help/pages.ts';
import type { HelpPage } from '#modules/help/pages.ts';
import type { Part } from '#modules/help/render.ts';

/** Page-list groups and the outline heading. The label role: 14px, all caps, +0.08em. */
const SIDE_LABEL = 'text-label font-semibold tracking-[0.08em] text-text-3 uppercase';

export function docsPath(url: string): string {
  const path = new URL(url, 'http://localhost').pathname;
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

/** The page list: a column at the side on wide screens, a disclosure above the page on narrow ones. */
export function docsNav(path: string) {
  const groups = GROUPS.map((group) => html`
    <div>
      <p class="px-3 ${SIDE_LABEL}">${group.title}</p>
      <ul class="mt-2 grid gap-1">
        ${PAGES.filter((page) => page.group === group.id && !page.parent).map((page) => html`<li>
          ${navLink(page, path)}
          ${childPages(page.slug, path)}
        </li>`)}
      </ul>
    </div>
  `);
  return html`
    <nav aria-label="Help pages" class="grid min-w-0 gap-4 lg:sticky lg:top-20 lg:self-start">
      <help-nav-current class="hidden"></help-nav-current>
      <details class="group border-b border-line lg:hidden">
        <summary class="flex cursor-pointer list-none items-center justify-between py-2.5 text-body font-medium">
          Pages
          ${icon('chevron-right', 'size-4 text-text-2 transition-transform duration-200 ease-out group-open:rotate-90')}
        </summary>
        <div class="grid gap-5 pt-2 pb-4">${groups}</div>
      </details>
      <div class="hidden lg:grid lg:gap-6">${groups}</div>
    </nav>
  `;
}

/** The pages either side, as two cards: where to go next. */
export function docsPager(slug: string) {
  const { prev, next } = neighbours(slug);
  if (!prev && !next) return '';
  const card = (page: HelpPage, dir: 'prev' | 'next') => html`
    <a href=${pageHref(page.slug)} class="group grid content-start gap-1 rounded-xl border border-line bg-surface-1 p-4 transition-colors duration-140 hover:border-line-strong hover:bg-surface-2 ${dir === 'next' && prev ? 'sm:col-start-2' : ''}">
      <span class="flex items-center gap-1.5 text-label text-text-3">${dir === 'prev' ? icon('chevron-left', 'size-4') : ''}${dir === 'prev' ? 'Previous' : 'Next'}${dir === 'next' ? icon('chevron-right', 'size-4') : ''}</span>
      <b class="text-body font-semibold text-text group-hover:underline">${page.title}</b>
      <span class="text-caption leading-[1.45] text-text-2">${page.lead}</span>
    </a>`;
  return html`
    <nav aria-label="Previous and next" class="mt-16 grid max-w-[68ch] gap-3 sm:grid-cols-2">
      ${prev ? card(prev, 'prev') : ''}
      ${next ? card(next, 'next') : ''}
    </nav>
  `;
}

export function docHeader(page: HelpPage) {
  return html`
    <header>
      <h1 class="text-[37px] leading-[1.15] font-semibold tracking-[-0.03em]">${page.title}</h1>
      <p class="mt-3 max-w-[60ch] text-lead text-text-2">${page.lead}</p>
    </header>
  `;
}

export function docColumns(body: unknown, outline: { id: string; label: string }[]) {
  return html`
    <div class="xl:grid xl:grid-cols-[minmax(0,68ch)_auto] xl:justify-between xl:gap-12">
      <div class="min-w-0 max-w-[68ch]">${body}</div>
      ${onThisPage(outline)}
    </div>
  `;
}

/** One article: its runs of text, with the diagrams and examples between them. */
export function articleBody(parts: Part[]) {
  return html`${parts.map((part) => {
    if (part.kind === 'diagram') return diagram(part.name);
    if (part.kind === 'example') return example(part.name);
    return html`<div class="about help-prose text-prose leading-[1.7] text-text-2">${unsafeHTML(part.html)}</div>`;
  })}`;
}

function onThisPage(items: { id: string; label: string }[]) {
  if (items.length === 0) return '';
  return html`
    <nav aria-label="On this page" class="sticky top-20 hidden w-max justify-self-end self-start xl:block">
      <toc-spy></toc-spy>
      <p class=${SIDE_LABEL}>On this page</p>
      <ul class="mt-3 grid gap-2 border-l border-line pl-3">
        ${items.map((item) => html`
          <li><a href=${`#${item.id}`} class="relative block text-caption leading-snug text-text-2 transition-colors duration-140 before:absolute before:top-0 before:-left-[13px] before:h-full before:w-0.5 before:rounded-full before:bg-transparent before:transition-colors before:duration-140 hover:text-text aria-[current=true]:text-text aria-[current=true]:before:bg-action">${item.label}</a></li>
        `)}
      </ul>
    </nav>
  `;
}

const NAV_ITEM = 'flex w-full min-h-10 min-w-0 items-center rounded-sm px-3 py-2 text-body text-text-2 transition-colors duration-140 hover:bg-surface-1 hover:text-text aria-[current=page]:bg-surface-2 aria-[current=page]:font-medium aria-[current=page]:text-text aria-[current=page]:hover:bg-surface-2';

function childPages(slug: string, path: string) {
  const kids = PAGES.filter((page) => page.parent === slug);
  if (kids.length === 0) return '';
  return html`<ul class="mt-1 grid gap-1 pl-3">${kids.map((page) => html`<li>${navLink(page, path)}</li>`)}</ul>`;
}

function navLink(page: HelpPage, path: string) {
  const current = pageHref(page.slug) === path;
  return html`<a href=${pageHref(page.slug)} aria-current=${current ? 'page' : 'false'} class=${NAV_ITEM}>${page.title}</a>`;
}
