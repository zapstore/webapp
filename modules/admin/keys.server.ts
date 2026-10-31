/** admin and viewer come only from the env file. Any other key that signs in is a user. */
export type Role = 'admin' | 'viewer' | 'user';

const HEX64 = /^[0-9a-f]{64}$/;

function keys(raw: string | undefined): Set<string> {
  const out = new Set<string>();
  for (const part of (raw ?? '').split(/[\s,]+/)) {
    const key = part.trim().toLowerCase();
    if (!key) continue;
    if (!HEX64.test(key)) throw new Error(`admin key ${key} is not 64 hex characters`);
    out.add(key);
  }
  return out;
}

/** Read on every call, so a restart with a shorter list revokes at once. */
export function roleOf(pubkey: string): Role | null {
  const key = pubkey.toLowerCase();
  if (!HEX64.test(key)) return null;
  if (keys(process.env.ADMIN_PUBKEYS).has(key)) return 'admin';
  if (keys(process.env.VIEWER_PUBKEYS).has(key)) return 'viewer';
  return 'user';
}

export function isStaff(role: Role | undefined): boolean {
  return role === 'admin' || role === 'viewer';
}

/** Anyone may sign in once a session secret is set. */
export function signInEnabled(): boolean {
  return (process.env.SESSION_SECRET ?? '').length >= 32;
}

/** The admin screens exist only when an admin key and a session secret are set. */
export function adminEnabled(): boolean {
  return signInEnabled() && keys(process.env.ADMIN_PUBKEYS).size > 0;
}

export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET ?? '';
  if (secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  return secret;
}
