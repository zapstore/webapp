'use server';

import { npubEncode, shortNpub } from '#lib/utils/npub.ts';
import { catalogPubkey } from '#modules/apps/catalog.server.ts';
import { proofOwner, type ProofCandidate } from '#modules/apps/coordinates.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { readProfile } from '#modules/catalog/profile.server.ts';
import { remoteProfile } from '#modules/catalog/profile-relays.server.ts';
import { appIdsByCertificate, iconSrc, listingRefs, listingsById, perRequest, proofEvents, proofsBy, type CatalogApp } from '#modules/catalog/read.server.ts';
import { stacksBy } from '#modules/apps/queries/stacks.server.ts';
import { releaseItem, stackItem } from '#modules/apps/activity.ts';
import type { ActivityItem, SearchHit, StackCard } from '#modules/apps/types.ts';

/** Releases of their own apps the feed holds. */
const RELEASES = 30;

/** A profile lists at most this many apps of its own. */
const MAX_APPS = 400;

export interface ProfilePage {
  pubkey: string;
  npub: string;
  name: string;
  hasName: boolean;
  about: string;
  picture: string;
  nip05: string;
  website: string;
  apps: SearchHit[];
  /** Stacks this key published that name a catalog app, newest first. */
  stacks: StackCard[];
  /** Their latest releases and stack updates, which the Activity feed shows at once. Their comments and zaps join them in the browser. */
  activity: ActivityItem[];
}

/** Metadata and the page share one build per request. */
export async function profilePage(pubkey: string): Promise<ProfilePage> {
  return perRequest(`profile-page:${pubkey}`, () => buildProfilePage(pubkey));
}

async function buildProfilePage(pubkey: string): Promise<ProfilePage> {
  const npub = npubEncode(pubkey);
  const [stored, apps, stacks] = await Promise.all([readProfile(pubkey), appsOf(pubkey), stacksBy(pubkey)]);
  const profile = stored.name || stored.about || stored.picture ? stored : (await remoteProfile(pubkey)) ?? stored;
  return {
    pubkey,
    npub,
    name: profile.name || shortNpub(npub),
    hasName: !!profile.name,
    about: profile.about,
    picture: profile.picture,
    nip05: profile.nip05,
    website: profile.website,
    apps: apps.map(hit),
    stacks,
    activity: [...apps.slice(0, RELEASES).map(release).flatMap(releaseItem), ...stacks.flatMap(stackItem)],
  };
}

/**
 * The key's catalog apps: those whose certificate it owns by an active C1
 * proof, and those it signs unless it is the catalog's own key.
 */
async function appsOf(pubkey: string): Promise<CatalogApp[]> {
  const key = pubkey.toLowerCase();
  const signed = await proofsBy(key);
  const certs = [...new Set(signed.map((event) => (event.tags.find((tag) => tag[0] === 'd')?.[1] ?? '').toLowerCase()))];
  const catalog = catalogPubkey();
  const [proofs, refs] = await Promise.all([
    proofEvents(certs),
    key === catalog ? [] : listingRefs({ authors: [key], limit: MAX_APPS }),
  ]);
  const now = Math.floor(Date.now() / 1000);
  const owned = new Set(certs.filter((cert) => {
    const candidates = proofs.flatMap((event): ProofCandidate[] =>
      event.id && event.pubkey && event.tags.some((tag) => tag[0] === 'd' && tag[1]?.toLowerCase() === cert)
        ? [{ id: event.id, pubkey: event.pubkey, createdAt: event.created_at, tags: event.tags }]
        : []);
    return proofOwner(candidates, now) === key;
  }));
  const ids = [...refs.map((ref) => ref.appId), ...await appIdsByCertificate([...owned])];
  const rows = await listingsById(ids);
  return rows
    .filter((row) => row.name && (owned.has(row.certificate) || (row.pubkey.toLowerCase() === key && key !== catalog)))
    .sort((a, b) => b.releaseDate - a.releaseDate || (a.appId < b.appId ? -1 : 1));
}

function hit(row: CatalogApp): SearchHit {
  return { ident: row.appId, name: row.name, icon: iconSrc(row.icon, row.iconUrl), summary: row.summary || plainLead(row.content) };
}

/** An app of theirs as a release row. The icon is not inlined: the feed sits below the apps. */
function release(row: CatalogApp): SearchHit {
  return { ident: row.appId, name: row.name, icon: iconSrc(row.icon, row.iconUrl, false), summary: row.summary || plainLead(row.content), ...(row.version ? { version: row.version, releasedAt: row.releaseDate } : {}) };
}
