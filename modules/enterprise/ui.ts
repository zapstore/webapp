import { html } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import type { IconName } from '#lib/utils/icons.ts';
import { CARD, CONTAINER, LINK, buttonClass } from '#lib/utils/ui.ts';
import { inquire } from './inquire.server.ts';

const PRESSURE = [
  ['Your users need apps you can stand behind', 'Employees, members, students, and customers install software in your name. You need to know what they are getting, every release, on every device.'],
  ['Mainstream stores are not built for your context', 'Your users may be on managed devices, in regions with no Play Store, on de-Googled hardware, or somewhere Apple and Google’s policies do not fit your compliance posture.'],
  ['An MDM blocks apps; a catalog curates them', 'A deny-list is not a store. Give your users a hand-picked, signed, branded catalog they can trust by default.'],
];

const CAPABILITIES = [
  ['A private, branded catalog', 'Your name, your colors, your domain. Your users see your store. Zapstore is the engine underneath.', 'layers'],
  ['A white-label client', 'A custom Android app, installed on devices you issue, already pointed at your catalog.', 'grid'],
  ['Self-hosted infrastructure', 'Run the catalog relay inside your network or on infrastructure you own. Air-gapped deployments are supported.', 'lock'],
  ['Curation and policy', 'We help you define what belongs in your catalog, who can publish into it, and how releases are reviewed.', 'check-list'],
  ['Signed-release assurance', 'Cryptographic signatures, reproducible verification, and an audit trail your security team can use.', 'seal'],
  ['Hardware and device bundling', 'Pre-load the client and your catalog onto phones, tablets, kiosks, or custom Android builds you ship.', 'download'],
  ['Identity and access', 'Hooks into your existing identity stack so the right people see the right catalog.', 'key'],
  ['Advisory', 'Strategy and architecture for deploying this inside an organization. If your situation is not on this list, we still want to hear it.', 'chat'],
];

const BUDGETS: [string, string][] = [
  ['', 'Select a range…'],
  ['<25k', 'Less than $25k'],
  ['25k-100k', '$25k – $100k'],
  ['100k-500k', '$100k – $500k'],
  ['500k+', '$500k+'],
  ['unsure', 'Not sure yet'],
];

const FIELD = 'h-11 w-full rounded-control border border-line-strong bg-canvas px-3.5 text-text outline-none transition-colors duration-140 focus:border-action-text';

export interface InquiryState {
  sent: boolean;
  error: string;
  fieldErrors: Record<string, string>;
  values: Record<string, string>;
}

export function enterprisePage(state: InquiryState) {
  return html`
    <main id="main" class="flex-1">
      <header class="${CONTAINER} grid justify-items-center pt-14 pb-20 text-center md:pt-20 md:pb-28">
        <h1 class="max-w-[16ch] text-[clamp(44px,5.6vw,80px)] leading-[1.04] font-bold tracking-[-0.03em]">Your own app store, for your <span class="mark">organization</span></h1>
        <p class="mt-7 max-w-[54ch] text-lead text-text-2 md:text-[21px]">We help organizations stand up a curated, signed, verifiable app catalog for their users. Under their brand, on their infrastructure, with the team behind Zapstore.</p>
        <a href="#contact" class=${buttonClass('primary', 'lg', 'mt-9')}>Talk to us</a>
      </header>

      <section class="border-t border-line py-20 md:py-28" aria-labelledby="pressure-heading">
        <div class="${CONTAINER} grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-24">
          <h2 id="pressure-heading" class="text-headline font-bold lg:sticky lg:top-28 lg:self-start">The app store was not built for your <span class="mark">situation</span></h2>
          <ul>
            ${PRESSURE.map(([title, body]) => html`
              <li class="border-t border-line py-8 first:border-t-0 first:pt-0">
                <h3 class="text-title-3 font-semibold">${title}</h3>
                <p class="mt-3 max-w-[56ch] text-lead text-text-2">${body}</p>
              </li>
            `)}
          </ul>
        </div>
      </section>

      <section class="lp-tone-b border-t border-line py-20 md:py-28" aria-labelledby="capabilities-heading">
        <div class="${CONTAINER}">
          <div class="max-w-[46ch]">
            <h2 id="capabilities-heading" class="text-headline font-bold">What a <span class="mark">partnership</span> looks like</h2>
            <p class="mt-5 text-lead text-text-2">We take a small number of partnerships at a time. Common starting points:</p>
          </div>
          <ul class="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            ${CAPABILITIES.map(([title, body, glyph]) => html`
              <li class="border-t border-line-strong pt-6">
                <span class="grid size-10 place-items-center rounded-lg bg-surface-2 text-action-text">${icon(glyph as IconName, 'size-5')}</span>
                <h3 class="mt-5 text-title-4">${title}</h3>
                <p class="mt-2 text-body leading-[1.55] text-text-2">${body}</p>
              </li>
            `)}
          </ul>
        </div>
      </section>

      <section id="contact" class="scroll-mt-20 border-t border-line py-20 md:py-28">
        <div class="${CONTAINER} grid items-start gap-10 lg:grid-cols-[5fr_7fr] lg:gap-24">
          <div class="lg:sticky lg:top-28">
            <h2 class="text-headline font-bold">Tell us about your situation</h2>
            <p class="mt-5 max-w-[40ch] text-lead text-text-2">A person reads every message. We aim to respond within two business days.</p>
            <p class="mt-4 max-w-[40ch] text-body text-text-3">Prefer Nostr? The team is on <a href="https://npub.world/npub10r8xl2njyepcw2zwv3a6dyufj4e4ajx86hz6v4ehu4gnpupxxp7stjt2p8" class=${LINK} rel="noopener noreferrer">npub.world</a>.</p>
          </div>
          <div>${state.sent ? thanks() : form(state)}</div>
        </div>
      </section>

      <section class="border-t border-line py-14 text-center">
        <p class="text-lead text-text-2">Building an app yourself?</p>
        <a href="/developers" class=${buttonClass('outline', 'md', 'mt-4')}>Zapstore for developers</a>
      </section>
    </main>
  `;
}

