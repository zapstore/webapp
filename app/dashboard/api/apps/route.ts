import { readGate, reply } from '#modules/admin/access.server.ts';
import { appsView } from '#modules/admin/queries/apps.server.ts';

/** Every app id on the relay, listed or not. Staff only. */
export async function GET(req: Request) {
  const session = readGate(true);
  if (session instanceof Response) return session;
  const q = new URL(req.url).searchParams;
  return reply({ ok: true, view: appsView(q.get('q') ?? '', q.get('filter') ?? '', q.get('offset') ?? '') });
}
