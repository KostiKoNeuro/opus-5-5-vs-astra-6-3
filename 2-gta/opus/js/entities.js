// ===== ENTITIES: cars, people, AI, particles =====
const cars = [], peds = [];
const CAR_TYPES = {
  compact: { name: 'Pico', L: 3.9, W: 1.8, max: 36, acc: 10, mass: 0.9, steer: 0.62, wr: 0.32,
    body: [[-.5, .32], [.5, .32], [.5, .62], [.46, .78], [.2, .86], [-.42, .9], [-.5, .76]], cab: [[.2, .84], [.02, 1.4], [-.36, 1.42], [-.45, .88]], colors: [0x4ab0d0, 0xe8e8e8, 0xd04040, 0x80c050, 0xf0c040, 0xff8ac0] },
  sedan: { name: 'Ferro', L: 4.7, W: 1.9, max: 42, acc: 12, mass: 1.1, steer: 0.58, wr: 0.36,
    body: [[-.5, .35], [.5, .35], [.5, .66], [.47, .8], [.22, .88], [-.3, .92], [-.48, .86], [-.5, .72]], cab: [[.22, .86], [.06, 1.42], [-.25, 1.44], [-.39, .9]], colors: [0x2a3a5a, 0x8a8a90, 0x5a1a1a, 0xe8e8e8, 0x1a1a1a, 0x3a5a3a] },
  taxi: { name: 'Vesta Cab', L: 4.7, W: 1.9, max: 42, acc: 12, mass: 1.1, steer: 0.58, wr: 0.36, taxi: true,
    body: [[-.5, .35], [.5, .35], [.5, .66], [.47, .8], [.22, .88], [-.3, .92], [-.48, .86], [-.5, .72]], cab: [[.22, .86], [.06, 1.42], [-.25, 1.44], [-.39, .9]], colors: [0xffc400] },
  muscle: { name: 'Brutus', L: 4.9, W: 2.0, max: 52, acc: 17, mass: 1.2, steer: 0.55, wr: 0.4,
    body: [[-.5, .33], [.5, .33], [.5, .7], [.44, .82], [.12, .86], [-.38, .9], [-.5, .86]], cab: [[.1, .84], [-.05, 1.3], [-.26, 1.32], [-.4, .88]], colors: [0xd02a1a, 0x1a1a1a, 0x2a6ad0, 0xff7a00], stripes: true },
  sports: { name: 'Vortex', L: 4.5, W: 2.0, max: 58, acc: 19, mass: 1.0, steer: 0.55, wr: 0.36,
    body: [[-.5, .3], [.5, .3], [.5, .5], [.4, .64], [.1, .76], [-.3, .82], [-.5, .76]], cab: [[.14, .74], [-.06, 1.12], [-.28, 1.13], [-.45, .8]], colors: [0x10c0a0, 0xff3a3a, 0xffffff, 0x8a2aff, 0xffd000] },
  van: { name: 'Hauler', L: 5.3, W: 2.1, max: 30, acc: 8, mass: 1.8, steer: 0.6, wr: 0.38, armor: 1.4,
    body: [[-.5, .38], [.5, .38], [.5, .95], [.42, 1.15], [.33, 2.25], [-.5, 2.3]], cab: [[.415, 1.2], [.335, 1.95], [.2, 1.95], [.2, 1.2]], cabW: 1.02, colors: [0xe8e8e8, 0x8a6a4a, 0x2a5a8a] },
  suv: { name: 'Bison', L: 5.0, W: 2.1, max: 46, acc: 15, mass: 1.6, steer: 0.55, wr: 0.42, armor: 1.5,
    body: [[-.5, .45], [.5, .45], [.5, .95], [.44, 1.1], [.25, 1.15], [-.5, 1.16]], cab: [[.25, 1.12], [.12, 1.85], [-.48, 1.87], [-.5, 1.12]], colors: [0x111111, 0x3a3a3a, 0x5a5a4a] },
  police: { name: 'Interceptor', L: 4.9, W: 2.0, max: 54, acc: 18, mass: 1.3, steer: 0.6, wr: 0.38, police: true, armor: 1.3,
    body: [[-.5, .35], [.5, .35], [.5, .68], [.47, .82], [.2, .9], [-.3, .93], [-.48, .88], [-.5, .74]], cab: [[.2, .88], [.05, 1.42], [-.26, 1.44], [-.4, .9]], colors: [0x111418] },
  gold: { name: 'Aurum V12', L: 4.6, W: 2.05, max: 64, acc: 22, mass: 1.1, steer: 0.55, wr: 0.38, gold: true,
    body: [[-.5, .3], [.5, .3], [.5, .48], [.38, .62], [.08, .74], [-.32, .8], [-.5, .74]], cab: [[.1, .72], [-.08, 1.08], [-.3, 1.09], [-.46, .78]], colors: [0xffc030] },
  limo: { name: 'Regent Limo', L: 7.6, W: 2.15, max: 40, acc: 13, mass: 3.2, steer: 0.5, wr: 0.38, armor: 1,
    body: [[-.5, .38], [.5, .38], [.5, .7], [.47, .84], [.3, .92], [-.4, .95], [-.49, .9], [-.5, .76]], cab: [[.3, .9], [.2, 1.45], [-.36, 1.47], [-.44, .93]], colors: [0x0a0a0c] },
};
const TRAFFIC_TYPES = ['compact', 'compact', 'sedan', 'sedan', 'sedan', 'taxi', 'van', 'suv', 'muscle', 'sports'];

