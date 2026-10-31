/** Catalog pages are the same for every visitor. The browser reuses one for a minute, then revalidates with its ETag. No shared cache may store one. */
export const CATALOG_CACHE_CONTROL = 'private, max-age=60';
