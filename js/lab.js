// Dawa's garage lab: four short NCERT experiments, done with your own hands, between climbs.
//  pull  – spring balance on three floors: starting pull (static) vs keeping it sliding (sliding), surfaces matter
//  roll  – drag the crate vs roll it on logs: rolling friction is much smaller
//  oil   – spin the prayer wheel dry, then oiled: lubricants cut friction (same push every time = fair test)
//  water – drop three shapes in water: fluid friction depends on shape (streamlining)
// Everything is drawn on one 16:9 canvas in virtual units (1600 x 900) with painted props.
import tween from './tween.js';
const garageUrl = new URL('../assets/images/garage/garage_bg.webp', import.meta.url).href;
const crateUrl = new URL('../assets/images/garage/crate.webp', import.meta.url).href;
const balanceUrl = new URL('../assets/images/garage/balance.webp', import.meta.url).href;
const tarmacUrl = new URL('../assets/images/garage/slab_tarmac.webp', import.meta.url).href;
const gravelUrl = new URL('../assets/images/garage/slab_gravel.webp', import.meta.url).href;
const iceUrl = new URL('../assets/images/garage/slab_ice.webp', import.meta.url).href;
const wheelUrl = new URL('../assets/images/garage/wheel.webp', import.meta.url).href;
const oilcanUrl = new URL('../assets/images/garage/oilcan.webp', import.meta.url).href;
const boardUrl = new URL('../assets/images/garage/board.webp', import.meta.url).href;
const ballUrl = new URL('../assets/images/garage/ball.webp', import.meta.url).href;
const dropUrl = new URL('../assets/images/garage/teardrop.webp', import.meta.url).href;
const tankUrl = new URL('../assets/images/garage/tank.webp', import.meta.url).href;
const logUrl = new URL('../assets/images/garage/log_end.webp', import.meta.url).href;
const pProud = new URL('../assets/images/garage/pema_proud.webp', import.meta.url).href;
const pThink = new URL('../assets/images/garage/pema_thinking.webp', import.meta.url).href;
const pWorry = new URL('../assets/images/garage/pema_worried.webp', import.meta.url).href;
const fProud = new URL('../assets/images/garage/face_proud.webp', import.meta.url).href;
const fThink = new URL('../assets/images/garage/face_thinking.webp', import.meta.url).href;
const fWorry = new URL('../assets/images/garage/face_worried.webp', import.meta.url).href;

export const PEMA_FACE = { proud: fProud, thinking: fThink, worried: fWorry };
const PEMA_BODY = { proud: pProud, thinking: pThink, worried: pWorry };

export const LABS = [
  { id: 'pull', after: 1, title: 'The pull test', ncert: 'Static and sliding friction', prop: balanceUrl,
    done: 'Starting the crate took more pull than keeping it sliding, on every floor. Ice needed the least.' },
  { id: 'roll', after: 2, title: 'Drag or roll?', ncert: 'Rolling friction', prop: logUrl,
    done: 'On log rollers the crate needed only a few newtons. Rolling friction is far smaller than sliding friction.' },
  { id: 'oil', after: 3, title: 'The squeaky prayer wheel', ncert: 'Lubricants', prop: wheelUrl,
    done: 'With the same push, the oiled prayer wheel spun several times longer than the dry one.' },
  { id: 'water', after: 4, title: 'Race through water', ncert: 'Fluid friction', prop: dropUrl,
    done: 'The pointed, streamlined shape slipped through the water fastest. The flat board was slowest.' },
];

const VW = 1600, VH = 900;
const FLOORS = {
  tarmac: { name: 'Tarmac', url: tarmacUrl, fs: 34, fk: 26 },
  gravel: { name: 'Gravel', url: gravelUrl, fs: 42, fk: 33 },
  ice: { name: 'Ice', url: iceUrl, fs: 6, fk: 4 },
  rollers: { name: 'On rollers', url: tarmacUrl, fs: 5, fk: 3 },
};
const KF = 0.42; // newtons per px of spring stretch (50 N full scale at ~120 px)

let OFF = null; const off = (w, h) => { if (!OFF) OFF = document.createElement('canvas'); if (OFF.width !== w || OFF.height !== h) { OFF.width = w; OFF.height = h; } return OFF; };
function img(url) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; }); }