// shared materials
const M = {
  glass: new THREE.MeshStandardMaterial({ color: 0x0c141c, metalness: 0.9, roughness: 0.08 }),
  tire: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }),
  rim: new THREE.MeshStandardMaterial({ color: 0xc8c8c8, metalness: 0.9, roughness: 0.3 }),
  head: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 2.6), toneMapped: false }),
  tail: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.05, 0.05), toneMapped: false }),
  brake: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.2, 0.2), toneMapped: false }),
  polR: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.1, 0.1), toneMapped: false }),
  polB: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.3, 5), toneMapped: false }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.4, metalness: 0.3 }),
  burnt: new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 1 }),
};
const WHEEL_GEO = new THREE.CylinderGeometry(1, 1, 0.3, 16).rotateZ(Math.PI / 2);
const RIM_GEO = new THREE.CylinderGeometry(0.62, 0.62, 0.32, 10).rotateZ(Math.PI / 2);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const taxiTex = (() => { const c = mkCanvas(128, 32), x = c.getContext('2d'); x.fillStyle = '#ffd400'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#111'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText('TAXI', 64, 26); return canvasTex(c, false); })();

function extrudeProfile(pts, L, w) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] * L, p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 2 });
  g.rotateY(-Math.PI / 2); g.translate(w / 2, 0, 0); return g;
}
const geoCache = {};
function buildCarMesh(type, color) {
  const T = CAR_TYPES[type]; const g = new THREE.Group();
  const paint = T.gold ? new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.18, emissive: 0x3a2000 }) :
    new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.3 });
  if (!geoCache[type]) geoCache[type] = { body: extrudeProfile(T.body, T.L, T.W - 0.1), cab: extrudeProfile(T.cab, T.L, T.W * (T.cabW || 0.84)) };
  const body = new THREE.Mesh(geoCache[type].body, paint); body.castShadow = true; g.add(body);
  const cab = new THREE.Mesh(geoCache[type].cab, M.glass); cab.castShadow = true; g.add(cab);
  // roof slab
  const c1 = T.cab[1], c2 = T.cab[2];
  if (!T.cabW) {
    const rl = (c1[0] - c2[0]) * T.L + 0.1;
    const roof = new THREE.Mesh(BOX, paint); roof.scale.set(T.W * 0.84 + 0.12, 0.07, rl); roof.position.set(0, Math.max(c1[1], c2[1]) + 0.06, (c1[0] + c2[0]) / 2 * T.L); g.add(roof);
  }
  if (type === 'police') { // white doors
    const door = new THREE.Mesh(BOX, M.white); door.scale.set(T.W + 0.02, 0.36, T.L * 0.42); door.position.set(0, 0.6, -0.05 * T.L); g.add(door);
    const bar = new THREE.Group(); bar.position.set(0, 1.5, -0.08 * T.L);
    const r = new THREE.Mesh(BOX, M.polR); r.scale.set(0.6, 0.14, 0.3); r.position.x = -0.35; bar.add(r);
    const b = new THREE.Mesh(BOX, M.polB); b.scale.set(0.6, 0.14, 0.3); b.position.x = 0.35; bar.add(b);
    g.add(bar);
  }
  if (T.stripes) { const st = new THREE.Mesh(BOX, M.white); st.scale.set(0.5, 0.03, T.L * 0.98); st.position.set(0, T.body[4][1] + 0.04, 0); g.add(st); }
  if (T.taxi) { const sg = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: taxiTex, toneMapped: false })); sg.scale.set(0.9, 0.25, 0.3); sg.position.set(0, 1.58, -0.05 * T.L); g.add(sg); }
  // lights
  const fz = T.L / 2 + 0.02, hy = T.body[2][1] - 0.08;
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(BOX, M.head); hl.scale.set(0.38, 0.12, 0.06); hl.position.set(sx * T.W * 0.32, hy, fz); g.add(hl);
    const tl = new THREE.Mesh(BOX, M.tail); tl.scale.set(0.4, 0.12, 0.06); tl.position.set(sx * T.W * 0.32, T.body[T.body.length - 1][1] - 0.1, -fz); g.add(tl); (g.userData.tails = g.userData.tails || []).push(tl);
  }
  // wheels
  g.userData.wheels = [];
  const wz = T.L / 2 - 0.85 - (type === 'limo' ? 0.2 : 0);
  for (const [sx, sz, front] of [[-1, wz, 1], [1, wz, 1], [-1, -wz, 0], [1, -wz, 0]]) {
    const piv = new THREE.Group(); piv.position.set(sx * (T.W / 2 - 0.1), T.wr, sz);
    const w = new THREE.Mesh(WHEEL_GEO, M.tire); w.scale.set(1, T.wr, T.wr); w.castShadow = true; piv.add(w);
    const rim = new THREE.Mesh(RIM_GEO, M.rim); rim.scale.set(1, T.wr, T.wr); rim.position.x = sx * 0.01; w.add(rim); rim.scale.set(1.0, 1, 1);
    g.add(piv); g.userData.wheels.push({ piv, w, front });
  }
  g.userData.paint = paint;
  return g;
}

