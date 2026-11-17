import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ZAPLITE_APK, ZAPSTORE_APK, apkSize, apkUrl } from '../../lib/apk.ts';
import { GET as full, HEAD as fullHead } from '../../app/download/route.ts';
import { GET as lite, HEAD as liteHead } from '../../app/download/lite/route.ts';
import { apkRedirect, resetApkRedirectCache } from '../../modules/download/redirect.server.ts';

test('the pinned APKs are well formed', () => {
  for (const apk of [ZAPSTORE_APK, ZAPLITE_APK]) {
    assert.match(apk.sha256, /^[0-9a-f]{64}$/);
    assert.match(apk.certificate, /^[0-9a-f]{64}$/);
    assert.match(apk.version, /^\d+\.\d+\.\d+$/);
    assert.ok(apk.size > 0);
  }
  assert.equal(apkSize({ ...ZAPLITE_APK, size: 1_568_028 }), '1.6 MB');
});

const SAMPLE = { ...ZAPSTORE_APK, fallbackUrl: 'https://github.com/zapstore/zapstore/releases/download/9.9.9/zapstore-9.9.9.apk' };

function cdnAnswers(status: number | Error): { fetchImpl: typeof fetch; calls: string[] } {
  const calls: string[] = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push(`${init?.method} ${String(url)}`);
    if (status instanceof Error) throw status;
    return new Response(null, { status });
  }) as typeof fetch;
  return { fetchImpl, calls };
}

test('/download goes to the CDN when the CDN has the file', async () => {
  resetApkRedirectCache();
  const { fetchImpl, calls } = cdnAnswers(200);
  const res = await apkRedirect(SAMPLE, fetchImpl);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), apkUrl(SAMPLE));
  assert.deepEqual(calls, [`HEAD ${apkUrl(SAMPLE)}`]);
});

test('/download goes to the release page when the CDN answers 404 or fails', async () => {
  for (const answer of [404, 500, new Error('timeout')]) {
    resetApkRedirectCache();
    const res = await apkRedirect(SAMPLE, cdnAnswers(answer).fetchImpl);
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), SAMPLE.fallbackUrl);
  }
});

test('the CDN answer is remembered, so a busy page does not ask every time', async () => {
  resetApkRedirectCache();
  const { fetchImpl, calls } = cdnAnswers(404);
  await apkRedirect(SAMPLE, fetchImpl);
  await apkRedirect(SAMPLE, fetchImpl);
  assert.equal(calls.length, 1);
});

test('an APK with no release-page copy always goes to the CDN, without asking', async () => {
  resetApkRedirectCache();
  const { fetchImpl, calls } = cdnAnswers(404);
  const res = await apkRedirect({ ...ZAPLITE_APK, fallbackUrl: undefined }, fetchImpl);
  assert.equal(res.headers.get('location'), apkUrl(ZAPLITE_APK));
  assert.equal(calls.length, 0);
});

test('an APK with a url goes there, without asking the CDN', async () => {
  resetApkRedirectCache();
  const { fetchImpl, calls } = cdnAnswers(404);
  const bundle = { ...ZAPSTORE_APK, url: 'https://zapstore.dev/downloads/zapstore-9.9.9-bundle.apk', fallbackUrl: undefined };
  const res = await apkRedirect(bundle, fetchImpl);
  assert.equal(res.headers.get('location'), bundle.url);
  assert.equal(apkUrl(bundle), bundle.url);
  assert.equal(calls.length, 0);
});

test('the pinned Zapstore APK is this version\u2019s file, the bundle APK on the server or the update APK on GitHub', () => {
  const { version, url, fallbackUrl } = ZAPSTORE_APK;
  if (url) {
    assert.equal(url, `https://zapstore.dev/downloads/zapstore-${version}-bundle.apk`);
    assert.equal(fallbackUrl, undefined);
  } else {
    assert.equal(fallbackUrl, `https://github.com/zapstore/zapstore/releases/download/${version}/zapstore-${version}.apk`);
  }
});

test('both routes answer GET and HEAD', () => {
  assert.equal(typeof full, 'function');
  assert.equal(typeof lite, 'function');
  assert.equal(fullHead, full);
  assert.equal(liteHead, lite);
});
