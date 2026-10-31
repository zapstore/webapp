import { createConnection } from 'node:net';
import { join } from 'node:path';
import type { NostrEvent } from '#modules/catalog/event.server.ts';
import type { JobView } from './types.ts';
import type { Args, Op } from './utils/command.ts';

export interface SocketReply {
  ok: boolean;
  error?: string;
  message?: string;
  allowed?: string[];
  jobs?: JobView[];
  job?: JobView;
}

type Read = { op: 'jobs'; kind?: string; target?: string };
type Write = { op: Op; event: NostrEvent } & Args;

export function socketPath(): string {
  if (process.env.RELAY_SOCKET_PATH) return process.env.RELAY_SOCKET_PATH;
  if (process.env.DATA_DIR) return join(process.env.DATA_DIR, 'relay.sock');
  return '';
}

function unreachable(name: string, path: string, code: string | undefined): string {
  switch (code) {
    case 'ENOENT':
      return `The ${name} socket ${path} does not exist. Is the ${name} running?`;
    case 'EACCES':
    case 'EPERM':
      return `The webapp may not open ${path}. Its user needs the socket's group (zapstore-admin).`;
    case 'ECONNREFUSED':
      return `Nothing is listening on ${path}. The ${name} may be restarting.`;
    default:
      return `The ${name} socket ${path} is not reachable${code ? ` (${code})` : ''}.`;
  }
}

/** One command, one reply. The relay is the only writer; this is the webapp's only write path. */
export function relayCommand(cmd: Read | Write, timeout = 20_000): Promise<SocketReply> {
  return exchange('relay', socketPath(), cmd, timeout);
}

/** One JSON line out, one JSON line back, over a Unix socket. Never rejects. */
export function exchange<T extends { ok: boolean; error?: string }>(
  name: string,
  path: string,
  cmd: object,
  timeout = 20_000,
): Promise<T | { ok: false; error: string }> {
  if (!path) return Promise.resolve({ ok: false, error: `The ${name} socket is not configured.` });
  return new Promise((resolve) => {
    let buffer = '';
    let settled = false;
    const finish = (reply: T | { ok: false; error: string }) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(reply);
    };
    const socket = createConnection(path, () => socket.write(`${JSON.stringify(cmd)}\n`));
    socket.setEncoding('utf8');
    socket.setTimeout(timeout, () => finish({ ok: false, error: `The ${name} did not answer.` }));
    socket.on('data', (chunk: string) => {
      buffer += chunk;
      if (buffer.length > 4 << 20) return finish({ ok: false, error: `The ${name} reply is too large.` });
      const end = buffer.indexOf('\n');
      if (end < 0) return;
      try {
        const reply = JSON.parse(buffer.slice(0, end));
        finish(typeof reply === 'object' && reply ? (reply as T) : { ok: false, error: `The ${name} reply is invalid.` });
      } catch {
        finish({ ok: false, error: `The ${name} reply is invalid.` });
      }
    });
    socket.on('error', (err: NodeJS.ErrnoException) => {
      console.error(`admin: ${name} socket ${path}: ${err.code ?? err.message}`);
      finish({ ok: false, error: unreachable(name, path, err.code) });
    });
    socket.on('end', () => finish({ ok: false, error: `The ${name} closed the socket.` }));
  });
}
