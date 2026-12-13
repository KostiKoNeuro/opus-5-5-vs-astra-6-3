// ===== GAME: player, camera, wanted level, police, mission, HUD =====
let renderer, scene, camera, composer, bloom, sun, hemi, headLight, skyMesh, skyMat, pmrem, envScene, envRT;
const LIGHTS = [];
const $ = id => document.getElementById(id);
const G = {
  t: 0, hour: 18.4, timeScale: 1, slowmo: 1, paused: true, started: false, cine: false, cineCam: null,
  wanted: 0, minWanted: 0, evade: 0, seen: false, bustT: 0, shake: 0, money: 120, gps: null, gpsTarget: null, marker: null,
  rain: 0, rainTarget: 0, checkpoint: 0, failFlag: null, waiters: [], stats: { stolen: 0, topSpeed: 0, start: 0, jumps: 0, copsWrecked: 0 },
  bomb: { active: false, fuse: 5 }, limo: null, limoHP: 100, goldCar: null, heli: null, envTimer: 0, missionDone: false,
};
const player = { p: new THREE.Vector3(), h: 0, vy: 0, grounded: true, inCar: false, car: null, health: 100, speed: 0, ped: null, swim: false, knockT: 0, fireT: 0, aimT: 0, nitro: 1, enterT: 0, airT: 0, vx: 0, vz: 0 };
const keys = {}; let mouseDown = false, rmb = false, locked = false;
const camS = { yaw: Math.PI, pitch: 0.22, lastMouse: -10, mode: 0, pos: new THREE.Vector3() };

// ---------------- boot ----------------
window.bootGame = async function () {
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.2, 2600); window.camera = camera;
  scene.fog = new THREE.Fog(0x88aacc, 140, 820);
  // sky
  skyMat = makeSkyMaterial(); skyMesh = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), skyMat); skyMesh.renderOrder = -1; scene.add(skyMesh);
  envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat));
  const cityGlow = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x302018, side: THREE.BackSide }));
  cityGlow.position.y = -2; envScene.add(cityGlow);
  pmrem = new THREE.PMREMGenerator(renderer);
  // lights
  hemi = new THREE.HemisphereLight(0xbcd4ff, 0x40382c, 1); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.near = 10; sc.far = 500;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
  headLight = new THREE.SpotLight(0xfff2d8, 0, 70, 0.55, 0.5, 1.2); scene.add(headLight, headLight.target);
  for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xff0000, 0, 30, 1.6); scene.add(l); LIGHTS.push(l); }
  // world
  $('loadmsg').textContent = 'Paving the streets…';
  await new Promise(r => setTimeout(r, 30));
  buildWorld(scene);
  PFX.smoke = new Particles(1400, false); PFX.fire = new Particles(1400, true);
  initSkids(); initRain(); initMarker();
  // composer
  composer = new ADDONS.EffectComposer(renderer);
  composer.addPass(new ADDONS.RenderPass(scene, camera));
  bloom = new ADDONS.UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.7, 0.55, 1.0);
  composer.addPass(bloom); composer.addPass(new ADDONS.OutputPass());
  // population
  for (const s of WORLD.parkSpots) {
    const type = s.type || (srand() < 0.12 ? 'sports' : srand() < 0.2 ? 'muscle' : pick(TRAFFIC_TYPES));
    const c = new Car(type, s.x, s.z, s.h); if (s.id) G[s.id] = c;
  }
  const P = WORLD.POI;
  G.goldCar = new Car('gold', P.casinoCar.x, P.casinoCar.z, P.casinoCar.h);
  player.ped = new Ped('hero', P.start.x, P.start.z); peds.splice(peds.indexOf(player.ped), 1); player.ped.state = 'player';
  player.p.set(P.start.x, 0, P.start.z); player.h = P.start.h; camS.yaw = P.start.h;
  for (let i = 0; i < 26; i++) spawnTrafficCar(player.p, 30, 260);
  for (let i = 0; i < 2; i++) { const c = spawnTrafficCar(player.p, 60, 300, true); }
  for (let i = 0; i < 40; i++) spawnPed(player.p, 8, 150);
  setTime(G.hour); updateEnv(true);
  setupInput();
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  // pre-render one frame for warm-up
  camera.position.set(-260, 60, 420); camera.lookAt(0, 0, 0); composer.render();
  $('play').disabled = false; $('play').textContent = 'PLAY'; $('loadmsg').textContent = 'Best with headphones · voices use your browser\'s speech synth';
  $('play').onclick = startGame;
  requestAnimationFrame(loop);
};

function startGame() {
  AUD.init(); if (AUD.ctx.state === 'suspended') AUD.ctx.resume();
  $('menu').style.display = 'none'; $('hud').style.display = 'block';
  G.paused = false; G.started = true; G.stats.start = performance.now();
  try { $('game').requestPointerLock(); } catch (e) { }
  missionMain();
}

// ---------------- input ----------------
function setupInput() {
  const cv = $('game');
  addEventListener('keydown', e => {
    if (e.repeat) { keys[e.code] = true; return; }
    keys[e.code] = true;
    if (!G.started) return;
    if (e.code === 'Space' && G.skippable) { G.skip = true; }
    if (e.code === 'KeyF') G.wantUse = true;
    if (e.code === 'KeyR' && player.inCar) { const n = AUD.nextStation(); popRadio(n); }
    if (e.code === 'KeyH' && player.inCar) { AUD.horn(); panic(player.p, 15); }
    if (e.code === 'KeyC') { camS.mode = (camS.mode + 1) % (player.inCar ? 3 : 2); camS.cine = null; if (camS.mode === 2) help('🎬 Cinematic camera — <kbd>C</kbd> to switch back', 2.5); }
    if (e.code === 'KeyV') { AUD.voices = !AUD.voices; help(AUD.voices ? 'Character voices <b>ON</b>' : 'Character voices <b>OFF</b>', 2); if (!AUD.voices) speechSynthesis.cancel(); }
    if (e.code === 'KeyM') { AUD.muted = !AUD.muted; AUD.master.gain.value = AUD.muted ? 0 : 0.8; }
    if (e.code === 'Escape') setPause(true);
    if (e.code === 'Enter' && $('cont').style.display === 'inline-block') $('cont').click();
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', e => keys[e.code] = false);
  cv.addEventListener('mousedown', e => {
    if (!G.started) return;
    if (!locked) { cv.requestPointerLock && cv.requestPointerLock(); }
    if (e.button === 0) mouseDown = true; if (e.button === 2) rmb = true;
  });
  addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; if (e.button === 2) rmb = false; });
  addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; if (locked) setPause(false); else if (G.started && !G.ending) setPause(true); });
  addEventListener('mousemove', e => {
    if (!locked) return;
    camS.yaw -= e.movementX * 0.0024; camS.pitch = clamp(camS.pitch + e.movementY * 0.0022, -0.5, 1.2); camS.lastMouse = G.t;
  });
  $('pause').onclick = () => { $('game').requestPointerLock(); setPause(false); };
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseDown = false; });
}
function setPause(p) {
  if (!G.started || G.ending) return;
  G.paused = p; $('pause').style.display = p ? 'flex' : 'none';
  if (AUD.ctx) p ? AUD.ctx.suspend() : AUD.ctx.resume();
}

// ---------------- HUD helpers ----------------
let helpTimer = 0, bannerTimer = 0, radioTimer = 0;
function help(html, dur = 5) { $('help').innerHTML = html; $('help').style.opacity = 1; helpTimer = dur; }
function banner(html, dur = 3, color = '#ffd54a') { $('banner').innerHTML = html; $('banner').style.color = color; $('banner').style.opacity = 1; bannerTimer = dur; }
function bigText(t, color = '#d02525') { $('bigtext').textContent = t; $('bigtext').style.color = color; $('bigtext').style.opacity = t ? 1 : 0; }
function setObjective(html) { $('objective').innerHTML = html; }
function popRadio(n) { $('radio').textContent = '📻 ' + n; radioTimer = 4; }
const WHO_COL = { LOTUS: '#ff7ab0', '???': '#9a9a9a', HALE: '#7ad0ff', ROOK: '#ffd54a', VANCE: '#ffffff', DJ: '#9fe' };
let subTimer = 0;
function subtitle(who, text, dur) {
  $('subtitle').innerHTML = `<span class="who" style="color:${WHO_COL[who] || '#fff'}">${who}:</span>${text}`;
  $('subtitle').style.opacity = 1; subTimer = dur; AUD.say(who, text);
}
function flash(a = 0.6) { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; }); }

// ---------------- mission plumbing ----------------
const FAIL = { fail: true };
function until(cond) { return new Promise((res, rej) => G.waiters.push({ cond, res, rej })); }
function wait(s) { const end = G.t + s; return until(() => G.t >= end); }
function waitReal(s) { return new Promise(r => setTimeout(r, s * 1000)); }
async function say(who, text, extra = 0) { const dur = 1.4 + text.length * 0.058 + extra; subtitle(who, text, dur); G.ducking = true; await wait(dur); G.ducking = false; }
async function call(who, lines) { AUD.phone(); help(`📱 Incoming call — <b>${who === '???' ? 'UNKNOWN NUMBER' : who}</b>`, 2.5); await wait(2); for (const l of lines) await say(l[0], l[1]); }
function processWaiters() {
  if (G.failFlag) { const w = G.waiters; G.waiters = []; for (const x of w) x.rej(FAIL); return; }
  for (let i = G.waiters.length - 1; i >= 0; i--) { const w = G.waiters[i]; let ok = false; try { ok = w.cond(); } catch (e) { console.error(e); } if (ok) { G.waiters.splice(i, 1); w.res(); } }
}
function setMarker(pos, opts = {}) { G.marker = pos ? Object.assign({ x: pos.x, z: pos.z, follow: opts.follow || null, color: opts.color || 0xffd54a }) : null; G.gpsTarget = G.marker; }
function playerPos() { return player.inCar ? player.car.p : player.p; }
function distTo(o) { const p = playerPos(); return Math.hypot(p.x - o.x, p.z - o.z); }

