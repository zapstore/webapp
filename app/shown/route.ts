import { shownApps } from '#modules/apps/queries/shown.server.ts';

/** `/shown?id=<app id>&id=…`: which of those apps the catalog shows, with their names and icons. Public catalog data only. */
export async function GET(req: Request) {
  const ids = new URL(req.url).searchParams.getAll('id').filter((id) => /^[^\s]{1,200}$/.test(id));
  const body = await shownApps(ids);
  return Response.json(body, { headers: { 'cache-control': 'public, max-age=300' } });
}
