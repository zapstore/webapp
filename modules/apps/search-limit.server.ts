import { getRequest, rateLimit } from '@webjsdev/server';

/** Searches per minute per visitor IP. SEARCH_RATE_LIMIT overrides it. */
const PER_MINUTE = 300;

const limit = rateLimit({
  window: '1m',
  max: Number(process.env.SEARCH_RATE_LIMIT?.trim() || PER_MINUTE),
  key: 'search:',
  trustProxy: true,
});

/**
 * Whether this visitor may run another search this minute. Search reaches the relay over
 * `relay.sock`, which skips the relay's own IP limit, so the site counts here. The check sits
 * in the search itself: the Apps page runs it for `?q=`, and so does a direct call to it from the
 * browser. Without a request, as in a test, there is nobody to count.
 */
export async function searchAllowed(req: Request | null | undefined = getRequest()): Promise<boolean> {
  if (!req) return true;
  return (await limit(req, async () => new Response(null))).status !== 429;
}
