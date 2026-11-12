import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { PageProps } from '@webjsdev/core';

import { EventStore } from 'applesauce-core';
import { finalizeEvent, getPublicKey } from 'applesauce-core/helpers';
import { npubEncode } from '../../lib/utils/npub.ts';
import { appOfCoordinate, invoiceSats, notePreview } from '../../modules/apps/activity.ts';
import { activitySeed } from '../../modules/apps/queries/activity.server.ts';
import { feedEntries, feedItems, type ShownApp } from '../../modules/apps/utils/activity-feed.ts';
import { allStacks, allCommunityStacks, communityStacks, stackPage, stacksOf } from '../../modules/apps/queries/stacks.server.ts';
import type { NostrEvent } from '../../modules/catalog/event.server.ts';
import { relayDir } from './relay-db.ts';

const DEV = 'ab'.repeat(32);
const FAN = 'cd'.repeat(32);
const CATALOG = 'ef'.repeat(32);

function event(kind: number, id: string, tags: string[][], createdAt: number, pubkey = DEV, content = ''): NostrEvent {
  return { id: id.repeat(64 / id.length), pubkey, created_at: createdAt, kind, tags, content, sig: '0'.repeat(128) };
}

/** An app the catalog shows: its listing, a main release, and the asset. */
function app(appId: string, name: string, n: string): NostrEvent[] {
  return [
    event(32267, `a${n}`, [['d', appId], ['name', name]], 1),
    event(30063, `b${n}`, [['i', appId], ['c', 'main'], ['e', `c${n}`.repeat(32)]], 2),
    event(3063, `c${n}`, [['i', appId], ['version_code', '1']], 2),
  ];
}

test('an invoice amount reads as whole sats', () => {
  assert.equal(invoiceSats('lnbc2500u1pvjluezpp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqypqdq'), 250_000);
  assert.equal(invoiceSats('lnbc1500n1pxyz'), 150);
  assert.equal(invoiceSats('lnbc20m1pxyz'), 2_000_000);
  assert.equal(invoiceSats('lnbc1pxyz'), 0);
  assert.equal(invoiceSats('not an invoice'), 0);
});

test('app id from a coordinate, and a note on one line with entities cut short', () => {
  assert.equal(appOfCoordinate(`32267:${DEV}:com.example.app`), 'com.example.app');
  assert.equal(appOfCoordinate(`30023:${DEV}:post`), '');
  assert.equal(appOfCoordinate('garbage'), '');
  const npub = `npub1${'q'.repeat(58)}`;
  assert.equal(notePreview(`hello\n\n  nostr:${npub}   there`), `hello ${npub.slice(0, 9)}…${npub.slice(-4)} there`);
  assert.ok(notePreview('x'.repeat(500)).length <= 280);
  const pubkey = 'ab'.repeat(32);
  assert.equal(notePreview(`hi nostr:${npubEncode(pubkey)}!`, { [pubkey]: 'Alice' }), 'hi Alice!');
});

const ALICE = Uint8Array.from({ length: 32 }, (_, i) => i + 1);
const BOB = Uint8Array.from({ length: 32 }, (_, i) => 100 + i);
/** The BOLT 11 spec's example invoice: 2500 u = 250,000 sats. */
const INVOICE = 'lnbc2500u1pvjluezpp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqypqdq5xysxxatsyp3k7enxv4jsxqzpuaztrnwngzn3kdzw5hydlzf03qdgm2hdq27cqv3agm2awhz5se903vruatfhq77w3ls4evs3ch9zw97j25emudupq63nyw24cg27h2rspfj9srp';

function getPublicKeyOf(key: Uint8Array): string {
  return getPublicKey(key);
}

function signedBy(key: Uint8Array, kind: number, tags: string[][], content: string, createdAt: number) {
  return finalizeEvent({ kind, tags, content, created_at: createdAt }, key);
}

function noted(key: Uint8Array, coordinate: string, text: string, createdAt: number) {
  const [kind, owner, id] = coordinate.split(':') as [string, string, string];
  return signedBy(key, 1111, [['A', coordinate], ['K', kind], ['P', owner], ['a', coordinate], ['k', kind], ['p', owner], ['i', id]], text, createdAt);
}

