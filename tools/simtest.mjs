import { Jeep, Sim } from '../src/physics.js';
import { STAGES, buildTerrain } from '../src/levels.js';
export function run(stageId, cfg, policy) {
  const st = STAGES[stageId - 1]; const t = buildTerrain(st);
  if (cfg.sandAt) for (const x of cfg.sandAt) t.setSurface(x, x + 12, 'sand');
  const j = new Jeep(cfg); j.fuelRate = st.fuelRate || 1; j.place(t, 4); const sim = new Sim(t, j);
  const cans = [...(st.fuelCans || [])];
  let time = 0, best = 0, bestT = 0, res = 'timeout', thr = 0, hold = 0;
  while (time < 240) {
    const rear = j.wheels[0];
    let want = typeof policy === 'number' ? policy : 1;
    if (policy === 'human') { if (j.wheels[0].slipping && Math.abs(j.wheels[0].vs) > 0.8) hold = 0.35; hold -= 1/60; want = hold > 0 ? 0 : 1; }
    thr = want > thr ? Math.min(want, thr + 1.0 / 60) : Math.max(want, thr - 4 / 60);
    const gas = thr;
    sim.update(1 / 60, { gas, brake: 0 }); time += 1 / 60;
    for (let i = cans.length - 1; i >= 0; i--) if (Math.abs(j.x - cans[i]) < 2.5) { j.fuel = Math.min(100, j.fuel + 45); cans.splice(i, 1); }
    if (j.x > best + 0.5) { best = j.x; bestT = time; }
    if (j.x >= t.length - 6) { res = 'finish'; break; }
    if (j.flipped) { res = 'flip'; break; }
    if (time - bestT > 8) { res = j.fuel <= 0 ? 'nofuel' : 'stuck'; break; }
  }
  return { res, x: Math.round(j.x), of: Math.round(t.length), t: Math.round(time), fuel: Math.round(j.fuel), slip: Math.round(j.stats.slipTime * 10) / 10 };
}
const careful = 'human';
const gentle = 0.6;
const cases = [
  [1, { tyre: 'tread' }, 1, 'full'], [1, { tyre: 'tread' }, careful, 'careful'],
  [2, { tyre: 'smooth' }, careful, 'smooth careful'], [2, { tyre: 'smooth' }, 1, 'smooth full'], [2, { tyre: 'tread' }, careful, 'tread careful'], [2, { tyre: 'tread' }, 1, 'tread full'],
  [3, { tyre: 'tread' }, 1, 'full'], [3, { tyre: 'tread' }, 0.85, '0.85'], [3, { tyre: 'tread' }, gentle, 'gentle .6'], [3, { tyre: 'tread' }, careful, 'careful'],
  [4, { tyre: 'tread', load: 0 }, careful, 'no load careful'], [4, { tyre: 'tread', load: 0 }, 0.5, 'no load .5'], [4, { tyre: 'tread', load: 300 }, careful, 'load careful'], [4, { tyre: 'tread', load: 300 }, 0.5, 'load .5'],
  [5, { tyre: 'tread' }, careful, 'none'], [5, { tyre: 'chain' }, careful, 'chain'], [5, { tyre: 'chain', greased: true }, careful, 'chain+grease'], [5, { tyre: 'tread', greased: true }, careful, 'grease only'],
];
for (const [s, cfg, pol, name] of cases) console.log('S' + s, name.padEnd(18), JSON.stringify(run(s, cfg, pol)));
