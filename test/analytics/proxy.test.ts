import assert from 'node:assert/strict';
import { test } from 'node:test';

import { analyticsEnabled } from '../../modules/analytics/host.ts';
import { analyticsScript, proxyCollect, resetAnalyticsCache } from '../../modules/analytics/proxy.server.ts';

test('analytics runs only on zapstore.dev', () => {
  assert.equal(analyticsEnabled('https://zapstore.dev/apps/maps'), true);
  assert.equal(analyticsEnabled('http://localhost:8080/'), false);
  assert.equal(analyticsEnabled('https://preview.example/'), false);
});

test('proxyCollect only answers /sa/count', async () => {
  const res = await proxyCollect(new Request('https://zapstore.dev/sa/other'), async () => {
    throw new Error('should not fetch');
  });
  assert.equal(res.status, 404);
});

test('proxyCollect rejects a method GoatCounter never sends', async () => {
  const res = await proxyCollect(new Request('https://zapstore.dev/sa/count', { method: 'PUT' }), async () => {
    throw new Error('should not fetch');
  });
  assert.equal(res.status, 405);
});

test('proxyCollect forwards the beacon query string, user-agent only, no cookie or referer', async () => {
  const seen: { url: string; method: string; headers: Headers }[] = [];
  const res = await proxyCollect(
    new Request('https://zapstore.dev/sa/count?p=%2Fapps%2Fmaps&t=Maps&r=&s=390&b=0&q=&rnd=ab12c', {
      method: 'POST',
      headers: {
        'user-agent': 'TestBrowser',
        cookie: 'session=secret',
        referer: 'https://zapstore.dev/search?q=secret',
        'x-forwarded-for': '203.0.113.8',
      },
    }),
    async (input, init) => {
      seen.push({ url: String(input), method: String(init?.method), headers: new Headers(init?.headers) });
      return new Response(null, { status: 202 });
    },
  );
  assert.equal(seen.length, 1);
  const upstream = seen[0];
  assert.equal(upstream?.method, 'POST');
  assert.equal(upstream?.url, 'http://127.0.0.1:8083/stats/count?p=%2Fapps%2Fmaps&t=Maps&r=&s=390&b=0&rnd=ab12c');
  assert.equal(upstream?.headers.get('user-agent'), 'TestBrowser');
  assert.equal(upstream?.headers.get('cookie'), null);
  assert.equal(upstream?.headers.get('referer'), null);
  assert.equal(upstream?.headers.get('x-forwarded-for'), null);
  assert.equal(res.status, 202);
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('proxyCollect strips a search term from both p and q before it reaches GoatCounter', async () => {
  const seen: string[] = [];
  const res = await proxyCollect(
    new Request('https://zapstore.dev/sa/count?p=%2Fapps%3Fq%3Dmaps&t=Apps&r=&s=390&b=0&q=%3Fq%3Dmaps&rnd=zz9'),
    async (input) => {
      seen.push(String(input));
      return new Response(null, { status: 202 });
    },
  );
  assert.equal(seen[0], 'http://127.0.0.1:8083/stats/count?p=%2Fapps&t=Apps&r=&s=390&b=0&rnd=zz9');
  assert.equal(res.status, 202);
});

test('proxyCollect also forwards the GET image fallback', async () => {
  const seen: string[] = [];
  const res = await proxyCollect(
    new Request('https://zapstore.dev/sa/count?p=%2F'),
    async (input) => {
      seen.push(String(input));
      return new Response('gif', { status: 200, headers: { 'content-type': 'image/gif' } });
    },
  );
  assert.equal(seen[0], 'http://127.0.0.1:8083/stats/count?p=%2F');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/gif');
});

test('analyticsScript serves count.js from cache', async () => {
  resetAnalyticsCache();
  let calls = 0;
  const fetchImpl: typeof fetch = async (input) => {
    calls += 1;
    assert.equal(input, 'http://127.0.0.1:8083/stats/count.js');
    return new Response('window.goatcounter = {};', { status: 200 });
  };
  const ok = await analyticsScript(fetchImpl);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('content-type'), 'text/javascript; charset=utf-8');
  assert.match(await ok.text(), /goatcounter/);

  const again = await analyticsScript(fetchImpl);
  assert.equal(again.status, 200);
  assert.equal(calls, 1);

  resetAnalyticsCache();
  const down = await analyticsScript(async () => new Response('nope', { status: 500 }));
  assert.equal(down.status, 502);
});
