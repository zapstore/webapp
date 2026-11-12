import { signInEnabled } from '#modules/admin/keys.server.ts';
import { clearedCookie, sameOrigin, secureRequest, sessionCookie, sessionValue } from '#modules/admin/session.server.ts';
import { checkSignIn } from '#modules/admin/sign-in.server.ts';

const headers = { 'cache-control': 'no-store' };

export async function POST(req: Request) {
  if (!signInEnabled()) return new Response('Not Found', { status: 404 });
  if (!sameOrigin(req)) return Response.json({ error: 'Cross-site request refused.' }, { status: 403, headers });
  const body = await req.text();
  if (body.length > 8192) return Response.json({ error: 'The request is too large.' }, { status: 413, headers });
  const result = checkSignIn(body, new URL(req.url).host);
  if ('error' in result) return Response.json(result, { status: 403, headers });
  return Response.json(
    { ok: true },
    { headers: { ...headers, 'set-cookie': sessionCookie(sessionValue(result.pubkey), secureRequest(req)) } },
  );
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: 'Cross-site request refused.' }, { status: 403, headers });
  return Response.json({ ok: true }, { headers: { ...headers, 'set-cookie': clearedCookie(secureRequest(req)) } });
}
