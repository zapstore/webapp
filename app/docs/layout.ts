import { html } from '@webjsdev/core';
import type { LayoutProps } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';
import { docsNav, docsPager, docsPath } from '#modules/help/ui.ts';

export default function DocsLayout({ children, url }: LayoutProps) {
  const path = docsPath(url);
  return html`
    <main id="main" class="flex-1">
      <div class="${CONTAINER} grid gap-8 py-8 md:py-12 lg:grid-cols-[208px_minmax(0,1fr)] lg:items-start lg:gap-14">
        ${docsNav(path)}
        <div class="min-w-0">
          ${children}
          ${docsPager(path)}
        </div>
      </div>
    </main>
  `;
}
