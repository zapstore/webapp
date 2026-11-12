'use server';

import { SITE_URL } from '#lib/links.ts';
import { HOME_SLUG, pageBySlug } from '#modules/help/pages.ts';
import { llmsFull, llmsTxt, robotsTxt, searchIndex, sitemapXml, twin } from '#modules/help/pages.server.ts';

// The help pages for readers that are not browsers: `llms.txt` and `llms-full.txt`, a Markdown twin of each help page
// (`/help/security.md`, or the page's own URL with `Accept: text/markdown`), the search index, `sitemap.xml` and `robots.txt`.
// None of it depends on who asks, so it is cacheable.

const TEXT = 'text/plain; charset=utf-8';
const MARKDOWN = 'text/markdown; charset=utf-8';

function respond(req: Request, body: string, type: string): Response {
  return new Response(req.method === 'HEAD' ? null : body, {
    headers: { 'content-type': type, 'cache-control': 'public, max-age=300', vary: 'accept' },
  });
}

/** The public address, unless the request came to a local server: a proxy in front may not say what the visitor typed. */
function originOf(req: Request): string {
  const url = new URL(req.url);
  return /^(localhost|127\.|\[::1\])/.test(url.host) ? url.origin : SITE_URL;
}

/** The response for a path this module owns, or null for any other path. */
export function agentResponse(req: Request): Response | null {
  if (req.method !== 'GET' && req.method !== 'HEAD') return null;
  const url = new URL(req.url);
  const path = url.pathname.length > 1 && url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname;
  const origin = originOf(req);
  if (path === '/llms.txt') return respond(req, llmsTxt(origin), MARKDOWN);
  if (path === '/llms-full.txt') return respond(req, llmsFull(origin), MARKDOWN);
  if (path === '/robots.txt') return respond(req, robotsTxt(origin), TEXT);
  if (path === '/sitemap.xml') return respond(req, sitemapXml(origin), 'application/xml; charset=utf-8');
  if (path === '/help/search.json') return respond(req, JSON.stringify(searchIndex()), 'application/json; charset=utf-8');

  const docs = /^\/docs\/([a-z-]+)\.md$/.exec(path);
  if (docs) {
    const page = pageBySlug(docs[1]!);
    return page ? respond(req, twin(page, origin), MARKDOWN) : null;
  }
  const slug = /^\/help(?:\/([a-z-]+?))?(\.md)?$/.exec(path);
  const page = slug ? pageBySlug(slug[1] ?? HOME_SLUG) : undefined;
  if (!slug || !page) return null;
  const wantsMarkdown = slug[2] === '.md' || /text\/markdown/.test(req.headers.get('accept') ?? '');
  if (!wantsMarkdown) return null;
  return respond(req, twin(page, origin), MARKDOWN);
}
