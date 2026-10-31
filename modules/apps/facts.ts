import { securityFactsCsv, securityJson } from '#modules/apps/security-file.ts';

/** Whether the shown value is good or bad for the person installing. */
export type FactTone = 'good' | 'bad' | 'neutral';

/** A fact as `product/specs/security.md` labels it. */
export interface FactPill {
  key: string;
  label: string;
  tone: FactTone;
}

/** A problem shown as a warning badge next to the pills, with its note. */
export interface SecurityFlag {
  label: string;
  note: string;
}

/** A requested permission: its label from the table, or empty for an id the table lacks. */
export interface PermissionLine {
  id: string;
  label: string;
  note: string;
}

export interface SecurityView {
  pills: FactPill[];
  flags: SecurityFlag[];
  notice: string;
  body: string;
  /** Permissions from the table, in file order. */
  permissions: PermissionLine[];
  /** Every other requested id. */
  other: string[];
  /** The enricher read the repository: true when it holds app code, false when it could not or did not, null when unknown. */
  source: boolean | null;
}

/** Pills are this table and nothing else, in this order. `yesIsGood` is null when neither. */
const PILLS: { key: string; yes: string; no: string | null; yesIsGood: boolean | null }[] = [
  { key: 'google_services', yes: 'Google services', no: 'No Google services', yesIsGood: false },
  { key: 'tracking', yes: 'Shares data', no: null, yesIsGood: false },
  { key: 'ads', yes: 'Ads', no: null, yesIsGood: false },
  { key: 'offline_capable', yes: 'Works offline', no: null, yesIsGood: true },
  { key: 'source_available', yes: 'Source available', no: 'No source', yesIsGood: true },
];

const PERMISSIONS: { fact: string; label: string; ids: string[] }[] = [
  { fact: 'microphone', label: 'Microphone', ids: ['RECORD_AUDIO'] },
  { fact: 'camera', label: 'Camera', ids: ['CAMERA'] },
  { fact: 'coarse_location', label: 'Coarse location', ids: ['ACCESS_COARSE_LOCATION'] },
  { fact: 'fine_location', label: 'Fine location', ids: ['ACCESS_FINE_LOCATION'] },
  { fact: 'contacts', label: 'Contacts', ids: ['READ_CONTACTS', 'WRITE_CONTACTS'] },
  { fact: 'read_sms', label: 'Read SMS', ids: ['READ_SMS'] },
  { fact: 'receive_sms', label: 'Receive SMS', ids: ['RECEIVE_SMS'] },
  { fact: 'send_sms', label: 'Send SMS', ids: ['SEND_SMS'] },
  { fact: 'call_log', label: 'Call log', ids: ['READ_CALL_LOG'] },
  { fact: 'query_all_packages', label: 'Installed apps', ids: ['QUERY_ALL_PACKAGES'] },
  { fact: 'usage_stats', label: 'Usage access', ids: ['PACKAGE_USAGE_STATS'] },
  { fact: 'accessibility_service', label: 'Accessibility', ids: ['BIND_ACCESSIBILITY_SERVICE'] },
  { fact: 'notification_listener', label: 'Notification access', ids: ['BIND_NOTIFICATION_LISTENER_SERVICE'] },
  { fact: 'input_method', label: 'Keyboard', ids: ['BIND_INPUT_METHOD'] },
  { fact: 'request_install_packages', label: 'Install apps', ids: ['REQUEST_INSTALL_PACKAGES'] },
  { fact: 'system_alert_window', label: 'Overlay', ids: ['SYSTEM_ALERT_WINDOW'] },
  { fact: 'device_admin', label: 'Device admin', ids: ['BIND_DEVICE_ADMIN'] },
  { fact: 'vpn_service', label: 'VPN', ids: ['BIND_VPN_SERVICE'] },
];
const PERMISSION_BY_ID = new Map(PERMISSIONS.flatMap((p) => p.ids.map((id) => [id, p] as const)));

const FLAGS = new Map([
  ['source_mismatch', 'Differs from source'],
  ['no_english', 'No English'],
]);

