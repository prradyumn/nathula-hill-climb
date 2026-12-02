// A stylised Sikkim taxi jeep (two-tone, roof luggage under a blue tarp, khada on the
// bull bar, prayer flags to the aerial). Built in code from one extruded side profile
// with real wheel arches, plus a hand-painted canvas skin, so it stays tiny and crisp.
// Body coordinates: x forward, y up, z across. Wheels sit at x = ±1.30, y = -0.64 (radius 0.40),
// which is where the physics puts them at rest.
import {
  BackSide, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry,
  DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshToonMaterial,
  NearestFilter, Path, PlaneGeometry, SRGBColorSpace, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3
} from 'three';
import { mergeGeometries } from 'three';
import { Matrix4 } from 'three';

// Fewer draw calls: merge the static meshes under `root` that share a material into one mesh each.
// Parts in `skip` (and their children) stay separate because they are shown, hidden or animated on their own.
export function mergeStatic(root, skip = []) {
  root.updateMatrixWorld(true); const inv = new Matrix4().copy(root.matrixWorld).invert(), groups = new Map();
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    for (let p = o; p && p !== root; p = p.parent) if (skip.includes(p)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid + '|' + Object.keys(g.attributes).sort().join(',');
    if (!groups.has(key)) groups.set(key, { mat: o.material, geos: [], meshes: [] });
    const e = groups.get(key); e.geos.push(g); e.meshes.push(o);
  });
  for (const e of groups.values()) {
    if (e.meshes.length < 2) continue;
    const merged = mergeGeometries(e.geos, false); if (!merged) continue;
    for (const m of e.meshes) m.parent.remove(m);
    root.add(new Mesh(merged, e.mat));
  }
  return root;
}

export function toonGradient() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 1;
  const g = c.getContext('2d');
  ['#9a9aa2', '#c9c9cf', '#eeeeee', '#ffffff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
  const t = new CanvasTexture(c); t.minFilter = t.magFilter = NearestFilter; t.generateMipmaps = false;
  return t;
}

const WX = 1.30, WY = -0.64, ARCH = 0.58, BELT = 0.40, ROOF = 1.16;
const RED = '#c63f2c', RED_DK = '#8f2a1f', CREAM = '#f4ead4', INK = '#1e2a3a';
const BOX = { x0: -2.35, x1: 2.35, y0: -1.3, y1: 1.4 };

function bodyShape() {
  const a0 = Math.asin((-0.50 - WY) / ARCH); // arch meets the sill line
  const s = new Shape();
  s.moveTo(-2.12, -0.30);
  s.quadraticCurveTo(-2.12, -0.50, -1.98, -0.50);
  s.absarc(-WX, WY, ARCH, Math.PI - a0, a0, true);
  s.lineTo(WX - Math.cos(a0) * ARCH, -0.50);
  s.absarc(WX, WY, ARCH, Math.PI - a0, a0, true);
  s.lineTo(2.04, -0.50);
  s.quadraticCurveTo(2.20, -0.50, 2.20, -0.34);
  s.lineTo(2.20, 0.10);
  s.quadraticCurveTo(2.20, 0.24, 2.04, 0.26);
  s.lineTo(0.86, 0.36);
  s.lineTo(0.78, 0.40);
  s.lineTo(0.44, 1.08);
  s.quadraticCurveTo(0.39, ROOF, 0.26, ROOF);
  s.lineTo(-1.90, ROOF);
  s.quadraticCurveTo(-2.07, ROOF, -2.09, 1.0);
  s.lineTo(-2.104, BELT + 0.03); s.lineTo(-2.106, BELT - 0.01); // hard colour break at the belt line
  s.lineTo(-2.12, -0.30);
  return s;
}