// ---------------- player ----------------
function enterCar(car) {
  const wasAI = car.driver === 'ai';
  if (wasAI) {
    const side = { x: car.p.x + Math.cos(car.h) * (car.T.W / 2 + 0.7), z: car.p.z - Math.sin(car.h) * (car.T.W / 2 + 0.7) };
    const kind = car.isPolice ? 'cop' : 'civ';
    const d = new Ped(kind, side.x, side.z); d.knock(Math.cos(car.h) * 4, -Math.sin(car.h) * 4, 1, false);
    if (kind === 'cop') { d.afterKnock = 'cop'; }
    G.crime(car.isPolice ? 'stealCop' : 'carjack', car.p);
    if (car.isPolice && car.crew) car.crew = [];
  } else if (car.isPolice) G.crime('stealCop', car.p);
  car.driver = 'player'; car.ai = null; player.inCar = true; player.car = car;
  player.ped.mesh.visible = false; G.stats.stolen++;
  $('carname').textContent = car.T.name.toUpperCase(); $('speedo').style.display = 'block';
  if (AUD.station === 0) AUD.station = 1; popRadio(AUD.stationNames[AUD.station]);
  camS.lastMouse = -10;
  if (G.onEnterCar) G.onEnterCar(car);
}
function exitCar(force) {
  const car = player.car; if (!car) return;
  const sp = car.speed;
  if (sp > 9 && !force) {}
  let ex = car.p.x + Math.cos(car.h) * (car.T.W / 2 + 0.8), ez = car.p.z - Math.sin(car.h) * (car.T.W / 2 + 0.8);
  if (pointBlocked(ex, ez, 1)) { ex = car.p.x - Math.cos(car.h) * (car.T.W / 2 + 0.8); ez = car.p.z + Math.sin(car.h) * (car.T.W / 2 + 0.8); }
  player.p.set(ex, car.p.y, ez); player.h = car.h; player.vy = 0;
  car.driver = null; car.inp.t = 0; car.inp.s = 0; car.inp.hb = 0; car.inp.nitro = 0;
  player.inCar = false; player.car = null; player.ped.mesh.visible = true;
  if (sp > 9) { player.knockT = 1.0; player.vx = car.vx * 0.5; player.vz = car.vz * 0.5; G.playerHurt(Math.min(25, sp * 0.8)); }
  $('speedo').style.display = 'none';
  if (window.speechSynthesis && AUD.station === 3 && !AUD.dialogSpeaking) speechSynthesis.cancel();
}
function nearestCar(r) {
  let best = null, bd = r;
  for (const c of cars) { if (c.sinking || c.dead && c.health <= 0 && c.burnT > 0) continue; const d = c.p.distanceTo(player.p) - c.T.L * 0.3; if (d < bd && Math.abs(c.p.y - player.p.y) < 2.5) { bd = d; best = c; } }
  return best;
}
const _v = new THREE.Vector3();
function updatePlayer(dt) {
  const pd = player.ped, L = pd.mesh.userData.limbs;
  if (player.inCar) {
    const car = player.car;
    if (!G.cine) {
      car.inp.t = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      car.inp.s = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
      car.inp.hb = keys.Space ? 1 : 0;
      car.inp.nitro = (keys.ShiftLeft || keys.ShiftRight) && player.nitro > 0.02 && car.inp.t > 0 ? 1 : 0;
    } else { car.inp.nitro = 0; }
    if (car.inp.nitro) { player.nitro = Math.max(0, player.nitro - dt / 4); if (Math.random() < 0.8) { const bx = car.p.x - Math.sin(car.h) * car.T.L / 2, bz = car.p.z - Math.cos(car.h) * car.T.L / 2; PFX.fire.spawn(bx, car.p.y + 0.4, bz, -car.vx * 0.2, 0.3, -car.vz * 0.2, 0.18, 0.5, 0.1, 0x80c0ff, 0x2040ff, 1); } }
    else player.nitro = Math.min(1, player.nitro + dt / 12);
    player.p.copy(car.p); player.speed = car.speed;
    G.stats.topSpeed = Math.max(G.stats.topSpeed, car.speed * 3.6);
    if (car.slip > 3.5 && car.grounded) addSkid(car); else car._sk = null;
    // stunt detection
    if (!car.grounded) { if (!player.airStart) player.airStart = { x: car.p.x, z: car.p.z, t: G.t }; player.airT += dt; const hAbove = car.p.y - groundY(car.p.x, car.p.z); if (player.airT > 0.35 && hAbove > 2.2 && !G.cine) G.slowmo = 0.45; }
    else if (player.airStart) {
      const dist = Math.hypot(car.p.x - player.airStart.x, car.p.z - player.airStart.z);
      if (player.airT > 0.9 && dist > 18 && !car.sinking) { const bonus = Math.round(dist * 12 / 10) * 10; G.money += bonus; G.stats.jumps++; banner(`STUNT BONUS<small>${Math.round(dist)} m jump · $${bonus}</small>`, 2.5, '#7dff8a'); }
      player.airStart = null; player.airT = 0; G.slowmo = 1;
    }
    if (car.health < 22 && !car.dead && (G.fireWarnT = (G.fireWarnT || 0) - dt) <= 0) { G.fireWarnT = 6; help('🔥 Your car is about to blow — <kbd>F</kbd> <b>get out!</b>', 3); }
    if (G.wantUse && !G.cine) { G.wantUse = false; if (!(G.bomb.active && car === G.goldCar && car.speed > 3)) exitCar(); else help('Bailing out at speed with a bomb? <b>Find the sea.</b>', 2); }
    return;
  }
  player.speed = 0;
  if (player.health <= 0) return;
  // knocked down
  if (player.knockT > 0) {
    player.knockT -= dt; player.p.x += player.vx * dt; player.p.z += player.vz * dt; player.vx *= 0.9; player.vz *= 0.9;
    resolveCircle(player.p, 0.35, player.p.y);
    player.p.y = Math.max(groundY(player.p.x, player.p.z), player.p.y - dt * 8);
    pd.mesh.position.copy(player.p); pd.mesh.position.y += 0.2; pd.mesh.rotation.set(-Math.PI / 2, player.h, 0, 'YXZ'); return;
  }
  let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  let str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (G.cine) fwd = str = 0;
  const fx = Math.sin(camS.yaw), fz = Math.cos(camS.yaw), rx = -fz, rz = fx;
  let mx = fx * fwd + rx * str, mz = fz * fwd + rz * str; const ml = Math.hypot(mx, mz);
  if (ml > 0) { mx /= ml; mz /= ml; }
  const sprint = keys.ShiftLeft || keys.ShiftRight;
  const aiming = (rmb || player.fireT > 0) && !player.swim && !G.cine;
  let sp = ml > 0 ? (player.swim ? 3 : sprint ? 8.2 : 4.4) : 0;
  if (aiming && sp > 4.4) sp = 4.4;
  pd.aiming = aiming;
  pd.p.copy(player.p);
  const g0 = groundY(player.p.x, player.p.z);
  player.swim = g0 < -5 && player.p.y < WATER_Y + 0.2;
  pd.move(mx, mz, sp, dt);
  // override position handling for player: jump/swim
  player.p.copy(pd.p);
  if (aiming) { player.h = camS.yaw; } else if (sp > 0) player.h = pd.h;
  pd.h = player.h; pd.mesh.rotation.y = player.h;
  // vertical
  const g = groundY(player.p.x, player.p.z);
  if (keys.Space && player.grounded && !player.swim && !G.cine) { player.vy = 6.5; player.grounded = false; }
  if (!player.grounded) { player.vy -= 20 * dt; player.p.y += player.vy * dt; }
  if (g < -5) { // water
    if (player.p.y <= WATER_Y - 1.1) { player.p.y = WATER_Y - 1.1; player.vy = 0; player.grounded = true; if (!player.swim) { AUD.splash(); } player.swim = true; }
    else if (player.grounded) { player.grounded = false; }
  } else {
    if (player.p.y <= g || (player.grounded && player.p.y - g < 0.5) || (player.swim && g - player.p.y < 2)) { player.p.y = g; player.vy = 0; player.grounded = true; player.swim = false; }
    else player.grounded = false;
  }
  pd.p.copy(player.p); pd.grounded = true; pd.vy = 0;
  pd.mesh.position.copy(player.p);
  if (player.swim) { pd.anim += dt * 6; L.armL.rotation.x = Math.sin(pd.anim) * 2; L.armR.rotation.x = -Math.sin(pd.anim) * 2; }
  // push out of cars
  for (const c of cars) {
    const dx = player.p.x - c.p.x, dz = player.p.z - c.p.z; if (dx * dx + dz * dz > 30 || Math.abs(c.p.y - player.p.y) > 2) continue;
    for (const off of c.circ) {
      const [cx, cz] = c.circlePos(off); let nx = player.p.x - cx, nz = player.p.z - cz; const d = Math.hypot(nx, nz), rs = c.r + 0.35;
      if (d < rs && d > 1e-4) {
        nx /= d; nz /= d; player.p.x += nx * (rs - d); player.p.z += nz * (rs - d);
        const cs = c.speed;
        if (cs > 6 && c.driver !== 'player' && player.knockT <= 0) { player.knockT = 1.2; player.vx = c.vx * 0.8 + nx * 3; player.vz = c.vz * 0.8 + nz * 3; G.playerHurt(cs * 1.8, c.p); AUD.punch(); }
      }
    }
  }
  pd.p.copy(player.p);
  // weapon
  L.gun.visible = aiming;
  if (aiming) { L.armR.rotation.set(-Math.PI / 2 - camS.pitch * 0.6 + 0.2, 0, 0); L.armL.rotation.set(-Math.PI / 2.4, 0, 0.5); }
  player.fireT -= dt; player.shotCd = (player.shotCd || 0) - dt;
  if (mouseDown && locked && !G.cine && player.shotCd <= 0 && !player.swim) { player.shotCd = 0.2; player.fireT = 1.2; fireWeapon(); }
  // enter car
  const near = nearestCar(3.2);
  if (near && !G.cine) $('hint').innerHTML = `<kbd>F</kbd> ${near.driver === 'ai' ? 'Steal' : 'Enter'} ${near.T.name}`; else $('hint').innerHTML = '';
  if (G.wantUse) { G.wantUse = false; if (near && !G.cine && !near.dead) enterCar(near); }
}
const _ray = new THREE.Vector3(), _org = new THREE.Vector3();
function raycastAll(o, d, maxD, ignoreCar) {
  let best = { t: maxD, type: 'none' };
  // static world
  for (let t = 1; t < maxD; t += 0.6) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    if (y < groundY(x, z) || pointBlocked(x, z, y)) { best = { t, type: 'world' }; break; }
  }
  for (const p of peds) {
    if (p.state === 'hidden' || p.state === 'dead') continue;
    const lying = p.state === 'knocked';
    const cx = p.p.x - o.x, cy = p.p.y + (lying ? 0.3 : 1.1) - o.y, cz = p.p.z - o.z;
    const tc = cx * d.x + cy * d.y + cz * d.z; if (tc < 0 || tc > best.t) continue;
    const d2 = cx * cx + cy * cy + cz * cz - tc * tc; const r = lying ? 0.5 : 0.55;
    if (d2 < r * r * (lying ? 1 : 1.6)) best = { t: tc, type: 'ped', obj: p };
  }
  for (const c of cars) {
    if (c === ignoreCar || c.sinking) continue;
    const rx = c.p.x - o.x, rz = c.p.z - o.z; if (rx * rx + rz * rz > (best.t + 6) ** 2) continue;
    const s = Math.sin(c.h), co = Math.cos(c.h);
    const lo = [(o.x - c.p.x) * -co + (o.z - c.p.z) * s, o.y - c.p.y, (o.x - c.p.x) * s + (o.z - c.p.z) * co];
    const ld = [d.x * -co + d.z * s, d.y, d.x * s + d.z * co];
    const mn = [-c.T.W / 2, 0.2, -c.T.L / 2], mx = [c.T.W / 2, 1.5, c.T.L / 2];
    let t0 = 0, t1 = best.t, ok = true;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(ld[k]) < 1e-6) { if (lo[k] < mn[k] || lo[k] > mx[k]) { ok = false; break; } continue; }
      let a = (mn[k] - lo[k]) / ld[k], b = (mx[k] - lo[k]) / ld[k]; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 < best.t) best = { t: t0, type: 'car', obj: c };
  }
  return best;
}
function fireWeapon() {
  camera.getWorldDirection(_ray);
  _org.copy(camera.position).addScaledVector(_ray, camera.position.distanceTo(player.p) * 0.9);
  const hit = raycastAll(_org, _ray, 120, null);
  const end = _org.clone().addScaledVector(_ray, hit.t);
  const muzzle = new THREE.Vector3(player.p.x + Math.sin(player.h) * 0.65 - Math.cos(player.h) * 0.3, player.p.y + 1.4, player.p.z + Math.cos(player.h) * 0.65 + Math.sin(player.h) * 0.3);
  tracer(muzzle, end); AUD.shot(); PFX.fire.spawn(muzzle.x, muzzle.y, muzzle.z, 0, 0, 0, 0.06, 0.7, 0.2, 0xffe080, 0xff8000, 1);
  G.flashLight(muzzle.x, muzzle.y, muzzle.z, 0.06);
  if (hit.type === 'ped') hit.obj.shot(hit.obj.kind === 'cop' ? 40 : 55, player.p, true);
  else if (hit.type === 'car') { const c = hit.obj; c.damage(c === G.limo ? 1.6 : 6); spawnSparks(end.x, end.y, end.z, 5); if (c.isPolice) G.crime('shootCop', c.p); if (c.driver === 'ai' && c.ai) { c.ai.panic = 6; } }
  else if (hit.type === 'world') spawnSparks(end.x, end.y, end.z, 3);
  panic(player.p, 40);
  // gunfire is a crime if anyone sees it
  if (peds.some(p => p.state !== 'hidden' && p.p.distanceTo(player.p) < 45) || cars.some(c => c.isPolice && c.driver === 'ai' && c.p.distanceTo(player.p) < 60)) G.crime('shots', player.p);
}
G.playerHurt = function (dmg, from) {
  if (player.health <= 0 || G.cine) return;
  player.health -= dmg; $('hurt').style.opacity = 0.9; setTimeout(() => $('hurt').style.opacity = 0, 160);
  if (player.health <= 0) { player.health = 0; G.die('WASTED'); }
};
G.flashLight = function (x, y, z, dur = 0.25) { const l = LIGHTS[2]; l.position.set(x, y, z); l.color.set(0xffa040); l.intensity = 900; l.distance = 50; G.flashT = dur; };
G.onPlayerCarExplode = function (car) { if (player.car === car) { exitCar(true); player.knockT = 1.5; G.playerHurt(200); } };
G.onPlayerCarWater = function (car) {
  if (car === G.goldCar && G.bomb.active) { G.goldInWater(car); return; }
  exitCar(true); player.p.set(car.p.x, WATER_Y - 1.1, car.p.z); player.swim = true; player.grounded = true; player.knockT = 0;
  help('You bailed into the harbor. <b>Swim to shore.</b>', 4);
};
G.onPlayerRam = function (other, imp) {
  if (other.isPolice && other.driver === 'ai') { G.crime('ramCop', other.p); }
  if (other.driver === 'ai' && other.ai && other.ai.mode === 'traffic') other.ai.panic = 6;
};