function receipt(coordinate: string, note: string, createdAt: number, { receiptA = true, invoice = INVOICE } = {}) {
  const request = finalizeEvent({ kind: 9734, created_at: createdAt - 1, content: note, tags: [['p', 'aa'.repeat(32)], ['a', coordinate], ['relays', 'wss://relay.zapstore.dev'], ['amount', '250000000']] }, BOB);
  return signedBy(ALICE, 9735, [['p', 'aa'.repeat(32)], ...(receiptA ? [['a', coordinate]] : []), ['bolt11', invoice], ['description', JSON.stringify(request)]], '', createdAt);
}

test('the feed merges comments and zaps newest first and leaves out apps the catalog does not show', () => {
  const one = `32267:${DEV}:com.example.one`;
  const gone = `32267:${DEV}:com.example.gone`;
  const store = new EventStore();
  for (const event of [
    noted(BOB, one, 'Works well', 100),
    noted(BOB, gone, 'On an app we do not list', 200),
    noted(BOB, one, '   ', 210),
    noted(BOB, `30267:${DEV}:a-stack`, 'On a stack, not an app', 220),
    receipt(one, 'Thanks!', 150),
    receipt(one, '', 160, { receiptA: false }),
    receipt(one, 'pays nothing', 170, { invoice: 'lnbc1pxyz' }),
  ]) store.add(event);

  const shown = new Map<string, ShownApp | null>([['com.example.one', { name: 'One', icon: '' }], ['com.example.gone', null]]);
  const entries = feedEntries(store);
  assert.equal(entries.length, 4);
  const items = feedItems(store, entries, shown, []);
  assert.deepEqual(items.map((item) => [item.app.ident, item.app.name, item.sats, item.text, item.createdAt]), [
    ['com.example.one', 'One', 250_000, '', 160],
    ['com.example.one', 'One', 250_000, 'Thanks!', 150],
    ['com.example.one', 'One', 0, 'Works well', 100],
  ]);
  assert.equal(items[0]!.who.npub, npubEncode(getPublicKeyOf(BOB)));
  assert.equal(items[0]!.who.name.startsWith('npub1'), true);
});

test('an app the catalog has not been asked about yet is left out until it is known', () => {
  const store = new EventStore();
  store.add(noted(BOB, `32267:${DEV}:com.example.one`, 'hi', 1));
  assert.deepEqual(feedItems(store, feedEntries(store), new Map(), []), []);
});

test('the feed shows as many entries as it is asked for, newest first, and the candidates are capped', () => {
  const one = `32267:${DEV}:com.example.one`;
  const store = new EventStore();
  for (let i = 1; i <= 30; i++) store.add(noted(BOB, one, `note ${i}`, i));
  const shown = new Map<string, ShownApp | null>([['com.example.one', { name: 'One', icon: '' }]]);
  assert.equal(feedEntries(store).length, 30);
  assert.equal(feedEntries(store, 10).length, 10);
  assert.deepEqual(feedItems(store, feedEntries(store), shown, [], 3).map((item) => item.text), ['note 30', 'note 29', 'note 28']);
  assert.equal(feedItems(store, feedEntries(store), shown, []).length, 20);
  assert.equal(feedItems(store, feedEntries(store), shown, [], 40).length, 30);
});

test('a stack its curator changed joins the comments by time', () => {
  const one = `32267:${DEV}:com.example.one`;
  const store = new EventStore();
  store.add(noted(BOB, one, 'old', 100));
  const stack = { id: 's', createdAt: 150, app: { ident: 'com.example.one', name: 'One', icon: '' }, who: { name: 'Fan', picture: '', npub: 'npub1x' }, text: '', sats: 0, stack: { name: 'New', href: '/stacks/x/new', apps: [], count: 1 } };
  const items = feedItems(store, feedEntries(store), new Map([['com.example.one', { name: 'One', icon: '' }]]), [stack]);
  assert.deepEqual(items.map((item) => item.stack?.name ?? item.text), ['New', 'old']);
});

test('a feed for one stack keeps comments and zaps on that stack', () => {
  const stack = `30267:${DEV}:tools`;
  const app = `32267:${DEV}:com.example.one`;
  const store = new EventStore();
  store.add(noted(BOB, stack, 'On the stack', 100));
  store.add(noted(BOB, app, 'On an app', 120));
  store.add(receipt(stack, 'Thanks!', 150));
  store.add(receipt(app, 'Elsewhere', 160));
  const items = feedItems(store, feedEntries(store, undefined, '', stack), new Map(), []);
  assert.deepEqual(items.map((item) => [item.app.ident, item.sats, item.text]), [
    ['', 250_000, 'Thanks!'],
    ['', 0, 'On the stack'],
  ]);
});

