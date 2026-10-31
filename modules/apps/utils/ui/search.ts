import { html } from '@webjsdev/core';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, appRow, buttonClass, chipClass } from '#lib/utils/ui.ts';
import type { Person, SearchHit, StackCard } from '#modules/apps/types.ts';
import { stackItem } from '#modules/apps/utils/ui/browse.ts';
import { SEARCH_FACTS, type SearchFact } from '#modules/apps/search-facts.ts';

const FACT_LABELS: Record<SearchFact, string> = {
  source_available: 'Source available',
  google_services: 'No Google services',
  offline_capable: 'Works offline',
};

/** What a search on `/apps` carries in its URL: the query, the facts chosen or dropped by hand, and the page. */
export interface SearchState {
  q: string;
  added: SearchFact[];
  removed: SearchFact[];
  page: number;
}

/** Every block under the search title, inside the panel. */
const BELOW_HEADER = 'pt-6 md:pt-8';
/** The panel is surface-1, so hover plates step up to surface-2. */
const PLATE = 'hover:bg-surface-2';
const TITLE_ROW = 'flex flex-wrap items-center gap-x-4 gap-y-2';

/** Newer and Older, at the right edge of a title row. A direction with no page is shown off. Nothing at all when neither exists. */
export function pageNav(newer: string | null, older: string | null) {
  if (newer === null && older === null) return '';
  const off = 'pointer-events-none opacity-40';
  return html`
    <nav class="ml-auto flex items-center gap-2" aria-label="Pages">
      ${newer === null
        ? html`<span class="${buttonClass('outline', 'sm', off)}" aria-disabled="true">${icon('chevron-left', 'size-4')}Newer</span>`
        : html`<a href=${newer} class=${buttonClass('outline', 'sm')} rel="prev" data-prefetch="none">${icon('chevron-left', 'size-4')}Newer</a>`}
      ${older === null
        ? html`<span class="${buttonClass('outline', 'sm', off)}" aria-disabled="true">Older${icon('chevron-right', 'size-4')}</span>`
        : html`<a href=${older} class=${buttonClass('outline', 'sm')} rel="next" data-prefetch="none">Older${icon('chevron-right', 'size-4')}</a>`}
    </nav>
  `;
}

/** People whose name or address holds the query, on the first page of a search. */
export function peopleResults(people: Person[]) {
  if (people.length === 0) return '';
  return html`
    <section class=${BELOW_HEADER} aria-labelledby="people-heading">
      <h2 id="people-heading" class="text-title-2">People</h2>
      <ul class="mt-3 flex flex-wrap gap-2">
        ${people.map((person) => html`
          <li>
            <a href=${`/profile/${person.npub}`} class="flex max-w-full items-center gap-2.5 rounded-full bg-surface-2 py-1.5 pr-4 pl-1.5 transition-colors duration-140 hover:bg-surface-3">
              ${avatar(person.name, person.picture, 32)}
              <span class="min-w-0">
                <b class="block truncate text-body leading-[1.25] font-semibold">${person.name}</b>
                ${person.nip05 ? html`<small class="block truncate text-caption leading-[1.25] text-text-3">${person.nip05}</small>` : ''}
              </span>
            </a>
          </li>
        `)}
      </ul>
    </section>
  `;
}

/** Public stacks whose name holds the query, on the first page of a search. */
export function stackMatches(stacks: StackCard[]) {
  if (stacks.length === 0) return '';
  return html`
    <section class=${BELOW_HEADER} aria-labelledby="stack-matches-heading">
      <h2 id="stack-matches-heading" class="text-title-2">Stacks</h2>
      <ul class="-mx-5 mt-3 flex gap-4 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-x-8 md:overflow-visible md:px-0 lg:grid-cols-4 lg:gap-x-6 [&::-webkit-scrollbar]:hidden">
        ${stacks.map((stack) => html`<li data-key=${stack.eventId} class="w-[85%] shrink-0 md:w-auto">${stackItem(stack, true, false, PLATE)}</li>`)}
      </ul>
    </section>
  `;
}

/** Whether the apps block has anything to show: hits, a failure, or filters and a page the visitor can step back from. */
export function showsApps(state: SearchState, found: { hits: SearchHit[]; facts: SearchFact[]; unavailable?: boolean }): boolean {
  return found.hits.length > 0 || found.unavailable === true || found.facts.length > 0 || state.page > 1 || state.q.length < 2;
}

/** Everything a search finds sits in one surface-1 panel, so it reads apart from the browse content below it. */
export function searchPanel(q: string, empty: boolean, blocks: unknown) {
  return html`
    <section class="${CONTAINER} pt-4 md:pt-6" aria-labelledby="search-heading">
      <div class="rounded-lg border border-line bg-surface-1 p-5 md:p-6">
        <div class=${TITLE_ROW}>
          <h2 id="search-heading" class="text-title-2">Results for “${q}”</h2>
          <a href="/apps" class="text-body-sm font-medium text-action-text hover:text-text">Clear search</a>
        </div>
        ${empty ? html`<p class="mt-4 max-w-[60ch] text-text-2">No apps, stacks or people match that yet. Try a shorter word or the app’s package name.</p>` : ''}
        ${blocks}
      </div>
    </section>
  `;
}

