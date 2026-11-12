import { ZAPLITE_APK } from '#lib/apk.ts';
import { apkRedirect } from '#modules/download/redirect.server.ts';

/** The newest Zaplite APK, from the CDN. The version and hash are in `lib/apk.ts`. */
export function GET() {
  return apkRedirect(ZAPLITE_APK);
}

export const HEAD = GET;