// Hand-painted side skin, drawn in the same coordinates as the profile.
function paintSkin() {
  const W = 1024, H = 600, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const X = x => (x - BOX.x0) / (BOX.x1 - BOX.x0) * W, Y = y => H - (y - BOX.y0) / (BOX.y1 - BOX.y0) * H, S = v => v / (BOX.x1 - BOX.x0) * W;
  // Two-tone body: red below the belt, cream above, soft shading top to bottom.
  let gr = g.createLinearGradient(0, Y(BELT), 0, Y(-0.55)); gr.addColorStop(0, '#d9503a'); gr.addColorStop(0.55, RED); gr.addColorStop(1, RED_DK);
  g.fillStyle = gr; g.fillRect(0, Y(BELT), W, H - Y(BELT));
  gr = g.createLinearGradient(0, Y(ROOF), 0, Y(BELT)); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#e6dac0');
  g.fillStyle = gr; g.fillRect(0, 0, W, Y(BELT));
  // Shoulder highlight and belt pinstripe.
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(0, Y(0.36), W, S(0.035));
  g.fillStyle = INK; g.fillRect(0, Y(BELT) - S(0.012), W, S(0.024));
  g.fillStyle = '#f2c230'; g.fillRect(X(-2.2), Y(-0.06), X(2.25) - X(-2.2), S(0.05)); // thin yellow taxi stripe
  // Rocker shadow.
  gr = g.createLinearGradient(0, Y(-0.30), 0, Y(-0.52)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,10,8,0.45)');
  g.fillStyle = gr; g.fillRect(0, Y(-0.30), W, S(0.25));
  // Door seams and handles.
  g.strokeStyle = 'rgba(30,20,20,0.55)'; g.lineWidth = 2.2;
  for (const x of [0.74, -0.55, -1.78]) { g.beginPath(); g.moveTo(X(x), Y(-0.46)); g.lineTo(X(x + (x > 0 ? -0.04 : 0)), Y(1.08)); g.stroke(); }
  g.beginPath(); g.moveTo(X(-0.55), Y(-0.46)); g.lineTo(X(0.74), Y(-0.46)); g.stroke();
  g.fillStyle = '#2a2f36';
  for (const x of [0.02, -1.30]) { g.beginPath(); g.roundRect(X(x), Y(0.27), S(0.26), S(0.06), S(0.03)); g.fill(); }
  // Windows with dark frames, glass gradient, reflections and passengers.
  const wins = [
    [[0.10, 0.50], [0.68, 0.50], [0.38, 1.06], [0.10, 1.06]],
    [[-1.02, 0.50], [-0.06, 0.50], [-0.06, 1.06], [-1.02, 1.06]],
    [[-1.96, 0.50], [-1.16, 0.50], [-1.16, 1.06], [-1.94, 1.06]]
  ];
  const poly = (pts, pad = 0) => { g.beginPath(); pts.forEach(([x, y], i) => { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length; const px = X(x + Math.sign(x - cx) * pad), py = Y(y + Math.sign(y - cy) * pad); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); };
  for (const w of wins) { poly(w, 0.045); g.fillStyle = INK; g.fill(); }
  wins.forEach((w, i) => {
    g.save(); poly(w); g.clip();
    gr = g.createLinearGradient(0, Y(1.06), 0, Y(0.5)); gr.addColorStop(0, '#7fa9c4'); gr.addColorStop(1, '#2b4a62'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // Passengers: driver with a woollen cap; a child behind.
    const person = (x, y, r, cap, coat) => {
      g.fillStyle = coat; g.beginPath(); g.ellipse(X(x), Y(y - r * 2.1), S(r * 1.7), S(r * 1.5), 0, Math.PI, 0); g.fill();
      g.fillStyle = '#c08560'; g.beginPath(); g.arc(X(x), Y(y), S(r), 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a1d16'; g.beginPath(); g.arc(X(x + r * 0.45), Y(y + r * 0.1), S(r * 0.12), 0, 7); g.fill();
      g.fillStyle = cap; g.beginPath(); g.arc(X(x), Y(y + r * 0.15), S(r * 1.02), Math.PI, 0); g.fill();
      g.fillStyle = '#f2c230'; g.fillRect(X(x - r), Y(y + r * 0.2), S(r * 2), S(r * 0.22));
      g.beginPath(); g.arc(X(x), Y(y + r * 1.15), S(r * 0.28), 0, 7); g.fill();
    };
    if (i === 0) person(0.30, 0.74, 0.12, '#c63f2c', '#2f6fd0');
    if (i === 1) person(-0.55, 0.70, 0.10, '#2f9a4a', '#e07a2e');
    // Reflection streaks.
    g.fillStyle = 'rgba(255,255,255,0.30)';
    g.beginPath(); g.moveTo(X(w[0][0] + 0.10), Y(0.5)); g.lineTo(X(w[0][0] + 0.32), Y(0.5)); g.lineTo(X(w[0][0] + 0.62), Y(1.06)); g.lineTo(X(w[0][0] + 0.40), Y(1.06)); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.moveTo(X(w[0][0] + 0.40), Y(0.5)); g.lineTo(X(w[0][0] + 0.47), Y(0.5)); g.lineTo(X(w[0][0] + 0.77), Y(1.06)); g.lineTo(X(w[0][0] + 0.70), Y(1.06)); g.fill();
    g.restore();
  });
  // Side indicator, small plate-style decal and mud splashes behind the wheels.
  g.fillStyle = '#f29a2e'; g.beginPath(); g.roundRect(X(1.86), Y(0.20), S(0.16), S(0.07), S(0.03)); g.fill();
  g.fillStyle = CREAM; g.font = `900 ${S(0.13)}px Nunito, sans-serif`; g.textAlign = 'center'; g.fillText('SK · TAXI', X(-0.02), Y(0.08));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const wx of [-WX, WX]) for (let k = 0; k < 70; k++) {
    const a = Math.PI * (0.95 + rnd() * 0.9), r = ARCH + 0.02 + rnd() * 0.22, x = wx + Math.cos(a) * r * (a > Math.PI * 1.5 ? 1 : 1.15), y = WY + Math.sin(a) * r * -1 * -1;
    if (y > 0.05 || y < -0.52) continue;
    g.fillStyle = `rgba(${90 + rnd() * 30 | 0},${62 + rnd() * 20 | 0},${40},${0.35 + rnd() * 0.4})`;
    g.beginPath(); g.arc(X(x), Y(y), S(0.008 + rnd() * 0.025), 0, 7); g.fill();
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  t.repeat.set(1 / (BOX.x1 - BOX.x0), 1 / (BOX.y1 - BOX.y0)); t.offset.set(-BOX.x0 / (BOX.x1 - BOX.x0), -BOX.y0 / (BOX.y1 - BOX.y0));
  return t;
}

// Colour the extruded walls (bonnet, roof, faces, arch insides) per vertex.
function colourWalls(geo) {
  const p = geo.attributes.position, col = [], c = new Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const inArch = Math.hypot(Math.abs(x) - WX, y - WY) < ARCH + 0.1 && y < -0.3;
    c.set(inArch ? '#16191d' : y < -0.46 ? '#2a2d33' : y > BELT + 0.02 ? CREAM : RED);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
}

function quad(a, b, c, d) { // two triangles a-b-c-d
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g;
}

export function buildJeep(grad) {
  const T = (color, extra = {}) => new MeshToonMaterial({ color, gradientMap: grad, ...extra });
  const dark = T('#24272c'), chrome = T('#dfe4ea'), black = T('#16181b'), glass = T('#4b7593', { emissive: '#10202c' });
  const g = new Group();
  const DEPTH = 1.52;
  // Body: one extrusion with real wheel arches, painted caps + vertex-coloured walls.
  const geo = new ExtrudeGeometry(bodyShape(), { depth: DEPTH, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 14 });
  geo.translate(0, 0, -DEPTH / 2); colourWalls(geo);
  const skin = paintSkin();
  const body = new Mesh(geo, [T('#ffffff', { map: skin }), T('#ffffff', { vertexColors: true })]);
  g.add(body);
  const outline = new Mesh(geo, new MeshBasicMaterial({ color: INK, side: BackSide })); outline.scale.set(1.012, 1.02, 1.03); g.add(outline);
  // Dark wheel wells so you never see through the arches.
  for (const sx of [-1, 1]) {
    const a0 = Math.asin((-0.50 - WY) / ARCH), ws0 = new Shape();
    ws0.absarc(0, 0, ARCH - 0.005, a0, Math.PI - a0, false); ws0.closePath();
    const well = new Mesh(new ExtrudeGeometry(ws0, { depth: DEPTH - 0.06, bevelEnabled: false, curveSegments: 16 }), black);
    well.geometry.translate(0, 0, -(DEPTH - 0.06) / 2); well.position.set(sx * WX, WY, 0); g.add(well);
    // Chunky fender flares.
    const fl = new Shape();
    fl.absarc(0, 0, ARCH + 0.10, a0 - 0.05, Math.PI - a0 + 0.05, false); fl.absarc(0, 0, ARCH - 0.01, Math.PI - a0 + 0.05, a0 - 0.05, true);
    const flare = new Mesh(new ExtrudeGeometry(fl, { depth: DEPTH + 0.26, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 16 }), dark);
    flare.geometry.translate(0, 0, -(DEPTH + 0.26) / 2); flare.position.set(sx * WX, WY, 0); g.add(flare);
  }
  // Running boards.
  for (const z of [-1, 1]) { const rb = new Mesh(new BoxGeometry(1.25, 0.06, 0.2), dark); rb.position.set(0, -0.56, z * 0.9); g.add(rb); }
  // Windscreen glass on the sloped face.
  const n = new Vector3(0.70, 0.36, 0).normalize().multiplyScalar(0.075);
  const ws = new Mesh(quad([0.80 + n.x, 0.42 + n.y, 0.70], [0.80 + n.x, 0.42 + n.y, -0.70], [0.46 + n.x, 1.06 + n.y, -0.64], [0.46 + n.x, 1.06 + n.y, 0.64]), glass);
  ws.material.side = DoubleSide; g.add(ws);
  const wsl = new Mesh(quad([0.79 + n.x * 1.1, 0.48 + n.y * 1.1, 0.40], [0.79 + n.x * 1.1, 0.48 + n.y * 1.1, 0.22], [0.52 + n.x * 1.1, 1.0 + n.y * 1.1, 0.30], [0.52 + n.x * 1.1, 1.0 + n.y * 1.1, 0.48]), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, side: DoubleSide })); g.add(wsl);
  // Front: grille with slats, round headlights with chrome rings, bumper, bull bar, plate, khada.
  const grille = new Mesh(new BoxGeometry(0.05, 0.30, 0.86), black); grille.position.set(2.27, -0.02, 0); g.add(grille);
  for (let i = 0; i < 7; i++) { const s = new Mesh(new BoxGeometry(0.03, 0.26, 0.04), chrome); s.position.set(2.30, -0.02, -0.36 + i * 0.12); g.add(s); }
  const lampMat = new MeshBasicMaterial({ color: '#fff4c8' });
  for (const z of [-0.62, 0.62]) {
    const lamp = new Mesh(new CircleGeometry(0.13, 20), lampMat); lamp.rotation.y = Math.PI / 2; lamp.position.set(2.285, 0.0, z); g.add(lamp);
    const ring = new Mesh(new TorusGeometry(0.14, 0.03, 8, 20), chrome); ring.rotation.y = Math.PI / 2; ring.position.set(2.28, 0.0, z); g.add(ring);
    const ind = new Mesh(new BoxGeometry(0.03, 0.06, 0.12), new MeshBasicMaterial({ color: '#f29a2e' })); ind.position.set(2.28, -0.22, z * 1.1); g.add(ind);
    const tl = new Mesh(new BoxGeometry(0.03, 0.24, 0.12), new MeshBasicMaterial({ color: '#d9463b' })); tl.position.set(-2.21, 0.22, z * 1.08); g.add(tl);
  }
  const fb = new Mesh(new BoxGeometry(0.16, 0.18, 1.86), dark); fb.position.set(2.30, -0.40, 0); g.add(fb);
  const rbmp = new Mesh(new BoxGeometry(0.14, 0.18, 1.80), dark); rbmp.position.set(-2.22, -0.40, 0); g.add(rbmp);
  const plateC = document.createElement('canvas'); plateC.width = 128; plateC.height = 40; const pg = plateC.getContext('2d');
  pg.fillStyle = '#f2c230'; pg.fillRect(0, 0, 128, 40); pg.fillStyle = INK; pg.font = '900 22px Nunito, sans-serif'; pg.textAlign = 'center'; pg.fillText('SK 04 T', 64, 28);
  const pt = new CanvasTexture(plateC); pt.colorSpace = SRGBColorSpace;
  const plate = new Mesh(new PlaneGeometry(0.42, 0.13), new MeshBasicMaterial({ map: pt })); plate.rotation.y = Math.PI / 2; plate.position.set(2.39, -0.40, 0); g.add(plate);
  const bar = (pts, r = 0.035) => { const m = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), 24, r, 8), chrome); g.add(m); return m; };
  for (const z of [-0.72, 0.72]) bar([[2.32, -0.34, z], [2.46, -0.2, z], [2.47, 0.16, z * 0.96], [2.36, 0.30, z * 0.9]]);
  bar([[2.47, 0.12, -0.72], [2.48, 0.14, 0], [2.47, 0.12, 0.72]]);
  bar([[2.47, -0.12, -0.72], [2.48, -0.12, 0], [2.47, -0.12, 0.72]], 0.03);
  // Khada: white silk scarf draped over the bull bar.
  const kh = new Mesh(new TubeGeometry(new CatmullRomCurve3([[2.5, 0.16, -0.55], [2.53, 0.0, -0.3], [2.54, -0.08, 0], [2.53, 0.0, 0.3], [2.5, 0.16, 0.55]].map(p => new Vector3(...p))), 30, 0.035, 6), T('#fbfbf7'));
  kh.scale.set(1, 1, 1); g.add(kh);
  for (const z of [-0.55, 0.55]) { const tail = new Mesh(new BoxGeometry(0.02, 0.34, 0.09), T('#fbfbf7')); tail.position.set(2.51, 0.0, z); tail.rotation.x = z * 0.25; g.add(tail); }
  // Side mirrors.
  for (const z of [-1, 1]) { const arm = new Mesh(new BoxGeometry(0.05, 0.05, 0.16), dark); arm.position.set(0.72, 0.52, z * 0.88); g.add(arm); const mir = new Mesh(new BoxGeometry(0.06, 0.16, 0.10), dark); mir.position.set(0.72, 0.58, z * 0.97); g.add(mir); }
  // Spare wheel on the tailgate with a painted cover.
  const spare = new Mesh(new CylinderGeometry(0.38, 0.38, 0.24, 24), black); spare.rotation.z = Math.PI / 2; spare.position.set(-2.32, 0.42, 0); g.add(spare);
  const cc = document.createElement('canvas'); cc.width = cc.height = 128; const cg = cc.getContext('2d');
  cg.fillStyle = '#2f6fd0'; cg.beginPath(); cg.arc(64, 64, 62, 0, 7); cg.fill(); cg.strokeStyle = '#f2c230'; cg.lineWidth = 6; cg.beginPath(); cg.arc(64, 64, 50, 0, 7); cg.stroke();
  cg.fillStyle = '#f4ead4'; for (let i = 0; i < 8; i++) { cg.save(); cg.translate(64, 64); cg.rotate(i * Math.PI / 4); cg.fillRect(-4, -36, 8, 26); cg.restore(); } cg.beginPath(); cg.arc(64, 64, 12, 0, 7); cg.fill();
  const ct = new CanvasTexture(cc); ct.colorSpace = SRGBColorSpace;
  const cover = new Mesh(new CircleGeometry(0.33, 24), new MeshBasicMaterial({ map: ct })); cover.rotation.y = -Math.PI / 2; cover.position.set(-2.445, 0.42, 0); g.add(cover);
  // Roof rack, luggage under a blue tarp with ropes, aerial with prayer flags.
  const rail = new BoxGeometry(2.1, 0.05, 0.05);
  for (const z of [-0.66, 0.66]) { const r = new Mesh(rail, dark); r.position.set(-0.85, ROOF + 0.20, z); g.add(r); for (const x of [-1.8, -0.85, 0.1]) { const p = new Mesh(new BoxGeometry(0.05, 0.2, 0.05), dark); p.position.set(x, ROOF + 0.1, z); g.add(p); } }
  for (const x of [-1.8, -1.2, -0.5, 0.1]) { const cb = new Mesh(new BoxGeometry(0.05, 0.05, 1.36), dark); cb.position.set(x, ROOF + 0.20, 0); g.add(cb); }
  const luggage = new Group();
  const tarp = new Mesh(new SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#2f6fd0')); tarp.scale.set(1.25, 0.62, 1.15); tarp.position.set(-0.30, ROOF + 0.22, 0); luggage.add(tarp);
  const bag = new Mesh(new BoxGeometry(0.42, 0.28, 0.5), T('#e07a2e')); bag.position.set(-1.05, ROOF + 0.36, 0.28); bag.rotation.y = 0.2; luggage.add(bag);
  const box = new Mesh(new BoxGeometry(0.36, 0.24, 0.42), T('#d8b878')); box.position.set(-1.10, ROOF + 0.34, -0.3); luggage.add(box);
  for (const x of [-0.6, -0.05]) { const rope = new Mesh(new TorusGeometry(0.42, 0.014, 4, 18, Math.PI), T('#f0e2b6')); rope.scale.set(1, 0.72, 1.36); rope.rotation.y = Math.PI / 2; rope.position.set(x, ROOF + 0.22, 0); luggage.add(rope); }
  g.add(luggage);
  const aerial = new Mesh(new CylinderGeometry(0.012, 0.012, 1.0, 4), dark); aerial.position.set(-2.0, ROOF + 0.45, 0.7); aerial.rotation.z = 0.12; g.add(aerial);
  const fcol = ['#2f6fd0', '#f4f4f0', '#d63a32', '#2f9a4a', '#f2c230'], fp = [], fc = [];
  const A = new Vector3(-2.06, ROOF + 0.92, 0.7), B = new Vector3(0.62, 0.82, 0.78);
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9, x = A.x + (B.x - A.x) * u, y = A.y + (B.y - A.y) * u - Math.sin(u * Math.PI) * 0.12, z = A.z + (B.z - A.z) * u;
    fp.push(x - 0.07, y, z, x + 0.07, y, z, x, y - 0.16, z); const c = new Color(fcol[i % 5]); for (let k = 0; k < 3; k++) fc.push(c.r, c.g, c.b);
  }
  const fg = new BufferGeometry(); fg.setAttribute('position', new Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new Float32BufferAttribute(fc, 3));
  const flags = new Mesh(fg, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })); g.add(flags);
  const string = new Mesh(new TubeGeometry(new CatmullRomCurve3([A, new Vector3((A.x + B.x) / 2, (A.y + B.y) / 2 - 0.12, (A.z + B.z) / 2), B]), 16, 0.006, 3), dark); g.add(string);
  // Sandbags (shown only when loaded): burlap sacks over the rear axle, on the rack.
  const sb = new Group(), sandMat = T('#c9a86a');
  for (let i = 0; i < 5; i++) { const b = new Mesh(new SphereGeometry(0.24, 12, 8), sandMat); b.scale.set(1.35, 0.62, 1.0); b.position.set(-1.72 + (i % 3) * 0.42, ROOF + 0.36 + (i > 2 ? 0.16 : 0), i % 2 ? 0.26 : -0.26); sb.add(b); }
  sb.visible = false; g.add(sb);
  // Luggage makes way for the sandbags when the jeep is loaded.
  Object.defineProperty(sb, 'visible', { get() { return this._v; }, set(v) { this._v = v; bag.visible = box.visible = !v; }, configurable: true });
  sb.visible = false;
  mergeStatic(g, [sb, bag, box]);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return { group: g, sandbags: sb };
}

