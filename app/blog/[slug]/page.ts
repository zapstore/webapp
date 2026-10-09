import { notFound } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { blogArticle } from '#modules/blog/ui.ts';
import { blogPost } from '../../../modules/blog/posts.server.ts';

export const revalidate = 300;

export function generateMetadata({ params }: PageProps<'/blog/[slug]'>) {
  const post = blogPost(params.slug);
  return {
    title: post ? `${post.title} — Zapstore` : 'Blog — Zapstore',
    description: post?.summary ?? 'Updates and notes from Zapstore.',
  };
}

export default function BlogPostPage({ params }: PageProps<'/blog/[slug]'>) {
  const post = blogPost(params.slug);
  if (!post) notFound();
  return blogArticle(post);
}
