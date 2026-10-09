/** One row per app: the latest listing metadata. Profiles and proofs stay addressable events. */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS catalog (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  pubkey TEXT NOT NULL,
  epoch INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS apps (
  app_id TEXT PRIMARY KEY,
  pubkey TEXT NOT NULL,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  about TEXT NOT NULL DEFAULT '',
  security TEXT NOT NULL DEFAULT '',
  icon BLOB,
  icon_url TEXT NOT NULL DEFAULT '',
  images TEXT NOT NULL DEFAULT '[]',
  repository TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  license TEXT NOT NULL DEFAULT '',
  categories TEXT NOT NULL DEFAULT '[]',
  arches TEXT NOT NULL DEFAULT '[]',
  vector BLOB,
  version TEXT NOT NULL DEFAULT '',
  version_code INTEGER NOT NULL DEFAULT 0,
  release_date INTEGER NOT NULL DEFAULT 0,
  release_notes TEXT NOT NULL DEFAULT '',
  size INTEGER NOT NULL DEFAULT 0,
  asset_url TEXT NOT NULL DEFAULT '',
  filename TEXT NOT NULL DEFAULT '',
  sha256 TEXT NOT NULL DEFAULT '',
  certificate TEXT NOT NULL DEFAULT '',
  certificate_count INTEGER NOT NULL DEFAULT 0,
  min_platform TEXT NOT NULL DEFAULT '',
  sources TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS bans (
  app_id TEXT PRIMARY KEY,
  reason TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS replaceable (
  kind INTEGER NOT NULL,
  pubkey TEXT NOT NULL,
  d TEXT NOT NULL,
  event TEXT NOT NULL,
  PRIMARY KEY (kind, pubkey, d)
);
`;
