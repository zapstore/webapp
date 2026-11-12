import {
  EventStore,
  getZapRequest,
  getZapSender,
  isFromCache,
  isValidZap,
  markFromCache,
  normalizeURL,
  NostrIDB,
  persistEventsToCache,
  RelayPool,
  verifyEvent,
  type Filter,
  type NostrEvent,
} from '../../../lib/vendor/applesauce.browser.js';
import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { PROFILE_RELAYS } from '#modules/apps/relays.ts';
import { mentionedPubkeys } from '#modules/apps/utils/comment-text.ts';

/** Iolite's one-shot window: the first EOSE opens it, every relay keeps importing for this long, then the step is settled. */
const EOSE_WINDOW_MS = 200;
/** A relay that sends neither EVENT nor EOSE in this long counts as failed. */
const FIRST_RESPONSE_MS = 10_000;
/** A relay that has not accepted an event in this long counts as not having. */
const PUBLISH_MS = 8000;
/** Re-render at most this often while events pour in. */
const EMIT_MS = 80;
/** New events are written to the browser's saved copy in batches this far apart. */
const SAVE_MS = 1000;
/** The saved copy keeps this many events, the newest last seen. Past it the oldest are dropped. */
const SAVED_EVENTS = 20_000;
/** Authors asked about in one kind 0 REQ. */
const PROFILES_PER_REQ = 100;
/** Sockets stay open this long after the last REQ closes, so moving between pages does not reconnect. */
const LINGER_MS = 30_000;

/**
 * The browser's one copy of comments, zaps, and profiles. The app page and the Apps page's Activity both
 * read and fill it, and it is saved on the device, so what one of them heard is on the other at once and a
 * later visit starts from it. It lives as long as the page does: a soft navigation keeps it.
 */
export interface SocialHub {
  readonly store: EventStore;
  /** Runs after events arrive, at most every {@link EMIT_MS}. Returns the way to stop. */
  listen(fn: () => void): () => void;
  /** Ask the listeners to run again, as after something that is not an event arrived. */
  touch(): void;
  /** Puts what the device saved for these filters into the store. The listeners run when it is in. */
  restore(filters: Filter[]): Promise<void>;
  /**
   * A REQ to these relays that stays open until the returned function runs. `answered` runs when a relay
   * says EOSE. `done` runs once the window after the first EOSE has closed, or when no relay can answer.
   */
  watch(relays: string[], filters: Filter[], handlers: { answered(): void; done(): void }): () => void;
  /**
   * Shows a signed event of the visitor's own at once, then sends it to these relays. Resolves with what each relay said.
   * The event stays in the store when none took it, so it is seen on this page, and the caller says that it was not sent.
   * With `local: false` it is only sent, and not shown here: for events that are not comments or zaps.
   */
  publish(relays: string[], event: NostrEvent, options?: { local?: boolean }): Promise<Outcome[]>;
}

/** What one relay said to a published event: `message` is its reason when it refused, as `blocked: not an owner`. */
export interface Outcome {
  url: string;
  ok: boolean;
  message: string;
}

let shared: SocialHub | undefined;

export function socialHub(): SocialHub {
  shared ??= create();
  return shared;
}

