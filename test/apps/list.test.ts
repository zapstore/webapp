import assert from 'node:assert/strict';
import { test } from 'node:test';

import { listApps } from '../../modules/apps/queries/list-apps.server.ts';
import type { NostrEvent } from '../../modules/catalog/event.server.ts';
import { relayDir } from '../catalog/relay-db.ts';

const DEV = 'ab'.repeat(32);

function event(kind: number, id: string, tags: string[][], createdAt: number): NostrEvent {
  return { id: id.repeat(64 / id.length), pubkey: DEV, created_at: createdAt, kind, tags, content: '', sig: '0'.repeat(128) };
}

/** `count` apps the catalog shows; app 0 is the newest. */
function apps(count: number): NostrEvent[] {
  return Array.from({ length: count }, (_, n) => {
    const hex = n.toString(16).padStart(3, '0');
    const appId = `com.example.app${n}`;
    return [
      event(32267, `a${hex}`, [['d', appId], ['name', `App ${n}`]], 1000 - n),
      event(30063, `b${hex}`, [['i', appId], ['c', 'main'], ['e', `c${hex}`.repeat(16)]], 5),
      event(3063, `c${hex}`, [['i', appId], ['version', '1.0'], ['version_code', '1']], 5),
    ];
  }).flat();
}

const names = (page: { apps: { name: string }[] }) => page.apps.map((app) => app.name);

test('latest releases come sixteen at a time, forward and back', async () => {
  process.env.DATA_DIR = relayDir(apps(40));

  const one = await listApps('', '');
  assert.equal(one.apps.length, 16);
  assert.equal(one.first, true);
  assert.equal(one.prev, '');
  assert.deepEqual([names(one)[0], names(one)[15]], ['App 0', 'App 15']);

  const two = await listApps('', one.next);
  assert.deepEqual([names(two)[0], names(two)[15]], ['App 16', 'App 31']);
  assert.equal(two.first, false);

  const three = await listApps('', two.next);
  assert.equal(three.apps.length, 8);
  assert.equal(three.next, '');

  // Previous from page three is page two, and from page two it is page one, as a first page.
  const backTwo = await listApps('', '', three.prev);
  assert.deepEqual(names(backTwo), names(two));
  assert.equal(backTwo.first, false);
  assert.equal(backTwo.next, two.next);

  const backOne = await listApps('', '', backTwo.prev);
  assert.deepEqual(names(backOne), names(one));
  assert.equal(backOne.first, true);
  assert.equal(backOne.prev, '');
  assert.equal(backOne.next, one.next);
});

test('a release list carries each release version and date, and a caller can ask for a longer page', async () => {
  process.env.DATA_DIR = relayDir(apps(40));

  const page = await listApps('', '', '', 30);
  assert.equal(page.apps.length, 30);
  assert.ok(page.apps.every((app) => app.releasedAt !== undefined));
  // A tag list is not a release list.
  assert.equal((await listApps('nostr', '')).apps.some((app) => app.version), false);
});