// ---------------- wanted system ----------------
const CRIME_LEVEL = { carjack: 1, shots: 1, hitPed: 1, killPed: 2, hitCop: 2, shootCop: 3, killCop: 3, stealCop: 2, ramCop: 1, gold: 2 };
G.crimeLog = [];
G.crime = function (type, pos) {
  if (G.cine || G.missionDone && G.ending) return;
  const lvl = CRIME_LEVEL[type] || 1;
  const prev = G.wanted;
  let w = Math.max(G.wanted, lvl);
  G.crimeLog.push({ t: G.t, type });
  G.crimeLog = G.crimeLog.filter(c => G.t - c.t < 25);
  const serious = G.crimeLog.filter(c => ['killPed', 'killCop', 'shootCop', 'hitCop'].includes(c.type)).length;
  const rams = G.crimeLog.filter(c => c.type === 'ramCop').length;
  if (type === 'killCop' || (type === 'shootCop' && prev >= 3)) w = Math.max(w, prev + 1);
  if (serious >= 4) w = Math.max(w, prev + 1), G.crimeLog = [];
  if (rams >= 4 && prev < 3) w = Math.max(w, prev + 1), G.crimeLog = G.crimeLog.filter(c => c.type !== 'ramCop');
  if (type === 'ramCop' && rams < 2 && prev > 0) w = prev;
  w = Math.min(5, w);
  if (w > prev) {
    G.wanted = w; G.evade = 0; if (prev === 0) banner('WANTED', 1.6, '#ff4a4a');
    const pp = pos || player.p, zone = districtName(pp.x, pp.z);
    const what = ['', 'be on the lookout for', 'units respond to', 'shots fired! All units converge on', 'officer down! Air support is up over', 'all available units to'][w];
    if (!G.missionCritical || w > 2) help(`📻 <b>DISPATCH:</b> ${what} ${zone}. Suspect ${player.inCar ? 'driving a <b>' + player.car.T.name + '</b>' : 'on foot, red jacket'}.`, 4.5); G.lastSeenPos = pos ? { x: pos.x, z: pos.z } : { x: player.p.x, z: player.p.z }; }
  G.evade = 0;
};
function districtName(x, z) {
  if (z > 222) return 'the Docks';
  if (x > 8 && x < 64 && z > 8 && z < 80) return 'Casino Row';
  if (Math.abs(x) < 72 && Math.abs(z) < 72) return 'Downtown';
  if (z < -72) return x < 0 ? 'Northside' : 'Kingsbridge';
  if (x < -72) return 'Westend';
  if (x > 72) return z > 72 ? 'Harbor Heights' : 'Eastside';
  return 'Midtown';
}
function updateWanted(dt) {
  if (G.wanted < G.minWanted) G.wanted = G.minWanted;
  if (G.wanted === 0) { G.evade = 0; return; }
  const pp = playerPos();
  let seen = false;
  for (const c of cars) if (c.isPolice && c.driver === 'ai' && !c.dead) { const d = c.p.distanceTo(pp); if (d < 22 || (d < 70 && c.ai && c.ai.los)) { seen = true; break; } }
  if (!seen) for (const p of peds) if (p.kind === 'cop' && p.state === 'cop' && p.p.distanceTo(pp) < 40) { seen = true; break; }
  if (!seen && G.heli && G.heli.on && Math.hypot(G.heli.p.x - pp.x, G.heli.p.z - pp.z) < 90) seen = true;
  G.seen = seen;
  if (seen) { G.evade = 0; G.lastSeenPos = { x: pp.x, z: pp.z }; }
  else if (G.wanted > G.minWanted) {
    G.evade += dt;
    if (G.evade > 9 + G.wanted * 3) { G.wanted = G.minWanted; G.evade = 0; banner(G.wanted ? 'WANTED LEVEL REDUCED' : 'YOU LOST THE COPS', 2.2, '#9fe'); G.money += 50; }
  }
}
function updatePolice(dt) {
  const pp = playerPos();
  const want = [0, 2, 3, 4, 6, 7][G.wanted];
  const chasing = cars.filter(c => c.isPolice && c.ai && c.ai.mode === 'chase');
  if (chasing.length < want && (G.spawnCd = (G.spawnCd || 0) - dt) <= 0) {
    G.spawnCd = 2.5 - G.wanted * 0.3;
    // convert nearby patrol first, otherwise spawn
    const patrol = cars.find(c => c.isPolice && c.ai && c.ai.mode === 'police' && c.p.distanceTo(pp) < 200);
    if (patrol) patrol.ai.mode = 'chase';
    else { const c = spawnTrafficCar(pp, 85, 170, true); if (c) { c.ai.mode = 'chase'; c.crew = []; } }
  }
  if (G.wanted >= 4 && !G.heli) spawnHeli();
  // police AI
  for (const c of cars) {
    if (!c.isPolice || !c.ai || c.dead) continue;
    if (c.ai.mode === 'chase') {
      if (G.wanted === 0) { c.ai.mode = 'leaving'; const a = nearestNode(c.p.x, c.p.z, true); c.ai.from = a; c.ai.to = chooseNext(-1, a); c.ai.next = chooseNext(a, c.ai.to); continue; }
      const crewOut = (c.crew || []).filter(x => !x.removed && x.state !== 'dead' && x.state !== 'hidden');
      if (crewOut.length) { c.inp.t = c.fwd > 0.5 ? -1 : 0; c.inp.hb = 1; c.inp.s = 0; continue; }
      if ((c.crew || []).length && c.crew.every(x => x.removed || x.state === 'dead') && c.crew.some(x => x.state === 'dead')) { c.ai = null; c.driver = null; continue; }
      const tgt = player.inCar ? player.car.p : player.p;
      const tvx = player.inCar ? player.car.vx : 0, tvz = player.inCar ? player.car.vz : 0;
      const d = aiChase(c, dt, tgt, tvx, tvz, { stopDist: player.inCar ? 0 : 12, boxIn: player.inCar ? player.car.speed + 0.01 : 0 });
      // deploy cops when the player is on foot nearby
      if (!player.inCar && d < 16 && c.speed < 1.5 && !G.cine) {
        c.crew = [];
        for (const s of [-1, 1]) {
          const cop = new Ped('cop', c.p.x + Math.cos(c.h) * s * 1.6, c.p.z - Math.sin(c.h) * s * 1.6); cop.state = 'cop'; cop.car = c; c.crew.push(cop);
        }
      }
      // in-car busting
      if (player.inCar && d < 6.5 && player.car.speed < 1.2 && c.speed < 2) G.bustT += dt * 0.9;
    } else if (c.ai.mode === 'police') {
      aiTraffic(c, dt);
    } else if (c.ai.mode === 'leaving') {
      aiTraffic(c, dt); if (c.p.distanceTo(pp) > 160) c.remove();
    }
  }
  // remove hidden cops (returned to car)
  for (const p of peds.slice()) if (p.kind === 'cop' && p.state === 'hidden') p.remove();
  // cops left behind when wanted cleared
  if (G.wanted === 0) for (const p of peds) if (p.kind === 'cop' && p.state === 'cop') { p.state = 'walk'; const b = WORLD.blocks[0]; p.setupWalk(WORLD.blocks.reduce((a, q) => Math.hypot((q.x0 + q.x1) / 2 - p.p.x, (q.z0 + q.z1) / 2 - p.p.z) < Math.hypot((a.x0 + a.x1) / 2 - p.p.x, (a.z0 + a.z1) / 2 - p.p.z) ? q : a)); }
  // busted
  if (G.bustT > 0) {
    $('busted').style.display = 'block'; $('busted').querySelector('.bar>div').style.width = Math.min(100, G.bustT / 2 * 100) + '%';
    G.bustT = Math.max(0, G.bustT - dt * 0.4);
    if (G.bustT >= 2 && player.health > 0) { G.bustT = 0; G.die('BUSTED'); }
  } else $('busted').style.display = 'none';
  // police lights
  const pol = cars.filter(c => c.isPolice && c.ai && c.ai.mode === 'chase').sort((a, b) => a.p.distanceTo(pp) - b.p.distanceTo(pp));
  const ph = Math.floor(G.t * 6) % 2;
  M.polR.color.setRGB(ph ? 5 : 0.3, 0.1, 0.1); M.polB.color.setRGB(0.1, 0.3, ph ? 0.4 : 6);
  for (let i = 0; i < 2; i++) {
    const l = LIGHTS[i], c = pol[i];
    if (c && c.p.distanceTo(camera.position) < 90) { l.position.set(c.p.x, c.p.y + 2.2, c.p.z); l.color.set((ph + i) % 2 ? 0xff1010 : 0x1040ff); l.intensity = 260; } else l.intensity = 0;
  }
  G.sirenDist = pol.length ? pol[0].p.distanceTo(camera.position) : 999;
}
// helicopter
function spawnHeli() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), mat(0x1a2a4a, { metalness: 0.5, roughness: 0.4 })); body.scale.set(1, 0.9, 1.6); g.add(body);
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.5, 6), mat(0x1a2a4a), 0, 0.3, -4.2));
  g.add(mesh(new THREE.BoxGeometry(0.2, 1.6, 0.8), mat(0xeeeeee), 0, 0.9, -7));
  const rotor = mesh(new THREE.BoxGeometry(11, 0.08, 0.4), mat(0x222222), 0, 1.6, 0); g.add(rotor);
  const rotor2 = mesh(new THREE.BoxGeometry(0.4, 0.08, 11), mat(0x222222), 0, 1.6, 0); g.add(rotor2);
  g.add(mesh(new THREE.BoxGeometry(0.1, 0.1, 3.2), mat(0x222222), -1, -1.5, 0)); g.add(mesh(new THREE.BoxGeometry(0.1, 0.1, 3.2), mat(0x222222), 1, -1.5, 0));
  const beacon = mesh(new THREE.SphereGeometry(0.2, 6, 4), M.polR, 0, -1.2, 1.5, false, false); g.add(beacon);
  const coneG = new THREE.ConeGeometry(4.5, 40, 20, 1, true); coneG.translate(0, -20, 0);
  const cone = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  scene.add(cone);
  const pp = playerPos();
  g.position.set(pp.x + 150, 60, pp.z + 150); scene.add(g);
  const spot = new THREE.SpotLight(0xeef4ff, 0, 90, 0.16, 0.4, 1); scene.add(spot, spot.target);
  G.heli = { g, rotor, rotor2, cone, spot, p: g.position, on: true, ang: 0, shootT: 2 };
}
function updateHeli(dt) {
  const H = G.heli; if (!H) return;
  const pp = playerPos();
  H.rotor.rotation.y += dt * 25; H.rotor2.rotation.y += dt * 25;
  H.ang += dt * 0.25;
  const leaving = G.wanted < 4;
  const tx = leaving ? pp.x + 400 : pp.x + Math.sin(H.ang) * 25, tz = leaving ? pp.z - 400 : pp.z + Math.cos(H.ang) * 25;
  const ty = 34;
  H.p.x += (tx - H.p.x) * Math.min(1, dt * 0.6); H.p.z += (tz - H.p.z) * Math.min(1, dt * 0.6); H.p.y += (ty - H.p.y) * dt;
  H.g.rotation.y = Math.atan2(pp.x - H.p.x, pp.z - H.p.z); H.g.rotation.z = Math.sin(H.ang * 2) * 0.08;
  // searchlight
  const dx = pp.x - H.p.x, dy = (pp.y) - H.p.y, dz = pp.z - H.p.z; const len = Math.hypot(dx, dy, dz);
  H.cone.position.copy(H.p); H.cone.position.y -= 1.2; H.cone.scale.set(1, len / 40, 1);
  H.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
  H.cone.visible = !leaving;
  H.spot.position.copy(H.p); H.spot.target.position.set(pp.x, pp.y, pp.z); H.spot.intensity = leaving ? 0 : 220;
  if (!leaving && G.wanted >= 5) { H.shootT -= dt; if (H.shootT <= 0) { H.shootT = 0.15; tracer(H.p.clone().add(new THREE.Vector3(0, -1.5, 0)), new THREE.Vector3(pp.x + rr(-3, 3), pp.y + 1, pp.z + rr(-3, 3))); AUD.shot(H.p); if (Math.random() < 0.08) G.playerHurt(player.inCar ? 2 : 4); } }
  G.heliDist = H.p.distanceTo(camera.position);
  if (leaving && Math.hypot(H.p.x - pp.x, H.p.z - pp.z) > 300) { scene.remove(H.g, H.cone, H.spot); G.heli = null; G.heliDist = 999; }
}

