import { signInEnabled } from '#modules/admin/keys.server.ts';
import { newChallenge } from '#modules/admin/session.server.ts';

export async function GET() {
  if (!signInEnabled()) return new Response('Not Found', { status: 404 });
  return Response.json({ challenge: newChallenge() }, { headers: { 'cache-control': 'no-store' } });
}
