import { parseEvent } from '#modules/catalog/event.server.ts';
import { spendChallenge } from './session.server.ts';
import { AUTH_KIND } from './utils/command.ts';

export const SESSION_PATH = '/dashboard/api/session';
const SKEW = 60;

/** Verifies a NIP-98 sign-in event for this host. Returns the pubkey or an error for the visitor. */
export function checkSignIn(body: string, host: string, at = Math.floor(Date.now() / 1000)): { pubkey: string } | { error: string } {
  let event;
  try {
    event = parseEvent(body);
  } catch {
    return { error: 'The signature is invalid.' };
  }
  const tag = (key: string) => {
    const found = event.tags.filter((t) => t[0] === key);
    return found.length === 1 ? (found[0]![1] ?? '') : '';
  };
  if (event.kind !== AUTH_KIND || event.content !== '') return { error: 'This is not a sign-in event.' };
  if (Math.abs(event.created_at - at) > SKEW) return { error: 'The sign-in event is too old. Check your device clock and try again.' };
  let url: URL;
  try {
    url = new URL(tag('u'));
  } catch {
    return { error: 'This is not a sign-in event for this site.' };
  }
  if (url.host !== host || url.pathname !== SESSION_PATH || tag('method') !== 'POST') {
    return { error: 'This is not a sign-in event for this site.' };
  }
  if (!spendChallenge(tag('challenge'), at)) return { error: 'The sign-in expired. Try again.' };
  return { pubkey: event.pubkey };
}
