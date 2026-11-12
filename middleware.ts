import { readFileSync } from 'node:fs';
import { agentResponse } from '#modules/help/agent.server.ts';

/**
 * Android checks `https://zapstore.dev/.well-known/assetlinks.json` before it
 * will open an install link in the app. WebJs skips any `app/` folder whose
 * name starts with `.`, so `app/.well-known/.../route.ts` is never a route.
 *
 * The same file serves the help pages to agents: `llms.txt`, Markdown twins,
 * the search index, `sitemap.xml`, `robots.txt`. Those paths end in a file
 * extension, which a page route cannot take.
 */
const PATH = '/.well-known/assetlinks.json';
const body = readFileSync(new URL('./public/.well-known/assetlinks.json', import.meta.url));

export default function middleware(req: Request, next: () => Response | Promise<Response>) {
  const url = new URL(req.url);
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (url.pathname === PATH) {
    return new Response(req.method === 'HEAD' ? null : body, {
      headers: { 'content-type': 'application/json' },
    });
  }
  return agentResponse(req) ?? next();
}
