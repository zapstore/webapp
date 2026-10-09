// Boot fails when CATALOG_PUBKEY is missing or not 64 hex characters.
export default {
  CATALOG_PUBKEY: { type: 'string', pattern: '^[0-9a-fA-F]{64}$' },
};
