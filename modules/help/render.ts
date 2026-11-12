import { renderMarkdown } from '#modules/apps/markdown.ts';

// Help articles are Markdown with a few additions that `renderMarkdown` leaves alone:
//   > [!NOTE] / [!TIP] / [!WARNING] / [!PRIVACY]   a callout
//   ![alt](/public/....webp "phone")               a screenshot in a phone frame; neighbours sit in one row
//   ```help-diagram name / ```help-example name   a component, named in diagrams.ts and examples.ts
// Code blocks get a copy button. Ordered lists become numbered steps in CSS.

export type Part = { kind: 'html'; html: string } | { kind: 'diagram'; name: string } | { kind: 'example'; name: string };

const COMPONENT = /^```help-(diagram|example)[ \t]+([a-z-]+)[ \t]*\n```[ \t]*$/gm;

/** The article as HTML runs and the components between them. */
export function parts(source: string): Part[] {
  const out: Part[] = [];
  let last = 0;
  for (const match of source.matchAll(COMPONENT)) {
    const before = source.slice(last, match.index);
    if (before.trim()) out.push({ kind: 'html', html: enhance(renderMarkdown(before, true)) });
    out.push({ kind: match[1] === 'diagram' ? 'diagram' : 'example', name: match[2]! });
    last = match.index + match[0].length;
  }
  const rest = source.slice(last);
  if (rest.trim()) out.push({ kind: 'html', html: enhance(renderMarkdown(rest, true)) });
  return out;
}

/** The pieces of an article that are not Markdown, so a Markdown twin can name what they show. */
export function withoutComponents(source: string, text: (kind: 'diagram' | 'example', name: string) => string): string {
  return source.replace(COMPONENT, (_all, kind: 'diagram' | 'example', name: string) => text(kind, name));
}

const CALLOUTS: Record<string, { title: string; icon: string }> = {
  NOTE: { title: 'Note', icon: 'info' },
  TIP: { title: 'Tip', icon: 'check-list' },
  WARNING: { title: 'Careful', icon: 'alert' },
  PRIVACY: { title: 'Privacy', icon: 'shield' },
};

export const CALLOUT_KINDS = Object.keys(CALLOUTS);

function enhance(rendered: string): string {
  return codeBlocks(shots(callouts(unchip(rendered))));
}

/** The tool's name is a word, not code: `zsp` on its own reads as text. Commands that start with it stay code. */
export function unchip(rendered: string): string {
  return rendered.replace(/<code>zsp<\/code>/g, 'zsp');
}

function callouts(rendered: string): string {
  const open = /<blockquote>\s*<p>\[!(NOTE|TIP|WARNING|PRIVACY)\]\s*/;
  let out = rendered;
  for (;;) {
    const match = open.exec(out);
    if (!match) return out;
    const end = out.indexOf('</blockquote>', match.index);
    if (end < 0) return out;
    const kind = match[1]!;
    const info = CALLOUTS[kind]!;
    const inner = out.slice(match.index + match[0].length, end).replace(/^(<br>\s*)+/, '');
    const body = `<aside class="callout callout-${kind.toLowerCase()}"><svg class="callout-icon" aria-hidden="true"><use href="#i-${info.icon}"></use></svg><div><p class="callout-title">${info.title}</p><p>${inner}</div></aside>`;
    out = out.slice(0, match.index) + body + out.slice(end + '</blockquote>'.length);
  }
}

/** Each screenshot opens larger in a native popover: tap to open, tap again or outside to close. No script. */
function shots(rendered: string): string {
  const framed = rendered.replace(
    /<img src="([^"]+)" alt="([^"]*)" title="phone">/g,
    (_all, src: string, alt: string) => {
      const id = `zoom-${src.replace(/^.*\//, '').replace(/\.[a-z]+$/, '').replace(/[^a-z0-9-]/gi, '-')}`;
      return `<figure class="phone"><button type="button" class="phone-zoom" popovertarget="${id}" aria-label="Enlarge: ${alt}"><span class="phone-frame"><span class="phone-screen"><img src="${src}" alt="${alt}" width="720" height="1600" loading="lazy" decoding="async"></span></span></button><figcaption>${alt}</figcaption><span id="${id}" popover class="shot-zoom"><button type="button" popovertarget="${id}" popovertargetaction="hide" aria-label="Close"><img src="${src}" alt="${alt}" width="720" height="1600" loading="lazy" decoding="async"></button></span></figure>`;
    },
  );
  return framed.replace(/<p>\s*((?:<figure class="phone">.*?<\/figure>\s*)+)<\/p>/gs, '<div class="phones">$1</div>');
}

function decode(text: string): string {
  return text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

function attr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function codeBlocks(rendered: string): string {
  return rendered.replace(/<pre><code(?: class="language-([a-z]+)")?>([\s\S]*?)<\/code><\/pre>/g, (_all, lang: string | undefined, code: string) => {
    const text = decode(code).replace(/\n$/, '');
    return `<div class="code-block"><pre><code>${code.replace(/\n$/, '')}</code></pre><copy-button compact value="${attr(text)}" label="Copy${lang ? ` ${lang}` : ''} code"></copy-button></div>`;
  });
}
