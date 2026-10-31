import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { searchPeople } from '../../modules/apps/queries/people.server.ts';
import { searchApps, type Nip50 } from '../../modules/apps/queries/search-apps.server.ts';
import { searchStacks } from '../../modules/apps/queries/stacks.server.ts';
import { queryFacts, normalizeQuery } from '../../modules/apps/search-facts.ts';
import type { NostrEvent } from '../../modules/catalog/event.server.ts';
import { relayDir } from '../catalog/relay-db.ts';

test('search sends one NIP-50 REQ with every fact explicit, then reads the hits from relay.db in search order', async () => {
  const ids = ['com.example.app', 'com.example.other', 'offline.music'];
  process.env.DATA_DIR = relayDir(ids.flatMap(listing));

  const all: { filter: Parameters<Nip50>[0] }[] = [];
  const relay: Nip50 = async (filter) => {
    all.push({ filter });
    if (filter.search.startsWith('Offline')) return ['offline.music'];
    return ['not.listed', 'com.example.other', 'com.example.app'];
  };
  // The name probe (limit 5) runs first when the query has a fact phrase.
  const asked = (n: number) => all.filter((a) => a.filter.limit === 13)[n]!;
  const result = await searchApps('example open source', ['offline_capable'], ['google_services'], relay);

  assert.deepEqual(asked(0).filter, {
    kinds: [32267],
    limit: 13,
    search: 'example open source filter:source_available -filter:google_services filter:offline_capable',
  });
  assert.deepEqual(result.hits.map((hit) => hit.ident), ['com.example.other', 'com.example.app']);
  assert.equal(result.hits[1]!.name, 'Name of com.example.app');
  assert.deepEqual(result.facts, ['source_available', 'offline_capable']);
  assert.equal(result.unavailable, undefined);

  await searchApps('example open source', [], ['source_available'], relay);
  assert.match(asked(1).filter.search, /^example open source -filter:source_available /);

  await searchApps('Example', [], [], relay);
  assert.match(asked(2).filter.search, /^Example -filter:source_available/);

  // A query that names an app keeps its fact phrases as words.
  await searchApps('name of com.example.app open source', [], [], relay);
  assert.match(asked(3).filter.search, / filter:source_available /);
  const named = await searchApps('Offline  Music', [], [], relay);
  assert.deepEqual(named.facts, []);
  assert.deepEqual(all.find((a) => a.filter.limit === 5)!.filter.search.split(' ').slice(0, 3), ['example', 'open', 'source']);
  assert.match(asked(4).filter.search, /-filter:offline_capable/);

  const down: Nip50 = async () => null;
  assert.deepEqual(await searchApps('example open source', [], [], down), { hits: [], facts: ['source_available'], unavailable: true });

  let called = false;
  const never: Nip50 = async () => { called = true; return []; };
  assert.deepEqual(await searchApps('e', [], [], never), { hits: [], facts: [] });
  assert.equal(called, false);
});

test('a search pages by twelve: it asks the relay for one more than the pages so far, and says when there is a next', async () => {
  const ids = Array.from({ length: 30 }, (_, i) => `app.n${String(i).padStart(2, '0')}`);
  process.env.DATA_DIR = relayDir(ids.flatMap(listing));
  const asked: number[] = [];
  const relay: Nip50 = async (filter) => {
    asked.push(filter.limit);
    return ids.slice(0, filter.limit);
  };
  const first = await searchApps('app', [], [], relay);
  assert.deepEqual(first.hits.map((hit) => hit.ident), ids.slice(0, 12));
  assert.equal(first.more, true);
  const second = await searchApps('app', [], [], relay, 2);
  assert.deepEqual(second.hits.map((hit) => hit.ident), ids.slice(12, 24));
  assert.equal(second.more, true);
  const third = await searchApps('app', [], [], relay, 3);
  assert.deepEqual(third.hits.map((hit) => hit.ident), ids.slice(24, 30));
  assert.equal(third.more, undefined);
  assert.deepEqual(asked, [13, 25, 37]);

  // A relay that still caps at twelve has no second page.
  const capped: Nip50 = async () => ids.slice(0, 12);
  const only = await searchApps('app', [], [], capped);
  assert.equal(only.hits.length, 12);
  assert.equal(only.more, undefined);
  assert.deepEqual((await searchApps('app', [], [], capped, 2)).hits, []);
});

