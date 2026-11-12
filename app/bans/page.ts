import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER } from '#lib/utils/ui.ts';

export const metadata = {
  title: 'Bans — Zapstore',
  description: 'The public record of publishers and apps banned from the Zapstore catalog, with the reason for each.',
};

export default function Bans() {
  return html`
    <main id="main" class="flex-1">
      <article class="${CONTAINER} max-w-[720px] py-12 md:py-16">
        <h1 class="text-headline font-semibold">Bans</h1>
        <p class="mt-3 max-w-[60ch] text-lead leading-[1.55] text-text-2">The Zapstore catalog is open, and a ban is its one hard stop. This page is where every ban is published, with the reason as the operator wrote it.</p>

        <div class="mt-8 flex items-start gap-3 rounded-xl border border-line bg-surface-1 px-5 py-4" role="status">
          <span class="mt-0.5 text-text-3">${icon('info', 'size-5')}</span>
          <div>
            <p class="text-body font-semibold text-text">Coming soon</p>
            <p class="mt-1 text-body-sm leading-[1.55] text-text-2">The list is not published here yet. Nothing is hidden meanwhile: a ban removes the app from the catalog, and its reason goes out with the catalog update to every phone.</p>
          </div>
        </div>

        <div class="about mt-8 text-prose text-text-2">
          <h2 id="what-a-ban-is">What a ban is</h2>
          <p>A ban is written by hand, with a reason. Nothing bans a publisher automatically. It removes the app from the catalog, and it covers the publisher’s keys, forge accounts and files, so a new free identity does not get them back in.</p>
          <p>A ban on Zapstore’s catalog does not stop a developer publishing the same app to another catalog. You choose which catalogs your phone reads.</p>

          <h2 id="more">More</h2>
          <ul>
            <li><a href="/help/default-catalog#reports-and-removals">Reports and removals</a>, how an app gets reported and what happens next</li>
            <li><a href="/terms#enforcement">Terms of Service</a>, what the catalog and relay forbid and how it is enforced</li>
          </ul>
        </div>
      </article>
    </main>
  `;
}
