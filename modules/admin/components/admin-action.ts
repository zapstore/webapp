import { WebComponent, html, signal } from '@webjsdev/core';
import { buttonClass } from '#lib/utils/ui.ts';
import { pubkeyFrom } from '#lib/utils/npub.ts';
import { restoreSigner, signAs } from '#lib/utils/nostr/signer.ts';
import { checkArgs, cleanArgs, commandTemplate, isOp, type Arg, type Args } from '../utils/command.ts';

export interface Field {
  name: Arg;
  label: string;
  type?: 'text' | 'select';
  options?: [string, string][];
  placeholder?: string;
  value?: string;
  required?: boolean;
}

type State = 'idle' | 'open' | 'confirm' | 'busy' | 'done';

const TONES: Record<string, string> = {
  danger: 'border-transparent bg-danger-fill text-on-danger-fill hover:bg-danger-fill-hover',
};

/**
 * One admin write. With `stay` the page is not reloaded; the caller listens for the
 * bubbling `admin-done` event, whose detail is the relay's reply. The paired signer signs the exact command; the server
 * forwards it to relay.sock, and the relay checks the key and the tags again.
 */
class AdminAction extends WebComponent({
  op: String,
  args: String,
  label: String,
  tone: String,
  size: String,
  fields: String,
  confirm: String,
  relay: String,
  stay: Boolean,
}) {
  private state = signal<State>('idle');
  private error = signal('');
  private pairing = signal(false);
  private message = signal('');
  private values = signal<Args>({});

  constructor() {
    super();
    this.op = '';
    this.args = '{}';
    this.label = '';
    this.tone = 'outline';
    this.size = 'sm';
    this.fields = '';
    this.confirm = '';
    this.relay = '';
    this.stay = false;
  }

  private fieldList(): Field[] {
    try {
      return this.fields ? JSON.parse(this.fields) : [];
    } catch {
      return [];
    }
  }

  private fixedArgs(): Args {
    try {
      return JSON.parse(this.args || '{}');
    } catch {
      return {};
    }
  }

  private start() {
    this.error.set('');
    this.pairing.set(false);
    this.message.set('');
    const fields = this.fieldList();
    if (fields.length > 0) {
      const initial: Args = {};
      for (const f of fields) initial[f.name] = f.value ?? f.options?.[0]?.[0] ?? '';
      this.values.set(initial);
      this.state.set('open');
    } else if (this.confirm) {
      this.state.set('confirm');
    } else {
      void this.run();
    }
  }

  private set(name: Arg, value: string) {
    this.values.set({ ...this.values.get(), [name]: value });
  }

  /** The fixed arguments plus the form values, cleaned the way they are signed. */
  private commandArgs(): Args {
    const args = cleanArgs({ ...this.fixedArgs(), ...this.values.get() });
    if (args.id && (this.op === 'allow' || this.op === 'disallow' || args.kind === 'nostr')) args.id = pubkeyFrom(args.id) || args.id;
    return args;
  }

  private problem(args: Args): string {
    if (!isOp(this.op)) return '';
    const text = checkArgs(this.op, args);
    return text && text.charAt(0).toUpperCase() + text.slice(1) + '.';
  }

  /** A form with a confirmation checks its values, then asks before it signs. */
  private submit(e: Event) {
    e.preventDefault();
    if (!this.confirm) return void this.run();
    const problem = this.problem(this.commandArgs());
    this.error.set(problem);
    if (!problem) this.state.set('confirm');
  }

  /** The confirmation text, with {name} replaced by the value typed into that field. */
  private confirmText(): string {
    const args = this.commandArgs();
    return this.confirm.replace(/\{(\w+)\}/g, (_, name: string) => args[name as Arg] ?? '');
  }

  private async run(e?: Event) {
    e?.preventDefault();
    if (!isOp(this.op) || this.state.get() === 'busy') return;
    const args = this.commandArgs();
    const problem = this.problem(args);
    if (problem) {
      this.error.set(problem);
      return;
    }
    const back = this.state.get();
    this.state.set('busy');
    this.error.set('');
    this.pairing.set(false);
    let restored: Awaited<ReturnType<typeof restoreSigner>> = null;
    try {
      restored = await restoreSigner();
      if (!restored) {
        this.pairing.set(true);
        this.state.set(back === 'busy' ? 'idle' : back);
        return;
      }
      const event = await signAs(restored.signer, restored.user, commandTemplate(this.relay, this.op, args));
      const res = await fetch('/dashboard/api/action', { method: 'POST', body: JSON.stringify(event), headers: { 'content-type': 'application/json' } });
      const reply = await res.json().catch(() => ({ ok: false, error: 'The server sent an invalid reply.' }));
      if (!reply.ok) throw new Error(reply.error || 'The relay refused the command.');
      this.dispatchEvent(new CustomEvent('admin-done', { bubbles: true, detail: reply }));
      if (this.stay) {
        this.state.set('idle');
      } else {
        this.message.set(reply.message || 'Done.');
        this.state.set('done');
        setTimeout(() => location.reload(), 900);
      }
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : String(err));
      this.state.set(back === 'busy' ? 'idle' : back);
    } finally {
      restored?.signer.close();
    }
  }

  private buttonCls(variant = this.tone) {
    const size = this.size === 'md' ? 'md' : 'sm';
    if (TONES[variant]) return buttonClass('tonal', size, TONES[variant]);
    return buttonClass(variant === 'primary' ? 'primary' : variant === 'tonal' ? 'tonal' : 'outline', size);
  }

  render() {
    const state = this.state.get();
    const error = this.error.get();
    return html`
      ${state === 'idle' ? html`<button type="button" class=${this.buttonCls()} @click=${() => this.start()}>${this.label}</button>` : ''}
      ${state === 'confirm' ? html`
        <span class="inline-flex flex-wrap items-center gap-2">
          <span class="text-body-sm text-text-2">${this.confirmText()}</span>
          <button type="button" class=${this.buttonCls()} @click=${() => this.run()}>${this.label}</button>
          <button type="button" class=${this.buttonCls('outline')} @click=${() => this.state.set(this.fieldList().length > 0 ? 'open' : 'idle')}>Cancel</button>
        </span>
      ` : ''}
      ${state === 'open' ? this.form() : ''}
      ${state === 'busy' ? html`<span class="text-body-sm text-text-2" aria-live="polite">Approve in your signer…</span>` : ''}
      ${state === 'done' ? html`<span class="text-body-sm text-text" aria-live="polite">${this.message.get()}</span>` : ''}
      ${this.pairing.get() ? html`<p role="alert" class="mt-2 text-body-sm text-danger">No signer is paired in this browser. <a href="/sign-in" class="underline">Sign in again</a> to sign admin actions.</p>` : ''}
      ${error ? html`<p role="alert" class="mt-2 text-body-sm text-danger">${error}</p>` : ''}
    `;
  }

  private form() {
    const values = this.values.get();
    return html`
      <form class="grid gap-3 rounded-md border border-line bg-surface-1 p-4" @submit=${(e: Event) => this.submit(e)}>
        ${this.fieldList().map((f) => {
          const id = `${this.op}-${f.name}`;
          const input = f.type === 'select'
            ? html`<select id=${id} class="h-10 rounded-control border border-line-strong bg-surface-2 px-3 text-body text-text" @change=${(e: Event) => this.set(f.name, (e.target as HTMLSelectElement).value)}>
                ${(f.options ?? []).map(([value, label]) => html`<option value=${value} ?selected=${values[f.name] === value}>${label}</option>`)}
              </select>`
            : html`<input id=${id} type="text" autocomplete="off" spellcheck="false" ?required=${f.required ?? false} placeholder=${f.placeholder ?? ''} .value=${values[f.name] ?? ''} @input=${(e: Event) => this.set(f.name, (e.target as HTMLInputElement).value)} class="h-10 min-w-0 rounded-control border border-line-strong bg-surface-2 px-3 text-body text-text outline-none placeholder:text-text-3 focus:border-action-text">`;
          return html`<label for=${id} class="grid gap-1.5 text-body-sm font-medium text-text-2">${f.label}${input}</label>`;
        })}
        <div class="flex flex-wrap gap-2">
          <button type="submit" class=${this.buttonCls()}>${this.label}</button>
          <button type="button" class=${this.buttonCls('outline')} @click=${() => this.state.set('idle')}>Cancel</button>
        </div>
      </form>
    `;
  }
}
AdminAction.register('admin-action');
