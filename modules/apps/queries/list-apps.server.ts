'use server';

import { cache } from '@webjsdev/server';
import { plainLead } from '#modules/apps/parse.ts';
import { iconSrc, listings } from '#modules/catalog/read.server.ts';
import type { AppList, Category, SearchHit } from '#modules/apps/types.ts';

const PAGE_SIZE = 48;

export const listApps = cache(buildList, { key: 'apps-list', ttl: 600 });
export const topCategories = cache(buildCategories, { key: 'apps-categories', ttl: 3600 });

async function buildList(category: string, page: number): Promise<AppList> {
  const matched = listings().filter((row) => {
    if (!row.name) return false;
    if (!category) return true;
    return row.categories.includes(category);
  });
  const slice = matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const apps: SearchHit[] = slice.map((row) => ({
    ident: row.appId,
    name: row.name,
    icon: iconSrc(row.icon, row.iconUrl),
    summary: row.summary || plainLead(row.content),
  }));
  return { apps, total: matched.length, page, pages: Math.max(1, Math.ceil(matched.length / PAGE_SIZE)) };
}

async function buildCategories(limit: number): Promise<Category[]> {
  const counts = new Map<string, number>();
  for (const row of listings()) {
    for (const slug of new Set(row.categories)) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, limit)
    .map(([slug, count]) => ({ slug, count }));
}
