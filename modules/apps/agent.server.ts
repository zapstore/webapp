import { appMarkdown } from '#modules/apps/agent.ts';
import { appPage } from '#modules/apps/queries/app-page.server.ts';
import { listingRefs, listingsById } from '#modules/catalog/read.server.ts';

// Every app as Markdown at `/apps/<id>.md`, and as the page's own address with `Accept: text/markdown`.
// The sitemap lists every shown app.

const MARKDOWN = 'text/markdown; charset=utf-8';
/** The sitemap protocol allows 50,000 URLs in one file. */
const SITEMAP_LIMIT = 50_000;
const BATCH = 500;

/** Header values for a page that has a Markdown twin, so a reader that sees only headers can find it. */
export function twinLink(path: string): string {
  return `<${path}.md>; rel="alternate"; type="text/markdown"`;
}

/** The ident an `/apps/<id>.md` or `/apps/<id>` request names, with the Markdown flag. Null for any other path. */
export function appRequest(req: Request): { ident: string; markdown: boolean } | null {
  const url = new URL(req.url);
  const match = /^\/apps\/([^/]+?)(\.md)?\/?$/.exec(url.pathname);
  if (!match) return null;
  let ident: string;
  try {
    ident = decodeURIComponent(match[1]!);
  } catch {
    return null;
  }
  const markdown = match[2] === '.md' || /text\/markdown/.test(req.headers.get('accept') ?? '');
  return { ident, markdown };
}

export async function appMarkdownResponse(req: Request, origin: string): Promise<Response | null> {
  const asked = appRequest(req);
  if (!asked?.markdown) return null;
  const explicit = new URL(req.url).pathname.endsWith('.md');
  const app = await appPage(asked.ident);
  if (!app) return explicit ? new Response('Not found\n', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } }) : null;
  return new Response(req.method === 'HEAD' ? null : appMarkdown(app, origin), {
    headers: { 'content-type': MARKDOWN, 'cache-control': 'public, max-age=300', vary: 'accept' },
  });
}

/** The address of every app the catalog shows, newest first. */
export async function appPaths(): Promise<string[]> {
  const out: string[] = [];
  const seen = new Set<string>();
  let after: { createdAt: number; id: string } | undefined;
  while (out.length < SITEMAP_LIMIT) {
    const refs = await listingRefs({ after, limit: BATCH });
    if (!refs.length) break;
    const shown = await listingsById([...new Set(refs.map((ref) => ref.appId))]);
    for (const row of shown) {
      if (row.name && !seen.has(row.appId)) {
        seen.add(row.appId);
        out.push(`/apps/${encodeURIComponent(row.appId)}`);
      }
    }
    const last = refs[refs.length - 1]!;
    after = { createdAt: last.createdAt, id: last.id };
    if (refs.length < BATCH) break;
  }
  return out;
}
