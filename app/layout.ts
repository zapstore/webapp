import { html, asset } from '@webjsdev/core';
import type { LayoutProps } from '@webjsdev/core';
import '#components/site-search.ts';
import '#modules/admin/components/account-link.ts';
import { signInEnabled } from '#modules/admin/keys.server.ts';
import {
  ABOUT_URL, BLOG_URL, BRAND_URL, DEV_FAQ_URL, DOCS_URL, DOWNLOAD_URL, ENTERPRISE_URL,
  GITHUB_URL, PUBLISH_URL, TERMS_URL, TRUST_URL, USER_FAQ_URL,
} from '#lib/links.ts';
import { icon, iconSprite } from '#lib/utils/icons.ts';
import { CONTAINER, NAV_CURRENT, brandMark, buttonClass } from '#lib/utils/ui.ts';
import { analyticsEnabled } from '#modules/analytics/host.ts';
import { zapstoreRelease } from '#modules/home/queries/landing.server.ts';
import { getZapstorePopover } from '#modules/home/utils/ui/get-zapstore.ts';

export const metadata = { icons: '/public/favicon.svg' };

const FOOTER_LINK = 'w-fit transition-colors duration-140 hover:text-text';

export default async function RootLayout({ children, url }: LayoutProps) {
  const zapstore = await zapstoreRelease();
  const path = new URL(url, 'http://localhost').pathname;
  return html`
    <meta name="color-scheme" content="dark">
    <meta name="theme-color" content="#151412">
    <script>
      // A picture that fails to load (a dead avatar or icon URL) must not show the browser's broken-image mark.
      // It is hidden but keeps its space, and loses its source: what sits under it (an initial, a plain
      // background) shows in its place, and CSS can tell a failed picture by its missing src.
      // Image errors do not bubble, so this listens in the capture phase.
      document.addEventListener('error', (e) => {
        const el = e.target;
        if (el instanceof HTMLImageElement && el.getAttribute('src')) {
          el.removeAttribute('srcset');
          el.removeAttribute('src');
          el.style.visibility = 'hidden';
        }
      }, true);
    </script>
    <script>
      if ('serviceWorker' in navigator) {
        addEventListener('load', () => {
          const tag = document.querySelector('script[type="importmap"]');
          const build = (tag && tag.dataset.webjsBuild) || '';
          navigator.serviceWorker.register('/sw.js' + (build ? '?v=' + build : ''));
        });
      }
    </script>
    <script>
      // The layout is kept across soft navigations, so the current page's link is marked here.
      (() => {
        const mark = () => {
          const path = location.pathname;
          for (const a of document.querySelectorAll('nav[aria-label="Primary"] a[href^="/"], nav[aria-label="Admin"] a[href^="/"]')) {
            const href = a.getAttribute('href');
            a.setAttribute('aria-current', path === href || path.startsWith(href + '/') ? 'page' : 'false');
          }
        };
        document.addEventListener('webjs:navigate', mark);
        addEventListener('popstate', mark);
      })();
    </script>
    <link rel="preconnect" href="https://cdn.zapstore.dev">
    <link rel="preconnect" href="https://zsapk.b-cdn.net">
    <link rel="preload" href="/public/fonts/dm-sans-normal.woff2" as="font" type="font/woff2" crossorigin="anonymous">
    <link rel="preload" href="/public/fonts/instrument-serif-italic.woff2" as="font" type="font/woff2" crossorigin="anonymous">
    <link rel="stylesheet" href=${asset('/public/tailwind.css')}>
    ${iconSprite()}
    <a href="#main" class="fixed top-[-48px] left-4 z-30 rounded-sm bg-text px-3.5 py-2 font-semibold text-canvas focus:top-3">Skip to content</a>
    <div class="flex min-h-dvh flex-col pt-16">
      <header class="fixed inset-x-0 top-0 z-20 bg-canvas/68 backdrop-blur-[14px] backdrop-saturate-140">
        <div class="mx-auto flex h-16 w-full items-center gap-2.5 px-4 md:w-[min(100%_-_64px,1200px)] md:gap-5 md:px-0">
          <a href="/" class="inline-flex shrink-0 items-center gap-2.5 text-[20px] font-bold tracking-[-0.03em] lg:mr-7" aria-label="Zapstore home">
            ${brandMark(22)}<span class="hidden md:inline">Zapstore</span>
          </a>
          <form action="/apps" role="search" class="flex h-10 min-w-0 flex-1 md:h-[38px] items-center gap-2.5 rounded-control border border-line-strong bg-surface-1 pr-2 pl-3 text-text-3 transition-colors duration-140 hover:border-white/20 focus-within:border-action-text focus-within:bg-surface-2 md:max-w-[420px]">
            ${icon('search', 'size-5')}
            <label for="site-search" class="sr-only">Search apps, stacks and people</label>
            <site-search class="flex min-w-0 flex-1 items-center gap-2.5"></site-search>
          </form>
          <nav class="ml-auto hidden gap-0.5 lg:flex" aria-label="Primary">
            ${navLink('/apps', 'Apps', path)}
            ${navLink('/stacks', 'Stacks', path)}
            ${navLink(DOCS_URL, 'Docs', path)}
          </nav>
          <account-link ?enabled=${signInEnabled()} class="max-lg:ml-auto"></account-link>
        </div>
      </header>
      <div class="flex flex-1 flex-col">
        ${children}
      </div>
      ${footer()}
    </div>
    ${getZapstorePopover(zapstore)}
    ${analyticsEnabled(url) ? html`<script async src="/sa/script"></script>` : ''}
  `;
}

/** A section's link is current on its own page and every page below it. */
function navLink(href: string, label: string, path: string) {
  const current = path === href || path.startsWith(`${href}/`);
  return html`<a href=${href} class=${NAV_CURRENT} aria-current=${current ? 'page' : 'false'}>${label}</a>`;
}

function footer() {
  return html`
    <footer class="bg-canvas pt-16 pb-7 text-body text-text-2">
      <div class="${CONTAINER} grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-[120px_repeat(4,minmax(0,1fr))]">
        <a href="/" class="hidden lg:block" aria-label="Zapstore home">${brandMark(44)}</a>
        ${column('Zapstore', [
          ['Apps', '/apps'], ['Docs', DOCS_URL], ['About us', ABOUT_URL], ['Release notes', DOWNLOAD_URL], ['Source code', GITHUB_URL],
        ])}
        ${column('Developers', [
          ['Publish an app', PUBLISH_URL], ['Trust model', TRUST_URL], ['Developer FAQ', DEV_FAQ_URL], ['Terms of Service', TERMS_URL],
        ])}
        ${column('Community', [
          ['Blog', BLOG_URL], ['User FAQ', USER_FAQ_URL], ['Enterprise', ENTERPRISE_URL], ['Brand assets', BRAND_URL],
        ])}
        <div class="col-span-2 md:col-span-3 lg:col-span-1">
          <p class="text-text">Follow development in the open.</p>
          <a href=${GITHUB_URL} class=${buttonClass('tonal', 'md', 'mt-3')}>${icon('github', 'size-[18px]')}zapstore/zapstore</a>
          <small class="mt-4 block text-caption text-text-3">© 2026 Zapstore. Open source.</small>
        </div>
      </div>
    </footer>
  `;
}

function column(title: string, links: [string, string][]) {
  return html`
    <nav class="grid content-start gap-2.5" aria-label=${title}>
      <h3 class="mb-1 text-body font-semibold text-text">${title}</h3>
      ${links.map(([label, href]) => html`<a href=${href} class=${FOOTER_LINK}>${label}</a>`)}
    </nav>
  `;
}
