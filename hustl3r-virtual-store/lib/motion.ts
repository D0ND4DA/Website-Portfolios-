/** Live gesture values, read every frame by the camera and the products. Kept out of React so dragging never re-renders. */
export const live = {
  yaw: 0, yawSpeed: 0, touched: false, dragging: false,
  /** Position along the current wall; whole numbers are products. */
  scroll: 0,
  /** Extra turn given to the open product by dragging it. */
  turn: 0,
};

export const easeInOutCubic = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const prefersStill = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Spring { v: number; s: number }
/** One step of a slightly under-damped spring, for the pop-forward overshoot. */
export function spring(x: Spring, to: number, dt: number, stiffness = 130, damping = 15) {
  for (let left = Math.min(dt, .064); left > 0; left -= .008) {
    const h = Math.min(.008, left);
    x.s += ((to - x.v) * stiffness - x.s * damping) * h;
    x.v += x.s * h;
  }
  return x.v;
}
