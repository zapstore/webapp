import assert from 'node:assert/strict';
import { test } from 'node:test';

import { finalizeEvent, getPublicKey, npubEncode } from 'applesauce-core/helpers';
import { inboxRelays, socialView } from '../../modules/apps/utils/social.ts';
import type { NostrEvent } from '../../modules/catalog/event.server.ts';

test('inbox relays keep unmarked and read markers, and drop write and unsafe urls', () => {
  const event: NostrEvent = {
    id: 'ab'.repeat(32),
    pubkey: 'cd'.repeat(32),
    created_at: 1,
    kind: 10002,
    tags: [
      ['r', 'wss://relay.zapstore.dev/'],
      ['r', 'wss://relay.damus.io', 'read'],
      ['r', 'wss://relay.example', 'write'],
      ['r', 'ws://127.0.0.1:7777'],
    ],
    content: '',
    sig: 'ef'.repeat(64),
  };
  assert.deepEqual(inboxRelays([event]), ['wss://relay.zapstore.dev/', 'wss://relay.damus.io/']);
});

const KEY = Uint8Array.from({ length: 32 }, (_, i) => i + 1);
const COORD = `32267:${'aa'.repeat(32)}:com.example.app`;

function signed(kind: number, tags: string[][], content: string, createdAt: number): NostrEvent {
  return finalizeEvent({ kind, tags, content, created_at: createdAt }, KEY);
}

function comment(text: string, createdAt: number, parent?: NostrEvent): NostrEvent {
  const root = [['A', COORD], ['K', '32267'], ['P', 'aa'.repeat(32)]];
  const up = parent
    ? [['e', parent.id], ['k', '1111'], ['p', parent.pubkey]]
    : [['a', COORD], ['k', '32267'], ['p', 'aa'.repeat(32)]];
  return signed(1111, [...root, ...up, ['v', '1.2.0']], text, createdAt);
}

const OTHER = Uint8Array.from({ length: 32 }, (_, i) => 100 + i);
/** The BOLT 11 spec's example invoice: 2500 u = 250,000 sats. */
const INVOICE = 'lnbc2500u1pvjluezpp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqypqdq5xysxxatsyp3k7enxv4jsxqzpuaztrnwngzn3kdzw5hydlzf03qdgm2hdq27cqv3agm2awhz5se903vruatfhq77w3ls4evs3ch9zw97j25emudupq63nyw24cg27h2rspfj9srp';

/** `receiptA: false` is a Lightning server that does not copy the `a` tag onto the receipt. */
function zap(note: string, createdAt: number, { receiptA = true, coord = COORD } = {}): NostrEvent {
  const request = finalizeEvent({
    kind: 9734,
    created_at: createdAt - 1,
    content: note,
    tags: [['p', 'aa'.repeat(32)], ['a', coord], ['relays', 'wss://relay.zapstore.dev'], ['amount', '250000000']],
  }, OTHER);
  return signed(9735, [['p', 'aa'.repeat(32)], ...(receiptA ? [['a', coord]] : []), ['bolt11', INVOICE], ['description', JSON.stringify(request)]], '', createdAt);
}

test('comments thread under their parent, with the name and picture from kind 0', () => {
  const top = comment('first', 10);
  const reply = comment('reply', 20, top);
  const profile = signed(0, [], JSON.stringify({ name: 'alice', display_name: 'Alice', picture: 'https://example.com/a.png' }), 5);
  const view = socialView([reply, profile, top], [COORD]);
  assert.equal(view.comments, 2);
  assert.equal(view.feed.length, 1);
  assert.equal(view.feed[0]?.text, 'first');
  assert.equal(view.feed[0]?.author, 'Alice');
  assert.equal(view.feed[0]?.avatar, 'https://example.com/a.png');
  assert.equal(view.feed[0]?.npub, npubEncode(top.pubkey));
  assert.equal(view.feed[0]?.version, '1.2.0');
  assert.equal(view.feed[0]?.replies[0]?.text, 'reply');
  assert.equal(getPublicKey(KEY), top.pubkey);
});

test('only https pictures become avatars, and ours ask for the icon class', () => {
  const hash = 'ab'.repeat(32);
  const named = (picture: string) => socialView([signed(0, [], JSON.stringify({ name: 'a', picture }), 1), comment('hi', 2)], [COORD]).feed[0]?.avatar;
  assert.equal(named('http://example.com/a.png'), '');
  assert.equal(named('javascript:alert(1)'), '');
  assert.equal(named(`https://cdn.zapstore.dev/${hash}`), `https://cdn.zapstore.dev/${hash}?class=icon`);
});

