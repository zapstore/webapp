import { indexerDB, int, rows, text } from '#db/relay.server.ts';
import type { IndexerApp, IndexerCert, IndexerRun, IndexerSource } from '../types.ts';

// Read-only views of indexer.db for the admin Indexer page. The indexer is the
// only writer; the webapp never changes these tables. Times are stored as
// RFC 3339 text, so every query converts them with unixepoch().

export interface CycleRow {
  id: number;
  candidates: number;
  noNewRelease: number;
  failed: number;
  published: number;
  started: number;
  ended: number;
}

export interface FailureRow {
  appId: string;
  outcome: string;
  errorClass: string;
  error: string;
  failedAt: number;
}

export interface FailureGroup {
  errorClass: string;
  count: number;
}

export interface RunRow {
  id: number;
  appId: string;
  outcome: string;
  errorClass: string;
  started: number;
}

export interface IndexerView {
  apps: { total: number; enabled: number; disabled: number };
  sources: { total: number; enabled: number; disabled: number };
  certificates: number;
  lastChecked: number;
  lastPublished: number;
  cycles: CycleRow[];
  failures: FailureRow[];
  failureGroups: FailureGroup[];
  runs: RunRow[];
}

const CYCLES = 10;
const FAILURES = 100;
const RUNS = 25;

/**
 * What the indexer is doing now. Null when indexer.db is unavailable. A
 * failure is an enabled app whose latest run failed and that no operator has
 * acknowledged since, the same rule as the indexer's own failures page.
 */
export function indexerView(): IndexerView | null {
  const db = indexerDB();
  if (!db) return null;

  const [apps = {}] = rows(db, `SELECT COUNT(*) AS total, COALESCE(SUM(enabled), 0) AS enabled,
      MAX(unixepoch(last_checked)) AS checked, MAX(unixepoch(last_published)) AS published FROM apps`);
  const [sources = {}] = rows(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(enabled), 0) AS enabled FROM sources');
  const [certs = {}] = rows(db, 'SELECT COUNT(*) AS total FROM certificates');

  const failures = rows(
    db,
    `SELECT r.app_id AS app_id, r.outcome AS outcome, r.error_class AS error_class, r.error AS error,
            unixepoch(r.started_at) AS at
     FROM runs r
     JOIN apps a ON a.app_id = r.app_id
     WHERE a.enabled = 1
       AND (a.failure_ack_at IS NULL OR r.started_at > a.failure_ack_at)
       AND r.outcome IN ('failed', 'identity_mismatch')
       AND r.id = (SELECT MAX(id) FROM runs WHERE app_id = r.app_id)
     ORDER BY r.started_at DESC, r.app_id ASC`,
  ).map((r): FailureRow => ({
    appId: text(r, 'app_id'),
    outcome: text(r, 'outcome'),
    errorClass: text(r, 'error_class'),
    error: text(r, 'error'),
    failedAt: int(r, 'at'),
  }));

  const groups = new Map<string, number>();
  for (const f of failures) groups.set(f.errorClass, (groups.get(f.errorClass) ?? 0) + 1);

  const total = int(apps, 'total');
  const enabled = int(apps, 'enabled');
  const sourceTotal = int(sources, 'total');
  const sourceEnabled = int(sources, 'enabled');

  return {
    apps: { total, enabled, disabled: total - enabled },
    sources: { total: sourceTotal, enabled: sourceEnabled, disabled: sourceTotal - sourceEnabled },
    certificates: int(certs, 'total'),
    lastChecked: int(apps, 'checked'),
    lastPublished: int(apps, 'published'),
    cycles: rows(
      db,
      `SELECT id, candidates, no_new_release, failed, published,
              unixepoch(started_at) AS started, unixepoch(ended_at) AS ended
       FROM cycles ORDER BY id DESC LIMIT ?`,
      CYCLES,
    ).map((c): CycleRow => ({
      id: int(c, 'id'),
      candidates: int(c, 'candidates'),
      noNewRelease: int(c, 'no_new_release'),
      failed: int(c, 'failed'),
      published: int(c, 'published'),
      started: int(c, 'started'),
      ended: int(c, 'ended'),
    })),
    failures: failures.slice(0, FAILURES),
    failureGroups: [...groups].map(([errorClass, count]) => ({ errorClass, count })).sort((a, b) => b.count - a.count || a.errorClass.localeCompare(b.errorClass)),
    // Runs that did something: a no-op check is the common case and hides the rest.
    runs: rows(
      db,
      `SELECT id, app_id, outcome, error_class, unixepoch(started_at) AS started
       FROM runs WHERE outcome != 'no_new_release' ORDER BY id DESC LIMIT ?`,
      RUNS,
    ).map((r): RunRow => ({
      id: int(r, 'id'),
      appId: text(r, 'app_id'),
      outcome: text(r, 'outcome'),
      errorClass: text(r, 'error_class'),
      started: int(r, 'started'),
    })),
  };
}

