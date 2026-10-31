import { npubEncode } from '#lib/utils/npub.ts';
import { relayDB, rows, text } from '#db/relay.server.ts';
import { c1Proofs, proofBetter, proofRank, type C1View } from './proofs.server.ts';
import { KIND, banReason, blacklist, eventsOfKind, listings, profile, profileNames, tagOf } from './relay.server.ts';
import { webURL } from './app.server.ts';
import type { PublisherRow, PublisherApp, PublisherDetail } from '../types.ts';
export type { PublisherRow, PublisherApp, PublisherDetail };

const HEX64 = /^[0-9a-f]{64}$/;

export function publishersView(rawQ: string): { q: string; rows: PublisherRow[]; total: number } {
  const q = rawQ.trim();
  const by = new Map<string, { names: string[]; ids: string[]; newest: number }>();
  for (const [id, head] of listings()) {
    if (!HEX64.test(head.pubkey)) continue;
    const acc = by.get(head.pubkey) ?? { names: [], ids: [], newest: 0 };
    by.set(head.pubkey, acc);
    acc.names.push(head.name || id);
    acc.ids.push(id);
    acc.newest = Math.max(acc.newest, head.at);
  }
  const names = profileNames(by.keys());
  const banned = new Set(blacklist().filter((b) => b.kind === 'nostr').map((b) => b.id.toLowerCase()));
  const needle = q.toLowerCase();
  const out: PublisherRow[] = [];
  for (const [pubkey, acc] of by) {
    acc.names.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    const row: PublisherRow = {
      pubkey,
      name: names.get(pubkey) ?? '',
      label: acc.names.slice(0, 3).join(', '),
      count: acc.ids.length,
      banned: banned.has(pubkey),
      newest: acc.newest,
    };
    const hay = [row.name, pubkey, npubEncode(pubkey), ...acc.ids, ...acc.names].join(' ').toLowerCase();
    if (needle && !hay.includes(needle)) continue;
    out.push(row);
  }
  out.sort((a, b) => b.count - a.count || (a.name || a.pubkey).toLowerCase().localeCompare((b.name || b.pubkey).toLowerCase()));
  return { q, rows: out, total: by.size };
}

/** Each app's current certificate: the newest asset this publisher signed for it that names one. */
function signingCerts(pubkey: string, apps: PublisherApp[]): void {
  const index = new Map(apps.map((a, i) => [a.id, i]));
  const newest = new Map<string, number>();
  for (const ev of eventsOfKind(KIND.asset, 'AND pubkey = ?', pubkey)) {
    const id = tagOf(ev.tags, 'i');
    const hash = tagOf(ev.tags, 'apk_certificate_hash');
    const i = index.get(id);
    if (i === undefined || !hash || ev.created_at < (newest.get(id) ?? 0)) continue;
    newest.set(id, ev.created_at);
    apps[i]!.cert = hash.toLowerCase();
  }
}

/** Apps whose assets are signed by each leftover certificate. */
function nameCertApps(proofs: C1View[], names: Map<string, string>): void {
  const db = relayDB();
  if (!db || proofs.length === 0) return;
  const certs = proofs.map((p) => p.cert);
  const seen = new Map<string, Set<string>>();
  const found = rows(
    db,
    `SELECT lower(t.value) AS cert, json(e.tags) AS tags FROM tags t JOIN events e ON e.id = t.event_id
     WHERE e.kind = ? AND t.key = 'apk_certificate_hash' AND lower(t.value) IN (${certs.map(() => '?').join(',')})`,
    KIND.asset, ...certs,
  );
  for (const r of found) {
    let id = '';
    try {
      id = tagOf(JSON.parse(text(r, 'tags')), 'i');
    } catch {
      continue;
    }
    if (!id) continue;
    const set = seen.get(text(r, 'cert')) ?? new Set<string>();
    seen.set(text(r, 'cert'), set);
    set.add(id);
  }
  for (const proof of proofs) {
    proof.apps = [...(seen.get(proof.cert) ?? [])]
      .map((id) => ({ id, name: names.get(id) || id }))
      .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.id.localeCompare(b.id));
  }
}

export function publisherDetail(pubkey: string): PublisherDetail {
  const p = profile(pubkey);
  const listed = listings();
  const apps: PublisherApp[] = [...listed.values()]
    .filter((h) => h.pubkey === pubkey)
    .map((h) => ({ id: h.id, name: h.name || h.id, updated: h.at, cert: '', proof: null }))
    .sort((a, b) => b.updated - a.updated || a.id.localeCompare(b.id));
  signingCerts(pubkey, apps);

  const best = new Map<string, C1View>();
  for (const proof of c1Proofs(pubkey, '')) {
    const cur = best.get(proof.cert);
    if (!cur || proofBetter(proof, cur)) best.set(proof.cert, proof);
  }
  const used = new Set<string>();
  for (const app of apps) {
    const proof = app.cert ? best.get(app.cert) : undefined;
    if (proof) {
      app.proof = proof;
      used.add(app.cert);
    }
  }
  const extra = [...best.values()].filter((p) => !used.has(p.cert)).sort((a, b) => proofRank(a.status) - proofRank(b.status) || a.cert.localeCompare(b.cert));
  nameCertApps(extra, new Map([...listed].map(([id, h]) => [id, h.name])));

  return {
    pubkey,
    name: p?.name ?? '',
    nip05: p?.nip05 ?? '',
    website: webURL(p?.website ?? ''),
    banned: banReason('nostr', pubkey) !== null,
    apps,
    extra,
  };
}
