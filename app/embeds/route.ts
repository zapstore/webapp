import { embedsOf } from '#modules/apps/queries/embeds.server.ts';

/** `/embeds?ref=stacks/<naddr>&ref=apps/<id>`: the small cards a comment shows for links to our own stacks and apps. Public catalog data only. */
export async function GET(req: Request) {
  const refs = new URL(req.url).searchParams.getAll('ref').filter((ref) => /^(?:stacks|apps)\/[^\s]{1,300}$/.test(ref));
  const body = await embedsOf(refs);
  return Response.json(body, { headers: { 'cache-control': 'public, max-age=300' } });
}
