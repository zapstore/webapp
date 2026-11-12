import { WebComponent, html, signal } from '@webjsdev/core';
import { createRef, ref } from '@webjsdev/core/directives';
import { openSignIn } from '#modules/admin/components/sign-in-dialog.ts';
import { accountHint, forgetAccount } from '#modules/admin/utils/account.ts';
import { buttonClass } from '#lib/utils/ui.ts';
import { parseAnchor } from '#modules/apps/social-tags.ts';

const FIELD = 'block w-full resize-y rounded-control border border-line-strong bg-surface-1 px-3 py-2.5 text-body-sm leading-[1.55] text-text outline-none placeholder:text-text-3 focus:border-action-text';

/**
 * A comment box: a plain text field and Send. Signed out it is a line
 * that opens the sign-in dialog. `parent` (`<event id>:<pubkey>`) makes it a reply, which also gives it Cancel. A link to an
 * image pasted into the text shows as the image in the comment. The comment is signed by the key signed in
 * and sent to the relays from the browser, and it shows in the list at once. `posted` and `composer-cancel` bubble.
 */
class CommentBox extends WebComponent({ anchor: String, version: String, parent: String, placeholder: String, label: String, signin: Boolean, reply: Boolean }) {
  private ready = signal(false);
  private signedIn = signal(false);
  private filled = signal(false);
  private busy = signal(false);
  private error = signal('');
  private field = createRef<HTMLTextAreaElement>();

  constructor() {
    super();
    this.anchor = '';
    this.version = '';
    this.parent = '';
    this.placeholder = 'Write a comment…';
    this.label = 'Comment';
    this.signin = false;
    this.reply = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.signedIn.set(accountHint() !== '');
    this.ready.set(true);
    if (this.reply) requestAnimationFrame(() => this.field.value?.focus());
  }

  private async send(e?: Event) {
    e?.preventDefault();
    const el = this.field.value;
    const anchor = parseAnchor(this.anchor);
    if (!el || !anchor || this.busy.get() || !el.value.trim()) return;
    const [id = '', pubkey = ''] = this.parent.split(':');
    this.error.set('');
    this.busy.set(true);
    try {
      const { sendComment, SignInNeeded } = await import('../utils/compose.ts');
      try {
        await sendComment(anchor, el.value, id && pubkey ? { id, pubkey } : undefined, this.version);
      } catch (err) {
        if (err instanceof SignInNeeded) {
          forgetAccount();
          this.signedIn.set(false);
        }
        throw err;
      }
      el.value = '';
      this.filled.set(false);
      this.dispatchEvent(new CustomEvent('posted', { bubbles: true }));
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Could not send your comment.');
    } finally {
      this.busy.set(false);
    }
  }

  private onKey(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void this.send(e);
    if (e.key === 'Escape' && this.reply) this.dispatchEvent(new CustomEvent('composer-cancel', { bubbles: true }));
  }

  render() {
    // The signals make this draw again once the browser is known. Whether a key is signed in is read where it is kept,
    // so a box that Reply opens is right on its first draw.
    this.signedIn.get();
    if (!this.ready.get() || !parseAnchor(this.anchor)) return html``;
    if (accountHint() === '') {
      if (!this.signin) return html``;
      return html`
        <div class="flex items-center gap-3 rounded-md border border-line bg-surface-1 px-4 py-3">
          <p class="min-w-0 flex-1 text-body-sm text-text-2">Sign in with Nostr to comment.</p>
          <button type="button" class=${buttonClass('primary', 'sm')} @click=${() => openSignIn()}>Sign in</button>
        </div>`;
    }
    const busy = this.busy.get();
    const error = this.error.get();
    return html`
      <form class="grid gap-2" @submit=${(e: Event) => this.send(e)}>
        <label class="sr-only" for=${`box-${this.reply ? 'reply' : 'top'}`}>${this.reply ? 'Your reply' : 'Your comment'}</label>
        <textarea ${ref(this.field)} id=${`box-${this.reply ? 'reply' : 'top'}`} rows=${this.reply ? 2 : 3} maxlength="2000" placeholder=${this.placeholder} class=${FIELD}
          @input=${() => this.filled.set((this.field.value?.value ?? '').trim() !== '')} @keydown=${(e: KeyboardEvent) => this.onKey(e)}></textarea>
        <div class="flex items-center gap-2">
          <span class="ml-auto flex shrink-0 items-center gap-2">
            ${this.reply ? html`<button type="button" class=${buttonClass('tonal', 'sm')} @click=${() => this.dispatchEvent(new CustomEvent('composer-cancel', { bubbles: true }))}>Cancel</button>` : ''}
            <button type="submit" class=${buttonClass('primary', 'sm')} ?disabled=${busy || !this.filled.get()}>${busy ? 'Sending…' : this.label}</button>
          </span>
        </div>
        ${error ? html`<p role="alert" class="rounded-md bg-danger-tint px-3 py-2 text-caption leading-[1.5] text-danger">${error}</p>` : ''}
      </form>`;
  }
}
CommentBox.register('comment-box');
