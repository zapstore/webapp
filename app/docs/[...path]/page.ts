import { redirect } from '@webjsdev/core';

/** `/docs/publish` and the rest of the old address, moved to `/help`. */
export default function OldDocsPage({ params }: { params: { path?: string | string[] } }) {
  const rest = Array.isArray(params.path) ? params.path.join('/') : (params.path ?? '');
  throw redirect(`/help/${rest.replace(/[^A-Za-z0-9._/-]/g, '')}`, 308);
}
