import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { indexedApp, indexerApp, indexerView } from '../../modules/admin/queries/indexer.server.ts';

const T = (s: string) => `2026-10-29 ${s}.123456789+00:00`;

function indexerDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-indexer-'));
  const db = new DatabaseSync(join(dir, 'indexer.db'));
  db.exec(`
    CREATE TABLE apps (app_id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1, last_checked DATETIME, last_published DATETIME, failure_ack_at DATETIME);
    CREATE TABLE sources (id INTEGER PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE certificates (hash TEXT PRIMARY KEY);
    CREATE TABLE cycles (id INTEGER PRIMARY KEY, candidates INTEGER, no_new_release INTEGER, failed INTEGER, published INTEGER, started_at DATETIME, ended_at DATETIME);
    CREATE TABLE runs (id INTEGER PRIMARY KEY, app_id TEXT, outcome TEXT, error TEXT NOT NULL DEFAULT '', error_class TEXT NOT NULL DEFAULT '', started_at DATETIME);
  `);
  const app = db.prepare('INSERT INTO apps (app_id, enabled, last_checked, last_published, failure_ack_at) VALUES (?, ?, ?, ?, ?)');
  app.run('com.failing', 1, T('10:00:00'), null, null);
  app.run('com.recovered', 1, T('10:00:00'), T('09:00:00'), null);
  app.run('com.acked', 1, T('10:00:00'), null, T('09:30:00'));
  app.run('com.off', 0, T('10:00:00'), null, null);
  db.exec(`INSERT INTO sources (id, enabled) VALUES (1, 1), (2, 0); INSERT INTO certificates VALUES ('aa'), ('bb'), ('cc');`);
  db.prepare('INSERT INTO cycles VALUES (?, ?, ?, ?, ?, ?, ?)').run(1, 4, 2, 1, 1, T('09:00:00'), T('09:10:00'));
  db.prepare('INSERT INTO cycles VALUES (?, ?, ?, ?, ?, ?, ?)').run(2, 4, 3, 1, 0, T('10:00:00'), T('10:05:00'));
  const run = db.prepare('INSERT INTO runs (id, app_id, outcome, error, error_class, started_at) VALUES (?, ?, ?, ?, ?, ?)');
  run.run(1, 'com.failing', 'failed', 'boom', 'temporary failure', T('08:00:00'));
  run.run(2, 'com.recovered', 'failed', 'boom', 'temporary failure', T('08:00:00'));
  run.run(3, 'com.recovered', 'published', '', '', T('09:00:00'));
  run.run(4, 'com.acked', 'failed', 'boom', 'rate limited', T('09:00:00'));
  run.run(5, 'com.off', 'failed', 'boom', 'rate limited', T('09:00:00'));
  run.run(6, 'com.failing', 'failed', 'worse', 'temporary failure', T('10:00:00'));
  run.run(7, 'com.recovered', 'no_new_release', '', '', T('10:01:00'));
  db.close();
  return dir;
}

test('a missing indexer.db reads as unavailable', () => {
  const was = process.env.DATA_DIR;
  process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'zapstore-empty-'));
  try {
    assert.equal(indexerView(), null);
  } finally {
    if (was === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = was;
  }
});

