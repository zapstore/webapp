import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { restoreSigner, signAs, type Signer } from '#lib/utils/nostr/signer.ts';
import { COMMENT_RELAYS } from '#modules/apps/relays.ts';
import { commentTags, type Anchor, type CommentParent } from '#modules/apps/social-tags.ts';
import { socialHub } from '#modules/apps/utils/social-hub.ts';

/** The signed-in key can no longer sign here: the extension is gone, or the connect session ended. The visitor signs in again. */
export class SignInNeeded extends Error {
  constructor() {
    super('Your sign-in has ended. Sign in again to continue.');
  }
}

let restored: Promise<{ signer: Signer; user: string } | null> | undefined;

/** The signer paired at sign-in, opened once per page. Null when this browser has none. */
export function pairedSigner(): Promise<{ signer: Signer; user: string } | null> {
  restored ??= restoreSigner().catch(() => null);
  return restored;
}

/** Where a comment goes: the catalog relay and the relays the Android app reads, so each app sees it. */
export function commentRelays(relay = CATALOG_RELAY_URL): string[] {
  return [...new Set([relay, ...COMMENT_RELAYS])];
}

/**
 * Signs a comment, or a reply when `parent` is set, and sends it. It shows on this page at once through the page's
 * {@link socialHub}. Throws {@link SignInNeeded} without a signer, and an error with a sentence when no relay took it.
 */
export async function sendComment(anchor: Anchor, text: string, parent?: CommentParent, version = ''): Promise<void> {
  const body = text.trim();
  if (!body) throw new Error('Write something first.');
  const paired = await pairedSigner();
  if (!paired) throw new SignInNeeded();
  let event;
  try {
    event = await signAs(paired.signer, paired.user, {
      kind: 1111,
      created_at: Math.floor(Date.now() / 1000),
      tags: commentTags(anchor, parent, version),
      content: body,
    });
  } catch (err) {
    throw new Error(err instanceof Error && err.message ? `Could not sign: ${err.message}` : 'Signing was cancelled.');
  }
  const sent = (await socialHub().publish(commentRelays(), event)).filter((outcome) => outcome.ok);
  if (!sent.length) throw new Error('No relay accepted your comment. It shows here for now. Try again in a moment.');
}

/**
 * Signs `template` with the paired key and sends it to the catalog relay only, without showing it on this page.
 * Throws {@link SignInNeeded} without a signer, and the relay's own reason when it refuses: its `blocked:` or `invalid:` text
 * is the useful part, so it is passed on cleaned of the prefix.
 */
export async function sendToCatalog(template: { kind: number; created_at: number; tags: string[][]; content: string }): Promise<{ id: string }> {
  const paired = await pairedSigner();
  if (!paired) throw new SignInNeeded();
  let event;
  try {
    event = await signAs(paired.signer, paired.user, template);
  } catch (err) {
    throw new Error(err instanceof Error && err.message ? `Could not sign: ${err.message}` : 'Signing was cancelled.');
  }
  if (event.created_at !== template.created_at) throw new Error('Your signer changed the time of the event. Use a signer that keeps it, or run the commands again.');
  const outcomes = await socialHub().publish([CATALOG_RELAY_URL], event, { local: false });
  const took = outcomes.some((outcome) => outcome.ok);
  if (!took) {
    const why = outcomes.find((outcome) => outcome.message)?.message.replace(/^[a-z-]+:\s*/i, '') ?? '';
    throw new Error(why ? `The Zapstore relay refused it: ${why}` : 'The Zapstore relay did not answer. Try again in a moment.');
  }
  return { id: event.id };
}
