import assert from 'node:assert/strict';
import { test } from 'node:test';

import { commentTags, parseAnchor, zapRequestTags } from '../../modules/apps/social-tags.ts';
import { ZapError, addressUrl, checkedInvoice, invoiceUrl, payParams, satsRange } from '../../modules/apps/utils/lnurl.ts';

const CATALOG = 'a'.repeat(64);
const COORDINATE = `32267:${CATALOG}:com.example.app`;
const anchor = parseAnchor(COORDINATE)!;

test('an anchor is a kind 32267 coordinate with a pubkey and an app id', () => {
  assert.deepEqual(anchor, { coordinate: COORDINATE, pubkey: CATALOG, appId: 'com.example.app' });
  assert.equal(parseAnchor(`30267:${CATALOG}:x`), null);
  assert.equal(parseAnchor('32267:short:x'), null);
  assert.equal(parseAnchor(`32267:${CATALOG}:`), null);
});

test('a top-level comment carries the tags the Android app writes', () => {
  assert.deepEqual(commentTags(anchor, undefined, ' 1.2.3 '), [
    ['A', COORDINATE], ['K', '32267'], ['P', CATALOG],
    ['a', COORDINATE], ['k', '32267'], ['p', CATALOG],
    ['i', 'com.example.app'], ['v', '1.2.3'],
  ]);
  assert.equal(commentTags(anchor).some((tag) => tag[0] === 'v'), false);
});

test('a reply names its parent comment and its author, and no version', () => {
  const parent = { id: 'b'.repeat(64), pubkey: 'c'.repeat(64) };
  assert.deepEqual(commentTags(anchor, parent, '9.9'), [
    ['A', COORDINATE], ['K', '32267'], ['P', CATALOG],
    ['e', parent.id], ['k', '1111'], ['p', parent.pubkey],
    ['i', 'com.example.app'],
  ]);
});

test('a zap request carries relays, amount, recipient, and the anchor only', () => {
  assert.deepEqual(zapRequestTags(anchor, 'd'.repeat(64), 21_000, ['wss://relay.example/']), [
    ['relays', 'wss://relay.example/'], ['amount', '21000'], ['p', 'd'.repeat(64)], ['a', COORDINATE],
  ]);
  assert.throws(() => zapRequestTags(anchor, 'd'.repeat(64), 0, ['wss://r/']));
  assert.throws(() => zapRequestTags(anchor, 'd'.repeat(64), 1000, []));
});

test('a Lightning address becomes its well-known https URL, and nothing else does', () => {
  assert.equal(addressUrl('Dev@Example.com'), 'https://example.com/.well-known/lnurlp/dev');
  assert.equal(addressUrl('dev@localhost'), null);
  assert.equal(addressUrl('not an address'), null);
  assert.equal(addressUrl('a/b@example.com'), null);
});

const SERVER = { tag: 'payRequest', callback: 'https://example.com/cb?x=1', minSendable: 1000, maxSendable: 5_000_000, allowsNostr: true, nostrPubkey: 'b'.repeat(64) };

test('a pay request must allow Nostr, use https, and give amounts', () => {
  const params = payParams(SERVER);
  assert.deepEqual(satsRange(params), { min: 1, max: 5000 });
  assert.throws(() => payParams({ ...SERVER, allowsNostr: false }), /Nostr zaps/);
  assert.throws(() => payParams({ ...SERVER, callback: 'http://example.com/cb' }), ZapError);
  assert.throws(() => payParams({ ...SERVER, nostrPubkey: 'zz' }), ZapError);
  assert.throws(() => payParams({ ...SERVER, minSendable: 9, maxSendable: 1 }), ZapError);
  assert.throws(() => payParams({ status: 'ERROR', reason: 'gone' }), /gone/);
});

test('the invoice request keeps the callback query and adds amount and the zap request', () => {
  const url = new URL(invoiceUrl(payParams(SERVER), 21_000, '{"kind":9734}'));
  assert.equal(url.searchParams.get('x'), '1');
  assert.equal(url.searchParams.get('amount'), '21000');
  assert.equal(url.searchParams.get('nostr'), '{"kind":9734}');
});

test('an invoice for another amount than the one chosen is refused', () => {
  const pr = (hrp: string) => ({ pr: `${hrp}1${'p'.repeat(30)}` });
  assert.equal(checkedInvoice(pr('lnbc5u'), 500_000), `lnbc5u1${'p'.repeat(30)}`);
  assert.throws(() => checkedInvoice(pr('lnbc10u'), 500_000), /different amount/);
  assert.throws(() => checkedInvoice(pr('lnbc'), 500_000), /different amount/);
  assert.throws(() => checkedInvoice({ pr: 'nope' }, 500_000), /no invoice/);
  assert.throws(() => checkedInvoice(pr('lnbc5u'), 500_500), /different amount/);
});
