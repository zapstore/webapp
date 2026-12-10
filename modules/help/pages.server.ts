'use server';

import { readFileSync } from 'node:fs';
import { SITE_URL } from '#lib/links.ts';
import { markdownOutline } from '#modules/apps/markdown.ts';
import { DIAGRAM_TEXT } from '#modules/help/diagrams.ts';
import { EXAMPLE_TEXT } from '#modules/help/examples.ts';
import { PAGES, pageHref } from '#modules/help/pages.ts';
import type { HelpPage } from '#modules/help/pages.ts';
import { parts, withoutComponents } from '#modules/help/render.ts';
import type { Part } from '#modules/help/render.ts';
import type { SearchEntry } from '#modules/help/search.ts';

/** The article's Markdown, for the page, the Markdown twin and the full text. */
export function sourceOf(page: HelpPage): string {
  return readFileSync(new URL(`./articles/${page.slug}.md`, import.meta.url), 'utf8').trim();
}

export interface View {
  page: HelpPage;
  parts: Part[];
  outline: { id: string; label: string }[];
}

export function view(page: HelpPage): View {
  const source = sourceOf(page);
  const outline = markdownOutline(source).filter((h) => h.depth === 2).map((h) => ({ id: h.id, label: h.text }));
  return { page, parts: parts(source), outline };
}

function componentText(kind: 'diagram' | 'example', name: string): string {
  return (kind === 'diagram' ? DIAGRAM_TEXT[name] : EXAMPLE_TEXT[name]) ?? '';
}

/** The page as Markdown for a person or an agent reading it as text: components named, images by their alt text, links absolute. */
export function twin(page: HelpPage, origin = SITE_URL): string {
  const body = withoutComponents(sourceOf(page), (kind, name) => `*${componentText(kind, name)}*`)
    .replace(/!\[([^\]]*)\]\(([^)\s]*)(?:\s+"[^"]*")?\)/g, (_all, alt: string) => `*Screenshot: ${alt}.*`)
    .replace(/\]\((\/[^)]*)\)/g, (_all, path: string) => `](${origin}${path})`)
    .replace(/^> \[!(\w+)\][ \t]*\n> /gm, (_all, kind: string) => `> **${kind[0] + kind.slice(1).toLowerCase()}:** `);
  return `# ${page.title}\n\n${page.lead}\n\n${body}\n`;
}

function plain(markdown: string): string {
  return withoutComponents(markdown, (kind, name) => componentText(kind, name))
    .replace(/```[a-z]*\n([\s\S]*?)```/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^>\s?(\[!\w+\]\s*)?/gm, '')
    .replace(/`|\*\*/g, '')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** What the search covers: each section of each page. */
export function searchIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const page of PAGES) {
    const source = sourceOf(page);
    const headings = markdownOutline(source);
    const lines = source.split('\n');
    let fenced = false;
    let current = { heading: page.title, id: '' };
    let buffer: string[] = [];
    let h = 0;
    const flush = () => {
      const text = plain(buffer.join('\n'));
      if (text) entries.push({ page: page.slug, pageTitle: page.title, heading: current.heading, href: current.id ? `${pageHref(page.slug)}#${current.id}` : pageHref(page.slug), text });
      buffer = [];
    };
    for (const line of lines) {
      if (/^```/.test(line)) fenced = !fenced;
      if (!fenced && /^#{1,6}\s+/.test(line) && headings[h]) {
        flush();
        current = { heading: headings[h]!.text, id: headings[h]!.id };
        h += 1;
        continue;
      }
      buffer.push(line);
    }
    flush();
  }
  return entries;
}

export function llmsTxt(origin = SITE_URL): string {
  const line = (page: HelpPage) => `- [${page.title}](${origin}/help/${page.slug}.md): ${page.description}`;
  return `# Zapstore

> Zapstore is a private, open source app store for Android. People search, install and update apps without an account, with search and update checks running on the phone. Developers publish with zsp and claim their apps by proving they hold the APK signing key. Listings are signed Nostr events, so anyone can run or replace a catalog. This is the documentation, as Markdown.

The pages below are plain Markdown. \`${origin}/llms-full.txt\` holds all of them in one file. Each help page is also available as HTML at the same path without \`.md\` (Getting started is \`${origin}/help\`), and a request with \`Accept: text/markdown\` for that path returns the Markdown.

## Using Zapstore

${PAGES.filter((p) => p.group === 'using').map(line).join('\n')}

## Advanced

${PAGES.filter((p) => p.group === 'advanced').map(line).join('\n')}

## Apps

Every app page is server-rendered HTML and also exists as Markdown: \`${origin}/apps/<id>.md\`, or the page's own address with \`Accept: text/markdown\`. It carries the version, size, SHA-256, APK URL, license, repository, publisher, permissions and release notes. \`${origin}/sitemap.xml\` lists every app. The Markdown twin of an app page links related apps.

## For bulk app data, use the relay

For searching the whole catalog or reading many apps, use the catalog directly rather than crawling pages:

- Relay: \`wss://relay.zapstore.dev\`. Apps, releases and files are Nostr events (kinds \`32267\`, \`30063\`, \`3063\`; see [Open protocols](${origin}/help/protocols.md)). Search is NIP-50.
- Bundle: \`GET https://relay.zapstore.dev/v1/bundle\`, the catalog as one download.
- Files: Blossom at \`https://cdn.zapstore.dev\`.

## Other

- [Developers](${origin}/developers): an overview for people who publish apps.
- [Terms of Service](${origin}/terms): the rules for using the catalog and relay.
- [Source code](https://github.com/zapstore/zapstore): the Android app and its issues.
- [zsp](https://github.com/zapstore/zsp): the command-line tool that publishes apps.

## Agents and secrets

To publish, run \`zsp skill\` and follow what it prints. Never ask a person for, and never accept, a keystore, its password, a private key, an \`nsec\` or an \`.env\` file. Publishing and claiming run on the developer's own machine.
`;
}

export function llmsFull(origin = SITE_URL): string {
  return `# Zapstore documentation\n\nSource: ${origin}/help\n\n${PAGES.map((page) => `---\n\nURL: ${origin}${pageHref(page.slug)}\n\n${twin(page, origin)}`).join('\n')}`;
}

/** The site's pages, then `more` (the apps), one `<url>` each. */
export function sitemapXml(origin = SITE_URL, more: string[] = []): string {
  const paths = ['/', '/apps', '/stacks', '/developers', ...PAGES.map((p) => pageHref(p.slug)), '/blog', '/about', '/enterprise', '/terms', ...more];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${origin}${p === '/' ? '' : p}</loc></url>`).join('\n')}\n</urlset>\n`;
}

export function robotsTxt(origin = SITE_URL): string {
  return `User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /admin\nDisallow: /sign-in\n\nSitemap: ${origin}/sitemap.xml\n`;
}
