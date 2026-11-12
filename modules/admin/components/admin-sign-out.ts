import { WebComponent, html } from '@webjsdev/core';
import { buttonClass } from '#lib/utils/ui.ts';
import { signOut } from '../utils/sign-in.ts';

class AdminSignOut extends WebComponent({}) {
  render() {
    return html`<button type="button" class=${buttonClass('outline', 'sm')} @click=${() => signOut()}>Sign out</button>`;
  }
}
AdminSignOut.register('admin-sign-out');
