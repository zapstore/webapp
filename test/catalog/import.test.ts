import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { schnorr } from '@noble/curves/secp256k1.js';
import { bytesToHex, hexToBytes } from '@noble/curves/utils.js';

import { openCatalog } from '../../db/connection.server.ts';
import { findApp } from '../../modules/apps/queries/find-app.server.ts';
import { importBundle } from '../../modules/catalog/import.server.ts';
import { bans, listing, listings } from '../../modules/catalog/read.server.ts';

const pubkey = bytesToHex(schnorr.getPublicKey(hexToBytes(`${'00'.repeat(31)}01`)));

test('web and Android import the same generated bundles', () => {
  const dir = generatedBundles();
  const firstPath = database();
  process.env.CATALOG_DB = firstPath;
  process.env.CATALOG_PUBKEY = pubkey;

  const db = openCatalog(firstPath);
  assert.throws(
    () => importBundle(db, readFileSync(join(dir, 'bundle-1-2.tar.zst')), pubkey, 1_700_000_300),
    /does not match catalog epoch/,
  );
  assert.deepEqual(
    importBundle(db, readFileSync(join(dir, 'bundle-0-1.tar.zst')), pubkey, 1_700_000_300),
    { from: 0, to: 1 },
  );
  db.close();

  const row = listing('com.example.app');
  assert.ok(row);
  assert.equal(listings().length, 1);
  assert.deepEqual(bans(), []);
  assert.equal(row.name, 'Example');
  assert.equal(row.versionCode, 100);
  assert.match(row.about, /short note/);
  assert.match(row.security, /open_source/);
  assert.equal(row.vector?.length, 768);
  assert.equal(row.content.includes('9.9.9'), false);

  return findApp('com.example.app').then((app) => {
    assert.equal(app?.name, 'Example');
    assert.equal(app?.release?.version, '1.0.0');

    const again = openCatalog(firstPath);
    assert.deepEqual(
      importBundle(again, readFileSync(join(dir, 'bundle-1-2.tar.zst')), pubkey, 1_700_000_300),
      { from: 1, to: 2 },
    );
    again.close();
    const updated = listing('com.example.app');
    assert.equal(updated!.versionCode, 110);
    assert.equal(updated!.version, '1.1.0');

    const fullPath = database();
    process.env.CATALOG_DB = fullPath;
    const full = openCatalog(fullPath);
    assert.deepEqual(
      importBundle(full, readFileSync(join(dir, 'bundle-0-2.tar.zst')), pubkey, 1_700_000_300),
      { from: 0, to: 2 },
    );
    const bytes = readFileSync(join(dir, 'bundle-0-2.tar.zst'));
    bytes[30] ^= 0xff;
    assert.throws(() => importBundle(full, bytes, pubkey, 1_700_000_300));
    assert.throws(
      () => importBundle(full, readFileSync(join(dir, 'bundle-0-1.tar.zst')), 'aa'.repeat(32), 1_700_000_300),
      /does not match catalog epoch/,
    );
    full.close();
    assert.equal(listing('com.example.app')!.versionCode, 110);
  });
});

function generatedBundles(): string {
  const root = repoRoot();
  execFileSync('go', ['run', '.', 'bundles'], {
    cwd: join(root, 'tests'),
    stdio: 'inherit',
  });
  return join(root, 'tests', 'fixtures');
}

function database(): string {
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-catalog-'));
  return join(dir, 'catalog.db');
}

function repoRoot(): string {
  let dir = resolve(dirname(fileURLToPath(import.meta.url)));
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(dir, 'relay/go.mod'))) return dir;
    dir = dirname(dir);
  }
  throw new Error('repo root not found');
}
