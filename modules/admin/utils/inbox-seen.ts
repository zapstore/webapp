// What the signed-in key has read of its inbox: the time of the newest item it saw, kept on this device.

const EVENT = 'zapstore:inbox-seen';

function key(pubkey: string) {
  return `zapstore-inbox-seen:${pubkey}`;
}

export function readSeen(pubkey: string): number {
  try {
    return Number(localStorage.getItem(key(pubkey))) || 0;
  } catch {
    return 0;
  }
}

/** Records that everything up to `newest` was seen, and tells the header so its dot goes out. */
export function markSeen(pubkey: string, newest: number): void {
  if (newest <= readSeen(pubkey)) return;
  try {
    localStorage.setItem(key(pubkey), String(newest));
  } catch {
    // Private mode: the dot returns on the next page.
  }
  document.dispatchEvent(new CustomEvent(EVENT, { detail: newest }));
}

/** Runs when something marks the inbox seen, in this page. Returns the way to stop. */
export function onSeen(fn: (newest: number) => void): () => void {
  const handler = (e: Event) => fn(Number((e as CustomEvent).detail) || 0);
  document.addEventListener(EVENT, handler);
  return () => document.removeEventListener(EVENT, handler);
}
