import { npubEncode } from '#lib/utils/npub.ts';
import { activeProof, type ProofCandidate } from '#modules/apps/coordinates.ts';
import { readProfiles } from '#modules/catalog/profile.server.ts';
import { proofEvents } from '#modules/catalog/read.server.ts';
import type { Author, SearchHit } from '#modules/apps/types.ts';

const HEX64 = /^[0-9a-f]{64}$/;

/**
 * The claimed author of each app in a list: the owner of its certificate by an active NIP-C1 proof, named from their
 * kind 0 on the catalog relay. An app nobody has claimed, or whose owner has no name, is left out of the map, and so is any app whose proofs could not be read, so a list never fails for want of a byline. Two reads for the
 * whole list, not one per row.
 */
export async function authorsOf(apps: { appId: string; certificate: string }[]): Promise<Map<string, Author>> {
  const out = new Map<string, Author>();
  const certs = [...new Set(apps.map((app) => app.certificate.toLowerCase()).filter((cert) => HEX64.test(cert)))];
  if (certs.length === 0) return out;
  try {
    const events = await proofEvents(certs);
    const now = Math.floor(Date.now() / 1000);
    const owners = new Map<string, string>();
    for (const cert of certs) {
      const candidates = events.flatMap((event): ProofCandidate[] =>
        event.id && event.pubkey && event.tags.some((tag) => tag[0] === 'd' && tag[1]?.toLowerCase() === cert)
          ? [{ id: event.id, pubkey: event.pubkey, createdAt: event.created_at, tags: event.tags }]
          : []);
      const proof = activeProof(candidates, now);
      if (proof) owners.set(cert, proof.pubkey.trim().toLowerCase());
    }
    const profiles = await readProfiles([...new Set(owners.values())]);
    for (const app of apps) {
      const owner = owners.get(app.certificate.toLowerCase());
      if (!owner) continue;
      const profile = profiles.get(owner);
      // A key no profile names is left out, as on Android: a raw npub says nothing in a list.
      if (!profile?.name) continue;
      out.set(app.appId, { name: profile.name, picture: profile.picture, npub: npubEncode(owner) });
    }
  } catch (err) {
    console.error('catalog: authors read failed', err);
  }
  return out;
}

/** Sets `author` on each hit whose app is claimed. `rows` are the listings the hits were made from, in any order. */
export async function withAuthors(hits: SearchHit[], rows: { appId: string; certificate: string }[]): Promise<void> {
  if (hits.length === 0) return;
  const authors = await authorsOf(rows);
  for (const hit of hits) {
    const author = authors.get(hit.ident);
    if (author) hit.author = author;
  }
}
