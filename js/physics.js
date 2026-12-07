// 2D vehicle physics for the Friction Hill Climb simulation.
// Raycast suspension + per-wheel tyre friction with a static limit (mu_s * N)
// and a smaller sliding value (mu_k * N) once the tyre slips. That one rule is
// the science of the game: grip = static friction, wheelspin = sliding friction.

export const G = 9.81;

// Friction coefficients [static, sliding] by surface and tyre.
// Values are typical textbook ranges for rubber on road surfaces.
export const SURFACES = {
  dry:    { smooth: [0.90, 0.70], tread: [0.90, 0.72], chain: [0.80, 0.65], roll: 0.015 },
  wet:    { smooth: [0.34, 0.24], tread: [0.68, 0.52], chain: [0.62, 0.50], roll: 0.016 },
  mud:    { smooth: [0.30, 0.20], tread: [0.55, 0.40], chain: [0.60, 0.46], roll: 0.04 },
  gravel: { smooth: [0.66, 0.26], tread: [0.80, 0.28], chain: [0.75, 0.34], roll: 0.03 },
  snow:   { smooth: [0.26, 0.14], tread: [0.36, 0.20], chain: [0.60, 0.45], roll: 0.015 },
  ice:    { smooth: [0.09, 0.05], tread: [0.11, 0.06], chain: [0.38, 0.28], roll: 0.012 },
  sand:   { smooth: [0.45, 0.34], tread: [0.50, 0.38], chain: [0.55, 0.42], roll: 0.03 }, // sand spread on ice
  oil:    { smooth: [0.12, 0.07], tread: [0.13, 0.08], chain: [0.30, 0.20], roll: 0.012 }, // diesel spill on tarmac
};

export class Terrain {
  constructor(heights, surfaces, dx) {
    this.h = heights; this.s = surfaces; this.dx = dx; this.length = (heights.length - 1) * dx;
  }
  idx(x) { return Math.min(this.h.length - 2, Math.max(0, Math.floor(x / this.dx))); }
  height(x) {
    if (x <= 0) return this.h[0];
    if (x >= this.length) return this.h[this.h.length - 1];
    const i = Math.floor(x / this.dx), f = x / this.dx - i;
    return this.h[i] * (1 - f) + this.h[i + 1] * f;
  }
  slope(x) { const e = 0.25; return (this.height(x + e) - this.height(x - e)) / (2 * e); }
  surface(x) { return this.s[Math.min(this.s.length - 1, Math.max(0, Math.round(x / this.dx)))]; }
  setSurface(x0, x1, type) {
    for (let i = Math.max(0, Math.floor(x0 / this.dx)); i <= Math.min(this.s.length - 1, Math.ceil(x1 / this.dx)); i++) this.s[i] = type;
  }
}

export class Jeep {
  constructor(opts = {}) {
    this.tyre = opts.tyre || 'tread';       // smooth | tread | chain
    this.load = opts.load || 0;             // kg of sandbags over the rear axle
    this.greased = opts.greased !== false;  // axle bearings greased (stage 5 starts dry)
    this.baseMass = 1500;
    this.mass = this.baseMass + this.load;
    // Centre of mass shifts back when sandbags sit over the rear axle.
    this.comShift = -1.45 * this.load / this.mass;
    this.I = this.mass * (4.0 * 4.0 + 1.5 * 1.5) / 12;
    this.R = 0.40;            // wheel radius
    this.Iw = 2.2;            // wheel + drivetrain inertia
    this.rest = 0.50;         // suspension rest length
    this.k = 52000; this.c = 5200;
    // Front-engined, rear-wheel-drive jeep: the centre of mass sits ahead of the middle,
    // so the driving (rear) wheels carry only ~44% of the weight unless loaded.
    this.bodyOffset = -0.15;
    this.mounts = [[-1.45 - this.comShift, -0.30], [1.15 - this.comShift, -0.30]]; // rear, front (relative to COM)
    this.maxTorque = 3400;    // rear axle, low gear
    this.maxPower = 60000;    // W
    this.brakeTorque = 3800;
    this.vmax = opts.vmax || 10;
    this.axleDrag = this.greased ? 1.5 : 16; // N·m per rad/s; harmful friction in bearings
    this.x = 4; this.y = 0; this.vx = 0; this.vy = 0; this.a = 0; this.w = 0;
    this.wheels = [0, 1].map(() => ({ omega: 0, spin: 0, contact: false, N: 0, F: 0, Fmax: 0, slipping: false, cx: 0, cy: 0, comp: 0, surf: 'dry', heat: 0 }));
    this.throttle = 0; this.brake = 0;
    this.fuel = 100; this.fuelUsed = 0;
    this.flipped = false; this.airTime = 0;
    this.stats = { slipTime: 0, driveTime: 0, maxSpeed: 0 };
  }
  place(terrain, x) {
    this.x = x; this.a = Math.atan(terrain.slope(x));
    this.y = terrain.height(x) + this.R + this.rest - 0.08 + 0.3;
  }
  worldPoint(lx, ly) {
    const c = Math.cos(this.a), s = Math.sin(this.a);
    return [this.x + lx * c - ly * s, this.y + lx * s + ly * c];
  }
  pointVel(px, py) { return [this.vx - this.w * (py - this.y), this.vy + this.w * (px - this.x)]; }
  applyImpulse(px, py, jx, jy) {
    this.vx += jx / this.mass; this.vy += jy / this.mass;
    this.w += ((px - this.x) * jy - (py - this.y) * jx) / this.I;
  }

