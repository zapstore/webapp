import { html } from '@webjsdev/core';
import { CARD, CONTAINER, chipClass } from '#lib/utils/ui.ts';
import type { Field } from '../components/admin-action.ts';
import type { Op, Args } from './command.ts';

/** The admin screen column. */
export function adminPage(title: unknown, lead: unknown, body: unknown, aside: unknown = '') {
  return html`
    <main id="main" class="${CONTAINER} flex-1 pt-4 pb-8 md:pt-6 md:pb-10">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="min-w-0">
          <h1 class="text-title-1">${title}</h1>
          ${lead ? html`<p class="mt-1.5 text-body text-text-2">${lead}</p>` : ''}
        </div>
        ${aside}
      </div>
      <div class="mt-7">${body}</div>
    </main>
  `;
}

export function section(title: string, body: unknown, aside: unknown = '') {
  return html`
    <section class="mt-10 first:mt-0">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-title-4">${title}</h2>
        ${aside}
      </div>
      ${body}
    </section>
  `;
}

/** A 20px card for a grouped record. */
export function panel(body: unknown, cls = '') {
  return html`<div class="${CARD} p-5 ${cls}">${body}</div>`;
}

/** A term and value list with a fixed term column. */
export function facts(items: [string, unknown][]) {
  const shown = items.filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false);
  if (shown.length === 0) return '';
  return html`
    <dl class="grid grid-cols-[120px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-body-sm">
      ${shown.map(([k, v]) => html`<dt class="text-text-3">${k}</dt><dd class="min-w-0 break-words text-text">${v}</dd>`)}
    </dl>
  `;
}

export function mono(value: string, cls = '') {
  return html`<code class="font-sans text-caption tabular-nums break-all text-text-2 ${cls}">${value}</code>`;
}

/** A data table column. `cls` sets its width and alignment; the caller repeats nothing on the body cells, which take the column's width from the head. */
export interface Column {
  label: string;
  cls?: string;
}

// A table narrower than its columns either hides a cell behind a sideways
// scroll or squeezes the text into a ribbon. Neither is readable on a phone,
// so below `md` the table stops being one: every row becomes a stacked block
// with its own cells under each other, the head is dropped, and each short
// value carries the column name it lost. The same markup does both.

/** One row. Stacked and separated by its own rule once the table has collapsed. */
export const TR = 'max-md:block max-md:border-b max-md:border-line max-md:py-4 max-md:last:border-b-0';

/** One body cell. Cells align to the top so a tall one does not centre its short neighbours. */
export const TD = 'border-b border-line px-3 py-3 align-top first:pl-0 last:pr-0 max-md:block max-md:border-b-0 max-md:px-0 max-md:py-0.5';

/** The column name, shown only where the table has collapsed and the head is gone. */
export function cellLabel(label: string) {
  return html`<span class="mr-2 hidden text-caption text-text-3 max-md:inline">${label}</span>`;
}

/** A table of records. Sideways scrolling is the desktop fallback for a window narrower than the columns; the head stays put while a long list scrolls down. */
export function table(columns: Column[], body: unknown) {
  return html`
    <div class="-mx-3 px-3 md:overflow-x-auto">
      <table class="w-full border-collapse text-body-sm max-md:block md:min-w-[880px]">
        <thead class="max-md:hidden">
          <tr>
            ${columns.map((c) => html`<th scope="col" class="sticky top-0 z-1 border-b border-line-strong bg-canvas px-3 py-2 text-left text-caption font-medium whitespace-nowrap text-text-3 first:pl-0 last:pr-0 ${c.cls ?? ''}">${c.label}</th>`)}
          </tr>
        </thead>
        <tbody class="max-md:block">${body}</tbody>
      </table>
    </div>
  `;
}

export function filterChips(items: { label: string; count?: number; href: string; selected: boolean }[]) {
  return html`
    <nav class="flex flex-wrap gap-2" aria-label="Filter">
      ${items.map((i) => html`<a href=${i.href} class=${chipClass(i.selected)} aria-current=${i.selected ? 'page' : 'false'}>${i.label}${i.count !== undefined ? html`<span class="tabular-nums opacity-70">${i.count.toLocaleString('en-US')}</span>` : ''}</a>`)}
    </nav>
  `;
}

export function searchForm(action: string, q: string, placeholder: string, hidden: [string, string][] = []) {
  return html`
    <form action=${action} role="search" class="flex h-10 w-full max-w-[360px] items-center gap-2 rounded-control border border-line-strong bg-surface-1 px-3 focus-within:border-action-text">
      ${hidden.map(([k, v]) => html`<input type="hidden" name=${k} value=${v}>`)}
      <label for="admin-q" class="sr-only">${placeholder}</label>
      <input id="admin-q" name="q" type="search" .value=${q} placeholder=${placeholder} autocomplete="off" class="min-w-0 flex-1 border-0 bg-transparent text-body text-text outline-none placeholder:text-text-3">
    </form>
  `;
}

export function empty(text: string) {
  return html`<p class="rounded-lg border border-dashed border-line-strong px-5 py-8 text-center text-body text-text-2">${text}</p>`;
}

/** An admin write button. Viewers never get one; the relay refuses a viewer's key anyway. */
export function action(
  relay: string,
  op: Op,
  args: Args,
  label: string,
  opts: { tone?: 'primary' | 'danger' | 'outline' | 'tonal'; fields?: Field[]; confirm?: string; size?: 'sm' | 'md'; stay?: boolean } = {},
) {
  return html`<admin-action op=${op} args=${JSON.stringify(args)} label=${label} tone=${opts.tone ?? 'outline'} size=${opts.size ?? 'sm'} fields=${opts.fields ? JSON.stringify(opts.fields) : ''} confirm=${opts.confirm ?? ''} relay=${relay} ?stay=${opts.stay ?? false}></admin-action>`;
}

export function relayMissing() {
  return empty('Relay data is unavailable. Set DATA_DIR, and check that the relay is running.');
}
