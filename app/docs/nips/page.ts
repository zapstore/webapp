import { notFound } from '@webjsdev/core';
import { article } from '#modules/help/articles.server.ts';
import { docArticle } from '#modules/help/ui.ts';

export async function generateMetadata() {
  const doc = await article('nips');
  return {
    title: doc ? `${doc.title} — Zapstore` : 'NIPs — Zapstore',
    description: doc?.description ?? '',
  };
}

export default async function NipsDoc() {
  const doc = await article('nips');
  if (!doc) notFound();
  return docArticle(doc.title, doc.lead, doc.html, doc.headings);
}
