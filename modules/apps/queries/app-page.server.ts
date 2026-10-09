'use server';

import { cache } from '@webjsdev/server';
import { catalogPubkey } from '#modules/apps/catalog.server.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { findApp } from '#modules/apps/queries/find-app.server.ts';
import { renderMarkdown } from '#modules/apps/markdown.ts';
import { iconSrc, listing, listings, profileEvent } from '#modules/catalog/read.server.ts';
import { loadSocial } from '#modules/catalog/social.server.ts';
import type { AppPage, Publisher, ReleaseNote, SearchHit } from '#modules/apps/types.ts';

export const appPage = cache(buildAppPage, { key: 'app-page', ttl: 600 });

async function buildAppPage(ident: string): Promise<AppPage | null> {
  const app = await findApp(ident);
  const row = listing(ident);
  if (!app || !row) return null;
  const catalog = catalogPubkey();
  const pubkey = row.pubkey.toLowerCase();
  const social = await loadSocial(ident, catalog, pubkey, row.certificate);

  return {
    ...app,
    publisher: publisher(catalog, pubkey, ident),
    certificates: row.certificateCount,
    releases: releaseNote(row),
    zaps: social.zaps,
    comments: social.comments,
    commentCount: social.commentCount,
    sources: row.sources,
    related: related(app.categories, ident),
  };
}

function publisher(catalog: string, pubkey: string, ident: string): Publisher {
  if (pubkey === catalog) {
    return ident.startsWith('dev.zapstore.')
      ? { name: 'Zapstore', about: 'Published and signed by the Zapstore developers.', indexed: false }
      : { name: 'Zapstore indexer', about: 'Tracked from the developer’s own release source. The developer hasn’t claimed this listing yet.', indexed: true };
  }
  const profile = readProfile(pubkey);
  return {
    name: profile.name || `${pubkey.slice(0, 8)}…`,
    about: profile.about ? plainLead(profile.about) : 'Published and signed with the developer’s own key.',
    indexed: false,
  };
}

function readProfile(pubkey: string): { name: string; about: string } {
  const event = profileEvent(pubkey);
  if (!event) return { name: '', about: '' };
  try {
    const parsed: unknown = JSON.parse(event.content);
    if (!parsed || typeof parsed !== 'object') return { name: '', about: '' };
    const field = (key: string) => {
      const value = Reflect.get(parsed, key);
      return typeof value === 'string' ? value.trim() : '';
    };
    return { name: field('display_name') || field('name'), about: field('about') };
  } catch {
    return { name: '', about: '' };
  }
}

function releaseNote(row: { version: string; releaseDate: number; releaseNotes: string }): ReleaseNote[] {
  if (!row.version) return [];
  const content = row.releaseNotes.trim();
  return [{ version: row.version, date: row.releaseDate, notes: content ? renderMarkdown(content) : '' }];
}

function related(categories: string[], ident: string): SearchHit[] {
  const category = categories[0];
  if (!category) return [];
  const hits: SearchHit[] = [];
  for (const row of listings()) {
    if (row.appId === ident || !row.name || !row.categories.includes(category)) continue;
    const icon = iconSrc(row.icon, row.iconUrl);
    if (!icon) continue;
    hits.push({
      ident: row.appId,
      name: row.name,
      icon,
      summary: row.summary || plainLead(row.content),
    });
    if (hits.length === 6) break;
  }
  return hits;
}