test('the indexer view counts, lists cycles, and applies the failure rule', () => {
  const was = process.env.DATA_DIR;
  process.env.DATA_DIR = indexerDir();
  try {
    const v = indexerView();
    assert.ok(v);
    assert.deepEqual(v.apps, { total: 4, enabled: 3, disabled: 1 });
    assert.deepEqual(v.sources, { total: 2, enabled: 1, disabled: 1 });
    assert.equal(v.certificates, 3);
    assert.equal(v.lastChecked, Date.parse('2026-10-29T10:00:00Z') / 1000);
    assert.deepEqual(v.cycles.map((c) => c.id), [2, 1]);
    assert.equal(v.cycles[0]!.ended - v.cycles[0]!.started, 300);
    // Only the enabled, unacknowledged app whose latest run failed, shown with that run's error.
    assert.deepEqual(v.failures.map((f) => [f.appId, f.error, f.errorClass]), [['com.failing', 'worse', 'temporary failure']]);
    assert.deepEqual(v.failureGroups, [{ errorClass: 'temporary failure', count: 1 }]);
    // Runs list skips the no-op checks, newest first.
    assert.deepEqual(v.runs.map((r) => r.id), [6, 5, 4, 3, 2, 1]);
    // The Publish button appears only for an app the indexer tracks, disabled or not.
    assert.deepEqual(indexedApp('com.failing'), { enabled: true });
    assert.deepEqual(indexedApp('com.off'), { enabled: false });
    assert.equal(indexedApp('com.unknown'), null);
  } finally {
    if (was === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = was;
  }
});

test('one app carries its certificates, sources, and the runs that changed something', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-indexer-app-'));
  const db = new DatabaseSync(join(dir, 'indexer.db'));
  db.exec(`
    CREATE TABLE apps (app_id TEXT PRIMARY KEY, enabled INTEGER, disable_reason TEXT, poll_weight INTEGER, publish_config TEXT, created_at DATETIME, last_checked DATETIME, last_failed DATETIME, failure_ack_at DATETIME, last_published DATETIME);
    CREATE TABLE sources (id INTEGER PRIMARY KEY, url TEXT, config TEXT, enabled INTEGER, disable_reason TEXT);
    CREATE TABLE app_certificates (app_id TEXT, hash TEXT, lineage TEXT, active INTEGER, created_at DATETIME);
    CREATE TABLE certificate_sources (app_id TEXT, hash TEXT, source_id INTEGER, position INTEGER);
    CREATE TABLE runs (id INTEGER PRIMARY KEY, app_id TEXT, source_id INTEGER, outcome TEXT, error TEXT, error_class TEXT, started_at DATETIME);
  `);
  db.prepare('INSERT INTO apps VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run('com.example', 0, 'duplicate', 4, 'channel: main\n', T('01:00:00'), T('10:00:00'), T('09:00:00'), T('09:30:00'), null);
  db.prepare('INSERT INTO sources VALUES (?, ?, ?, ?, ?)').run(7, 'https://github.com/acme/app', 'repository: https://github.com/acme/app\n', 1, null);
  db.prepare('INSERT INTO sources VALUES (?, ?, ?, ?, ?)').run(8, 'https://example.com/app.apk', '{}', 0, 'unreadable');
  db.prepare('INSERT INTO app_certificates VALUES (?, ?, ?, ?, ?)').run('com.example', 'aa', '["bb"]', 1, T('01:00:00'));
  db.prepare('INSERT INTO app_certificates VALUES (?, ?, ?, ?, ?)').run('com.example', 'cc', '[]', 0, T('02:00:00'));
  db.prepare('INSERT INTO app_certificates VALUES (?, ?, ?, ?, ?)').run('com.other', 'aa', '[]', 1, T('01:00:00'));
  db.prepare('INSERT INTO certificate_sources VALUES (?, ?, ?, ?)').run('com.example', 'aa', 7, 0);
  db.prepare('INSERT INTO certificate_sources VALUES (?, ?, ?, ?)').run('com.example', 'aa', 8, 1);
  const run = db.prepare('INSERT INTO runs VALUES (?, ?, ?, ?, ?, ?, ?)');
  run.run(1, 'com.example', 7, 'no_new_release', '', '', T('08:00:00'));
  run.run(2, 'com.example', 7, 'published', '', '', T('09:00:00'));
  run.run(3, 'com.example', null, 'failed', 'boom', 'source failed', T('10:00:00'));
  db.close();

  const was = process.env.DATA_DIR;
  process.env.DATA_DIR = dir;
  try {
    const app = indexerApp('com.example');
    assert.ok(app?.tracked);
    assert.equal(app.enabled, false);
    assert.equal(app.disableReason, 'duplicate');
    assert.equal(app.pollWeight, 4);
    assert.equal(app.publishConfig, 'channel: main');
    assert.equal(app.lastPublished, 0);
    assert.equal(app.failureAck >= app.lastFailed, true);
    assert.deepEqual(app.certificates.map((c) => c.hash), ['aa', 'cc']);
    assert.deepEqual(app.certificates[0]!.lineage, ['bb']);
    assert.deepEqual(app.certificates[0]!.others, ['com.other']);
    assert.deepEqual(app.certificates[0]!.sources.map((s) => [s.url, s.enabled, s.position]), [
      ['https://github.com/acme/app', true, 0],
      ['https://example.com/app.apk', false, 1],
    ]);
    assert.equal(app.certificates[0]!.sources[1]!.disableReason, 'unreadable');
    assert.deepEqual(app.runs.map((r) => [r.id, r.outcome, r.source]), [
      [3, 'failed', ''],
      [2, 'published', 'https://github.com/acme/app'],
    ]);
    assert.equal(indexerApp('com.missing')?.tracked, false);
  } finally {
    if (was === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = was;
  }
});