export function createLab({ root, sound, reduceMotion, dawaFace, onDone, onExit }) {
  root.innerHTML = `
    <div class="lab-wrap"><div class="lab-stage">
      <canvas class="lab-cv"></canvas>
      <div class="lab-top"><button class="st-chip lab-back">‹ Back</button><div class="lab-head"><b class="lab-title"></b><span class="lab-ncert"></span></div></div>
      <div class="lab-panel" hidden></div>
      <div class="lab-hub" hidden></div>
      <div class="lab-say" hidden><img class="dlg-face" alt=""><div class="dlg-body"><b class="dlg-name"></b><p></p></div></div>
      <div class="lab-ctrl"></div>
    </div></div>`;
  const $ = s => root.querySelector(s);
  const stage = $('.lab-stage'), cv = $('.lab-cv'), panel = $('.lab-panel'), hub = $('.lab-hub'), sayBox = $('.lab-say'), ctrlBox = $('.lab-ctrl');
  let ctx, W = 0, H = 0, S = 1, dpr = 1, raf = 0, last = 0, X = null; // X = running experiment
  const I = {}; let ready = null;
  const load = () => ready || (ready = Promise.all(Object.entries({ crate: crateUrl, balance: balanceUrl, tarmac: tarmacUrl, gravel: gravelUrl, ice: iceUrl, wheel: wheelUrl, oilcan: oilcanUrl, board: boardUrl, ball: ballUrl, drop: dropUrl, tank: tankUrl, log: logUrl, proud: pProud, thinking: pThink, worried: pWorry }).map(async ([k, u]) => { I[k] = await img(u); })));

  stage.style.background = `#6d5c4b url(${garageUrl}) center / cover no-repeat`;
  function size() { const r = stage.getBoundingClientRect(); dpr = Math.min(1.5, devicePixelRatio || 1); W = r.width; H = r.height; S = W / VW; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx = cv.getContext('2d'); ctx.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); }
  new ResizeObserver(() => { size(); }).observe(stage);
  const F = (w, n) => `${w} ${Math.max(n, 11.5 / S).toFixed(1)}px Nunito, sans-serif`; // canvas text never smaller than ~11.5 css px
  const toV = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / S, y: (e.clientY - r.top) / S }; };

  // ---------- dialogue + controls ----------
  function say(who, text, mood = 'thinking') {
    sayBox.hidden = false; sayBox.dataset.who = who;
    sayBox.querySelector('img').src = who === 'dawa' ? dawaFace : PEMA_FACE[mood];
    sayBox.querySelector('.dlg-name').textContent = who === 'dawa' ? 'Uncle Dawa' : 'Pema';
    sayBox.querySelector('p').textContent = text;
    if (who === 'pema') pema(mood);
    tween.fromTo(sayBox, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: reduceMotion ? 0 : 0.3, ease: 'power2.out' });
  }
  function ctrl(list) {
    ctrlBox.innerHTML = '';
    for (const b of list) { const el = document.createElement('button'); el.className = 'btn ' + (b.cls || 'primary'); el.textContent = b.text; if (b.on) el.setAttribute('aria-pressed', 'true'); el.disabled = !!b.disabled; el.addEventListener('click', () => { sound.tap(); b.fn(); }); ctrlBox.appendChild(el); }
  }
  // Pema stands at the right edge and reacts.
  const P = { mood: 'thinking', y: 0, s: 1, show: false };
  function pema(mood) { P.mood = mood; P.show = true; if (!reduceMotion) tween.fromTo(P, { y: 18, s: 0.97 }, { y: 0, s: 1, duration: 0.45, ease: 'back.out(3)' }); }
  function drawPema() { if (!P.show) return; const im = I[P.mood]; if (!im) return; const h = 390, w = h * im.width / im.height; ctx.drawImage(im, 1505 - w / 2 - (w * (P.s - 1)) / 2, 870 - h * P.s + P.y, w * P.s, h * P.s); }

  // ---------- shared drawing ----------
  const shadow = (cx, cy, rx, ry, a = 0.28) => { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx); g.addColorStop(0, `rgba(20,16,12,${a})`); g.addColorStop(1, 'rgba(20,16,12,0)'); ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); ctx.translate(-cx, -cy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rx, 0, 7); ctx.fill(); ctx.restore(); };
  function label(text, x, y, { col = '#1e2a3a', bg = 'rgba(255,253,248,.96)', size = 30, sub = '' } = {}) {
    size = Math.max(size, 13 / S); const ss = Math.max(18, 11 / S);
    ctx.font = `900 ${size}px Nunito, sans-serif`; const w1 = ctx.measureText(text).width; ctx.font = `800 ${ss}px Nunito, sans-serif`; const w2 = sub ? ctx.measureText(sub).width : 0;
    const w = Math.max(w1, w2) + 34, h = size + (sub ? ss + 12 : 18);
    ctx.fillStyle = bg; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 16); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(x, y + 12); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = col; ctx.font = `900 ${size}px Nunito, sans-serif`; ctx.fillText(text, x, y - (sub ? ss + 14 : 13));
    if (sub) { ctx.font = `800 ${ss}px Nunito, sans-serif`; ctx.fillStyle = '#4b5666'; ctx.fillText(sub, x, y - 10); }
  }
  function ring(x, y, r, t) { ctx.strokeStyle = `rgba(242,163,58,${0.55 + 0.35 * Math.sin(t * 5)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r + 4 * Math.sin(t * 5), 0, 7); ctx.stroke(); }

  // ---------- results panel ----------
  function table(head, rows, fair) {
    panel.hidden = false;
    panel.innerHTML = `<p class="lab-fair">${fair}</p><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.on ? 'on' : ''}">${r.cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><canvas class="lab-graph" hidden></canvas>`;
  }

  // =====================================================================
  // Pull test and rollers share the crate + spring balance rig.
  function crateRig(floors, onTrial) {
    const R = { floor: floors[0], cx: 250, cw: 250, ch: 177, hx: 0, drag: false, F: 0, sliding: false, peak: 0, slideSum: 0, slideN: 0, slid: 0, trace: [], t: 0, done: false, startedAt: -1, broke: -1, logs: [] };
    const slabX = 150, slabW = 860, slabBot = 790;
    const slabH = () => { const sl = I[R.floor === 'rollers' ? 'tarmac' : R.floor]; return sl ? slabW * sl.height / sl.width : 100; };
    const crateBot = () => slabBot - slabH() * 0.56 - (R.floor === 'rollers' ? 58 : 0);
    const balW = 360, gap0 = 46;
    const reset = () => { R.cx = 230; R.hx = R.cx + R.cw + gap0 + balW; R.F = 0; R.sliding = false; R.peak = 0; R.slideSum = 0; R.slideN = 0; R.slid = 0; R.trace = []; R.t = 0; R.done = false; R.broke = -1; R.logs = [0, 1, 2].map(i => ({ x: R.cx + 40 + i * 85, a: i })); };
    reset();
    const handle = () => ({ x: R.hx, y: crateBot() - 70 });
    R.down = p => { const h = handle(); if (!R.done && Math.hypot(p.x - h.x, p.y - h.y) < 90) { R.drag = true; R.off = R.hx - p.x; return true; } };
    R.move = p => { if (R.drag) R.hx = Math.max(R.cx + R.cw + gap0 + balW, Math.min(VW - 260, p.x + R.off)); };
    R.up = () => { R.drag = false; };
    R.step = dt => {
      const f = FLOORS[R.floor];
      const rest = R.cx + R.cw + gap0 + balW;
      if (!R.drag) R.hx += (rest - R.hx) * Math.min(1, dt * 8);
      let F = Math.max(0, (R.hx - rest) * KF);
      if (!R.sliding && F > f.fs && !R.done) { R.sliding = true; R.peak = Math.max(R.peak, f.fs); if (R.broke < 0) R.broke = R.t; sound.blip(300, 0.12, 'triangle', 0.12); }
      if (R.sliding) {
        if (F < f.fk * 0.85 || R.done) R.sliding = false;
        else {
          const target = R.hx - balW - gap0 - R.cw - f.fk / KF, dx = Math.max(0, Math.min(520 * dt, target - R.cx));
          R.cx += dx; R.slid += dx; if (R.floor === 'rollers') for (const l of R.logs) { l.x += dx / 2; l.a += dx / 29; }
          F = Math.max(0, (R.hx - (R.cx + R.cw + gap0 + balW)) * KF) + (Math.random() - 0.5) * 0.8;
          R.slideSum += F; R.slideN++;
        }
      }
      R.F = Math.max(0, F);
      if (R.drag || R.F > 0.5) { if (R.startedAt < 0) R.startedAt = R.t; R.t += dt; if (R.trace.length < 900) R.trace.push([R.t, R.F, R.sliding]); }
      if (!R.done && (R.slid > 150 || R.cx + R.cw > slabX + slabW - 30)) { R.done = true; R.drag = false; const k = Math.round(R.slideSum / Math.max(1, R.slideN)); onTrial(R.floor, Math.round(R.peak), k, R.trace); }
    };
    R.draw = t => {
      const f = FLOORS[R.floor], sl = I[R.floor === 'rollers' ? 'tarmac' : R.floor];
      if (sl) { const h = slabH(); shadow(slabX + slabW / 2, slabBot - 6, slabW / 2, 22); ctx.drawImage(sl, slabX, slabBot - h, slabW, h); }
      const cb = crateBot();
      if (R.floor === 'rollers' && I.log) for (const l of R.logs) { ctx.save(); ctx.translate(l.x + 29, cb + 29); ctx.rotate(l.a); ctx.drawImage(I.log, -30, -30, 60, 60); ctx.restore(); }
      shadow(R.cx + R.cw / 2, cb + 4, R.cw * 0.6, 14, 0.35);
      if (I.crate) ctx.drawImage(I.crate, R.cx, cb - R.ch, R.cw, R.ch);
      // String from the crate to the hook, the hook rod pulled out of the balance, then the balance in Pema's hand.
      const sy = cb - 70, bx = R.hx - balW, hookX = R.cx + R.cw + gap0;
      ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(R.cx + R.cw - 6, sy); ctx.lineTo(hookX, sy); ctx.stroke();
      const rg = ctx.createLinearGradient(0, sy - 5, 0, sy + 5); rg.addColorStop(0, '#f3dc8a'); rg.addColorStop(0.5, '#b8902f'); rg.addColorStop(1, '#6d5418');
      ctx.fillStyle = rg; ctx.fillRect(hookX, sy - 4, Math.max(0, bx + 18 - hookX), 8);
      if (I.balance) ctx.drawImage(I.balance, bx, sy - 36, balW, balW * I.balance.height / I.balance.width);
      // Pointer in the scale window (window spans ~36%–70% of the body).
      const px = bx + balW * (0.36 + 0.34 * Math.min(1, R.F / 50));
      ctx.fillStyle = '#d9463b'; ctx.fillRect(px - 3, sy - 18, 6, 26);
      // Readout above the balance.
      label(`${R.F.toFixed(0)} N`, bx + balW / 2, sy - 52, { col: R.sliding ? '#d9463b' : '#1e2a3a', sub: R.done ? 'done' : R.sliding ? 'sliding' : R.F > 0.5 ? 'not moving yet' : 'pulling force' });
      if (!R.done && !R.drag && R.F < 0.5) { ring(R.hx, sy + 2, 44, t); ctx.font = F(900, 22); ctx.fillStyle = '#fffdf8'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(30,42,58,.85)'; ctx.strokeText('Drag slowly →', R.hx, sy + 82); ctx.fillText('Drag slowly →', R.hx, sy + 82); }
      ctx.font = F(900, 26); ctx.fillStyle = '#fffdf8'; ctx.textAlign = 'right'; ctx.strokeStyle = 'rgba(30,42,58,.85)'; ctx.lineWidth = 6; ctx.strokeText(f.name, slabX + slabW - 10, slabBot + 34); ctx.fillText(f.name, slabX + slabW - 10, slabBot + 34);
    };
    R.set = fl => { R.floor = fl; reset(); };
    return R;
  }
  function graph(trace) {
    const g = panel.querySelector('.lab-graph'); if (!g || !trace || !trace.length) return; g.hidden = false;
    const r = g.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); g.width = r.width * d; g.height = r.height * d; const c = g.getContext('2d'); c.scale(d, d);
    const w = r.width, h = r.height, t1 = trace[trace.length - 1][0] || 1, fm = Math.max(10, ...trace.map(p => p[1])) * 1.15;
    c.fillStyle = '#4b5666'; c.font = '800 11px Nunito, sans-serif'; c.fillText('Pull (N) over time', 6, 12);
    c.lineWidth = 2.5; c.lineJoin = 'round';
    for (let i = 1; i < trace.length; i++) { const [ta, fa] = trace[i - 1], [tb, fb, s] = trace[i]; c.strokeStyle = s ? '#d9463b' : '#1e2a3a'; c.beginPath(); c.moveTo(6 + ta / t1 * (w - 12), h - 6 - fa / fm * (h - 24)); c.lineTo(6 + tb / t1 * (w - 12), h - 6 - fb / fm * (h - 24)); c.stroke(); }
    const pk = trace.reduce((a, p) => p[1] > a[1] ? p : a, trace[0]); const X0 = 6 + pk[0] / t1 * (w - 12), Y0 = h - 6 - pk[1] / fm * (h - 24);
    c.fillStyle = '#f2a33a'; c.beginPath(); c.arc(X0, Y0, 4.5, 0, 7); c.fill(); c.fillStyle = '#1e2a3a'; c.font = '900 11px Nunito, sans-serif'; c.textAlign = X0 > w * 0.6 ? 'right' : 'left'; c.fillText('starts moving', X0 + (X0 > w * 0.6 ? -8 : 8), Math.max(24, Y0 + 3));
  }

  // ---------- 1. pull test ----------
  function runPull() {
    const res = {}; const order = ['tarmac', 'gravel', 'ice'];
    const rig = crateRig(order, (fl, peak, kin, trace) => {
      res[fl] = [peak, kin]; render(trace); sound.right();
      const n = Object.keys(res).length;
      if (n === 1) say('pema', `To start it I needed ${peak} N. To keep it sliding, only about ${kin} N!`, 'thinking');
      else if (fl === 'ice') say('pema', `Ice! Only ${peak} N to start it. Smooth surfaces hardly hold on.`, 'worried');
      else say('pema', `${FLOORS[fl].name}: ${peak} N to start, ${kin} N to keep sliding. Starting is always harder.`, 'thinking');
      if (n === 3) setTimeout(() => { say('dawa', 'Starting needs a bigger pull than sliding: static friction is bigger than sliding friction. And rough floors grip more than smooth ones.'); ctrl([{ text: 'Add to my notebook ✓', fn: () => finish('pull') }]); }, 2600);
      else chooser();
    });
    const render = trace => { table(['Floor', 'To start it', 'To keep it sliding'], order.map(k => ({ on: rig.floor === k, cells: [FLOORS[k].name, res[k] ? `<b>${res[k][0]} N</b>` : '–', res[k] ? `${res[k][1]} N` : '–'] })), 'Fair test: same crate, same balance. Only the floor changes.'); graph(trace); };
    const chooser = () => ctrl(order.map(k => ({ text: (res[k] ? '✓ ' : '') + FLOORS[k].name, cls: rig.floor === k ? 'primary' : 'ghost', on: rig.floor === k, fn: () => { rig.set(k); render(); chooser(); } })));
    X = rig; render(); chooser();
    say('dawa', 'Hook my spring balance to the crate and pull slowly. Watch the reading just before it moves, and while it slides.');
  }
  // ---------- 2. rollers ----------
  function runRoll() {
    const res = {}; const order = ['tarmac', 'rollers'];
    const rig = crateRig(order, (fl, peak, kin, trace) => {
      res[fl] = [peak, kin]; render(trace); sound.right();
      if (fl === 'tarmac') say('pema', `Dragging: ${peak} N to start. Now let's put logs under it.`, 'thinking');
      else say('pema', `On rollers only ${peak} N! That's ${Math.round(res.rollers[0] && res.tarmac ? res.tarmac[0] / Math.max(1, peak) : 6)} times less.`, 'proud');
      if (Object.keys(res).length === 2) setTimeout(() => { say('dawa', 'Rolling friction is much smaller than sliding friction. That is why we put wheels on things, and ball bearings inside the wheels.'); ctrl([{ text: 'Add to my notebook ✓', fn: () => finish('roll') }]); }, 2600);
      else chooser();
    });
    const render = trace => { table(['How', 'To start it', 'To keep it moving'], order.map(k => ({ on: rig.floor === k, cells: [k === 'tarmac' ? 'Dragging' : 'On log rollers', res[k] ? `<b>${res[k][0]} N</b>` : '–', res[k] ? `${res[k][1]} N` : '–'] })), 'Fair test: same crate, same floor. Only dragging vs rolling changes.'); graph(trace); };
    const chooser = () => ctrl(order.map(k => ({ text: (res[k] ? '✓ ' : '') + (k === 'tarmac' ? 'Drag it' : 'Put logs under'), cls: rig.floor === k ? 'primary' : 'ghost', on: rig.floor === k, fn: () => { rig.set(k); render(); chooser(); } })));
    X = rig; render(); chooser();
    say('dawa', 'This crate of medicine is heavy. First drag it, then try it on round logs. Which needs less pull?');
  }

  // ---------- 3. oil the prayer wheel ----------
  function runOil() {
    const st = { a: 0, w: 0, oiled: false, turns: 0, spinning: false, res: {}, can: null, drops: [], squeak: 0 };
    const WX = 760, WY = 840, WH = 500; // wheel base centre, height
    const W0 = 2.6 * Math.PI * 2; // same push every time: 2.6 turns per second
    const DEC = { dry: W0 / 2.2, oiled: W0 / 8 };
    const render = () => table(['Prayer wheel', 'Turns from one push'], [{ on: !st.oiled, cells: ['Dry spindle', st.res.dry != null ? `<b>${st.res.dry}</b>` : '–'] }, { on: st.oiled, cells: ['Oiled spindle', st.res.oiled != null ? `<b>${st.res.oiled}</b>` : '–'] }], 'Fair test: Dawa gives it the same push every time. Only the oil changes.');
    const push = () => { if (st.spinning) return; st.w = W0; st.turns = 0; st.spinning = true; sound.blip(520, 0.08, 'triangle', 0.14); ctrl([]); };
    const drum = { x0: WX - 0, y0: 0 };
    X = {
      down: p => { const r = rect(); const canFree = st.can && !st.can.used; if (!st.spinning && !canFree && p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h && (st.res.dry == null || st.oiled)) { push(); return true; } if (canFree && Math.hypot(p.x - st.can.x, p.y - st.can.y) < 130) { st.can.drag = true; return true; } },
      move: p => { if (st.can && st.can.drag) { st.can.x = p.x; st.can.y = p.y; } },
      up: () => { if (st.can && st.can.drag) { st.can.drag = false; const tip = { x: st.can.x - 140, y: st.can.y - 60 }; if (Math.hypot(tip.x - WX, tip.y - (WY - WH * 0.1)) < 140 || Math.hypot(st.can.x - WX, st.can.y - (WY - WH * 0.1)) < 180) pour(); } },
      step: dt => {
        if (st.spinning) {
          const dec = st.oiled ? DEC.oiled : DEC.dry; const before = Math.floor(st.a / (Math.PI * 2));
          st.a += st.w * dt; st.w = Math.max(0, st.w - dec * dt); st.turns = st.a / (Math.PI * 2);
          if (Math.floor(st.a / (Math.PI * 2)) > before) sound.blip(st.oiled ? 880 : 1500, st.oiled ? 0.05 : 0.09, st.oiled ? 'sine' : 'sawtooth', st.oiled ? 0.05 : 0.04);
          if (!st.oiled) { st.squeak += dt; if (st.squeak > 0.22 && st.w > 0.5) { st.squeak = 0; sound.blip(1900 + Math.random() * 400, 0.05, 'square', 0.025); } }
          if (st.w <= 0) { st.spinning = false; st.a = 0; const n = +(st.turns).toFixed(1); done(n); }
        }
        for (const d of st.drops) { d.vy += 900 * dt; d.y += d.vy * dt; } st.drops = st.drops.filter(d => d.y < WY - WH * 0.12);
      },
      draw: t => {
        const im = I.wheel; if (!im) return; const r = rect();
        shadow(WX, WY, 150, 18, 0.4);
        // Cylindrical scroll of the drum band so the spin reads as a turning drum (drawn offscreen, then shaded).
        const oc = off(Math.ceil(r.w), Math.ceil(r.h)), o = oc.getContext('2d'); o.clearRect(0, 0, oc.width, oc.height);
        // Drum body: rows 18%–70%, columns 3%–97% of the painted wheel (measured from its alpha).
        const y0 = r.h * 0.185, y1 = r.h * 0.70, sy0 = im.height * 0.185, sy1 = im.height * 0.70, u0 = 0.035, u1 = 0.965;
        o.drawImage(im, 0, 0, r.w, r.h);
        const cols = 90, rr = r.w * (u1 - u0) / 2, cx = r.w / 2, su0 = im.width * u0, sw = im.width * (u1 - u0);
        o.clearRect(cx - rr, y0, rr * 2, y1 - y0);
        for (let i = 0; i < cols; i++) { const xa = -1 + 2 * i / cols, xb = -1 + 2 * (i + 1) / cols; const ph = Math.asin(Math.max(-1, Math.min(1, (xa + xb) / 2)));
          let sp = ph + st.a; sp = ((sp + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2; const su = su0 + (Math.sin(sp) + 1) / 2 * sw;
          o.drawImage(im, Math.max(0, Math.min(im.width - 2, su)), sy0, 2, sy1 - sy0, cx + xa * rr, y0, (xb - xa) * rr + 0.6, y1 - y0); }
        o.globalCompositeOperation = 'source-atop';
        const sh = o.createLinearGradient(0, 0, r.w, 0); sh.addColorStop(0, 'rgba(255,240,200,.16)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,20,10,.22)'); o.fillStyle = sh; o.fillRect(0, y0, r.w, y1 - y0);
        o.globalCompositeOperation = 'source-over';
        ctx.drawImage(oc, r.x, r.y, r.w, r.h);
        if (st.oiled) { ctx.fillStyle = 'rgba(255,214,90,.55)'; ctx.beginPath(); ctx.ellipse(WX, r.y + r.h * 0.84, 18, 7, 0, 0, 7); ctx.fill(); }
        label(st.spinning ? `${st.turns.toFixed(1)} turns` : st.res.oiled != null ? 'Oiled' : st.res.dry != null && !st.oiled ? 'Dry' : 'Tap to push', WX, r.y - 18, { col: st.spinning ? '#1e2a3a' : '#c77b12', sub: st.spinning ? (st.oiled ? 'smooth and quiet' : 'squeak… squeak…') : '' });
        if (!st.spinning && (!st.can || st.can.used) && (st.res.dry == null || (st.oiled && st.res.oiled == null))) ring(WX, r.y + r.h * 0.45, r.w * 0.62, t);
        for (const d of st.drops) { ctx.fillStyle = '#e9b53c'; ctx.beginPath(); ctx.ellipse(d.x, d.y, 5, 8, 0, 0, 7); ctx.fill(); }
        if (st.can && I.oilcan) { const c = st.can; ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.tilt || 0); ctx.drawImage(I.oilcan, -150, -115, 300, 231); ctx.restore(); if (!c.drag && !c.used) { ring(WX, r.y + r.h * 0.84, 46, t); } }
      },
    };
    function rect() { const im = I.wheel, h = WH, w = im ? h * im.width / im.height : 238; return { x: WX - w / 2, y: WY - h, w, h }; }
    function pour() { const c = st.can; c.used = true; tween.to(c, { x: WX + 120, y: WY - WH * 0.1 - 60, tilt: -0.7, duration: 0.4, onComplete: () => { let n = 0; const iv = setInterval(() => { st.drops.push({ x: WX + 6, y: WY - WH * 0.1 - 40, vy: 60 }); if (++n > 5) { clearInterval(iv); st.oiled = true; render(); tween.to(c, { x: 1150, y: 770, tilt: 0, duration: 0.5, delay: 0.3 }); say('pema', 'Oiled! Now the same push again.', 'proud'); } }, 160); } }); }
    function done(n) {
      if (!st.oiled) { st.res.dry = n; render(); say('pema', `Only ${n} turns, and it squeaked the whole time.`, 'worried'); setTimeout(() => { say('dawa', 'Drag my oil can to the spindle at the bottom of the wheel.'); st.can = { x: 1150, y: 770, tilt: 0 }; }, 1800); }
      else { st.res.oiled = n; render(); sound.right(); say('pema', `${n} turns with oil, against ${st.res.dry} dry! Same push.`, 'proud'); setTimeout(() => { say('dawa', 'Oil fills the tiny bumps, so the surfaces slide on a thin layer instead of rubbing. Lubricants like oil and grease reduce friction. Our jeep\'s wheels have grease too.'); ctrl([{ text: 'Add to my notebook ✓', fn: () => finish('oil') }]); }, 2200); }
    }
    render(); say('dawa', 'This old prayer wheel squeaks. Tap it to give it one push. I always give the same push, so it is a fair test.');
  }

  // ---------- 4. race through water ----------
  function runWater() {
    const TK = { x: 640, y: 250, w: 460, h: 633 }; // tank on the floor
    const water = { top: TK.y + 60, bot: TK.y + TK.h - 62 };
    const L = [{ k: 'board', name: 'Flat board', v: 70, w: 120, h: 120 }, { k: 'ball', name: 'Ball', v: 150, w: 92, h: 90 }, { k: 'drop', name: 'Pointed shape', v: 270, w: 120, h: 47 }];
    L.forEach((o, i) => { o.x = TK.x + 112 + i * 118; o.y = water.top - 70; o.t = 0; o.end = 0; o.bub = []; });
    let pick = null, racing = false, t0 = 0, tt = 0;
    const render = () => table(['Shape', 'Time to the bottom'], L.map(o => ({ on: pick === o.k, cells: [o.name + (pick === o.k ? ' (my guess)' : ''), o.end ? `<b>${o.end.toFixed(1)} s</b>` : '–'] })), 'Fair test: same weight, same water, dropped together. Only the shape changes.');
    X = {
      down: () => false, move: () => {}, up: () => {},
      step: dt => {
        if (!racing) return; tt += dt; let all = true;
        for (const o of L) { if (o.end) continue; all = false; const inW = o.y > water.top; const v = inW ? o.v : 520; o.y += v * dt; o.t += dt;
          if (inW && Math.random() < dt * 14) o.bub.push({ x: o.x + (Math.random() - 0.5) * o.w * 0.6, y: o.y - o.h / 2, r: 2 + Math.random() * 4 });
          if (o.y + o.h / 2 >= water.bot) { o.y = water.bot - o.h / 2; o.end = tt - 0.13; sound.thud(); render(); } }
        for (const o of L) for (const b of o.bub) b.y -= 70 * dt; for (const o of L) o.bub = o.bub.filter(b => b.y > water.top + 4);
        if (all) { racing = false; finishRace(); }
      },
      draw: t => {
        shadow(TK.x + TK.w / 2, TK.y + TK.h - 4, TK.w * 0.6, 18, 0.4);
        if (I.tank) ctx.drawImage(I.tank, TK.x, TK.y, TK.w, TK.h);
        for (const o of L) {
          const im = I[o.k]; if (!im) continue; ctx.save(); ctx.translate(o.x, o.y);
          if (o.k === 'board') { ctx.rotate(racing && !o.end ? Math.sin(tt * 5 + 1) * 0.35 : 0); ctx.scale(1, 0.26); }
          if (o.k === 'drop') ctx.rotate(-Math.PI / 2);
          ctx.drawImage(im, -o.w / 2, -o.h / 2, o.w, o.k === 'board' ? o.w : o.h); ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,.75)'; for (const b of o.bub) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); }
          if (o.end) { ctx.font = F(900, 26); ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(30,42,58,.85)'; ctx.fillStyle = '#fffdf8'; ctx.strokeText(o.end.toFixed(1) + ' s', o.x, water.bot - 60); ctx.fillText(o.end.toFixed(1) + ' s', o.x, water.bot - 60); }
        }
        // Water tint over the shapes once they are in the water.
        ctx.fillStyle = 'rgba(40,120,140,.22)'; ctx.fillRect(TK.x + 26, water.top, TK.w - 52, water.bot - water.top);
        if (racing) { ctx.font = F(900, 30); ctx.textAlign = 'center'; ctx.fillStyle = '#fffdf8'; ctx.strokeStyle = 'rgba(30,42,58,.85)'; ctx.lineWidth = 7; ctx.strokeText(tt.toFixed(1) + ' s', TK.x + TK.w / 2, TK.y - 18); ctx.fillText(tt.toFixed(1) + ' s', TK.x + TK.w / 2, TK.y - 18); }
      },
    };
    function finishRace() {
      const win = L.reduce((a, o) => o.end < a.end ? o : a, L[0]);
      if (pick === win.k) say('pema', `I guessed right! The pointed shape took ${win.end.toFixed(1)} s, the flat board ${L[0].end.toFixed(1)} s.`, 'proud');
      else say('pema', `Not what I guessed! The pointed shape took ${win.end.toFixed(1)} s, the flat board ${L[0].end.toFixed(1)} s.`, 'worried');
      setTimeout(() => { say('dawa', 'Water pushes back on anything moving through it. That is fluid friction, and air does it too. Pointed, smooth shapes like a fish, a bird or a boat slip through with the least.'); ctrl([{ text: 'Add to my notebook ✓', fn: () => finish('water') }]); }, 2600);
    }
    const choose = () => ctrl(L.map(o => ({ text: o.name, cls: pick === o.k ? 'primary' : 'ghost', on: pick === o.k, fn: () => { pick = o.k; render(); choose(); ctrl([{ text: 'Drop all three ›', fn: () => { racing = true; tt = 0; ctrl([]); say('pema', 'Go!', 'thinking'); } }]); } })));
    render(); choose();
    say('dawa', 'Three shapes, all the same weight. Which one will reach the bottom of the water first? Pick your guess.');
  }

  // ---------- hub ----------
  let state = { open: new Set(), done: new Set() };
  function openHub(s) {
    if (s) state = s; X = null; stage.classList.remove('exp'); P.show = true; P.mood = 'proud'; panel.hidden = true; ctrl([]);
    $('.lab-title').textContent = "Dawa's garage"; $('.lab-ncert').textContent = 'Friction experiments'; $('.lab-back').textContent = '‹ Map';
    hub.hidden = false;
    hub.innerHTML = LABS.map(l => { const open = state.open.has(l.id), done = state.done.has(l.id);
      return `<button class="lab-card ${open ? '' : 'locked'} ${done ? 'done' : ''}" data-id="${l.id}" ${open ? '' : 'disabled'}><span class="lab-prop"><img src="${l.prop}" alt=""></span><b>${l.title}</b><small>NCERT · ${l.ncert}</small><em>${done ? '✓ In your notebook' : open ? 'Try it' : `Opens after stage ${l.after}`}</em></button>`; }).join('');
    hub.querySelectorAll('.lab-card').forEach(b => b.addEventListener('click', () => { sound.tap(); run(b.dataset.id); }));
    const nOpen = LABS.filter(l => state.open.has(l.id) && !state.done.has(l.id)).length;
    say('dawa', nOpen ? 'Welcome to my garage! Each experiment here is one idea from the road, done with your own hands.' : state.open.size ? 'You have tried everything that is open. Climb further to open the next one.' : 'Finish the first climb, then come back. I will have an experiment ready.');
    if (!reduceMotion) tween.from(hub.querySelectorAll('.lab-card'), { y: 20, opacity: 0, stagger: 0.07, duration: 0.35, ease: 'power2.out' });
  }
  function run(id) {
    const l = LABS.find(x => x.id === id); hub.hidden = true; P.show = false; stage.classList.add('exp');
    $('.lab-title').textContent = l.title; $('.lab-ncert').textContent = 'NCERT · ' + l.ncert; $('.lab-back').textContent = '‹ Garage';
    ({ pull: runPull, roll: runRoll, oil: runOil, water: runWater })[id]();
  }
  function finish(id) { state.done.add(id); onDone(id, LABS.find(l => l.id === id).done); sound.pickup(); openHub(); }
  $('.lab-back').addEventListener('click', () => { sound.tap(); if (X) openHub(); else { stop(); onExit(); } });

  // ---------- loop + input ----------
  cv.addEventListener('pointerdown', e => { if (X && X.down(toV(e))) cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (X) X.move(toV(e)); });
  const upH = () => { if (X) X.up(); }; cv.addEventListener('pointerup', upH); cv.addEventListener('pointercancel', upH);
  function frame(ts) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; if (!ctx) return;
    ctx.clearRect(0, 0, VW, VH); if (X) { X.step(dt); X.draw(ts / 1000); } drawPema();
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
  return {
    async open(s, id) { await load(); size(); if (!raf) raf = requestAnimationFrame(frame); openHub(s); if (id) run(id); },
    stop,
  };
}
