import { helpArticle } from '#modules/help/article.ts';
import { HOME_SLUG, pageBySlug } from '#modules/help/pages.ts';

const page = pageBySlug(HOME_SLUG)!;

export const metadata = {
  title: 'Help — Zapstore',
  description: page.description,
};

/** The help landing is the first page, Getting started. */
export default function HelpIndex() {
  return helpArticle(page);
}
