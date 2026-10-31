import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { relayDB } from '#db/relay.server.ts';
import '#modules/admin/components/admin-action.ts';
import '#modules/admin/components/admin-jobs.ts';
import { appsView } from '#modules/admin/queries/apps.server.ts';
import { requireStaff } from '#modules/admin/session.server.ts';
import { relayCommand } from '#modules/admin/socket.server.ts';
import type { JobView } from '#modules/admin/types.ts';
import { ago } from '#lib/utils/time.ts';
import { num } from '#modules/admin/utils/format.ts';
import { action, adminPage, empty, relayMissing, searchForm, section } from '#modules/admin/utils/ui.ts';
import { appHref } from '#modules/admin/utils/views.ts';

export const metadata = { title: 'Enrich' };

function param(searchParams: PageProps['searchParams'], key: string): string {
  const value = searchParams?.[key];
  return typeof value === 'string' ? value : '';
}

function href(q: string, offset: number): string {
  const query = new URLSearchParams();
  if (q) query.set('q', q);
  if (offset > 0) query.set('offset', String(offset));
  const text = query.toString();
  return text ? `/admin/enrich?${text}` : '/admin/enrich';
}

export default async function AdminEnrich({ searchParams }: PageProps) {
  const session = requireStaff();
  if (!relayDB()) return adminPage('Enrich', '', relayMissing());
  const admin = session.role === 'admin';
  const relay = (process.env.CATALOG_PUBKEY ?? '').toLowerCase();
  const q = param(searchParams, 'q');
  const view = appsView(q, 'missing', param(searchParams, 'offset'), 10);
  const jobs = await relayCommand({ op: 'jobs', kind: 'enrich' });
  const failed = (jobs.jobs ?? []).filter((job: JobView) => job.error !== '' && !job.stopped);

  const list = !view.hasArtifacts
    ? empty('artifacts.db is not on this relay, so enriched apps cannot be told apart.')
    : view.rows.length === 0
      ? empty(view.q ? `No unenriched app matches “${view.q}”.` : 'Every listed app is enriched.')
      : html`
        <ul class="grid">
          ${view.rows.map((row) => html`
            <li class="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0" data-key=${row.id}>
              <a href=${appHref(row.id)} class="min-w-0 flex-1">
                <b class="block truncate text-body font-semibold">${row.name || row.id}</b>
                <small class="block truncate text-caption text-text-3">${row.name ? `${row.id} · ` : ''}${ago(row.updated)}</small>
              </a>
              ${admin ? action(relay, 'enrich', { app: row.id }, 'Enrich') : ''}
            </li>
          `)}
        </ul>
        <div class="mt-6 flex items-center justify-between gap-3 text-body-sm text-text-2">
          <span class="tabular-nums">${num(view.offset + 1)}–${num(view.offset + view.rows.length)} of ${num(view.total)}</span>
          <span class="flex gap-2">
            ${view.prev !== null ? html`<a href=${href(view.q, view.prev)} class="font-medium text-action-text hover:underline">Previous</a>` : ''}
            ${view.next !== null ? html`<a href=${href(view.q, view.next)} class="font-medium text-action-text hover:underline">Next</a>` : ''}
          </span>
        </div>
      `;

  const body = html`
    ${section(`Not enriched (${num(view.hasArtifacts ? view.counts.missing : 0)})`, list, searchForm('/admin/enrich', view.q, 'Name or app id'))}
    ${section('Failures', failed.length === 0
      ? empty('No enrich failures.')
      : html`<admin-jobs kind="enrich" jobs=${JSON.stringify(failed)} ?admin=${admin} relay=${relay}></admin-jobs>`)}
  `;
  return adminPage('Enrich', 'Listed apps the enricher has not read yet. A finished job drops the app from this list.', body);
}
