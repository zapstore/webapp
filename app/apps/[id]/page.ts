import { html, notFound, unsafeHTML } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import '#modules/home/components/scroll-rail.ts';
import { DOWNLOAD_URL } from '#lib/links.ts';
import { icon } from '#lib/utils/icons.ts';
import type { IconName } from '#lib/utils/icons.ts';
import { CONTAINER, appTile, buttonClass, grain, versionPill } from '#lib/utils/ui.ts';
import { appPage } from '../../../modules/apps/queries/app-page.server.ts';
import type { AppComment, AppPage, ReleaseNote, SearchHit } from '#modules/apps/types.ts';

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<'/apps/[id]'>) {
  const app = await appPage(identOf(params.id));
  return {
    title: app ? `${app.name} for Android — Zapstore` : 'App — Zapstore',
    description: app?.summary || 'An app on Zapstore.',
  };
}

export default async function AppPageRoute({ params }: PageProps<'/apps/[id]'>) {
  const app = await appPage(identOf(params.id));
  if (!app) notFound();
  return html`
    <main id="main" class="flex-1">
      ${header(app)}
      ${screenshots(app)}
      ${tabs(app)}
      <div class="${CONTAINER} grid gap-20 pt-10 pb-24 md:gap-28">
        ${overview(app)}
        ${trust(app)}
        ${releases(app.releases)}
        ${comments(app)}
      </div>
      ${installBand(app)}
      ${related(app)}
      ${finalCard(app)}
    </main>
  `;
}

function header(app: AppPage) {
  const category = app.categories[0];
  return html`
    <section class="${CONTAINER} pt-8 md:pt-10" aria-labelledby="app-name">
      <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-1.5 text-sm text-text-3">
        <a href="/" class="transition-colors duration-140 hover:text-text">Home</a>
        ${icon('chevron-right', 'size-3.5')}
        <a href="/apps" class="transition-colors duration-140 hover:text-text">Apps</a>
        ${category ? html`${icon('chevron-right', 'size-3.5')}<a href=${`/apps?category=${encodeURIComponent(category)}`} class="capitalize transition-colors duration-140 hover:text-text">${category.replace(/-/g, ' ')}</a>` : ''}
        ${icon('chevron-right', 'size-3.5')}
        <span class="text-text-2" aria-current="page">${app.name}</span>
      </nav>

      <div class="mt-8 grid gap-8 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-start md:gap-10">
        ${appTile(app, 112, 'shadow-float')}
        <div class="min-w-0">
          <h1 id="app-name" class="text-[clamp(2rem,1.6rem+1.6vw,3rem)] leading-[1.05] font-semibold tracking-[-0.035em]">${app.name}</h1>
          ${app.summary ? html`<p class="mt-3 max-w-[44ch] text-lg leading-[1.5] text-text-2 md:text-xl">${app.summary}</p>` : ''}
          <div class="mt-7 flex flex-wrap gap-3">
            <a href=${DOWNLOAD_URL} class=${buttonClass('primary', 'lg', 'max-md:flex-1')}>Install with Zapstore</a>
            ${app.release?.apkUrl ? html`<a href=${app.release.apkUrl} class=${buttonClass('outline', 'lg', 'max-md:flex-1')}>${icon('download', 'size-[18px]')}Download APK</a>` : ''}
          </div>
          <p class="mt-3 text-sm text-text-3">Free. Install through Zapstore to get private updates.</p>
        </div>
        ${verdict(app)}
      </div>
    </section>
  `;
}

function verdict(app: AppPage) {
  const v = certificateVerdict(app);
  return html`
    <aside class="grid min-w-[220px] gap-3 rounded-xl border border-line bg-surface-1 p-5" aria-label="Trust summary">
      <span class="inline-flex items-center gap-2 text-[15px] font-semibold ${v.tone}">${icon(v.icon, 'size-[18px]', 2.2)}${v.title}</span>
      <span class="text-sm text-text-2 tabular-nums">${v.detail}</span>
      <div class="flex gap-5 border-t border-line pt-3 text-sm text-text-2 tabular-nums">
        <a href="#comments" class="transition-colors duration-140 hover:text-text"><b class="font-semibold text-text">${app.commentCount}</b> ${app.commentCount === 1 ? 'comment' : 'comments'}</a>
        <span><b class="font-semibold text-text">${app.zaps}</b> ${app.zaps === 1 ? 'zap' : 'zaps'}</span>
      </div>
    </aside>
  `;
}

