const HOST = 'zapstore.dev';

/** Page views are counted only on the public site. */
export function analyticsEnabled(url: string): boolean {
  return new URL(url, 'http://localhost').hostname === HOST;
}

export const ANALYTICS_HOST = HOST;
