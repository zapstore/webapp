import type { TemplateResult } from '@webjsdev/core';
import type { SecurityView } from '#modules/apps/facts.ts';

/** A comment or a zap on an app, as the activity list shows it. */
export interface ActivityItem {
  id: string;
  createdAt: number;
  app: { ident: string; name: string; icon: string };
  who: { name: string; picture: string; npub: string };
  /** The comment, or the zap's note. Empty for a zap without one. */
  text: string;
  /** Sats zapped. 0 for a comment. */
  sats: number;
  /**
   * Set when the entry is a stack its curator published or last changed (`createdAt` is that time). `app` is then
   * the stack's first app, only so the entry always has one.
   */
  stack?: { name: string; href: string; apps: StackCard['apps']; count: number };
}

/** A stack of apps a person curated, as a card or a row. */
export interface StackCard {
  eventId: string;
  createdAt: number;
  pubkey: string;
  /** The stack's `d` tag. */
  id: string;
  name: string;
  description: string;
  /** Apps in it the catalog shows. */
  count: number;
  /** Up to four of those, for the tile. */
  apps: { ident: string; name: string; icon: string }[];
  curator: { name: string; picture: string; npub: string };
  /** The stack's apps are encrypted, so only its curator can read them. */
  private?: boolean;
}

/** A stack or an app, as the small card that stands in for a link to it in a comment. */
export interface Embed {
  kind: 'app' | 'stack';
  href: string;
  name: string;
  text: string;
  /** One icon for an app, up to four for a stack. */
  icons: string[];
  private: boolean;
}

/** A person in search results: someone who authored something the catalog shows. */
export interface Person {
  npub: string;
  name: string;
  picture: string;
  nip05: string;
}

/** One search result row. */
export interface SearchHit {
  ident: string;
  name: string;
  icon: string;
  summary: string;
}

/** One page of the catalog. */
export interface AppList {
  apps: SearchHit[];
  /** Cursor for the next page, or '' on the last. */
  next: string;
  /** Cursor for the page before, or '' on the newest. */
  prev: string;
  /** The newest page. */
  first: boolean;
}

/** The newest release and its APK, when the catalog has one. */
export interface ReleaseFacts {
  version: string;
  count: number;
  sizeLabel: string;
  minAndroid: string;
  certificate: string;
  apkUrl: string;
}

/** A kind-32267 listing plus the release facts joined onto it. */
export interface AppDetail {
  ident: string;
  name: string;
  icon: string;
  summary: string;
  /** Rendered HTML: the enriched description read from the shown APK, else the listing's markdown. */
  about: string;
  /** True when `about` is the enrichment for the shown APK rather than the listing's own text. */
  aboutFromApk: boolean;
  /** The developer's own listing text, rendered, when `about` is the enrichment instead. '' otherwise. */
  listingAbout: string;
  images: string[];
  repository: string;
  website: string;
  license: string;
  tags: string[];
  arches: string[];
  release: ReleaseFacts | null;
}

/** The active C1 proof owner for the app's certificate. Authorship is shown from this alone. */
export interface Publisher {
  pubkey: string;
  npub: string;
  name: string;
  /** A Blossom-hosted picture, or empty. */
  picture: string;
  /** The active C1 proof behind it. */
  proof: { id: string; createdAt: number; expiry: number };
}

export interface ReleaseNote {
  version: string;
  date: number;
  /** Rendered HTML from the release's markdown notes. */
  notes: string;
}

/** One entry in the feed: a comment, or a zap. A zap has `sats` and may carry no text. */
export interface AppComment {
  author: string;
  /** A small https picture, or '' for the initial. */
  avatar: string;
  /** The author's `npub`, which their name and picture link to on `/profile/<npub>`. */
  npub: string;
  /** The note as plain text, trimmed. '' for a zap without a note. */
  text: string;
  /** The same note rendered: Markdown and Nostr entities, as templates. */
  body: TemplateResult;
  version: string;
  date: number;
  /** Sats zapped. 0 for a comment. */
  sats: number;
  replies: AppComment[];
}

/**
 * One state of the comments and zaps stream. `feed` is comments, threaded, and zaps, newest first.
 * Until `settled`, an empty feed means "not heard yet"; after it, "nothing there".
 * `unreachable` (only on a settled state) means no relay answered.
 */
export interface SocialState {
  feed: AppComment[];
  comments: number;
  zaps: number;
  sats: number;
  /** Comments on the app id from any coordinate that is not a known pubkey's, such as another catalog's, threaded, newest first. Zaps have no such list. */
  other: AppComment[];
  settled: boolean;
  unreachable: boolean;
}

/** Everything the app page shows beyond the listing itself. */
export interface AppPage extends AppDetail {
  /** Null when no active C1 proof names an owner: the app is listed from its forge by Zapstore. */
  publisher: Publisher | null;
  /** True when the shown listing is signed by someone other than the catalog key. The relay read its APK before listing it. */
  developerListed: boolean;
  /** Who signed that listing, when `developerListed`. Null for a catalog-key listing. */
  signer: Person | null;
  /** The release source the indexer tracks the app from. '' when there is none. */
  releaseSource: string;
  security: SecurityView;
  certificates: number;
  releases: ReleaseNote[];
  /** What the browser needs to read comments and zaps from relays. */
  social: { coordinates: string[]; lists: string[]; recipients: string[] };
  sources: string[];
  related: SearchHit[];
}
