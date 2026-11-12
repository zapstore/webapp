import assert from 'node:assert/strict';
import { test } from 'node:test';

import { finalizeEvent, publicKeyOf, randomSecret } from '../../lib/utils/nostr/event.ts';
import { newChallenge, readSessionValue, sameOrigin, sessionValue, spendChallenge } from '../../modules/admin/session.server.ts';
import { checkSignIn } from '../../modules/admin/sign-in.server.ts';
import { commandTemplate } from '../../modules/admin/utils/command.ts';

const adminSecret = randomSecret();
const admin = publicKeyOf(adminSecret);
const viewer = 'b'.repeat(64);

process.env.ADMIN_PUBKEYS = admin;
process.env.VIEWER_PUBKEYS = viewer;
process.env.SESSION_SECRET = 's'.repeat(40);

test('a session value carries the role from env and expires', () => {
  const at = 1_800_000_000;
  const value = sessionValue(admin, at);
  assert.equal(readSessionValue(value, at)?.role, 'admin');
  assert.equal(readSessionValue(sessionValue(viewer, at), at)?.role, 'viewer');
  assert.equal(readSessionValue(value, at + 13 * 3600), null, 'expired');

  const [pubkey, expires, sig] = value.split('.');
  assert.equal(readSessionValue(`${pubkey}.${Number(expires) + 3600}.${sig}`, at), null, 'extended');
  assert.equal(readSessionValue(`${viewer}.${expires}.${sig}`, at), null, 'other key');

  process.env.ADMIN_PUBKEYS = 'c'.repeat(64);
  assert.equal(readSessionValue(value, at)?.role, 'user', 'demoted by env');
  process.env.ADMIN_PUBKEYS = admin;
  assert.equal(readSessionValue(sessionValue('d'.repeat(64), at), at)?.role, 'user', 'any key signs in');

  process.env.SESSION_SECRET = 'short';
  assert.equal(readSessionValue(value, at), null, 'sign-in off without a secret');
  process.env.SESSION_SECRET = 's'.repeat(40);
});

test('a challenge works once and expires', () => {
  const at = 1_800_000_000;
  const c = newChallenge(at);
  assert.equal(spendChallenge(c, at + 10), true);
  assert.equal(spendChallenge(c, at + 11), false, 'reused');
  assert.equal(spendChallenge(newChallenge(at), at + 301), false, 'expired');
  assert.equal(spendChallenge(c.replace(/.$/, (x) => (x === '0' ? '1' : '0')), at), false, 'forged');
});

function signIn(at: number, overrides: { u?: string; method?: string; challenge?: string } = {}) {
  const tags = [
    ['u', overrides.u ?? 'https://zapstore.dev/dashboard/api/session'],
    ['method', overrides.method ?? 'POST'],
    ['challenge', overrides.challenge ?? newChallenge(at)],
  ];
  return JSON.stringify(finalizeEvent({ kind: 27235, created_at: at, tags, content: '' }, adminSecret));
}

test('sign-in accepts only a fresh, site-bound NIP-98 event', () => {
  const at = Math.floor(Date.now() / 1000);
  assert.deepEqual(checkSignIn(signIn(at), 'zapstore.dev', at), { pubkey: admin });
  assert.ok('error' in checkSignIn(signIn(at), 'evil.example', at), 'other host');
  assert.ok('error' in checkSignIn(signIn(at, { method: 'GET' }), 'zapstore.dev', at), 'method');
  assert.ok('error' in checkSignIn(signIn(at, { u: 'https://zapstore.dev/dashboard/api/action' }), 'zapstore.dev', at), 'path');
  assert.ok('error' in checkSignIn(signIn(at - 120), 'zapstore.dev', at), 'stale');
  assert.ok('error' in checkSignIn(signIn(at, { challenge: 'x.y.z' }), 'zapstore.dev', at), 'challenge');

  const command = finalizeEvent(commandTemplate('1'.repeat(64), 'allow', { id: viewer }, at), adminSecret);
  assert.ok('error' in checkSignIn(JSON.stringify(command), 'zapstore.dev', at), 'a command is not a sign-in');
});

test('only same-origin requests pass', () => {
  const req = (headers: Record<string, string>) => new Request('https://zapstore.dev/dashboard/api/action', { method: 'POST', headers });
  assert.equal(sameOrigin(req({ 'sec-fetch-site': 'same-origin' })), true);
  assert.equal(sameOrigin(req({ 'sec-fetch-site': 'same-site' })), false);
  assert.equal(sameOrigin(req({ origin: 'https://zapstore.dev' })), true);
  assert.equal(sameOrigin(req({ origin: 'https://evil.example' })), false);
  assert.equal(sameOrigin(req({})), false);
});
