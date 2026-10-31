import { WebComponent, html, signal } from '@webjsdev/core';
import { avatar } from '#lib/utils/avatar.ts';
import { shortNpub } from '#lib/utils/npub.ts';
import { NAV_CURRENT } from '#lib/utils/ui.ts';
import { whoAmI, type Me } from '../utils/account.ts';

const PROFILE = `${NAV_CURRENT} gap-[7px]`;
const PROFILE_NAME = 'hidden max-w-[187px] truncate md:inline';

/**
 * The signed-in key as its picture and name, linked to its profile, plus Admin for staff; a Sign in link when signed out.
 * The header is cached, so this asks after load. The header stays across soft navigations, so this
 * tracks the current page and puts the grey plate on the right link.
 */
class AccountLink extends WebComponent({ enabled: Boolean }) {
  private me = signal<Me | null>(null);
  private ready = signal(false);
  private path = signal('');
  private onNavigate = () => this.path.set(location.pathname);

  constructor() {
    super();
    this.enabled = false;
  }

  async connectedCallback() {
    super.connectedCallback();
    this.onNavigate();
    document.addEventListener('webjs:navigate', this.onNavigate);
    addEventListener('popstate', this.onNavigate);
    if (!this.enabled) return;
    this.me.set(await whoAmI());
    this.ready.set(true);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('webjs:navigate', this.onNavigate);
    removeEventListener('popstate', this.onNavigate);
  }

  render() {
    if (!this.enabled || !this.ready.get()) return html``;
    const me = this.me.get();
    const path = this.path.get();
    if (!me) {
      const here = path === '/sign-in';
      return html`<a href="/sign-in" class=${NAV_CURRENT} aria-current=${here ? 'page' : 'false'}>Sign in</a>`;
    }
    const admin = path === '/admin' || path.startsWith('/admin/');
    const profile = path === `/profile/${me.npub}`;
    const name = me.name || shortNpub(me.npub);
    return html`
      <span class="inline-flex items-center gap-0.5">
        ${me.role !== 'user' ? html`<a href="/admin" class="${NAV_CURRENT} hidden md:inline-flex" aria-current=${admin ? 'page' : 'false'}>Admin</a>` : ''}
        <a href=${`/profile/${me.npub}`} class=${PROFILE} title=${`${name}, your profile`} aria-label=${`${name}, your profile`} aria-current=${profile ? 'page' : 'false'}>
          ${avatar(name, me.picture, 24)}
          <span class=${PROFILE_NAME}>${name}</span>
        </a>
      </span>
    `;
  }
}
AccountLink.register('account-link');
