// Boot fails when CATALOG_PUBKEY is missing or not 64 hex characters.
// CATALOG_STACK_PUBKEY, when set, is the key whose stacks lead the Apps and Stacks pages.
// The rest are optional. The deploy unit sets the paths.
// The env file sets CATALOG_PUBKEY and overrides a path when it names one.
// Sign-in is off unless SESSION_SECRET is set. Admin writes also need ADMIN_PUBKEYS.
// CATALOG_RELAY is not read by the app now: the browser reads comments and zaps from wss://relay.zapstore.dev.
// DATA_DIR is the relay data directory, read-only: relay.db and artifacts.db
// for catalog pages, and the other databases for admin. RELAY_SOCKET_PATH, for
// search and admin commands, defaults to relay.sock inside it.
// SEARCH_RATE_LIMIT is searches per minute per visitor IP, 300 by default.
// GOATCOUNTER_URL is the local GoatCounter instance the analytics proxy forwards
// page views to, including its base path. Defaults to http://127.0.0.1:8083/stats.
export default {
  CATALOG_PUBKEY: { type: 'string', pattern: '^[0-9a-fA-F]{64}$' },
  CATALOG_STACK_PUBKEY: { type: 'string', optional: true, pattern: '^[0-9a-fA-F]{64}$' },
  CATALOG_RELAY: { type: 'string', optional: true, pattern: '^wss?://' },
  ADMIN_PUBKEYS: { type: 'string', optional: true, pattern: '^[0-9a-fA-F, ]*$' },
  VIEWER_PUBKEYS: { type: 'string', optional: true, pattern: '^[0-9a-fA-F, ]*$' },
  SESSION_SECRET: { type: 'string', optional: true, pattern: '^.{32,}$' },
  DATA_DIR: { type: 'string', optional: true },
  RELAY_SOCKET_PATH: { type: 'string', optional: true },
  SEARCH_RATE_LIMIT: { type: 'string', optional: true, pattern: '^[1-9][0-9]*$' },
  GOATCOUNTER_URL: { type: 'string', optional: true, pattern: '^https?://' },
};
