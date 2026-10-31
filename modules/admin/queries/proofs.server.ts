import { KIND, eventsByTag, eventsOfKind, proofActive, tagOf, type StoredEvent } from './relay.server.ts';
import type { ProofStatus, C1View } from '../types.ts';
export type { ProofStatus, C1View };

const RANK: Record<ProofStatus, number> = { Active: 0, Expired: 1, Revoked: 2 };

export function proofRank(status: ProofStatus): number {
  return RANK[status];
}

export function proofBetter(a: C1View, b: C1View): boolean {
  if (RANK[a.status] !== RANK[b.status]) return RANK[a.status] < RANK[b.status];
  return a.expiry > b.expiry;
}

/** Proofs this publisher signed, plus ones that delegate to them. appCert marks the one signing the latest release. */
export function c1Proofs(pubkey: string, appCert: string, at = Math.floor(Date.now() / 1000)): C1View[] {
  const byId = new Map<string, StoredEvent>();
  for (const ev of eventsOfKind(KIND.proof, 'AND pubkey = ? ORDER BY created_at DESC LIMIT 20', pubkey)) byId.set(ev.id, ev);
  const linked = appCert ? eventsByTag(KIND.proof, 'd', appCert, 20) : eventsOfKind(KIND.proof, 'ORDER BY created_at DESC LIMIT 200');
  for (const ev of linked) {
    if (ev.pubkey === pubkey || tagOf(ev.tags, 'delegation').toLowerCase() === pubkey) byId.set(ev.id, ev);
  }
  const views: C1View[] = [];
  for (const ev of byId.values()) {
    const cert = tagOf(ev.tags, 'd').toLowerCase();
    const delegate = tagOf(ev.tags, 'delegation').toLowerCase();
    if (!cert || (ev.pubkey !== pubkey && delegate !== pubkey)) continue;
    const revoked = ev.tags.find((t) => t[0] === 'revoked');
    const expiry = Number(tagOf(ev.tags, 'expiry')) || 0;
    views.push({
      cert,
      status: revoked ? 'Revoked' : proofActive(ev, at) ? 'Active' : 'Expired',
      role: ev.pubkey === pubkey ? 'Owner' : 'Delegate',
      other: ev.pubkey === pubkey ? delegate : ev.pubkey,
      reason: revoked?.[1] ?? '',
      expiry,
      matches: appCert !== '' && cert === appCert,
      apps: [],
    });
  }
  return views.sort((a, b) =>
    Number(b.matches) - Number(a.matches) || RANK[a.status] - RANK[b.status] || b.expiry - a.expiry || a.cert.localeCompare(b.cert));
}