test('a zap is an entry of its own, with its note when it has one, and the tally adds them up', () => {
  const noted = zap('love it', 30);
  const bare = zap('', 40);
  const top = comment('first', 10);
  const view = socialView([top, noted, bare], [COORD]);
  assert.deepEqual([view.comments, view.zaps, view.sats], [1, 2, 500_000]);
  assert.deepEqual(view.feed.map((entry) => [entry.text, entry.sats]), [['', 250_000], ['love it', 250_000], ['first', 0]]);
});

test('a receipt that names the app only in its zap request still counts, and another app\'s does not', () => {
  const bare = zap('', 30, { receiptA: false });
  const other = zap('', 40, { receiptA: false, coord: `32267:${'bb'.repeat(32)}:com.other.app` });
  const view = socialView([bare, other], [COORD]);
  assert.deepEqual([view.zaps, view.sats], [1, 250_000]);
});

test('an event with a bad signature is dropped, and no events is an empty view', () => {
  // A parsed relay message carries no "already verified" mark, unlike the object finalizeEvent returns.
  const top = comment('forged', 10);
  assert.deepEqual(socialView([JSON.parse(JSON.stringify({ ...top, content: 'edited after signing' }))], [COORD]), { feed: [], comments: 0, zaps: 0, sats: 0, other: [] });
});

test('a receipt without an invoice or zap request is not a zap', () => {
  const receipt = signed(9735, [['a', COORD]], '', 10);
  assert.equal(socialView([receipt], [COORD]).zaps, 0);
});

test('another app\'s comment and its replies stay out of this app\'s view, though the store holds them', () => {
  const other = `32267:${'bb'.repeat(32)}:com.other.app`;
  const root = { A: other };
  const theirs = signed(1111, [['A', other], ['K', '32267'], ['a', other], ['k', '32267']], 'on another app', 10);
  const reply = signed(1111, [['A', other], ['K', '32267'], ['e', theirs.id], ['k', '1111']], 'a reply to it', 20);
  const mine = comment('on this app', 30);
  const view = socialView([theirs, reply, mine], [COORD]);
  assert.equal(root.A, other);
  assert.deepEqual(view.feed.map((entry) => entry.text), ['on this app']);
  assert.equal(view.comments, 1);
});

/** A comment the way a client writes it: root `A`, and the app id in `i`. */
function onCoordinate(coordinate: string, text: string, createdAt: number, ident = 'com.example.app') {
  return signed(1111, [['A', coordinate], ['K', '32267'], ['a', coordinate], ['k', '32267'], ['i', ident]], text, createdAt);
}

test('a comment on another coordinate for this app id is in the other list, and the main list and tally leave it out', () => {
  const elsewhere = `32267:${'bb'.repeat(32)}:com.example.app`;
  const main = onCoordinate(COORD, 'on ours', 10);
  const theirs = onCoordinate(elsewhere, 'on another catalog', 20);
  const view = socialView([main, theirs], [COORD], 'com.example.app');
  assert.deepEqual(view.feed.map((entry) => entry.text), ['on ours']);
  assert.deepEqual(view.other.map((entry) => entry.text), ['on another catalog']);
  assert.equal(view.comments, 1);
});

test('a comment on a known pubkey\'s coordinate is main even without an i tag, and one with another app\'s i is in neither list', () => {
  const old = signed(1111, [['A', COORD], ['K', '32267'], ['a', COORD], ['k', '32267']], 'before i', 10);
  const stray = signed(1111, [['A', `32267:${'bb'.repeat(32)}:com.other.app`], ['K', '32267'], ['i', 'com.other.app']], 'other app', 20);
  const view = socialView([old, stray], [COORD], 'com.example.app');
  assert.deepEqual(view.feed.map((entry) => entry.text), ['before i']);
  assert.deepEqual(view.other, []);
});

test('replies thread inside the other list, and zaps never join it', () => {
  const elsewhere = `32267:${'bb'.repeat(32)}:com.example.app`;
  const top = onCoordinate(elsewhere, 'first', 10);
  const reply = signed(1111, [['A', elsewhere], ['K', '32267'], ['e', top.id], ['k', '1111'], ['i', 'com.example.app']], 'reply', 20);
  const view = socialView([reply, top, zap('', 30, { coord: elsewhere })], [COORD], 'com.example.app');
  assert.equal(view.other.length, 1);
  assert.equal(view.other[0]?.replies[0]?.text, 'reply');
  assert.equal(view.zaps, 0);
});
