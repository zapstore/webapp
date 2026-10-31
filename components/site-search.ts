import { WebComponent, html, navigate } from '@webjsdev/core';
import { createRef, ref } from '@webjsdev/core/directives';

/**
 * The header search field. Search runs when the form is submitted, never while
 * typing. On `/apps` the field shows the query, and clearing it removes the
 * results. ⌘K or Ctrl+K focuses it from anywhere on the page.
 */
class SiteSearch extends WebComponent({ value: String }) {
  private inputRef = createRef<HTMLInputElement>();
  private onKeydown = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
    e.preventDefault();
    this.inputRef.value?.focus();
    this.inputRef.value?.select();
  };
  private onPopstate = () => this.syncFromUrl();
  /** A page-to-page navigation (Clear search, a link) shows the new page's query. A frame swap leaves what is being typed alone. */
  private onNavigate = (e: Event) => {
    if (!(e instanceof CustomEvent) || e.detail?.frameId) return;
    this.syncFromUrl();
  };
  private onInput = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    if (input.value !== '' || location.pathname !== '/apps' || !new URLSearchParams(location.search).get('q')) return;
    void navigate('/apps');
  };

  constructor() {
    super();
    this.value = '';
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('keydown', this.onKeydown);
    addEventListener('popstate', this.onPopstate);
    document.addEventListener('webjs:navigate', this.onNavigate);
    this.syncFromUrl();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('keydown', this.onKeydown);
    removeEventListener('popstate', this.onPopstate);
    document.removeEventListener('webjs:navigate', this.onNavigate);
  }

  private syncFromUrl() {
    this.value = location.pathname === '/apps' ? new URLSearchParams(location.search).get('q') ?? '' : '';
    if (this.inputRef.value) this.inputRef.value.value = this.value;
  }

  render() {
    return html`
      <input ${ref(this.inputRef)} id="site-search" name="q" type="search" .value=${this.value} @input=${this.onInput} placeholder="Search apps, stacks and people" autocomplete="off" enterkeyhint="search" class="min-w-0 flex-1 border-0 bg-transparent text-caption text-text outline-none placeholder:text-text-3">
      <kbd class="hidden rounded-xs border border-line-strong px-1.5 py-0.5 font-sans text-2xs text-text-3 md:inline">⌘K</kbd>
    `;
  }
}
SiteSearch.register('site-search');
