// A hint that this browser has a session, so cached pages only ask the
// server who is signed in when someone might be. The cookie stays the truth.
const KEY = 'zapstore-account';

export function rememberAccount(npub: string): void {
  try {
    localStorage.setItem(KEY, npub);
  } catch {
    // Private mode: the header shows Sign in until the next page asks.
  }
}

export function forgetAccount(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored.
  }
}

export function accountHint(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export interface Me {
  pubkey: string;
  npub: string;
  role: 'admin' | 'viewer' | 'user';
  /** From the key's kind 0. Empty when it has none. */
  name: string;
  /** A small picture URL, or empty. */
  picture: string;
}

let pending: Promise<Me | null> | null = null;

/** The signed-in key, asked once per page. Null when signed out or sign-in is off. */
export function whoAmI(): Promise<Me | null> {
  if (!accountHint()) return Promise.resolve(null);
  pending ??= fetch('/dashboard/api/me', { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) {
        if (res.status === 401 || res.status === 404) forgetAccount();
        return null;
      }
      const body = await res.json();
      return body.ok ? { pubkey: body.pubkey, npub: body.npub, role: body.role, name: body.name ?? '', picture: body.picture ?? '' } : null;
    })
    .catch(() => null);
  return pending;
}

/** A relay read for the signed-in key. Null when nobody is signed in or the key may not see it. */
export async function relayRead<T>(path: string): Promise<{ data: T | null; error: string }> {
  if (!(await whoAmI())) return { data: null, error: '' };
  try {
    const res = await fetch(path, { cache: 'no-store' });
    if (res.status === 401) forgetAccount();
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.ok) return { data: body as T, error: '' };
    return { data: null, error: res.status === 503 ? String(body.error ?? 'Relay data is unavailable.') : '' };
  } catch {
    return { data: null, error: '' };
  }
}
