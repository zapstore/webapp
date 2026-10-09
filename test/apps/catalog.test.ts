import assert from 'node:assert/strict';
import { test } from 'node:test';

import { catalogPubkey } from '../../modules/apps/catalog.server.ts';

test('catalogPubkey requires 64 hex characters', () => {
  assert.throws(() => catalogPubkey({}), /CATALOG_PUBKEY is required/);
  assert.throws(() => catalogPubkey({ CATALOG_PUBKEY: '' }), /CATALOG_PUBKEY is required/);
  assert.throws(() => catalogPubkey({ CATALOG_PUBKEY: 'zz' + 'a'.repeat(62) }), /CATALOG_PUBKEY is required/);
  assert.equal(catalogPubkey({ CATALOG_PUBKEY: 'AB'.repeat(32) }), 'ab'.repeat(32));
  assert.equal(catalogPubkey({ CATALOG_PUBKEY: `  ${'CD'.repeat(32)}  ` }), 'cd'.repeat(32));
});
