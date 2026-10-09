import { analyticsEnabled } from '#modules/analytics/host.ts';
import { analyticsScript, proxyCollect } from '#modules/analytics/proxy.server.ts';

export function GET(req: Request) {
  if (!analyticsEnabled(req.url)) return new Response(null, { status: 404 });
  if (new URL(req.url).pathname === '/sa/script') return analyticsScript();
  return proxyCollect(req);
}

export function POST(req: Request) {
  if (!analyticsEnabled(req.url)) return new Response(null, { status: 404 });
  return proxyCollect(req);
}
