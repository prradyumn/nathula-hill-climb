// Tiny tween engine, written for this game so it needs no outside library.
// It covers the parts of the usual tween API the game uses:
//   tween.to / from / fromTo / set / killTweensOf / timeline
//   vars: duration, delay, ease, stagger, repeat, yoyo, repeatDelay, startAt,
//         onUpdate, onComplete, svgOrigin, transformOrigin, attr: {...}
//   element props: x, y, rotation, scale, scaleX, scaleY, opacity, any CSS property
//   values: numbers, '+=n' / '-=n', colours ('#rgb', '#rrggbb', 'rgb()')
//   timeline positions: number, '<', '>', '+=n', '-=n', '<+=n', '>-n'
// Element transforms use the CSS `translate` / `rotate` / `scale` properties,
// so they stack on top of any `transform` already set in the stylesheet
// (for example translateX(-50%) centring) instead of replacing it.

// ---------- easing ----------
const bounceOut = p => {
  const n = 7.5625, d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
  return n * (p -= 2.625 / d) * p + 0.984375;
};
const easeCache = new Map();
function parseEase(e) {
  if (typeof e === 'function') return e;
  if (e == null) e = 'power1.out';
  if (easeCache.has(e)) return easeCache.get(e);
  let fn;
  const steps = /^steps\((\d+)\)$/.exec(e);
  if (e === 'none' || e === 'linear') fn = p => p;
  else if (steps) { const n = +steps[1]; fn = p => (p >= 1 ? 1 : Math.floor(p * n) / n); }
  else {
    const m = /^(\w+?)(\d?)(?:\.(in|out|inOut))?(?:\(([^)]*)\))?$/.exec(e) || [];
    const name = m[1] + (m[2] || ''), type = m[3] || 'out', a = m[4] ? m[4].split(',').map(Number) : [];
    let fin; // the "in" version; out / inOut are derived from it
    if (/^power\d$/.test(name)) { const k = +name.slice(5) + 1; fin = p => Math.pow(p, k); }
    else if (name === 'sine') fin = p => 1 - Math.cos(p * Math.PI / 2);
    else if (name === 'expo') fin = p => (p === 0 ? 0 : Math.pow(2, 10 * (p - 1)));
    else if (name === 'circ') fin = p => 1 - Math.sqrt(1 - p * p);
    else if (name === 'back') { const s = isNaN(a[0]) ? 1.70158 : a[0]; fin = p => p * p * ((s + 1) * p - s); }
    else if (name === 'bounce') fin = p => 1 - bounceOut(1 - p);
    else if (name === 'elastic') {
      const amp = Math.max(1, isNaN(a[0]) ? 1 : a[0]), per = isNaN(a[1]) ? 0.3 : a[1], tau = Math.PI * 2;
      const shift = per / tau * Math.asin(1 / amp);
      fin = p => 1 - (amp * Math.pow(2, -10 * (1 - p)) * Math.sin(((1 - p) - shift) * tau / per) + 1);
    } else fin = p => p * p;
    fn = type === 'in' ? fin : type === 'out' ? p => 1 - fin(1 - p) : p => (p < 0.5 ? fin(p * 2) / 2 : 1 - fin((1 - p) * 2) / 2);
  }
  easeCache.set(e, fn);
  return fn;
}