// ---------------- death / bust ----------------
G.die = async function (kind) {
  if (G.dying) return; G.dying = true;
  if (player.inCar) { const c = player.car; if (kind === 'BUSTED') { exitCar(true); } else exitCar(true); }
  G.slowmo = 0.3; bigText(kind, kind === 'BUSTED' ? '#3a8cff' : '#d02525'); AUD.wasted();
  document.body.style.filter = 'grayscale(0.85) contrast(1.1)';
  await waitReal(3.2);
  $('fade').style.opacity = 1; await waitReal(0.8);
  document.body.style.filter = ''; bigText('');
  const P = WORLD.POI; const at = kind === 'BUSTED' ? P.police : P.hospital;
  const fee = Math.min(G.money, kind === 'BUSTED' ? 500 : 300); G.money -= fee;
  player.p.set(at.x, 0.15, at.z); player.h = 0; player.health = 100; player.knockT = 0; player.vy = 0; player.ped.p.copy(player.p);
  player.ped.mesh.visible = true; player.ped.mesh.rotation.set(0, 0, 0);
  G.wanted = 0; G.minWanted = 0; G.evade = 0; G.bustT = 0; G.slowmo = 1;
  for (const c of cars.slice()) if (c.isPolice && c.ai && c.ai.mode === 'chase') c.remove();
  for (const p of peds.slice()) if (p.kind === 'cop' && p.state === 'cop') p.remove();
  if (G.missionCritical) G.failFlag = kind === 'BUSTED' ? 'You got busted.' : 'You got wasted.';
  G.dying = false;
  $('fade').style.opacity = 0;
  help(kind === 'BUSTED' ? `Bail paid: <b>$${fee}</b>` : `Hospital bill: <b>$${fee}</b>`, 4);
};

