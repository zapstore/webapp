import type { NostrEvent } from '#modules/catalog/event.server.ts';
import { avatarSrc, profileEvent, profileEvents } from '#modules/catalog/read.server.ts';

export interface ProfileFields {
  name: string;
  about: string;
  picture: string;
  nip05: string;
  website: string;
}

const EMPTY: ProfileFields = { name: '', about: '', picture: '', nip05: '', website: '' };

/** A key's kind 0 from the catalog relay. Empty fields when it has none or it does not parse. */
export async function readProfile(pubkey: string): Promise<ProfileFields> {
  const event = await profileEvent(pubkey);
  return event ? fields(event) : EMPTY;
}

/** Several keys at once, keyed by pubkey. A key with no kind 0 is left out. */
export async function readProfiles(pubkeys: string[]): Promise<Map<string, ProfileFields>> {
  const out = new Map<string, ProfileFields>();
  for (const [pubkey, event] of await profileEvents(pubkeys)) out.set(pubkey, fields(event));
  return out;
}

export function fields(event: NostrEvent): ProfileFields {
  try {
    const parsed: unknown = JSON.parse(event.content);
    if (!parsed || typeof parsed !== 'object') return EMPTY;
    const field = (key: string) => {
      const value = Reflect.get(parsed, key);
      return typeof value === 'string' ? value.trim() : '';
    };
    const website = field('website');
    return {
      name: field('display_name') || field('name'),
      about: field('about'),
      picture: avatarSrc(event.pubkey, field('picture')),
      nip05: field('nip05').slice(0, 120),
      website: /^https?:\/\/[^\s]+$/.test(website) ? website : '',
    };
  } catch {
    return EMPTY;
  }
}
