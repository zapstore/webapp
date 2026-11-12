// The help pages: one list that the sidebar, the previous and next links, the search index, `llms.txt` and the sitemap all read.

export interface HelpPage {
  slug: string;
  title: string;
  /** For the page's meta description and the `llms.txt` line. */
  description: string;
  /** The sentence under the title. */
  lead: string;
  group: 'using' | 'advanced';
  /** Set on a page that sits under another in the sidebar. The parent is that page's slug. */
  parent?: string;
}

export const GROUPS: { id: HelpPage['group']; title: string }[] = [
  { id: 'using', title: 'Using Zapstore' },
  { id: 'advanced', title: 'Advanced' },
];

/** The page `/help` itself shows. */
export const HOME_SLUG = 'getting-started';

export const PAGES: HelpPage[] = [
  {
    slug: HOME_SLUG,
    title: 'Getting started',
    description: 'Install Zapstore on Android, find and install apps, and keep them updated without an account.',
    lead: 'One app to find, install and update all your other apps, with no account.',
    group: 'using',
  },
  {
    slug: 'privacy',
    title: 'Privacy',
    description: 'What stays on your phone, what leaves it, and what Zapstore’s servers and this website record.',
    lead: 'The catalog lives on your phone and is the same for everyone. Your searches and update checks never leave it, so nothing identifies you.',
    group: 'using',
  },
  {
    slug: 'security',
    title: 'Security',
    description: 'How Android trusts an app, what claimed and unclaimed mean, what the security report shows, and what is checked before an install.',
    lead: 'Before anything installs, you see who signed it and what it does, and your phone verifies the file.',
    group: 'using',
  },
  {
    slug: 'social',
    title: 'Social',
    description: 'Optional sign-in, zaps to developers, comments, stacks, and turning Social off.',
    lead: 'Sign in only when you want to comment, zap, or share stacks. Turn Social off in Settings, and Zapstore is an app store and nothing else.',
    group: 'using',
  },
  {
    slug: 'publish',
    title: 'Publishing apps',
    description: 'Publish an Android app to Zapstore with zsp: where the APK comes from, metadata, claiming your app, signing, CI, and troubleshooting.',
    lead: 'Publish any Android app with zsp and your Zapstore pubkey. A release goes live in minutes, once the catalog relay has verified it.',
    group: 'advanced',
  },
  {
    slug: 'catalogs',
    title: 'Open catalogs',
    description: 'What a catalog is, who publishes the releases in it, how to choose the catalogs your phone reads, and what a ban in one catalog does.',
    lead: 'A catalog is a list of apps, published as signed public data on Nostr. You choose which catalogs your phone reads, and a ban in one catalog doesn’t reach the others.',
    group: 'advanced',
  },
  {
    slug: 'default-catalog',
    title: 'Default catalog',
    description: 'The catalog Zapstore ships with: who may publish, how releases are checked, how it bans a publisher, and what its catalog relay refuses.',
    lead: 'Lenient by design. Releases are verified automatically, and a ban is written by hand, with a stated reason.',
    group: 'advanced',
    parent: 'catalogs',
  },
  {
    slug: 'run-a-catalog',
    title: 'Run your own',
    description: 'A rough guide to running a catalog relay: what it is, what it serves, and where the code is.',
    lead: 'A catalog is a Nostr relay with a few extras. Anyone can run one, with their own rules.',
    group: 'advanced',
    parent: 'catalogs',
  },
  {
    slug: 'protocols',
    title: 'Open protocols',
    description: 'How Zapstore uses Nostr, Blossom and Lightning, and the NIPs it authors.',
    lead: 'Listings, files and zaps run on open protocols, outside any Zapstore database. Here is how Zapstore uses each one.',
    group: 'advanced',
  },
];

export function pageBySlug(slug: string): HelpPage | undefined {
  return PAGES.find((page) => page.slug === slug);
}

export function pageHref(slug: string): string {
  return slug === HOME_SLUG ? '/help' : `/help/${slug}`;
}

/** Pages in reading order. */
export function neighbours(slug: string): { prev: HelpPage | null; next: HelpPage | null } {
  const index = PAGES.findIndex((page) => page.slug === slug);
  return { prev: index > 0 ? PAGES[index - 1]! : null, next: index >= 0 ? (PAGES[index + 1] ?? null) : null };
}