// ---------------- camera ----------------
const _t = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3();
function updateCamera(dt) {
  if (G.cineCam) { G.cineCam(dt); return; }
  let target, dist, shoulder = 0;
  if (player.inCar && camS.mode === 2) {
    const car = player.car, sp = car.speed;
    const fx = sp > 2 ? car.vx / sp : Math.sin(car.h), fz = sp > 2 ? car.vz / sp : Math.cos(car.h);
    if (!camS.cine || G.t > camS.cineUntil || camS.cine.distanceTo(car.p) > 60) {
      for (let k = 0; k < 8; k++) {
        const ahead = rr(18, 34) + sp * 0.6, side = rr(-10, 10) * (k < 4 ? 1 : 0.4), up = rr(1.0, k % 3 === 0 ? 9 : 3);
        const p = new THREE.Vector3(car.p.x + fx * ahead - fz * side, car.p.y + up, car.p.z + fz * ahead + fx * side);
        if (!pointBlocked(p.x, p.z, p.y) && lineOfSight(p.x, p.z, car.p.x, car.p.z)) { camS.cine = p; break; }
      }
      if (!camS.cine) camS.cine = new THREE.Vector3(car.p.x + fx * 20, car.p.y + 4, car.p.z + fz * 20);
      camS.cineUntil = G.t + rr(2.5, 4.5);
    }
    camera.position.copy(camS.cine);
    if (G.shake > 0) { camera.position.y += rr(-1, 1) * G.shake * 0.3; G.shake = Math.max(0, G.shake - dt * 1.8); }
    camera.lookAt(car.p.x, car.p.y + 0.8, car.p.z);
    camera.fov += (42 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
    return;
  }
  if (player.inCar) {
    const car = player.car; target = _t.set(car.p.x, car.p.y + 1.6, car.p.z);
    if (G.t - camS.lastMouse > 1.3) {
      let desired = car.h; if (car.speed > 3 && car.fwd > 0) desired = Math.atan2(car.vx, car.vz); if (car.fwd < -2) desired = car.h;
      camS.yaw += wrapA(desired - camS.yaw) * (1 - Math.exp(-3.2 * dt)); camS.pitch += (0.2 - camS.pitch) * (1 - Math.exp(-2 * dt));
    }
    dist = (camS.mode ? 11 : 7.2) + Math.min(3, car.speed * 0.05) + (car.T.L > 6 ? 2.5 : 0);
  } else {
    target = _t.set(player.p.x, player.p.y + 1.6, player.p.z);
    const aim = rmb || player.fireT > 0; dist = aim ? 2.8 : (camS.mode ? 6.5 : 4.3); shoulder = aim ? 0.75 : 0.45;
  }
  const fx = Math.sin(camS.yaw) * Math.cos(camS.pitch), fy = -Math.sin(camS.pitch), fz = Math.cos(camS.yaw) * Math.cos(camS.pitch);
  _r.set(-Math.cos(camS.yaw), 0, Math.sin(camS.yaw));
  const tgt = _d.copy(target).addScaledVector(_r, shoulder);
  // collision
  let dd = dist;
  for (let s = 0.6; s <= dist; s += 0.4) {
    const x = tgt.x - fx * s, y = tgt.y - fy * s, z = tgt.z - fz * s;
    if (pointBlocked(x, z, y) || y < groundY(x, z) + 0.2) { dd = Math.max(0.8, s - 0.4); break; }
  }
  camera.position.set(tgt.x - fx * dd, tgt.y - fy * dd, tgt.z - fz * dd);
  if (G.shake > 0) { camera.position.x += rr(-1, 1) * G.shake * 0.4; camera.position.y += rr(-1, 1) * G.shake * 0.4; G.shake = Math.max(0, G.shake - dt * 1.8); }
  camera.lookAt(tgt.x + fx, tgt.y + fy, tgt.z + fz);
  const sp = player.inCar ? player.car.speed : 0;
  const fov = (rmb && !player.inCar ? 52 : 68) + Math.min(18, sp * 0.3) + (player.inCar && player.car.inp.nitro ? 8 : 0);
  camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
}

// ---------------- environment ----------------
function setTime(h) {
  const s = skyState(h);
  skyMat.uniforms.uTop.value.copy(s.top); skyMat.uniforms.uHor.value.copy(s.hor); skyMat.uniforms.uSunC.value.copy(s.sunC);
  const sa = (h - 6) / 12 * Math.PI; // 0 at 6h, PI at 18h
  const sd = new THREE.Vector3(Math.cos(sa) * 0.8, Math.sin(sa), 0.45).normalize();
  skyMat.uniforms.uSun.value.copy(sd);
  const night = s.night;
  const rainK = G.rain;
  skyMat.uniforms.uNight.value = night; skyMat.uniforms.uCloud.value = rainK;
  const pp = playerPos();
  const ld = sd.y > 0.05 ? sd : new THREE.Vector3(-0.4, 0.55, -0.7).normalize();
  sun.position.set(pp.x + ld.x * 200, ld.y * 200, pp.z + ld.z * 200); sun.target.position.set(pp.x, 0, pp.z);
  sun.intensity = (sd.y > 0.05 ? s.sun : 0.45) * (1 - rainK * 0.7);
  sun.color.copy(sd.y > 0.05 ? s.sunC : new THREE.Color(0x8aa0ff));
  hemi.intensity = s.hemi * (1 - rainK * 0.3); hemi.color.copy(s.hor).lerp(new THREE.Color(0x9ab0ff), 0.5); hemi.groundColor.set(night > 0.5 ? 0x2a2030 : 0x4a4038);
  const fogC = s.fog.clone().lerp(new THREE.Color(0x10141c), rainK * 0.7);
  scene.fog.color.copy(fogC); scene.fog.far = 1050 - rainK * 650; scene.fog.near = 170 - rainK * 130;
  renderer.toneMappingExposure = s.exp;
  for (const m of WORLD.nightMats) m.emissiveIntensity = night * 1.05;
  for (const m of WORLD.lampMats) m.color.copy(m.userData.base).multiplyScalar(0.15 + night * 1.0);
  for (const m of WORLD.neonMats) m.color.setScalar(0.7 + night * 1.6);
  M.head.color.setRGB(1 + night * 3, 1 + night * 3, 0.9 + night * 2.6);
  bloom.strength = 0.35 + night * 0.65; bloom.threshold = 1.0 - night * 0.15;
  WORLD.beamMat.opacity = night * 0.09;
  G.night = night;
}
function updateEnv(force) {
  G.envTimer -= 1;
  if (!force && G.envTimer > 0) return;
  G.envTimer = 240;
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, 0, 0.1, 500); scene.environment = envRT.texture;
}
// rain
let rainMesh, rainPos;
function initRain() {
  const n = 2400; rainPos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const x = rr(-40, 40), y = rr(0, 40), z = rr(-40, 40); rainPos.set([x, y, z, x, y - 0.9, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  rainMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9ab0cc, transparent: true, opacity: 0.35, depthWrite: false }));
  rainMesh.frustumCulled = false; rainMesh.visible = false; scene.add(rainMesh);
}
function updateRain(dt) {
  G.rain += (G.rainTarget - G.rain) * Math.min(1, dt * 0.3);
  rainMesh.visible = G.rain > 0.05; if (!rainMesh.visible) return;
  rainMesh.material.opacity = 0.35 * G.rain;
  const c = camera.position;
  for (let i = 0; i < rainPos.length; i += 6) {
    let y = rainPos[i + 1] - dt * 32;
    if (y < c.y - 20) { y += 40; rainPos[i] = c.x + rr(-40, 40); rainPos[i + 2] = c.z + rr(-40, 40); }
    if (Math.abs(rainPos[i] - c.x) > 40) rainPos[i] = c.x + rr(-40, 40);
    if (Math.abs(rainPos[i + 2] - c.z) > 40) rainPos[i + 2] = c.z + rr(-40, 40);
    rainPos[i + 1] = y; rainPos[i + 3] = rainPos[i] + 0.15; rainPos[i + 4] = y - 0.9; rainPos[i + 5] = rainPos[i + 2];
  }
  rainMesh.geometry.attributes.position.needsUpdate = true;
  if (G.rain > 0.6 && Math.random() < dt * 0.08) { flash(0.35); hemi.intensity += 3; setTimeout(() => AUD.thunder(), 400 + Math.random() * 1200); }
}
// marker
let markerMesh, arrowMesh;
function initMarker() {
  const g = new THREE.CylinderGeometry(2.2, 2.2, 60, 24, 1, true); g.translate(0, 30, 0);
  markerMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.6, 0.3), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  scene.add(markerMesh); markerMesh.visible = false;
  arrowMesh = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 0.3), toneMapped: false }));
  scene.add(arrowMesh); arrowMesh.visible = false;
}
function updateMarker(dt) {
  const m = G.marker;
  if (!m) { markerMesh.visible = arrowMesh.visible = false; return; }
  if (m.follow) { m.x = m.follow.p.x; m.z = m.follow.p.z; }
  const col = new THREE.Color(m.color).multiplyScalar(2);
  markerMesh.material.color.copy(col); arrowMesh.material.color.copy(col).multiplyScalar(1.4);
  markerMesh.visible = !m.follow; markerMesh.position.set(m.x, 0, m.z);
  markerMesh.scale.setScalar(1 + Math.sin(G.t * 3) * 0.05);
  arrowMesh.visible = true; arrowMesh.position.set(m.x, (m.follow ? m.follow.p.y + (m.follow.T ? 3 : 2.6) : 3) + Math.sin(G.t * 4) * 0.3, m.z); arrowMesh.rotation.y += dt * 2;
}

// ---------------- population ----------------
function updatePopulation(dt) {
  const pp = playerPos();
  G.popT = (G.popT || 0) - dt; if (G.popT > 0) return; G.popT = 0.5;
  const traffic = cars.filter(c => c.ai && c.ai.mode === 'traffic');
  for (const c of traffic) if (c.p.distanceTo(pp) > 280 && c !== G.limo) c.remove();
  if (traffic.length < 26) spawnTrafficCar(pp, 110, 250);
  const patrols = cars.filter(c => c.isPolice && c.ai && c.ai.mode === 'police');
  for (const c of patrols) if (c.p.distanceTo(pp) > 320) c.remove();
  if (patrols.length < 2 && G.wanted === 0) spawnTrafficCar(pp, 130, 260, true);
  // parked/abandoned cars far away that moved: clean up wrecks
  for (const c of cars.slice()) if (c.dead && c.p.distanceTo(pp) > 200 && c !== G.goldCar) c.remove();
  const civ = peds.filter(p => p.kind === 'civ');
  for (const p of civ) if (p.p.distanceTo(pp) > 170) p.remove();
  if (civ.length < 42) spawnPed(pp, 60, 150);
}

// ---------------- main loop ----------------
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  let rdt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!G.started) { // menu: slow orbit
    const a = now * 0.00005; camera.position.set(Math.sin(a) * 380, 90, Math.cos(a) * 380); camera.lookAt(0, 10, 0);
    WORLD.waterTex.offset.x += rdt * 0.01; composer.render(); return;
  }
  if (G.paused) return;
  G.timeScale += (G.slowmo - G.timeScale) * Math.min(1, rdt * 5);
  const dt = rdt * G.timeScale;
  G.t += dt; G.realT = (G.realT || 0) + rdt;
  G.hour = (G.hour + dt / 100) % 24;
  // sim
  updatePlayer(dt);
  for (const c of cars.slice()) {
    if (c.ai && c.driver === 'ai') {
      if (c.ai.mode === 'traffic') aiTraffic(c, dt);
      else if (c.ai.mode === 'limo') { if (c.ai.hold) { c.inp.t = 0; c.inp.hb = 1; } else if (aiRoute(c, dt)) G.limoArrived = true; }
      else if (c.ai.mode === 'escort' && G.limo && G.limo.ai && G.limo.ai.hold) { c.inp.t = 0; c.inp.hb = 1; }
      else if (c.ai.mode === 'escort') { const lp = G.limo && !G.limo.dead ? G.limo : null; const d = playerPos().distanceTo(c.p); if (lp && d > 40) aiChase(c, dt, { x: lp.p.x - Math.sin(lp.h) * 10, z: lp.p.z - Math.cos(lp.h) * 10 }, lp.vx, lp.vz); else aiChase(c, dt, playerPos(), player.inCar ? player.car.vx : 0, player.inCar ? player.car.vz : 0); }
    }
    c.update(dt);
    if (c.burnT > 0) { c.burnT -= dt; if (Math.random() < 0.5) PFX.fire.spawn(c.p.x + rr(-1, 1), c.p.y + 1, c.p.z + rr(-1, 1), 0, rr(1, 3), 0, 0.6, 1.4, 0.3, 0xffa030, 0xff2000, 1); if (Math.random() < 0.3) PFX.smoke.spawn(c.p.x, c.p.y + 2, c.p.z, 0, 3, 0, 3, 1.5, 5, 0x222222, 0x111111, 0.5); }
  }
  carCollisions();
  carPedHits(dt);
  for (const p of peds.slice()) p.update(dt);
  updateProps(dt);
  updatePolice(dt); updateWanted(dt); updateHeli(dt);
  updatePopulation(dt);
  PFX.smoke.update(dt); PFX.fire.update(dt); updateTracers(dt); updateRain(dt);
  missionUpdate(dt);
  processWaiters();
  // world animation
  for (const a of WORLD.animated) {
    if (a.t === 'blink') a.m.visible = Math.sin(G.t * 3 + a.ph) > 0.3;
    else if (a.t === 'spin') a.m.rotation.y += a.sp * dt;
    else if (a.t === 'bob') { a.m.position.y = WATER_Y + Math.sin(G.t * 0.8 + a.ph) * 0.25; a.m.rotation.z = Math.sin(G.t * 0.6 + a.ph) * 0.02; }
  }
  WORLD.waterTex.offset.x += dt * 0.012; WORLD.waterTex.offset.y += dt * 0.007;
  WORLD.water.position.x = Math.round(camera.position.x / 50) * 50; WORLD.water.position.z = Math.round(camera.position.z / 50) * 50;
  skyMesh.position.copy(camera.position);
  setTime(G.hour); updateEnv(false);
  // headlights
  if (player.inCar && G.night > 0.3) { const c = player.car; headLight.intensity = 600 * G.night; headLight.position.set(c.p.x + Math.sin(c.h) * 2, c.p.y + 0.9, c.p.z + Math.cos(c.h) * 2); headLight.target.position.set(c.p.x + Math.sin(c.h) * 20, c.p.y - 1, c.p.z + Math.cos(c.h) * 20); }
  else headLight.intensity = 0;
  if (G.flashT > 0) { G.flashT -= rdt; LIGHTS[2].intensity *= 0.85; if (G.flashT <= 0) LIGHTS[2].intensity = 0; }
  updateCamera(rdt * Math.max(0.35, G.timeScale));
  updateMarker(dt);
  updateHUD(rdt);
  AUD.update(rdt, { inCar: player.inCar, speed: player.inCar ? player.car.fwd : 0, throttle: player.inCar ? player.car.inp.t : 0, nitro: player.inCar && player.car.inp.nitro, slip: player.inCar && player.car.grounded ? Math.max(0, player.car.slip - 3) : 0, sirenDist: G.sirenDist || 999, wanted: G.wanted, heliDist: G.heliDist || 999, rain: G.rain, ducking: G.ducking });
  composer.render();
}

