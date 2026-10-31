import { redirect } from '@webjsdev/core';
import { requireStaff } from '#modules/admin/session.server.ts';

export default function Admin() {
  requireStaff();
  throw redirect('/admin/stats');
}
