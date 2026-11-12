import { npubEncode } from '#lib/utils/npub.ts';
import { signInEnabled } from '#modules/admin/keys.server.ts';
import { currentSession } from '#modules/admin/session.server.ts';
import { readProfile } from '#modules/catalog/profile.server.ts';

/** Who is signed in, for the header and the islands on cached public pages. */
export async function GET() {
  if (!signInEnabled()) return new Response('Not Found', { status: 404 });
  const session = currentSession();
  const headers = { 'cache-control': 'no-store' };
  if (!session) return Response.json({ ok: false }, { status: 401, headers });
  // The name and picture come from the key's kind 0 on the catalog relay. Without one the header shows the npub.
  const profile = await readProfile(session.pubkey).catch(() => null);
  return Response.json({
    ok: true,
    pubkey: session.pubkey,
    npub: npubEncode(session.pubkey),
    role: session.role,
    name: profile?.name ?? '',
    picture: profile?.picture ?? '',
  }, { headers });
}