function carPedHits(dt) {
  for (const c of cars) {
    const sp = c.speed; if (sp < 3.5 || c.sinking) continue;
    const s = Math.sin(c.h), co = Math.cos(c.h);
    for (const p of peds) {
      if (p.state === 'hidden' || p.state === 'dead' || p.state === 'knocked') continue;
      const dx = p.p.x - c.p.x, dz = p.p.z - c.p.z; if (dx * dx + dz * dz > 30 || Math.abs(p.p.y - c.p.y) > 2) continue;
      const al = dx * s + dz * co, ac = dx * co - dz * s;
      if (Math.abs(al) < c.T.L / 2 + 0.3 && Math.abs(ac) < c.T.W / 2 + 0.3) {
        if (p.kind === 'vance') { if (c.driver === 'player') p.knock(c.vx * 0.5, c.vz * 0.5, 0.5, true); continue; }
        p.knock(c.vx, c.vz, sp, c.driver === 'player');
        c.vx *= 0.94; c.vz *= 0.94;
        if (c.driver === 'player') { G.shake = Math.max(G.shake, 0.2); }
      }
    }
    // knock props
    if (sp > 4) {
      propsNear(c.p.x, c.p.z, _props);
      for (const p of _props) {
        if (!p.up) continue;
        const dx = p.x - c.p.x, dz = p.z - c.p.z, al = dx * s + dz * co, ac = dx * co - dz * s;
        if (Math.abs(al) < c.T.L / 2 + p.r && Math.abs(ac) < c.T.W / 2 + p.r) knockProp(p, c);
      }
    }
  }
}
const _props = [], flying = [];
function knockProp(p, c) {
  p.up = false; const sp = c.speed;
  flying.push({ p, vx: c.vx * 0.9 + rr(-2, 2), vz: c.vz * 0.9 + rr(-2, 2), vy: 3 + sp * 0.2, y: 0, tilt: 0, spin: 0, ts: rr(3, 7), t: 0 });
  c.vx *= 0.93; c.vz *= 0.93; AUD.crash(0.4, c.p);
  if (p.kind === 'hydrant') G.geysers = (G.geysers || []).concat([{ x: p.x, z: p.z, t: 12 }]);
  if (c.driver === 'player') G.money += 5;
}
function updateProps(dt) {
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i]; f.t += dt;
    f.vy -= 20 * dt; f.p.x += f.vx * dt; f.p.z += f.vz * dt; f.y += f.vy * dt; f.tilt = Math.min(Math.PI / 2, f.tilt + f.ts * dt);
    if (f.y <= 0) { f.y = 0; f.vy = 0; f.vx *= 0.8; f.vz *= 0.8; }
    setPropMatrix(f.p, f.y, f.tilt, 0);
    if (f.t > 3) flying.splice(i, 1);
  }
  if (G.geysers) for (const g of G.geysers) { g.t -= dt; for (let k = 0; k < 3; k++) PFX.smoke.spawn(g.x, 0.6, g.z, rr(-0.6, 0.6), rr(9, 13), rr(-0.6, 0.6), 1.2, 0.3, 0.9, 0xd8ecff, 0x9fc8f0, 0.7, 14); }
  if (G.geysers) G.geysers = G.geysers.filter(g => g.t > 0);
}

