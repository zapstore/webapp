import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changed, editedListing, formOf, problem, topics } from '../../modules/admin/utils/listing.ts';

const CURRENT = [
  ['d', 'com.example'],
  ['name', 'Example'],
  ['summary', 'Old summary'],
  ['icon', 'https://cdn.example/icon.png'],
  ['image', 'https://cdn.example/1.png'],
  ['image', 'https://cdn.example/2.png'],
  ['t', 'tools'],
  ['f', 'android-arm64-v8a'],
  ['a', '30617:abc:repo'],
  ['license', 'MIT'],
  ['custom', 'kept'],
];

test('the form is filled from the listing', () => {
  const form = formOf(CURRENT, '# Hello');
  assert.deepEqual(form, { name: 'Example', summary: 'Old summary', description: '# Hello', url: '', repository: '', license: 'MIT', tags: 'tools' });
});

test('an edit keeps the id, icon, screenshots, platforms, pointers and unknown tags, and replaces the rest', () => {
  const form = { ...formOf(CURRENT, 'Text'), name: ' New name ', summary: '', url: 'https://example.com', tags: '#Notes, tools notes' };
  const out = editedListing(CURRENT, form);
  assert.deepEqual(out.tags, [
    ['d', 'com.example'],
    ['name', 'New name'],
    ['url', 'https://example.com'],
    ['license', 'MIT'],
    ['t', 'notes'],
    ['t', 'tools'],
    ['icon', 'https://cdn.example/icon.png'],
    ['image', 'https://cdn.example/1.png'],
    ['image', 'https://cdn.example/2.png'],
    ['f', 'android-arm64-v8a'],
    ['a', '30617:abc:repo'],
    ['custom', 'kept'],
  ]);
  assert.equal(out.content, 'Text');
});

test('an untouched form changes nothing', () => {
  assert.equal(changed(CURRENT, 'Text', formOf(CURRENT, 'Text')), false);
  assert.equal(changed(CURRENT, 'Text', { ...formOf(CURRENT, 'Text'), summary: 'New' }), true);
});

test('topics are lowercase, without #, and not repeated', () => {
  assert.deepEqual(topics('#Wallet, bitcoin  wallet,'), ['wallet', 'bitcoin']);
});

test('the form is checked before it is sent', () => {
  const ok = formOf(CURRENT, 'Text');
  assert.equal(problem(ok), '');
  assert.match(problem({ ...ok, name: ' ' }), /name is required/);
  assert.match(problem({ ...ok, url: 'javascript:alert(1)' }), /website/);
  assert.match(problem({ ...ok, repository: 'git@host:x/y' }), /source code/);
  assert.match(problem({ ...ok, license: 'not a license!' }), /SPDX/);
  assert.equal(problem({ ...ok, license: 'GPL-3.0-or-later' }), '');
  assert.equal(problem({ ...ok, license: 'MIT OR Apache-2.0' }), '');
  assert.match(problem({ ...ok, tags: 'ok, bad!tag' }), /not a topic/);
  assert.match(problem({ ...ok, summary: 'x'.repeat(161) }), /summary/);
});
