import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.SEARCH_RATE_LIMIT = '2';
const { searchAllowed } = await import('../../modules/apps/search-limit.server.ts');

test('searches past SEARCH_RATE_LIMIT per minute from one IP are refused, and another visitor has its own budget', async () => {
  const from = (ip: string) => searchAllowed(new Request('http://zapstore.test/apps?q=maps', { headers: { 'x-forwarded-for': ip } }));

  assert.equal(await from('203.0.113.1'), true);
  assert.equal(await from('203.0.113.1'), true);
  assert.equal(await from('203.0.113.1'), false);
  assert.equal(await from('203.0.113.2'), true);
});

test('with no request there is nobody to count', async () => {
  assert.equal(await searchAllowed(undefined), true);
});
