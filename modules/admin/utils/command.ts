import type { EventTemplate, NostrEvent } from '#lib/utils/nostr/event.ts';

// One admin write on relay.sock. The browser signs the tags below; the
// relay rebuilds them from the command it receives and refuses any mismatch.
// Keep in step with relay/pkg/policy/command.go.

export const AUTH_KIND = 27235;

export type Op = 'ban' | 'unban' | 'unban-hash' | 'allow' | 'disallow' | 'seal' | 'delete-bundle' | 'delete-app' | 'enrich' | 'cancel';
export type Arg = 'kind' | 'id' | 'reason' | 'hash' | 'filter' | 'from' | 'to' | 'app' | 'note' | 'job';
export type Args = Partial<Record<Arg, string>>;

interface Spec {
  required: Arg[];
  optional: Arg[];
}

export const OPS: Record<Op, Spec> = {
  ban: { required: ['kind', 'id', 'reason'], optional: [] },
  unban: { required: ['kind', 'id'], optional: [] },
  'unban-hash': { required: ['hash'], optional: [] },
  allow: { required: ['id'], optional: [] },
  disallow: { required: ['id'], optional: [] },
  seal: { required: [], optional: ['filter', 'from', 'note'] },
  'delete-bundle': { required: ['from', 'to'], optional: [] },
  'delete-app': { required: ['app'], optional: [] },
  enrich: { required: ['app'], optional: ['note'] },
  cancel: { required: ['job'], optional: [] },
};

const KINDS = new Set(['nostr', 'forge', 'cert']);
const HEX64 = /^[0-9a-f]{64}$/;
const DIGITS = /^(0|[1-9][0-9]{0,17})$/;
const APP_ID = /^[A-Za-z0-9._-]{1,255}$/;

export function isOp(value: string): value is Op {
  return Object.hasOwn(OPS, value);
}

/** The first problem with these arguments, or '' when they are valid. */
export function checkArgs(op: Op, args: Args): string {
  const spec = OPS[op];
  for (const key of Object.keys(args) as Arg[]) {
    if (!spec.required.includes(key) && !spec.optional.includes(key)) return `${op} does not take ${key}`;
  }
  for (const key of spec.required) if (!args[key]) return `${key} is required`;
  const { kind, id, reason, hash, filter, from, to, app, note, job } = args;
  if (kind !== undefined && !KINDS.has(kind)) return 'kind must be nostr, forge, or cert';
  if (id !== undefined) {
    if (id.length > 200 || /\s/.test(id)) return 'id is invalid';
    if ((op === 'allow' || op === 'disallow' || kind === 'nostr') && !HEX64.test(id)) return 'id must be a hex public key';
    if (kind === 'cert' && !HEX64.test(id)) return 'id must be a certificate sha256';
  }
  if (reason !== undefined && (reason.length > 280 || !reason.trim())) return 'reason must be 1 to 280 characters';
  if (note !== undefined && note.length > 280) return 'note is longer than 280 characters';
  if (hash !== undefined && !HEX64.test(hash)) return 'hash must be 64 hex characters';
  if (filter !== undefined && (filter.length > 255 || /\s/.test(filter))) return 'filter is invalid';
  if (from !== undefined && !DIGITS.test(from)) return 'from must be a snapshot number';
  if (to !== undefined && !DIGITS.test(to)) return 'to must be a snapshot number';
  if (op === 'seal' && from !== undefined && filter !== undefined) return 'leave the filter empty when from is set';
  if (app !== undefined && !APP_ID.test(app)) return 'app id is invalid';
  if (job !== undefined && !DIGITS.test(job)) return 'job is invalid';
  return '';
}

/** Drops empty optional values so the signed tags and the command agree. */
export function cleanArgs(args: Args): Args {
  const out: Args = {};
  for (const [key, value] of Object.entries(args) as [Arg, string | undefined][]) {
    const text = (value ?? '').trim();
    if (text) out[key] = text;
  }
  return out;
}

export function commandTags(relay: string, op: Op, args: Args): string[][] {
  const spec = OPS[op];
  const tags = [['u', 'relay.sock'], ['relay', relay], ['op', op]];
  for (const key of [...spec.required, ...spec.optional]) {
    const value = args[key];
    if (value) tags.push([key, value]);
  }
  return tags;
}

export function commandTemplate(relay: string, op: Op, args: Args, now = Math.floor(Date.now() / 1000)): EventTemplate {
  return { kind: AUTH_KIND, created_at: now, tags: commandTags(relay, op, args), content: '' };
}

/** Reads the op and arguments back out of a signed event, or null when the tags are not a command for this relay. */
export function commandFrom(relay: string, event: NostrEvent): { op: Op; args: Args } | null {
  if (event.kind !== AUTH_KIND || event.content !== '') return null;
  const op = event.tags.find((t) => t[0] === 'op')?.[1] ?? '';
  if (!isOp(op)) return null;
  const args: Args = {};
  for (const tag of event.tags.slice(3)) {
    if (tag.length !== 2) return null;
    const [key, value] = tag as [Arg, string];
    args[key] = value;
  }
  if (checkArgs(op, args)) return null;
  const want = commandTags(relay, op, args);
  if (JSON.stringify(want) !== JSON.stringify(event.tags)) return null;
  return { op, args };
}
