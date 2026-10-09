'use server';

import { cache } from '@webjsdev/server';
import { relay } from '#db/connection.server.ts';
import { iconUrl, onBunny } from '#modules/apps/cdn.server.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { httpsOnly, readTags, tagValue } from '#modules/apps/tags.ts';
import type { AppList, Category, SearchHit } from '#modules/apps/types.ts';

const PAGE_SIZE = 48;

/** Newest listing per app, optionally limited to one category, ordered by its latest release. */
const LATEST = (filtered: boolean) => `
  WITH latest AS (
    SELECT d.value AS ident, e.content AS content, CAST(e.tags AS TEXT) AS tags,
      row_number() OVER (PARTITION BY d.value ORDER BY e.created_at DESC) AS rn
    FROM events e
    JOIN tags d ON d.event_id = e.id AND d.key = 'd'
    ${filtered ? `JOIN tags c ON c.event_id = e.id AND c.key = 't' AND c.value = ?` : ''}
    WHERE e.kind = 32267
  ),
  released AS (
    SELECT t.value AS ident, max(e.created_at) AS last
    FROM tags t JOIN events e ON e.id = t.event_id
    WHERE t.key = 'i' AND e.kind = 30063
    GROUP BY t.value
  )
  SELECT l.ident AS ident, l.content AS content, l.tags AS tags, count(*) OVER () AS total
  FROM latest l LEFT JOIN released r ON r.ident = l.ident
  WHERE l.rn = 1
  ORDER BY r.last IS NULL, r.last DESC
  LIMIT ? OFFSET ?
`;

const CATEGORIES = `
  SELECT c.value AS slug, count(DISTINCT d.value) AS count
  FROM events e
  JOIN tags c ON c.event_id = e.id AND c.key = 't'
  JOIN tags d ON d.event_id = e.id AND d.key = 'd'
  WHERE e.kind = 32267
  GROUP BY c.value
  ORDER BY count DESC
  LIMIT ?
`;

export const listApps = cache(buildList, { key: 'apps-list', ttl: 600 });
export const topCategories = cache(buildCategories, { key: 'apps-categories', ttl: 3600 });

async function buildList(category: string, page: number): Promise<AppList> {
  const offset = (page - 1) * PAGE_SIZE;
  const args = category ? [category, PAGE_SIZE, offset] : [PAGE_SIZE, offset];
  const rows = relay().prepare(LATEST(Boolean(category))).all(...args);

  let total = 0;
  const parsed: SearchHit[] = [];
  for (const raw of rows) {
    total = num(raw, 'total');
    const tags = readTags(text(raw, 'tags'));
    if (!tags) continue;
    const name = tagValue(tags, 'name');
    if (!name) continue;
    parsed.push({
      ident: text(raw, 'ident'),
      name,
      icon: httpsOnly(tagValue(tags, 'icon')),
      summary: tagValue(tags, 'summary') || plainLead(text(raw, 'content')),
    });
  }
  const apps = await Promise.all(parsed.map(async (app) => {
    const icon = await iconUrl(app.icon);
    return { ...app, icon: onBunny(icon) ? icon : '' };
  }));
  return { apps, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

async function buildCategories(limit: number): Promise<Category[]> {
  return relay().prepare(CATEGORIES).all(limit).map((raw) => ({ slug: text(raw, 'slug'), count: num(raw, 'count') }));
}

function text(raw: unknown, key: string): string {
  if (!raw || typeof raw !== 'object') return '';
  const value = Reflect.get(raw, key);
  return typeof value === 'string' ? value : '';
}

function num(raw: unknown, key: string): number {
  if (!raw || typeof raw !== 'object') return 0;
  const value = Reflect.get(raw, key);
  return typeof value === 'number' ? value : 0;
}
