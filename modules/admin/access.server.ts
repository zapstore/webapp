import { relayDB } from '#db/relay.server.ts';
import { isStaff, signInEnabled } from './keys.server.ts';
import { currentSession, type AdminSession } from './session.server.ts';

const NO_STORE = { 'cache-control': 'no-store' };

export function reply(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

/** The session for a relay read, or the response that refuses it. `'admin'` lets only admins in; `true`, staff. */
export function readGate(only: boolean | 'admin'): AdminSession | Response {
  if (!signInEnabled()) return new Response('Not Found', { status: 404 });
  const session = currentSession();
  if (!session) return reply({ ok: false, error: 'Sign in again.' }, 401);
  if (only === 'admin' && session.role !== 'admin') return reply({ ok: false, error: 'Admins only.' }, 403);
  if (only === true && !isStaff(session.role)) return reply({ ok: false, error: 'Admins and viewers only.' }, 403);
  if (!relayDB()) return reply({ ok: false, error: 'Relay data is unavailable.' }, 503);
  return session;
}

export function relayKey(): string {
  return (process.env.CATALOG_PUBKEY ?? '').toLowerCase();
}
