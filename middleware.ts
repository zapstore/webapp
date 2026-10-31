import { readFileSync } from 'node:fs';

/**
 * Android checks `https://zapstore.dev/.well-known/assetlinks.json` before it
 * will open an install link in the app. WebJs skips any `app/` folder whose
 * name starts with `.`, so `app/.well-known/.../route.ts` is never a route.
 */
const PATH = '/.well-known/assetlinks.json';
const body = readFileSync(new URL('./public/.well-known/assetlinks.json', import.meta.url));

export default function middleware(req: Request, next: () => Response | Promise<Response>) {
  const url = new URL(req.url);
  if (url.pathname !== PATH || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
  return new Response(req.method === 'HEAD' ? null : body, {
    headers: { 'content-type': 'application/json' },
  });
}
