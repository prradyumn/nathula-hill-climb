import { Jeep, Sim } from '../src/physics.js';
import { STAGES, buildTerrain } from '../src/levels.js';
const [sid, load, tyre, g] = process.argv.slice(2);
const t = buildTerrain(STAGES[sid - 1]); const j = new Jeep({ tyre, load: +load }); j.place(t, 4); const sim = new Sim(t, j);
for (let f = 0; f < 60 * 40; f++) {
  const gas = g === 'c' ? (j.wheels[0].slipping ? 0.35 : 0.8) : +g;
  sim.update(1 / 60, { gas, brake: 0 });
  if (f % 60 === 0) { const r = j.wheels[0], fr = j.wheels[1];
    console.log((f/60).toFixed(0), 'x', j.x.toFixed(1), 'slope', t.slope(j.x).toFixed(3), t.surface(j.x), 'a', (j.a*57).toFixed(0), 'v', j.speed?.toFixed(2),
      '| R N', r.N.toFixed(0), 'F', r.F.toFixed(0), 'Fmax', r.Fmax.toFixed(0), r.slipping?'SLIP':'', 'om', r.omega.toFixed(1), '| Fr N', fr.N.toFixed(0), 'F', fr.F.toFixed(0)); }
}
