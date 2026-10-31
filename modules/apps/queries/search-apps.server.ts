'use server';

import { createConnection } from 'node:net';
import { plainLead } from '#modules/apps/parse.ts';
import { SEARCH_FACTS, foldQuery, normalizeQuery, queryFacts, type SearchFact } from '#modules/apps/search-facts.ts';
import { iconSrc, listingsById, type CatalogApp } from '#modules/catalog/read.server.ts';
import { searchAllowed } from '#modules/apps/search-limit.server.ts';
import { socketPath } from '#modules/admin/socket.server.ts';
import type { SearchHit } from '#modules/apps/types.ts';

const MIN_SEARCH_LENGTH = 2;
/** Four rows of three. The relay is asked for one more than the pages so far, to know whether there is a next. */
const PAGE_SIZE = 12;
/** Hits checked for an app the query names. */
const NAME_PROBE = 5;
const TIMEOUT_MS = 4000;

export interface SearchResult {
  hits: SearchHit[];
  /** Facts filtering the result: phrases from the query plus [added], minus [removed]. */
  facts: SearchFact[];
  /** The relay did not answer. */
  unavailable?: boolean;
  /** The relay ranked more hits than this page holds. Only set when true. */
  more?: boolean;
}

/** One NIP-50 REQ. Resolves to the hit app ids in rank order, or null when the relay did not answer. */
export type Nip50 = (filter: { kinds: number[]; search: string; limit: number }) => Promise<string[] | null>;

/**
 * Sends the query to the relay over relay.sock as a NIP-50 REQ, reads the
 * hits from relay.db, and renders them in search order. Every search fact
 * goes in as `filter:` or `-filter:`, so the relay filters on exactly the
 * facts shown.
 */
export async function searchApps(
  query: string,
  added: SearchFact[] = [],
  removed: SearchFact[] = [],
  send: Nip50 = nip50,
  page = 1,
): Promise<SearchResult> {
  if (query.trim().length < MIN_SEARCH_LENGTH) return { hits: [], facts: [] };
  if (!(await searchAllowed())) return { hits: [], facts: [], unavailable: true };
  const facts = await searchFacts(query, added, removed, (search) => send({ kinds: [32267], search, limit: NAME_PROBE }));
  const search = [query.trim(), ...SEARCH_FACTS.map((fact) => `${facts.includes(fact) ? '' : '-'}filter:${fact}`)].join(' ');
  const first = (Math.max(1, Math.floor(page)) - 1) * PAGE_SIZE;
  const ranked = await send({ kinds: [32267], search, limit: first + PAGE_SIZE + 1 });
  if (!ranked) return { hits: [], facts, unavailable: true };
  const ids = ranked.slice(first, first + PAGE_SIZE);

  let rows: CatalogApp[];
  try {
    rows = await listingsById(ids);
  } catch {
    return { hits: [], facts, unavailable: true };
  }
  const hits: SearchHit[] = rows.map((row) => ({
    ident: row.appId,
    name: row.name,
    summary: row.summary || plainLead(row.content),
    icon: iconSrc(row.icon, row.iconUrl),
  }));
  return ranked.length > first + PAGE_SIZE ? { hits, facts, more: true } : { hits, facts };
}

/**
 * A query that names an app adds no facts. Only a query with a fact phrase
 * asks: the relay's own top hits for the plain query, with the facts off.
 */
async function searchFacts(query: string, added: SearchFact[], removed: SearchFact[], probe: (search: string) => Promise<string[] | null>): Promise<SearchFact[]> {
  const normalized = normalizeQuery(query);
  let parsed = queryFacts(normalized);
  if (parsed.length > 0) {
    const plain = [query.trim(), ...SEARCH_FACTS.map((fact) => `-filter:${fact}`)].join(' ');
    const ids = await probe(plain).catch(() => null);
    const rows = ids ? await listingsById(ids).catch(() => [] as CatalogApp[]) : [];
    if (rows.some((row) => row.appId.toLowerCase() === normalized || foldQuery(row.name) === normalized)) parsed = [];
  }
  return SEARCH_FACTS.filter((fact) => (parsed.includes(fact) || added.includes(fact)) && !removed.includes(fact));
}

/** relay.sock answers NIP-01, one JSON array per line. It skips the relay's IP rate limit. */
function nip50(filter: object): Promise<string[] | null> {
  const path = socketPath();
  if (!path) return Promise.resolve(null);
  return new Promise((resolve) => {
    const ids: string[] = [];
    let buffer = '';
    let settled = false;
    const finish = (result: string[] | null) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };
    const socket = createConnection(path, () => socket.write(`${JSON.stringify(['REQ', 'search', filter])}\n`));
    socket.setEncoding('utf8');
    socket.setTimeout(TIMEOUT_MS, () => {
      console.error('search: relay timed out');
      finish(null);
    });
    socket.on('data', (chunk: string) => {
      buffer += chunk;
      let end: number;
      while ((end = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        let parsed: unknown;
        try {
          parsed = JSON.parse(line);
        } catch {
          continue;
        }
        if (!Array.isArray(parsed) || parsed[1] !== 'search') continue;
        if (parsed[0] === 'EVENT') {
          const id = appIdOf(parsed[2]);
          if (id && !ids.includes(id)) ids.push(id);
        } else if (parsed[0] === 'EOSE') {
          return finish(ids);
        } else if (parsed[0] === 'CLOSED') {
          console.error(`search: relay closed the request: ${String(parsed[2] ?? '')}`);
          return finish(null);
        }
      }
    });
    socket.on('error', (err: NodeJS.ErrnoException) => {
      console.error(`search: relay socket ${path}: ${err.code ?? err.message}`);
      finish(null);
    });
    socket.on('end', () => finish(null));
  });
}

function appIdOf(event: unknown): string {
  if (!event || typeof event !== 'object' || Reflect.get(event, 'kind') !== 32267) return '';
  const tags = Reflect.get(event, 'tags');
  if (!Array.isArray(tags)) return '';
  const d = tags.find((tag) => Array.isArray(tag) && tag[0] === 'd');
  return typeof d?.[1] === 'string' ? d[1] : '';
}

