'use server';

import { screenshotUrl } from '#modules/apps/cdn.server.ts';
import { renderMarkdown } from '#modules/apps/markdown.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { releaseFromApp } from '#modules/apps/release.ts';
import { mentionNames } from '#modules/catalog/mentions.server.ts';
import { iconSrc, listing, type CatalogApp } from '#modules/catalog/read.server.ts';
import type { AppDetail } from '#modules/apps/types.ts';

export async function findApp(ident: string): Promise<AppDetail | null> {
  const row = await listing(ident);
  return row ? appDetail(row, await mentionNames([row.about, row.content])) : null;
}

function appDetail(row: CatalogApp, names: Record<string, string>): AppDetail | null {
  if (!row.name) return null;
  const about = row.about.trim();
  const images = row.images.map((src) => screenshotUrl(src));
  return {
    ident: row.appId,
    name: row.name,
    icon: iconSrc(row.icon, row.iconUrl),
    summary: row.summary || plainLead(row.content),
    about: about ? renderMarkdown(about, false, names) : (row.content.trim() ? renderMarkdown(row.content, false, names) : ''),
    aboutFromApk: Boolean(about),
    listingAbout: about && row.content.trim() ? renderMarkdown(row.content, false, names) : '',
    images,
    repository: row.repository,
    website: row.website,
    license: row.license,
    tags: row.tags,
    arches: row.arches,
    release: releaseFromApp(row),
  };
}
