/** Same scores as the Android search ranker. An int8 dot cannot pass an exact name or app id. */
export const VECTOR_DIMS = 768;
export const MAX_QUERY_BYTES = 256;
export const MIN_VECTOR_DOT = 57_348;
export const PREFIX_BOOST = 80_645;
export const EXACT_BOOST = 20_000_000;
export const FACT_SCORE = 18_000;
export const HARD_FACT_SCORE = 54_000;
export const MIN_SEARCH_LENGTH = 2;
export const SEARCH_LIMIT = 12;

const FACT_OPEN_SOURCE = 1;
const FACT_GOOGLE = 1 << 1;
const FACT_OFFLINE = 1 << 2;
// 1 << 4 was tracking. 1 << 6 was ads. Do not reuse them.
const SEARCH_KEYWORD_MIN = 6;

export interface ParsedQuery {
  residual: string;
  boost: number;
  penalty: number;
}

export interface RankedApp {
  ident: string;
  name: string;
  vector: Int8Array | null;
  factBits: number;
}

interface Pill {
  bit: number;
  words: string[];
  keywords: string[];
  phraseOnly: boolean;
  penalty: boolean;
}

const pills: Pill[] = [
  pill('Google services', 'No Google services', FACT_GOOGLE, true),
  pill('Works offline', null, FACT_OFFLINE),
  pill('Open source', 'Closed source', FACT_OPEN_SOURCE),
];

const pillByKey = new Map<string, number>([
  ['google_services', FACT_GOOGLE],
  ['offline_capable', FACT_OFFLINE],
  ['open_source', FACT_OPEN_SOURCE],
]);

/** Trimmed, whitespace-collapsed, lowercased, and cut to {@link MAX_QUERY_BYTES}. */
export function normalizeSearchQuery(query: string): string {
  const folded = foldSearchText(query);
  const bytes = new TextEncoder().encode(folded);
  if (bytes.length <= MAX_QUERY_BYTES) return folded;
  let end = MAX_QUERY_BYTES;
  while (end > 0 && (bytes[end]! & 0xc0) === 0x80) end--;
  return new TextDecoder().decode(bytes.subarray(0, end)).trimEnd();
}

/**
 * Pulls fact phrases out of a query.
 * A matched phrase is removed from the residual. The residual is what the encoder sees.
 * A yes label raises that fact. "No Google services" lowers a google_services yes.
 */
export function parseSearchQuery(raw: string): ParsedQuery {
  const folded = foldSearchText(raw.replaceAll("'", '').replaceAll('-', ' '));
  if (!folded) return { residual: '', boost: 0, penalty: 0 };
  const tokens = folded.split(' ');
  const consumed = tokens.map(() => false);
  let boost = 0;
  let penalty = 0;
  let index = 0;
  while (index < tokens.length) {
    const hit = matchKeyword(tokens, index);
    if (hit) {
      if (hit.penalty) penalty |= hit.bit;
      else boost |= hit.bit;
      for (let offset = 0; offset < hit.length; offset++) consumed[hit.start + offset] = true;
      index = hit.start + hit.length;
      continue;
    }
    index++;
  }
  return { residual: tokens.filter((_, at) => !consumed[at]).join(' '), boost, penalty };
}

/** Yes rows of searchable facts. A missing row, a no, and every other fact leave the bit clear. */
export function factBits(csv: string): number {
  let bits = 0;
  for (const row of parseFactRows(csv)) {
    if (!row.yes) continue;
    bits |= pillByKey.get(row.key) ?? 0;
  }
  return bits;
}

/** Fact CSV from a security file. Text that is not one contributes no bits. */
export function factBitsFromSecurity(text: string): number {
  const csv = securityFactsCsv(text);
  return csv == null ? 0 : factBits(csv);
}

export function rankApps<T extends RankedApp>(
  rows: T[],
  query: string,
  vector: Int8Array | null,
  boost: number,
  limit = SEARCH_LIMIT,
  penalty = 0,
): T[] {
  if (limit === 0) return [];
  const encoded = vector && vector.length === VECTOR_DIMS ? vector : null;
  const admitAll = query === '';
  const kept: { app: T; score: number }[] = [];
  for (const app of rows) {
    const score = scoreApp(query, app, encoded, boost, admitAll, penalty);
    if (score == null) continue;
    kept.push({ app, score });
  }
  kept.sort((left, right) => right.score - left.score || compareIdent(left.app.ident, right.app.ident));
  return kept.slice(0, limit).map((item) => item.app);
}

function scoreApp(
  query: string,
  app: RankedApp,
  vector: Int8Array | null,
  boost: number,
  admitAll: boolean,
  penalty: number,
): number | null {
  const text = textBoost(query, app.name, app.ident);
  const appVector = app.vector && app.vector.length === VECTOR_DIMS ? app.vector : null;
  const dot = vector && appVector ? vectorDot(vector, appVector) : null;
  if (!admitAll && text === 0 && (dot == null || dot < MIN_VECTOR_DOT)) return null;
  return text + (dot ?? 0) + factScore(app.factBits, boost, penalty);
}

function factScore(bits: number, boost: number, penalty: number): number {
  return countBits(bits & boost) * HARD_FACT_SCORE - countBits(bits & penalty) * FACT_SCORE;
}

