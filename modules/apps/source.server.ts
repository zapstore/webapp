'use server';

import { indexerDB, rows, text } from '#db/relay.server.ts';

/**
 * The release source the indexer tracks this app from, the `release_source` URL in its fetch config.
 * '' when the app has none or indexer.db can't be read. Never the APK download address.
 */
export async function releaseSource(appId: string): Promise<string> {
  const db = indexerDB();
  if (!db) return '';
  const found = rows(
    db,
    `SELECT s.url AS url
     FROM certificate_sources cs
     JOIN sources s ON s.id = cs.source_id
     WHERE cs.app_id = ? AND s.config LIKE 'release_source:%'
     ORDER BY cs.position, s.id
     LIMIT 1`,
    appId,
  );
  const url = found[0] ? text(found[0], 'url') : '';
  return url.startsWith('https://') ? url : '';
}
