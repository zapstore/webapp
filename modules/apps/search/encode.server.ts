import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { HIDDEN_DIM, QUERY_PROMPT, encodeText, loadDense, loadVocab, projectQuantize, type Vocab } from '#modules/apps/search/leaf.ts';
import * as ort from 'onnxruntime-node';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');

let missing = false;
let chain: Promise<unknown> = Promise.resolve();
let loaded: Promise<Model | null> | undefined;

/** int8 query vector for the normalized residual, or null when the model cannot run. */
export function encodeQuery(text: string): Promise<Int8Array | null> {
  if (!text) return Promise.resolve(null);
  const run = chain.then(() => encodeOne(text), () => encodeOne(text));
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function encodeOne(text: string): Promise<Int8Array | null> {
  const model = await session();
  if (!model) return null;
  try {
    const ids = encodeText(model.vocab, QUERY_PROMPT + text);
    const hidden = await infer(model.session, ids);
    return projectQuantize(hidden, ids.length, model.weight, model.bias);
  } catch (error) {
    console.error('search encoder failed:', error instanceof Error ? error.message : error);
    return null;
  }
}

function session(): Promise<Model | null> {
  if (missing) return Promise.resolve(null);
  if (!loaded) {
    loaded = open().then(
      (model) => model,
      (error: unknown) => {
        console.error('search encoder unavailable:', error instanceof Error ? error.message : error);
        missing = true;
        return null;
      },
    );
  }
  return loaded;
}

async function open(): Promise<Model | null> {
  const dir = modelDir();
  if (!dir) {
    missing = true;
    return null;
  }
  const vocab = loadVocab(readFileSync(resolve(dir, 'vocab.txt'), 'utf8'));
  const dense = loadDense(readFileSync(resolve(dir, 'dense.safetensors')));
  const session = await ort.InferenceSession.create(resolve(dir, 'model_quantized.onnx'), {
    executionProviders: ['cpu'],
    intraOpNumThreads: 1,
    interOpNumThreads: 1,
    graphOptimizationLevel: 'basic',
  });
  return { vocab, weight: dense.weight, bias: dense.bias, session };
}

function modelDir(): string | null {
  const fromEnv = process.env.LEAF_MODEL_DIR?.trim();
  const dir = fromEnv ? resolve(fromEnv) : resolve(repo, 'steroid/.tools/leaf-ir-v1');
  return existsSync(resolve(dir, 'model_quantized.onnx')) ? dir : null;
}

async function infer(session: ort.InferenceSession, ids: number[]): Promise<Float32Array> {
  const length = ids.length;
  const idTensor = new ort.Tensor('int64', bigints(ids), [1, length]);
  const mask = new ort.Tensor('int64', bigints(ids.map(() => 1)), [1, length]);
  const types = new ort.Tensor('int64', new BigInt64Array(length), [1, length]);
  const names = new Set(session.inputNames);
  const feeds: Record<string, ort.Tensor> = {};
  if (names.has('input_ids')) feeds.input_ids = idTensor;
  if (names.has('attention_mask')) feeds.attention_mask = mask;
  if (names.has('token_type_ids')) feeds.token_type_ids = types;
  if (Object.keys(feeds).length === 0) throw new Error('onnx: no known inputs');
  const result = await session.run(feeds);
  const outputName = session.outputNames[0];
  const output = outputName ? result[outputName] : undefined;
  if (!output || output.type !== 'float32') throw new Error('onnx: unexpected output');
  const dims = output.dims;
  if (dims.length !== 3 || dims[1] !== length || dims[2] !== HIDDEN_DIM) throw new Error(`onnx: unexpected shape ${dims.join('x')}`);
  const data = output.data;
  if (!(data instanceof Float32Array) || data.length !== length * HIDDEN_DIM) throw new Error('onnx: bad hidden state');
  return data;
}

function bigints(values: number[]): BigInt64Array {
  const out = new BigInt64Array(values.length);
  for (let i = 0; i < values.length; i++) out[i] = BigInt(values[i] ?? 0);
  return out;
}

interface Model {
  vocab: Vocab;
  weight: Float32Array;
  bias: Float32Array;
  session: ort.InferenceSession;
}
