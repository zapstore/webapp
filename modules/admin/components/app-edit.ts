import { WebComponent, html, signal } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { OVERLAY, OVERLAY_SCROLL, buttonClass, closeButton } from '#lib/utils/ui.ts';
import { SignInNeeded, sendToCatalog } from '#modules/apps/utils/compose.ts';
import { changed, editedListing, formOf, LIMITS, problem, type ListingForm } from '../utils/listing.ts';
import { readDev, type Dev } from '../utils/app-dev.ts';

const FIELD = 'block w-full rounded-control border border-line-strong bg-surface-1 px-3 text-body text-text outline-none placeholder:text-text-3 focus:border-action-text';

type Step = 'form' | 'working' | 'done';

/**
 * The developer's Edit listing button and its dialog, on the app's own page. It shows only to the key that holds the app's signing
 * certificate by an active proof (owner or delegate), once the page has asked the server. The dialog edits the listing's text fields; the
 * signed-in key signs a new kind 32267 that keeps every other tag, and the browser sends it to the catalog relay.
 */
class AppEdit extends WebComponent({ ident: String, name: String }) {
  private dev = signal<Dev | null>(null);
  private form = signal<ListingForm | null>(null);
  private step = signal<Step>('form');
  private error = signal('');

  constructor() {
    super();
    this.ident = '';
    this.name = '';
  }

  async connectedCallback() {
    super.connectedCallback();
    if (!this.ident) return;
    const { data } = await readDev(this.ident);
    this.dev.set(data?.edit ? data : null);
    if (data?.edit) this.form.set(formOf(data.edit.tags, data.edit.content));
  }

  private dialogId() {
    return `edit-${this.ident.replace(/[^A-Za-z0-9_-]/g, '-')}`;
  }

  private onToggle = (e: Event) => {
    if ((e as Event & { newState?: string }).newState !== 'closed') return;
    this.error.set('');
    if (this.step.get() === 'done') location.reload();
    this.step.set('form');
  };

  private set(key: keyof ListingForm, value: string) {
    const cur = this.form.get();
    if (cur) this.form.set({ ...cur, [key]: value });
  }

  private async send(e: Event) {
    e.preventDefault();
    const edit = this.dev.get()?.edit;
    const form = this.form.get();
    if (!edit || !form || this.step.get() !== 'form') return;
    const bad = problem(form);
    if (bad) return this.error.set(bad);
    if (!changed(edit.tags, edit.content, form)) return this.error.set('Nothing changed.');
    this.error.set('');
    this.step.set('working');
    try {
      const next = editedListing(edit.tags, form);
      await sendToCatalog({ kind: 32267, created_at: Math.floor(Date.now() / 1000), tags: next.tags, content: next.content });
      this.step.set('done');
    } catch (err) {
      this.step.set('form');
      this.error.set(err instanceof SignInNeeded ? err.message : err instanceof Error ? err.message : 'The edit did not go through.');
    }
  }

  private input(label: string, key: keyof ListingForm, attrs: { max?: number; placeholder?: string; type?: string; hint?: string } = {}) {
    const form = this.form.get()!;
    return html`
      <label class="grid gap-1.5 text-body-sm font-medium text-text-2">${label}
        <input type=${attrs.type ?? 'text'} maxlength=${attrs.max ?? 300} placeholder=${attrs.placeholder ?? ''} class="${FIELD} h-11" .value=${form[key]}
          @input=${(e: Event) => this.set(key, (e.target as HTMLInputElement).value)}>
        ${attrs.hint ? html`<span class="text-caption font-normal text-text-3">${attrs.hint}</span>` : ''}
      </label>`;
  }

  private body() {
    const form = this.form.get()!;
    const step = this.step.get();
    const error = this.error.get();
    if (step === 'done') {
      return html`
        <div class="mt-6 grid justify-items-center gap-3 py-4 text-center">
          <span class="grid size-14 place-items-center rounded-full bg-success-tint text-success">${icon('check', 'size-7')}</span>
          <p class="text-title-4">Listing updated</p>
          <p class="text-body-sm text-text-2">The relay took it. Apps in the store show it within minutes.</p>
          <button type="button" class=${buttonClass('tonal', 'md', 'mt-2')} popovertarget=${this.dialogId()} popovertargetaction="hide">Close</button>
        </div>`;
    }
    return html`
      <form class="mt-5 grid gap-4" @submit=${(e: Event) => this.send(e)}>
        ${this.input('Name', 'name', { max: LIMITS.name })}
        ${this.input('Summary', 'summary', { max: LIMITS.summary, hint: 'One line, no formatting.' })}
        <label class="grid gap-1.5 text-body-sm font-medium text-text-2">Description
          <textarea rows="8" maxlength=${LIMITS.description} class="${FIELD} py-2.5 leading-[1.5]" .value=${form.description}
            @input=${(e: Event) => this.set('description', (e.target as HTMLTextAreaElement).value)}></textarea>
          <span class="text-caption font-normal text-text-3">Markdown is fine.</span>
        </label>
        <div class="grid gap-4 sm:grid-cols-2">
          ${this.input('Website', 'url', { type: 'url', placeholder: 'https://' })}
          ${this.input('Source code', 'repository', { type: 'url', placeholder: 'https://' })}
          ${this.input('License', 'license', { max: 60, placeholder: 'MIT', hint: 'An SPDX identifier.' })}
          ${this.input('Topics', 'tags', { max: 200, placeholder: 'wallet, bitcoin', hint: 'Separated by commas.' })}
        </div>
        <p class="text-caption leading-[1.5] text-text-3">Icon, screenshots and platforms stay as they are. They come from your releases.</p>
        <button type="submit" class=${buttonClass('primary', 'lg', 'w-full')} ?disabled=${step === 'working'}>${step === 'working' ? 'Publishing…' : 'Publish changes'}</button>
        ${error ? html`<p role="alert" class="rounded-md bg-danger-tint px-3 py-2 text-caption leading-[1.5] text-danger">${error}</p>` : ''}
      </form>`;
  }

  render() {
    if (!this.dev.get() || !this.form.get()) return html``;
    const id = this.dialogId();
    return html`
      <button type="button" popovertarget=${id} class=${buttonClass('tonal', 'sm')}>${icon('pencil', 'size-4')}Edit listing</button>
      <div id=${id} popover aria-labelledby=${`${id}-heading`} @toggle=${this.onToggle} class="w-[min(100%_-_24px,620px)] ${OVERLAY}">
        ${closeButton(id, 'absolute top-3 right-3')}
        <div class="p-5 md:p-6 ${OVERLAY_SCROLL}">
          <h2 id=${`${id}-heading`} class="pr-10 text-title-3">Edit ${this.name || 'listing'}</h2>
          <p class="mt-1 text-body-sm text-text-2">You hold this app’s signing key, so you can change how it is listed. Your Nostr key signs the change.</p>
          ${this.body()}
        </div>
      </div>`;
  }
}
AppEdit.register('app-edit');
