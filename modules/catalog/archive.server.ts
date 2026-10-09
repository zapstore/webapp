import { createHash } from 'node:crypto';
import { zstdDecompressSync } from 'node:zlib';

const MAX_UNCOMPRESSED = 1024 * 1024 * 1024;
// A from=0 snapshot is one diff.jsonl. The live catalog is larger than 8MB.
const MAX_MEMBER = 64 * 1024 * 1024;
const MAX_MEMBERS = 200_000;

export interface Member {
  name: string;
  data: Buffer;
}

/** One catalog bundle: zstd frame, then a ustar archive. Manifest is first. */
export function readBundle(compressed: Uint8Array): Member[] {
  let raw: Buffer;
  try {
    raw = Buffer.from(zstdDecompressSync(compressed, { maxOutputLength: MAX_UNCOMPRESSED }));
  } catch {
    throw new Error('invalid catalog bundle');
  }
  const members: Member[] = [];
  const seen = new Set<string>();
  let offset = 0;
  while (offset + 512 <= raw.length) {
    const header = raw.subarray(offset, offset + 512);
    offset += 512;
    if (header.every((byte) => byte === 0)) break;
    if (members.length >= MAX_MEMBERS) throw new Error('invalid catalog bundle');
    const name = tarName(header);
    const size = Number.parseInt(text(header.subarray(124, 136)).trim(), 8);
    const type = header[156] ?? 0;
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_MEMBER) throw new Error(`bad member ${name}`);
    if (type !== 0 && type !== 48) throw new Error(`unexpected catalog member ${name}`);
    if (seen.has(name)) throw new Error(`duplicate path ${name}`);
    seen.add(name);
    const data = Buffer.from(raw.subarray(offset, offset + size));
    if (data.length !== size) throw new Error(`truncated member ${name}`);
    offset += size + ((512 - (size % 512)) % 512);
    members.push({ name, data });
  }
  if (members.length === 0 || members[0]?.name !== 'manifest.json') throw new Error('manifest.json must come first');
  const names = members.slice(1).map((member) => member.name);
  const sorted = [...names].sort();
  if (names.some((name, index) => name !== sorted[index])) throw new Error('tar members after manifest.json must be lexicographic');
  return members;
}

export function sha256(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

function tarName(header: Buffer): string {
  const name = text(header.subarray(0, 100));
  const prefix = text(header.subarray(345, 500));
  const full = prefix ? `${prefix}/${name}` : name;
  if (!full || full.includes('\0')) throw new Error('invalid tar name');
  return full;
}

function text(bytes: Buffer): string {
  const end = bytes.indexOf(0);
  return bytes.subarray(0, end === -1 ? bytes.length : end).toString('utf8');
}
