import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { textColumn } from '../../modules/apps/artifacts.server.ts';

test('about and security come from artifacts.db', () => {
  const dir = mkdtempSync(join(tmpdir(), 'artifacts-'));
  const db = new DatabaseSync(join(dir, 'artifacts.db'));
  db.exec(`
    CREATE TABLE app (
      id TEXT PRIMARY KEY,
      about TEXT NOT NULL DEFAULT '',
      security TEXT NOT NULL DEFAULT ''
    )
  `);
  db.prepare('INSERT INTO app (id, about, security) VALUES (?, ?, ?)').run(
    'com.example.app',
    'A wallet.\n',
    '"offline_capable","yes"\n',
  );
  assert.equal(textColumn(db, 'com.example.app', 'about'), 'A wallet.\n');
  assert.equal(textColumn(db, 'com.example.app', 'security'), '"offline_capable","yes"\n');
  assert.equal(textColumn(db, 'com.missing', 'about'), '');
  db.close();
  rmSync(dir, { recursive: true });
});
