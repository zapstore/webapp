import { html, asset } from '@webjsdev/core';
import type { LayoutProps } from '@webjsdev/core';
import '#components/site-search.ts';
import {
  ABOUT_URL, BLOG_URL, BRAND_URL, DEVELOPERS_URL, DEV_FAQ_URL, DOCS_URL, DOWNLOAD_URL, ENTERPRISE_URL,
  GITHUB_URL, PUBLISH_URL, TERMS_URL, USER_FAQ_URL,
} from '#lib/links.ts';
import { icon, iconSprite } from '#lib/utils/icons.ts';
import { CONTAINER, brandMark, buttonClass } from '#lib/utils/ui.ts';
import { analyticsEnabled } from '#modules/analytics/host.ts';
import { landingData } from '#modules/home/queries/landing.server.ts';
import type { LandingApp } from '#modules/home/types.ts';
import { getZapstoreButton, getZapstorePopover } from '#modules/home/utils/ui/get-zapstore.ts';

export const metadata = { icons: '/public/favicon.svg' };

const NAV_LINK = 'items-center gap-[7px] rounded-sm px-2.5 py-[7px] text-[15px] font-medium whitespace-nowrap text-text-2 transition-colors duration-140 hover:bg-surface-1 hover:text-text';
const FOOTER_LINK = 'w-fit transition-colors duration-140 hover:text-text';

export default async function RootLayout({ children, url }: LayoutProps) {
  const { zapped, recent, zapstore } = await landingData();
  return html`
    <meta name="color-scheme" content="dark">
    <meta name="theme-color" content="#0b0b0c">
    <script>
      if ('serviceWorker' in navigator) {
        addEventListener('load', () => {
          const tag = document.querySelector('script[type="importmap"]');
          const build = (tag && tag.dataset.webjsBuild) || '';
          navigator.serviceWorker.register('/sw.js' + (build ? '?v=' + build : ''));
        });
      }
    </script>
    <link rel="preload" href="/public/fonts/instrument-sans-var.woff2" as="font" type="font/woff2" crossorigin="anonymous">
    <link rel="stylesheet" href=${asset('/public/tailwind.css')}>
    ${iconSprite()}
    <a href="#main" class="fixed top-[-48px] left-4 z-30 rounded-sm bg-text px-3.5 py-2 font-semibold text-canvas focus:top-3">Skip to content</a>
    <div class="flex min-h-dvh flex-col pt-16">
      <header class="fixed inset-x-0 top-0 z-20 border-b border-line bg-canvas/82 backdrop-blur-[14px] backdrop-saturate-140">
        <div class="mx-auto flex h-16 w-full items-center gap-2.5 px-4 md:w-[min(100%_-_64px,1200px)] md:gap-5 md:px-0">
          <a href="/" class="inline-flex shrink-0 items-center gap-2.5 text-lg font-semibold tracking-[-0.015em] lg:mr-7" aria-label="Zapstore home">
            ${brandMark(22)}<span class="hidden md:inline">Zapstore</span>
          </a>
          <form action="/search" role="search" class="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-control border border-line-strong bg-surface-1 pr-2 pl-3 text-text-3 transition-colors duration-140 hover:border-white/20 focus-within:border-action-text focus-within:bg-surface-2 md:max-w-[420px]">
            ${icon('search', 'size-5')}
            <label for="site-search" class="sr-only">Search for apps and stacks</label>
            <site-search class="flex min-w-0 flex-1 items-center gap-2.5"></site-search>
          </form>
          <nav class="ml-auto hidden gap-0.5 lg:flex" aria-label="Primary">
            <a href="/apps" class="${NAV_LINK} inline-flex">${icon('grid', 'size-4')}Apps</a>
            <a href="/docs" class="${NAV_LINK} inline-flex">${icon('check-list', 'size-4')}Help</a>
            <a href=${DEVELOPERS_URL} class="${NAV_LINK} inline-flex">${icon('code', 'size-4')}Developers</a>
          </nav>
          ${getZapstoreButton(buttonClass('primary', 'sm', 'max-lg:ml-auto max-md:w-10 max-md:px-0'),
            html`<span class="hidden md:inline">Get Zapstore</span>${icon('download', 'size-[18px] md:hidden')}`, 'Get Zapstore')}
        </div>
      </header>
      <div class="flex flex-1 flex-col">
        ${children}
      </div>
      ${footer(zapped, recent)}
    </div>
    ${getZapstorePopover(zapstore)}
    ${analyticsEnabled(url) ? html`<script async src="/sa/script"></script>` : ''}
  `;
}

function footer(zapped: LandingApp[], recent: LandingApp[]) {
  return html`
    <footer class="bg-night pt-16 pb-7 text-[15px] text-text-2">
      <div class="${CONTAINER} grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-[120px_repeat(4,minmax(0,1fr))]">
        <a href="/" class="hidden lg:block" aria-label="Zapstore home">${brandMark(44)}</a>
        ${column('Zapstore', [
          ['Apps', '/apps'], ['Help and FAQ', '/docs'], ['About us', ABOUT_URL], ['Release notes', DOWNLOAD_URL], ['Source code', GITHUB_URL],
        ])}
        ${column('Developers', [
          ['Publish an app', PUBLISH_URL], ['Docs', DOCS_URL], ['Developer FAQ', DEV_FAQ_URL], ['Terms of Service', TERMS_URL],
        ])}
        ${column('Community', [
          ['Blog', BLOG_URL], ['User FAQ', USER_FAQ_URL], ['Enterprise', ENTERPRISE_URL], ['Brand assets', BRAND_URL],
        ])}
        <div class="col-span-2 md:col-span-3 lg:col-span-1">
          <p class="text-text">Follow development in the open.</p>
          <a href=${GITHUB_URL} class=${buttonClass('tonal', 'md', 'mt-3')}>${icon('github', 'size-[18px]')}zapstore/zapstore</a>
        </div>
      </div>

      <div class="${CONTAINER} mt-12 grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-[120px_repeat(4,minmax(0,1fr))]">
        <span class="hidden lg:block"></span>
        ${appColumn('Most zapped', zapped)}
        ${appColumn('Recently updated', recent)}
      </div>

      <div class="${CONTAINER} mt-14 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-line pt-5 text-[13px]">
        <span class="inline-flex items-center gap-1.5 font-semibold text-text"><img src="/public/mark.svg" alt="" width="8" height="14">Zapstore</span>
        <a href="/docs" class=${FOOTER_LINK}>Need help?</a>
        <a href=${TERMS_URL} class=${FOOTER_LINK}>Terms of Service</a>
        <small class="basis-full text-[13px] text-text-3">© 2026 Zapstore. Open source.</small>
      </div>
    </footer>
  `;
}

function column(title: string, links: [string, string][]) {
  return html`
    <nav class="grid content-start gap-2.5" aria-label=${title}>
      <h3 class="mb-1 text-[15px] font-semibold text-text">${title}</h3>
      ${links.map(([label, href]) => html`<a href=${href} class=${FOOTER_LINK}>${label}</a>`)}
    </nav>
  `;
}

function appColumn(title: string, apps: LandingApp[]) {
  if (apps.length === 0) return '';
  return html`
    <nav class="grid content-start gap-2.5" aria-label=${title}>
      <h3 class="mb-1 text-[15px] font-semibold text-text">${title}</h3>
      ${apps.map((app) => html`<a href=${`/apps/${encodeURIComponent(app.ident)}`} class="${FOOTER_LINK} truncate">${app.name}</a>`)}
    </nav>
  `;
}
