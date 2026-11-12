import assert from 'node:assert/strict';
import { test } from 'node:test';

import { finalizeEvent, randomSecret } from '../../lib/utils/nostr/event.ts';
import { checkArgs, cleanArgs, commandFrom, commandTags, commandTemplate } from '../../modules/admin/utils/command.ts';

const relay = '1'.repeat(64);
const key = 'a'.repeat(64);

test('tags follow the schema order and drop empty values', () => {
  assert.deepEqual(commandTags(relay, 'ban', { reason: 'spam', id: key, kind: 'nostr' }), [
    ['u', 'relay.sock'], ['relay', relay], ['op', 'ban'], ['kind', 'nostr'], ['id', key], ['reason', 'spam'],
  ]);
  assert.deepEqual(commandTags(relay, 'seal', cleanArgs({ filter: ' ', note: ' weekly ' })), [
    ['u', 'relay.sock'], ['relay', relay], ['op', 'seal'], ['note', 'weekly'],
  ]);
});

test('arguments are checked per op', () => {
  assert.equal(checkArgs('ban', { kind: 'nostr', id: key, reason: 'spam' }), '');
  assert.equal(checkArgs('ban', { kind: 'forge', id: 'github.com/someone', reason: 'spam' }), '');
  assert.match(checkArgs('ban', { kind: 'nostr', id: 'npub1xyz', reason: 'spam' }), /hex public key/);
  assert.match(checkArgs('ban', { kind: 'nostr', id: key }), /reason is required/);
  assert.match(checkArgs('ban', { kind: 'nostr', id: key, reason: ' ' }), /reason/);
  assert.match(checkArgs('ban', { kind: 'user', id: key, reason: 'x' }), /kind/);
  assert.match(checkArgs('allow', { id: key, reason: 'x' }), /does not take reason/);
  assert.match(checkArgs('seal', { from: '3', filter: 'com.a' }), /filter empty/);
  assert.match(checkArgs('delete-bundle', { from: '01', to: '2' }), /snapshot number/);
  assert.match(checkArgs('enrich', { app: 'com.a/../b' }), /app id/);
  assert.equal(checkArgs('delete-app', { app: 'com.example.app' }), '');
  assert.match(checkArgs('delete-app', {}), /app is required/);
  assert.match(checkArgs('delete-app', { app: 'com.a/../b' }), /app id/);
  assert.match(checkArgs('delete-app', { app: 'com.a', id: key }), /does not take id/);
  assert.match(checkArgs('cancel', { job: '-1' }), /job/);
  assert.match(checkArgs('unban-hash', { hash: 'A'.repeat(64) }), /hash/);
});

test('a signed command reads back, and any change to its tags is refused', () => {
  const secret = randomSecret();
  const event = finalizeEvent(commandTemplate(relay, 'unban', { kind: 'nostr', id: key }), secret);
  assert.deepEqual(commandFrom(relay, event), { op: 'unban', args: { kind: 'nostr', id: key } });

  assert.equal(commandFrom('2'.repeat(64), event), null, 'other relay');
  assert.equal(commandFrom(relay, { ...event, content: 'x' }), null, 'content');
  assert.equal(commandFrom(relay, { ...event, kind: 1 }), null, 'kind');
  assert.equal(commandFrom(relay, { ...event, tags: [...event.tags, ['note', 'x']] }), null, 'extra tag');
  assert.equal(commandFrom(relay, { ...event, tags: [event.tags[1]!, event.tags[0]!, ...event.tags.slice(2)] }), null, 'order');
  assert.equal(commandFrom(relay, { ...event, tags: [['u', 'https://zapstore.dev/dashboard/api/session'], ...event.tags.slice(1)] }), null, 'sign-in url');
});
