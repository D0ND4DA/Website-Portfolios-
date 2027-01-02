import type { Category } from '@/data/products';

/** Room in metres. The shopper stands at EYE, facing the clothing wall (-z). */
export const ROOM = { halfWidth: 5, front: -4.3, back: 5, height: 3.9 };
export const EYE: [number, number, number] = [0, 1.62, 2.9];
/** Phones stand further back so the whole rail wall reads. */
export const EYE_TALL_Z = 4.55;
export const YAW_LIMIT: [number, number] = [-1.2, 1.2]; // right to the hats, left to the posters

export interface Slot { x: number; y: number; z: number }
export interface Zone {
  /** Where the wall sits. Local axes: x right, y up, z out into the room. */
  position: [number, number, number];
  yaw: number;
  slots: Slot[];
  columns: number;
  /** Display scale, and how a piece sits at its slot: standing on a shelf, or centred. */
  scale: number;
  sits: ('shelf' | 'centre')[];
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

export const RAIL = { y: 2.06, z: .44, step: .505 };
const all = <T,>(n: number, v: T) => Array<T>(n).fill(v);

export const ZONES: Record<Category, Zone> = {
  clothing: {
    position: [0, 0, ROOM.front], yaw: 0, columns: 15, scale: 1.12, sits: all(15, 'centre'),
    slots: Array.from({ length: 15 }, (_, i) => ({ x: (i - 7) * RAIL.step, y: RAIL.y - .55, z: RAIL.z })),
    restTurn: 1.0, heroTurn: [0, 0, 0], heroScale: 1.04, pop: 1.25, gap: 2.15, centre: [0, 1.4], follow: 1,
  },
  caps: {
    position: [ROOM.halfWidth, 0, -1.1], yaw: -Math.PI / 2, columns: 4, scale: 1.55, sits: all(8, 'centre'),
    slots: grid(4, 2, .5, .58, 0, 1.6, .22),
    restTurn: 0, heroTurn: [.12, -.42, 0], heroScale: 1.85, pop: .9, gap: 1.5, centre: [0, 1.52], follow: .3,
  },
};

/** Camera centre, in wall space, for the piece at index i (fractions allowed mid-drag). */
export function wallCentre(zone: Zone, i: number): [number, number] {
  const a = zone.slots[Math.floor(i)], b = zone.slots[Math.min(zone.slots.length - 1, Math.ceil(i))], t = i % 1;
  const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
  return [zone.centre[0] + (x - zone.centre[0]) * zone.follow, zone.centre[1] + (zone.follow === 1 ? 0 : (y - zone.centre[1]) * zone.follow * .5)];
}
