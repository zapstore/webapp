import { apkUrl } from '#lib/apk.ts';
import type { ApkRelease } from '#lib/apk.ts';

// /download sends people to the file's `url`, or else to the CDN. A release can be on the forge before it is on the
// CDN, because zsp uploads the APK only when the app has no public source. So the CDN is asked first, and the forge
// copy is the answer when the CDN does not have the file.

const CHECK_TIMEOUT_MS = 3000;
const FOUND_TTL_MS = 5 * 60 * 1000;
const MISSING_TTL_MS = 60 * 1000;

const verdicts = new Map<string, { onCdn: boolean; until: number }>();

export function resetApkRedirectCache(): void {
  verdicts.clear();
}

async function onCdn(url: string, fetchImpl: typeof fetch): Promise<boolean> {
  const now = Date.now();
  const known = verdicts.get(url);
  if (known && known.until > now) return known.onCdn;
  let found = false;
  try {
    const res = await fetchImpl(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(CHECK_TIMEOUT_MS) });
    found = res.status >= 200 && res.status < 400;
  } catch {
    found = false;
  }
  verdicts.set(url, { onCdn: found, until: now + (found ? FOUND_TTL_MS : MISSING_TTL_MS) });
  return found;
}

/** A 302 to the apk's file (`url`, or the CDN), or to its `fallbackUrl` when the CDN does not have it. */
export async function apkRedirect(apk: ApkRelease, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const cdn = apkUrl(apk);
  if (!apk.fallbackUrl || (await onCdn(cdn, fetchImpl))) return Response.redirect(cdn, 302);
  return Response.redirect(apk.fallbackUrl, 302);
}
