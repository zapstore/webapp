/**
 * Relays the browser reads comments from besides the catalog relay: the set the Android app reads
 * (`AppConfig.commentRelays`), so a comment seen there is seen here. A relay that is down only counts as failed.
 */
export const COMMENT_RELAYS = [
  'wss://relay.primal.net',
  'wss://relay.damus.io',
  'wss://nos.lol',
  'wss://brelay.zapstore.dev',
  'wss://nostr.wine',
  'wss://relay.snort.social',
  'wss://offchain.pub',
  'wss://nostr.mom',
];

/** Where names and pictures are looked up besides the catalog relay, which keeps only the profiles of people who publish apps. */
export const PROFILE_RELAYS = ['wss://purplepag.es', 'wss://relay.nostr.band'];
