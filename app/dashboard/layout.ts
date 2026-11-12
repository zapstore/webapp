import { html, notFound } from '@webjsdev/core';
import type { LayoutProps, Metadata } from '@webjsdev/core';
import { CONTAINER, NAV_CURRENT } from '#lib/utils/ui.ts';
import { isStaff, signInEnabled } from '#modules/admin/keys.server.ts';
import { currentSession } from '#modules/admin/session.server.ts';

export const metadata: Metadata = { title: { template: '%s · Zapstore', default: 'Staff · Zapstore' }, robots: { index: false, follow: false } };

/** The relay's screens, for staff. A key's own apps and activity are on its profile. */
const STAFF: [string, string][] = [
  ['Stats', '/dashboard/stats'],
  ['Bundles', '/dashboard/bundles'],
  ['Enrich', '/dashboard/enrich'],
  ['Indexer', '/dashboard/indexer'],
  ['Moderation', '/dashboard/moderation'],
];

/** The staff screens under `/dashboard`. A key that is not staff sees no navigation. */
export default function DashboardLayout({ children, url }: LayoutProps) {
  if (!signInEnabled()) throw notFound();
  const session = currentSession();
  if (!session) return children;
  const path = new URL(url, 'http://x').pathname;
  const sections: [string, string][] = isStaff(session.role) ? STAFF : [];
  if (sections.length === 0) return children;
  return html`
    <div class="border-b border-line bg-surface-1/60">
      <div class="${CONTAINER} py-2">
        <nav class="-mx-1 flex min-w-0 gap-0.5 overflow-x-auto px-1" aria-label="Staff">
          ${sections.map(([label, href]) => {
            const on = path === href || path.startsWith(`${href}/`);
            return html`<a href=${href} class=${NAV_CURRENT} aria-current=${on ? 'page' : 'false'}>${label}</a>`;
          })}
        </nav>
      </div>
    </div>
    ${children}
  `;
}