class Car {
  constructor(type, x, z, h, color) {
    const T = this.T = CAR_TYPES[type]; this.type = type;
    this.color = color !== undefined ? color : pick(T.colors);
    this.mesh = buildCarMesh(type, this.color); scene.add(this.mesh);
    this.p = new THREE.Vector3(x, groundY(x, z), z); this.h = h;
    this.vx = 0; this.vz = 0; this.vy = 0; this.yr = 0; this.grounded = true; this.slip = 0;
    this.health = 100; this.dead = false; this.fireT = 0; this.sinking = 0;
    this.driver = null; this.ai = null; this.inp = { t: 0, s: 0, hb: 0, nitro: 0 };
    this.mass = T.mass; this.r = T.W / 2; this.isPolice = !!T.police; this.steerVis = 0; this.pitch = 0; this.roll = 0;
    const n = Math.max(2, Math.round(T.L / T.W)); this.circ = [];
    for (let i = 0; i < n; i++) this.circ.push(-(T.L / 2 - this.r) + i * (T.L - 2 * this.r) / (n - 1));
    this.smokeT = 0; this.lastHit = 0; this.id = Math.random();
    cars.push(this); this.sync();
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return Math.sin(this.h) * this.vx + Math.cos(this.h) * this.vz; }
  update(dt) {
    const T = this.T, inp = this.inp;
    if (this.sinking) { this.sinking += dt; this.p.y -= dt * 1.2; this.vx *= 0.95; this.vz *= 0.95; this.p.x += this.vx * dt; this.p.z += this.vz * dt; this.mesh.rotation.x -= dt * 0.15; this.mesh.position.copy(this.p); if (this.sinking > 6) this.remove(); return; }
    const moving = Math.abs(this.vx) + Math.abs(this.vz) + Math.abs(this.vy) > 0.02 || !this.grounded;
    if (!this.driver && !moving && !this.dead) { this.slip = 0; return; }
    const fx = Math.sin(this.h), fz = Math.cos(this.h), rx = -fz, rz = fx;
    let vf = this.vx * fx + this.vz * fz, vr = this.vx * rx + this.vz * rz;
    const nitro = inp.nitro && !this.dead;
    const maxV = T.max * (nitro ? 1.3 : 1);
    if (this.grounded) {
      const t = this.dead ? 0 : inp.t;
      if (t > 0) { if (vf < -0.5) vf += 30 * dt * t; else vf += T.acc * (nitro ? 1.7 : 1) * Math.max(0, 1 - Math.max(0, vf) / maxV) * t * dt; }
      else if (t < 0) { if (vf > 0.5) vf += 32 * dt * t; else if (vf > -T.max * 0.32) vf += T.acc * 0.7 * t * dt; }
      const roll = t === 0 ? 1.6 : 0.25;
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), roll * dt) + vf * 0.04 * dt;
      if (inp.hb || (!this.driver && !this.ai)) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (this.driver ? 8 : 6) * dt);
      const sp = Math.abs(vf);
      const sa = inp.s * T.steer / (1 + sp * 0.04);
      const tyr = vf * Math.tan(sa) / (T.L * 0.6) * (inp.hb ? 1.5 : 1);
      this.yr = lerp(this.yr, tyr, Math.min(1, (inp.hb ? 5 : 10) * dt));
      const grip = inp.hb ? 1.0 : (this.dead ? 3 : 6.5);
      vr *= Math.exp(-grip * dt);
      this.slip = Math.abs(vr) + (inp.hb && sp > 5 ? 2 : 0);
    } else { this.yr *= 1 - 0.6 * dt; this.slip = 0; }
    // recompose in the old frame, then rotate heading (lets the car slide)
    this.vx = fx * vf + rx * vr; this.vz = fz * vf + rz * vr;
    this.h += this.yr * dt;
    const ox = this.p.x, oz = this.p.z;
    this.p.x += this.vx * dt; this.p.z += this.vz * dt;
    // ground
    const g = groundY(this.p.x, this.p.z);
    if (this.grounded && g > this.p.y + 0.9) { this.p.x = ox; this.p.z = oz; this.vx *= -0.3; this.vz *= -0.3; this.damage(Math.abs(vf) * 1.5, true); }
    else if (this.grounded) {
      if (g < this.p.y - 0.35) { this.grounded = false; }
      else { this.vy = (g - this.p.y) / dt; this.p.y = g; }
    } else {
      this.vy -= 22 * dt; this.p.y += this.vy * dt;
      if (this.p.y <= g) {
        if (this.vy < -9) { this.damage((-this.vy - 9) * 2, true); AUD.crash(Math.min(1, -this.vy / 20), this.p); if (this.driver === 'player') G.shake = Math.max(G.shake, 0.4); }
        this.p.y = g; this.vy = 0; this.grounded = true;
      }
    }
    if (this.vy > 3) this.vy = Math.min(this.vy, 30);
    // water
    if (g < -5 && this.p.y < WATER_Y + 0.4 && !this.sinking) { this.enterWater(); return; }
    // static collisions
    if (this.p.y < 30) for (const off of this.circ) {
      const cxp = { x: this.p.x + Math.sin(this.h) * off, z: this.p.z + Math.cos(this.h) * off };
      const bx = cxp.x, bz = cxp.z;
      const hit = resolveCircle(cxp, this.r, this.p.y);
      if (hit) {
        this.p.x += cxp.x - bx; this.p.z += cxp.z - bz;
        const vn = this.vx * hit.nx + this.vz * hit.nz;
        if (vn < 0) {
          this.vx -= 1.3 * vn * hit.nx; this.vz -= 1.3 * vn * hit.nz;
          this.vx *= 0.92; this.vz *= 0.92;
          const ofx = Math.sin(this.h) * off, ofz = Math.cos(this.h) * off;
          const Jx = -1.3 * vn * hit.nx, Jz = -1.3 * vn * hit.nz;
          this.yr += (ofz * Jx - ofx * Jz) * 0.06;
          if (-vn > 5) { this.damage((-vn - 5) * (this === G.limo ? 0.4 : 1.5)); if (this.driver === 'player') { AUD.crash(Math.min(1, -vn / 22), this.p); G.shake = Math.max(G.shake, Math.min(0.7, -vn / 30)); } else AUD.crash(Math.min(0.6, -vn / 30), this.p); spawnSparks(cxp.x - hit.nx * this.r, this.p.y + 0.5, cxp.z - hit.nz * this.r, 6); }
        }
      }
    }
    this.sync(dt);
    // damage fx
    if (this.health < 45 && !this.sinking) {
      this.smokeT -= dt;
      if (this.smokeT <= 0) { this.smokeT = this.health < 20 ? 0.04 : 0.1; const fz2 = this.T.L * 0.4; const sx = this.p.x + Math.sin(this.h) * fz2, sz = this.p.z + Math.cos(this.h) * fz2;
        PFX.smoke.spawn(sx, this.p.y + 1, sz, rr(-.5, .5), rr(1.5, 3), rr(-.5, .5), 2, 1, 4, this.health < 20 ? 0x222222 : 0x888888, 0x444444, 0.5);
        if (this.health < 20) PFX.fire.spawn(sx, this.p.y + 0.9, sz, rr(-.3, .3), rr(1, 3), rr(-.3, .3), 0.5, 1.2, 0.2, 0xffa030, 0xff3000, 1); }
    }
    if (this.health <= 0 && !this.dead) { this.fireT += dt; if (this.fireT > 2.5) this.explode(); }
  }
  sync(dt = 0) {
    const m = this.mesh; m.position.copy(this.p);
    let pitch;
    if (this.grounded) { const f = this.T.L * 0.4; const gf = groundY(this.p.x + Math.sin(this.h) * f, this.p.z + Math.cos(this.h) * f), gb = groundY(this.p.x - Math.sin(this.h) * f, this.p.z - Math.cos(this.h) * f); pitch = -Math.atan2(gf - gb, f * 2); }
    else pitch = clamp(-this.vy * 0.025, -0.5, 0.5);
    this.pitch = dt ? lerp(this.pitch, pitch, Math.min(1, 12 * dt)) : pitch;
    const latAcc = this.yr * this.fwd;
    this.roll = dt ? lerp(this.roll, clamp(latAcc * 0.012, -0.12, 0.12), Math.min(1, 6 * dt)) : 0;
    m.rotation.set(this.pitch, this.h, this.roll, 'YXZ');
    const fv = this.fwd; this.steerVis = lerp(this.steerVis, this.inp.s * 0.5, 0.2);
    for (const w of m.userData.wheels) { w.w.rotation.x += fv * dt / this.T.wr; if (w.front) w.piv.rotation.y = this.steerVis; }
    const braking = this.driver && ((this.inp.t < 0 && fv > 0.5) || this.inp.hb);
    for (const tl of m.userData.tails) tl.material = braking ? M.brake : M.tail;
  }
  damage(a, silent) {
    if (this.dead || a <= 0) return;
    this.health -= a / (this.T.armor || 1) * (this.driver === 'player' ? 0.45 : 1);
    if (this === G.limo) { G.limoHP = Math.max(0, this.health); }
    if (this.health <= 0) { this.health = 0; }
  }
  explode() {
    if (this.dead) return; this.dead = true; this.health = 0;
    this.mesh.userData.paint.color.set(0x1a1714); this.mesh.userData.paint.metalness = 0; this.mesh.userData.paint.roughness = 1; this.mesh.userData.paint.emissive && this.mesh.userData.paint.emissive.set(0);
    explosion(this.p.x, this.p.y + 0.8, this.p.z, 1, this);
    this.vy = 7; this.grounded = false; this.yr += rr(-2, 2);
    if (this.driver === 'player') G.onPlayerCarExplode(this);
    else if (this.driver === 'ai') { this.driver = null; this.ai = null; }
    this.burnT = 12;
  }
  enterWater() {
    this.sinking = 0.01; AUD.splash();
    for (let i = 0; i < 40; i++) PFX.smoke.spawn(this.p.x + rr(-2, 2), WATER_Y + 0.3, this.p.z + rr(-2, 2), rr(-3, 3), rr(4, 10), rr(-3, 3), 1.2, 1, 3, 0xddeeff, 0xaaccee, 0.7, 12);
    if (this.driver === 'player') G.onPlayerCarWater(this);
    if (this.ai) this.driver = null;
  }
  remove() {
    scene.remove(this.mesh); const i = cars.indexOf(this); if (i >= 0) cars.splice(i, 1); this.removed = true;
    if (player.car === this) exitCar(true);
    this.mesh.userData.paint.dispose();
    if (this.crew) for (const c of this.crew) if (c.mesh && !c.mesh.visible) c.remove();
  }
  // world-space circle centre
  circlePos(off) { return [this.p.x + Math.sin(this.h) * off, this.p.z + Math.cos(this.h) * off]; }
}

