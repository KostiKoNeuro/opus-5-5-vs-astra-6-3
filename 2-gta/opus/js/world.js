// ===== WORLD: procedural city of Port Sable =====
const CELL = 72, ROAD_W = 16, NB = 6, LANE = 4;
const R = i => (i - 3) * CELL;              // road centre coordinate (i = 0..6)
const WATER_Y = -1.5;
const LAND = [{ x0: -236, x1: 236, z0: -236, z1: 262 }, { x0: -9, x1: 9, z0: 262, z1: 372 }];
let _seed = 20261212;
const srand = () => { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; };
const rr = (a, b) => a + (b - a) * srand();
const ri = (a, b) => Math.floor(rr(a, b + 1));
const pick = a => a[Math.floor(srand() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

const WORLD = {
  colliders: [], ramps: [], props: [], parkSpots: [], nightMats: [], neonMats: [], lampMats: [],
  nodes: [], POI: {}, blocks: [], animated: [], minimapCanvas: null,
};

// ---------- collision hash ----------
const HS = 24; const hashMap = new Map(); let qStamp = 1;
function addCollider(x0, x1, z0, z1, h = 60, tag = 'b') {
  const c = { x0, x1, z0, z1, h, tag, q: 0 };
  WORLD.colliders.push(c);
  for (let gx = Math.floor(x0 / HS); gx <= Math.floor(x1 / HS); gx++)
    for (let gz = Math.floor(z0 / HS); gz <= Math.floor(z1 / HS); gz++) {
      const k = gx * 4096 + gz; let l = hashMap.get(k); if (!l) hashMap.set(k, l = []); l.push(c);
    }
  return c;
}
function queryColliders(x, z, r, out) {
  out.length = 0; qStamp++;
  for (let gx = Math.floor((x - r) / HS); gx <= Math.floor((x + r) / HS); gx++)
    for (let gz = Math.floor((z - r) / HS); gz <= Math.floor((z + r) / HS); gz++) {
      const l = hashMap.get(gx * 4096 + gz); if (!l) continue;
      for (const c of l) if (c.q !== qStamp) { c.q = qStamp; out.push(c); }
    }
  return out;
}
const _qc = [];
function circleHit(x, z, r, c) {
  const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1);
  const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return null;
  if (d2 > 1e-8) { const d = Math.sqrt(d2); return { nx: dx / d, nz: dz / d, pen: r - d }; }
  const l = x - c.x0, rt = c.x1 - x, t = z - c.z0, b = c.z1 - z, m = Math.min(l, rt, t, b);
  if (m === l) return { nx: -1, nz: 0, pen: l + r }; if (m === rt) return { nx: 1, nz: 0, pen: rt + r };
  if (m === t) return { nx: 0, nz: -1, pen: t + r }; return { nx: 0, nz: 1, pen: b + r };
}
// resolve a circle against static world; returns {nx,nz,pen} accumulated or null
function resolveCircle(p, r, y = 0) {
  queryColliders(p.x, p.z, r + 1, _qc);
  let hit = null;
  for (const c of _qc) {
    if (y > c.h) continue;
    const h = circleHit(p.x, p.z, r, c);
    if (h) { p.x += h.nx * h.pen; p.z += h.nz * h.pen; hit = h; }
  }
  return hit;
}
function pointBlocked(x, z, y = 1) {
  queryColliders(x, z, 0.1, _qc);
  for (const c of _qc) if (y < c.h && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true;
  return false;
}
function lineOfSight(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) if (pointBlocked(ax + dx * i / n, az + dz * i / n, 2)) return false;
  return true;
}
function onLand(x, z) { for (const L of LAND) if (x >= L.x0 && x <= L.x1 && z >= L.z0 && z <= L.z1) return true; return false; }
function blockAt(x, z) {
  const bi = Math.floor((x + 216) / CELL), bj = Math.floor((z + 216) / CELL);
  if (bi < 0 || bj < 0 || bi >= NB || bj >= NB) return null;
  const lx = x - R(bi), lz = z - R(bj);
  if (lx > 8 && lx < CELL - 8 && lz > 8 && lz < CELL - 8) return { bi, bj };
  return null;
}
function groundY(x, z) {
  let g = onLand(x, z) ? (blockAt(x, z) ? 0.15 : 0) : -12;
  for (const r of WORLD.ramps) {
    const dx = x - r.x, dz = z - r.z;
    const al = dx * r.s + dz * r.c, ac = dx * r.c - dz * r.s;
    if (Math.abs(ac) < r.w / 2 && al > -r.len / 2 && al < r.len / 2) {
      const h = r.h * (al + r.len / 2) / r.len; if (h > g) g = h;
    }
  }
  return g;
}

// ---------- textures ----------
function canvasTex(cv, repeat = true) {
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function noiseFill(c, w, h, n, a) { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }

function makeFacade(kind) {
  const S = 256, cv = mkCanvas(S, S), c = cv.getContext('2d'), em = mkCanvas(S, S), e = em.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  const base = { glass: '#5d7d99', office: '#a3a29c', brick: '#8c4b37', stucco: '#d9c7a3', dark: '#343a45', teal: '#4f8f8c' }[kind];
  c.fillStyle = base; c.fillRect(0, 0, S, S); noiseFill(c, S, S, 2500, 0.08);
  const cw = S / 8, rh = S / 8;
  if (kind === 'brick') { c.strokeStyle = 'rgba(40,15,10,.25)'; for (let y = 0; y < S; y += 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(S, y); c.stroke(); } }
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
    const x = k * cw, y = r * rh; let wx, wy, ww, wh;
    if (kind === 'glass') { wx = x + 1; wy = y + 2; ww = cw - 2; wh = rh - 3; }
    else if (kind === 'office' || kind === 'dark') { wx = x + 3; wy = y + 7; ww = cw - 6; wh = rh - 12; }
    else if (kind === 'brick') { wx = x + 8; wy = y + 6; ww = cw - 16; wh = rh - 11; }
    else { wx = x + 9; wy = y + 8; ww = cw - 18; wh = rh - 14; }
    const g = c.createLinearGradient(wx, wy, wx + ww, wy + wh);
    g.addColorStop(0, kind === 'glass' ? '#2a4a66' : '#1a2330'); g.addColorStop(1, kind === 'glass' ? '#8fb5d0' : '#3d5670');
    c.fillStyle = g; c.fillRect(wx, wy, ww, wh);
    if (kind !== 'glass') { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(wx, wy + wh, ww, 2); }
    if (Math.random() < 0.36) {
      e.globalAlpha = 0.45 + Math.random() * 0.55;
      e.fillStyle = ['#ffd49a', '#ffe6bd', '#fff3dc', '#9fd2ff', '#ffbf6a', '#ffcf8a'][Math.floor(Math.random() * 6)];
      e.fillRect(wx, wy, ww, wh);
      if (Math.random() < 0.3) { e.fillStyle = '#000'; e.globalAlpha = 0.5; e.fillRect(wx, wy, ww * Math.random(), wh); }
    }
  }
  if (kind === 'glass') { c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) c.fillRect(Math.random() * S, 0, 20 + Math.random() * 40, S); }
  return { map: canvasTex(cv), emissive: canvasTex(em) };
}
function makeAsphalt() {
  const S = 256, cv = mkCanvas(S, S), c = cv.getContext('2d');
  c.fillStyle = '#3a3c40'; c.fillRect(0, 0, S, S); noiseFill(c, S, S, 9000, 0.12);
  for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath(); let x = Math.random() * S, y = Math.random() * S; c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rr(-20, 20); y += rr(-20, 20); c.lineTo(x, y); } c.stroke(); }
  return canvasTex(cv);
}
function makeTiles(col, line, n = 8) {
  const S = 128, cv = mkCanvas(S, S), c = cv.getContext('2d');
  c.fillStyle = col; c.fillRect(0, 0, S, S); noiseFill(c, S, S, 1500, 0.1);
  c.strokeStyle = line; c.lineWidth = 2; const st = S / n;
  for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * st, 0); c.lineTo(i * st, S); c.stroke(); c.beginPath(); c.moveTo(0, i * st); c.lineTo(S, i * st); c.stroke(); }
  return canvasTex(cv);
}
function makeGrass() {
  const S = 256, cv = mkCanvas(S, S), c = cv.getContext('2d');
  c.fillStyle = '#3f6b2f'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 6000; i++) { c.fillStyle = `hsl(${90 + Math.random() * 30},${40 + Math.random() * 20}%,${18 + Math.random() * 18}%)`; c.fillRect(Math.random() * S, Math.random() * S, 1, 2 + Math.random() * 3); }
  return canvasTex(cv);
}
function neonTex(text, color, w = 512, h = 128, font = 'Anton', bg = null) {
  const cv = mkCanvas(w, h), c = cv.getContext('2d');
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); }
  let fs = h * 0.7; c.font = `${fs}px ${font}, Impact, sans-serif`;
  while (c.measureText(text).width > w * 0.9 && fs > 10) { fs -= 4; c.font = `${fs}px ${font}, Impact, sans-serif`; }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = color; c.shadowBlur = h * 0.18; c.fillStyle = color;
  c.fillText(text, w / 2, h / 2); c.fillText(text, w / 2, h / 2);
  c.shadowBlur = 4; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(text, w / 2, h / 2);
  const t = canvasTex(cv, false); return t;
}
function waterNormal() {
  const S = 128, cv = mkCanvas(S, S), c = cv.getContext('2d'), img = c.createImageData(S, S);
  const hgt = (x, y) => Math.sin(x * 0.098 + Math.sin(y * 0.049) * 2) + Math.sin(y * 0.147 + x * 0.049) * 0.7 + Math.sin((x + y) * 0.245) * 0.3;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1);
    const i = (y * S + x) * 4; img.data[i] = 128 + dx * 60; img.data[i + 1] = 128 + dy * 60; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- geometry helpers ----------