// ---------------- HUD ----------------
const mmCtx = () => $('minimap').getContext('2d');
let _mm;
function updateHUD(dt) {
  if (helpTimer > 0) { helpTimer -= dt; if (helpTimer <= 0) $('help').style.opacity = 0; }
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $('banner').style.opacity = 0; }
  if (subTimer > 0) { subTimer -= dt; if (subTimer <= 0) $('subtitle').style.opacity = 0; }
  if (radioTimer > 0) { radioTimer -= dt; $('radio').style.opacity = Math.min(1, radioTimer); }
  const hh = Math.floor(G.hour), mm = Math.floor((G.hour % 1) * 60);
  $('clock').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  $('money').textContent = '$' + String(Math.floor(G.money)).padStart(8, '0');
  const st = $('stars').children; for (let i = 0; i < 5; i++) st[i].className = i < G.wanted ? 'on' : '';
  $('stars').className = G.wanted > 0 && !G.seen ? 'flash' : '';
  $('hpbar').firstChild.style.width = player.health + '%';
  $('nitrobar').firstChild.style.width = player.nitro * 100 + '%';
  $('cross').style.display = !player.inCar && (rmb || player.fireT > 0) && !G.cine ? 'block' : 'none';
  if (player.inCar) $('kmh').innerHTML = Math.round(Math.abs(player.car.fwd) * 3.6) + '<small>KM/H</small>';
  if (player.inCar) $('hint').innerHTML = '';
  // bomb + boss bars
  $('bomb').style.display = G.bomb.active ? 'block' : 'none';
  if (G.bomb.active) $('bomb').querySelector('.bar>div').style.width = (G.bomb.fuse / 5 * 100) + '%';
  $('boss').style.display = G.limo && !G.limo.dead && G.limo.health > 0 && G.showBoss ? 'block' : 'none';
  if (G.limo) $('boss').querySelector('.bar>div').style.width = Math.max(0, G.limo.health) + '%';
  drawMinimap(dt);
}
function drawMinimap(dt) {
  const c = _mm || (_mm = mmCtx()); const W = 220, cx = 110, cy = 110;
  const pp = playerPos();
  const scale = player.inCar ? 0.8 + Math.max(0, 0.5 - player.car.speed * 0.012) : 1.4;
  const rot = -Math.PI / 2 - Math.atan2(Math.cos(camS.yaw), Math.sin(camS.yaw));
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const toMap = (x, z, clampR) => { let dx = (x - pp.x) * scale, dz = (z - pp.z) * scale; let sx = dx * cr - dz * sr, sy = dx * sr + dz * cr; const l = Math.hypot(sx, sy); if (clampR && l > clampR) { sx *= clampR / l; sy *= clampR / l; } return [cx + sx, cy + sy]; };
  c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(cx, cy, 108, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#1a4560'; c.fillRect(0, 0, W, W);
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(scale, scale); c.drawImage(WORLD.minimapCanvas, -pp.x - MM.ox, -pp.z - MM.oz); c.restore();
  if (G.rain > 0.2) { c.fillStyle = `rgba(0,0,20,${G.rain * 0.25})`; c.fillRect(0, 0, W, W); }
  // gps route
  if (G.gpsTarget) {
    G.gpsT = (G.gpsT || 0) - dt;
    if (G.gpsT <= 0) { G.gpsT = 0.5; const a = nearestNode(pp.x, pp.z), b = nearestNode(G.gpsTarget.x, G.gpsTarget.z); G.gps = bfsPath(a, b).map(i => WORLD.nodes[i]); }
    if (G.gps) { c.strokeStyle = '#d060ff'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); let p0 = toMap(pp.x, pp.z); c.moveTo(p0[0], p0[1]); for (const n of G.gps) { const q = toMap(n.x, n.z); c.lineTo(q[0], q[1]); } const q = toMap(G.gpsTarget.x, G.gpsTarget.z); c.lineTo(q[0], q[1]); c.stroke(); }
  }
  // blips
  const blip = (x, z, col, r, clampR, shape) => { const [bx, by] = toMap(x, z, clampR); c.fillStyle = col; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); if (shape === 'sq') c.rect(bx - r, by - r, r * 2, r * 2); else c.arc(bx, by, r, 0, Math.PI * 2); c.fill(); c.stroke(); };
  const ph = Math.floor(G.t * 4) % 2;
  for (const car of cars) if (car.isPolice && car.ai && car.ai.mode === 'chase') blip(car.p.x, car.p.z, ph ? '#ff3030' : '#3060ff', 4, 100);
  for (const p of peds) if (p.kind === 'cop' && p.state === 'cop') blip(p.p.x, p.p.z, ph ? '#ff3030' : '#3060ff', 2.5, 100);
  if (G.heli) blip(G.heli.p.x, G.heli.p.z, '#ff3030', 5, 100, 'sq');
  if (G.limo && !G.limo.dead && G.showBoss) blip(G.limo.p.x, G.limo.p.z, '#ff3030', 6, 96, 'sq');
  if (G.marker) blip(G.marker.x, G.marker.z, '#ffd54a', 6, 96);
  if (G.wanted > 0 && !G.seen && G.lastSeenPos) { const [lx, ly] = toMap(G.lastSeenPos.x, G.lastSeenPos.z); c.strokeStyle = ph ? 'rgba(255,60,60,.8)' : 'rgba(60,100,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(lx, ly, (40 + G.wanted * 10) * scale, 0, Math.PI * 2); c.stroke(); }
  c.restore();
  // player arrow
  const h = player.inCar ? player.car.h : player.h;
  const [ax, ay] = toMap(pp.x + Math.sin(h) * 10, pp.z + Math.cos(h) * 10); const ang = Math.atan2(ay - cy, ax - cx);
  c.save(); c.translate(cx, cy); c.rotate(ang + Math.PI / 2); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(0, 3); c.lineTo(-6, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
  // north marker
  const [nx, ny] = toMap(pp.x, pp.z - 1000, 98); c.fillStyle = '#fff'; c.font = 'bold 13px Rajdhani'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', nx, ny);
}

// =====================================================================
// MISSION: "GOLDEN GOOSE"
// =====================================================================
function missionUpdate(dt) {
  // bomb fuse
  const B = G.bomb;
  if (B.active) {
    const gc = G.goldCar;
    const kmh = gc ? Math.abs(gc.fwd) * 3.6 : 0;
    if (kmh < 50 && !G.cine) {
      B.fuse -= dt; B.beepT = (B.beepT || 0) - dt;
      if (B.beepT <= 0) { B.beepT = 0.12 + B.fuse * 0.12; AUD.beep(B.fuse < 2); }
      if (B.fuse <= 0) { B.active = false; gc.health = 0; gc.explode(); explosion(gc.p.x, gc.p.y + 1, gc.p.z, 1.6); if (G.missionCritical && !G.failFlag) setTimeout(() => { if (!G.dying) G.failFlag = 'The Aurum exploded.'; }, 2500); }
    } else B.fuse = Math.min(5, B.fuse + dt * 0.7);
    // pier jump
    if (gc && !gc.grounded && gc.p.z > 370 && player.car === gc && !G.bailing) doPierBail();
  }
  if (G.limo && G.limoArrived && !G.limo.dead && G.limo.health > 0 && G.missionCritical && !G.failFlag && !G.dying) { G.failFlag = 'Vance reached his yacht and escaped.'; }
  if (G.limo && G.limo.health <= 0 && G.limo.ai) { G.limo.ai = null; G.limo.driver = null; G.limo.inp.t = 0; }
}
G.goldInWater = function (car) {
  // car went into the sea somewhere other than the ramp: still counts!
  G.bomb.active = false;
  exitCar(true); player.p.set(car.p.x, WATER_Y - 1.1, car.p.z); player.swim = true; player.grounded = true;
  setTimeout(() => { explosion(car.p.x, WATER_Y + 0.5, car.p.z, 1.4); for (let i = 0; i < 60; i++) PFX.smoke.spawn(car.p.x + rr(-2, 2), WATER_Y, car.p.z + rr(-2, 2), rr(-2, 2), rr(8, 18), rr(-2, 2), 2, 1.5, 3, 0xeef6ff, 0xaaccee, 0.8, 9); }, 1200);
  G.bailDone = true; G.bailPos = { x: car.p.x, z: car.p.z };
};
async function doPierBail() {
  G.bailing = true; const car = G.goldCar;
  G.bomb.active = false; G.slowmo = 0.22; G.cine = true; AUD.whoosh();
  $('help').style.opacity = 0; document.body.classList.add('cine');
  const camPos = new THREE.Vector3(14, 6, 372);
  G.cineCam = (dt) => { camera.position.lerp(camPos, 0.05); camera.lookAt(car.p.x, car.p.y, car.p.z); camera.fov += (50 - camera.fov) * 0.05; camera.updateProjectionMatrix(); };
  // Rook jumps out backwards onto the ramp/pier
  exitCar(true); player.p.set(car.p.x - 1.5, car.p.y, car.p.z - 1); player.knockT = 0;
  player.vy = 4; player.grounded = false; player.jumpBack = { vx: -2, vz: -9 };
  const t0 = G.realT;
  const tick = setInterval(() => {
    if (!player.jumpBack) return;
    // handled in updatePlayerJumpBack
  }, 100);
  await waitReal(1.6);
  explosion(car.p.x, car.p.y + 1, car.p.z, 2.2); car.health = 0; car.explode(); flash(0.8);
  await waitReal(1.4);
  G.slowmo = 1; clearInterval(tick);
  await waitReal(1.6);
  G.cineCam = null; G.cine = false; document.body.classList.remove('cine'); player.jumpBack = null;
  if (player.p.z > 371 || groundY(player.p.x, player.p.z) < -5) { player.p.set(0, 0, 350); }
  player.grounded = false; player.vy = 0;
  G.bailDone = true; G.bailPos = { x: 0, z: 352 };
}
// jump-back motion during the bail (runs inside updatePlayer when on foot)
const _origUpdatePlayer = updatePlayer;
updatePlayer = function (dt) {
  if (player.jumpBack && !player.inCar) {
    player.p.x += player.jumpBack.vx * dt; player.p.z += player.jumpBack.vz * dt;
    player.vy -= 20 * dt; player.p.y += player.vy * dt;
    const g = groundY(player.p.x, player.p.z);
    if (player.p.y <= g) { player.p.y = g; player.vy = 0; player.jumpBack.vx = 0; player.jumpBack.vz = 0; }
    player.ped.p.copy(player.p); player.ped.mesh.position.copy(player.p); player.ped.mesh.rotation.set(-0.6, 0, 0, 'YXZ');
    player.ped.mesh.visible = true;
    return;
  }
  _origUpdatePlayer(dt);
};

function spawnBriefcase(x, z) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.7, 0.5, 0.2), mat(0x3a2210, { roughness: 0.5 }), 0, 0.25, 0));
  g.add(mesh(new THREE.BoxGeometry(0.3, 0.08, 0.06), mat(0xd0a030, { metalness: 1, roughness: 0.3 }), 0, 0.54, 0));
  g.position.set(x, groundY(x, z), z); scene.add(g); return g;
}
function nearestLand(x, z) {
  let best = null, bd = 1e9;
  for (const L of LAND) { const px = clamp(x, L.x0 + 3, L.x1 - 3), pz = clamp(z, L.z0 + 3, L.z1 - 3); const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = { x: px, z: pz }; } }
  return best;
}

async function missionMain() {
  let cp = 0;
  for (; ;) {
    try { await runMission(cp); return; }
    catch (e) {
      if (e !== FAIL) { console.error(e); return; }
      const why = G.failFlag; G.failFlag = null; G.missionCritical = false;
      await waitReal(0.4);
      banner(`MISSION FAILED<small>${why}</small>`, 4, '#ff4a4a');
      await waitReal(3.5);
      $('fade').style.opacity = 1; await waitReal(0.9);
      cp = G.checkpoint; await setupCheckpoint(cp);
      $('fade').style.opacity = 0;
    }
  }
}
function cleanupMission() {
  G.bomb.active = false; G.bailing = false; G.bailDone = false; G.cine = false; G.cineCam = null; document.body.classList.remove('cine');
  if (G.limo) { G.limo.remove(); G.limo = null; } if (G.escort) { G.escort.remove(); G.escort = null; }
  if (G.vance) { G.vance.remove(); G.vance = null; } if (G.briefcase) { scene.remove(G.briefcase); G.briefcase = null; }
  G.showBoss = false; G.limoArrived = false;
  for (const c of cars.slice()) if (c.isPolice && c.ai && c.ai.mode === 'chase') c.remove();
  for (const p of peds.slice()) if (p.kind === 'cop' && p.state === 'cop') p.remove();
  G.wanted = 0; G.minWanted = 0; G.bustT = 0; G.slowmo = 1;
}
async function setupCheckpoint(cp) {
  cleanupMission();
  if (player.inCar) exitCar(true);
  player.health = 100; player.knockT = 0; player.ped.mesh.visible = true; player.ped.mesh.rotation.set(0, 0, 0);
  if (cp === 1) {
    if (G.goldCar) G.goldCar.remove();
    const c = G.goldCar = new Car('gold', -LANE, -60, 0);
    c.vx = 0; c.vz = 22;
    enterCar(c); G.stats.stolen--;
    camS.yaw = c.h;
  } else if (cp === 2) {
    player.p.set(4, 0, 300); player.h = Math.PI; camS.yaw = Math.PI;
    if (!G.haleCar || G.haleCar.removed || G.haleCar.dead || G.haleCar.sinking) G.haleCar = new Car('muscle', 16, 250, Math.PI);
    else { G.haleCar.p.set(16, 0, 250); G.haleCar.h = Math.PI; G.haleCar.vx = G.haleCar.vz = 0; G.haleCar.health = 100; G.haleCar.driver = null; G.haleCar.sync(); }
  }
}

async function intro() {
  G.cine = true; G.skippable = true; G.skip = false; document.body.classList.add('cine'); $('skip').style.display = 'block';
  const shots = [
    { from: [-420, 30, 520], to: [-120, 60, 120], look: [0, 20, 0], dur: 6, card: ['PORT SABLE', 'ROCKSTEADY HARBOR · POP. 412,000'] },
    { from: [96, 5, 76.5], to: [16, 3.2, 75.5], look: [36, 14, 40], dur: 5.5, card: ['THE LUCKY DRAGON', 'COUNCILMAN VANCE\'S FAVORITE TABLE'] },
    { from: [-60, 18, 420], to: [-170, 10, 290], look: [-188, 2, 240], dur: 5, card: ['ROOK', 'BACK IN TOWN AFTER THREE YEARS'] },
  ];
  shots[0].card[1] = 'A HARBOR CITY THAT NEVER PAYS ITS DEBTS';
  for (const s of shots) {
    if (G.skip) break;
    $('card').innerHTML = `<small>${s.card[1]}</small>${s.card[0]}`; $('card').style.opacity = 1;
    const st = G.t;
    G.cineCam = () => { const k = clamp((G.t - st) / s.dur, 0, 1), e = k * k * (3 - 2 * k); camera.position.set(lerp(s.from[0], s.to[0], e), lerp(s.from[1], s.to[1], e), lerp(s.from[2], s.to[2], e)); camera.lookAt(s.look[0], s.look[1], s.look[2]); camera.fov = 55; camera.updateProjectionMatrix(); };
    await until(() => G.skip || G.t - st > s.dur - 1);
    $('card').style.opacity = 0;
    await until(() => G.skip || G.t - st > s.dur);
  }
  $('card').style.opacity = 0; $('skip').style.display = 'none'; G.skippable = false;
  G.cineCam = null; G.cine = false; document.body.classList.remove('cine');
  camS.yaw = player.h; camS.pitch = 0.2;
}

