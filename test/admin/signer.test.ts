import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { bytesToHex } from '../../lib/vendor/noble.browser.js';
import { randomSecret } from '../../lib/utils/nostr/event.ts';
import { forgetSigner, rememberConnect, restoreSigner } from '../../lib/utils/nostr/signer.ts';

const KEY = 'zapstore-admin-signer';

function memory(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key) {
      return data.get(key) ?? null;
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
    removeItem(key) {
      data.delete(key);
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
  };
}

let opened = 0;

class FakeSocket {
  readyState = 1;
  constructor() {
    opened++;
  }
  addEventListener(type: string, fn: () => void) {
    if (type === 'open') fn();
  }
  send() {}
  close() {}
}

const prior = {
  local: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'),
  session: Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage'),
  ws: globalThis.WebSocket,
};

const secret = bytesToHex(randomSecret());
const user = 'ab'.repeat(32);
const session = { client: secret, remote: 'cd'.repeat(32), relays: ['wss://relay.example'], user };

before(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: memory(), configurable: true, writable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: memory(), configurable: true, writable: true });
  globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
});

after(() => {
  if (prior.local) Object.defineProperty(globalThis, 'localStorage', prior.local);
  if (prior.session) Object.defineProperty(globalThis, 'sessionStorage', prior.session);
  globalThis.WebSocket = prior.ws;
});

function reset() {
  opened = 0;
  localStorage.clear();
  sessionStorage.clear();
}

test('a pairing saved at sign-in is still there after this tab is gone', async () => {
  reset();
  rememberConnect(session);
  const stored = JSON.parse(localStorage.getItem(KEY) ?? '');
  const now = Math.floor(Date.now() / 1000);
  assert.equal(stored.type, 'connect');
  assert.equal(stored.user, user);
  assert.ok(stored.expires >= now + 12 * 60 * 60 - 5);
  assert.ok(stored.expires <= now + 12 * 60 * 60 + 5);

  sessionStorage.clear();
  const restored = await restoreSigner();
  assert.equal(restored?.user, user);
  assert.equal(opened, 1);
  restored?.signer.close();
});

test('a tab that signed in before the pairing was shared can still sign', async () => {
  reset();
  sessionStorage.setItem(KEY, JSON.stringify({ type: 'connect', ...session }));
  const restored = await restoreSigner();
  assert.equal(restored?.user, user);
  restored?.signer.close();
});

test('an expired pairing is dropped and does not open a relay', async () => {
  reset();
  localStorage.setItem(KEY, JSON.stringify({ type: 'connect', ...session, expires: 1 }));
  assert.equal(await restoreSigner(), null);
  assert.equal(localStorage.getItem(KEY), null);
  assert.equal(opened, 0);
});

test('sign-out forgets the pairing in both stores', () => {
  reset();
  rememberConnect(session);
  assert.ok(localStorage.getItem(KEY));
  assert.ok(sessionStorage.getItem(KEY));
  forgetSigner();
  assert.equal(localStorage.getItem(KEY), null);
  assert.equal(sessionStorage.getItem(KEY), null);
});
