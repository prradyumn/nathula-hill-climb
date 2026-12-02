import { Jeep, Sim, Terrain } from '../src/physics.js';
function ramp(g, surf) { const dx = 0.5, h = [], s = []; let y = 0, gr = 0; for (let x = 0; x < 260; x += dx) { const target = x < 30 ? 0 : g; gr += (target - gr) * Math.min(1, dx / 10); y += gr * dx; h.push(y); s.push(surf); } return new Terrain(h, s, dx); }
function climbs(g, cfg, surf, curve) {
  const t = ramp(g, surf), j = new Jeep(cfg); j.pedalCurve = curve; j.place(t, 4); const sim = new Sim(t, j); let L = 0.4, best = 0, bt = 0, time = 0;
  while (time < 120) { const w = j.wheels[0]; const u = w.contact && w.Fmax ? Math.abs(w.F) / w.Fmax : 0; L = Math.max(0.1, Math.min(1, L + ((w.slipping ? -0.6 : (0.85 - u)) * 0.08)));
    sim.update(1 / 60, { gas: L, brake: 0 }); time += 1 / 60; if (j.x > best + 0.3) { best = j.x; bt = time; } if (j.x > 200) return true; if (time - bt > 6) return false; }
  return false;
}
function gmax(cfg, surf, curve) { let lo = 0.02, hi = 0.6; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; climbs(m, cfg, surf, curve) ? lo = m : hi = m; } return lo.toFixed(3); }
for (const [surf, cfgs, curve] of [['snow', [{ tyre: 'tread' }, { tyre: 'tread', load: 500 }, { tyre: 'chain' }], 2], ['wet', [{ tyre: 'smooth' }, { tyre: 'tread' }], 1.5], ['gravel', [{ tyre: 'tread' }], 1.5]])
  for (const c of cfgs) console.log(surf, JSON.stringify(c), 'max grade', gmax(c, surf, curve));