function thanks() {
  return html`
    <div class="${CARD} p-6">
      <h3 class="text-title-4">Thanks. We’ll be in touch.</h3>
      <p class="mt-2 leading-[1.55] text-text-2">We aim to respond within two business days.</p>
    </div>
  `;
}

function form(state: InquiryState) {
  const value = (name: string) => state.values[name] ?? '';
  const channel = value('channel') === 'signal' ? 'signal' : 'email';
  return html`
    <form action=${inquire} class="relative grid gap-5 ${CARD} p-6 md:p-8">
      <div class="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
        <label for="business-gotcha">Leave this field blank</label>
        <input id="business-gotcha" name="_gotcha" type="text" tabindex="-1" autocomplete="off">
      </div>
      <div class="grid gap-5 sm:grid-cols-2">
        ${input('name', 'Name', value('name'), 'text', 'name', true, '', state.fieldErrors.name)}
        ${input('company', 'Company / organization', value('company'), 'text', 'organization', true, '', state.fieldErrors.company)}
      </div>
      <div class="grid gap-5 sm:grid-cols-2">
        ${input('email', 'Work email', value('email'), 'email', 'email', true, '', state.fieldErrors.email)}
        ${input('role', 'Role / title', value('role'), 'text', 'organization-title', false, '', state.fieldErrors.role)}
      </div>
      ${input('website', 'Company website', value('website'), 'url', 'url', true, 'https://', state.fieldErrors.website)}
      <label class="grid gap-2 text-body-sm font-medium">
        <span>Who are your users, and what do you want them to be able to install?</span>
        <textarea name="message" required rows="5" class="${FIELD} h-auto min-h-32 py-3">${value('message')}</textarea>
        ${note(state.fieldErrors.message)}
      </label>
      <div class="grid gap-5 sm:grid-cols-2">
        <label class="grid content-start gap-2 text-body-sm font-medium">
          <span>Approximate budget</span>
          <select name="budget" required class="${FIELD}">
            ${BUDGETS.map(([budget, label]) => html`<option value=${budget} ?selected=${value('budget') === budget} ?disabled=${budget === ''}>${label}</option>`)}
          </select>
          ${note(state.fieldErrors.budget)}
        </label>
        ${input('referral', 'How did you hear about us?', value('referral'), 'text', 'off', false, '', state.fieldErrors.referral)}
      </div>
      <fieldset class="grid gap-2">
        <legend class="text-body-sm font-medium">Preferred contact channel</legend>
        <label class="flex items-center gap-2.5 text-body"><input type="radio" name="channel" value="email" class="size-4 accent-action" ?checked=${channel === 'email'}> Email</label>
        <label class="flex items-center gap-2.5 text-body"><input type="radio" name="channel" value="signal" class="size-4 accent-action" ?checked=${channel === 'signal'}> Signal</label>
      </fieldset>
      ${input('channelHandle', 'Signal username or phone', value('channelHandle'), 'text', 'off', false, '@yourname or +1 415 555 0123', state.fieldErrors.channelHandle)}
      ${state.error ? html`<p class="rounded-md bg-surface-2 px-3.5 py-2.5 text-body-sm text-danger" role="alert">${state.error}</p>` : ''}
      <p class="text-center text-caption text-text-3">No drip emails. We’ll respond once, from a person.</p>
      <button type="submit" class=${buttonClass('primary', 'md', 'w-full')}>Send</button>
    </form>
  `;
}

function input(name: string, label: string, value: string, type: string, autocomplete: string, required: boolean, placeholder = '', error = '') {
  return html`
    <label class="grid content-start gap-2 text-body-sm font-medium">
      <span>${label}${required ? '' : html` <span class="font-normal text-text-3">(optional)</span>`}</span>
      <input name=${name} type=${type} value=${value} autocomplete=${autocomplete} placeholder=${placeholder} ?required=${required} class=${FIELD}>
      ${note(error)}
    </label>
  `;
}

function note(message: string | undefined) {
  return message ? html`<span class="font-normal text-danger">${message}</span>` : '';
}
