import { reply, readGate } from '#modules/admin/access.server.ts';
import { appDetail } from '#modules/admin/queries/app.server.ts';
import { c1Proofs } from '#modules/admin/queries/proofs.server.ts';
import { listing } from '#modules/admin/queries/relay.server.ts';

/**
 * What the signed-in key may do to one app, for the page's developer tools: edit the listing, and claim or renew the proof.
 * Any signed-in key may ask. `edit` is set only for the active owner or delegate of the certificate that signs the app,
 * and only once the relay holds a release for it, which is when the relay accepts a lone listing from them.
 */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = readGate(false);
  if (session instanceof Response) return session;
  if (!/^[A-Za-z0-9._-]{1,255}$/.test(params.id)) return reply({ ok: false, error: 'Invalid app id.' }, 400);
  const detail = appDetail(params.id);
  const cert = detail.found ? detail.cert : '';
  const proof = cert ? (c1Proofs(session.pubkey, cert).find((p) => p.cert === cert) ?? null) : null;
  const head = proof?.status === 'Active' && detail.latest ? listing(params.id)?.head : null;
  return reply({
    ok: true,
    pubkey: session.pubkey,
    cert,
    proof,
    edit: head ? { name: head.name, content: head.content, tags: head.tags } : null,
  });
}
