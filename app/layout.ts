import { html, asset } from '@webjsdev/core';
import type { LayoutProps } from '@webjsdev/core';
import { helpSearchPath } from '#components/site-search.ts';
import '#modules/admin/components/account-link.ts';
import { signInEnabled } from '#modules/admin/keys.server.ts';
import {
  ABOUT_URL, BLOG_URL, BRAND_URL, DEVELOPERS_URL, HELP_URL, DOWNLOAD_URL, ENTERPRISE_URL,
  GITHUB_URL, NOSTR_URL, SIGNAL_URL, TERMS_URL, TWITTER_URL,
} from '#lib/links.ts';
import { icon, iconSprite } from '#lib/utils/icons.ts';
import type { IconName } from '#lib/utils/icons.ts';
import { CONTAINER, NAV_CURRENT, brandMark } from '#lib/utils/ui.ts';
import { analyticsEnabled } from '#modules/analytics/host.ts';
import { pageHref } from '#modules/help/pages.ts';
import { getZspPopover } from '#modules/developers/utils/ui/get-zsp.ts';
import { getZapstorePopover } from '#modules/home/utils/ui/get-zapstore.ts';

export const metadata = { icons: '/public/favicon.svg' };

const FOOTER_LINK = 'group inline-flex w-fit items-center gap-2.5 py-1 transition-colors duration-140 hover:text-text';

export default async function RootLayout({ children, url }: LayoutProps) {
  const path = new URL(url, 'http://localhost').pathname;
  const help = helpSearchPath(path);
  return html`
    <html lang="en" data-webjs-nav-progress>
    <body>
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
      // A phone sends a drag on a transformed popover to the page behind it. Hold the page
      // still while a popover or dialog is open, and put the scroll back when the last one closes.
      if (!document.documentElement.dataset.sheetLock) {
        document.documentElement.dataset.sheetLock = '';
        let held = null;
        const sync = () => {
          const open = document.querySelector(':popover-open, dialog[open]');
          const body = document.body;
          if (open) {
            if (held !== null) return;
            held = window.scrollY;
            body.style.position = 'fixed';
            body.style.top = '-' + held + 'px';
            body.style.left = '0';
            body.style.right = '0';
            body.style.width = '100%';
          } else if (held !== null) {
            const y = held;
            held = null;
            body.style.position = '';
            body.style.top = '';
            body.style.left = '';
            body.style.right = '';
            body.style.width = '';
            // The popover close resets the scroll in this turn. Put it back on the next frame,
            // instantly: the page's smooth scrolling would otherwise glide there from the top.
            requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
          }
        };
        document.addEventListener('toggle', (e) => {
          const t = e.target;
          if (!(t instanceof HTMLElement)) return;
          if (!t.hasAttribute('popover') && t.tagName !== 'DIALOG') return;
          queueMicrotask(sync);
        }, true);
      }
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
            const under = path === href || path.startsWith(href + '/');
            a.setAttribute('aria-current', under ? 'page' : 'false');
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
          <form action=${help ? '/help/search' : '/apps'} role="search" class="group relative flex h-10 min-w-0 flex-1 md:h-[38px] items-center gap-2.5 rounded-control border border-line-strong bg-surface-1 pr-2 pl-3 text-text-3 transition-colors duration-140 hover:border-white/20 focus-within:border-action-text focus-within:bg-surface-2 md:max-w-[420px]">
            ${icon('search', 'size-5')}
            <label for="site-search" class="sr-only">${help ? 'Search help' : 'Search apps, stacks and profiles'}</label>
            <site-search class="flex min-w-0 flex-1 items-center gap-2.5" ?help=${help}></site-search>
            <span class="hidden size-4 shrink-0 animate-spin rounded-full border-2 border-text-3 border-t-transparent group-aria-busy:block" role="status" aria-label="Searching"></span>
          </form>
          <nav class="ml-auto hidden gap-0.5 lg:flex" aria-label="Primary">
            ${navLink('/apps', 'Apps', path)}
            ${navLink(DEVELOPERS_URL, 'Developers', path)}
            ${navLink(HELP_URL, 'Help', path)}
          </nav>
          <account-link ?enabled=${signInEnabled()} class="max-lg:ml-auto"></account-link>
        </div>
      </header>
      <div class="flex flex-1 flex-col">
        ${children}
      </div>
      ${footer()}
    </div>
    ${getZapstorePopover()}
    ${getZspPopover()}
    ${analyticsEnabled(url) ? html`<script async src="/sa/script" data-goatcounter="/sa/count"></script>` : ''}
    </body>
    </html>
  `;
}

