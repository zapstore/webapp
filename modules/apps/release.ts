import { httpsOnly, readTags, tagValue, tagValues } from '#modules/apps/tags.ts';
import type { ReleaseFacts } from '#modules/apps/types.ts';

const ANDROID: Record<string, string> = {
  '19': '4.4',
  '21': '5.0',
  '22': '5.1',
  '23': '6.0',
  '24': '7.0',
  '25': '7.1',
  '26': '8.0',
  '27': '8.1',
  '28': '9',
  '29': '10',
  '30': '11',
  '31': '12',
  '32': '12L',
  '33': '13',
  '34': '14',
  '35': '15',
  '36': '16',
};

export function releaseFromApp(app: {
  version: string;
  size: number;
  minPlatform: string;
  certificate: string;
  assetUrl: string;
  versionCode?: number;
}): ReleaseFacts | null {
  if (!app.version && app.size <= 0 && !app.certificate && !app.assetUrl) return null;
  const named = ANDROID[app.minPlatform];
  return {
    version: app.version,
    count: 1,
    sizeLabel: app.size > 0 ? formatBytes(app.size) : '',
    minAndroid: app.minPlatform ? (named ? `Android ${named}` : `API ${app.minPlatform}`) : '',
    certificate: app.certificate,
    apkUrl: app.assetUrl.startsWith('https://') ? app.assetUrl : '',
    versionCode: app.versionCode && app.versionCode > 0 ? app.versionCode : 0,
  };
}

export function releaseFacts(releaseJson: string, assetJson: string, count: number): ReleaseFacts | null {
  const release = readTags(releaseJson);
  const asset = readTags(assetJson);
  if (!release && !asset && count === 0) return null;

  const version = (release && tagValue(release, 'version')) || (asset && tagValue(asset, 'version')) || '';
  const bytes = Number(asset ? tagValue(asset, 'size') : '');
  const api = asset ? tagValue(asset, 'min_platform_version') : '';
  const urls = asset ? tagValues(asset, 'url').map(httpsOnly).filter(Boolean) : [];
  const named = ANDROID[api];

  return {
    version,
    count,
    sizeLabel: Number.isFinite(bytes) && bytes > 0 ? formatBytes(bytes) : '',
    minAndroid: api ? (named ? `Android ${named}` : `API ${api}`) : '',
    certificate: asset ? tagValue(asset, 'apk_certificate_hash') : '',
    apkUrl: urls.find((url) => url.endsWith('.apk')) ?? urls[0] ?? '',
    versionCode: Number(asset ? tagValue(asset, 'version_code') : '') > 0 ? Number(tagValue(asset!, 'version_code')) : 0,
  };
}

function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} B`;
}
