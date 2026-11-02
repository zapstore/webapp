'use server';

import { npubEncode, shortNpub } from '#lib/utils/npub.ts';
import { catalogPubkey } from '#modules/apps/catalog.server.ts';
import { activeProof, appCoordinates, zapstorePubkey, type ProofCandidate } from '#modules/apps/coordinates.ts';
import { securityView } from '#modules/apps/facts.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { releaseSource } from '#modules/apps/source.server.ts';
import { findApp } from '#modules/apps/queries/find-app.server.ts';
import { renderMarkdown } from '#modules/apps/markdown.ts';
import { mentionNames } from '#modules/catalog/mentions.server.ts';
import { tagValue } from '#modules/apps/tags.ts';
import { readProfile } from '#modules/catalog/profile.server.ts';
import { remoteProfile } from '#modules/catalog/profile-relays.server.ts';
import { iconSrc, listing, listingRefs, listingsById, perRequest, proofEvents } from '#modules/catalog/read.server.ts';
import type { AppPage, Person, Publisher, ReleaseNote, SearchHit } from '#modules/apps/types.ts';

/** Metadata and the page share one build per request. */
export async function appPage(ident: string): Promise<AppPage | null> {
  return perRequest(`app-page:${ident}`, () => buildAppPage(ident));
}

async function buildAppPage(ident: string): Promise<AppPage | null> {
  const [app, row] = await Promise.all([findApp(ident), listing(ident)]);
  if (!app || !row) return null;
  const listed = row.pubkey.toLowerCase() !== catalogPubkey();
  const [owner, others, source, signer] = await Promise.all([
    publisher(row.certificate),
    related(app.tags, ident),
    releaseSource(ident),
    listed ? signerOf(row.pubkey) : null,
  ]);

  return {
    ...app,
    publisher: owner,
    developerListed: listed,
    signer,
    releaseSource: source,
    security: securityView(row.security, row.license),
    certificates: row.certificateCount,
    releases: releaseNote(row, await mentionNames([row.releaseNotes])),
    social: social(ident, row.pubkey, owner?.pubkey ?? ''),
    sources: row.sources,
    related: others,
  };
}

/** The key that signed the listing, named from its kind 0 when there is one. */
async function signerOf(pubkey: string): Promise<Person> {
  const key = pubkey.toLowerCase();
  const npub = npubEncode(key);
  const stored = await readProfile(key);
  const profile = stored.name || stored.picture ? stored : (await remoteProfile(key)) ?? stored;
  return { npub, name: profile.name || shortNpub(npub), picture: profile.picture, nip05: profile.nip05 };
}

/** Where the browser looks for comments and zaps. Zaps are paid to the catalog key, the signer, or the C1 owner. */
function social(ident: string, signer: string, owner: string): AppPage['social'] {
  const catalog = catalogPubkey();
  const recipients = [...new Set([catalog, signer, owner, zapstorePubkey].map((key) => key.trim().toLowerCase()).filter(Boolean))];
  // Whose relay lists to read: the catalog key, and the C1 proof author or else the listing signer.
  const lists = [...new Set([catalog, owner || signer].map((key) => key.trim().toLowerCase()).filter(Boolean))];
  return { coordinates: appCoordinates(catalog, ident, signer, owner), lists, recipients };
}

async function publisher(cert: string): Promise<Publisher | null> {
  const proofs = (await proofEvents([cert])).flatMap((event): ProofCandidate[] => {
    if (!event.id || !event.pubkey) return [];
    return [{ id: event.id, pubkey: event.pubkey, createdAt: event.created_at, tags: event.tags }];
  });
  const proof = activeProof(proofs, Math.floor(Date.now() / 1000));
  if (!proof) return null;
  const owner = proof.pubkey.trim().toLowerCase();
  const npub = npubEncode(owner);
  const profile = await readProfile(owner);
  return {
    pubkey: owner,
    npub,
    name: profile.name || shortNpub(npub),
    picture: profile.picture,
    proof: { id: proof.id, createdAt: proof.createdAt, expiry: Number(tagValue(proof.tags, 'expiry')) },
  };
}

function releaseNote(row: { version: string; releaseDate: number; releaseNotes: string }, names: Record<string, string>): ReleaseNote[] {
  if (!row.version) return [];
  const content = row.releaseNotes.trim();
  return [{ version: row.version, date: row.releaseDate, notes: content ? renderMarkdown(content, false, names) : '' }];
}

/** Other apps in the first tag. A failed read leaves the section out. */
async function related(tags: string[], ident: string): Promise<SearchHit[]> {
  const tag = tags[0];
  if (!tag) return [];
  const hits: SearchHit[] = [];
  const rows = await listingRefs({ '#t': [tag], limit: 24 })
    .then((refs) => listingsById(refs.map((ref) => ref.appId)))
    .catch(() => []);
  for (const row of rows) {
    if (row.appId === ident || !row.name || !row.tags.includes(tag)) continue;
    const icon = iconSrc(row.icon, row.iconUrl);
    if (!icon) continue;
    hits.push({
      ident: row.appId,
      name: row.name,
      icon,
      summary: row.summary || plainLead(row.content),
    });
    if (hits.length === 6) break;
  }
  return hits;
}
