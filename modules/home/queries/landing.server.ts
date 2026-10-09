'use server';

import { cache } from '@webjsdev/server';
import { factPills, securityProse } from '#modules/apps/facts.ts';
import { plainLead } from '#modules/apps/parse.ts';
import { iconSrc, listings, type CatalogApp } from '#modules/catalog/read.server.ts';
import type { LandingApp, LandingData, Shelf, ZapstoreApk } from '#modules/home/types.ts';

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
  content: string;
  about: string;
  security: string;
  version: string;
  size: number;
  assetUrl: string;
  sha256: string;
  filename: string;
  certificate: string;
  minPlatform: string;
}

export const landingData = cache(buildLanding, { key: 'landing', ttl: 600 });

async function buildLanding(): Promise<LandingData> {
  const catalog = readCatalog();
  const apps = new Map<string, Promise<LandingApp | null>>();
  const app = (ident: string) => {
    let pending = apps.get(ident);
    if (!pending) {
      const row = catalog.get(ident);
      pending = row ? toApp(row) : Promise.resolve(null);
      apps.set(ident, pending);
    }
    return pending;
  };
  const listed = [...catalog.values()];
  const signed = listed.filter((row) => row.icon && row.certificates === 1 && row.version);

  const shelves: Shelf[] = await Promise.all(SHELVES.map(async (shelf) => {
    const fill = shelf.tags.length
      ? signed.filter((row) => row.categories.some((category) => shelf.tags.includes(category))).sort((a, b) => b.lastRelease - a.lastRelease)
      : [...signed].sort((a, b) => b.releases - a.releases);
    const order = unique([...shelf.picks, ...fill.map((row) => row.ident)]);
    return { id: shelf.id, label: shelf.label, apps: await take(order, SHELF_SIZE, app, isShelfReady) };
  }));

  const firstShelfApp = shelves[0]?.apps[0] ?? null;

  const hero = await app(HERO);
  const enriched = shelves.flatMap((shelf) => shelf.apps).find((item) => item.about && item.pills.length > 0);

  return {
    hero: hero?.about && hero.icon ? hero : enriched ?? firstShelfApp,
    shelves,
    zapstore: zapstoreApk(catalog.get(ZAPSTORE)),
    zapped: [],
  };
}

function readCatalog(): Map<string, Listing> {
  const catalog = new Map<string, Listing>();
  for (const row of listings()) {
    const listing = toListing(row);
    if (listing.name) catalog.set(row.appId, listing);
  }
  return catalog;
}

function toListing(row: CatalogApp): Listing {
  return {
    ident: row.appId,
    name: row.name,
    icon: iconSrc(row.icon, row.iconUrl),
    tagline: row.summary,
    categories: row.categories.map((tag) => tag.toLowerCase()),
    releases: 1,
    lastRelease: row.releaseDate,
    certificates: row.certificateCount,
    content: row.content,
    about: row.about,
    security: row.security,
    version: row.version,
    size: row.size,
    assetUrl: row.assetUrl,
    sha256: row.sha256,
    filename: row.filename,
    certificate: row.certificate,
    minPlatform: row.minPlatform,
  };
}

async function toApp(row: Listing): Promise<LandingApp> {
  const description = describe(row.content);
  return {
    ident: row.ident,
    name: row.name,
    icon: row.icon,
    tagline: repeats(row.tagline, description) ? '' : row.tagline,
    description,
    about: plainLead(row.about),
    pills: factPills(row.security),
    security: plainLead(securityProse(row.security).body),
    version: row.version,
    releases: row.releases,
    certificates: row.certificates,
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
  return Boolean(app.icon && app.description && app.version) && app.certificates === 1;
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

function zapstoreApk(row: Listing | undefined): ZapstoreApk | null {
  if (!row) return null;
  const version = row.version;
  return {
    version,
    sizeLabel: row.size > 0 ? `${(row.size / 1_000_000).toFixed(1)} MB` : '',
    url: row.assetUrl,
    sha256: row.sha256,
    filename: row.filename || (version ? `zapstore-${version}.apk` : 'zapstore.apk'),
    certificate: row.certificate,
    minAndroid: ANDROID_RELEASE[Number(row.minPlatform)] ?? '',
  };
}

/** API level to Android release, for the levels Zapstore can target. */
const ANDROID_RELEASE: Record<number, string> = { 26: '8', 27: '8.1', 28: '9', 29: '10', 30: '11', 31: '12', 32: '12L', 33: '13', 34: '14', 35: '15', 36: '16' };

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