function certificateVerdict(app: AppPage): { icon: IconName; title: string; detail: string; tone: string } {
  const releases = app.release?.count ?? 0;
  if (app.certificates > 1) return { icon: 'shield', title: 'Certificate changed', detail: `${app.certificates} signing certificates across ${releases} releases`, tone: 'text-danger' };
  if (app.certificates === 1 && releases > 1) return { icon: 'check', title: 'Same certificate', detail: `Every one of ${releases} releases`, tone: 'text-verified' };
  if (app.certificates === 1) return { icon: 'check', title: 'First release', detail: 'One certificate on record so far', tone: 'text-text' };
  return { icon: 'shield', title: 'No certificate on record', detail: 'The signer couldn’t be read yet', tone: 'text-text-2' };
}

function screenshots(app: AppPage) {
  if (app.images.length === 0) return '';
  return html`
    <scroll-rail label="screenshots" class="mt-14 block">
      <h2 slot="head" class="sr-only">Screenshots</h2>
      <ul class="mx-auto mt-4 flex w-[min(100%_-_40px,1200px)] snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] md:w-[min(100%_-_64px,1200px)] [&::-webkit-scrollbar]:hidden">
        ${app.images.map((src, i) => html`
          <li class="w-[200px] shrink-0 snap-start md:w-[240px]">
            <img src=${src} alt=${`${app.name} screenshot ${i + 1}`} width="240" height="507" loading=${i < 3 ? 'eager' : 'lazy'} decoding="async" class="aspect-[9/19] w-full rounded-xl bg-surface-1 object-cover object-top ring-1 ring-line">
          </li>
        `)}
      </ul>
    </scroll-rail>
  `;
}

function tabs(app: AppPage) {
  const link = 'inline-flex h-12 shrink-0 items-center border-b-2 border-transparent text-[15px] font-medium text-text-2 transition-colors duration-140 hover:text-text';
  return html`
    <nav class="sticky top-16 z-10 mt-12 border-b border-line bg-canvas/88 backdrop-blur-[14px]" aria-label="On this page">
      <div class="${CONTAINER} flex gap-7 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <a href="#overview" class=${link}>Overview</a>
        <a href="#trust" class=${link}>Trust</a>
        ${app.releases.length ? html`<a href="#releases" class=${link}>Releases</a>` : ''}
        <a href="#comments" class=${link}>Comments <span class="ml-1.5 text-text-3 tabular-nums">${app.commentCount}</span></a>
      </div>
    </nav>
  `;
}

function overview(app: AppPage) {
  const r = app.release;
  const facts: { icon: IconName; label: unknown }[] = [
    { icon: 'grid', label: 'Android' },
    ...(r?.version ? [{ icon: 'refresh' as const, label: html`Version ${versionPill(r.version)}` }] : []),
    ...(r?.minAndroid ? [{ icon: 'check-list' as const, label: `${r.minAndroid} or later` }] : []),
    ...(r?.sizeLabel ? [{ icon: 'download' as const, label: r.sizeLabel }] : []),
    ...(app.arches.length ? [{ icon: 'layers' as const, label: app.arches.join(', ') }] : []),
    ...(app.license ? [{ icon: 'code' as const, label: app.license }] : []),
  ];
  return html`
    <section id="overview" class="scroll-mt-32" aria-label="Overview">
      <ul class="flex flex-wrap justify-around gap-x-8 gap-y-3 rounded-xl bg-surface-1 px-6 py-4 text-[15px] text-text-2">
        ${facts.map((f) => html`<li class="inline-flex items-center gap-2">${icon(f.icon, 'size-4 text-text-3')}${f.label}</li>`)}
      </ul>
      <div class="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
        <div class="about max-w-[68ch] text-[17px] leading-[1.65] text-text-2 [&>*:first-child]:mt-0">
          ${app.about ? unsafeHTML(app.about) : html`<p>${app.summary || 'The developer hasn’t added a description yet.'}</p>`}
        </div>
        <aside class="grid content-start gap-4">
          <div class="rounded-xl border border-line bg-surface-1 p-5">
            <span class="text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">Published by</span>
            <div class="mt-3 flex items-center gap-3">
              <span class="grid size-10 shrink-0 place-items-center rounded-full ${app.publisher.indexed ? 'bg-surface-3 text-text-2' : 'bg-brand text-white'} text-sm font-semibold" aria-hidden="true">${app.publisher.name.slice(0, 1).toUpperCase()}</span>
              <b class="min-w-0 truncate font-semibold">${app.publisher.name}</b>
            </div>
            <p class="mt-3 text-sm leading-[1.5] text-text-2">${app.publisher.about}</p>
          </div>
          ${app.website || app.repository ? html`
            <ul class="grid rounded-xl border border-line bg-surface-1 px-5 py-2 text-[15px]">
              ${app.website ? linkRow('Website', app.website) : ''}
              ${app.repository ? linkRow('Source code', app.repository) : ''}
            </ul>
          ` : ''}
          ${app.categories.length ? html`
            <ul class="flex flex-wrap gap-2">
              ${app.categories.map((c) => html`<li><a href=${`/apps?category=${encodeURIComponent(c)}`} class="inline-flex h-8 items-center rounded-full bg-surface-2 px-3.5 text-sm text-text-2 capitalize transition-colors duration-140 hover:bg-surface-3 hover:text-text">${c.replace(/-/g, ' ')}</a></li>`)}
            </ul>
          ` : ''}
        </aside>
      </div>
    </section>
  `;
}

