import { adminEnabled } from '#modules/admin/keys.server.ts';
import { indexerCommand } from '#modules/admin/indexer-socket.server.ts';
import { indexedApp } from '#modules/admin/queries/indexer.server.ts';
import { currentSession, sameOrigin, staffSession } from '#modules/admin/session.server.ts';

const headers = { 'cache-control': 'no-store' };
const APP_ID = /^[A-Za-z0-9._-]{1,255}$/;

function refuse(status: number, error: string) {
  return Response.json({ ok: false, error }, { status, headers });
}

/** Whether the indexer tracks the app, and how its latest forced publish stands. */
export async function GET(req: Request) {
  if (!adminEnabled()) return new Response('Not Found', { status: 404 });
  const session = staffSession();
  if (!session) return refuse(403, 'Sign in as an admin or viewer.');
  const app = new URL(req.url).searchParams.get('app') ?? '';
  if (!APP_ID.test(app)) return refuse(400, 'Invalid app id.');
  const tracked = indexedApp(app);
  if (!tracked) return Response.json({ ok: true, tracked: false }, { headers });
  const status = await indexerCommand('status', app);
  return Response.json({ ok: true, tracked: true, enabled: tracked.enabled, job: status.ok ? status.job : undefined }, { headers });
}

/** Starts a check and publish of one app. The indexer answers at once; GET follows the job. */
export async function POST(req: Request) {
  if (!adminEnabled()) return new Response('Not Found', { status: 404 });
  if (!sameOrigin(req)) return refuse(403, 'Cross-site request refused.');
  const session = currentSession();
  if (!session) return refuse(401, 'Sign in again.');
  if (session.role !== 'admin') return refuse(403, 'Only admins can publish.');
  const body = await req.text();
  if (body.length > 1024) return refuse(413, 'The request is too large.');
  let app = '';
  try {
    app = String(JSON.parse(body).app ?? '');
  } catch {
    return refuse(400, 'The request is not valid JSON.');
  }
  if (!APP_ID.test(app)) return refuse(400, 'Invalid app id.');
  const reply = await indexerCommand('publish', app);
  return Response.json(reply, { status: reply.ok ? 200 : 422, headers });
}
