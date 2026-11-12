import { html } from '@webjsdev/core';
import type { HelpPage } from '#modules/help/pages.ts';
import { view } from '#modules/help/pages.server.ts';
import { articleBody, docColumns, docHeader, docsPager } from '#modules/help/ui.ts';

/** One help page: the article with its outline, then the pages either side. */
export function helpArticle(page: HelpPage) {
  const { parts, outline } = view(page);
  const body = html`
    ${docHeader(page)}
    <div class="mt-10">${articleBody(parts)}</div>
  `;
  return html`${docColumns(body, outline)}${docsPager(page.slug)}`;
}
