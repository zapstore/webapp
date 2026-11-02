import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appCoordinates, certificateHash, proofOwner, zapstorePubkey } from '../../modules/apps/coordinates.ts';

const owner = 'a'.repeat(64);
const delegate = 'b'.repeat(64);
const signer = 'd'.repeat(64);
const catalog = '1'.repeat(64);

test('catalog, listing signer, and the pre-rotation Zapstore key', () => {
  assert.deepEqual(appCoordinates(catalog, 'com.example.app', signer), [
    `32267:${catalog}:com.example.app`,
    `32267:${signer}:com.example.app`,
    `32267:${zapstorePubkey}:com.example.app`,
  ]);
  assert.deepEqual(appCoordinates(zapstorePubkey, 'com.example.app', zapstorePubkey), [
    `32267:${zapstorePubkey}:com.example.app`,
  ]);
  assert.deepEqual(appCoordinates(catalog, 'com.example.app', catalog), [
    `32267:${catalog}:com.example.app`,
    `32267:${zapstorePubkey}:com.example.app`,
  ]);
  assert.deepEqual(appCoordinates(catalog, 'com.example.app', 'not-a-key'), [
    `32267:${catalog}:com.example.app`,
    `32267:${zapstorePubkey}:com.example.app`,
  ]);
});

test('the active C1 owner has a coordinate too, after the signer and before the pre-rotation key', () => {
  assert.deepEqual(appCoordinates(catalog, 'com.example.app', signer, owner), [
    `32267:${catalog}:com.example.app`,
    `32267:${signer}:com.example.app`,
    `32267:${owner}:com.example.app`,
    `32267:${zapstorePubkey}:com.example.app`,
  ]);
  assert.deepEqual(appCoordinates(catalog, 'com.example.app', signer, signer), appCoordinates(catalog, 'com.example.app', signer));
});

test('the zap recipient is the proof pubkey, not its delegate', () => {
  const older = { id: '1'.repeat(64), pubkey: 'c'.repeat(64), createdAt: 10, tags: [['expiry', '100'], ['delegation', 'e'.repeat(64)]] };
  const revoked = { id: '2'.repeat(64), pubkey: owner, createdAt: 40, tags: [['expiry', '100'], ['revoked', 'gone'], ['delegation', delegate]] };
  const current = { id: '4'.repeat(64), pubkey: owner, createdAt: 30, tags: [['expiry', '100'], ['delegation', delegate]] };
  const tied = { id: '3'.repeat(64), pubkey: 'f'.repeat(64), createdAt: 30, tags: [['expiry', '100']] };
  assert.equal(proofOwner([older, revoked, current, tied], 50), tied.pubkey);
  assert.equal(proofOwner([current], 50), owner);
  assert.equal(proofOwner([{ id: '5'.repeat(64), pubkey: owner, createdAt: 30, tags: [['expiry', '100']] }], 50), owner);
  assert.equal(proofOwner([current], 100), '');
});

test('the indexer certificate wins, otherwise the earliest asset', () => {
  const indexer = { id: 'b', pubkey: catalog, cert: '1'.repeat(64), date: 20 };
  const earlier = { id: 'a', pubkey: signer, cert: '2'.repeat(64), date: 5 };
  const later = { id: 'c', pubkey: signer, cert: '3'.repeat(64), date: 30 };
  assert.equal(certificateHash(catalog, [later, indexer, earlier]), '1'.repeat(64));
  assert.equal(certificateHash(catalog, [later, earlier]), '2'.repeat(64));
});
