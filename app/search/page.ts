import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { CONTAINER, appTile } from '#lib/utils/ui.ts';
import { searchApps } from '../../modules/apps/queries/search-apps.server.ts';

export function generateMetadata({ searchParams }: PageProps<'/search'>) {
  const q = queryOf(searchParams.q);
  return { title: q ? `${q} — Zapstore search` : 'Search — Zapstore' };
}

export default async function Search({ searchParams }: PageProps<'/search'>) {
  const q = queryOf(searchParams.q);
  const hits = q ? await searchApps(q) : [];
  return html`
    <main id="main" class="${CONTAINER} flex-1 py-10 md:py-14">
      <h1 class="text-[28px] leading-[1.2] font-semibold tracking-[-0.025em]">${q ? html`Apps matching “${q}”` : 'Search for apps and stacks'}</h1>
      ${q && hits.length === 0 ? html`
        <p class="mt-4 max-w-[60ch] text-text-2">${q.length < 2 ? 'Type at least two letters to search.' : 'No apps match that yet. Try a shorter word or the app’s package name.'}</p>
      ` : ''}
      ${!q ? html`<p class="mt-4 text-text-2">Search by name, package name, or what an app does.</p>` : ''}
      ${hits.length ? html`
        <ul class="mt-8 grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
          ${hits.map((hit) => html`
            <li class="border-b border-line">
              <a href=${`/apps/${encodeURIComponent(hit.ident)}`} class="-mx-3 my-1 flex items-center gap-3.5 rounded-md px-3 py-2.5 transition-colors duration-140 hover:bg-surface-1">
                ${appTile(hit, 48)}
                <span class="min-w-0">
                  <b class="block truncate text-[15px] font-semibold">${hit.name}</b>
                  <span class="line-clamp-1 text-sm text-text-2">${hit.summary}</span>
                </span>
              </a>
            </li>
          `)}
        </ul>
      ` : ''}
    </main>
  `;
}

function queryOf(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? '').trim().slice(0, 256);
}