// ---------- values ----------
function parseColor(s) {
  if (typeof s !== 'string') return null;
  s = s.trim();
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (m) { let h = m[1]; if (h.length === 3) h = h.replace(/./g, c => c + c); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  m = /^rgba?\(([^)]+)\)$/.exec(s);
  if (m) { const p = m[1].split(/[ ,/]+/).map(parseFloat); return [p[0], p[1], p[2]]; }
  return null;
}
const lerp = (a, b, k) => a + (b - a) * k;
function mix(a, b, k) {
  if (Array.isArray(a)) return `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
  return lerp(a, b, k);
}
// Turn a raw value into a number or colour array; relative values use `from`.
function toValue(v, from) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const rel = /^([+-])=\s*(-?[\d.]+)/.exec(v);
    if (rel) return (typeof from === 'number' ? from : 0) + (rel[1] === '-' ? -1 : 1) * parseFloat(rel[2]);
    const c = parseColor(v); if (c) return c;
    const n = parseFloat(v); return isNaN(n) ? 0 : n;
  }
  return 0;
}

// ---------- targets & properties ----------
const CONFIG = new Set(['duration', 'delay', 'ease', 'stagger', 'repeat', 'yoyo', 'repeatDelay', 'onComplete', 'onUpdate', 'startAt', 'svgOrigin', 'transformOrigin', 'immediateRender', 'overwrite']);
const TRANSFORM = new Set(['x', 'y', 'rotation', 'scale', 'scaleX', 'scaleY']);
const xf = new WeakMap(); // element -> its transform state

function toArray(t) {
  if (t == null) return [];
  if (typeof t === 'string') return [...document.querySelectorAll(t)];
  if (Array.isArray(t)) return t.flatMap(toArray);
  if (typeof NodeList !== 'undefined' && (t instanceof NodeList || t instanceof HTMLCollection)) return [...t];
  return [t];
}
const isEl = t => typeof Element !== 'undefined' && t instanceof Element;
const isSvgChild = el => typeof SVGElement !== 'undefined' && el instanceof SVGElement && !!el.ownerSVGElement;
const kebab = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());

function xstate(el) { let s = xf.get(el); if (!s) { s = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 }; xf.set(el, s); } return s; }
function applyTransform(el) {
  const s = xstate(el);
  el.style.translate = `${s.x}px ${s.y}px`;
  el.style.rotate = `${s.rotation}deg`;
  el.style.scale = `${s.scaleX} ${s.scaleY}`;
}
function setOrigin(el, vars) {
  if (!isEl(el)) return;
  if (vars.svgOrigin) { const [a, b] = String(vars.svgOrigin).split(/[ ,]+/).map(parseFloat); el.style.transformBox = 'view-box'; el.style.transformOrigin = `${a}px ${b}px`; }
  else if (vars.transformOrigin) { if (isSvgChild(el)) el.style.transformBox = 'fill-box'; el.style.transformOrigin = vars.transformOrigin; }
}

// An accessor reads / writes one property on one target.
function accessor(t, key, attr) {
  if (attr) return { get: () => toValue(t.getAttribute(key) || '0'), set: v => t.setAttribute(key, v) };
  if (isEl(t)) {
    if (TRANSFORM.has(key)) {
      const s = xstate(t);
      if (key === 'scale') return { get: () => s.scaleX, set: v => { s.scaleX = s.scaleY = v; }, xf: true };
      return { get: () => s[key], set: v => { s[key] = v; }, xf: true };
    }
    const css = kebab(key);
    return {
      get: () => { const inline = t.style.getPropertyValue(css); return toValue(inline !== '' ? inline : getComputedStyle(t).getPropertyValue(css) || (css === 'opacity' ? '1' : '0')); },
      set: v => t.style.setProperty(css, typeof v === 'number' && css !== 'opacity' ? v + 'px' : String(v)),
    };
  }
  if (typeof CSSStyleDeclaration !== 'undefined' && t instanceof CSSStyleDeclaration) {
    return { get: () => toValue(t[key] || '0'), set: v => { t[key] = typeof v === 'number' ? v + 'px' : v; } };
  }
  return { get: () => toValue(t[key]), set: v => { t[key] = v; } };
}

function forEachProp(vars, fn) {
  for (const k in vars) {
    if (CONFIG.has(k)) continue;
    if (k === 'attr') { for (const a in vars.attr) fn(a, vars.attr[a], true); continue; }
    fn(k, vars[k], false);
  }
}
function setNow(t, vars) {
  let xfDirty = false;
  forEachProp(vars, (k, v, attr) => { const a = accessor(t, k, attr); const val = toValue(v, a.get()); a.set(Array.isArray(val) ? mix(val, val, 0) : val); if (a.xf) xfDirty = true; });
  if (xfDirty) applyTransform(t);
}

// ---------- tweens ----------
class Tween {
  constructor(targets, vars, fromVars, kind) {
    this.targets = toArray(targets); this.vars = vars; this.fromVars = fromVars; this.kind = kind;
    this.dur = kind === 'set' ? 0 : (vars.duration == null ? 0.5 : vars.duration);
    this.delay = vars.delay || 0; this.stagger = vars.stagger || 0;
    this.repeat = vars.repeat || 0; this.yoyo = !!vars.yoyo; this.repeatDelay = vars.repeatDelay || 0;
    this.ease = parseEase(vars.ease);
    const n = Math.max(1, this.targets.length);
    this.totalDuration = this.delay + this.stagger * (n - 1) + (this.repeat < 0 ? Infinity : this.dur * (this.repeat + 1) + this.repeatDelay * this.repeat);
    this.inited = false; this.done = false;
    if (vars.startAt) for (const t of this.targets) setNow(t, vars.startAt);
    if (kind === 'from' || kind === 'fromTo') { this.init(); this.applyAll(0); }
  }
  init() {
    if (this.inited) return; this.inited = true;

    this.tracks = this.targets.map(t => {
      setOrigin(t, this.vars);
      const list = []; let hasXf = false;
      forEachProp(this.vars, (k, v, attr) => {
        const a = accessor(t, k, attr), cur = a.get();
        let start, end;
        if (this.kind === 'from') { start = toValue(v, cur); end = cur; }
        else if (this.kind === 'fromTo') { const fv = attr ? (this.fromVars.attr || {})[k] : this.fromVars[k]; start = fv == null ? cur : toValue(fv, cur); end = toValue(v, start); }
        else { start = cur; end = toValue(v, cur); }
        if (Array.isArray(start) !== Array.isArray(end)) start = end; // colour vs number mismatch: jump
        list.push({ a, start, end }); if (a.xf) hasXf = true;
      });
      // from-only keys in a fromTo (rare) are set once.
      if (this.kind === 'fromTo') forEachProp(this.fromVars, (k, v, attr) => { const has = attr ? this.vars.attr && k in this.vars.attr : k in this.vars; if (!has) { const a = accessor(t, k, attr); a.set(toValue(v, a.get())); if (a.xf) hasXf = true; } });
      return { t, list, hasXf };
    });
  }
  applyTarget(i, k) {
    const tr = this.tracks[i]; if (!tr) return;
    for (const p of tr.list) p.a.set(mix(p.start, p.end, k));
    if (tr.hasXf) applyTransform(tr.t);
  }
  applyAll(k) { for (let i = 0; i < this.tracks.length; i++) this.applyTarget(i, k); }
  reset() { if (this.inited) this.applyAll(0); this.done = false; }
  // t: seconds since this tween's start (including its delay).
  render(t) {
    if (t < this.delay && !(this.kind === 'from' || this.kind === 'fromTo')) return;
    this.init();
    for (let i = 0; i < this.tracks.length; i++) {
      const lt = t - this.delay - i * this.stagger;
      if (lt < 0) { if (this.kind !== 'to') this.applyTarget(i, 0); continue; }
      let p;
      if (this.dur <= 0) p = 1;
      else {
        const cycle = this.dur + this.repeatDelay; let it = Math.floor(lt / cycle), local;
        if (this.repeat >= 0 && it > this.repeat) { it = this.repeat; local = this.dur; } else local = Math.min(this.dur, lt - it * cycle);
        p = local / this.dur; if (this.yoyo && it % 2) p = 1 - p;
      }
      this.applyTarget(i, this.ease(p));
    }
    if (this.vars.onUpdate) this.vars.onUpdate();
    if (t >= this.totalDuration && !this.done) { this.done = true; if (this.vars.onComplete) this.vars.onComplete(); }
  }
  kill() { remove(this); }
}

class Call {
  constructor(fn, params) { this.fn = fn; this.params = params || []; this.totalDuration = 0; this.done = false; }
  render() { if (!this.done) { this.done = true; this.fn(...this.params); } }
  reset() { this.done = false; }
}

class Timeline {
  constructor(vars = {}) {
    this.vars = vars; this.children = []; this.duration = 0; this.last = { start: 0, end: 0 };
    this.repeat = vars.repeat || 0; this.repeatDelay = vars.repeatDelay || 0; this.iter = 0; this.done = false;
  }
  get totalDuration() { return this.repeat < 0 ? Infinity : this.duration * (this.repeat + 1) + this.repeatDelay * this.repeat; }
  pos(p) {
    if (p == null) return this.duration;
    if (typeof p === 'number') return p;
    const m = /^([<>])?(?:([+-])=\s*([\d.]+))?$/.exec(String(p).trim());
    if (!m) return this.duration;
    const base = m[1] === '<' ? this.last.start : m[1] === '>' ? this.last.end : this.duration;
    return Math.max(0, base + (m[2] ? (m[2] === '-' ? -1 : 1) * parseFloat(m[3]) : 0));
  }
  add(anim, p) {
    const start = this.pos(p); this.children.push({ anim, start });
    this.last = { start, end: start + anim.totalDuration };
    this.duration = Math.max(this.duration, this.last.end);
    return this;
  }
  to(t, v, p) { return this.add(new Tween(t, v, null, 'to'), p); }
  from(t, v, p) { return this.add(new Tween(t, v, null, 'from'), p); }
  fromTo(t, f, v, p) { return this.add(new Tween(t, v, f, 'fromTo'), p); }
  set(t, v, p) { return this.add(new Tween(t, v, null, 'set'), p); }
  call(fn, params, p) { return this.add(new Call(fn, params), p); }
  render(time) {
    const cycle = this.duration + this.repeatDelay;
    let it = cycle > 0 ? Math.floor(time / cycle) : 0;
    if (this.repeat >= 0) it = Math.min(it, this.repeat);
    const local = Math.min(this.duration, time - it * cycle);
    if (it !== this.iter) { // looped: put everything back to its starting state
      this.iter = it;
      for (let i = this.children.length - 1; i >= 0; i--) this.children[i].anim.reset();
    }
    for (const c of this.children) {
      if (local < c.start) continue;
      if (c.anim.done && c.anim instanceof Tween) continue;
      c.anim.render(local - c.start);
    }
    if (time >= this.totalDuration && !this.done) { this.done = true; if (this.vars.onComplete) this.vars.onComplete(); }
  }
  reset() { this.iter = 0; for (let i = this.children.length - 1; i >= 0; i--) this.children[i].anim.reset(); }
  kill() { remove(this); }
}

// ---------- ticker ----------
const active = [];
let clock = 0, lastReal = 0, running = false;
function tick(nowMs) {
  const real = nowMs / 1000; let dt = lastReal ? real - lastReal : 0; lastReal = real;
  if (dt > 0.5) dt = 1 / 30; // came back from a hidden tab: don't jump ahead
  clock += dt;
  for (const a of active.slice()) {
    const t = clock - a.__start;
    a.render(t);
    if (t >= a.totalDuration) remove(a);
  }
  if (active.length) requestAnimationFrame(tick); else { running = false; lastReal = 0; }
}
function play(a) {
  a.__start = clock; active.push(a);
  if (!running) { running = true; requestAnimationFrame(tick); }
  return a;
}
function remove(a) { const i = active.indexOf(a); if (i >= 0) active.splice(i, 1); }

const tween = {
  to: (t, v) => play(new Tween(t, v, null, 'to')),
  from: (t, v) => play(new Tween(t, v, null, 'from')),
  fromTo: (t, f, v) => play(new Tween(t, v, f, 'fromTo')),
  set: (t, v) => { for (const x of toArray(t)) setNow(x, v); },
  timeline: vars => play(new Timeline(vars)),
  killTweensOf(target) {
    const ts = new Set(toArray(target));
    for (const a of active.slice()) if (a instanceof Tween && a.targets.some(x => ts.has(x))) remove(a);
  },
};
export default tween;