function linkRow(label: string, url: string) {
  return html`
    <li class="border-b border-line py-3 last:border-0">
      <a href=${url} rel="noopener noreferrer" class="flex items-center justify-between gap-4 transition-colors duration-140 hover:text-action-text">
        <span>${label}</span>
        <span class="truncate text-sm text-text-3">${hostOf(url)}</span>
      </a>
    </li>
  `;
}

function trust(app: AppPage) {
  const v = certificateVerdict(app);
  const cert = app.release?.certificate;
  const rows: { icon: IconName; title: string; tone?: string; body: unknown }[] = [
    {
      icon: v.icon, title: v.title, tone: v.tone,
      body: html`Android only lets an update replace an app when both are signed with the same certificate. ${v.detail}.
        ${cert ? html`<span class="mt-2 block text-sm text-text-3 tabular-nums" title=${cert}>Certificate ${cert.slice(0, 16)}…${cert.slice(-8)}</span>` : ''}`,
    },
    {
      icon: 'user', title: app.publisher.indexed ? 'Indexed, not yet claimed' : 'Signed by the developer',
      body: app.publisher.indexed
        ? 'The Zapstore indexer follows this app’s own release source and publishes each new version. The developer can claim the listing at any time.'
        : `${app.publisher.name} publishes this listing with their own key, so its metadata and releases come straight from them.`,
    },
    {
      icon: 'download', title: 'Checked before it installs',
      body: html`Zapstore compares each file’s hash and signature with the listing and refuses anything that doesn’t match.
        ${app.sources.length ? html`<span class="mt-2 block text-sm text-text-3">Downloads from ${app.sources.join(' and ')}</span>` : ''}`,
    },
    {
      icon: 'code', title: app.repository ? 'Source code is public' : 'No source code linked',
      body: app.repository
        ? html`Anyone can read the code at <a href=${app.repository} rel="noopener noreferrer" class="text-action-text underline underline-offset-3 hover:text-text">${hostOf(app.repository)}</a>${app.license ? `, licensed ${app.license}` : ''}.`
        : 'The listing doesn’t link to a public repository.',
    },
  ];
  return html`
    <section id="trust" class="scroll-mt-32" aria-labelledby="trust-heading">
      <h2 id="trust-heading" class="text-headline font-semibold">Why you can trust ${app.name}</h2>
      <div class="mt-10 border-t border-line">
        ${rows.map((row) => html`
          <div class="grid gap-3 border-b border-line py-7 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] md:gap-10">
            <h3 class="flex items-center gap-3.5 text-xl font-semibold tracking-[-0.02em] ${row.tone ?? ''}">
              <span class="grid size-10 shrink-0 place-items-center rounded-control bg-surface-2">${icon(row.icon, 'size-5', 2)}</span>${row.title}
            </h3>
            <p class="max-w-[64ch] text-[15px] leading-[1.6] text-text-2 md:pt-2">${row.body}</p>
          </div>
        `)}
      </div>
    </section>
  `;
}

