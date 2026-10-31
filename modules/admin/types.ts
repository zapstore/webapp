import type { SecurityView } from '#modules/apps/facts.ts';

/** A long relay job (enrich or seal) as relay.sock reports it. Times are unix seconds. */
export interface JobView {
  id: number;
  kind: string;
  target: string;
  note: string;
  by: string;
  started: number;
  finished: number;
  running: boolean;
  stopped: boolean;
  output: string;
  error: string;
}

/** A forced publish as indexer.sock reports it. Times are unix seconds. */
export interface IndexerJob {
  app: string;
  running: boolean;
  started: number;
  finished?: number;
  /** published, pending, no_new_release, identity_mismatch, or failed. Empty while running. */
  outcome?: string;
  error?: string;
}

export interface ListingView {
  eventId: string;
  summary: string;
  content: string;
  url: string;
  repository: string;
  license: string;
  platforms: string[];
  tags: string[];
  images: string[];
  updated: number;
  others: number;
}

export interface AssetView {
  hash: string;
  filename: string;
  variant: string;
  url: string;
  mime: string;
  size: number;
  platforms: string[];
  versionCode: string;
  minSdk: string;
  targetSdk: string;
  commit: string;
  cert: string;
  ancestors: string[];
  stored: string;
  banReason: string | null;
  certBanned: boolean;
}

export interface ReleaseView {
  eventId: string;
  version: string;
  channel: string;
  notes: string;
  created: number;
  assets: AssetView[];
  missing: number;
}

export interface PublisherView {
  pubkey: string;
  name: string;
  nip05: string;
  website: string;
  banned: boolean;
}

export interface ArtifactsView {
  about: string;
  queries: string[];
  vector: boolean;
  icon: boolean;
  apk: string;
  current: boolean;
  security: SecurityView | null;
  rawSecurity: string;
}

export interface IndexerSource {
  id: number;
  url: string;
  config: string;
  enabled: boolean;
  disableReason: string;
  position: number;
}

export interface IndexerCert {
  hash: string;
  lineage: string[];
  active: boolean;
  created: number;
  /** Other app ids this certificate signs. */
  others: string[];
  sources: IndexerSource[];
}

export interface IndexerRun {
  id: number;
  outcome: string;
  errorClass: string;
  error: string;
  started: number;
  source: string;
}

/** The indexer's record of one app. `tracked` is false when indexer.db has no such app. */
export interface IndexerApp {
  tracked: boolean;
  enabled: boolean;
  disableReason: string;
  pollWeight: number;
  created: number;
  lastChecked: number;
  lastFailed: number;
  failureAck: number;
  lastPublished: number;
  publishConfig: string;
  certificates: IndexerCert[];
  runs: IndexerRun[];
}

export interface AppDetail {
  id: string;
  title: string;
  found: boolean;
  indexer: IndexerApp | null;
  listing: ListingView | null;
  publisher: PublisherView | null;
  latest: ReleaseView | null;
  older: ReleaseView[];
  cert: string;
  proof: C1View | null;
  artifacts: ArtifactsView | null;
  hasArtifactsDB: boolean;
  /** Pretty JSON of the kind 32267, 30063 and 3063 events this record is built from. */
  events: string;
}

export type ProofStatus = 'Active' | 'Expired' | 'Revoked';

/** One NIP-C1 proof for a publisher: a certificate they own, or one whose owner delegated to them. */
export interface C1View {
  cert: string;
  status: ProofStatus;
  role: 'Owner' | 'Delegate';
  other: string;
  reason: string;
  expiry: number;
  matches: boolean;
  apps: { id: string; name: string }[];
}

export interface PublisherRow {
  pubkey: string;
  name: string;
  label: string;
  count: number;
  banned: boolean;
  newest: number;
}

export interface PublisherApp {
  id: string;
  name: string;
  updated: number;
  cert: string;
  proof: C1View | null;
}

export interface PublisherDetail {
  pubkey: string;
  name: string;
  nip05: string;
  website: string;
  banned: boolean;
  apps: PublisherApp[];
  extra: C1View[];
}

export type AppsFilter = '' | 'missing' | 'unlisted';

export interface AdminAppRow {
  id: string;
  name: string;
  summary: string;
  updated: number;
  listed: boolean;
  enriched: boolean;
  c1: boolean;
}

export interface AppsView {
  q: string;
  filter: AppsFilter;
  rows: AdminAppRow[];
  total: number;
  offset: number;
  next: number | null;
  prev: number | null;
  counts: { listed: number; enriched: number; missing: number; unlisted: number };
  hasArtifacts: boolean;
}
