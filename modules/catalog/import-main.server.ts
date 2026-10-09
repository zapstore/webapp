import { readFileSync } from 'node:fs';

import { catalogPath, openCatalog } from '#db/connection.server.ts';
import { catalogPubkey } from '#modules/apps/catalog.server.ts';
import { importBundle } from '#modules/catalog/import.server.ts';

if (import.meta.main) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: bun modules/catalog/import-main.server.ts <bundle.tar.zst>');
    process.exit(1);
  }
  const db = openCatalog(catalogPath());
  const result = importBundle(db, readFileSync(file), catalogPubkey());
  db.close();
  console.log(`imported ${result.from} → ${result.to}`);
}