// A chunky off-road wheel: rounded tyre, cream steel rim with lug nuts, swappable treads/chains.
export function buildWheel(grad, radius = 0.4) {
  const T = (c) => new MeshToonMaterial({ color: c, gradientMap: grad });
  const g = new Group(), W = 0.36;
  // Tyre profile revolved around the axle (lathe around y, then turned to face z).
  const prof = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; prof.push(new Vector2(radius * 0.62 + (radius * 0.38) * (0.82 + 0.18 * Math.cos(a)), Math.sin(a) * W / 2)); }
  prof.unshift(new Vector2(radius * 0.6, -W / 2)); prof.push(new Vector2(radius * 0.6, W / 2));
  const tyre = new Mesh(new LatheGeometry(prof, 32), T('#26282c')); tyre.rotation.x = Math.PI / 2; g.add(tyre);
  const rim = new Mesh(new CylinderGeometry(radius * 0.6, radius * 0.6, W * 0.9, 24), T('#efe4cc')); rim.rotation.x = Math.PI / 2; g.add(rim);
  const dish = new Mesh(new CylinderGeometry(radius * 0.42, radius * 0.48, W * 0.96, 24), T('#c63f2c')); dish.rotation.x = Math.PI / 2; g.add(dish);
  const hub = new Mesh(new CylinderGeometry(radius * 0.17, radius * 0.17, W + 0.02, 12), T('#dfe4ea')); hub.rotation.x = Math.PI / 2; g.add(hub);
  const nut = new CylinderGeometry(0.022, 0.022, W + 0.03, 6), nm = T('#3a3f46');
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, m = new Mesh(nut, nm); m.rotation.x = Math.PI / 2; m.position.set(Math.cos(a) * radius * 0.3, Math.sin(a) * radius * 0.3, 0); g.add(m); }
  // Rim holes so rotation reads clearly.
  const holeM = T('#3a2a24'), holeG = new CylinderGeometry(0.035, 0.035, W * 0.98, 8);
  for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI * 2, m = new Mesh(holeG, holeM); m.rotation.x = Math.PI / 2; m.position.set(Math.cos(a) * radius * 0.5, Math.sin(a) * radius * 0.5, 0); g.add(m); }
  const treads = new Group(), chains = new Group();
  const tb = new BoxGeometry(0.12, 0.07, W * 0.42), tm = T('#1a1b1e');
  for (let i = 0; i < 16; i++) for (const z of [-1, 1]) { const a = (i + (z > 0 ? 0.5 : 0)) / 16 * Math.PI * 2; const m = new Mesh(tb, tm); m.position.set(Math.cos(a) * (radius - 0.01), Math.sin(a) * (radius - 0.01), z * W * 0.22); m.rotation.z = a + Math.PI / 2; treads.add(m); }
  const cl = new TorusGeometry(0.055, 0.016, 4, 8), cm = T('#e6ebef');
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; for (const z of [-0.12, 0.0, 0.12]) { const m = new Mesh(cl, cm); m.position.set(Math.cos(a) * (radius + 0.015), Math.sin(a) * (radius + 0.015), z); m.rotation.set(a, Math.PI / 2, 0); chains.add(m); } }
  mergeStatic(treads); mergeStatic(chains); mergeStatic(g, [treads, chains]);
  g.add(treads, chains);
  const glow = new Mesh(new CircleGeometry(radius * 0.3, 16), new MeshBasicMaterial({ color: '#ff6a2a', transparent: true, opacity: 0 }));
  glow.position.z = W / 2 + 0.03; g.add(glow);
  // Friction vision: a ring round the tyre coloured by how much grip is being used.
  const ring = new Mesh(new TorusGeometry(radius + 0.07, 0.05, 6, 40), new MeshBasicMaterial({ color: '#1fa463', transparent: true, opacity: 0.95, depthTest: false }));
  ring.position.z = W / 2 + 0.05; ring.visible = false; ring.renderOrder = 5; g.add(ring);
  return { group: g, setTyre(t) { treads.visible = t !== 'smooth'; chains.visible = t === 'chain'; }, glow, ring };
}
