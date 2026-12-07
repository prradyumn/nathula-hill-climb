import { DefaultLoadingManager, SRGBColorSpace, TextureLoader } from 'three';
import tween from './tween.js';
import { Jeep, Sim, SURFACES } from './physics.js';
import { STAGES, buildTerrain } from './levels.js';
import { World } from './world.js';
import { STAGE_TEXT, SIGNS, FAIL_TEXT, VERDICT, GLOSSARY } from './content.js';
import { createLessonPlayer } from './lessons.js';
import { Sound } from './audio.js';
import { UI } from './i18n.js';
import { ASSETS } from './assets.js';
import { MOMENTS } from './moments.js';
import { BIG_Q, renderNotebook } from './notebook.js';
import { drawTripReport } from './tripreport.js';
import { createLab, LABS } from './lab.js';

const $ = (s) => document.querySelector(s);
const show = (id) => { document.querySelectorAll('.screen').forEach(s => s.hidden = s.id !== id); if (id) tween.fromTo(`#${id} .card`, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }); };
const CATEGORY = 'FrictionHillClimb';

// ---------- analytics (same bridge as the ConveGenius math games) ----------
function sendGameEvent(functionName, args = {}) {
  const msg = { functionName, args }; const json = JSON.stringify(msg);
  try { if (window.AndroidBridge && typeof window.AndroidBridge.postMessage === 'function') window.AndroidBridge.postMessage(json); } catch (e) {}
  try { window.postMessage(msg, '*'); } catch (e) {}
}
let started = false; const t0 = Date.now();

// ---------- language ----------
let lang = 'en';
try { const env = typeof window.getEnvironment === 'function' ? window.getEnvironment() : null; if (env && UI[env.app_language]) lang = env.app_language; } catch (e) {}
const tr = (k) => (UI[lang] && UI[lang][k]) || UI.en[k] || k;
function applyLang() { document.querySelectorAll('[data-i18n]').forEach(n => n.textContent = tr(n.dataset.i18n)); document.querySelectorAll('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang)); }

// ---------- progress ----------
let progress = { stars: {}, unlocked: 1, found: {} };
try { const p = JSON.parse(localStorage.getItem('nhc-progress') || 'null'); if (p) progress = { found: {}, ...p }; } catch (e) {}
const save = () => { try { localStorage.setItem('nhc-progress', JSON.stringify(progress)); } catch (e) {} };

// ---------- world ----------
let low = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
document.body.classList.toggle('lowfx', low); // slow devices skip the CSS colour grade
const canvas = $('#gl');
// Loading splash: real progress from the texture loader; never waits longer than 10 s.
const splashDone = () => { const s = $('#splash'); if (s && !s.classList.contains('out')) { s.classList.add('out'); setTimeout(() => s.remove(), 600); } };
DefaultLoadingManager.onProgress = (url, n, total) => { if (!$('#splash-bar')) return; $('#splash-bar').style.width = Math.max(8, Math.round(n / total * 100)) + '%'; $('#splash-t').textContent = `Loading the simulation… ${n} of ${total}`; };
DefaultLoadingManager.onLoad = () => setTimeout(splashDone, 250);
setTimeout(splashDone, 10000);
function fatal(msg) { splashDone(); document.querySelectorAll('.screen').forEach(x => x.hidden = x.id !== 's-error'); if (msg) $('#err-t').textContent = msg; }
$('#btn-reload').addEventListener('click', () => location.reload());
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The props sheet is 2048x2048 but only its top ~1040 rows hold sprites. Upload just that part
// to the GPU (same pixels, half the video memory); 3D sprites use the cropped height for their UVs.
const ATLAS_H = Math.ceil((Math.max(...Object.values(ASSETS.atlasJson.frames).map(f => f.y + f.h)) + 4) / 8) * 8;
const atlas3d = { ...ASSETS.atlasJson, h: Math.min(ASSETS.atlasJson.h, ATLAS_H) };
const atlasTex = new TextureLoader().load(ASSETS.atlas, tex => {
  const img = tex.image; if (!img || atlas3d.h >= img.height) return;
  const c = document.createElement('canvas'); c.width = img.width; c.height = atlas3d.h;
  c.getContext('2d').drawImage(img, 0, 0); tex.image = c; tex.needsUpdate = true;
}); atlasTex.colorSpace = SRGBColorSpace;
let world;
try { world = new World(canvas, { low, atlas: atlas3d, atlasTex, assets: ASSETS }); world.reduceMotion = reduceMotion; }
catch (e) { fatal(); throw e; }
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fatal('The phone paused the 3D graphics. Tap Try again to restart. Your results are saved.'); });
const sound = new Sound();
addEventListener('resize', () => world.resize());
// Rotating a phone: some browsers report the new size a moment after the event.
addEventListener('orientationchange', () => setTimeout(() => world.resize(), 250));
// On phones and tablets, Play goes full screen (hides the browser bar: more room for the road)
// and asks for landscape. Browsers that don't allow it (iPhone Safari) simply skip this.
function phoneFullscreen() {
  if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement) return;
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return;
  try { Promise.resolve(req.call(el, { navigationUI: 'hide' })).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
}

let G = null; // current run
function newRun(stageId, setup, mode = 'drive') {
  const st = { ...STAGES[stageId - 1], signs: SIGNS[stageId] };
  const terrain = buildTerrain(st);
  const jeep = new Jeep({ tyre: setup.tyre, load: setup.load, greased: setup.greased });
  jeep.fuelRate = st.fuelRate ?? 1; jeep.pedalCurve = st.pedalCurve; jeep.place(terrain, 4);
  world.build(st, terrain, setup);
  document.body.dataset.sky = st.sky; // colour grade per stage (see .grade in style.css)
  G = { st, terrain, jeep, sim: new Sim(terrain, jeep), setup, mode, t: 0, best: 4, bestT: 0, slipT: 0, slipWin: [], slowmo: 0, slipShown: false, sand: st.sandUses || 0, gate: 0, gateWait: 0, ended: false, throttle: 0, gasTarget: 0, brake: 0, pickups: 0,
    found: new Set(), foundText: {}, foundData: {}, thrSum: 0, thrN: 0, tried: new Set(), mo: null, goT: 0, ts: 1, trace: [], events: [], trT: 0, ghostRec: [], lastGas: 0 };
  world.setGhost(null);
  world.setShot(mode === 'menu' ? 'menu' : 'intro');
}

// ---------- input ----------
const input = { gas: 0, brake: 0 };
const gasEl = $('#pedal-gas'), brakeEl = $('#pedal-brake');
function gasFromPointer(e) { const r = gasEl.getBoundingClientRect(); const v = (r.bottom - e.clientY) / r.height; return Math.max(0.3, Math.min(1, v * 1.08)); }
gasEl.addEventListener('pointerdown', e => { gasEl.setPointerCapture(e.pointerId); input.gas = gasFromPointer(e); gasEl.classList.add('pressed'); sound.unlock(); });
gasEl.addEventListener('pointermove', e => { if (gasEl.hasPointerCapture(e.pointerId)) input.gas = gasFromPointer(e); });
const gasUp = () => { input.gas = 0; gasEl.classList.remove('pressed'); };
gasEl.addEventListener('pointerup', gasUp); gasEl.addEventListener('pointercancel', gasUp);
brakeEl.addEventListener('pointerdown', e => { brakeEl.setPointerCapture(e.pointerId); input.brake = 1; brakeEl.classList.add('pressed'); sound.unlock(); });
const brakeUp = () => { input.brake = 0; brakeEl.classList.remove('pressed'); };
brakeEl.addEventListener('pointerup', brakeUp); brakeEl.addEventListener('pointercancel', brakeUp);
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true; sound.unlock();
  if (e.code === 'KeyV') toggleScience();
  if (e.code === 'Space') useSand();
  if (e.code === 'Enter' && G && G.mo && G.mo.phase === 'step' && document.activeElement.tagName !== 'BUTTON') { sound.tap(); nextStep(); }
  if (e.code === 'Escape' && G && G.mode === 'drive' && !G.ended) pause();
});
addEventListener('keyup', e => { keys[e.code] = false; });
function readKeys() {
  const up = keys.ArrowUp || keys.KeyW, dn = keys.ArrowDown || keys.KeyS;
  if (up) input.kGas = keys.ShiftLeft || keys.ShiftRight ? 0.6 : 1; else input.kGas = 0;
  input.kBrake = dn ? 1 : 0;
}

$('#btn-science').addEventListener('click', toggleScience);
function toggleScience() { world.setVision(!world.scienceView); $('#btn-science').setAttribute('aria-pressed', world.scienceView); $('#magnifier').hidden = !world.scienceView; $('#vision').hidden = !world.scienceView; document.body.classList.toggle('fvision', world.scienceView); sound.tap(); if (world.scienceView) buzz(15); }
// Haptics where the device supports it (Android). Short, never during reading.
function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
const SURF_NAMES = { dry: 'Dry tarmac', wet: 'Wet tarmac', mud: 'Mud', gravel: 'Gravel', snow: 'Packed snow', ice: 'Ice', sand: 'Sand on ice', oil: 'Oil spill' };
$('#btn-sand').addEventListener('click', useSand);
function useSand() { if (!G || G.sand <= 0 || G.mode !== 'drive') return; G.sand--; $('#sand-n').textContent = G.sand; world.spreadSand(G.jeep.x + 3); sound.blip(300, 0.2, 'triangle', 0.1); }
$('#btn-pause').addEventListener('click', pause);
function pause() { if (!G || G.ended) return; G.paused = true; hideNudge(); sound.stopLoops(); show('s-pause'); }
$('#btn-resume').addEventListener('click', () => { G.paused = false; show(null); });
$('#btn-quit').addEventListener('click', () => { G.paused = false; toMap(); });

// ---------- title & map ----------
document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; applyLang(); sound.tap(); }));
const allMoments = () => Object.values(MOMENTS).reduce((a, l) => a + l.length, 0) + LABS.length;
// Hands-on lab: each bench experiment opens after its road experiment is finished.
const labState = () => ({ open: new Set(LABS.filter(l => (progress.stars[l.after] || 0) > 0).map(l => l.id)), done: new Set(progress.found.lab || []) });
const lab = createLab({ root: $('#s-lab'), sound, reduceMotion,
  onDone: (id, text) => { const f = progress.found.lab || []; if (!f.includes(id)) f.push(id); progress.found.lab = f; progress.foundText = { ...(progress.foundText || {}), ['lab_' + id]: text }; save(); sendGameEvent('labCompleted', { category: CATEGORY, lab: id }); },
  onExit: () => toMap() });
