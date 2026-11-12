import { WebComponent, html, signal } from '@webjsdev/core';
import { npubEncode, shortNpub } from '#lib/utils/npub.ts';
import type { JobView } from '../types.ts';
import './admin-action.ts';

const POLL_MS = 2000;

function elapsed(job: JobView): string {
  const end = job.running ? Math.floor(Date.now() / 1000) : job.finished;
  const s = Math.max(0, end - job.started);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

/** An enrich job's report has a `degraded` line when a stage fell back
 * instead of failing outright (steroid/internal/catalog/report.go). */
function hasDegraded(job: JobView): boolean {
  return job.kind === 'enrich' && /^\s*degraded /m.test(job.output);
}

/** Enrich and seal jobs the relay is running. Polls while one runs. */
class AdminJobs extends WebComponent({ kind: String, target: String, jobs: String, admin: Boolean, relay: String }) {
  private list = signal<JobView[]>([]);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.kind = '';
    this.target = '';
    this.jobs = '[]';
    this.admin = false;
    this.relay = '';
  }

  connectedCallback() {
    super.connectedCallback();
    try {
      this.list.set(JSON.parse(this.jobs));
    } catch {
      this.list.set([]);
    }
    this.schedule();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.timer);
  }

  private schedule() {
    clearTimeout(this.timer);
    if (this.list.get().some((j) => j.running)) this.timer = setTimeout(() => this.poll(), POLL_MS);
  }

  private async poll() {
    const query = new URLSearchParams();
    if (this.kind) query.set('kind', this.kind);
    if (this.target) query.set('target', this.target);
    try {
      const res = await fetch(`/dashboard/api/jobs?${query}`, { cache: 'no-store' });
      const reply = await res.json();
      if (reply.ok && Array.isArray(reply.jobs)) this.list.set(reply.jobs);
    } catch {
      // Keep the last list; the next tick tries again.
    }
    this.schedule();
  }

  render() {
    const jobs = this.list.get();
    if (jobs.length === 0) return html`<p class="text-body-sm text-text-3">No jobs since the relay started.</p>`;
    return html`
      <ul class="grid gap-3">
        ${jobs.map((j) => { const degraded = !j.running && !j.stopped && !j.error && hasDegraded(j); return html`
          <li class="rounded-md border border-line bg-surface-1 p-4" data-key=${String(j.id)}>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-body-sm">
              <b class="font-semibold text-text">${j.kind === 'seal' ? 'Seal' : 'Enrich'} ${j.target}</b>
              <span class="${j.running ? 'text-action-text' : j.error ? 'text-danger' : j.stopped ? 'text-text-2' : degraded ? 'text-warning' : 'text-verified'}">
                ${j.running ? 'Running' : j.stopped ? 'Stopped' : j.error ? 'Failed' : degraded ? 'Degraded' : 'Finished'} · ${elapsed(j)}
              </span>
              <span class="text-text-3">by ${j.by ? shortNpub(npubEncode(j.by) || j.by) : 'operator'}</span>
              ${this.admin && j.running ? html`<span class="ml-auto"><admin-action op="cancel" args=${JSON.stringify({ job: String(j.id) })} label="Stop" relay=${this.relay}></admin-action></span>` : ''}
            </div>
            ${j.note ? html`<p class="mt-2 text-body-sm text-text-2">${j.note}</p>` : ''}
            ${j.output || j.error ? html`<pre class="mt-3 max-h-64 overflow-auto rounded-sm bg-canvas p-3 font-mono text-label leading-[1.5] whitespace-pre-wrap text-text-2">${j.error ? `${j.output}\n${j.error}`.trim() : j.output}</pre>` : ''}
          </li>
        `; })}
      </ul>
    `;
  }
}
AdminJobs.register('admin-jobs');
