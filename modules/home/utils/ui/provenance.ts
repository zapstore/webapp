import { html } from '@webjsdev/core';
import '#modules/home/components/step-runway.ts';
import { CONTAINER } from '#lib/utils/ui.ts';

const STEPS = [
  { title: html`See who <span class="mark">signed</span> it`, body: 'Every app shows its verified author and where the source lives, plus a report on trackers, ads, Google services and permissions, in plain words.', screen: 'z-detail-more' },
  { title: html`Trust a developer <span class="mark">once</span>`, body: 'Approve a developer one time. Their other apps install without the extra step.', screen: 'z-trust' },
  { title: html`Checked <span class="mark">before</span> it installs`, body: 'Each download is matched to the developer’s signed release. If it doesn’t match, it doesn’t install.', screen: 'z-download' },
];

/** Three steps beside one pinned device on a scroll runway,  */
export function provenance() {
  return html`
    <section id="security" class="bg-canvas py-24 md:py-32" aria-labelledby="security-heading">
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="security-heading" class="lp-section-title max-w-[17ch]">Know who made it <span class="mark">before</span> you install</h2>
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
