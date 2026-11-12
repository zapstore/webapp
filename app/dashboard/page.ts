import { redirect } from '@webjsdev/core';
import { npubEncode } from '#lib/utils/npub.ts';
import { requireSession } from '#modules/admin/session.server.ts';

export const metadata = { title: 'Profile · Zapstore', cacheControl: 'private, no-store' };

/** There is no dashboard. A key's apps, and what others sent it, are on its own profile. Old links land there. */
export default function Dashboard() {
  const session = requireSession();
  throw redirect(`/profile/${npubEncode(session.pubkey)}`);
}