function openLab(id) { show('s-lab'); lab.open(labState(), id); }
$('#btn-garage').addEventListener('click', () => { sound.tap(); openLab(); });
function foundAll() { const f = new Set(), t = {}; for (const [st, ids] of Object.entries(progress.found || {})) for (let id of ids) { if (st === 'lab') id = 'lab_' + id; f.add(id); if (progress.foundText && progress.foundText[id]) t[id] = progress.foundText[id]; } return [f, t]; }
function openNotebook() { const [f, t] = foundAll(); renderNotebook($('#nb-root'), f, t, allMoments()); show('s-notebook'); }
$('#btn-notebook').addEventListener('click', () => { sound.tap(); openNotebook(); });
$('#btn-nb-close').addEventListener('click', () => { sound.tap(); toMap(); });
$('#btn-play').addEventListener('click', () => { phoneFullscreen(); sound.unlock(); sound.tap(); if (!started) { started = true; sendGameEvent('explorationActivityStarted', { category: CATEGORY, language: lang }); } toMap(); }); // Start goes straight to the experiment list

function toMap() {
  $('#hud').hidden = true; sound.stopLoops(); lab.stop();
  newRun(Math.min(progress.unlocked, 5), { tyre: 'tread', load: 0, greased: true }, 'menu');
  drawMap(); show('s-map');
}
// Experiment list: one row per experiment, in order. Locked rows say what opens them.
function drawMap() {
  const list = $('#exp-list'); list.innerHTML = '';
  let total = 0, done = 0;
  STAGES.forEach(s => {
    const T = STAGE_TEXT[s.id], stars = progress.stars[s.id] || 0; total += stars; if (stars) done++;
    const locked = s.id > progress.unlocked, next = s.id === progress.unlocked && !stars;
    const li = document.createElement('li');
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'exp' + (locked ? ' locked' : '') + (next ? ' next' : '') + (stars ? ' done' : '');
    b.disabled = locked;
    const starSvg = [0, 1, 2].map(k => `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${starPath(0, 0, 11)}" class="${k < stars ? 'on' : ''}"/></svg>`).join('');
    b.innerHTML = `<span class="exp-n">${s.id}</span>
      <span class="exp-body"><b>${BIG_Q[s.id].q}</b><small>Road: ${T.road.toLowerCase()} · You change: ${T.change}</small></span>
      <span class="exp-end">${locked ? `<em>Finish experiment ${s.id - 1} first</em>` : `<span class="exp-stars" aria-label="${stars} of 3 stars">${starSvg}</span><em>${stars ? 'Repeat' : 'Start'} ›</em>`}</span>`;
    b.setAttribute('aria-label', `Experiment ${s.id}: ${BIG_Q[s.id].q}${locked ? ' (locked)' : ''}`);
    if (!locked) b.addEventListener('click', () => { sound.tap(); openBrief(s.id); });
    li.appendChild(b); list.appendChild(li);
  });
  if (!reduceMotion) tween.from('#exp-list .exp', { y: 10, opacity: 0, stagger: 0.05, duration: 0.3 });
  const nf = Object.values(progress.found || {}).reduce((a, f) => a + f.length, 0), nt = allMoments();
  const ls = labState(); $('#btn-garage .new').hidden = ![...ls.open].some(id => !ls.done.has(id));
  $('#stars-total').textContent = `${done} of 5 done · ${nf} of ${nt} observations`;
}
function starPath(cx, cy, r) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; }

// ---------- briefing / predict ----------
let choice = null, reason = null, brief = null;
function iconStyle(name) {
  const A = ASSETS.atlasJson, f = A.frames[name]; if (!f) return '';
  const s = 52 / Math.max(f.w, f.h);
  return `background-image:url(${ASSETS.atlas});background-size:${A.w * s}px ${A.h * s}px;background-position:${-f.x * s + (52 - f.w * s) / 2}px ${-f.y * s + (52 - f.h * s) / 2}px`;
}
function openBrief(id) {
  const T = STAGE_TEXT[id]; brief = id; choice = T.predict.multi ? [] : null; reason = null; briefStep = 1;
  $('#brief-kicker').textContent = `${T.km} of 5 · ${T.place}`;
  $('#brief-title').textContent = BIG_Q[id].q; $('#brief-outcome').textContent = T.outcome; $('#brief-text').textContent = T.brief;
  $('#brief-var').textContent = T.variable; $('#brief-measure').textContent = T.measure; $('#brief-same').textContent = T.same; $('#predict-q').textContent = T.predict.q;
  const ol = $('#brief-steps'); ol.innerHTML = ''; T.steps.forEach(t => { const li = document.createElement('li'); li.textContent = t; ol.appendChild(li); });
  const box = $('#predict-choices'); box.innerHTML = '';
  T.predict.options.forEach(o => {
    const b = document.createElement('button'); b.className = 'choice'; b.type = 'button';
    b.innerHTML = `${o.icon ? `<span class="ico" style="${iconStyle(o.icon)}"></span>` : ''}<span>${o.text}</span><span class="tick"></span>`;
    b.addEventListener('click', () => {
      sound.tap();
      if (T.predict.multi) { const i = choice.indexOf(o.id); i >= 0 ? choice.splice(i, 1) : choice.push(o.id); b.classList.toggle('on'); }
      else { choice = o.id; box.querySelectorAll('.choice').forEach(c => c.classList.remove('on')); b.classList.add('on'); }
      showReasons(); goState();
      tween.fromTo(b, { scale: 0.97 }, { scale: 1, duration: 0.25, ease: 'back.out(3)' });
    });
    box.appendChild(b);
  });
  // "Why do you think so?": a reason is asked for with every prediction, and shown again next to the result.
  const rb = $('#predict-reasons'); rb.innerHTML = ''; $('#reason-wrap').hidden = !T.predict.multi;
  T.predict.reasons.forEach((t, i) => {
    const b = document.createElement('button'); b.className = 'choice reason'; b.type = 'button';
    b.innerHTML = `<span>${t}</span><span class="tick"></span>`;
    b.addEventListener('click', () => { sound.tap(); reason = i; rb.querySelectorAll('.choice').forEach(c => c.classList.remove('on')); b.classList.add('on'); goState(); });
    rb.appendChild(b);
  });
  function showReasons() { const w = $('#reason-wrap'); if (!w.hidden) return; w.hidden = false; tween.from('#predict-reasons .choice', { y: 8, opacity: 0, stagger: 0.06, duration: 0.25 }); }
  function goState() {
    const picked = T.predict.multi || choice !== null;
    $('#btn-go').disabled = !(picked && reason !== null);
    $('#go-hint').textContent = !picked ? 'Pick a prediction to start' : 'Pick a reason to start'; $('#go-hint').hidden = briefStep !== 3 || !$('#btn-go').disabled;
  }
  goState();
  show('s-brief'); setBriefStep(1, true);
}
// The brief is three short screens: 1 the question, 2 plan the fair test, 3 predict.
let briefStep = 1;
function setBriefStep(n, first) {
  briefStep = n;
  document.querySelectorAll('#s-brief .brief-step').forEach(e => e.hidden = +e.dataset.step !== n);
  document.querySelectorAll('#brief-stepper li').forEach(li => { const k = +li.dataset.step; li.className = k < n ? 'done' : k === n ? 'on' : ''; li.toggleAttribute('aria-current', k === n); });
  $('#btn-brief-back').textContent = n === 1 ? 'Experiments' : '‹ Back';
  $('#btn-brief-next').hidden = n === 3; $('#btn-go').hidden = n !== 3; $('#go-hint').hidden = n !== 3 || !$('#btn-go').disabled;
  $('#btn-brief-next').textContent = n === 1 ? 'Next: plan the test ›' : 'Next: predict ›';
  $('#s-brief .card').scrollTop = 0;
  const step = `#s-brief .brief-step[data-step="${n}"]`;
  if (!first) tween.fromTo(step, { x: 18, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3, ease: 'power2.out' });
  if (n === 2) tween.from('#s-brief .fair-test > div, #brief-steps li', { y: 8, opacity: 0, stagger: 0.06, duration: 0.25 });
  if (n === 3) tween.from('#predict-choices .choice', { y: 10, opacity: 0, stagger: 0.07, duration: 0.3, delay: 0.1 });
  $('#btn-brief-next').focus({ preventScroll: true });
}
$('#btn-brief-next').addEventListener('click', () => { sound.tap(); setBriefStep(briefStep + 1); });
$('#btn-brief-back').addEventListener('click', () => { sound.tap(); if (briefStep > 1) setBriefStep(briefStep - 1); else toMap(); });
$('#btn-go').addEventListener('click', () => { sound.tap(); startStage(brief, choice, reason); });

