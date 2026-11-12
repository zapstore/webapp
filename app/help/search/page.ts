import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { searchIndex } from '#modules/help/pages.server.ts';
import { search, snippet } from '#modules/help/search.ts';

export const metadata = { title: 'Search help — Zapstore', description: 'Search the Zapstore help pages.' };

/** The page the search field opens without script, and the answer to Enter with nothing highlighted. */
export default function HelpSearchPage({ searchParams }: PageProps<'/help/search'>) {
  const raw = searchParams.q;
  const query = (Array.isArray(raw) ? raw[0] : raw)?.slice(0, 120).trim() ?? '';
  const hits = query ? search(searchIndex(), query, 20) : [];
  return html`
    <header>
      <h1 class="text-[37px] leading-[1.15] font-semibold tracking-[-0.03em]">Search</h1>
      <p class="mt-3 text-lead text-text-2 [overflow-wrap:anywhere]">${query ? `${hits.length === 0 ? 'No matches' : `${hits.length} ${hits.length === 1 ? 'match' : 'matches'}`} for “${query}”` : 'Type a word to search the help pages.'}</p>
    </header>
    <ul class="mt-8 grid max-w-[68ch] grid-cols-[minmax(0,1fr)] gap-3">
      ${hits.map(({ entry }) => html`
        <li class="min-w-0">
          <a href=${entry.href} class="group grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1 rounded-xl border border-line bg-surface-1 p-4 transition-colors duration-140 hover:border-line-strong hover:bg-surface-2">
            <span class="flex min-w-0 items-baseline justify-between gap-3"><b class="min-w-0 text-body font-semibold [overflow-wrap:anywhere] text-text group-hover:underline">${entry.heading}</b><span class="shrink-0 text-label text-text-3">${entry.pageTitle}</span></span>
            <span class="min-w-0 text-body-sm leading-[1.55] text-text-2 [overflow-wrap:anywhere]">${snippet(entry.text, query, 220)}</span>
          </a>
        </li>
      `)}
    </ul>
    ${query && hits.length === 0 ? html`<p class="mt-6 max-w-[68ch] text-body text-text-2">Try fewer or different words, or look through the <a href="/help" class="text-action-text underline underline-offset-3">help pages</a>.</p>` : ''}
  `;
}
