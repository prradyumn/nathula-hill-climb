// Three.js world for Nathula Hill Climb: painted parallax plates, a 3D road
// ribbon on a mountain ledge, billboard props, weather, particles, the jeep,
// science-view force arrows and a cinematic camera director.
import { BoxGeometry, BufferAttribute, BufferGeometry, Camera, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh, LineBasicMaterial, LineSegments, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshToonMaterial, MirroredRepeatWrapping, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, Scene, ShaderMaterial, Sprite, SpriteMaterial, Line, TextureLoader, Vector3, WebGLRenderer } from 'three';
import { buildJeep, buildWheel, toonGradient } from './jeep3d.js';
import { rng } from './levels.js';
import { SURFACES } from './physics.js';

export const LOOKS = {
  morning:  { skyTop: '#6fa3e8', skyBot: '#f6e3c4', fog: '#cfdcea', hill: ['#5f8f55', '#79a565', '#9bbd7c'], rock: '#8a7b66', sun: '#fff1d6', sunI: 1.25, amb: 0.85, ground: '#4f7a45' },
  rain:     { skyTop: '#5d6b78', skyBot: '#a9b7b2', fog: '#9fb0ad', hill: ['#3f6a48', '#4f7d55', '#6a9268'], rock: '#5e554a', sun: '#d8e2e6', sunI: 0.7, amb: 1.0, ground: '#3c5f3e' },
  overcast: { skyTop: '#8f969c', skyBot: '#d9c7a5', fog: '#c9b99c', hill: ['#7a6a52', '#93805f', '#a99572'], rock: '#7c6c58', sun: '#f3e2c4', sunI: 1.0, amb: 0.9, ground: '#6d5d46' },
  alpine:   { skyTop: '#3d7fd6', skyBot: '#e9f2f7', fog: '#dce9f2', hill: ['#e8eef3', '#f4f7fa', '#ffffff'], rock: '#7d8792', sun: '#ffffff', sunI: 1.1, amb: 0.85, ground: '#dfe7ee' },
  high:     { skyTop: '#2f3f7a', skyBot: '#f2c98a', fog: '#d7c2b0', hill: ['#e6e3ea', '#f1eef2', '#fbf8f6'], rock: '#6f6a74', sun: '#ffd9a0', sunI: 1.2, amb: 0.8, ground: '#e3dde3' },
};

const ROAD_LOOK = {
  dry:    { base: '#4a4e55', fleck: '#5d626a', line: '#e8d9a8' },
  wet:    { base: '#2f353d', fleck: '#47515c', line: '#cfd8dc', sheen: true },
  mud:    { base: '#5e4630', fleck: '#755a3e', line: null },
  gravel: { base: '#8a7a64', fleck: '#a8977c', line: null, pebbles: true },
  snow:   { base: '#eef3f7', fleck: '#d8e2ea', line: null },
  ice:    { base: '#bfe0ee', fleck: '#e6f5fb', line: null, sheen: true },
  sand:   { base: '#b89a66', fleck: '#d0b47e', line: null, pebbles: true },
  oil:    { base: '#24272c', fleck: '#33363d', line: '#8f8a78', oil: true },
};

function roadTexture(type) {
  const L = ROAD_LOOK[type], c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = L.base; g.fillRect(0, 0, 256, 128);
  const r = rng(type.length * 31 + 7);
  for (let i = 0; i < 900; i++) { g.fillStyle = L.fleck; g.globalAlpha = 0.25 + r() * 0.4; const s = L.pebbles ? 1 + r() * 3 : 1 + r() * 1.5; g.beginPath(); g.arc(r() * 256, r() * 128, s, 0, 6.3); g.fill(); }
  if (L.pebbles) for (let i = 0; i < 70; i++) { g.globalAlpha = 0.9; g.fillStyle = r() > 0.5 ? '#6b5d4b' : '#b7a68a'; g.beginPath(); g.ellipse(r() * 256, r() * 128, 2 + r() * 4, 1.5 + r() * 3, r() * 3, 0, 6.3); g.fill(); }
  if (type === 'snow') for (let i = 0; i < 40; i++) { g.globalAlpha = 0.35; g.strokeStyle = '#c9d6e1'; g.lineWidth = 2; g.beginPath(); const y = r() * 128; g.moveTo(0, y); g.bezierCurveTo(80, y + 8, 170, y - 8, 256, y); g.stroke(); }
  if (L.sheen) for (let i = 0; i < 14; i++) { g.globalAlpha = 0.18; g.fillStyle = '#e6f1f7'; g.beginPath(); g.ellipse(r() * 256, r() * 128, 14 + r() * 26, 3 + r() * 5, 0, 0, 6.3); g.fill(); }
  if (L.oil) for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 128, rr = 10 + r() * 22; for (const [k, col] of [[1, '#6a3fa0'], [0.75, '#2f8fb0'], [0.5, '#c9b23a']]) { g.globalAlpha = 0.22; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, rr * k, rr * k * 0.35, 0, 0, 6.3); g.stroke(); } }
  g.globalAlpha = 1;
  if (L.line) { g.fillStyle = L.line; for (let x = 0; x < 256; x += 64) g.fillRect(x, 60, 34, 6); }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Painted fallback plate when no generated art is available yet.
function fallbackPlate(look, kind) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  if (kind === 'far') { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, look.skyTop); gr.addColorStop(0.62, look.skyBot); gr.addColorStop(1, look.fog); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512); }
  const r = rng(kind === 'far' ? 11 : 23);
  const layers = kind === 'far' ? [[0.42, '#c9d3e2', true], [0.55, '#a9b8cc', false], [0.66, '#93a6bd', false]] : [[0.45, look.hill[2], false], [0.6, look.hill[1], false], [0.74, look.hill[0], false]];
  for (const [base, col, snow] of layers) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 512);
    let y = base * 512; const pts = [];
    for (let x = 0; x <= 1024; x += 16) { y = base * 512 - (Math.sin(x * 0.006 + r() * 0.3) * 50 + Math.sin(x * 0.017) * 22 + (r() - 0.5) * 10) * (snow ? 1.6 : 1); pts.push([x, y]); g.lineTo(x, y); }
    g.lineTo(1024, 512); g.closePath(); g.fill();
    if (snow) { g.fillStyle = '#ffffff'; g.globalAlpha = 0.85; for (const [x, yy] of pts) if (yy < base * 512 - 40) { g.beginPath(); g.moveTo(x - 10, yy + 22); g.lineTo(x, yy); g.lineTo(x + 10, yy + 22); g.fill(); } g.globalAlpha = 1; }
    const fg = g.createLinearGradient(0, base * 512 - 60, 0, 512); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, look.fog + '99'); g.fillStyle = fg; g.fillRect(0, base * 512 - 60, 1024, 512);
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = MirroredRepeatWrapping; return t;
}

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const VISION = { value: 0 }; // friction-vision desaturation, shared by all patched materials
const FOCUS = { value: 0 }, ZERO = { value: 0 }; // lesson focus: greys and darkens the background only (road and jeep keep their colour)
const WIND = { value: 0 };   // wind clock for the swaying grass
// Hillside rows (z, going away from the road) and column spacing. Rows past z=-15 form a
// gentle back slope so the ground never ends just behind the houses and trees.
const HILL_Z = [-2.9, -3.4, -4.5, -6.5, -9, -12, -15, -19, -24];
const HILL_STEP = 2;
const plateMat = (tex, alpha) => new ShaderMaterial({
  uniforms: { map: { value: tex }, offset: { value: 0 }, scale: { value: 1 }, tint: { value: new Color(1, 1, 1) }, fogCol: { value: new Color('#ffffff') }, fogAmt: { value: 0 }, desat: { value: 0 }, blur: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D map; uniform float offset; uniform float scale; uniform vec3 tint; uniform vec3 fogCol; uniform float fogAmt; uniform float desat; uniform float blur; varying vec2 vUv;
    vec4 tap(vec2 uv){ uv.x = abs(mod(uv.x + 1.0, 2.0) - 1.0); return texture2D(map, uv); }
    void main(){ vec2 uv = vec2(vUv.x * scale + offset, vUv.y); vec4 c = tap(uv);
      if (blur > 0.01) { vec2 r = vec2(0.006, 0.01) * blur; c = c * 0.2 + (tap(uv + vec2(r.x, 0.0)) + tap(uv - vec2(r.x, 0.0)) + tap(uv + vec2(0.0, r.y)) + tap(uv - vec2(0.0, r.y))) * 0.12 + (tap(uv + r) + tap(uv - r) + tap(uv + vec2(r.x, -r.y)) + tap(uv + vec2(-r.x, r.y))) * 0.08; } // soft focus behind a lesson
      c.rgb = mix(c.rgb * tint, fogCol, fogAmt); c.rgb = mix(c.rgb, vec3(dot(c.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.72, 0.84, 1.0), desat); gl_FragColor = c; ${alpha ? 'if (c.a < 0.01) discard;' : ''}
#include <colorspace_fragment>
}`,
  transparent: alpha, depthWrite: false, depthTest: false,
});

class Particles {
  constructor(n = 420) {
    this.n = n; this.i = 0;
    const g = new BufferGeometry();
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.grow = new Float32Array(n);
    g.setAttribute('position', new BufferAttribute(this.pos, 3)); g.setAttribute('color', new BufferAttribute(this.col, 3));
    g.setAttribute('size', new BufferAttribute(this.size, 1)); g.setAttribute('alpha', new BufferAttribute(this.alpha, 1));
    this.mat = new ShaderMaterial({
      uniforms: { scale: { value: 300 } },
      vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float scale;
        void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; float a = smoothstep(0.5, 0.25, r) * vA; gl_FragColor = vec4(vC, a);
#include <colorspace_fragment>
}`,
      transparent: true, depthWrite: false,
    });
    this.points = new Points(g, this.mat); this.points.frustumCulled = false; this.geo = g;
  }
  emit(x, y, z, vx, vy, vz, color, size, life, grow = 1.6) {
    const i = this.i = (this.i + 1) % this.n, c = new Color(color);
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3); this.col.set([c.r, c.g, c.b], i * 3);
    this.size[i] = size; this.life[i] = life; this.max[i] = life; this.grow[i] = grow;
  }
  update(dt, gravity = -3) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt; const k = i * 3;
      this.vel[k + 1] += gravity * dt; this.vel[k] *= 0.985; this.vel[k + 2] *= 0.985;
      this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt;
      const f = this.life[i] / this.max[i]; this.alpha[i] = Math.min(1, f * 1.6) * 0.85; this.size[i] *= 1 + (this.grow[i] - 1) * dt;
    }
    for (const a of ['position', 'size', 'alpha', 'color']) this.geo.attributes[a].needsUpdate = true;
  }
}

