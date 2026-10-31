const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const GENERATOR = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];

function polymod(values: number[]): number {
  let chk = 1;
  for (const value of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ value;
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= GENERATOR[i]!;
  }
  return chk;
}

/** Bech32 text for bytes under a prefix: the way NIP-19 writes `npub`, `nprofile` and `naddr`. */
export function bech32Encode(hrp: string, bytes: ArrayLike<number>): string {
  const words: number[] = [];
  let acc = 0;
  let bits = 0;
  for (let i = 0; i < bytes.length; i++) {
    acc = ((acc << 8) | bytes[i]!) & 0xfff;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      words.push((acc >>> bits) & 31);
    }
  }
  if (bits > 0) words.push((acc << (5 - bits)) & 31);
  const expanded = [...[...hrp].map((c) => c.charCodeAt(0) >> 5), 0, ...[...hrp].map((c) => c.charCodeAt(0) & 31)];
  const mod = polymod([...expanded, ...words, 0, 0, 0, 0, 0, 0]) ^ 1;
  const checksum = Array.from({ length: 6 }, (_, i) => (mod >>> (5 * (5 - i))) & 31);
  return `${hrp}1${[...words, ...checksum].map((w) => CHARSET[w]).join('')}`;
}

/** NIP-19 `npub` for a 64-hex pubkey, or '' when it is not one. */
export function npubEncode(hex: string): string {
  if (!/^[0-9a-f]{64}$/.test(hex)) return '';
  return bech32Encode('npub', Array.from({ length: 32 }, (_, i) => Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)));
}

/** Any NIP-19 string: its prefix and bytes, or null when the checksum or characters are wrong. */
export function bech32Decode(raw: string): { hrp: string; data: Uint8Array } | null {
  const text = raw.trim().toLowerCase();
  const split = text.lastIndexOf('1');
  if (split < 1 || text.length - split < 7) return null;
  const hrp = text.slice(0, split);
  const words: number[] = [];
  for (const c of text.slice(split + 1)) {
    const value = CHARSET.indexOf(c);
    if (value < 0) return null;
    words.push(value);
  }
  const expanded = [...[...hrp].map((c) => c.charCodeAt(0) >> 5), 0, ...[...hrp].map((c) => c.charCodeAt(0) & 31)];
  if (polymod([...expanded, ...words]) !== 1) return null;
  const bytes: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const word of words.slice(0, -6)) {
    acc = ((acc << 5) | word) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >>> bits) & 0xff);
    }
  }
  return { hrp, data: Uint8Array.from(bytes) };
}

/** The 64-hex pubkey in an `npub`, or '' when the checksum or length is wrong. */
export function npubDecode(npub: string): string {
  const text = npub.trim().toLowerCase();
  if (!text.startsWith('npub1') || text.length !== 63) return '';
  const words: number[] = [];
  for (const c of text.slice(5)) {
    const value = CHARSET.indexOf(c);
    if (value < 0) return '';
    words.push(value);
  }
  const hrp = 'npub';
  const expanded = [...[...hrp].map((c) => c.charCodeAt(0) >> 5), 0, ...[...hrp].map((c) => c.charCodeAt(0) & 31)];
  if (polymod([...expanded, ...words]) !== 1) return '';
  let acc = 0;
  let bits = 0;
  let hex = '';
  for (const word of words.slice(0, -6)) {
    acc = ((acc << 5) | word) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      hex += ((acc >>> bits) & 0xff).toString(16).padStart(2, '0');
    }
  }
  return hex.length === 64 ? hex : '';
}

/** A hex pubkey from hex or `npub` input, or '' when it is neither. */
export function pubkeyFrom(input: string): string {
  const text = input.trim().replace(/^nostr:/i, '');
  if (/^[0-9a-fA-F]{64}$/.test(text)) return text.toLowerCase();
  return npubDecode(text);
}

/** `npub1abcd…wxyz`: enough to recognise, short enough for a row. */
export function shortNpub(npub: string): string {
  return npub.length > 20 ? `${npub.slice(0, 10)}…${npub.slice(-6)}` : npub;
}
