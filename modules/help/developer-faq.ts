import type { Question } from '#modules/help/content.ts';

export interface FaqGroup {
  id: string;
  title: string;
  items: Question[];
}

export const DEVELOPER_FAQ: FaqGroup[] = [
  {
    id: 'basics',
    title: 'Basics',
    items: [
      {
        q: 'What is Zapstore?',
        a: 'A private, open app store for Android. Developers publish signed listings. People install apps and get updates without an account. The publishing layer is an open protocol; using Zapstore does not require knowing it.',
      },
      {
        q: 'Who is it for?',
        a: 'Anyone shipping an Android APK outside Google Play: one developer, a FOSS project, or a team that wants distribution without a platform fee.',
      },
      {
        q: 'Is it only for Nostr apps?',
        a: 'No. Most listed apps have nothing to do with Nostr. The protocol carries the listings. The catalog is for Android apps.',
      },
    ],
  },
  {
    id: 'publishing',
    title: 'Publishing',
    items: [
      {
        q: 'How do I publish an app?',
        a: 'With `zsp`, the publishing CLI. The steps are in the [publishing guide](/docs/publish): install it, commit `zapstore.yaml`, set `SIGN_WITH`, and run `zsp publish` or `zsp publish --wizard`. The indexer can list an app from its public releases before you do this. Publishing with your own key is what ties the listing to you.',
      },
      {
        q: 'Does publishing cost money?',
        a: 'Not for a key people already trust: a good web of trust score publishes free, and indexed apps are free. A new key pays a one-time fee to be whitelisted. There is no revenue share. People can zap you directly, and Zapstore takes no cut.',
      },
      {
        q: 'How often can I ship an update?',
        a: 'Whenever you want. There is no review queue. Users see the release after it is published and indexed.',
      },
      {
        q: 'How do I install zsp?',
        a: 'Install it with `go install github.com/zapstore/zsp@latest`, or download a binary from the [zsp releases page](https://github.com/zapstore/zsp/releases). Then run `zsp publish --wizard`. The wizard writes `zapstore.yaml` in the repo root. Commit that file.',
      },
      {
        q: 'How should CI sign a release?',
        a: 'Set `SIGN_WITH` to a remote signer URL and store that URL as a secret. Do not put a raw key in the environment on a shared machine. It can leak through process listings and shell history. A delegate key can publish the release without authority over the APK itself.',
      },
      {
        q: 'Why not just host the APK?',
        a: 'You still distribute the file yourself. Zapstore adds discovery, update checks on the user’s phone, a link between your listing and the APK signing certificate, and direct zaps.',
      },
      {
        q: 'Can I publish an app that is already on GitHub, Play, or F-Droid?',
        a: 'Yes. Zapstore is another path, not a replacement you have to choose exclusively. Many apps are indexed from GitHub, F-Droid, or IzzyOnDroid and can also be self-published.',
      },
      {
        q: 'What is the difference between a claimed listing and an indexed one?',
        a: '**Indexed** means the Zapstore indexer published the listing from the app’s public releases. The APK still downloads from that source.\n\n**Claimed** means you publish the listing with your own key. That is the stronger identity, and your listing has priority. If the indexer finds a newer release on your forge first, it shows that release with the metadata from your `zapstore.yaml`.',
      },
    ],
  },
  {
    id: 'signing',
    title: 'Signing and trust',
    items: [
      {
        q: 'Which Nostr key should I claim with?',
        a: 'Your best one: the key with your follows, your reputation, and your Lightning address. Its web of trust score usually lets you publish with nothing else, zaps go to it, and people recognise it. A new throwaway key usually pays a one-time fee to be whitelisted, and zaps and trust do not follow you. For CI, give the build machine a delegate of that key instead of a separate identity.',
      },
      {
        q: 'How does verification work?',
        a: 'You sign the listing. Zapstore checks that signature, compares the APK hash, and compares the Android signing certificate with earlier releases and with any certificate proof you linked. The [trust model](/docs/trust) is the user-facing version of this.',
      },
      {
        q: 'What does my publishing key sign?',
        a: 'The catalog events: the listing and the releases. It does not replace the APK’s Android signing certificate. The key says who published the listing. The certificate says what Android will accept as an update.',
      },
      {
        q: 'What if my APK signing key changes?',
        a: 'Android refuses an update signed with a different certificate than the installed app. Users have to uninstall and reinstall. Update the certificate link in `zsp` so the listing matches the new APK.',
      },
      {
        q: 'What about impersonation or a duplicate listing?',
        a: 'An open catalog can have two apps with similar names. The app page shows the publisher, the source URL, and the certificate history. Compare those, not the name.\n\nIf you published from the wrong key, delete that event and publish again from the right one.',
      },
    ],
  },
  {
    id: 'issues',
    title: 'When something fails',
    items: [
      {
        q: 'My first publish was rejected. What do I do?',
        a: 'Commit `zapstore.yaml` with your publishing key at the repository root, then publish again. The relay reads that file and checks it matches the key you signed with. See [proving the repository is yours](/docs/publish).',
      },
      {
        q: 'The relay rejected the event.',
        a: 'Check the signature, the required tags, and that the APK URL is reachable. A missing or mismatched `zapstore.yaml` is the usual cause for a new key.',
      },
      {
        q: 'I published from the wrong key. Can I delete it?',
        a: 'Yes. Delete the incorrect event from that key, then publish from the correct one.',
      },
      {
        q: 'My app is not in search.',
        a: 'Confirm the event was accepted, the name and package id are right, and the release actually contains an APK. Give indexing a few minutes.',
      },
      {
        q: 'The APK was not picked up.',
        a: 'The release needs an `.apk` asset, or a pattern your `zapstore.yaml` covers. Private repositories need a token configured in `zsp`. A wrong repo URL or a release with no files are the usual causes.',
      },
      {
        q: 'The metadata is wrong.',
        a: 'Fix `zapstore.yaml` and publish again. Your file overrides metadata pulled from GitHub, F-Droid, or the Play Store. If the linked certificate is wrong, redo that step in `zsp`.',
      },
    ],
  },
  {
    id: 'payments',
    title: 'Zaps and stats',
    items: [
      {
        q: 'How do people find my app?',
        a: 'Search, tags, and the app page. Link to `/apps/` plus your package id from your site or release notes.',
      },
      {
        q: 'How do zaps work?',
        a: 'A zap goes to the pubkey on your current C1 proof, not through Zapstore, and there is no fee. Put a Lightning address on that key’s profile. With no current proof, the zap goes to the Zapstore catalog, and the app says so. A listing does not name a recipient.',
      },
      {
        q: 'Can I see downloads?',
        a: 'No. The Zapstore app sends no telemetry, so nothing reports what someone installs. The relay counts only daily catalog syncs, for the operator, and not per app. Zaps and comments are the public signal.',
      },
    ],
  },
];
