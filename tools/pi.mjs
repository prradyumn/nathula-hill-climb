import { Jeep, Sim, Terrain } from '../src/physics.js';
const g = +process.argv[2], load = +process.argv[3];
const dx = 0.5, h = [], s = []; let y = 0, gr = 0; for (let x = 0; x < 260; x += dx) { gr += ((x < 30 ? 0 : g) - gr) * Math.min(1, dx / 10); y += gr * dx; h.push(y); s.push('snow'); }
const t = new Terrain(h, s, dx), j = new Jeep({ tyre: 'tread', load }); j.pedalCurve = 2; j.place(t, +(process.argv[4]||4)); const sim = new Sim(t, j); let L = 0.3;
for (let k = 0; k < 60 * 40; k++) { const w = j.wheels[0]; const u = w.contact && w.Fmax ? Math.abs(w.F) / w.Fmax : 0; L = Math.max(0.1, Math.min(1, L + ((w.slipping ? -0.6 : (0.93 - u)) * 0.08)));
  sim.update(1 / 60, { gas: L, brake: 0 });
  if (k % 120 === 0) console.log((k/60).toFixed(0), 'x', j.x.toFixed(1), 'v', j.speed.toFixed(2), 'L', L.toFixed(2), 'N', w.N.toFixed(0), 'Nf', j.wheels[1].N.toFixed(0), 'F', w.F.toFixed(0), 'Fmax', w.Fmax.toFixed(0), w.slipping ? 'SLIP' : '', 'om', w.omega.toFixed(1)); }
