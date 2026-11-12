import { WebComponent, html, signal } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';
import type { AppDetail, JobView } from '../types.ts';
import { relayRead } from '../utils/account.ts';
import { action } from '../utils/ui.ts';
import { appRelayView, type Powers } from '../utils/views.ts';
import { relayFrame } from './relay-frame.ts';
import './admin-action.ts';
import './admin-publish.ts';

interface AppReply extends Powers {
  detail: AppDetail;
}

type Reply = { data: AppReply | null; error: string };

/** The admin bar and the full record read the same response once per page. */
const reads = new Map<string, Promise<Reply>>();

function read(ident: string): Promise<Reply> {
  let pending = reads.get(ident);
  if (!pending) {
    pending = relayRead<AppReply>(`/dashboard/api/app/${encodeURIComponent(ident)}`);
    reads.set(ident, pending);
  }
  return pending;
}

/**
 * The relay's record of an app, for admins. The page
 * around it is cached and public, so this fetches after load. With `status`
 * an admin sees an Enrich button and a Publish button (when the indexer tracks the app) beside the release date, with a warning mark
 * only when the app has no enrichment. Without it, the full record at the foot.
 * With `missing` the app is not in the catalog and this is the whole page for those who may see it.
 */
class AppExtras extends WebComponent({ ident: String, missing: Boolean, status: Boolean }) {
  private data = signal<AppReply | null>(null);
  private error = signal('');
  private job = signal<JobView | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Set once this page has seen the job run, so its finish reloads the record. */
  private watching = false;

  constructor() {
    super();
    this.ident = '';
    this.missing = false;
    this.status = false;
  }

  async connectedCallback() {
    super.connectedCallback();
    if (!this.ident) return;
    const { data, error } = await read(this.ident);
    this.data.set(data);
    this.error.set(error);
    if (data?.admin) void this.pollJob();
    if (data && this.missing) {
      document.title = `${data.detail.title} — not in the catalog`;
      document.querySelector('[data-public-not-found]')?.setAttribute('hidden', '');
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.timer);
  }

  /** The newest enrich job for this app. While it runs, ask again every two seconds; when it ends, the bar reloads the page so the record shows how it went, failure included. The record reads the job too, for the report on top of it. */
  private async pollJob() {
    clearTimeout(this.timer);
    let list: JobView[] = [];
    try {
      const res = await fetch(`/dashboard/api/jobs?kind=enrich&target=${encodeURIComponent(this.ident)}`, { cache: 'no-store' });
      const reply = await res.json();
      if (reply.ok && Array.isArray(reply.jobs)) list = reply.jobs;
    } catch {
      // Keep the last view; the next tick tries again.
    }
    const latest = list.reduce<JobView | null>((a, j) => (!a || j.id > a.id ? j : a), null) ?? this.job.get();
    this.job.set(latest);
    if (latest?.running) {
      if (this.status) this.watching = true;
      this.timer = setTimeout(() => void this.pollJob(), 2000);
    } else if (this.status && this.watching && latest && !latest.stopped) {
      this.watching = false;
      location.reload();
    } else {
      this.watching = false;
    }
  }

  render() {
    const d = this.data.get();
    if (this.status) {
      if (!d?.admin) return html``;
      return html`
        <span class="inline-flex flex-wrap items-center gap-2">
          ${enrichButton(d, this.job.get(), () => { this.watching = true; void this.pollJob(); })}
          <admin-publish app=${d.detail.id}></admin-publish>
        </span>
      `;
    }
    if (!d) return this.error.get() ? html`<p class="${CONTAINER} py-6 text-body-sm text-text-2">${this.error.get()}</p>` : html``;
    const view = appRelayView(d.detail, d, this.job.get());
    if (!this.missing) return relayFrame(d, 'Your app', view);
    return html`
      <div class="${CONTAINER} pt-10 pb-16">
        <p class="text-body-sm font-medium text-warning">Not in the Zapstore catalog</p>
        <div class="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 class="text-title-1">${d.detail.title}</h1>
          ${d.admin ? html`
            <span class="inline-flex flex-wrap items-center gap-2">
              ${d.detail.listing ? action(d.relay, 'enrich', { app: d.detail.id }, 'Enrich', { tone: 'primary' }) : ''}
              <admin-publish app=${d.detail.id}></admin-publish>
            </span>
          ` : ''}
        </div>
        <p class="mt-2 mb-8 max-w-[640px] text-body leading-[1.55] text-text-2">The relay has events for this app id, but the catalog does not show it. Only admins see this page.</p>
        ${view}
      </div>
    `;
  }
}
AppExtras.register('app-extras');

/** The Enrich button for an admin. The warning mark shows only when the app has no enrichment. While a job runs it says so, and the page reloads when the job finishes. */
function enrichButton(r: AppReply, job: JobView | null, started: () => void) {
  const d = r.detail;
  if (!d.listing) return html``;
  const warn = d.artifacts ? '' : html`<span aria-hidden="true">⚠️</span>`;
  if (job?.running) return html`<span class="inline-flex items-center gap-1.5 text-body-sm ${d.artifacts ? 'text-action-text' : 'text-warning'}">${warn} Enriching…</span>`;
  const failed = !!job && !job.stopped && job.error !== '';
  const failedNow = failed || d.artifacts?.quality === 'failed';
  return html`
    <span class="inline-flex items-center gap-1.5">
      ${warn}
      <span @admin-done=${started}>${action(r.relay, 'enrich', { app: d.id }, 'Enrich', { tone: 'primary', stay: true })}</span>
      ${failedNow ? html`<a href="#relay-view" class="text-body-sm font-medium text-danger hover:underline">Enrich failed: see the report</a>` : ''}
    </span>
  `;
}
