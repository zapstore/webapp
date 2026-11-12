import { html } from '@webjsdev/core';
import { PUBLISH_URL } from '#lib/links.ts';
import { getZspButton } from '#modules/developers/utils/ui/get-zsp.ts';
import { icon } from '#lib/utils/icons.ts';
import type { IconName } from '#lib/utils/icons.ts';
import { CONTAINER, LINK, buttonClass } from '#lib/utils/ui.ts';

const PHRASES = [
  'couldn’t be deleted by Google?',
  'shipped the moment you signed it?',
  'didn’t lose 30% to a middleman?',
  'answered only to you?',
];

const POINTS: { title: string; body: string; glyph: IconName }[] = [
  {
    title: 'Publish in minutes',
    body: 'Publish straight from your GitHub, GitLab, or Codeberg releases, or any APK. Releases go live in minutes, with no KYC.',
    glyph: 'code',
  },
  {
    title: 'Found by thousands',
    body: 'Every day, people come here to find and update their apps. Yours shows up in the same search.',
    glyph: 'search',
  },
  {
    title: 'Get paid directly',
    body: 'People can zap you, sending small private Bitcoin payments from your app’s page straight to the Lightning address on your pubkey. We take no cut.',
    glyph: 'zap',
  },
];

export function developerHero() {
  return html`
    <header class="${CONTAINER} grid justify-items-center pt-14 pb-6 text-center md:pt-20">
      <h1 class="dev-hero w-full">
        What if your app<br>
        <span class="phrase-cycle mark">${PHRASES.map((phrase) => html`<span>${phrase}</span>`)}</span>
      </h1>
      <p class="mt-8 max-w-[36ch] text-lead text-text-2 md:text-[23px]">On Zapstore, that doesn’t have to be a question.</p>
    </header>
  `;
}

/** Three reasons to publish, each led by a glyph. */
export function developerPoints() {
  return html`
    <section id="why" class="${CONTAINER} scroll-mt-20 py-20 md:py-32" aria-label="Why publish on Zapstore">
      <ul class="grid gap-12 md:grid-cols-3 md:gap-10">
        ${POINTS.map((point) => html`
          <li class="max-w-[38ch]">
            <span class="grid size-12 place-items-center rounded-lg bg-surface-2 text-action-text">${icon(point.glyph, 'size-6')}</span>
            <h2 class="mt-6 text-title-2 font-bold">${point.title}</h2>
            <p class="mt-3 text-lead text-text-2">${point.body}</p>
          </li>
        `)}
      </ul>
    </section>
  `;
}

const CODE = 'rounded-xs bg-canvas px-1 py-0.5 text-body-sm font-medium text-text';

const STEPS: { title: string; body: unknown }[] = [
  {
    title: 'Install zsp',
    body: 'Our publishing tool, for macOS and Linux.',
  },
  {
    title: 'Run it in your project folder',
    body: html`Run <code class=${CODE}>zsp</code>. It asks where your APK is, then for your signing keystore once, to link the app to your pubkey. The keystore never leaves your machine.`,
  },
  {
    title: 'You’re live',
    body: html`Your app appears in minutes. New releases can be picked up from your public source automatically. Prefer a coding agent? Have it run <code class=${CODE}>zsp skill</code>.`,
  },
];

export function developerTools() {
  return html`
    <section id="cli" class="lp-tone-b bg-lines scroll-mt-20 py-20 md:py-28" aria-labelledby="tools-heading">
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="tools-heading" class="text-headline font-bold">Publish in three steps</h2>
      </div>
      <div class="${CONTAINER} mt-10 md:mt-12">
        <ol class="mx-auto grid max-w-[600px] gap-6 rounded-xl border border-line bg-surface-1 p-6 shadow-card md:p-7">
          ${STEPS.map((step, i) => html`
            <li class="grid gap-2.5">
              <h3 class="text-title-4"><span class="mr-2 text-text-3 tabular-nums">${i + 1}</span>${step.title}</h3>
              <p class="text-body text-text-2">${step.body}</p>
              ${i === 0 ? html`<div>${getZspButton(buttonClass('primary', 'lg'), html`${icon('download', 'size-[18px]')}Download zsp`)}</div>` : ''}
            </li>
          `)}
        </ol>
        <p class="mt-8 text-center text-body text-text-2">CI or something not working? <a href=${PUBLISH_URL} class=${LINK}>Read the publishing guide</a></p>
      </div>
    </section>
  `;
}
