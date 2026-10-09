import type { DatabaseSync } from 'node:sqlite';

import { httpsOnly, tagValue, tagValues } from '#modules/apps/tags.ts';
import { readBundle, type Member } from '#modules/catalog/archive.server.ts';
import { parseEvent, type NostrEvent } from '#modules/catalog/event.server.ts';

const HEX64 = /^[0-9a-f]{64}$/;
const KINDS = new Set([0, 3063, 30063, 30267, 30509, 32267]);
const LISTING = new Set([3063, 30063, 32267]);
const APP_FILES = new Set(['about', 'security', 'vector', 'icon.webp']);
const VECTOR_LEN = 768;

interface Diff {
  events: { event: NostrEvent; raw: string }[];
  coords: { kind: number; pubkey: string; d: string }[];
  deleted: string[];
  bans: { appId: string; reason: string }[];
}

interface ListingTriple {
  appId: string;
  pubkey: string;
  app: NostrEvent;
  release: NostrEvent;
  asset: NostrEvent;
}

/** Applies one bundle. The file is already from the relay, so the manifest is not checked. The write is this transaction. */
export function importBundle(db: DatabaseSync, bytes: Uint8Array, pubkey: string, _now = Math.floor(Date.now() / 1000)): { from: number; to: number } {
  const key = pubkey.trim().toLowerCase();
  if (!HEX64.test(key)) throw new Error('CATALOG_PUBKEY is required and must be 64 hex characters');
  const members = readBundle(bytes);
  const byName = new Map(members.map((member) => [member.name, member]));
  const manifest = readManifest(members[0]!.data);
  const stored = catalogRow(db);
  if (manifest.from !== (stored?.epoch ?? 0)) throw new Error(`manifest from ${manifest.from} does not match catalog epoch ${stored?.epoch ?? 0}`);
  if (manifest.to < manifest.from) throw new Error('manifest to is behind from');

  const diff = parseDiff(byName.get('diff.jsonl'));
  const listings = listingTriples(diff.events);
  const artifacts = artifactMembers(byName);
  rejectConflicts(diff, listings);

  db.exec('BEGIN IMMEDIATE');
  try {
    if (manifest.from === 0) {
      db.exec('DELETE FROM apps');
      db.exec('DELETE FROM bans');
      db.exec('DELETE FROM replaceable');
    }
    for (const listing of listings.values()) {
      insertApp(db, listing);
      db.prepare('DELETE FROM bans WHERE app_id = ?').run(listing.appId);
    }
    for (const item of diff.events) {
      if (LISTING.has(item.event.kind)) continue;
      const d = replaceableD(item.event);
      db.prepare(`
        INSERT INTO replaceable (kind, pubkey, d, event)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(kind, pubkey, d) DO UPDATE SET event = excluded.event
      `).run(item.event.kind, item.event.pubkey, d, item.raw);
    }
    for (const coord of diff.coords) {
      db.prepare('DELETE FROM replaceable WHERE kind = ? AND pubkey = ? AND d = ?').run(coord.kind, coord.pubkey, coord.d);
    }
    for (const appId of diff.deleted) {
      db.prepare('DELETE FROM apps WHERE app_id = ?').run(appId);
    }
    for (const ban of diff.bans) {
      db.prepare(`
        INSERT INTO bans (app_id, reason) VALUES (?, ?)
        ON CONFLICT(app_id) DO UPDATE SET reason = excluded.reason
      `).run(ban.appId, ban.reason);
    }
    applyArtifacts(db, artifacts);
    db.prepare(`
      INSERT INTO catalog (id, pubkey, epoch) VALUES (1, ?, ?)
      ON CONFLICT(id) DO UPDATE SET pubkey = excluded.pubkey, epoch = excluded.epoch
    `).run(key, manifest.to);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { from: manifest.from, to: manifest.to };
}

/** Reads `from` and `to`. The signature and the manifest pubkey are not checked. */
function readManifest(raw: Buffer): { from: number; to: number; pubkey: string } {
  const event = parseEvent(raw.toString('utf8'), false);
  if (event.kind !== 30078) throw new Error('manifest kind must be 30078');
  const from = numberTag(event, 'from');
  const to = numberTag(event, 'to');
  const version = numberTag(event, 'v');
  if (version !== 1) throw new Error(`unsupported catalog-sync version ${version}`);
  const d = tag(event, 'd');
  if (d !== `${from}-${to}-${version}`) throw new Error('manifest d does not match from, to, and v');
  return { from, to, pubkey: event.pubkey };
}

function parseDiff(member: Member | undefined): Diff {
  const diff: Diff = { events: [], coords: [], deleted: [], bans: [] };
  if (!member || member.data.length === 0) return diff;
  let phase = 0;
  for (const line of member.data.toString('utf8').split('\n')) {
    if (!line) continue;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      throw new Error('invalid diff line');
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid diff line');
    if (Reflect.has(value, 'id')) {
      if (phase !== 0) throw new Error('diff lines are out of order');
      const event = parseEvent(line, false);
      if (event.kind === 10067) continue;
      if (!KINDS.has(event.kind)) throw new Error(`unexpected event kind ${event.kind}`);
      if (event.kind === 30267 && !tag(event, 'd')) throw new Error('stack missing d');
      diff.events.push({ event, raw: line });
      continue;
    }
    if (Reflect.has(value, 'delete')) {
      if (phase > 1 || Reflect.has(value, 'kind') || Reflect.has(value, 'banned')) throw new Error('delete line has mixed forms');
      phase = 2;
      const ids = Reflect.get(value, 'delete');
      if (!Array.isArray(ids) || ids.length === 0 || diff.deleted.length > 0) throw new Error('invalid delete line');
      for (const id of ids) {
        if (typeof id !== 'string' || !id || diff.deleted.includes(id)) throw new Error('invalid delete line');
        diff.deleted.push(id);
      }
      continue;
    }
    if (Reflect.get(value, 'banned') === true) {
      if (phase < 2) throw new Error('diff lines are out of order');
      phase = 3;
      const appId = Reflect.get(value, 'app_id');
      const reason = Reflect.get(value, 'reason');
      if (typeof appId !== 'string' || !appId || typeof reason !== 'string') throw new Error('invalid ban line');
      diff.bans.push({ appId, reason });
      continue;
    }
    if (phase > 1) throw new Error('diff lines are out of order');
    phase = 1;
    const kind = Reflect.get(value, 'kind');
    const pubkey = Reflect.get(value, 'pubkey');
    const d = Reflect.get(value, 'd');
    if (typeof kind !== 'number' || typeof pubkey !== 'string' || !HEX64.test(pubkey) || typeof d !== 'string' || Reflect.has(value, 'app_id')) {
      throw new Error('invalid delete line');
    }
    diff.coords.push({ kind, pubkey, d });
  }
  return diff;
}

function listingTriples(events: { event: NostrEvent; raw: string }[]): Map<string, ListingTriple> {
  const groups = new Map<string, { event: NostrEvent; raw: string }[]>();
  for (const item of events) {
    if (!LISTING.has(item.event.kind)) continue;
    const appId = item.event.kind === 32267 ? tag(item.event, 'd') : tag(item.event, 'i');
    if (!appId || !validAppId(appId)) throw new Error('listing app id is invalid');
    const group = groups.get(appId) ?? [];
    group.push(item);
    groups.set(appId, group);
  }
  const listings = new Map<string, ListingTriple>();
  for (const [appId, group] of groups) {
    const one = (kind: number) => group.filter((item) => item.event.kind === kind);
    const apps = one(32267);
    const releases = one(30063);
    const assets = one(3063);
    if (apps.length !== 1 || releases.length !== 1 || assets.length !== 1) throw new Error(`partial triple for ${appId}`);
    const pubkey = apps[0]!.event.pubkey;
    if (releases[0]!.event.pubkey !== pubkey || assets[0]!.event.pubkey !== pubkey) throw new Error(`partial triple for ${appId}`);
    listings.set(appId, { appId, pubkey, app: apps[0]!.event, release: releases[0]!.event, asset: assets[0]!.event });
  }
  return listings;
}

function rejectConflicts(diff: Diff, listings: Map<string, ListingTriple>): void {
  const seen = new Set<string>();
  for (const item of diff.events) {
    if (LISTING.has(item.event.kind)) continue;
    const key = `coord:${item.event.kind}:${item.event.pubkey}:${replaceableD(item.event)}`;
    if (seen.has(key)) throw new Error(`duplicate logical key ${key}`);
    seen.add(key);
  }
  for (const appId of diff.deleted) {
    if (listings.has(appId)) throw new Error(`event and delete for ${appId}`);
  }
  for (const ban of diff.bans) {
    if (!diff.deleted.includes(ban.appId)) throw new Error(`ban for ${ban.appId} is not in the delete list`);
  }
  for (const coord of diff.coords) {
    const key = `coord:${coord.kind}:${coord.pubkey}:${coord.d}`;
    if (seen.has(key)) throw new Error(`event and delete for ${key}`);
  }
}

function artifactMembers(byName: Map<string, Member>): Map<string, Member> {
  const out = new Map<string, Member>();
  for (const [name, member] of byName) {
    if (name === 'manifest.json' || name === 'diff.jsonl' || name === 'index') continue;
    if (HEX64.test(name.slice(0, -5)) && name.endsWith('.webp')) {
      if (member.data.length === 0) throw new Error(`bad avatar ${name}`);
      out.set(name, member);
      continue;
    }
    const slash = name.indexOf('/');
    if (slash <= 0 || slash !== name.lastIndexOf('/')) throw new Error(`unexpected catalog member ${name}`);
    const appId = name.slice(0, slash);
    const file = name.slice(slash + 1);
    if (!validAppId(appId) || !APP_FILES.has(file)) throw new Error(`unexpected catalog member ${name}`);
    if (file === 'vector' && member.data.length !== VECTOR_LEN) throw new Error(`vector ${appId}`);
    if ((file === 'about' || file === 'security') && member.data.includes(0)) throw new Error(`${file} ${appId} contains NUL`);
    if (file === 'icon.webp' && member.data.length === 0) throw new Error(`icon ${appId} exceeds size limit`);
    out.set(name, member);
  }
  return out;
}

function insertApp(db: DatabaseSync, listing: ListingTriple): void {
  const hashes = listing.asset.tags
    .filter((tag) => tag[0] === 'apk_certificate_hash' && HEX64.test((tag[1] ?? '').toLowerCase()))
    .map((tag) => tag[1]!.toLowerCase());
  const urls = tagValues(listing.asset.tags, 'url').map(httpsOnly).filter(Boolean);
  const versionCode = Number(tagValue(listing.asset.tags, 'version_code'));
  const size = Number(tagValue(listing.asset.tags, 'size'));
  db.prepare(`
    INSERT INTO apps (
      app_id, pubkey, name, summary, content, icon_url, images, repository, website, license,
      categories, arches, version, version_code, release_date, release_notes, size, asset_url,
      filename, sha256, certificate, certificate_count, min_platform, sources
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(app_id) DO UPDATE SET
      pubkey = excluded.pubkey,
      name = excluded.name,
      summary = excluded.summary,
      content = excluded.content,
      icon_url = excluded.icon_url,
      images = excluded.images,
      repository = excluded.repository,
      website = excluded.website,
      license = excluded.license,
      categories = excluded.categories,
      arches = excluded.arches,
      version = excluded.version,
      version_code = excluded.version_code,
      release_date = excluded.release_date,
      release_notes = excluded.release_notes,
      size = excluded.size,
      asset_url = excluded.asset_url,
      filename = excluded.filename,
      sha256 = excluded.sha256,
      certificate = excluded.certificate,
      certificate_count = excluded.certificate_count,
      min_platform = excluded.min_platform,
      sources = excluded.sources
  `).run(
    listing.appId,
    listing.pubkey,
    tagValue(listing.app.tags, 'name'),
    tagValue(listing.app.tags, 'summary').replace(/\s+/g, ' ').trim(),
    listing.app.content,
    httpsOnly(tagValue(listing.app.tags, 'icon')),
    JSON.stringify(tagValues(listing.app.tags, 'image').map(httpsOnly).filter(Boolean)),
    httpsOnly(tagValue(listing.app.tags, 'repository')),
    httpsOnly(tagValue(listing.app.tags, 'url')),
    tagValue(listing.app.tags, 'license'),
    JSON.stringify(tagValues(listing.app.tags, 't')),
    JSON.stringify(tagValues(listing.app.tags, 'f').map((name) => name.replace(/^android-/, ''))),
    tagValue(listing.asset.tags, 'version') || tagValue(listing.release.tags, 'version'),
    Number.isSafeInteger(versionCode) ? versionCode : 0,
    listing.release.created_at,
    listing.release.content,
    Number.isSafeInteger(size) && size > 0 ? size : 0,
    urls.find((url) => url.endsWith('.apk')) ?? urls[0] ?? '',
    tagValue(listing.asset.tags, 'filename'),
    tagValue(listing.asset.tags, 'x'),
    hashes[0] ?? '',
    new Set(hashes).size,
    tagValue(listing.asset.tags, 'min_platform_version'),
    JSON.stringify([...new Set(urls.map((url) => URL.parse(url)?.hostname ?? '').filter(Boolean))]),
  );
}

function applyArtifacts(db: DatabaseSync, artifacts: Map<string, Member>): void {
  const present = new Set(db.prepare('SELECT app_id FROM apps').all().map((row) => text(row, 'app_id')));
  for (const [name, member] of artifacts) {
    if (name.endsWith('.webp') && !name.includes('/')) continue;
    const slash = name.indexOf('/');
    const appId = name.slice(0, slash);
    const file = name.slice(slash + 1);
    if (!present.has(appId)) throw new Error(`artifact for unknown app ${appId}`);
    if (file === 'about') {
      db.prepare('UPDATE apps SET about = ? WHERE app_id = ?').run(member.data.toString('utf8'), appId);
    } else if (file === 'security') {
      db.prepare('UPDATE apps SET security = ? WHERE app_id = ?').run(member.data.toString('utf8'), appId);
    } else if (file === 'vector') {
      db.prepare('UPDATE apps SET vector = ? WHERE app_id = ?').run(member.data, appId);
    } else {
      db.prepare('UPDATE apps SET icon = ? WHERE app_id = ?').run(member.data, appId);
    }
  }
}

function replaceableD(event: NostrEvent): string {
  if (event.kind === 0 || event.kind === 10067) return '';
  return tag(event, 'd');
}

function catalogRow(db: DatabaseSync): { pubkey: string; epoch: number } | null {
  const row = db.prepare('SELECT pubkey, epoch FROM catalog WHERE id = 1').get();
  if (!row || typeof row !== 'object') return null;
  const pubkey = text(row, 'pubkey');
  const epoch = Reflect.get(row, 'epoch');
  if (!pubkey || typeof epoch !== 'number') return null;
  return { pubkey, epoch };
}

function numberTag(event: NostrEvent, key: string): number {
  const raw = event.tags.find((item) => item[0] === key)?.[1] ?? '';
  if (!/^\d+$/.test(raw)) throw new Error(`manifest ${key} is missing`);
  return Number(raw);
}

function tag(event: NostrEvent, key: string): string {
  return event.tags.find((item) => item[0] === key)?.[1] ?? '';
}

function validAppId(id: string): boolean {
  return id.length > 0 && id.length <= 255 && !id.includes('\0') && !id.includes('/') && !id.includes('\\') && !id.includes('..');
}

function text(row: unknown, key: string): string {
  if (!row || typeof row !== 'object') return '';
  const value = Reflect.get(row, key);
  return typeof value === 'string' ? value : '';
}
