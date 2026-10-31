/** Runs when the browser has nothing better to do, and within two seconds regardless. */
export function idle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout: 2000 });
    else setTimeout(resolve, 200);
  });
}

/** Resolves when `el` is within `margin` of the screen, at once without IntersectionObserver. `stop` lets go of it. */
export function nearScreen(el: Element, margin: string): { ready: Promise<void>; stop(): void } {
  if (typeof IntersectionObserver === 'undefined') return { ready: Promise.resolve(), stop() {} };
  let watcher: IntersectionObserver | undefined;
  const ready = new Promise<void>((resolve) => {
    watcher = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watcher?.disconnect();
      resolve();
    }, { rootMargin: margin });
    watcher.observe(el);
  });
  return { ready, stop: () => watcher?.disconnect() };
}
