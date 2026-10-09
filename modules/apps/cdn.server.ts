const ORIGIN = 'https://cdn.zapstore.dev/';
const BUNNY = 'https://zsapk.b-cdn.net/blobs/';
const HASH = /^[0-9a-f]{64}$/;

const resolved = new Map<string, Promise<string>>();

/**
 * Bunny stores a blob as `<sha256>.<ext>` and needs the extension to find it.
 * cdn.zapstore.dev knows the extension and answers with a redirect, so ask it
 * once per hash and remember the Bunny url. Blobs are content-addressed, so a
 * resolved url never goes stale.
 */
function bunnyBase(url: string): Promise<string> {
  if (!url.startsWith(ORIGIN)) return Promise.resolve(url);
  const hash = url.slice(ORIGIN.length).split(/[?#.]/)[0] ?? '';
  if (!HASH.test(hash)) return Promise.resolve(url);

  let pending = resolved.get(hash);
  if (!pending) {
    pending = lookup(hash);
    resolved.set(hash, pending);
    pending.then((found) => { if (!found.startsWith(BUNNY)) resolved.delete(hash); });
  }
  return pending;
}

async function lookup(hash: string): Promise<string> {
  const fallback = ORIGIN + hash;
  try {
    // HEAD is answered in place; only GET gets the redirect to Bunny.
    const res = await fetch(fallback, { redirect: 'manual', signal: AbortSignal.timeout(4000) });
    await res.body?.cancel();
    const location = res.headers.get('location') ?? '';
    return location.startsWith(BUNNY) ? location.split('?')[0] ?? fallback : fallback;
  } catch {
    return fallback;
  }
}

export function onBunny(url: string): boolean {
  return url.startsWith(BUNNY);
}

/** A 192px webp of an app icon, straight from Bunny. Icons hosted elsewhere pass through untouched. */
export async function iconUrl(url: string): Promise<string> {
  if (!url) return '';
  const base = await bunnyBase(url);
  return base.startsWith(BUNNY) || base.startsWith(ORIGIN) ? `${base}?class=icon` : base;
}

/** A screenshot resized by Bunny to `width` and served as webp. */
export async function screenshotUrl(url: string, width: number): Promise<string> {
  if (!url) return '';
  const base = await bunnyBase(url);
  return base.startsWith(BUNNY) ? `${base}?width=${width}&format=webp` : base;
}