function releases(list: ReleaseNote[]) {
  if (list.length === 0) return '';
  return html`
    <section id="releases" class="scroll-mt-32" aria-labelledby="releases-heading">
      <h2 id="releases-heading" class="text-headline font-semibold">Release history</h2>
      <div class="mt-10 grid gap-3">
        ${list.map((r, i) => html`
          <details class="group rounded-lg border border-line bg-surface-1 transition-colors duration-140 open:border-line-strong hover:border-line-strong" ?open=${i === 0}>
            <summary class="flex cursor-pointer list-none items-center justify-between gap-6 px-5 py-4 md:px-6">
              <span class="flex items-center gap-3">${versionPill(r.version)}${i === 0 ? html`<span class="text-sm font-medium text-verified">Latest</span>` : ''}</span>
              <span class="flex items-center gap-4 text-sm text-text-3 tabular-nums">${dateLabel(r.date)}${icon('plus', 'size-5 text-text-2 transition-transform duration-220 ease-out group-open:rotate-45')}</span>
            </summary>
            <div class="about max-h-[420px] overflow-y-auto border-t border-line px-5 pt-1 pb-5 text-[15px] leading-[1.6] text-text-2 md:px-6">
              ${r.notes ? unsafeHTML(r.notes) : html`<p>No release notes for this version.</p>`}
            </div>
          </details>
        `)}
      </div>
    </section>
  `;
}

function comments(app: AppPage) {
  return html`
    <section id="comments" class="scroll-mt-32" aria-labelledby="comments-heading">
      <div class="flex flex-wrap items-end justify-between gap-6">
        <div class="flex items-center gap-5">
          ${appTile(app, 72)}
          <div>
            <h2 id="comments-heading" class="text-headline font-semibold">Comments</h2>
            <p class="mt-1 text-text-2 tabular-nums">${app.commentCount} ${app.commentCount === 1 ? 'comment' : 'comments'} · ${app.zaps} ${app.zaps === 1 ? 'zap' : 'zaps'} to the developer</p>
          </div>
        </div>
      </div>
      ${app.comments.length
        ? html`<ul class="mt-10 grid gap-6">${app.comments.map((c) => commentThread(c, 0))}</ul>`
        : html`<p class="mt-10 rounded-xl border border-dashed border-line-strong px-6 py-10 text-center text-text-2">No comments yet. Be the first from the Zapstore app.</p>`}
      <p class="mt-8 text-sm text-text-3">Comments are public posts on an open protocol. Read and write them from the Zapstore app.</p>
    </section>
  `;
}

function commentThread(c: AppComment, depth: number): ReturnType<typeof html> {
  const rail = depth < 4 ? 'border-l border-line pl-3 sm:pl-4' : '';
  return html`
    <li>
      <article class="${depth === 0 ? 'rounded-xl bg-surface-1 p-5' : 'py-1'}">
        <div class="flex items-center justify-between gap-3 text-sm">
          <span class="flex min-w-0 items-center gap-2.5">
            <span class="grid size-8 shrink-0 place-items-center rounded-full bg-surface-3 text-[13px] font-semibold text-text-2" aria-hidden="true">${c.author.slice(0, 1).toUpperCase()}</span>
            <b class="truncate font-semibold">${c.author}</b>
          </span>
          <span class="shrink-0 text-text-3 tabular-nums">${dateLabel(c.date)}</span>
        </div>
        ${c.version ? html`<span class="mt-2 block text-xs text-text-3">On version ${c.version}</span>` : ''}
        <p class="mt-3 text-[15px] leading-[1.55] break-words text-text">${c.text}</p>
      </article>
      ${c.replies.length ? html`<ul class="mt-3 grid gap-4 ${rail}">${c.replies.map((reply) => commentThread(reply, depth + 1))}</ul>` : ''}
    </li>
  `;
}