  step(t, dt, input) {
    const c = Math.cos(this.a), s = Math.sin(this.a);
    const down = [s, -c];               // chassis-down direction
    const speed = this.vx * c + this.vy * s;
    let onGround = false;

    // Pedals: gas drives forward; brake slows, and reverses when nearly stopped.
    const gas = input.gas, brk = input.brake;
    const reversing = brk > 0 && !input.hold && speed < 0.6 && gas === 0;
    if (this.fuel <= 0) { this.throttle = 0; }

    this.vy -= G * dt;

    for (let i = 0; i < 2; i++) {
      const wh = this.wheels[i];
      const [mx, my] = this.worldPoint(this.mounts[i][0], this.mounts[i][1]);
      // Raycast along chassis-down to the ground.
      const maxL = this.rest + this.R;
      let hit = -1;
      for (let d = 0; d <= maxL; d += 0.05) {
        const px = mx + down[0] * d, py = my + down[1] * d;
        if (py <= t.height(px)) { let lo = Math.max(0, d - 0.05), hi = d;
          for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; (my + down[1] * m <= t.height(mx + down[0] * m)) ? hi = m : lo = m; }
          hit = hi; break; }
      }
      // Drive / brake torque on the wheel.
      let T = 0;
      if (i === 0 && this.fuel > 0) {
        let tq = Math.min(this.maxTorque, this.maxPower / Math.max(4, Math.abs(wh.omega)));
        // Rev limiter: hill-road speed limit (~35 km/h) measured at the driven wheel.
        tq *= Math.min(1, Math.max(0, (this.vmax - Math.abs(wh.omega) * this.R) / 1.2));
        if (gas > 0) T += tq * Math.pow(gas, this.pedalCurve || 1.5);
        if (reversing) T -= tq * 0.45 * brk;
      }
      if (T !== 0) { this.w += T / this.I * dt * 0.35; } // reaction torque pitches the chassis
      wh.omega += (T - this.axleDrag * wh.omega) / this.Iw * dt;
      if (brk > 0 && !reversing) {
        const dw = this.brakeTorque * brk / this.Iw * dt;
        wh.omega = Math.abs(wh.omega) <= dw ? 0 : wh.omega - Math.sign(wh.omega) * dw;
      }
      // Engine power used: for fuel, and the share lost as heat in the bearings.
      if (i === 0) {
        const p = Math.abs(T * wh.omega);
        this.fuel -= (p / 60000 * 0.9 + 0.04) * dt * (this.fuelRate ?? 1);
        this.fuelUsed += p * dt;
      }
      wh.heat += (this.axleDrag * wh.omega * wh.omega * 0.00004 - wh.heat * 0.15) * dt;

      if (hit < 0) { wh.contact = false; wh.N = 0; wh.F = 0; wh.slipping = false; wh.comp = 0;
        wh.cx = mx + down[0] * this.rest; wh.cy = my + down[1] * this.rest; wh.spin += wh.omega * dt; continue; }

      onGround = true;
      const gx = mx + down[0] * hit, gy = my + down[1] * hit;
      const comp = maxL - hit;
      const [pvx, pvy] = this.pointVel(gx, gy);
      const compRate = pvx * down[0] + pvy * down[1];
      let N = Math.max(0, this.k * comp + this.c * compRate);
      // The ground pushes back perpendicular to the road (the normal force).
      const gsl = t.slope(gx), gin = 1 / Math.hypot(1, gsl), gnx = -gsl * gin, gny = gin;
      this.applyImpulse(gx, gy, gnx * N * dt, gny * N * dt);
      // Hard bump stop.
      if (comp > this.rest * 0.92) {
        const vn = pvx * down[0] + pvy * down[1];
        if (vn > 0) this.applyImpulse(gx, gy, -down[0] * vn * this.mass * 0.5, -down[1] * vn * this.mass * 0.5);
      }

      // Tyre friction along the ground tangent.
      const sl = t.slope(gx), inv = 1 / Math.hypot(1, sl);
      const tx = inv, ty = sl * inv;
      const surf = t.surface(gx);
      const mu = SURFACES[surf][this.tyre];
      const [vx2, vy2] = this.pointVel(gx, gy);
      const vt = vx2 * tx + vy2 * ty;
      const vs = vt - wh.omega * this.R;
      const rx = gx - this.x, ry = gy - this.y;
      const rxt = rx * ty - ry * tx;
      const invM = 1 / this.mass + rxt * rxt / this.I + this.R * this.R / this.Iw;
      const Fneed = -vs / (invM * dt);
      const Fmax = mu[0] * N;
      let F, slipping = false;
      if (Math.abs(Fneed) <= Fmax) F = Fneed; else { F = Math.sign(Fneed) * mu[1] * N; slipping = true; }
      // Rolling friction: small, opposes motion.
      const roll = SURFACES[surf].roll * N;
      const Froll = Math.abs(vt) > 0.05 ? -Math.sign(vt) * roll : -vt * roll * 20;
      this.applyImpulse(gx, gy, (F + Froll) * tx * dt, (F + Froll) * ty * dt);
      wh.omega -= F * this.R / this.Iw * dt;
      wh.spin += wh.omega * dt;
      Object.assign(wh, { contact: true, N, F, Fmax, slipping, surf, comp, vs, cx: mx + down[0] * (hit - this.R), cy: my + down[1] * (hit - this.R), gx, gy, tx, ty });
      if (i === 0) { this.stats.driveTime += (gas > 0 ? dt : 0); if (slipping && Math.abs(vs) > 0.8) this.stats.slipTime += dt; }
    }

