import { relayRead } from './account.ts';

export interface ProofState {
  cert: string;
  status: 'Active' | 'Expired' | 'Revoked';
  role: 'Owner' | 'Delegate';
  /** The delegate when the key owns, the owner when it is the delegate. */
  other: string;
  expiry: number;
}

export interface Dev {
  pubkey: string;
  /** SHA-256 of the certificate that signs the app's latest release, or '' when it has none. */
  cert: string;
  proof: ProofState | null;
  edit: { name: string; content: string; tags: string[][] } | null;
}

type Reply = { data: Dev | null; error: string };

const reads = new Map<string, Promise<Reply>>();

/** What the signed-in key may do to this app, asked once per page for the edit and claim buttons together. */
export function readDev(ident: string, fresh = false): Promise<Reply> {
  let pending = fresh ? undefined : reads.get(ident);
  if (!pending) {
    pending = relayRead<Dev>(`/dashboard/api/app/${encodeURIComponent(ident)}/dev`);
    reads.set(ident, pending);
  }
  return pending;
}
