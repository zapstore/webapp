import { renderMarkdown } from '#modules/apps/markdown.ts';
import { httpsOnly, readTags, tagValue, tagValues } from '#modules/apps/tags.ts';
import type { AppDetail } from '#modules/apps/types.ts';

export function parseDetail(tagsJson: string, content: string): Omit<AppDetail, 'release'> | null {
  const tags = readTags(tagsJson);
  if (!tags) return null;
  const name = tagValue(tags, 'name');
  const ident = tagValue(tags, 'd');
  if (!name || !ident) return null;

  const tagged = collapse(tagValue(tags, 'summary'));
  const source = content.trim();

  return {
    ident,
    name,
    icon: httpsOnly(tagValue(tags, 'icon')),
    summary: tagged || plainLead(source),
    about: source ? renderMarkdown(source) : '',
    aboutFromApk: false,
    listingAbout: '',
    images: tagValues(tags, 'image').map(httpsOnly).filter(Boolean),
    repository: httpsOnly(tagValue(tags, 'repository')),
    website: httpsOnly(tagValue(tags, 'url')),
    license: tagValue(tags, 'license'),
    tags: [...new Set(tagValues(tags, 't').map((tag) => tag.toLowerCase()))],
    arches: tagValues(tags, 'f').map((name) => name.replace(/^android-/, '')),
  };
}

export function plainLead(content: string, max = 180): string {
  const first = content.split(/\n\s*\n/)[0] ?? '';
  const flat = first
    .replace(/^#{1,6}\s+/, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > 40 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
