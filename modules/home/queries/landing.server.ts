'use server';

import { cache } from '@webjsdev/server';
import { relay } from '#db/connection.server.ts';
import { readArtifact } from '#modules/apps/artifacts.server.ts';
import { iconUrl, onBunny } from '#modules/apps/cdn.server.ts';
import { factPills, securityProse } from '#modules/apps/facts.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { rankedZapApps } from '#modules/apps/coordinates.ts';
import { httpsOnly, readTags, tagValue, tagValues } from '#modules/apps/tags.ts';
import type { LandingApp, LandingData, Shelf, ZapstoreApk } from '#modules/home/types.ts';

const LISTINGS = `
  SELECT d.value AS ident, CAST(e.tags AS TEXT) AS tags
  FROM events e
  JOIN tags d ON d.event_id = e.id AND d.key = 'd'
  WHERE e.kind = 32267
  ORDER BY e.created_at DESC
`;

const RELEASES = `
  SELECT t.value AS ident, count(*) AS n, max(e.created_at) AS last
  FROM tags t
  JOIN events e ON e.id = t.event_id
  WHERE t.key = 'i' AND e.kind = 30063
  GROUP BY t.value
`;

const CERTIFICATES = `
  SELECT t.value AS ident, count(DISTINCT c.value) AS n
  FROM tags t
  JOIN events e ON e.id = t.event_id AND e.kind = 3063
  JOIN tags c ON c.event_id = e.id AND c.key = 'apk_certificate_hash'
  WHERE t.key = 'i'
  GROUP BY t.value
`;

const ZAPS = `
  SELECT t.value AS address, count(*) AS n
  FROM tags t
  JOIN events e ON e.id = t.event_id
  WHERE e.kind = 9735 AND t.key = 'a' AND t.value LIKE '32267:%'
  GROUP BY t.value
`;

const VERSIONS = `
  SELECT v.value AS version
  FROM tags t
  JOIN events e ON e.id = t.event_id AND e.kind = 30063
  JOIN tags v ON v.event_id = e.id AND v.key = 'version'
  WHERE t.key = 'i' AND t.value = ?
  ORDER BY e.created_at DESC
  LIMIT 8
`;

const CONTENT = `
  SELECT e.content AS content
  FROM tags d
  JOIN events e ON e.id = d.event_id
  WHERE d.key = 'd' AND d.value = ? AND e.kind = 32267
  ORDER BY e.created_at DESC
  LIMIT 1
`;

const LATEST_ASSET = `
  SELECT CAST(e.tags AS TEXT) AS tags
  FROM tags t
  JOIN events e ON e.id = t.event_id
  WHERE t.key = 'i' AND t.value = ? AND e.kind = 3063
  ORDER BY e.created_at DESC
  LIMIT 1
`;

const SHELF_SIZE = 8;

/** Editorial picks lead each shelf; the catalog fills the rest by category. */
const SHELVES = [
  {
    id: 'essentials',
    label: 'Essentials',
    picks: ['pan.alexander.tordnscrypt.stable', 'com.blitzwallet', 'com.greenart7c3.nostrsigner', 'compress.joshattic.us', 'app.myco'],
    tags: [],
  },
  {
    id: 'bitcoin',
    label: 'Bitcoin',
    picks: ['app.zeusln.zeus', 'network.bisq.mobile.node', 'com.blitzwallet'],
    tags: ['bitcoin', 'wallet', 'lightning'],
  },
  {
    id: 'privacy',
    label: 'Privacy & protection',
    picks: ['pan.alexander.tordnscrypt.stable', 'com.greenart7c3.nostrsigner', 'com.keychat.io'],
    tags: ['privacy', 'security', 'vpn & proxy', 'password & 2fa'],
  },
  {
    id: 'media',
    label: 'Media',
    picks: ['com.solarized.firedown', 'compress.joshattic.us', 'com.myAllVideoBrowser'],
    tags: ['multimedia', 'online media player', 'local media player'],
  },
];

/** Amber: its enrichment carries an about, pills and a security summary, so the hero phone has real content. */
const HERO = 'com.greenart7c3.nostrsigner';
const ZAPSTORE = 'dev.zapstore.app';

interface Listing {
  ident: string;
  name: string;
  icon: string;
  tagline: string;
  categories: string[];
  releases: number;
  lastRelease: number;
  certificates: number;
}

export const landingData = cache(buildLanding, { key: 'landing', ttl: 600 });

async function buildLanding(): Promise<LandingData> {
  const catalog = readCatalog();
  const apps = new Map<string, Promise<LandingApp | null>>();
  const app = (ident: string) => {
    let pending = apps.get(ident);
    if (!pending) {
      const listing = catalog.get(ident);
      pending = listing ? toApp(listing) : Promise.resolve(null);
      apps.set(ident, pending);
    }
    return pending;
  };
  const listed = [...catalog.values()];
  const signed = listed.filter((l) => l.icon && l.releases >= 2 && l.certificates === 1);

  const shelves: Shelf[] = await Promise.all(SHELVES.map(async (shelf) => {
    const fill = shelf.tags.length
      ? signed.filter((l) => l.categories.some((c) => shelf.tags.includes(c))).sort((a, b) => b.lastRelease - a.lastRelease)
      : [...signed].sort((a, b) => b.releases - a.releases);
    const order = unique([...shelf.picks, ...fill.map((l) => l.ident)]);
    return { id: shelf.id, label: shelf.label, apps: await take(order, SHELF_SIZE, app, isShelfReady) };
  }));

  const recentOrder = [...signed].sort((a, b) => b.lastRelease - a.lastRelease).map((l) => l.ident);
  const recent = await take(recentOrder, 6, app, (a) => onBunny(a.icon) && Boolean(a.description));
  const firstShelfApp = shelves[0]?.apps[0] ?? null;

  const zappedOrder = topZapped().filter((ident) => !ident.startsWith('dev.zapstore.'));
  const hero = await app(HERO);
  const enriched = shelves.flatMap((shelf) => shelf.apps).find((a) => a.about && a.pills.length > 0);

  return {
    recent,
    hero: hero?.about && onBunny(hero.icon) ? hero : enriched ?? firstShelfApp,
    shelves,
    zapstore: zapstoreApk(),
    zapped: await take(zappedOrder, 7, app, () => true),
  };
}

