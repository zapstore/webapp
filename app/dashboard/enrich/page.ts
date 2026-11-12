import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import '#components/copy-button.ts';
import { relayDB } from '#db/relay.server.ts';
import '#modules/admin/components/admin-action.ts';
import '#modules/admin/components/admin-jobs.ts';
import { appsView } from '#modules/admin/queries/apps.server.ts';
import { requireStaff } from '#modules/admin/session.server.ts';
import { relayCommand } from '#modules/admin/socket.server.ts';
import type { AdminAppRow, JobView } from '#modules/admin/types.ts';
import { badge } from '#lib/utils/ui.ts';
import { ago } from '#lib/utils/time.ts';
import { issuesOf, planOf } from '#modules/admin/utils/enrich-report.ts';
import { dur, num, stamp } from '#modules/admin/utils/format.ts';
import type { Column } from '#modules/admin/utils/ui.ts';
import { TD, TR, action, adminPage, cellLabel, empty, filterChips, relayMissing, searchForm, section, table } from '#modules/admin/utils/ui.ts';
import { appHref } from '#modules/admin/utils/views.ts';

export const metadata = { title: 'Enrich' };

/** 'issues' is both qualities that need someone: a failed run and one that fell back. '' is every app. */
type State = 'issues' | 'failed' | 'degraded' | '';

/** The point of the table is to hold every app with an issue, so the page is
 * long before it paginates. Beyond this many rows a relay has a broader
 * problem than the table can show anyway. */
const PER_PAGE = 100;

/** A relay job's report has a `degraded` line when a stage fell back instead
 * of failing outright (steroid/internal/catalog/report.go's bodyLines). */
function hasDegraded(output: string): boolean {
  return /^\s*degraded /m.test(output);
}

function param(searchParams: PageProps['searchParams'], key: string): string {
  const value = searchParams?.[key];
  return typeof value === 'string' ? value : '';
}

function stateOf(searchParams: PageProps['searchParams']): State {
  const raw = param(searchParams, 'state');
  if (raw === 'failed' || raw === 'degraded' || raw === 'issues') return raw;
  return raw === 'all' ? '' : 'issues';
}

function href(q: string, offset: number, state: State): string {
  const query = new URLSearchParams({ state: state || 'all' });
  if (q) query.set('q', q);
  if (offset > 0) query.set('offset', String(offset));
  return `/dashboard/enrich?${query}`;
}

function statusBadge(row: AdminAppRow) {
  if (row.quality === 'failed') return badge('Failed', 'danger', 'sm');
  if (row.quality === 'degraded') return badge('Degraded', 'warning', 'sm');
  if (row.quality === 'ok') return badge('Ok', 'verified', 'sm');
  return badge(row.enriched ? 'No record of how' : 'Not enriched', 'neutral', 'sm');
}

/** Why this run is in the table: one line per stage that failed or fell back,
 * failures first, with the plan behind a disclosure so the reasons stay the
 * thing the eye lands on. */
function issueCell(row: AdminAppRow) {
  const issues = issuesOf(row.note, row.quality);
  const plan = planOf(row.note);
  if (issues.length === 0) {
    const why = row.quality === 'ok' ? 'Nothing to report' : row.note ? 'The note names no stage' : 'The relay recorded no details';
    return html`<span class="text-text-3">${why}</span>`;
  }
  return html`
    <ul class="grid gap-1.5">
      ${issues.map((i) => html`
        <li class="min-w-0 break-words">
          <b class="font-semibold ${i.kind === 'fail' ? 'text-danger' : 'text-warning'}">${i.stage}</b>
          ${i.detail ? html`<span class="text-text-2"> ${i.detail}</span>` : ''}
        </li>
      `)}
    </ul>
    ${plan.length ? html`
      <details class="mt-2">
        <summary class="w-fit cursor-pointer text-caption text-text-3 hover:text-text">Plan</summary>
        <pre class="mt-1 font-mono text-label leading-[1.5] whitespace-pre-wrap text-text-3">${plan.join('\n')}</pre>
      </details>
    ` : ''}
  `;
}

function appCell(row: AdminAppRow) {
  return html`
    <a href=${appHref(row.id)} class="block min-w-0 hover:underline">
      <b class="block truncate font-semibold text-text">${row.name || row.id}</b>
      ${row.name ? html`<small class="block truncate text-caption text-text-3">${row.id}</small>` : ''}
    </a>
  `;
}

function columns(showTook: boolean, admin: boolean): Column[] {
  return [
    { label: 'App', cls: 'w-[230px]' },
    { label: 'Status', cls: 'w-[118px]' },
    { label: 'What went wrong' },
    ...(showTook ? [{ label: 'Took', cls: 'w-[76px] text-right' }] : []),
    { label: 'Listing', cls: 'w-[96px]' },
    { label: admin ? 'Re-run' : 'Report', cls: 'w-[168px]' },
  ];
}