test('a feed for one key keeps that key’s comments and zaps', () => {
  const one = `32267:${DEV}:com.example.one`;
  const store = new EventStore();
  store.add(noted(BOB, one, 'Works well', 100));
  store.add(noted(ALICE, one, 'Not theirs', 120));
  store.add(receipt(one, 'Thanks!', 150));
  const shown = new Map<string, ShownApp | null>([['com.example.one', { name: 'One', icon: '' }]]);
  const items = feedItems(store, feedEntries(store, undefined, getPublicKeyOf(BOB)), shown, []);
  assert.deepEqual(items.map((item) => [item.sats, item.text]), [
    [250_000, 'Thanks!'],
    [0, 'Works well'],
  ]);
});

test('a stack its curator changed is an entry of its own, one per curator, and a stack of unlisted apps is not', async () => {
  const one = `32267:${DEV}:com.example.one`;
  const dir = relayDir([
    ...app('com.example.one', 'One', '1'),
    event(1111, 'd1', [['A', one], ['K', '32267']], 100, FAN, 'Works well'),
    event(30267, 's1', [['d', 'old'], ['name', 'Old'], ['a', one]], 150, FAN),
    event(30267, 's2', [['d', 'new'], ['name', 'New'], ['a', one]], 300, FAN),
    event(30267, 's3', [['d', 'other'], ['name', 'Other'], ['a', `32267:${DEV}:com.example.gone`]], 400, CATALOG),
  ]);
  process.env.DATA_DIR = dir;
  const { stacks: items } = await activitySeed();
  assert.deepEqual(items.map((item) => [item.stack?.name ?? '', item.createdAt]), [['New', 300]]);
  assert.equal(items[0]!.stack?.href.startsWith('/stacks/npub1'), true);
});

test('stacks keep only the apps the catalog shows, and a stack with none is dropped', async () => {
  const one = `32267:${DEV}:com.example.one`;
  const gone = `32267:${DEV}:com.example.gone`;
  const dir = relayDir([
    ...app('com.example.one', 'One', '1'),
    ...app('com.example.two', 'Two', '2'),
    event(30267, 's1', [['d', 'tools'], ['name', 'Tools'], ['description', 'Handy'], ['a', gone], ['a', one], ['a', `32267:${DEV}:com.example.two`]], 50, CATALOG),
    event(30267, 's2', [['d', 'empty'], ['name', 'Empty'], ['a', gone]], 60, CATALOG),
    event(30267, 's3', [['d', 'mine'], ['name', 'Mine'], ['a', one]], 70, FAN),
  ]);
  process.env.DATA_DIR = dir;
  const previousCatalog = process.env.CATALOG_PUBKEY;
  const previousStack = process.env.CATALOG_STACK_PUBKEY;
  // Main stacks are the catalog key's, so this fixture signs them with that key.
  process.env.CATALOG_PUBKEY = CATALOG;
  delete process.env.CATALOG_STACK_PUBKEY;
  try {
    const community = await communityStacks();
    assert.deepEqual(community.map((stack) => [stack.name, stack.count, stack.apps.map((a) => a.ident)]), [['Tools', 2, ['com.example.one', 'com.example.two']]]);

    const all = await allStacks('');
    assert.deepEqual(all.stacks.map((stack) => stack.name), ['Mine']);
    assert.deepEqual((await allCommunityStacks()).map((stack) => stack.name), ['Tools']);
    assert.equal(all.first, true);
    assert.equal(all.next, '');

    const holders = await stacksOf([`32267:${DEV}:com.example.one`]);
    assert.deepEqual(holders.map((stack) => stack.name), ['Mine', 'Tools']);
    assert.deepEqual(await stacksOf([`32267:${DEV}:com.example.nobody`]), []);

    const page = await stackPage(CATALOG, 'tools');
    assert.deepEqual(page?.apps.map((a) => a.ident), ['com.example.one', 'com.example.two']);
    assert.equal(await stackPage(CATALOG, 'nothing'), null);
  } finally {
    if (previousCatalog === undefined) delete process.env.CATALOG_PUBKEY;
    else process.env.CATALOG_PUBKEY = previousCatalog;
    if (previousStack === undefined) delete process.env.CATALOG_STACK_PUBKEY;
    else process.env.CATALOG_STACK_PUBKEY = previousStack;
  }
});

