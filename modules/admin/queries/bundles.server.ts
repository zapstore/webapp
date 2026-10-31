import { relayFiles } from '#db/relay.server.ts';

export interface BundleFile {
  name: string;
  from: number;
  to: number;
  size: number;
  modified: number;
}

const DIGITS = /^(0|[1-9][0-9]*)$/;

function parseName(name: string): { from: number; to: number } | null {
  if (!name.endsWith('.tar.zst')) return null;
  const parts = name.slice(0, -'.tar.zst'.length).split('-');
  if (parts.length !== 2 || !DIGITS.test(parts[0]!) || !DIGITS.test(parts[1]!)) return null;
  const from = Number(parts[0]);
  const to = Number(parts[1]);
  return to >= 1 ? { from, to } : null;
}

/** Bundles on the relay, newest target first. */
export function bundleFiles(): BundleFile[] {
  const out: BundleFile[] = [];
  for (const f of relayFiles('bundles')) {
    const range = parseName(f.name);
    if (range) out.push({ name: `${range.from}-${range.to}`, ...range, size: f.size, modified: f.modified });
  }
  return out.sort((a, b) => b.to - a.to || b.from - a.from);
}

export function latestSnapshot(): number {
  let latest = 0;
  for (const f of relayFiles('snapshots')) {
    const base = f.name.endsWith('.tar.zst') ? f.name.slice(0, -'.tar.zst'.length) : '';
    if (DIGITS.test(base)) latest = Math.max(latest, Number(base));
  }
  return latest;
}
