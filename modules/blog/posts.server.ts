import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderMarkdown } from '#modules/apps/markdown.ts';

export interface BlogCard {
  slug: string;
  title: string;
  summary: string;
  date: string;
  dateLabel: string;
  image: string;
}

export interface BlogPost extends BlogCard {
  html: string;
}

const postsDir = fileURLToPath(new URL('./posts/', import.meta.url));

export function listPosts(): BlogCard[] {
  return readPosts()
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
    .map(cardOf);
}

export function blogPost(slug: string): BlogPost | null {
  const post = readPosts().find((item) => item.slug === slug);
  if (!post) return null;
  return { ...cardOf(post), html: renderMarkdown(rewriteImages(post.body, post.slug), true) };
}

interface RawPost {
  slug: string;
  title: string;
  summary: string;
  date: string;
  image: string;
  body: string;
}

function readPosts(): RawPost[] {
  return readdirSync(postsDir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => readPost(name.replace(/\.md$/, '')))
    .filter((post) => post !== null);
}

function readPost(slug: string): RawPost | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const raw = readFileSync(new URL(`./posts/${slug}.md`, import.meta.url), 'utf8');
  const { metadata, body } = frontmatter(raw);
  if (metadata.draft === 'true') return null;
  const date = metadata.date ?? '';
  return {
    slug,
    title: metadata.title || slug,
    summary: metadata.description || summaryOf(body),
    date,
    image: publicImage(slug, metadata.image ?? ''),
    body,
  };
}

function cardOf(post: RawPost): BlogCard {
  return {
    slug: post.slug,
    title: post.title,
    summary: post.summary,
    date: post.date,
    dateLabel: dateLabel(post.date),
    image: post.image,
  };
}

function frontmatter(raw: string): { metadata: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { metadata: {}, body: raw.trim() };
  const metadata: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    let value = line.slice(colon + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key) metadata[key] = value;
  }
  return { metadata, body: match[2].trim() };
}

function summaryOf(body: string): string {
  const paragraph = body.split(/\n\n+/).find((block) => {
    const trimmed = block.trim();
    return trimmed && !trimmed.startsWith('![') && !trimmed.startsWith('#') && !trimmed.startsWith('>');
  });
  if (!paragraph) return '';
  return paragraph
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

function publicImage(slug: string, value: string): string {
  if (!value || value.includes('..')) return '';
  if (value.startsWith('https://')) return value;
  const name = value.replace(/^\.\//, '').replace(/^\/(?:public\/)?blog\/[^/]+\//, '');
  if (!/^[a-z0-9._-]+$/i.test(name)) return '';
  return `/public/blog/${slug}/${name}`;
}

function rewriteImages(markdown: string, slug: string): string {
  return markdown.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt: string, raw: string) => {
    const src = publicImage(slug, raw.trim());
    return src ? `![${alt}](${src})` : match;
  });
}

function dateLabel(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return '';
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}
