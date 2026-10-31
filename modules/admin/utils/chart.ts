// Daily bar charts for the stats screen. The value axis rounds above the
// busiest day so grid lines land on readable numbers.

export const PLOT_HEIGHT = 100;

export interface Bar {
  x: number;
  y: number;
  w: number;
  h: number;
  day: string;
  value: number;
}

export interface Chart {
  label: string;
  total: number;
  last: number;
  peak: number;
  bars: Bar[];
  yTicks: { value: number; top: number }[];
  xTicks: { label: string; left: number; edge: 'start' | 'end' | '' }[];
  width: number;
}

export function dayRange(from: string, to: string): string[] {
  const out: string[] = [];
  const end = Date.parse(`${to}T00:00:00Z`);
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= end; t += 86400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

function niceStep(raw: number): number {
  if (raw <= 1) return 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const frac = raw / pow;
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return Math.round(nice * pow);
}

function shrinkStep(step: number): number {
  if (step <= 1) return 1;
  const pow = Math.max(1, Math.round(10 ** Math.floor(Math.log10(step))));
  const lead = Math.floor(step / pow);
  if (lead === 5) return 2 * pow;
  if (lead === 2) return pow;
  return Math.max(1, Math.floor(pow / 2));
}

/** A step of 1, 2, or 5 times a power of ten, aiming for four to six labels. */
export function yScale(peak: number): { max: number; step: number } {
  if (peak <= 0) return { max: 1, step: 1 };
  let step = Math.max(1, niceStep(peak / 4));
  for (;;) {
    const max = Math.ceil(peak / step) * step;
    if (max / step + 1 >= 4 || step === 1) return { max, step };
    const next = shrinkStep(step);
    if (next >= step) return { max, step };
    step = next;
  }
}

function xIndex(n: number): number[] {
  if (n <= 0) return [];
  const want = Math.min(n, n <= 7 ? n : n <= 14 ? 7 : 6);
  const out: number[] = [];
  for (let i = 0; i < want; i++) {
    const at = i === want - 1 ? n - 1 : want > 1 ? Math.round((i * (n - 1)) / (want - 1)) : 0;
    if (out[out.length - 1] !== at) out.push(at);
  }
  return out;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function shortDay(day: string): string {
  return `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
}

export function chart(label: string, days: string[], values: number[]): Chart {
  const total = values.reduce((a, b) => a + b, 0);
  const peak = Math.max(0, ...values);
  const { max, step } = yScale(peak);
  const gap = 0.22;
  const ticks = Math.floor(max / step) + 1;
  const idx = xIndex(days.length);
  return {
    label,
    total,
    last: values[values.length - 1] ?? 0,
    peak,
    width: days.length,
    bars: values.map((v, i) => {
      const h = max > 0 && v > 0 ? Math.max((v / max) * PLOT_HEIGHT, 1.2) : 0;
      return { x: i + gap / 2, y: PLOT_HEIGHT - h, w: 1 - gap, h, day: days[i]!, value: v };
    }),
    yTicks: Array.from({ length: ticks }, (_, k) => {
      const value = (ticks - 1 - k) * step;
      return { value, top: (1 - value / max) * 100 };
    }),
    xTicks: idx.map((at, i) => ({
      label: shortDay(days[at]!),
      left: i === 0 ? 0 : i === idx.length - 1 ? 100 : ((at + 0.5) / days.length) * 100,
      edge: i === 0 ? 'start' : i === idx.length - 1 ? 'end' : '',
    })),
  };
}