/** A section's link is current on its own page and every page below it. Help also covers help search. */
function navLink(href: string, label: string, path: string) {
  const current = path === href || path.startsWith(`${href}/`) || (href === HELP_URL && helpSearchPath(path));
  return html`<a href=${href} class="${NAV_CURRENT} text-body!" aria-current=${current ? 'page' : 'false'}>${label}</a>`;
}

/** The mark sits alone on the left. The columns are one group, parked on the right, and each one is left-aligned. */
function footer() {
  return html`
    <footer class="bg-canvas pt-16 pb-10 text-body text-text-2">
      <div class="${CONTAINER}">
        <div class="flex flex-col gap-12 lg:flex-row lg:items-start">
          <a href="/" class="w-fit shrink-0" aria-label="Zapstore home">${brandMark(32)}</a>
          <div class="grid w-full grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4 lg:ml-auto lg:w-fit lg:grid-cols-[repeat(4,minmax(9rem,auto))] lg:gap-x-10 xl:grid-cols-[repeat(4,minmax(11rem,auto))] xl:gap-x-16">
            ${column('Zapstore', [
              ['Apps', '/apps'], ['Stacks', '/stacks'], ['Release notes', DOWNLOAD_URL],
            ])}
            ${column('Help', [
              ['Getting started', HELP_URL],
              ['Privacy', pageHref('privacy')],
              ['Security', pageHref('security')],
              ['Social', pageHref('social')],
              ['Publishing apps', pageHref('publish')],
              ['Open catalogs', pageHref('catalogs')],
            ])}
            ${column('Organization', [
              ['About us', ABOUT_URL], ['Blog', BLOG_URL], ['Enterprise', ENTERPRISE_URL], ['Brand assets', BRAND_URL], ['Terms of Service', TERMS_URL],
            ])}
            ${column('Social', [
              ['Nostr', NOSTR_URL, 'globe'], ['Twitter', TWITTER_URL, 'twitter'], ['GitHub', GITHUB_URL, 'github'], ['Signal support', SIGNAL_URL, 'message-circle'],
            ])}
          </div>
        </div>
        <p class="mt-16 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-caption text-text-3">
          <span>© ${new Date().getFullYear()} Zapstore</span>
          ${legal('Terms', TERMS_URL)}
        </p>
      </div>
    </footer>
  `;
}

/** A link column. A link given an icon name leads with that icon. Text stays left-aligned. */
function column(title: string, links: [string, string, IconName?][]) {
  return html`
    <nav class="grid w-fit content-start justify-items-start gap-1" aria-label=${title}>
      <h3 class="mb-2 text-body font-semibold text-text">${title}</h3>
      ${links.map(([label, href, glyph]) => html`
        <a href=${href} class=${FOOTER_LINK}>${glyph ? icon(glyph, 'size-[18px] text-text-3 transition-colors duration-140 group-hover:text-text') : ''}${label}</a>
      `)}
    </nav>
  `;
}

/** A caption-sized link in the copyright line, led by a middot. */
function legal(label: string, href: string) {
  return html`<span class="inline-flex items-center gap-2.5"><span aria-hidden="true">·</span><a href=${href} class="transition-colors duration-140 hover:text-text">${label}</a></span>`;
}
