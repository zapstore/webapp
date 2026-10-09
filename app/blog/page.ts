import { blogIndex } from '#modules/blog/ui.ts';
import { listPosts } from '../../modules/blog/posts.server.ts';

export const revalidate = 300;

export const metadata = {
  title: 'Blog — Zapstore',
  description: 'Updates and notes from Zapstore.',
};

export default function Blog() {
  return blogIndex(listPosts());
}
