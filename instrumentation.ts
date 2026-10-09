import { followCatalog } from '#modules/catalog/follow.server.ts';

/** Watch the relay bundles directory when `CATALOG_BUNDLES` is set. */
export function register(): void {
  const bundles = process.env.CATALOG_BUNDLES?.trim();
  if (!bundles) return;
  followCatalog({ bundles });
}