/** Whether the indexer tracks an app. Null when it does not, or when indexer.db is unavailable. */
export function indexedApp(id: string): { enabled: boolean } | null {
  const db = indexerDB();
  if (!db) return null;
  const [row] = rows(db, 'SELECT enabled FROM apps WHERE app_id = ?', id);
  return row ? { enabled: int(row, 'enabled') === 1 } : null;
}

function hashes(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string' && v !== '') : [];
  } catch {
    return [];
  }
}

const APP_RUNS = 12;

/**
 * Everything the indexer keeps for one app: its certificates, the sources under
 * each, and the recent runs that were not a no-op check. Null when indexer.db
 * is unavailable. `tracked` is false when the database has no such app.
 */
export function indexerApp(id: string): IndexerApp | null {
  const db = indexerDB();
  if (!db) return null;
  const [app] = rows(
    db,
    `SELECT enabled, disable_reason, poll_weight, publish_config,
            unixepoch(created_at) AS created, unixepoch(last_checked) AS checked,
            unixepoch(last_failed) AS failed, unixepoch(failure_ack_at) AS acked,
            unixepoch(last_published) AS published
     FROM apps WHERE app_id = ?`,
    id,
  );
  if (!app) {
    return {
      tracked: false, enabled: false, disableReason: '', pollWeight: 0, created: 0,
      lastChecked: 0, lastFailed: 0, failureAck: 0, lastPublished: 0, publishConfig: '',
      certificates: [], runs: [],
    };
  }

  const sources = rows(
    db,
    `SELECT cs.hash AS hash, cs.position AS position, s.id AS id, s.url AS url, s.config AS config,
            s.enabled AS enabled, COALESCE(s.disable_reason, '') AS reason
     FROM certificate_sources cs
     JOIN sources s ON s.id = cs.source_id
     WHERE cs.app_id = ?
     ORDER BY cs.position, s.id`,
    id,
  );
  const byHash = new Map<string, IndexerSource[]>();
  for (const s of sources) {
    const hash = text(s, 'hash');
    const list = byHash.get(hash) ?? [];
    list.push({
      id: int(s, 'id'),
      url: text(s, 'url'),
      config: text(s, 'config').trim(),
      enabled: int(s, 'enabled') === 1,
      disableReason: text(s, 'reason'),
      position: int(s, 'position'),
    });
    byHash.set(hash, list);
  }

  const others = new Map<string, string[]>();
  for (const row of rows(
    db,
    `SELECT ac.hash AS hash, other.app_id AS app_id
     FROM app_certificates ac
     JOIN app_certificates other ON other.hash = ac.hash AND other.app_id != ac.app_id
     WHERE ac.app_id = ?
     ORDER BY other.app_id`,
    id,
  )) {
    const hash = text(row, 'hash');
    const list = others.get(hash) ?? [];
    list.push(text(row, 'app_id'));
    others.set(hash, list);
  }

  const certificates = rows(
    db,
    `SELECT hash, lineage, active, unixepoch(created_at) AS created
     FROM app_certificates WHERE app_id = ?
     ORDER BY active DESC, created_at`,
    id,
  ).map((c): IndexerCert => {
    const hash = text(c, 'hash');
    return {
      hash,
      lineage: hashes(text(c, 'lineage')),
      active: int(c, 'active') === 1,
      created: int(c, 'created'),
      others: others.get(hash) ?? [],
      sources: byHash.get(hash) ?? [],
    };
  });

  return {
    tracked: true,
    enabled: int(app, 'enabled') === 1,
    disableReason: text(app, 'disable_reason'),
    pollWeight: int(app, 'poll_weight'),
    created: int(app, 'created'),
    lastChecked: int(app, 'checked'),
    lastFailed: int(app, 'failed'),
    failureAck: int(app, 'acked'),
    lastPublished: int(app, 'published'),
    publishConfig: text(app, 'publish_config').trim(),
    certificates,
    runs: rows(
      db,
      `SELECT r.id AS id, r.outcome AS outcome, r.error_class AS error_class, r.error AS error,
              unixepoch(r.started_at) AS started, COALESCE(s.url, '') AS url
       FROM runs r
       LEFT JOIN sources s ON s.id = r.source_id
       WHERE r.app_id = ? AND r.outcome != 'no_new_release'
       ORDER BY r.id DESC LIMIT ?`,
      id,
      APP_RUNS,
    ).map((r): IndexerRun => ({
      id: int(r, 'id'),
      outcome: text(r, 'outcome'),
      errorClass: text(r, 'error_class'),
      error: text(r, 'error'),
      started: int(r, 'started'),
      source: text(r, 'url'),
    })),
  };
}
