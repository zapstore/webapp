import { html } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';

const NOSTR_URL = 'https://npub.world/npub10r8xl2njyepcw2zwv3a6dyufj4e4ajx86hz6v4ehu4gnpupxxp7stjt2p8';

export const metadata = {
  title: 'Terms of Service — Zapstore',
  description: 'Terms of Service for the Zapstore catalog relay.',
};

export default function Terms() {
  return html`
    <main id="main" class="flex-1">
      <article class="${CONTAINER} max-w-[720px] py-12 md:py-16">
        <h1 class="text-headline font-semibold">Terms of Service</h1>
        <p class="mt-3 text-body-sm text-text-3"><time datetime="2026-03">Effective: March 2026</time></p>

        <div class="about mt-8 text-prose text-text-2">
          <p>These terms govern your use of the Zapstore catalog relay run by the Zapstore team:</p>
          <ul>
            <li><strong>relay.zapstore.dev</strong> — the Nostr relay that holds the catalog</li>
            <li><strong>cdn.zapstore.dev</strong> — the Blossom server for app files (APKs, icons, screenshots)</li>
          </ul>
          <p>By publishing events to <code>relay.zapstore.dev</code> or uploading files to <code>cdn.zapstore.dev</code>, you agree to these terms.</p>
          <p>The Zapstore Android app, the zsp tool, and this website are open-source software you run yourself. These terms do not apply to a catalog you run.</p>

          <h2 id="permitted-use">Permitted use</h2>
          <p>The catalog relay is for publishing Android apps and their metadata. You may publish open-source or proprietary apps, as long as they comply with these terms. Uploads are APKs up to 500 MB and images up to 500 KB. A file that no current listing names is deleted.</p>

          <h2 id="who-may-publish">Who may publish</h2>
          <p>The catalog publishes apps it finds on public forges under its own key. A developer may also publish under their own key. Publishing by a new key requires a web of trust score above our threshold, or a one-time fee for a place on our publisher list. Every listing must include an <code>arm64-v8a</code> build. See the <a href="/help/publish">publishing guide</a>.</p>

          <h2 id="app-identifiers">Android app identifiers</h2>
          <p>An Android app id (package name) names one app in the catalog. When more than one key publishes the same app id, the catalog shows one listing by a fixed rule: the newest version, and on a tie the key that has proven it holds the app's signing certificate (NIP-C1). We reserve the right to step in on disputes such as impersonation, squatting, or trademark claims, including by removing or restricting listings, at our sole discretion.</p>

          <h2 id="indexed-apps">Apps the catalog indexes</h2>
          <p>The catalog indexes apps released on public forges. For those apps it copies the release files and the public metadata the developer published there: name, description, icon, and screenshots. The developer may replace that metadata by claiming the app, or remove the app as described below.</p>

          <h2 id="removal">Removing your app</h2>
          <p>A developer who has published the app under their own key may remove it from the catalog by publishing a deletion (kind 5) of that listing. The catalog removes every listing for that app id, including ours, and stops indexing it.</p>

          <h2 id="prohibited-content">Prohibited content</h2>
          <p>The following are prohibited and lead to removal and a permanent ban:</p>
          <ul>
            <li><strong>Malware</strong> — apps that damage devices, exfiltrate user data without consent, or perform actions the user has not authorized</li>
            <li><strong>Spyware or stalkerware</strong> — apps designed to covertly surveil users</li>
            <li><strong>Pornographic content</strong></li>
            <li><strong>Content that sexualizes minors</strong> — zero tolerance; will be reported to relevant authorities</li>
            <li><strong>Violent or threatening content</strong> — apps that facilitate real-world violence or harassment</li>
            <li><strong>Impersonation</strong> — publishing under another developer's identity or misrepresenting your app as a different app</li>
            <li><strong>Illegal content</strong> — anything prohibited by applicable law</li>
          </ul>

          <h2 id="enforcement">Enforcement</h2>
          <p>We reserve the right to remove any content and ban any key from our relay and CDN at our sole discretion, at any time, without prior notice. Every ban and its reason is listed on the <a href="/bans">bans page</a>. Anyone may report an app by publishing a report (kind 1984) to the relay; we read every report.</p>
          <p>Because Zapstore is built on Nostr, a ban on our catalog does not prevent you from publishing to other relays or running your own catalog. People can replace the catalog Zapstore uses.</p>

          <h2 id="no-warranty">No warranty</h2>
          <p>These services are provided as-is, without warranty of any kind. We do not guarantee uptime, availability, or data retention. We may modify or discontinue the services at any time.</p>

          <h2 id="data">What we keep</h2>
          <p>The catalog relay keeps aggregate counts: catalog fetches per day, split by catalog version and Zapstore version, and downloads it serves per app per day. An app downloaded from its developer's own source is not counted. It stores no IP address, no device identifier, and no location. The Zapstore app sends no telemetry and reports nothing about what you install or search. If you turn on bug reports, which are off by default, the app sends a report when it crashes or hits an error: the app version, the Android version, and where the error happened. A report holds no account, device identifier, or app list. It is encrypted to the Zapstore team and sent from a one-time key. Search on this website is not logged.</p>
          <p>This website counts page views with GoatCounter, which we run ourselves. The script and the counts go through this site, so no page view ever reaches a third party, and your IP address is not forwarded to it. A page view records the path, the referrer, the browser, and the screen size. It is not tied to an account, and it sets no cookie. A search query is not part of that record.</p>

          <h2 id="governing-law">Governing law</h2>
          <p>These terms are governed by the law of Antarctica.</p>

          <h2 id="contact">Contact</h2>
          <p>To appeal a ban, contact the Zapstore team on <a href=${NOSTR_URL} target="_blank" rel="noopener noreferrer">Nostr</a> or through the channels linked in the footer.</p>
          <p>To report a security vulnerability in Zapstore software or services, write to the same contact privately and give us time to fix it before publishing.</p>
        </div>
      </article>
    </main>
  `;
}
