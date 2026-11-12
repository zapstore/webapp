import { artifactsDB, blossomDB, int, rows, text } from '#db/relay.server.ts';
import { appQuality } from './relay.server.ts';
import { indexerApp } from './indexer.server.ts';
import { securityView } from '#modules/apps/facts.ts';
import { c1Proofs } from './proofs.server.ts';
import {
  KIND, banReason, eventsByIds, eventsByTag, hashBanReason, listing, profile, tagOf, tagsOf,
  type ListingHead, type StoredEvent,
} from './relay.server.ts';
import type { ListingView, AssetView, ReleaseView, PublisherView, ArtifactsView, AppDetail } from '../types.ts';
export type { ListingView, AssetView, ReleaseView, PublisherView, ArtifactsView, AppDetail };

const MAX_RELEASES = 30;

export function webURL(value: string): string {
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.host ? value : '';
  } catch {
    return '';
  }
}

function listingView(head: ListingHead, count: number): ListingView {
  const t = head.tags;
  return {
    eventId: head.eventId,
    summary: tagOf(t, 'summary'),
    content: head.content.trim(),
    url: webURL(tagOf(t, 'url')),
    repository: webURL(tagOf(t, 'repository')),
    license: tagOf(t, 'license'),
    platforms: tagsOf(t, 'f'),
    tags: tagsOf(t, 't'),
    images: tagsOf(t, 'image').filter(webURL),
    updated: head.at,
    others: Math.max(count - 1, 0),
  };
}

function publisherView(pubkey: string): PublisherView {
  const p = profile(pubkey);
  return {
    pubkey,
    name: p?.name ?? '',
    nip05: p?.nip05 ?? '',
    website: webURL(p?.website ?? ''),
    banned: banReason('nostr', pubkey) !== null,
  };
}

function releases(id: string, pubkey: string): ReleaseView[] {
  const evs = eventsByTag(KIND.release, 'i', id, 200)
    .filter((ev) => !pubkey || ev.pubkey === pubkey)
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, MAX_RELEASES);
  const refs = evs.map((ev) => tagsOf(ev.tags, 'e'));
  const assets = new Map<string, AssetView>();
  for (const ev of eventsByIds(refs.flat())) {
    if (ev.kind !== KIND.asset) continue;
    const t = ev.tags;
    assets.set(ev.id, {
      hash: tagOf(t, 'x').toLowerCase(),
      filename: tagOf(t, 'filename'),
      variant: tagOf(t, 'variant'),
      url: webURL(tagOf(t, 'url')),
      mime: tagOf(t, 'm'),
      size: Number(tagOf(t, 'size')) || 0,
      platforms: tagsOf(t, 'f'),
      versionCode: tagOf(t, 'version_code'),
      minSdk: tagOf(t, 'min_platform_version'),
      targetSdk: tagOf(t, 'target_platform_version'),
      commit: tagOf(t, 'commit'),
      cert: tagOf(t, 'apk_certificate_hash').toLowerCase(),
      ancestors: tagsOf(t, 'apk_certificate_ancestor'),
      stored: '',
      banReason: null,
      certBanned: false,
    });
  }
  return evs.map((ev, i) => {
    const found = refs[i]!.map((ref) => assets.get(ref)).filter((a): a is AssetView => !!a);
    return {
      eventId: ev.id,
      version: tagOf(ev.tags, 'version'),
      channel: tagOf(ev.tags, 'c'),
      notes: ev.content.trim(),
      created: ev.created_at,
      assets: found,
      missing: refs[i]!.length - found.length,
    };
  });
}

/** Storage and ban state for the latest release's files. */
function checkAssets(rel: ReleaseView): void {
  const blobs = blossomDB();
  for (const a of rel.assets) {
    if (blobs) {
      const row = /^[0-9a-f]{64}$/.test(a.hash) ? rows(blobs, 'SELECT state FROM blobs WHERE hash = ?', a.hash)[0] : undefined;
      a.stored = row ? text(row, 'state') : 'missing';
    }
    a.banReason = hashBanReason(a.hash);
    a.certBanned = /^[0-9a-f]{64}$/.test(a.cert) && banReason('cert', a.cert) !== null;
  }
}

/**
 * The release the public page shows: main channel, the greatest version code, then the newest.
 * Enrichment counts as current when it was read from one of that release's files.
 */
function shownRelease(all: ReleaseView[]): ReleaseView | null {
  const code = (r: ReleaseView) => Math.max(-1, ...r.assets.map((a) => Number(a.versionCode) || -1));
  const main = all.filter((r) => r.channel === 'main' && r.assets.length > 0);
  main.sort((a, b) => code(b) - code(a) || b.created - a.created || (a.eventId < b.eventId ? -1 : 1));
  return main[0] ?? null;
}

/** The listing, its releases, and the files those releases name, as stored. */
function relayEvents(id: string, pubkey: string): StoredEvent[] {
  const listings = eventsByTag(KIND.app, 'd', id, 20);
  const rels = eventsByTag(KIND.release, 'i', id, 200)
    .filter((ev) => !pubkey || ev.pubkey === pubkey)
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, MAX_RELEASES);
  const assetIds = [...new Set(rels.flatMap((ev) => tagsOf(ev.tags, 'e')))];
  const assets = eventsByIds(assetIds).filter((ev) => ev.kind === KIND.asset);
  return [...listings, ...rels, ...assets];
}

function artifacts(id: string, shown: ReleaseView | null, license: string): ArtifactsView | null {
  const db = artifactsDB();
  if (!db) return null;
  const r = rows(db, 'SELECT about, security, queries, apk, length(vector) AS v, length(icon) AS i FROM app WHERE id = ?', id)[0];
  if (!r) return null;
  const apk = text(r, 'apk');
  const raw = text(r, 'security').trim();
  const stamp = appQuality()?.byId.get(id);
  return {
    about: text(r, 'about').trim(),
    queries: text(r, 'queries').split('\n').map((l) => l.trim()).filter(Boolean),
    vector: int(r, 'v') > 0,
    icon: int(r, 'i') > 0,
    apk,
    current: !!shown && !!apk && shown.assets.some((a) => a.hash === apk),
    security: raw ? securityView(raw, license) : null,
    rawSecurity: raw,
    quality: stamp?.quality ?? '',
    note: stamp?.note ?? '',
    took: stamp?.took ?? 0,
  };
}

export function appDetail(id: string): AppDetail {
  const found = listing(id);
  const head = found?.head ?? null;
  const all = releases(id, head?.pubkey ?? '');
  const latest = all[0] ?? null;
  if (latest) checkAssets(latest);

  const publisher = head ? publisherView(head.pubkey) : null;
  const cert = latest?.assets.find((a) => a.cert)?.cert ?? '';
  const proof = publisher && cert ? (c1Proofs(publisher.pubkey, cert).find((p) => p.cert === cert) ?? null) : null;

  const art = artifacts(id, shownRelease(all), head ? tagOf(head.tags, 'license') : '');
  return {
    id,
    title: head?.name || id,
    found: !!head || all.length > 0 || !!art,
    indexer: indexerApp(id),
    listing: head ? listingView(head, found!.count) : null,
    publisher,
    latest,
    older: all.slice(1),
    cert,
    proof,
    artifacts: art,
    hasArtifactsDB: artifactsDB() !== null,
    events: JSON.stringify(relayEvents(id, head?.pubkey ?? '').map((ev) => ({
      id: ev.id,
      pubkey: ev.pubkey,
      created_at: ev.created_at,
      kind: ev.kind,
      tags: ev.tags,
      content: ev.content,
      sig: ev.sig,
    })), null, 2),
  };
}
