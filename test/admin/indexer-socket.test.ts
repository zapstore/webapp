import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:net';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { indexerCommand, indexerSocketPath } from '../../modules/admin/indexer-socket.server.ts';

// A unix socket path holds about 104 bytes; the OS temp dir on macOS is longer.
const dir = mkdtempSync('/tmp/zsi');
const servers: Server[] = [];
after(() => {
  for (const s of servers) s.close();
  rmSync(dir, { recursive: true, force: true });
});

function indexer(name: string, answer: (line: string) => string): string {
  const path = join(dir, name);
  const server = createServer((conn) => {
    let buffer = '';
    conn.setEncoding('utf8');
    conn.on('data', (chunk: string) => {
      buffer += chunk;
      const end = buffer.indexOf('\n');
      if (end >= 0) conn.end(`${answer(buffer.slice(0, end))}\n`);
    });
  });
  servers.push(server);
  server.listen(path);
  return path;
}

function withSocket<T>(path: string, run: () => Promise<T>): Promise<T> {
  const was = process.env.INDEXER_SOCKET_PATH;
  process.env.INDEXER_SOCKET_PATH = path;
  return run().finally(() => {
    if (was === undefined) delete process.env.INDEXER_SOCKET_PATH;
    else process.env.INDEXER_SOCKET_PATH = was;
  });
}

test('the socket path comes from INDEXER_SOCKET_PATH, then DATA_DIR', () => {
  const env = { socket: process.env.INDEXER_SOCKET_PATH, data: process.env.DATA_DIR };
  try {
    process.env.INDEXER_SOCKET_PATH = '/run/x/indexer.sock';
    assert.equal(indexerSocketPath(), '/run/x/indexer.sock');
    delete process.env.INDEXER_SOCKET_PATH;
    process.env.DATA_DIR = '/var/lib/data';
    assert.equal(indexerSocketPath(), '/var/lib/data/indexer.sock');
    delete process.env.DATA_DIR;
    assert.equal(indexerSocketPath(), '');
  } finally {
    for (const [key, value] of [['INDEXER_SOCKET_PATH', env.socket], ['DATA_DIR', env.data]] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('a command is one JSON line and the reply is the indexer job', async () => {
  const seen: string[] = [];
  const path = indexer('ok.sock', (line) => {
    seen.push(line);
    return '{"ok":true,"job":{"app":"com.example","running":true,"started":1793300000}}';
  });
  const reply = await withSocket(path, () => indexerCommand('publish', 'com.example'));
  assert.deepEqual(seen.map((l) => JSON.parse(l)), [{ op: 'publish', app: 'com.example' }]);
  assert.deepEqual(reply, { ok: true, job: { app: 'com.example', running: true, started: 1793300000 } });
});

test('an indexer refusal comes back as an error', async () => {
  const path = indexer('no.sock', () => '{"ok":false,"error":"the indexer does not track this app"}');
  const reply = await withSocket(path, () => indexerCommand('publish', 'com.other'));
  assert.deepEqual(reply, { ok: false, error: 'the indexer does not track this app' });
});

test('a missing socket names the indexer, not the relay', async () => {
  const reply = await withSocket(join(dir, 'missing.sock'), () => indexerCommand('status', 'com.example'));
  assert.equal(reply.ok, false);
  assert.match(reply.error ?? '', /indexer socket .* does not exist\. Is the indexer running\?/);
});

test('an unset socket is not configured', async () => {
  const env = { socket: process.env.INDEXER_SOCKET_PATH, data: process.env.DATA_DIR };
  delete process.env.INDEXER_SOCKET_PATH;
  delete process.env.DATA_DIR;
  try {
    assert.deepEqual(await indexerCommand('status', 'com.example'), { ok: false, error: 'The indexer socket is not configured.' });
  } finally {
    if (env.socket !== undefined) process.env.INDEXER_SOCKET_PATH = env.socket;
    if (env.data !== undefined) process.env.DATA_DIR = env.data;
  }
});
