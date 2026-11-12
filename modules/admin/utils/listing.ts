// Editing a listing (kind 32267) as its developer. The form covers the human fields. Every other tag of the current listing
// (the app id, icon, screenshots, platforms, a NIP-34 repository pointer, and any the form does not know) is carried over untouched,
// so an edit never drops what the release publisher put there.

export interface ListingForm {
  name: string;
  summary: string;
  description: string;
  url: string;
  repository: string;
  license: string;
  /** Comma or space separated. */
  tags: string;
}

/** The tags the form owns. All others are copied through. */
const OWNED = new Set(['name', 'summary', 'url', 'repository', 'license', 't']);

export const LIMITS = { name: 60, summary: 160, description: 8000, tags: 12 };

type Tags = string[][];

const first = (tags: Tags, key: string) => tags.find((t) => t[0] === key && t.length > 1)?.[1] ?? '';

/** The form as the current listing fills it. */
export function formOf(tags: Tags, content: string): ListingForm {
  return {
    name: first(tags, 'name'),
    summary: first(tags, 'summary'),
    description: content,
    url: first(tags, 'url'),
    repository: first(tags, 'repository'),
    license: first(tags, 'license'),
    tags: tags.filter((t) => t[0] === 't' && t.length > 1).map((t) => t[1]).join(', '),
  };
}

/** Topic tags from what was typed: lowercase, no `#`, no repeats, in the order given. */
export function topics(text: string): string[] {
  const seen = new Set<string>();
  for (const part of text.split(/[\s,]+/)) {
    const tag = part.replace(/^#+/, '').toLowerCase();
    if (tag) seen.add(tag);
  }
  return [...seen];
}

const WEB = /^https?:\/\/[^\s/$.?#][^\s]*$/i;
const SPDX = /^[A-Za-z0-9][A-Za-z0-9.+-]*(?: (?:WITH|AND|OR) [A-Za-z0-9][A-Za-z0-9.+-]*)*$/;
const TOPIC = /^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u;

/** A sentence naming the first problem, or '' when the form can be published. */
export function problem(form: ListingForm): string {
  const name = form.name.trim();
  if (!name) return 'The name is required.';
  if (name.length > LIMITS.name) return `The name is longer than ${LIMITS.name} characters.`;
  if (form.summary.trim().length > LIMITS.summary) return `The summary is longer than ${LIMITS.summary} characters.`;
  if (form.description.length > LIMITS.description) return `The description is longer than ${LIMITS.description} characters.`;
  if (form.url.trim() && !WEB.test(form.url.trim())) return 'The website must be a web address starting with https://.';
  if (form.repository.trim() && !WEB.test(form.repository.trim())) return 'The source code link must be a web address starting with https://.';
  if (form.license.trim() && !SPDX.test(form.license.trim())) return 'The license must be an SPDX identifier, such as MIT or Apache-2.0.';
  const list = topics(form.tags);
  if (list.length > LIMITS.tags) return `Use at most ${LIMITS.tags} topics.`;
  const bad = list.find((tag) => !TOPIC.test(tag));
  if (bad) return `“${bad}” is not a topic: use letters, numbers, - and _.`;
  return '';
}

/**
 * The listing's tags and content after the edit: the app id first, then what the form owns in a fixed order, then every other
 * tag of the current listing as it was. Empty fields leave their tag out.
 */
export function editedListing(current: Tags, form: ListingForm): { tags: Tags; content: string } {
  const owned: Tags = [['name', form.name.trim()]];
  const add = (key: string, value: string) => {
    if (value.trim()) owned.push([key, value.trim()]);
  };
  add('summary', form.summary);
  add('url', form.url);
  add('repository', form.repository);
  add('license', form.license);
  for (const tag of topics(form.tags)) owned.push(['t', tag]);
  const id = current.filter((t) => t[0] === 'd');
  const rest = current.filter((t) => t[0] !== 'd' && !OWNED.has(t[0] ?? ''));
  return { tags: [...id, ...owned, ...rest], content: form.description.trim() };
}

/** Whether the edit changes anything the relay would store. */
export function changed(current: Tags, content: string, form: ListingForm): boolean {
  const next = editedListing(current, form);
  const before = JSON.stringify([[...current].sort(), content.trim()]);
  return JSON.stringify([[...next.tags].sort(), next.content]) !== before;
}