// car vs car
function carCollisions() {
  for (let i = 0; i < cars.length; i++) {
    const a = cars[i]; if (a.sinking) continue;
    for (let j = i + 1; j < cars.length; j++) {
      const b = cars[j]; if (b.sinking) continue;
      const dx = a.p.x - b.p.x, dz = a.p.z - b.p.z, lim = (a.T.L + b.T.L) / 2 + 0.5;
      if (dx * dx + dz * dz > lim * lim || Math.abs(a.p.y - b.p.y) > 1.8) continue;
      for (const oa of a.circ) {
        const [ax, az] = a.circlePos(oa);
        for (const ob of b.circ) {
          const [bx, bz] = b.circlePos(ob);
          let nx = ax - bx, nz = az - bz; const d = Math.hypot(nx, nz), rs = a.r + b.r;
          if (d >= rs || d < 1e-4) continue;
          nx /= d; nz /= d; const pen = rs - d; const ma = a.mass, mb = b.mass, tot = ma + mb;
          a.p.x += nx * pen * mb / tot; a.p.z += nz * pen * mb / tot; b.p.x -= nx * pen * ma / tot; b.p.z -= nz * pen * ma / tot;
          const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
          if (vn < 0) {
            const jimp = -(1.25) * vn / (1 / ma + 1 / mb);
            a.vx += jimp / ma * nx; a.vz += jimp / ma * nz; b.vx -= jimp / mb * nx; b.vz -= jimp / mb * nz;
            const ofax = ax - a.p.x, ofaz = az - a.p.z, ofbx = bx - b.p.x, ofbz = bz - b.p.z;
            a.yr += (ofaz * nx - ofax * nz) * jimp / ma * 0.05; b.yr -= (ofbz * nx - ofbx * nz) * jimp / mb * 0.05;
            const imp = -vn;
            if (imp > 4 || (imp > 2.5 && (a === G.limo || b === G.limo) && (a.driver === 'player' || b.driver === 'player'))) {
              a.damage((imp - 4) * 1.2 * mb / tot * 2); b.damage((imp - 4) * 1.2 * ma / tot * 2);
              if (a.driver === 'player' || b.driver === 'player') {
                AUD.crash(Math.min(1, imp / 20), a.p); G.shake = Math.max(G.shake, Math.min(0.6, imp / 25));
                const pc = a.driver === 'player' ? a : b, oc = pc === a ? b : a;
                // only the player's fault if the player was the one moving into the other car
                const pv = (pc.vx * -nx + pc.vz * -nz) * (pc === a ? 1 : -1);
                if (pc.speed > oc.speed * 0.8 && pc.speed > 6) G.onPlayerRam(oc, imp);
                if (oc === G.limo && G.limo.health > 0 && G.t - (G.limoHitT || 0) > 0.4) { G.limoHitT = G.t; const dmg = Math.min(26, Math.max(0, imp - 2) * 1.7); G.limo.damage(dmg); banner('<small>HIT! −' + Math.round(dmg) + '</small>', 0.8, '#ff8a6a'); }
              }
              else AUD.crash(Math.min(0.5, imp / 30), a.p);
              spawnSparks((ax + bx) / 2, a.p.y + 0.6, (az + bz) / 2, Math.min(20, imp));
            }
            if (b.driver === null && !b.ai) b.wake = true; if (a.driver === null && !a.ai) a.wake = true;
          }
        }
      }
    }
  }
}

// ---------- people ----------
const SKINS = [0xf0c8a0, 0xd8a878, 0xa87850, 0x7a5030, 0x5a3820, 0xffdcb8];
const SHIRTS = [0xd04040, 0x4060d0, 0x40a060, 0xe0e0e0, 0x303030, 0xe0a030, 0x8040a0, 0x40a0a0, 0xff7090, 0x806040];
const PANTS = [0x2a3a5a, 0x303030, 0x6a5a40, 0x4a4a4a, 0x1a2a4a, 0xa09070];
const HAIRS = [0x1a1008, 0x3a2010, 0x8a5a20, 0xd0b060, 0x101010, 0x888888];
function pmat(hex) { return mat(hex, { roughness: 0.85 }); }
function part(parent, w, h, d, col, x, y, z, shadow = false) { const m = new THREE.Mesh(BOX, pmat(col)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = shadow; parent.add(m); return m; }
function buildPedMesh(c) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  part(body, 0.48, 0.62, 0.27, c.shirt, 0, 1.18, 0, true);
  part(body, 0.44, 0.2, 0.25, c.pants, 0, 0.86, 0);
  const head = part(body, 0.26, 0.28, 0.26, c.skin, 0, 1.66, 0, true);
  part(body, 0.28, 0.1, 0.28, c.hair, 0, 1.82, -0.01);
  part(body, 0.28, 0.16, 0.08, c.hair, 0, 1.72, -0.12);
  if (c.cap) { part(body, 0.3, 0.1, 0.3, c.cap, 0, 1.85, 0); part(body, 0.3, 0.04, 0.16, c.cap, 0, 1.8, 0.18); }
  if (c.jacket) { part(body, 0.52, 0.5, 0.29, c.jacket, 0, 1.22, 0); part(body, 0.34, 0.08, 0.3, c.jacket, 0, 1.5, 0); }
  if (c.tie) part(body, 0.08, 0.4, 0.02, c.tie, 0, 1.25, 0.14);
  part(body, 0.2, 0.05, 0.02, 0x111111, 0, 1.66, 0.135); // eyes band
  const limbs = {};
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.12, 0.86, 0); body.add(leg);
    part(leg, 0.18, 0.78, 0.2, c.pants, 0, -0.4, 0, true); part(leg, 0.19, 0.1, 0.3, 0x1a1a1a, 0, -0.8, 0.04);
    const arm = new THREE.Group(); arm.position.set(s * 0.32, 1.44, 0); body.add(arm);
    part(arm, 0.13, 0.5, 0.15, c.jacket || c.shirt, 0, -0.24, 0); part(arm, 0.11, 0.16, 0.12, c.skin, 0, -0.56, 0);
    limbs[s < 0 ? 'legL' : 'legR'] = leg; limbs[s < 0 ? 'armL' : 'armR'] = arm;
  }
  if (c.gun) { const gun = part(limbs.armR, 0.07, 0.12, 0.3, 0x111111, 0, -0.62, 0.1); gun.visible = false; limbs.gun = gun; }
  g.userData = { body, limbs };
  return g;
}

