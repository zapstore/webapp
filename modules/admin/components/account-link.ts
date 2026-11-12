import { WebComponent, html, signal, type TemplateResult } from '@webjsdev/core';
import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { shortNpub } from '#lib/utils/npub.ts';
import { buttonClass } from '#lib/utils/ui.ts';
import type { ActivityItem } from '#modules/apps/types.ts';
import { idle } from '#modules/apps/utils/lazy.ts';
import { whoAmI, type Me } from '../utils/account.ts';
import { onSeen, readSeen } from '../utils/inbox-seen.ts';
import { signOut } from '../utils/sign-in.ts';
import { openSignIn } from './sign-in-dialog.ts';

type Menu = '' | 'user';

const NAME = 'inline-flex h-9 cursor-pointer items-center gap-[7px] rounded-full pr-1.5 text-text-2 transition-colors duration-140 hover:bg-surface-2 hover:text-text aria-expanded:bg-surface-2 aria-expanded:text-text pl-1.5 md:pl-3';
const PANEL = 'absolute right-0 top-[calc(100%+8px)] z-50 rounded-xl border border-line-strong bg-surface-1 shadow-float';
const ITEM = 'flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-body-sm text-text transition-colors duration-140 hover:bg-surface-2';

/**
 * The header's account area, as on the old site. Signed out it is a blue Sign in button that opens the sign-in dialog.
 * Signed in it is the key's name in bold with its picture to the right, which opens a menu with My profile, Staff (for staff keys) and Sign out. A dot on
 * the picture, and on My profile in the menu, says something new came in; it is read in the Activity on the profile. The
 * header is cached, so this asks after load, and reads the inbox from the relays only once the browser is idle.
 */
class AccountLink extends WebComponent({ enabled: Boolean }) {
  private me = signal<Me | null>(null);
  private ready = signal(false);
  private menu = signal<Menu>('');
  private items = signal<ActivityItem[]>([]);
  private seen = signal(0);
  private inbox: { stop(): void } | null = null;
  private stopSeen: (() => void) | undefined;
  private gone = false;

  constructor() {
    super();
    this.enabled = false;
  }

  private close = () => this.menu.set('');
  private onPointer = (e: Event) => {
    if (this.menu.get() && !this.contains(e.target as Node)) this.close();
  };
  private onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.close();
  };

  async connectedCallback() {
    super.connectedCallback();
    this.gone = false;
    document.addEventListener('webjs:navigate', this.close);
    addEventListener('popstate', this.close);
    document.addEventListener('pointerdown', this.onPointer);
    document.addEventListener('keydown', this.onKey);
    this.stopSeen = onSeen((newest) => this.seen.set(newest));
    if (!this.enabled) return;
    const me = await whoAmI();
    this.me.set(me);
    this.ready.set(true);
    if (me) void this.openInbox(me);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.gone = true;
    this.inbox?.stop();
    this.stopSeen?.();
    document.removeEventListener('webjs:navigate', this.close);
    removeEventListener('popstate', this.close);
    document.removeEventListener('pointerdown', this.onPointer);
    document.removeEventListener('keydown', this.onKey);
  }

  /** Reads what others sent to this key once the browser is idle, so the first paint never waits for relays. */
  private async openInbox(me: Me) {
    this.seen.set(readSeen(me.pubkey));
    await idle();
    if (this.gone) return;
    try {
      const feed = await import('#modules/apps/utils/activity-feed.ts');
      if (this.gone) return;
      this.inbox = feed.openInbox({ relay: CATALOG_RELAY_URL, me: me.pubkey }, feed.shownFromSite, (items) => this.items.set(items));
    } catch {
      // Without the relays the inbox stays empty.
    }
  }

  private toggle() {
    this.menu.set(this.menu.get() === 'user' ? '' : 'user');
  }

  private userPanel(me: Me, unread: boolean): TemplateResult {
    return html`
      <div role="menu" aria-label="Account" class="${PANEL} w-64 p-1.5">
        <a role="menuitem" href=${unread ? `/profile/${me.npub}#activity` : `/profile/${me.npub}`} class=${ITEM}>${icon('user', 'size-4 text-text-2')}My profile${unread ? html`<span class="size-2 rounded-full bg-action" aria-label="Something new"></span>` : ''}</a>
        ${me.role !== 'user' ? html`<a role="menuitem" href="/dashboard/stats" class=${ITEM}>${icon('grid', 'size-4 text-text-2')}Staff</a>` : ''}
        <div class="my-1 h-px bg-line"></div>
        <button type="button" role="menuitem" class=${ITEM} @click=${() => signOut()}>${icon('log-out', 'size-4 text-text-2')}Sign out</button>
      </div>`;
  }

  render() {
    if (!this.enabled || !this.ready.get()) return html``;
    const me = this.me.get();
    if (!me) {
      return html`
        <button type="button" class="${buttonClass('primary', 'sm')} text-body!" @click=${() => openSignIn()}>Sign in</button>
        <sign-in-dialog></sign-in-dialog>`;
    }
    const menu = this.menu.get();
    const name = me.name || shortNpub(me.npub);
    const unread = this.items.get().some((item) => item.createdAt > this.seen.get());
    return html`
      <span class="relative inline-flex">
        <button type="button" class=${NAME} title=${name} aria-label=${unread ? `${name}, account menu, something new in your inbox` : `${name}, account menu`} aria-haspopup="menu" aria-expanded=${menu === 'user' ? 'true' : 'false'} @click=${() => this.toggle()}>
          <span class="hidden max-w-[160px] truncate text-body font-bold md:inline">${name}</span>
          <span class="relative inline-flex">
            ${avatar(name, me.picture, 26)}
            ${unread ? html`<span class="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-action ring-2 ring-canvas"></span>` : ''}
          </span>
        </button>
        ${menu === 'user' ? this.userPanel(me, unread) : ''}
      </span>
    `;
  }
}
AccountLink.register('account-link');
