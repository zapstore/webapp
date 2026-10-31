import { notFound, redirect } from '@webjsdev/core';
import type { PageProps } from '@webjsdev/core';
import { addressOf } from '#lib/utils/naddr.ts';
import { npubEncode } from '#lib/utils/npub.ts';

/** `/stacks/<naddr>` is the address of a stack. It goes to the stack's own page. */
export default function StackAddress({ params }: PageProps<'/stacks/[key]'>) {
  const address = addressOf(decodeURIComponent(params.key), 30267);
  if (!address) notFound();
  redirect(`/stacks/${npubEncode(address.pubkey)}/${encodeURIComponent(address.identifier)}`, 308);
}