class Ped {
  constructor(kind, x, z, opts = {}) {
    this.kind = kind;
    let c;
    if (kind === 'cop') c = { skin: pick(SKINS), shirt: 0x26407a, pants: 0x141c30, hair: pick(HAIRS), cap: 0x141c30 };
    else if (kind === 'hero') c = { skin: 0xe0b090, shirt: 0xe8e8e8, jacket: 0x8a1c1c, pants: 0x1c2330, hair: 0x1a1a1a, gun: true };
    else if (kind === 'vance') c = { skin: 0xf0c8a0, shirt: 0xf0f0f0, jacket: 0xf4f0e8, pants: 0xf4f0e8, hair: 0xb0b0b0, tie: 0xd02020 };
    else c = { skin: pick(SKINS), shirt: pick(SHIRTS), pants: pick(PANTS), hair: pick(HAIRS), jacket: srand() < 0.3 ? pick(SHIRTS) : null };
    this.mesh = buildPedMesh(c); scene.add(this.mesh);
    this.p = new THREE.Vector3(x, groundY(x, z), z); this.h = opts.h || 0; this.vel = new THREE.Vector3();
    this.state = opts.state || 'walk'; this.anim = rr(0, 6); this.speed = 0; this.health = kind === 'cop' ? 100 : 60;
    this.t = 0; this.fleeFrom = null; this.r = 0.35; this.downT = 0; this.vy = 0; this.grounded = true; this.spin = 0;
    this.shootT = rr(0.5, 1.5);
    peds.push(this);
  }
  setupWalk(block) {
    this.block = block; this.corner = ri(0, 3); this.dir = srand() < 0.5 ? 1 : -1; this.state = 'walk'; this.walkSpeed = rr(1.2, 1.7);
    const c = this.cornerPos(block, this.corner); this.target = c;
  }
  cornerPos(b, k) { const i = 1.6; return [[b.x0 + i, b.z0 + i], [b.x1 - i, b.z0 + i], [b.x1 - i, b.z1 - i], [b.x0 + i, b.z1 - i]][((k % 4) + 4) % 4]; }
  update(dt) {
    const L = this.mesh.userData.limbs;
    if (this.state === 'hidden') return;
    let mvx = 0, mvz = 0, sp = 0;
    if (this.state === 'knocked' || this.state === 'dead') {
      if (!this.grounded) {
        this.vel.y -= 20 * dt; this.p.addScaledVector(this.vel, dt); this.spin += dt * 8;
        const g = groundY(this.p.x, this.p.z);
        if (this.p.y <= g) { this.p.y = g; this.grounded = true; this.vel.set(0, 0, 0); }
        resolveCircle(this.p, 0.3, this.p.y);
        this.mesh.rotation.set(-Math.PI / 2 + Math.sin(this.spin) * 0.6, this.h, 0, 'YXZ');
      } else this.mesh.rotation.set(-Math.PI / 2, this.h, 0, 'YXZ');
      this.mesh.position.set(this.p.x, this.p.y + (this.grounded ? 0.15 : 0.5), this.p.z);
      this.downT -= dt;
      if (this.state === 'knocked' && this.downT <= 0 && this.grounded) { this.state = 'flee'; this.t = 6; this.mesh.rotation.set(0, this.h, 0); }
      if (this.state === 'dead' && this.downT < -20 && this.p.distanceTo(camera.position) > 60) this.remove();
      return;
    }
    if (this.state === 'walk') {
      const dx = this.target[0] - this.p.x, dz = this.target[1] - this.p.z, d = Math.hypot(dx, dz);
      if (d < 0.6) this.nextCorner();
      else { mvx = dx / d; mvz = dz / d; sp = this.walkSpeed; }
      if (this.waitT > 0) { this.waitT -= dt; sp = 0; }
    } else if (this.state === 'flee') {
      this.t -= dt;
      const from = this.fleeFrom || player.p;
      let dx = this.p.x - from.x, dz = this.p.z - from.z; const d = Math.hypot(dx, dz) || 1;
      mvx = dx / d; mvz = dz / d; sp = 5.5;
      if (this.t <= 0) { const b = blockAt(this.p.x, this.p.z) || WORLD.blocks[0]; const bb = WORLD.blocks.find(q => q.bi === b.bi && q.bj === b.bj) || WORLD.blocks[0]; this.setupWalk(bb); }
    } else if (this.state === 'cop') {
      this.copUpdate(dt); return;
    } else if (this.state === 'run') { // scripted run to target
      const dx = this.target[0] - this.p.x, dz = this.target[1] - this.p.z, d = Math.hypot(dx, dz);
      if (d > 0.8) { mvx = dx / d; mvz = dz / d; sp = this.runSpeed || 5; }
    } else if (this.state === 'surrender') {
      L.armL.rotation.set(Math.PI, 0, 0.2); L.armR.rotation.set(Math.PI, 0, -0.2); L.legL.rotation.x = 0; L.legR.rotation.x = 0;
      this.mesh.position.copy(this.p); this.mesh.rotation.set(0, this.h, 0); return;
    }
    this.move(mvx, mvz, sp, dt);
  }
  move(mvx, mvz, sp, dt) {
    const L = this.mesh.userData.limbs;
    if (sp > 0) { const th = Math.atan2(mvx, mvz); this.h += wrapA(th - this.h) * Math.min(1, 10 * dt); }
    this.p.x += mvx * sp * dt; this.p.z += mvz * sp * dt;
    resolveCircle(this.p, this.r, this.p.y);
    if (this.kind !== 'hero') {
    if (!this.grounded || this.vy) { this.vy -= 20 * dt; this.p.y += this.vy * dt; }
    const g = Math.max(groundY(this.p.x, this.p.z), WATER_Y);
    if (this.p.y <= g || (this.grounded && this.p.y - g < 0.4)) { this.p.y = g; this.vy = 0; this.grounded = true; } else this.grounded = false;
    }
    this.anim += dt * sp * 2.6;
    const amp = Math.min(1, sp / 3) * 0.75;
    L.legL.rotation.x = Math.sin(this.anim) * amp; L.legR.rotation.x = -Math.sin(this.anim) * amp;
    if (!this.aiming) { L.armL.rotation.set(-Math.sin(this.anim) * amp * 0.8, 0, 0); L.armR.rotation.set(Math.sin(this.anim) * amp * 0.8, 0, 0); }
    this.mesh.position.set(this.p.x, this.p.y + Math.abs(Math.sin(this.anim)) * 0.05 * amp, this.p.z);
    this.mesh.rotation.set(0, this.h, 0);
  }
  nextCorner() {
    const b = this.block;
    if (srand() < 0.25) { // cross the street to a neighbour block
      const k = ((this.corner % 4) + 4) % 4;
      const opts = [];
      const nbs = { 0: [[-1, 0, 1], [0, -1, 3]], 1: [[1, 0, 0], [0, -1, 2]], 2: [[1, 0, 3], [0, 1, 1]], 3: [[-1, 0, 2], [0, 1, 0]] }[k];
      for (const [di, dj, kk] of nbs) { const nb = WORLD.blocks.find(q => q.bi === b.bi + di && q.bj === b.bj + dj); if (nb) opts.push([nb, kk]); }
      if (opts.length) { const [nb, kk] = pick(opts); this.block = nb; this.corner = kk; this.target = this.cornerPos(nb, kk); this.waitT = rr(0, 1.5); return; }
    }
    this.corner += this.dir; this.target = this.cornerPos(b, this.corner);
  }
  knock(vx, vz, power, byPlayer) {
    if (this.state === 'dead' || this.state === 'hidden' || this.state === 'surrender') return;
    if (this.kind === 'vance' && !byPlayer) return;
    if (this.kind === 'vance') this.caught = true;
    this.health -= power * 7;
    this.state = this.health <= 0 ? 'dead' : 'knocked'; this.downT = 3.5;
    this.vel.set(vx * 0.9, 3 + power * 0.3, vz * 0.9); this.grounded = false; this.p.y += 0.3;
    this.h = Math.atan2(-vx, -vz);
    AUD.punch(); spawnBlood(this.p.x, this.p.y + 1, this.p.z);
    if (byPlayer) G.crime(this.kind === 'cop' ? 'hitCop' : 'hitPed', this.p);
    panic(this.p, 25);
  }
  shot(dmg, from, byPlayer) {
    if (this.state === 'dead' || this.state === 'hidden' || this.state === 'surrender') return;
    if (this.kind === 'vance') { if (byPlayer) { this.caught = true; this.state = 'surrender'; spawnBlood(this.p.x, this.p.y + 1, this.p.z); } return; }
    this.health -= dmg; spawnBlood(this.p.x, this.p.y + 1.2, this.p.z);
    if (this.health <= 0) { this.state = 'dead'; this.downT = 0; this.grounded = false; this.vel.set((this.p.x - from.x) * 0.3, 2, (this.p.z - from.z) * 0.3); this.h = Math.atan2(from.x - this.p.x, from.z - this.p.z); }
    else if (this.kind !== 'cop' && this.state !== 'run') { this.state = 'flee'; this.t = 8; this.fleeFrom = from.clone ? from.clone() : from; }
    if (byPlayer) G.crime(this.kind === 'cop' ? (this.health <= 0 ? 'killCop' : 'shootCop') : (this.health <= 0 ? 'killPed' : 'shootPed'), this.p);
  }
  copUpdate(dt) {
    const L = this.mesh.userData.limbs;
    const tgt = player.inCar ? player.car.p : player.p;
    const dx = tgt.x - this.p.x, dz = tgt.z - this.p.z, d = Math.hypot(dx, dz);
    // return to car if player drives away
    if (this.car && !this.car.dead && !this.car.removed && player.inCar && d > 22) {
      const cx = this.car.p.x - this.p.x, cz = this.car.p.z - this.p.z, cd = Math.hypot(cx, cz);
      if (cd < 2.5) { this.state = 'hidden'; this.mesh.visible = false; this.car.crewOut = Math.max(0, (this.car.crewOut || 1) - 1); return; }
      this.move(cx / cd, cz / cd, 6, dt); return;
    }
    if (G.wanted === 0) { this.move(0, 0, 0, dt); return; }
    this.aiming = G.wanted >= 2 && d < 30 && !G.cine;
    if (d > 1.4) this.move(dx / d, dz / d, d > 6 || !this.aiming ? 5.8 : 0, dt); else this.move(0, 0, 0, dt);
    if (this.aiming) {
      this.h = Math.atan2(dx, dz); this.mesh.rotation.y = this.h;
      L.armR.rotation.set(-Math.PI / 2, 0, 0); L.armL.rotation.set(-Math.PI / 2.3, 0, 0.4);
      this.shootT -= dt;
      if (this.shootT <= 0 && d < 30 && lineOfSight(this.p.x, this.p.z, tgt.x, tgt.z)) {
        this.shootT = rr(0.8, 1.6);
        const from = new THREE.Vector3(this.p.x + Math.sin(this.h) * 0.6, this.p.y + 1.35, this.p.z + Math.cos(this.h) * 0.6);
        const hitChance = player.inCar ? 0.3 : 0.36 - Math.min(0.2, player.speed * 0.03);
        const to = new THREE.Vector3(tgt.x + rr(-1, 1), (player.inCar ? player.car.p.y + 1 : player.p.y + 1.2), tgt.z + rr(-1, 1));
        tracer(from, to); AUD.shot(from); PFX.fire.spawn(from.x, from.y, from.z, 0, 0, 0, 0.06, 0.8, 0.2, 0xffe080, 0xff8000, 1);
        if (Math.random() < hitChance) G.playerHurt(player.inCar ? 2.5 : 5, this.p);
      }
    } else this.aiming = false;
    // bust
    if (!player.inCar && d < 1.8 && !G.cine) G.bustT += dt * 1.0;
  }
  remove() { scene.remove(this.mesh); const i = peds.indexOf(this); if (i >= 0) peds.splice(i, 1); this.removed = true; }
}
function panic(pos, radius) {
  for (const p of peds) if ((p.state === 'walk') && p.kind === 'civ' && p.p.distanceTo(pos) < radius) { p.state = 'flee'; p.t = rr(5, 9); p.fleeFrom = pos.clone(); }
}