// Infographic force arrow: slim flat shaft + crisp head with a thin white keyline.
// Length is in world units (it shows the size of the force); thickness is set per frame
// in screen terms (thick()), so arrows stay slim in a close-up and readable from afar.
function arrow(color) {
  const mk = (c, o = 1) => new MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: o });
  const m = mk(color), w = mk('#ffffff', 1), g = new Group(), inner = new Group();
  const tri = (len, half) => { const b = new BufferGeometry(); b.setAttribute('position', new Float32BufferAttribute([0, half, 0, 0, -half, 0, len, 0, 0], 3)); return b; };
  // Unit thickness: shaft 0.1 wide. The keyline adds about a third of the shaft on each side.
  const oShaft = new Mesh(new PlaneGeometry(1, 0.17), w), oHead = new Mesh(tri(0.42, 0.21), w), oTail = new Mesh(new CircleGeometry(0.085, 20), w);
  const shaft = new Mesh(new PlaneGeometry(1, 0.1), m), head = new Mesh(tri(0.3, 0.15), m), tail = new Mesh(new CircleGeometry(0.05, 20), m);
  for (const o of [oShaft, oHead, oTail]) { o.renderOrder = 20; inner.add(o); }
  for (const o of [shaft, head, tail]) { o.renderOrder = 21; inner.add(o); }
  g.add(inner);
  let cur = 0, tgt = 0, ang = 0, pop = 0, th = 1;
  const apply = () => {
    const L = Math.max(0.02, cur), t = th * (0.4 + 0.6 * pop);
    shaft.scale.set(L, t, 1); oShaft.scale.set(L, t, 1); shaft.position.x = oShaft.position.x = L / 2;
    head.scale.set(t, t, 1); oHead.scale.set(t, t, 1); tail.scale.set(t, t, 1); oTail.scale.set(t, t, 1);
    head.position.x = L; oHead.position.x = L - 0.07 * t;
    g.rotation.z = ang;
  };
  return { g, mat: m, outline: w, fat: 1,
    set(len, a) { tgt = Math.max(0.05, len); ang = a; if (!g.visible) { cur = 0; pop = 0; } apply(); },
    thick(v) { th = v * this.fat; },
    tick(dt) { cur += (tgt - cur) * Math.min(1, dt * 7); pop += (1 - pop) * Math.min(1, dt * 9); apply(); },
    reset() { cur = 0; pop = 0; },
  };
}

export class World {
  constructor(canvas, opts = {}) {
    this.low = !!opts.low;
    this.renderer = new WebGLRenderer({ canvas, antialias: !this.low, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.low ? 1 : 1.5));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.autoClear = false;
    this.grad = toonGradient();
    this.camera = new PerspectiveCamera(30, 1, 0.5, 900);
    this.bgScene = new Scene(); this.bgCam = new Camera();
    this.atlas = opts.atlas; this.atlasTex = opts.atlasTex; this.assets = opts.assets || {};
    this.time = 0; this.shake = 0; this.timeScale = 1;
    this.camState = { x: 0, y: 3, z: 26, tx: 0, ty: 1, fov: 30 };
    this.director = { mode: 'menu', t: 0 };
    this.resize();
  }

  resize() {
    const w = this.renderer.domElement.clientWidth || window.innerWidth, h = this.renderer.domElement.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.portrait = h > w;
  }

