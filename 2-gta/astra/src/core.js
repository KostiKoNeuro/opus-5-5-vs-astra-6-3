import * as T from 'three';
export { T };
export const { sin, cos, atan2, abs, max, min, sqrt, floor, round, PI, pow, hypot, sign } = Math,
  TAU = PI * 2;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt)),
  wrap = (a) => atan2(sin(a), cos(a)),
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
let seed = 51544;
export function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
export const pick = (a) => a[floor(rand() * a.length)],
  range = (a, b) => mix(a, b, rand());
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(60, 1, 0.08, 940);
export let renderer;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export function group(parent = scene) {
  let g = new T.Group();
  parent.add(g);
  return g;
}
export const $ = (id) => document.getElementById(id);
export function canvas(w, h) {
  let a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  return a.getContext('2d');
}
export const sun = V(0.248, 0.219, -1).normalize();
const atlas = canvas(4096, 4096),
  atlasTex = new T.CanvasTexture(atlas.canvas);
atlasTex.anisotropy = 4;
let row = 0,
  col = 0,
  rh = 0;
const labels = {};
export function decal(key, w, h, draw) {
  if (labels[key]) return labels[key];
  if (col + w + 8 > 4096) {
    row += rh;
    col = rh = 0;
  }
  if (row + h + 8 > 4096) {
    console.warn('full', key);
    return [0, 0, 0, 0];
  }
  let x = col + 4,
    y = row + 4;
  col += w + 8;
  rh = max(rh, h + 8);
  atlas.save();
  atlas.translate(x, y);
  atlas.beginPath();
  atlas.rect(0, 0, w, h);
  atlas.clip();
  draw(atlas, w, h);
  atlas.restore();
  atlasTex.needsUpdate = true;
  return (labels[key] = [
    (x + 1) / 4096,
    1 - (y + h - 1) / 4096,
    (x + w - 1) / 4096,
    1 - (y + 1) / 4096,
  ]);
}
export function label(
  str,
  fg = '#fff',
  bg = '',
  font = 'bold 84px Cond',
  w = 320,
  h = 96,
  stroke = '',
) {
  return decal(str + fg + bg + font, w, h, (c, w, h) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    c.font = font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = fg;
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 6;
      c.strokeText(str, w / 2, h * 0.51, w * 0.97);
    }
    c.fillText(str, w / 2, h * 0.51, w * 0.97);
  });
}
const cache = {};
export function rgb(c) {
  if (Array.isArray(c)) return c;
  return cache[c] || (cache[c] = [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);
}
export function tint(c, k) {
  let a = rgb(c);
  return [a[0] * k, a[1] * k, a[2] * k];
}
const zero = [0, 0, 0, 0];
export class Geo {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.uv = [];
    this.idx = [];
    this.o = [0, 0, 0];
    this.a = 0;
    this.s = 0;
    this.b = 1;
  }
  at(x = 0, y = 0, z = 0, a = 0) {
    this.o = [x, y, z];
    this.a = a;
    this.b = cos(a);
    this.s = sin(a);
    return this;
  }
  world(x, y, z) {
    return [this.o[0] + x * this.b - z * this.s, this.o[1] + y, this.o[2] + x * this.s + z * this.b];
  }
  face(ps, color, kind = 0, uv = zero, flip = false) {
    const p = ps[0],
      q = ps[1],
      r = ps[2],
      i = this.p.length / 3;
    let ax = q[0] - p[0],
      ay = q[1] - p[1],
      az = q[2] - p[2],
      bx = r[0] - p[0],
      by = r[1] - p[1],
      bz = r[2] - p[2];
    let x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx,
      s = (flip ? -1 : 1) / (sqrt(x * x + y * y + z * z) || 1),
      nx = (x * this.b - z * this.s) * s,
      nz = (x * this.s + z * this.b) * s;
    let c = rgb(color);
    for (let k = 0; k < ps.length; k++) {
      let v = ps[k];
      this.p.push(
        this.o[0] + v[0] * this.b - v[2] * this.s,
        this.o[1] + v[1],
        this.o[2] + v[0] * this.s + v[2] * this.b,
      );
      this.n.push(nx, y * s, nz);
      this.c.push(c[0], c[1], c[2], kind);
      this.uv.push(uv[k === 1 || k === 2 ? 2 : 0], uv[k >= 2 ? 3 : 1]);
    }
    if (flip) {
      this.idx.push(i, i + 2, i + 1);
      if (ps.length === 4) this.idx.push(i, i + 3, i + 2);
    } else {
      this.idx.push(i, i + 1, i + 2);
      if (ps.length === 4) this.idx.push(i, i + 2, i + 3);
    }
    return this;
  }
  box(x, y, z, w, h, d, c, k = 0, open = false) {
    let l = x - w / 2,
      r = x + w / 2,
      p = y - h / 2,
      t = y + h / 2,
      b = z + d / 2,
      f = z - d / 2;
    let A = [l, p, b],
      B = [r, p, b],
      C = [r, t, b],
      D = [l, t, b],
      E = [l, p, f],
      F = [r, p, f],
      G = [r, t, f],
      H = [l, t, f];
    this.face([A, B, C, D], c, k);
    this.face([F, E, H, G], c, k);
    this.face([B, F, G, C], c, k);
    this.face([E, A, D, H], c, k);
    this.face([D, C, G, H], c, k);
    if (!open) this.face([E, F, B, A], c, k);
    return this;
  }
  flat(x, y, z, w, d, c, k = 0, uv) {
    return this.face(
      [
        [x - w / 2, y, z + d / 2],
        [x + w / 2, y, z + d / 2],
        [x + w / 2, y, z - d / 2],
        [x - w / 2, y, z - d / 2],
      ],
      c,
      k,
      uv,
    );
  }
  panel(x, y, z, w, h, c, k = 0, uv) {
    return this.face(
      [
        [x - w / 2, y - h / 2, z],
        [x + w / 2, y - h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x - w / 2, y + h / 2, z],
      ],
      c,
      k,
      uv,
    );
  }
  text(x, y, z, w, h, uv, k = 9) {
    return this.panel(x, y, z, w, h, 0xffffff, k, uv);
  }
  beam(a, b, r, c, k = 0, n = 7, r2 = r, caps = true) {
    let v = V(...b)
        .sub(V(...a))
        .normalize(),
      u = V(0, 0, 1);
    if (abs(v.z) > 0.92) u.set(1, 0, 0);
    u.cross(v).normalize();
    let j = v.clone().cross(u),
      aa,
      bb;
    for (let l = 0; l <= n; l++) {
      let t = (TAU * l) / n,
        X = u.x * cos(t) + j.x * sin(t),
        Y = u.y * cos(t) + j.y * sin(t),
        Z = u.z * cos(t) + j.z * sin(t);
      let A = [a[0] + X * r, a[1] + Y * r, a[2] + Z * r],
        B = [b[0] + X * r2, b[1] + Y * r2, b[2] + Z * r2];
      if (l) {
        this.face([aa, A, B, bb], c, k);
        if (caps) {
          this.face([aa, a, A], c, k);
          this.face([bb, B, b], c, k);
        }
      }
      aa = A;
      bb = B;
    }
    return this;
  }
  cyl(x, y, z, r, h, c, k = 0, n = 8, r2 = r, caps = true) {
    return this.beam([x, y - h / 2, z], [x, y + h / 2, z], r, c, k, n, r2, caps);
  }
  // Cross sections run from bottom to top. Each ring is clockwise as seen from below.
  loft(rings, c, k = 0, n = 8, shift = 0.5) {
    let last;
    rings.forEach(([y, rx, rz, x = 0, z = 0, clr = c], i) => {
      let ring = [];
      for (let j = 0; j < n; j++) {
        let a = ((j + shift) * TAU) / n;
        ring.push([x + rx * sin(a), y, z + rz * cos(a)]);
      }
      for (let j = 0; j < n; j++) {
        let m = (j + 1) % n;
        if (i) this.face([last[j], last[m], ring[m], ring[j]], clr, k);
        if (!i) this.face([ring[m], ring[j], [x, y, z]], clr, k);
        if (i === rings.length - 1) this.face([ring[j], ring[m], [x, y, z]], clr, k);
      }
      last = ring;
    });
    return this;
  }
  ball(x, y, z, w, h, d, c, k = 0, n = 8) {
    return this.loft(
      [
        [-0.98, 0.25],
        [-0.46, 0.88],
        [0.24, 1],
        [0.81, 0.64],
        [1, 0.18],
      ].map(([p, r]) => [y + h * p, w * r, d * r, x, z]),
      c,
      k,
      n,
    );
  }
  mesh(parent = scene, mat = material) {
    let g = new T.BufferGeometry();
    for (let [name, arr, n] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['paint', this.c, 4],
      ['uv', this.uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(arr, n));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    let m = new T.Mesh(g, mat);
    if (parent) parent.add(m);
    return m;
  }
}
function grain() {
  let n = 512,
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    let r = Math.random(),
      k = clamp(
        128 + 100 * (r - 0.5) + 35 * (Math.random() - 0.5) - (Math.random() < 0.014 ? 95 : 0),
        0,
        255,
      );
    data.set([k, k, k, 255], 4 * i);
  }
  let t = new T.DataTexture(data, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipMapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
const depthCam = new T.OrthographicCamera(-57, 57, 57, -57, 1, 290);
const shadowRT = new T.WebGLRenderTarget(2048, 2048);
shadowRT.depthTexture = new T.DepthTexture(2048, 2048, T.UnsignedIntType);
const depthMat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
export const U = {
  uSun: { value: sun },
  uTime: { value: 0 },
  uNight: { value: 0 },
  uAtlas: { value: atlasTex },
  uNoise: { value: grain() },
  uShadow: { value: shadowRT.depthTexture },
  uProj: { value: new T.Matrix4() },
  uFlash: { value: 0 },
  uSiren: { value: new T.Vector3() },
  uHead: { value: new T.Vector3(900, 900, 0) },
};
const common = `
 uniform vec3 uSun,uSiren,uHead;
 uniform float uTime,uNight,uFlash;
 float hash(vec2 uv){vec3 p=fract(uv.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec2 q){
  vec2 p=floor(q),f=fract(q);f=f*f*(3.-2.*f);
  return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
 }
 vec3 haze(vec3 d){
  float f=pow(max(0.,dot(d,uSun)),6.);
  return mix(mix(vec3(.98,.584,.575),vec3(1.09,.803,.534),f),mix(vec3(.335,.161,.404),vec3(.82,.231,.394),f),uNight);
 }
 vec3 sky(vec3 d){
  float y=max(0.,d.y),sd=max(0.,dot(d,uSun)),a=length(d-uSun);
  vec3 low=haze(d);
  vec3 hi=mix(vec3(.225,.442,.828),vec3(.027,.022,.14),uNight);
  vec3 mid=mix(vec3(.817,.513,.779),vec3(.12,.106,.397),uNight);
  vec3 c=mix(low,mid,smoothstep(.01,.36,y));c=mix(c,hi,smoothstep(.19,.495,y));
  c+=vec3(.22,.083,.007)*pow(sd,11.)*(1.-.73*uNight);
  float glow=exp(-a*8.)*(1.-.63*uNight);
  c+=vec3(.5,.27,.06)*glow+vec3(.36,.39,.2)*exp(-a*18.)*(1.-uNight);
  float sunMask=1.-smoothstep(.091,.093,a);
  if(d.y<uSun.y+.014 && mod((d.y-uSun.y)*72.,1.)<clamp((uSun.y+.02-d.y)*3.6,0.,.45))sunMask*=.15;
  c=mix(c,mix(vec3(1.32,1.26,.84),vec3(1.25,.398,.334),uNight),sunMask);
  if(y>.025){
   vec2 p=d.xz/(y+.045)*vec2(2.6,5.)+vec2(uTime*.009,0.);
   float q=noise(p)*.64+noise(p*2.7)*.24+noise(p*6.7)*.12;
   float cloud=smoothstep(.518,.7,q)*smoothstep(.025,.23,y)*(1.-smoothstep(.56,.98,y));
   c=mix(c,mix(vec3(1.,.678,.626),vec3(.38,.17,.448),uNight)+.18*glow,cloud*.8);
   c+=uNight*step(.994,hash(floor(d.xy*480.)))*smoothstep(.2,.48,y)*.53;
  }
  return c;
 }
`;
const material = new T.ShaderMaterial({
  uniforms: U,
  side: T.DoubleSide,
  vertexShader: `
 attribute vec4 paint;varying vec4 vC;varying vec3 vN,vW;varying vec2 vU;
 void main(){vC=paint;vU=uv;vW=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}
 `,
  fragmentShader:
    common +
    `
 varying vec4 vC;varying vec3 vN,vW;varying vec2 vU;
 uniform mat4 uProj;
 uniform sampler2D uShadow,uAtlas,uNoise;
 float shadow(vec3 n){
  vec3 p=(uProj*vec4(vW+n*.038,1.)).xyz*.5+.5;
  float m=max(abs(p.x-.5),abs(p.y-.5));if(m>=.499)return 1.;
  float s=0.;
  float bias=.00036+.0004*(1.-abs(dot(n,uSun)));
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(p.z-bias,textureLod(uShadow,p.xy+vec2(float(i),float(j))*.00046,0.).x);
  return mix(s/9.,1.,smoothstep(.415,.499,m));
 }
 void main(){
  vec3 n=normalize(vN),d=vW-cameraPosition;float l=length(d);d/=l;
  vec3 c=vC.rgb;int k=int(vC.a+.5);
  float N=uNight;
  if(k==9||k==10||k==13){
   vec4 tex=texture2D(uAtlas,vU);if(tex.a<.48)discard;c*=tex.rgb;
  }
  float diffuse=max(dot(n,uSun),0.);
  float sh=shadow(n);
  float lit=sh*smoothstep(-.03,.16,diffuse);
  vec3 day=mix(vec3(.488,.489,.689),vec3(.686,.659,.823),.39+.61*n.y);
  day+=vec3(.637,.437,.238)*sh*(.52*diffuse+.48*smoothstep(0.,.2,diffuse));
  vec3 night=vec3(.265,.268,.535)+vec3(.105,.119,.12)*n.y+vec3(.33,.075,.118)*diffuse*sh;
  vec3 light=mix(day,night,N);
  vec3 r=reflect(d,n);
  float fres=pow(1.-abs(dot(n,d)),3.);
  vec3 env=mix(mix(vec3(.173,.100,.206),vec3(.975,.57,.388),smoothstep(-.25,.09,r.y)),mix(vec3(.288,.515,.927),vec3(.05,.038,.225),N),smoothstep(.08,.93,r.y));
  env*=1.-N*.46;
  float spec=pow(max(0.,dot(r,uSun)),48.)*sh;
  if(k==4||k==8){
   float g=texture2D(uNoise,vW.xz*.19).x-.5;
   c+=g*.157+(noise(vW.xz*.7)-.5)*.038;
   if(k==4){
    vec2 pos=mod(vW.xz+36.,72.)-36.;
    float dst=min(abs(pos.x),abs(pos.y));
    c-=.038*smoothstep(4.8,6.,dst);
    c+=.028*sin(dst*3.15);
    float shine=pow(max(0.,dot(r,uSun)),10.)*sh;
    c+=vec3(.32,.175,.111)*shine*(.85+g)*(1.-N*.75);
   }
  }
  if((k==8||k==4)&&N>.01){
   vec2 city=abs(mod(vW.xz+36.,72.)-36.);
   float across=min(city.x,city.y),along=max(city.x,city.y);
   float signGlow=smoothstep(2.2,9.8,across)*(1.-smoothstep(10.,14.,across))*smoothstep(4.,15.,along);
   float wet=noise(vW.xz*vec2(12.,2.8))+noise(vW.xz*vec2(3.,7.));
   float f=.5+.5*cos(floor((vW.z+vW.x)/7.7)*1.68);
   c+=N*signGlow*mix(vec3(.052,.46,.5),vec3(.78,.083,.21),f)*(.24+.36*wet)*(.7+sin(along*1.5)*.16);
  }
  if(k==7){light+=vec3(.24,.16,.045)*sh*max(dot(d,uSun),0.);}
  vec3 col=c*light;
  if(k==5||k==6||k==1){
   if(k==5){
    col=c*(light+vec3(.139,.093,.056)+N*vec3(.126,.09,.08));
    col+=vec3(.19,.12,.075)*smoothstep(.132,.163,r.y)*(1.-smoothstep(.174,.36,r.y));
    col+=vec3(.093,.052,.098)*smoothstep(-.1,.04,r.y);
    col+=env*(.11+.39*fres)*smoothstep(-.1,.38,r.y)+spec*vec3(.99,.74,.45);
    col+=vec3(.34,.21,.18)*smoothstep(.78,1.,dot(r,uSun))*sh;
   }else{
    float t=smoothstep(-.24,.56,r.y);
    col=mix(c*light,env,clamp(t*.50+fres*.26,0.,.87))+.32*spec;
    if(k==6){
     float skyline=.05+hash(floor(r.xz*13.))*.37;
     col+=mix(vec3(.36,.26,.26),vec3(.13,.09,.256),N)*smoothstep(skyline,skyline+.014,r.y);
     col+=vec3(.18,.14,.12)*smoothstep(.861,.977,dot(r,normalize(vec3(.238,.26,-.74))));
     col+=N*vec3(.14,.064,.145)*step(.955,sin((r.x+r.z)*57.));
    }
    if(k==1){
     vec2 id=floor(vec2((vW.x+vW.z)/2.7,(vW.y-.3)/3.2));
     float f=hash(id);col*=.72+f*.31;
     col+=vec3(.88,.558,.239)*N*step(.678,f);
    }else{col+=vec3(.02,.05,.089);col*=.78;col+=.07*step(.84,dot(r,normalize(vec3(.1,.42,-.8)))) ;}
   }
  }
  if(k==2||k==10)col=c*(1.08+N*.38);
  if(k==3||k==9)col=c*mix(light,vec3(1.21),.47+.53*N);
  if(k==11)col=c;
  if(k==12){
   float grid=mod(vW.y-.3,3.2),h=mod(vW.x+vW.z,2.7);
   if(grid>.85&&h>.16){
    float f=hash(floor(vec2((vW.x+vW.z)/2.7,(vW.y-.3)/3.2)));
    col=mix(vec3(.095,.149,.247),env,.19+.56*smoothstep(-.38,.58,r.y))*(.8+f*.29);
    col+=mix(vec3(.51,.73,.96),vec3(1.,.57,.3),hash(floor(vW.xx)))*N*step(.74,f);
   }
  }
  if(k==14){
    vec2 p=vW.xz;float w=noise(p*vec2(1.,5.)+uTime*.54)*.66+noise(p*vec2(.3,2.)-uTime*.3)*.34;
    col=mix(mix(vec3(.08,.625,.73),vec3(.029,.076,.259),N),env,.18+fres*.4)+.15*(w-.5);
    col+=vec3(1.,.64,.325)*pow(max(dot(r,uSun),0.),15.)*smoothstep(.47,.76,w)*(1.-N*.52);
  }
  if(l<65.){
   vec2 hd=vW.xz-uHead.xy;
   float forward=dot(hd,vec2(sin(uHead.z),-cos(uHead.z)));
   float wheel=abs(dot(hd,vec2(cos(uHead.z),sin(uHead.z))));
   float head=smoothstep(.9,3.8,forward)*(1.-smoothstep(4.,27.,forward))*(1.-smoothstep(forward*.22+.5,forward*.41+1.,wheel));
   col+=vec3(1.,.894,.7)*(.056+.348*N)*head*(1.-smoothstep(1.,3.5,vW.y));
   col+=mix(vec3(.03,.24,1.),vec3(1.,.02,.13),step(.5,fract(uTime*3.2)))*uSiren.z*max(0.,1.-distance(vW.xz,uSiren.xy)/9.)*.54;
   if(N>.001&&vW.y<8.&&k!=14){
    vec2 g=abs(mod(vW.xz+vec2(36.),72.)-36.);
    float s=length(vec2(min(g.x,g.y)-7.2,mod(max(g.x,g.y)+1.,18.)-9.));
    col+=N*vec3(.243,.141,.068)*max(0.,1.-s*.13);
   }
  }
  float fog=1.-exp(-max(0.,l-13.)*mix(.0059,.005,N));
  vec3 mist=haze(d);mist=mix(mist,mix(vec3(.54,.45,.76),vec3(.17,.126,.405),N),.48*smoothstep(0.,.52,d.y)+.23);
  col=mix(col,mist,min(.986,fog));col+=vec3(.28,.134,.05)*pow(max(0.,dot(d,uSun)),14.)*min(1.,l/60.)*(1.-N*.79);
  col+=uFlash*vec3(.89,.63,.54);
  gl_FragColor=vec4(col,1.);
 }`,
});
let skyMesh;
export const noShadow = [];
export function initRenderer() {
  renderer = new T.WebGLRenderer({
    canvas: $('game'),
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  skyMesh = new T.Mesh(
    new T.SphereGeometry(680, 32, 20),
    new T.ShaderMaterial({
      uniforms: U,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        common + `varying vec3 ray;void main(){gl_FragColor=vec4(sky(normalize(ray))+uFlash,1.);}`,
    }),
  );
  scene.add(skyMesh);
  skyMesh.renderOrder = -1;
  noShadow.push(skyMesh);
  resize();
  window.addEventListener('resize', resize);
}
export function resize() {
  renderer.setPixelRatio(min(devicePixelRatio, 1.6, Math.sqrt(2250000 / (innerWidth * innerHeight))));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
export function render(x, z) {
  skyMesh.position.copy(camera.position);
  depthCam.position
    .copy(sun)
    .multiplyScalar(140)
    .add(V(x, 2, z));
  depthCam.lookAt(x, 2, z);
  depthCam.updateMatrixWorld();
  U.uProj.value.multiplyMatrices(depthCam.projectionMatrix, depthCam.matrixWorldInverse);
  for (let obj of noShadow) {
    obj.wasVisible = obj.visible;
    obj.visible = false;
  }
  scene.overrideMaterial = depthMat;
  renderer.setRenderTarget(shadowRT);
  renderer.render(scene, depthCam);
  for (let obj of noShadow) obj.visible = obj.wasVisible;
  scene.overrideMaterial = null;
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
}
const glowTex = canvas(128, 128),
  gradient = glowTex.createRadialGradient(64, 64, 0, 64, 64, 64);
for (let [t, a] of [
  [0, 1],
  [0.13, 0.57],
  [0.38, 0.19],
  [0.73, 0.05],
  [1, 0],
])
  gradient.addColorStop(t, 'rgba(255,255,255,' + a + ')');
glowTex.fillStyle = gradient;
glowTex.fillRect(0, 0, 128, 128);
const glMap = new T.CanvasTexture(glowTex.canvas);
export function glow(parent, x, y, z, r, color, alpha = 0.5, additive = true, h = r) {
  let o = new T.Sprite(
    new T.SpriteMaterial({
      map: glMap,
      color,
      depthWrite: false,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
      transparent: true,
      opacity: alpha,
    }),
  );
  parent.add(o);
  o.position.set(x, y, z);
  o.scale.set(r, h, 1);
  noShadow.push(o);
  return o;
}
const contact = canvas(128, 128);
for (let i = 0; i < 32; i++) {
  contact.fillStyle = 'rgba(12,6,24,.047)';
  contact.beginPath();
  contact.roundRect(i, i, 128 - 2 * i, 128 - 2 * i, 58 - i);
  contact.fill();
}
const contactMap = new T.CanvasTexture(contact.canvas),
  contactGeo = new T.PlaneGeometry(1, 1);
export function shade(parent, x, y, z, w, d, a = 1) {
  let m = new T.Mesh(
    contactGeo,
    new T.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false, opacity: a }),
  );
  m.rotation.x = -PI / 2;
  m.position.set(x, y, z);
  m.scale.set(w, d, 1);
  parent.add(m);
  noShadow.push(m);
  return m;
}
