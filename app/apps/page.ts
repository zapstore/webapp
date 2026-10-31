import { html, redirect } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { jumpTo } from '#lib/utils/naddr.ts';
import { CONTAINER, appRow, buttonClass } from '#lib/utils/ui.ts';
import { activitySeed } from '../../modules/apps/queries/activity.server.ts';
import { listApps } from '../../modules/apps/queries/list-apps.server.ts';
import { searchPeople } from '../../modules/apps/queries/people.server.ts';
import { searchApps } from '../../modules/apps/queries/search-apps.server.ts';
import { communityShelf, searchStacks, type Shelf } from '../../modules/apps/queries/stacks.server.ts';
import { seeAllStacks, stackItem } from '#modules/apps/utils/ui/browse.ts';
import { factsOf, pageNav, peopleResults, queryOf, searchPanel, searchResults, showsApps, stackMatches, tagResults } from '#modules/apps/utils/ui/search.ts';
import type { AppList } from '#modules/apps/types.ts';
import { CATALOG_CACHE_CONTROL } from '#modules/catalog/cache.ts';
import '#modules/apps/components/activity-feed.ts';

export function generateMetadata({ searchParams }: PageProps<'/apps'>) {
  const tag = tagOf(searchParams);
  const q = queryOf(searchParams.q);
  return {
    title: q ? `${q} — Zapstore search` : tag ? `${tag} apps for Android — Zapstore` : 'Apps for Android — Zapstore',
    description: 'Browse every app in the Zapstore catalog, each with the certificate history behind it.',
    cacheControl: CATALOG_CACHE_CONTROL,
  };
}

export default async function AppsPage({ searchParams }: PageProps<'/apps'>) {
  // A pasted npub, naddr, or link to our own stacks and apps is an address, not a search.
  const jump = jumpTo(paramOf(searchParams.q));
  if (jump) redirect(jump);
  const tag = tagOf(searchParams);
  const from = paramOf(searchParams.from);
  const back = paramOf(searchParams.before);
  const shelfPage = Number(paramOf(searchParams.stacks)) || 1;
  const q = queryOf(searchParams.q);
  const page = Math.max(1, Math.min(50, Math.floor(Number(paramOf(searchParams.p))) || 1));
  const state = { q, added: factsOf(searchParams.f), removed: factsOf(searchParams.x), page };
  // A tag filters like a search: its apps lead, and the stacks, latest releases and activity follow. Its cursors page the tagged apps.
  const [list, tagged, shelf, recent, found, people, matched] = await Promise.all([
    tag ? listApps('', '') : listApps('', from, back),
    tag ? listApps(tag, from, back) : null,
    // A search shows the stacks that match it, not the shelf.
    q ? { stacks: [], page: 1, last: true, pages: 1 } as Shelf : communityShelf(shelfPage).catch((): Shelf => ({ stacks: [], page: 1, last: true, pages: 1 })),
    activitySeed().catch(() => ({ catalog: '', stacks: [] })),
    q ? searchApps(q, state.added, state.removed, undefined, page) : null,
    q && page === 1 ? searchPeople(q).catch(() => []) : [],
    q && page === 1 ? searchStacks(q).catch(() => []) : [],
  ]);
  // A type with no results is not drawn. When none has any, the page says so once.
  const appsShown = found !== null && showsApps(state, found);
  const nothing = found !== null && !appsShown && people.length === 0 && matched.length === 0;

  return html`
    <main id="main" class="flex-1">
      <section class=${CONTAINER}>
        <h1 class="sr-only">${q ? `Apps matching ${q}` : tag ? `${tag} apps` : 'Apps'}</h1>
      </section>

      <div>
        ${found ? searchPanel(q, nothing, html`${appsShown ? searchResults(state, found) : ''}${stackMatches(matched)}${peopleResults(people)}`) : ''}
        ${tagged ? tagResults(tag, tagged, pager(tagged, searchParams)) : ''}
        ${shelf.stacks.length ? stackShelf(shelf, !found && !tagged, searchParams) : ''}
        <div class="${CONTAINER} ${found || tagged || shelf.stacks.length ? 'pt-10' : 'pt-4 md:pt-6'} pb-14">
          <webjs-frame id="releases">
            <section aria-label="Latest releases">
              <div class="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h2 class="text-title-2">Latest releases</h2>
                ${tag ? '' : pager(list, searchParams)}
              </div>
              ${list.apps.length
                ? html`<ul class="mt-3 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">${list.apps.map((app) => appRow(app))}</ul>`
                : html`<p class="mt-3 rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2">No apps on this page. <a href="/apps" class="text-action-text underline underline-offset-3">See all apps</a></p>`}
            </section>
          </webjs-frame>
        </div>
        <section class="${CONTAINER} pb-20" aria-labelledby="activity-heading">
          <h2 id="activity-heading" class="text-title-2">Activity</h2>
          <activity-feed catalog=${recent.catalog} stacks=${JSON.stringify(recent.stacks)} class="block"></activity-feed>
        </section>
      </div>
    </main>
  `;
}

