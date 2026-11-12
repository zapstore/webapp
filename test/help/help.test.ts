import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { agentResponse } from '../../modules/help/agent.server.ts';
import { DIAGRAM_TEXT } from '../../modules/help/diagrams.ts';
import { EXAMPLE_TEXT } from '../../modules/help/examples.ts';
import { PAGES, pageBySlug, pageHref } from '../../modules/help/pages.ts';
import { llmsFull, llmsTxt, searchIndex, sitemapXml, sourceOf, twin, view } from '../../modules/help/pages.server.ts';
import { parts } from '../../modules/help/render.ts';
import { search, snippet } from '../../modules/help/search.ts';

const ORIGIN = 'https://example.test';

function get(path: string, headers: Record<string, string> = {}) {
  return agentResponse(new Request(`${ORIGIN}${path}`, { headers }));
}

test('every page has a unique slug and a source', () => {
  assert.equal(new Set(PAGES.map((page) => page.slug)).size, PAGES.length);
  for (const page of PAGES) {
    assert.ok(existsSync(new URL(`../../modules/help/articles/${page.slug}.md`, import.meta.url)), page.slug);
    assert.ok(sourceOf(page).length > 100, page.slug);
  }
});

test('every diagram and example an article names exists', () => {
  for (const page of PAGES) {
    for (const part of view(page).parts) {
      if (part.kind === 'diagram') assert.ok(DIAGRAM_TEXT[part.name], `${page.slug}: diagram ${part.name}`);
      if (part.kind === 'example') assert.ok(EXAMPLE_TEXT[part.name], `${page.slug}: example ${part.name}`);
    }
  }
});

test('local links in articles point at a page, a heading that exists, or a known path', () => {
  const headings = new Set<string>();
  for (const page of PAGES) for (const entry of searchIndex().filter((e) => e.page === page.slug)) headings.add(entry.href);
  for (const page of PAGES) {
    for (const [, path] of sourceOf(page).matchAll(/\]\((\/help\/[^)#]*)(#[^)]*)?\)/g)) {
      assert.ok(pageBySlug(path!.replace('/help/', '')), `${page.slug}: ${path}`);
    }
    for (const [, path, hash] of sourceOf(page).matchAll(/\]\((\/help\/[^)#]*)(#[^)]+)\)/g)) {
      assert.ok(headings.has(`${path}${hash}`), `${page.slug}: ${path}${hash}`);
    }
  }
});

test('the faq pages are gone', () => {
  assert.equal(pageBySlug('faq'), undefined);
  assert.equal(pageBySlug('developer-faq'), undefined);
});

test('callouts, steps and phone screenshots render', () => {
  const html = parts('> [!TIP]\n> Be quick.\n\n![Home](/public/home/screens/z-home.webp "phone")\n![Search](/public/home/screens/z-search.webp "phone")\n\n```bash\nzsp -v\n```\n')
    .map((part) => (part.kind === 'html' ? part.html : ''))
    .join('');
  assert.match(html, /<aside class="callout callout-tip"/);
  assert.match(html, /<p class="callout-title">Tip<\/p>/);
  assert.match(html, /<div class="phones"><figure class="phone">/);
  assert.equal((html.match(/<figure class="phone">/g) ?? []).length, 2);
  assert.match(html, /<copy-button compact value="zsp -v"/);
  assert.doesNotMatch(html, /\[!TIP\]/);
});

test('components split an article into runs', () => {
  const list = parts('Before.\n\n```help-diagram certificate\n```\n\nAfter.\n');
  assert.deepEqual(list.map((part) => part.kind), ['html', 'diagram', 'html']);
});

test('search wants every word to start a word, and ranks headings first', () => {
  const entries = searchIndex();
  const hits = search(entries, 'trust model');
  assert.ok(hits.length > 0);
  assert.match(hits[0]!.entry.heading.toLowerCase(), /trust model/);
  assert.equal(search(entries, 'tor').some((hit) => /store/i.test(hit.entry.heading) && !/\btor/i.test(hit.entry.heading + hit.entry.text)), false);
  assert.deepEqual(search(entries, 'zzzzzz'), []);
  assert.deepEqual(search(entries, '   '), []);
});

test('snippet starts at a word', () => {
  const text = 'alpha beta gamma '.repeat(20) + 'certificate lives here ' + 'delta '.repeat(20);
  const out = snippet(text, 'certificate', 80);
  assert.match(out, /certificate/);
  assert.match(out, /^…[a-z]/);
});

test('the Markdown twin names components, drops images and makes links absolute', () => {
  const page = pageBySlug('getting-started')!;
  const md = twin(page, ORIGIN);
  assert.match(md, /^# Getting started/);
  assert.match(md, /\*Screenshot: /);
  assert.match(md, /\*Diagram\. /);
  assert.doesNotMatch(md, /help-diagram/);
  assert.doesNotMatch(md, /\]\(\/help/);
  assert.match(twin(pageBySlug('security')!, ORIGIN), /> \*\*Note:\*\* Claiming is free/);
});

test('llms.txt links every page as Markdown, and llms-full.txt holds them all', () => {
  const index = llmsTxt(ORIGIN);
  for (const page of PAGES) assert.ok(index.includes(`${ORIGIN}/help/${page.slug}.md`), page.slug);
  assert.match(index, /keystore/);
  assert.match(index, /wss:\/\/relay\.zapstore\.dev/);
  assert.match(index, /web search is a human interface only/);
  const full = llmsFull(ORIGIN);
  for (const page of PAGES) assert.ok(full.includes(`URL: ${ORIGIN}${pageHref(page.slug)}\n`), page.slug);
});

test('sitemap lists the help pages', () => {
  const xml = sitemapXml(ORIGIN);
  assert.ok(xml.includes(`<loc>${ORIGIN}/help/security</loc>`));
  assert.ok(xml.includes(`<loc>${ORIGIN}/help/default-catalog</loc>`));
  assert.ok(xml.includes(`<loc>${ORIGIN}</loc>`));
  assert.ok(xml.includes(`<loc>${ORIGIN}/help</loc>`));
  assert.ok(!xml.includes('/docs'));
});

test('agent paths answer, and other paths pass through', async () => {
  assert.equal((await get('/llms.txt'))?.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.match((await get('/robots.txt'))!.headers.get('content-type') ?? '', /text\/plain/);
  assert.match(await (await get('/robots.txt'))!.text(), /Disallow: \/dashboard/);
  assert.ok(JSON.parse(await (await get('/help/search.json'))!.text()).length > 20);
  assert.match(await (await get('/help/privacy.md'))!.text(), /^# Privacy/);
  assert.match(await (await get('/help.md'))!.text(), /^# Getting started/);
  assert.match(await (await get('/help/getting-started.md'))!.text(), /^# Getting started/);
  assert.equal(get('/help'), null);
  assert.match(await (await get('/docs/publish.md'))!.text(), /^# /);
  assert.equal(get('/docs/publish'), null);
  assert.equal(get('/docs/nope.md'), null);
  assert.equal(get('/help/nope.md'), null);
  assert.equal(get('/help/security'), null);
  assert.equal(get('/apps'), null);
  assert.equal(agentResponse(new Request(`${ORIGIN}/llms.txt`, { method: 'POST' })), null);
});

test('a page answers with Markdown when the request asks for it', async () => {
  const res = get('/help/security', { accept: 'text/markdown' });
  assert.ok(res);
  assert.equal(res.headers.get('vary'), 'accept');
  assert.match(await res.text(), /^# Security/);
});
