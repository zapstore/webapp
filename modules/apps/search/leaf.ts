import { VECTOR_DIMS } from '#modules/apps/search/rank.ts';

/** leaf-ir-v1 query prefix, including the trailing space. */
export const QUERY_PROMPT = 'Represent this sentence for searching relevant passages: ';

export const HIDDEN_DIM = 384;

const MAX_TOKENS = 512;
const QUANT_ABS = 0.3;
const QUANT_MAX = 127;

export interface Vocab {
  ids: Map<string, number>;
  unk: number;
  cls: number;
  sep: number;
}

export function loadVocab(text: string): Vocab {
  let body = text;
  if (body.endsWith('\n')) body = body.slice(0, -1);
  const ids = new Map<string, number>();
  for (const line of body.split('\n')) ids.set(line.endsWith('\r') ? line.slice(0, -1) : line, ids.size);
  const unk = required(ids, '[UNK]');
  const cls = required(ids, '[CLS]');
  const sep = required(ids, '[SEP]');
  return { ids, unk, cls, sep };
}

/** WordPiece ids, matching the enricher's leaf-ir-v1 encoder. */
export function encodeText(vocab: Vocab, text: string): number[] {
  const ids = [vocab.cls];
  for (const word of basicTokens(text.toLowerCase())) {
    ids.push(...wordPiece(vocab, word));
    if (ids.length >= MAX_TOKENS - 1) break;
  }
  if (ids.length > MAX_TOKENS - 1) ids.length = MAX_TOKENS - 1;
  ids.push(vocab.sep);
  return ids;
}

export function loadDense(bytes: Uint8Array): { weight: Float32Array; bias: Float32Array } {
  if (bytes.byteLength < 8) throw new Error('dense: short file');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const headerLength = Number(view.getBigUint64(0, true));
  if (headerLength <= 0 || 8 + headerLength > bytes.byteLength) throw new Error('dense: bad header');
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + headerLength))) as Record<string, DenseTensor>;
  const body = bytes.subarray(8 + headerLength);
  const weight = f32Tensor(header, body, 'linear.weight');
  const bias = f32Tensor(header, body, 'linear.bias');
  if (weight.length !== HIDDEN_DIM * VECTOR_DIMS || bias.length !== VECTOR_DIMS) {
    throw new Error('dense: bad shape');
  }
  return { weight, bias };
}

/** Mean-pool, project, L2-normalize, and quantize one token sequence. Hidden width is {@link HIDDEN_DIM}. */
export function projectQuantize(hidden: Float32Array, tokens: number, weight: Float32Array, bias: Float32Array): Int8Array {
  return quantize(l2(project(meanPool(hidden, tokens), weight, bias)));
}

export function quantize(values: ArrayLike<number>): Int8Array {
  const scale = QUANT_ABS / QUANT_MAX;
  const out = new Int8Array(values.length);
  for (let i = 0; i < values.length; i++) {
    let q = roundHalfAway((values[i] ?? 0) / scale);
    if (q > QUANT_MAX) q = QUANT_MAX;
    if (q < -QUANT_MAX) q = -QUANT_MAX;
    out[i] = q;
  }
  return out;
}

interface DenseTensor {
  dtype: string;
  data_offsets: [number, number];
}

function required(ids: Map<string, number>, token: string): number {
  const id = ids.get(token);
  if (id == null) throw new Error(`vocab missing ${token}`);
  return id;
}

function wordPiece(vocab: Vocab, word: string): number[] {
  if (!word) return [];
  const whole = vocab.ids.get(word);
  if (whole != null) return [whole];
  const chars = [...word];
  const out: number[] = [];
  let start = 0;
  while (start < chars.length) {
    let end = chars.length;
    let found: number | undefined;
    while (end > start) {
      const piece = chars.slice(start, end).join('');
      const id = vocab.ids.get(start > 0 ? `##${piece}` : piece);
      if (id != null) {
        found = id;
        break;
      }
      end--;
    }
    if (found == null) return [vocab.unk];
    out.push(found);
    start = end;
  }
  return out;
}

