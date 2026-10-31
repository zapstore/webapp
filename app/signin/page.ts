import { redirect } from '@webjsdev/core';

/** The old address of the sign-in page. */
export default function OldSignIn() {
  redirect('/sign-in', 308);
}
