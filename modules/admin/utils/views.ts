import { html } from '@webjsdev/core';
import '#components/copy-button.ts';
import { icon } from '#lib/utils/icons.ts';
import { npubEncode } from '#lib/utils/npub.ts';
import { badge, type BadgeTone, versionPill } from '#lib/utils/ui.ts';
import type { AppDetail, ArtifactsView, AssetView, C1View, IndexerApp, IndexerCert, IndexerRun, JobView, PublisherDetail, ReleaseView } from '../types.ts';
import { ago, day } from '#lib/utils/time.ts';
import { dur, npubShort, short } from './format.ts';
import { action, empty, facts, mono, panel, section } from './ui.ts';

/** What the viewer may do. Staff see the relay's data for every key; admins also get the writes. */
export interface Powers {
  admin: boolean;
  staff: boolean;
  relay: string;
}

export function appHref(id: string): string {
  return `/apps/${encodeURIComponent(id)}`;
}

export function profileHref(pubkey: string): string {
  return `/profile/${npubEncode(pubkey)}`;
}

function copy(value: string, label: string) {
  return html`<span class="inline-flex items-center gap-2">${mono(short(value))}<copy-button value=${value} label=${label}></copy-button></span>`;
}

function link(url: string) {
  return url ? html`<a href=${url} rel="noopener noreferrer" target="_blank" class="inline-flex items-center gap-1 break-all text-action-text hover:underline">${url}${icon('external', 'size-3.5')}</a>` : '';
}

export function proofBadge(p: C1View | null) {
  if (!p) return badge('No proof', 'neutral', 'sm');
  const tone = p.status === 'Active' ? 'verified' : p.status === 'Revoked' ? 'danger' : 'warning';
  return badge(`${p.status} · ${p.role}`, tone, 'sm');
}

function assetBlock(a: AssetView, can: Powers) {
  const stored = a.stored === '' ? '' : a.stored === 'served' ? badge('Stored', 'verified', 'sm') : a.stored === 'missing' ? badge('Not on Blossom', 'danger', 'sm') : badge(a.stored, 'warning', 'sm');
  return html`
    <li class="border-t border-line py-4 first:border-t-0 first:pt-0">
      <div class="flex flex-wrap items-center gap-2">
        <b class="text-body-sm font-semibold">${a.filename || a.variant || 'Asset'}</b>
        ${a.variant && a.filename ? badge(a.variant, 'neutral', 'sm') : ''}
        ${stored}
        ${a.banReason !== null ? badge('File banned', 'danger', 'sm') : ''}
        ${a.certBanned ? badge('Certificate banned', 'danger', 'sm') : ''}
      </div>
      <div class="mt-3">
        ${facts([
          ['File hash', a.hash ? copy(a.hash, 'Copy file hash') : ''],
          ['Version code', a.versionCode],
          ['Target SDK', a.targetSdk],
          ['Commit', a.commit ? mono(a.commit) : ''],
          ['Certificate', a.cert ? copy(a.cert, 'Copy certificate hash') : ''],
          ['Earlier certs', a.ancestors.length ? html`${a.ancestors.map((c) => html`<span class="block">${mono(short(c))}</span>`)}` : ''],
          ['Ban reason', a.banReason ?? ''],
          ['Download', link(a.url)],
        ])}
      </div>
      ${can.admin && a.banReason !== null ? html`
        <div class="mt-3 flex flex-wrap gap-2">
          ${action(can.relay, 'unban-hash', { hash: a.hash }, 'Allow this file again', { confirm: 'Allow this file in new events again?' })}
        </div>
      ` : ''}
    </li>
  `;
}

function releaseHead(rel: ReleaseView) {
  return html`
    <div class="flex flex-wrap items-center gap-2.5 text-body-sm">
      ${versionPill(rel.version || '?')}
      ${rel.channel && rel.channel !== 'main' ? badge(rel.channel, 'warning', 'sm') : ''}
      <span class="text-text-2">${day(rel.created)}</span>
      ${rel.missing ? badge(`${rel.missing} asset${rel.missing === 1 ? '' : 's'} missing`, 'warning', 'sm') : ''}
    </div>
  `;
}

/** The last enrich's plan/ok/degraded/fail block (steroid's quality_note),
 * one colored line per stage: a plan or a completed stage reads as text,
 * a fallback as a warning, and a failure as an error. An older note has no
 * prefix on its lines, so the run's own quality colors them. */