const TEXW = 32, TEXH = 25.6;
function wallBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  const spans = [[d, h], [d, h], [0.01, 0.01], [0.01, 0.01], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; uv.setXY(i, uv.getX(i) * spans[f][0] / TEXW, uv.getY(i) * spans[f][1] / TEXH);
  }
  return g;
}
function mergeGeos(list) {
  let n = 0; const flat = list.map(g => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of flat) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}
function boxAt(w, h, d, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; return m;
}
const MATC = {};
function mat(hex, opts = {}) {
  const k = hex + JSON.stringify(opts); if (MATC[k]) return MATC[k];
  return MATC[k] = new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.8, metalness: 0.05 }, opts));
}
function glowMat(color, mult = 1.6) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(mult), toneMapped: false });
  m.userData.base = m.color.clone(); WORLD.lampMats.push(m); return m;
}
function neonSign(scene, text, color, x, y, z, w, h, rotY = 0, font) {
  const t = neonTex(text, color, 512, Math.round(512 * h / w), font);
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  m.userData.base = new THREE.Color(1, 1, 1); WORLD.neonMats.push(m);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = rotY; scene.add(p); return p;
}
function addRamp(scene, x, z, heading, w, len, h, color = 0xd8a020) {
  const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, 0.02);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(w / 2, 0, 0);
  const tex = makeTiles('#b58a2a', 'rgba(0,0,0,.4)', 4); tex.repeat.set(1, 2);
  const m = mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.4 }), x, 0, z); m.rotation.y = heading; scene.add(m);
  // stripes
  const st = mesh(new THREE.PlaneGeometry(w, 0.6), new THREE.MeshBasicMaterial({ color: 0x111111 }), 0, 0, 0, false, false);
  WORLD.ramps.push({ x, z, w, len, h, s: Math.sin(heading), c: Math.cos(heading), heading });
  return m;
}

