import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PROOF_SECONDS, ProofError, parsePasted, proofMessage, proofTags, signCommand, verifyPasted } from '../../modules/admin/utils/proof.ts';
import { EC, MESSAGE, RSA } from './proof-fixtures.ts';

const PUBKEY = '7e7e9c42a91bfef19fa929e0fda6b8e6d8e7bb8bd6d8e5d4cae1d8b4c8f7e8a1';

test('default proof lifetime is two years, matching zsp DefaultExpiry', () => {
  assert.equal(PROOF_SECONDS, 63_072_000);
});

test('the message is the NIP-C1 text for the pubkey and the two times', () => {
  assert.equal(proofMessage(1790000000, 1853000000, PUBKEY), MESSAGE);
});

test('a signature made by the printed commands verifies for an RSA and an EC certificate', async () => {
  await verifyPasted({ signature: RSA.signature, cert: RSA.cert }, RSA.hash, MESSAGE);
  await verifyPasted({ signature: EC.signature, cert: EC.cert }, EC.hash, MESSAGE);
});

test('a signature for another message, or a certificate that is not the app’s, is refused', async () => {
  await assert.rejects(verifyPasted({ signature: RSA.signature, cert: RSA.cert }, RSA.hash, MESSAGE.replace('1790000000', '1790000001')), /signature does not match/);
  await assert.rejects(verifyPasted({ signature: EC.signature, cert: EC.cert }, EC.hash, MESSAGE + ' '), /signature does not match/);
  await assert.rejects(verifyPasted({ signature: RSA.signature, cert: RSA.cert }, EC.hash, MESSAGE), /not the one that signs this app/);
  await assert.rejects(verifyPasted({ signature: RSA.signature, cert: EC.cert }, EC.hash, MESSAGE), ProofError);
});

test('pasted output is read by its labels, with the lines in either order', () => {
  const pasted = parsePasted(`Importing keystore x to y...\ncert: ${RSA.cert}\nsignature: ${RSA.signature}\n`);
  assert.deepEqual(pasted, { signature: RSA.signature, cert: RSA.cert });
  assert.throws(() => parsePasted(`signature: ${RSA.signature}`), /both lines/);
  assert.throws(() => parsePasted('hello'), ProofError);
});

test('the proof carries the certificate, signature, expiry and, when set, the delegate', () => {
  const tags = proofTags(RSA.hash.toUpperCase(), { signature: 's', cert: 'c' }, 1853000000, ` ${PUBKEY.toUpperCase()}`.trim());
  assert.deepEqual(tags, [['d', RSA.hash], ['signature', 's'], ['expiry', '1853000000'], ['cert', 'c'], ['delegation', PUBKEY]]);
  assert.equal(proofTags(RSA.hash, { signature: 's', cert: 'c' }, 1).some((tag) => tag[0] === 'delegation'), false);
});

test('the command signs exactly the message and never asks for a password on its line', () => {
  const command = signCommand(MESSAGE);
  assert.ok(command.includes(`printf %s '${MESSAGE}'`));
  assert.doesNotMatch(command, /pass(word)?:|-passin|-storepass/i);
  assert.match(command, /rm -rf "\$T"/);
});
