export const ORIGIN = 'https://cdn.zapstore.dev/';
export const BUNNY = 'https://zsapk.b-cdn.net/blobs/';

/**
 * A Bunny optimizer class on our CDN.
 * Blossom forwards `class` and drops every other query, so the origin url is enough.
 * A url hosted anywhere else returns ''.
 */
export function cdnClass(url: string, name: string): string {
  if (!url.startsWith(ORIGIN) && !url.startsWith(BUNNY)) return '';
  const parsed = new URL(url);
  parsed.searchParams.set('class', name);
  return parsed.href;
}

/** The `icon` class: a 192px webp. */
export function iconClass(url: string): string {
  return cdnClass(url, 'icon');
}

/** The `thumblg` class for a screenshot. Other hosts pass through untouched. */
export function screenshotUrl(url: string): string {
  if (!url) return '';
  return cdnClass(url, 'thumblg') || url;
}
