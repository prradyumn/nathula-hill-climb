// Animated concept explainers (SVG + tween.js), one per stage. Each shows the
// physics in close-up so the idea is seen, not just read. All shapes are
// code-drawn so labels stay sharp, translatable and scientifically exact.
import tween from './tween.js';

const NS = 'http://www.w3.org/2000/svg';
const C = { ink: '#1e2a3a', ink2: '#4b5666', paper: '#fbf7ef', grip: '#3fa36b', slide: '#d9463b', normal: '#3b82c4', accent: '#f2a33a', road: '#5a5e66', tyre: '#2a2c31', water: '#7fb8dc', snow: '#eef3f7', sand: '#c9b58a' };

function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function text(p, x, y, s, o = {}) { const t = el('text', { x, y, 'font-family': 'Nunito, sans-serif', 'font-weight': o.w || 900, 'font-size': Math.round((o.size || 15) * 1.4), fill: o.fill || C.ink, 'text-anchor': o.anchor || 'middle', ...(o.attrs || {}) }, p); t.textContent = s; return t; }
function arrowDef(svg, id, color) { const d = svg.querySelector('defs') || el('defs', {}, svg); const m = el('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, d); el('path', { d: 'M0 0L10 5L0 10z', fill: color }, m); return `url(#${id})`; }
function wheel(p, cx, cy, r, opts = {}) {
  const g = el('g', { transform: `translate(${cx} ${cy})` }, p);
  el('circle', { r, fill: C.tyre }, g);
  if (opts.tread) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; el('rect', { x: -5, y: -r - 2, width: 10, height: 9, rx: 2, fill: '#15161a', transform: `rotate(${a * 180 / Math.PI})` }, g); }
  el('circle', { r: r * 0.58, fill: '#c3c8ce' }, g);
  for (let i = 0; i < 5; i++) el('rect', { x: -2.5, y: -r * 0.55, width: 5, height: r * 0.55, fill: '#8c949c', transform: `rotate(${i * 72})` }, g);
  el('circle', { r: r * 0.16, fill: '#59606a' }, g);
  return g;
}
// A rough surface drawn as a row of bumps (NCERT: tiny irregularities).
function bumps(p, x0, x1, y, h, step, fill, up = true) {
  let d = `M${x0} ${y + (up ? 30 : -30)} L${x0} ${y}`;
  for (let x = x0; x < x1; x += step) d += ` L${x + step / 2} ${y + (up ? -h : h)} L${x + step} ${y}`;
  d += ` L${x1} ${y + (up ? 30 : -30)} Z`;
  return el('path', { d, fill }, p);
}

let current = null;
export function playExplainer(svg, concept) {
  if (current) current.kill();
  svg.innerHTML = '';
  el('rect', { width: 640, height: 320, fill: C.paper }, svg);
  const tl = tween.timeline({ repeat: -1, repeatDelay: 0.6 });
  ({ friction_basic, surface_nature, static_vs_sliding, pressed_harder, necessary_evil })[concept](svg, tl);
  current = tl;
  return tl;
}

function caption(svg, y = 300) { const t = text(svg, 320, y, '', { size: 16 }); return t; }
function setText(tl, node, s, at) { tl.call(() => { node.textContent = s; }, null, at); tl.fromTo(node, { opacity: 0 }, { opacity: 1, duration: 0.3 }, at); }

// 1. Friction pushes the jeep forward.
function friction_basic(svg, tl) {
  const red = arrowDef(svg, 'a-red', C.slide), green = arrowDef(svg, 'a-green', C.grip);
  const road = el('rect', { x: 0, y: 220, width: 640, height: 60, fill: C.road }, svg);
  const marks = el('g', {}, svg); for (let x = -60; x < 700; x += 80) el('rect', { x, y: 246, width: 40, height: 6, fill: '#e8d9a8' }, marks);
  const w = wheel(svg, 200, 170, 50, { tread: true });
  const push = el('line', { x1: 200, y1: 228, x2: 130, y2: 228, stroke: C.slide, 'stroke-width': 7, 'marker-end': red }, svg);
  const pushT = text(svg, 150, 244, 'tyre pushes road back', { size: 13, fill: C.slide });
  const fr = el('line', { x1: 200, y1: 212, x2: 290, y2: 212, stroke: C.grip, 'stroke-width': 7, 'marker-end': green }, svg);
  const frT = text(svg, 300, 200, 'friction pushes jeep forward', { size: 13, fill: C.grip, anchor: 'start' });
  const cap = caption(svg);
  const title = text(svg, 320, 36, 'With friction', { size: 18 });
  // With friction: the wheel rolls and the road moves under it.
  tl.set([push, pushT, fr, frT], { opacity: 1 }).set(road, { attr: { fill: C.road } }).call(() => { title.textContent = 'With friction'; }, null, 0);
  setText(tl, cap, 'The tyre grips, so the jeep rolls forward.', 0);
  tl.to(w, { rotation: 360, svgOrigin: '200 170', duration: 3, ease: 'none' }, 0).to(marks, { x: -160, duration: 3, ease: 'none' }, 0);
  // No friction: the wheel spins on the spot.
  tl.call(() => { title.textContent = 'NO FRICTION (like perfect ice)'; }, null, 3.2)
    .to(road, { attr: { fill: '#bfe0ee' }, duration: 0.4 }, 3.2).to([push, pushT, fr, frT], { opacity: 0, duration: 0.3 }, 3.2);
  setText(tl, cap, 'No grip: the wheel just spins and the jeep stays put.', 3.2);
  tl.to(w, { rotation: '+=1080', svgOrigin: '200 170', duration: 3, ease: 'none' }, 3.4).set(marks, { x: 0 }, 6.6);
}

// 2. Smooth vs treaded tyre on a wet road (zoomed contact patch).
function surface_nature(svg, tl) {
  const panel = (x0, label, tread) => {
    const g = el('g', { transform: `translate(${x0} 0)` }, svg);
    text(g, 150, 34, label, { size: 17 });
    // Road with tiny bumps.
    bumps(g, 0, 300, 220, 5, 14, C.road, true);
    const water = el('rect', { x: 10, y: 205, width: 280, height: 14, rx: 4, fill: C.water, opacity: 0.8 }, g);
    // Tyre underside, zoomed.
    const tyre = el('g', {}, g);
    el('path', { d: 'M20 120 Q150 90 280 120 L280 198 L20 198 Z', fill: C.tyre }, tyre);
    const drops = [];
    if (tread) {
      for (let x = 40; x < 280; x += 44) el('rect', { x, y: 168, width: 20, height: 32, fill: '#121316' }, tyre);
      for (let i = 0; i < 6; i++) drops.push(el('circle', { cx: 50 + i * 44, cy: 210, r: 5, fill: C.water }, g));
    } else { el('rect', { x: 20, y: 190, width: 260, height: 8, fill: '#33353b' }, tyre); }
    const arrow = text(g, 150, 262, '', { size: 15 });
    return { g, tyre, water, drops, arrow };
  };
  const a = panel(10, 'Smooth tyre', false), b = panel(330, 'Treaded tyre', true);
  el('line', { x1: 320, y1: 50, x2: 320, y2: 270, stroke: '#d6ccba', 'stroke-width': 1.5 }, svg);
  const cap = caption(svg, 305);
  setText(tl, cap, 'Water makes the road smoother, so there is less friction.', 0);
  // Smooth tyre rides on the water film and slides.
  tl.fromTo(a.tyre, { x: 0, y: 0 }, { x: 18, duration: 0.25, repeat: 7, yoyo: true, ease: 'sine.inOut' }, 0.2);
  tl.call(() => { a.arrow.textContent = 'slides on the water film'; a.arrow.setAttribute('fill', C.slide); }, null, 0.4);
  // Treads push water out through the grooves and the blocks touch the road.
  tl.to(b.water, { attr: { height: 4, y: 214 }, duration: 1.4 }, 0.3);
  b.drops.forEach((d, i) => tl.to(d, { attr: { cy: 150 }, opacity: 0, duration: 1.1, ease: 'power1.out' }, 0.4 + i * 0.12));
  tl.to(b.tyre, { y: 8, duration: 0.6 }, 1.2);
  tl.call(() => { b.arrow.textContent = 'treads push water out: GRIP'; b.arrow.setAttribute('fill', C.grip); }, null, 1.6);
  setText(tl, cap, 'Treads give the tyre edges that grip, so friction increases.', 2.6);
  tl.to({}, { duration: 2.2 });
  tl.set(b.water, { attr: { height: 14, y: 205 } }).set(b.tyre, { y: 0 }).set(b.drops, { attr: { cy: 210 }, opacity: 1 }).call(() => { a.arrow.textContent = ''; b.arrow.textContent = ''; });
}

// 3. Static vs sliding friction: the friction "cliff".
function static_vs_sliding(svg, tl) {
  const ox = 70, oy = 260, W = 330, H = 190;
  el('line', { x1: ox, y1: oy, x2: ox + W, y2: oy, stroke: C.ink, 'stroke-width': 2 }, svg);
  el('line', { x1: ox, y1: oy, x2: ox, y2: oy - H, stroke: C.ink, 'stroke-width': 2 }, svg);
  text(svg, ox + W / 2, oy + 26, 'how hard you press the gas →', { size: 13, fill: C.ink2 });
  text(svg, ox - 14, oy - H / 2, 'friction', { size: 13, fill: C.ink2, attrs: { transform: `rotate(-90 ${ox - 14} ${oy - H / 2})` } });
  const peakX = ox + W * 0.55, peakY = oy - H * 0.92, slideY = oy - H * 0.5;
  const path = el('path', { d: `M${ox} ${oy} L${peakX} ${peakY} L${peakX + 10} ${slideY} L${ox + W} ${slideY}`, fill: 'none', stroke: C.ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg);
  const len = path.getTotalLength();
  path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
  el('line', { x1: ox, y1: peakY, x2: peakX, y2: peakY, stroke: C.grip, 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }, svg);
  text(svg, ox + 8, peakY - 8, 'static friction (grip): highest', { size: 12, fill: C.grip, anchor: 'start' });
  el('line', { x1: peakX, y1: slideY, x2: ox + W, y2: slideY, stroke: C.slide, 'stroke-dasharray': '4 4', 'stroke-width': 1.5, opacity: 0 }, svg);
  text(svg, ox + W, slideY - 8, 'sliding friction: lower', { size: 12, fill: C.slide, anchor: 'end' });
  const dot = el('circle', { r: 8, fill: C.accent, stroke: C.ink, 'stroke-width': 2, cx: ox, cy: oy }, svg);
  // Wheel icon on the right shows grip vs spin.
  const w = wheel(svg, 530, 170, 48, { tread: true });
  el('rect', { x: 460, y: 218, width: 150, height: 14, fill: '#8a7a64' }, svg);
  const state = text(svg, 535, 270, 'Gripping', { size: 18, fill: C.grip });
  const smoke = el('g', {}, svg); for (let i = 0; i < 6; i++) el('circle', { cx: 480 - i * 8, cy: 214 - i * 4, r: 6 + i * 2, fill: '#cfc4b0', opacity: 0.0 }, smoke);
  const cap = caption(svg, 305);
  setText(tl, cap, 'Press gently: the tyre grips and friction rises with your push.', 0);
  tl.to(path.style, { strokeDashoffset: len * 0.45, duration: 2, ease: 'none' }, 0);
  tl.to(dot, { attr: { cx: peakX, cy: peakY }, duration: 2, ease: 'none' }, 0);
  tl.to(w, { rotation: 180, svgOrigin: '530 170', duration: 2, ease: 'none' }, 0);
  tl.call(() => { state.textContent = 'SLIDING!'; state.setAttribute('fill', C.slide); }, null, 2.1);
  setText(tl, cap, 'Press too hard: the tyre slips and friction drops to the lower sliding value.', 2.1);
  tl.to(path.style, { strokeDashoffset: 0, duration: 1.4, ease: 'none' }, 2.1);
  tl.to(dot, { attr: { cx: peakX + 10, cy: slideY }, duration: 0.25 }, 2.1).to(dot, { attr: { cx: ox + W, cy: slideY }, duration: 1.15, ease: 'none' }, 2.35);
  tl.to(w, { rotation: '+=900', svgOrigin: '530 170', duration: 1.6, ease: 'none' }, 2.1);
  tl.to(smoke.children, { opacity: 0.8, duration: 0.3, stagger: 0.05 }, 2.1).to(smoke.children, { opacity: 0, duration: 0.6 }, 3.4);
  setText(tl, cap, 'Ease off and the tyre grips again: static > sliding > rolling.', 4.0);
  tl.to({}, { duration: 1.6 });
  tl.call(() => { state.textContent = 'Gripping'; state.setAttribute('fill', C.grip); });
}

// 4. Pressed harder: more interlocking, more friction.
function pressed_harder(svg, tl) {
  const green = arrowDef(svg, 'a-green4', C.grip), blue = arrowDef(svg, 'a-blue4', C.normal);
  const panel = (x0, label) => {
    const g = el('g', { transform: `translate(${x0} 0)` }, svg);
    text(g, 150, 34, label, { size: 17 });
    bumps(g, 0, 300, 220, 9, 18, C.snow, true);
    el('rect', { x: 0, y: 220, width: 300, height: 30, fill: '#dfe7ee' }, g);
    const top = el('g', {}, g);
    bumps(top, 30, 270, 150, 9, 18, C.tyre, false);
    el('rect', { x: 30, y: 110, width: 240, height: 40, fill: C.tyre }, top);
    const nArrow = el('line', { x1: 150, y1: 60, x2: 150, y2: 100, stroke: C.normal, 'stroke-width': 6, 'marker-end': blue }, g);
    const fArrow = el('line', { x1: 150, y1: 268, x2: 200, y2: 268, stroke: C.grip, 'stroke-width': 6, 'marker-end': green }, g);
    const fl = text(g, 150, 292, 'friction', { size: 13, fill: C.grip });
    return { g, top, nArrow, fArrow, fl };
  };
  const a = panel(10, 'Light load'), b = panel(330, 'Sandbags on top');
  el('line', { x1: 320, y1: 50, x2: 320, y2: 300, stroke: '#d6ccba', 'stroke-width': 1.5 }, svg);
  const bag = el('g', { transform: 'translate(330 0)' }, svg);
  el('ellipse', { cx: 150, cy: 80, rx: 46, ry: 22, fill: C.sand }, bag); text(bag, 150, 86, 'sandbags', { size: 12, fill: C.ink2 });
  const cap = caption(svg, 315);
  setText(tl, cap, 'The bumps on tyre and snow lock into each other.', 0);
  tl.fromTo(a.top, { y: 0 }, { y: 58, duration: 0.8, ease: 'power2.out' }, 0).fromTo(b.top, { y: 0 }, { y: 58, duration: 0.8, ease: 'power2.out' }, 0);
  tl.fromTo(bag, { y: -120, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'bounce.out' }, 1.0);
  tl.to(b.top, { y: 66, duration: 0.4 }, 1.5);
  tl.to(b.nArrow, { attr: { y1: 40, x1: 150, x2: 150 }, 'stroke-width': 9, duration: 0.4 }, 1.5);
  tl.to(b.fArrow, { attr: { x2: 260 }, 'stroke-width': 9, duration: 0.5 }, 1.7);
  setText(tl, cap, 'Pressed harder, they lock in more, so friction is bigger.', 1.6);
  tl.to({}, { duration: 2.8 });
  tl.set(b.nArrow, { attr: { y1: 60 }, 'stroke-width': 6 }).set(b.fArrow, { attr: { x2: 200 }, 'stroke-width': 6 });
}

// 5. Necessary evil: chains increase friction; grease and bearings reduce it.
function necessary_evil(svg, tl) {
  // Left: chain links biting into snow.
  const L = el('g', {}, svg);
  text(L, 160, 34, 'More friction for grip', { size: 15, fill: C.grip });
  el('rect', { x: 20, y: 200, width: 280, height: 60, fill: C.snow }, L);
  const w = wheel(L, 160, 150, 52, { tread: true });
  const chain = el('g', {}, L); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; el('ellipse', { cx: 160 + Math.cos(a) * 54, cy: 150 + Math.sin(a) * 54, rx: 7, ry: 4, fill: 'none', stroke: '#9aa6b2', 'stroke-width': 3, transform: `rotate(${a * 180 / Math.PI + 90} ${160 + Math.cos(a) * 54} ${150 + Math.sin(a) * 54})` }, chain); }
  const bite = el('g', {}, L); for (let i = 0; i < 5; i++) el('path', { d: `M${120 + i * 20} 203 l6 10 l6 -10`, fill: 'none', stroke: '#9aa6b2', 'stroke-width': 3 }, bite);
  text(L, 160, 284, 'chains and sand: rough = grip', { size: 13, fill: C.ink2 });
  // Right: ball bearing, dry (hot) then greased (cool).
  const R = el('g', {}, svg);
  text(R, 480, 34, 'Less friction, less waste', { size: 15, fill: C.normal });
  el('circle', { cx: 480, cy: 160, r: 86, fill: '#c3c8ce' }, R);
  const race = el('circle', { cx: 480, cy: 160, r: 66, fill: '#f6efe2' }, R);
  el('circle', { cx: 480, cy: 160, r: 46, fill: '#8c949c' }, R);
  const balls = el('g', {}, R); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; el('circle', { cx: 480 + Math.cos(a) * 56, cy: 160 + Math.sin(a) * 56, r: 9, fill: '#e9edf1', stroke: C.ink2, 'stroke-width': 1.5 }, balls); }
  const heat = el('circle', { cx: 480, cy: 160, r: 66, fill: '#ff6a2a', opacity: 0 }, R);
  const rl = text(R, 480, 284, '', { size: 13 });
  const cap = caption(svg, 310);
  tl.to(w, { rotation: 360, svgOrigin: '160 150', duration: 4, ease: 'none' }, 0).to(chain, { rotation: 360, svgOrigin: '160 150', duration: 4, ease: 'none' }, 0);
  setText(tl, cap, 'Dry bearings rub: friction turns fuel into heat.', 0);
  tl.call(() => { rl.textContent = 'DRY: rubbing, hot, wastes fuel'; rl.setAttribute('fill', C.slide); }, null, 0);
  tl.to(heat, { opacity: 0.45, duration: 1.2 }, 0).to(balls, { rotation: 60, svgOrigin: '480 160', duration: 2, ease: 'steps(6)' }, 0);
  tl.to(heat, { opacity: 0, duration: 0.6 }, 2.2).to(race, { attr: { fill: '#e6c766' }, duration: 0.6 }, 2.2);
  tl.call(() => { rl.textContent = 'GREASED: balls roll freely, cool'; rl.setAttribute('fill', C.grip); }, null, 2.3);
  setText(tl, cap, 'Grease and ball bearings: rolling replaces rubbing, so less friction.', 2.3);
  tl.to(balls, { rotation: '+=360', svgOrigin: '480 160', duration: 2.2, ease: 'none' }, 2.4);
  tl.to({}, { duration: 0.6 }).set(race, { attr: { fill: '#f6efe2' } });
}
