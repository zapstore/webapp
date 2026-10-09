import { parseFactRows, securityFactsCsv } from '#modules/apps/search/rank.ts';

/** A fact label as the Android app detail shows it. `good` is the feature color, otherwise the inverse color. */
export interface FactPill {
  label: string;
  good: boolean;
}

/** Same labels and order as iolite's `searchablePills`, plus E2EE. A fact with no inverse hides its no. */
const PILLS: { key: string; yes: string; no: string | null }[] = [
  { key: 'google_services', yes: 'Google services', no: 'No Google services' },
  { key: 'tracking', yes: 'Tracking', no: null },
  { key: 'ads', yes: 'Ads', no: null },
  { key: 'offline_capable', yes: 'Works offline', no: null },
  { key: 'open_source', yes: 'Open source', no: 'Closed source' },
  { key: 'e2ee', yes: 'E2EE', no: null },
];

export function factPills(security: string): FactPill[] {
  const csv = securityFactsCsv(security);
  if (csv == null) return [];
  const rows = new Map(parseFactRows(csv).map((row) => [row.key, row.yes]));
  const out: FactPill[] = [];
  for (const pill of PILLS) {
    const yes = rows.get(pill.key);
    if (yes === undefined) continue;
    if (yes) out.push({ label: pill.yes, good: true });
    else if (pill.no) out.push({ label: pill.no, good: false });
  }
  return out;
}

/**
 * The prose of a security file, split like the Android app: notices before a `---` line, then the paragraph.
 * The file leads with the fact CSV and a permission line, each closed by `---`.
 */
export function securityProse(security: string): { warnings: string; body: string } {
  if (securityFactsCsv(security) == null) return { warnings: '', body: '' };
  const lines = security.trim().split(/\r?\n/);
  const marks = lines.flatMap((line, index) => (line.trim() === '---' ? [index] : []));
  const prose = lines.slice((marks[1] ?? 0) + 1);
  const split = prose.findIndex((line) => line.trim() === '---');
  if (split < 0) return { warnings: '', body: prose.join('\n').trim() };
  return { warnings: prose.slice(0, split).join('\n').trim(), body: prose.slice(split + 1).join('\n').trim() };
}
