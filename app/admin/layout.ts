import { html, notFound } from '@webjsdev/core';
import type { LayoutProps, Metadata } from '@webjsdev/core';
import { CONTAINER, NAV_CURRENT } from '#lib/utils/ui.ts';
import { adminEnabled, isStaff } from '#modules/admin/keys.server.ts';
import { currentSession } from '#modules/admin/session.server.ts';

export const metadata: Metadata = { title: { template: '%s · Zapstore admin', default: 'Zapstore admin' }, robots: { index: false, follow: false } };

const SECTIONS: [string, string][] = [
  ['Stats', '/admin/stats'],
  ['Bundles', '/admin/bundles'],
  ['Enrich', '/admin/enrich'],
  ['Indexer', '/admin/indexer'],
  ['Moderation', '/admin/moderation'],
];

export default function AdminLayout({ children, url }: LayoutProps) {
  if (!adminEnabled()) throw notFound();
  const session = currentSession();
  if (!session || !isStaff(session.role)) return children;
  const path = new URL(url, 'http://x').pathname;
  return html`
    <div class="border-b border-line bg-surface-1/60">
      <div class="${CONTAINER} py-2">
        <nav class="-mx-1 flex min-w-0 gap-0.5 overflow-x-auto px-1" aria-label="Admin">
          ${SECTIONS.map(([label, href]) => {
            const on = path === href || path.startsWith(`${href}/`);
            return html`<a href=${href} class=${NAV_CURRENT} aria-current=${on ? 'page' : 'false'}>${label}</a>`;
          })}
        </nav>
      </div>
    </div>
    ${children}
  `;
}