    // Air drag.
    const v = Math.hypot(this.vx, this.vy);
    if (v > 0) { const d = 1.6 * v * v * dt / this.mass; this.vx -= this.vx / v * d; this.vy -= this.vy / v * d; }

    // Air control: gas pitches the nose up, brake pitches it down.
    if (!onGround) { this.airTime += dt; this.w += (gas - brk) * 1.6 * dt; } else this.airTime = 0;
    this.w *= (1 - 0.6 * dt);

    // Body vs ground: keep the chassis out of the terrain; roof contact = toppled.
    const off = -this.comShift + (this.bodyOffset || 0);
    const corners = [[-2.0 + off, -0.2], [2.0 + off, -0.2], [-1.7 + off, 1.15], [1.5 + off, 1.15], [off, 1.25]];
    for (let k = 0; k < corners.length; k++) {
      const [px, py] = this.worldPoint(corners[k][0], corners[k][1]);
      const gh = t.height(px);
      if (py < gh) {
        const sl = t.slope(px), inv = 1 / Math.hypot(1, sl); const nx = -sl * inv, ny = inv;
        const pen = (gh - py) * ny;
        this.x += nx * pen; this.y += ny * pen;
        const [pvx, pvy] = this.pointVel(px, py);
        const vn = pvx * nx + pvy * ny;
        if (vn < 0) {
          this.applyImpulse(px, py, -nx * vn * this.mass * 0.7, -ny * vn * this.mass * 0.7);
          const vtn = pvx * ny - pvy * nx; // scrape
          this.applyImpulse(px, py, -ny * vtn * this.mass * 0.05, nx * vtn * this.mass * 0.05);
        }
        if (k >= 2 && Math.cos(this.a - Math.atan(sl)) < 0.35) this.flipped = true;
      }
    }

    this.x += this.vx * dt; this.y += this.vy * dt; this.a += this.w * dt;
    this.stats.maxSpeed = Math.max(this.stats.maxSpeed, Math.abs(speed));
    this.speed = speed;
  }
}

export class Sim {
  constructor(terrain, jeep) { this.t = terrain; this.j = jeep; this.acc = 0; this.h = 1 / 240; }
  update(frameDt, input) {
    this.acc += Math.min(frameDt, 1 / 20);
    let n = 0;
    while (this.acc >= this.h && n < 12) { this.j.step(this.t, this.h, input); this.acc -= this.h; n++; }
  }
}
