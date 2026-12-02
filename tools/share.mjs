import { Jeep, Sim, Terrain } from '../src/physics.js';
const dx = 0.5, h = [], s = []; let y = 0, gr = 0; for (let x = 0; x < 260; x += dx) { gr += ((x < 30 ? 0 : 0.12) - gr) * Math.min(1, dx / 10); y += gr * dx; h.push(y); s.push('snow'); }
for (const load of [0, 500]) { const t = new Terrain([...h], [...s], dx); const j = new Jeep({ tyre: 'tread', load }); j.pedalCurve = 2; j.place(t, 4); const sim = new Sim(t, j);
  let acc = { r: 0, f: 0, F: 0, Fm: 0, n: 0 };
  for (let k = 0; k < 60 * 25; k++) { sim.update(1 / 60, { gas: 0.45, brake: 0 }); if (j.x > 80 && j.x < 150) { acc.r += j.wheels[0].N; acc.f += j.wheels[1].N; acc.F += j.wheels[0].F; acc.Fm += j.wheels[0].Fmax; acc.n++; } }
  console.log('load', load, 'mass', j.mass, 'rear share', (acc.r / (acc.r + acc.f)).toFixed(3), 'avg F', (acc.F / acc.n).toFixed(0), 'avg Fmax', (acc.Fm / acc.n).toFixed(0), 'mounts', JSON.stringify(j.mounts), 'x', j.x.toFixed(0)); }
