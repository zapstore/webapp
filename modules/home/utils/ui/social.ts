import { html } from '@webjsdev/core';
import { DEVELOPERS_URL } from '#lib/links.ts';
import { avatar } from '#lib/utils/avatar.ts';
import { icon } from '#lib/utils/icons.ts';
import { CONTAINER, appTile, buttonClass } from '#lib/utils/ui.ts';
import type { ActivityItem, StackCard } from '#modules/apps/types.ts';
import { satsLabel } from '#modules/apps/utils/format.ts';
import { stackHref } from '#modules/apps/utils/ui/browse.ts';
import type { SocialData } from '#modules/home/types.ts';

const COUNT = new Intl.NumberFormat('en-US');
const SHORT_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const plural = (n: number, word: string) => `${COUNT.format(n)} ${word}${n === 1 ? '' : 's'}`;

/** The three tiles read the catalog database, as Latest releases does: real zaps, comments and stacks, with their totals. */
export function social(data: SocialData) {
  const { totals } = data;
  return html`
    <section id="social" class="lp-tone-b bg-lines py-24 md:py-32" aria-labelledby="social-heading">
      <div class="${CONTAINER} grid justify-items-center text-center">
        <h2 id="social-heading" class="lp-section-title"><span class="block">Where people who use apps</span> <span class="mark block">meet the people who make them</span></h2>
        <p class="lp-lead mt-6 max-w-[46ch]">Sign in when you want to zap, ask or share. Developers get paid directly and hear from the people running their apps.</p>
      </div>
      <div class="${CONTAINER} mt-10 grid gap-4 md:mt-14 md:grid-cols-2 lg:grid-cols-3">
        <figure class="lp-tile">
          <figcaption><h3>Zap the developer</h3><p>Every zap goes straight to them. Zapstore takes no cut.</p>${totals.zaps ? html`<small class="lp-tile-fig">${plural(totals.zaps, 'zap')} · ${satsLabel(totals.sats)}</small>` : ''}</figcaption>
          <ul class="lp-rows" aria-label="Recent zaps">
            ${data.zaps.map(zapRow)}
          </ul>
        </figure>
        <figure class="lp-tile">
          <figcaption><h3>Ask, report, hear back</h3><p>Comments reach the developer, and they answer.</p>${totals.comments ? html`<small class="lp-tile-fig">${plural(totals.comments, 'comment')}</small>` : ''}</figcaption>
          <ul class="lp-rows lp-comments" aria-label="Recent comments">
            ${data.comments.map(commentRow)}
          </ul>
        </figure>
        <figure class="lp-tile md:col-span-2 lg:col-span-1">
          <figcaption><h3>Share stacks with friends</h3><p>Curated sets of apps anyone can install in one go.</p>${totals.stacks ? html`<small class="lp-tile-fig">${plural(totals.stacks, 'stack')}</small>` : ''}</figcaption>
          <ul class="lp-rows" aria-label="Catalog stacks">
            ${data.stacks.map(stackRow)}
          </ul>
        </figure>
      </div>
      <div class="${CONTAINER} mt-10 flex justify-center md:mt-12">
        <a href=${DEVELOPERS_URL} class=${buttonClass('outline', 'lg')}>Zapstore for developers</a>
      </div>
    </section>
  `;
}

function zapRow(z: ActivityItem) {
  return html`
    <li class="lp-row" data-key=${z.id}>${appTile(z.app, 34)}<div><b>${z.app.name}</b><q>${z.text}</q></div><span class="lp-zap">${icon('zap', 'size-3.5')}${COUNT.format(z.sats)}</span></li>
  `;
}

function commentRow(c: ActivityItem) {
  return html`
    <li class="lp-row" data-key=${c.id}>
      ${appTile(c.app, 34)}
      <div><b>${c.app.name}</b><q>${c.text}</q></div>
      <time datetime=${new Date(c.createdAt * 1000).toISOString()}>${SHORT_DATE.format(new Date(c.createdAt * 1000))}</time>
    </li>
  `;
}

function stackRow(s: StackCard) {
  const more = s.count - s.apps.length;
  return html`
    <li class="lp-stack" data-key=${s.eventId}>
      <a href=${stackHref(s)} class="block">
        <div class="lp-stack-head"><b>${s.name}</b><span>${avatar(s.curator.name, s.curator.picture, 18)}${s.curator.name} · ${plural(s.count, 'app')}</span></div>
        <div class="lp-stack-icons">
          ${s.apps.map((app) => appTile(app, 34))}
          ${more > 0 ? html`<span>+${more}</span>` : ''}
        </div>
      </a>
    </li>
  `;
}
