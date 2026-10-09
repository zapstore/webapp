import { existsSync, mkdirSync, statSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { dirname, resolve } from 'node:path';

import { SCHEMA } from '#db/schema.server.ts';

let cachedPath = '';
let cached: DatabaseSync | undefined;

/** Read-only catalog. A missing file is an empty database, not the relay dump. */
export function catalog(): DatabaseSync {
  const path = catalogPath();
  const key = `${path}\0${catalogStamp(path)}`;
  if (cached && cachedPath === key) return cached;
  cached?.close();
  cached = existsSync(path) ? openAt(path, true) : empty();
  cachedPath = key;
  return cached;
}

export function catalogPath(env: NodeJS.ProcessEnv = process.env): string {
  const set = env.CATALOG_DB?.trim();
  if (set) return resolve(set);
  return resolve('data/catalog.db');
}

/** Opens the file for an import. Creates the parent directory and the schema. */
export function openCatalog(path: string): DatabaseSync {
  mkdirSync(dirname(path), { recursive: true });
  const db = openAt(path, false);
  migrate(db);
  return db;
}

export function catalogStamp(path = catalogPath()): string {
  if (!existsSync(path)) return '';
  const stat = statSync(path);
  return `${path}\0${stat.mtimeMs}\0${stat.size}`;
}

function openAt(path: string, readOnly: boolean): DatabaseSync {
  const db = new DatabaseSync(path, { readOnly });
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  if (!readOnly) migrate(db);
  return db;
}

function empty(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  return db;
}

function migrate(db: DatabaseSync): void {
  const version = db.prepare('PRAGMA user_version').get();
  const current = version && typeof version === 'object' ? Number(Reflect.get(version, 'user_version')) : 0;
  if (current === 2) return;
  if (current !== 0 && current !== 1) throw new Error(`unsupported catalog schema version ${current}`);
  if (current === 1) {
    db.exec('DROP TABLE IF EXISTS listings');
    db.exec('DROP TABLE IF EXISTS avatars');
    db.exec('DROP TABLE IF EXISTS replaceable');
    db.exec('DROP TABLE IF EXISTS bans');
    db.exec('DROP TABLE IF EXISTS catalog');
  }
  db.exec(SCHEMA);
  db.exec('PRAGMA user_version = 2');
}
