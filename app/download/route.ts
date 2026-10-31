import { DOWNLOAD_URL } from '#lib/links.ts';
import { zapstoreRelease } from '#modules/home/queries/landing.server.ts';

/** The newest Zapstore APK. The download overlay's QR code points here. */
export async function GET() {
  const zapstore = await zapstoreRelease();
  return Response.redirect(zapstore?.url || DOWNLOAD_URL, 302);
}