function readCatalog(): Map<string, Listing> {
  const db = relay();
  const releases = new Map<string, { n: number; last: number }>();
  for (const row of db.prepare(RELEASES).all()) {
    releases.set(str(row, 'ident'), { n: num(row, 'n'), last: num(row, 'last') });
  }
  const certificates = new Map<string, number>();
  for (const row of db.prepare(CERTIFICATES).all()) certificates.set(str(row, 'ident'), num(row, 'n'));

  const catalog = new Map<string, Listing>();
  for (const row of db.prepare(LISTINGS).all()) {
    const ident = str(row, 'ident');
    if (!ident || catalog.has(ident)) continue;
    const tags = readTags(str(row, 'tags'));
    const name = tags ? tagValue(tags, 'name') : '';
    if (!tags || !name) continue;
    const release = releases.get(ident);
    catalog.set(ident, {
      ident,
      name,
      icon: httpsOnly(tagValue(tags, 'icon')),
      tagline: tagValue(tags, 'summary').replace(/\s+/g, ' ').trim(),
      categories: tagValues(tags, 't').map((t) => t.toLowerCase()),
      releases: release?.n ?? 0,
      lastRelease: release?.last ?? 0,
      certificates: certificates.get(ident) ?? 0,
    });
  }
  return catalog;
}

async function toApp(listing: Listing): Promise<LandingApp> {
  const db = relay();
  const content = str(db.prepare(CONTENT).get(listing.ident), 'content');
  const description = describe(content);
  const version = str(db.prepare(VERSIONS).get(listing.ident), 'version');
  const security = readArtifact(listing.ident, 'security');
  return {
    ident: listing.ident,
    name: listing.name,
    icon: await iconUrl(listing.icon),
    tagline: repeats(listing.tagline, description) ? '' : listing.tagline,
    description,
    about: plainLead(readArtifact(listing.ident, 'about')),
    pills: factPills(security),
    security: plainLead(securityProse(security).body),
    version,
    releases: listing.releases,
    certificates: listing.certificates,
  };
}

/** The first prose paragraph of a listing, skipping headings, badges and images. */
function describe(content: string): string {
  for (const block of content.split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text || /^(#|!\[|\[!\[|<|\||```)/.test(text)) continue;
    const lead = plainLead(text);
    if (lead.length >= 30) return lead;
  }
  return '';
}

function repeats(tagline: string, description: string): boolean {
  const a = tagline.toLowerCase().replace(/[.…\s]+$/, '');
  const b = description.toLowerCase();
  return !a || b.includes(a) || a.includes(b.replace(/…$/, ''));
}

function isShelfReady(app: LandingApp): boolean {
  return onBunny(app.icon) && Boolean(app.description && app.version) && app.releases >= 2 && app.certificates === 1;
}

async function take(
  order: string[],
  count: number,
  app: (ident: string) => Promise<LandingApp | null>,
  keep: (app: LandingApp) => boolean,
): Promise<LandingApp[]> {
  const out: LandingApp[] = [];
  for (let i = 0; i < order.length && out.length < count; i += count) {
    const batch = await Promise.all(order.slice(i, i + count).map(app));
    for (const found of batch) {
      if (found && keep(found) && out.length < count) out.push(found);
    }
  }
  return out;
}

function topZapped(): string[] {
  const rows = relay().prepare(ZAPS).all().map((row) => ({ address: str(row, 'address'), n: num(row, 'n') }));
  return rankedZapApps(rows).slice(0, 40);
}

function zapstoreApk(): ZapstoreApk | null {
  const tags = readTags(str(relay().prepare(LATEST_ASSET).get(ZAPSTORE), 'tags'));
  if (!tags) return null;
  const bytes = Number(tagValue(tags, 'size'));
  const version = tagValue(tags, 'version');
  return {
    version,
    sizeLabel: Number.isFinite(bytes) && bytes > 0 ? `${(bytes / 1_000_000).toFixed(1)} MB` : '',
    url: httpsOnly(tagValue(tags, 'url')),
    sha256: tagValue(tags, 'x'),
    filename: tagValue(tags, 'filename') || (version ? `zapstore-${version}.apk` : 'zapstore.apk'),
    certificate: tagValue(tags, 'apk_certificate_hash'),
    minAndroid: ANDROID_RELEASE[Number(tagValue(tags, 'min_platform_version'))] ?? '',
  };
}

/** API level to Android release, for the levels Zapstore can target. */
const ANDROID_RELEASE: Record<number, string> = { 26: '8', 27: '8.1', 28: '9', 29: '10', 30: '11', 31: '12', 32: '12L', 33: '13', 34: '14', 35: '15', 36: '16' };

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function str(row: unknown, key: string): string {
  if (!row || typeof row !== 'object') return '';
  const value = Reflect.get(row, key);
  return typeof value === 'string' ? value : '';
}

function num(row: unknown, key: string): number {
  if (!row || typeof row !== 'object') return 0;
  const value = Reflect.get(row, key);
  return typeof value === 'number' ? value : 0;
}
