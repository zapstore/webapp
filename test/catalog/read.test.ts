import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import type { NostrEvent } from '../../modules/catalog/event.server.ts';
import { avatarSrc, iconSrc, listing, listingRefs, listingsById } from '../../modules/catalog/read.server.ts';
import { relayDir } from './relay-db.ts';

const PUB = 'ab'.repeat(32);
const OTHER = 'cd'.repeat(32);
const APK = '11'.repeat(32);
const OLD_APK = '22'.repeat(32);

function event(kind: number, id: string, tags: string[][], createdAt = 1, pubkey = PUB, content = ''): NostrEvent {
  return { id: id.repeat(64 / id.length), pubkey, created_at: createdAt, kind, tags, content, sig: '0'.repeat(128) };
}

function artifacts(dir: string): void {
  const db = new DatabaseSync(join(dir, 'artifacts.db'));
  db.exec(`
    CREATE TABLE app (id TEXT PRIMARY KEY, about TEXT NOT NULL DEFAULT '', security TEXT NOT NULL DEFAULT '', vector BLOB, icon BLOB, apk TEXT NOT NULL DEFAULT '');
    CREATE TABLE avatar (pubkey TEXT PRIMARY KEY, picture TEXT NOT NULL DEFAULT '', webp BLOB);
  `);
  db.prepare('INSERT INTO app (id, about, security, icon, apk) VALUES (?, ?, ?, ?, ?)').run('com.example.app', 'Current about', '{"offline_capable":true}', new Uint8Array([1, 2]), APK);
  db.prepare('INSERT INTO app (id, about, security, icon, apk) VALUES (?, ?, ?, ?, ?)').run('com.example.old', 'Stale about', '{}', new Uint8Array([3]), OLD_APK);
  db.prepare('INSERT INTO avatar (pubkey, picture, webp) VALUES (?, ?, ?)').run(PUB, 'https://pics.example/me.png', new Uint8Array([9]));
  db.close();
}

test('listings read the selected release from relay.db and use artifacts only for its APK', async () => {
  const a2 = event(30063, 'a2', [['i', 'com.example.app'], ['version', '1.2'], ['c', 'main'], ['e', 'a4'.repeat(32)], ['e', 'a3'.repeat(32)], ['e', 'a5'.repeat(32)]], 50, PUB, 'Notes');
  const b2 = event(30063, 'b2', [['i', 'com.example.old'], ['version', '2.0'], ['c', 'main'], ['e', 'b3'.repeat(32)]], 90);
  const dir = relayDir([
    event(32267, 'a1', [['d', 'com.example.app'], ['name', 'Example'], ['t', 'tools'], ['icon', 'https://elsewhere.example/i.png']], 1, PUB, 'Body'),
    a2,
    event(3063, 'a4', [['i', 'com.example.app'], ['x', APK], ['version_code', '3'], ['url', 'https://cdn.zapstore.dev/x.apk'], ['apk_certificate_hash', 'ef'.repeat(32)]]),
    event(3063, 'a3', [['i', 'com.example.app'], ['x', '33'.repeat(32)], ['version_code', '3']]),
    event(3063, 'a5', [['i', 'com.example.app'], ['x', '44'.repeat(32)], ['version_code', '9']], 1, OTHER),
    event(32267, 'c1', [['d', 'com.example.app'], ['name', 'Unselected']], 9, OTHER),
    event(32267, 'b1', [['d', 'com.example.old'], ['name', 'Old']]),
    b2,
    event(3063, 'b3', [['i', 'com.example.old'], ['x', '55'.repeat(32)], ['version_code', '7']]),
    event(32267, 'd1', [['d', 'com.example.empty'], ['name', 'No release']]),
  ]);
  artifacts(dir);
  process.env.DATA_DIR = dir;

  const rows = await listingsById(['com.example.old', 'com.example.app', 'com.example.empty', 'missing']);
  assert.deepEqual(rows.map((row) => row.appId), ['com.example.old', 'com.example.app'], 'rows keep the order asked');

  const app = (await listing('com.example.app'))!;
  assert.equal(app.name, 'Example', 'the kind 32267 of the pubkey that signed the selected release');
  assert.equal(app.about, 'Current about');
  assert.equal(app.security, '{"offline_capable":true}');
  assert.deepEqual([...app.icon!], [1, 2]);
  assert.equal(app.version, '1.2');
  assert.equal(app.versionCode, 3);
  assert.equal(app.releaseNotes, 'Notes');
  assert.equal(app.sha256, '33'.repeat(32), 'the lowest event id wins a version_code tie; another signer is ignored');
  assert.equal(app.releaseDate, 50);

  const old = rows[0]!;
  assert.equal(old.about, '', 'about for another APK does not count');
  assert.deepEqual([...old.icon!], [3], 'the icon does not depend on the APK hash');

  assert.equal(avatarSrc(PUB, 'https://pics.example/me.png'), 'data:image/webp;base64,CQ==');
  assert.equal(avatarSrc(PUB, ''), 'data:image/webp;base64,CQ==', 'a stored avatar is used when kind 0 has no picture');
  assert.equal(avatarSrc(PUB, 'https://pics.example/new.png'), 'https://pics.example/new.png', 'a changed picture is the remote URL when no stored avatar matches it');
  assert.equal(avatarSrc(PUB, 'https://cdn.zapstore.dev/' + 'f'.repeat(64)), `https://cdn.zapstore.dev/${'f'.repeat(64)}?class=icon`);

  process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'zapstore-none-'));
  assert.equal(await listing('com.example.app'), null);
  assert.deepEqual(await listingRefs({ limit: 10 }), []);
});

