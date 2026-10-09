'use server';

import { screenshotUrl } from '#modules/apps/cdn.server.ts';
import { renderMarkdown } from '#modules/apps/markdown.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { releaseFromApp } from '#modules/apps/release.ts';
import { iconSrc, listing } from '#modules/catalog/read.server.ts';
import type { AppDetail } from '#modules/apps/types.ts';

export async function findApp(ident: string): Promise<AppDetail | null> {
  const row = listing(ident);
  if (!row?.name) return null;
  const about = row.about.trim();
  const images = await Promise.all(row.images.map((src) => screenshotUrl(src, 420)));
  return {
    ident: row.appId,
    name: row.name,
    icon: iconSrc(row.icon, row.iconUrl),
    summary: row.summary || plainLead(row.content),
    about: about ? renderMarkdown(about) : (row.content.trim() ? renderMarkdown(row.content) : ''),
    images,
    repository: row.repository,
    website: row.website,
    license: row.license,
    categories: row.categories,
    arches: row.arches,
    release: releaseFromApp(row),
  };
}