async function runMission(cp) {
  const P = WORLD.POI;
  if (cp === 0) {
    await intro();
    help('<kbd>W A S D</kbd> move · <kbd>MOUSE</kbd> look · walk up to any car and press <kbd>F</kbd> to <b>steal it</b>.', 9);
    setObjective('Steal a car and drive to the <b>Lucky Dragon Casino</b>');
    setMarker(P.casino);
    call('LOTUS', [
      ['LOTUS', "Rook, darling. Three years, and you come home on the ferry like a tourist."],
      ['LOTUS', "Councilman Vance parks his golden Aurum outside the Lucky Dragon every night."],
      ['LOTUS', "Bring it to my garage on the docks and your old debt is gone. Take any car. Nobody locks them here."],
    ]).catch(() => { });
    await until(() => distTo(P.casinoCar) < 45 || (player.car === G.goldCar));
    setObjective("Steal Councilman Vance's golden <b>Aurum V12</b>");
    setMarker(G.goldCar.p, { follow: G.goldCar });
    help('Walk up to the gold car and press <kbd>F</kbd>.', 5);
    await until(() => player.car === G.goldCar);
    G.checkpoint = 1; G.missionCritical = true;
    AUD.alarm(); banner('CAR ALARM!', 1.5, '#ff4a4a'); G.crime('gold', G.goldCar.p); G.minWanted = 2;
    setObjective("Deliver the Aurum to <b>Lotus's garage</b> on the docks");
    setMarker(WORLD.POI.garage);
    say('LOTUS', "That's my Rook! The cops will love you. Lose them or don't, just bring her to the docks.").catch(() => { });
    await wait(11);
    // ---- TWIST 1: the bomb ----
    await call('???', [
      ['???', "Don't stop, Rook. Don't even slow down."],
    ]);
    G.bomb.active = true; G.bomb.fuse = 5; AUD.alarm(); banner('⚠ BOMB ARMED', 2, '#ff4a4a');
    say('???', "Vance wired his own car. Drop under fifty and it blows. Get it into the sea. The old pier has a ramp. Jump it.").catch(() => { });
    setObjective('Stay above <b>50 km/h</b>! Jump the Aurum off the <b>old pier</b> into the sea');
    setMarker(P.pierRamp, { color: 0xff5040 });
  }
  if (cp === 1) {
    G.missionCritical = true; G.minWanted = 2; G.wanted = 2;
    G.bomb.active = true; G.bomb.fuse = 5;
    setObjective('Stay above <b>50 km/h</b>! Jump the Aurum off the <b>old pier</b> into the sea');
    setMarker(P.pierRamp, { color: 0xff5040 });
    help('Checkpoint: the bomb is armed. <b>Keep moving!</b>', 4);
  }
  if (cp <= 1) {
    await until(() => G.bailDone);
    G.minWanted = 0; G.wanted = 0; G.missionCritical = false;
    banner('THE AURUM IS GONE', 2.5, '#ffd54a');
    await wait(1.5);
    help('The cops think you went down with the car. <b>Wanted level cleared.</b>', 5);
    G.checkpoint = 2;
    const bp = G.bailPos.z > 300 && Math.abs(G.bailPos.x) < 10 ? { x: 2.5, z: 340 } : nearestLand(G.bailPos.x, G.bailPos.z);
    G.briefcase = spawnBriefcase(bp.x, bp.z);
  }
  if (cp === 2) {
    const bp = { x: 2, z: 296 }; G.briefcase = spawnBriefcase(bp.x, bp.z);
  }
  if (cp <= 2) {
    const bc = G.briefcase;
    setObjective('Something was blown out of the car. <b>Grab the briefcase</b>');
    setMarker({ x: bc.position.x, z: bc.position.z }, { color: 0x7dff8a });
    await until(() => !player.inCar && Math.hypot(player.p.x - bc.position.x, player.p.z - bc.position.z) < 1.8 || player.inCar && distTo(bc.position) < 3);
    scene.remove(bc); G.briefcase = null; AUD.pickup(); banner("VANCE'S LEDGER", 2, '#7dff8a');
    setMarker(null); setObjective('');
    // ---- TWIST 2: the reveal ----
    await call('HALE', [
      ['HALE', "Detective Mara Hale, Internal Affairs. I'm the one who called you."],
      ['HALE', "That briefcase is Vance's ledger. Every bribe in Port Sable. And guess whose name is on page one."],
      ['HALE', "Lotus. She sold you to Vance. You were supposed to sink with the car and the evidence."],
    ]);
    G.rainTarget = 1; AUD.thunder(); flash(0.4);
    G.checkpoint = 2; G.missionCritical = true;
    // spawn limo + escort
    const lp = P.casinoCar;
    const route = [nearestNode(lp.x, lp.z, true)];
    const wps = [[1, 4], [1, 1], [4, 0], [5, 2], [3, 5], [5, 5]].map(([i, j]) => j * 7 + i);
    for (const w of wps) { const seg = bfsPath(route[route.length - 1], w); route.push(...seg.slice(1)); }
    route.push(...bfsPath(route[route.length - 1], WORLD.POI.marinaNode).slice(1));
    const L = G.limo = new Car('limo', lp.x - 12, lp.z + 2, -Math.PI / 2); L.driver = 'ai'; L.ai = { mode: 'limo', route, k: 0, cruise: 17.5, hold: true }; L.health = 100;
    const holdStart = G.t; until(() => player.inCar || G.t - holdStart > 16).then(() => { if (L.ai) L.ai.hold = false; }).catch(() => { });
    const E = G.escort = new Car('suv', lp.x + 4, lp.z + 2, -Math.PI / 2, 0x111111); E.driver = 'ai'; E.ai = { mode: 'escort' };
    G.limoHP = 100; G.showBoss = true; G.limoArrived = false;
    await say('HALE', "Vance is running for his yacht at the marina. His armored limo just left the casino. Stop it, Rook!");
    setObjective("Wreck <b>Vance's armored limo</b> before he reaches his yacht");
    setMarker(L.p, { follow: L, color: 0xff4040 });
    help('Ram the limo with a car — or shoot it. There\'s a fast <b>Brutus</b> parked at the pier entrance.', 7);
    wait(10).then(() => { if (G.limo && G.limo.health > 0) { say('VANCE', "Is that Lotus's little driver? Call my friends at the precinct!").catch(() => { }); G.crime('gold', G.limo.p); banner('VANCE CALLED HIS COPS', 2, '#ff4a4a'); } }).catch(() => { });
    await until(() => G.limo.health <= 0);
    G.showBoss = false; L.ai = null; L.driver = null;
    banner('LIMO WRECKED', 2, '#ffd54a');
    // Vance bails out and runs
    const V = G.vance = new Ped('vance', L.p.x + Math.cos(L.h) * 2, L.p.z - Math.sin(L.h) * 2); peds.splice(peds.indexOf(V), 1); peds.push(V);
    V.state = 'run'; V.runSpeed = 4.6; V.target = [WORLD.POI.marina.x, WORLD.POI.marina.z]; V.health = 9999;
    say('VANCE', "You have no idea who you're dealing with!").catch(() => { });
    setObjective('<b>Vance</b> is running for the yacht. <b>Catch him!</b>');
    setMarker(V.p, { follow: V, color: 0xff4040 });
    L.fireT = -4;
    await until(() => Math.hypot(playerPos().x - V.p.x, playerPos().z - V.p.z) < (player.inCar ? 4 : 2.4) || V.caught || Math.hypot(V.p.x - WORLD.POI.marina.x, V.p.z - WORLD.POI.marina.z) < 2);
    if (Math.hypot(V.p.x - WORLD.POI.marina.x, V.p.z - WORLD.POI.marina.z) < 2 && V.state === 'run' && !V.caught) { G.failFlag = 'Vance escaped on his yacht.'; await wait(0.1); }
    G.missionCritical = false;
    // ---- finale ----
    await until(() => V.state !== 'knocked' || V.grounded);
    V.state = 'surrender'; V.mesh.rotation.set(0, 0, 0); V.p.y = groundY(V.p.x, V.p.z);
    if (player.inCar) exitCar(true);
    setMarker(null); setObjective(''); G.minWanted = 0; G.wanted = 0;
    G.cine = true; document.body.classList.add('cine');
    const st = G.t;
    G.cineCam = () => { const a = (G.t - st) * 0.25; camera.position.set(V.p.x + Math.sin(a) * 7, V.p.y + 2.4, V.p.z + Math.cos(a) * 7); camera.lookAt(V.p.x, V.p.y + 1.2, V.p.z); camera.fov = 45; camera.updateProjectionMatrix(); };
    // police arrive for Vance
    for (const s of [-1, 1]) { const px = V.p.x + s * 9, pz = V.p.z + 6; if (!pointBlocked(px, pz, 1) && groundY(px, pz) > -1) new Car('police', px, pz, s * 2); }
    await say('VANCE', "Okay! Okay. I want my lawyer.");
    await say('ROOK', "Tell him to bring a swimsuit. The pier's closed.");
    await say('HALE', "Got him. The ledger goes to the feds tonight. As for your record, Rook... I seem to have lost it.");
    G.rainTarget = 0.2;
    G.cineCam = null; G.cine = false; document.body.classList.remove('cine');
    G.missionDone = true; G.money += 25000;
    await missionPassed();
  }
}
async function missionPassed() {
  AUD.jingle(); G.ending = true;
  const secs = Math.round((performance.now() - G.stats.start) / 1000);
  $('endstats').innerHTML = `GOLDEN GOOSE<br>Time ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} · Cars stolen ${G.stats.stolen} · Top speed ${Math.round(G.stats.topSpeed)} km/h · Stunt jumps ${G.stats.jumps}<br><span style="color:#7dff8a">+$25,000</span>`;
  $('end').style.display = 'flex'; $('hud').style.display = 'none'; document.exitPointerLock && document.exitPointerLock();
  await waitReal(4.5);
  AUD.phone(); $('lotusline').textContent = '📱 Incoming call — LOTUS…'; await waitReal(1.8);
  const ll = "You should have sunk with that car, sweetheart. Enjoy your little victory. Port Sable is still mine.";
  $('lotusline').textContent = 'LOTUS: “' + ll + '”'; AUD.say('LOTUS', ll);
  await waitReal(6);
  $('tbc').style.display = 'block'; $('teaser').style.display = 'block'; $('cont').style.display = 'inline-block';
  $('cont').onclick = () => { $('end').style.display = 'none'; $('hud').style.display = 'block'; G.ending = false; $('game').requestPointerLock(); setObjective('Free roam: Port Sable is yours. <b>Cause some trouble.</b>'); setTimeout(() => setObjective(''), 8000); };
}
