import { ownsApp, readGate, relayKey, reply } from '#modules/admin/access.server.ts';
import { isStaff } from '#modules/admin/keys.server.ts';
import { appDetail } from '#modules/admin/queries/app.server.ts';

/** The relay's record of one app, for staff and for the key that publishes it. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = readGate(false);
  if (session instanceof Response) return session;
  if (!/^[A-Za-z0-9._-]{1,255}$/.test(params.id)) return reply({ ok: false, error: 'Invalid app id.' }, 400);
  const detail = appDetail(params.id);
  const staff = isStaff(session.role);
  if (!staff && !(detail.found && ownsApp(session.pubkey, detail))) return reply({ ok: false, error: 'Not yours.' }, 403);
  if (!detail.found) return reply({ ok: false, error: 'The relay has no app with this id.' }, 404);
  return reply({ ok: true, detail, admin: session.role === 'admin', staff, relay: relayKey() });
}
