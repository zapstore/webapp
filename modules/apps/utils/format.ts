const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function dateLabel(seconds: number): string {
  return seconds > 0 ? DATE.format(new Date(seconds * 1000)) : '';
}

export function hostOf(url: string): string {
  return URL.parse(url)?.hostname ?? url;
}

const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const FULL = new Intl.NumberFormat('en-US');

/** `2,100 sats`, `1 sat`, `1.2M sats`. Compact from 10,000 up. */
export function satsLabel(sats: number): string {
  const text = sats >= 10_000 ? COMPACT.format(sats) : FULL.format(sats);
  return `${text} ${sats === 1 ? 'sat' : 'sats'}`;
}
