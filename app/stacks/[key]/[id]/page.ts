import { html, notFound, unsafeHTML } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { pubkeyFrom } from '#lib/utils/npub.ts';
import { CONTAINER, appRow } from '#lib/utils/ui.ts';
import { richHtml } from '../../../../modules/apps/queries/rich-text.server.ts';
import { stackPage } from '../../../../modules/apps/queries/stacks.server.ts';
import { CATALOG_CACHE_CONTROL } from '#modules/catalog/cache.ts';
import { stackTile } from '#modules/apps/utils/ui/browse.ts';

function identOf(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

async function load(params: { key: string; id: string }) {
  const pubkey = pubkeyFrom(params.key);
  return pubkey ? stackPage(pubkey, identOf(params.id)) : null;
}

export async function generateMetadata({ params }: PageProps<'/stacks/[key]/[id]'>) {
  const page = await load(params);
  return {
    title: page ? `${page.stack.name} — a stack on Zapstore` : 'Stack — Zapstore',
    description: page?.stack.description || (page?.stack.private ? `A private stack by ${page.stack.curator.name}. Its apps are encrypted.` : page ? `${page.apps.length} apps curated by ${page.stack.curator.name}.` : 'A stack of apps.'),
    cacheControl: CATALOG_CACHE_CONTROL,
  };
}

export default async function StackRoute({ params }: PageProps<'/stacks/[key]/[id]'>) {
  const page = await load(params);
  if (!page) notFound();
  const { stack, apps } = page;
  const [description] = await richHtml([stack.description]);
  return html`
    <main id="main" class="flex-1">
      <section class="${CONTAINER} pt-4 pb-20 md:pt-6">
        <div class="flex items-start gap-5">
          ${stackTile(stack.apps, 88)}
          <div class="min-w-0">
            <h1 class="text-title-1 break-words">${stack.name}</h1>
            ${stack.private ? html`<p class="mt-1.5 inline-flex items-center gap-1.5 text-body-lg text-text-2">${icon('lock', 'size-4')}Private stack</p>` : ''}
            ${description ? html`<div class="mt-1.5 max-w-[60ch] text-body-lg leading-[1.5] text-text-2 [overflow-wrap:anywhere]">${unsafeHTML(description)}</div>` : ''}
            <a href=${`/profile/${stack.curator.npub}`} class="group mt-3 flex w-fit items-center gap-2 text-body-sm text-text-2">
              <span>curated by</span>
              ${avatar(stack.curator.name, stack.curator.picture, 22)}
              <b class="font-semibold text-text group-hover:underline">${stack.curator.name}</b>
            </a>
          </div>
        </div>
        ${stack.private
          ? html`<p class="mt-8 flex items-start gap-3 rounded-md bg-surface-1 px-4 py-3.5 text-body-sm text-text-2">${icon('lock', 'size-5 shrink-0 text-text-3')}<span>The apps in this stack are encrypted. Only ${stack.curator.name} can read them, in the Zapstore app.</span></p>`
          : html`<ul class="mt-8 grid gap-x-8 border-t border-line pt-3 sm:grid-cols-2 lg:grid-cols-3">${apps.map((app) => appRow(app))}</ul>`}
      </section>
    </main>
  `;
}
