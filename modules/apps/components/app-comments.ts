import { WebComponent, html, signal } from '@webjsdev/core';
import { openSignIn } from '#modules/admin/components/sign-in-dialog.ts';
import { accountHint } from '#modules/admin/utils/account.ts';
import '#modules/apps/components/comment-box.ts';
import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { versionPill } from '#lib/utils/ui.ts';
import type { AppComment, SocialState } from '#modules/apps/types.ts';
import { ago } from '#lib/utils/time.ts';
import { satsLabel } from '#modules/apps/utils/format.ts';
import { idle, nearScreen } from '#modules/apps/utils/lazy.ts';

const NOTE = 'mt-4 flex items-center gap-3 rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2';
/** Start reading when the section is this far below the screen. */
const NEAR = '1000px';

/**
 * Comments for an app, as Android lists them: cards, with the zaps that came with a note among them. A zap with no
 * note is counted in the zap row, not listed.
 * The page around it is cached and public, so the browser opens the relay REQs after load.
 *
 * Nothing here is on the first paint's path. The relay code (`utils/social.ts` and the applesauce
 * bundle under it) is imported when the browser is idle, and the REQs open once the section is near
 * the screen. Until `settled` an empty feed means "not heard yet", after it "nothing there". The REQs
 * stay open, so new comments and zaps appear on their own.
 */
class AppComments extends WebComponent({ ident: String, coordinates: String, lists: String, recipients: String, relay: String, anchor: String, version: String, signin: Boolean }) {
  private state = signal<SocialState | null>(null);
  private replying = signal('');
  private signedIn = signal(false);
  private stop: (() => void) | undefined;
  private near: { stop(): void } | undefined;
  private gone = false;

