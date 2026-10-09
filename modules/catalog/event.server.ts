import { createHash, createVerify, X509Certificate } from 'node:crypto';
import { schnorr } from '@noble/curves/secp256k1.js';

const HEX64 = /^[0-9a-f]{64}$/;
const HEX128 = /^[0-9a-f]{128}$/;

export interface NostrEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: string[][];
  content: string;
  sig: string;
}

/** `checkSignature` is for events from relays the site does not trust. Bundle import leaves it false. */
export function parseEvent(line: string, checkSignature = true): NostrEvent {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    throw new Error('event JSON is invalid');
  }
  if (!value || typeof value !== 'object') throw new Error('event JSON is invalid');
  const id = field(value, 'id');
  const pubkey = field(value, 'pubkey');
  const sig = field(value, 'sig');
  const content = field(value, 'content');
  const created = Reflect.get(value, 'created_at');
  const kind = Reflect.get(value, 'kind');
  const tags = tagsOf(Reflect.get(value, 'tags'));
  if (!HEX64.test(id) || !HEX64.test(pubkey) || !HEX128.test(sig)) throw new Error('event is malformed');
  if (typeof created !== 'number' || !Number.isInteger(created) || created < 0) throw new Error('event created_at is invalid');
  if (typeof kind !== 'number' || !Number.isInteger(kind) || kind < 0) throw new Error('event kind is invalid');
  const event: NostrEvent = { id, pubkey, created_at: created, kind, tags, content, sig };
  if (!checkSignature) return event;
  const digest = createHash('sha256').update(serialize(event)).digest();
  if (Buffer.from(digest).toString('hex') !== id) throw new Error(`event ${id} failed verification`);
  const ok = schnorr.verify(hexToBytes(sig), digest, hexToBytes(pubkey));
  if (!ok) throw new Error(`event ${id} failed verification`);
  return event;
}

/** NIP-C1 tag rules. An expired proof is inactive, not a failure. A missing cert is allowed. */
export function checkProof(event: NostrEvent, now: number): void {
  if (event.kind !== 30509) throw new Error('expected proof');
  const counts = countTags(event.tags);
  if (counts.d !== 1) throw new Error('proof must have one d tag');
  const hash = tag(event, 'd');
  if (!HEX64.test(hash)) throw new Error('proof d is not a sha256');
  if ((counts.revoked ?? 0) > 1 || (counts.signature ?? 0) > 1 || (counts.expiry ?? 0) > 1 || (counts.cert ?? 0) > 1 || (counts.delegation ?? 0) > 1) {
    throw new Error('proof has a duplicate tag');
  }
  if ((counts.revoked ?? 0) === 1) {
    if (counts.signature || counts.expiry || counts.cert || counts.delegation) {
      throw new Error('revocation must omit active tags');
    }
    return;
  }
  if (counts.signature !== 1 || counts.expiry !== 1) throw new Error('active proof requires signature and expiry');
  const expiry = Number(tag(event, 'expiry'));
  if (!Number.isInteger(expiry) || expiry <= event.created_at) throw new Error('expiry must be after created_at');
  const cert = tag(event, 'cert');
  if (!cert) return;
  let der: Buffer;
  try {
    der = Buffer.from(cert, 'base64');
  } catch {
    throw new Error('invalid certificate');
  }
  if (createHash('sha256').update(der).digest('hex') !== hash) throw new Error('embedded certificate hash does not match d');
  if (expiry <= now) return;
  const signature = Buffer.from(tag(event, 'signature'), 'base64');
  const message = `Verifying at ${event.created_at} until ${expiry} that I control the following Nostr public key: ${event.pubkey}`;
  if (!verifyCertificate(der, message, signature)) throw new Error('invalid certificate-key signature');
}

function verifyCertificate(der: Buffer, message: string, signature: Buffer): boolean {
  let cert: X509Certificate;
  try {
    cert = new X509Certificate(der);
  } catch {
    throw new Error('invalid certificate');
  }
  const key = cert.publicKey;
  if (key.asymmetricKeyType === 'rsa') return createVerify('RSA-SHA256').update(message).verify(key, signature);
  if (key.asymmetricKeyType === 'ec') return createVerify('SHA256').update(message).verify(key, signature);
  throw new Error('unsupported certificate key type');
}

function serialize(event: NostrEvent): Buffer {
  const out: number[] = [];
  pushAscii(out, `[0,"${event.pubkey}",${event.created_at},${event.kind},[`);
  event.tags.forEach((tag, index) => {
    if (index > 0) out.push(0x2c);
    out.push(0x5b);
    tag.forEach((part, partIndex) => {
      if (partIndex > 0) out.push(0x2c);
      escapeString(out, part);
    });
    out.push(0x5d);
  });
  pushAscii(out, '],');
  escapeString(out, event.content);
  out.push(0x5d);
  return Buffer.from(out);
}

function escapeString(out: number[], value: string): void {
  out.push(0x22);
  for (const c of Buffer.from(value, 'utf8')) {
    if (c === 0x22) pushAscii(out, '\\"');
    else if (c === 0x5c) pushAscii(out, '\\\\');
    else if (c >= 0x20) out.push(c);
    else if (c === 0x08) pushAscii(out, '\\b');
    else if (c < 0x09) pushAscii(out, `\\u000${c}`);
    else if (c === 0x09) pushAscii(out, '\\t');
    else if (c === 0x0a) pushAscii(out, '\\n');
    else if (c === 0x0c) pushAscii(out, '\\f');
    else if (c === 0x0d) pushAscii(out, '\\r');
    else if (c < 0x10) pushAscii(out, `\\u000${String.fromCharCode(0x57 + c)}`);
    else if (c < 0x1a) pushAscii(out, `\\u001${String.fromCharCode(0x20 + c)}`);
    else pushAscii(out, `\\u001${String.fromCharCode(0x47 + c)}`);
  }
  out.push(0x22);
}

function pushAscii(out: number[], text: string): void {
  for (let i = 0; i < text.length; i++) out.push(text.charCodeAt(i));
}

function tagsOf(value: unknown): string[][] {
  if (!Array.isArray(value)) throw new Error('event tags are invalid');
  return value.map((tag) => {
    if (!Array.isArray(tag) || tag.some((part) => typeof part !== 'string')) throw new Error('event tags are invalid');
    return tag;
  });
}

function countTags(tags: string[][]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const tag of tags) {
    const key = tag[0];
    if (!key) continue;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function tag(event: NostrEvent, key: string): string {
  return event.tags.find((item) => item[0] === key)?.[1] ?? '';
}

function field(value: object, key: string): string {
  const got = Reflect.get(value, key);
  return typeof got === 'string' ? got : '';
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
