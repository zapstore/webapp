import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { notFound, redirect } from '@webjsdev/core';
import { cookies } from '@webjsdev/server';
import { isStaff, roleOf, sessionSecret, signInEnabled, type Role } from './keys.server.ts';

export const COOKIE = 'zs_dash';
const MAX_AGE = 12 * 60 * 60;
const CHALLENGE_AGE = 5 * 60;

export interface AdminSession {
  pubkey: string;
  role: Role;
  expires: number;
}

function mac(purpose: string, body: string): Buffer {
  return createHmac('sha256', sessionSecret()).update(`${purpose}:${body}`).digest();
}

function equal(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

function now(): number {
  return Math.floor(Date.now() / 1000);
}

/** `pubkey.expires.mac`. The role is looked up again on every read. */
export function sessionValue(pubkey: string, at = now()): string {
  const body = `${pubkey}.${at + MAX_AGE}`;
  return `${body}.${mac('session', body).toString('base64url')}`;
}

export function readSessionValue(value: string | undefined, at = now()): AdminSession | null {
  if (!value || !signInEnabled()) return null;
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  const [pubkey, expiresText, sig] = parts as [string, string, string];
  if (!equal(Buffer.from(sig, 'base64url'), mac('session', `${pubkey}.${expiresText}`))) return null;
  const expires = Number(expiresText);
  if (!Number.isInteger(expires) || expires <= at) return null;
  const role = roleOf(pubkey);
  return role ? { pubkey, role, expires } : null;
}

export function currentSession(): AdminSession | null {
  return readSessionValue(cookies().get(COOKIE));
}

/** Dashboard gate for any signed-in key: no session goes to sign-in. */
export function requireSession(): AdminSession {
  const session = currentSession();
  if (!session) throw redirect('/sign-in');
  return session;
}

/** Admin page gate: no session goes to sign-in; a key that is not staff gets 404. */
export function requireStaff(): AdminSession {
  const session = currentSession();
  if (!session) throw redirect('/sign-in');
  if (!isStaff(session.role)) throw notFound();
  return session;
}

/** The session when it belongs to an admin or a viewer. */
export function staffSession(): AdminSession | null {
  const session = currentSession();
  return session && isStaff(session.role) ? session : null;
}

export function sessionCookie(value: string, secure: boolean): string {
  return `${COOKIE}=${value}; Path=/dashboard; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
}

export function clearedCookie(secure: boolean): string {
  return `${COOKIE}=; Path=/dashboard; Max-Age=0; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
}

const used = new Map<string, number>();

/** A one-time sign-in challenge, valid for five minutes. */
export function newChallenge(at = now()): string {
  const body = `${at}.${randomBytes(16).toString('hex')}`;
  return `${body}.${mac('challenge', body).toString('hex')}`;
}

/** Checks and spends a challenge. A second use fails. */
export function spendChallenge(value: string, at = now()): boolean {
  const parts = value.split('.');
  if (parts.length !== 3) return false;
  const [issued, nonce, sig] = parts as [string, string, string];
  if (!/^[0-9a-f]{64}$/.test(sig) || !equal(Buffer.from(sig, 'hex'), mac('challenge', `${issued}.${nonce}`))) return false;
  const t = Number(issued);
  if (!Number.isInteger(t) || t > at + 5 || at - t > CHALLENGE_AGE) return false;
  for (const [key, expiry] of used) if (expiry < at) used.delete(key);
  if (used.has(value)) return false;
  used.set(value, t + CHALLENGE_AGE);
  return true;
}

/** A state-changing request must come from this site's own pages. */
export function sameOrigin(req: Request): boolean {
  const site = req.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}

export function secureRequest(req: Request): boolean {
  return process.env.NODE_ENV === 'production' || new URL(req.url).protocol === 'https:';
}
