import { parseEvent, type NostrEvent } from '#modules/catalog/event.server.ts';
import { fields, type ProfileFields } from '#modules/catalog/profile.server.ts';

/**
 * Relays that keep a kind 0 for people who never published an app here.
 * purplepag.es is the profile directory; nostr.band indexes widely.
 * The catalog relay only asks wss://relay.vertexlab.io, and only when a key publishes an app.
 */
const RELAYS = ['wss://purplepag.es', 'wss://relay.nostr.band'];
const WAIT_MS = 2500;
const TTL_MS = 10 * 60 * 1000;

const EMPTY: ProfileFields = { name: '', about: '', picture: '', nip05: '', website: '' };
const cached = new Map<string, { fields: ProfileFields; until: number }>();

function blank(profile: ProfileFields): boolean {
  return !profile.name && !profile.about && !profile.picture && !profile.nip05 && !profile.website;
}

/** Kind 0 for pubkeys the catalog relay does not have. A miss is remembered too, so the next page does not wait again. */
export async function remoteProfiles(pubkeys: string[]): Promise<Map<string, ProfileFields>> {
  const now = Date.now();
  const out = new Map<string, ProfileFields>();
  const missing: string[] = [];
  for (const pubkey of pubkeys.map((key) => key.toLowerCase())) {
    const hit = cached.get(pubkey);
    if (hit && hit.until > now) out.set(pubkey, hit.fields);
    else missing.push(pubkey);
  }
  if (!missing.length) return out;
  const wanted = new Set(missing);
  const best = new Map<string, NostrEvent>();
  for (const event of (await Promise.all(RELAYS.map((url) => ask(url, missing)))).flat()) {
    const pubkey = event.pubkey.toLowerCase();
    if (!wanted.has(pubkey)) continue;
    const prev = best.get(pubkey);
    if (!prev || event.created_at > prev.created_at) best.set(pubkey, event);
  }
  for (const pubkey of missing) {
    const profile = best.has(pubkey) ? fields(best.get(pubkey)!) : EMPTY;
    cached.set(pubkey, { fields: profile, until: now + TTL_MS });
    out.set(pubkey, profile);
  }
  return out;
}

/** One profile, or null when neither relay has a kind 0 for the key. */
export async function remoteProfile(pubkey: string): Promise<ProfileFields | null> {
  const profile = (await remoteProfiles([pubkey])).get(pubkey) ?? EMPTY;
  return blank(profile) ? null : profile;
}

/** Names for pubkeys the catalog relay has no kind 0 for. */
export async function remoteNames(pubkeys: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [pubkey, profile] of await remoteProfiles(pubkeys)) if (profile.name) out[pubkey] = profile.name;
  return out;
}

/** One kind 0 query. A relay that fails or stays quiet counts as nothing. */
function ask(url: string, authors: string[]): Promise<NostrEvent[]> {
  return new Promise((resolve) => {
    const found: NostrEvent[] = [];
    let settled = false;
    let ws: WebSocket | undefined;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws?.close();
      } catch {
        // The socket may already be closed.
      }
      resolve(found);
    };
    const timer = setTimeout(finish, WAIT_MS);
    try {
      ws = new WebSocket(url);
    } catch {
      finish();
      return;
    }
    ws.addEventListener('open', () => {
      ws?.send(JSON.stringify(['REQ', 'profiles', { kinds: [0], authors, limit: authors.length }]));
    });
    ws.addEventListener('message', (ev) => {
      let msg: unknown;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (!Array.isArray(msg)) return;
      if (msg[0] === 'EOSE') {
        finish();
        return;
      }
      if (msg[0] !== 'EVENT' || !msg[2] || typeof msg[2] !== 'object') return;
      try {
        const event = parseEvent(JSON.stringify(msg[2]));
        if (event.kind === 0) found.push(event);
      } catch {
        // A malformed or badly signed event is ignored.
      }
    });
    ws.addEventListener('error', finish);
    ws.addEventListener('close', finish);
  });
}
