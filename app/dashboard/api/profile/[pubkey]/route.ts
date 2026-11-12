import { pubkeyFrom } from '#lib/utils/npub.ts';
import { readGate, relayKey, reply } from '#modules/admin/access.server.ts';
import { publisherDetail } from '#modules/admin/queries/publishers.server.ts';

/** The relay's record of one key, for admins only. */
export async function GET(_req: Request, { params }: { params: { pubkey: string } }) {
  const session = readGate('admin');
  if (session instanceof Response) return session;
  const pubkey = pubkeyFrom(params.pubkey);
  if (!pubkey) return reply({ ok: false, error: 'Invalid key.' }, 400);
  return reply({ ok: true, detail: publisherDetail(pubkey), admin: true, staff: true, relay: relayKey() });
}
