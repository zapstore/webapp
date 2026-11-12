import { WebComponent, html, signal } from '@webjsdev/core';
import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { OVERLAY, OVERLAY_SCROLL, buttonClass, closeButton } from '#lib/utils/ui.ts';
import '#modules/apps/components/zap-dialog.ts';
import { ZAP_ID, openZap } from '#modules/apps/components/zap-dialog.ts';
import { parseAnchor } from '#modules/apps/social-tags.ts';
import type { SocialState } from '#modules/apps/types.ts';
import { compactSats, satsLabel } from '#modules/apps/utils/format.ts';
import { idle } from '#modules/apps/utils/lazy.ts';

const LIST = 'zappers-list';
/** Faces beside the total before a "…" circle stands for the rest. */
const FACES = 5;

interface Zapper {
  name: string;
  picture: string;
  npub: string;
  sats: number;
}

/** Everyone who zapped, biggest first, from the zap entries of the feed. */
function zappersOf(s: SocialState | null): Zapper[] {
  const by = new Map<string, Zapper>();
  for (const entry of s?.feed ?? []) {
    if (entry.sats <= 0) continue;
    const key = entry.npub || entry.author;
    const known = by.get(key);
    if (known) known.sats += entry.sats;
    else by.set(key, { name: entry.author, picture: entry.avatar, npub: entry.npub, sats: entry.sats });
  }
  return [...by.values()].sort((a, b) => b.sats - a.sats);
}

/**
 * The zap row of the app page: what people have given, as the total, "from", and the zappers' faces, biggest first with
 * the first ringed in amber. It opens the full list. The Zap button opens the zap dialog and is there before anyone has zapped. The relay code loads when the browser is idle, as for the comments.
 */
class AppZaps extends WebComponent({ ident: String, coordinates: String, lists: String, recipients: String, relay: String, anchor: String, payee: String, catalog: Boolean, name: String }) {
  private state = signal<SocialState | null>(null);
  private stop: (() => void) | undefined;
  private gone = false;

  constructor() {
    super();
    this.ident = '';
    this.coordinates = '';
    this.lists = '';
    this.recipients = '';
    this.relay = '';
    this.anchor = '';
    this.payee = '';
    this.catalog = false;
    this.name = '';
  }

  connectedCallback() {
    super.connectedCallback();
    this.gone = false;
    const coordinates = this.coordinates.split(',').filter(Boolean);
    if (!coordinates.length) return;
    const source = {
      relay: this.relay || CATALOG_RELAY_URL,
      ident: this.ident,
      coordinates,
      lists: this.lists.split(',').filter(Boolean),
      recipients: this.recipients.split(',').filter(Boolean),
    };
    idle().then(() => import('../utils/social.ts')).then((social) => {
      if (!this.gone) this.stop = social.openSocial(source, (state) => this.state.set(state));
    }, () => {});
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.gone = true;
    this.stop?.();
    this.stop = undefined;
  }

  render() {
    const s = this.state.get();
    const zappers = zappersOf(s);
    const canZap = parseAnchor(this.anchor) !== null && this.payee !== '';
    const zap = canZap ? html`
      <button type="button" class=${buttonClass('outline', 'md', 'shrink-0')} aria-haspopup="dialog" aria-controls=${ZAP_ID} @click=${() => openZap()}>${icon('zap', 'size-4 text-warning')}Zap</button>
      <zap-dialog anchor=${this.anchor} payee=${this.payee} ?catalog=${this.catalog} name=${this.name}></zap-dialog>` : '';
    if (!zappers.length || !s) return canZap ? html`<div class="mt-6">${zap}</div>` : html``;
    const total = Math.max(s.sats, zappers.reduce((sum, z) => sum + z.sats, 0));
    const faces = zappers.filter((z) => z.picture).slice(0, FACES);
    const more = zappers.length - faces.length;
    return html`
      <div class="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      ${zap}
      <button type="button" popovertarget=${LIST}
        class="flex min-h-12 max-w-full cursor-pointer items-center gap-2 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-text">
        <b class="text-body font-bold whitespace-nowrap tabular-nums">${satsLabel(total)}</b>
        ${faces.length ? html`<span class="text-body-sm text-text-2">from</span>` : ''}
        <span class="flex items-center" aria-hidden="true">
          ${faces.map((z, i) => html`<span class="relative -ml-2 rounded-full ring-2 ${i === 0 ? 'ring-warning' : 'ring-canvas'} first:ml-0" style=${`z-index:${faces.length - i}`}>${avatar(z.name, z.picture, 28)}</span>`)}
          ${more > 0 ? html`<span class="relative -ml-2 grid size-7 place-items-center rounded-full bg-surface-3 text-label leading-none text-text-2 ring-2 ring-canvas" title=${`${more} more`}>…</span>` : ''}
        </span>
        <span class="sr-only">${plural(zappers.length)}. Show everyone.</span>
      </button>
      </div>
      <div id=${LIST} popover aria-labelledby="zappers-heading" class="w-[min(100%_-_24px,460px)] ${OVERLAY}">
        <div class="flex shrink-0 items-center gap-3 border-b border-line px-5 py-4">
          <h2 id="zappers-heading" class="min-w-0 truncate text-title-4">Zapped by ${plural(zappers.length)}</h2>
          ${closeButton(LIST, 'ml-auto')}
        </div>
        <ul class="max-h-[min(60dvh,520px)] px-2 py-2 ${OVERLAY_SCROLL}">
          ${zappers.map((z) => html`
            <li>
              <a href=${z.npub ? `/profile/${z.npub}` : '#'} class="flex min-h-12 items-center gap-3 rounded-md px-3 py-2 transition-colors duration-140 hover:bg-surface-2">
                ${avatar(z.name, z.picture, 32)}
                <span class="min-w-0 flex-1 truncate text-body font-medium">${z.name}</span>
                <span class="shrink-0 text-body-sm text-text-2 tabular-nums">${compactSats(z.sats)} ${z.sats === 1 ? 'sat' : 'sats'}</span>
              </a>
            </li>
          `)}
        </ul>
      </div>
    `;
  }
}
AppZaps.register('app-zaps');

function plural(n: number): string {
  return `${n} ${n === 1 ? 'person' : 'people'}`;
}
