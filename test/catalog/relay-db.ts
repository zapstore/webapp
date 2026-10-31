import { mkdtempSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { NostrEvent } from '../../modules/catalog/event.server.ts';

/**
 * A relay data directory whose relay.db holds events and their tags.
 * Returns the directory.
 */
export function relayDir(events: NostrEvent[]): string {
  const dir = mkdtempSync(join(tmpdir(), 'zapstore-relay-'));
  const db = new DatabaseSync(join(dir, 'relay.db'));
  db.exec(`
    CREATE TABLE events (id TEXT PRIMARY KEY, pubkey TEXT, created_at INTEGER, kind INTEGER, tags JSONB, content TEXT, sig TEXT);
    CREATE TABLE tags (event_id TEXT, key TEXT, value TEXT);
  `);
  const event = db.prepare('INSERT INTO events (id, pubkey, created_at, kind, tags, content, sig) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const tag = db.prepare('INSERT INTO tags VALUES (?, ?, ?)');
  for (const e of events) {
    event.run(e.id, e.pubkey, e.created_at, e.kind, JSON.stringify(e.tags), e.content, e.sig);
    for (const [key, value] of e.tags) if (key && value !== undefined) tag.run(e.id, key, value);
  }
  db.close();
  return dir;
}
