import type { AppPage } from '#modules/apps/types.ts';

// An app's page for readers that are not browsers: a Markdown twin, and the schema.org description search engines read.
// Both are built from the same `AppPage` the HTML page renders, so they cannot drift from it.

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

/** Rendered HTML as Markdown-ish plain text: paragraphs, list items and links survive, markup does not. */
export function htmlToText(source: string): string {
  return source
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_all, href: string, label: string) => {
      const text = label.replace(/<[^>]*>/g, '').trim();
      return /^https?:/.test(href) && text && text !== href ? `[${text}](${href})` : text || href;
    })
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_all, level: string, text: string) => `\n\n${'#'.repeat(Math.max(3, Number(level) + 1))} ${text.replace(/<[^>]*>/g, '').trim()}\n\n`)
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<(br|\/p|\/div|\/ul|\/ol|\/pre|\/blockquote)\b[^>]*>/gi, '\n\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#?\w+);/g, (all, name: string) => ENTITIES[name] ?? all)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function dayOf(seconds: number): string {
  return seconds > 0 ? new Date(seconds * 1000).toISOString().slice(0, 10) : '';
}

/** The canonical address of an app's HTML page. */
export function appUrl(origin: string, ident: string): string {
  return `${origin}/apps/${encodeURIComponent(ident)}`;
}

/** The app as Markdown: front matter for the facts a program wants, then the text a person would read. */
export function appMarkdown(app: AppPage, origin: string): string {
  const release = app.release;
  const facts: [string, string | number | undefined][] = [
    ['id', app.ident],
    ['name', app.name],
    ['url', appUrl(origin, app.ident)],
    ['version', release?.version],
    ['version_code', release?.versionCode || undefined],
    ['min_android', release?.minAndroid],
    ['size', release?.sizeLabel],
    ['architectures', app.arches.join(', ')],
    ['sha256', app.sha256],
    ['apk', release?.apkUrl],
    ['license', app.license],
    ['website', app.website],
    ['repository', app.repository],
    ['publisher', app.publisher?.npub],
    ['tags', app.tags.join(', ')],
    ['nostr_address', app.social.coordinates[0]],
  ];
  const front = facts.filter(([, value]) => value !== undefined && value !== '' && value !== 0).map(([key, value]) => `${key}: ${value}`);
  const out = [`---\n${front.join('\n')}\n---`, `# ${app.name}`];
  if (app.summary) out.push(app.summary);
  const about = htmlToText(app.about);
  if (about) out.push(`## About\n\n${about}`);

  const security = app.security;
  const checks = [
    ...security.pills.map((pill) => `- ${pill.label}`),
    ...security.flags.map((flag) => `- Warning: ${flag.label}${flag.note ? `. ${flag.note}` : ''}`),
  ];
  if (checks.length) out.push(`## Security\n\n${checks.join('\n')}`);
  if (security.permissions.length) {
    out.push(`## Permissions\n\n${security.permissions.map((p) => `- ${p.label || p.id}${p.does ? `: ${p.does}` : ''}`).join('\n')}`);
  }
  const notes = app.releases
    .map((note) => `### ${note.version}${note.date ? ` (${dayOf(note.date)})` : ''}\n\n${htmlToText(note.notes)}`.trim())
    .join('\n\n');
  if (notes) out.push(`## Release notes\n\n${notes}`);
  if (app.related.length) {
    out.push(`## Related apps\n\n${app.related.map((hit) => `- [${hit.name}](${appUrl(origin, hit.ident)}.md)${hit.summary ? `: ${hit.summary}` : ''}`).join('\n')}`);
  }
  out.push(`Install it from [Zapstore](${origin}/download). HTML: ${appUrl(origin, app.ident)}`);
  return `${out.join('\n\n')}\n`;
}

/** schema.org `SoftwareApplication` for the page's `jsonLd`. */
export function appJsonLd(app: AppPage, origin: string): Record<string, unknown> {
  const release = app.release;
  const sameAs = [app.repository, app.website].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${appUrl(origin, app.ident)}#app`,
    name: app.name,
    url: appUrl(origin, app.ident),
    description: app.summary || undefined,
    image: app.images[0] || (app.icon.startsWith('http') ? app.icon : undefined),
    operatingSystem: release?.minAndroid ? `Android ${release.minAndroid}+` : 'Android',
    applicationCategory: 'MobileApplication',
    softwareVersion: release?.version || undefined,
    fileSize: release?.sizeLabel || undefined,
    downloadUrl: release?.apkUrl || undefined,
    license: app.license || undefined,
    codeRepository: app.repository || undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    keywords: app.tags.length ? app.tags.join(', ') : undefined,
    screenshot: app.images.length ? app.images.slice(0, 8) : undefined,
    author: app.publisher ? { '@type': 'Person', name: app.publisher.name, url: `${origin}/profile/${app.publisher.npub}` } : undefined,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
  };
}
