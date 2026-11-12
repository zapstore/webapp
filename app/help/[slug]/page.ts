import { notFound, redirect } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { helpArticle } from '#modules/help/article.ts';
import { HOME_SLUG, pageBySlug } from '#modules/help/pages.ts';

/** Pages that are gone or renamed. Old links go to where their content went. */
const MOVED: Record<string, string> = {
  [HOME_SLUG]: '/help', faq: '/help', 'developer-faq': '/help/publish', nips: '/help/protocols', trust: '/help/security',
};

export function generateMetadata({ params }: PageProps<'/help/[slug]'>) {
  const page = pageBySlug(params.slug);
  return {
    title: page ? `${page.title} — Zapstore help` : 'Help — Zapstore',
    description: page?.description ?? '',
  };
}

export default function HelpPage({ params }: PageProps<'/help/[slug]'>) {
  const moved = MOVED[params.slug];
  if (moved) throw redirect(moved, 308);
  const page = pageBySlug(params.slug);
  if (!page) notFound();
  return helpArticle(page);
}
