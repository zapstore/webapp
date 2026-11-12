import { analyticsDB, int, relayDB, rows, text } from '#db/relay.server.ts';
import { chart, dayRange, type Chart } from '../utils/chart.ts';
import { bundleFiles } from './bundles.server.ts';
import { KIND, appQuality, bannedHashes, blacklist, enrichedIds, listings } from './relay.server.ts';

export const RANGES = [7, 30, 90] as const;
const NO_VERSION = '-';

export interface StatsView {
  days: number;
  client: string;
  clients: { value: string; label: string }[];
  hasAnalytics: boolean;
  relay: Chart[];
  bundles: Chart[];
  catalog: {
    apps: number;
    enriched: number | null;
    degraded: number | null;
    failed: number | null;
    releases: number;
    bannedPeople: number;
    bannedFiles: number;
    lastBundle: string;
    lastBundleAt: number;
  };
}

function series(days: string[], byDay: Map<string, number[]>, i: number): number[] {
  return days.map((d) => byDay.get(d)?.[i] ?? 0);
}

export function statsView(rawDays: string, rawClient: string): StatsView {
  const days = (RANGES as readonly number[]).includes(Number(rawDays)) ? Number(rawDays) : 30;
  const listed = listings();
  const enriched = enrichedIds();
  const quality = appQuality();
  let degraded: number | null = null;
  let failed: number | null = null;
  if (quality?.recorded) {
    degraded = 0;
    failed = 0;
    for (const id of listed.keys()) {
      const stamp = quality.byId.get(id);
      if (stamp?.quality === 'degraded') degraded++;
      else if (stamp?.quality === 'failed') failed++;
    }
  }
  const relay = relayDB();
  const releases = relay ? int(rows(relay, 'SELECT COUNT(*) AS n FROM events WHERE kind = ?', KIND.release)[0] ?? {}, 'n') : 0;
  const bundles = bundleFiles();
  const view: StatsView = {
    days,
    client: '',
    clients: [],
    hasAnalytics: false,
    relay: [],
    bundles: [],
    catalog: {
      apps: listed.size,
      enriched: enriched?.size ?? null,
      degraded,
      failed,
      releases,
      bannedPeople: blacklist().length,
      bannedFiles: bannedHashes().length,
      lastBundle: bundles[0]?.name ?? '',
      lastBundleAt: bundles[0]?.modified ?? 0,
    },
  };

  const db = analyticsDB();
  if (!db) return view;
  view.hasAnalytics = true;
  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(Date.now() - (days - 1) * 86400_000).toISOString().slice(0, 10);
  const range = dayRange(from, to);

  const relayByDay = new Map(rows(db, 'SELECT day, reqs, filters, events FROM relay_metrics WHERE day BETWEEN ? AND ?', from, to)
    .map((r) => [text(r, 'day'), [int(r, 'reqs'), int(r, 'filters'), int(r, 'events')]]));
  view.relay = [chart('Requests', range, series(range, relayByDay, 0)), chart('Filters', range, series(range, relayByDay, 1)), chart('Events saved', range, series(range, relayByDay, 2))];

  const bundleRows = rows(db, 'SELECT day, from_epoch, status, client_version, SUM(count) AS n FROM bundle_requests WHERE day BETWEEN ? AND ? GROUP BY day, from_epoch, status, client_version', from, to)
    .map((r) => ({ day: text(r, 'day'), from: int(r, 'from_epoch'), status: int(r, 'status'), client: text(r, 'client_version'), n: int(r, 'n') }));
  const perClient = new Map<string, number>();
  for (const r of bundleRows) perClient.set(r.client, (perClient.get(r.client) ?? 0) + r.n);
  view.clients = [...perClient].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([v]) => (v ? { value: v, label: v } : { value: NO_VERSION, label: 'No version' }));
  view.client = view.clients.some((c) => c.value === rawClient) ? rawClient : '';
  const want = view.client === NO_VERSION ? '' : view.client;
  const bundleByDay = new Map<string, number[]>();
  for (const r of bundleRows) {
    if (view.client && r.client !== want) continue;
    const c = bundleByDay.get(r.day) ?? [0, 0, 0, 0];
    bundleByDay.set(r.day, c);
    c[0]! += r.n;
    if (r.status === 200) c[1]! += r.n;
    if (r.status === 304) c[2]! += r.n;
    if (r.status === 200 && r.from === 0) c[3]! += r.n;
  }
  view.bundles = [chart('Requests', range, series(range, bundleByDay, 0)), chart('Sent', range, series(range, bundleByDay, 1)), chart('Not modified', range, series(range, bundleByDay, 2)), chart('Full catalog', range, series(range, bundleByDay, 3))];

  return view;
}
