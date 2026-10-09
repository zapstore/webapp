export interface EventRow {
  content: string;
  tags: string;
}

export function eventRow(raw: unknown): EventRow | null {
  if (!raw || typeof raw !== 'object') return null;
  const content = Reflect.get(raw, 'content');
  const tags = Reflect.get(raw, 'tags');
  if (typeof content !== 'string' || typeof tags !== 'string') return null;
  return { content, tags };
}
