import { npubEncode } from '#lib/utils/npub.ts';
import { RemoteSigner, parseBunkerURL } from '#lib/utils/nostr/nip46.ts';
import { connectSigner, extensionSigner, forgetSigner, rememberConnect, rememberExtension, signAs, type Signer } from '#lib/utils/nostr/signer.ts';
import { accountHint, forgetAccount, rememberAccount } from './account.ts';

const CHALLENGE_PATH = '/dashboard/api/challenge';
const SESSION_PATH = '/dashboard/api/session';
const CONNECT_MS = 8_000;

/** A failure with a sentence for the person. An empty message is a cancel and says nothing. */
export class SignInError extends Error {}

/** NIP-07: asks the extension for the key, then for a signature on the challenge. */
export async function signInWithExtension(status: (text: string) => void): Promise<void> {
  const signer = extensionSigner();
  if (!signer) throw new SignInError('No Nostr browser extension found. Install one such as nos2x or Alby, or use a bunker link.');
  status('Waiting for the extension to approve…');
  try {
    const user = await signer.getPublicKey();
    await startSession(signer, user);
    try {
      rememberExtension(user);
    } catch (err) {
      forgetSigner();
      throw err;
    }
    rememberAccount(npubEncode(user));
  } catch (err) {
    throw new SignInError(err instanceof Error && err.message ? err.message : 'The extension did not sign.');
  }
}

/** NIP-46: connects to the bunker over its relay, then has it sign the challenge. */
export async function signInWithBunker(raw: string, status: (text: string) => void, hold: (remote: RemoteSigner) => void): Promise<void> {
  const link = raw.trim();
  if (!link) throw new SignInError('Paste a bunker:// link.');
  const parsed = parseBunkerURL(link);
  if (!parsed) throw new SignInError('Use a bunker:// link with a ws:// or wss:// relay.');
  const relay = parsed.relays[0] ?? '';
  const label = relayLabel(relay);
  const remote = new RemoteSigner({ remote: parsed.remote, relays: parsed.relays });
  hold(remote);
  status(`Connecting to ${label}…`);
  try {
    await within(remote.open(), CONNECT_MS, `No answer from ${label}.`);
    status(`Connected to ${label}. Waiting for the signer to approve…`);
    await remote.connectBunker(parsed.secret);
    const user = await remote.getPublicKey();
    status('Signing the sign-in challenge…');
    rememberConnect(remote.session(user));
    try {
      await startSession(connectSigner(remote), user);
    } catch (err) {
      forgetSigner();
      throw err;
    }
    rememberAccount(npubEncode(user));
  } catch (err) {
    remote.close();
    throw new SignInError(failMessage(relay, err));
  }
}

/**
 * After signing in the visitor stays where they were, with the header now showing them. From the home page, which
 * has no use for a signed-in key, they go to their own profile.
 */
export function leaveSignIn(): void {
  const npub = accountHint();
  if ((location.pathname === '/' || location.pathname === '/sign-in') && npub) location.assign(`/profile/${npub}`);
  else if (location.pathname === '/sign-in') location.assign('/');
  else location.reload();
}

/** Forgets the key and ends the session. The visitor stays on a public page, and leaves the staff screens for the home page. */
export async function signOut(): Promise<void> {
  forgetSigner();
  forgetAccount();
  await fetch(SESSION_PATH, { method: 'DELETE' }).catch(() => undefined);
  if (location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/')) location.assign('/');
  else location.reload();
}

/** The server checks one signed challenge and sets the dashboard cookie. */
async function startSession(signer: Signer, user: string): Promise<void> {
  const res = await fetch(CHALLENGE_PATH, { cache: 'no-store' });
  if (!res.ok) throw new Error('Sign-in is not available right now.');
  const { challenge } = await res.json();
  const event = await signAs(signer, user, {
    kind: 27235,
    created_at: Math.floor(Date.now() / 1000),
    tags: [['u', `${location.origin}${SESSION_PATH}`], ['method', 'POST'], ['challenge', challenge]],
    content: '',
  });
  const reply = await fetch(SESSION_PATH, { method: 'POST', body: JSON.stringify(event), headers: { 'content-type': 'application/json' } });
  if (!reply.ok) {
    const body = await reply.json().catch(() => ({}));
    throw new Error(body.error || 'Sign-in failed.');
  }
}

function relayLabel(relay: string): string {
  try {
    const url = new URL(relay);
    return `${url.protocol}//${url.host}`;
  } catch {
    return relay;
  }
}

function failMessage(relay: string, err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'cancelled' || message === 'closed') return '';
  if (message === 'Could not reach the signer relays') return `Could not reach ${relayLabel(relay)}.`;
  return message || `Could not reach ${relayLabel(relay)}.`;
}

function within(task: Promise<void>, ms: number, message: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    task.then(
      () => {
        clearTimeout(timer);
        resolve();
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}
