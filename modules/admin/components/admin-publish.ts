import { WebComponent, html, signal } from '@webjsdev/core';
import { buttonClass } from '#lib/utils/ui.ts';
import type { IndexerJob } from '../types.ts';

const POLL_MS = 2000;

const OUTCOMES: Record<string, string> = {
  published: 'Published',
  pending: 'Pending: the relay has not listed it yet',
  no_new_release: 'No new release',
  identity_mismatch: 'Identity mismatch',
  failed: 'Failed',
};

/**
 * Forces the indexer to check an app and publish a new release. The indexer
 * answers at once and keeps working, so this follows the job every two seconds.
 * It shows nothing unless the indexer tracks the app. A finished job is
 * reported only on the page that started it, and a published one reloads the
 * page for the new release.
 */
class AdminPublish extends WebComponent({ app: String }) {
  private tracked = signal(false);
  private job = signal<IndexerJob | null>(null);
  private error = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Set once this page started or saw the job run, so its finish is reported. */
  private watching = false;

  constructor() {
    super();
    this.app = '';
  }

  async connectedCallback() {
    super.connectedCallback();
    if (this.app) await this.poll();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.timer);
  }

  private async poll() {
    clearTimeout(this.timer);
    try {
      const res = await fetch(`/dashboard/api/indexer?app=${encodeURIComponent(this.app)}`, { cache: 'no-store' });
      const reply = await res.json();
      if (reply.ok) {
        this.tracked.set(Boolean(reply.tracked));
        if (reply.job) this.follow(reply.job);
      }
    } catch {
      // Keep the last view; the next tick tries again.
    }
    if (this.job.get()?.running) this.timer = setTimeout(() => void this.poll(), POLL_MS);
  }

  private follow(job: IndexerJob) {
    if (job.running) {
      this.watching = true;
      this.job.set(job);
    } else if (this.watching) {
      this.watching = false;
      this.job.set(job);
      if (job.outcome === 'published') location.reload();
    }
  }

  private async start() {
    this.error.set('');
    this.job.set(null);
    try {
      const res = await fetch('/dashboard/api/indexer', {
        method: 'POST',
        body: JSON.stringify({ app: this.app }),
        headers: { 'content-type': 'application/json' },
      });
      const reply = await res.json().catch(() => ({ ok: false, error: 'The server sent an invalid reply.' }));
      if (!reply.ok) throw new Error(reply.error || 'The indexer refused the command.');
      this.watching = true;
      if (reply.job) this.job.set(reply.job);
      void this.poll();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : String(err));
    }
  }

  render() {
    if (!this.tracked.get()) return html``;
    const job = this.job.get();
    const error = this.error.get();
    if (job?.running) return html`<span class="inline-flex items-center gap-1.5 text-body-sm text-action-text" aria-live="polite">Publishing…</span>`;
    return html`
      <span class="inline-flex flex-wrap items-center gap-2">
        <button type="button" class=${buttonClass('outline', 'sm')} title="Check the release source now and publish a new release" @click=${() => this.start()}>Publish</button>
        ${job ? html`<span class="max-w-[449px] truncate text-body-sm ${['published', 'pending', 'no_new_release'].includes(job.outcome ?? '') ? 'text-text-2' : 'text-danger'}" title=${job.error ?? ''} aria-live="polite">${OUTCOMES[job.outcome ?? ''] ?? 'Nothing was checked'}${job.error ? `: ${job.error}` : ''}</span>` : ''}
        ${error ? html`<span role="alert" class="text-body-sm text-danger">${error}</span>` : ''}
      </span>
    `;
  }
}
AdminPublish.register('admin-publish');
