import { html, type TemplateResult } from '@webjsdev/core';
import { addressOf } from '../../../lib/utils/naddr.ts';
import { icon } from '../../../lib/utils/icons.ts';
import type { Embed } from '../types.ts';
import {
  decodePointer,
  markdownTokens,
  npubEncode,
  type Token,
  type Tokens,
} from '../../../lib/vendor/applesauce.browser.js';

/**
 * Comment text to lit templates: Markdown plus Nostr entities. Comments are untrusted, so this never
 * builds an HTML string. Every piece is a template or a text node, which the renderer escapes:
 * raw HTML is shown as text, and only `http(s):` links are links. An image is drawn only for a Markdown image
 * or a bare link to an image file, with no referrer sent, and it still links to the original. Headings are small on purpose, a comment is not a document.
 */

type Names = (pubkey: string) => string;

const BODY_LINK = 'text-action-text [overflow-wrap:anywhere] hover:underline';
const BLOCK = 'mt-2 first:mt-0';
/** NIP-21 `nostr:` URIs and bare entities. The lookbehind keeps it out of the middle of a word. */
const ENTITY = /(?<![a-z0-9])(?:nostr:)?((?:npub|nprofile|note|nevent|naddr)1[023456789acdefghjklmnpqrstuvwxyz]{20,})/g;
const WEB = /^https?:\/\//i;
/** Where events and addresses open. Profiles open on our own `/profile/<npub>`. */
const VIEWER = 'https://njump.me/';

