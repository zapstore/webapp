import { npubEncode, shortNpub } from '#lib/utils/npub.ts';

export function stamp(seconds: number): string {
  return seconds ? `${new Date(seconds * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC` : '';
}

export function num(n: number): string {
  return n.toLocaleString('en-US');
}

/** Head and tail of a long hash or key. */
export function short(s: string): string {
  return s.length <= 16 ? s : `${s.slice(0, 8)}…${s.slice(-6)}`;
}

export function size(n: number): string {
  if (n <= 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function npubShort(hex: string): string {
  const npub = npubEncode(hex);
  return npub ? shortNpub(npub) : short(hex);
}
