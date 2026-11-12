import { html, asset } from '@webjsdev/core';
import { buttonClass } from '#lib/utils/ui.ts';

/**
 * An unrouted URL is answered without the root layout, so this page links the stylesheet itself and carries its own way
 * out. Inside a layout (a page that called notFound()) the same link is a cached repeat.
 */
export default function NotFound() {
  return html`
    <meta name="color-scheme" content="dark">
    <meta name="theme-color" content="#151412">
    <link rel="stylesheet" href=${asset('/public/tailwind.css')}>
    <main id="main" class="mx-auto grid min-h-[60dvh] w-[min(100%_-_40px,640px)] flex-1 content-center justify-items-start gap-4 py-16">
      <h1 class="text-title-1">That page is not here.</h1>
      <p class="max-w-[46ch] text-lead text-text-2">The link may be wrong, or the page may have moved.</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <a href="/" class=${buttonClass('primary', 'lg')}>Back home</a>
        <a href="/apps" class=${buttonClass('outline', 'lg')}>Browse apps</a>
      </div>
    </main>
  `;
}
