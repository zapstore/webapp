import { parseEvent } from '#modules/catalog/event.server.ts';
import { adminEnabled } from '#modules/admin/keys.server.ts';
import { currentSession, sameOrigin } from '#modules/admin/session.server.ts';
import { relayCommand } from '#modules/admin/socket.server.ts';
import { commandFrom } from '#modules/admin/utils/command.ts';

const headers = { 'cache-control': 'no-store' };

function refuse(status: number, error: string) {
  return Response.json({ ok: false, error }, { status, headers });
}

/** Forwards one signed admin command to relay.sock. The relay checks the signature and the key again. */
export async function POST(req: Request) {
  if (!adminEnabled()) return new Response('Not Found', { status: 404 });
  if (!sameOrigin(req)) return refuse(403, 'Cross-site request refused.');
  const session = currentSession();
  if (!session) return refuse(401, 'Sign in again.');
  if (session.role !== 'admin') return refuse(403, 'Only admins can change the relay.');
  const body = await req.text();
  if (body.length > 16384) return refuse(413, 'The request is too large.');
  let event;
  try {
    event = parseEvent(body);
  } catch {
    return refuse(400, 'The signature is invalid.');
  }
  if (event.pubkey !== session.pubkey) return refuse(403, 'Sign with the key you signed in with.');
  if (Math.abs(event.created_at - Math.floor(Date.now() / 1000)) > 60) return refuse(400, 'The signed command is too old.');
  const cmd = commandFrom((process.env.CATALOG_PUBKEY ?? '').toLowerCase(), event);
  if (!cmd) return refuse(400, 'The signed command is not valid for this relay.');
  const reply = await relayCommand({ op: cmd.op, ...cmd.args, event });
  return Response.json(reply, { status: reply.ok ? 200 : 422, headers });
}
