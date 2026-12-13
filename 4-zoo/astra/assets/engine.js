'use strict';
const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), PI=Math.PI, TAU=PI*2;
const {sin,cos,pow,sqrt,abs,min,max,atan2}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v)), mix=(a,b,u)=>a+(b-a)*u;
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
let seed=3723;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rr=(a,b)=>mix(a,b,rand()), pick=a=>a[Math.floor(rand()*a.length)];
const by=id=>document.getElementById(id);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.055,155);
const renderer=new T.WebGLRenderer({canvas:by("zoo"),antialias:true,alpha:false,powerPreference:"high-performance"});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.background=new T.Color(0xb4edff);
scene.fog=new T.Fog(0x9fddf7,7.8,43);
const hemi=new T.HemisphereLight(0xfffcff,0xc6befa,1.9);
scene.add(hemi);
const sun=new T.DirectionalLight(0xffedcc,2.78);
scene.add(sun,sun.target);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-17,right:17,top:16,bottom:-16,near:1,far:72});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=-.00022;
sun.shadow.normalBias=.023;
sun.shadow.radius=3;
const fill=new T.DirectionalLight(0xbdefff,.63);scene.add(fill);
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
mat.shadowSide=T.DoubleSide;
mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=rim*vec3(0.23,0.29,0.33)*smoothstep(-0.45,0.9,normal.y);
    #include <opaque_fragment>
  `);
};
const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const matteGlass=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.14,depthWrite:false});
function at(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
function group(p,x,y,z){return at(p,new T.Group(),x,y,z)}
function joint(p,x,y,z){const a=group(p,x,y,z);a.userData.joint=true;return a}
function mesh(p,g,m,x,y,z){
 let o=at(p,new T.Mesh(g,m),x,y,z);
 o.castShadow=o.receiveShadow=m===mat;
 return o;
}
// Geometry is colored in linear light, then combined in the local space of each joint.
function paint(g,col){
 let pos=g.attributes.position, c=new Float32Array(pos.count*3), a=new T.Color(),b=new T.Color();
 if(typeof col==='function'){
   for(let i=0;i<pos.count;i++){let res=col(pos.getX(i),pos.getY(i),pos.getZ(i),i);a.set(res).toArray(c,i*3)}
 }else{
  let gradient=Array.isArray(col);
  a.set(gradient?col[0]:col);
  b.set(gradient?col[1]:col);
  if(!gradient)a.multiplyScalar(.78);
  g.computeBoundingBox();
  let bot=g.boundingBox.min.y,h=max(.0001,g.boundingBox.max.y-bot);
  const t=new T.Color();
  for(let i=0;i<pos.count;i++)t.copy(a).lerp(b,clamp((pos.getY(i)-bot)/h)).toArray(c,3*i);
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));
 return g;
}
let spheres={};
function orb(p,c,x,y,z,sx,sy=sx,sz=sx,n=16,m=mat){
 let g=spheres[n]||(spheres[n]=new T.SphereGeometry(1,n,max(6,Math.round(n*.7))));
 let o=mesh(p,paint(g.clone(),c),m,x,y,z);o.scale.set(sx,sy,sz);return o;
}
function cube(p,c,x,y,z,w,h,d,m=mat){return mesh(p,paint(new T.BoxGeometry(w,h,d),c),m,x,y,z)}
function rock(p,c,x,y,z,sx,sy=sx,sz=sx,detail=0,m=mat){
 let g=new T.DodecahedronGeometry(1,detail),v=g.attributes.position;
 for(let i=0;i<v.count;i++){let a=v.getX(i),b=v.getY(i),d=v.getZ(i),f=1+.13*sin(4*a+2*b+5*d);v.setXYZ(i,a*f,b*f,d*f)}
 g.computeVertexNormals();
 let o=mesh(p,paint(g,c),m,x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=rr(0,TAU);return o;
}
function cyl(p,c,x,y,z,top,base,h,n=16,m=mat){return mesh(p,paint(new T.CylinderGeometry(top,base,h,n),c),m,x,y,z)}
function bar(p,c,a,b,r,rt=r,n=10,m=mat){
 let u=V(...a),v=V(...b),dir=v.clone().sub(u),center=u.lerp(v,.5);
 let o=cyl(p,c,...center.toArray(),rt,r,dir.length(),n,m);
 o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o;
}
function hoop(p,c,x,y,z,R,r,m=mat,n=44){return mesh(p,paint(new T.TorusGeometry(R,r,8,n),c),m,x,y,z)}
function ring(p,c,x,y,z,R,r,m=mat,n=44){let o=hoop(p,c,x,y,z,R,r,m,n);o.rotation.x=PI/2;return o}
// A swept, tapering cross section. Used for everything from tails to giant leaves.
function grid(w,h,fn){
 const pts=[],ix=[];
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   pts.push(...fn(i/w,j/h,i,j));
   if(j<h&&i<w){let a=j*(w+1)+i,b=a+w+1;ix.push(a,a+1,b,b,a+1,b+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
function sweep(p,c,pts,radii,n=10,steps=14,m=mat,flat=1){
 const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)));
 const frames=curve.computeFrenetFrames(steps,false),centers=curve.getPoints(steps);
 const g=grid(n,steps,(u,t,i,j)=>{
   let k=t*(radii.length-1),l=Math.floor(k),r=mix(radii[l],radii[min(l+1,radii.length-1)],k-l);
   return centers[j].clone().addScaledVector(frames.normals[j],r*cos(u*TAU))
    .addScaledVector(frames.binormals[j],r*sin(u*TAU)*flat).toArray();
 });
 const norm=g.attributes.normal;
 for(let j=0;j<=steps;j++){
   let i=j*(n+1),v=V().fromBufferAttribute(norm,i).add(V().fromBufferAttribute(norm,i+n)).normalize();
   for(let l of [i,i+n])norm.setXYZ(l,...v.toArray())
 }
 return mesh(p,paint(g,c),m);
}
function roundBox(p,c,x,y,z,w,h,d,r,m=mat){
 let s=new T.Shape(),a=w/2,b=h/2;
 s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
 s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);
 s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
 return mesh(p,paint(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:5}),c),m,x,y,z-d/2);
}
function bake(root){
 const batches=new Map(),loose=[];
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert();
 function collect(obj){
   for(let o of obj.children){
    if(o.userData.joint){bake(o);continue}
    if(o.isMesh&&[mat,lit,matteGlass].includes(o.material)){
     let batch=batches.get(o.material);
     if(!batch)batches.set(o.material,batch=[]);
     batch.push(o);loose.push(o)
    }else if(o.children.length)collect(o);
   }
 }
 collect(root);
 const matrix=new T.Matrix4(),normal=new T.Matrix3(),v=V();
 for(let [material,list] of batches){
  let count=0,num=0;
  for(let o of list){let g=o.geometry;count+=g.attributes.position.count;num+=g.index?g.index.count:g.attributes.position.count}
  let pos=new Float32Array(count*3),norm=new Float32Array(count*3),color=new Float32Array(count*3),indices=count>65535?new Uint32Array(num):new Uint16Array(num);
  let off=0,k=0;
  for(let o of list){
   matrix.multiplyMatrices(inv,o.matrixWorld);normal.getNormalMatrix(matrix);
   let g=o.geometry,a=g.attributes;
   for(let i=0;i<a.position.count;i++){
    v.fromBufferAttribute(a.position,i).applyMatrix4(matrix).toArray(pos,(i+off)*3);
    v.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize().toArray(norm,(i+off)*3);
   }
   color.set(a.color.array,off*3);
   if(g.index){for(let i of g.index.array)indices[k++]=i+off}
   else for(let i=0;i<a.position.count;i++)indices[k++]=off+i;
   off+=a.position.count;
  }
  let g=new T.BufferGeometry();
  for(let [att,data] of [['position',pos],['normal',norm],['color',color]])g.setAttribute(att,new T.BufferAttribute(data,3));
  g.setIndex(new T.BufferAttribute(indices,1));
  mesh(root,g,material);
 }
 for(let o of loose)o.removeFromParent();
 function compact(g){for(let o of [...g.children])if(o.isGroup&&!o.userData.joint){compact(o);if(!o.children.length)o.removeFromParent()}}
 compact(root);
}
function texture(w,h,draw){
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
 let ctx=canvas.getContext('2d');draw(ctx,w,h);
 let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
const shadowTexture=texture(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#ffffff');g.addColorStop(.53,'#ffffff90');g.addColorStop(.85,'#ffffff1a');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
});
const plane=new T.PlaneGeometry(1,1),shadowMaterials={};
function shadow(p,x,y,z,w,h,a=.45){
 let m=shadowMaterials[a]||(shadowMaterials[a]=new T.MeshBasicMaterial({map:shadowTexture,color:0x201436,transparent:true,opacity:a,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 let o=mesh(p,plane,m,x,y,z);o.rotation.x=-PI/2;o.scale.set(w,h,1);o.renderOrder=1;return o;
}
const glowTex=texture(128,128,c=>{
 let grd=c.createRadialGradient(64,64,0,64,64,64);
 for(let [v,a] of [[0,1],[.2,.6],[.55,.14],[1,0]])grd.addColorStop(v,'rgba(255,255,255,'+a+')');
 c.fillStyle=grd;c.fillRect(0,0,128,128)
});
function sprite(p,tex,x,y,z,size,tint=0xffffff,add=false){
 let o=at(p,new T.Sprite(new T.SpriteMaterial({map:tex,color:tint,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending})),x,y,z);
 o.scale.setScalar(size);return o;
}
function glow(p,col,x,y,z,size,a=.48){let o=sprite(p,glowTex,x,y,z,size,col,true);o.material.opacity=a;return o}
const signs=[],pens=[],critters=[],ambient=[],visitors=[],pools=[];
const RAD=21,step=PI/3;
function local(p,theta,r,y=0){let g=group(p,sin(theta)*r,y,-cos(theta)*r);g.rotation.y=-theta;return g}
function wrap(a){return atan2(sin(a),cos(a))}
function phase(t,start,length){let u=clamp((t-start)/length);return sin(PI*u)**2}
const navy=0x204260,white=0xfff8e6,gold=0xffbc38,teal=0x21cdb8,ink=0x221633;

