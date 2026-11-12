import { adminEnabled } from '#modules/admin/keys.server.ts';
import { staffSession } from '#modules/admin/session.server.ts';
import { relayCommand } from '#modules/admin/socket.server.ts';

export async function GET(req: Request) {
  if (!adminEnabled()) return new Response('Not Found', { status: 404 });
  if (!staffSession()) return Response.json({ ok: false, error: 'Sign in as an admin or viewer.' }, { status: 403 });
  const query = new URL(req.url).searchParams;
  const kind = query.get('kind') ?? '';
  const target = query.get('target') ?? '';
  if (!/^(|enrich|seal)$/.test(kind) || target.length > 255) return Response.json({ ok: false, error: 'Invalid filter.' }, { status: 400 });
  const reply = await relayCommand({ op: 'jobs', ...(kind && { kind }), ...(target && { target }) });
  return Response.json(reply, { headers: { 'cache-control': 'no-store' } });
}