  // ---------- stage build ----------
  build(stage, terrain, setup) {
    this.dispose();
    this.stage = stage; this.terrain = terrain; this.look = LOOKS[stage.sky];
    const look = this.look;
    const scene = this.scene = new Scene();
    scene.fog = new Fog(look.fog, 60, 260); this.fog0 = null; this.bg0 = null;
    const hemi = new HemisphereLight(new Color(look.skyTop).lerp(new Color('#ffffff'), 0.6), look.ground, look.amb); scene.add(hemi);
    const sun = new DirectionalLight(look.sun, look.sunI); sun.position.set(-30, 50, 40); scene.add(sun);

    // Background plates (generated art if present, painted fallback otherwise).
    this.bgScene.clear();
    const bg = (this.assets.bg || {})[stage.id] || {};
    const farTex = bg.far ? this.loadTex(bg.far) : fallbackPlate(look, 'far');
    const midTex = bg.mid ? this.loadTex(bg.mid) : fallbackPlate(look, 'mid');
    if (bg.far || bg.mid) for (const t of [farTex, midTex]) { t.wrapS = MirroredRepeatWrapping; }
    this.far = new Mesh(new PlaneGeometry(2, 2), plateMat(farTex, false));
    this.mid = new Mesh(new PlaneGeometry(2, 1.15), plateMat(midTex, true));
    this.mid.material.uniforms.fogCol.value.set(look.fog); this.mid.material.uniforms.fogAmt.value = 0.18;
    this.bgScene.add(this.far, this.mid);

    const L = terrain.length, dx = terrain.dx, N = terrain.h.length;
    // Road segments per surface type.
    this.roadMeshes = [];
    let s0 = 0;
    for (let i = 1; i <= N; i++) {
      if (i === N || terrain.s[i] !== terrain.s[s0]) { this.addRoad(s0, Math.min(i, N - 1), terrain.s[s0]); s0 = i; }
    }
    // Shoulder, hillside and cliff.
    this.addHill(); this.hillMesh = scene.children.at(-1); this.addCliff(); this.cliffMesh = scene.children.at(-1);
    const base = new Set(scene.children);
    this.addKerb(); this.addGrass(stage);
    this.addProps(stage); this.addFlags(stage); this.addSigns(stage);
    this.clutter = scene.children.filter(o => !base.has(o)); // hidden while a lesson step is on screen
    this.addFinish(L);
    // Jeep.
    const j = buildJeep(this.grad); this.jeep = j.group; this.sandbags = j.sandbags; scene.add(this.jeep);
    this.wheels = [buildWheel(this.grad), buildWheel(this.grad)];
    for (const w of this.wheels) { w.setTyre(setup.tyre); scene.add(w.group); }
    this.sandbags.visible = setup.load > 0;
    this.shadow = new Mesh(new CircleGeometry(1, 24), new MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.scale.set(2.6, 1.1, 1); scene.add(this.shadow);
    // Fuel cans.
    this.cans = (stage.fuelCans || []).map(x => { const m = this.sprite('fuel', 0.9); m.position.set(x, terrain.height(x) + 0.75, 0); scene.add(m); this.clutter.push(m); return { x, m, taken: false }; });
    // Flagman gates.
    this.gates = (stage.stops || []).map(x => stage.stopKind === 'yak' ? this.addYakStop(x) : this.addGate(x));
    // Particles, weather, arrows.
    this.fx = new Particles(this.low ? 220 : 480); scene.add(this.fx.points);
    this.addWeather(stage.weather); for (const w of [this.rain, this.snow]) if (w) this.clutter.push(w.mesh);
    const C = { F: '#16b364', P: '#3d7bff', S: '#9b6bff', N: '#0ea5e9', W: '#9b6bff', R: '#f04438' }; // one colour language: green friction, purple gravity, blue pressing
    this.arrows = { N: [arrow(C.N), arrow(C.N)], F: [arrow(C.F), arrow(C.F)], W: arrow(C.W), P: arrow(C.P), L: arrow('#e2e8f0'), S: arrow(C.S), R: arrow(C.R) };
    this.arrows.L.mat.opacity = 0.42; this.arrows.L.fat = 2.2; // the grip limit is a wide pale 'track' the green friction arrow sits inside
    this.arrowList = [...this.arrows.N, ...this.arrows.F, this.arrows.W, this.arrows.P, this.arrows.L, this.arrows.S, this.arrows.R];
    for (const a of this.arrowList) { a.g.visible = false; scene.add(a.g); }
    this.tagData = {};
    this.wedge = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(new Array(9 * 30).fill(0), 3)), new MeshBasicMaterial({ color: '#f2c230', transparent: true, opacity: 0.6, depthTest: false, side: DoubleSide })); this.wedge.renderOrder = 19; this.wedge.visible = false; scene.add(this.wedge);
    const am = new LineBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, opacity: 0.95 });
    this.angle = new Line(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(new Array(3 * 40).fill(0), 3)), am); this.angle.renderOrder = 21; this.angle.visible = false; scene.add(this.angle);
    this.patchScene(); // compile the grey-out shaders now, while the stage loads, not when the first lesson opens
    // The stage's first tricky stretch (a new surface, else the steepest climb), previewed by the intro camera.
    { const ORDER = ['oil', 'ice', 'mud', 'wet', 'gravel']; let hz = null;
      for (let i = 0; i < terrain.s.length && !hz; i++) if (ORDER.includes(terrain.s[i]) && terrain.s[i] !== terrain.s[0] && i * terrain.dx > 25) hz = { x: i * terrain.dx + 3, kind: terrain.s[i] };
      if (!hz) { let best = 0, bx = 0; for (let x = 25; x < L - 10; x += 2) { const sl = terrain.slope(x); if (sl > best) { best = sl; bx = x; } } if (best > 0.2) hz = { x: bx, kind: 'steep' }; }
      this.hazard = hz; }
    this.lens = null; this.focusOn = false; this.focusK = 0; this.clutterHidden = false; FOCUS.value = 0;
    this.scienceView = false; if (this.visionOn) this.setVision(true);
    this.sandPatches = [];
  }

  loadTex(url) { const t = new TextureLoader().load(url); t.colorSpace = SRGBColorSpace; return t; }

  addRoad(i0, i1, type) {
    const t = this.terrain, dx = t.dx, W = 2.9, pos = [], uv = [], idx = [];
    const pre = i0 === 0 ? 20 : 0; // extend the first piece back behind the start line
    for (let i = i0 - pre; i <= i1; i++) { const x = i * dx, y = t.h[Math.max(0, i)];
      pos.push(x, y, -W, x, y, W); uv.push(x / 5, 0, x / 5, 1); }
    for (let k = 0; k < i1 - i0 + pre; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new Mesh(g, new MeshLambertMaterial({ map: roadTexture(type), color: type === 'snow' ? '#f4f7fa' : type === 'ice' ? '#dde8ee' : '#b4b8be' }));
    this.scene.add(m); this.roadMeshes.push(m);
    return m;
  }

  // Hillside behind the road. One height function (hillY) drives both the mesh and every
  // prop placed on it, so houses, trees, flags and grass always stand on the ground.
  hillRowRise(k, x) {
    const ph = this.hillPh, und = Math.sin(x * 0.05 + ph[0] + k) * 0.6 + Math.sin(x * 0.15 + ph[1]) * 0.25;
    if (k === 0) return 0.05;
    if (k === 1) return 0.3;
    // Back rows (6.5 m and further from the road) get sharp-crested ridges that grow with distance,
    // so the low-poly facets catch light and shade. Rows near the road, where props stand, stay as they were.
    const rid = k >= 3 ? (k - 2) * 0.32 * (Math.pow(1 - Math.abs(Math.sin(x * 0.07 + ph[1] * 2 + k * 0.5)), 2.2) + 0.5 * Math.pow(1 - Math.abs(Math.sin(x * 0.19 + ph[0] + k)), 3)) : 0;
    if (k <= 6) { const d = k / 6; return Math.pow(d, 1.3) * 1.4 + und * d + rid; }
    return 1.4 + (k - 6) * 0.3 + und + rid; // back slope that runs under the painted hills
  }
  hillBase(x) { const t = this.terrain; return t.height(Math.min(Math.max(x, 0), t.length)); }
  hillY(x, z) {
    const Z = HILL_Z;
    if (z > Z[0]) return this.hillBase(x);
    let k = 0; while (k < Z.length - 2 && z < Z[k + 1]) k++;
    const f = Math.min(1, Math.max(0, (Z[k] - z) / (Z[k] - Z[k + 1])));
    const u = (x + 40) / HILL_STEP, i = Math.floor(u), g = u - i, x0 = -40 + i * HILL_STEP, x1 = x0 + HILL_STEP;
    const at = xx => this.hillBase(xx) + this.hillRowRise(k, xx) * (1 - f) + this.hillRowRise(k + 1, xx) * f;
    return at(x0) * (1 - g) + at(x1) * g;
  }
  addHill() {
    const t = this.terrain, look = this.look, r = rng(this.stage.id * 101);
    this.hillPh = [r() * 9, r() * 9];
    const zs = HILL_Z, rows = zs.length, cols = Math.ceil(t.length / HILL_STEP) + 100;
    const pos = [], col = [], idx = [];
    const c0 = new Color(look.hill[0]), c1 = new Color(look.hill[1]), c2 = new Color(look.hill[2]), rock = new Color(look.rock), fog = new Color(look.fog);
    for (let i = 0; i < cols; i++) {
      const x = -40 + i * HILL_STEP, base = this.hillBase(x);
      for (let k = 0; k < rows; k++) {
        pos.push(x, base + this.hillRowRise(k, x), zs[k]);
        const d = Math.min(1, k / 6);
        const c = (k <= 1 ? rock.clone().lerp(c0, 0.4) : c0.clone().lerp(k > 4 ? c2 : c1, d)).offsetHSL(0, 0, (r() - 0.5) * 0.06);
        c.lerp(fog, Math.min(0.6, k / (rows - 1) * 0.6));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < cols - 1; i++) for (let k = 0; k < rows - 1; k++) { const a = i * rows + k, b = a + rows; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    // Low-poly relief: every triangle gets its own flat normal and colour. Steep faces turn to rock,
    // green stages get clumps of darker forest, and each face is nudged lighter or darker, so the
    // slope reads as carved ridges instead of one smooth sheet. Vertex positions are unchanged (hillY still matches).
    const snowy = new Color(look.hill[1]).getHSL({}).l > 0.85, ph = this.hillPh[0], forest = new Color(look.hill[0]).offsetHSL(0.02, 0.08, -0.12), tmp = new Color();
    const g = this.facet(pos, col, idx, (f, n, k, x, c) => {
      const steep = 1 - Math.abs(n.y), depth = Math.min(1, k / (rows - 1));
      c.lerp(tmp.copy(rock).lerp(fog, depth * 0.5), smooth(0.25, 0.7, steep) * (snowy ? 0.75 : 0.5));
      if (!snowy && k >= 1 && k <= 5 && Math.sin(x * 0.11 + ph) * Math.sin(x * 0.043 + ph * 2) + (r() - 0.5) * 0.5 > 0.3) c.lerp(tmp.copy(forest).lerp(fog, depth * 0.6), 0.55);
      c.offsetHSL(0, 0, (r() - 0.5) * 0.07 * (1 - depth * 0.6));
    });
    this.scene.add(new Mesh(g, new MeshToonMaterial({ vertexColors: true, gradientMap: this.grad })));
  }

  // Grass: real 3D tufts of blades (instanced, one draw call) that sway in the wind,
  // coloured from the stage palette. Snowy stages get a few dry tufts poking through.
  addGrass(stage) {
    const look = this.look, snowy = stage.weather === 'snow' || stage.sky === 'alpine' || stage.sky === 'high';
    const r = rng(stage.id * 977), t = this.terrain;
    // One tuft = 7 tapered blades fanned around the centre.
    const pos = [], col = [], tip = [];
    const baseC = new Color(snowy ? '#7a6a4a' : look.hill[0]).offsetHSL(0, 0.05, -0.12);
    const tipC = new Color(snowy ? '#cdb98a' : look.hill[2]).lerp(new Color(snowy ? '#e6d6a8' : '#d9e27a'), 0.35);
    for (let b = 0; b < 7; b++) {
      const a = b / 7 * Math.PI * 2 + r() * 0.6, h = 0.32 + r() * 0.3, w = 0.045 + r() * 0.025, lean = 0.08 + r() * 0.16;
      const cx = Math.cos(a), sz = Math.sin(a), ox = (r() - 0.5) * 0.12, oz = (r() - 0.5) * 0.12;
      const px = -sz * w, pz = cx * w; // blade width runs across its lean direction
      const v = [[ox - px, 0, oz - pz, 0], [ox + px, 0, oz + pz, 0], [ox + cx * lean, h, oz + sz * lean, 1]];
      for (const [x, y, z, k] of v) { pos.push(x, y, z); const c = baseC.clone().lerp(tipC, k); col.push(c.r, c.g, c.b); tip.push(k); }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new Float32BufferAttribute(col, 3)); geo.setAttribute('tip', new Float32BufferAttribute(tip, 1));
    const mat = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: true });
    mat.onBeforeCompile = sh => {
      sh.uniforms.uWind = WIND;
      sh.vertexShader = 'uniform float uWind;\nattribute float tip;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
        #else
          vec3 ip = vec3(0.0);
        #endif
        float sway = sin(uWind * 1.9 + ip.x * 0.45 + ip.z * 0.8) * 0.6 + sin(uWind * 3.7 + ip.x * 1.3) * 0.25;
        transformed.x += sway * 0.09 * tip * tip;
        transformed.z += sway * 0.03 * tip;`);
    };
    mat.customProgramCacheKey = () => 'grass1';
    // Placement: a dense verge along the road edge, then scattered clumps up the hillside.
    const spots = [];
    const dense = this.low ? 0.5 : 1, verge = snowy ? 0.12 : 1, hills = snowy ? 0.08 : 1;
    for (let x = -30; x < t.length + 40; x += 0.32 / dense) {
      if (r() < verge) spots.push([x + (r() - 0.5) * 0.3, -3.0 - r() * 1.3, 0.8 + r() * 0.7]);
      if (r() < 0.55 * hills) spots.push([x + (r() - 0.5) * 0.3, -4.3 - Math.pow(r(), 1.6) * 9, 0.9 + r() * 0.9]);
    }
    // A thin fringe on the cliff lip in front of the road, between the kerb stones.
    if (!snowy) for (let x = -20; x < t.length + 20; x += 0.9 / dense) if (r() < 0.6) spots.push([x, 3.12, 0.55 + r() * 0.4, true]);
    const im = new InstancedMesh(geo, mat, spots.length);
    const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), up = new Vector3(0, 1, 0), c = new Color();
    spots.forEach(([x, z, sc, lip], i) => {
      const y = lip ? this.hillBase(x) + 0.02 : this.hillY(x, z) - 0.03;
      q.setFromAxisAngle(up, r() * Math.PI * 2); s.set(sc, sc * (0.8 + r() * 0.5), sc);
      m.compose(new Vector3(x, y, z), q, s); im.setMatrixAt(i, m);
      im.setColorAt(i, c.setRGB(1, 1, 1).offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.18));
    });
    im.frustumCulled = false;
    this.scene.add(im);
  }

  // Split an indexed grid into flat-shaded triangles with one colour each (the average of its corners,
  // then shaped by paint(faceIndex, normal, row, x, colour)). Same triangles, same positions, faceted look.
  facet(pos, col, idx, paint, rows = HILL_Z.length) {
    const n = idx.length, P = new Float32Array(n * 3), C = new Float32Array(n * 3), a = new Vector3(), b = new Vector3(), c = new Vector3(), nn = new Vector3(), cc = new Color();
    for (let f = 0; f < n; f += 3) {
      const [i0, i1, i2] = [idx[f], idx[f + 1], idx[f + 2]];
      a.fromArray(pos, i0 * 3); b.fromArray(pos, i1 * 3); c.fromArray(pos, i2 * 3);
      nn.subVectors(c, b).cross(a.clone().sub(b)).normalize(); if (nn.z < 0) nn.negate();
      cc.setRGB((col[i0 * 3] + col[i1 * 3] + col[i2 * 3]) / 3, (col[i0 * 3 + 1] + col[i1 * 3 + 1] + col[i2 * 3 + 1]) / 3, (col[i0 * 3 + 2] + col[i1 * 3 + 2] + col[i2 * 3 + 2]) / 3);
      paint(f / 3, nn, Math.min(i0 % rows, i1 % rows, i2 % rows), (a.x + b.x + c.x) / 3, cc);
      for (const [j, v] of [[0, a], [1, b], [2, c]]) { v.toArray(P, f * 3 + j * 3); cc.toArray(C, f * 3 + j * 3); }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('color', new BufferAttribute(C, 3)); g.computeVertexNormals();
    return g;
  }

  addCliff() {
    const t = this.terrain, step = 1, cols = Math.ceil(t.length / step) + 100, pos = [], col = [], idx = [];
    const strata = [new Color(this.look.rock), new Color(this.look.rock).offsetHSL(0, -0.05, -0.08), new Color(this.look.rock).offsetHSL(0, 0, 0.06), new Color(this.look.rock).offsetHSL(0, 0, -0.16)];
    const r = rng(this.stage.id * 7);
    for (let i = 0; i < cols; i++) {
      const x = -40 + i * step, base = t.height(Math.min(Math.max(x, 0), t.length));
      const lip = this.stage.weather === 'snow' ? new Color('#f3f7fa') : new Color(this.look.ground);
      const rowsY = [0, -0.25, -1.4, -3.5, -7, -14, -45];
      const rowsZ = [2.9, 3.15, 3.35 + r() * 0.2, 3.6 + r() * 0.3, 4.2, 5.5, 9];
      for (let k = 0; k < rowsY.length; k++) { pos.push(x, base + rowsY[k], rowsZ[k]); const c = k === 0 ? lip : strata[(((k + Math.floor(x / 9)) % 4) + 4) % 4].clone().lerp(new Color(this.look.fog), k >= 5 ? (k - 4) * 0.3 : 0); col.push(c.r, c.g, c.b); }
    }
    const R = 7;
    for (let i = 0; i < cols - 1; i++) for (let k = 0; k < R - 1; k++) { const a = i * R + k, b = a + R; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = this.facet(pos, col, idx, (f, n, k, x, c) => { if (k > 0) c.offsetHSL(0, 0, (r() - 0.5) * 0.08); }, R); // chiselled rock faces
    this.scene.add(new Mesh(g, new MeshToonMaterial({ vertexColors: true, gradientMap: this.grad, side: DoubleSide })));
  }

  addKerb() {
    const t = this.terrain, n = Math.floor(t.length / 1.6);
    const geo = new BoxGeometry(0.75, 0.32, 0.3);
    const im = new InstancedMesh(geo, new MeshToonMaterial({ gradientMap: this.grad }), n);
    const m = new Matrix4(), q = new Quaternion(), s = new Vector3(1, 1, 1), c = new Color();
    for (let i = 0; i < n; i++) { const x = i * 1.6 + 0.8; const a = Math.atan(t.slope(x));
      q.setFromAxisAngle(new Vector3(0, 0, 1), a); m.compose(new Vector3(x, t.height(x) + 0.12, 3.05), q, s); im.setMatrixAt(i, m);
      im.setColorAt(i, c.set(i % 2 ? '#1f1f1f' : '#f2c230')); }
    this.scene.add(im);
  }

  sprite(name, h, opts = {}) {
    const f = this.atlas.frames[name]; if (!f) return new Group();
    const w = h * f.w / f.h, g = new PlaneGeometry(w, h); g.translate(0, h / 2, 0);
    const A = this.atlas, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (f.x + u * f.w) / A.w, 1 - (f.y + (1 - v) * f.h) / A.h); }
    const { tint, ...rest } = opts; const mat = new MeshBasicMaterial({ map: this.atlasTex, transparent: true, alphaTest: 0.35, fog: true, ...rest });
    if (tint) mat.color.set(tint);
    return new Mesh(g, mat);
  }

  addProps(stage) {
    const t = this.terrain, r = rng(stage.id * 313), d = stage.deco || {};
    // Stand each sprite on the lowest ground under its footprint (and sink it a little), so
    // nothing hangs in the air on a slope. Wide buildings only go where the ground is fairly level.
    const place = (name, x, z, h, tint) => {
      const f = this.atlas.frames[name]; if (!f) return;
      const hh = h * (0.85 + r() * 0.3), w = hh * f.w / f.h;
      const ys = [-0.42, -0.2, 0, 0.2, 0.42].map(u => this.hillY(x + u * w, z));
      const lo = Math.min(...ys), hi = Math.max(...ys);
      const building = /house|gompa|teastall|chorten|arch/.test(name);
      if (building && hi - lo > 1.1) return; // too steep for a house here: skip it rather than float it
      const m = this.sprite(name, hh, tint ? { tint } : {});
      m.position.set(x, lo - (building ? 0.3 : 0.18) - Math.min(0.4, (hi - lo) * 0.15), z);
      if (r() > 0.5) m.scale.x = -1; this.scene.add(m);
    };
    const far = (z) => z < -14;
    const fogTint = (z) => far(z) ? '#d6dde6' : undefined;
    for (let x = -20; x < t.length + 30; x += 6 + r() * 8) {
      const z = -4.5 - r() * 10;
      if (d.trees && r() < d.trees) place(stage.id >= 4 ? 'fir_snow' : stage.id === 3 && r() > 0.6 ? 'fir_snow' : (r() > 0.5 ? 'pine' : 'pine_dark'), x, z, 6 + r() * 3, fogTint(z));
      if (d.bamboo && r() < d.bamboo) place('bamboo', x + 2, -4.5 - r() * 6, 5.5);
      if (d.rocks && r() < d.rocks * 0.5) place('rock', x + 1, -4 - r() * 4, 1.2 + r());
      if (d.rocksSnow && r() < d.rocksSnow * 0.5) place('rock_snow', x + 1, -4 - r() * 6, 1.3 + r());
      if (stage.id <= 2 && r() < 0.25) place('rhodo', x + 3, -4.5 - r() * 5, 3.4);
      if (d.houses && r() < d.houses * 0.25) place(r() > 0.5 ? 'house' : 'house_green', x, -9 - r() * 5, 5.5);
    }
    for (const x of d.teastall || []) place('teastall', x, -4.2, 3.4);
    for (const x of d.waterfall || []) place('waterfall', x, -6.5, 6.5);
    for (const x of d.debris || []) place('debris', x, -3.8, 1.6);
    for (const x of d.sandsack || []) place('sandsack', x, -3.4, 0.8);
    for (const x of d.arch || []) place('arch', x, -5, 6);
    for (const x of d.chorten || []) place('chorten', x, -5.5, 3.8);
    for (const x of d.yak || []) { const m = this.sprite('yak', 1.9); m.position.set(x, this.hillY(x, -5) - 0.12, -5); this.scene.add(m); }
  }

  // Himalayan monal (Sikkim's state bird) glides across now and then.
  updateBird(dt, J) {
    if (!this.atlas.frames.monal || this.weather === 'snow') return;
    if (!this.bird) { this.bird = this.sprite('monal', 1.3); this.bird.visible = false; this.scene.add(this.bird); this.birdWait = 6; }
    const b = this.bird;
    if (!b.visible) { this.birdWait -= dt; if (this.birdWait <= 0) { b.visible = true; b.userData = { x: J.x + 26, y: J.y + 6 + Math.random() * 2, z: -7 - Math.random() * 3, t: 0 }; } return; }
    const u = b.userData; u.t += dt; u.x -= dt * 5.5;
    b.position.set(u.x, u.y + Math.sin(u.t * 3) * 0.35 - u.t * 0.15, u.z); b.rotation.z = Math.sin(u.t * 3) * 0.08;
    b.scale.y = 1 + Math.sin(u.t * 9) * 0.12;
    if (u.x < J.x - 30) { b.visible = false; this.birdWait = 14 + Math.random() * 12; }
  }

  // Height of the hillside above the road at (x, z): exact, from the same function as the mesh.
  hillRise(x, z) { return this.hillY(x, z) - this.hillBase(x); }

  // Prayer flags built in code: five colours in order, waving in the wind.
  addFlags(stage) {
    const t = this.terrain, r = rng(stage.id * 59), cols = ['#2f6fd0', '#f4f4f0', '#d63a32', '#2f9a4a', '#f2c230'];
    const spans = [];
    const every = stage.deco && stage.deco.flagsDense ? 22 : 55;
    for (let x = 18; x < t.length - 10; x += every * (0.7 + r() * 0.6)) spans.push([x, -4.2 - r() * 3]);
    const pos = [], col = [], base = [], idx = [];
    const poleMat = new MeshToonMaterial({ color: '#6b4a2f', gradientMap: this.grad });
    for (const [x0, z] of spans) {
      const x1 = x0 + 9, y0 = t.height(x0) + this.hillRise(x0, z) + 3.4, y1 = t.height(x1) + this.hillRise(x1, z) + 3.6;
      for (const [px, py] of [[x0, y0], [x1, y1]]) { const p = new Mesh(new CylinderGeometry(0.05, 0.06, 3.8, 6), poleMat); p.position.set(px, py - 1.8, z); this.scene.add(p); }
      const n = 14;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 0.9;
        const c = new Color(cols[i % 5]), v = pos.length / 3, w = 0.48, h = 0.6;
        for (const [ox, oy] of [[-w / 2, 0], [w / 2, 0], [-w / 2, -h], [w / 2, -h]]) { pos.push(x + ox, y + oy, z); base.push(x + ox, y + oy, z, oy < 0 ? 1 : 0); col.push(c.r, c.g, c.b); }
        idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
      }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setIndex(idx);
    this.flags = { mesh: new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: true })), base };
    this.scene.add(this.flags.mesh);
  }

  addSigns(stage) {
    const t = this.terrain, lines = stage.signs || [];
    lines.forEach((entry, i) => {
      const [text, x] = Array.isArray(entry) ? entry : [entry, 30 + i * (t.length * 0.45)];
      const s = this.sprite('sign', 2.6); const sy = Math.min(this.hillY(x - 0.5, -3.6), this.hillY(x + 0.5, -3.6)) - 0.12; s.position.set(x, sy, -3.6); this.scene.add(s);
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
      g.fillStyle = '#1f1f1f'; g.font = '900 50px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const words = text.split(' '); let l1 = '', l2 = ''; for (const w of words) ((l1 + ' ' + w).length < 18 && !l2 ? l1 = (l1 + ' ' + w).trim() : l2 = (l2 + ' ' + w).trim());
      g.fillText(l1, 256, l2 ? 52 : 80); if (l2) g.fillText(l2, 256, 110);
      const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace;
      const f = this.atlas.frames.sign, h = 2.6, w = h * f.w / f.h;
      const p = new Mesh(new PlaneGeometry(w * 0.9, h * 0.19), new MeshBasicMaterial({ map: tex, transparent: true, fog: true }));
      p.position.set(x, sy + h * 0.9, -3.58); this.scene.add(p);
    });
  }

  addFinish(L) {
    const t = this.terrain, x = L - 14, y = t.height(x), g = new Group();
    if (this.atlas.frames.arch) { const a = this.sprite('arch', 7.2); a.position.set(0, -0.15, -1.4); g.add(a); }
    g.position.set(x, y, 0); this.scene.add(g); this.finishX = x; this.finishArch = g;
  }

  addGate(x) {
    const t = this.terrain, y = t.height(x), g = new Group();
    const post = new Mesh(new BoxGeometry(0.3, 1.3, 0.3), new MeshToonMaterial({ color: '#3a3f46', gradientMap: this.grad })); post.position.set(0, 0.65, -3.2); g.add(post);
    const arm = new Group(); arm.position.set(0, 1.15, -3.2);
    for (let i = 0; i < 6; i++) { const s = new Mesh(new BoxGeometry(0.16, 0.16, 1.05), new MeshToonMaterial({ color: i % 2 ? '#f4f4f0' : '#d63a32', gradientMap: this.grad })); s.position.z = 0.55 + i * 1.05; arm.add(s); }
    g.add(arm); g.position.set(x + 2.6, y, 0); this.scene.add(g);
    // Flagman sign: round paddle, STOP (red) / GO (green), text drawn here so it can be translated.
    const c = document.createElement('canvas'); c.width = c.height = 128; const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace;
    const fh = 2.3, ff = this.atlas.frames.flagman, fw = ff ? fh * ff.w / ff.h : 1;
    const fy = this.hillY(x + 1.4, -3.9) - 0.12;
    if (ff) { const fm = this.sprite('flagman', fh); fm.position.set(x + 1.4, fy, -3.9); this.scene.add(fm); }
    const paddle = new Mesh(new CircleGeometry(0.36, 24), new MeshBasicMaterial({ map: tex, transparent: true })); paddle.position.set(x + 1.4 - fw * 0.26, fy + fh * 0.81, -3.85); this.scene.add(paddle);
    const sd = this.sprite('debris', 1.7); sd.position.set(x + 7, Math.min(this.hillY(x + 6.2, -4.6), this.hillY(x + 7.8, -4.6)) - 0.15, -4.6); this.scene.add(sd);
    const sk = this.sprite('sandsack', 0.7); sk.position.set(x - 1.5, this.hillY(x - 1.5, -3.3) - 0.06, -3.3); this.scene.add(sk);
    const gate = { x, arm, open: 0, target: 0, paddle: { c, tex }, state: '' };
    this.setPaddle(gate, 'STOP');
    return gate;
  }
  addYakStop(x) {
    const t = this.terrain, m = this.sprite('yak', 2.0); m.position.set(x + 4, t.height(x + 4) - 0.05, 0.6); this.scene.add(m);
    return { x, kind: 'yak', m, open: 0, target: 0, state: '' };
  }
  setPaddle(gate, word) {
    if (!gate.paddle) return;
    if (gate.state === word) return; gate.state = word;
    const g = gate.paddle.c.getContext('2d'); g.clearRect(0, 0, 128, 128);
    g.fillStyle = word === 'GO' ? '#2f9a4a' : '#d63a32'; g.beginPath(); g.arc(64, 64, 62, 0, 6.3); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 54, 0, 6.3); g.stroke();
    g.fillStyle = '#fff'; g.font = '900 34px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, 64, 66);
    gate.paddle.tex.needsUpdate = true;
  }

  addWeather(kind) {
    this.weather = kind; this.rain = this.snow = null;
    if (kind === 'rain') {
      const n = this.low ? 350 : 800, pos = new Float32Array(n * 6);
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3));
      this.rain = { mesh: new LineSegments(g, new LineBasicMaterial({ color: '#d6e4ee', transparent: true, opacity: 0.45 })), seeds: Array.from({ length: n }, () => [Math.random() * 70 - 35, Math.random() * 30, Math.random() * 30 - 12]) };
      this.rain.mesh.frustumCulled = false; this.scene.add(this.rain.mesh);
    }
    if (kind === 'snow') {
      const n = this.low ? 300 : 700, pos = new Float32Array(n * 3), g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3));
      const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
      this.snow = { mesh: new Points(g, new PointsMaterial({ size: 0.28, map: new CanvasTexture(c), transparent: true, depthWrite: false })), seeds: Array.from({ length: n }, () => [Math.random() * 80 - 40, Math.random() * 30, Math.random() * 40 - 20, Math.random() * 6]) };
      this.snow.mesh.frustumCulled = false; this.scene.add(this.snow.mesh);
    }
  }

  spreadSand(x0) {
    const t = this.terrain; const x1 = x0 + 12;
    t.setSurface(x0, x1, 'sand');
    const m = this.addRoad(Math.floor(x0 / t.dx), Math.ceil(x1 / t.dx), 'sand'); m.position.y = 0.02;
    for (let i = 0; i < 40; i++) this.fx.emit(x0 + Math.random() * 12, t.height(x0) + 1.5, (Math.random() - 0.5) * 4, 0, 1 + Math.random(), 0, '#c9a66b', 0.35, 1.0, 1.0);
  }

  // Ghost of the previous try (a different setup), so the child sees the fair test play out side by side.
  setGhost(pts) {
    if (this.ghost) { this.scene.remove(this.ghost.g); this.ghost = null; }
    if (!pts || pts.length < 2) return;
    const mat = new MeshBasicMaterial({ color: '#dfefff', transparent: true, opacity: 0.32, depthWrite: false });
    const g = new Group(), body = this.jeep.clone(true), wh = this.wheels.map(w => w.group.clone(true));
    for (const o of [body, ...wh]) o.traverse(m => { if (m.material) m.material = mat; });
    g.add(body, ...wh); this.scene.add(g);
    this.ghost = { g, body, wh, pts, mat };
  }
  updateGhost(t, J) {
    const G = this.ghost; if (!G) return; const p = G.pts; let i = 0; while (i < p.length - 2 && p[i + 1][0] < t) i++;
    const a = p[i], b = p[i + 1], k = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-3, b[0] - a[0]))), x = a[1] + (b[1] - a[1]) * k;
    const tr = this.terrain, ang = Math.atan(tr.slope(x)), jp = this.jeep.position, ja = this.jeep.rotation.z;
    const lift = jp.y - tr.height(jp.x), cA = Math.cos(ang), sA = Math.sin(ang), cJ = Math.cos(-ja), sJ = Math.sin(-ja);
    const ox = x + (jp.x - J.x), oy = tr.height(x) + Math.max(0.6, Math.min(1.3, lift)), z = -1.6;
    G.body.position.set(ox, oy, z); G.body.rotation.z = ang;
    G.wh.forEach((w, n) => { const src = this.wheels[n].group.position, dx = src.x - jp.x, dy = src.y - jp.y, lx = dx * cJ - dy * sJ, ly = dx * sJ + dy * cJ;
      w.position.set(ox + lx * cA - ly * sA, oy + lx * sA + ly * cA, z); w.rotation.z = this.wheels[n].group.rotation.z; });
    G.x = x; G.mat.opacity = 0.3 * Math.min(1, Math.abs(x - J.x) / 2.5 + 0.2);
  }
  // Friction vision: fade the painted world to a cool blueprint tone so forces and grip pop.
  setVision(on) {
    this.scienceView = on; this.visionOn = on;
    if (on) this.patchScene();
    VISION.value = on ? 0.8 : 0;
    if (this.scene.fog) { if (!this.fog0) this.fog0 = this.scene.fog.color.clone(); this.scene.fog.color.copy(this.fog0); if (on) this.scene.fog.color.lerp(new Color('#8ea3ba'), 0.6); }
    if (this.scene.background && this.scene.background.isColor) { if (!this.bg0) this.bg0 = this.scene.background.clone(); this.scene.background.copy(this.bg0); if (on) this.scene.background.lerp(new Color('#8ea3ba'), 0.6); }
  }
  // Lesson focus: while a discovery step is on screen, scenery (grass, houses, flags, signs, weather)
  // steps out, and the hills and sky go grey and dark. The road, jeep and tyres keep full colour,
  // so the eye lands on the tyre, the road it grips and the bright force arrows.
  setFocus(on) { this.focusOn = !!on; if (on) this.patchScene(); }
  // Give each scene material the shared desaturate/dim uniforms, once. Arrows, grip rings and the
  // angle wedge are never touched; the jeep and wheels are never greyed; the road greys only for
  // friction vision, never for focus.
  patchScene() {
    const skip = new Set(); for (const a of this.arrowList || []) { skip.add(a.mat); skip.add(a.outline); } for (const w of this.wheels || []) skip.add(w.ring.material); if (this.wedge) skip.add(this.wedge.material); if (this.angle) skip.add(this.angle.material);
    const subj = new Set(), road = new Set();
    for (const o of [this.jeep, ...(this.wheels || []).flatMap(w => [w.group, w.twin])]) if (o) o.traverse(m => { if (m.material) [].concat(m.material).forEach(x => subj.add(x)); });
    for (const r of this.roadMeshes || []) [].concat(r.material).forEach(x => road.add(x));
    this.scene.traverse(o => { const ms = o.material ? [].concat(o.material) : []; for (const m of ms) {
      if (skip.has(m) || subj.has(m) || m.userData.vpatched || !/^(MeshToon|MeshBasic|MeshLambert|Sprite|Points|LineBasic)Material$/.test(m.type)) continue;
      const prev = m.onBeforeCompile, f = road.has(m) ? ZERO : FOCUS; m.userData.vpatched = true;
      m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.uVision = VISION; sh.uniforms.uFocus = f;
        sh.fragmentShader = 'uniform float uVision;\nuniform float uFocus;\n' + sh.fragmentShader.replace(/}\s*$/, '  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.8, 0.88, 1.0), max(uVision, uFocus * 0.85)) * (1.0 - uFocus * 0.42);\n}'); };
      m.customProgramCacheKey = () => 'vision2'; m.needsUpdate = true; } });
  }
  // Ease focus in and out, and hide the clutter once the fade is under way.
  updateFocus() {
    const dt = this.realDt || 1 / 60;
    this.focusK += ((this.focusOn ? 1 : 0) - this.focusK) * Math.min(1, dt * 4);
    if (this.focusK < 0.002) this.focusK = 0;
    FOCUS.value = this.focusK;
    const vis = this.scienceView ? 0.82 : 0;
    for (const p of [this.far, this.mid]) if (p) { const u = p.material.uniforms; u.desat.value = Math.max(vis, this.focusK * 0.9); u.tint.value.setScalar(1 - this.focusK * 0.45); u.blur.value = this.focusK; }
    const hide = this.focusOn && this.focusK > 0.3;
    if (hide !== this.clutterHidden) {
      this.clutterHidden = hide;
      const list = [...(this.clutter || []), ...(this.ghost ? [this.ghost.g] : [])];
      for (const o of list) { if (hide) { o.userData.fv = o.visible; o.visible = false; } else if (o.userData.fv !== undefined) { o.visible = o.userData.fv; delete o.userData.fv; } }
    }
    if (this.clutterHidden && this.bird) this.bird.visible = false;
  }
  // ---------- per frame ----------
  update(dt, J, input) {
    this.time += dt; WIND.value = this.time;
    const t = this.terrain;
    this.updateBird(dt, J); this.updateFocus();
    // Jeep body.
    this.jeep.position.set(J.x, J.y, 0); this.jeep.rotation.z = J.a;
    const comShift = -(J.comShift || 0) + (J.bodyOffset || 0); /* body origin = COM - comShift + bodyOffset, as in physics */ this.jeep.position.x += Math.cos(J.a) * comShift; this.jeep.position.y += Math.sin(J.a) * comShift;
    J.wheels.forEach((w, i) => {
      const W = this.wheels[i];
      for (const z of [0]) W.group.position.set(w.cx, w.cy, 0.98);
      W.group.rotation.z = -w.spin;
      W.glow.material.opacity = Math.min(0.9, w.heat * 1.4);
      W.ring.visible = !!this.scienceView && w.contact;
      if (W.ring.visible) { const u = w.slipping ? 1.2 : w.Fmax > 0 ? Math.min(1.2, Math.abs(w.F) / w.Fmax) : 0; W.ring.material.color.set(u > 1 ? '#e5483b' : u > 0.8 ? '#f2a33a' : '#1fa463'); const p = 1 + (u > 1 ? Math.sin(this.time * 18) * 0.06 : 0); W.ring.scale.setScalar(p); }
      if (!W.twin) { W.twin = W.group.clone(); this.scene.add(W.twin); }
      W.twin.position.set(w.cx, w.cy, -0.98); W.twin.rotation.z = -w.spin;
      // Wheel effects.
      if (w.contact && i === 0) {
        const slip = Math.abs(w.vs || 0);
        if (w.slipping && slip > 0.8) this.emitSurface(w, slip, J);
        else if (Math.abs(J.speed) > 4 && Math.random() < 0.15) this.emitSurface(w, 0.4, J, true);
      }
    });
    const gx = J.x, gy = t.height(gx); this.shadow.position.set(gx, gy + 0.04, 0); const air = J.y - gy; this.shadow.material.opacity = Math.max(0, 0.24 - air * 0.03);
    // Flags wave.
    const p = this.flags.mesh.geometry.attributes.position, b = this.flags.base, tt = this.time;
    for (let i = 0; i < p.count; i++) { const k = i * 4, lower = b[k + 3]; const w = Math.sin(tt * 4 + b[k] * 1.3) * 0.18 * lower; p.setXYZ(i, b[k] + w * 0.6, b[k + 1] + Math.abs(w) * 0.3 * lower, b[k + 2] + w); }
    p.needsUpdate = true;
    // Fuel cans bob.
    for (const c of this.cans) if (!c.taken) { c.m.position.y = t.height(c.x) + 0.75 + Math.sin(this.time * 3 + c.x) * 0.12; c.m.rotation.y = Math.sin(this.time * 2) * 0.4; }
    // Gates.
    for (const g of this.gates) {
      g.open += (g.target - g.open) * Math.min(1, dt * (g.kind === 'yak' ? 0.8 : 3));
      if (g.arm) g.arm.rotation.x = -g.open * 1.45;
      if (g.kind === 'yak') { const gx = g.x + 4 - g.open * 1.5; g.m.position.set(gx, t.height(gx) + this.hillRise(gx, 0.6 - g.open * 7) * Math.min(1, g.open * 1.4) - 0.05 + (g.target ? Math.abs(Math.sin(this.time * 6)) * 0.06 : 0), 0.6 - g.open * 7); g.m.scale.x = g.target ? -1 : 1; }
    }
    this.updateWeather(dt, J);
    this.fx.update(dt, -4);
    this.updateArrows(J, dt);
    this.updateCamera(dt, J);
  }

  emitSurface(w, slip, J, light) {
    const s = w.surf, col = { dry: '#cfcac0', wet: '#c8d6df', mud: '#6b4f35', gravel: '#9b8a70', snow: '#ffffff', ice: '#e8f6fb', sand: '#c9a66b', oil: '#3a3d44' }[s] || '#ccc';
    const n = light ? 1 : Math.min(4, 1 + Math.floor(slip / 2));
    for (let k = 0; k < n; k++) {
      const back = -Math.cos(J.a) * (2 + Math.random() * 3) * (light ? 0.6 : 1);
      this.fx.emit(w.gx - 0.2, w.gy + 0.15, (Math.random() - 0.5) * 2.2, back, 1.2 + Math.random() * 2.4, (Math.random() - 0.5) * 1.2, col, light ? 0.5 : 0.7 + Math.random() * 0.5, light ? 0.5 : 0.9, s === 'dry' ? 2.2 : 1.4);
    }
  }

  updateWeather(dt, J) {
    const cx = this.camera.position.x;
    if (this.rain) {
      const a = this.rain.mesh.geometry.attributes.position;
      this.rain.seeds.forEach((s, i) => { s[1] -= dt * 22; if (s[1] < -2) s[1] += 30; const x = cx + s[0], y = J.y - 4 + s[1], z = s[2]; a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x - 0.12, y + 0.9, z); });
      a.needsUpdate = true;
    }
    if (this.snow) {
      const a = this.snow.mesh.geometry.attributes.position;
      this.snow.seeds.forEach((s, i) => { s[1] -= dt * 1.6; if (s[1] < -4) s[1] += 30; const x = cx + s[0] + Math.sin(this.time * 0.8 + s[3]) * 1.2, y = J.y - 4 + s[1], z = s[2]; a.setXYZ(i, x, y, z); });
      a.needsUpdate = true;
    }
  }

  // Force arrows. Science view shows N, F, W; a discovery lens chooses its own set, adds labels
  // (crisp HTML tags pinned to the arrows), the slope angle and a spotlight on what matters.
  updateArrows(J, dt = 1 / 60) {
    const L = this.lens, sc = 1 / 4000, kN = v => (Math.abs(v) / 1000).toFixed(1) + ' kN';
    const want = k => L ? L.arrows.includes(k) : this.scienceView && ['N', 'F', 'W', 'L'].includes(k);
    const VT = { F: 1, W: 1, N0: 1 }; const tags = {}; const tag = (k, x, y, text, color, side = 'r') => { if (L || (this.scienceView && VT[k])) tags[k] = { x, y, text, color, side }; };
    const show = (a, on) => { if (on && !a.g.visible) a.reset(); a.g.visible = on; };
    const rw = J.wheels[0], K = L ? ({ wide: 1.8, jeep: 1.3 }[L.spot] || 1) : 1;
    const close = L && (L.spot === 'tyre' || L.spot === 'hub'), cap = close ? 2.0 : 2.6; // keep the close-up's arrows and labels on screen
    // Same on-screen thickness at any zoom: shaft about 1.1% of the screen height (6 to 11 px).
    const el = this.renderer.domElement, H = el.clientHeight || innerHeight, D = Math.max(2, this.camera.position.z - 1.8);
    const visH = 2 * D * Math.tan(this.camera.fov * Math.PI / 360), px = Math.max(6, Math.min(11, H * 0.011));
    const thick = px / H * visH / 0.1 / K;
    for (const a of this.arrowList) { a.g.scale.setScalar(K); a.thick(thick); }
    J.wheels.forEach((w, i) => {
      const N = this.arrows.N[i], F = this.arrows.F[i];
      const focus = !L || (L.focus || 0) === i;
      show(N, want('N') && w.contact && (!L || L.bothN || focus)); show(F, want('F') && w.contact && focus);
      if (!w.contact) return;
      const up = Math.atan2(w.tx, -w.ty), fwd = Math.atan2(w.ty, w.tx), back = fwd + Math.PI, dirF = w.F >= -50 ? fwd : back;
      if (N.g.visible) { const len = Math.min(2.2, w.N / 7500); N.g.position.set(w.gx, w.gy, 1.8); N.set(len, up); tag('N' + i, w.gx, w.gy + (len + 0.35) * K, (L && L.bothN ? (i ? 'Front' : 'Rear') + ' pressed ' : 'Pressed down ') + kN(w.N), '#0ea5e9', 'c'); }
      if (F.g.visible) {
        const fl = Math.min(L ? cap : 3.2, Math.abs(w.F) * sc * (L ? 1.0 : 1.4));
        F.g.position.set(w.gx, w.gy + 0.04, 1.86); F.set(fl, dirF);
        const sl = w.slipping && Math.abs(w.vs || 0) > 0.6; F.mat.color.set(sl ? '#f04438' : '#16b364');
        tag(!L && i ? 'F1' : 'F', w.gx + Math.cos(dirF) * (fl + 0.45) * K, w.gy + 0.04 + Math.sin(dirF) * (fl + 0.45) * K - 0.25 * K, ((L && L.fLabel) || (sl ? 'Sliding friction' : 'Friction')) + ' ' + kN(w.F), sl ? '#f04438' : '#16b364', Math.cos(dirF) >= 0 ? 'r' : 'l');
      }
    });
    const P = this.arrows.P, Lm = this.arrows.L, W = this.arrows.W, S = this.arrows.S, R = this.arrows.R;
    show(P, !!L && want('P') && rw.contact); show(Lm, want('L') && rw.contact);
    if (rw.contact) {
      const fwd = Math.atan2(rw.ty, rw.tx), back = fwd + Math.PI, dirF = rw.F >= -50 ? fwd : back;
      if (P.g.visible) { const pl = Math.max(0.6, Math.min(cap, Math.abs(rw.F) * sc)); P.g.position.set(rw.gx, rw.gy - 0.26 * K, 1.84); P.set(pl, rw.F >= -50 ? back : fwd); tag('P', rw.gx - (pl + 0.5) * K, rw.gy - 0.32 * K, 'Tyre pushes road', '#3d7bff', 'l'); }
      if (Lm.g.visible) { const d = (L && L.limitDir) === 'fwd' ? fwd : dirF, ll = Math.min(cap, rw.Fmax * sc); Lm.g.position.set(rw.gx, rw.gy + 0.04, 1.82); Lm.set(ll, d); tag('L', rw.gx + Math.cos(d) * (ll + 0.45) * K, rw.gy + (Math.sin(d) * (ll + 0.45) + 0.42) * K, 'Grip limit ' + kN(rw.Fmax), '#7b8796', Math.cos(d) >= 0 ? 'r' : 'l'); }
    }
    show(W, want('W'));
    if (W.g.visible) { const wl = Math.min(L ? 3.2 : 1.9, J.mass * 9.81 * sc * 0.9); W.g.position.set(J.x, J.y + 0.2, 1.8); W.set(wl, -Math.PI / 2); tag('W', J.x + 0.2, J.y - wl * K + 0.2, 'Weight ' + kN(J.mass * 9.81), '#64748b', 'r'); }
    const th = Math.atan(this.terrain.slope(J.x)), down = Math.atan2(-Math.sin(th), -Math.cos(th));
    show(S, !!L && want('S')); show(R, !!L && want('R'));
    if (S.g.visible) { const pull = J.mass * 9.81 * Math.sin(th), l2 = Math.max(0.5, Math.min(2.6, Math.abs(pull) * sc)); S.g.position.set(J.x - 0.6, J.y + 0.7, 1.8); S.set(l2, down); tag('S', J.x - 0.6 + Math.cos(down) * (l2 + 0.4) * K, J.y + 0.7 + Math.sin(down) * (l2 + 0.4) * K, 'Slope pull ' + kN(pull), '#9b6bff', 'l'); }
    if (R.g.visible) {
      const fw = J.wheels[1], v = J.speed || 0;
      const roll = (rw.contact ? SURFACES[rw.surf].roll * rw.N : 0) + (fw.contact ? SURFACES[fw.surf].roll * fw.N : 0) + 1.6 * v * v;
      const rl = Math.min(2.6, 0.8 + roll * sc * 5); R.g.position.set(J.x - 2.2, J.y + 0.5, 1.8); R.set(rl, v >= 0 ? down : down + Math.PI);
      tag('R', J.x - 2.2 - (rl + 0.4) * K, J.y + 0.5, 'Friction against motion', '#f04438', 'l');
    }
    for (const a of this.arrowList) if (a.g.visible) a.tick(this.realDt || dt);
    // Slope angle wedge at the rear contact.
    const showA = !!L && L.angle && rw.contact; this.angle.visible = this.wedge.visible = showA;
    if (showA) {
      const p = this.angle.geometry.attributes.position, ox = rw.gx, oy = rw.gy + 0.03, R0 = 3.0, Ra = 2.0;
      let k = 0; const put = (x, y) => { p.setXYZ(k++, x, y, 1.75); };
      put(ox + R0 * Math.cos(th), oy + R0 * Math.sin(th)); put(ox, oy); put(ox + R0, oy);
      for (let j = 0; j <= 30; j++) { const a = th * (1 - j / 30); put(ox + Ra * Math.cos(a), oy + Ra * Math.sin(a)); }
      while (k < 40) put(ox + Ra, oy);
      p.needsUpdate = true; this.angle.geometry.setDrawRange(0, 34);
      const q = this.wedge.geometry.attributes.position;
      for (let j = 0; j < 30; j++) { const a0 = th * j / 30, a1 = th * (j + 1) / 30; q.setXYZ(j * 3, ox, oy, 1.74); q.setXYZ(j * 3 + 1, ox + Ra * Math.cos(a0), oy + Ra * Math.sin(a0), 1.74); q.setXYZ(j * 3 + 2, ox + Ra * Math.cos(a1), oy + Ra * Math.sin(a1), 1.74); }
      q.needsUpdate = true;
      tag('A', ox + Ra + 0.35, oy - 0.35, `${Math.round(Math.abs(th) * 180 / Math.PI)}° slope`, '#d99a12', 'r');
    }
    this.tagData = tags;
    // Spotlight target for the overlay.
    if (L) {
      const f = L.spot || 'tyre';
      // The lit circle covers the tyre and its arrows (world units), so the arrows are never in the dark.
      this.spotPt = f === 'tyre' ? new Vector3(rw.gx + 0.2, rw.gy + 0.3, 1.8) : f === 'hub' ? new Vector3(rw.cx + 0.3, rw.cy, 1.8) : new Vector3(J.x, J.y + 0.4, 1.0);
      this.spotRw = f === 'wide' ? 5.2 : f === 'jeep' ? 3.4 : f === 'hub' ? 1.4 : 2.3;
    } else this.spotPt = null;
  }

  // Screen position (CSS px) of a world point.
  toScreen(x, y, z) {
    const v = new Vector3(x, y, z).project(this.camera), el = this.renderer.domElement;
    return [(v.x + 1) / 2 * el.clientWidth, (1 - v.y) / 2 * el.clientHeight];
  }

  // ---------- camera director ----------
  setShot(mode, opts = {}) { this.director = { mode, t: 0, ...opts }; }
  // A hard landing: the camera dips and springs back (strength 0..1).
  impact(k = 0.5) { this.dipV = (this.dipV || 0) - k * 5; }

  updateCamera(dt, J) {
    const d = this.director, c = this.camState, t = this.terrain; d.t += this.realDt || dt; // real time: shots keep their pace while a lesson slows the game
    const port = this.portrait;
    const speed = J.speed || 0, look = Math.max(-2, Math.min(9, speed * 0.7));
    let tx, ty, x, y, z, fov = port ? 44 : 30;
    if (d.mode === 'intro') {
      // Establishing shot: high and wide over the road ahead, sweeping down to the jeep.
      // With a hazard: first hover over it (so the child knows what is coming), then sweep back to the jeep.
      const H = this.hazard, hold = H && !this.reduceMotion ? 1.7 : 0, f0 = fov;
      if (hold) {
        // Hover over the hazard, drifting slowly, then sweep continuously from there to the jeep.
        const hx = H.x, hy = t.height(hx), p = Math.min(1, d.t / hold);
        const A = { tx: hx + 1, ty: hy + 0.8, x: hx - 5 + p * 2, y: hy + 4.2, z: 15 - p * 2, fov: 32 };
        const k = Math.max(0, Math.min(1, (d.t - hold) / 3.2)), e = k * k * (3 - 2 * k);
        tx = MathUtils.lerp(A.tx, J.x + 4, e); ty = MathUtils.lerp(A.ty, J.y + 1.2, e);
        x = MathUtils.lerp(A.x, J.x - 4, e); y = MathUtils.lerp(A.y + Math.sin(e * Math.PI) * 6, J.y + 3.4, e); z = MathUtils.lerp(A.z + Math.sin(e * Math.PI) * 10, port ? 27 : 19, e);
        fov = MathUtils.lerp(A.fov, f0, e);
      } else {
        const k = this.reduceMotion ? 1 : Math.min(1, d.t / 4.2), e = k * k * (3 - 2 * k);
        const ax = J.x + 70, ay = t.height(Math.min(t.length, J.x + 70)) + 18;
        tx = MathUtils.lerp(ax, J.x + 4, e); ty = MathUtils.lerp(ay - 8, J.y + 1.2, e);
        x = MathUtils.lerp(J.x + 20, J.x - 4, e); y = MathUtils.lerp(ay + 14, J.y + 3.4, e); z = MathUtils.lerp(70, port ? 27 : 19, e);
        fov = MathUtils.lerp(38, f0, e);
      }
    } else if (d.mode === 'slipcam') {
      // Push in on the driving wheel while time slows.
      const w = J.wheels[0], k = Math.min(1, d.t / 0.5);
      tx = w.gx + 0.4; ty = w.gy + 0.6; x = MathUtils.lerp(c.x, w.gx - 2.5, k * 0.2); y = w.gy + 1.6; z = MathUtils.lerp(c.z, port ? 11 : 8, k * 0.2);
      x = c.x + (w.gx - 3 - c.x) * 0.15; y = c.y + (w.gy + 1.4 - c.y) * 0.15; z = c.z + ((port ? 11 : 8) - c.z) * 0.12; fov = 30;
      this.camera.position.set(x, y, z); this.camera.lookAt(tx, ty, 0); Object.assign(c, { x, y, z }); this.camera.fov = fov; this.camera.updateProjectionMatrix(); return;
    } else if (d.mode === 'lens') {
      // Discovery close-up. The focus decides how far we zoom: the tyre's contact patch, the hub, the jeep, or the whole slope.
      const w = J.wheels[0].contact ? J.wheels[0] : { gx: J.x - 1.3, gy: J.y - 1, cx: J.x - 1.3, cy: J.y - 0.6 };
      const f = (this.lens && this.lens.spot) || 'tyre';
      // Keep the focus a little below the middle: the card sits above it, the pedals below.
      // Tyre and hub: a close, nearly side-on shot, so the arrows read flat and true.
      // Distance adapts to the screen shape so the arrows and their labels (about 3.4 m either side) always fit.
      const zc = Math.max(8.2, Math.min(16, 0.98 + 12.7 / Math.max(0.4, this.camera.aspect)));
      if (f === 'tyre') { tx = w.gx + 0.5; ty = w.gy + 0.75; z = zc; x = tx - 0.35; y = ty + 0.3; }
      else if (f === 'hub') { tx = w.cx + 0.3; ty = w.cy + 0.35; z = zc - 0.6; x = tx - 0.3; y = ty + 0.25; }
      else if (f === 'jeep') { tx = J.x + 0.6; ty = J.y + 1.5; z = port ? 21 : 16; x = tx - 1.2; y = ty + 0.35; }
      else { tx = J.x + 1.2; ty = J.y + 2.4; z = port ? 28 : 22; x = tx - 1.2; y = ty + 0.35; }
      fov = 30;
      // Arrive on an arc: start wide and to the side, then swing round onto the tyre.
      if (!this.reduceMotion) { const a = 1 - smooth(0, 1.2, d.t); x -= 3.2 * a; z += 5 * a; y += 1.4 * a; }
    } else if (d.mode === 'lenswide') {
      tx = J.x + 1.4 + look * 0.4; ty = J.y + 2.9; x = J.x - 1.2 + look * 0.3; y = J.y + 3.6; z = port ? 25 : 19; fov = 30;
    } else if (d.mode === 'hero') {
      // A discovery moment: slow motion, a low camera beside the driving wheel, gently dollying round it.
      const w = J.wheels[0], a = Math.min(1, d.t / 2.2);
      tx = w.gx + 0.6; ty = w.gy + 0.7; x = w.gx - 3.4 + a * 2.6; y = w.gy + 0.75; z = 6.8 - a * 0.8; fov = 34;
    } else if (d.mode === 'finish') {
      const a = d.t * 0.35; tx = J.x; ty = J.y + 1.2; x = J.x + Math.sin(a) * 14 - 4; z = 10 + Math.cos(a) * 8 + 6; y = J.y + 3 + Math.sin(d.t * 0.5);
    } else if (d.mode === 'fail') {
      tx = J.wheels[0].gx; ty = J.y + 0.6; x = J.x - 4; y = J.y + 2.5; z = port ? 16 : 13;
    } else if (d.mode === 'menu') {
      const a = this.time * 0.08; tx = J.x + 9; ty = J.y + 5.5; x = J.x - 5 + Math.sin(a) * 4; y = J.y + 2.4 + Math.sin(a * 1.3) * 0.5; z = 24 + Math.cos(a) * 3; // low, looking up: the jeep below, mountains and sky behind the title
    } else {
      // Drive: a low 3/4 chase view, leading in the direction of travel, widening with speed and air.
      const air = Math.max(0, J.y - t.height(J.x) - 1.2);
      tx = J.x + look + 2.6; ty = J.y + 1.9 + air * 0.3;
      x = J.x - 4 + look * 0.6; y = J.y + 3.6 + air * 0.4; z = (port ? 27 : 19) + Math.abs(speed) * 0.35 + air * 1.5;
      fov += Math.min(5, Math.abs(speed) * 0.45); // a touch wider at speed: the climb feels faster
      // Read the road ahead: look up the hill before a climb, down before a dip; drop the camera
      // on climbs so the slope looks as steep as it feels.
      const sl = Math.atan(t.slope(Math.min(t.length, J.x + 4))), ah = t.height(Math.min(t.length, Math.max(0, J.x + 14))) - J.y;
      ty += MathUtils.clamp(ah * 0.3, -1.5, 3); y += MathUtils.clamp(ah * 0.12, -1, 1.2) - Math.max(0, sl) * 2.4;
      // Wheelspin: ease in towards the spinning wheel so the slip is the centre of attention.
      const w0 = J.wheels[0], slip = w0.contact && w0.slipping && Math.abs(w0.vs || 0) > 1 ? 1 : 0;
      this.slipK = (this.slipK || 0) + (slip - (this.slipK || 0)) * Math.min(1, dt * (slip ? 2.5 : 1.5));
      z -= this.slipK * 4; tx -= this.slipK * 1.6; ty -= this.slipK * 0.6;
      if (slip && !this.reduceMotion) this.shake = Math.max(this.shake, 0.06);
      // Stopped (at a flagman, or thinking): a slow drift so the scene never freezes.
      if (!this.reduceMotion && Math.abs(speed) < 0.3) { x += Math.sin(this.time * 0.35) * 0.7; y += Math.sin(this.time * 0.27) * 0.25; }
      const lean = MathUtils.clamp((J.a - Math.atan(t.slope(J.x))) * 0.22, -0.03, 0.03); // follow the jeep rocking over bumps
      this.rollT = this.reduceMotion ? 0 : MathUtils.clamp(-sl * 0.12 + lean, -0.07, 0.07);
    }
    if (d.mode !== 'drive') this.rollT = 0;
    const k = d.mode === 'intro' || (this.reduceMotion && d.t < 0.05) ? 1 : Math.min(1, (this.realDt || dt) * (d.mode === 'lens' ? 2.6 : d.mode === 'hero' ? 3.6 : 3.2));
    c.x += (x - c.x) * k; c.y += (y - c.y) * k; c.z += (z - c.z) * k; c.tx += (tx - c.tx) * k; c.ty += (ty - c.ty) * k; c.fov += (fov - c.fov) * k;
    const sh = this.reduceMotion ? 0 : this.shake; this.shake *= Math.pow(0.02, dt);
    this.camera.position.set(c.x + (Math.random() - 0.5) * sh, c.y + (Math.random() - 0.5) * sh, c.z);
    // Landing spring.
    const rdt = Math.min(0.05, this.realDt || dt);
    this.dipV = (this.dipV || 0) + (-60 * (this.dip || 0) - 9 * (this.dipV || 0)) * rdt; this.dip = (this.dip || 0) + this.dipV * rdt;
    if (this.reduceMotion) this.dip = this.dipV = 0;
    this.camera.position.y += this.dip;
    this.camera.lookAt(c.tx, c.ty + this.dip * 0.4, 0);
    // A slight tilt that follows the road's slope (eased; never more than about 3°).
    this.roll = (this.roll || 0) + ((this.rollT || 0) - (this.roll || 0)) * Math.min(1, rdt * 2); this.camera.rotateZ(this.roll);
    this.camera.fov = c.fov; this.camera.updateProjectionMatrix();
  }

  render() {
    const r = this.renderer, cx = this.camera.position.x;
    // Parallax: the far plate barely moves, the mid plate moves more.
    if (this.far) {
      this.far.material.uniforms.offset.value = cx * 0.0004; this.far.material.uniforms.scale.value = 1;
      const mu = this.mid.material.uniforms; mu.offset.value = cx * 0.0022; mu.scale.value = 0.75;
      this.mid.position.y = -0.12 + (this.portrait ? 0.1 : 0) - (this.camera.position.y - this.terrain.height(cx)) * 0.004;
    }
    r.clear(); r.render(this.bgScene, this.bgCam); r.clearDepth(); r.render(this.scene, this.camera);
  }

  dispose() {
    if (!this.scene) return;
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map && m.map !== this.atlasTex) m.map.dispose(); m.dispose(); }); } });
    this.scene = null;
  }
}
