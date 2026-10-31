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
