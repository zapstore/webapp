import { readFileSync } from 'node:fs';
import { agentResponse, originOf } from '#modules/help/agent.server.ts';
import { appMarkdownResponse, appPaths, appRequest, twinLink } from '#modules/apps/agent.server.ts';
import { sitemapXml } from '#modules/help/pages.server.ts';

/**
 * Android checks `https://zapstore.dev/.well-known/assetlinks.json` before it
 * will open an install link in the app. NIP-05 clients fetch
 * `/.well-known/nostr.json`. WebJs skips any `app/` folder whose name starts
 * with `.`, so `app/.well-known/.../route.ts` is never a route.
 *
 * The same file serves the help pages to agents: `llms.txt`, Markdown twins,
 * the search index, `sitemap.xml`, `robots.txt`. Those paths end in a file
 * extension, which a page route cannot take.
 */
const json = { 'content-type': 'application/json' };

const files = new Map<string, { body: Buffer; headers: Record<string, string> }>([
  ['/.well-known/assetlinks.json', {
    body: readFileSync(new URL('./public/.well-known/assetlinks.json', import.meta.url)),
    headers: json,
  }],
  ['/.well-known/nostr.json', {
    body: readFileSync(new URL('./public/.well-known/nostr.json', import.meta.url)),
    headers: { ...json, 'access-control-allow-origin': '*' },
  }],
]);

let sitemap: { at: number; body: string } | null = null;
const SITEMAP_TTL = 5 * 60_000;

async function sitemapResponse(req: Request): Promise<Response> {
  if (!sitemap || Date.now() - sitemap.at > SITEMAP_TTL) {
    // A failed catalog read leaves the apps out rather than failing the whole sitemap.
    const apps = await appPaths().catch(() => []);
    sitemap = { at: Date.now(), body: sitemapXml(originOf(req), apps) };
  }
  return new Response(req.method === 'HEAD' ? null : sitemap.body, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=300' },
  });
}

export default async function middleware(req: Request, next: () => Response | Promise<Response>) {
  const url = new URL(req.url);
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const file = files.get(url.pathname);
  if (file) {
    return new Response(req.method === 'HEAD' ? null : file.body, { headers: file.headers });
  }
  if (url.pathname === '/sitemap.xml') return sitemapResponse(req);
  const twin = await appMarkdownResponse(req, originOf(req));
  if (twin) return twin;
  const help = agentResponse(req);
  if (help) return help;
  const response = await next();
  // Tell a reader that sees only headers where the Markdown twin of an app page is.
  const app = appRequest(req);
  if (app && !url.pathname.endsWith('.md') && response.status === 200) {
    const out = new Response(response.body, response);
    out.headers.append('link', twinLink(url.pathname));
    out.headers.append('vary', 'accept');
    return out;
  }
  return response;
}
