import { bytesToHex, hexToBytes, schnorr, sha256, utf8ToBytes } from '../../vendor/noble.browser.js';

export interface NostrEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: string[][];
  content: string;
  sig: string;
}

export interface EventTemplate {
  kind: number;
  created_at: number;
  tags: string[][];
  content: string;
}

export function eventId(pubkey: string, t: EventTemplate): string {
  const body = JSON.stringify([0, pubkey, t.created_at, t.kind, t.tags, t.content]);
  return bytesToHex(sha256(utf8ToBytes(body)));
}

export function publicKeyOf(secret: Uint8Array): string {
  return bytesToHex(schnorr.getPublicKey(secret));
}

export function finalizeEvent(t: EventTemplate, secret: Uint8Array): NostrEvent {
  const pubkey = publicKeyOf(secret);
  const id = eventId(pubkey, t);
  const sig = bytesToHex(schnorr.sign(hexToBytes(id), secret));
  return { ...t, id, pubkey, sig };
}

export function verifyEvent(event: NostrEvent): boolean {
  try {
    if (eventId(event.pubkey, event) !== event.id) return false;
    return schnorr.verify(hexToBytes(event.sig), hexToBytes(event.id), hexToBytes(event.pubkey));
  } catch {
    return false;
  }
}

export function randomSecret(): Uint8Array {
  return schnorr.utils.randomSecretKey();
}
