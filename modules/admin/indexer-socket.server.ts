import { join } from 'node:path';
import type { IndexerJob } from './types.ts';
import { exchange } from './socket.server.ts';

export interface IndexerReply {
  ok: boolean;
  error?: string;
  job?: IndexerJob;
}

export function indexerSocketPath(): string {
  if (process.env.INDEXER_SOCKET_PATH) return process.env.INDEXER_SOCKET_PATH;
  if (process.env.DATA_DIR) return join(process.env.DATA_DIR, 'indexer.sock');
  return '';
}

/**
 * One command to the indexer. The indexer trusts the socket's file permissions,
 * so the caller must have checked the session: only an admin may send `publish`.
 */
export function indexerCommand(op: 'publish' | 'status', app: string): Promise<IndexerReply> {
  return exchange<IndexerReply>('indexer', indexerSocketPath(), { op, app });
}
