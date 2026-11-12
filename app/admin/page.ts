import { redirect } from '@webjsdev/core';

/** The dashboard used to live here. Old links, bookmarks and the docs still say /admin. */
export default function AdminMoved() {
  throw redirect('/dashboard');
}

export const metadata = { title: 'Dashboard · Zapstore', cacheControl: 'private, no-store' };
