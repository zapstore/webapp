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
  /** The Android name without its `android.permission.` prefix. */
  id: string;
  label: string;
  /** What it lets an app do, in plain words. */
  does: string;
  /** What the enricher found about it in this app. */
  note: string;
}

export interface SecurityView {
  pills: FactPill[];
  flags: SecurityFlag[];
  notice: string;
  body: string;
  /** The permissions with plain words, one per label, in file order. Routine ones and the app's own are left out. */
  permissions: PermissionLine[];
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

/** The permissions with plain words, as on Android: a label, what the permission lets an app do, and its Android ids. Routine ids (INTERNET, VIBRATE) and an app's own are not here, since a bare id tells nobody anything. */
const PERMISSIONS: { fact: string; label: string; does: string; ids: string[] }[] = [
  { fact: 'microphone', label: 'Microphone', does: 'Record audio', ids: ['RECORD_AUDIO'] },
  { fact: 'camera', label: 'Camera', does: 'Take photos and record video', ids: ['CAMERA'] },
  { fact: 'coarse_location', label: 'Coarse location', does: 'See your approximate location', ids: ['ACCESS_COARSE_LOCATION'] },
  { fact: 'fine_location', label: 'Fine location', does: 'See your precise location', ids: ['ACCESS_FINE_LOCATION'] },
  { fact: 'contacts', label: 'Contacts', does: 'Read and change your contacts', ids: ['READ_CONTACTS', 'WRITE_CONTACTS'] },
  { fact: 'read_sms', label: 'Read SMS', does: 'Read your text messages', ids: ['READ_SMS'] },
  { fact: 'receive_sms', label: 'Receive SMS', does: 'Receive text messages', ids: ['RECEIVE_SMS'] },
  { fact: 'send_sms', label: 'Send SMS', does: 'Send text messages', ids: ['SEND_SMS'] },
  { fact: 'call_log', label: 'Call log', does: 'Read your call history', ids: ['READ_CALL_LOG'] },
  { fact: 'query_all_packages', label: 'Installed apps', does: 'See every app installed on this phone', ids: ['QUERY_ALL_PACKAGES'] },
  { fact: 'usage_stats', label: 'Usage access', does: 'See how you use other apps', ids: ['PACKAGE_USAGE_STATS'] },
  { fact: 'accessibility_service', label: 'Accessibility', does: 'Read the screen and act for you', ids: ['BIND_ACCESSIBILITY_SERVICE'] },
  { fact: 'notification_listener', label: 'Notification access', does: 'Read your notifications', ids: ['BIND_NOTIFICATION_LISTENER_SERVICE'] },
  { fact: 'input_method', label: 'Keyboard', does: 'Act as your keyboard and see what you type', ids: ['BIND_INPUT_METHOD'] },
  { fact: 'request_install_packages', label: 'Install apps', does: 'Install other apps', ids: ['REQUEST_INSTALL_PACKAGES'] },
  { fact: 'system_alert_window', label: 'Overlay', does: 'Draw over other apps', ids: ['SYSTEM_ALERT_WINDOW'] },
  { fact: 'device_admin', label: 'Device admin', does: 'Manage this device, such as locking it', ids: ['BIND_DEVICE_ADMIN'] },
  { fact: 'vpn_service', label: 'VPN', does: 'Route all network traffic through itself', ids: ['BIND_VPN_SERVICE'] },
  { fact: 'background_location', label: 'Background location', does: 'See your location even when the app is closed', ids: ['ACCESS_BACKGROUND_LOCATION'] },
  { fact: 'calendar', label: 'Calendar', does: 'Read and change your calendar', ids: ['READ_CALENDAR', 'WRITE_CALENDAR'] },
  { fact: 'phone', label: 'Phone', does: 'See your phone status and number', ids: ['READ_PHONE_STATE', 'READ_PHONE_NUMBERS'] },
  { fact: 'call_phone', label: 'Calls', does: 'Place phone calls', ids: ['CALL_PHONE', 'ANSWER_PHONE_CALLS'] },
  { fact: 'all_files', label: 'All files', does: 'Read and change every file on this phone', ids: ['MANAGE_EXTERNAL_STORAGE'] },
  { fact: 'storage', label: 'Files', does: 'Read files on this phone', ids: ['READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE'] },
  { fact: 'media', label: 'Photos and media', does: 'Read your photos, videos and music', ids: ['READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'READ_MEDIA_AUDIO'] },
  { fact: 'nearby_devices', label: 'Nearby devices', does: 'Find and connect to devices around you', ids: ['BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'NEARBY_WIFI_DEVICES'] },
  { fact: 'body_sensors', label: 'Body sensors', does: 'Read health sensors such as heart rate', ids: ['BODY_SENSORS', 'ACTIVITY_RECOGNITION'] },
  { fact: 'notifications', label: 'Notifications', does: 'Send you notifications', ids: ['POST_NOTIFICATIONS'] },
  { fact: 'background_run', label: 'Always running', does: 'Keep running in the background without limits', ids: ['REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'] },
  { fact: 'write_settings', label: 'System settings', does: 'Change system settings', ids: ['WRITE_SETTINGS', 'WRITE_SECURE_SETTINGS'] },
  { fact: 'delete_packages', label: 'Uninstall apps', does: 'Uninstall other apps', ids: ['REQUEST_DELETE_PACKAGES'] },
];
const PERMISSION_BY_ID = new Map(PERMISSIONS.flatMap((p) => p.ids.map((id) => [id, p] as const)));

const FLAGS = new Map([
  ['source_mismatch', 'Differs from source'],
  ['no_english', 'No English'],
]);

const SPDX = /^[A-Za-z0-9.+-]+( (AND|OR|WITH) [A-Za-z0-9.+-]+)*$/;

const EMPTY: SecurityView = { pills: [], flags: [], notice: '', body: '', permissions: [], source: null };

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
  const ids = Array.isArray(file.permissions) ? file.permissions.filter((id): id is string => typeof id === 'string') : [];
  for (const raw of ids) {
    const id = raw.replace(/^android\.permission\./, '');
    const known = PERMISSION_BY_ID.get(id);
    if (!known || permissions.some((line) => line.label === known.label)) continue;
    permissions.push({ id, label: known.label, does: known.does, note: withoutLeadingId(note(known.fact), id) });
  }

  return {
    pills,
    flags,
    notice: typeof file.notice === 'string' ? file.notice.trim() : '',
    body: typeof file.body === 'string' ? file.body.trim() : '',
    permissions,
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