/** The catalog key's stacks in a rotating order, eight slots to a page. The arrows swap only this frame; See all takes the last slot. */
function stackShelf(shelf: Shelf, first: boolean, params: PageProps<'/apps'>['searchParams']) {
  const href = (page: number) => `/apps?${new URLSearchParams({ ...kept(params, 'stacks'), ...(page > 1 ? { stacks: String(page) } : {}) })}`;
  const ARROW = 'size-10 !px-0 md:size-8';
  const off = 'pointer-events-none opacity-40';
  const arrow = (target: number, name: 'chevron-left' | 'chevron-right', label: string, rel: string) => target >= 1 && target <= shelf.pages
    ? html`<a href=${href(target)} class="${buttonClass('outline', 'sm', ARROW)}" rel=${rel} aria-label=${label} data-prefetch="none">${icon(name, 'size-4')}</a>`
    : html`<span class="${buttonClass('outline', 'sm', `${ARROW} ${off}`)}" aria-disabled="true" aria-label=${label}>${icon(name, 'size-4')}</span>`;
  return html`
    <section class="${CONTAINER} ${first ? 'pt-4 md:pt-6' : 'pt-8 md:pt-10'}" aria-labelledby="stacks-heading">
      <webjs-frame id="stacks">
        <div class="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="stacks-heading" class="text-title-2">Stacks</h2>
          ${shelf.pages > 1 ? html`
            <nav class="flex items-center gap-2" aria-label="Stacks pages">
              ${arrow(shelf.page - 1, 'chevron-left', 'Previous stacks', 'prev')}
              ${arrow(shelf.page + 1, 'chevron-right', 'More stacks', 'next')}
            </nav>
          ` : ''}
        </div>
        <ul class="-mx-5 mt-3 flex gap-4 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-x-8 md:overflow-visible md:px-0 lg:grid-cols-4 lg:gap-x-6 [&::-webkit-scrollbar]:hidden">
          ${shelf.stacks.map((stack) => html`<li data-key=${stack.eventId} class="w-[85%] shrink-0 md:w-auto">${stackItem(stack, false, true)}</li>`)}
          ${shelf.last ? html`<li data-key="see-all" class="w-[85%] shrink-0 md:w-auto">${seeAllStacks()}</li>` : ''}
        </ul>
      </webjs-frame>
    </section>
  `;
}

/** The query the page was asked with, minus the cursor named, so one pager keeps the other's place. */
function kept(params: PageProps<'/apps'>['searchParams'], drop: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of ['tag', 'q', 'f', 'x', 'p', 'from', 'before', 'stacks']) {
    const value = paramOf(params[key]);
    if (value && key !== drop) out[key] = value;
  }
  return out;
}

/** `?tag=`, and `?category=` from links made before the rename. */
function tagOf(searchParams: PageProps<'/apps'>['searchParams']): string {
  return (paramOf(searchParams.tag) || paramOf(searchParams.category)).toLowerCase();
}

/** Newer and Older for a page of listings. Each swaps only its own frame, so the rest of the page keeps its place. */
function pager(list: AppList, params: PageProps<'/apps'>['searchParams']) {
  const base = kept(params, 'from');
  delete base['before'];
  const href = (key: 'from' | 'before', cursor: string) => `/apps?${new URLSearchParams({ ...base, [key]: cursor })}`;
  const newest = `/apps${Object.keys(base).length ? `?${new URLSearchParams(base)}` : ''}`;
  return pageNav(
    list.first ? null : list.prev ? href('before', list.prev) : newest,
    list.next ? href('from', list.next) : null,
  );
}

function paramOf(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? '').trim().slice(0, 80);
}
