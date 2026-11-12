import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { createRequestHandler } from '@webjsdev/server';

const appDir = fileURLToPath(new URL('../..', import.meta.url));
const statement = readFileSync(new URL('../../public/.well-known/assetlinks.json', import.meta.url));
const nostr = readFileSync(new URL('../../public/.well-known/nostr.json', import.meta.url));

process.env.CATALOG_PUBKEY ??= 'ab'.repeat(32);

test('assetlinks.json is served at the path Android verifies', async () => {
  const app = await createRequestHandler({ appDir, dev: true });
  const res = await app.handle(new Request('https://zapstore.dev/.well-known/assetlinks.json'));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('location'), null);
  assert.equal(res.headers.get('content-type'), 'application/json');
  assert.deepEqual(JSON.parse(await res.text()), JSON.parse(statement.toString()));
});

test('nostr.json is the NIP-05 names file', async () => {
  const app = await createRequestHandler({ appDir, dev: true });
  const res = await app.handle(new Request('https://zapstore.dev/.well-known/nostr.json?name=fran'));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/json');
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.deepEqual(JSON.parse(await res.text()), JSON.parse(nostr.toString()));
});

test('a different well-known path is not the statement', async () => {
  const app = await createRequestHandler({ appDir, dev: true });
  const res = await app.handle(new Request('https://zapstore.dev/.well-known/other.json'));
  assert.notEqual(res.status, 200);
});