test('with two signers the greater version_code wins, then the newer release', async () => {
  const listingOf = (n: string, pubkey: string, code: string, at: number): NostrEvent[] => [
    event(32267, `${n}1`, [['d', 'com.example.two'], ['name', `By ${n}`]], 1, pubkey),
    event(30063, `${n}2`, [['i', 'com.example.two'], ['version', code], ['c', 'main'], ['e', `${n}3`.repeat(32)]], at, pubkey),
    event(3063, `${n}3`, [['i', 'com.example.two'], ['x', `${n}4`.repeat(32)], ['version_code', code]], 1, pubkey),
  ];
  const name = async () => (await listing('com.example.two'))?.name;
  process.env.DATA_DIR = relayDir([...listingOf('a', PUB, '5', 10), ...listingOf('b', OTHER, '4', 99)]);
  assert.equal(await name(), 'By a', 'the greater version_code wins, not the newer release');
  process.env.DATA_DIR = relayDir([...listingOf('a', PUB, '5', 10), ...listingOf('b', OTHER, '5', 99)]);
  assert.equal(await name(), 'By b', 'a tie goes to the newer release');
});

test('a release that names another key\'s app event belongs to it', async () => {
  const dev = [
    event(32267, 'a1', [['d', 'com.example.named'], ['name', 'By developer']], 1, PUB),
    event(30063, 'a2', [['i', 'com.example.named'], ['version', '5'], ['c', 'main'], ['e', 'a3'.repeat(32)]], 10, PUB),
    event(3063, 'a3', [['i', 'com.example.named'], ['x', 'a4'.repeat(32)], ['version_code', '5']], 1, PUB),
  ];
  const indexer = (named: string): NostrEvent[] => [
    event(30063, 'b2', [['i', 'com.example.named'], ['a', named], ['version', '6'], ['c', 'main'], ['e', 'b3'.repeat(32)]], 20, OTHER),
    event(3063, 'b3', [['i', 'com.example.named'], ['x', 'b4'.repeat(32)], ['version_code', '6']], 1, OTHER),
  ];
  const read = async () => {
    const row = await listing('com.example.named');
    return row && { name: row.name, versionCode: row.versionCode, sha256: row.sha256 };
  };
  process.env.DATA_DIR = relayDir([...dev, ...indexer(`32267:${PUB}:com.example.named`)]);
  assert.deepEqual(await read(), { name: 'By developer', versionCode: 6, sha256: 'b4'.repeat(32) }, 'the indexer\'s release with the developer\'s app event');
  process.env.DATA_DIR = relayDir([...dev, ...indexer(`32267:${'ee'.repeat(32)}:com.example.named`)]);
  assert.equal((await read())?.versionCode, 6, 'a coordinate that names no app event joins the one that exists');
  process.env.DATA_DIR = relayDir([...dev, ...indexer('')].map((e) => (e.id.startsWith('b2') ? { ...e, tags: e.tags.filter((tag) => tag[0] !== 'a') } : e)));
  assert.equal((await read())?.versionCode, 5, 'a release with no `a` tag belongs only to its own signer\'s app event');
});

test('listingRefs reads raw listings newest first, then lowest id', async () => {
  process.env.DATA_DIR = relayDir([
    event(32267, 'b1', [['d', 'b'], ['t', 'bitcoin']], 5),
    event(32267, 'a1', [['d', 'a'], ['t', 'bitcoin']], 5, OTHER),
    event(32267, 'c1', [['d', 'c'], ['t', 'bitcoin']], 9),
    event(32267, 'e1', [['d', 'e'], ['t', 'bitcoin']], 11),
    event(32267, 'f1', [['d', 'f'], ['t', 'tools']], 8),
    event(3063, 'd1', [['i', 'x'], ['t', 'bitcoin']], 9),
  ]);
  const refs = await listingRefs({ '#t': ['bitcoin'], until: 10, limit: 3 });
  assert.deepEqual(refs.map((ref) => ref.appId), ['c', 'a', 'b']);
  assert.deepEqual((await listingRefs({ authors: [OTHER], limit: 10 })).map((ref) => ref.appId), ['a']);
});

test('iconSrc inlines the artifact WebP and leaves the CDN for a missing or oversized blob', () => {
  const cdn = `https://cdn.zapstore.dev/${'ab'.repeat(32)}`;
  assert.equal(iconSrc(new Uint8Array([1, 2, 3]), cdn), 'data:image/webp;base64,AQID');
  assert.equal(iconSrc(new Uint8Array([1]), 'https://example.com/icon.png'), 'data:image/webp;base64,AQ==');
  assert.equal(iconSrc(null, cdn), `${cdn}?class=icon`);
  assert.equal(iconSrc(new Uint8Array(), cdn), `${cdn}?class=icon`);
  assert.equal(iconSrc(null, 'https://example.com/icon.png'), 'https://example.com/icon.png');
  assert.equal(iconSrc(null, 'http://example.com/icon.png'), '');

  const bulky = new Uint8Array(48 * 1024 + 1);
  assert.equal(iconSrc(bulky, cdn), `${cdn}?class=icon`);
  assert.equal(iconSrc(new Uint8Array(48 * 1024), cdn).startsWith('data:image/webp;base64,'), true);
  assert.equal(iconSrc(bulky, 'https://example.com/icon.png').startsWith('data:image/webp;base64,'), true);
});
