import assert from 'node:assert/strict';
import { test } from 'node:test';

import { issuesOf, planOf } from '../../modules/admin/utils/enrich-report.ts';

// A real note, as steroid's noteLines writes it: the reasons first, the
// plan and ok context last.
const NOTE = [
  'degraded icon: no icon in the APK, took the listing picture',
  'fail clone: git ls-remote -- nostr://naddr1qqx8: exit status 128: failed to get refs from git server',
  'fail scan: not run',
  'plan clone apk scan icon about security vector',
  'ok   apk about security vector',
].join('\n');

test('a note splits into the stages that broke, failures first', () => {
  const issues = issuesOf(NOTE);
  assert.deepEqual(issues.map((i) => [i.kind, i.stage]), [
    ['fail', 'clone'],
    ['fail', 'scan'],
    ['degraded', 'icon'],
  ]);
  // A git error is mostly colons; only the stage's own colon is a separator.
  assert.equal(issues[0]?.detail, 'git ls-remote -- nostr://naddr1qqx8: exit status 128: failed to get refs from git server');
  assert.equal(issues[1]?.detail, 'not run');
  assert.equal(issues[2]?.detail, 'no icon in the APK, took the listing picture');
});

test('the plan and ok lines are context, not issues', () => {
  assert.deepEqual(planOf(NOTE), [
    'plan clone apk scan icon about security vector',
    'ok   apk about security vector',
  ]);
  assert.deepEqual(planOf('fail about: empty'), []);
});

test('a clean run and an empty note have nothing to report', () => {
  assert.deepEqual(issuesOf(''), []);
  assert.deepEqual(issuesOf('plan about vector\nok   about vector'), []);
});

test('a stage line with no reason keeps the stage', () => {
  assert.deepEqual(issuesOf('fail panic'), [{ kind: 'fail', stage: 'panic', detail: '' }]);
});

// Every note already in artifacts.db was written before steroid prefixed its
// lines: a bare `stage: reason` and nothing else. The run's quality is the
// only thing left that says whether the stage fell back or gave up.
test('a note from before the prefixes takes its kind from the run quality', () => {
  const note = 'vector: written from the listing text, the README could not be read';
  assert.deepEqual(issuesOf(note, 'degraded'), [
    { kind: 'degraded', stage: 'vector', detail: 'written from the listing text, the README could not be read' },
  ]);
  assert.deepEqual(issuesOf('about: empty', 'failed'), [{ kind: 'fail', stage: 'about', detail: 'empty' }]);
  assert.deepEqual(planOf(note), []);
});

test('a prefixed line keeps its own kind even when the run quality disagrees', () => {
  assert.deepEqual(issuesOf('degraded icon: took the listing picture', 'failed'), [
    { kind: 'degraded', stage: 'icon', detail: 'took the listing picture' },
  ]);
});
