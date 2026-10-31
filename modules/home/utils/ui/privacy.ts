import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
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

const WAYS = [
  ['Search stays on the phone', 'Terms you type in the Android app are not uploaded.'],
  ['Updates compared on the device', 'The check that finds a new version stays on the phone.'],
  ['Tor by default', 'Catalog fetches and update checks go over Tor.'],
  ['The catalog comes with the app', 'The list is on the phone when you open it. Search does not wait on a server.'],
  ['No account to install', 'Browsing, installing and updating work before you sign in. The app sends no telemetry.'],
  ['Sign in only to comment and share', 'Comments, stacks and zaps are optional. The store works without them.'],
];

/** Three settings widgets rebuilt in HTML at product scale. They claim nothing the app does not do. */
export function privacy() {
  return html`
    <section id="privacy" class="lp-tone-a bg-lines lp-rise py-24 md:py-32" aria-labelledby="privacy-heading">
      ${horizon()}
      <div class="${CONTAINER}">
        <div class="grid justify-items-center text-center">
          <h2 id="privacy-heading" class="lp-section-title max-w-[16ch]">What you look for <span class="mark">never leaves your phone</span></h2>
          <p class="lp-lead mt-6 max-w-[46ch]">The catalog downloads with the app. Search, browsing and update checks run locally, over Tor by default. No account, no profile, nothing to leak.</p>
        </div>
        <div class="lp-widgets" aria-hidden="true">
          <div class="lp-w lp-w-row lp-w-net">
            <span class="lp-w-ico">${icon('globe', 'size-5')}</span>
            <div><b>Network</b><small>Tor, with no direct fallback</small></div>
            <span class="lp-w-status"><i></i>Connected</span>
          </div>
          <div class="lp-w lp-w-search">
            <div class="lp-w-field">${icon('search', 'size-4')}<span class="lp-w-typed">tor</span><i class="lp-w-caret"></i></div>
            <ul class="lp-w-results mt-1.5">
              <li><img src="/public/home/apps/org-torproject-torbrowser.webp" alt="" width="40" height="40"><div><b>Tor Browser</b><small>The Tor Project</small></div><span class="lp-w-pill">Get</span></li>
              <li><img src="/public/home/apps/org-torproject-android.webp" alt="" width="40" height="40"><div><b>Orbot</b><small>Guardian Project</small></div><span class="lp-w-pill">Get</span></li>
            </ul>
            <div class="lp-w-foot">${icon('lock', 'size-4')}Searched on this phone · 5,360 apps</div>
          </div>
          <div class="lp-w lp-w-row lp-w-upd">
            <span class="lp-w-ico">${icon('refresh', 'size-5')}</span>
            <div><b>3 updates</b><small>Checked on this phone</small></div>
            <span class="lp-w-pill">Update all</span>
          </div>
        </div>
        <ul class="mt-16 grid gap-x-12 gap-y-8 text-left md:mt-20 md:grid-cols-2 lg:grid-cols-3">
          ${WAYS.map(([title, body]) => html`
            <li>
              <h3 class="text-title-4">${title}</h3>
              <p class="mt-2 text-body leading-[1.55] text-text-2">${body}</p>
            </li>
          `)}
        </ul>
      </div>
    </section>
  `;
}
