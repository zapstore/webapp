import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';
import { allCommunityStacks, allStacks, type StackList } from '../../modules/apps/queries/stacks.server.ts';
import { CATALOG_CACHE_CONTROL } from '#modules/catalog/cache.ts';
import type { StackCard } from '#modules/apps/types.ts';
import { stackItem } from '#modules/apps/utils/ui/browse.ts';

export function generateMetadata() {
  return {
    title: 'Stacks of Android apps — Zapstore',
    description: 'Collections of apps that the catalog and other people curated on Nostr.',
    cacheControl: CATALOG_CACHE_CONTROL,
  };
}

const GRID = 'grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3';

export default async function StacksPage({ searchParams }: PageProps<'/stacks'>) {
  const raw = searchParams.from;
  const from = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 80) ?? '';
  // Every catalog-key stack leads the first page; later pages carry only the others.
  const [community, list] = await Promise.all([
    from ? [] : allCommunityStacks().catch((): StackCard[] => []),
    allStacks(from).catch((): StackList => ({ stacks: [], next: '', first: true })),
  ]);
  return html`
    <main id="main" class="flex-1">
      <section class="${CONTAINER} pt-4 pb-20 md:pt-6">
        <h1 class="text-title-1">Stacks</h1>
        ${community.length ? html`<ul class="mt-5 ${GRID}">${community.map((stack) => item(stack, false))}</ul>` : ''}
        <div class=${community.length ? 'mt-8 border-t border-line pt-6' : 'mt-5'}>
          ${list.stacks.length
            ? html`<ul class=${GRID}>${list.stacks.map((stack) => item(stack))}</ul>`
            : html`<p class="rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2">No stacks on this page. <a href="/stacks" class="text-action-text underline underline-offset-3">See the newest</a></p>`}
        </div>
        ${pager(list)}
      </section>
    </main>
  `;
}

function item(stack: StackCard, curator = true) {
  return html`<li data-key=${stack.eventId}>${stackItem(stack, curator, false, 'hover:bg-surface-1', curator)}</li>`;
}

function pager(list: StackList) {
  if (list.first && !list.next) return '';
  return html`
    <nav class="mt-10 flex items-center justify-between gap-4" aria-label="Pages">
      ${list.first ? html`<span></span>` : html`<a href="/stacks" class=${buttonClass('outline', 'md')}>${icon('chevron-left', 'size-4')}Newest</a>`}
      ${list.next ? html`<a href=${`/stacks?from=${list.next}`} class=${buttonClass('outline', 'md')} rel="next">Next${icon('chevron-right', 'size-4')}</a>` : html`<span></span>`}
    </nav>
  `;
}