// ---------- particles ----------
class Particles {
  constructor(max, additive) {
    this.max = max; this.n = 0; this.i = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    this.d = []; for (let k = 0; k < max; k++) this.d.push({ life: 0 });
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: 600 } },
      vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float scale;
        void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 c=gl_PointCoord-0.5; float d=length(c); if(d>0.5) discard; float a=smoothstep(0.5,0.0,d)*vA; gl_FragColor=vec4(vC*${additive ? '1.5' : '1.0'},a); }`
    });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; scene.add(this.points); this.mat = m;
  }
  spawn(x, y, z, vx, vy, vz, life, s0, s1, c0, c1, a0, grav = 0) {
    const k = this.i; this.i = (this.i + 1) % this.max; const d = this.d[k];
    d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.life = d.max = life; d.s0 = s0; d.s1 = s1;
    d.c0 = new THREE.Color(c0); d.c1 = new THREE.Color(c1); d.a0 = a0; d.g = grav;
  }
  update(dt) {
    const c = new THREE.Color();
    for (let k = 0; k < this.max; k++) {
      const d = this.d[k];
      if (d.life <= 0) { this.alpha[k] = 0; this.size[k] = 0; continue; }
      d.life -= dt; const t = 1 - d.life / d.max;
      d.vy -= d.g * dt; d.vx *= 1 - dt * 0.8; d.vz *= 1 - dt * 0.8; d.vy *= 1 - dt * 0.3;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y < WATER_Y && d.g > 0) d.life = 0;
      this.pos[k * 3] = d.x; this.pos[k * 3 + 1] = d.y; this.pos[k * 3 + 2] = d.z;
      c.copy(d.c0).lerp(d.c1, t); this.col[k * 3] = c.r; this.col[k * 3 + 1] = c.g; this.col[k * 3 + 2] = c.b;
      this.size[k] = lerp(d.s0, d.s1, t); this.alpha[k] = d.a0 * (1 - t) * Math.min(1, t * 8 + 0.3);
    }
    const g = this.points.geometry; for (const a of ['position', 'color', 'size', 'alpha']) g.attributes[a].needsUpdate = true;
    this.mat.uniforms.scale.value = renderer.domElement.height / 2 / Math.tan(camera.fov * Math.PI / 360);
  }
}
const PFX = {};
function spawnSparks(x, y, z, n) { for (let i = 0; i < n; i++) PFX.fire.spawn(x, y, z, rr(-6, 6), rr(1, 6), rr(-6, 6), rr(0.2, 0.5), 0.12, 0.05, 0xffe0a0, 0xff6000, 1, 15); }
function spawnBlood(x, y, z) { for (let i = 0; i < 10; i++) PFX.smoke.spawn(x, y, z, rr(-2, 2), rr(0, 3), rr(-2, 2), 0.5, 0.25, 0.1, 0x8a0000, 0x400000, 0.9, 12); }
function explosion(x, y, z, scale = 1, srcCar) {
  AUD.explosion(new THREE.Vector3(x, y, z));
  for (let i = 0; i < 40 * Math.min(scale, 1.4); i++) PFX.fire.spawn(x + rr(-1, 1), y + rr(-0.5, 1), z + rr(-1, 1), rr(-8, 8) * scale, rr(2, 12), rr(-8, 8) * scale, rr(0.5, 1.1), rr(1.2, 2.2) * scale, 0.4, 0xff9a40, 0x901000, 0.45, 4);
  for (let i = 0; i < 40 * scale; i++) PFX.smoke.spawn(x + rr(-2, 2), y + rr(0, 2), z + rr(-2, 2), rr(-4, 4), rr(2, 8), rr(-4, 4), rr(2.5, 5), 2 * scale, 8 * scale, 0x2a2622, 0x0c0b0a, 0.85);
  spawnSparks(x, y, z, 30);
  G.flashLight(x, y + 2, z);
  const pos = new THREE.Vector3(x, y, z);
  const dcam = camera.position.distanceTo(pos); G.shake = Math.max(G.shake, Math.max(0, 1.2 - dcam / 60));
  for (const c of cars) if (c !== srcCar && !c.dead) { const d = c.p.distanceTo(pos); if (d < 9) { c.damage((9 - d) * 14); const k = (9 - d) * 1.5 / c.mass; c.vx += (c.p.x - x) / (d + .1) * k; c.vz += (c.p.z - z) / (d + .1) * k; } }
  for (const p of peds) { const d = p.p.distanceTo(pos); if (d < 8 && p.state !== 'hidden') p.knock((p.p.x - x) * 3, (p.p.z - z) * 3, 12, false); }
  if (!player.inCar) { const d = player.p.distanceTo(pos); if (d < 8) G.playerHurt((8 - d) * 9, pos); }
  panic(pos, 60);
}
// tracers
const tracers = [];
function tracer(a, b) {
  const g = new THREE.BufferGeometry().setFromPoints([a, b]);
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(4, 3.2, 1.5), transparent: true, opacity: 1, toneMapped: false }));
  scene.add(l); tracers.push({ l, t: 0.08 });
}
function updateTracers(dt) { for (let i = tracers.length - 1; i >= 0; i--) { const t = tracers[i]; t.t -= dt; t.l.material.opacity = Math.max(0, t.t / 0.08); if (t.t <= 0) { scene.remove(t.l); t.l.geometry.dispose(); t.l.material.dispose(); tracers.splice(i, 1); } } }

// skid marks
const SKID = { n: 600, i: 0 };
function initSkids() {
  const g = new THREE.BufferGeometry(); SKID.pos = new Float32Array(SKID.n * 6 * 3);
  g.setAttribute('position', new THREE.BufferAttribute(SKID.pos, 3));
  SKID.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  SKID.mesh.frustumCulled = false; scene.add(SKID.mesh);
}
function addSkid(car) {
  if (!car._sk) car._sk = [null, null];
  const T = car.T, fx = Math.sin(car.h), fz = Math.cos(car.h), rx = -fz, rz = fx, off = -(T.L / 2 - 0.85);
  for (let s = 0; s < 2; s++) {
    const sx = s ? 1 : -1;
    const x = car.p.x + fx * off + rx * sx * (T.W / 2 - 0.2), z = car.p.z + fz * off + rz * sx * (T.W / 2 - 0.2), y = car.p.y + 0.035;
    const prev = car._sk[s];
    if (prev && Math.hypot(prev[0] - x, prev[1] - z) < 3) {
      const k = SKID.i; SKID.i = (SKID.i + 1) % SKID.n; const w = 0.14;
      const q = [[prev[0] - rx * w, prev[2], prev[1] - rz * w], [prev[0] + rx * w, prev[2], prev[1] + rz * w], [x + rx * w, y, z + rz * w], [x - rx * w, y, z - rz * w]];
      const tri = [q[0], q[1], q[2], q[0], q[2], q[3]];
      tri.forEach((v, j) => SKID.pos.set(v, k * 18 + j * 3));
      SKID.mesh.geometry.attributes.position.needsUpdate = true;
    }
    car._sk[s] = [x, z, y];
  }
}

// ---------- AI ----------
const _tmpNodes = [];
function laneInfo(a, b) {
  const A = WORLD.nodes[a], B = WORLD.nodes[b]; const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1;
  const ux = dx / d, uz = dz / d; return { A, B, ux, uz, rx: -uz, rz: ux, d };
}
function chooseNext(from, to, trafficOnly = true) {
  const opts = WORLD.nodes[to].nb.filter(n => n !== from && (!trafficOnly || WORLD.nodes[n].traffic));
  return opts.length ? pick(opts) : from;
}
function steerTo(car, tx, tz) {
  const th = Math.atan2(tx - car.p.x, tz - car.p.z); const diff = wrapA(th - car.h);
  const rev = car.fwd < -1;
  return clamp(diff * 2.2 * (rev ? -1 : 1), -1, 1);
}
function obstacleAhead(car, range) {
  const fx = Math.sin(car.h), fz = Math.cos(car.h);
  let best = range;
  const check = (x, z) => { const dx = x - car.p.x, dz = z - car.p.z; const al = dx * fx + dz * fz; if (al < 1 || al > best) return; const ac = Math.abs(dx * fz - dz * fx); if (ac < 2.2) best = al; };
  for (const c of cars) if (c !== car && !c.sinking) check(c.p.x, c.p.z);
  if (!player.inCar) check(player.p.x, player.p.z);
  for (const p of peds) if (p.state === 'walk' || p.state === 'flee') check(p.p.x, p.p.z);
  return best;
}
function aiTraffic(car, dt) {
  const ai = car.ai;
  if (ai.panic > 0) ai.panic -= dt;
  let li = laneInfo(ai.from, ai.to);
  const ax = li.A.x + li.rx * LANE, az = li.A.z + li.rz * LANE;
  const t = (car.p.x - ax) * li.ux + (car.p.z - az) * li.uz;
  const remain = li.d - t;
  if (remain < 9) { ai.from = ai.to; ai.to = ai.next; ai.next = chooseNext(ai.from, ai.to); li = laneInfo(ai.from, ai.to); }
  const li2 = laneInfo(ai.from, ai.to);
  const bx = li2.A.x + li2.rx * LANE, bz = li2.A.z + li2.rz * LANE;
  const t2 = (car.p.x - bx) * li2.ux + (car.p.z - bz) * li2.uz;
  const look = Math.max(t2, -6) + 6 + car.speed * 0.3;
  const tx = bx + li2.ux * look, tz = bz + li2.uz * look;
  car.inp.s = steerTo(car, tx, tz);
  // speed
  const nxt = laneInfo(ai.to, ai.next); const turning = Math.abs(nxt.ux * li2.ux + nxt.uz * li2.uz) < 0.5;
  const rem2 = li2.d - t2;
  let want = ai.panic > 0 ? ai.cruise * 1.6 : ai.cruise;
  if (turning && rem2 < 22) want = Math.min(want, 7);
  if (Math.abs(car.inp.s) > 0.6) want = Math.min(want, 7);
  const obs = obstacleAhead(car, 14);
  if (obs < 14) want = Math.min(want, Math.max(0, (obs - 5) * 1.2));
  const vf = car.fwd;
  car.inp.t = clamp((want - vf) * 0.4, -1, 1); car.inp.hb = 0;
  // stuck
  if (want > 3 && vf < 0.5) { ai.stuck = (ai.stuck || 0) + dt; } else ai.stuck = 0;
  if (ai.stuck > 6) { ai.stuck = 0; ai.reverse = 1.2; }
  if (obs < 14 && vf < 0.3) { ai.wait = (ai.wait || 0) + dt; if (ai.wait > 5 && Math.random() < 0.02) AUD.horn && car.p.distanceTo(camera.position) < 30 && AUD.horn(); } else ai.wait = 0;
  if (ai.wait > 8) { ai.wait = 0; ai.reverse = 1.0; }
  if (ai.reverse > 0) { ai.reverse -= dt; car.inp.t = -0.7; car.inp.s = -car.inp.s; }
}
function aiChase(car, dt, target, tvx, tvz, opts = {}) {
  const ai = car.ai; ai.tick = (ai.tick || 0) - dt;
  const dx = target.x - car.p.x, dz = target.z - car.p.z, d = Math.hypot(dx, dz);
  if (ai.tick <= 0) {
    ai.tick = 0.4; ai.los = d < 55 && lineOfSight(car.p.x, car.p.z, target.x, target.z);
    if (!ai.los) {
      const a = nearestNode(car.p.x, car.p.z), b = nearestNode(target.x, target.z);
      ai.path = bfsPath(a, b);
    }
  }
  let tx, tz;
  if (ai.los || d < 14) { const lead = clamp(d / 25, 0, 1.2); tx = target.x + tvx * lead; tz = target.z + tvz * lead; }
  else if (ai.path && ai.path.length) {
    let k = 0; const fx = Math.sin(car.h), fz = Math.cos(car.h);
    while (k < ai.path.length - 1) { const n = WORLD.nodes[ai.path[k]]; const ndx = n.x - car.p.x, ndz = n.z - car.p.z; if (Math.hypot(ndx, ndz) < 10 || (ndx * fx + ndz * fz < 0 && Math.hypot(ndx, ndz) < 40)) k++; else break; }
    const n = WORLD.nodes[ai.path[k]]; tx = n.x; tz = n.z;
    if (k === ai.path.length - 1) { tx = target.x; tz = target.z; }
  } else { tx = target.x; tz = target.z; }
  car.inp.s = steerTo(car, tx, tz);
  const ang = Math.abs(wrapA(Math.atan2(tx - car.p.x, tz - car.p.z) - car.h));
  const vf = car.fwd;
  let t = 1;
  if (ang > 0.7 && vf > 15) t = -0.6;
  car.inp.hb = ang > 1.2 && vf > 10 ? 1 : 0;
  if (opts.stopDist && d < opts.stopDist) t = vf > 1 ? -1 : 0;
  if (opts.maxSpeed && vf > opts.maxSpeed) t = 0;
  if (opts.boxIn && d < 18 && opts.boxIn < 6 && vf > 7) t = -0.6;
  // stuck handling
  if (t > 0.3 && Math.abs(vf) < 1.5 && !(opts.stopDist && d < opts.stopDist)) ai.stuck = (ai.stuck || 0) + dt; else ai.stuck = Math.max(0, (ai.stuck || 0) - dt);
  if (ai.stuck > 1.2) { ai.stuck = 0; ai.reverse = 1.1; }
  if (ai.reverse > 0) { ai.reverse -= dt; t = -1; car.inp.s = -car.inp.s; car.inp.hb = 0; }
  car.inp.t = t;
  return d;
}
function aiRoute(car, dt) { // follow explicit node route (limo)
  const ai = car.ai;
  if (ai.k >= ai.route.length - 1) { car.inp.t = car.fwd > 1 ? -1 : 0; car.inp.s = 0; return true; }
  const li = laneInfo(ai.route[ai.k], ai.route[ai.k + 1]);
  const off = WORLD.nodes[ai.route[ai.k + 1]].traffic ? LANE * 0.5 : 0;
  const ax = li.A.x + li.rx * off, az = li.A.z + li.rz * off;
  const t = (car.p.x - ax) * li.ux + (car.p.z - az) * li.uz;
  if (li.d - t < 8) { ai.k++; return false; }
  const look = Math.max(t, -4) + 7 + car.speed * 0.35;
  const tx = ax + li.ux * Math.min(look, li.d + 4), tz = az + li.uz * Math.min(look, li.d + 4);
  car.inp.s = steerTo(car, tx, tz);
  let want = ai.cruise;
  if (ai.k + 2 < ai.route.length) { const n2 = laneInfo(ai.route[ai.k + 1], ai.route[ai.k + 2]); if (Math.abs(n2.ux * li.ux + n2.uz * li.uz) < 0.5 && li.d - t < 30) want = 9; }
  const vf = car.fwd; let th = clamp((want - vf) * 0.3, -1, 1);
  if (th > 0.3 && Math.abs(vf) < 1.2) ai.stuck = (ai.stuck || 0) + dt; else ai.stuck = 0;
  if (ai.stuck > 1.5) { ai.stuck = 0; ai.reverse = 1.2; }
  if (ai.reverse > 0) { ai.reverse -= dt; th = -1; car.inp.s = -car.inp.s; }
  car.inp.t = th; car.inp.hb = 0;
  return false;
}

// ---------- traffic + peds population ----------
function spawnTrafficCar(near, minD, maxD, police) {
  for (let tries = 0; tries < 12; tries++) {
    const a = WORLD.nodes[ri(0, 48)]; const b = WORLD.nodes[pick(a.nb.filter(n => WORLD.nodes[n].traffic))];
    if (!b) continue;
    const li = laneInfo(a.id, b.id); const t = rr(12, li.d - 14);
    const x = a.x + li.ux * t + li.rx * LANE, z = a.z + li.uz * t + li.rz * LANE;
    const d = Math.hypot(x - near.x, z - near.z);
    if (d < minD || d > maxD) continue;
    if (cars.some(c => Math.hypot(c.p.x - x, c.p.z - z) < 9)) continue;
    const c = new Car(police ? 'police' : pick(TRAFFIC_TYPES), x, z, Math.atan2(li.ux, li.uz));
    c.driver = 'ai'; c.ai = { mode: police ? 'police' : 'traffic', from: a.id, to: b.id, next: chooseNext(a.id, b.id), cruise: rr(9, 13) };
    const sp = c.ai.cruise * 0.8; c.vx = li.ux * sp; c.vz = li.uz * sp;
    return c;
  }
  return null;
}
function spawnPed(near, minD, maxD) {
  for (let tries = 0; tries < 10; tries++) {
    const b = pick(WORLD.blocks); const p = new Ped('civ', 0, 0);
    p.setupWalk(b); const c = p.cornerPos(b, p.corner); const n = p.cornerPos(b, p.corner + 1); const t = srand();
    p.p.set(lerp(c[0], n[0], t), 0.15, lerp(c[1], n[1], t)); p.corner++; p.target = n;
    const d = Math.hypot(p.p.x - near.x, p.p.z - near.z);
    if (d < minD || d > maxD) { p.remove(); continue; }
    return p;
  }
  return null;
}
