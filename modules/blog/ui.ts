import { html, unsafeHTML } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';
import type { BlogCard, BlogPost } from '#modules/blog/posts.server.ts';

export function blogIndex(posts: BlogCard[]) {
  return html`
    <main id="main" class="flex-1">
      <section class="${CONTAINER} max-w-[760px] py-10 md:py-14">
        <h1 class="text-headline font-semibold">Blog</h1>
        <p class="mt-3 text-lg leading-[1.55] text-text-2">Updates and notes from Zapstore.</p>
        ${posts.length
          ? html`<ul class="mt-12 grid gap-12">${posts.map(card)}</ul>`
          : html`<p class="mt-12 text-text-2">No posts yet.</p>`}
      </section>
    </main>
  `;
}

function card(post: BlogCard) {
  return html`
    <li>
      <a href=${`/blog/${post.slug}`} class="group grid gap-4">
        ${post.image ? html`<img src=${post.image} alt="" class="aspect-[1.618/1] w-full rounded-lg object-cover">` : ''}
        <span>
          ${post.dateLabel ? html`<time class="text-sm text-text-3" datetime=${post.date}>${post.dateLabel}</time>` : ''}
          <h2 class="mt-2 text-xl font-semibold tracking-[-0.02em] transition-colors duration-140 group-hover:text-action-text">${post.title}</h2>
          ${post.summary ? html`<p class="mt-2 leading-[1.55] text-text-2">${post.summary}</p>` : ''}
        </span>
      </a>
    </li>
  `;
}

export function blogArticle(post: BlogPost) {
  return html`
    <article class="${CONTAINER} max-w-[760px] py-10 md:py-14">
      <a href="/blog" class="text-sm font-medium text-text-3 transition-colors duration-140 hover:text-text">Blog</a>
      <h1 class="mt-6 text-headline font-semibold">${post.title}</h1>
      ${post.dateLabel ? html`<time class="mt-3 block text-sm text-text-3" datetime=${post.date}>${post.dateLabel}</time>` : ''}
      ${post.image ? html`<img src=${post.image} alt="" class="mt-8 aspect-[1.618/1] w-full rounded-lg object-cover">` : ''}
      <div class="about mt-10 text-[17px] leading-[1.65] text-text-2 [&>*:first-child]:mt-0">${unsafeHTML(post.html)}</div>
    </article>
  `;
}
