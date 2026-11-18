// Self-hosted GoatCounter counts page views. The browser never talks to GoatCounter
// directly: both the script (`/sa/script`) and the beacon it sends (`/sa/count`) go
// through this same-origin proxy. That keeps collection off an ad blocker's
// third-party-analytics lists, and it means GoatCounter never learns the visitor's
// IP: this proxy calls it over loopback and forwards no address, cookie, or Referer
// header. GoatCounter's own script already carries the path, title, and referrer it
// needs inside the request it sends here (see `count.js`'s `get_data`/`url`).

// GoatCounter runs under -base-path /stats (see infra/config/goatcounter), so its
// own routes are /stats/count.js and /stats/count, not bare /count.js and /count.
const UPSTREAM = (process.env.GOATCOUNTER_URL?.trim() || 'http://127.0.0.1:8083/stats').replace(/\/+$/, '');
const SCRIPT_TTL_MS = 60 * 60 * 1000;

let scriptCache: { body: string; until: number } | undefined;

export function resetAnalyticsCache(): void {
  scriptCache = undefined;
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
    const res = await fetchImpl(`${UPSTREAM}/count.js`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return await res.text();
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

/**
 * Drops a page's query string before it reaches GoatCounter. `count.js` always sends
 * `location.search` as `q`, and folds it into `p` (the path) too, with no setting to
 * turn either off. Search terms live in the query string (`/apps?q=maps`), and the
 * privacy page promises a search is never part of this record, so the proxy — not the
 * script — is what keeps that true.
 */
function stripQuery(search: string): string {
  const params = new URLSearchParams(search);
  params.delete('q');
  const p = params.get('p');
  const mark = p?.indexOf('?') ?? -1;
  if (p && mark >= 0) params.set('p', p.slice(0, mark));
  return params.toString();
}

/**
 * Forwards one page view to the local GoatCounter instance. `count.js` sends it as a
 * `sendBeacon` POST with an empty body (falling back to a GET `<img>` tag when a CSP
 * blocks beacons), with every field — path, title, referrer, screen width — already
 * in the query string, so the proxy only needs to pass that string through, minus the query.
 */
export async function proxyCollect(req: Request, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const url = new URL(req.url);
  if (url.pathname !== '/sa/count') return new Response(null, { status: 404 });
  if (req.method !== 'GET' && req.method !== 'POST') return new Response(null, { status: 405 });

  const headers = new Headers();
  const ua = req.headers.get('user-agent');
  if (ua) headers.set('user-agent', ua);

  try {
    const res = await fetchImpl(`${UPSTREAM}/count?${stripQuery(url.search)}`, {
      method: req.method,
      headers,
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
