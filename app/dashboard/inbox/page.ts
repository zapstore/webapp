import { redirect } from '@webjsdev/core';
import { npubEncode } from '#lib/utils/npub.ts';
import { requireSession } from '#modules/admin/session.server.ts';

export const metadata = { title: 'Activity · Zapstore', cacheControl: 'private, no-store' };

/** The inbox is part of the key's Activity on its profile. Old links land there. */
export default function Inbox() {
  const session = requireSession();
  throw redirect(`/profile/${npubEncode(session.pubkey)}#activity`);
}
