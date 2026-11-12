// The APKs the site offers for download. When a client is released, change the values here and nothing else:
// the download overlay, `/download` and `/download/lite` all read this file. The file must already be on
// https://cdn.zapstore.dev/<sha256>.apk before the line is changed. `/download` falls back to `fallbackUrl`
// when it is not there, so a release that is only on GitHub still downloads.
//
// Where the numbers come from:
//   version      the client's `versionName` (zapstore/build.gradle.kts, experiments/zaplite/app/build.gradle.kts)
//   sha256       `shasum -a 256 <apk>`, the same hash the release event carries
//   size         bytes, `stat -f %z <apk>`
//   minAndroid   the release name of `minSdk` (29 is Android 10, 21 is Android 5)
//   certificate  SHA-256 of the signing certificate, as `apksigner verify --print-certs` prints it

import { CDN_URL } from '#lib/links.ts';

export interface ApkRelease {
  version: string;
  sha256: string;
  /** Bytes. */
  size: number;
  /** Lowest Android release it installs on, such as "10". */
  minAndroid: string;
  /** SHA-256 of the signing certificate. */
  certificate: string;
  /** The same file on the forge's release page. `/download` uses it when the CDN does not have the file yet. */
  fallbackUrl?: string;
}

export const ZAPSTORE_APK: ApkRelease = {
  version: '2.0.4',
  sha256: 'b13e01319fecf0b3ba1fd60132758bd0fa08a235836c52d44fddb412cf1b7137',
  size: 71_153_069,
  minAndroid: '10',
  certificate: '99e33b0c2d07e75fcd9df7e40e886646ff667e3aa6648e1a1160b036cf2b9320',
  fallbackUrl: 'https://github.com/zapstore/zapstore/releases/download/2.0.4/zapstore-2.0.4.apk',
};

/** The small client for old or low-powered phones. */
export const ZAPLITE_APK: ApkRelease = {
  version: '1.0.13',
  sha256: '2a557bf74ba28c932c73c4be430960fe29b214c74d83afc6298e03fe2352d59b',
  size: 1_568_028,
  minAndroid: '5',
  certificate: '99e33b0c2d07e75fcd9df7e40e886646ff667e3aa6648e1a1160b036cf2b9320',
};

/** The file on the CDN. Blossom serves a blob by its hash, and the extension names it for Android. */
export function apkUrl(apk: ApkRelease): string {
  return `${CDN_URL}/${apk.sha256}.apk`;
}

/** "71.2 MB", or "1.6 MB" for a small one. */
export function apkSize(apk: ApkRelease): string {
  return `${(apk.size / 1_000_000).toFixed(1)} MB`;
}
