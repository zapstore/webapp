import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderToString } from '@webjsdev/core';
import { getPublicKey, npubEncode, nprofileEncode, noteEncode } from 'applesauce-core/helpers';
import { addressOf, jumpTo, nprofileKey } from '../../lib/utils/naddr.ts';
import { embedRefOf, embedRefs, loadEmbeds, mentionedPubkeys, renderBody } from '../../modules/apps/utils/comment-text.ts';

const PUBKEY = getPublicKey(Uint8Array.from({ length: 32 }, (_, i) => i + 1));
const NPUB = npubEncode(PUBKEY);
const NOTE = noteEncode('ab'.repeat(32));

async function render(text: string, names: Record<string, string> = {}): Promise<string> {
  return renderToString(renderBody(text, (pubkey) => names[pubkey] ?? ''), { ssr: true });
}

test('markdown renders, and headings stay small', async () => {
  const out = await render('# Big\n\n## Less\n\nsome **bold** and `code`\n\n- one\n- two');
  assert.doesNotMatch(out, /<h[1-6]/);
  assert.match(out, /<p class="[^"]*font-semibold[^"]*">Big/);
  assert.match(out, /<strong[^>]*>bold<\/strong>/);
  assert.match(out, /<code[^>]*>code<\/code>/);
  assert.match(out, /<ul[^>]*>.*<li>.*one.*<\/li>/s);
});

test('single newlines are line breaks', async () => {
  assert.match(await render('one\ntwo'), /one<br>two/);
});

test('raw html, scripts and unsafe links are never live', async () => {
  const out = await render('<script>alert(1)</script> <img src=x onerror=alert(1)>\n\n[x](javascript:alert(1))\n\n[ok](https://example.com/a?b=1&c=2)');
  assert.doesNotMatch(out, /<script|<img/);
  assert.doesNotMatch(out, /href="javascript:/i);
  assert.match(out, /&lt;script&gt;/);
  assert.match(out, /<a href="https:\/\/example\.com\/a\?b=1&amp;c=2" target="_blank" rel="noopener noreferrer nofollow ugc"/);
});

test('an image url and a markdown image are drawn, with no referrer, and still link to the file', async () => {
  const url = 'https://image.nostr.build/e5f37207fb177ef0d32cf98e8c73f94216f1862ebf6d68fe6adcbc8d225f5972.jpg';
  for (const text of [url, `look\n\n${url}`, `![pic](${url})`]) {
    const out = await render(text);
    assert.match(out, new RegExp(`<a href="${url.replace(/\./g, '\\.')}"[^>]*><img src="${url.replace(/\./g, '\\.')}"[^>]*referrerpolicy="no-referrer"`));
  }
  // A page that is not an image file, and an image link with its own words, stay links.
  assert.doesNotMatch(await render('https://example.com/page'), /<img/);
  assert.doesNotMatch(await render(`[my photo](${url})`), /<img/);
  assert.doesNotMatch(await render('![x](javascript:alert(1))'), /<img/);
});

test('bare urls become links, and long words are allowed to break', async () => {
  const out = await render(`see https://example.com/${'a'.repeat(200)}`);
  assert.match(out, /<a href="https:\/\/example\.com\/a+"[^>]*overflow-wrap:anywhere/);
});

test('nostr entities become profile and event links', async () => {
  const out = await render(`hi nostr:${NPUB} and ${NOTE} and nostr:${nprofileEncode({ pubkey: PUBKEY })}`, { [PUBKEY]: 'Ann' });
  assert.match(out, new RegExp(`<a href="/profile/${NPUB}"[^>]*>Ann</a>`));
  assert.match(out, new RegExp(`<a href="https://njump\\.me/${NOTE}"[^>]*>${NOTE.slice(0, 9)}…${NOTE.slice(-4)}</a>`));
  // Without a name yet the mention reads as the short npub.
  const bare = await render(`nostr:${NPUB}`);
  assert.match(bare, new RegExp(`>${NPUB.slice(0, 9)}…${NPUB.slice(-4)}</a>`));
});

test('a broken entity stays text, and entities inside a word or code are left alone', async () => {
  const broken = `${NPUB.slice(0, -3)}zzz`;
  assert.doesNotMatch(await render(`nostr:${broken}`), /<a /);
  assert.doesNotMatch(await render(`x${NPUB}`), /<a /);
  assert.doesNotMatch(await render(`\`${NPUB}\``), /<a /);
});

test('mentioned pubkeys are read from the raw text', () => {
  assert.deepEqual(mentionedPubkeys(`a nostr:${NPUB} b ${NOTE} c ${NPUB}`), [PUBKEY]);
  assert.deepEqual(mentionedPubkeys('nothing here'), []);
});

const STACK = 'naddr1qqf85ctswd6x7un9943x7mmtd4shy6mnqyv8wumn8ghj7un9d3shjtn6v9c8xar0wfjjuer9wcpzpqx4p3v5hfsgrntyzs6pcf4qwvh3776dhkuq9dg5ze8pfvxsff30qvzqqqrk8vapwyf5';

test('a link to our own stack is one link with its own text, not an array printed as text', async () => {
  const out = await render(`look https://zapstore.dev/stacks/${STACK} here`);
  assert.doesNotMatch(out, /object Object/);
  assert.equal((out.match(/<a /g) ?? []).length, 1);
  assert.match(out, new RegExp(`href="https://zapstore.dev/stacks/${STACK}"[^>]*>https://zapstore.dev/stacks/${STACK}</a>`));
});

test('refs to our stacks and apps are found, and others are not', () => {
  assert.equal(embedRefOf(`https://zapstore.dev/stacks/${STACK}`), `stacks/${STACK}`);
  assert.equal(embedRefOf(`https://zapstore.dev/stacks/${NPUB}/tools`), `stacks/${NPUB}/tools`);
  assert.equal(embedRefOf('https://zapstore.dev/apps/com.example.app.'), 'apps/com.example.app');
  assert.equal(embedRefOf('https://zapstore.dev/apps/com.example.app/extra'), '');
  assert.equal(embedRefOf('https://zapstore.dev/stacks/tools'), '');
  assert.equal(embedRefOf('https://example.com/apps/x'), '');
  assert.deepEqual(embedRefs(`a https://zapstore.dev/apps/one, b https://zapstore.dev/apps/two`), ['apps/one', 'apps/two']);
});

test('a link to one of our apps becomes its card once the site has answered', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = (async () => Response.json({ 'apps/com.card.app': { kind: 'app', href: '/apps/com.card.app', name: 'Card App', text: 'A line', icons: ['/i.webp'], private: false } })) as typeof fetch;
  try {
    assert.equal(await loadEmbeds(['apps/com.card.app']), true);
  } finally {
    globalThis.fetch = real;
  }
  const out = await render('https://zapstore.dev/apps/com.card.app');
  assert.match(out, /<a href="\/apps\/com.card.app"[^>]*>.*Card App.*A line/s);
  assert.doesNotMatch(out, /https:\/\/zapstore.dev/);
});

