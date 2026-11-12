import { ZAPSTORE_APK } from '#lib/apk.ts';
import { apkRedirect } from '#modules/download/redirect.server.ts';

/** The newest Zapstore APK, from the CDN, or from the GitHub release while the CDN lacks it. The version and hash are in `lib/apk.ts`. The download overlay's QR code points here. */
export function GET() {
  return apkRedirect(ZAPSTORE_APK);
}

/** Link checkers and download managers often ask with HEAD first. */
export const HEAD = GET;
