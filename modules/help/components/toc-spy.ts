import { WebComponent, html } from '@webjsdev/core';

/**
 * Marks the "On this page" link of the section being read. It sits inside the nav, renders nothing, and sets
 * `aria-current="true"` on the link whose heading last passed the top of the page; the styling is in the links' classes.
 * Near the bottom the last section counts, since a short one never reaches the top.
 */
const LINE = 140;

class TocSpy extends WebComponent({}) {
  private links: { link: HTMLAnchorElement; heading: HTMLElement }[] = [];
  private frame = 0;
  private current: HTMLAnchorElement | null = null;
  private tick = () => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.mark();
    });
  };

  connectedCallback() {
    super.connectedCallback();
    const nav = this.closest('nav');
    for (const link of nav?.querySelectorAll<HTMLAnchorElement>('a[href^="#"]') ?? []) {
      const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (heading) this.links.push({ link, heading });
    }
    addEventListener('scroll', this.tick, { passive: true });
    addEventListener('resize', this.tick, { passive: true });
    this.mark();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    removeEventListener('scroll', this.tick);
    removeEventListener('resize', this.tick);
    if (this.frame) cancelAnimationFrame(this.frame);
  }

  private mark() {
    if (this.links.length === 0) return;
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let active = this.links[0];
    if (atEnd) active = this.links[this.links.length - 1];
    else for (const entry of this.links) if (entry.heading.getBoundingClientRect().top <= LINE) active = entry;
    if (this.current === active.link) return;
    this.current?.removeAttribute('aria-current');
    active.link.setAttribute('aria-current', 'true');
    this.current = active.link;
  }

  render() {
    return html``;
  }
}
TocSpy.register('toc-spy');
