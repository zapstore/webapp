import { WebComponent, html, signal } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';
import type { PublisherDetail } from '../types.ts';
import { relayRead, whoAmI } from '../utils/account.ts';
import { profileRelayView, type Powers } from '../utils/views.ts';
import { relayFrame } from './relay-frame.ts';
import './admin-action.ts';
import './admin-sign-out.ts';

interface ProfileReply extends Powers {
  detail: PublisherDetail;
}

/** The relay's record of a key, for staff and for the key itself, plus sign-out on your own profile. */
class ProfileExtras extends WebComponent({ pubkey: String }) {
  private data = signal<ProfileReply | null>(null);
  private own = signal(false);
  private error = signal('');

  constructor() {
    super();
    this.pubkey = '';
  }

  async connectedCallback() {
    super.connectedCallback();
    if (!/^[0-9a-f]{64}$/.test(this.pubkey)) return;
    const me = await whoAmI();
    if (!me) return;
    this.own.set(me.pubkey === this.pubkey);
    const { data, error } = await relayRead<ProfileReply>(`/admin/api/profile/${this.pubkey}`);
    this.data.set(data);
    this.error.set(error);
  }

  render() {
    const d = this.data.get();
    const signOut = this.own.get() ? html`<div class="mb-6 flex items-center gap-3 rounded-md bg-surface-1 px-4 py-3 text-body-sm text-text-2"><span class="flex-1">You are signed in with this key.</span><admin-sign-out></admin-sign-out></div>` : '';
    if (!d) return this.error.get() || signOut ? html`<div class="${CONTAINER} pb-10">${signOut}${this.error.get() ? html`<p class="text-body-sm text-text-2">${this.error.get()}</p>` : ''}</div>` : html``;
    return relayFrame(d, 'You', html`${signOut}${profileRelayView(d.detail)}`);
  }
}
ProfileExtras.register('profile-extras');
