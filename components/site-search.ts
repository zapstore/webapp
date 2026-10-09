import { WebComponent, html } from '@webjsdev/core';
import { createRef, ref } from '@webjsdev/core/directives';

/** The header search field. ⌘K or Ctrl+K focuses it from anywhere on the page. */
class SiteSearch extends WebComponent({ value: String }) {
  private inputRef = createRef<HTMLInputElement>();
  private onKeydown = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
    e.preventDefault();
    this.inputRef.value?.focus();
    this.inputRef.value?.select();
  };

  constructor() {
    super();
    this.value = '';
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('keydown', this.onKeydown);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('keydown', this.onKeydown);
  }

  render() {
    return html`
      <input ${ref(this.inputRef)} id="site-search" name="q" type="search" .value=${this.value} placeholder="Search for apps and stacks" autocomplete="off" enterkeyhint="search" class="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-text outline-none placeholder:text-text-3">
      <kbd class="hidden rounded-xs border border-line-strong px-1.5 py-0.5 font-sans text-xs text-text-3 md:inline">⌘K</kbd>
    `;
  }
}
SiteSearch.register('site-search');
