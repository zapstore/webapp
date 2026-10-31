import { html } from '@webjsdev/core';
import { relayData } from '#db/relay.server.ts';
import '#modules/admin/components/admin-action.ts';
import '#modules/admin/components/admin-jobs.ts';
import { bundleFiles, latestSnapshot } from '#modules/admin/queries/bundles.server.ts';
import { requireStaff } from '#modules/admin/session.server.ts';
import { relayCommand } from '#modules/admin/socket.server.ts';
import { ago } from '#lib/utils/time.ts';
import { num, size, stamp } from '#modules/admin/utils/format.ts';
import { action, adminPage, empty, panel, relayMissing, section } from '#modules/admin/utils/ui.ts';

export const metadata = { title: 'Bundles' };

export default async function AdminBundles() {
  const session = requireStaff();
  if (!relayData()) return adminPage('Bundles', '', relayMissing());
  const admin = session.role === 'admin';
  const relay = (process.env.CATALOG_PUBKEY ?? '').toLowerCase();
  const snapshot = latestSnapshot();
  const bundles = bundleFiles();
  const jobs = await relayCommand({ op: 'jobs', kind: 'seal' });

  const seal = admin ? panel(html`
    <h2 class="text-body-lg font-semibold">Seal the next snapshot</h2>
    <p class="mt-1 mb-4 text-body-sm leading-[1.55] text-text-2">Enriches changed apps, then signs a bundle from snapshot ${num(snapshot)} to the next one. A filter limits enrichment to app ids containing it. From rebuilds the bundle from an older snapshot to the current one instead.</p>
    ${action(relay, 'seal', {}, 'Seal', {
      tone: 'primary',
      fields: [
        { name: 'filter', label: 'App id filter (optional)', placeholder: 'com.example' },
        { name: 'from', label: 'From snapshot (optional)', placeholder: String(Math.max(snapshot - 1, 0)) },
      ],
    })}
  `) : '';

  const body = html`
    ${seal}
    ${section('Seal jobs', html`<admin-jobs kind="seal" jobs=${JSON.stringify(jobs.jobs ?? [])} ?admin=${admin} relay=${relay}></admin-jobs>`)}
    ${section(`Bundles (${bundles.length})`, bundles.length === 0 ? empty('No bundle files on this relay.') : html`
      <ul class="grid">
        ${bundles.map((b) => html`
          <li class="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0" data-key=${b.name}>
            <span class="min-w-0 flex-1">
              <b class="block text-body font-semibold tabular-nums">${b.from} → ${b.to}</b>
              <small class="block text-caption text-text-3" title=${stamp(b.modified)}>${size(b.size)} · ${ago(b.modified)}</small>
            </span>
            ${admin ? action(relay, 'delete-bundle', { from: String(b.from), to: String(b.to) }, 'Delete', { confirm: `Delete bundle ${b.from} → ${b.to}?` }) : ''}
          </li>
        `)}
      </ul>
    `)}
  `;
  return adminPage('Bundles', `Current snapshot ${num(snapshot)}`, body);
}
