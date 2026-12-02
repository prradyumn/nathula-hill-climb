// End-of-stage lessons: the stage's science taught one idea at a time, as short SVG motion
// graphics. Each scene draws one picture, animates the one thing that matters, and says one
// sentence. Scenes play on by themselves (timed to the animation and the reading), and the child
// can go back, skip ahead or watch again. Everything is code-drawn, so it costs no download.
import tween from './tween.js';

const NS = 'http://www.w3.org/2000/svg';
const C = { ink: '#1e2a3a', paper: '#fbf7ef', grip: '#16b364', gripD: '#127a48', slide: '#f04438', press: '#3d7bff', gravity: '#9b6bff', accent: '#f2a33a',
  road: '#4b5058', roadEdge: '#9aa1ab', dash: '#f2c230', snow: '#f4f8fb', snowShade: '#d5e2ec', ice: '#bfe3f2', water: '#5fb4e6', gravel: '#9b8a70', rubber: '#23262b' };
let uid = 0;

function el(tag, a = {}, p) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
function txt(p, x, y, s, o = {}) {
  const t = el('text', { x, y, 'text-anchor': o.anchor || 'middle', 'font-family': o.font || 'Nunito, sans-serif', 'font-weight': o.weight || 900, 'font-size': o.size || 20, fill: o.fill || C.ink }, p);
  if (o.halo) { t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke', C.paper); t.setAttribute('stroke-width', 6); t.setAttribute('stroke-linejoin', 'round'); }
  t.textContent = s; return t;
}
// Start hidden / shrunk; the scene's timeline brings it in.
function hidden(e) { e.style.opacity = 0; return e; }
function shrunk(e, origin = '50% 50%', from = { scale: 0 }) { e.style.transformBox = 'fill-box'; e.style.transformOrigin = origin; tween.set(e, from); return e; }
// A coloured label pill (white text), readable on any background.
function pill(p, x, y, s, color, anchor = 'middle') {
  const w = s.length * 9.6 + 30, x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  const g = el('g', {}, p);
  el('rect', { x: x0, y: y - 17, width: w, height: 34, rx: 17, fill: color }, g);
  el('rect', { x: x0, y: y - 17, width: w, height: 34, rx: 17, fill: 'none', stroke: '#fff', 'stroke-width': 3 }, g);
  txt(g, x0 + w / 2, y + 6.5, s, { size: 17, fill: '#fff' });
  return hidden(g);
}
// A force arrow with a white keyline; it grows out from its tail. Angle in degrees (0 = right, 90 = down).
function arrow(p, x, y, len, ang, color, w = 12) {
  const g = el('g', { transform: `translate(${x} ${y}) rotate(${ang})` }, p), a = el('g', {}, g), hl = w * 1.9, hw = w * 1.4;
  el('path', { d: `M0 0 L${len - hl} 0`, stroke: '#fff', 'stroke-width': w + 8, 'stroke-linecap': 'round' }, a);
  el('path', { d: `M${len - hl} ${-hw} L${len} 0 L${len - hl} ${hw}Z`, fill: '#fff', stroke: '#fff', 'stroke-width': 8, 'stroke-linejoin': 'round' }, a);
  el('path', { d: `M0 0 L${len - hl} 0`, stroke: color, 'stroke-width': w, 'stroke-linecap': 'round' }, a);
  el('path', { d: `M${len - hl} ${-hw} L${len} 0 L${len - hl} ${hw}Z`, fill: color }, a);
  return shrunk(a, '0% 50%', { scaleX: 0 });
}
function wheel(p, cx, cy, r, o = {}) {
  const g = el('g', { transform: `translate(${cx} ${cy})` }, p), s = el('g', {}, g);
  el('circle', { r, fill: C.rubber }, s);
  if (o.tread !== false) for (let i = 0; i < 16; i++) el('rect', { x: -r * 0.11, y: -r * 1.05, width: r * 0.22, height: r * 0.17, rx: 3, fill: '#121418', transform: `rotate(${i * 22.5})` }, s);
  if (o.chains) for (let i = 0; i < 12; i++) el('ellipse', { cx: 0, cy: -r * 1.02, rx: r * 0.09, ry: r * 0.05, fill: 'none', stroke: '#b8c2cc', 'stroke-width': 3.5, transform: `rotate(${i * 30})` }, s);
  el('circle', { r: r * 0.6, fill: '#efe4cc' }, s); el('circle', { r: r * 0.46, fill: '#c63f2c' }, s);
  for (let k = 0; k < 5; k++) el('circle', { r: r * 0.06, fill: '#8f2a1f', cx: (Math.cos(k * 1.2566) * r * 0.3).toFixed(1), cy: (Math.sin(k * 1.2566) * r * 0.3).toFixed(1) }, s);
  el('circle', { r: r * 0.15, fill: '#dfe4ea' }, s);
  el('rect', { x: -r * 0.05, y: -r * 0.58, width: r * 0.1, height: r * 0.16, rx: 2, fill: '#fffdf8' }, s);
  s.style.transformBox = 'fill-box'; s.style.transformOrigin = '50% 50%';
  return { g, s };
}
function road(p, y = 250, kind = 'tar') {
  const fill = { tar: C.road, ice: C.ice, snow: C.snow, gravel: C.gravel }[kind];
  el('rect', { x: -20, y, width: 680, height: 120, fill }, p);
  el('line', { x1: -20, y1: y, x2: 660, y2: y, stroke: kind === 'tar' ? C.roadEdge : kind === 'snow' ? C.snowShade : '#fff', 'stroke-width': 3 }, p);
  const d = el('g', {}, p);
  if (kind === 'tar') for (let x = -80; x < 720; x += 80) el('rect', { x, y: y + 44, width: 44, height: 7, rx: 3, fill: C.dash }, d);
  if (kind === 'ice') for (let x = -80; x < 720; x += 80) el('path', { d: `M${x} ${y + 30} l26 -12 M${x + 12} ${y + 48} l18 -8`, stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.8 }, d);
  if (kind === 'snow') for (let x = -80; x < 720; x += 40) el('circle', { cx: x + 10, cy: y + 26 + (x % 80 ? 18 : 0), r: 3, fill: C.snowShade }, d);
  if (kind === 'gravel') for (let x = -80; x < 720; x += 26) el('circle', { cx: x, cy: y + 22 + ((x * 7) % 40), r: 4 + (x % 3), fill: '#7d6d55' }, d);
  return d;
}
// A zoom bubble (×1000): returns the group to draw inside, clipped to the circle.
function zoom(p, cx, cy, r) {
  const g = el('g', {}, p), id = 'lz' + (++uid);
  el('clipPath', { id }, g).appendChild(el('circle', { cx, cy, r }));
  el('circle', { cx, cy, r: r + 4, fill: '#fffdf8', stroke: C.ink, 'stroke-width': 4 }, g);
  const inner = el('g', { 'clip-path': `url(#${id})` }, g);
  const b = el('g', {}, g); el('rect', { x: cx + r * 0.45, y: cy - r - 6, width: 64, height: 26, rx: 9, fill: C.ink }, b); txt(b, cx + r * 0.45 + 32, cy - r + 12.5, '×1000', { size: 15, fill: '#fff' });
  shrunk(g);
  return { g, inner };
}
// Saw-tooth bumps along a line (up = points upward).
const bumpsD = (x0, x1, y, h, step, up, depth = 200) => { let d = `M${x0} ${y + (up ? depth : -depth)} L${x0} ${y}`; for (let x = x0; x < x1; x += step) d += ` L${x + step / 2} ${y + (up ? -h : h)} L${x + step} ${y}`; return d + ` L${x1} ${y + (up ? depth : -depth)}Z`; };
// A curved 'it spins' arrow drawn on round a wheel.
function spinArrow(p, cx, cy, r, color) {
  const a0 = -160 * Math.PI / 180, a1 = -25 * Math.PI / 180, P = a => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const [x0, y0] = P(a0), [x1, y1] = P(a1);
  const path = el('path', { d: `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`, fill: 'none', stroke: color, 'stroke-width': 10, 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': 100, 'stroke-dashoffset': 100 }, p);
  const t = Math.atan2(Math.cos(a1), -Math.sin(a1)), hx = x1 + Math.cos(t) * 4, hy = y1 + Math.sin(t) * 4;
  const head = el('path', { d: `M${hx + Math.cos(t) * 18} ${hy + Math.sin(t) * 18} L${hx + Math.cos(t + 2.2) * 16} ${hy + Math.sin(t + 2.2) * 16} L${hx + Math.cos(t - 2.2) * 16} ${hy + Math.sin(t - 2.2) * 16}Z`, fill: color }, p);
  hidden(head);
  return { path, head };
}
function bars(p, x, base, items) { // items: [{ label, value (0..1), color }]
  const out = [];
  items.forEach((it, i) => {
    const bx = x + i * 150, h = 170 * it.value;
    el('rect', { x: bx, y: base - 170, width: 90, height: 170, rx: 12, fill: 'rgba(30,42,58,.06)' }, p);
    const b = el('rect', { x: bx, y: base - h, width: 90, height: h, rx: 12, fill: it.color }, p);
    shrunk(b, '50% 100%', { scaleY: 0 });
    txt(p, bx + 45, base + 30, it.label, { size: 17 });
    out.push(b);
  });
  return out;
}

// ---------- the lessons ----------
// Each scene: { say, draw(g, tl, loop) }. loop(t) registers a repeating tween that stops when the scene ends.
const spin = (loop, s, secs) => loop(tween.to(s, { rotation: '+=360', duration: secs, ease: 'none', repeat: -1 }));
const scroll = (loop, d, secs) => loop(tween.to(d, { x: -80, duration: secs, ease: 'none', repeat: -1 }));
const show = (tl, e, at, d = 0.4) => tl.fromTo(e, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: d, ease: 'power2.out' }, at);
const grow = (tl, a, at, d = 0.6) => tl.to(a, { scaleX: 1, duration: d, ease: 'back.out(1.6)' }, at);
const pop = (tl, e, at, d = 0.5) => tl.to(e, { scale: 1, duration: d, ease: 'back.out(1.8)' }, at);

export const LESSONS = {
  friction_basic: [
    { say: 'The engine turns the wheel.', draw(g, tl, loop) {
      road(g); const w = wheel(g, 320, 172, 76);
      const sa = spinArrow(g, 320, 172, 104, C.accent);
      tl.to(sa.path, { attr: { 'stroke-dashoffset': 0 }, duration: 0.8, ease: 'power2.inOut' }, 0.3).to(sa.head, { opacity: 1, duration: 0.2 }, 1.0);
      show(tl, pill(g, 320, 40, 'The engine turns the wheel', C.accent), 1.0);
      tl.call(() => spin(loop, w.s, 2.4), null, 0.3);
    } },
    { say: 'At the bottom, the tyre pushes the road backwards.', draw(g, tl, loop) {
      road(g); const w = wheel(g, 320, 172, 76);
      const glow = el('ellipse', { cx: 320, cy: 250, rx: 34, ry: 9, fill: '#ffd23f' }, g); hidden(glow);
      const a = arrow(g, 312, 268, 170, 180, C.slide);
      tl.to(glow, { opacity: 0.9, duration: 0.3 }, 0.3); grow(tl, a, 0.6);
      show(tl, pill(g, 214, 312, 'Tyre pushes road back', C.slide), 1.1);
      loop(tween.to(glow, { opacity: 0.35, duration: 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1 }));
      tl.call(() => spin(loop, w.s, 2.4), null, 0);
    } },
    { say: 'The road pushes back, forwards. That push is friction, and it moves the jeep!', draw(g, tl, loop) {
      const d = road(g); const w = wheel(g, 300, 172, 76);
      const back = arrow(g, 292, 268, 150, 180, C.slide); back.parentNode.style.opacity = 0.35; tween.set(back, { scaleX: 1 });
      const f = arrow(g, 306, 238, 200, 0, C.grip, 14);
      grow(tl, f, 0.4, 0.7);
      show(tl, pill(g, 396, 192, 'Friction pushes →', C.grip, 'start'), 1.0);
      tl.call(() => { spin(loop, w.s, 1.4); scroll(loop, d, 0.9); }, null, 1.1);
    } },
    { say: 'With no friction, like on perfect ice, the wheel just spins and the jeep stays put.', draw(g, tl, loop) {
      road(g, 250, 'ice'); const w = wheel(g, 320, 172, 76);
      show(tl, pill(g, 320, 40, 'No friction = no push', C.slide), 0.6);
      const sp = el('g', {}, g); for (let i = 0; i < 6; i++) el('path', { d: `M${250 + i * 28} 244 l-10 -16`, stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }, sp); hidden(sp);
      tl.to(sp, { opacity: 1, duration: 0.3 }, 0.8);
      tl.call(() => spin(loop, w.s, 0.35), null, 0.2);
      loop(tween.to(sp, { x: -14, duration: 0.25, yoyo: true, repeat: -1, ease: 'none' }));
    } },
  ],
  surface_nature: [
    { say: 'Zoom in a thousand times: even a smooth road is covered in tiny bumps.', draw(g, tl) {
      road(g, 260); wheel(g, 130, 196, 56);
      el('path', { d: 'M150 258 L330 200', stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '3 7', 'stroke-linecap': 'round' }, g);
      const z = zoom(g, 450, 160, 130);
      el('path', { d: bumpsD(300, 600, 196, 14, 26, true), fill: '#7d838d' }, z.inner);
      el('path', { d: bumpsD(300, 600, 128, 14, 26, false), fill: C.rubber }, z.inner);
      txt(z.inner, 450, 80, 'TYRE', { size: 16, fill: '#fff' }); txt(z.inner, 450, 262, 'ROAD', { size: 16, fill: '#fff' });
      pop(tl, z.g, 0.3, 0.6);
    } },
    { say: 'The tyre’s bumps and the road’s bumps lock together. That is grip.', draw(g, tl) {
      const z = zoom(g, 320, 165, 140); tween.set(z.g, { scale: 1 });
      el('path', { d: bumpsD(160, 480, 206, 16, 30, true), fill: '#7d838d' }, z.inner);
      const top = el('g', {}, z.inner); el('path', { d: bumpsD(175, 495, 140, 16, 30, false), fill: C.rubber }, top);
      txt(z.inner, 320, 80, 'TYRE', { size: 16, fill: '#fff' }); txt(z.inner, 320, 270, 'ROAD', { size: 16, fill: '#fff' });
      tl.to(top, { y: 46, x: -15, duration: 0.9, ease: 'power2.inOut' }, 0.4);
      show(tl, pill(g, 320, 326, 'Bumps lock together = grip', C.grip), 1.3);
    } },
    { say: 'Rain fills the bumps with water. A smooth tyre floats on it and slides.', draw(g, tl, loop) {
      const z = zoom(g, 320, 165, 140); tween.set(z.g, { scale: 1 });
      el('path', { d: bumpsD(160, 480, 216, 14, 30, true), fill: '#7d838d' }, z.inner);
      const water = el('rect', { x: 160, y: 216, width: 320, height: 0, fill: C.water, opacity: 0.85 }, z.inner);
      const t = el('g', {}, z.inner); el('rect', { x: 150, y: 60, width: 340, height: 132, fill: C.rubber }, t);
      txt(z.inner, 320, 110, 'SMOOTH TYRE', { size: 16, fill: '#fff' });
      tl.to(water, { attr: { y: 192, height: 34 }, duration: 1.0, ease: 'power2.out' }, 0.3);
      show(tl, pill(g, 320, 326, 'Water film: it slides', C.slide), 1.2);
      tl.call(() => loop(tween.to(t, { x: 22, duration: 0.5, yoyo: true, repeat: -1, ease: 'sine.inOut' })), null, 1.2);
    } },
    { say: 'Treads push the water out through their grooves, so rubber touches the road again.', draw(g, tl, loop) {
      const z = zoom(g, 320, 165, 140); tween.set(z.g, { scale: 1 });
      el('path', { d: bumpsD(160, 480, 216, 14, 30, true), fill: '#7d838d' }, z.inner);
      const water = el('rect', { x: 160, y: 192, width: 320, height: 34, fill: C.water, opacity: 0.85 }, z.inner);
      const t = el('g', {}, z.inner); el('rect', { x: 150, y: 50, width: 340, height: 112, fill: C.rubber }, t);
      for (let x = 170; x < 480; x += 62) el('rect', { x, y: 160, width: 40, height: 30, fill: C.rubber }, t);
      txt(z.inner, 320, 104, 'TREADED TYRE', { size: 16, fill: '#fff' });
      const drops = el('g', {}, z.inner); for (let x = 220; x < 480; x += 62) el('circle', { cx: x - 1, cy: 186, r: 7, fill: C.water }, drops);
      tl.to(t, { y: 14, duration: 0.7, ease: 'power2.in' }, 0.4).to(water, { attr: { y: 214, height: 12 }, duration: 0.7 }, 0.5);
      tl.call(() => loop(tween.fromTo(drops.children, { attr: { cy: 186 }, opacity: 1 }, { attr: { cy: 90 }, opacity: 0, duration: 0.9, stagger: 0.12, repeat: -1, ease: 'power1.out' })), null, 0.5);
      show(tl, pill(g, 320, 326, 'Treads clear the water = grip', C.grip), 1.3);
    } },
  ],
  static_vs_sliding: [
    { say: 'A tyre that is not slipping holds the road with static friction.', draw(g, tl) {
      road(g, 260, 'gravel'); wheel(g, 150, 196, 56);
      el('path', { d: 'M170 258 L330 200', stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '3 7', 'stroke-linecap': 'round' }, g);
      const z = zoom(g, 450, 160, 130);
      el('path', { d: bumpsD(300, 600, 196, 16, 30, true), fill: '#8a7a64' }, z.inner);
      el('path', { d: bumpsD(315, 615, 190, 16, 30, false), fill: C.rubber }, z.inner);
      pop(tl, z.g, 0.3, 0.6); show(tl, pill(g, 450, 326, 'Locked: static friction', C.grip), 1.0);
    } },
    { say: 'Press the gas gently: friction grows to match your push, up to the grip limit.', draw(g, tl) {
      graph(g, tl, false);
    } },
    { say: 'Press too hard and the tyre slips. Sliding friction is smaller, so you lose grip.', draw(g, tl, loop) {
      graph(g, tl, true);
      const w = wheel(g, 540, 200, 46); el('rect', { x: 470, y: 246, width: 150, height: 14, fill: C.gravel }, g);
      const dust = el('g', {}, g); for (let i = 0; i < 5; i++) el('circle', { cx: 500 - i * 12, cy: 236 - i * 6, r: 7 + i * 2, fill: '#cfc4b0' }, dust); hidden(dust);
      tl.call(() => { spin(loop, w.s, 0.3); loop(tween.fromTo(dust, { opacity: 0.9, x: 0 }, { opacity: 0, x: -30, duration: 0.6, repeat: -1 })); }, null, 1.4);
    } },
    { say: 'So static friction is bigger than sliding friction. Ease off, and the grip comes back.', draw(g, tl) {
      const [a, b] = bars(g, 170, 280, [{ label: 'Static', value: 1, color: C.grip }, { label: 'Sliding', value: 0.62, color: C.slide }]);
      pop(tl, a, 0.3, 0.7); pop(tl, b, 0.8, 0.7);
      show(tl, pill(g, 320, 40, 'Static > sliding', C.ink), 1.5);
    } },
  ],
  pressed_harder: [
    { say: 'The jeep’s weight presses its tyres down onto the snow.', draw(g, tl) {
      road(g, 260, 'snow'); wheel(g, 320, 182, 76);
      const a = arrow(g, 320, 20, 74, 90, C.press, 14); grow(tl, a, 0.4);
      show(tl, pill(g, 470, 60, 'Pressing force', C.press), 0.9);
    } },
    { say: 'Pressed lightly, the bumps only just touch, so there is little grip.', draw(g, tl) {
      pressPanel(g, tl, false);
    } },
    { say: 'Add sandbags: pressed harder, the bumps lock in deeper and friction grows.', draw(g, tl) {
      pressPanel(g, tl, true);
    } },
    { say: 'The harder two surfaces are pressed together, the bigger the friction.', draw(g, tl) {
      const [a, b] = bars(g, 170, 280, [{ label: 'Light', value: 0.45, color: C.grip }, { label: 'Sandbags', value: 0.9, color: C.grip }]);
      pop(tl, a, 0.3, 0.7); pop(tl, b, 0.8, 0.7);
      show(tl, pill(g, 320, 40, 'Press harder = more friction', C.ink), 1.5);
    } },
  ],
  necessary_evil: [
    { say: 'Friction is useful: chains bite into the snow so the tyres can grip and climb.', draw(g, tl, loop) {
      const d = road(g, 260, 'snow'); const w = wheel(g, 320, 182, 76, { chains: true });
      const f = arrow(g, 330, 248, 180, 0, C.grip, 14); grow(tl, f, 0.6);
      show(tl, pill(g, 320, 40, 'Chains bite = more grip', C.grip), 1.0);
      tl.call(() => { spin(loop, w.s, 1.6); loop(tween.to(d, { x: -80, duration: 1.2, ease: 'none', repeat: -1 })); }, null, 0.2);
    } },
    { say: 'Sand on ice adds bumps. Rougher surfaces have more friction.', draw(g, tl) {
      road(g, 260, 'ice'); wheel(g, 200, 182, 76);
      const sand = el('g', {}, g); for (let i = 0; i < 26; i++) el('circle', { cx: 300 + (i * 37) % 300, cy: 252, r: 4 + (i % 3), fill: '#c9a66b' }, sand);
      tl.fromTo(sand.children, { attr: { cy: 40 }, opacity: 0 }, { attr: { cy: 252 }, opacity: 1, duration: 0.6, stagger: 0.04, ease: 'power2.in' }, 0.3);
      show(tl, pill(g, 450, 40, 'Rough = more friction', C.grip), 1.4);
    } },
    { say: 'But friction also wastes energy: rubbing parts get hot.', draw(g, tl, loop) {
      const b = bearing(g, false); tl.call(() => loop(tween.to(b.axle, { rotation: '+=360', duration: 1.4, ease: 'none', repeat: -1 })), null, 0.2);
      tl.to(b.heat, { opacity: 0.55, duration: 1.0 }, 0.4);
      tl.call(() => loop(tween.fromTo(b.waves.children, { y: 0, opacity: 0.9 }, { y: -40, opacity: 0, duration: 1.2, stagger: 0.25, repeat: -1 })), null, 0.8);
      show(tl, pill(g, 320, 326, 'Rubbing = heat = wasted fuel', C.slide), 1.2);
    } },
    { say: 'Grease and ball bearings let parts roll instead of rub, so there is less friction.', draw(g, tl, loop) {
      const b = bearing(g, true);
      tl.call(() => { loop(tween.to(b.axle, { rotation: '+=360', duration: 1.4, ease: 'none', repeat: -1 })); loop(tween.to(b.balls, { rotation: '+=360', duration: 2.8, ease: 'none', repeat: -1 })); }, null, 0.2);
      show(tl, pill(g, 320, 326, 'Rolling, not rubbing = cool', C.grip), 0.9);
    } },
    { say: 'Friction is a necessary evil: we add it when we need grip, and reduce it when it wastes energy.', draw(g, tl, loop) {
      const beam = el('g', {}, g);
      el('path', { d: 'M320 122 L304 150 L336 150Z', fill: C.ink }, g); el('rect', { x: 314, y: 148, width: 12, height: 140, rx: 4, fill: C.ink }, g); el('rect', { x: 262, y: 286, width: 116, height: 14, rx: 7, fill: C.ink }, g);
      el('rect', { x: 120, y: 112, width: 400, height: 14, rx: 7, fill: C.ink }, beam);
      el('line', { x1: 140, y1: 126, x2: 140, y2: 180, stroke: C.ink, 'stroke-width': 3 }, beam); el('line', { x1: 500, y1: 126, x2: 500, y2: 180, stroke: C.ink, 'stroke-width': 3 }, beam);
      const L = pill(beam, 140, 196, 'Grip: chains, sand, treads', C.grip), R = pill(beam, 500, 196, 'Waste: heat, wear', C.slide);
      beam.style.transformBox = 'view-box'; beam.style.transformOrigin = '320px 119px';
      show(tl, L, 0.4); show(tl, R, 0.9);
      tl.call(() => loop(tween.fromTo(beam, { rotation: -4 }, { rotation: 4, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut' })), null, 1.2);
    } },
  ],
};

// Friction against how hard you push: rises with the push up to the grip limit, then drops to sliding.
function graph(g, tl, slip) {
  const ox = 60, oy = 280, W = 360, H = 200, px = ox + W * 0.55, py = oy - H * 0.9, sy = oy - H * 0.55;
  el('line', { x1: ox, y1: oy, x2: ox + W, y2: oy, stroke: C.ink, 'stroke-width': 3 }, g);
  el('line', { x1: ox, y1: oy, x2: ox, y2: oy - H - 10, stroke: C.ink, 'stroke-width': 3 }, g);
  txt(g, ox + W / 2, oy + 30, 'how hard you press the gas →', { size: 15, weight: 800 });
  txt(g, ox - 18, oy - H / 2, 'friction', { size: 15, weight: 800 }).setAttribute('transform', `rotate(-90 ${ox - 18} ${oy - H / 2})`);
  el('line', { x1: ox, y1: py, x2: ox + W, y2: py, stroke: C.grip, 'stroke-width': 2, 'stroke-dasharray': '6 6' }, g);
  txt(g, ox + 10, py - 10, 'grip limit', { size: 15, fill: C.gripD, anchor: 'start' });
  const up = el('path', { d: `M${ox} ${oy} L${px} ${py}`, stroke: C.grip, 'stroke-width': 6, 'stroke-linecap': 'round', fill: 'none', pathLength: 100, 'stroke-dasharray': 100, 'stroke-dashoffset': slip ? 0 : 100 }, g);
  const dot = el('circle', { cx: slip ? px : ox, cy: slip ? py : oy, r: 10, fill: C.accent, stroke: C.ink, 'stroke-width': 3 }, g);
  if (!slip) {
    tl.to(up, { attr: { 'stroke-dashoffset': 0 }, duration: 1.8, ease: 'none' }, 0.3).to(dot, { attr: { cx: px, cy: py }, duration: 1.8, ease: 'none' }, 0.3);
    show(tl, pill(g, 630, 120, 'Grip grows with your push', C.grip, 'end'), 1.0); // right-aligned so it stays inside the picture
    return;
  }
  const down = el('path', { d: `M${px} ${py} L${px + 14} ${sy} L${ox + W} ${sy}`, stroke: C.slide, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', fill: 'none', pathLength: 100, 'stroke-dasharray': 100, 'stroke-dashoffset': 100 }, g);
  tl.to(down, { attr: { 'stroke-dashoffset': 0 }, duration: 1.2, ease: 'none' }, 0.4).to(dot, { attr: { cx: px + 14, cy: sy }, duration: 0.25 }, 0.4).to(dot, { attr: { cx: ox + W, cy: sy }, duration: 0.95, ease: 'none' }, 0.65);
  show(tl, pill(g, 630, 120, 'Slipping: less friction', C.slide, 'end'), 1.0);
}
// Zoomed contact under light or heavy pressing.
function pressPanel(g, tl, heavy) {
  const z = zoom(g, 320, 175, 135); tween.set(z.g, { scale: 1 });
  el('path', { d: bumpsD(170, 470, 220, 18, 32, true), fill: C.snowShade }, z.inner);
  const top = el('g', {}, z.inner); el('path', { d: bumpsD(186, 486, 150, 18, 32, false), fill: C.rubber }, top);
  const a = arrow(g, 320, 4, heavy ? 66 : 40, 90, C.press, heavy ? 16 : 10);
  tl.to(top, { y: 34, duration: 0.7, ease: 'power2.out' }, 0.3); grow(tl, a, 0.3);
  const f = arrow(g, 250, 322, heavy ? 150 : 70, 0, C.grip, heavy ? 14 : 10);
  if (heavy) {
    const bag = el('g', {}, g); el('ellipse', { cx: 556, cy: 92, rx: 52, ry: 24, fill: '#c9b58a', stroke: '#9b8458', 'stroke-width': 3 }, bag); txt(bag, 556, 98, 'sandbags', { size: 15, fill: '#5e4a26' });
    tl.fromTo(bag, { y: -90, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'bounce.out' }, 0.9);
    tl.to(top, { y: 56, duration: 0.5, ease: 'power2.in' }, 1.3);
  }
  grow(tl, f, heavy ? 1.6 : 1.0);
  show(tl, pill(g, 520, 300, heavy ? 'Locked deep: big grip' : 'Just touching: small grip', heavy ? C.grip : C.accent), heavy ? 1.9 : 1.2);
}
// A wheel bearing seen end-on: dry (rubbing, hot) or greased with balls (rolling, cool).
function bearing(g, greased) {
  el('circle', { cx: 320, cy: 165, r: 120, fill: '#9aa1a9' }, g);
  el('circle', { cx: 320, cy: 165, r: 96, fill: greased ? '#e6c766' : '#2a2c31' }, g);
  const balls = el('g', {}, g);
  if (greased) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; el('circle', { cx: 320 + Math.cos(a) * 80, cy: 165 + Math.sin(a) * 80, r: 13, fill: '#e9edf1', stroke: '#4b5666', 'stroke-width': 2 }, balls); }
  balls.style.transformBox = 'view-box'; balls.style.transformOrigin = '320px 165px';
  const axle = el('g', {}, g); el('circle', { cx: 320, cy: 165, r: greased ? 62 : 72, fill: '#c3c8ce' }, axle); el('rect', { x: 314, y: 110, width: 12, height: 40, rx: 4, fill: C.ink }, axle);
  axle.style.transformBox = 'view-box'; axle.style.transformOrigin = '320px 165px';
  const heat = el('circle', { cx: 320, cy: 165, r: 96, fill: '#ff6a2a' }, g); hidden(heat); heat.style.mixBlendMode = 'screen';
  const waves = el('g', {}, g); for (let i = 0; i < 3; i++) el('path', { d: `M${470 + i * 34} 130 q8 -10 0 -20 q-8 -10 0 -20`, stroke: '#f04438', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round', opacity: 0 }, waves);
  txt(g, 320, 22, greased ? 'GREASED BEARING' : 'DRY BEARING', { size: 17, halo: true });
  return { axle, balls, heat, waves };
}

// ---------- player ----------
// Plays a concept's scenes in order. ui: { svg, say, dots, back, next, onEnd, speak }.
export function createLessonPlayer(ui) {
  let scenes = [], i = -1, tl = null, loops = [], timer = 0, layer = null;
  const stopScene = () => { clearTimeout(timer); if (tl) tl.kill(); loops.forEach(l => l.kill()); loops = []; };
  function go(n) {
    stopScene();
    if (n < 0) n = 0;
    if (n >= scenes.length) { ui.onEnd && ui.onEnd(); return; }
    i = n; const sc = scenes[i];
    if (layer) { const old = layer; tween.to(old, { opacity: 0, duration: 0.25, onComplete: () => old.remove() }); }
    layer = el('g', {}, ui.svg); layer.style.opacity = 0;
    tl = tween.timeline();
    sc.draw(layer, tl, l => { loops.push(l); return l; });
    tween.to(layer, { opacity: 1, duration: 0.35, delay: 0.15 });
    ui.say.textContent = sc.say; tween.fromTo(ui.say, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35 });
    ui.speak && ui.speak(sc.say);
    [...ui.dots.children].forEach((d, k) => { d.classList.toggle('on', k < i); d.classList.toggle('now', k === i); });
    ui.back.disabled = i === 0;
    ui.next.textContent = i === scenes.length - 1 ? 'See your summary ›' : 'Next ›';
    // Move on by itself once the picture has played out and there has been time to read it.
    const secs = Math.max(tl.duration + 2.2, sc.say.split(' ').length * 0.42 + 2.8);
    timer = setTimeout(() => go(i + 1), secs * 1000);
  }
  ui.next.addEventListener('click', () => go(i + 1));
  ui.back.addEventListener('click', () => go(i - 1));
  return {
    start(concept) { scenes = LESSONS[concept] || []; ui.svg.innerHTML = ''; layer = null; ui.dots.innerHTML = scenes.map(() => '<i></i>').join(''); go(0); },
    stop() { stopScene(); },
  };
}