function installBand(app: AppPage) {
  const steps = [
    { title: 'Install Zapstore', body: 'One APK, and no account to create.' },
    { title: `Find ${app.name}`, body: 'Search runs on your phone, so nobody sees what you look for.' },
    { title: 'Updates come to you', body: 'New versions are checked on the device and verified before they install.' },
  ];
  return html`
    <section class="relative isolate overflow-hidden bg-night py-20 md:py-28" aria-labelledby="install-heading">
      <div class="absolute inset-0 -z-10 bg-stars animate-twinkle" aria-hidden="true"></div>
      <div class="absolute top-[40%] left-1/2 -z-10 h-[600px] w-[min(1100px,150vw)] animate-drift rounded-full glow-cobalt [--glow:0.18]" aria-hidden="true"></div>
      ${grain()}
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="install-heading" class="text-headline font-semibold">Get ${app.name} the private way</h2>
        <p class="mt-4 max-w-[52ch] text-lg leading-[1.55] text-text-2">Install it through Zapstore and every update arrives without anyone learning what’s on your phone.</p>
      </div>
      <ol class="${CONTAINER} mt-14 grid gap-5 md:grid-cols-3">
        ${steps.map((s, i) => html`
          <li class="rounded-xl border border-white/8 bg-night-2/70 p-7 backdrop-blur-md">
            <span class="grid size-9 place-items-center rounded-full bg-action text-sm font-semibold text-white tabular-nums">${i + 1}</span>
            <h3 class="mt-6 text-lg font-semibold tracking-[-0.015em]">${s.title}</h3>
            <p class="mt-2 text-[15px] leading-[1.55] text-text-2">${s.body}</p>
          </li>
        `)}
      </ol>
      <div class="${CONTAINER} mt-12 flex flex-wrap justify-center gap-3">
        <a href=${DOWNLOAD_URL} class=${buttonClass('primary', 'lg')}>Download Zapstore</a>
        <a href="/#privacy" class=${buttonClass('outline', 'lg')}>How privacy works</a>
      </div>
    </section>
  `;
}

function related(app: AppPage) {
  if (app.related.length === 0) return '';
  const category = (app.categories[0] ?? '').replace(/-/g, ' ');
  return html`
    <section class="bg-surface-1 py-20 md:py-24" aria-labelledby="related-heading">
      <div class="${CONTAINER}">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <h2 id="related-heading" class="text-headline font-semibold">More <span class="capitalize">${category}</span> apps</h2>
          <a href=${`/apps?category=${encodeURIComponent(app.categories[0] ?? '')}`} class="inline-flex items-center gap-1.5 text-[15px] font-medium text-action-text hover:text-text">See more${icon('arrow-right', 'size-4')}</a>
        </div>
        <ul class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${app.related.map(relatedCard)}</ul>
      </div>
    </section>
  `;
}

function relatedCard(hit: SearchHit) {
  return html`
    <li class="min-w-0">
      <a href=${`/apps/${encodeURIComponent(hit.ident)}`} class="flex h-full items-center gap-4 rounded-xl border border-line bg-canvas p-5 transition-colors duration-140 hover:border-line-strong hover:bg-surface-2">
        ${appTile(hit, 64)}
        <span class="min-w-0">
          <b class="block truncate text-lg font-semibold tracking-[-0.015em]">${hit.name}</b>
          <small class="mt-0.5 line-clamp-2 text-sm text-text-2">${hit.summary}</small>
        </span>
      </a>
    </li>
  `;
}

function finalCard(app: AppPage) {
  return html`
    <section class="bg-[linear-gradient(to_bottom,var(--color-surface-1)_50%,var(--color-night)_50%)] pb-4" aria-label=${`Get ${app.name}`}>
      <div class="${CONTAINER} relative isolate flex flex-wrap items-center gap-6 overflow-hidden rounded-2xl bg-[linear-gradient(120deg,var(--color-action-pressed),var(--color-action))] px-6 py-9 shadow-float md:gap-8 md:px-12 md:py-12">
        ${app.icon ? html`<img src=${app.icon} alt="" class="pointer-events-none absolute -right-10 -bottom-16 -z-10 size-[260px] rotate-12 rounded-[22%] opacity-15 blur-[2px]" aria-hidden="true">` : ''}
        ${appTile(app, 88, 'shadow-float')}
        <div class="min-w-0 flex-1">
          <h2 class="text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-white">${app.name}</h2>
          ${app.summary ? html`<p class="mt-1.5 line-clamp-1 text-lg text-white/80">${app.summary}</p>` : ''}
        </div>
        <div class="flex w-full flex-wrap gap-3 md:w-auto">
          <a href=${DOWNLOAD_URL} class=${buttonClass('inverse', 'lg', 'max-md:flex-1')}>Install with Zapstore</a>
          ${app.release?.apkUrl ? html`<a href=${app.release.apkUrl} class=${buttonClass('ghost', 'lg', 'max-md:flex-1')}>Download APK</a>` : ''}
        </div>
      </div>
    </section>
  `;
}

const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

function dateLabel(seconds: number): string {
  return seconds > 0 ? DATE.format(new Date(seconds * 1000)) : '';
}

function hostOf(url: string): string {
  return URL.parse(url)?.hostname ?? url;
}

function identOf(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
