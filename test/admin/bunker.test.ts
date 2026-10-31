import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseBunkerURL } from '../../lib/utils/nostr/nip46.ts';

const key = 'ab'.repeat(32);

test('a hotbox bunker link may use a loopback ws relay', () => {
  const got = parseBunkerURL(`bunker://${key}?relay=${encodeURIComponent('ws://127.0.0.1:52357/token')}&secret=once`);
  assert.deepEqual(got, { remote: key, relays: ['ws://127.0.0.1:52357/token'], secret: 'once' });
});

test('a bunker link without a ws relay is refused', () => {
  assert.equal(parseBunkerURL(`bunker://${key}?relay=https://127.0.0.1&secret=once`), null);
  assert.equal(parseBunkerURL('not a link'), null);
});