/** The results block at the top of the Apps page. The rest of the page follows it. Paging swaps only this frame. */
export function searchResults(state: SearchState, found: { hits: SearchHit[]; facts: SearchFact[]; unavailable?: boolean; more?: boolean }) {
  if (!showsApps(state, found)) return '';
  const { hits, facts } = found;
  const unavailable = found.unavailable === true;
  const params = (page: number) => pageHref(state.q, state.added, state.removed, page);
  return html`
    <section class=${BELOW_HEADER} aria-labelledby="results-heading">
      <webjs-frame id="results">
        <div class=${TITLE_ROW}>
          <h2 id="results-heading" class="text-title-2">Apps</h2>
          ${state.q.length >= 2 ? filters(state, facts) : ''}
          ${pageNav(state.page > 1 ? params(state.page - 1) : null, found.more ? params(state.page + 1) : null)}
        </div>
        ${unavailable ? html`<p class="mt-4 max-w-[60ch] text-text-2">Search is unavailable right now. Try again in a minute.</p>` : ''}
        ${hits.length === 0 && !unavailable ? empty(state, facts) : ''}
        ${hits.length ? html`
          <ul class="mt-3 grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">${hits.map((hit) => appRow(hit, '', PLATE))}</ul>
        ` : ''}
      </webjs-frame>
    </section>
  `;
}

/** The apps carrying a tag, in the place and the look of search results. Paging swaps only this frame. */
export function tagResults(tag: string, list: { apps: SearchHit[] }, nav: unknown) {
  return html`
    <section class="${CONTAINER} pt-4 md:pt-6" aria-labelledby="results-heading">
      <webjs-frame id="tagged">
        <div class=${TITLE_ROW}>
          <h2 id="results-heading" class="text-title-2">Apps tagged “${tag}”</h2>
          <a href="/apps" data-webjs-frame="_top" class="text-body-sm font-medium text-action-text hover:text-text">Clear filter</a>
          ${nav}
        </div>
        ${list.apps.length
          ? html`<ul class="mt-4 grid gap-x-8 border-t border-line pt-3 md:grid-cols-2 lg:grid-cols-3">${list.apps.map((hit) => appRow(hit))}</ul>`
          : html`<p class="mt-4 max-w-[60ch] text-text-2">No apps carry that tag.</p>`}
      </webjs-frame>
    </section>
  `;
}

function filters(state: SearchState, facts: SearchFact[]) {
  const on = chipClass(true);
  const off = chipClass(false);
  return html`
    <nav aria-label="Filters" class="order-last -mx-5 flex basis-[calc(100%+40px)] gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:order-none md:mx-0 md:basis-auto md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
      ${SEARCH_FACTS.map((fact) => facts.includes(fact)
        ? html`<a href=${hrefWithout(state, fact)} class=${on} aria-pressed="true" aria-label=${`Remove filter ${FACT_LABELS[fact]}`}>${FACT_LABELS[fact]}<span aria-hidden="true" class="opacity-60">×</span></a>`
        : html`<a href=${hrefWith(state, fact)} class=${off} aria-pressed="false">${FACT_LABELS[fact]}</a>`)}
    </nav>
  `;
}

function empty(state: SearchState, facts: SearchFact[]) {
  if (state.q.length < 2) return html`<p class="mt-4 max-w-[60ch] text-text-2">Type at least two letters to search.</p>`;
  if (facts.length === 0) return html`<p class="mt-4 max-w-[60ch] text-text-2">No apps match that yet. Try a shorter word or the app’s package name.</p>`;
  return html`
    <p class="mt-4 max-w-[60ch] text-text-2">No apps match with ${facts.length === 1 ? 'this filter' : 'these filters'}.</p>
    <div class="mt-4 flex flex-wrap gap-2">
      ${facts.map((fact) => html`<a href=${hrefWithout(state, fact)} class=${buttonClass('tonal', 'sm')}>Remove ${FACT_LABELS[fact]}</a>`)}
    </div>
  `;
}

function hrefWith(state: SearchState, fact: SearchFact): string {
  const removed = state.removed.filter((f) => f !== fact);
  const added = removed.length === state.removed.length ? [...state.added, fact] : state.added;
  return pageHref(state.q, added, removed, 1);
}

function hrefWithout(state: SearchState, fact: SearchFact): string {
  const added = state.added.filter((f) => f !== fact);
  const removed = added.length === state.added.length ? [...state.removed, fact] : state.removed;
  return pageHref(state.q, added, removed, 1);
}

function pageHref(q: string, added: SearchFact[], removed: SearchFact[], page: number): string {
  const params = new URLSearchParams({ q });
  if (page > 1) params.set('p', String(page));
  for (const fact of added) params.append('f', fact);
  for (const fact of removed) params.append('x', fact);
  return `/apps?${params}`;
}

/** `?q=`, trimmed and capped. */
export function queryOf(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? '').trim().slice(0, 256);
}

/** The facts named in `?f=` or `?x=`, in the order the page lists them. */
export function factsOf(value: string | string[] | undefined): SearchFact[] {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  return SEARCH_FACTS.filter((fact) => values.includes(fact));
}
