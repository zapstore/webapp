const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function dateLabel(seconds: number): string {
  return seconds > 0 ? DATE.format(new Date(seconds * 1000)) : '';
}

export function hostOf(url: string): string {
  return URL.parse(url)?.hostname ?? url;
}

/** 1,200 as `1.2k`, 290,180 as `290k`, 2,000,000 as `2m`: one decimal below ten of a unit, none above, as on Android. */
export function compactSats(sats: number): string {
  const scaled = (value: number, suffix: string) => (value >= 10 ? Math.round(value).toString() : String(Math.round(value * 10) / 10)) + suffix;
  if (sats >= 1_000_000) return scaled(sats / 1_000_000, 'm');
  if (sats >= 1_000) return scaled(sats / 1_000, 'k');
  return String(sats);
}

/** `2.1k sats`, `1 sat`, `126 sats`. */
export function satsLabel(sats: number): string {
  return `${compactSats(sats)} ${sats === 1 ? 'sat' : 'sats'}`;
}