function reportLines(note: string, quality: ArtifactsView['quality']) {
  const lines = note.split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return '';
  const bare = quality === 'failed' ? 'text-danger' : quality === 'degraded' ? 'text-warning' : 'text-text-2';
  const toneOf = (line: string) => {
    if (line.startsWith('fail ')) return 'text-danger';
    if (line.startsWith('degraded ')) return 'text-warning';
    if (line.startsWith('plan ') || line === 'ok' || line.startsWith('ok ')) return 'text-text-2';
    return bare;
  };
  return html`${lines.map((line) => html`<span class="block ${toneOf(line)}">${line}</span>`)}`;
}

/**
 * The top of the record when the app's last enrich went wrong, so nobody has to
 * find it in the Enrichment section. A job that errored or fell back has the
 * full report, with the debug directory; failing that the stored note is the
 * same report from before this relay restarted. The text is a plain <pre>
 * beside a copy button, outside any link, so it can be selected.
 */
function enrichAlert(d: AppDetail, job: JobView | null) {
  const art = d.artifacts;
  const jobFailed = !!job && !job.running && !job.stopped && job.error !== '';
  const jobDegraded = !!job && !job.running && !job.stopped && /^\s*degraded /m.test(job.output);
  const quality = jobFailed ? 'failed' : jobDegraded ? 'degraded' : art?.quality === 'failed' || art?.quality === 'degraded' ? art.quality : '';
  if (!quality) return '';
  const fromJob = jobFailed || jobDegraded;
  const text = fromJob ? [job!.output, job!.error].map((s) => s.trim()).filter(Boolean).join('\n') : (art?.note ?? '').trim();
  const failed = quality === 'failed';
  return html`
    <div role="alert" class="mb-8 rounded-lg border ${failed ? 'border-danger' : 'border-warning'} bg-surface-1 p-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-body-lg font-semibold ${failed ? 'text-danger' : 'text-warning'}">${failed ? 'The last enrich failed' : 'The last enrich fell back'}</h2>
        ${text ? html`<copy-button value=${text} label="Copy the enrich report"></copy-button>` : ''}
      </div>
      <p class="mt-1 text-body-sm text-text-2">${fromJob ? 'From the enrich job on the relay.' : 'From the note stored with the enrichment.'}</p>
      <pre class="mt-3 max-h-80 cursor-text overflow-auto rounded-sm bg-canvas p-3 font-mono text-label leading-[1.5] whitespace-pre-wrap text-text-2 select-text">${text || 'The relay recorded no details.'}</pre>
    </div>
  `;
}

/** Enrichment bookkeeping the public page does not show: which file was read, and the raw security file. */
function artifactsBlock(d: AppDetail) {
  const art = d.artifacts;
  if (!art) return empty(d.hasArtifactsDB ? 'Not enriched yet.' : 'artifacts.db is not on this relay.');
  const book = facts([
    ['Read from', art.apk ? html`${mono(short(art.apk))} ${art.current ? badge('Release shown on the page', 'verified', 'sm') : badge('Not the release shown', 'warning', 'sm')}` : ''],
    ['Enrichment', art.quality === 'degraded' ? 'Degraded' : art.quality === 'failed' ? 'Failed' : art.quality === 'ok' ? 'Ok' : ''],
    ['Took', dur(art.took)],
    ['Report', reportLines(art.note, art.quality)],
    ['Search terms', art.queries.join(', ')],
    ['Vector', art.vector ? 'Yes' : ''],
    ['Icon', art.icon ? 'Yes' : ''],
  ]);
  if (!book && !art.rawSecurity) return '';
  return panel(html`
    ${book}
    ${art.rawSecurity ? html`
      <details class="mt-4 text-body-sm">
        <summary class="cursor-pointer font-medium text-text-2 hover:text-text">Raw security file</summary>
        <pre class="mt-2 max-h-80 overflow-auto rounded-sm bg-canvas p-3 text-label leading-[1.5] whitespace-pre-wrap text-text-2">${art.rawSecurity}</pre>
      </details>
    ` : ''}
  `);
}

const RUN_OUTCOMES: Record<string, [string, BadgeTone]> = {
  published: ['Published', 'verified'],
  pending: ['Pending', 'warning'],
  failed: ['Failed', 'danger'],
  identity_mismatch: ['Identity mismatch', 'danger'],
  no_new_release: ['No new release', 'neutral'],
};

function runBadge(outcome: string) {
  const [label, tone] = RUN_OUTCOMES[outcome] ?? [outcome, 'neutral' as BadgeTone];
  return badge(label, tone, 'sm');
}

function yaml(label: string, value: string) {
  if (!value || value === '{}') return '';
  return html`
    <details class="mt-3 text-body-sm">
      <summary class="w-fit cursor-pointer font-medium text-text-2 hover:text-text">${label}</summary>
      <pre class="mt-2 max-h-64 overflow-auto rounded-sm bg-canvas p-3 text-label leading-[1.5] whitespace-pre-wrap text-text-2">${value}</pre>
    </details>
  `;
}

