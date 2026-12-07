// Trip report: the child's own drive drawn as evidence. The climb profile (real terrain),
// the road surfaces, the path coloured by how much grip they used, where they slid,
// where they stopped and where they discovered something. Tap or drag to read any point.
import tween from './tween.js';

const SURF = { dry: '#3d4249', wet: '#2c3640', mud: '#6b4f35', gravel: '#9b8a70', snow: '#eef3f7', ice: '#a9d8ea', sand: '#c9a66b', oil: '#241f2e' };
const SURF_NAME = { dry: 'Dry tarmac', wet: 'Wet tarmac', mud: 'Mud', gravel: 'Gravel', snow: 'Packed snow', ice: 'Ice', sand: 'Sand on ice', oil: 'Oil spill' };
const GROUND = { 1: ['#7fae5c', '#4f7a45'], 2: ['#5b8a5a', '#3c5f3e'], 3: ['#b49a72', '#7c6c58'], 4: ['#eef3f7', '#b9c8d6'], 5: ['#f4f7fa', '#c3cfdb'] };
const gripCol = u => u > 1.0 ? '#e5483b' : u > 0.8 ? '#f2a33a' : '#1fa463';

function loadImg(url) { return new Promise(r => { if (!url) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; }); }

export async function drawTripReport(root, { trace, events, terrain, finishX, stageId, plate, atlas, atlasJson, win, why }) {
  root.innerHTML = `
    <div class="tr-chart"><canvas></canvas><div class="tr-read" hidden></div></div>
    <div class="tr-legend"><span><i style="background:#1fa463"></i>Gripping</span><span><i style="background:#f2a33a"></i>Near the grip limit</span><span><i style="background:#e5483b"></i>Sliding</span><span class="tr-hint">Drag along the road to replay any moment</span></div>`;
  const wrap = root.querySelector('.tr-chart'), cv = wrap.querySelector('canvas'), read = wrap.querySelector('.tr-read');
  const [bg, at] = await Promise.all([loadImg(plate), loadImg(atlas)]);
  const xMax = Math.max(finishX + 6, ...trace.map(p => p.x)), x0 = 0;
  let hMin = Infinity, hMax = -Infinity;
  for (let x = 0; x <= xMax; x += 2) { const h = terrain.height(x); hMin = Math.min(hMin, h); hMax = Math.max(hMax, h); }
  const reached = trace.length ? trace[trace.length - 1].x : 0;
  // Slip episodes: runs of sliding samples.
  const slips = []; let cur = null;
  for (const p of trace) { if (p.slip) { if (!cur) cur = { x0: p.x, x1: p.x, t: 0, surf: p.surf }; cur.x1 = p.x; cur.t += p.dt; } else if (cur) { if (cur.t > 0.25) slips.push(cur); cur = null; } }
  if (cur && cur.t > 0.25) slips.push(cur);
  for (let i = slips.length - 1; i > 0; i--) if (slips[i].x0 - slips[i - 1].x1 < 25) { slips[i - 1].x1 = slips[i].x1; slips[i - 1].t += slips[i].t; slips.splice(i, 1); }
  slips.sort((a, b) => b.t - a.t);
  // Smoothed grip line for reading (raw values keep the sliding flags).
  const sm = trace.map((p, i) => { let a = 0, n = 0; for (let k = Math.max(0, i - 3); k <= Math.min(trace.length - 1, i + 3); k++) { a += trace[k].u; n++; } return a / n; });

  let W = 0, H = 0, dpr = 1, prog = 0, hover = null;
  const PAD = { l: 18, r: 18, t: 74, b: 92 };
  let compact = false, GS = 54; // grip-strip height
  const sx = x => PAD.l + (x - x0) / (xMax - x0) * (W - PAD.l - PAD.r);
  const sy = h => PAD.t + (1 - (h - hMin) / Math.max(1, hMax - hMin)) * Math.max(20, H - PAD.t - PAD.b - (compact ? 40 : 70));
  const gy = u => H - PAD.b + GS + 10 - Math.min(1.25, u) / 1.25 * GS; // grip strip
  const sprite = (name, cx, by, h) => { const f = atlasJson && atlasJson.frames[name]; if (!f || !at) return; const w = h * f.w / f.h; ctx.drawImage(at, f.x, f.y, f.w, f.h, cx - w / 2, by - h, w, h); };
  let ctx;

  function size() { const r = wrap.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    compact = H < 300; PAD.t = compact ? 44 : 74; PAD.b = compact ? 70 : 92; GS = compact ? 40 : 54; }
  function pill(text, x, y, col, align = 'center') {
    ctx.font = '800 13px Nunito, sans-serif'; const w = ctx.measureText(text).width + 18, h = 24;
    let bx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; bx = Math.max(4, Math.min(W - w - 4, bx));
    ctx.fillStyle = 'rgba(255,253,248,.96)'; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(bx, y - h / 2, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1e2a3a'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, bx + 9, y + 1);
    return { x0: bx, x1: bx + w, y0: y - h / 2, y1: y + h / 2 };
  }
  // Put a label above its anchor without covering another label; climb, then try below the road.
  const hit = (boxes, b) => boxes.some(o => b.x0 < o.x1 + 6 && b.x1 > o.x0 - 6 && b.y0 < o.y1 + 4 && b.y1 > o.y0 - 4);
  function place(boxes, text, X, Y, col, align = 'center', leader = false) {
    ctx.font = '800 13px Nunito, sans-serif'; const w = ctx.measureText(text).width + 18;
    let bx = align === 'center' ? X - w / 2 : align === 'right' ? X - w : X; bx = Math.max(4, Math.min(W - w - 4, bx));
    const tries = []; for (let y = Y - 40; y >= 14; y -= 28) tries.push(y); tries.push(Y + 40, Y + 68);
    let y = tries.find(t => t + 12 < H - PAD.b + 4 && !hit(boxes, { x0: bx, x1: bx + w, y0: t - 12, y1: t + 12 }));
    if (y === undefined) return null;
    if (leader) { ctx.strokeStyle = col + '99'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X, y < Y ? Y - 16 : Y + 4); ctx.lineTo(X, y < Y ? y + 12 : y - 12); ctx.stroke(); }
    const b = pill(text, X, y, col, align); boxes.push(b); return b;
  }
  function draw() {
    if (!ctx) return; ctx.clearRect(0, 0, W, H);
    // Painted stage backdrop, softened.
    if (bg) { const s = Math.max(W / bg.width, (H - PAD.b + 20) / bg.height); ctx.globalAlpha = 0.55; ctx.drawImage(bg, (W - bg.width * s) / 2, 0, bg.width * s, bg.height * s); ctx.globalAlpha = 1; }
    const wash = ctx.createLinearGradient(0, 0, 0, H); wash.addColorStop(0, 'rgba(255,253,248,.15)'); wash.addColorStop(0.62, 'rgba(255,253,248,.55)'); wash.addColorStop(1, 'rgba(255,253,248,1)'); ctx.fillStyle = wash; ctx.fillRect(0, 0, W, H);
    // Ground under the road.
    const [g0, g1] = GROUND[stageId] || GROUND[1];
    const gg = ctx.createLinearGradient(0, PAD.t, 0, H - PAD.b); gg.addColorStop(0, g0); gg.addColorStop(1, g1);
    ctx.beginPath(); ctx.moveTo(sx(0), H - PAD.b - 8); for (let x = 0; x <= xMax; x += 1.5) ctx.lineTo(sx(x), sy(terrain.height(x)) + 6); ctx.lineTo(sx(xMax), H - PAD.b - 8); ctx.closePath(); ctx.fillStyle = gg; ctx.fill();
    // Road, coloured by surface.
    ctx.lineCap = 'round'; ctx.lineWidth = 9;
    let s0 = terrain.surface(0), xs = 0;
    const seg = (a, b, s) => { ctx.strokeStyle = SURF[s] || '#3d4249'; ctx.beginPath(); for (let x = a; x <= b; x += 1) { const X = sx(x), Y = sy(terrain.height(x)); x === a ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); } ctx.stroke(); if (s === 'snow') { ctx.strokeStyle = 'rgba(30,42,58,.25)'; ctx.lineWidth = 1; ctx.stroke(); ctx.lineWidth = 9; } };
    for (let x = 0; x <= xMax; x += 1) { const s = terrain.surface(x); if (s !== s0 || x >= xMax) { seg(xs, x, s0); s0 = s; xs = x; } }
    // Surface names under each distinct stretch.
    ctx.font = '800 12px Nunito, sans-serif'; ctx.fillStyle = 'rgba(30,42,58,.75)'; ctx.textAlign = 'center';
    let last = -999; s0 = terrain.surface(0); xs = 0;
    for (let x = 0; x <= xMax; x += 1) { const s = terrain.surface(x); if (s !== s0 || x >= xMax) { const mid = (xs + x) / 2; if (x - xs > 22 && sx(mid) - last > 110) { ctx.fillText(SURF_NAME[s0] || s0, sx(mid), sy(terrain.height(mid)) + 26); last = sx(mid); } s0 = s; xs = x; } }
    // The child's path, coloured by grip used, revealed left to right.
    const upto = reached * prog;
    ctx.lineWidth = 5;
    for (let i = 1; i < trace.length && trace[i].x <= upto; i++) { const a = trace[i - 1], b = trace[i]; ctx.strokeStyle = gripCol(b.u); ctx.beginPath(); ctx.moveTo(sx(a.x), sy(terrain.height(a.x)) - 9); ctx.lineTo(sx(b.x), sy(terrain.height(b.x)) - 9); ctx.stroke(); }
    // Grip strip with its zones.
    const top = gy(1.25), bot = gy(0);
    ctx.fillStyle = 'rgba(31,164,99,.10)'; ctx.fillRect(PAD.l, gy(0.8), W - PAD.l - PAD.r, bot - gy(0.8));
    ctx.fillStyle = 'rgba(242,163,58,.14)'; ctx.fillRect(PAD.l, gy(1.0), W - PAD.l - PAD.r, gy(0.8) - gy(1.0));
    ctx.fillStyle = 'rgba(229,72,59,.12)'; ctx.fillRect(PAD.l, top, W - PAD.l - PAD.r, gy(1.0) - top);
    ctx.strokeStyle = 'rgba(30,42,58,.35)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(PAD.l, gy(1.0)); ctx.lineTo(W - PAD.r, gy(1.0)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#4b5666'; ctx.font = '800 11px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Grip used', PAD.l + 4, top - 7); ctx.textAlign = 'right'; ctx.fillText('grip limit', W - PAD.r - 4, gy(1.0) - 5);
    ctx.lineWidth = 2.2; ctx.beginPath(); let started = false;
    for (let i = 0; i < trace.length; i++) { const p = trace[i]; if (p.x > upto) break; const X = sx(p.x), Y = gy(sm[i]); started ? ctx.lineTo(X, Y) : (ctx.moveTo(X, Y), started = true); } ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    if (prog < 1) return;
    // Stops, pickups and discoveries from the drive.
    const boxes = [];
    for (const e of events) {
      const X = sx(e.x), Y = sy(terrain.height(e.x));
      if (e.kind === 'stop') { ctx.fillStyle = '#d63a32'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y - 26, 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '900 8px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('STOP', X, Y - 25.5); ctx.strokeStyle = '#3a3f46'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X, Y - 13); ctx.lineTo(X, Y - 4); ctx.stroke(); }
      if (e.kind === 'fuel') sprite('fuel', X, Y - 8, 22);
      if (e.kind === 'found') { ctx.fillStyle = '#f2a33a'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y - 34, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1e2a3a'; ctx.font = '900 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✓', X, Y - 33); boxes.push({ x0: X - 12, x1: X + 12, y0: Y - 46, y1: Y - 22 }); }
    }
    // Start/finish first, then slips (longest first), never overlapping each other.
    place(boxes, 'Start', sx(4), sy(terrain.height(4)), '#1e2a3a', 'left');
    if (win) place(boxes, 'Finish', sx(finishX), sy(terrain.height(finishX)), '#1fa463', 'right');
    else { const X = sx(reached), Y = sy(terrain.height(reached)); ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.arc(X, Y - 9, 6, 0, 7); ctx.fill(); place(boxes, why === 'fuel' ? 'Out of fuel here' : why === 'flip' ? 'Toppled here' : 'Stuck here', X, Y, '#1e2a3a'); }
    slips.slice(0, compact ? 2 : 4).forEach(s => { const X = sx((s.x0 + s.x1) / 2), Y = sy(terrain.height((s.x0 + s.x1) / 2)); ctx.fillStyle = 'rgba(229,72,59,.9)'; for (let j = 0; j < 7; j++) { const a = j / 7 * Math.PI * 2; ctx.beginPath(); ctx.arc(X + Math.cos(a) * 9, Y - 9 + Math.sin(a) * 5, 2.4, 0, 7); ctx.fill(); }
      const text = compact ? `Slid ${s.t.toFixed(1)} s` : `Slid ${s.t.toFixed(1)} s on ${(SURF_NAME[s.surf] || s.surf).toLowerCase()}`;
      place(boxes, text, X, Y - 18, '#e5483b', 'center', true); });
    // Scrub cursor.
    if (hover) { const X = sx(hover.x); ctx.strokeStyle = 'rgba(30,42,58,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X, PAD.t - 10); ctx.lineTo(X, bot); ctx.stroke(); ctx.fillStyle = gripCol(hover.u); ctx.beginPath(); ctx.arc(X, sy(terrain.height(hover.x)) - 9, 7, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(X, gy(hover.u), 5, 0, 7); ctx.fill(); }
  }
  function scrub(ev) {
    if (!trace.length) return; const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left - PAD.l) / (W - PAD.l - PAD.r) * (xMax - x0);
    let best = trace[0]; for (const p of trace) if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p; hover = best; draw();
    read.hidden = false; read.style.left = Math.max(8, Math.min(W - 230, sx(best.x) + 10)) + 'px';
    read.innerHTML = `<b>${Math.round(best.x)} m · ${SURF_NAME[best.surf] || best.surf}</b><span>Grip used ${Math.round(best.u * 100)}%${best.slip ? ' · sliding' : ''}</span><span>${Math.round(best.v * 3.6)} km/h · slope ${Math.round(Math.atan(terrain.slope(best.x)) * 180 / Math.PI)}°</span>`;
  }
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); scrub(e); });
  cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'mouse') scrub(e); });
  size(); const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(wrap);
  const o = { p: 0 }; tween.to(o, { p: 1, duration: 1.6, ease: 'power1.inOut', onUpdate: () => { prog = o.p; draw(); } });
  return { slips };
}