function create(): SocialHub {
  const store = new EventStore({ verifyEvent: (event) => isFromCache(event) || verifyEvent(event) });
  const listeners = new Set<() => void>();
  const asked = new Set<string>();
  const scanned = new Set<string>();
  let pool: RelayPool | undefined;
  let open = 0;
  let lingering: ReturnType<typeof setTimeout> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let saved: Promise<NostrIDB<NostrEvent> | null> | undefined;

  const relays = () => (pool ??= new RelayPool());

  /** The browser's saved events, opened once. Null when the browser has no usable storage, such as a private window. */
  const openSaved = () => (saved ??= (async () => {
    try {
      const db = new NostrIDB<NostrEvent>(undefined, { maxEvents: SAVED_EVENTS });
      await db.start();
      // Saved events were checked when they were saved, and the ones read back are marked, so this writes only what is new.
      persistEventsToCache(store, (events) => Promise.allSettled(events.map((event) => db.add(event))), { batchTime: SAVE_MS });
      return db;
    } catch {
      return null;
    }
  })());
  void openSaved();

  const add = (event: NostrEvent) => {
    try {
      if (store.add(event)) touch();
    } catch { /* malformed event */ }
  };

  const touch = () => {
    if (timer === undefined) timer = setTimeout(notify, EMIT_MS);
  };

  const notify = () => {
    timer = undefined;
    askProfiles();
    for (const fn of [...listeners]) fn();
  };

  /** Names and pictures for everyone a comment or zap in the store names, from the catalog relay and the profile relays. */
  function askProfiles() {
    const people: string[] = [];
    for (const event of store.getByFilters({ kinds: [1111] })) {
      if (scanned.has(event.id)) continue;
      scanned.add(event.id);
      people.push(event.pubkey, ...mentionedPubkeys(event.content));
    }
    for (const event of store.getByFilters({ kinds: [9735] })) {
      if (scanned.has(event.id) || !isValidZap(event)) continue;
      scanned.add(event.id);
      people.push(getZapSender(event) ?? '', ...mentionedPubkeys(getZapRequest(event)?.content ?? ''));
    }
    const authors = [...new Set(people)].filter((pubkey) => /^[0-9a-f]{64}$/.test(pubkey) && !asked.has(pubkey));
    for (const pubkey of authors) asked.add(pubkey);
    const urls = [...new Set([CATALOG_RELAY_URL, ...PROFILE_RELAYS].map(normalizeURL))];
    for (let i = 0; i < authors.length; i += PROFILES_PER_REQ) {
      const chunk = authors.slice(i, i + PROFILES_PER_REQ);
      for (const url of urls) {
        const pending = { stop: () => {} };
        const sub = relays().relay(url).req([{ kinds: [0], authors: chunk }]).subscribe({
          next: (message) => {
            if (message.type === 'EVENT') add(message.event);
            if (message.type === 'EOSE') pending.stop();
          },
          error: () => {},
        });
        const cut = setTimeout(() => pending.stop(), FIRST_RESPONSE_MS);
        pending.stop = () => {
          clearTimeout(cut);
          sub.unsubscribe();
        };
      }
    }
  }

  /** The last REQ closing starts the clock on the sockets. They stay a while for the next page. */
  const closed = () => {
    open -= 1;
    if (open > 0) return;
    clearTimeout(lingering);
    lingering = setTimeout(() => {
      if (open > 0) return;
      pool?.close();
      pool = undefined;
    }, LINGER_MS);
  };

  return {
    store,
    listen(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    touch,
    async restore(filters) {
      const db = await openSaved();
      if (!db) return;
      const events = await db.query(filters).catch(() => []);
      const people = [...new Set(events.flatMap((event) => [
        event.pubkey,
        ...(event.kind === 9735 ? [getZapSender(event) ?? ''] : []),
        ...mentionedPubkeys(event.content),
      ]))].filter(Boolean);
      const profiles = people.length ? await db.query([{ kinds: [0], authors: people }]).catch(() => []) : [];
      for (const event of [...events, ...profiles]) {
        markFromCache(event);
        add(event);
      }
    },
    async publish(urls, event, options) {
      if (options?.local !== false) add(event);
      open += 1;
      clearTimeout(lingering);
      try {
        const results = await relays().publish([...new Set(urls.map(normalizeURL))], event, { timeout: PUBLISH_MS });
        return results.map((result) => ({ url: result.from, ok: result.ok, message: result.message ?? '' }));
      } catch {
        return [];
      } finally {
        closed();
      }
    },
    watch(urls, filters, handlers) {
      open += 1;
      clearTimeout(lingering);
      const state = new Map<string, 'pending' | 'answered' | 'failed'>(urls.map((url) => [url, 'pending']));
      const stops: Array<() => void> = [];
      let windowTimer: ReturnType<typeof setTimeout> | undefined;
      let finished = false;
      let stopped = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(windowTimer);
        handlers.done();
        touch();
      };
      const mark = (url: string, next: 'answered' | 'failed') => {
        if (state.get(url) !== 'pending') return;
        state.set(url, next);
        if (next === 'answered') {
          handlers.answered();
          windowTimer ??= setTimeout(finish, EOSE_WINDOW_MS);
        }
        // Every relay has answered or failed: nothing is left to wait for.
        if ([...state.values()].every((value) => value !== 'pending')) finish();
      };
      for (const url of urls) {
        const sub = relays().relay(url).subscription(filters).subscribe({
          next: (message) => (message === 'EOSE' ? mark(url, 'answered') : add(message)),
          error: () => mark(url, 'failed'),
        });
        stops.push(() => sub.unsubscribe());
      }
      const silent = setTimeout(() => {
        for (const [url, value] of state) if (value === 'pending') mark(url, 'failed');
      }, FIRST_RESPONSE_MS);
      stops.push(() => clearTimeout(silent), () => clearTimeout(windowTimer));
      if (urls.length === 0) finish();
      return () => {
        if (stopped) return;
        stopped = true;
        for (const stop of stops) stop();
        closed();
      };
    },
  };
}
