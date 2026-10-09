import type { FactPill } from '#modules/apps/facts.ts';

/** One app as the landing page shows it. */
export interface LandingApp {
  ident: string;
  name: string;
  /** Bunny CDN url of the icon, or '' when the listing has none. */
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

export interface Shelf {
  id: string;
  label: string;
  apps: LandingApp[];
}

/** Zapstore's own newest APK, for the download overlay. */
export interface ZapstoreApk {
  version: string;
  sizeLabel: string;
  url: string;
  sha256: string;
  filename: string;
  certificate: string;
  /** Lowest Android version it installs on, such as "10". */
  minAndroid: string;
}

export interface LandingData {
  recent: LandingApp[];
  /** The app the hero phone shows. */
  hero: LandingApp | null;
  shelves: Shelf[];
  zapstore: ZapstoreApk | null;
  zapped: LandingApp[];
}
