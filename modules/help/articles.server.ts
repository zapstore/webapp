'use server';

import { readFileSync } from 'node:fs';
import { markdownOutline, renderMarkdown } from '#modules/apps/markdown.ts';

export interface Article {
  title: string;
  description: string;
  lead: string;
  html: string;
  headings: { id: string; text: string }[];
}

const ARTICLES: Record<string, { title: string; description: string; lead: string; file: string }> = {
  publish: {
    title: 'Publishing apps',
    description: 'Publish an Android app to Zapstore with zsp: sources, metadata, signing, and the repository check.',
    lead: 'Publish with your own key. There is no listing fee and no approval queue.',
    file: 'publish.md',
  },
  trust: {
    title: 'Trust model',
    description: 'How Zapstore uses APK signing certificates, what each verdict means, and what is checked before an install.',
    lead: 'The signing certificate is the reputation. Zapstore shows its history and checks the file before it installs.',
    file: 'trust.md',
  },
  nips: {
    title: 'NIPs',
    description: 'Nostr Implementation Possibilities Zapstore publishes, and the standard NIPs the product uses.',
    lead: 'The drafts Zapstore publishes, and the standard NIPs the product uses.',
    file: 'nips.md',
  },
};

export async function article(slug: string): Promise<Article | null> {
  const meta = ARTICLES[slug];
  if (!meta) return null;
  const source = readFileSync(new URL(`./articles/${meta.file}`, import.meta.url), 'utf8');
  const headings = markdownOutline(source).filter((heading) => heading.depth === 2).map(({ id, text }) => ({ id, text }));
  return { title: meta.title, description: meta.description, lead: meta.lead, html: renderMarkdown(source, true), headings };
}
