import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bech32Decode, npubEncode } from '../../lib/utils/npub.ts';

test('an npub is the bech32 of its key and reads back', () => {
  const key = 'ab12'.repeat(16);
  const npub = npubEncode(key);
  assert.equal(npub.length, 63);
  assert.equal(Buffer.from(bech32Decode(npub)!.data).toString('hex'), key);
});
