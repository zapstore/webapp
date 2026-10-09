import { Marked, Renderer } from 'marked';

const renderer = new Renderer();

renderer.html = () => '';

renderer.link = function ({ href, tokens }) {
  const text = this.parser.parseInline(tokens);
  const url = httpUrl(href);
  if (!url) return text;
  return `<a href="${escapeAttr(url)}" rel="noopener noreferrer">${text}</a>`;
};

let localContent = false;
let headingSeen = new Map<string, number>();

renderer.image = function ({ href, text }) {
  const url = imageUrl(href);
  if (!url) return '';
  return `<img src="${escapeAttr(url)}" alt="${escapeAttr(text)}">`;
};

renderer.heading = function ({ tokens, depth, text }) {
  const inner = this.parser.parseInline(tokens);
  if (!localContent) return `<h${depth}>${inner}</h${depth}>\n`;
  return `<h${depth} id="${escapeAttr(headingId(text, headingSeen))}">${inner}</h${depth}>\n`;
};

const marked = new Marked({ gfm: true, renderer });

export interface MarkdownHeading {
  id: string;
  text: string;
  depth: number;
}

/** Heading ids for a markdown source, in document order. Matches `renderMarkdown` when `local` is set. */
export function markdownOutline(source: string): MarkdownHeading[] {
  const seen = new Map<string, number>();
  const headings: MarkdownHeading[] = [];
  let fenced = false;
  for (const line of source.split('\n')) {
    if (line.startsWith('```')) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) continue;
    const raw = match[2].trim();
    headings.push({ depth: match[1].length, text: plainHeading(raw), id: headingId(raw, seen) });
  }
  return headings;
}

/**
 * `local` is for our own articles: images under `/public/`, same-site links, and heading ids.
 * Catalog text stays https-only and does not get ids.
 */
export function renderMarkdown(source: string, local = false): string {
  localContent = local;
  headingSeen = new Map();
  try {
    const rendered = marked.parse(source, { async: false });
    return typeof rendered === 'string' ? rendered.trim() : '';
  } finally {
    localContent = false;
  }
}

function imageUrl(href: string | null | undefined): string {
  if (!href || href.includes('..')) return '';
  if (href.startsWith('https://')) return href;
  if (localContent && href.startsWith('/public/')) return href;
  return '';
}

function httpUrl(value: string | null | undefined): string {
  if (!value || value.includes('..')) return '';
  if (value.startsWith('https://') || value.startsWith('http://')) return value;
  if (localContent && value.startsWith('/') && !value.startsWith('//')) return value;
  return '';
}

function plainHeading(value: string): string {
  return value
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .trim();
}

function headingId(text: string, seen: Map<string, number>): string {
  const base = slugify(plainHeading(text));
  const n = seen.get(base) ?? 0;
  seen.set(base, n + 1);
  return n === 0 ? base : `${base}-${n}`;
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'section';
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