function certBlock(c: IndexerCert) {
  const shown = c.others.slice(0, 8);
  const rest = c.others.length - shown.length;
  return html`
    <li class="border-t border-line py-4 first:border-t-0 first:pt-0">
      <div class="flex flex-wrap items-center gap-2">
        ${copy(c.hash, 'Copy certificate hash')}
        ${c.active ? badge('Active', 'verified', 'sm') : badge('Inactive', 'neutral', 'sm')}
      </div>
      <div class="mt-3">
        ${facts([
          ['Lineage', c.lineage.length ? html`${c.lineage.map((h) => html`<span class="block">${mono(short(h))}</span>`)}` : ''],
          ['Since', c.created ? `${day(c.created)} (${ago(c.created)})` : ''],
          ['Also signs', c.others.length ? html`${shown.map((id, i) => html`${i ? ', ' : ''}<a class="text-action-text hover:underline" href=${appHref(id)}>${id}</a>`)}${rest > 0 ? ` and ${rest} more` : ''}` : ''],
        ])}
      </div>
      ${c.sources.length ? html`
        <ul class="mt-3 grid gap-3">
          ${c.sources.map((s) => html`
            <li class="rounded-md border border-line px-3 py-2.5">
              <div class="flex flex-wrap items-center gap-2">
                ${link(s.url) || mono(s.url)}
                ${s.enabled ? '' : badge('Disabled', 'warning', 'sm')}
              </div>
              ${s.disableReason ? html`<p class="mt-1 text-caption text-text-3">${s.disableReason}</p>` : ''}
              ${yaml('Fetch config', s.config)}
            </li>
          `)}
        </ul>
      ` : html`<p class="mt-3 text-body-sm text-text-3">No source under this certificate.</p>`}
    </li>
  `;
}

function runRow(r: IndexerRun) {
  return html`
    <li class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-3 last:border-b-0">
      <span class="min-w-0 flex-1">
        <span class="block text-body-sm break-all text-text-2">${r.source || 'No source'}</span>
        ${r.error ? html`<small class="block break-words text-caption text-text-3">${r.errorClass ? `${r.errorClass}: ` : ''}${r.error}</small>` : ''}
      </span>
      ${runBadge(r.outcome)}
      <span class="w-20 text-right text-caption text-text-3">${ago(r.started)}</span>
    </li>
  `;
}

/** Certificates, sources, and recent checks. Null when indexer.db cannot be read. */
function indexerBlock(app: IndexerApp | null) {
  if (!app) return section('Indexer', empty('indexer.db is unavailable.'));
  if (!app.tracked) return section('Indexer', empty('The indexer does not track this app.'));
  const acked = app.failureAck > 0 && app.failureAck >= app.lastFailed;
  return html`
    ${section('Indexer', panel(html`
      <div class="mb-4 flex flex-wrap items-center gap-2">
        ${app.enabled ? badge('Enabled', 'verified', 'sm') : badge('Disabled', 'warning', 'sm')}
        ${app.disableReason ? html`<span class="text-body-sm text-text-2">${app.disableReason}</span>` : ''}
      </div>
      ${facts([
        ['Poll weight', String(app.pollWeight)],
        ['Added', app.created ? `${day(app.created)} (${ago(app.created)})` : ''],
        ['Last check', app.lastChecked ? ago(app.lastChecked) : 'Never'],
        ['Last publish', app.lastPublished ? ago(app.lastPublished) : 'Never'],
        ['Last failure', app.lastFailed ? html`${ago(app.lastFailed)}${acked ? html` <span class="text-text-3">· acknowledged</span>` : ''}` : ''],
      ])}
      ${yaml('Publish config', app.publishConfig)}
    `))}
    ${section(`Certificates (${app.certificates.length})`, app.certificates.length ? html`<ul class="grid">${app.certificates.map(certBlock)}</ul>` : empty('No certificate recorded.'))}
    ${section('Recent runs', app.runs.length ? html`<ul class="grid">${app.runs.map(runRow)}</ul>` : empty('No publish, failure, or mismatch recorded. Checks that found nothing new are not listed.'))}
  `;
}

/** Proof fields the public page does not show. An active owner proof is already in the verified dialog. */
function proofAside(d: AppDetail) {
  const p = d.proof;
  if (!p || (p.status === 'Active' && p.role === 'Owner' && !p.other && !p.reason)) return '';
  return panel(html`
    <h3 class="text-body-lg font-semibold">Certificate proof</h3>
    <div class="mt-3">
      ${facts([
        ['Status', p.status === 'Active' ? '' : badge(p.status, p.status === 'Revoked' ? 'danger' : 'warning', 'sm')],
        ['Role', p.role === 'Owner' ? '' : p.role],
        ['Delegate', p.other ? html`<a class="hover:underline" href=${profileHref(p.other)}>${npubShort(p.other)}</a>` : ''],
        ['Revoked', p.reason],
      ])}
    </div>
  `);
}

