import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readRelays } from '../../modules/catalog/social.server.ts';
import type { NostrEvent } from '../../modules/catalog/event.server.ts';

test('outbox read relays keep unmarked and read markers, and drop write', () => {
  const event: NostrEvent = {
    id: 'ab'.repeat(32),
    pubkey: 'cd'.repeat(32),
    created_at: 1,
    kind: 10002,
    tags: [
      ['r', 'wss://relay.zapstore.dev/'],
      ['r', 'wss://relay.damus.io', 'read'],
      ['r', 'wss://relay.example', 'write'],
    ],
    content: '',
    sig: 'ef'.repeat(64),
  };
  assert.deepEqual(readRelays([event]), ['wss://relay.zapstore.dev', 'wss://relay.damus.io']);
});
