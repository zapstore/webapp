import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { schnorr } from '@noble/curves/secp256k1.js';
import { bytesToHex, hexToBytes } from '@noble/curves/utils.js';

import { bundleEpoch, catchUp, followCatalog } from '../../modules/catalog/follow.server.ts';
import { listing } from '../../modules/catalog/read.server.ts';

const pubkey = bytesToHex(schnorr.getPublicKey(hexToBytes(`${'00'.repeat(31)}01`)));

test('bundle epoch ignores a partial and uses the highest to', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-bundles-'));
  writeFileSync(join(dir, '0-1.tar.zst.partial'), 'nope');
  writeFileSync(join(dir, 'bundle-0-1.tar.zst'), 'nope');
  writeFileSync(join(dir, '1.tar.zst'), 'nope');
  writeFileSync(join(dir, '0-1.tar.zst'), 'x');
  writeFileSync(join(dir, '4-9.tar.zst'), 'x');
  assert.equal(bundleEpoch(dir), 9);
  assert.equal(bundleEpoch(join(dir, 'missing')), 0);
});

test('adjacent bundle files import in order', async () => {
  process.env.CATALOG_DB = database();
  process.env.CATALOG_PUBKEY = pubkey;
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-bundles-'));
  copyFileSync(fixture('bundle-0-1.tar.zst'), join(dir, '0-1.tar.zst'));
  copyFileSync(fixture('bundle-1-2.tar.zst'), join(dir, '1-2.tar.zst'));
  await catchUp({ bundles: dir });
  assert.equal(listing('com.example.app')!.versionCode, 110);
});

test('several files from the stored epoch use the greatest to', async () => {
  process.env.CATALOG_DB = database();
  process.env.CATALOG_PUBKEY = pubkey;
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-bundles-'));
  copyFileSync(fixture('bundle-0-1.tar.zst'), join(dir, '0-1.tar.zst'));
  copyFileSync(fixture('bundle-0-2.tar.zst'), join(dir, '0-2.tar.zst'));
  await catchUp({ bundles: dir });
  assert.equal(listing('com.example.app')!.versionCode, 110);
});

test('a later bundle with no file at the stored epoch stays unimported', async () => {
  process.env.CATALOG_DB = database();
  process.env.CATALOG_PUBKEY = pubkey;
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-bundles-'));
  writeFileSync(join(dir, '5-6.tar.zst'), 'not a bundle');
  await catchUp({ bundles: dir });
  assert.equal(listing('com.example.app'), null);
});

test('the watcher imports a bundle file when it appears', async () => {
  process.env.CATALOG_DB = database();
  process.env.CATALOG_PUBKEY = pubkey;
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-bundles-'));
  const follow = followCatalog({ bundles: dir });
  try {
    copyFileSync(fixture('bundle-0-1.tar.zst'), join(dir, '0-1.tar.zst'));
    await waitFor(() => listing('com.example.app')?.versionCode === 100);
  } finally {
    follow.close();
  }
});

function database(): string {
  return join(mkdtempSync(join(tmpdir(), 'zapstore-catalog-')), 'catalog.db');
}

function fixture(name: string): string {
  const path = join(repoRoot(), 'tests', 'fixtures', name);
  if (!existsSync(path)) {
    execFileSync('go', ['run', '.', 'bundles'], { cwd: join(repoRoot(), 'tests'), stdio: 'inherit' });
  }
  return path;
}

function repoRoot(): string {
  let dir = resolve(dirname(fileURLToPath(import.meta.url)));
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(dir, 'relay/go.mod'))) return dir;
    dir = dirname(dir);
  }
  throw new Error('repo root not found');
}

async function waitFor(ready: () => boolean): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < 2000) {
    if (ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('timed out waiting for the catalog import');
}
