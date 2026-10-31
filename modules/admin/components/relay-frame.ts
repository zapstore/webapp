import { html } from '@webjsdev/core';
import { CONTAINER, badge } from '#lib/utils/ui.ts';
import type { Powers } from '../utils/views.ts';

/** The box that holds relay data on a public page. It sits on a lighter ground with an edge so staff data never reads as page content. */
export function relayFrame(can: Powers, ownLabel: string, body: unknown) {
  const who = can.admin ? badge('Admin', 'warning', 'sm') : can.staff ? badge('Viewer', 'neutral', 'sm') : badge(ownLabel, 'verified', 'sm');
  const edge = can.staff ? 'border-warning/30' : 'border-line-strong';
  return html`
    <section class="pb-12" aria-labelledby="relay-view">
      <div class=${CONTAINER}>
        <div class="rounded-xl border ${edge} bg-surface-2 p-5 shadow-card md:p-8">
          <div class="mb-6 flex flex-wrap items-center gap-2.5">
            <h2 id="relay-view" class="text-title-3">On the relay</h2>
            ${who}
            <span class="text-caption text-text-3">Not shown to the public</span>
          </div>
          ${body}
        </div>
      </div>
    </section>
  `;
}
