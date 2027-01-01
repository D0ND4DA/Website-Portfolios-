import type { Category } from '@/data/products';

/** Room in metres. The shopper stands at EYE, facing the clothing wall (-z). */
export const ROOM = { halfWidth: 5, front: -4.3, back: 5, height: 3.9 };
export const EYE: [number, number, number] = [0, 1.62, 2.9];
/** Phones stand further back so the whole rail wall reads. */
export const EYE_TALL_Z = 4.55;
export const YAW_LIMIT: [number, number] = [-1.72, 1.12]; // right to the caps, left to the bags

export interface Slot { x: number; y: number; z: number }
export interface Zone {
  /** Where the wall sits. Local axes: x right, y up, z out into the room. */
  position: [number, number, number];
  yaw: number;
  slots: Slot[];
  columns: number;
  /** Display scale, and how a piece sits at its slot: on a shelf, hanging from a hook, or centred. */
  scale: number;
  sits: ('shelf' | 'hook' | 'centre')[];
  /** Resting pose: clothes hang edge-on, everything else faces out. */
  restTurn: number;
  heroTurn: [number, number, number];
  heroScale: number;
  /** How far the picked piece comes off the wall, and the gap left to the camera. */
  pop: number;
  gap: number;
  /** Camera centre on the wall, and how much it follows the selection. */
  centre: [number, number];
  follow: number;
}

const grid = (cols: number, rows: number, dx: number, dy: number, cx: number, cy: number, z: number): Slot[] =>
  Array.from({ length: cols * rows }, (_, i) => ({ x: cx + ((i % cols) - (cols - 1) / 2) * dx, y: cy + ((rows - 1) / 2 - Math.floor(i / cols)) * dy, z }));

export const RAIL = { y: 2.06, z: .44, step: .74 };
const all = <T,>(n: number, v: T) => Array<T>(n).fill(v);

export const ZONES: Record<Category, Zone> = {
  clothing: {
    position: [0, 0, ROOM.front], yaw: 0, columns: 10, scale: 1.12, sits: all(10, 'centre'),
    slots: Array.from({ length: 10 }, (_, i) => ({ x: (i - 4.5) * RAIL.step, y: RAIL.y - .55, z: RAIL.z })),
    restTurn: 1.02, heroTurn: [0, 0, 0], heroScale: 1.04, pop: 1.25, gap: 2.15, centre: [0, 1.4], follow: 1,
  },
  shoes: {
    position: [ROOM.halfWidth, 0, -1.9], yaw: -Math.PI / 2, columns: 3, scale: 1.45, sits: all(9, 'shelf'),
    slots: grid(3, 3, .66, .54, 0, 1.37, .15),
    restTurn: 0, heroTurn: [.16, -.5, .06], heroScale: 1.75, pop: 1.0, gap: 1.95, centre: [0, 1.55], follow: .3,
  },
  caps: {
    position: [ROOM.halfWidth, 0, 2.5], yaw: -Math.PI / 2, columns: 4, scale: 1.55, sits: all(8, 'centre'),
    slots: grid(4, 2, .5, .58, 0, 1.6, .22),
    restTurn: 0, heroTurn: [.12, -.42, 0], heroScale: 1.85, pop: .9, gap: 1.5, centre: [0, 1.52], follow: .3,
  },
  bags: {
    position: [-ROOM.halfWidth, 0, -.9], yaw: Math.PI / 2, columns: 3, scale: 1.25, sits: [...all<'hook'>(3, 'hook'), ...all<'shelf'>(6, 'shelf')],
    slots: [...grid(3, 1, 1, 1, 0, 2.66, .075), ...grid(3, 2, 1.02, .78, 0, .79, .25)],
    restTurn: 0, heroTurn: [.05, -.42, 0], heroScale: 1.42, pop: 1.1, gap: 2.6, centre: [0, 1.5], follow: .3,
  },
};

/** Camera centre, in wall space, for the piece at index i (fractions allowed mid-drag). */
export function wallCentre(zone: Zone, i: number): [number, number] {
  const a = zone.slots[Math.floor(i)], b = zone.slots[Math.min(zone.slots.length - 1, Math.ceil(i))], t = i % 1;
  const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
  return [zone.centre[0] + (x - zone.centre[0]) * zone.follow, zone.centre[1] + (zone.follow === 1 ? 0 : (y - zone.centre[1]) * zone.follow * .5)];
}