  constructor() {
    super();
    this.ident = '';
    this.coordinates = '';
    this.lists = '';
    this.recipients = '';
    this.relay = '';
    this.anchor = '';
    this.version = '';
    this.signin = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.gone = false;
    this.signedIn.set(accountHint() !== '');
    const coordinates = this.coordinates.split(',').filter(Boolean);
    if (!coordinates.length) return;
    const source = {
      relay: this.relay || CATALOG_RELAY_URL,
      ident: this.ident,
      coordinates,
      lists: this.lists.split(',').filter(Boolean),
      recipients: this.recipients.split(',').filter(Boolean),
    };
    // What the page already holds shows once the code is in. The relays are asked when the section is near.
    const near = nearScreen(this, NEAR);
    this.near = near;
    idle().then(() => import('../utils/social.ts')).then((social) => {
      if (!this.gone) this.stop = social.openSocial(source, (state) => this.state.set(state), near.ready);
    }, () => {
      if (!this.gone) this.state.set({ feed: [], comments: 0, zaps: 0, sats: 0, settled: true, unreachable: true });
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.gone = true;
    this.near?.stop();
    this.stop?.();
    this.stop = undefined;
  }

  /** What a card needs to offer Reply: who may, and which comment has its box open. */
  private context(): Thread {
    const can = this.anchor !== '' && this.signin;
    return {
      can,
      anchor: this.anchor,
      replying: this.replying.get(),
      reply: (id) => {
        if (!this.signedIn.get()) openSignIn();
        else this.replying.set(this.replying.get() === id ? '' : id);
      },
      close: () => this.replying.set(''),
    };
  }

  render() {
    const s = this.state.get();
    const count = s ? shown(s.feed).reduce((sum, c) => sum + 1 + countReplies(c), 0) : 0;
    return html`
      <div aria-busy=${s?.settled ? 'false' : 'true'}>
        <div class="flex items-center gap-2">
          <h2 id="activity-heading" class="text-title-2">Comments</h2>
          ${count > 0 ? html`<span class="inline-grid h-5 min-w-5 place-items-center rounded-full bg-surface-3 px-1.5 text-label text-text-2 tabular-nums" aria-label=${`${count} ${count === 1 ? 'comment' : 'comments'}`}>${count}</span>` : ''}
        </div>
        ${this.anchor && this.signin ? html`<div class="mt-4"><comment-box anchor=${this.anchor} version=${this.version} ?signin=${this.signin}></comment-box></div>` : ''}
        ${feed(s, this.context())}
      </div>
    `;
  }
}
AppComments.register('app-comments');

/** What the cards need beyond the comment itself. */
interface Thread {
  /** True when the visitor can sign in to reply, so Reply is offered. */
  can: boolean;
  anchor: string;
  /** The id of the comment whose reply box is open, or ''. */
  replying: string;
  reply(id: string): void;
  close(): void;
}

/** The comments and the zaps that came with a note, as on Android. A zap with no note is in the zap row's total and its faces, not here. */
function shown(entries: AppComment[]): AppComment[] {
  return entries.filter((entry) => entry.sats === 0 || entry.text !== '');
}

/** Every reply under a comment, however deep. */
function countReplies(c: AppComment): number {
  return c.replies.reduce((sum, reply) => sum + 1 + countReplies(reply), 0);
}

/** Comments and zaps with a note, newest first, with what the relays have not said yet. */
function feed(s: SocialState | null, thread: Thread) {
  const comments = shown(s?.feed ?? []);
  if (comments.length) {
    return html`
      <ul class="mt-4 grid gap-1.5">${comments.map((entry, i) => item(entry, 0, `c${i}`, thread))}</ul>
      ${s?.unreachable ? html`<p class="mt-3 text-caption text-text-3" role="status">Saved on this device. Couldn’t reach the relays.</p>` : ''}
    `;
  }
  if (!s?.settled) return html`<p class=${NOTE} role="status">${icon('chat', 'size-5 text-text-3')}Loading comments…</p>`;
  if (s.unreachable) return html`<p class=${NOTE} role="status">${icon('chat', 'size-5 text-text-3')}Couldn’t reach the relays. Try again in a moment.</p>`;
  return html`<p class=${NOTE}>${icon('chat', 'size-5 text-text-3')}No comments yet.</p>`;
}

/** The line and tint of a reply, by depth: the hues Android uses. */
const THREAD = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899'];

/** A person's picture, linked to their page here, and a name that does the same. */
function face(c: AppComment, px: number) {
  const picture = avatar(c.author, c.avatar, px);
  return c.npub ? html`<a href=${`/profile/${c.npub}`} class="shrink-0 self-start" aria-label=${c.author}>${picture}</a>` : html`<span class="shrink-0 self-start">${picture}</span>`;
}

function name(c: AppComment) {
  return c.npub
    ? html`<a href=${`/profile/${c.npub}`} class="min-w-0 truncate font-semibold hover:underline">${c.author}</a>`
    : html`<b class="min-w-0 truncate font-semibold">${c.author}</b>`;
}

/**
 * A comment as Android draws it: a card with the avatar, the name, "on" and the version it was written on (a top-level
 * comment only), the time at the right, and the text. A zap with a note is the same card with the amount beside the
 * name. A reply sits one step in per depth, on a tinted card with a colored line, and a comment with replies offers
 * to fold them: "Hide replies" while they show, "Show N replies" once folded. The fold is a checkbox, so it needs no script.
 */
function item(c: AppComment, depth: number, path: string, thread: Thread): ReturnType<typeof html> {
  const reply = depth > 0;
  const color = THREAD[(depth - 1 + THREAD.length) % THREAD.length] ?? THREAD[0];
  const replies = c.replies.length;
  const fold = `fold-${path}`;
  const n = countReplies(c);
  const canReply = thread.can && c.sats === 0 && c.id !== '';
  const open = canReply && thread.replying === c.id;
  return html`
    <li class="group/thread" style=${reply ? `--t:${color}` : ''}>
      ${replies ? html`<input type="checkbox" id=${fold} class="sr-only" aria-label="Fold replies">` : ''}
      <article class="flex gap-2 rounded-md p-3 ${reply ? 'bg-[color-mix(in_srgb,var(--t)_8%,transparent)] pl-[15px] shadow-[inset_3px_0_0_var(--t)]' : 'border border-line bg-surface-1'}">
        ${face(c, reply ? 28 : 32)}
        <div class="grid min-w-0 flex-1 gap-1.5">
          <div class="flex items-center gap-2 text-body-sm">
            <span class="flex min-w-0 flex-1 items-center gap-1.5">
              ${name(c)}
              ${c.sats > 0 ? html`<span class="inline-flex shrink-0 items-center gap-1 font-semibold text-warning tabular-nums">${icon('zap', 'size-3.5')}${satsLabel(c.sats)}</span>` : ''}
              ${!reply && c.version ? html`<span class="shrink-0 text-caption text-text-3">on</span>${versionPill(c.version)}` : ''}
            </span>
            <time datetime=${new Date(c.date * 1000).toISOString()} class="shrink-0 text-caption text-text-3">${ago(c.date)}</time>
          </div>
          ${c.text ? html`<div class="min-w-0 text-body-sm leading-[1.55] text-text-2 [overflow-wrap:anywhere]">${c.body}</div>` : ''}
          ${replies || canReply ? html`
            <div class="flex items-center justify-end gap-3">
              ${canReply ? html`<button type="button" class="inline-flex cursor-pointer items-center gap-1 text-caption font-semibold text-text-2 hover:text-text" aria-expanded=${open ? 'true' : 'false'} @click=${() => thread.reply(c.id)}>${icon('reply', 'size-3.5')}Reply</button>` : ''}
              ${replies ? html`
                <label for=${fold} class="cursor-pointer text-caption font-semibold text-action-text hover:underline group-has-[>input:checked]/thread:hidden">Hide replies</label>
                <label for=${fold} class="hidden cursor-pointer text-caption font-semibold text-action-text hover:underline group-has-[>input:checked]/thread:inline">Show ${n} ${n === 1 ? 'reply' : 'replies'}</label>` : ''}
            </div>
          ` : ''}
        </div>
      </article>
      ${open ? html`<div class="mt-1.5 ${depth < 4 ? 'pl-3' : ''}" @posted=${() => thread.close()} @composer-cancel=${() => thread.close()}><comment-box reply anchor=${thread.anchor} parent=${`${c.id}:${c.pubkey}`} placeholder="Write a reply…" label="Reply" signin></comment-box></div>` : ''}
      ${replies ? html`<ul class="mt-1.5 grid gap-1.5 ${depth < 4 ? 'pl-3' : ''} group-has-[>input:checked]/thread:hidden">${c.replies.map((r, i) => item(r, depth + 1, `${path}-${i}`, thread))}</ul>` : ''}
    </li>
  `;
}
