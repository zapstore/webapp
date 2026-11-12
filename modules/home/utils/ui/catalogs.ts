import { html } from '@webjsdev/core';
import { RELAY_REPO_URL } from '#lib/links.ts';
import { CONTAINER, LINK } from '#lib/utils/ui.ts';

/** Replacing the catalog is the exit: the listings are signed Nostr events, not a private database. */
export function catalogs() {
  return html`
    <section id="catalogs" class="lp-tone-a py-24 md:py-32" aria-labelledby="catalogs-heading">
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="catalogs-heading" class="lp-section-title"><span class="block">No gatekeeper,</span> <span class="mark block">not even us</span></h2>
        <p class="lp-lead mt-6 max-w-[48ch]">Zapstore ships with a default catalog, and each catalog sets its own rules. Every listing is public, signed data on Nostr, an open protocol, and the <a href=${RELAY_REPO_URL} target="_blank" rel="noopener noreferrer" class=${LINK}>catalog relay</a> that serves ours is open source. Add catalogs with stricter or looser rules, replace ours, or run your own. We couldn’t lock you in even if we wanted to.</p>
      </div>
    </section>
  `;
}
