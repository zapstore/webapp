import type { FactPill } from '#modules/apps/facts.ts';

/** One app as the landing page shows it. */
export interface LandingApp {
  ident: string;
  name: string;
  /** Inlined artifact WebP, a CDN url, or '' when the listing has none. */
  icon: string;
  tagline: string;
  description: string;
  /** Plain-language overview from the enrichment, or '' when the app has none yet. */
  about: string;
  /** Privacy and security labels, in the Android app's order. */
  pills: FactPill[];
  /** Privacy and security summary paragraph, or ''. */
  security: string;
  version: string;
  releases: number;
  /** Distinct APK signing certificates across every published asset. */
  certificates: number;
}

/** Totals under the home page's social screenshots, read from the catalog database. */
export interface SocialData {
  totals: { zaps: number; sats: number; comments: number; stacks: number };
}
