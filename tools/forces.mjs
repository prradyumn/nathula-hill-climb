import { Jeep, Sim, Terrain } from '../src/physics.js';
const g = 0.15;
for (const load of [0, 500]) {
  const dx = 0.5, h = [], s = []; let y = 0; for (let x = 0; x < 200; x += dx) { y += g * dx; h.push(y); s.push('snow'); }
  const t = new Terrain(h, s, dx), j = new Jeep({ tyre: 'tread', load }); j.pedalCurve = 2; j.place(t, 60); const sim = new Sim(t, j);
  for (let k = 0; k < 600; k++) sim.update(1 / 60, { gas: 0, brake: 1, hold: true });
  const [r, f] = j.wheels; const th = Math.atan(g);
  console.log('load', load, 'm', j.mass, 'a(deg)', (j.a * 57.3).toFixed(2), 'Nr', r.N.toFixed(0), 'Nf', f.N.toFixed(0), 'sum N', (r.N + f.N).toFixed(0), 'mg cos', (j.mass * 9.81 * Math.cos(th)).toFixed(0),
    'Fr', r.F.toFixed(0), 'Ff', f.F.toFixed(0), 'sumF', (r.F + f.F).toFixed(0), 'mg sin', (j.mass * 9.81 * Math.sin(th)).toFixed(0), 'v', j.speed.toFixed(3));
}
