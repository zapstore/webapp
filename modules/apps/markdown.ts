import { Marked, Renderer, type Tokens } from 'marked';
import { nprofileKey } from '#lib/utils/naddr.ts';
import { npubDecode, npubEncode, shortNpub } from '#lib/utils/npub.ts';

const renderer = new Renderer();

renderer.html = () => '';

renderer.link = function ({ href, tokens }) {
  insideLink = true;
  const text = this.parser.parseInline(tokens);
  insideLink = false;
  const url = httpUrl(href);
  if (!url) return text;
  // Our own articles are ours. A link a person wrote in the catalog is not endorsed by us.
  const rel = localContent ? 'noopener noreferrer' : 'noopener noreferrer nofollow ugc';
  return `<a href="${escapeAttr(url)}" rel="${rel}">${text}</a>`;
};

let insideLink = false;
let mentionNames: Record<string, string> = {};
const ENTITY_START = /(?:nostr:)?np(?:ub|rofile)1/;
const ENTITY = /^(?:nostr:)?(npub1[023456789acdefghjklmnpqrstuvwxyz]{58}|nprofile1[023456789acdefghjklmnpqrstuvwxyz]{20,})/;

/** An `npub` or `nprofile` in the text: the person's name, linking to their profile here. */
const mention = {
  name: 'mention',
  level: 'inline' as const,
  start: (src: string) => src.search(ENTITY_START),
  tokenizer(src: string) {
    const match = ENTITY.exec(src);
    if (!match) return undefined;
    const bech = match[1]!;
    const pubkey = bech.startsWith('npub') ? npubDecode(bech) : nprofileKey(bech);
    return pubkey ? { type: 'mention', raw: match[0], pubkey } : undefined;
  },
  renderer(token: Tokens.Generic) {
    const pubkey = String(token['pubkey']);
    const npub = npubEncode(pubkey);
    const label = escapeAttr(mentionNames[pubkey] || shortNpub(npub));
    return insideLink ? label : `<a href="/profile/${npub}">${label}</a>`;
  },
};

let localContent = false;
let headingSeen = new Map<string, number>();

renderer.image = function ({ href, text, title }) {
  const url = imageUrl(href);
  if (!url) return '';
  // Our own articles may name what an image is, as `phone` for a screenshot of the Android app.
  const kind = localContent && title ? ` title="${escapeAttr(title)}"` : '';
  return `<img src="${escapeAttr(url)}" alt="${escapeAttr(text)}"${kind}>`;
};

renderer.heading = function ({ tokens, depth, text }) {
  const inner = this.parser.parseInline(tokens);
  if (!localContent) return `<h${depth}>${inner}</h${depth}>\n`;
  return `<h${depth} id="${escapeAttr(headingId(text, headingSeen))}">${inner}</h${depth}>\n`;
};

const marked = new Marked({ gfm: true, renderer, extensions: [mention] });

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
export function renderMarkdown(source: string, local = false, names: Record<string, string> = {}): string {
  localContent = local;
  mentionNames = names;
  headingSeen = new Map();
  try {
    const rendered = marked.parse(source, { async: false });
    return typeof rendered === 'string' ? rendered.trim() : '';
  } finally {
    localContent = false;
    mentionNames = {};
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

/** The id a heading with this text gets in our own articles. */
export function slugOf(text: string): string {
  return slugify(plainHeading(text));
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
