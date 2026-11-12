import { WebComponent, html, signal } from '@webjsdev/core';
import { PUBLISH_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import { LINK } from '#lib/utils/ui.ts';
import { whoAmI } from '../utils/account.ts';

/**
 * On a key's own profile, above its apps, a line that says they can be opened and edited. The page is cached and public,
 * so this asks after load who is looking and renders nothing for anyone else.
 */
class OwnAppsNote extends WebComponent({ pubkey: String, count: Number }) {
  private own = signal(false);

  constructor() {
    super();
    this.pubkey = '';
    this.count = 0;
  }

  async connectedCallback() {
    super.connectedCallback();
    const me = await whoAmI();
    this.own.set(!!me && me.pubkey === this.pubkey);
  }

  render() {
    if (!this.own.get()) return html``;
    return html`
      <div class="mb-4 flex items-start gap-3 rounded-lg border border-line bg-surface-1 px-4 py-3.5 text-body-sm leading-[1.55] text-text-2" role="note">
        <span class="mt-0.5 text-text-3">${icon('pencil', 'size-4')}</span>
        ${this.count > 0
          ? html`<p>These are your apps. Open one to edit its listing or renew your proof of ownership. The buttons are at the top of its page, and only you see them.</p>`
          : html`<p>No apps are published with this key yet. <a href=${PUBLISH_URL} class=${LINK}>Publish your first app</a>, or open an unclaimed app and claim it with your signing certificate.</p>`}
      </div>`;
  }
}
OwnAppsNote.register('own-apps-note');