test('addresses and profiles decode without the Nostr bundle', () => {
  const stack = addressOf(STACK, 30267);
  assert.equal(stack?.identifier.length ? true : false, true);
  assert.equal(addressOf(STACK, 32267), null);
  assert.equal(addressOf(`nostr:${STACK}`, 30267)?.pubkey, stack?.pubkey);
  assert.equal(addressOf('naddr1nonsense', 30267), null);
  assert.equal(nprofileKey(nprofileEncode({ pubkey: PUBKEY })), PUBKEY);
  assert.equal(nprofileKey(NPUB), '');
});

test('markdown from the catalog names people and marks user links', async () => {
  const { renderMarkdown } = await import('../../modules/apps/markdown.ts');
  const out = renderMarkdown(`thanks nostr:${NPUB} and [${NPUB}](https://example.com/x) see https://example.com`, false, { [PUBKEY]: 'Alice' });
  assert.match(out, new RegExp(`<a href="/profile/${NPUB}">Alice</a>`));
  // Inside another link it is only the name, never a second link.
  assert.match(out, /<a href="https:\/\/example.com\/x" rel="noopener noreferrer nofollow ugc">Alice<\/a>/);
  assert.match(out, /rel="noopener noreferrer nofollow ugc">https:\/\/example.com<\/a>/);
  // Without a profile it reads as the short npub.
  assert.match(renderMarkdown(NPUB), new RegExp(`${NPUB.slice(0, 10)}…`));
});

test('a pasted address goes to its page and a plain search does not', () => {
  assert.equal(jumpTo(NPUB), `/profile/${NPUB}`);
  assert.equal(jumpTo(`nostr:${nprofileEncode({ pubkey: PUBKEY })}`), `/profile/${NPUB}`);
  assert.match(jumpTo(STACK), /^\/stacks\/npub1[a-z0-9]+\/.+/);
  assert.equal(jumpTo('https://zapstore.dev/apps/com.example.app/'), '/apps/com.example.app');
  assert.equal(jumpTo('https://example.com/apps/x'), '');
  assert.equal(jumpTo('bitcoin wallet'), '');
  assert.equal(jumpTo('notes'), '');
});
