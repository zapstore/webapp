import { WebComponent, html, navigate, signal } from '@webjsdev/core';
import { createRef, ref } from '@webjsdev/core/directives';
import { search, snippet } from '#modules/help/search.ts';
import type { SearchEntry, SearchHit } from '#modules/help/search.ts';

/** Help pages, including the landing at /help. The header field searches these instead of the catalog. */
export function helpSearchPath(path: string): boolean {
  return path === '/help' || path.startsWith('/help/');
}

const APPS_PLACEHOLDER = 'Search apps, stacks and profiles';
const HELP_PLACEHOLDER = 'Search help';

/**
 * The header search field. On the catalog it submits to `/apps`. On help pages it submits to `/help/search`
 * and, with script, lists matches from `/help/search.json` as you type. ⌘K or Ctrl+K focuses it from anywhere.
 * While a search loads the router marks the form busy, and the spinner at its right edge replaces the ⌘K hint.
 */
class SiteSearch extends WebComponent({ value: String, help: Boolean }) {
  private inputRef = createRef<HTMLInputElement>();
  private entries: SearchEntry[] | null = null;
  private loading: Promise<void> | null = null;
  private hits = signal<SearchHit[]>([]);
  private active = signal(-1);
  private open = signal(false);
  private query = signal('');
  private onKeydown = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.inputRef.value?.focus();
      this.inputRef.value?.select();
      return;
    }
    if (e.target !== this.inputRef.value || !this.help) return;
    const count = this.hits.get().length;
    if (e.key === 'Escape') {
      this.open.set(false);
    } else if (e.key === 'ArrowDown' && count > 0) {
      e.preventDefault();
      this.open.set(true);
      this.active.set((this.active.get() + 1) % count);
    } else if (e.key === 'ArrowUp' && count > 0) {
      e.preventDefault();
      this.active.set((this.active.get() - 1 + count) % count);
    } else if (e.key === 'Enter' && this.active.get() >= 0) {
      e.preventDefault();
      const href = this.hits.get()[this.active.get()]!.entry.href;
      this.open.set(false);
      location.assign(href);
    }
  };
  /** A chosen result leaves the list. A same-page hash never navigates, and the header survives a soft navigation. */
  private onResultClick = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    this.open.set(false);
  };
  private onPointer = (e: Event) => {
    if (!this.contains(e.target as Node)) this.open.set(false);
  };
  private onPopstate = () => this.syncFromUrl();
  /** A page-to-page navigation shows the new page's query. A frame swap leaves what is being typed alone. */
  private onNavigate = (e: Event) => {
    if (!(e instanceof CustomEvent) || e.detail?.frameId) return;
    this.syncFromUrl();
  };
  private onInput = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    if (this.help) {
      this.query.set(input.value);
      void this.load();
      this.refresh();
      this.open.set(input.value.trim().length > 0);
    }
    if (input.value !== '') return;
    const q = new URLSearchParams(location.search).get('q');
    if (!q) return;
    if (this.help && location.pathname === '/help/search') void navigate('/help');
    else if (!this.help && location.pathname === '/apps') void navigate('/apps');
  };

  constructor() {
    super();
    this.value = '';
    this.help = false;
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('keydown', this.onKeydown);
    document.addEventListener('pointerdown', this.onPointer);
    addEventListener('popstate', this.onPopstate);
    document.addEventListener('webjs:navigate', this.onNavigate);
    this.syncFromUrl();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('keydown', this.onKeydown);
    document.removeEventListener('pointerdown', this.onPointer);
    removeEventListener('popstate', this.onPopstate);
    document.removeEventListener('webjs:navigate', this.onNavigate);
  }

  private syncFromUrl() {
    const help = helpSearchPath(location.pathname);
    this.help = help;
    const form = this.closest('form');
    if (form) form.action = help ? '/help/search' : '/apps';
    const label = document.querySelector('label[for="site-search"]');
    if (label) label.textContent = help ? HELP_PLACEHOLDER : APPS_PLACEHOLDER;
    const onResults = help ? location.pathname === '/help/search' : location.pathname === '/apps';
    this.value = onResults ? new URLSearchParams(location.search).get('q') ?? '' : '';
    if (this.inputRef.value) this.inputRef.value.value = this.value;
    // The list belongs to the query being typed. A navigation replaces that query.
    this.query.set('');
    this.hits.set([]);
    this.active.set(-1);
    this.open.set(false);
  }

  private load(): Promise<void> {
    this.loading ??= fetch('/help/search.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: SearchEntry[]) => {
        this.entries = rows;
        this.refresh();
      })
      .catch(() => {
        this.loading = null;
      });
    return this.loading;
  }

  private refresh() {
    const query = this.query.get();
    this.hits.set(this.entries ? search(this.entries, query) : []);
    this.active.set(-1);
  }

  render() {
    const hits = this.hits.get();
    const active = this.active.get();
    const query = this.query.get();
    const show = this.help && this.open.get() && query.trim().length > 0;
    const placeholder = this.help ? HELP_PLACEHOLDER : APPS_PLACEHOLDER;
    return html`
      <input ${ref(this.inputRef)} id="site-search" name="q" type="search" .value=${this.value} @input=${this.onInput} placeholder=${placeholder} autocomplete="off" enterkeyhint="search" role=${this.help ? 'combobox' : 'searchbox'} aria-expanded=${show ? 'true' : 'false'} aria-controls="site-search-results" aria-autocomplete=${this.help ? 'list' : 'none'} class="min-w-0 flex-1 border-0 bg-transparent text-caption text-text outline-none placeholder:text-text-3">
      <kbd class="hidden rounded-xs border border-line-strong px-1.5 py-0.5 font-sans text-2xs text-text-3 md:inline group-aria-busy:hidden">⌘K</kbd>
      ${show ? html`
        <div id="site-search-results" role="listbox" aria-label="Help pages" class="absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-[min(60dvh,520px)] overflow-x-hidden overflow-y-auto rounded-xl border border-line-strong bg-surface-1 p-1.5 text-left shadow-float">
          ${hits.length === 0
            ? html`<p class="px-3 py-3 text-body-sm text-text-2">${this.entries ? 'Nothing matches that.' : 'Searching…'}</p>`
            : hits.map((hit, i) => html`
              <a role="option" aria-selected=${i === active ? 'true' : 'false'} href=${hit.entry.href} @click=${this.onResultClick}
                class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5 rounded-md px-3 py-2.5 transition-colors duration-140 hover:bg-surface-2 ${i === active ? 'bg-surface-2' : ''}">
                <span class="flex min-w-0 items-baseline justify-between gap-3">
                  <b class="min-w-0 truncate text-body-sm font-semibold text-text">${hit.entry.heading}</b>
                  <span class="shrink-0 text-label text-text-3">${hit.entry.pageTitle}</span>
                </span>
                <span class="line-clamp-2 min-w-0 text-caption leading-[1.45] text-text-2 [overflow-wrap:anywhere]">${snippet(hit.entry.text, query)}</span>
              </a>`)}
        </div>` : ''}
    `;
  }
}
SiteSearch.register('site-search');
