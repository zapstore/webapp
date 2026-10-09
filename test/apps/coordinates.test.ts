import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appCoordinates, certificateHash, rankedZapApps, referencePubkey } from '../../modules/apps/coordinates.ts';

const owner = 'a'.repeat(64);
const delegate = 'b'.repeat(64);
const signer = 'd'.repeat(64);
const catalog = '1'.repeat(64);

test('at most the catalog key, the latest signer, and the delegate or owner', () => {
  assert.deepEqual(appCoordinates(catalog, 'com.example.app', [signer, delegate, signer, catalog]), [
    `32267:${catalog}:com.example.app`,
    `32267:${signer}:com.example.app`,
    `32267:${delegate}:com.example.app`,
  ]);
  assert.deepEqual(appCoordinates(catalog, 'com.example.app', [catalog, 'not-a-key']), [
    `32267:${catalog}:com.example.app`,
  ]);
});

test('the proof key is the delegate, or the owner when there is no delegate', () => {
  const older = { id: '1'.repeat(64), pubkey: 'c'.repeat(64), createdAt: 10, tags: [['expiry', '100'], ['delegation', 'e'.repeat(64)]] };
  const revoked = { id: '2'.repeat(64), pubkey: owner, createdAt: 40, tags: [['expiry', '100'], ['revoked', 'gone'], ['delegation', delegate]] };
  const current = { id: '4'.repeat(64), pubkey: owner, createdAt: 30, tags: [['expiry', '100'], ['delegation', delegate]] };
  const tied = { id: '3'.repeat(64), pubkey: 'f'.repeat(64), createdAt: 30, tags: [['expiry', '100']] };
  assert.equal(referencePubkey([older, revoked, current, tied], 50), tied.pubkey);
  assert.equal(referencePubkey([current], 50), delegate);
  assert.equal(referencePubkey([{ id: '5'.repeat(64), pubkey: owner, createdAt: 30, tags: [['expiry', '100']] }], 50), owner);
  assert.equal(referencePubkey([current], 100), '');
});

test('the indexer certificate wins, otherwise the earliest asset', () => {
  const indexer = { id: 'b', pubkey: catalog, cert: '1'.repeat(64), date: 20 };
  const earlier = { id: 'a', pubkey: signer, cert: '2'.repeat(64), date: 5 };
  const later = { id: 'c', pubkey: signer, cert: '3'.repeat(64), date: 30 };
  assert.equal(certificateHash(catalog, [later, indexer, earlier]), '1'.repeat(64));
  assert.equal(certificateHash(catalog, [later, earlier]), '2'.repeat(64));
});

test('zap ranks merge both coordinates for one app', () => {
  const catalogAddress = `32267:${catalog}:com.example.app`;
  const signerAddress = `32267:${signer}:com.example.app`;
  assert.deepEqual(rankedZapApps([
    { address: signerAddress, n: 4 },
    { address: `32267:${catalog}:com.other.app`, n: 9 },
    { address: catalogAddress, n: 6 },
  ]), ['com.example.app', 'com.other.app']);
});
