import { html } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';

const POINTS = [
  ['Replace ours', 'The app follows one catalog at a time. Point it at another list and ours steps aside. Updates come from the one you chose.'],
  ['Signed in the open', 'A listing is a Nostr event signed by its publisher. Another app, or a catalog you run, can read the same record of who published what.'],
  ['A refusal stays here', 'This catalog can turn an app away. That decision doesn’t follow the app. Use a list someone else signed, and Zapstore follows that one.'],
];

/** One catalog at a time. Replacing it is the exit: the listings are signed Nostr events, not a private database. */
export function catalogs() {
  return html`
    <section id="catalogs" class="lp-tone-a py-24 md:py-32" aria-labelledby="catalogs-heading">
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="catalogs-heading" class="lp-section-title max-w-[14ch]">The list is yours to <span class="mark">replace</span></h2>
        <p class="lp-lead mt-6 max-w-[48ch]">Zapstore ships one catalog, and the app will follow a different one instead. Listings are public records signed on Nostr, so they stay readable if this app, or this catalog, is gone.</p>
      </div>
      <div class="${CONTAINER} mt-12 grid gap-8 text-left md:mt-[72px] md:grid-cols-3 md:gap-12">
        ${POINTS.map(([title, body]) => html`
          <div>
            <h3 class="text-title-3 font-bold tracking-[-0.01em]">${title}</h3>
            <p class="mt-2 text-[17px] leading-[1.55] text-text-2">${body}</p>
          </div>
        `)}
      </div>
    </section>
  `;
}
