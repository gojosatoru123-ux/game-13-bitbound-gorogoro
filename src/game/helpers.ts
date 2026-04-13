export function timestamp(): number {
  return window.performance && window.performance.now
    ? window.performance.now()
    : new Date().getTime();
}

export function overlap(x1: number, y1: number, w1: number, h1: number, x2: number, y2: number, w2: number, h2: number): boolean {
  return (
    x1 < x2 + w2 &&
    x1 + w1 > x2 &&
    y1 < y2 + h2 &&
    y1 + h1 > y2
  );
}

export function t2p(t: number): number {
  return t * 8;
}

export function p2t(p: number): number {
  return Math.floor(p / 8);
}

export function bound(x: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, x));
}