// ---------- sky ----------
const SKY_KEYS = [
  { h: 0, top: 0x01030a, hor: 0x0c1430, sun: 0, sunC: 0xffffff, hemi: 0.55, fog: 0x0a0f20, night: 1, exp: 1.05 },
  { h: 4.8, top: 0x02040e, hor: 0x141a38, sun: 0, sunC: 0xffffff, hemi: 0.55, fog: 0x0d1226, night: 1, exp: 1.05 },
  { h: 6.2, top: 0x2a3e78, hor: 0xff9a6a, sun: 1.4, sunC: 0xff9a5a, hemi: 0.7, fog: 0x8a7a8a, night: 0.4, exp: 0.95 },
  { h: 8, top: 0x3a78d0, hor: 0xc8dcf0, sun: 3.0, sunC: 0xffe6c8, hemi: 1.0, fog: 0xb8cde0, night: 0, exp: 0.9 },
  { h: 16, top: 0x2f6fd0, hor: 0xbcd6f2, sun: 3.2, sunC: 0xfff4e0, hemi: 1.0, fog: 0xb8d0e8, night: 0, exp: 0.9 },
  { h: 18.3, top: 0x35589c, hor: 0xffb070, sun: 2.6, sunC: 0xffb070, hemi: 0.9, fog: 0xd8a890, night: 0.15, exp: 0.95 },
  { h: 19.4, top: 0x1d2a5e, hor: 0xff6a3a, sun: 1.4, sunC: 0xff7040, hemi: 0.7, fog: 0x9a5a5a, night: 0.45, exp: 1.0 },
  { h: 20.4, top: 0x070b24, hor: 0x5a2a55, sun: 0.1, sunC: 0xff5030, hemi: 0.55, fog: 0x2a1a35, night: 0.85, exp: 1.05 },
  { h: 21.5, top: 0x01030a, hor: 0x0c1430, sun: 0, sunC: 0xffffff, hemi: 0.55, fog: 0x0a0f20, night: 1, exp: 1.05 },
  { h: 24, top: 0x01030a, hor: 0x0c1430, sun: 0, sunC: 0xffffff, hemi: 0.55, fog: 0x0a0f20, night: 1, exp: 1.05 },
];
const _ca = new THREE.Color(), _cb = new THREE.Color();
function skyState(hour) {
  let a = SKY_KEYS[0], b = SKY_KEYS[1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  const t = (hour - a.h) / Math.max(0.001, b.h - a.h);
  const mix = (ka) => _ca.set(a[ka]).lerp(_cb.set(b[ka]), t).clone();
  return { top: mix('top'), hor: mix('hor'), fog: mix('fog'), sunC: mix('sunC'), sun: lerp(a.sun, b.sun, t), hemi: lerp(a.hemi, b.hemi, t), night: lerp(a.night, b.night, t), exp: lerp(a.exp, b.exp, t) };
}
function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uNight: { value: 0 }, uCloud: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uTop,uHor,uSunC,uSun; uniform float uNight,uCloud; varying vec3 vDir;
      float hash(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ vec3 d=normalize(vDir); float h=d.y;
        vec3 col=mix(uHor,uTop,pow(clamp(h,0.0,1.0),0.5));
        col=mix(col,uHor*0.35,smoothstep(0.0,-0.2,h));
        float s=max(dot(d,normalize(uSun)),0.0);
        col+=uSunC*(pow(s,900.0)*12.0+pow(s,10.0)*0.25)*(1.0-uCloud);
        if(h>0.0){ vec3 p=floor(d*700.0); float r=hash(p); col+=vec3(0.9,0.95,1.0)*step(0.9982,r)*smoothstep(0.55,1.0,uNight)*(1.0-uCloud)*smoothstep(0.0,0.3,h)*2.0; }
        float m=max(dot(d,normalize(vec3(-0.4,0.55,-0.7))),0.0); col+=vec3(0.85,0.9,1.0)*(smoothstep(0.9993,0.9996,m)*2.5+pow(m,60.0)*0.08)*uNight*(1.0-uCloud*0.8);
        col=mix(col,vec3(0.06,0.07,0.09),uCloud*0.75);
        gl_FragColor=vec4(col,1.0); }`
  });
}

// ---------- road graph ----------
function buildGraph() {
  const N = WORLD.nodes;
  for (let j = 0; j <= 6; j++) for (let i = 0; i <= 6; i++) N.push({ id: N.length, x: R(i), z: R(j), i, j, nb: [], traffic: true });
  const id = (i, j) => j * 7 + i;
  for (let j = 0; j <= 6; j++) for (let i = 0; i <= 6; i++) {
    if (i < 6) { N[id(i, j)].nb.push(id(i + 1, j)); N[id(i + 1, j)].nb.push(id(i, j)); }
    if (j < 6) { N[id(i, j)].nb.push(id(i, j + 1)); N[id(i, j + 1)].nb.push(id(i, j)); }
  }
  const extra = (x, z, link, name) => { const n = { id: N.length, x, z, nb: [link], traffic: false, name }; N.push(n); N[link].nb.push(n.id); WORLD.POI[name + 'Node'] = n.id; return n.id; };
  const pb = extra(0, 266, id(3, 6), 'pierBase');
  const pe = { id: N.length, x: 0, z: 352, nb: [pb], traffic: false }; N.push(pe); N[pb].nb.push(pe.id); WORLD.POI.pierEndNode = pe.id;
  extra(190, 246, id(5, 6), 'marina'); N[N.length - 1].nb.push(id(6, 6)); N[id(6, 6)].nb.push(N.length - 1);
  extra(-120, 246, id(2, 6), 'garage');
  extra(-190, 246, id(0, 6), 'ferry');
}
function nearestNode(x, z, trafficOnly = false) {
  let best = 0, bd = 1e9;
  for (const n of WORLD.nodes) { if (trafficOnly && !n.traffic) continue; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = n.id; } }
  return best;
}
function bfsPath(a, b) {
  if (a === b) return [a];
  const prev = new Int32Array(WORLD.nodes.length).fill(-1); prev[a] = a; const q = [a];
  while (q.length) { const c = q.shift(); if (c === b) break; for (const n of WORLD.nodes[c].nb) if (prev[n] < 0) { prev[n] = c; q.push(n); } }
  if (prev[b] < 0) return [a];
  const p = [b]; let c = b; while (c !== a) { c = prev[c]; p.push(c); } return p.reverse();
}

// ---------- build ----------
function buildWorld(scene) {
  buildGraph();
  const P = WORLD.POI;
  const facades = {}; ['glass', 'office', 'brick', 'stucco', 'dark', 'teal'].forEach(k => facades[k] = makeFacade(k));
  const tints = [0xffffff, 0xe8e0d8, 0xd8e4f0, 0xf0e4d0];
  const facadeMats = {};
  for (const k in facades) facadeMats[k] = tints.map(t => {
    const m = new THREE.MeshStandardMaterial({ map: facades[k].map, emissiveMap: facades[k].emissive, emissive: 0xffffff, emissiveIntensity: 0, color: t, roughness: k === 'glass' ? 0.25 : 0.85, metalness: k === 'glass' ? 0.5 : 0.05 });
    WORLD.nightMats.push(m); return m;
  });
  const roofMat = mat(0x4a4d52, { roughness: 0.95 });
  const asphalt = makeAsphalt(); asphalt.repeat.set(472 / 10, 498 / 10);
  // land slab
  const landMats = [mat(0x6c6a64), mat(0x6c6a64), new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.92 }), mat(0x333333), mat(0x6c6a64), mat(0x6c6a64)];
  const land = mesh(new THREE.BoxGeometry(472, 8, 498), landMats, 0, -4, 13, false, true); scene.add(land);
  // sidewalk texture
  const sideTex = makeTiles('#9a968e', 'rgba(60,55,50,.25)', 8); sideTex.repeat.set(56 / 4, 56 / 4);
  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.9 });
  const grassTex = makeGrass(); grassTex.repeat.set(8, 8);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 });
  // promenade edge + quay surface tint
  const quayTex = makeTiles('#7a776f', 'rgba(40,40,40,.14)', 4); quayTex.repeat.set(472 / 8, 38 / 8);
  scene.add(mesh(new THREE.PlaneGeometry(472, 38).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: quayTex, roughness: 0.9 }), 0, 0.02, 243, false, true));
  // water
  const wn = waterNormal(); wn.repeat.set(180, 180);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x0b3346, roughness: 0.12, metalness: 0.2, normalMap: wn, normalScale: new THREE.Vector2(0.18, 0.18) });
  const water = mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), waterMat, 0, WATER_Y, 0, false, true);
  scene.add(water); WORLD.water = water; WORLD.waterTex = wn;

  // road markings (instanced)
  const dashes = [], cross = [];
  for (let j = 0; j <= 6; j++) for (let i = 0; i < 6; i++) {
    for (let x = R(i) + 12; x < R(i + 1) - 12; x += 6) dashes.push([x + 1.5, R(j), Math.PI / 2]);
    for (let z = R(i) + 12; z < R(i + 1) - 12; z += 6) dashes.push([R(j), z + 1.5, 0]);
  }
  for (let j = 0; j <= 6; j++) for (let i = 0; i <= 6; i++) {
    const cx = R(i), cz = R(j);
    for (let k = -6.5; k <= 6.5; k += 1.6) {
      if (j > 0) cross.push([cx + k, cz - 10.5, 0]); if (j < 6) cross.push([cx + k, cz + 10.5, 0]);
      if (i > 0) cross.push([cx - 10.5, cz + k, Math.PI / 2]); if (i < 6) cross.push([cx + 10.5, cz + k, Math.PI / 2]);
    }
  }
  const dm = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.25, 3).rotateX(-Math.PI / 2), mat(0xe8c040, { roughness: 0.6 }), dashes.length);
  const cm = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 3.4).rotateX(-Math.PI / 2), mat(0xdedede, { roughness: 0.7 }), cross.length);
  const o3 = new THREE.Object3D();
  dashes.forEach((d, k) => { o3.position.set(d[0], 0.03, d[1]); o3.rotation.set(0, d[2], 0); o3.updateMatrix(); dm.setMatrixAt(k, o3.matrix); });
  cross.forEach((d, k) => { o3.position.set(d[0], 0.03, d[1]); o3.rotation.set(0, d[2], 0); o3.updateMatrix(); cm.setMatrixAt(k, o3.matrix); });
  dm.receiveShadow = cm.receiveShadow = true; scene.add(dm, cm);

  // ---- lamps / trees / hydrants as instanced, knockable props ----
  const lampSpots = [], treeSpots = [], hydrantSpots = [], benchSpots = [];
  const SPECIAL = { '1,1': 'police', '3,3': 'casino', '4,1': 'park', '1,3': 'park2', '0,4': 'construction', '4,4': 'gas', '1,5': 'hospital' };
  const DOWNTOWN = { '2,2': 1, '3,2': 1, '2,3': 1, '2,1': 0.7, '3,1': 0.7, '4,2': 0.7, '4,3': 0.7, '3,4': 0.6, '2,4': 0.6, '1,2': 0.6 };
  const storeNames = [['PIZZA', '#ff5a3a'], ['NOODLES', '#ff3a8a'], ['BAR', '#3affe0'], ['LIQUOR', '#ffd23a'], ['TATTOO', '#c05aff'], ['MOTEL', '#ff3a3a'], ['DONUTS', '#ff8ad0'], ['ARCADE', '#3aa0ff'], ['PAWN', '#a0ff3a'], ['KARAOKE', '#ff5af0'], ['SUSHI', '#5affb0'], ['BURGERS', '#ffa53a'], ['DINER', '#3affff'], ['CLUB 77', '#ff3a6a']];
  const storeMats = storeNames.map(([t, c]) => { const tx = neonTex(t, c, 256, 64); const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, depthWrite: false }); WORLD.neonMats.push(m); return m; });
  const signGeo = new THREE.PlaneGeometry(6, 1.5);

  for (let bj = 0; bj < NB; bj++) for (let bi = 0; bi < NB; bi++) {
    const x0 = R(bi) + 8, x1 = R(bi + 1) - 8, z0 = R(bj) + 8, z1 = R(bj + 1) - 8, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const key = bi + ',' + bj, type = SPECIAL[key] || 'city';
    WORLD.blocks.push({ bi, bj, x0, x1, z0, z1, type });
    // slab
    const slab = mesh(new THREE.BoxGeometry(56, 0.15, 56), sideMat, cx, 0.075, cz, false, true); scene.add(slab);
    // lamps along the 4 sides (on sidewalk 1 m from curb, facing road)
    for (let t = 6; t < 56; t += 25) {
      lampSpots.push([x0 + t, z0 + 0.8, Math.PI]); lampSpots.push([x0 + t, z1 - 0.8, 0]);
      lampSpots.push([x0 + 0.8, z0 + t, -Math.PI / 2]); lampSpots.push([x1 - 0.8, z0 + t, Math.PI / 2]);
    }
    if (srand() < 0.7) hydrantSpots.push([x0 + rr(14, 40), z0 + 1.2]);
    if (srand() < 0.7) hydrantSpots.push([x1 - 1.2, z0 + rr(14, 40)]);
    const inner = { x0: x0 + 3, x1: x1 - 3, z0: z0 + 3, z1: z1 - 3 };
    if (type === 'city') {
      const dt = DOWNTOWN[key] || 0;
      const nx = dt >= 1 ? ri(1, 2) : ri(2, 3), nz = dt >= 1 ? ri(1, 2) : ri(2, 3);
      const lw = (inner.x1 - inner.x0) / nx, ld = (inner.z1 - inner.z0) / nz;
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
        const lx0 = inner.x0 + a * lw, lz0 = inner.z0 + b * ld;
        const edge = (a === 0 || a === nx - 1 || b === 0 || b === nz - 1);
        if (!edge) continue;
        if (dt < 1 && srand() < 0.12) { // small parking lot
          P.lots = P.lots || []; WORLD.parkSpots.push({ x: lx0 + lw / 2, z: lz0 + ld / 2, h: srand() < .5 ? 0 : Math.PI / 2, lot: true }); continue;
        }
        const m = 1.2, w = lw - m * 2, d = ld - m * 2, bx = lx0 + lw / 2, bz = lz0 + ld / 2;
        let h = dt >= 1 ? rr(45, 110) : dt > 0 ? rr(22, 55) : rr(9, 30);
        const kind = dt >= 1 ? pick(['glass', 'glass', 'dark', 'office', 'teal']) : pick(['brick', 'stucco', 'office', 'brick', 'stucco', 'teal', 'dark']);
        const mt = pick(facadeMats[kind]);
        const bm = mesh(wallBox(w, h, d), [mt, mt, roofMat, roofMat, mt, mt], bx, h / 2, bz); scene.add(bm);
        addCollider(bx - w / 2, bx + w / 2, bz - d / 2, bz + d / 2, h);
        if (dt >= 1 && srand() < 0.75) { // setback tower
          const w2 = w * rr(0.55, 0.8), d2 = d * rr(0.55, 0.8), h2 = rr(12, 40); const mt2 = pick(facadeMats[kind]);
          scene.add(mesh(wallBox(w2, h2, d2), [mt2, mt2, roofMat, roofMat, mt2, mt2], bx, h + h2 / 2, bz));
          const ant = mesh(new THREE.CylinderGeometry(0.15, 0.3, 14, 6), mat(0x888888), bx, h + h2 + 7, bz); scene.add(ant);
          const red = mesh(new THREE.SphereGeometry(0.5, 8, 6), glowMat(0xff2020, 3), bx, h + h2 + 14.3, bz, false, false); scene.add(red);
          WORLD.animated.push({ t: 'blink', m: red, ph: srand() * 6 });
        } else { // roof clutter
          for (let k = 0; k < ri(1, 3); k++) scene.add(mesh(new THREE.BoxGeometry(rr(2, 4), rr(1, 2.5), rr(2, 4)), mat(0x777a80), bx + rr(-w / 3, w / 3), h + 1, bz + rr(-d / 3, d / 3)));
          if (srand() < 0.3) { const wt = mesh(new THREE.CylinderGeometry(1.6, 1.6, 3, 10), mat(0x6a4a30), bx + rr(-w / 4, w / 4), h + 3.5, bz + rr(-d / 4, d / 4)); scene.add(wt); scene.add(mesh(new THREE.ConeGeometry(1.8, 1.4, 10), mat(0x4a3420), wt.position.x, h + 5.7, wt.position.z)); }
        }
        // street-level shop signs
        if (dt < 1 && srand() < 0.75) {
          const sm = pick(storeMats); const sg = new THREE.Mesh(signGeo, sm);
          // face the nearest outer edge
          const dists = [[bz - d / 2 - z0, 0, -1], [z1 - (bz + d / 2), 0, 1], [bx - w / 2 - x0, -1, 0], [x1 - (bx + w / 2), 1, 0]].sort((p, q) => p[0] - q[0])[0];
          if (dists[2] !== 0) { sg.position.set(bx + rr(-w / 4, w / 4), 4.2, bz + dists[2] * (d / 2 + 0.15)); sg.rotation.y = dists[2] > 0 ? 0 : Math.PI; }
          else { sg.position.set(bx + dists[1] * (w / 2 + 0.15), 4.2, bz + rr(-d / 4, d / 4)); sg.rotation.y = dists[1] * Math.PI / 2; }
          scene.add(sg);
          // awning
          const aw = mesh(new THREE.BoxGeometry(7, 0.2, 1.6), mat(pick([0xb02a2a, 0x2a6ab0, 0x2a8a4a, 0xb0802a])), sg.position.x, 3.1, sg.position.z, true, false);
          aw.rotation.y = sg.rotation.y; aw.translateZ(0.7); scene.add(aw);
        }
      }
    } else if (type === 'park' || type === 'park2') {
      scene.add(mesh(new THREE.BoxGeometry(50, 0.1, 50), grassMat, cx, 0.2, cz, false, true));
      // paths
      scene.add(mesh(new THREE.BoxGeometry(50, 0.12, 4), sideMat, cx, 0.21, cz, false, true));
      scene.add(mesh(new THREE.BoxGeometry(4, 0.12, 50), sideMat, cx, 0.21, cz, false, true));
      for (let k = 0; k < 22; k++) { const tx = rr(x0 + 5, x1 - 5), tz = rr(z0 + 5, z1 - 5); if (Math.abs(tx - cx) < 4 || Math.abs(tz - cz) < 4) continue; treeSpots.push([tx, tz, rr(0.8, 1.4)]); }
      if (type === 'park') { // fountain
        const f = mesh(new THREE.CylinderGeometry(5, 5.4, 0.8, 24), mat(0x9a9590), cx, 0.4, cz); scene.add(f);
        scene.add(mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x2a6a8a, roughness: 0.1, metalness: 0.3 }), cx, 0.75, cz));
        scene.add(mesh(new THREE.CylinderGeometry(0.5, 0.8, 3, 10), mat(0x9a9590), cx, 1.5, cz));
        addCollider(cx - 4.6, cx + 4.6, cz - 4.6, cz + 4.6, 0.8);
        P.fountain = { x: cx, z: cz };
      } else { // stunt ramp across the park
        addRamp(scene, cx, cz - 10, 0, 6, 12, 2.8);
      }
      for (let k = 0; k < 6; k++) benchSpots.push([cx + rr(-18, 18), cz + (k % 2 ? 3 : -3), k % 2 ? 0 : Math.PI]);
    } else if (type === 'police') {
      const mt = new THREE.MeshStandardMaterial({ map: facades.office.map, emissiveMap: facades.office.emissive, emissive: 0xffffff, emissiveIntensity: 0, color: 0xc8d4e8 }); WORLD.nightMats.push(mt);
      scene.add(mesh(wallBox(42, 16, 26), [mt, mt, roofMat, roofMat, mt, mt], cx, 8, cz - 8)); addCollider(cx - 21, cx + 21, cz - 21, cz + 5, 16);
      scene.add(mesh(new THREE.BoxGeometry(42.2, 1.2, 26.2), mat(0x1a3a8a), cx, 5, cz - 8));
      neonSign(scene, 'PORT SABLE POLICE', '#5aa0ff', cx, 12, cz + 5.2, 26, 3);
      scene.add(mesh(new THREE.BoxGeometry(46, 0.05, 18), mat(0x2a2c30, { roughness: 0.9 }), cx, 0.17, cz + 15, false, true));
      for (let k = 0; k < 3; k++) WORLD.parkSpots.push({ x: cx - 12 + k * 12, z: cz + 16, h: Math.PI, type: 'police' });
      P.police = { x: cx, z: z1 + 1.5 };
    } else if (type === 'casino') {
      const gm = new THREE.MeshStandardMaterial({ color: 0x8a1a2a, roughness: 0.35, metalness: 0.6, map: facades.glass.map, emissiveMap: facades.glass.emissive, emissive: 0xffd080, emissiveIntensity: 0 }); WORLD.nightMats.push(gm);
      scene.add(mesh(wallBox(44, 26, 30), [gm, gm, roofMat, roofMat, gm, gm], cx, 13, cz - 6)); addCollider(cx - 22, cx + 22, cz - 21, cz + 9, 26);
      scene.add(mesh(wallBox(20, 30, 20), [gm, gm, roofMat, roofMat, gm, gm], cx, 41, cz - 8));
      const goldTrim = new THREE.MeshStandardMaterial({ color: 0xffc040, metalness: 1, roughness: 0.25, emissive: 0x402800 });
      scene.add(mesh(new THREE.BoxGeometry(44.4, 1.2, 30.4), goldTrim, cx, 26, cz - 6));
      scene.add(mesh(new THREE.BoxGeometry(20.4, 1.2, 20.4), goldTrim, cx, 56, cz - 8));
      // canopy
      scene.add(mesh(new THREE.BoxGeometry(24, 0.6, 9), goldTrim, cx, 5, cz + 13.5));
      for (const sx of [-11, 11]) { scene.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 10), goldTrim, cx + sx, 2.5, cz + 17.5)); addCollider(cx + sx - .4, cx + sx + .4, cz + 17.1, cz + 17.9, 5); }
      const bulbs = glowMat(0xffe0a0, 2.5);
      for (let k = -11; k <= 11; k += 1.4) scene.add(mesh(new THREE.SphereGeometry(0.16, 6, 4), bulbs, cx + k, 4.6, cz + 18, false, false));
      neonSign(scene, 'LUCKY DRAGON', '#ff2a4a', cx, 31, cz + 9.3, 40, 7);
      neonSign(scene, 'CASINO', '#ffd23a', cx, 7.2, cz + 18.1, 14, 2.6);
      neonSign(scene, '7  7  7', '#3affd0', cx, 50, cz + 2.2, 16, 4);
      // red carpet
      scene.add(mesh(new THREE.BoxGeometry(5, 0.05, 9), mat(0xa01020), cx, 0.18, cz + 13.5, false, true));
      P.casino = { x: cx, z: z1 + 1.8 }; P.casinoCar = { x: cx + 6, z: z1 + 1.9, h: -Math.PI / 2 };
    } else if (type === 'construction') {
      scene.add(mesh(new THREE.BoxGeometry(50, 0.1, 50), mat(0x7a6448, { roughness: 1 }), cx, 0.2, cz, false, true));
      addRamp(scene, cx - 8, cz + 6, 0, 7, 14, 3.6);
      addRamp(scene, cx + 10, cz - 8, Math.PI / 2, 7, 12, 3.0);
      // unfinished tower skeleton
      const steel = mat(0xb04a20, { metalness: 0.5, roughness: 0.5 });
      for (const [sx, sz] of [[-16, -16], [-4, -16], [-16, -4], [-4, -4]]) { scene.add(mesh(new THREE.BoxGeometry(0.6, 34, 0.6), steel, cx + sx, 17, cz + sz)); addCollider(cx + sx - .4, cx + sx + .4, cz + sz - .4, cz + sz + .4, 34); }
      for (let y = 6; y < 34; y += 6) { scene.add(mesh(new THREE.BoxGeometry(12.6, 0.4, 0.5), steel, cx - 10, y, cz - 16)); scene.add(mesh(new THREE.BoxGeometry(12.6, 0.4, 0.5), steel, cx - 10, y, cz - 4)); scene.add(mesh(new THREE.BoxGeometry(0.5, 0.4, 12.6), steel, cx - 16, y, cz - 10)); scene.add(mesh(new THREE.BoxGeometry(0.5, 0.4, 12.6), steel, cx - 4, y, cz - 10)); }
      // crane
      const crane = mat(0xe8b020, { metalness: 0.4, roughness: 0.5 });
      scene.add(mesh(new THREE.BoxGeometry(1.6, 50, 1.6), crane, cx + 16, 25, cz + 16)); addCollider(cx + 15, cx + 17, cz + 15, cz + 17, 50);
      const jib = new THREE.Group(); jib.position.set(cx + 16, 50, cz + 16); jib.add(mesh(new THREE.BoxGeometry(1.2, 1.2, 40), crane, 0, 0, 10)); jib.add(mesh(new THREE.BoxGeometry(3, 3, 3), mat(0x555555), 0, 0, -8)); scene.add(jib);
      WORLD.animated.push({ t: 'spin', m: jib, sp: 0.05 });
      neonSign(scene, 'STUNT ZONE →', '#ffb020', cx, 4, z0 - 0.3 + 0.2, 10, 2, Math.PI);
      for (let k = 0; k < 6; k++) { const px = cx + rr(-20, 20), pz = cz + rr(10, 20); scene.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 6, 10).rotateZ(Math.PI / 2), mat(0x4a5a6a), px, 0.8, pz)); }
    } else if (type === 'gas') {
      scene.add(mesh(new THREE.BoxGeometry(50, 0.05, 50), mat(0x2e3034, { roughness: 0.9 }), cx, 0.18, cz, false, true));
      const can = mesh(new THREE.BoxGeometry(26, 1.2, 14), mat(0xeeeeee), cx, 6, cz + 6); scene.add(can);
      scene.add(mesh(new THREE.BoxGeometry(26.2, 0.6, 14.2), glowMat(0xff3030, 1.5), cx, 6.6, cz + 6, false, false));
      const under = mesh(new THREE.PlaneGeometry(24, 12).rotateX(Math.PI / 2), glowMat(0xeef4ff, 1.2), cx, 5.38, cz + 6, false, false); scene.add(under);
      for (const sx of [-8, 0, 8]) { scene.add(mesh(new THREE.BoxGeometry(1.2, 1.8, 0.8), mat(0xd02a2a), cx + sx, 1.05, cz + 6)); scene.add(mesh(new THREE.BoxGeometry(0.4, 5.4, 0.4), mat(0xdddddd), cx + sx, 2.8, cz + 3)); addCollider(cx + sx - .7, cx + sx + .7, cz + 5.5, cz + 6.5, 2); WORLD.props.push(null); }
      const shop = mesh(wallBox(22, 6, 12), [facadeMats.stucco[0], facadeMats.stucco[0], roofMat, roofMat, facadeMats.stucco[0], facadeMats.stucco[0]], cx, 3, cz - 14); scene.add(shop); addCollider(cx - 11, cx + 11, cz - 20, cz - 8, 6);
      neonSign(scene, 'GAS · 24/7', '#3aff7a', cx, 7.5, cz - 7.9, 14, 2.5);
      neonSign(scene, 'SABLE FUEL', '#ff3a3a', cx, 6.6, cz + 13.15, 12, 1.4);
      P.gas = { x: cx, z: cz };
    } else if (type === 'hospital') {
      const mt = new THREE.MeshStandardMaterial({ map: facades.stucco.map, emissiveMap: facades.stucco.emissive, emissive: 0xffffff, emissiveIntensity: 0, color: 0xf4f4f4 }); WORLD.nightMats.push(mt);
      scene.add(mesh(wallBox(44, 22, 30), [mt, mt, roofMat, roofMat, mt, mt], cx, 11, cz - 6)); addCollider(cx - 22, cx + 22, cz - 21, cz + 9, 22);
      neonSign(scene, '+ SABLE GENERAL', '#ff4040', cx, 18, cz + 9.2, 26, 4);
      scene.add(mesh(new THREE.BoxGeometry(12, 0.5, 6), mat(0xdddddd), cx, 4, cz + 12));
      P.hospital = { x: cx, z: z1 + 1.5 };
    }
  }

  // trees along some sidewalks
  for (let k = 0; k < 70; k++) {
    const b = pick(WORLD.blocks); if (b.type !== 'city') continue;
    const side = ri(0, 3), t = rr(10, 46);
    const p = [[b.x0 + t, b.z0 + 2.2], [b.x0 + t, b.z1 - 2.2], [b.x0 + 2.2, b.z0 + t], [b.x1 - 2.2, b.z0 + t]][side];
    if (!pointBlocked(p[0], p[1], 1)) treeSpots.push([p[0], p[1], rr(0.7, 1.0)]);
  }

  // ---- quay / docks ----
  const P2 = WORLD.POI;
  // sea wall edge strip
  scene.add(mesh(new THREE.BoxGeometry(472, 0.4, 0.6), mat(0xc8b030), 0, 0.2, 261.7, false, false));
  // containers
  const contCols = [0xb03a2a, 0x2a6ab0, 0x2a8a5a, 0xd08a2a, 0x6a3a8a, 0x8a8a8a];
  const contTex = makeTiles('#888', 'rgba(0,0,0,.45)', 16); contTex.repeat.set(1, 0.2);
  const containerAt = (x, z, rot, lvl) => {
    const m = mesh(new THREE.BoxGeometry(2.6, 2.7, 12), new THREE.MeshStandardMaterial({ color: pick(contCols), map: contTex, roughness: 0.7, metalness: 0.3 }), x, 1.35 + lvl * 2.7, z); m.rotation.y = rot; scene.add(m);
  };
  for (const [sx, n] of [[-75, 6], [40, 7], [110, 5]]) {
    for (let k = 0; k < n; k++) { const x = sx + k * 3; const lv = ri(1, 3); for (let l = 0; l < lv; l++) containerAt(x, 248, 0, l); }
    addCollider(sx - 1.3, sx + (n - 1) * 3 + 1.3, 242, 254, 8);
  }
  // gantry cranes
  for (const gx of [-40, 80]) {
    const cm2 = mat(0x2a8ad0, { metalness: 0.4, roughness: 0.5 });
    for (const [lx, lz] of [[-6, 230], [6, 230], [-6, 258], [6, 258]]) { scene.add(mesh(new THREE.BoxGeometry(1.2, 30, 1.2), cm2, gx + lx, 15, lz)); addCollider(gx + lx - .7, gx + lx + .7, lz - .7, lz + .7, 30); }
    scene.add(mesh(new THREE.BoxGeometry(14, 2, 2), cm2, gx, 30, 230)); scene.add(mesh(new THREE.BoxGeometry(14, 2, 2), cm2, gx, 30, 258));
    scene.add(mesh(new THREE.BoxGeometry(3, 2.2, 60), cm2, gx, 31.5, 262));
    const rl = mesh(new THREE.SphereGeometry(0.4, 6, 4), glowMat(0xff2020, 3), gx, 33, 290, false, false); scene.add(rl); WORLD.animated.push({ t: 'blink', m: rl, ph: gx });
  }
  // Lotus garage
  const gmat = mat(0x5a4a44); scene.add(mesh(new THREE.BoxGeometry(26, 9, 16), gmat, -120, 4.5, 252)); addCollider(-133, -107, 244, 260, 9);
  scene.add(mesh(new THREE.BoxGeometry(10, 6, 0.3), mat(0x9a9a9a, { metalness: 0.6, roughness: 0.4 }), -120, 3, 243.9));
  neonSign(scene, "LOTUS NOODLES & AUTO", '#ff3ab0', -120, 7.6, 243.7, 18, 2.2, Math.PI);
  neonSign(scene, '蓮', '#ff5ad0', -110.5, 6, 243.7, 3, 3, Math.PI, 'serif');
  P2.garage = { x: -120, z: 240 };
  // ferry terminal
  scene.add(mesh(new THREE.BoxGeometry(22, 7, 12), mat(0xd8d2c0), -195, 3.5, 254)); addCollider(-206, -184, 248, 260, 7);
  neonSign(scene, 'FERRY · PORT SABLE', '#3ad0ff', -195, 5.8, 247.8, 16, 2, Math.PI);
  const ferry = new THREE.Group(); ferry.position.set(-196, WATER_Y, 285);
  ferry.add(mesh(new THREE.BoxGeometry(14, 4, 40), mat(0xeeeeee), 0, 1, 0)); ferry.add(mesh(new THREE.BoxGeometry(14.2, 1, 40.2), mat(0x1a4a8a), 0, -0.6, 0));
  ferry.add(mesh(new THREE.BoxGeometry(10, 4, 18), mat(0xf4f4f4), 0, 5, 4)); ferry.add(mesh(new THREE.CylinderGeometry(1.2, 1.2, 4, 10), mat(0xd03030), 0, 9, 6));
  scene.add(ferry); WORLD.animated.push({ t: 'bob', m: ferry, ph: 0 });
  // pier
  const wood = makeTiles('#6a5038', 'rgba(20,10,0,.5)', 8); wood.repeat.set(2, 14);
  scene.add(mesh(new THREE.BoxGeometry(18, 1, 110), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.9 }), 0, -0.5, 317, false, true));
  for (let z = 268; z < 372; z += 10) for (const sx of [-8, 8]) scene.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 8), mat(0x3a2a1a), sx, -3, z));
  for (const sx of [-8.8, 8.8]) { scene.add(mesh(new THREE.BoxGeometry(0.3, 1.1, 88), mat(0xcccccc, { metalness: 0.6 }), sx, 0.55, 306)); addCollider(sx - 0.4, sx + 0.4, 262, 350, 1.2); }
  for (let z = 270; z < 372; z += 14) for (const sx of [-8.4, 8.4]) lampSpots.push([sx, z, sx < 0 ? -Math.PI / 2 : Math.PI / 2, true]);
  addRamp(scene, 0, 362, 0, 10, 18, 3.6, 0xe0a020);
  neonSign(scene, 'OLD PIER · NO DIVING', '#ff5050', 0, 4.5, 268, 12, 1.6, Math.PI);
  P2.pierRamp = { x: 0, z: 356 }; P2.pierBase = { x: 0, z: 268 };
  // marina + yacht
  for (let k = 0; k < 3; k++) scene.add(mesh(new THREE.BoxGeometry(3, 0.6, 30), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.9 }), 160 + k * 22, -0.6, 278));
  const yacht = new THREE.Group(); yacht.position.set(195, WATER_Y, 292);
  const hullS = new THREE.Shape(); hullS.moveTo(-14, 0); hullS.lineTo(12, 0); hullS.quadraticCurveTo(16, 1, 18, 4); hullS.lineTo(-14, 4); hullS.lineTo(-14, 0);
  const hull = new THREE.ExtrudeGeometry(hullS, { depth: 8, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4 }); hull.translate(0, -1.2, -4);
  yacht.add(mesh(hull, mat(0xf8f8f8, { roughness: 0.3 })));
  yacht.add(mesh(new THREE.BoxGeometry(16, 3, 6.4), mat(0xf0f0f0), -1, 4.2, 0)); yacht.add(mesh(new THREE.BoxGeometry(16.2, 1.2, 6.6), mat(0x101820, { metalness: .8, roughness: .1 }), -1, 4.4, 0));
  yacht.add(mesh(new THREE.BoxGeometry(8, 2.4, 5), mat(0xf0f0f0), -2, 6.8, 0));
  yacht.rotation.y = -Math.PI / 2; scene.add(yacht); WORLD.animated.push({ t: 'bob', m: yacht, ph: 2 }); WORLD.yacht = yacht;
  const yn = neonSign(scene, 'LADY LUCK', '#ffd23a', 199.3, 1.5, 292, 8, 1.4, Math.PI / 2);
  P2.marina = { x: 192, z: 252 };
  // lighthouse
  const lh = new THREE.Group(); lh.position.set(224, 0, 250);
  for (let k = 0; k < 6; k++) lh.add(mesh(new THREE.CylinderGeometry(2.6 - k * 0.15, 2.75 - k * 0.15, 4, 16), mat(k % 2 ? 0xd02a2a : 0xf4f4f4), 0, 2 + k * 4, 0));
  lh.add(mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 12), new THREE.MeshStandardMaterial({ color: 0xffffcc, emissive: 0xffeeaa, emissiveIntensity: 2 }), 0, 25.5, 0));
  lh.add(mesh(new THREE.ConeGeometry(2.8, 3, 12), mat(0x222222), 0, 28.5, 0));
  scene.add(lh); addCollider(221, 227, 247, 253, 30);
  const beamG = new THREE.ConeGeometry(14, 140, 24, 1, true); beamG.translate(0, -70, 0); beamG.rotateX(-Math.PI / 2);
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(beamG, beamM); beam.position.set(224, 25.5, 250); scene.add(beam); WORLD.animated.push({ t: 'spin', m: beam, sp: 0.6 }); WORLD.beamMat = beamM;
  // distant islands / hills
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2 + rr(-0.1, 0.1), d = rr(820, 1000);
    const hill = mesh(new THREE.ConeGeometry(rr(220, 420), rr(50, 120), 11), mat(0x1e2a30, { roughness: 1, flatShading: true }), Math.sin(a) * d, -2, Math.cos(a) * d, false, false); scene.add(hill);
  }
  // land edge colliders (invisible low walls only where the quay has a railing? no - open sea, you can drive into it)

  // ---- instanced props ----
  const poleGeo = mergeGeos([boxAt(0.22, 6.6, 0.22, 0, 3.3, 0), boxAt(0.14, 0.14, 1.8, 0, 6.5, 0.85)]);
  const headGeo = boxAt(0.45, 0.16, 0.9, 0, 6.38, 1.6);
  const lampPole = new THREE.InstancedMesh(poleGeo, mat(0x2c3036, { metalness: 0.6, roughness: 0.5 }), lampSpots.length);
  const lampHead = new THREE.InstancedMesh(headGeo, glowMat(0xffd8a0, 3), lampSpots.length);
  lampPole.castShadow = true;
  lampSpots.forEach((s, k) => { const p = { kind: 'lamp', x: s[0], z: s[1], rot: s[2], meshes: [lampPole, lampHead], idx: k, up: true, r: 0.5 }; setPropMatrix(p, 0, 0, 0); WORLD.props.push(p); });
  scene.add(lampPole, lampHead);
  const hyGeo = mergeGeos([boxAt(0.4, 0.8, 0.4, 0, 0.4, 0), boxAt(0.6, 0.15, 0.2, 0, 0.55, 0), boxAt(0.5, 0.12, 0.5, 0, 0.85, 0)]);
  const hydrants = new THREE.InstancedMesh(hyGeo, mat(0xd02020, { roughness: 0.5 }), hydrantSpots.length);
  hydrantSpots.forEach((s, k) => { const p = { kind: 'hydrant', x: s[0], z: s[1], rot: 0, meshes: [hydrants], idx: k, up: true, r: 0.5 }; setPropMatrix(p, 0, 0, 0); WORLD.props.push(p); });
  scene.add(hydrants);
  const benchGeo = mergeGeos([boxAt(2, 0.12, 0.6, 0, 0.5, 0), boxAt(2, 0.6, 0.1, 0, 0.8, -0.3), boxAt(0.1, 0.5, 0.5, -0.9, 0.25, 0), boxAt(0.1, 0.5, 0.5, 0.9, 0.25, 0)]);
  const benches = new THREE.InstancedMesh(benchGeo, mat(0x7a5030), benchSpots.length);
  benchSpots.forEach((s, k) => { const p = { kind: 'bench', x: s[0], z: s[1], rot: s[2], meshes: [benches], idx: k, up: true, r: 1.0 }; setPropMatrix(p, 0, 0, 0); WORLD.props.push(p); });
  scene.add(benches);
  // trees (static)
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 6).translate(0, 1.5, 0), mat(0x4a3424), treeSpots.length);
  const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.2, 0).translate(0, 4.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), treeSpots.length);
  treeSpots.forEach((s, k) => {
    o3.position.set(s[0], 0.15, s[1]); o3.rotation.set(0, rr(0, 6), 0); o3.scale.setScalar(s[2]); o3.updateMatrix();
    trunk.setMatrixAt(k, o3.matrix); leaves.setMatrixAt(k, o3.matrix); leaves.setColorAt(k, new THREE.Color().setHSL(rr(0.22, 0.33), rr(0.4, 0.6), rr(0.22, 0.34)));
    addCollider(s[0] - 0.35, s[0] + 0.35, s[1] - 0.35, s[1] + 0.35, 6, 'tree');
  });
  trunk.castShadow = leaves.castShadow = true; scene.add(trunk, leaves);
  WORLD.props = WORLD.props.filter(Boolean);
  // prop hash
  WORLD.propHash = new Map();
  for (const p of WORLD.props) { const k = Math.floor(p.x / 16) * 4096 + Math.floor(p.z / 16); let l = WORLD.propHash.get(k); if (!l) WORLD.propHash.set(k, l = []); l.push(p); }

  // ---- parking spots along curbs ----
  for (let n = 0; n < 46; n++) {
    const horiz = srand() < 0.5, j = ri(0, 6), i = ri(0, 5);
    const along = R(i) + rr(14, 58), side = srand() < 0.5 ? -1 : 1;
    if (horiz) WORLD.parkSpots.push({ x: along, z: R(j) + side * 6.3, h: side < 0 ? -Math.PI / 2 : Math.PI / 2 });
    else WORLD.parkSpots.push({ x: R(j) + side * 6.3, z: along, h: side < 0 ? 0 : Math.PI });
  }
  // quay parking (start area)
  WORLD.parkSpots.push({ x: -172, z: 236, h: Math.PI / 2, type: 'sports', fixed: true });
  WORLD.parkSpots.push({ x: -160, z: 236, h: Math.PI / 2, type: 'compact', fixed: true });
  WORLD.parkSpots.push({ x: 16, z: 250, h: Math.PI, type: 'muscle', fixed: true, id: 'haleCar' });
  WORLD.parkSpots = WORLD.parkSpots.filter(s => !(Math.abs(s.x - P.casinoCar.x) < 10 && Math.abs(s.z - P.casinoCar.z) < 6));
  P.start = { x: -188, z: 238, h: Math.PI };

  buildMinimap();
}

const _po = new THREE.Object3D();
function setPropMatrix(p, y, tilt, spin) {
  _po.position.set(p.x, y + 0.15, p.z); _po.rotation.set(0, p.rot, 0); _po.rotateX(tilt); _po.rotateZ(spin); _po.scale.setScalar(1); _po.updateMatrix();
  for (const m of p.meshes) { m.setMatrixAt(p.idx, _po.matrix); m.instanceMatrix.needsUpdate = true; }
}
function propsNear(x, z, out) {
  out.length = 0;
  for (let gx = Math.floor((x - 4) / 16); gx <= Math.floor((x + 4) / 16); gx++) for (let gz = Math.floor((z - 4) / 16); gz <= Math.floor((z + 4) / 16); gz++) {
    const l = WORLD.propHash.get(gx * 4096 + gz); if (l) for (const p of l) out.push(p);
  }
  return out;
}

// ---------- minimap base ----------
const MM = { ox: 300, oz: 300, w: 600, h: 760 };
function buildMinimap() {
  const cv = mkCanvas(MM.w, MM.h), c = cv.getContext('2d');
  c.fillStyle = '#1a4560'; c.fillRect(0, 0, MM.w, MM.h);
  c.fillStyle = '#8b9099';
  for (const L of LAND) c.fillRect(L.x0 + MM.ox, L.z0 + MM.oz, L.x1 - L.x0, L.z1 - L.z0);
  for (const b of WORLD.blocks) {
    c.fillStyle = b.type.startsWith('park') ? '#3d6b34' : b.type === 'construction' ? '#7a6448' : '#3a3e46';
    c.fillRect(b.x0 + MM.ox, b.z0 + MM.oz, b.x1 - b.x0, b.z1 - b.z0);
  }
  c.fillStyle = '#555a64';
  for (const col of WORLD.colliders) if (col.tag === 'b' && col.h > 3) c.fillRect(col.x0 + MM.ox, col.z0 + MM.oz, col.x1 - col.x0, col.z1 - col.z0);
  c.fillStyle = '#6e6a62'; c.fillRect(-236 + MM.ox, 224 + MM.oz, 472, 38);
  WORLD.minimapCanvas = cv;
}
