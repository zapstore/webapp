import { redirect } from '@webjsdev/core';

/** The old help landing. */
export default function OldDocsIndex() {
  throw redirect('/help', 308);
}
