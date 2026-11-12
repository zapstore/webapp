import { WebComponent, html } from '@webjsdev/core';
import { docsPath } from '#modules/help/ui.ts';

/**
 * Marks the help page list's current link. The list lives in the help layout, which stays put while
 * the article changes, so the highlight rendered with the first page would otherwise stick.
 */
class HelpNavCurrent extends WebComponent({}) {
  private mark = () => {
    const nav = this.closest('nav');
    const path = docsPath(location.href);
    for (const link of nav?.querySelectorAll<HTMLAnchorElement>('a[href="/help"], a[href^="/help/"]') ?? []) {
      link.setAttribute('aria-current', link.getAttribute('href') === path ? 'page' : 'false');
    }
  };

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('webjs:navigate', this.mark);
    addEventListener('popstate', this.mark);
    this.mark();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('webjs:navigate', this.mark);
    removeEventListener('popstate', this.mark);
  }

  render() {
    return html``;
  }
}
HelpNavCurrent.register('help-nav-current');
