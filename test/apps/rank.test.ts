import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  VECTOR_DIMS,
  EXACT_BOOST,
  FACT_SCORE,
  HARD_FACT_SCORE,
  MIN_VECTOR_DOT,
  PREFIX_BOOST,
  factBits,
  factBitsFromSecurity,
  normalizeSearchQuery,
  parseSearchQuery,
  rankApps,
  type RankedApp,
} from '../../modules/apps/search/rank.ts';

const FACT_OPEN_SOURCE = 1;
const FACT_GOOGLE = 1 << 1;
const FACT_OFFLINE = 1 << 2;

test('query parse matches the app', () => {
  const offline = parseSearchQuery('offline maps');
  assert.equal(offline.residual, 'maps');
  assert.equal(offline.boost, FACT_OFFLINE);

  const e2ee = parseSearchQuery('e2ee chat');
  assert.equal(e2ee.residual, 'e2ee chat');
  assert.equal(e2ee.boost, 0);

  const open = parseSearchQuery('open source maps');
  assert.equal(open.residual, 'maps');
  assert.equal(open.boost, FACT_OPEN_SOURCE);
  assert.equal(parseSearchQuery('open-source').boost, FACT_OPEN_SOURCE);
  assert.equal(parseSearchQuery('foss maps').residual, 'foss maps');
  assert.equal(parseSearchQuery('foss maps').boost, 0);
  assert.equal(parseSearchQuery('source code').boost, 0);

  const google = parseSearchQuery('maps no google services');
  assert.equal(google.residual, 'maps');
  assert.equal(google.boost, 0);
  assert.equal(google.penalty, FACT_GOOGLE);
  assert.equal(parseSearchQuery('google services').boost, 0);
  assert.equal(parseSearchQuery('google services').penalty, 0);
  assert.equal(parseSearchQuery('google maps').boost, 0);
  assert.equal(parseSearchQuery('degoogled maps').boost, 0);

  assert.equal(parseSearchQuery('accountless notes').residual, 'accountless notes');
  assert.equal(parseSearchQuery('accountless notes').boost, 0);

  const ads = parseSearchQuery('no ads');
  assert.equal(ads.residual, 'no ads');
  assert.equal(ads.boost, 0);
  assert.equal(ads.penalty, 0);
  assert.equal(parseSearchQuery('ads').penalty, 0);
  assert.equal(parseSearchQuery('closed source').boost, 0);

  const tracking = parseSearchQuery('no tracking');
  assert.equal(tracking.residual, 'no tracking');
  assert.equal(tracking.boost, 0);
  assert.equal(tracking.penalty, 0);
  assert.equal(parseSearchQuery('tracking').penalty, 0);
});

test('fact bits use yes rows only', () => {
  const csv = `
"google_services","yes",""
"offline_capable","yes","No INTERNET"
"accountless","yes",""
"e2ee","yes",""
"open_source","yes","Apache-2.0"
"tracking","yes","Firebase Analytics sends usage."
"ads","yes","AdMob"
"camera","yes","CAMERA. No shown use."
`.trim();
  assert.equal(factBits(csv), FACT_OPEN_SOURCE | FACT_GOOGLE | FACT_OFFLINE);
  assert.equal(factBits('"accountless","yes",""\n'), 0);
  assert.equal(factBits('"google_services","no","Play services"\n'), 0);

  const security = `${csv}\n---\nINTERNET\n---\nThe app works offline.`;
  assert.equal(factBitsFromSecurity(security), FACT_OPEN_SOURCE | FACT_GOOGLE | FACT_OFFLINE);
  assert.equal(factBitsFromSecurity('The camera permission has no shown use.'), 0);
});

test('normalize collapses whitespace and cuts on a codepoint boundary', () => {
  assert.equal(normalizeSearchQuery('  Maps   App '), 'maps app');
  const long = `é${'a'.repeat(300)}`;
  const cut = normalizeSearchQuery(long);
  assert.ok(new TextEncoder().encode(cut).length <= 256);
  assert.equal(cut.startsWith('é'), true);
});

test('exact name outranks a strong vector, and a weak vector is dropped', () => {
  const strong = filled(11);
  const weak = filled(6);
  const rows = [
    app('com.other', 'Other', strong),
    app('com.maps', 'Maps', null),
    app('com.weak', 'Something else', weak),
  ];
  const ranked = rankApps(rows, 'maps', strong, 0, 12).map((row) => row.ident);
  assert.deepEqual(ranked, ['com.maps', 'com.other']);
  assert.ok(dot(strong, strong) > PREFIX_BOOST);
  assert.ok(dot(strong, weak) < MIN_VECTOR_DOT);
  assert.ok(EXACT_BOOST > dot(strong, strong));
});

test('a close vector can outrank a name that only shares a prefix', () => {
  const query = filled(11);
  const rows = [
    app('com.prefix', 'Maps Extra', null),
    app('com.close', 'Notes', query),
  ];
  const ranked = rankApps(rows, 'maps', query, 0, 12).map((row) => row.ident);
  assert.deepEqual(ranked, ['com.close', 'com.prefix']);
});

test('fact boost reorders neighbors and stays under a prefix', () => {
  const query = filled(9);
  const rows = [
    app('com.plain', 'Atlas', query, 0),
    app('com.offline', 'Beacon', query, FACT_OFFLINE),
  ];
  const ranked = rankApps(rows, 'password', query, FACT_OFFLINE, 12).map((row) => row.ident);
  assert.deepEqual(ranked, ['com.offline', 'com.plain']);
  assert.ok(HARD_FACT_SCORE > FACT_SCORE);
  assert.ok(PREFIX_BOOST > HARD_FACT_SCORE);
});

test('a fact-only query keeps every listing and sorts by the fact', () => {
  const rows = [
    app('com.b', 'Bee', null, 0),
    app('com.a', 'Aye', null, FACT_OFFLINE),
  ];
  const ranked = rankApps(rows, '', null, FACT_OFFLINE, 12).map((row) => row.ident);
  assert.deepEqual(ranked, ['com.a', 'com.b']);
});

test('no google services sinks an app that has them', () => {
  const rows = [
    app('com.google', 'Maps', null, FACT_GOOGLE),
    app('com.plain', 'Maps', null, 0),
  ];
  const ranked = rankApps(rows, '', null, 0, 12, FACT_GOOGLE).map((row) => row.ident);
  assert.deepEqual(ranked, ['com.plain', 'com.google']);
});

test('ties break by app id', () => {
  const rows = [app('com.b', 'Other', null), app('com.a', 'Other', null)];
  const ranked = rankApps(rows, 'other', null, 0, 12).map((row) => row.ident);
  assert.deepEqual(ranked, ['com.a', 'com.b']);
});

function app(ident: string, name: string, vector: Int8Array | null, factBits = 0): RankedApp {
  return { ident, name, vector, factBits };
}

function filled(value: number): Int8Array {
  return new Int8Array(VECTOR_DIMS).fill(value);
}

function dot(left: Int8Array, right: Int8Array): number {
  let sum = 0;
  for (let i = 0; i < left.length; i++) sum += left[i]! * right[i]!;
  return sum;
}
