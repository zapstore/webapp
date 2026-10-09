import { DatabaseSync } from 'node:sqlite';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const fixturesDir = resolve('../tests/fixtures');

let db: DatabaseSync | undefined;

export function relay(): DatabaseSync {
  if (!db) db = new DatabaseSync(immutableUrl(databasePath()));
  return db;
}

// A relay dump is a WAL snapshot and ships without -wal/-shm files. Opening it
// read-only defers failure to the first prepare ("unable to open database file").
// immutable=1 reads the snapshot in place and leaves the fixture unchanged.
function immutableUrl(path: string): string {
  const url = pathToFileURL(path);
  url.searchParams.set('immutable', '1');
  return url.href;
}

function databasePath(): string {
  const url = process.env.DATABASE_URL;
  if (url) {
    const path = url.startsWith('file:') ? url.slice('file:'.length).replace(/^\/\//, '') : url;
    return resolve(path);
  }
  const names = readdirSync(fixturesDir)
    .filter((name) => name.startsWith('relay-') && name.endsWith('.db'))
    .sort();
  const newest = names.at(-1);
  if (!newest) throw new Error(`${fixturesDir} has no relay-YYYY-MM-DD.db`);
  return resolve(fixturesDir, newest);
}
