import assert from 'node:assert/strict';
import { test } from 'node:test';

import { catalogPubkey, catalogStackPubkey, catalogStackPubkeys } from '../../modules/apps/catalog.server.ts';

test('catalogPubkey requires 64 hex characters', () => {
  assert.throws(() => catalogPubkey({}), /CATALOG_PUBKEY is required/);
  assert.throws(() => catalogPubkey({ CATALOG_PUBKEY: '' }), /CATALOG_PUBKEY is required/);
  assert.throws(() => catalogPubkey({ CATALOG_PUBKEY: 'zz' + 'a'.repeat(62) }), /CATALOG_PUBKEY is required/);
  assert.equal(catalogPubkey({ CATALOG_PUBKEY: 'AB'.repeat(32) }), 'ab'.repeat(32));
  assert.equal(catalogPubkey({ CATALOG_PUBKEY: `  ${'CD'.repeat(32)}  ` }), 'cd'.repeat(32));
});

test('main stacks use the catalog key, or CATALOG_STACK_PUBKEY when that key has already re-signed them', () => {
  const catalog = { CATALOG_PUBKEY: 'AB'.repeat(32) };
  assert.equal(catalogStackPubkey(catalog), 'ab'.repeat(32));
  assert.deepEqual(catalogStackPubkeys(catalog), ['ab'.repeat(32)]);
  const next = { ...catalog, CATALOG_STACK_PUBKEY: `  ${'CD'.repeat(32)}  ` };
  assert.equal(catalogStackPubkey(next), 'cd'.repeat(32));
  assert.deepEqual(catalogStackPubkeys(next), ['cd'.repeat(32), 'ab'.repeat(32)]);
  assert.throws(() => catalogStackPubkey({}), /CATALOG_PUBKEY is required/);
  assert.throws(() => catalogStackPubkey({ ...catalog, CATALOG_STACK_PUBKEY: 'zz' }), /CATALOG_STACK_PUBKEY must be 64 hex characters/);
});