// ---------- key words (glossary) ----------
$('#gloss-list').innerHTML = GLOSSARY.map(([w, d]) => `<div><dt>${w}</dt><dd>${d}</dd></div>`).join('');
function openGloss() { sound.tap(); const g = $('#gloss'); g.hidden = false; $('#btn-gloss-close').focus(); tween.fromTo('.gloss-card', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' }); }
function closeGloss() { sound.tap(); $('#gloss').hidden = true; }
$('#btn-gloss').addEventListener('click', openGloss); $('#btn-pause-gloss').addEventListener('click', openGloss);
$('#btn-gloss-close').addEventListener('click', closeGloss);
$('#gloss').addEventListener('click', e => { if (e.target.id === 'gloss') closeGloss(); });
addEventListener('keydown', e => { if (e.code === 'Escape' && !$('#gloss').hidden) { e.stopImmediatePropagation(); closeGloss(); } }, true);

function setupFor(id, c) {
  const s = { tyre: 'tread', load: 0, greased: true };
  if (id === 2) s.tyre = c;
  if (id === 4) s.load = c;
  if (id === 5) { s.tyre = c.includes('chain') ? 'chain' : 'tread'; s.greased = c.includes('grease'); }
  return s;
}
function predictionRight(id, c) {
  const a = STAGE_TEXT[id].predict.answer;
  return Array.isArray(a) ? a.every(x => c.includes(x)) && c.length === a.length : c === a;
}

function startStage(id, c, why = null) {
  const setup = setupFor(id, c);
  newRun(id, setup, 'drive'); G.choice = c; G.reason = why; G.predicted = predictionRight(id, c);
  show(null); $('#hud').hidden = false;
  const T = STAGE_TEXT[id];
  $('#hud-stage').textContent = `Experiment ${id} · ${T.place}`;
  $('#task-goal').textContent = T.goal; $('#task-now').textContent = 'Get ready…';
  $('.fuel').hidden = G.st.fuelRate === 0; $('#btn-sand').hidden = !(G.st.sandUses > 0); $('#sand-n').textContent = G.sand;
  G.magMode = null; $('#magnifier').hidden = !world.scienceView; closeLens(true); hudDisc();
  const gh = (progress.ghost || {})[id];
  if (gh && gh.pts && gh.pts.length > 4 && (id === 3 || setupLabel(id, gh.setup) !== setupLabel(id, setup))) { G.ghostPts = gh.pts; G.ghostLabel = id === 3 ? 'Your last try' : 'Last try: ' + setupLabel(id, gh.setup); world.setGhost(gh.pts); } else $('#ghost-tag').hidden = true;
  // Intro camera: on stages with a tricky stretch, it first hovers over it with a warning, then sweeps back to the jeep.
  const HZ = { oil: 'Oil on the road ahead!', ice: 'Black ice ahead!', mud: 'Mud ahead!', wet: 'A wet climb ahead!', gravel: 'Loose gravel ahead!', steep: 'A steep climb ahead!' };
  const hz = !reduceMotion && world.hazard; G.locked = hz ? 4.9 : 4.0;
  if (hz) setTimeout(() => { if (G && G.locked > 0) tip(HZ[hz.kind] || 'Look ahead!', 1.6); }, 250);
  sound.ambience(G.st.weather);
  setTimeout(() => tip(T.tip), G.locked * 1000 + 300);
}

// ---------- HUD helpers ----------
// The instruction bar always shows the goal and the one thing to do now; a new instruction flashes in.
function tip(s) { const t = $('#task-now'); if (t.textContent === s) return; t.textContent = s; const bar = $('#hud-task'); bar.classList.remove('flash'); void bar.offsetWidth; bar.classList.add('flash'); }
function callout(s, color = '#fff') { const c = $('#callout'); c.textContent = s; c.style.color = color; tween.killTweensOf(c); tween.fromTo(c, { opacity: 0, scale: reduceMotion ? 1 : 0.7 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2)' }); tween.to(c, { opacity: 0, duration: 0.4, delay: 1.1 }); }

// Magnifier: the tiny bumps on tyre and road, locked (grip) or skipping (sliding).
const mag = $('#mag').getContext('2d'); let magRoad = 0, magTyre = 0;
const ROUGH = { dry: 7, wet: 4, mud: 3, gravel: 10, snow: 4, ice: 1.5, sand: 9 };
// Microscope view of the contact patch: rubber above, road surface below, scrolled with the real motion.
// Gripping: the bumps sit inside each other. Sliding: the tyre rides up and skates over them.
const MICRO = {
  dry: { base: ['#6a6f78', '#4a4f57'], amp: 9, stones: ['#8d929b', '#7a7f88', '#a3a7ae'] },
  wet: { base: ['#545a63', '#353a42'], amp: 9, stones: ['#7a8089', '#6a7079'], film: 'rgba(120,180,225,.65)' },
  mud: { base: ['#7a5a3b', '#5a412a'], amp: 5, stones: ['#8c6a47'], film: 'rgba(150,110,70,.75)' },
  gravel: { base: ['#9c8a6f', '#7b6b54'], amp: 12, stones: ['#b9a688', '#8a7a62', '#cdbb9c'] },
  snow: { base: ['#f4f8fb', '#d7e3ec'], amp: 6, stones: ['#ffffff'] },
  ice: { base: ['#cfe9f5', '#a9d3e6'], amp: 1.5, stones: [] , gloss: true },
  sand: { base: ['#cfe9f5', '#a9d3e6'], amp: 1.5, stones: [], grains: true },
  oil: { base: ['#6a6f78', '#4a4f57'], amp: 9, stones: ['#8d929b'], film: 'rgba(40,36,52,.92)', sheen: true },
};
const prof = (x, k) => Math.sin(x * 0.21 + k) * 0.55 + Math.sin(x * 0.53 + k * 2) * 0.3 + Math.sin(x * 1.07 + k * 3) * 0.15;
function drawMag(J, dt, mode = 'contact') {
  if (mode === 'bearing') return drawBearing(J, dt);
  const w = J.wheels[0], c = mag, W = 220, surf = w.surf || 'dry', M = MICRO[surf] || MICRO.dry;
  const sl = w.slipping && w.contact && Math.abs(w.vs || 0) > 0.6;
  magRoad += (J.speed || 0) * dt * 40; magTyre += (w.omega * J.R) * dt * 40;
  c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(110, 110, 108, 0, 7); c.clip();
  let gr = c.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, '#eef2f6'); gr.addColorStop(1, '#dfe6ed'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
  const roadTop = 112, rAmp = M.amp, tAmp = G.setup.tyre === 'smooth' ? 3 : G.setup.tyre === 'chain' ? 7 : 8;
  const lift = !w.contact ? 30 : sl ? 7 : 0, tyreBase = roadTop - 4 - lift;
  // Road surface profile.
  const ry = x => roadTop - rAmp * (0.5 + 0.5 * prof(x + magRoad, 1.3));
  gr = c.createLinearGradient(0, roadTop - rAmp, 0, W); gr.addColorStop(0, M.base[0]); gr.addColorStop(1, M.base[1]);
  c.fillStyle = gr; c.beginPath(); c.moveTo(0, W); for (let x = 0; x <= W; x += 3) c.lineTo(x, ry(x)); c.lineTo(W, W); c.closePath(); c.fill();
  // Aggregate stones in the road.
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26 && M.stones.length; i++) { const sx = ((rnd() * 400 - magRoad * 1) % 400 + 400) % 400 - 90, sy = roadTop + 6 + rnd() * 80, rr = 5 + rnd() * 9; c.fillStyle = M.stones[i % M.stones.length]; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(sx, sy, rr, rr * 0.7, rnd() * 3, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  if (M.film) { const fy = roadTop - rAmp * 0.55; c.fillStyle = M.film; c.beginPath(); c.moveTo(0, W); for (let x = 0; x <= W; x += 3) c.lineTo(x, Math.min(ry(x), fy)); c.lineTo(W, W); c.closePath(); c.fill();
    if (M.sheen) { c.strokeStyle = 'rgba(160,120,220,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, fy + 1); c.lineTo(W, fy + 1); c.stroke(); c.strokeStyle = 'rgba(90,200,220,.5)'; c.beginPath(); c.moveTo(0, fy + 4); c.lineTo(W, fy + 4); c.stroke(); } }
  if (M.gloss) { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, roadTop - 2, W, 3); }
  if (M.grains) for (let i = 0; i < 30; i++) { const gx = ((i * 37 - magRoad) % 260 + 260) % 260 - 20; c.fillStyle = i % 2 ? '#c9a66b' : '#a8844f'; c.beginPath(); c.arc(gx, roadTop - 3 - (i % 3) * 2, 3.2 + (i % 4), 0, 7); c.fill(); }
  // Tyre rubber with its own little bumps (and chain links).
  const ty = x => tyreBase + tAmp * (0.5 + 0.5 * prof(x + magTyre, 4.1));
  gr = c.createLinearGradient(0, 0, 0, tyreBase); gr.addColorStop(0, '#1b1d21'); gr.addColorStop(1, '#3b3f46'); c.fillStyle = gr;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); for (let x = W; x >= 0; x -= 3) c.lineTo(x, ty(x)); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= W; x += 3) c.lineTo(x, ty(x) - 3); c.stroke();
  if (G.setup.tyre === 'chain') { c.strokeStyle = '#d5dde4'; c.lineWidth = 4; for (let x = -40; x < W + 40; x += 44) { const xx = x - ((magTyre % 44) + 44) % 44; c.beginPath(); c.ellipse(xx, tyreBase + 4, 11, 6, 0, 0, 7); c.stroke(); } }
  // What is happening at the contact.
  if (w.contact && !sl) { c.fillStyle = 'rgba(31,164,99,.9)'; for (let x = 18; x < W; x += 46) { c.beginPath(); c.arc(x, roadTop - rAmp * 0.6, 4, 0, 7); c.fill(); } }
  if (sl) { c.strokeStyle = '#e5483b'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = ((i * 47 + magTyre * 0.7) % 260 + 260) % 260 - 20, y = tyreBase + tAmp + 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 26, y); c.stroke(); } }
  c.restore();
  const lab = $('#mag-label');
  const NAME = { dry: 'Tarmac', wet: 'Wet road', mud: 'Mud', gravel: 'Gravel', snow: 'Snow', ice: 'Ice', sand: 'Sand on ice', oil: 'Oil on tarmac' };
  lab.textContent = !w.contact ? 'In the air' : (NAME[surf] || surf) + (sl ? ': bumps skip past' : ': bumps lock'); lab.style.color = sl ? '#d9463b' : '#1f8a52';
}
// Inside the wheel hub: axle in its bearing. Dry = metal rubbing, sparks and heat; greased = balls rolling in grease.
let bAng = 0;
function drawBearing(J, dt) {
  const w = J.wheels[0], c = mag, greased = G.setup.greased, heat = Math.min(1, w.heat / 2.8);
  bAng += w.omega * dt;
  c.clearRect(0, 0, 220, 220); c.save(); c.beginPath(); c.arc(110, 110, 108, 0, 7); c.clip();
  c.fillStyle = '#fbf7ef'; c.fillRect(0, 0, 220, 220);
  // Outer race, glowing with heat.
  const hot = `rgb(${Math.round(120 + 135 * heat)},${Math.round(126 - 40 * heat)},${Math.round(134 - 100 * heat)})`;
  c.fillStyle = hot; c.beginPath(); c.arc(110, 110, 96, 0, 7); c.fill();
  c.fillStyle = greased ? '#e8c46a' : '#2a2c31'; c.beginPath(); c.arc(110, 110, 78, 0, 7); c.fill();
  if (greased) { for (let i = 0; i < 9; i++) { const a = bAng * 0.5 + i / 9 * Math.PI * 2; c.fillStyle = '#c9ced4'; c.beginPath(); c.arc(110 + Math.cos(a) * 64, 110 + Math.sin(a) * 64, 12, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(106 + Math.cos(a) * 64, 106 + Math.sin(a) * 64, 4, 0, 7); c.fill(); } }
  else { c.strokeStyle = '#8a8f96'; c.lineWidth = 3; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; c.beginPath(); c.moveTo(110 + Math.cos(a) * 52, 110 + Math.sin(a) * 52); c.lineTo(110 + Math.cos(a) * 56, 110 + Math.sin(a) * 56); c.stroke(); } }
  // Axle with a marker so you see it turn.
  c.fillStyle = '#9aa1a9'; c.beginPath(); c.arc(110, 110, greased ? 50 : 54, 0, 7); c.fill();
  c.strokeStyle = '#1e2a3a'; c.lineWidth = 6; c.beginPath(); c.moveTo(110, 110); c.lineTo(110 + Math.cos(bAng) * 40, 110 + Math.sin(bAng) * 40); c.stroke();
  if (!greased && Math.abs(w.omega) > 2) for (let i = 0; i < 6; i++) { const a = Math.random() * Math.PI * 2; c.strokeStyle = `rgba(255,${150 + Math.random() * 80 | 0},60,.9)`; c.lineWidth = 2; c.beginPath(); c.moveTo(110 + Math.cos(a) * 56, 110 + Math.sin(a) * 56); c.lineTo(110 + Math.cos(a) * (66 + Math.random() * 14), 110 + Math.sin(a) * (66 + Math.random() * 14)); c.stroke(); }
  c.restore();
  const lab = $('#mag-label'), T = Math.round(25 + w.heat * 25);
  lab.textContent = (greased ? 'Greased bearing ' : 'Dry bearing ') + T + '°C'; lab.style.color = T > 60 ? '#d9463b' : '#3fa36b';
}

// ---------- discovery moments ----------
// Steps (time nearly frozen, camera zoomed, spotlight) -> task (player does it) -> discovered.
const momentCtx = () => { const J = G.jeep; return { G, J, W: world, rw: J.wheels[0], fw: J.wheels[1], setup: G.setup, gate: world.gates[G.gate] }; };
const val = (v, c, m) => typeof v === 'function' ? v(c, m) : v;
function hudDisc() { const n = (MOMENTS[G.st.id] || []).length; $('#hud-disc').textContent = `Observations ${G.found.size}/${n}`; }
function updateMoments(dtReal, dtSim) {
  if (!G || G.mode !== 'drive') return;
  const list = MOMENTS[G.st.id] || [], c = momentCtx();
  if (!G.mo) {
    if (G.locked > 0 || G.ended) return;
    for (const def of list) if (!G.found.has(def.id) && !G.tried.has(def.id) && def.when(c)) { openLens(def, c); break; }
    return;
  }
  const mo = G.mo, def = mo.def; mo.t += dtReal;
  if (mo.phase === 'task' && G.t - G.lastGas > 1.5 && Math.abs(c.J.speed) < 0.3) mo.t -= dtReal; // a child who hasn't started yet gets nudged, not timed out
  // A more urgent discovery can take over a task in progress (e.g. wheelspin while pulling away).
  if (mo.phase === 'task') for (const d of list) if (d.interrupts && d.interrupts.includes(def.id) && !G.found.has(d.id) && d.when(c)) { lensFound(c, true); G.mo = null; openLens(d, c); return; }
  if (mo.phase === 'step') return; // the child moves on with Next; a nudge appears if they wait (see nudgeWant)
  if (mo.phase === 'task') {
    const ok = def.task.done(c, mo.m, dtSim); $('#lens-bar').style.width = Math.min(100, mo.t / def.task.max * 100) + '%';
    if (ok) return lensFound(c);
    if (mo.t > def.task.max) { G.tried.add(def.id); return closeLens(); }
    return;
  }
  if (mo.phase === 'done' && mo.t > (def.reveal ? 4.5 : 3)) closeLens();
}
function lensView(cfg) {
  world.lens = { arrows: cfg.arrows || [], angle: !!cfg.angle, spot: cfg.spot || 'tyre', limitDir: cfg.limitDir, bothN: cfg.bothN, fLabel: cfg.fLabel, focus: 0 };
  setMag(cfg.mag);
}
function setMag(mode) { G.magMode = mode || null; $('#magnifier').hidden = !mode && !world.scienceView; $('#magnifier').classList.toggle('big', !!mode); }
// Observation steps are read aloud with the device's own voice (free, works offline on most phones).
let voice = null;
function speak(text) {
  try { const S = window.speechSynthesis; if (!S || !sound.on) return; S.cancel(); if (!text) return;
    if (!voice) { const vs = S.getVoices(); voice = vs.find(v => /en-IN/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang) && /female|samantha|zira|google/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)) || null; }
    const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.rate = 0.95; u.pitch = 1.1; S.speak(u); } catch (e) {}
}
function openLens(def, c) {
  G.mo = { def, phase: 'step', i: -1, t: 0, m: {} };
  def.snap && def.snap(c, G.mo.m);
  const el = $('#lens'); el.hidden = false; document.body.classList.add('lens-on', 'lens-step');
  $('#lens-ncert').textContent = 'NCERT · ' + def.ncert;
  $('#lens-dots').innerHTML = def.steps.map(() => '<i></i>').join('') + '<i class="t"></i>';
  world.setShot('lens'); G.spot = 1.6;
  tween.fromTo(el, { y: -18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' });
  tween.to('#lens-vig', { opacity: 1, duration: 0.5 });
  sound.blip(520, 0.25, 'sine', 0.12); setTimeout(() => sound.blip(780, 0.3, 'sine', 0.1), 120);
  nextStep();
}
function nextStep() {
  const mo = G.mo, def = mo.def, c = momentCtx(); mo.i++; mo.t = 0;
  if (mo.i >= def.steps.length) return lensTask(c);
  const st = def.steps[mo.i], text = val(st.text, c, mo.m);
  mo.read = Math.max(5, text.split(' ').length * 0.42 + 2.6);
  lensView(st); world.setFocus(true); G.spot = Math.max(G.spot, 1.25); // spotlight closes in again for each step
  const el = $('#lens'); el.className = 'lens step';
  $('#lens-title').textContent = val(st.title, c, mo.m); $('#lens-say').textContent = text;
  speak(text);
  const chip = st.chip ? st.chip(c, mo.m) : ''; $('#lens-chip').textContent = chip; $('#lens-chip').hidden = !chip;
  $('#lens-go').textContent = mo.i === def.steps.length - 1 ? 'Your turn ›' : 'Next ›';
  [...$('#lens-dots').children].forEach((d, k) => d.classList.toggle('on', k <= mo.i));
  tween.fromTo(['#lens-title', '#lens-say', '#lens-chip'], { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.07, ease: 'power2.out' });
  if (mo.i > 0) sound.blip(660, 0.12, 'sine', 0.08);
}
function lensTask(c) {
  const mo = G.mo, def = mo.def; mo.phase = 'task'; mo.t = 0; def.task.start && def.task.start(c, mo.m);
  lensView({ ...def.task, spot: 'jeep' }); world.setFocus(false);
  document.body.classList.remove('lens-step');
  $('#lens').className = 'lens task'; $('#lens-task').textContent = def.task.text; $('#lens-bar').style.width = '0%'; speak(def.task.text);
  [...$('#lens-dots').children].forEach(d => d.classList.add('on'));
  tween.to('#lens-vig', { opacity: 0, duration: 0.6 });
  world.setShot(def.task.arrows && def.task.arrows.length ? 'lenswide' : 'drive');
  tween.fromTo('#lens', { scale: 0.97 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
}
function lensFound(c, quiet) {
  const mo = G.mo, def = mo.def; mo.phase = 'done'; mo.t = 0;
  G.found.add(def.id); G.foundText[def.id] = def.found(c, mo.m); G.foundData[def.id] = { ...mo.m }; G.events.push({ kind: 'found', x: G.jeep.x, id: def.id });
  const f = progress.found[G.st.id] || []; if (!f.includes(def.id)) f.push(def.id); progress.found[G.st.id] = f; progress.foundText = { ...(progress.foundText || {}), [def.id]: G.foundText[def.id] }; save();
  if (quiet) { hudDisc(); return; }
  if (!def.reveal && !reduceMotion) { world.setShot('hero'); G.heroT = 1.9; } // slow-motion moment by the wheel
  if (def.reveal) { lensView({ ...def.reveal }); world.setFocus(true); world.setShot('lens'); G.spot = 1.4; tween.to('#lens-vig', { opacity: 1, duration: 0.4 }); }
  $('#lens').className = 'lens done'; $('#lens-title').textContent = 'Observed!'; $('#lens-task').textContent = G.foundText[def.id];
  speak('Observed! ' + G.foundText[def.id]); buzz([0, 30, 60, 30]);
  $('#lens-bar').style.width = '100%'; sound.right(); hudDisc();
  tween.fromTo('#lens', { scale: 1.04 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  tween.fromTo('#hud-disc', { scale: 1.3 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  sendGameEvent('discovery', { category: CATEGORY, stage: G.st.id, id: def.id });
}
function closeLens(instant) {
  speak('');
  const el = $('#lens'); world.lens = null; world.setFocus(false); document.body.classList.remove('lens-on', 'lens-step');
  if (G && G.mo) { G.mo = null; if (!G.ended && !(G.heroT > 0)) world.setShot('drive'); if (!G.ended && G.mode === 'drive') tip(STAGE_TEXT[G.st.id].tip); }
  if (G) setMag(null);
  tween.to('#lens-vig', { opacity: 0, duration: 0.3 });
  $('#tags').innerHTML = ''; tagEls = {};
  if (instant) { el.hidden = true; return; }
  tween.to(el, { opacity: 0, y: -10, duration: 0.3, onComplete: () => { el.hidden = true; } });
}
$('#lens-go').addEventListener('click', () => { if (G && G.mo && G.mo.phase === 'step') { sound.tap(); nextStep(); } });

// ---------- nudges ----------
// When the child waits, a pulsing ring and a speech bubble point at exactly what to do next,
// and the device voice reads it aloud. Nudges never fail a run; they repeat gently every few seconds.
const GAS = '#pedal-gas';
const driveNudge = c => c.rw.contact && c.rw.slipping && Math.abs(c.rw.vs || 0) > 0.8 && G.throttle > 0.3 ? { to: GAS, text: 'The wheel is spinning. Press GAS more gently.' }
  : G.throttle < 0.15 ? { to: GAS, text: 'Press GAS to keep going.' } : null;
const TASK_NUDGE = {
  push: (c, m) => m.lo === Infinity ? (G.throttle >= 0.4 ? { to: GAS, text: 'First, lift your finger off GAS.' } : null) : G.throttle < 0.75 ? { to: GAS, text: 'Now press GAS all the way down!' } : null,
  coast: () => G.throttle > 0.05 ? { to: GAS, text: 'Let go of GAS and watch the speed drop.' } : null,
  static: c => c.gate && c.gate.target === 0 ? null : G.throttle < 0.15 ? { to: GAS, text: 'GO! Press GAS gently to pull away.' } : null,
  ice: (c, m) => c.G.sand > 0 && c.G.sand >= m.n0 ? { to: '#btn-sand', text: 'Tap SAND to throw sand on the ice.' } : driveNudge(c),
  bearing: () => G.throttle < 0.15 ? { to: GAS, text: 'Press GAS and watch the bearing get hot.' } : null,
};
function nudgeWant() {
  if (!G || G.mode !== 'drive' || G.ended || G.paused || G.locked > 0 || !sLab.hidden) return null;
  const mo = G.mo, c = momentCtx();
  if (mo) {
    if (mo.phase === 'step') return mo.t > mo.read ? { key: 'next' + mo.i, to: '#lens-go', delay: 0, text: mo.i === mo.def.steps.length - 1 ? 'Ready? Tap “Your turn” and try it!' : 'Got it? Tap Next.' } : null;
    if (mo.phase !== 'task') return null;
    const n = (TASK_NUDGE[mo.def.id] || driveNudge)(c, mo.m);
    return n && { key: 'task:' + n.text, delay: 3, ...n };
  }
  const gate = world.gates[G.gate]; if (gate && gate.target === 0 && gate.x - c.J.x < 18) return null; // the STOP sign decides when to go
  if (G.slipT > 1.6) return { key: 'slip', to: '.grip', delay: 0, text: 'Wheel spinning! Ease off the gas until the needle leaves the red.' };
  if (Math.abs(c.J.speed) < 0.4 && G.throttle < 0.1) return { key: 'go', to: GAS, delay: 3, text: 'Press GAS to drive up the hill.' };
  return null;
}
const nd = { key: null, t: 0, shown: false, again: 0, w: null };
function hideNudge() { nd.key = null; nd.shown = false; $('#nudge').hidden = true; }
function updateNudge(dt) {
  const w = nudgeWant();
  if (!w) { if (nd.key) hideNudge(); return; }
  if (w.key !== nd.key) { hideNudge(); nd.key = w.key; nd.t = 0; }
  nd.t += dt; nd.w = w;
  if (!nd.shown && nd.t >= w.delay) { nd.shown = true; nd.again = nd.t + 10; showNudge(w); }
  else if (nd.shown && nd.t > nd.again) { nd.again = nd.t + 10; showNudge(w); }
  if (nd.shown) placeNudge(w);
}
function showNudge(w) {
  const el = $('#nudge'), say = $('#nudge-say'); el.hidden = false; say.textContent = w.text;
  placeNudge(w); speak(w.text); sound.blip(700, 0.12, 'sine', 0.07);
  if (!reduceMotion) tween.fromTo(say, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2.5)' });
}
function placeNudge(w) {
  const t = document.querySelector(w.to), el = $('#nudge');
  const r = t && t.getBoundingClientRect();
  if (!r || !r.width || getComputedStyle(t).visibility === 'hidden') { el.style.visibility = 'hidden'; return; }
  el.style.visibility = '';
  const ring = $('#nudge-ring'), say = $('#nudge-say'), pad = 7;
  Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  const bw = say.offsetWidth, bh = say.offsetHeight, cx = r.left + r.width / 2, below = r.top - bh - 20 < 8;
  const left = Math.max(10, Math.min(innerWidth - bw - 10, cx - bw / 2));
  say.style.left = left + 'px'; say.style.top = (below ? r.bottom + 18 : r.top - bh - 18) + 'px';
  say.style.setProperty('--tail', Math.max(16, Math.min(bw - 16, cx - left)) + 'px'); say.classList.toggle('below', below);
}

// Labels pinned to the 3D arrows, a spotlight on the focus, and the zoom bubble's leader line.
let tagEls = {};
function drawOverlay(dt) {
  const layer = $('#tags'), data = world.lens || world.scienceView ? world.tagData : {};
  for (const k in tagEls) if (!data[k]) { tagEls[k].remove(); delete tagEls[k]; }
  for (const k in data) {
    const d = data[k]; let e = tagEls[k];
    if (!e) { e = tagEls[k] = document.createElement('div'); e.className = 'ftag'; e.innerHTML = '<i></i><span></span>'; layer.appendChild(e); tween.fromTo(e, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' }); }
    if (e.dataset.t !== d.text) { e.dataset.t = d.text; e.lastChild.textContent = d.text; }
    e.firstChild.style.background = d.color; e.style.borderColor = d.color;
    const [x, y] = world.toScreen(d.x, d.y, 1.8);
    // Keep every label on screen: flip it to the other side of its arrow when there is no room.
    let side = d.side; const w = e.offsetWidth;
    if (side === 'r' && x + 8 + w > innerWidth - 6) side = 'l'; else if (side === 'l' && x - 8 - w < 6) side = 'r';
    e.style.left = x + 'px'; e.style.top = y + 'px'; e.dataset.side = side;
  }
  const vig = $('#lens-vig');
  if (world.lens && world.spotPt) {
    G.spot += (1 - G.spot) * Math.min(1, dt * 2.2);
    const P = world.spotPt, [x, y] = world.toScreen(P.x, P.y, P.z), [x2] = world.toScreen(P.x + world.spotRw, P.y, P.z), H = innerHeight;
    const r = Math.abs(x2 - x) * G.spot;
    vig.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(8,14,24,0) ${r}px, rgba(8,14,24,.6) ${r + H * 0.16}px)`;
  }
  const gt = $('#ghost-tag');
  if (G.ghostPts && world.ghost && !world.lens && !G.ended) { const [x, y] = world.toScreen(world.ghost.x, G.terrain.height(world.ghost.x) + 2.6, -1.6); gt.hidden = false; gt.textContent = G.ghostLabel; gt.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; } else gt.hidden = true;
  const line = $('#mag-line');
  if (G.magMode && world.lens) {
    const rw = G.jeep.wheels[0], pt = G.magMode === 'bearing' ? [rw.cx, rw.cy] : [rw.gx, rw.gy];
    const [x, y] = world.toScreen(pt[0], pt[1], 1.0), b = $('#magnifier').getBoundingClientRect();
    const fromRight = x > b.left + b.width / 2; line.setAttribute('x1', fromRight ? b.right - 6 : b.left + 6); line.setAttribute('y1', b.top + b.height * 0.45); line.setAttribute('x2', x); line.setAttribute('y2', y);
    line.parentNode.style.display = 'block';
  } else line.parentNode.style.display = 'none';
}

// ---------- the game loop ----------
let last = performance.now(), acc30 = 0;
// Performance: nothing renders behind the full-screen lab; menus and end cards
// redraw the 3D backdrop at 20 fps; a slow device drops to 1x pixels, then to 30 fps.
const sLab = $('#s-lab'); let accBg = 0, perfT = 0, perfN = 0, tier = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  updateNudge(dt);
  if (!sLab.hidden) return;
  if (G && G.mode === 'drive' && !G.ended && !G.paused && G.locked <= 0) {
    perfT += dt; perfN++;
    if (perfT > 2.5) { const avg = perfT / perfN; perfT = 0; perfN = 0;
      if (avg > 0.024 && tier === 0) { tier = 1; world.renderer.setPixelRatio(1); }
      else if (avg > 0.03 && tier === 1) { tier = 2; low = true; document.body.classList.add('lowfx'); } }
  }
  if (G && (G.mode === 'menu' || G.ended || G.paused)) { accBg += dt; if (accBg < 1 / 20) return; dt = Math.min(0.06, accBg); accBg = 0; }
  else if (low) { acc30 += dt; if (acc30 < 1 / 31) return; dt = acc30; acc30 = 0; }
  if (!G) return;
  if (G.paused) { world.render(); return; }
  if (G.mode === 'menu') { G.sim.update(dt, { gas: 0, brake: 1, hold: true }); world.update(dt, G.jeep, {}); world.render(); return; }
  tick(dt); world.render();
}

function tick(dt) {
  const J = G.jeep; G.t += dt;
  readKeys();
  const wantGas = G.locked > 0 || G.ended ? 0 : Math.max(input.gas, input.kGas || 0);
  const wantBrake = G.locked > 0 || G.gateHold ? 1 : G.ended ? 0.6 : Math.max(input.brake, input.kBrake || 0);
  G.throttle += (wantGas - G.throttle) * Math.min(1, dt * (wantGas > G.throttle ? 5 : 10));
  if (wantGas > 0.05 || input.brake || input.kBrake) G.lastGas = G.t;
  if (G.locked <= 0 && !G.ended && wantGas > 0.1) { G.thrSum += wantGas * dt; G.thrN += dt; } // how hard GAS was pressed, for the results table
  { const h = 134 * G.throttle, r = $('#gas-level'); r.setAttribute('y', (148 - h).toFixed(1)); r.setAttribute('height', h.toFixed(1)); }
  if (G.locked > 0) { G.locked -= dt; if (G.locked <= 0) { G.bestT = G.t; G.goT = G.t; world.setShot('drive'); callout(tr('go'), '#fff'); sound.blip(880, 0.15, 'triangle', 0.15); } }
  // Slow motion moment on the first big slide of the stage.
  if (G.heroT > 0 && (G.heroT -= dt) <= 0 && !G.ended) world.setShot(G.mo && G.mo.phase === 'done' && G.mo.def.reveal ? 'lens' : 'drive');
  const tsWant = G.mo && G.mo.phase === 'step' ? 0.04 : G.heroT > 0 ? 0.3 : 1; G.ts += (tsWant - G.ts) * Math.min(1, dt * (tsWant < G.ts ? 9 : 3)); const ts = G.ts;
  G.sim.update(dt * ts, { gas: G.throttle, brake: wantBrake, hold: G.locked > 0 || G.ended || G.gateHold });
  // STOP signs (experiments 3 and 4): stop, wait, GO.
  const gate = world.gates[G.gate];
  if (gate) {
    const dist = gate.x - J.x;
    if (dist < 18 && gate.target === 0) {
      if (!G.gateTold) { G.gateTold = true; tip('STOP sign ahead. Brake, stop, and wait until it turns to GO.'); }
      if (dist < 9 && Math.abs(J.speed) < 0.4) { G.gateWait += dt; G.gateHold = true; /* handbrake on while waiting */ if (G.gateWait > 1.3 && !(G.mo && G.mo.phase === 'step')) { gate.target = 1; G.gateHold = false; G.events.push({ kind: 'stop', x: gate.x }); world.setPaddle(gate, 'GO'); callout(tr('go'), '#3fa36b'); sound.blip(990, 0.15, 'triangle', 0.15); setTimeout(() => tip(G.st.id === 4 ? 'GO! Press GAS gently on the snow. Keep the grip meter out of the red.' : 'GO! Pull away up the gravel. Watch the grip meter.'), 600); } }
      if (J.x + 2.2 > gate.x + 2.4) { J.x = gate.x + 0.2; J.vx = Math.min(0, J.vx) * 0.2; world.shake = 0.5; sound.thud(); }
    }
    if (J.x > gate.x + 8) { G.gate++; G.gateTold = false; G.gateWait = 0; }
  }
  // Fuel cans.
  for (const c of world.cans) if (!c.taken && Math.abs(J.x - c.x) < 2.2) { c.taken = true; c.m.visible = false; J.fuel = Math.min(100, J.fuel + 45); G.pickups++; G.events.push({ kind: 'fuel', x: c.x }); sound.pickup(); for (let i = 0; i < 14; i++) world.fx.emit(c.x, c.m.position.y, 0, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 2, '#f2c230', 0.3, 0.7, 1); }
  // Landing thump.
  if (J.airTime > 0) G.airPk = J.airTime;
  const airNow = J.airTime > 0.25; if (G.wasAir && !airNow && J.wheels.some(w => w.contact)) { world.shake = 0.35; world.impact(Math.min(1, (G.airPk || 0) * 0.9)); sound.thud(); } G.wasAir = airNow;
  // Slip tracking.
  const rw = J.wheels[0], slipping = rw.contact && rw.slipping && Math.abs(rw.vs || 0) > 1.0 && G.locked <= 0 && G.throttle > 0.15;
  if (slipping && !G.wasSlip && G.locked <= 0) buzz([0, 40, 30, 40]); G.wasSlip = slipping;
  G.slipT = slipping ? G.slipT + dt : 0;
  G.slipWin.push(slipping ? 1 : 0); if (G.slipWin.length > 240) G.slipWin.shift();
  if ((G.mo && G.mo.phase === 'step') || (world.gates[G.gate] && world.gates[G.gate].target === 0 && world.gates[G.gate].x - J.x < 18)) G.bestT = G.t; // reading or waiting at a stop never counts as stuck
  updateMoments(dt, dt * ts);
  // HUD.
  const used = rw.contact && rw.Fmax > 0 ? Math.min(1.25, Math.abs(rw.F) / rw.Fmax) : 0;
  const shown = slipping ? 1.25 : used;
  if (G.locked <= 0 && !G.ended && ((G.ghT = (G.ghT || 0) + dt * ts)) > 0.2) { G.ghT = 0; G.ghostRec.push([+(G.t - G.goT).toFixed(2), +J.x.toFixed(2)]); }
  if (G.ghostPts && G.locked <= 0) world.updateGhost(G.t - G.goT, J); else if (G.ghostPts) world.updateGhost(0, J);
  if (G.locked <= 0 && !G.ended && (G.trT += dt * ts) > 0.1) { G.trace.push({ x: J.x, u: slipping ? 1.2 : used, slip: slipping, surf: rw.surf || 'dry', v: J.speed || 0, dt: G.trT }); G.trT = 0; }
  G.needle = (G.needle || 0) + (shown - (G.needle || 0)) * Math.min(1, dt * 10);
  $('#grip-needle').setAttribute('transform', `rotate(${(G.needle / 1.25 * 180 - 90).toFixed(1)} 80 82)`);
  if (((G.ariaT = (G.ariaT || 0) + dt)) > 0.5) { G.ariaT = 0; $('.grip').setAttribute('aria-valuenow', Math.round(used * 100)); }
  if (world.scienceView && ((G.visT = (G.visT || 0) + dt)) > 0.2) { G.visT = 0; const sf = rw.surf || 'dry'; $('#vis-road').textContent = `Road: ${SURF_NAMES[sf] || sf} · grip limit ${(Math.round((rw.Fmax || 0) / 10) * 10).toLocaleString('en-IN')} N`; }
  $('.grip').classList.toggle('sliding', slipping); $('#grip-label').textContent = slipping ? 'Sliding! Ease off' : `Grip used ${(used * 100).toFixed(0)}%`;
  const prog = Math.max(0, Math.min(1, (J.x - 4) / (world.finishX - 4)));
  $('#hud-prog').style.width = prog * 100 + '%'; $('#hud-jeep').style.left = prog * 100 + '%';
  $('#fuel-ring').style.strokeDashoffset = (100.5 * (1 - Math.max(0, J.fuel) / 100)).toFixed(1); $('.fuel').classList.toggle('low', J.fuel < 25);
  if (!$('#magnifier').hidden) drawMag(J, dt * ts, G.magMode === 'bearing' ? 'bearing' : 'contact');
  drawOverlay(dt);
  sound.engine(G.throttle, rw.omega, slipping, rw.surf, Math.abs(rw.vs || 0));
  world.realDt = dt; world.update(dt * ts, J, input);
  if (!G.ended) checkEnd(J);
}

function checkEnd(J) {
  if (J.x > G.best + 0.4) { G.best = J.x; G.bestT = G.t; }
  if (G.t - G.lastGas > 4) G.bestT = Math.max(G.bestT, G.t - 4); // not pressing anything: nudge them (see nudgeWant), don't call it stuck
  const slipShare = G.slipWin.reduce((a, b) => a + b, 0) / Math.max(1, G.slipWin.length);
  if (J.x >= world.finishX) return endRun(true);
  if (J.flipped) return endRun(false, 'flip');
  if (J.fuel <= 0 && Math.abs(J.speed) < 0.3) return endRun(false, 'fuel');
  const waiting = world.gates[G.gate] && world.gates[G.gate].target === 0 && world.gates[G.gate].x - J.x < 18;
  if (!waiting && !(G.mo && G.mo.phase === 'step') && G.locked <= 0 && G.t - G.bestT > 7) return endRun(false, slipShare > 0.35 ? 'stuck_slip' : 'stuck_power');
}

function setupLabel(id, s) { return id === 2 ? (s.tyre === 'smooth' ? 'smooth tyres' : 'treaded tyres') : id === 4 ? (s.load ? 'with sandbags' : 'no sandbags') : id === 5 ? `${s.tyre === 'chain' ? 'chains' : 'no chains'}, ${s.greased ? 'greased' : 'dry'} bearings` : id === 3 ? 'same jeep' : 'same jeep'; }
function endRun(win, why) {
  closeLens(true);
  if (G.ghostRec.length > 4 && G.mode === 'drive') { progress.ghost = progress.ghost || {}; progress.ghost[G.st.id] = { setup: G.setup, pts: G.ghostRec.slice(0, 1500) }; save(); }
  G.ended = true; G.win = win; G.why = why; sound.stopLoops();
  const J = G.jeep;
  G.report = { slipTime: J.stats.slipTime, fuel: Math.max(0, J.fuel), pct: Math.round(Math.max(0, Math.min(1, (J.x - 4) / (world.finishX - 4))) * 100) };
  G.data = runData();
  if (G.st.id > 1) { // one row per drive in the results table (kept between sessions, last 6)
    const T = STAGE_TEXT[G.st.id], list = (progress.trials = progress.trials || {})[G.st.id] = progress.trials[G.st.id] || [];
    list.push({ v: T.val ? T.val(G.setup) : G.data.gasLabel, slip: +J.stats.slipTime.toFixed(1), pct: G.report.pct, win: !!win, why: why || '', fuel: Math.round(G.report.fuel) });
    if (list.length > 6) list.shift(); save();
  }
  if (win) {
    world.setShot('finish'); sound.fanfare(); callout('FINISHED!', '#fff');
    const cols = ['#2f6fd0', '#f4f4f0', '#d63a32', '#2f9a4a', '#f2c230'];
    for (let i = 0; i < 90; i++) world.fx.emit(J.x + (Math.random() - 0.5) * 6, J.y + 4, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 4, cols[i % 5], 0.35, 2.2, 1);
  } else { world.setShot('fail'); sound.wrong(); callout(why === 'fuel' ? 'OUT OF FUEL' : why === 'flip' ? 'TOPPLED!' : 'STUCK!', '#ffd2cc'); }
  sendGameEvent('stageAttempt', { category: CATEGORY, stage: G.st.id, win, reason: why || 'finish', setup: G.setup, slipTime: Math.round(J.stats.slipTime), progress: G.report.pct });
  setTimeout(() => { $('#hud').hidden = true; openTrip(); }, win ? 2600 : 1900);
}

// ---------- explain, quiz, result ----------
function personalLine() {
  const id = G.st.id, r = G.report, s = G.setup, slip = Math.round(r.slipTime);
  if (!G.win) {
    if (G.why === 'stuck_slip') {
      if (id === 2 && s.tyre === 'smooth') return `Your smooth tyres slid for ${slip} s on the wet climb and stalled at ${r.pct}%. Smooth tyre + wet road = very little friction.`;
      if (id === 4 && !s.load) return `Your rear tyres slid for ${slip} s on the snow and stalled at ${r.pct}%. They were not pressed hard enough onto the snow.`;
      if (id === 5 && s.tyre !== 'chain') return `Without chains your tyres slid for ${slip} s on the snow and stalled at ${r.pct}%.`;
      if (id === 3) return `The rear wheel spun for ${slip} s on the gravel and stalled at ${r.pct}%. Spinning means sliding friction, which is weaker than static friction.`;
      return FAIL_TEXT.stuck_slip;
    }
    return `${FAIL_TEXT[G.why]} You reached ${r.pct}% of the road.`;
  }
  if (id === 2) return `Your ${s.tyre === 'tread' ? 'treaded' : 'smooth'} tyres made it up both wet climbs. Slip time: ${slip} s.`;
  if (id === 3) return `You kept the tyres gripping on the gravel. They only slid for ${slip} s.`;
  if (id === 4) return `With ${s.load ? 'sandbags pressing the rear tyres down' : 'a light jeep'}, you climbed the snow. Slip time: ${slip} s.`;
  if (id === 5) return `Finished with ${Math.round(r.fuel)}% fuel left${s.greased ? ', thanks to greased bearings' : '. Greased bearings would have saved more'}.`;
  return `You reached the finish, with friction pushing you forward the whole way.`;
}
// Numbers from this drive that the prediction check, the results table and the explanation use.
const fmtN = v => (Math.round(Math.abs(v) / 10) * 10).toLocaleString('en-IN') + ' N';
function runData() {
  const avg = G.thrN > 0.5 ? G.thrSum / G.thrN : 0, oil = G.foundData.oil;
  const slipOn = surf => G.trace.filter(p => p.slip && (surf === 'oil' ? p.surf === 'oil' : p.surf !== 'oil')).reduce((a, p) => a + p.dt, 0);
  return { gasAvg: avg, gas: avg < 0.7 ? 'gently' : 'hard', gasLabel: `${avg < 0.7 ? 'Gently' : 'Hard'} (about ${Math.round(avg * 100)}%)`,
    oilPct: oil ? Math.round(oil.oil / Math.max(1, oil.dry) * 100) : null, dry: oil && oil.dry, oil: oil && oil.oil, slipDry: slipOn('dry'), slipOil: slipOn('oil') };
}
// Results table rows. Experiment 1 compares two surfaces within one drive; 2 to 5 compare drives.
function tableRows() {
  const id = G.st.id, T = STAGE_TEXT[id], d = G.data;
  if (id === 1) return { head: ['Surface', 'Grip limit', 'Wheels slid for'], rows: [
    ['Dry tarmac', d.dry ? fmtN(d.dry) : 'not measured', d.slipDry.toFixed(1) + ' s'],
    ['Oil patch', d.oil ? fmtN(d.oil) : 'not reached', G.found.has('oil') ? d.slipOil.toFixed(1) + ' s' : '–']], now: -1 };
  const list = (progress.trials || {})[id] || [];
  const head = ['Drive', T.col, 'Tyres slid for', 'Result'].concat(id === 5 ? ['Fuel left'] : []);
  const rows = list.map((t, i) => [String(i + 1), t.v, t.slip + ' s', t.win ? 'Finished' : `${STOP_WORD[t.why] || 'Stuck'} at ${t.pct}%`].concat(id === 5 ? [t.win ? t.fuel + '%' : '–'] : []));
  return { head, rows, now: rows.length - 1 };
}
const STOP_WORD = { fuel: 'Out of fuel', flip: 'Toppled' };
// What the latest drive of each setting showed, in one line: the evidence for "Explain your result".
function evidence() {
  const id = G.st.id, d = G.data;
  if (id === 1) return d.oil ? `Dry tarmac: grip limit ${fmtN(d.dry)}. Oil patch: ${fmtN(d.oil)}. On oil the wheels slid for ${d.slipOil.toFixed(1)} s.` : 'You did not reach the oil patch on this drive.';
  const last = {}; for (const t of (progress.trials || {})[id] || []) last[t.v] = t;
  return Object.values(last).map(t => `${t.v}: slid ${t.slip} s, ${t.win ? 'finished' : `${(STOP_WORD[t.why] || 'stuck').toLowerCase()} at ${t.pct}%`}`).join('. ') + '.';
}
const distinctSettings = () => G.st.id === 1 ? (G.found.has('oil') ? 2 : 1) : new Set(((progress.trials || {})[G.st.id] || []).map(t => t.v)).size;
function fairLine() {
  const id = G.st.id, list = (progress.trials || {})[id] || [];
  if (id === 1) return 'Fair test: same jeep, same tyres, same load. Only the road surface changed.';
  const n = distinctSettings(), what = { 2: 'tyres', 3: 'way of pressing GAS', 4: 'load', 5: 'setup' }[id];
  if (id === 5 && list.length > 1) {
    const [a, b] = list.slice(-2).map(t => t.v.split(' · '));
    if (a[0] !== b[0] && a[1] !== b[1]) return 'Careful: between your last two drives you changed both the chains and the grease, so you cannot tell which one made the difference. Change only one at a time.';
  }
  return n > 1 ? `Fair test: you compared ${n} settings and kept everything else the same.` : `Only one setting tested so far. Drive again with the other ${what} to compare.`;
}
function openTrip() {
  const T = STAGE_TEXT[G.st.id];
  $('#tr-kicker').textContent = `${T.km} · ${T.place} · Your results`;
  $('#tr-title').textContent = personalLine();
  // Prediction (with the child's reason) next to what happened.
  const opt = T.predict.multi ? (G.choice.length ? T.predict.options.filter(o => G.choice.includes(o.id)).map(o => o.text).join(' + ') : 'Fit nothing') : (T.predict.options.find(o => o.id === G.choice) || {}).text;
  const ck = T.check(G, G.data); G.verdict = ck.verdict;
  const pc = $('#tr-check'); pc.className = 'pcheck ' + ck.verdict; pc.innerHTML = '';
  const add = (tag, cls, label, text) => { const e = document.createElement(tag); e.className = cls; if (label) { const b = document.createElement('b'); b.textContent = label; e.appendChild(b); } e.append(text); pc.appendChild(e); return e; };
  add('p', 'pc-row', 'You predicted', opt || '');
  if (G.reason != null) add('p', 'pc-row', 'Because', T.predict.reasons[G.reason]);
  add('p', 'pc-row', 'What happened', ck.result);
  add('p', 'pc-verdict', '', VERDICT[ck.verdict] + (ck.verdict !== 'yes' && ck.note ? ' ' + ck.note : ''));
  const tb = tableRows(), tbl = $('#tr-table');
  tbl.innerHTML = `<thead><tr>${tb.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${tb.rows.map((r, i) => `<tr class="${i === tb.now ? 'now' : ''}">${r.map((c, k) => `<td>${c}${k === 0 && i === tb.now ? ' <em>this drive</em>' : ''}</td>`).join('')}</tr>`).join('')}</tbody>`;
  $('#tr-fair').textContent = fairLine();
  $('#btn-tr-retry').textContent = G.win ? 'Drive again' : 'Try a different setup';
  show('s-trip');
  drawTripReport($('#tr-root'), { trace: G.trace, events: G.events, terrain: G.terrain, finishX: world.finishX, stageId: G.st.id, plate: ASSETS.bg && ASSETS.bg[G.st.id] && ASSETS.bg[G.st.id].far, atlas: ASSETS.atlas, atlasJson: ASSETS.atlasJson, win: G.win, why: G.why });
}
$('#btn-tr-next').addEventListener('click', () => { sound.tap(); openExplain(); });
$('#btn-tr-retry').addEventListener('click', () => { sound.tap(); openBrief(G.st.id); });
function openExplain() {
  const T = STAGE_TEXT[G.st.id];
  $('#ex-kicker').textContent = `${T.km} · ${G.win ? 'Finished' : 'Not yet'}`;
  $('#ex-title').textContent = BIG_Q[G.st.id].q;
  $('#ex-lesson').hidden = false; $('#ex-summary').hidden = true;
  $('#ex-answer').textContent = G.win ? BIG_Q[G.st.id].a : 'Not answered yet. Try another setup and drive again.'; $('#ex-answer').classList.toggle('open', !!G.win);
  $('#ex-personal').textContent = personalLine();
  // What the player discovered on the road, in their own numbers; missed ones show how to find them.
  const ol = $('#ex-lines'); ol.innerHTML = '';
  for (const d of MOMENTS[G.st.id] || []) {
    const got = G.found.has(d.id), li = document.createElement('li'); li.className = got ? 'got' : '';
    const b = document.createElement('b'), sm = document.createElement('small'), sp = document.createElement('span');
    b.textContent = d.title; sm.textContent = 'NCERT · ' + d.ncert; sp.textContent = got ? G.foundText[d.id] : 'Not observed yet. ' + d.hint;
    li.append(b, sm, sp); ol.appendChild(li);
  }
  $('#btn-quiz').hidden = !G.win; $('#btn-retry').textContent = G.win ? tr('replay') : tr('retry');
  $('#btn-retry').className = G.win ? 'btn ghost' : 'btn primary';
  show('s-explain');
  lesson.start(G.st.concept); // the idea, one animated step at a time; then the summary
}
// The stage's science as short animated scenes, read aloud; it ends on the summary (answer, your drive, discoveries).
const lesson = createLessonPlayer({ svg: $('#ex-svg'), say: $('#ex-say'), dots: $('#ex-dots'), back: $('#ex-back'), next: $('#ex-next'), speak: t => speak(t), onEnd: showSummary });
function showSummary() {
  lesson.stop(); speak('');
  $('#ex-lesson').hidden = true; $('#ex-summary').hidden = false;
  tween.fromTo(['#ex-answer', '#ex-personal'], { y: 10, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.15, duration: 0.4 });
  tween.fromTo('#ex-lines li', { opacity: 0, x: 12 }, { opacity: 1, x: 0, stagger: 0.3, duration: 0.4, delay: 0.3 });
}
$('#ex-again').addEventListener('click', () => { sound.tap(); $('#ex-summary').hidden = true; $('#ex-lesson').hidden = false; lesson.start(G.st.concept); });
$('#btn-retry').addEventListener('click', () => { sound.tap(); lesson.stop(); openBrief(G.st.id); });
// After the lesson: "Explain your result" (claim, evidence from the child's own table, reasoning),
// then two questions (one from the drive, one from real life).
let qi = 0, qRight = 0, cer = null;
$('#btn-quiz').addEventListener('click', () => { sound.tap(); qi = 0; qRight = 0; cer = { step: 'claim', claim: null, reason: null }; openCer(); });
const shuffled = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function openCer() {
  const C = STAGE_TEXT[G.st.id].cer, claim = cer.step === 'claim', opts = claim ? C.claim : C.reason;
  $('#qz-kicker').textContent = `Explain your result · Step ${claim ? 1 : 2} of 2`;
  $('#qz-q').textContent = claim ? 'Claim: what did you find out?' : 'Reasoning: why did it happen?';
  $('#qz-why').innerHTML = ''; $('#btn-qz-next').hidden = true;
  const lead = $('#qz-lead'); lead.hidden = false; lead.innerHTML = `<b>${claim ? 'Your evidence' : 'You found'}</b>`; lead.append(claim ? evidence() : C.claim[0] + '.');
  const box = $('#qz-answers'); box.innerHTML = '';
  shuffled(opts.length).forEach(i => { const b = document.createElement('button'); b.className = 'answer'; b.dataset.i = i; b.textContent = opts[i]; b.addEventListener('click', () => cerAnswer(i, b)); box.appendChild(b); });
  show('s-quiz'); tween.from('#qz-answers .answer', { y: 8, opacity: 0, stagger: 0.06, duration: 0.25 });
}
function cerAnswer(i, b) {
  const C = STAGE_TEXT[G.st.id].cer, all = [...document.querySelectorAll('#qz-answers .answer')];
  all.forEach(x => x.disabled = true); all.find(x => x.dataset.i === '0').classList.add('right');
  cer[cer.step] = i;
  if (i === 0) { sound.right(); tween.fromTo(b, { scale: 0.97 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' }); }
  else { b.classList.add('wrong'); sound.wrong(); tween.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }); }
  const why = $('#qz-why'), add = (cls, t) => { const p = document.createElement('p'); p.className = cls; p.textContent = t; why.appendChild(p); return p; };
  if (cer.step === 'claim') {
    if (i !== 0) add('qz-miss', 'Look at your evidence again. A claim must match the data.');
    if (distinctSettings() < 2) add('qz-right', G.st.id === 1 ? 'To back up this claim, drive over the oil patch next time.' : 'Tip: you tested only one setting. Test the other one too, so your evidence can back up this claim.');
  } else {
    if (i !== 0) add('qz-miss', 'That does not explain the result with the science of friction.');
    const box = add('qz-sentence', ''); box.innerHTML = '<b>Your explanation</b>';
    box.append(`I found that ${C.claim[0].charAt(0).toLowerCase() + C.claim[0].slice(1)}. My evidence: ${evidence()} This happens because ${C.reason[0].charAt(0).toLowerCase() + C.reason[0].slice(1)}.`);
  }
  $('#btn-qz-next').hidden = false;
}
function openQuiz() {
  const Q = STAGE_TEXT[G.st.id].quiz[qi];
  $('#qz-kicker').textContent = (Q.real ? 'Real life · ' : 'From your drive · ') + `Question ${qi + 1} of 2`; $('#qz-q').textContent = Q.q; $('#qz-why').textContent = ''; $('#btn-qz-next').hidden = true; $('#qz-lead').hidden = true;
  const box = $('#qz-answers'); box.innerHTML = '';
  Q.options.forEach((o, i) => { const b = document.createElement('button'); b.className = 'answer'; b.textContent = o; b.addEventListener('click', () => answer(i, b)); box.appendChild(b); });
  show('s-quiz'); tween.from('#qz-answers .answer', { y: 8, opacity: 0, stagger: 0.06, duration: 0.25 });
}
function answer(i, b) {
  const Q = STAGE_TEXT[G.st.id].quiz[qi], all = [...document.querySelectorAll('#qz-answers .answer')];
  all.forEach(x => x.disabled = true); all[Q.answer].classList.add('right');
  if (i === Q.answer) { qRight++; sound.right(); tween.fromTo(b, { scale: 0.97 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' }); }
  else { b.classList.add('wrong'); sound.wrong(); tween.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }); }
  const ev = Q.ev ? Q.ev(G) : '';
  $('#qz-why').innerHTML = ''; const add = (cls, t) => { if (!t) return; const p = document.createElement('p'); p.className = cls; p.textContent = t; $('#qz-why').appendChild(p); };
  if (i !== Q.answer) add('qz-miss', Q.fb && Q.fb[i]); add('qz-right', Q.why); add('qz-ev', ev);
  $('#btn-qz-next').hidden = false;
}
$('#btn-qz-next').addEventListener('click', () => {
  sound.tap();
  if (cer && cer.step === 'claim') { cer.step = 'reason'; return openCer(); }
  if (cer && cer.step === 'reason') { cer.step = 'done'; return openQuiz(); }
  qi++; if (qi < 2) openQuiz(); else openResult();
});
// Stars reward the science (finishing the test, explaining it, the questions), never a lucky guess:
// the prediction is checked against the result but not scored.
function openResult() {
  const id = G.st.id, cerOk = cer && cer.claim === 0 && cer.reason === 0, got = [true, cerOk, qRight === 2], n = got.filter(Boolean).length;
  progress.stars[id] = Math.max(progress.stars[id] || 0, n); progress.unlocked = Math.max(progress.unlocked, Math.min(5, id + 1)); save();
  $('#rs-kicker').textContent = `${STAGE_TEXT[id].km} · ${STAGE_TEXT[id].place}`;
  $('#rs-title').textContent = n === 3 ? 'Experiment complete: all 3 stars' : n === 2 ? 'Experiment complete: 2 stars' : 'Experiment complete';
  const st = $('#rs-stars'); st.innerHTML = '';
  for (let k = 0; k < 3; k++) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-12 -12 24 24'); s.innerHTML = `<path d="${starPath(0, 0, 11)}" fill="${k < n ? '#f2a33a' : '#d6ccba'}" stroke="#1e2a3a" stroke-width="1"/>`; st.appendChild(s); }
  const why = $('#rs-why'); why.innerHTML = '';
  [['Finished the test road', got[0]], [cerOk ? 'Explained your result with a claim, evidence and a reason' : 'Explain your result: claim and reason', got[1]], [`Questions: ${qRight} of 2 correct`, got[2]]].forEach(([t, ok]) => { const li = document.createElement('li'); li.className = ok ? 'got' : ''; li.innerHTML = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${starPath(0, 0, 11)}"/></svg>${t}`; why.appendChild(li); });
  // Not scored, but shown: the prediction check, the fair-test comparison and the observations.
  const nSet = distinctSettings(), nObs = (MOMENTS[id] || []).length;
  [[`Prediction checked against your result (not scored): ${G.verdict === 'yes' ? 'supported' : G.verdict === 'no' ? 'not supported' : 'not clear yet'}`, true],
   [id === 1 ? (nSet > 1 ? 'Compared dry tarmac with oil' : 'Oil patch not reached yet') : nSet > 1 ? `Fair test: compared ${nSet} settings` : 'Fair test: test the other setting to compare', nSet > 1],
   [`Observations: ${G.found.size} of ${nObs}`, G.found.size === nObs]].forEach(([t, ok]) => { const li = document.createElement('li'); li.className = 'info' + (ok ? ' ok' : ''); li.innerHTML = '<i aria-hidden="true"></i>'; li.append(t); why.appendChild(li); });
  const nl = LABS.find(l => l.after === id && !(progress.found.lab || []).includes(l.id));
  $('#btn-rs-lab').hidden = !nl; if (nl) { $('#btn-rs-lab').textContent = `Lab: ${nl.title} ›`; $('#btn-rs-lab').dataset.id = nl.id; }
  show('s-result');
  tween.from('#rs-stars svg', { scale: 0, rotation: -90, stagger: 0.18, duration: 0.5, ease: 'back.out(2.5)', delay: 0.2 });
  sendGameEvent('stageCompleted', { category: CATEGORY, stage: id, stars: n, predicted: G.predicted, predictionReason: G.reason, predictionVerdict: G.verdict, explained: cerOk, quizCorrect: qRight, settingsCompared: nSet, setup: G.setup });
  if (id === 5) sendGameEvent('explorationActivityCompleted', { category: CATEGORY, timeSpent: Math.round((Date.now() - t0) / 1000) });
}
$('#btn-rs-retry').addEventListener('click', () => { sound.tap(); openBrief(G.st.id); });
$('#btn-rs-lab').addEventListener('click', e => { sound.tap(); $('#hud').hidden = true; openLab(e.currentTarget.dataset.id); });
$('#btn-rs-next').addEventListener('click', () => {
  sound.tap();
  if (G.st.id === 5) { const [f, t] = foundAll(); renderNotebook($('#summit-nb'), f, t, allMoments()); show('s-summit'); }
  else toMap();
});
$('#btn-summit-map').addEventListener('click', () => { sound.tap(); toMap(); });

// ---------- boot ----------
function atlasIcon(el, name, box) { const A = ASSETS.atlasJson, f = A.frames[name]; if (!f || !el) return; const s = box / Math.max(f.w, f.h); el.style.cssText = `width:${box}px;height:${box}px;background-image:url(${ASSETS.atlas});background-size:${A.w * s}px ${A.h * s}px;background-position:${-f.x * s + (box - f.w * s) / 2}px ${-f.y * s + (box - f.h * s) / 2}px;background-repeat:no-repeat`; }
atlasIcon($('#fuel-ico'), 'fuel', 26); atlasIcon($('#sand-ico'), 'sandsack', 44);
applyLang();
newRun(1, { tyre: 'tread', load: 0, greased: true }, 'menu');
show('s-title');
requestAnimationFrame(frame);
window.__game = { get G() { return G; }, world, startStage, openBrief, toMap, openLab, get progress() { return progress; } };
