import { mentionedPubkeys } from '#modules/apps/utils/comment-text.ts';
import { readProfiles } from '#modules/catalog/profile.server.ts';
import { remoteNames } from '#modules/catalog/profile-relays.server.ts';

/**
 * The names of the people some texts mention, by hex pubkey. The catalog relay's kind 0 wins.
 * A mention it does not have is asked of the profile relays. One they do not have is left out and shows as a short npub.
 */
export async function mentionNames(texts: string[]): Promise<Record<string, string>> {
  const pubkeys = [...new Set(texts.flatMap((text) => mentionedPubkeys(text)))].slice(0, 60);
  if (!pubkeys.length) return {};
  const out: Record<string, string> = {};
  for (const [pubkey, profile] of await readProfiles(pubkeys)) if (profile.name) out[pubkey] = profile.name;
  const missing = pubkeys.filter((pubkey) => !out[pubkey]);
  if (missing.length) Object.assign(out, await remoteNames(missing));
  return out;
}
