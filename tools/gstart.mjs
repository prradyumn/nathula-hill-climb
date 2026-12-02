import { Jeep, Sim, Terrain } from '../src/physics.js';
function ok(g, cfg, surf, target) {
  const dx = 0.5, h = [], s = []; let y = 0; for (let x = 0; x < 200; x += dx) { y += g * dx; h.push(y); s.push(surf); }
  const t = new Terrain(h, s, dx), j = new Jeep(cfg); j.pedalCurve = 2; j.place(t, 60); const sim = new Sim(t, j); let L = 0.3, time = 0;
  while (time < 25) { const w = j.wheels[0]; const u = w.contact && w.Fmax ? Math.abs(w.F) / w.Fmax : 0; L = Math.max(0.1, Math.min(1, L + ((w.slipping ? -0.6 : (target - u)) * 0.08))); sim.update(1 / 60, { gas: L, brake: 0 }); time += 1 / 60; }
  return j.x > 75;
}
for (const target of [0.8, 0.9, 0.97]) for (const cfg of [{ tyre: 'tread' }, { tyre: 'tread', load: 500 }]) {
  let lo = 0.02, hi = 0.4; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; ok(m, cfg, 'snow', target) ? lo = m : hi = m; }
  console.log('grip use', target, JSON.stringify(cfg), 'max hill-start grade', lo.toFixed(3)); }
