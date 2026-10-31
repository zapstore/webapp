/** Facts a search can filter on, as [Search](../../../product/specs/search.md) defines. */
export type SearchFact = 'source_available' | 'google_services' | 'offline_capable';

export const SEARCH_FACTS: SearchFact[] = ['source_available', 'google_services', 'offline_capable'];

const MAX_QUERY_BYTES = 256;

interface Pill {
  fact: SearchFact;
  words: string[];
  keywords: string[];
  phraseOnly: boolean;
}

/** Same phrases as `relay/pkg/search/rank.go` and Android `Facts.kt`. "offline" stands alone; the rest match only as a phrase. */
const PILLS: Pill[] = [
  { fact: 'google_services', words: ['no', 'google', 'services'], keywords: [], phraseOnly: true },
  { fact: 'offline_capable', words: ['works', 'offline'], keywords: ['offline'], phraseOnly: false },
  { fact: 'source_available', words: ['source', 'available'], keywords: [], phraseOnly: true },
  { fact: 'source_available', words: ['open', 'source'], keywords: [], phraseOnly: true },
];

/** Trims, collapses whitespace to one space, and lowercases each character. */
export function foldQuery(value: string): string {
  const words = value.trim().split(/\s+/u).filter(Boolean);
  return Array.from(words.join(' '), (char) => char.toLowerCase()).join('');
}

/** Folds and cuts to 256 UTF-8 bytes without splitting a character. */
export function normalizeQuery(query: string): string {
  const folded = foldQuery(query);
  const encoder = new TextEncoder();
  if (encoder.encode(folded).length <= MAX_QUERY_BYTES) return folded;
  let bytes = 0;
  let out = '';
  for (const char of folded) {
    bytes += encoder.encode(char).length;
    if (bytes > MAX_QUERY_BYTES) break;
    out += char;
  }
  return out.trimEnd();
}

/**
 * Fact phrases in a normalized query, in the order they appear. A query equal
 * to a listing's whole name or app id names that app, and its phrases are
 * plain words; the caller checks that.
 */
export function queryFacts(query: string): SearchFact[] {
  const folded = foldQuery(query.replaceAll("'", '').replaceAll('-', ' '));
  if (!folded) return [];
  const tokens = folded.split(' ');
  const facts: SearchFact[] = [];
  for (let index = 0; index < tokens.length; ) {
    const hit = matchKeyword(tokens, index);
    if (!hit) {
      index++;
      continue;
    }
    if (!facts.includes(hit.fact)) facts.push(hit.fact);
    index = hit.start + hit.length;
  }
  return facts;
}

interface Hit {
  fact: SearchFact;
  start: number;
  length: number;
}

function matchKeyword(tokens: string[], index: number): Hit | null {
  let found: Hit | null = null;
  for (const pill of PILLS) {
    const hit = pill.phraseOnly ? phraseHit(tokens, index, pill) : keywordHit(tokens, index, pill);
    if (hit && (!found || hit.length > found.length)) found = hit;
  }
  return found;
}

function phraseHit(tokens: string[], start: number, pill: Pill): Hit | null {
  if (start + pill.words.length > tokens.length) return null;
  if (!pill.words.every((word, offset) => tokenMatches(tokens[start + offset]!, word))) return null;
  return { fact: pill.fact, start, length: pill.words.length };
}

function keywordHit(tokens: string[], index: number, pill: Pill): Hit | null {
  const keyword = pill.keywords.find((word) => tokenMatches(tokens[index]!, word));
  if (keyword === undefined) return null;
  const at = pill.words.findIndex((word) => tokenMatches(keyword, word));
  if (at < 0) return { fact: pill.fact, start: index, length: 1 };
  let start = index;
  for (let word = at; word > 0 && start > 0 && tokenMatches(tokens[start - 1]!, pill.words[word - 1]!); word--) start--;
  let end = index;
  for (let word = at; word + 1 < pill.words.length && end + 1 < tokens.length && tokenMatches(tokens[end + 1]!, pill.words[word + 1]!); word++) end++;
  return { fact: pill.fact, start, length: end - start + 1 };
}

function tokenMatches(query: string, listed: string): boolean {
  if (query === listed) return true;
  if (pluralStem(query) === listed || pluralStem(listed) === query) return true;
  return runeLength(query) >= 6 && runeLength(listed) >= 6 && oneEditAtMost(query, listed);
}

function pluralStem(word: string): string | null {
  return runeLength(word) >= 5 && word.endsWith('s') ? word.slice(0, -1) : null;
}

function oneEditAtMost(leftText: string, rightText: string): boolean {
  const left = Array.from(leftText);
  const right = Array.from(rightText);
  const delta = left.length - right.length;
  if (delta > 1 || delta < -1) return false;
  if (delta === 0) return left.filter((char, i) => char !== right[i]).length === 1;
  const [shorter, longer] = left.length < right.length ? [left, right] : [right, left];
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

function runeLength(value: string): number {
  return Array.from(value).length;
}