/** Staff record of one app. The public page already shows the package, author, version, size, and security report, so this keeps the indexer's tracking and the relay facts that page leaves out. */
export function appRelayView(d: AppDetail, can: Powers, job: JobView | null = null) {
  const l = d.listing;
  const p = d.publisher;
  const art = artifactsBlock(d);
  const proof = proofAside(d);
  const latestMarks = d.latest && (d.latest.channel !== 'main' || d.latest.missing > 0);
  const relay = l || d.latest || d.older.length > 0 || art || (d.events && d.events !== '[]') || p || proof;
  return html`
    ${enrichAlert(d, job)}
    ${!l || p?.banned ? html`
      <div class="mb-6 flex flex-wrap items-center gap-2">
        ${!l ? badge('Unlisted', 'neutral', 'sm') : ''}
        ${p?.banned ? badge('Publisher banned', 'danger', 'sm') : ''}
      </div>
    ` : ''}
    ${indexerBlock(d.indexer)}
    ${relay ? html`<div class="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="min-w-0">
        ${l ? section('Listing event', panel(facts([
          ['Event', copy(l.eventId, 'Copy event id')],
          ['Other listings', l.others ? `${l.others} older or from other keys` : ''],
        ]))) : ''}

        ${d.latest ? section('Files', panel(html`
          ${latestMarks ? html`<div class="mb-4 flex flex-wrap items-center gap-2">${d.latest.channel !== 'main' ? badge(d.latest.channel, 'warning', 'sm') : ''}${d.latest.missing ? badge(`${d.latest.missing} missing`, 'warning', 'sm') : ''}</div>` : ''}
          <ul>${d.latest.assets.map((a) => assetBlock(a, can))}</ul>
        `)) : ''}

        ${d.older.length ? section('Older releases', html`
          <ul class="grid">
            ${d.older.map((r) => html`<li class="border-b border-line py-3 last:border-b-0">${releaseHead(r)}</li>`)}
          </ul>
        `) : ''}

        ${art ? section('Enrichment', art) : ''}
        ${d.events && d.events !== '[]' ? html`
          <details class="mt-10 text-body-sm">
            <summary class="w-fit cursor-pointer font-medium text-text-2 hover:text-text">Events</summary>
            <pre class="mt-3 max-h-[599px] overflow-auto rounded-sm bg-canvas p-3 text-label leading-[1.5] whitespace-pre text-text-2">${d.events}</pre>
          </details>
        ` : ''}
      </div>
      <div class="grid content-start gap-6">
        ${p ? panel(html`
          <h3 class="text-body-lg font-semibold">Listing key</h3>
          <div class="mt-3">
            ${facts([
              ['Public key', copy(p.pubkey, 'Copy public key')],
              ['NIP-05', p.nip05],
              ['Status', p.banned ? badge('Banned', 'danger', 'sm') : ''],
            ])}
          </div>
        `) : ''}
        ${proof}
      </div>
    </div>` : ''}
  `;
}

/** The relay's record of one key: a ban mark, when there is one, and proofs beyond the current listings. */
export function profileRelayView(d: PublisherDetail) {
  return html`
    ${d.banned ? html`<div class="mb-4">${badge('Banned', 'danger', 'sm')}</div>` : ''}
    ${d.extra.length ? section('Other proofs', html`
      <p class="-mt-2 mb-4 text-body-sm text-text-2">Proofs for certificates that do not sign this key's current listings.</p>
      <ul class="grid gap-3">
        ${d.extra.map((p) => html`<li>${panel(html`
          <div class="flex flex-wrap items-center gap-2">${mono(short(p.cert))}${proofBadge(p)}</div>
          <div class="mt-3">
            ${facts([
              [p.role === 'Owner' ? 'Delegate' : 'Owner', p.other ? html`<a class="hover:underline" href=${profileHref(p.other)}>${npubShort(p.other)}</a>` : ''],
              ['Expires', p.expiry ? day(p.expiry) : ''],
              ['Revoked', p.reason],
              ['Signs', p.apps.length ? html`${p.apps.map((a, i) => html`${i ? ', ' : ''}<a class="text-action-text hover:underline" href=${appHref(a.id)}>${a.name}</a>`)}` : 'No app on this relay'],
            ])}
          </div>
        `)}</li>`)}
      </ul>
    `) : ''}
  `;
}
