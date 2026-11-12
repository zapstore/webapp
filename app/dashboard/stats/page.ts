import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { relayDB } from '#db/relay.server.ts';
import { RANGES, statsView } from '#modules/admin/queries/stats.server.ts';
import { requireStaff } from '#modules/admin/session.server.ts';
import { PLOT_HEIGHT, type Chart } from '#modules/admin/utils/chart.ts';
import { ago } from '#lib/utils/time.ts';
import { CARD } from '#lib/utils/ui.ts';
import { num } from '#modules/admin/utils/format.ts';
import { adminPage, empty, filterChips, relayMissing, section } from '#modules/admin/utils/ui.ts';

export const metadata = { title: 'Stats' };

function href(days: number, client: string) {
  return `/dashboard/stats?days=${days}${client ? `&v=${encodeURIComponent(client)}` : ''}`;
}

function chartCard(c: Chart) {
  return html`
    <figure class="${CARD} p-5">
      <figcaption class="flex items-baseline justify-between gap-3">
        <span class="text-body-sm font-medium text-text-2">${c.label}</span>
        <span class="text-caption text-text-3">today <b class="font-semibold text-text tabular-nums">${num(c.last)}</b></span>
      </figcaption>
      <p class="mt-1 text-figure tabular-nums">${num(c.total)}</p>
      <div class="relative mt-4 pl-10">
        <div class="pointer-events-none absolute inset-y-0 left-0 w-full" aria-hidden="true">
          ${c.yTicks.map((t) => html`
            <span class="absolute left-0 flex w-full items-center gap-2" style=${`top:${t.top}%;transform:translateY(-50%)`}>
              <span class="w-8 text-right text-2xs tabular-nums text-text-3">${num(t.value)}</span>
              <span class="h-px flex-1 bg-line"></span>
            </span>
          `)}
        </div>
        <svg viewBox=${`0 0 ${Math.max(c.width, 1)} ${PLOT_HEIGHT}`} preserveAspectRatio="none" class="relative block h-28 w-full" role="img" aria-label=${`${c.label}: ${num(c.total)} in this range, peak ${num(c.peak)} a day`}>
          ${c.bars.map((b, i) => html`<rect x=${b.x} y=${b.y} width=${b.w} height=${b.h} rx="0.12" class=${i === c.bars.length - 1 ? 'fill-action-text' : 'fill-action'}><title>${b.day}: ${num(b.value)}</title></rect>`)}
        </svg>
      </div>
      <div class="relative mt-2 ml-10 h-4 text-2xs text-text-3" aria-hidden="true">
        ${c.xTicks.map((t) => html`<span class="absolute whitespace-nowrap" style=${`left:${t.left}%;transform:translateX(${t.edge === 'start' ? '0' : t.edge === 'end' ? '-100%' : '-50%'})`}>${t.label}</span>`)}
      </div>
    </figure>
  `;
}

function charts(list: Chart[]) {
  return html`<div class="grid gap-4 md:grid-cols-3">${list.map(chartCard)}</div>`;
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

export default function AdminStats({ searchParams }: PageProps) {
  requireStaff();
  if (!relayDB()) return adminPage('Stats', '', relayMissing());
  const get = (k: string) => (typeof searchParams?.[k] === 'string' ? (searchParams[k] as string) : '');
  const v = statsView(get('days'), get('v'));
  const c = v.catalog;
  const ranges = filterChips(RANGES.map((d) => ({ label: `${d} days`, href: href(d, v.client), selected: v.days === d })));

  const body = html`
    ${section('Catalog', html`
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        ${stat('Listed apps', num(c.apps), c.degraded !== null ? `${num(c.degraded)} degraded, ${num(c.failed ?? 0)} failed` : c.enriched !== null ? `${num(c.enriched)} enriched` : 'artifacts.db missing')}
        ${stat('Releases', num(c.releases))}
        ${stat('Banned', num(c.bannedPeople), `${num(c.bannedFiles)} banned files`)}
        ${stat('Last bundle', c.lastBundle || 'None', c.lastBundleAt ? ago(c.lastBundleAt) : '')}
      </div>
    `)}
    ${!v.hasAnalytics ? section('Traffic', empty('Analytics is off on this relay.')) : html`
      ${section('Relay', charts(v.relay))}
      ${section('Catalog bundles', charts(v.bundles), v.clients.length > 1 ? filterChips([
        { label: 'All versions', href: href(v.days, ''), selected: v.client === '' },
        ...v.clients.slice(0, 8).map((cl) => ({ label: cl.label, href: href(v.days, cl.value), selected: v.client === cl.value })),
      ]) : '')}
    `}
  `;
  return adminPage('Stats', 'Counts per UTC day', body, ranges);
}
