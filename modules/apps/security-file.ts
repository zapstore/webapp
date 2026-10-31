/** Parsers for an app's security file: the JSON file, or the older dash-separated one. */

const PILL_KEYS = ['google_services', 'tracking', 'ads', 'offline_capable', 'source_available', 'open_source'];

/** A JSON security file. Null when the text is the older dash-separated file or not a file. */
export function securityJson(text: string): { csv: string; notice: string; body: string; keywords: string[] } | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{')) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;
  const facts = record(obj.facts);
  const notes = record(obj.notes);
  const lines: string[] = [];
  for (const key of PILL_KEYS) {
    const value = facts?.[key];
    if (typeof value !== 'boolean') continue;
    const note = typeof notes?.[key] === 'string' ? notes[key] : '';
    lines.push(`"${key}","${value ? 'yes' : 'no'}","${note.replaceAll('"', '""')}"`);
  }
  const keywords = Array.isArray(obj.keywords) ? obj.keywords.filter((item): item is string => typeof item === 'string') : [];
  return {
    csv: lines.join('\n'),
    notice: typeof obj.notice === 'string' ? obj.notice.trim() : '',
    body: typeof obj.body === 'string' ? obj.body.trim() : '',
    keywords,
  };
}

function record(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** Fact CSV from a security file. Null when the text is not one. */
export function securityFactsCsv(text: string): string | null {
  const json = securityJson(text);
  if (json) return json.csv.length > 0 ? json.csv : null;
  const lines = text.trim().split(/\r?\n/);
  if (lines.length === 0) return null;
  const marks: number[] = [];
  for (let index = 0; index < lines.length; index++) {
    if (lines[index]?.trim() === '---') marks.push(index);
  }
  const first = lines[0]?.trim() ?? '';
  if (marks.length >= 2 && marks[0] != null && first.startsWith('"')) {
    return lines.slice(0, marks[0]).join('\n').trim();
  }
  return null;
}

export function parseFactRows(facts: string): { key: string; yes: boolean }[] {
  const rows = new Map<string, { key: string; yes: boolean }>();
  for (const record of parseCsv(facts)) {
    const key = (record[0] ?? '').trim();
    if (!key || key.toLowerCase() === 'fact') continue;
    const value = (record[1] ?? '').trim();
    const yes = value === 'yes' ? true : value === 'no' ? false : null;
    if (yes == null) continue;
    const previous = rows.get(key);
    rows.set(key, { key, yes: previous?.yes === true || yes });
  }
  return [...rows.values()];
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let i = 0;
  while (i < text.length) {
    const char = text[i]!;
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        quoted = false;
      } else {
        field += char;
      }
      i++;
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
    } else if (char !== '\r') field += char;
    i++;
  }
  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}
