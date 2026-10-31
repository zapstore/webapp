import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';
import '#modules/admin/components/app-extras.ts';

/** Not in the catalog. The relay may still have it; staff and its publisher see that here. */
export default function AppNotFound({ params }: PageProps<'/apps/[id]'>) {
  let ident = params.id;
  try {
    ident = decodeURIComponent(ident);
  } catch {
    // Keep the raw segment; the island rejects ids that are not app ids.
  }
  const valid = /^[A-Za-z0-9._-]{1,255}$/.test(ident);
  return html`
    <main id="main" class="flex-1">
      <div data-public-not-found class="${CONTAINER} pt-16 pb-24">
        <h1 class="text-title-1">That app is not in the catalog.</h1>
        <p class="mt-3 text-body text-text-2">It may have been removed, or the link is wrong.</p>
        <a href="/apps" class="mt-6 inline-block font-medium text-action-text hover:text-text">Browse apps</a>
      </div>
      ${valid ? html`<app-extras ident=${ident} missing></app-extras>` : ''}
    </main>
  `;
}
