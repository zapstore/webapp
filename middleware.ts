import { readFileSync } from 'node:fs';
import { agentResponse } from '#modules/help/agent.server.ts';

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

export default function middleware(req: Request, next: () => Response | Promise<Response>) {
  const url = new URL(req.url);
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const file = files.get(url.pathname);
  if (file) {
    return new Response(req.method === 'HEAD' ? null : file.body, { headers: file.headers });
  }
  return agentResponse(req) ?? next();
}
