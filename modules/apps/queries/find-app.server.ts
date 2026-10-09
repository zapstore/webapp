'use server';

import { relay } from '#db/connection.server.ts';
import { iconUrl, screenshotUrl } from '#modules/apps/cdn.server.ts';
import { parseDetail } from '#modules/apps/parse.ts';
import { releaseFacts } from '#modules/apps/release.ts';
import { eventRow } from '#modules/apps/row.ts';
import type { AppDetail } from '#modules/apps/types.ts';

const BY_IDENT = `
  SELECT e.content AS content, CAST(e.tags AS TEXT) AS tags
  FROM tags t
  JOIN events e ON e.id = t.event_id
  WHERE t.key = 'd' AND t.value = ? AND e.kind = 32267
  ORDER BY e.created_at DESC
  LIMIT 1
`;

const LATEST_OF_KIND = `
  SELECT e.content AS content, CAST(e.tags AS TEXT) AS tags
  FROM tags t
  JOIN events e ON e.id = t.event_id
  WHERE t.key = 'i' AND t.value = ? AND e.kind = ?
  ORDER BY e.created_at DESC
  LIMIT 1
`;

const RELEASE_COUNT = `
  SELECT count(*) AS n
  FROM tags t
  JOIN events e ON e.id = t.event_id
  WHERE t.key = 'i' AND t.value = ? AND e.kind = 30063
`;

export async function findApp(ident: string): Promise<AppDetail | null> {
  const db = relay();
  const row = eventRow(db.prepare(BY_IDENT).get(ident));
  if (!row) return null;
  const detail = parseDetail(row.tags, row.content);
  if (!detail) return null;

  const release = eventRow(db.prepare(LATEST_OF_KIND).get(ident, 30063));
  const asset = eventRow(db.prepare(LATEST_OF_KIND).get(ident, 3063));
  const [icon, images] = await Promise.all([
    iconUrl(detail.icon),
    Promise.all(detail.images.map((src) => screenshotUrl(src, 420))),
  ]);
  return {
    ...detail,
    icon,
    images,
    release: releaseFacts(release?.tags ?? '', asset?.tags ?? '', countOf(db.prepare(RELEASE_COUNT).get(ident))),
  };
}

function countOf(raw: unknown): number {
  if (!raw || typeof raw !== 'object') return 0;
  const n = Reflect.get(raw, 'n');
  return typeof n === 'number' ? n : 0;
}
