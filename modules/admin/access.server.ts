import { relayDB } from '#db/relay.server.ts';
import { isStaff, signInEnabled } from './keys.server.ts';
import { c1Proofs } from './queries/proofs.server.ts';
import { currentSession, type AdminSession } from './session.server.ts';
import type { AppDetail } from './types.ts';

const NO_STORE = { 'cache-control': 'no-store' };

export function reply(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

/** The session for a relay read, or the response that refuses it. */
export function readGate(staffOnly: boolean): AdminSession | Response {
  if (!signInEnabled()) return new Response('Not Found', { status: 404 });
  const session = currentSession();
  if (!session) return reply({ ok: false, error: 'Sign in again.' }, 401);
  if (staffOnly && !isStaff(session.role)) return reply({ ok: false, error: 'Admins and viewers only.' }, 403);
  if (!relayDB()) return reply({ ok: false, error: 'Relay data is unavailable.' }, 503);
  return session;
}

/** The key lists the app, or owns its signing certificate by an active proof. */
export function ownsApp(pubkey: string, d: AppDetail): boolean {
  if (d.publisher?.pubkey === pubkey) return true;
  if (!d.cert) return false;
  return c1Proofs(pubkey, d.cert).some((p) => p.cert === d.cert && p.role === 'Owner' && p.status === 'Active');
}

export function relayKey(): string {
  return (process.env.CATALOG_PUBKEY ?? '').toLowerCase();
}
