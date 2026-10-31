import { addressOf } from '#lib/utils/naddr.ts';
import { npubEncode, pubkeyFrom } from '#lib/utils/npub.ts';
import { iconSrc, listingsById } from '#modules/catalog/read.server.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { stackPage } from '#modules/apps/queries/stacks.server.ts';
import type { Embed } from '#modules/apps/types.ts';

/** Refs a comment can hold, at most, in one request. */
const MAX_REFS = 24;

function decoded(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * The cards for refs like `stacks/<naddr>`, `stacks/<npub>/<id>`, `apps/<id>` and `apps/<naddr>`.
 * A ref the catalog does not show is left out, and the comment keeps its plain link.
 */
export async function embedsOf(refs: string[]): Promise<Record<string, Embed>> {
  const out: Record<string, Embed> = {};
  await Promise.all([...new Set(refs)].slice(0, MAX_REFS).map(async (ref) => {
    const card = await one(ref).catch(() => null);
    if (card) out[ref] = card;
  }));
  return out;
}

async function one(ref: string): Promise<Embed | null> {
  const [section, first, second, ...rest] = ref.split('/');
  if (rest.length || !first) return null;
  if (section === 'stacks') {
    const address = second === undefined ? addressOf(first, 30267) : null;
    const pubkey = address?.pubkey ?? pubkeyFrom(decoded(first));
    const id = address?.identifier ?? (second === undefined ? '' : decoded(second));
    if (!pubkey || !id) return null;
    const page = await stackPage(pubkey, id);
    if (!page) return null;
    const { stack } = page;
    return {
      kind: 'stack',
      href: `/stacks/${npubEncode(pubkey)}/${encodeURIComponent(stack.id)}`,
      name: stack.name,
      text: stack.private
        ? `Private stack. Only ${stack.curator.name} can see its apps.`
        : stack.description || `${stack.count} ${stack.count === 1 ? 'app' : 'apps'} by ${stack.curator.name}`,
      icons: stack.apps.map((app) => app.icon).filter(Boolean).slice(0, 4),
      private: stack.private === true,
    };
  }
  if (section === 'apps' && second === undefined) {
    const ident = addressOf(first, 32267)?.identifier ?? decoded(first);
    const row = (await listingsById([ident]))[0];
    if (!row) return null;
    return {
      kind: 'app',
      href: `/apps/${encodeURIComponent(row.appId)}`,
      name: row.name,
      text: row.summary || plainLead(row.content),
      icons: [iconSrc(row.icon, row.iconUrl)].filter(Boolean),
      private: false,
    };
  }
  return null;
}
