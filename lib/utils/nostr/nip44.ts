import { chacha20, concatBytes, equalBytes, expand, extract, hexToBytes, hmac, randomBytes, secp256k1, sha256, utf8ToBytes } from '../../vendor/noble.browser.js';

// NIP-44 version 2.

export function conversationKey(secret: Uint8Array, pubkey: string): Uint8Array {
  const shared = secp256k1.getSharedSecret(secret, hexToBytes(`02${pubkey}`)).subarray(1, 33);
  return extract(sha256, shared, utf8ToBytes('nip44-v2'));
}

function messageKeys(key: Uint8Array, nonce: Uint8Array) {
  const keys = expand(sha256, key, nonce, 76);
  return { chachaKey: keys.subarray(0, 32), chachaNonce: keys.subarray(32, 44), hmacKey: keys.subarray(44, 76) };
}

function paddedLength(len: number): number {
  if (len <= 32) return 32;
  const next = 1 << (Math.floor(Math.log2(len - 1)) + 1);
  const chunk = next <= 256 ? 32 : next / 8;
  return chunk * (Math.floor((len - 1) / chunk) + 1);
}

function pad(text: string): Uint8Array {
  const raw = utf8ToBytes(text);
  if (raw.length < 1 || raw.length > 65535) throw new Error('nip44: message length');
  const prefix = new Uint8Array(2);
  new DataView(prefix.buffer).setUint16(0, raw.length);
  return concatBytes(prefix, raw, new Uint8Array(paddedLength(raw.length) - raw.length));
}

function unpad(padded: Uint8Array): string {
  const len = new DataView(padded.buffer, padded.byteOffset).getUint16(0);
  const raw = padded.subarray(2, 2 + len);
  if (len < 1 || raw.length !== len || padded.length !== 2 + paddedLength(len)) throw new Error('nip44: padding');
  return new TextDecoder().decode(raw);
}

function mac(key: Uint8Array, message: Uint8Array, nonce: Uint8Array): Uint8Array {
  return hmac(sha256, key, concatBytes(nonce, message));
}

export function encrypt(text: string, key: Uint8Array, nonce = randomBytes(32)): string {
  const { chachaKey, chachaNonce, hmacKey } = messageKeys(key, nonce);
  const ciphertext = chacha20(chachaKey, chachaNonce, pad(text));
  const out = concatBytes(new Uint8Array([2]), nonce, ciphertext, mac(hmacKey, ciphertext, nonce));
  let binary = '';
  for (const byte of out) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function decrypt(payload: string, key: Uint8Array): string {
  const binary = atob(payload);
  const data = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  if (data.length < 99 || data[0] !== 2) throw new Error('nip44: unknown version');
  const nonce = data.subarray(1, 33);
  const ciphertext = data.subarray(33, -32);
  const { chachaKey, chachaNonce, hmacKey } = messageKeys(key, nonce);
  if (!equalBytes(mac(hmacKey, ciphertext, nonce), data.subarray(-32))) throw new Error('nip44: bad mac');
  return unpad(chacha20(chachaKey, chachaNonce, ciphertext));
}
