import { html } from '@webjsdev/core';
import { CONTAINER, buttonClass } from '#lib/utils/ui.ts';
import { inquire } from './inquire.server.ts';

const PRESSURE = [
  ['Your users need apps you can stand behind', 'Employees, members, students, customers — they are installing software in your name. You need to know exactly what they are getting, every release, every device.'],
  ['Mainstream stores are not built for your context', 'Your users may be on managed devices, in regions with no Play Store, on de-Googled hardware, or somewhere Apple and Google’s policies do not fit your compliance posture.'],
  ['Generic MDM does not curate, it just blocks', 'You do not want a deny-list. You want a positive catalog: a hand-picked, signed, branded set of apps your users can trust by default.'],
];

const CAPABILITIES = [
  ['A private, branded catalog', 'Your name, your colors, your domain. Your users see your store. Zapstore is the engine underneath.'],
  ['A white-label client', 'A custom Android app, installed on devices you issue, already pointed at your catalog.'],
  ['Self-hosted infrastructure', 'Run the catalog relay inside your network or on infrastructure you own. Air-gapped deployments are supported.'],
  ['Curation and policy', 'We help you define what belongs in your catalog, who can publish into it, and how releases are reviewed.'],
  ['Signed-release assurance', 'Cryptographic signatures, reproducible verification, and an audit trail your security team can use.'],
  ['Hardware and device bundling', 'Pre-load the client and your catalog onto phones, tablets, kiosks, or custom Android builds you ship.'],
  ['Identity and access', 'Hooks into your existing identity stack so the right people see the right catalog.'],
  ['Advisory', 'Strategy and architecture for deploying this inside an organization. If your situation is not on this list, we still want to hear it.'],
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
      <section class="${CONTAINER} max-w-[760px] py-16 text-center md:py-24">
        <p class="text-sm font-medium tracking-[0.04em] text-text-3 uppercase">For organizations</p>
        <h1 class="mt-4 text-headline font-semibold">Your own app store, for your people</h1>
        <p class="mx-auto mt-4 max-w-[54ch] text-lg leading-[1.55] text-text-2">We help organizations stand up a curated, signed, verifiable app catalog for their users. Under their brand, on their infrastructure, with the team behind Zapstore.</p>
        <a href="#contact" class=${buttonClass('primary', 'md', 'mt-8')}>Talk to us</a>
      </section>

      <section class="border-t border-line py-16 md:py-20" aria-labelledby="pressure-heading">
        <div class="${CONTAINER}">
          <h2 id="pressure-heading" class="text-center text-headline font-semibold">The app store was not built for your situation</h2>
          <ul class="mt-10 grid gap-4 md:grid-cols-3">
            ${PRESSURE.map(([title, body]) => html`
              <li class="rounded-xl border border-line bg-surface-1 p-6">
                <h3 class="text-lg font-semibold tracking-[-0.015em]">${title}</h3>
                <p class="mt-2 leading-[1.55] text-text-2">${body}</p>
              </li>
            `)}
          </ul>
        </div>
      </section>

      <section class="border-t border-line py-16 md:py-20" aria-labelledby="capabilities-heading">
        <div class="${CONTAINER}">
          <h2 id="capabilities-heading" class="text-center text-headline font-semibold">What a partnership looks like</h2>
          <p class="mx-auto mt-4 max-w-[54ch] text-center text-lg leading-[1.55] text-text-2">We take a small number of partnerships at a time. Common starting points:</p>
          <ul class="mt-10 grid gap-4 md:grid-cols-2">
            ${CAPABILITIES.map(([title, body]) => html`
              <li class="rounded-xl border border-line bg-surface-1 p-6">
                <h3 class="font-semibold tracking-[-0.015em]">${title}</h3>
                <p class="mt-2 text-[15px] leading-[1.55] text-text-2">${body}</p>
              </li>
            `)}
          </ul>
        </div>
      </section>

      <section id="contact" class="border-t border-line py-16 md:py-20">
        <div class="${CONTAINER} max-w-[640px]">
          <h2 class="text-center text-headline font-semibold">Tell us about your situation</h2>
          ${state.sent ? thanks() : form(state)}
        </div>
      </section>

      <section class="border-t border-line py-12 text-center">
        <p class="text-lg text-text-2">Building an app yourself?</p>
        <a href="/developers" class=${buttonClass('outline', 'md', 'mt-4')}>Zapstore for developers</a>
      </section>
    </main>
  `;
}

function thanks() {
  return html`
    <div class="mt-8 rounded-xl border border-line bg-surface-1 p-6">
      <h3 class="text-lg font-semibold">Thanks. We’ll be in touch.</h3>
      <p class="mt-2 leading-[1.55] text-text-2">We aim to respond within two business days. The team is also reachable on Nostr.</p>
      <a href="https://npub.world/npub10r8xl2njyepcw2zwv3a6dyufj4e4ajx86hz6v4ehu4gnpupxxp7stjt2p8" class=${buttonClass('outline', 'sm', 'mt-5')} rel="noopener noreferrer">Zapstore on Nostr</a>
    </div>
  `;
}

function form(state: InquiryState) {
  const value = (name: string) => state.values[name] ?? '';
  const channel = value('channel') === 'signal' ? 'signal' : 'email';
  return html`
    <form action=${inquire} class="relative mt-8 grid gap-5 rounded-xl border border-line bg-surface-1 p-6">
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
      ${input('website', 'Company website', value('website'), 'url', 'url', false, 'https://', state.fieldErrors.website)}
      <label class="grid gap-2 text-sm font-medium">
        Who are your users, and what do you want them to be able to install?
        <textarea name="message" required rows="5" class="${FIELD} h-auto min-h-32 py-3">${value('message')}</textarea>
        ${note(state.fieldErrors.message)}
      </label>
      <div class="grid gap-5 sm:grid-cols-2">
        <label class="grid gap-2 text-sm font-medium">
          Approximate budget
          <select name="budget" required class="${FIELD}">
            ${BUDGETS.map(([budget, label]) => html`<option value=${budget} ?selected=${value('budget') === budget} ?disabled=${budget === ''}>${label}</option>`)}
          </select>
          ${note(state.fieldErrors.budget)}
        </label>
        ${input('referral', 'How did you hear about us?', value('referral'), 'text', 'off', false, '', state.fieldErrors.referral)}
      </div>
      <fieldset class="grid gap-2">
        <legend class="text-sm font-medium">Preferred contact channel</legend>
        <label class="flex items-center gap-2 text-[15px]"><input type="radio" name="channel" value="email" ?checked=${channel === 'email'}> Email</label>
        <label class="flex items-center gap-2 text-[15px]"><input type="radio" name="channel" value="signal" ?checked=${channel === 'signal'}> Signal</label>
      </fieldset>
      ${input('channelHandle', 'Signal username or phone', value('channelHandle'), 'text', 'off', false, '@yourname or +1 415 555 0123', state.fieldErrors.channelHandle)}
      ${state.error ? html`<p class="rounded-md bg-surface-2 px-3.5 py-2.5 text-sm text-danger" role="alert">${state.error}</p>` : ''}
      <p class="text-center text-[13px] text-text-3">No drip emails. We’ll respond once, from a person.</p>
      <button type="submit" class=${buttonClass('primary', 'md', 'w-full')}>Send</button>
    </form>
  `;
}

function input(name: string, label: string, value: string, type: string, autocomplete: string, required: boolean, placeholder = '', error = '') {
  return html`
    <label class="grid gap-2 text-sm font-medium">
      ${label}${required ? '' : html` <span class="font-normal text-text-3">(optional)</span>`}
      <input name=${name} type=${type} value=${value} autocomplete=${autocomplete} placeholder=${placeholder} ?required=${required} class=${FIELD}>
      ${note(error)}
    </label>
  `;
}

function note(message: string | undefined) {
  return message ? html`<span class="font-normal text-danger">${message}</span>` : '';
}