test('stacks re-signed by CATALOG_STACK_PUBKEY lead, and the listing key’s copies stay out of the other list', async () => {
  const one = `32267:${DEV}:com.example.one`;
  const next = '12'.repeat(32);
  const dir = relayDir([
    ...app('com.example.one', 'One', '1'),
    event(30267, 's1', [['d', 'tools'], ['name', 'Old tools'], ['a', one]], 50, CATALOG),
    event(30267, 's2', [['d', 'tools'], ['name', 'New tools'], ['a', one]], 80, next),
    event(30267, 's3', [['d', 'signers'], ['name', 'Signers'], ['a', one]], 90, next),
    event(30267, 's4', [['d', 'mine'], ['name', 'Mine'], ['a', one]], 70, FAN),
  ]);
  process.env.DATA_DIR = dir;
  const previousCatalog = process.env.CATALOG_PUBKEY;
  const previousStack = process.env.CATALOG_STACK_PUBKEY;
  process.env.CATALOG_PUBKEY = CATALOG;
  process.env.CATALOG_STACK_PUBKEY = next;
  try {
    assert.deepEqual((await allCommunityStacks()).map((stack) => stack.name), ['Signers', 'New tools']);
    assert.deepEqual((await allStacks('')).stacks.map((stack) => stack.name), ['Mine']);
  } finally {
    if (previousCatalog === undefined) delete process.env.CATALOG_PUBKEY;
    else process.env.CATALOG_PUBKEY = previousCatalog;
    if (previousStack === undefined) delete process.env.CATALOG_STACK_PUBKEY;
    else process.env.CATALOG_STACK_PUBKEY = previousStack;
  }
});

test('a stack page shows fifteen apps a page, with Newer and Older, and activity on the stack', async () => {
  const ids = Array.from({ length: 16 }, (_, i) => `com.example.app${i.toString(16)}`);
  const dir = relayDir([
    ...ids.flatMap((id, i) => app(id, `App ${i.toString(16)}`, i.toString(16))),
    event(30267, 'sm', [['d', 'many'], ['name', 'Many'], ['description', 'Handy'], ...ids.map((id) => ['a', `32267:${DEV}:${id}`])], 50, CATALOG),
  ]);
  process.env.DATA_DIR = dir;
  const previousCatalog = process.env.CATALOG_PUBKEY;
  const previousStack = process.env.CATALOG_STACK_PUBKEY;
  process.env.CATALOG_PUBKEY = CATALOG;
  delete process.env.CATALOG_STACK_PUBKEY;
  try {
    const { renderToString } = await import('@webjsdev/core');
    const { default: StackRoute } = await import('../../app/stacks/[key]/[id]/page.ts');
    const params = { key: npubEncode(CATALOG), id: 'many' };
    const htmlOf = async (p?: string) => {
      const props = { params, searchParams: p ? { p } : {}, url: 'http://test/stacks' } as PageProps<'/stacks/[key]/[id]'>;
      return renderToString(await StackRoute(props), { ssr: true });
    };
    const first = await htmlOf();
    const second = await htmlOf('2');
    const rows = (html: string) => [...html.matchAll(/href="\/apps\/com\.example\.app[0-9a-f]"/g)].length;
    assert.equal(rows(first), 15);
    assert.equal(rows(second), 1);
    assert.match(first, /href="\/apps\/com\.example\.app0"/);
    assert.doesNotMatch(first, /href="\/apps\/com\.example\.appf"/);
    assert.match(second, /href="\/apps\/com\.example\.appf"/);
    assert.match(first, /Older/);
    assert.match(first, /\?p=2/);
    assert.doesNotMatch(first, /rel="prev"/);
    assert.match(second, /rel="prev"/);
    assert.match(second, /Newer/);
    assert.doesNotMatch(second, /rel="next"/);
    for (const html of [first, second]) {
      assert.match(html, /<activity-feed\b/);
      assert.match(html, new RegExp(`address="30267:${CATALOG}:many"`));
      assert.match(html, new RegExp(`catalog="${CATALOG}"`));
    }
  } finally {
    if (previousCatalog === undefined) delete process.env.CATALOG_PUBKEY;
    else process.env.CATALOG_PUBKEY = previousCatalog;
    if (previousStack === undefined) delete process.env.CATALOG_STACK_PUBKEY;
    else process.env.CATALOG_STACK_PUBKEY = previousStack;
  }
});
