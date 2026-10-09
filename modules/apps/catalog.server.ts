const PUBKEY = /^[0-9a-f]{64}$/;

/** The catalog key from `CATALOG_PUBKEY`. It signs the indexer slot. */
export function catalogPubkey(env: NodeJS.ProcessEnv = process.env): string {
  const key = env.CATALOG_PUBKEY?.trim().toLowerCase() ?? '';
  if (!PUBKEY.test(key)) {
    throw new Error('CATALOG_PUBKEY is required and must be 64 hex characters');
  }
  return key;
}
