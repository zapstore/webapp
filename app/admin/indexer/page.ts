import { html } from '@webjsdev/core';
import { CARD, badge, type BadgeTone } from '#lib/utils/ui.ts';
import { indexerView } from '#modules/admin/queries/indexer.server.ts';
import { requireStaff } from '#modules/admin/session.server.ts';
import { ago } from '#lib/utils/time.ts';
import { num, stamp } from '#modules/admin/utils/format.ts';
import { adminPage, empty, section } from '#modules/admin/utils/ui.ts';
import { appHref } from '#modules/admin/utils/views.ts';

export const metadata = { title: 'Indexer' };

const OUTCOMES: Record<string, [string, BadgeTone]> = {
  published: ['Published', 'verified'],
  pending: ['Pending', 'warning'],
  failed: ['Failed', 'danger'],
  identity_mismatch: ['Identity mismatch', 'danger'],
};

function outcome(value: string) {
  const [label, tone] = OUTCOMES[value] ?? [value, 'neutral' as BadgeTone];
  return badge(label, tone, 'sm');
}

function stat(label: string, value: string, note = '') {
  return html`
    <div class="${CARD} p-5">
      <p class="text-body-sm text-text-2">${label}</p>
      <p class="mt-1 text-figure tabular-nums">${value}</p>
      ${note ? html`<p class="mt-1 text-caption text-text-3">${note}</p>` : ''}
    </div>
  `;
}

function unavailable() {
  return empty('Indexer data is unavailable. Set DATA_DIR, and check that the indexer has created indexer.db there.');
}

export default function AdminIndexer() {
  requireStaff();
  const v = indexerView();
  if (!v) return adminPage('Indexer', '', unavailable());

  const last = v.cycles[0];
  const body = html`
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      ${stat('Apps', num(v.apps.total), v.apps.disabled ? `${num(v.apps.disabled)} disabled` : '')}
      ${stat('Sources', num(v.sources.total), v.sources.disabled ? `${num(v.sources.disabled)} disabled` : '')}
      ${stat('Certificates', num(v.certificates))}
      ${stat('Open failures', num(v.failures.length), last ? `Last cycle ${ago(last.ended)}` : '')}
    </div>

    ${section(`Open failures (${num(v.failures.length)})`, v.failures.length === 0 ? empty('No unacknowledged failures.') : html`
      <ul class="mb-4 flex flex-wrap gap-2">
        ${v.failureGroups.map((g) => html`<li>${badge(`${g.errorClass || 'Unclassified'} · ${num(g.count)}`, 'neutral', 'sm')}</li>`)}
      </ul>
      <ul class="grid">
        ${v.failures.map((f) => html`
          <li class="flex flex-wrap items-start gap-x-3 gap-y-1 border-b border-line py-3 last:border-b-0" data-key=${f.appId}>
            <span class="min-w-0 flex-1">
              <a href=${appHref(f.appId)} class="block text-body font-semibold break-all hover:underline">${f.appId}</a>
              <small class="block text-caption break-words text-text-3">${f.errorClass ? `${f.errorClass}: ` : ''}${f.error}</small>
            </span>
            ${outcome(f.outcome)}
            <span class="w-20 text-right text-caption text-text-3" title=${stamp(f.failedAt)}>${ago(f.failedAt)}</span>
          </li>
        `)}
      </ul>
    `)}

    ${section('Recent cycles', v.cycles.length === 0 ? empty('The indexer has not finished a cycle.') : html`
      <ul class="grid">
        ${v.cycles.map((c) => html`
          <li class="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line py-3 text-body-sm last:border-b-0" data-key=${String(c.id)}>
            <b class="w-16 font-semibold tabular-nums">#${c.id}</b>
            <span class="text-text-3" title=${stamp(c.started)}>${ago(c.ended)}</span>
            <span class="tabular-nums text-text-2">${num(c.candidates)} checked</span>
            <span class="tabular-nums text-text-2">${num(c.noNewRelease)} unchanged</span>
            <span class="tabular-nums ${c.published ? 'text-verified' : 'text-text-2'}">${num(c.published)} published</span>
            <span class="tabular-nums ${c.failed ? 'text-danger' : 'text-text-2'}">${num(c.failed)} failed</span>
          </li>
        `)}
      </ul>
    `)}

    ${section('Recent runs', v.runs.length === 0 ? empty('No runs yet.') : html`
      <ul class="grid">
        ${v.runs.map((r) => html`
          <li class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-3 last:border-b-0" data-key=${String(r.id)}>
            <a href=${appHref(r.appId)} class="min-w-0 flex-1 text-body break-all hover:underline">${r.appId}</a>
            ${r.errorClass ? html`<small class="text-caption text-text-3">${r.errorClass}</small>` : ''}
            ${outcome(r.outcome)}
            <span class="w-20 text-right text-caption text-text-3" title=${stamp(r.started)}>${ago(r.started)}</span>
          </li>
        `)}
      </ul>
    `)}
  `;
  return adminPage('Indexer', last ? `Last check ${ago(v.lastChecked)}, last publish ${ago(v.lastPublished) || 'never'}` : '', body);
}
