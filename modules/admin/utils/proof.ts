// A NIP-C1 proof, made without the site ever seeing a private key. The certificate's key signs one fixed message on the
// developer's machine; this reads the two public results back, checks them the way the relay will, and the developer's
// Nostr key signs the event in the browser. Pure and browser-safe, so tests run it too.

/** Two years — matches `zsp/internal/identity.DefaultExpiryUnix` (63_072_000). */
export const PROOF_SECONDS = 2 * 365 * 24 * 60 * 60;

/** A failure with a sentence for the person. */
export class ProofError extends Error {}

/** The message the certificate's key signs (NIP-C1, Proof Message). */
export function proofMessage(createdAt: number, expiry: number, pubkey: string): string {
  return `Verifying at ${createdAt} until ${expiry} that I control the following Nostr public key: ${pubkey}`;
}

/**
 * The commands that sign the message with the certificate's key from a Java keystore, using only keytool and openssl.
 * The key stays on their machine: the password prompts are keytool's and openssl's own, and the temporary copy is deleted.
 * It prints the two public results the site needs.
 */
export function signCommand(message: string): string {
  return [
    'KEYSTORE=path/to/release.jks   # your signing keystore',
    'ALIAS=release                  # its key alias; keytool -list -keystore "$KEYSTORE" shows it',
    'T=$(mktemp -d)',
    'keytool -importkeystore -srckeystore "$KEYSTORE" -srcalias "$ALIAS" -destkeystore "$T/k.p12" -deststoretype PKCS12',
    'openssl pkcs12 -in "$T/k.p12" -nodes -nocerts | openssl pkey -out "$T/k.pem"',
    `printf %s '${message}' | openssl dgst -sha256 -sign "$T/k.pem" | base64 | tr -d '\\n' | sed 's/^/signature: /'; echo`,
    'keytool -exportcert -alias "$ALIAS" -keystore "$KEYSTORE" | base64 | tr -d \'\\n\' | sed \'s/^/cert: /\'; echo',
    'rm -rf "$T"',
  ].join('\n');
}

/** What the commands print. */
export interface Pasted {
  signature: string;
  cert: string;
}

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/** The `signature:` and `cert:` lines out of pasted output. Throws a {@link ProofError} naming what is missing. */
export function parsePasted(text: string): Pasted {
  const find = (label: string) => {
    const match = new RegExp(`${label}\\s*[:=]\\s*([A-Za-z0-9+/=]+)`, 'i').exec(text);
    return match?.[1] ?? '';
  };
  const signature = find('signature');
  const cert = find('cert');
  if (!signature || !cert) {
    throw new ProofError('Paste both lines the commands printed: the one starting “signature:” and the one starting “cert:”.');
  }
  if (!BASE64.test(signature) || !BASE64.test(cert)) throw new ProofError('The signature or certificate is not valid base64. Paste the lines as they were printed.');
  return { signature, cert };
}

function fromBase64(value: string): Uint8Array {
  const raw = atob(value);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

interface Der {
  tag: number;
  start: number;
  body: number;
  end: number;
}

function der(bytes: Uint8Array, at: number): Der {
  const tag = bytes[at];
  let len = bytes[at + 1];
  if (tag === undefined || len === undefined) throw new ProofError('The certificate is cut short.');
  let body = at + 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    if (n < 1 || n > 4) throw new ProofError('The certificate is not valid.');
    len = 0;
    for (let i = 0; i < n; i++) len = (len << 8) | (bytes[body + i] ?? 0);
    body += n;
  }
  if (body + len > bytes.length) throw new ProofError('The certificate is cut short.');
  return { tag, start: at, body, end: body + len };
}

function children(bytes: Uint8Array, item: Der): Der[] {
  const out: Der[] = [];
  for (let at = item.body; at < item.end;) {
    const child = der(bytes, at);
    out.push(child);
    at = child.end;
  }
  return out;
}

const same = (a: Uint8Array, b: number[]) => a.length === b.length && b.every((v, i) => a[i] === v);

const RSA_OID = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01];
const EC_OID = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01];
const CURVES: { name: 'P-256' | 'P-384' | 'P-521'; oid: number[]; size: number }[] = [
  { name: 'P-256', oid: [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07], size: 32 },
  { name: 'P-384', oid: [0x2b, 0x81, 0x04, 0x00, 0x22], size: 48 },
  { name: 'P-521', oid: [0x2b, 0x81, 0x04, 0x00, 0x23], size: 66 },
];

