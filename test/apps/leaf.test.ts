import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { encodeQuery } from '../../modules/apps/search/encode.server.ts';
import { encodeText, loadVocab, quantize } from '../../modules/apps/search/leaf.ts';

const here = dirname(fileURLToPath(import.meta.url));

test('wordpiece matches the enricher vocab', () => {
  const vocab = loadVocab('[PAD]\n[unused0]\n[UNK]\n[CLS]\n[SEP]\nzap\n##store\napp\n');
  const ids = encodeText(vocab, 'Zapstore app');
  assert.deepEqual(ids, [vocab.cls, 5, 6, 7, vocab.sep]);
});

test('quantize clamps to the leaf-ir-v1 range', () => {
  assert.deepEqual([...quantize([-0.3, 0, 0.3, 0.6, -0.6])], [-127, 0, 127, 127, -127]);
});

test('query vector matches the app encoder', async (t) => {
  const model = resolve(here, '../../../steroid/.tools/leaf-ir-v1/model_quantized.onnx');
  if (!existsSync(model)) {
    t.skip();
    return;
  }
  const got = await encodeQuery('maps');
  assert.ok(got);
  const hex = Buffer.from(got.buffer, got.byteOffset, got.byteLength).toString('hex');
  assert.equal(hex, readFileSync(resolve(here, 'maps.hex'), 'utf8').trim());
});
