const PUBKEY = /^[0-9a-f]{64}$/;

let envFileTried = false;

/** The catalog key from `CATALOG_PUBKEY`. It signs the indexer slot. */
export function catalogPubkey(env: NodeJS.ProcessEnv = process.env): string {
  let key = env.CATALOG_PUBKEY?.trim().toLowerCase() ?? '';
  // A dev server started before `.env` existed does not reload that file on its own.
  if (!PUBKEY.test(key) && env === process.env && !envFileTried) {
    envFileTried = true;
    key = readEnvFile(env);
  }
  if (!PUBKEY.test(key)) {
    throw new Error('CATALOG_PUBKEY is required and must be 64 hex characters');
  }
  return key;
}

/**
 * The key whose stacks lead the Apps and Stacks pages.
 * `CATALOG_STACK_PUBKEY` when set, so stacks re-signed by the next catalog key
 * show before listings rotate. Otherwise the catalog key.
 */
export function catalogStackPubkey(env: NodeJS.ProcessEnv = process.env): string {
  const key = env.CATALOG_STACK_PUBKEY?.trim().toLowerCase() ?? '';
  if (!key) return catalogPubkey(env);
  if (!PUBKEY.test(key)) throw new Error('CATALOG_STACK_PUBKEY must be 64 hex characters');
  return key;
}

/** The stack key and the listing key. Previous copies signed by the listing key are not other people's stacks. */
export function catalogStackPubkeys(env: NodeJS.ProcessEnv = process.env): string[] {
  return [...new Set([catalogStackPubkey(env), catalogPubkey(env)])];
}

/** Reads `CATALOG_PUBKEY` from `.env`. An empty process value would hide the file. */
function readEnvFile(env: NodeJS.ProcessEnv): string {
  Reflect.deleteProperty(env, 'CATALOG_PUBKEY');
  try {
    process.loadEnvFile?.();
  } catch {
    // No .env, or this runtime has nothing to load.
  }
  const raw = env['CATALOG_PUBKEY'];
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}
