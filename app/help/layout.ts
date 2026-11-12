import { html } from '@webjsdev/core';
import type { LayoutProps } from '@webjsdev/core';
import '#components/copy-button.ts';
import '#modules/help/components/nav-current.ts';
import '#modules/help/components/toc-spy.ts';
import { CONTAINER } from '#lib/utils/ui.ts';
import { docsNav, docsPath } from '#modules/help/ui.ts';

export default function HelpLayout({ children, url }: LayoutProps) {
  const path = docsPath(url);
  return html`
    <main id="main" class="flex-1">
      <div class="${CONTAINER} grid gap-8 pt-4 pb-8 md:pt-6 md:pb-12 lg:grid-cols-[248px_minmax(0,1fr)] lg:items-start lg:gap-14">
        ${docsNav(path)}
        <div class="min-w-0">${children}</div>
      </div>
    </main>
  `;
}