/** Our own stacks and apps, by the ref `stacks/<naddr>`, `stacks/<npub>/<id>`, `apps/<id>` or `apps/<naddr>`. */
const SITE_LINK = /https?:\/\/(?:www\.)?zapstore\.dev\/((?:stacks|apps)\/[^\s<>"'`)\]]+)/gi;
const TRAILING = /[.,;:!?]+$/;
/** A link whose path ends in an image extension. */
const IMAGE = /^https?:\/\/[^\s?#]+\.(?:jpe?g|png|gif|webp|avif)(?:[?#]\S*)?$/i;

/** Cards fetched so far. `null` is a ref the catalog does not show. */
const embedded = new Map<string, Embed | null>();

/** The ref a link to our own stack or app stands for, or '' when it is something else. */
export function embedRefOf(href: string): string {
  const match = new RegExp(SITE_LINK.source, 'i').exec(href.trim().replace(TRAILING, ''));
  if (!match) return '';
  const path = match[1]!.split(/[?#]/)[0]!.replace(/\/$/, '');
  const [section, first, second, ...rest] = path.split('/');
  if (rest.length || !first) return '';
  if (section === 'apps') return second === undefined ? path : '';
  return second === undefined ? (first.startsWith('naddr1') ? path : '') : /^npub1/i.test(first) ? path : '';
}

/** Refs in a text that name our own stacks and apps, as a link or as `nostr:naddr`. */
export function embedRefs(text: string): string[] {
  const out = new Set<string>();
  for (const match of text.matchAll(SITE_LINK)) {
    const ref = embedRefOf(match[0]);
    if (ref) out.add(ref);
  }
  for (const match of text.matchAll(ENTITY)) {
    const ref = addressRef(match[1]!);
    if (ref) out.add(ref);
  }
  return [...out];
}

/** `stacks/<naddr>` or `apps/<naddr>` for an address of those kinds. */
function addressRef(bech: string): string {
  if (!bech.startsWith('naddr1')) return '';
  if (addressOf(bech, 30267)) return `stacks/${bech}`;
  if (addressOf(bech, 32267)) return `apps/${bech}`;
  return '';
}

/** Asks the site for the cards of refs it has not been asked about. Resolves true when something arrived. */
export async function loadEmbeds(refs: string[]): Promise<boolean> {
  const wanted = refs.filter((ref) => !embedded.has(ref)).slice(0, 24);
  if (!wanted.length) return false;
  for (const ref of wanted) embedded.set(ref, null);
  try {
    const res = await fetch(`/embeds?${wanted.map((ref) => `ref=${encodeURIComponent(ref)}`).join('&')}`);
    if (!res.ok) return false;
    const cards = (await res.json()) as Record<string, Embed>;
    let any = false;
    for (const ref of wanted) {
      const card = cards[ref];
      if (card && typeof card.href === 'string' && card.href.startsWith('/')) {
        embedded.set(ref, card);
        any = true;
      }
    }
    return any;
  } catch {
    return false;
  }
}

/** A stack or an app as a small card: its picture, its name, and a line about it. */
function widget(card: Embed): TemplateResult {
  const tile = card.private
    ? html`<span class="grid size-11 shrink-0 place-items-center rounded-lg bg-surface-3 text-text-3">${icon('lock', 'size-5')}</span>`
    : card.kind === 'app'
      ? html`<img src=${card.icons[0] ?? ''} alt="" width="44" height="44" loading="lazy" decoding="async" class="size-11 shrink-0 rounded-lg bg-surface-3 object-cover">`
      : html`<span class="grid size-11 shrink-0 grid-cols-2 gap-0.5 rounded-lg bg-surface-3 p-[3px]">${[0, 1, 2, 3].map((i) => card.icons[i] ? html`<img src=${card.icons[i]} alt="" width="18" height="18" loading="lazy" class="size-[18px] rounded-[5px] object-cover">` : html`<span class="size-[18px] rounded-[5px] bg-surface-2"></span>`)}</span>`;
  return html`<a href=${card.href} class="my-1.5 flex max-w-[524px] items-center gap-3 rounded-md border border-line bg-surface-1 p-2.5 text-left transition-colors duration-140 hover:bg-surface-2">${tile}<span class="min-w-0 flex-1"><b class="block truncate text-body leading-[1.35] font-semibold text-text">${card.name}</b><small class="block truncate text-body-sm leading-[1.4] text-text-2">${card.text}</small></span></a>`;
}

const lexed = new Map<string, Token[]>();

function tokens(text: string): Token[] {
  let out = lexed.get(text);
  if (!out) {
    // Single newlines are line breaks: that is how people write comments.
    out = markdownTokens(text, { gfm: true, breaks: true });
    if (lexed.size > 2000) lexed.clear();
    lexed.set(text, out);
  }
  return out;
}

type Cards = (ref: string) => Embed | null | undefined;
const fetched: Cards = (ref) => embedded.get(ref);
let cardOf: Cards = fetched;

/**
 * The body of a comment. Re-run it as names arrive, the lexing is cached. `cards` says which stacks and apps
 * already have a card: the browser asks for them after load, the server has them before it renders.
 */
export function renderBody(text: string, names: Names, cards: Cards = fetched): TemplateResult {
  cardOf = cards;
  try {
    return html`${blocks(tokens(text), names)}`;
  } finally {
    cardOf = fetched;
  }
}

/** Hex pubkeys of the profiles a text mentions, so their names can be fetched. */
export function mentionedPubkeys(text: string): string[] {
  const out = new Set<string>();
  for (const match of text.matchAll(ENTITY)) {
    const pubkey = profileOf(match[1]);
    if (pubkey) out.add(pubkey);
  }
  return [...out];
}

function decode(bech: string) {
  try {
    return decodePointer(bech);
  } catch {
    return null;
  }
}

function profileOf(bech: string): string {
  const decoded = decode(bech);
  if (decoded?.type === 'npub') return decoded.data;
  if (decoded?.type === 'nprofile') return decoded.data.pubkey;
  return '';
}

function short(bech: string): string {
  return `${bech.slice(0, 9)}…${bech.slice(-4)}`;
}

/** An entity as a link, or `null` when it does not decode, and then it stays text. */
function entity(bech: string, names: Names, label?: unknown): TemplateResult | null {
  const decoded = decode(bech);
  if (!decoded) return null;
  if (decoded.type === 'npub' || decoded.type === 'nprofile') {
    const pubkey = decoded.type === 'npub' ? decoded.data : decoded.data.pubkey;
    const name = names(pubkey);
    return html`<a href=${`/profile/${npubEncode(pubkey)}`} class=${BODY_LINK}>${label ?? (name || short(bech))}</a>`;
  }
  if (decoded.type === 'naddr' && label === undefined) {
    const card = cardOf(addressRef(bech) || '-');
    if (card) return widget(card);
  }
  if (decoded.type === 'note' || decoded.type === 'nevent' || decoded.type === 'naddr') {
    return html`<a href=${VIEWER + bech} target="_blank" rel="noopener noreferrer nofollow ugc" class="${BODY_LINK} font-mono text-[0.875em]">${label ?? short(bech)}</a>`;
  }
  return null;
}

/** Plain text with entities turned into links. */
function entities(text: string, names: Names): unknown[] {
  const out: unknown[] = [];
  let at = 0;
  for (const match of text.matchAll(ENTITY)) {
    const link = entity(match[1], names);
    if (!link) continue;
    const start = match.index ?? 0;
    if (start > at) out.push(text.slice(at, start));
    out.push(link);
    at = start + match[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/** A flat list: a nested array would be printed as text. `plain` is inside a link, where an entity must not become a second link. */
function inline(list: Token[] | undefined, names: Names, plain = false): unknown[] {
  return (list ?? []).map((token) => inlineToken(token, names, plain)).flat(Infinity);
}

function inlineToken(token: Token, names: Names, plain: boolean): unknown {
  switch (token.type) {
    case 'text': {
      const t = token as Tokens.Text;
      return t.tokens?.length ? inline(t.tokens, names, plain) : plain ? t.text : entities(t.text, names);
    }
    case 'escape':
      return (token as Tokens.Escape).text;
    case 'strong':
      return html`<strong class="font-semibold text-text">${inline((token as Tokens.Strong).tokens, names, plain)}</strong>`;
    case 'em':
      return html`<em>${inline((token as Tokens.Em).tokens, names, plain)}</em>`;
    case 'del':
      return html`<del>${inline((token as Tokens.Del).tokens, names, plain)}</del>`;
    case 'codespan':
      return html`<code class="rounded-sm bg-surface-2 px-1 font-mono text-[0.875em] [overflow-wrap:anywhere]">${(token as Tokens.Codespan).text}</code>`;
    case 'br':
      return html`<br>`;
    case 'link':
      return link(token as Tokens.Link, names);
    case 'image': {
      const t = token as Tokens.Image;
      return WEB.test(t.href.trim()) ? picture(t.href.trim(), t.text) : anchor(t.href, t.text || t.href);
    }
    default:
      // Inline HTML and anything unknown: the source as text.
      return (token as { raw?: string }).raw ?? '';
  }
}

function link(token: Tokens.Link, names: Names): unknown {
  const children = inline(token.tokens, names, true);
  const href = token.href.trim();
  // A bare link to one of our stacks or apps is its card, once the card has arrived.
  const ref = embedRefOf(href);
  const card = ref && token.text.replace(/\/$/, '') === href.replace(/\/$/, '') ? cardOf(ref) : null;
  if (card) return widget(card);
  if (/^nostr:/i.test(href)) {
    const bech = href.slice('nostr:'.length);
    const label = token.autolink ? undefined : children;
    return entity(bech, names, label) ?? children;
  }
  // A bare link to an image file is the image.
  if (IMAGE.test(href) && token.text.trim() === href) return picture(href, '');
  return WEB.test(href) ? anchor(href, children) : children;
}

/** An image from a comment: lazy, capped in size, and a link to the file itself. */
function picture(href: string, alt: string): TemplateResult {
  return html`<a href=${href} target="_blank" rel="noopener noreferrer nofollow ugc" class="my-1.5 block w-fit max-w-full"><img src=${href} alt=${alt} loading="lazy" decoding="async" referrerpolicy="no-referrer" class="block max-h-80 max-w-full rounded-md border border-line bg-surface-2 object-contain"></a>`;
}

function anchor(href: string, label: unknown): unknown {
  if (!WEB.test(href)) return label;
  return html`<a href=${href} target="_blank" rel="noopener noreferrer nofollow ugc" class=${BODY_LINK}>${label}</a>`;
}

function blocks(list: Token[], names: Names): unknown[] {
  return list.map((token) => blockToken(token, names)).flat(Infinity);
}

function blockToken(token: Token, names: Names): unknown {
  switch (token.type) {
    case 'space':
    case 'def':
      return '';
    case 'paragraph':
      return html`<p class=${BLOCK}>${inline((token as Tokens.Paragraph).tokens, names)}</p>`;
    case 'heading':
      // Every level is body size and semibold.
      return html`<p class="${BLOCK} font-semibold">${inline((token as Tokens.Heading).tokens, names)}</p>`;
    case 'text': {
      const t = token as Tokens.Text;
      return html`<span class="block">${t.tokens?.length ? inline(t.tokens, names) : entities(t.text, names)}</span>`;
    }
    case 'code':
      return html`<pre class="${BLOCK} rounded-sm bg-surface-2 p-2.5 font-mono text-caption leading-[1.45] whitespace-pre-wrap [overflow-wrap:anywhere]">${(token as Tokens.Code).text}</pre>`;
    case 'blockquote':
      return html`<blockquote class="${BLOCK} border-l-2 border-line pl-3 text-text-2">${blocks((token as Tokens.Blockquote).tokens, names)}</blockquote>`;
    case 'list': {
      const t = token as Tokens.List;
      const items = t.items.map((item) => html`<li>${blocks(item.tokens, names)}</li>`);
      return t.ordered
        ? html`<ol class="${BLOCK} list-decimal pl-5" start=${t.start === '' ? 1 : t.start}>${items}</ol>`
        : html`<ul class="${BLOCK} list-disc pl-5">${items}</ul>`;
    }
    case 'hr':
      return html`<hr class="my-3 border-line">`;
    case 'table': {
      const t = token as Tokens.Table;
      return html`
        <div class="${BLOCK} overflow-x-auto">
          <table class="text-caption">
            <thead><tr>${t.header.map((cell) => html`<th class="border border-line px-2 py-1 text-left font-semibold">${inline(cell.tokens, names)}</th>`)}</tr></thead>
            <tbody>${t.rows.map((row) => html`<tr>${row.map((cell) => html`<td class="border border-line px-2 py-1">${inline(cell.tokens, names)}</td>`)}</tr>`)}</tbody>
          </table>
        </div>
      `;
    }
    default:
      // Block HTML and anything unknown: the source as text.
      return html`<p class=${BLOCK}>${(token as { raw?: string }).raw ?? ''}</p>`;
  }
}
