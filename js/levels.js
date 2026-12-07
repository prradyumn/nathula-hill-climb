// Five test roads, one per experiment. Each road is built from segments:
// [length m, grade (rise/run), surface, bumpiness]. Grades are tuned so that the
// physics, not a script, decides who makes it: e.g. the wet climb in stage 2 is
// steeper than smooth tyres can hold, but within what treaded tyres can.
// Fuel is only part of experiment 5 (friction wasting energy); in 1 to 4 it does not run down,
// so nothing but the variable being tested decides the result.
import { Terrain } from './physics.js';

export const STAGES = [
  {
    id: 1, key: 'gangtok', sky: 'morning', weather: 'clear',
    concept: 'friction_basic',
    segs: [[40, 0, 'dry', 0.1], [50, 0.08, 'dry', 0.15], [30, -0.05, 'dry', 0.1], [40, 0.12, 'dry', 0.2], [25, 0.0, 'dry', 0.1],
      [35, -0.10, 'dry', 0.15], [30, 0.02, 'dry', 0.3], [50, 0.16, 'dry', 0.2], [30, 0.0, 'dry', 0.1], [40, 0.06, 'dry', 0.1], [30, 0, 'dry', 0]],
    fuelCans: [], fuelRate: 0, deco: { houses: 0.6, teastall: [95], chorten: [300], trees: 0.5 },
    patches: [[167, 182, 'oil']], // oil patch: almost no grip
    garage: null,
  },
  {
    id: 2, key: 'monsoon', sky: 'rain', weather: 'rain',
    concept: 'surface_nature',
    segs: [[40, 0, 'wet', 0.1], [40, 0.10, 'wet', 0.15], [30, -0.04, 'mud', 0.2], [30, 0.06, 'wet', 0.1], [45, 0.31, 'wet', 0.1], [25, 0.02, 'wet', 0.1],
      [35, -0.08, 'mud', 0.2], [30, 0.12, 'mud', 0.15], [30, 0.0, 'wet', 0.1], [42, 0.30, 'wet', 0.1], [30, 0.02, 'wet', 0.1], [30, 0, 'dry', 0]],
    fuelCans: [], fuelRate: 0, deco: { houses: 0.3, trees: 0.8, bamboo: 0.5, waterfall: [110, 245] },
    garage: { pick: 'tyre', options: ['smooth', 'tread'], answer: 'tread' },
  },
  {
    id: 3, key: 'landslide', sky: 'overcast', weather: 'dust',
    concept: 'static_vs_sliding',
    segs: [[40, 0, 'dry', 0.1], [30, 0.06, 'gravel', 0.15], [30, 0.0, 'gravel', 0.2], [85, 0.32, 'gravel', 0.06], [25, 0.03, 'gravel', 0.1],
      [30, -0.12, 'gravel', 0.2], [25, 0.0, 'dry', 0.1], [90, 0.33, 'gravel', 0.06], [30, 0.04, 'gravel', 0.1], [30, 0, 'dry', 0]],
    fuelCans: [], fuelRate: 0, deco: { rocks: 1.2, trees: 0.3, debris: [40, 180, 320] },
    stops: [110, 275], // STOP signs: the jeep must stop and restart on the climb
    garage: { pick: 'throttle', options: ['full', 'gentle'], answer: 'gentle' },
  },
  {
    id: 4, key: 'tsomgo', sky: 'alpine', weather: 'snow',
    concept: 'pressed_harder',
    segs: [[40, 0, 'snow', 0.05], [40, 0.08, 'snow', 0.1], [30, 0.0, 'snow', 0.1], [70, 0.17, 'snow', 0.05], [30, 0.02, 'snow', 0.1],
      [30, -0.08, 'snow', 0.1], [25, 0.0, 'snow', 0.05], [70, 0.17, 'snow', 0.05], [35, 0.03, 'snow', 0.05], [30, 0, 'snow', 0]],
    fuelCans: [], fuelRate: 0, deco: { rocksSnow: 0.8, trees: 0.15, lake: true },
    stops: [116, 272], // STOP signs at the foot of each climb
    garage: { pick: 'load', options: [0, 500], answer: 500 }, pedalCurve: 2.0,
  },
  {
    id: 5, key: 'nathula', sky: 'high', weather: 'snow',
    concept: 'necessary_evil',
    segs: [[40, 0, 'snow', 0.05], [45, 0.12, 'snow', 0.1], [25, 0.04, 'ice', 0.0], [40, 0.20, 'snow', 0.05], [30, 0.02, 'ice', 0.0], [45, 0.24, 'snow', 0.05],
      [30, -0.06, 'snow', 0.1], [35, 0.10, 'ice', 0.0], [30, 0.02, 'snow', 0.05], [50, 0.22, 'snow', 0.05], [30, 0.06, 'ice', 0], [40, 0.18, 'snow', 0.05], [35, 0, 'snow', 0]],
    fuelCans: [], deco: { rocksSnow: 1.0, chorten: [120, 470], flagsDense: true, teastall: [300] },
    garage: { pick: 'multi', options: ['chain', 'grease'], answer: ['chain', 'grease'] },
    sandUses: 3, fuelRate: 3.5, pedalCurve: 2.0,
  },
];

// Deterministic pseudo-random for decoration placement.
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function buildTerrain(stage) {
  const dx = 0.5;
  const pts = [], surf = [];
  let y = 0, grade = 0, x = 0, bumpA = 0;
  const r = rng(stage.id * 977);
  const phases = [r() * 6, r() * 6, r() * 6];
  for (const [len, g, s, bump] of stage.segs) {
    const n = Math.round(len / dx);
    for (let i = 0; i < n; i++) {
      // Ease the grade toward the segment target over ~10 m.
      grade += (g - grade) * Math.min(1, dx / 10);
      y += grade * dx;
      bumpA += (bump - bumpA) * Math.min(1, dx / 6);
      const b = bumpA * (0.35 * Math.sin(x * 0.55 + phases[0]) + 0.25 * Math.sin(x * 0.23 + phases[1]) + 0.15 * Math.sin(x * 1.3 + phases[2]));
      pts.push(y + b); surf.push(s); x += dx;
    }
  }
  pts.push(y); surf.push(surf[surf.length - 1]);
  const T = new Terrain(pts, surf, dx);
  for (const [a, b, type] of stage.patches || []) T.setSurface(a, b, type);
  return T;
}