function textBoost(query: string, name: string, appId: string): number {
  if (!query) return 0;
  const foldedName = foldSearchText(name);
  const foldedId = appId.toLowerCase();
  if (query === foldedName || query === foldedId) return EXACT_BOOST;
  if (foldedName.startsWith(query) || foldedId.startsWith(query)) return PREFIX_BOOST;
  return 0;
}

function vectorDot(left: Int8Array, right: Int8Array): number {
  let sum = 0;
  for (let i = 0; i < VECTOR_DIMS; i++) sum += left[i]! * right[i]!;
  return sum;
}

function countBits(value: number): number {
  let count = 0;
  let bits = value;
  while (bits) {
    count += bits & 1;
    bits >>>= 1;
  }
  return count;
}

function compareIdent(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function foldSearchText(value: string): string {
  let out = '';
  let pendingSpace = false;
  const trimmed = value.trim();
  for (let index = 0; index < trimmed.length; index++) {
    const ch = trimmed[index] ?? '';
    if (isWhitespace(ch)) {
      if (out) pendingSpace = true;
      continue;
    }
    if (pendingSpace) {
      out += ' ';
      pendingSpace = false;
    }
    out += lowercaseChar(ch);
  }
  return out;
}

function lowercaseChar(ch: string): string {
  const lower = ch.toLowerCase();
  return lower.length === 1 ? lower : ch;
}

function isWhitespace(ch: string): boolean {
  return /^\s$/u.test(ch);
}

function pill(label: string, inverse: string | null, bit: number, penalty = false): Pill {
  const phrase = penalty ? `no ${label}` : label;
  const other = penalty ? label : inverse;
  const words = labelWords(phrase);
  const keywords = searchKeywords(phrase, other);
  return { bit, words, keywords, phraseOnly: keywords.length === 0, penalty };
}

function searchKeywords(label: string, inverse: string | null): string[] {
  const inverseWords = new Set(inverse ? labelWords(inverse) : []);
  return labelWords(label).filter((word) => word.length >= SEARCH_KEYWORD_MIN && [...word].every(isLetter) && !inverseWords.has(word));
}

function labelWords(label: string): string[] {
  return foldSearchText(label).split(' ').filter((word) => word !== '');
}

function isLetter(ch: string): boolean {
  return /^\p{L}$/u.test(ch);
}

interface Hit {
  bit: number;
  start: number;
  length: number;
  penalty: boolean;
}

function matchKeyword(tokens: string[], index: number): Hit | null {
  let found: Hit | null = null;
  for (const label of pills) {
    const hit = label.phraseOnly ? phraseHit(tokens, index, label) : keywordHit(tokens, index, label);
    if (!hit) continue;
    if (!found || hit.length > found.length) found = hit;
  }
  return found;
}

function phraseHit(tokens: string[], start: number, label: Pill): Hit | null {
  if (!fits(tokens, start, label.words)) return null;
  return { bit: label.bit, start, length: label.words.length, penalty: label.penalty };
}

function keywordHit(tokens: string[], index: number, label: Pill): Hit | null {
  const keyword = label.keywords.find((word) => tokenMatches(tokens[index] ?? '', word));
  if (!keyword) return null;
  return expand(tokens, index, label, keyword);
}

function fits(tokens: string[], start: number, phrase: string[]): boolean {
  if (start + phrase.length > tokens.length) return false;
  for (let offset = 0; offset < phrase.length; offset++) {
    if (!tokenMatches(tokens[start + offset] ?? '', phrase[offset] ?? '')) return false;
  }
  return true;
}

function expand(tokens: string[], index: number, label: Pill, keyword: string): Hit {
  const at = label.words.findIndex((word) => tokenMatches(keyword, word));
  if (at < 0) return { bit: label.bit, start: index, length: 1, penalty: label.penalty };
  let start = index;
  let word = at;
  while (word > 0 && start > 0 && tokenMatches(tokens[start - 1] ?? '', label.words[word - 1] ?? '')) {
    start--;
    word--;
  }
  let end = index;
  word = at;
  while (word + 1 < label.words.length && end + 1 < tokens.length && tokenMatches(tokens[end + 1] ?? '', label.words[word + 1] ?? '')) {
    end++;
    word++;
  }
  return { bit: label.bit, start, length: end - start + 1, penalty: label.penalty };
}

function tokenMatches(query: string, listed: string): boolean {
  if (query === listed) return true;
  const queryStem = pluralStem(query);
  const listedStem = pluralStem(listed);
  if (queryStem === listed || listedStem === query) return true;
  return query.length >= 6 && listed.length >= 6 && levenshteinAtMostOne(query, listed);
}

function pluralStem(word: string): string | null {
  return word.length >= 5 && word.endsWith('s') ? word.slice(0, -1) : null;
}

function levenshteinAtMostOne(left: string, right: string): boolean {
  const delta = left.length - right.length;
  if (delta > 1 || delta < -1) return false;
  if (delta === 0) {
    let mismatches = 0;
    for (let index = 0; index < left.length; index++) {
      if (left[index] !== right[index]) {
        mismatches++;
        if (mismatches > 1) return false;
      }
    }
    return mismatches === 1;
  }
  const shorter = left.length < right.length ? left : right;
  const longer = left.length < right.length ? right : left;
  let i = 0;
  let j = 0;
  let skipped = false;
  while (i < shorter.length && j < longer.length) {
    if (shorter[i] === longer[j]) {
      i++;
      j++;
    } else if (skipped) {
      return false;
    } else {
      skipped = true;
      j++;
    }
  }
  return true;
}

export function securityFactsCsv(text: string): string | null {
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
