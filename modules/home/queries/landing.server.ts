'use server';

import { listingsById, type CatalogApp } from '#modules/catalog/read.server.ts';
import type { ZapstoreApk } from '#modules/home/types.ts';

const ZAPSTORE = 'dev.zapstore.app';

/** The newest Zapstore APK, for the header download and `/download`. Null when the relay does not answer. */
export async function zapstoreRelease(): Promise<ZapstoreApk | null> {
  try {
    const [row] = await listingsById([ZAPSTORE]);
    return row ? zapstoreApk(row) : null;
  } catch (err) {
    console.error('landing: Zapstore release read failed', err);
    return null;
  }
}

function zapstoreApk(row: CatalogApp): ZapstoreApk {
  const version = row.version;
  return {
    version,
    sizeLabel: row.size > 0 ? `${(row.size / 1_000_000).toFixed(1)} MB` : '',
    url: row.assetUrl,
    sha256: row.sha256,
    filename: row.filename || (version ? `zapstore-${version}.apk` : 'zapstore.apk'),
    certificate: row.certificate,
    minAndroid: ANDROID_RELEASE[Number(row.minPlatform)] ?? '',
  };
}

/** API level to Android release, for the levels Zapstore can target. */
const ANDROID_RELEASE: Record<number, string> = { 26: '8', 27: '8.1', 28: '9', 29: '10', 30: '11', 31: '12', 32: '12L', 33: '13', 34: '14', 35: '15', 36: '16' };
