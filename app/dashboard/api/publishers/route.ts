import { readGate, reply } from '#modules/admin/access.server.ts';
import { publishersView } from '#modules/admin/queries/publishers.server.ts';

/** Every key with a listing on the relay. Staff only. */
export async function GET(req: Request) {
  const session = readGate(true);
  if (session instanceof Response) return session;
  return reply({ ok: true, view: publishersView(new URL(req.url).searchParams.get('q') ?? '') });
}
