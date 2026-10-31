import { pubkeyFrom } from '#lib/utils/npub.ts';
import { readGate, relayKey, reply } from '#modules/admin/access.server.ts';
import { isStaff } from '#modules/admin/keys.server.ts';
import { publisherDetail } from '#modules/admin/queries/publishers.server.ts';

/** The relay's record of one key, for staff and for the key itself. */
export async function GET(_req: Request, { params }: { params: { pubkey: string } }) {
  const session = readGate(false);
  if (session instanceof Response) return session;
  const pubkey = pubkeyFrom(params.pubkey);
  if (!pubkey) return reply({ ok: false, error: 'Invalid key.' }, 400);
  const staff = isStaff(session.role);
  if (!staff && pubkey !== session.pubkey) return reply({ ok: false, error: 'Not yours.' }, 403);
  const detail = publisherDetail(pubkey);
  return reply({ ok: true, detail, admin: session.role === 'admin', staff, relay: relayKey() });
}
