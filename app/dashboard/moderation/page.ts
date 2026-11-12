import { html } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { badge } from '#lib/utils/ui.ts';
import { relayDB } from '#db/relay.server.ts';
import '#modules/admin/components/admin-action.ts';
import { bannedHashes, blacklist, whitelist } from '#modules/admin/queries/relay.server.ts';
import { requireStaff } from '#modules/admin/session.server.ts';
import { ago } from '#lib/utils/time.ts';
import { npubShort, short } from '#modules/admin/utils/format.ts';
import { profileHref } from '#modules/admin/utils/views.ts';
import { action, adminPage, empty, mono, panel, relayMissing, section } from '#modules/admin/utils/ui.ts';

export const metadata = { title: 'Moderation' };

const KIND_LABEL: Record<string, string> = { nostr: 'Nostr key', forge: 'Forge account', cert: 'Certificate' };

function shownId(kind: string, id: string) {
  if (kind === 'nostr') return npubShort(id);
  return kind === 'cert' ? short(id) : id;
}

export default function AdminModeration({ searchParams }: PageProps) {
  const session = requireStaff();
  if (!relayDB()) return adminPage('Moderation', '', relayMissing());
  const admin = session.role === 'admin';
  const relay = (process.env.CATALOG_PUBKEY ?? '').toLowerCase();
  const get = (k: string) => (typeof searchParams?.[k] === 'string' ? (searchParams[k] as string) : '');
  const kind = ['nostr', 'forge', 'cert'].includes(get('kind')) ? get('kind') : 'nostr';
  const app = get('app');
  const bans = blacklist();
  const hashes = bannedHashes();
  const allowed = whitelist();

  const banForm = admin ? panel(html`
    <h2 class="text-body-lg font-semibold">Ban a publisher</h2>
    <p class="mt-1 mb-4 text-body-sm leading-[1.55] text-text-2">The relay deletes their listings and refuses new events from them. Unbanning does not bring deleted listings back.</p>
    ${action(relay, 'ban', {}, 'Ban', {
      tone: 'danger',
      fields: [
        { name: 'kind', label: 'Kind', type: 'select', value: kind, options: [['nostr', 'Nostr key'], ['forge', 'Forge account'], ['cert', 'Signing certificate']] },
        { name: 'id', label: 'Key, account, or certificate', value: get('id'), placeholder: 'npub1…, github.com/user, or sha256' },
        { name: 'reason', label: 'Reason', value: app ? `Publisher of ${app}` : '', placeholder: 'Shown in the log' },
      ],
    })}
  `) : '';

  const deleteForm = admin ? panel(html`
    <h2 class="text-body-lg font-semibold">Delete an app</h2>
    <p class="mt-1 mb-4 text-body-sm leading-[1.55] text-text-2">The relay deletes the app's listing, releases, and files from every key. It does not stop the publisher from publishing it again; ban them for that. A deleted app does not come back.</p>
    ${action(relay, 'delete-app', {}, 'Delete', {
      tone: 'danger',
      confirm: 'Delete {app} and all its releases for good?',
      fields: [{ name: 'app', label: 'App id', value: app, placeholder: 'com.example.app' }],
    })}
  `) : '';

  const allowForm = admin ? panel(html`
    <h2 class="text-body-lg font-semibold">Whitelist a key</h2>
    <p class="mt-1 mb-4 text-body-sm leading-[1.55] text-text-2">A whitelisted key can publish without a web of trust score. A ban still wins.</p>
    ${action(relay, 'allow', {}, 'Whitelist', { tone: 'primary', fields: [{ name: 'id', label: 'Nostr key', placeholder: 'npub1… or hex' }] })}
  `) : '';

  const body = html`
    ${admin ? html`<div class="grid gap-4 lg:grid-cols-2">${banForm}${deleteForm}${allowForm}</div>` : ''}
    ${section(`Banned publishers (${bans.length})`, bans.length === 0 ? empty('Nobody is banned.') : html`
      <ul class="grid">
        ${bans.map((b) => html`
          <li class="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0" data-key=${`${b.kind}:${b.id}`}>
            <span class="min-w-0 flex-1">
              <span class="flex flex-wrap items-center gap-2">
                ${badge(KIND_LABEL[b.kind] ?? b.kind, 'neutral', 'sm')}
                ${b.kind === 'nostr' ? html`<a class="text-body font-semibold tabular-nums hover:underline" href=${profileHref(b.id)}>${shownId(b.kind, b.id)}</a>` : html`<b class="text-body font-semibold">${shownId(b.kind, b.id)}</b>`}
              </span>
              <small class="mt-1 block text-caption text-text-2">${b.reason}${b.created ? html` · <span class="text-text-3">${ago(b.created)}</span>` : ''}</small>
            </span>
            ${admin ? action(relay, 'unban', { kind: b.kind, id: b.id }, 'Unban', { confirm: 'Deleted listings stay deleted.' }) : ''}
          </li>
        `)}
      </ul>
    `)}
    ${section(`Banned files (${hashes.length})`, hashes.length === 0 ? empty('No file is banned.') : html`
      <ul class="grid">
        ${hashes.map((h) => html`
          <li class="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0" data-key=${h.hash}>
            <span class="min-w-0 flex-1">${mono(h.hash)}<small class="mt-1 block text-caption text-text-2">${h.reason}</small></span>
            ${admin ? action(relay, 'unban-hash', { hash: h.hash }, 'Allow again', { confirm: 'Allow this file in new events?' }) : ''}
          </li>
        `)}
      </ul>
    `)}
    ${section(`Whitelist (${allowed.length})`, allowed.length === 0 ? empty('No key is whitelisted.') : html`
      <ul class="grid">
        ${allowed.map((a) => html`
          <li class="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0" data-key=${a.id}>
            <a class="min-w-0 flex-1 text-body font-semibold tabular-nums hover:underline" href=${profileHref(a.id)}>${npubShort(a.id)}${a.created ? html` <small class="font-normal text-text-3">${ago(a.created)}</small>` : ''}</a>
            ${admin ? action(relay, 'disallow', { id: a.id }, 'Remove', { confirm: 'Remove from the whitelist?' }) : ''}
          </li>
        `)}
      </ul>
    `)}
  `;
  return adminPage('Moderation', 'Bans, banned files, and the publisher whitelist', body);
}
