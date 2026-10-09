import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../..');

let db: DatabaseSync | null | undefined;

/** Steroid's database: `ARTIFACTS_DB`, else `DATA_DIR/artifacts.db`, else the steroid test data. */
export function artifactsDb(): DatabaseSync | null {
  if (db !== undefined) return db;
  const path = artifactsPath();
  if (!path || !existsSync(path)) {
    db = null;
    return null;
  }
  db = new DatabaseSync(path, { readOnly: true });
  return db;
}

export function artifactsPath(): string | null {
  const explicit = process.env.ARTIFACTS_DB?.trim();
  if (explicit) return resolve(explicit);
  const data = process.env.DATA_DIR?.trim();
  if (data) return resolve(data, 'artifacts.db');
  const local = resolve(repo, 'steroid/testdata/artifacts.db');
  return existsSync(local) ? local : null;
}

export function safeAppId(appId: string): boolean {
  return appId !== '' && appId === appId.split(/[/\\]/)[0] && !appId.includes('..');
}

/** One artifact column as text, or '' when the app has none. */
export function readArtifact(appId: string, name: 'about' | 'security'): string {
  const database = artifactsDb();
  if (!database || !safeAppId(appId)) return '';
  return textColumn(database, appId, name).trim();
}

export function textColumn(database: DatabaseSync, appId: string, name: 'about' | 'security'): string {
  const row = database.prepare(`SELECT ${name} AS value FROM app WHERE id = ?`).get(appId);
  return text(row, 'value');
}

export function artifactBytes(value: unknown): Uint8Array | null {
  if (value instanceof Uint8Array) return value;
  return null;
}

function text(raw: unknown, key: string): string {
  if (!raw || typeof raw !== 'object') return '';
  const value = Reflect.get(raw, key);
  return typeof value === 'string' ? value : '';
}
