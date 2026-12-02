import { Jeep, Sim } from '../src/physics.js';
import { STAGES, buildTerrain } from '../src/levels.js';
export function run(stageId, cfg, level, lift) {
  level = level;
  const st = STAGES[stageId - 1]; const t = buildTerrain(st);
  const j = new Jeep(cfg); j.fuelRate = st.fuelRate || 1; j.pedalCurve = st.pedalCurve; j.place(t, 4); const sim = new Sim(t, j);
  const cans = [...(st.fuelCans || [])]; const stops = [...(st.stops || [])];
  let time = 0, best = 0, bestT = 0, res = 'timeout', thr = 0, hold = 0;
  while (time < 200) {
    if (lift === 'pi') { const w = j.wheels[0]; const u = w.contact && w.Fmax ? Math.abs(w.F) / w.Fmax : 0; level = Math.max(0.15, Math.min(1, level + ((w.slipping ? -0.6 : (0.93 - u)) * 0.08))); }
    else if (lift && j.wheels[0].slipping && Math.abs(j.wheels[0].vs) > 0.8) hold = 0.3; hold -= 1 / 60;
    const want = hold > 0 ? level * 0.55 : level;
    thr = want > thr ? Math.min(want, thr + 3 / 60) : Math.max(want, thr - 6 / 60);
    sim.update(1 / 60, { gas: thr, brake: 0 }); time += 1 / 60;
    if (stops.length && j.x > stops[0]) { stops.shift(); j.vx = 0; j.vy = 0; j.w = 0; j.wheels.forEach(w => w.omega = 0); thr = 0; }
    for (let i = cans.length - 1; i >= 0; i--) if (Math.abs(j.x - cans[i]) < 2.5) { j.fuel = Math.min(100, j.fuel + 45); cans.splice(i, 1); }
    if (j.x > best + 0.5) { best = j.x; bestT = time; }
    if (j.x >= t.length - 6) { res = 'F'; break; }
    if (j.flipped) { res = 'flip'; break; }
    if (time - bestT > 8) { res = j.fuel <= 0 ? 'fuel' : 'stuck'; break; }
  }
  return res === 'F' ? `F${Math.round(time)}s/${Math.round(j.fuel)}` : `${res}@${Math.round(j.x)}`;
}
const cfgs = { 1: [{ tyre: 'tread' }], 2: [{ tyre: 'smooth' }, { tyre: 'tread' }], 3: [{ tyre: 'tread' }], 4: [{ tyre: 'tread' }, { tyre: 'tread', load: 500 }],
  5: [{ tyre: 'tread', greased: false }, { tyre: 'chain', greased: false }, { tyre: 'chain', greased: true }, { tyre: 'tread', greased: true }] };
const only = process.argv[2];
for (const s of Object.keys(cfgs)) { if (only && only !== s) continue;
  console.log('Stage', s, 'len', Math.round(buildTerrain(STAGES[s - 1]).length));
  for (const c of cfgs[s]) { const row = [];
    for (const L of [0.35, 0.5, 0.65, 0.8, 1.0]) row.push(`${L}:${run(+s, c, L, true)}`);
    row.push(`1.0nolift:${run(+s, c, 1, false)}`); row.push(`PI:${run(+s, c, 0.5, 'pi')}`);
    console.log('  ', JSON.stringify(c).padEnd(36), row.join('  ')); } }
