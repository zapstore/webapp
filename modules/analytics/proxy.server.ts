import { ANALYTICS_HOST } from '#modules/analytics/host.ts';

// Simple Analytics' proxy script collects at https://<hostname><path>.
// Rewrite that base onto the page origin so the browser calls /sa/ here.
//
// Their script identifies the site by the page hostname. There is no site id.

const SITE = ANALYTICS_HOST;
const PREFIX = '/sa';
const UPSTREAM_SCRIPT = `https://simpleanalyticsexternal.com/proxy.js?hostname=${SITE}&path=${PREFIX}`;
const QUEUE = 'https://queue.simpleanalyticscdn.com/';
const SCRIPT_TTL_MS = 60 * 60 * 1000;

const HTTPS_ASSIGN = 'k="https://"+e';
const ORIGIN_ASSIGN = 'k=s.origin+e';
const BAKED = `"${SITE}${PREFIX}"`;
const RELATIVE = `"${PREFIX}"`;

let scriptCache: { body: string; until: number } | undefined;

export function resetAnalyticsCache(): void {
  scriptCache = undefined;
}

/** Rewrite the proxy script so collection stays on this origin. Null when the rewrite would still call Simple Analytics. */
export function sameOriginScript(source: string): string | null {
  if (!source.includes('Simple Analytics') || !source.includes(HTTPS_ASSIGN) || !source.includes(BAKED)) return null;
  const next = source.replaceAll(HTTPS_ASSIGN, ORIGIN_ASSIGN).replaceAll(BAKED, RELATIVE);
  if (!next.includes(ORIGIN_ASSIGN) || !next.includes(RELATIVE)) return null;
  if (next.includes(HTTPS_ASSIGN) || next.includes(`${SITE}${PREFIX}`)) return null;
  if (/simpleanalyticscdn|simpleanalyticsexternal|queue\.simpleanalytics/.test(next)) return null;
  return next;
}

export async function analyticsScript(fetchImpl: typeof fetch = fetch): Promise<Response> {
  const now = Date.now();
  if (scriptCache && scriptCache.until > now) return scriptResponse(scriptCache.body);
  const body = await loadScript(fetchImpl);
  if (body) {
    scriptCache = { body, until: now + SCRIPT_TTL_MS };
    return scriptResponse(body);
  }
  if (scriptCache) return scriptResponse(scriptCache.body);
  return new Response(null, { status: 502 });
}

async function loadScript(fetchImpl: typeof fetch): Promise<string | null> {
  try {
    const res = await fetchImpl(UPSTREAM_SCRIPT, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return sameOriginScript(await res.text());
  } catch {
    return null;
  }
}

function scriptResponse(body: string): Response {
  return new Response(body, {
    headers: {
      'content-type': 'text/javascript; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
}

export async function proxyCollect(req: Request, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const url = new URL(req.url);
  const name = url.pathname.startsWith(`${PREFIX}/`) ? url.pathname.slice(PREFIX.length + 1) : '';
  const method = req.method;
  if (name === 'simple.gif' && method !== 'GET') return new Response(null, { status: 405 });
  if (name === 'append' && method !== 'POST') return new Response(null, { status: 405 });
  if (name !== 'simple.gif' && name !== 'append') return new Response(null, { status: 404 });

  const body = method === 'POST' ? await req.text() : undefined;
  if (body && body.length > 4096) return new Response(null, { status: 404 });
  if (eventHost(url, body) !== SITE) return new Response(null, { status: 404 });

  const headers = new Headers();
  const ua = req.headers.get('user-agent');
  if (ua) headers.set('user-agent', ua);
  const type = body ? req.headers.get('content-type') : null;
  if (type) headers.set('content-type', type);

  try {
    const res = await fetchImpl(new URL(`${name}${url.search}`, QUEUE), {
      method,
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(4000),
    });
    if (res.status >= 300 && res.status < 400) {
      await res.body?.cancel();
      return new Response(null, { status: 502 });
    }
    const out = new Headers({ 'cache-control': 'no-store' });
    const contentType = res.headers.get('content-type');
    if (contentType) out.set('content-type', contentType);
    return new Response(res.body, { status: res.status, headers: out });
  } catch {
    return new Response(null, { status: 502 });
  }
}

function eventHost(url: URL, body: string | undefined): string {
  const fromQuery = url.searchParams.get('hostname')?.trim().toLowerCase() ?? '';
  if (fromQuery) return fromQuery;
  if (!body) return '';
  try {
    const parsed = JSON.parse(body) as { hostname?: unknown };
    return typeof parsed.hostname === 'string' ? parsed.hostname.trim().toLowerCase() : '';
  } catch {
    return '';
  }
}