function basicTokens(text: string): string[] {
  let built = '';
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 0 || (isControl(cp) && !isSpace(ch))) continue;
    if (isCJK(cp)) built += ` ${ch} `;
    else if (isSpace(ch)) built += ' ';
    else built += ch;
  }
  const out: string[] = [];
  for (const word of built.split(' ')) {
    if (word) out.push(...splitPunct(word));
  }
  return out;
}

function splitPunct(word: string): string[] {
  const out: string[] = [];
  let current = '';
  for (const ch of word) {
    const cp = ch.codePointAt(0) ?? 0;
    if (isPunctOrSymbol(cp)) {
      if (current) out.push(current);
      current = '';
      out.push(ch);
    } else current += ch;
  }
  if (current) out.push(current);
  return out;
}

function isControl(cp: number): boolean {
  return /^\p{Cc}$/u.test(String.fromCodePoint(cp));
}

function isSpace(ch: string): boolean {
  return /^\s$/u.test(ch);
}

function isPunctOrSymbol(cp: number): boolean {
  return /^[\p{P}\p{S}]$/u.test(String.fromCodePoint(cp));
}

function isCJK(cp: number): boolean {
  return (cp >= 0x3040 && cp <= 0x30ff) || (cp >= 0x3400 && cp <= 0x4dbf) || (cp >= 0x20000 && cp <= 0x2a6df) || /^\p{Script=Han}$/u.test(String.fromCodePoint(cp));
}

function f32Tensor(header: Record<string, DenseTensor>, body: Uint8Array, name: string): Float32Array {
  const tensor = header[name];
  if (!tensor || tensor.dtype !== 'F32') throw new Error(`dense: ${name}`);
  const [start, end] = tensor.data_offsets;
  if (start < 0 || end < start || end > body.byteLength) throw new Error(`dense: ${name} offsets`);
  const raw = body.subarray(start, end);
  if (raw.byteLength % 4 !== 0) throw new Error(`dense: ${name} size`);
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const out = new Float32Array(raw.byteLength / 4);
  for (let i = 0; i < out.length; i++) out[i] = view.getFloat32(i * 4, true);
  return out;
}

function meanPool(hidden: Float32Array, seq: number): Float32Array {
  const sum = new Float32Array(HIDDEN_DIM);
  let count = 0;
  for (let token = 0; token < seq; token++) {
    const offset = token * HIDDEN_DIM;
    for (let dim = 0; dim < HIDDEN_DIM; dim++) sum[dim] = Math.fround((sum[dim] ?? 0) + (hidden[offset + dim] ?? 0));
    count++;
  }
  if (count === 0) return sum;
  const n = Math.fround(count);
  for (let dim = 0; dim < HIDDEN_DIM; dim++) sum[dim] = Math.fround((sum[dim] ?? 0) / n);
  return sum;
}

function project(pooled: Float32Array, weight: Float32Array, bias: Float32Array): Float32Array {
  const output = new Float32Array(bias);
  for (let row = 0; row < VECTOR_DIMS; row++) {
    let sum = 0;
    const offset = row * HIDDEN_DIM;
    for (let column = 0; column < HIDDEN_DIM; column++) {
      sum = Math.fround(sum + Math.fround((pooled[column] ?? 0) * (weight[offset + column] ?? 0)));
    }
    output[row] = Math.fround((output[row] ?? 0) + sum);
  }
  return output;
}

function l2(values: Float32Array): Float32Array {
  let sum = 0;
  for (const value of values) sum += value * value;
  const length = Math.sqrt(sum);
  if (length === 0) return values;
  const inverse = Math.fround(1 / length);
  for (let i = 0; i < values.length; i++) values[i] = Math.fround((values[i] ?? 0) * inverse);
  return values;
}

function roundHalfAway(value: number): number {
  if (Number.isNaN(value)) return 0;
  return value >= 0 ? Math.floor(value + 0.5) : Math.ceil(value - 0.5);
}
