import { html } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';

/** The lit rim of the rise. The arc must match the mask path in home.css (.lp-rise). */
function horizon() {
  const arc = 'M0 33.7A90 200 0 0 1 100 33.7';
  return html`
    <svg class="lp-horizon" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="rim-crown"><stop offset="0.27" stop-color="#ffecd2" stop-opacity="0"/><stop offset="0.5" stop-color="#ffecd2" stop-opacity="0.5"/><stop offset="0.73" stop-color="#ffecd2" stop-opacity="0"/></linearGradient></defs>
      <path d=${arc} fill="none" stroke="#fff" stroke-opacity="0.14" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <path d=${arc} fill="none" stroke="url(#rim-crown)" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>
  `;
}

/** One search capture, with no device frame. */
export function privacy() {
  return html`
    <section id="privacy" class="lp-tone-a bg-lines lp-rise overflow-x-clip pt-24 md:pt-32" aria-labelledby="privacy-heading">
      ${horizon()}
      <div class="${CONTAINER}">
        <div class="grid justify-items-center text-center">
            <h2 id="privacy-heading" class="lp-section-title"><span class="block">What you look for</span> <span class="mark block">never leaves your device</span></h2>
          <p class="lp-lead mt-6 max-w-[46ch]">Like the trail maps in a hiking app, the whole catalog is local. Search all you want. What you look for and what you install stays between you and your phone.</p>
        </div>
        <div class="lp-shots">
          <img src="/public/home/screens/z-hiking-search.webp" width="888" height="1180" alt="Zapstore search for “hiking trail maps”, answered from the catalog on the device" loading="lazy">
        </div>
      </div>
    </section>
  `;
}