test('people search finds authors by name or address, best match first, and skips keys that only have a profile', async () => {
  const key = (n: string) => n.repeat(32);
  const profile = (pubkey: string, id: string, name: string, nip05 = '', createdAt = 5): NostrEvent =>
    ({ id: id.repeat(64), pubkey, created_at: createdAt, kind: 0, tags: [], content: JSON.stringify({ display_name: name, nip05 }), sig: '0'.repeat(128) });
  const note = (pubkey: string, id: string, kind: number): NostrEvent =>
    ({ id: id.repeat(64), pubkey, created_at: 5, kind, tags: [['d', 'x']], content: '', sig: '0'.repeat(128) });
  process.env.DATA_DIR = relayDir([
    profile(key('a1'), '1', 'Alice Wonder'), note(key('a1'), '2', 30509),
    profile(key('b2'), '3', 'Wonder'), note(key('b2'), '4', 1111),
    profile(key('c3'), '5', 'The Wonderful', ''), note(key('c3'), '6', 30267),
    profile(key('d4'), '7', 'Dana', 'dana@wonder.example'), note(key('d4'), '8', 32267),
    profile(key('e5'), '9', 'Wonder Reader'),
    profile(key('a1'), 'a', 'Alice Old Name', '', 1),
  ]);
  const found = await searchPeople('wonder');
  assert.deepEqual(found.map((person) => person.name), ['Wonder', 'Alice Wonder', 'The Wonderful', 'Dana']);
  assert.equal(found[3]!.nip05, 'dana@wonder.example');
  assert.deepEqual(await searchPeople('w'), []);
  assert.deepEqual(await searchPeople('wonder_'), []);
});

test('stack search matches whole words in public stack names and descriptions, best match first, and skips private stacks and ones with no catalog app', async () => {
  const stack = (id: string, name: string, tags: string[][], content = '', createdAt = 5): NostrEvent =>
    ({ id: id.repeat(64), pubkey: 'cd'.repeat(32), created_at: createdAt, kind: 30267, tags: [['d', `d-${id}`], ['name', name], ...tags], content, sig: '0'.repeat(128) });
  const coordinate = (appId: string) => ['a', `32267:${'ab'.repeat(32)}:${appId}`];
  process.env.DATA_DIR = relayDir([
    ...listing('app.one'),
    stack('1', 'Privacy Tools', [coordinate('app.one')]),
    stack('2', 'Best for privacy', [coordinate('app.one')], '', 9),
    stack('3', 'Privacy', [coordinate('app.one')], '', 1),
    stack('4', 'Privacy secrets', [], 'c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0'),
    stack('5', 'Privacy ghosts', [coordinate('not.listed')]),
    stack('6', 'Maps', [coordinate('app.one'), ['description', 'A privacy-friendly set']]),
    stack('7', 'Privacyware', [coordinate('app.one')]),
    stack('8', 'Tools for privacy', [coordinate('app.one')], '', 2),
  ]);
  assert.deepEqual((await searchStacks('privacy')).map((card) => card.name), ['Privacy', 'Privacy Tools', 'Best for privacy', 'Tools for privacy', 'Maps']);
  // The words may come in any order; the stack must hold all of them.
  assert.deepEqual((await searchStacks('tools privacy')).map((card) => card.name), ['Privacy Tools', 'Tools for privacy']);
  assert.deepEqual((await searchStacks('privacy tools')).map((card) => card.name), ['Privacy Tools', 'Tools for privacy']);
  assert.deepEqual((await searchStacks('friendly')).map((card) => card.name), ['Maps']);
  assert.deepEqual(await searchStacks('priv'), []);
  assert.deepEqual(await searchStacks('p'), []);
  assert.deepEqual(await searchStacks('nomatch'), []);
});

/** An app, its release, and its asset. Event ids derive from the app id. */
function listing(appId: string): NostrEvent[] {
  const pubkey = 'ab'.repeat(32);
  const id = (n: number) => `${n}${Buffer.from(appId).toString('hex')}`.padEnd(64, '0').slice(0, 64);
  const event = (kind: number, n: number, tags: string[][]): NostrEvent =>
    ({ id: id(n), pubkey, created_at: 1, kind, tags, content: '', sig: '0'.repeat(128) });
  return [
    event(32267, 1, [['d', appId], ['name', appId === 'offline.music' ? 'Offline Music' : `Name of ${appId}`]]),
    event(30063, 2, [['i', appId], ['c', 'main'], ['e', id(3)]]),
    event(3063, 3, [['i', appId], ['x', 'e'.repeat(64)], ['version_code', '1']]),
  ];
}

test('fact phrases parse as the relay and Android parse them', () => {
  const fixture = JSON.parse(readFileSync(join(repoRoot(), 'tests', 'fixtures', 'search.json'), 'utf8')) as {
    cases: { query: string; facts?: string[] }[];
  };
  for (const { query, facts = [] } of fixture.cases) {
    const want = [...new Set(facts.map((fact) => (fact === 'open_source' ? 'source_available' : fact)))].sort();
    assert.deepEqual([...queryFacts(normalizeQuery(query))].sort(), want, query);
  }
  assert.deepEqual(queryFacts('podcasts no google service'), ['google_services']);
  assert.deepEqual(queryFacts('offlin maps'), ['offline_capable']);
  assert.deepEqual(queryFacts('off maps'), []);
  assert.deepEqual(queryFacts('works offline music'), ['offline_capable']);
});

function repoRoot(): string {
  let dir = resolve(dirname(fileURLToPath(import.meta.url)));
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(dir, 'relay/go.mod'))) return dir;
    dir = dirname(dir);
  }
  throw new Error('repo root not found');
}