const SPDX = /^[A-Za-z0-9.+-]+( (AND|OR|WITH) [A-Za-z0-9.+-]+)*$/;

const EMPTY: SecurityView = { pills: [], flags: [], notice: '', body: '', permissions: [], other: [], source: null };

/** The app page's Security block from a JSON security file. `license` is the listing's. */
export function securityView(security: string, license = ''): SecurityView {
  const file = parseFile(security);
  if (!file) return EMPTY;
  const facts = record(file.facts);
  const notes = record(file.notes);
  const note = (key: string) => (typeof notes[key] === 'string' ? notes[key].trim() : '');

  const sourceFact = facts.source_available ?? facts.open_source;
  const spdx = license.trim().length <= 48 && SPDX.test(license.trim()) ? license.trim() : '';
  const pills: FactPill[] = [];
  for (const pill of PILLS) {
    const yes = pill.key === 'source_available' ? (facts.source_available ?? facts.open_source) : facts[pill.key];
    if (typeof yes !== 'boolean' || (!yes && !pill.no)) continue;
    let label = yes ? pill.yes : pill.no!;
    if (pill.key === 'source_available' && yes && spdx) label += ` · ${spdx}`;
    const tone: FactTone = pill.yesIsGood == null ? 'neutral' : yes === pill.yesIsGood ? 'good' : 'bad';
    pills.push({ key: pill.key, label, tone });
  }

  const flags = (Array.isArray(file.flags) ? file.flags : []).flatMap((item): SecurityFlag[] => {
    const flag = record(item);
    const label = typeof flag.id === 'string' ? FLAGS.get(flag.id) : undefined;
    return label ? [{ label, note: typeof flag.note === 'string' ? flag.note.trim() : '' }] : [];
  });

  const permissions: PermissionLine[] = [];
  const other: string[] = [];
  const ids = Array.isArray(file.permissions) ? file.permissions.filter((id): id is string => typeof id === 'string') : [];
  for (const id of ids) {
    const known = PERMISSION_BY_ID.get(id);
    if (known) permissions.push({ id, label: known.label, note: withoutLeadingId(note(known.fact), id) });
    else other.push(id);
  }

  return {
    pills,
    flags,
    notice: typeof file.notice === 'string' ? file.notice.trim() : '',
    body: typeof file.body === 'string' ? file.body.trim() : '',
    permissions,
    other,
    source: typeof sourceFact === 'boolean' ? sourceFact : null,
  };
}

/** Pills alone, for shelves and cards. */
export function factPills(security: string): FactPill[] {
  return securityView(security).pills;
}

/** Keywords from a JSON security file. A dash-separated file has none. */
export function securityKeywords(security: string): string[] {
  return securityJson(security)?.keywords ?? [];
}

/**
 * The prose of a security file. JSON uses `notice` and `body`.
 * A dash-separated file splits notices before a `---` line in the prose, after the fact CSV and the permission line.
 */
export function securityProse(security: string): { warnings: string; body: string } {
  const json = securityJson(security);
  if (json) return { warnings: json.notice, body: json.body };
  if (securityFactsCsv(security) == null) return { warnings: '', body: '' };
  const lines = security.trim().split(/\r?\n/);
  const marks = lines.flatMap((line, index) => (line.trim() === '---' ? [index] : []));
  const prose = lines.slice((marks[1] ?? 0) + 1);
  const split = prose.findIndex((line) => line.trim() === '---');
  if (split < 0) return { warnings: '', body: prose.join('\n').trim() };
  return { warnings: prose.slice(0, split).join('\n').trim(), body: prose.slice(split + 1).join('\n').trim() };
}

const LEADING_ID = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+[.,:]?\s+/;

/** "CAMERA used for QR codes" reads as "Used for QR codes"; the label is already the row. */
export function withoutLeadingId(note: string, id: string): string {
  let rest = note;
  if (rest.startsWith(`${id} `)) rest = rest.slice(id.length + 1);
  else if (LEADING_ID.test(rest)) rest = rest.replace(LEADING_ID, '');
  else return note;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function parseFile(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed: unknown = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
