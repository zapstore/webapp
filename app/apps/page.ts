import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, appTile, buttonClass } from '#lib/utils/ui.ts';
import { listApps, topCategories } from '../../modules/apps/queries/list-apps.server.ts';
import type { Category, SearchHit } from '#modules/apps/types.ts';

export const revalidate = 300;

export function generateMetadata({ searchParams }: PageProps<'/apps'>) {
  const category = paramOf(searchParams.category);
  return {
    title: category ? `${labelOf(category)} apps for Android — Zapstore` : 'Apps for Android — Zapstore',
    description: 'Browse every app in the Zapstore catalog, each with the certificate history behind it.',
  };
}

export default async function AppsPage({ searchParams }: PageProps<'/apps'>) {
  const category = paramOf(searchParams.category);
  const page = Math.max(1, Number.parseInt(paramOf(searchParams.page), 10) || 1);
  const [list, categories] = await Promise.all([listApps(category, page), topCategories(16)]);

  return html`
    <main id="main" class="flex-1">
      <section class="${CONTAINER} pt-10 pb-8 md:pt-14">
        <h1 class="text-headline font-semibold">${category ? html`<span class="capitalize">${labelOf(category)}</span> apps` : 'Apps'}</h1>
        <p class="mt-3 text-lg text-text-2 tabular-nums">${list.total.toLocaleString('en-US')} apps, newest releases first.</p>
        <form action="/search" role="search" class="mt-7 flex h-12 max-w-[560px] items-center gap-2.5 rounded-control border border-line-strong bg-surface-1 px-3.5 text-text-3 transition-colors duration-140 focus-within:border-action-text focus-within:bg-surface-2">
          ${icon('search', 'size-5')}
          <label for="apps-search" class="sr-only">Search for apps and stacks</label>
          <input id="apps-search" name="q" type="search" placeholder="Search by name or what it does" autocomplete="off" class="min-w-0 flex-1 bg-transparent text-[16px] text-text outline-none placeholder:text-text-3">
        </form>
        ${chips(categories, category)}
      </section>

      <section class="${CONTAINER} pb-20" aria-label="App list">
        ${list.apps.length
          ? html`<ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">${list.apps.map(card)}</ul>`
          : html`<p class="rounded-xl border border-dashed border-line-strong px-6 py-12 text-center text-text-2">No apps on this page. <a href="/apps" class="text-action-text underline underline-offset-3">See all apps</a></p>`}
        ${pager(list.page, list.pages, category)}
      </section>
    </main>
  `;
}

function chips(categories: Category[], active: string) {
  const chip = 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium capitalize transition-colors duration-140';
  const on = `${chip} bg-text text-canvas`;
  const off = `${chip} bg-surface-2 text-text-2 hover:bg-surface-3 hover:text-text`;
  return html`
    <nav aria-label="Categories" class="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
      <a href="/apps" class=${active ? off : on} aria-current=${active ? 'false' : 'page'}>All</a>
      ${[...categories.filter((c) => c.slug === active), ...categories.filter((c) => c.slug !== active)].map((c) => html`
        <a href=${`/apps?category=${encodeURIComponent(c.slug)}`} class=${c.slug === active ? on : off} aria-current=${c.slug === active ? 'page' : 'false'}>
          ${labelOf(c.slug)}<span class="text-xs opacity-60 tabular-nums">${c.count}</span>
        </a>
      `)}
    </nav>
  `;
}

function card(app: SearchHit) {
  return html`
    <li class="min-w-0">
      <a href=${`/apps/${encodeURIComponent(app.ident)}`} class="flex h-full items-center gap-4 rounded-xl border border-line bg-surface-1 p-4 transition-colors duration-140 hover:border-line-strong hover:bg-surface-2">
        ${appTile(app, 56)}
        <span class="min-w-0">
          <b class="block truncate font-semibold tracking-[-0.01em]">${app.name}</b>
          <small class="mt-0.5 line-clamp-2 text-sm leading-[1.4] text-text-2">${app.summary}</small>
        </span>
      </a>
    </li>
  `;
}

function pager(page: number, pages: number, category: string) {
  if (pages <= 1) return '';
  const href = (n: number) => `/apps?${new URLSearchParams({ ...(category ? { category } : {}), page: String(n) })}`;
  return html`
    <nav class="mt-10 flex items-center justify-between gap-4" aria-label="Pages">
      ${page > 1 ? html`<a href=${href(page - 1)} class=${buttonClass('outline', 'md')} rel="prev">${icon('chevron-left', 'size-4')}Previous</a>` : html`<span></span>`}
      <span class="text-sm text-text-3 tabular-nums">Page ${page} of ${pages}</span>
      ${page < pages ? html`<a href=${href(page + 1)} class=${buttonClass('outline', 'md')} rel="next">Next${icon('chevron-right', 'size-4')}</a>` : html`<span></span>`}
    </nav>
  `;
}

function labelOf(slug: string): string {
  return slug.replace(/-/g, ' ');
}

function paramOf(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? '').trim().slice(0, 80);
}
