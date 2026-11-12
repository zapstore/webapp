import assert from 'node:assert/strict';
import { test } from 'node:test';

import { factPills, securityKeywords, securityProse, securityView, withoutLeadingId } from '../../modules/apps/facts.ts';

const file = JSON.stringify({
  facts: { google_services: false, tracking: true, offline_capable: false, source_available: true },
  notes: { tracking: 'Firebase Analytics sends usage.', source_available: 'MIT license.', camera: 'CAMERA used for QR codes.' },
  permissions: ['CAMERA', 'INTERNET', 'org.example.DYNAMIC_RECEIVER'],
  notice: 'Usage leaves the phone.',
  body: 'Internet is used to fetch video data.',
  keywords: ['nostr', 'zaps'],
  flags: [{ id: 'source_mismatch', note: 'Package is not in the source.' }, { id: 'later_flag', note: 'Unknown.' }],
});

test('pills follow the spec table, order, and tone', () => {
  assert.deepEqual(factPills(file), [
    { key: 'google_services', label: 'No Google services', tone: 'good' },
    { key: 'tracking', label: 'Shares data', tone: 'bad' },
    { key: 'source_available', label: 'Source available', tone: 'good' },
  ]);
});

test('source available carries an SPDX license and false reads No source', () => {
  assert.equal(securityView(file, 'MIT').pills.at(-1)?.label, 'Source available · MIT');
  assert.equal(securityView(file, 'See LICENSE file').pills.at(-1)?.label, 'Source available');
  const closed = JSON.stringify({ facts: { source_available: false, google_services: true } });
  assert.deepEqual(factPills(closed), [
    { key: 'google_services', label: 'Google services', tone: 'bad' },
    { key: 'source_available', label: 'No source', tone: 'bad' },
  ]);
});

test('an older open_source key reads as source_available', () => {
  assert.equal(factPills(JSON.stringify({ facts: { open_source: true } }))[0]?.label, 'Source available');
});

test('flags, permissions, and prose come from the file', () => {
  const view = securityView(file);
  assert.deepEqual(view.flags, [{ label: 'Differs from source', note: 'Package is not in the source.' }]);
  assert.deepEqual(view.permissions, [{ id: 'CAMERA', label: 'Camera', does: 'Take photos and record video', note: 'Used for QR codes.' }]);
  assert.equal(view.notice, 'Usage leaves the phone.');
  assert.equal(view.body, 'Internet is used to fetch video data.');
  assert.deepEqual(securityProse(file), { warnings: 'Usage leaves the phone.', body: 'Internet is used to fetch video data.' });
  assert.deepEqual(securityKeywords(file), ['nostr', 'zaps']);
});

test('a note that starts with a permission id drops it', () => {
  assert.equal(withoutLeadingId('ACCESS_FINE_LOCATION, ACCESS_BACKGROUND_LOCATION for maps.', 'ACCESS_FINE_LOCATION'), 'ACCESS_BACKGROUND_LOCATION for maps.');
  assert.equal(withoutLeadingId('No shown use.', 'CAMERA'), 'No shown use.');
});

test('text that is not a JSON file is empty', () => {
  assert.deepEqual(factPills('"camera","yes",""\n---\nCAMERA\n---\nprose'), []);
  assert.deepEqual(securityView('The app requests SYSTEM_ALERT_WINDOW.').permissions, []);
});

test('permissions drop the android.permission prefix, and kinds that share a label read once', () => {
  const view = securityView(JSON.stringify({ permissions: ['android.permission.READ_CONTACTS', 'WRITE_CONTACTS', 'android.permission.INTERNET', 'POST_NOTIFICATIONS'] }));
  assert.deepEqual(view.permissions.map((line) => [line.id, line.label, line.does]), [
    ['READ_CONTACTS', 'Contacts', 'Read and change your contacts'],
    ['POST_NOTIFICATIONS', 'Notifications', 'Send you notifications'],
  ]);
});
