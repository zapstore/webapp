import { readGate, relayKey, reply } from '#modules/admin/access.server.ts';
import { appDetail } from '#modules/admin/queries/app.server.ts';

/** The relay's record of one app, for admins only. A developer's own tools are `./dev`. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = readGate('admin');
  if (session instanceof Response) return session;
  if (!/^[A-Za-z0-9._-]{1,255}$/.test(params.id)) return reply({ ok: false, error: 'Invalid app id.' }, 400);
  const detail = appDetail(params.id);
  if (!detail.found) return reply({ ok: false, error: 'The relay has no app with this id.' }, 404);
  return reply({ ok: true, detail, admin: true, staff: true, relay: relayKey() });
}
