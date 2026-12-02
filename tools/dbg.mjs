import { Jeep, Sim } from '../src/physics.js';
import { STAGES, buildTerrain } from '../src/levels.js';
const t = buildTerrain(STAGES[0]); const j = new Jeep({ tyre: 'tread' }); j.place(t, 4); const sim = new Sim(t, j);
for (let f = 0; f < 60 * 12; f++) {
  sim.update(1 / 60, { gas: f > 60 ? 1 : 0, brake: 0 });
  if (f % 30 === 0) { const r = j.wheels[0], fr = j.wheels[1];
    console.log((f/60).toFixed(1), 'x', j.x.toFixed(1), 'y', j.y.toFixed(2), 'gy', t.height(j.x).toFixed(2), 'a', (j.a*57).toFixed(0), 'v', j.speed?.toFixed(2),
      '| R', r.contact, r.N.toFixed(0), r.F.toFixed(0), r.slipping, 'om', r.omega.toFixed(1), '| F', fr.contact, fr.N.toFixed(0), fr.F.toFixed(0), 'om', fr.omega.toFixed(1)); }
}
