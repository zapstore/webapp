import { DOWNLOAD_URL, PUBLISH_URL } from '#lib/links.ts';

export interface Question {
  q: string;
  a: string;
}

export const QUESTIONS: Question[] = [
  {
    q: 'What does Zapstore know about me?',
    a: 'As little as possible. The Android app downloads the public catalog, then checks for updates and runs searches on your phone, so your installed apps and search terms stay there. The app sends no telemetry. The catalog relay keeps daily totals of catalog fetches and of the downloads it serves, with nothing tied to you.',
  },
  {
    q: 'How is Zapstore different from F-Droid, Obtainium or Aurora Store?',
    a: "Zapstore tracks releases from developers and sources like F-Droid, IzzyOnDroid and GitHub, then adds what those tools don't show: each app's signing certificate history, private update checks, and catalogs you can switch or replace.",
  },
  {
    q: 'Do I need an account?',
    a: 'No. Browsing, installing and updating all work without one. You only sign in to use the social features: commenting on apps, sharing stacks and zapping developers.',
  },
  {
    q: 'How does Zapstore know an app is genuine?',
    a: "Android trusts an app's signing certificate for every update. Zapstore shows that certificate's history across earlier releases and the evidence behind it, and refuses files whose hash or signature doesn't match the listing.",
  },
  {
    q: 'Is Zapstore free?',
    a: 'Yes. The catalog and private updates are free and on by default.',
  },
  {
    q: 'I make an app. Can I take over its listing?',
    a: 'Yes. Claiming your app is free. It lets you control its listing, publish releases yourself, remove the app, and receive zaps on that proof’s pubkey with no Zapstore fee.',
  },
];

/** The help page FAQ: the short set above, plus the questions that only belong in the docs. */
export const FAQ: Question[] = [
  ...QUESTIONS,
  {
    q: 'How do I install Zapstore?',
    a: 'Download the latest APK and open it. Android asks once whether your browser or file manager may install apps. Allow it for this install. After that, Zapstore installs the rest.',
  },
  {
    q: 'Does Zapstore work without Google Play?',
    a: 'Yes. It runs on GrapheneOS, LineageOS, and stock Android. Browsing, installing, and updating do not need a Google account, or a Zapstore account.',
  },
  {
    q: 'How do updates stay on my phone?',
    a: 'The Android app compares versions on the device and lists new ones under Updates. Each update is checked against the certificate you already trust before it installs. That comparison is not uploaded.',
  },
  {
    q: 'What does a changed certificate mean?',
    a: 'Releases were signed with more than one certificate. Android will not install a new certificate as an update over the old one. A change can mean the app was taken over, so check with the developer before installing.',
  },
  {
    q: 'Why would Zapstore refuse a file?',
    a: 'It refuses a download whose hash or Android signature does not match the listing, and a file whose linked certificate proof does not match the APK.',
  },
  {
    q: 'Can I switch catalogs?',
    a: 'Yes. Catalogs are open data, so you can switch or combine them. Community catalogs, where a team publishes its own list, are coming soon.',
  },
  {
    q: 'Is search on the website private?',
    a: 'Search on this site runs on our servers, because a web page cannot hold the whole catalog. Those queries are not logged. Search in the Android app runs on the phone.',
  },
  {
    q: 'Can I pay a developer directly?',
    a: 'Yes, when the app has a current C1 proof. The zap goes to that proof’s pubkey from the Zapstore app, and Zapstore takes no fee. With no current proof, the zap goes to the Zapstore catalog, and the app says so.',
  },
  {
    q: 'What is an indexed listing?',
    a: 'The indexer published it from the app’s public releases, and the APK still downloads from that source. A claimed listing is one the developer publishes with their own key. Claiming is free, and it is what lets them control the metadata.',
  },
];

export interface Topic {
  title: string;
  body: string;
}

export interface GuideSection {
  id: string;
  title: string;
  lead: string;
  topics: Topic[];
  link?: { label: string; href: string };
}

