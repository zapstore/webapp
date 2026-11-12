import { artifactsDB, rows } from '#db/relay.server.ts';
import { staffSession } from '#modules/admin/session.server.ts';

/** The enricher's icon for an app, from artifacts.db. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!staffSession()) return new Response('Forbidden', { status: 403 });
  const db = artifactsDB();
  const id = params.id;
  if (!db || !/^[A-Za-z0-9._-]{1,255}$/.test(id)) return new Response('Not Found', { status: 404 });
  const icon = rows(db, 'SELECT icon FROM app WHERE id = ?', id)[0]?.icon;
  if (!(icon instanceof Uint8Array) || icon.length === 0) return new Response('Not Found', { status: 404 });
  return new Response(new Uint8Array(icon), { headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=86400' } });
}
