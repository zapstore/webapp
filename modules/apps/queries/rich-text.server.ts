'use server';

import { renderToString } from '@webjsdev/core';
import { mentionNames } from '#modules/catalog/mentions.server.ts';
import { embedRefs, renderBody } from '#modules/apps/utils/comment-text.ts';
import { embedsOf } from '#modules/apps/queries/embeds.server.ts';

/**
 * Text a person wrote, as safe HTML: Markdown, links, `npub`s as names linking to their profiles, and our own
 * stacks and apps as cards. The text is escaped by the renderer. Names and cards are read once for all the texts.
 */
export async function richHtml(texts: string[]): Promise<string[]> {
  const names = await mentionNames(texts);
  const cards = await embedsOf(texts.flatMap((text) => embedRefs(text)));
  return Promise.all(texts.map((text) =>
    text.trim() ? renderToString(renderBody(text, (pubkey) => names[pubkey] ?? '', (ref) => cards[ref]), { ssr: true }) : ''));
}
