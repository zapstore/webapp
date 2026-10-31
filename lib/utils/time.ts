/** "just now", "5m ago", "3h ago", "12d ago", then the date. Seconds since epoch. */
export function ago(seconds: number, now = Date.now() / 1000): string {
  if (!seconds) return '';
  const d = now - seconds;
  if (d < 60) return 'just now';
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 48 * 3600) return `${Math.floor(d / 3600)}h ago`;
  if (d < 60 * 86400) return `${Math.floor(d / 86400)}d ago`;
  return day(seconds);
}

export function day(seconds: number): string {
  return seconds ? new Date(seconds * 1000).toISOString().slice(0, 10) : '';
}
