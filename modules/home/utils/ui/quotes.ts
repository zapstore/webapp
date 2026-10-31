import { html } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';
import type { Voice } from '#modules/home/queries/voices.server.ts';

export function saying(posts: Voice[]) {
  if (!posts.length) return '';
  const columns = chunk(posts, 3);
  return html`
    <section class="overflow-hidden py-24 md:py-32" aria-labelledby="saying-heading">
      <div class="${CONTAINER}">
        <h2 id="saying-heading" class="lp-section-title">What people are <span class="mark">saying</span></h2>
        <p class="mt-4 max-w-[42ch] text-[21px] leading-[1.5] text-text-2">Unedited public posts from people who use and publish on Zapstore.</p>
      </div>
      <div class="mt-10 overflow-x-auto [scrollbar-width:none] md:overflow-hidden md:[mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)] [&::-webkit-scrollbar]:hidden">
        <div class="flex w-max gap-5 px-5 pb-2 md:animate-marquee md:px-0 md:[animation-duration:80s] md:hover:[animation-play-state:paused]">
          ${columns.map(column)}
          <div class="max-md:hidden md:contents" aria-hidden="true">${columns.map(column)}</div>
        </div>
      </div>
    </section>
  `;
}

function column(posts: Voice[]) {
  return html`<div class="flex w-[300px] shrink-0 flex-col gap-5">${posts.map(card)}</div>`;
}

function card(post: Voice) {
  const initial = post.name.slice(0, 1).toUpperCase();
  return html`
    <a href=${post.href} target="_blank" rel="noopener noreferrer" class="block rounded-lg border border-line bg-surface-2 p-4 transition-transform duration-140 hover:scale-[1.01] active:scale-[0.99]">
      <span class="mb-3 flex items-center gap-2.5">
        ${post.picture
          ? html`<img src=${post.picture} alt="" width="36" height="36" loading="lazy" decoding="async" class="size-9 shrink-0 rounded-full bg-surface-3 object-cover">`
          : html`<span class="grid size-9 shrink-0 place-items-center rounded-full bg-surface-3 text-body-sm font-semibold text-text-2" aria-hidden="true">${initial}</span>`}
        <b class="min-w-0 flex-1 truncate text-body-sm font-semibold">${post.name}</b>
        <time datetime=${post.date} class="shrink-0 text-label text-text-3">${post.when}</time>
      </span>
      <p class="text-[16px] leading-[1.5] whitespace-pre-wrap">${post.text}</p>
    </a>
  `;
}

/** At most `size` per column, spread so no column is left with a lone post. */
function chunk<T>(items: T[], size: number): T[][] {
  const count = Math.ceil(items.length / size);
  const columns: T[][] = [];
  for (let c = 0, i = 0; c < count; c++) {
    const take = Math.ceil((items.length - i) / (count - c));
    columns.push(items.slice(i, i + take));
    i += take;
  }
  return columns;
}
