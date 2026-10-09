import assert from 'node:assert/strict';
import { test } from 'node:test';

import { analyticsEnabled } from '../../modules/analytics/host.ts';
import { analyticsScript, proxyCollect, resetAnalyticsCache, sameOriginScript } from '../../modules/analytics/proxy.server.ts';

const SOURCE = [
  '/* Simple Analytics - docs.simpleanalytics.com/script */',
  's=l.location,k="https://"+e;',
  '}(window,{},"zapstore.dev/sa");',
].join('\n');

test('sameOriginScript collects on the page origin', () => {
  const next = sameOriginScript(SOURCE);
  assert.ok(next);
  assert.match(next, /k=s\.origin\+e/);
  assert.match(next, /"\/sa"/);
  assert.match(next, /docs\.simpleanalytics\.com/);
  assert.doesNotMatch(next, /zapstore\.dev\/sa/);
  assert.doesNotMatch(next, /k="https:\/\/"\+e/);
});

test('sameOriginScript refuses a script that would still call Simple Analytics', () => {
  assert.equal(sameOriginScript('/* Simple Analytics */ k="https://scripts.simpleanalyticscdn.com/latest.js"'), null);
  assert.equal(sameOriginScript(`${SOURCE}\nhttps://queue.simpleanalyticscdn.com/simple.gif`), null);
});

test('analytics runs only on zapstore.dev', () => {
  assert.equal(analyticsEnabled('https://zapstore.dev/apps/maps'), true);
  assert.equal(analyticsEnabled('http://localhost:8080/'), false);
  assert.equal(analyticsEnabled('https://preview.example/'), false);
});

test('proxyCollect drops a page view that is not zapstore.dev', async () => {
  let called = false;
  const res = await proxyCollect(new Request('https://zapstore.dev/sa/simple.gif?hostname=localhost%3A8080'), async () => {
    called = true;
    return new Response(null, { status: 500 });
  });
  assert.equal(called, false);
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('content-type'), null);
});

test('proxyCollect forwards a zapstore.dev page view without the visitor IP', async () => {
  const seen: { url: string; headers: Headers }[] = [];
  const res = await proxyCollect(
    new Request('https://zapstore.dev/sa/simple.gif?hostname=zapstore.dev&path=%2Fapps%2Fmaps', {
      headers: {
        'user-agent': 'TestBrowser',
        cookie: 'session=secret',
        referer: 'https://zapstore.dev/search?q=secret',
        'x-forwarded-for': '203.0.113.8',
      },
    }),
    async (input, init) => {
      seen.push({ url: String(input), headers: new Headers(init?.headers) });
      return new Response('gif', { status: 202, headers: { 'content-type': 'image/gif', 'set-cookie': 'a=b' } });
    },
  );
  assert.equal(seen.length, 1);
  const upstream = seen[0];
  assert.equal(upstream?.url, 'https://queue.simpleanalyticscdn.com/simple.gif?hostname=zapstore.dev&path=%2Fapps%2Fmaps');
  assert.equal(upstream?.headers.get('user-agent'), 'TestBrowser');
  assert.equal(upstream?.headers.get('cookie'), null);
  assert.equal(upstream?.headers.get('referer'), null);
  assert.equal(upstream?.headers.get('x-forwarded-for'), null);
  assert.equal(res.status, 202);
  assert.equal(res.headers.get('set-cookie'), null);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(await res.text(), 'gif');
});

test('proxyCollect forwards an append body and ignores other paths', async () => {
  let body = '';
  const res = await proxyCollect(
    new Request('https://zapstore.dev/sa/append', {
      method: 'POST',
      body: JSON.stringify({ hostname: 'Zapstore.dev', type: 'append' }),
    }),
    async (_input, init) => {
      body = String(init?.body ?? '');
      return new Response(null, { status: 202 });
    },
  );
  assert.equal(res.status, 202);
  assert.equal(body, '{"hostname":"Zapstore.dev","type":"append"}');

  const missing = await proxyCollect(new Request('https://zapstore.dev/sa/other'), async () => {
    throw new Error('should not fetch');
  });
  assert.equal(missing.status, 404);
});

test('analyticsScript serves the rewritten script from cache', async () => {
  resetAnalyticsCache();
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls += 1;
    return new Response(SOURCE, { status: 200 });
  };
  const ok = await analyticsScript(fetchImpl);
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /k=s\.origin\+e/);
  const again = await analyticsScript(fetchImpl);
  assert.match(await again.text(), /k=s\.origin\+e/);
  assert.equal(calls, 1);

  resetAnalyticsCache();
  const down = await analyticsScript(async () => new Response('nope', { status: 500 }));
  assert.equal(down.status, 502);
});
