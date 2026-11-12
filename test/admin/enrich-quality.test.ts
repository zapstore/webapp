import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { test } from 'node:test';

import type { NostrEvent } from '../../modules/catalog/event.server.ts';
import { appsView } from '../../modules/admin/queries/apps.server.ts';
import { relayDir } from '../catalog/relay-db.ts';

const PUB = 'ab'.repeat(32);

function listing(n: number, id: string, name: string, at: number): NostrEvent {
  return {
    id: n.toString(16).padStart(64, 'b'),
    pubkey: PUB,
    created_at: at,
    kind: 32267,
    tags: [['d', id], ['name', name]],
    content: '',
    sig: '0'.repeat(128),
  };
}

function artifacts(dir: string, withQuality: boolean): void {
  const db = new DatabaseSync(join(dir, 'artifacts.db'));
  db.exec(`
    CREATE TABLE app (
      id TEXT PRIMARY KEY,
      about TEXT NOT NULL DEFAULT ''
      ${withQuality ? ", quality TEXT NOT NULL DEFAULT '', quality_note TEXT NOT NULL DEFAULT '', took_ms INTEGER NOT NULL DEFAULT 0" : ''}
    );
  `);
  const insert = withQuality
    ? db.prepare('INSERT INTO app (id, quality, quality_note, took_ms) VALUES (?, ?, ?, ?)')
    : db.prepare('INSERT INTO app (id) VALUES (?)');
  if (withQuality) {
    insert.run('com.example.degraded', 'degraded', 'degraded clone: repository refused', 12_000);
    insert.run('com.example.failed', 'failed', 'fail about: empty', 90_500);
    insert.run('com.example.ok', 'ok', '', 8000);
    insert.run('com.example.plain', '', '', 0);
  } else {
    insert.run('com.example.degraded');
  }
  db.close();
}

test('enrichment quality splits listed apps into degraded and failed', () => {
  const dir = relayDir([
    listing(1, 'com.example.degraded', 'Degraded', 30),
    listing(2, 'com.example.failed', 'Failed', 20),
    listing(3, 'com.example.ok', 'Ok', 10),
    listing(4, 'com.example.plain', 'Plain', 5),
    listing(5, 'com.example.gone', 'Gone', 1),
  ]);
  artifacts(dir, true);
  process.env.DATA_DIR = dir;

  const degraded = appsView('', 'degraded', '', 10);
  assert.equal(degraded.hasQuality, true);
  assert.equal(degraded.counts.degraded, 1);
  assert.equal(degraded.counts.failed, 1);
  assert.deepEqual(degraded.rows.map((row) => row.id), ['com.example.degraded']);
  assert.equal(degraded.rows[0]?.note, 'degraded clone: repository refused');

  const failed = appsView('fail', 'failed', '', 10);
  assert.deepEqual(failed.rows.map((row) => row.id), ['com.example.failed']);
});

test('the issues filter holds both qualities, worst first, whatever the listing dates are', () => {
  // The degraded listing is the newer one, so newest-first alone would lead
  // with it. The failed app still has to come first.
  const dir = relayDir([
    listing(1, 'com.example.degraded', 'Degraded', 30),
    listing(2, 'com.example.failed', 'Failed', 20),
    listing(3, 'com.example.ok', 'Ok', 10),
    listing(4, 'com.example.plain', 'Plain', 5),
  ]);
  artifacts(dir, true);
  process.env.DATA_DIR = dir;

  const view = appsView('', 'issues', '', 10);
  assert.equal(view.counts.issues, 2);
  assert.deepEqual(view.rows.map((row) => row.id), ['com.example.failed', 'com.example.degraded']);
  assert.equal(view.hasTook, true);
  assert.equal(view.rows[0]?.took, 90_500);
  assert.equal(view.rows[1]?.took, 12_000);
});

test('an artifacts database from before durations were stored reports none', () => {
  const dir = relayDir([listing(1, 'com.example.degraded', 'Degraded', 30)]);
  const db = new DatabaseSync(join(dir, 'artifacts.db'));
  db.exec(`CREATE TABLE app (id TEXT PRIMARY KEY, quality TEXT NOT NULL DEFAULT '', quality_note TEXT NOT NULL DEFAULT '')`);
  db.prepare('INSERT INTO app (id, quality, quality_note) VALUES (?, ?, ?)').run('com.example.degraded', 'degraded', 'degraded clone: refused');
  db.close();
  process.env.DATA_DIR = dir;

  const view = appsView('', 'issues', '', 10);
  assert.equal(view.hasQuality, true);
  assert.equal(view.hasTook, false);
  assert.equal(view.rows[0]?.took, 0);
});

test('an artifacts database from before quality was stored does not invent a missing count', () => {
  const dir = relayDir([listing(1, 'com.example.degraded', 'Degraded', 1)]);
  artifacts(dir, false);
  process.env.DATA_DIR = dir;

  const view = appsView('', 'degraded', '', 10);
  assert.equal(view.hasArtifacts, true);
  assert.equal(view.hasQuality, false);
  assert.equal(view.counts.degraded, 0);
  assert.equal(view.counts.failed, 0);
  assert.equal(view.rows.length, 0);
});
