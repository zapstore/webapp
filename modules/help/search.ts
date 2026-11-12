// Searching the help pages. The same scorer runs in the browser, over the JSON index, and on the server for the no-script page.

export interface SearchEntry {
  /** The page. */
  page: string;
  pageTitle: string;
  /** The heading the text sits under. Same as `pageTitle` for a page's opening. */
  heading: string;
  /** `/help/security#the-signing-certificate`. */
  href: string;
  text: string;
}

export interface SearchHit {
  entry: SearchEntry;
  score: number;
}

export function tokens(query: string): string[] {
  return query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function startsWord(text: string, word: string): boolean {
  return new RegExp(`(?:^|[^a-z0-9])${word}`).test(text);
}

function count(text: string, word: string): number {
  return text.match(new RegExp(`(?:^|[^a-z0-9])${word}`, 'g'))?.length ?? 0;
}

/** Entries where every word of the query starts a word, best first. A word counts most in the heading, then the page title, then the text. */
export function search(entries: SearchEntry[], query: string, limit = 8): SearchHit[] {
  const words = tokens(query);
  if (words.length === 0) return [];
  const hits: SearchHit[] = [];
  for (const entry of entries) {
    const heading = entry.heading.toLowerCase();
    const title = entry.pageTitle.toLowerCase();
    const text = entry.text.toLowerCase();
    let score = 0;
    let all = true;
    for (const word of words) {
      let found = 0;
      if (startsWord(heading, word)) found += 10;
      if (startsWord(title, word)) found += 3;
      if (startsWord(text, word)) found += 1 + Math.min(3, count(text, word) - 1);
      if (found === 0) {
        all = false;
        break;
      }
      score += found;
    }
    if (all) hits.push({ entry, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** About a line of the text around the first word that matches, for a result row. */
export function snippet(text: string, query: string, length = 150): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  const lower = flat.toLowerCase();
  let at = -1;
  for (const word of tokens(query)) {
    const found = new RegExp(`(?:^|[^a-z0-9])${word}`).exec(lower);
    at = found ? found.index + (found[0].length - word.length) : -1;
    if (at >= 0) break;
  }
  if (at < 0 || flat.length <= length) return flat.slice(0, length) + (flat.length > length ? '…' : '');
  let start = Math.max(0, at - 40);
  // Begin at a word, not in the middle of one.
  if (start > 0) {
    const space = flat.indexOf(' ', start);
    if (space >= 0 && space < at) start = space + 1;
  }
  return (start > 0 ? '…' : '') + flat.slice(start, start + length).trim() + (start + length < flat.length ? '…' : '');
}
