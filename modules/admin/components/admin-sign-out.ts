import { WebComponent, html } from '@webjsdev/core';
import { buttonClass } from '#lib/utils/ui.ts';
import { forgetSigner } from '#lib/utils/nostr/signer.ts';
import { forgetAccount } from '../utils/account.ts';

class AdminSignOut extends WebComponent({}) {
  private async signOut() {
    forgetSigner();
    forgetAccount();
    await fetch('/admin/api/session', { method: 'DELETE' }).catch(() => undefined);
    location.assign('/');
  }

  render() {
    return html`<button type="button" class=${buttonClass('outline', 'sm')} @click=${() => this.signOut()}>Sign out</button>`;
  }
}
AdminSignOut.register('admin-sign-out');