/** The certificate's public key as SPKI, and which algorithm it is for. */
function publicKey(cert: Uint8Array): { spki: Uint8Array; kind: 'rsa' } | { spki: Uint8Array; kind: 'ec'; curve: (typeof CURVES)[number] } {
  const [tbs] = children(cert, der(cert, 0));
  if (!tbs) throw new ProofError('The certificate is not valid.');
  const fields = children(cert, tbs);
  const first = fields[0]?.tag === 0xa0 ? 1 : 0;
  const info = fields[first + 5];
  if (!info) throw new ProofError('The certificate has no public key.');
  const spki = cert.slice(info.start, info.end);
  const [algorithm] = children(cert, info);
  const [oid, parameters] = algorithm ? children(cert, algorithm) : [];
  if (!oid) throw new ProofError('The certificate has no public key.');
  const id = cert.slice(oid.body, oid.end);
  if (same(id, RSA_OID)) return { spki, kind: 'rsa' };
  if (same(id, EC_OID) && parameters) {
    const curveId = cert.slice(parameters.body, parameters.end);
    const curve = CURVES.find((c) => same(curveId, c.oid));
    if (curve) return { spki, kind: 'ec', curve };
  }
  throw new ProofError('This certificate’s key type is not supported. Use zsp instead.');
}

/** An ASN.1 DER ECDSA signature as the fixed-width r and s that WebCrypto expects. */
function rawSignature(signature: Uint8Array, size: number): Uint8Array {
  const [pair] = [der(signature, 0)];
  const [r, s] = children(signature, pair);
  if (!r || !s) throw new ProofError('The signature is not valid.');
  const fit = (item: Der) => {
    let value = signature.slice(item.body, item.end);
    while (value.length > size && value[0] === 0) value = value.slice(1);
    if (value.length > size) throw new ProofError('The signature is not valid.');
    const out = new Uint8Array(size);
    out.set(value, size - value.length);
    return out;
  };
  const out = new Uint8Array(size * 2);
  out.set(fit(r), 0);
  out.set(fit(s), size);
  return out;
}

/**
 * Checks what the relay will check: the certificate is the one the app is signed with (its SHA-256 is `certHash`), and its key
 * signed `message`. Throws a {@link ProofError} saying which part is wrong.
 */
export async function verifyPasted(pasted: Pasted, certHash: string, message: string): Promise<void> {
  let cert: Uint8Array;
  let signature: Uint8Array;
  try {
    cert = fromBase64(pasted.cert);
    signature = fromBase64(pasted.signature);
  } catch {
    throw new ProofError('The signature or certificate is not valid base64. Paste the lines as they were printed.');
  }
  if (hex(await crypto.subtle.digest('SHA-256', cert as BufferSource)) !== certHash.toLowerCase()) {
    throw new ProofError('This certificate is not the one that signs this app. Use the keystore the released APK was signed with.');
  }
  const key = publicKey(cert);
  const data = new TextEncoder().encode(message);
  let ok = false;
  try {
    if (key.kind === 'rsa') {
      const imported = await crypto.subtle.importKey('spki', key.spki as BufferSource, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', imported, signature as BufferSource, data);
    } else {
      const imported = await crypto.subtle.importKey('spki', key.spki as BufferSource, { name: 'ECDSA', namedCurve: key.curve.name }, false, ['verify']);
      ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, imported, rawSignature(signature, key.curve.size) as BufferSource, data);
    }
  } catch (err) {
    if (err instanceof ProofError) throw err;
    ok = false;
  }
  if (!ok) throw new ProofError('The signature does not match. Run the commands exactly as shown, from the top, and paste the new output. If you reloaded this page, use the command it shows now.');
}

/** The tags of the kind 30509 proof. `delegate` is the CI key that may publish for this certificate, or ''. */
export function proofTags(certHash: string, pasted: Pasted, expiry: number, delegate = ''): string[][] {
  const tags = [['d', certHash.toLowerCase()], ['signature', pasted.signature], ['expiry', String(expiry)], ['cert', pasted.cert]];
  if (delegate) tags.push(['delegation', delegate.toLowerCase()]);
  return tags;
}
