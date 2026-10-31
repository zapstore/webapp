import { existsSync, readdirSync, statSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { join, resolve } from 'node:path';

// The relay's databases, opened read-only. The relay is their only writer:
// the webapp sends every change to relay.sock. query_only refuses a write
// even if one slipped into a query here, and the deploy mounts the directory
// read-only as well.

type Row = Record<string, unknown>;

const open = new Map<string, DatabaseSync>();
const CANTOPEN = 14;

export function relayData(): string {
  const dir = process.env.DATA_DIR?.trim();
  return dir ? resolve(dir) : '';
}

// A read-only connection cannot open a WAL database until the relay has
// created its -shm file, so a stopped relay reads as unavailable.
function readOnly(path: string): DatabaseSync | null {
  if (!path) return null;
  const cached = open.get(path);
  if (cached) return cached;
  if (!existsSync(path)) return null;
  let db: DatabaseSync | undefined;
  try {
    db = new DatabaseSync(path, { readOnly: true });
    db.exec('PRAGMA query_only = ON');
    db.exec('PRAGMA busy_timeout = 3000');
    db.prepare('SELECT 1 FROM sqlite_master LIMIT 1').get();
  } catch (err) {
    db?.close();
    if (errcode(err) === CANTOPEN) return null;
    throw err;
  }
  open.set(path, db);
  return db;
}

function errcode(err: unknown): number {
  return typeof err === 'object' && err && 'errcode' in err ? Number(err.errcode) : 0;
}

export function relayDB(): DatabaseSync | null {
  const dir = relayData();
  return dir ? readOnly(join(dir, 'relay.db')) : null;
}

export function blossomDB(): DatabaseSync | null {
  const dir = relayData();
  return dir ? readOnly(join(dir, 'blossom.db')) : null;
}

export function indexerDB(): DatabaseSync | null {
  const dir = relayData();
  return dir ? readOnly(join(dir, 'indexer.db')) : null;
}

export function artifactsDB(): DatabaseSync | null {
  const dir = relayData();
  return dir ? readOnly(join(dir, 'artifacts.db')) : null;
}

export function analyticsDB(): DatabaseSync | null {
  const dir = relayData();
  return dir ? readOnly(join(dir, 'analytics.db')) : null;
}

export function rows(db: DatabaseSync, sql: string, ...params: (string | number)[]): Row[] {
  try {
    return db.prepare(sql).all(...params) as Row[];
  } catch (err) {
    if (errcode(err) === CANTOPEN) {
      for (const [path, cached] of open) if (cached === db) open.delete(path);
      db.close();
    }
    throw err;
  }
}

export function text(row: Row, key: string): string {
  const v = row[key];
  return typeof v === 'string' ? v : v == null ? '' : String(v);
}

export function int(row: Row, key: string): number {
  const v = row[key];
  return typeof v === 'number' ? v : typeof v === 'bigint' ? Number(v) : Number(v ?? 0) || 0;
}

export interface FileEntry {
  name: string;
  size: number;
  modified: number;
}

/** Files in a relay data subdirectory, such as bundles or snapshots. */
export function relayFiles(sub: 'bundles' | 'snapshots'): FileEntry[] {
  const dir = relayData();
  if (!dir) return [];
  const path = join(dir, sub);
  if (!existsSync(path)) return [];
  const out: FileEntry[] = [];
  for (const name of readdirSync(path)) {
    const stat = statSync(join(path, name));
    if (stat.isFile()) out.push({ name, size: stat.size, modified: Math.floor(stat.mtimeMs / 1000) });
  }
  return out;
}