function appRow(row: AdminAppRow, showTook: boolean, admin: boolean, relay: string) {
  return html`
    <tr class=${TR} data-key=${row.id}>
      <td class="${TD} max-md:pb-1.5">${appCell(row)}</td>
      <td class=${TD}>${statusBadge(row)}</td>
      <td class="${TD} min-w-[260px] max-md:pt-1.5">${issueCell(row)}</td>
      ${showTook ? html`<td class="${TD} text-right tabular-nums whitespace-nowrap text-text-2 max-md:text-left">${cellLabel('Took')}${dur(row.took) || '—'}</td>` : ''}
      <td class="${TD} whitespace-nowrap text-text-3" title=${stamp(row.updated)}>${cellLabel('Listing')}${ago(row.updated)}</td>
      <td class="${TD} max-md:pt-2">
        <span class="flex items-center gap-2">
          ${admin ? action(relay, 'enrich', { app: row.id }, 'Enrich') : ''}
          ${row.note ? html`<copy-button value=${row.note} label="Copy the full report"></copy-button>` : ''}
        </span>
      </td>
    </tr>
  `;
}

function noMatch(q: string, state: State) {
  if (q) {
    return html`No ${state || 'listed'} app matches “${q}”.${state ? html` <a class="font-medium text-action-text hover:underline" href=${href(q, 0, '')}>Search every app</a>` : ''}`;
  }
  if (state === 'issues') return 'No app has a failed or degraded enrichment.';
  if (state === 'failed') return 'No failed enrichments.';
  if (state === 'degraded') return 'No degraded enrichments.';
  return 'No apps.';
}

export default async function AdminEnrich({ searchParams }: PageProps) {
  const session = requireStaff();
  if (!relayDB()) return adminPage('Enrich', '', relayMissing());
  const admin = session.role === 'admin';
  const relay = (process.env.CATALOG_PUBKEY ?? '').toLowerCase();
  const q = param(searchParams, 'q');
  const totals = appsView('', '', '', 1).counts;
  const state = stateOf(searchParams);
  const view = appsView(q, state, param(searchParams, 'offset'), PER_PAGE);
  const jobs = await relayCommand({ op: 'jobs', kind: 'enrich' });
  const needle = q.toLowerCase();
  // With a query, every enrich job for that app, including one that finished
  // clean: that report is the only place the plan and the ok lines survive.
  // Without one, the list stays the runs that failed or fell back.
  const shownJobs = (jobs.jobs ?? []).filter((job: JobView) => !job.stopped && (needle
    ? job.target.toLowerCase().includes(needle)
    : job.error !== '' || hasDegraded(job.output)));

  const showTook = view.hasTook;
  const list = !view.hasArtifacts
    ? empty('artifacts.db is not on this relay, so enriched apps cannot be told apart.')
    : !view.hasQuality
      ? empty('This artifacts database has no quality column yet. The next enrich records degraded and failed.')
      : view.rows.length === 0
        ? html`<p class="rounded-lg border border-dashed border-line-strong px-5 py-8 text-center text-body text-text-2">${noMatch(view.q, state)}</p>`
        : html`
        ${table(columns(showTook, admin), view.rows.map((row) => appRow(row, showTook, admin, relay)))}
        <div class="mt-6 flex items-center justify-between gap-3 text-body-sm text-text-2">
          <span class="tabular-nums">${num(view.offset + 1)}–${num(view.offset + view.rows.length)} of ${num(view.total)}</span>
          <span class="flex gap-2">
            ${view.prev !== null ? html`<a href=${href(view.q, view.prev, state)} class="font-medium text-action-text hover:underline">Previous</a>` : ''}
            ${view.next !== null ? html`<a href=${href(view.q, view.next, state)} class="font-medium text-action-text hover:underline">Next</a>` : ''}
          </span>
        </div>
      `;

  const chips = view.hasQuality ? filterChips([
    { label: 'Issues', count: totals.issues, href: href(view.q, 0, 'issues'), selected: state === 'issues' },
    { label: 'Failed', count: totals.failed, href: href(view.q, 0, 'failed'), selected: state === 'failed' },
    { label: 'Degraded', count: totals.degraded, href: href(view.q, 0, 'degraded'), selected: state === 'degraded' },
    { label: 'All', count: totals.listed + totals.unlisted, href: href(view.q, 0, ''), selected: state === '' },
  ]) : '';
  const body = html`
    ${section(view.hasQuality ? `${num(totals.failed)} failed, ${num(totals.degraded)} degraded` : 'Enrichment', list, html`<div class="flex flex-wrap items-center justify-end gap-3">${chips}${searchForm('/dashboard/enrich', view.q, 'Name or app id', [['state', state || 'all']])}</div>`)}
    ${section('Jobs', shownJobs.length === 0
      ? empty(view.q ? `No enrich job for “${view.q}” since this relay process started.` : 'No enrich job failures or fallbacks.')
      : html`<admin-jobs kind="enrich" jobs=${JSON.stringify(shownJobs)} ?admin=${admin} relay=${relay}></admin-jobs>`)}
  `;
  const lead = view.q
    ? 'Apps matching the search, and the enrich jobs for them since the relay started.'
    : 'Every listed app whose last enrich failed or used a fallback, with what each stage said.';
  return adminPage('Enrich', lead, body);
}
