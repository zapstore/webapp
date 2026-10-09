export function readTags(tagsJson: string): unknown[] | null {
  let tags: unknown;
  try {
    tags = JSON.parse(tagsJson);
  } catch {
    return null;
  }
  return Array.isArray(tags) ? tags : null;
}

export function tagValue(tags: unknown[], key: string): string {
  for (const tag of tags) {
    if (Array.isArray(tag) && tag[0] === key && typeof tag[1] === 'string') return tag[1];
  }
  return '';
}

export function tagValues(tags: unknown[], key: string): string[] {
  const values: string[] = [];
  for (const tag of tags) {
    if (Array.isArray(tag) && tag[0] === key && typeof tag[1] === 'string' && tag[1]) values.push(tag[1]);
  }
  return values;
}

export function httpsOnly(value: string): string {
  return value.startsWith('https://') ? value : '';
}