export const GUIDE: GuideSection[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    lead: 'Zapstore is one APK. Install it once and it keeps the rest of your apps up to date.',
    topics: [
      { title: 'Install Zapstore', body: 'Download the latest APK from the Zapstore releases page and open it. Android asks once whether your browser or file manager may install apps; allow it for this install.' },
      { title: 'Find and install apps', body: 'Search or browse the catalog, open an app, and tap Install. Before the first install, Zapstore shows who signed the app and how its certificate has behaved across releases.' },
      { title: 'Keep apps up to date', body: 'Zapstore checks for new versions on your phone and lists them under Updates. Each update is verified against the certificate you already trust before it installs.' },
      { title: 'Works on degoogled phones', body: 'Zapstore runs on GrapheneOS, LineageOS and stock Android. Nothing in the basic product needs an account.' },
    ],
    link: { label: 'Download Zapstore', href: DOWNLOAD_URL },
  },
  {
    id: 'privacy',
    title: 'Privacy',
    lead: 'The work happens on your device. Only public catalog data travels.',
    topics: [
      { title: 'What stays on your phone', body: 'Your list of installed apps, your search terms in the Android app, and the version comparisons that find updates. None of these are uploaded.' },
      { title: 'What leaves your phone', body: 'Requests for the public catalog, and app downloads from the catalog or from the developer’s own release source.' },
      { title: 'Searching on the website', body: 'Search on this site runs on our servers, because a web page can’t hold the whole catalog. Queries aren’t logged. The Android app searches offline.' },
      { title: 'Page views on this website', body: 'The site counts page views with Simple Analytics, through our own server, so your IP address is not sent to them. A page view records the path, the referrer, the browser, the language, the time zone, and the screen size. Search queries are not included.' },
      { title: 'Shares data', body: 'An app page shows Shares data when it includes a library that can send analytics, an identifier, or a crash report, and Ads when it includes an ad library.' },
    ],
  },
  {
    id: 'trust',
    title: 'Trust and security',
    lead: 'Android trusts an app’s signing certificate for every update. Zapstore makes that certificate visible.',
    topics: [
      { title: 'Signing certificate', body: 'Android only installs an update when it is signed with the same certificate as the app already on the phone. The app page shows the certificate on the current release.' },
      { title: 'Checked before it installs', body: 'Zapstore compares each downloaded file’s hash and signature with its listing and refuses anything that doesn’t match.' },
      { title: 'Indexed or signed by the developer', body: 'Listings come either from the developer’s own key or from the Zapstore indexer, which follows the app’s release source. Developers can claim indexed listings at any time.' },
    ],
  },
  {
    id: 'catalogs',
    title: 'Catalogs',
    lead: 'Every install comes from a catalog. Catalogs are open data, so you can switch or combine them.',
    topics: [
      { title: 'The catalog', body: 'Free, ungated and on by default. Developers publish directly, and the indexer keeps thousands more apps up to date from their sources.' },
      { title: 'Bans', body: 'A catalog can refuse a publisher. Every ban on the Zapstore catalog and its reason is public on the bans page.' },
      { title: 'Zaps to developers', body: 'When an app has a current C1 proof, a zap goes to that pubkey. Zapstore takes no fee. With no current proof, the zap goes to the Zapstore catalog.' },
      { title: 'Community catalogs', body: 'Coming soon. Teams and communities will be able to publish their own lists, and Zapstore will read them like any other.' },
    ],
  },
  {
    id: 'developers',
    title: 'For developers',
    lead: 'Publish your app with your own key, or claim the listing the indexer already maintains.',
    topics: [
      { title: 'Claim your app', body: 'A free claim gives you control over the listing’s metadata and removal. Zaps go to the pubkey on that proof, with no Zapstore fee.' },
      { title: 'Publish releases', body: 'Publish signed releases yourself from the command line or your CI. Zapstore keeps the newest complete release.' },
    ],
    link: { label: 'Read the publishing guide', href: PUBLISH_URL },
  },
];

export interface DocLink {
  href: string;
  label: string;
}

export interface DocGroup {
  title: string;
  links: DocLink[];
}

export const DOCS_NAV: DocGroup[] = [
  {
    title: 'Using Zapstore',
    links: [
      ...GUIDE.map((section) => ({ href: `/docs#${section.id}`, label: section.title })),
      { href: '/docs#faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { href: '/docs/publish', label: 'Publishing' },
      { href: '/docs/trust', label: 'Trust model' },
      { href: '/docs/nips', label: 'NIPs' },
      { href: '/docs/faq', label: 'Developer FAQ' },
    ],
  },
];

/** Reading order for the previous and next links. */
export const DOC_PAGES: DocLink[] = [
  { href: '/docs', label: 'Docs' },
  { href: '/docs/publish', label: 'Publishing' },
  { href: '/docs/trust', label: 'Trust model' },
  { href: '/docs/nips', label: 'NIPs' },
  { href: '/docs/faq', label: 'Developer FAQ' },
];