import assert from 'node:assert/strict';
import { test } from 'node:test';

import { factPills } from '../../modules/apps/facts.ts';

const csv = `
"google_services","yes",""
"tracking","yes","Firebase Analytics sends usage."
"offline_capable","no",""
"open_source","yes","Apache-2.0"
"e2ee","yes",""
"camera","yes","CAMERA. No shown use."
`.trim();

test('pills come from the fact CSV inside security', () => {
  const security = `${csv}\n---\nCAMERA\n---\nThe camera has no shown use.`;
  assert.deepEqual(factPills(security), [
    { label: 'Google services', good: true },
    { label: 'Tracking', good: true },
    { label: 'Open source', good: true },
    { label: 'E2EE', good: true },
  ]);
});

test('a facts file on its own is not pills', () => {
  assert.deepEqual(factPills(csv), []);
  assert.deepEqual(factPills('The app requests SYSTEM_ALERT_WINDOW.'), []);
});
