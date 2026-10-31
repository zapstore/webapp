import { WebComponent, html } from '@webjsdev/core';
import { createRef, ref } from '@webjsdev/core/directives';

/**
 * The provenance runway. While it scrolls past (from 1081px up), the step for the current third is active and
 * the pinned device shows that step's screen; clicking a step scrolls to its third. Below 1081px every step
 * shows with its own device, so nothing here runs. Steps carry `data-step`, screens `data-screen`.
 */
class StepRunway extends WebComponent({}) {
  static interactive = true;
  private slotRef = createRef<HTMLSlotElement>();
  private frame = 0;
  private teardown: (() => void) | null = null;

  firstUpdated() {
    queueMicrotask(() => this.wire());
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    cancelAnimationFrame(this.frame);
    this.teardown?.();
  }

  private wire() {
    const roots = this.slotRef.value?.assignedElements() ?? [];
    const steps = roots.flatMap((el) => [...el.querySelectorAll<HTMLElement>('[data-step]')]);
    const screens = roots.flatMap((el) => [...el.querySelectorAll<HTMLElement>('[data-screen]')]);
    if (steps.length === 0) return;
    const desktop = window.matchMedia('(min-width: 1081px)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const span = () => Math.max(1, this.offsetHeight - window.innerHeight);

    let current = -1;
    const activate = (k: number) => {
      if (k === current) return;
      current = k;
      steps.forEach((step, i) => step.classList.toggle('on', i === k));
      screens.forEach((screen, i) => screen.classList.toggle('on', i === k));
    };
    const onScroll = () => {
      cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(() => {
        if (!desktop.matches) return;
        const p = Math.min(Math.max(-this.getBoundingClientRect().top / span(), 0), 0.999);
        activate(Math.floor(p * steps.length));
      });
    };
    const jumps = steps.map((step, k) => {
      const jump = () => {
        if (!desktop.matches) return;
        const top = this.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + span() * ((k + 0.5) / steps.length), behavior: reduce ? 'auto' : 'smooth' });
      };
      step.addEventListener('click', jump);
      return () => step.removeEventListener('click', jump);
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    this.teardown = () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      jumps.forEach((off) => off());
    };
    activate(0);
    onScroll();
    this.dataset.ready = '';
  }

  render() {
    return html`<slot ${ref(this.slotRef)}></slot>`;
  }
}
StepRunway.register('step-runway');
