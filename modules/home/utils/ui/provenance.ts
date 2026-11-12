import { html } from '@webjsdev/core';
import '#modules/home/components/step-runway.ts';
import { CONTAINER } from '#lib/utils/ui.ts';

const STEPS = [
  { title: 'Who published it', body: 'Developers claim their apps by cryptographically linking the Android key that signs them to their Zapstore pubkey. From then on, every release carries their name, and you see the developer’s web of trust before you install.', screen: 'z-install' },
  { title: 'Scanned for you', body: 'The catalog relay inspects every release file, so you don’t have to take the developer’s word for it. The report flags things like trackers, ads, and Google services, and explains every permission in plain words.', screen: 'z-report' },
  { title: 'Checked before it installs', body: 'Your phone verifies the file’s hash against the signed listing, and its signing certificate against the developer’s claim and the version you already have. If anything doesn’t match, nothing installs.', screen: 'z-download' },
];

/** Three steps beside one pinned device on a scroll runway,  */
export function provenance() {
  return html`
    <section id="security" class="bg-canvas py-24 md:py-32" aria-labelledby="security-heading">
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="security-heading" class="lp-section-title"><span class="block">Know who made it</span> <span class="mark block">and exactly what it does</span></h2>
      </div>
      <step-runway class="lp-steps">
        <div class="${CONTAINER} lp-steps-pin">
          <ol class="lp-steps-list">
            ${STEPS.map((step, k) => html`
              <li class="lp-step ${k === 0 ? 'on' : ''}" data-step>
                <h3>${step.title}</h3>
                <p>${step.body}</p>
                <div class="lp-device lp-step-shot" aria-hidden="true">
                  <div class="lp-screen"><img src=${`/public/home/screens/${step.screen}.webp`} width="720" height="1600" alt="" loading="lazy"></div>
                </div>
              </li>
            `)}
          </ol>
          <div class="lp-steps-stage" aria-hidden="true">
            <div class="lp-device">
              <div class="lp-screen lp-steps-screens">
                ${STEPS.map((step, k) => html`<img class=${k === 0 ? 'on' : ''} data-screen src=${`/public/home/screens/${step.screen}.webp`} width="720" height="1600" alt="" loading="lazy">`)}
              </div>
            </div>
          </div>
        </div>
      </step-runway>
    </section>
  `;
}
