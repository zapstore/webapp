'use server';

import { npubEncode, shortNpub } from '#lib/utils/npub.ts';
import { foldQuery } from '#modules/apps/search-facts.ts';
import type { Person } from '#modules/apps/types.ts';
import type { NostrEvent } from '#modules/catalog/event.server.ts';
import { fields } from '#modules/catalog/profile.server.ts';
import { authorProfileEvents } from '#modules/catalog/read.server.ts';

const MIN_LENGTH = 2;
const SHOWN = 8;
/** Profiles read before ranking. A pattern that matches this many is too common to rank by hand. */
const READ = 200;

/**
 * People who authored something the catalog shows, whose name or NIP-05 address holds the query. Matches are
 * ranked: the whole name, the start of the name, the start of a word in it, anywhere in it, then the address.
 * The newest profile of a key is the one read.
 */
export async function searchPeople(query: string): Promise<Person[]> {
  const needle = foldQuery(query);
  if (Array.from(needle).length < MIN_LENGTH) return [];
  const newest = new Map<string, NostrEvent>();
  for (const event of await authorProfileEvents(needle, READ)) {
    const prev = newest.get(event.pubkey);
    if (!prev || event.created_at > prev.created_at) newest.set(event.pubkey, event);
  }
  const found: { rank: number; person: Person }[] = [];
  for (const event of newest.values()) {
    const profile = fields(event);
    const rank = rankOf(foldQuery(profile.name), foldQuery(profile.nip05), needle);
    if (rank < 0) continue;
    const npub = npubEncode(event.pubkey);
    found.push({ rank, person: { npub, name: profile.name || shortNpub(npub), picture: profile.picture, nip05: profile.nip05 } });
  }
  found.sort((a, b) => a.rank - b.rank || a.person.name.length - b.person.name.length || a.person.npub.localeCompare(b.person.npub));
  return found.slice(0, SHOWN).map((entry) => entry.person);
}

/** Lower is better. -1 is no match. */
function rankOf(name: string, nip05: string, needle: string): number {
  if (name === needle) return 0;
  if (name.startsWith(needle)) return 1;
  if (name.split(/[\s._-]+/u).some((word) => word.startsWith(needle))) return 2;
  if (name.includes(needle)) return 3;
  return nip05.includes(needle) ? 4 : -1;
}
