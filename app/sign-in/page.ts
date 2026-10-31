import { html, notFound } from '@webjsdev/core';
import { brandMark } from '#lib/utils/ui.ts';
import '#modules/admin/components/admin-sign-in.ts';
import { signInEnabled } from '#modules/admin/keys.server.ts';

export const metadata = { title: 'Sign in — Zapstore', robots: { index: false, follow: false } };

export default function SignIn() {
  if (!signInEnabled()) throw notFound();
  return html`
    <main id="main" class="grid flex-1 place-items-center px-5 py-16">
      <div class="w-full max-w-[420px] rounded-xl border border-line bg-surface-1 p-7 md:p-9">
        <div class="mb-6 grid size-11 place-items-center rounded-md bg-brand">${brandMark(20)}</div>
        <h1 class="mb-7 text-title-1">Sign in</h1>
        <admin-sign-in></admin-sign-in>
      </div>
    </main>
  `;
}
