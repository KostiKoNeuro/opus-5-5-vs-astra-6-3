'use strict';
const sky=group(scene);
function makeSky(){
 const dome=mesh(sky,new T.SphereGeometry(135,48,30),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v; void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;void main(){vec3 ray=normalize(v);
 float t=smoothstep(-.05,.68,ray.y);
 vec3 c=mix(vec3(.83,.978,1.),vec3(.19,.787,.983),pow(t,.43));
 c=mix(c,vec3(.12,.29,.78),smoothstep(.08,.91,ray.y));
 float sun=pow(max(0.,dot(ray,normalize(vec3(-.42,.44,-1.)))),17.);
 gl_FragColor=vec4(c+sun*vec3(.43,.19,.06),1.);}`
 }));
 dome.renderOrder=-10;
 const stars=[];
 for(let i=0;i<1600;i++){
  let a=rr(0,TAU),h=rr(.05,1.2);
  stars.push(98*sin(a)*cos(h),98*sin(h),-98*cos(a)*cos(h))
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(stars,3));
 sky.add(new T.Points(geo,new T.PointsMaterial({size:.22,transparent:true,opacity:.8,depthWrite:false,fog:false})));
 function planet(a,e,s,tilt,colors,ringed=true){
  let tex=texture(1024,1024,c=>{
   c.translate(512,512);c.rotate(tilt);
   function arc(front){
    for(let [r,w,k] of [[458,13,'#fff4d0'],[423,38,'#fff6dee6'],[384,20,'#ffceaeaa'],[352,9,'#fff8d3'],[317,6,'#ffffffaa'],[487,3,'#ffffff']]){
     c.beginPath();c.ellipse(0,0,r,r*.214,0,front?0:PI,front?PI:TAU);c.lineWidth=w;c.strokeStyle=k;c.stroke();
    }
   }
   if(ringed)arc(false);
   let R=ringed?245:462;
   c.save();c.beginPath();c.arc(0,0,R,0,TAU);
   let g=c.createLinearGradient(0,-R,0,R);
   colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
   c.fillStyle=g;c.shadowColor='#fffbe4';c.shadowBlur=28;c.fill();
   c.shadowBlur=0;c.clip();
   for(let j=0;j<68;j++){
    let y=rr(-R,R);c.beginPath();c.moveTo(-R,y-19);c.bezierCurveTo(-R*.5,y+25,R*.35,y+30,R,y-21);
    c.strokeStyle=pick(['#fff9c032','#fff8ed26','#9340a11c','#8ca1eb28']);c.lineWidth=rr(1,15);c.stroke();
   }
   let l=c.createRadialGradient(-R*.6,-R*.68,0,-R*.43,-R*.6,R*1.8);
   l.addColorStop(0,'#ffffd9cc');l.addColorStop(.36,'#ffffff0a');l.addColorStop(.8,'#657ae969');l.addColorStop(1,'#98e9ff');c.fillStyle=l;c.fillRect(-R,-R,R*2,R*2);
   let rim=c.createRadialGradient(0,0,R*.84,0,0,R);rim.addColorStop(0,'#eefaff00');rim.addColorStop(1,'#fffde5c2');c.fillStyle=rim;c.fillRect(-R,-R,2*R,2*R);
   c.restore();if(ringed)arc(true);
  });
  let o=sprite(sky,tex,80*sin(a),80*e,-80*cos(a),80*s);
  o.material.fog=false;o.material.opacity=.94;o.renderOrder=-5;
 }
 planet(.313,.257,.576,-.32,['#ffa581','#fd98be','#bd89ef','#84bdfb']);
 planet(1.03,.26,.095,.14,['#ffdc7e','#f39175']);
 planet(1.74,.315,.29,.34,['#ffd17f','#f5848b','#be93eb']);
 planet(2.5,.253,.439,-.5,['#90ffe7','#1edcd3','#4882cc']);
 planet(3.13,.34,.18,-.26,['#ffdf98','#ffb7ca','#d098e3'],false);
 planet(3.95,.26,.391,.18,['#fff4a5','#fea489','#bf6dee']);
 planet(4.68,.33,.18,-.3,['#ffec9b','#ffb79e','#dcacf8'],false);
 planet(5.67,.28,.43,-.47,['#c5ecff','#aa9aea','#84efea']);
 // Distant banks of sunlit cumulus.
 let clouds=group(sky);
 for(let i=0;i<42;i++){
  let a=TAU*(i+rand()*.8)/42,r=rr(53,65),h=rr(-1,8.6);
  let q=local(clouds,a,r,h),s=rr(.6,1.4);q.scale.setScalar(s);
  for(let k=-3;k<=3;k++){
   let w=rr(1.6,3.3),y=rr(.8,1.6)*(3.7-abs(k))*.85;
   orb(q,[0x88d6f6,0xffffff],k*2,0,rr(-1,1),w,y,w,10,lit);
  }
  orb(q,0xfaffff,rr(-6,6),rr(2,4),0,rr(1,3),.19,.23,8,lit);
 }
 bake(clouds);
 clouds.traverse(o=>{if(o.isMesh){o.material=lit.clone();o.material.fog=false}});
 const distant=group(scene);
 for(let i=0;i<52;i++){
  let a=TAU*i/52,r=rr(47,67),h=rr(-5,8),s=rr(4,12);
  let g=local(distant,a,r,h);
  for(let k=-2;k<=2;k++){
   let t=rr(.3,1)*s;
   cyl(g,[0x418dbe,0xa5eff2],k*s*.47,-19+rr(-4,1),0,t*.53,t*1.45,32,7);
   rock(g,0x6fcec8,k*s*.47,-4,0,t*.77,t*.52,t*.77)
  }
 }
 bake(distant);
 for(let i=0;i<14;i++){
  const a=i*TAU/14+.11,r=rr(40,49),h=rr(3.5,11);
  let g=local(scene,a,r,h),s=rr(.45,1.16);g.scale.setScalar(s);
  rock(g,[0x375786,0x706a97],0,-1.55,0,4,2.35,3.4,1);
  for(let j=0;j<6;j++)rock(g,0x667397,rr(-2.6,2.6),-2,rr(-1,1),rr(.45,1.4),rr(1.7,3.35),1);
  orb(g,[0x0d8d81,0x91e789],0,.15,0,4.1,.87,3.25);
  for(let j=0;j<7;j++){let x=rr(-3,3),z=rr(-1,1),w=rr(.55,1.4);
    cyl(g,0x795670,x,1.46,z,.13,.22,2.1,7);orb(g,pick([0x0bb09c,0x4fd698,0x00af8b]),x,2.5,z,w,w*rr(.85,1.7),w,9);
  }
  if(i%2===1){
    for(let j=-1;j<2;j++){
     let x=j*.36,z=3.06-abs(j)*.1;
     sweep(g,[0x8ae9fe,0xd0ffff],[[x,.6,z-.8],[x,0,z],[x,-2,z+.2],[x,-11+rr(-3,2),z+.3]],[.29,.27,.22,.03],5,9,lit);
    }
  }else{
    cyl(g,0xeefaf8,0,2,0,1.1,1.85,3,22);ring(g,navy,0,3.3,0,1.35,.3);
    orb(g,white,0,3.8,0,1.55,.61,1.55);
    cyl(g,navy,0,5,0,.04,.09,2,8);orb(g,gold,0,6,0,.2);
  }
  bake(g);
  ambient.push(t=>g.position.y=h+.22*sin(t*.38+i));
 }
 for(let i=0;i<10;i++){
   let ship=group(scene),r=rr(30,43),h=rr(6.5,12.5),speed=rr(.023,.058)*(i%2?1:-1);
   orb(ship,navy,0,0,0,1.3,.36,1.23);
   orb(ship,[0x00b0e4,0xc4ffff],0,.32,0,.8,.62,.8);
   ring(ship,white,0,.12,0,1.11,.24);
   ring(ship,0x4affff,0,-.12,0,1.18,.06,lit);
   for(let k=0;k<8;k++)orb(ship,gold,1.28*sin(k*PI/4),.15,1.28*cos(k*PI/4),.105,.09,.12,8,lit);
   glow(ship,0x6cffff,0,-.49,0,1.8);bake(ship);
   ambient.push(t=>{let a=i*TAU/10+t*speed;ship.position.set(r*sin(a),h+sin(a*6),-r*cos(a));ship.rotation.set(.17*sin(t+i),-a,.16*cos(t*.8+i))})
 }
}
// Evergreen ground cover and sculpted foliage.
const leafsets=[
 [0x0bb794,0x20cba1,0x86de4e,0x38b45d,0x009a95],
 [0x88af3d,0xd1c344,0xf4d45d,0x91c747,0x689f50],
 [0x1dd8cf,0xfa728e,0xb569f3,0x648eee,0xff9779],
 [0x4eae62,0x9ed948,0x148e71,0x0dba88,0x7fd743],
 [0x6a54cb,0xb054df,0x42c5ef,0xfe598c,0x4d6de7],
 [0x59b5db,0x99e2fc,0x8ddeec,0x58d1d5,0xfaffff]];
const stones=[
 [0x598598,0x908aad,0xb2afa9],[0xa75042,0xe28a53,0xd99e66],[0x7778c4,0x5550aa,0xff92aa],[0x496676,0x73969c,0x9fadb1],[0x2c2f62,0x65418a,0x8761a2],[0x91c7ee,0x60aad9,0xb6e4fa]];
const tuftbase=[0x00756c,0x73892a,0x6043ad,0x0a6854,0x33248a,0x348eb4];
function blade(p,c,x,y,z,len,w,yaw,angle,shape=0){
 const g=grid(2,6,(u,v)=>{
  let d=(2*u-1),f=pow(max(.001,sin(v*PI)),shape===1?.47:.77);
  return [d*w*f,len*v,len*(v*v*.5)-w*.38*abs(d)*f];
 });
 let leaf=mesh(p,paint(g,c),mat,x,y,z);
 leaf.rotation.order='YXZ';leaf.rotation.set(angle,yaw,0);
 return leaf;
}
function plant(p,i,x,y,z,s,count=8){
 let q=group(p,x,y,z),colors=leafsets[i];
 for(let j=0;j<count;j++){
  let a=j*2.4,b=rr(.16,1.04),len=rr(.6,1.3)*s;
  blade(q,[tuftbase[i],pick(colors)],0,0,0,len,rr(.12,.32)*len,a,b-.15,rand()<.65?1:0)
 }
}
function flower(p,x,y,z,r,col,core=0xffd057){
 if(y<.4&&y>.058){
   bar(p,0x4c9136,[x,-.026,z],[x,y,z],.019,.014,5);
   blade(p,[0x078942,0x8ded52],x,0,z,y*.886,r*.51,x*27,.716)
 }
 let g=group(p,x,y,z);g.rotation.set(rr(-1.1,-.2),rr(-1.5,1.5),rand());
 for(let i=0;i<5;i++){let a=i*TAU/5;orb(g,col,r*.61*sin(a),r*.61*cos(a),0,r*.39,r*.56,r*.23,7).rotation.z=-a}
 orb(g,core,0,0,r*.21,r*.39,r*.39,r*.28,8);
}
function crystal(p,x,y,z,s,colors){
 let g=group(p,x,y,z);g.rotation.z=rr(-.46,.46);g.rotation.x=rr(-.3,.3);
 cyl(g,[colors[0],colors[1]],0,s*.36,0,s*.217,s*.2,s*.86,5);
 cyl(g,[colors[1],colors[2]],0,s*.94,0,.01,s*.217,s*.32,5);
 bar(g,colors[2],[0,s*.15,s*.21],[0,s*.79,s*.22],.017*s,.017*s,4,lit)
}
function tree(p,i,x,y,z,s){
 let g=group(p,x,y,z);g.scale.setScalar(s);g.rotation.y=rr(-.55,.55);
 if(i===0){
  let bend=rr(-.82,.82);
  sweep(g,[0x664463,0xe58b69],[[0,-.32,0],[.18,1,.21],[bend,2.6,0],[bend,4,0]],[.48,.32,.23,.16],9,10);
  for(let k=0;k<14;k++){
   let a=k*2.4;
   let l=rr(1.55,2.68);
   blade(g,[0x00888b,pick([0x93ee5d,0x00dfb4,0x08b494,0x4fd85f])],bend,3.95,0,l,.53,a,k*.09,1);
  }
  for(let k=0;k<5;k++)orb(g,k%2?0xff6c60:0xffc430,bend+.32*sin(k*1.25),3.86,.34*cos(k*1.25),.27,.39,.27,9);
 }else if(i===1||i===3){
  let acacia=i===1,h=acacia?3.8:3.05;
  let trunk=acacia?0x803c35:0x5d3941;
  sweep(g,trunk,[[0,-.1,0],[.2,1,0],[-.18,1.9,.1],[0,h,0]],[.45,.26,.25,.1],9,8);
  for(let k=0;k<7;k++){
    let a=k*2.4,r=k*.36,x=cos(a)*r,z=sin(a)*r,b=h-r*.4+rr(-.2,.4);
    bar(g,trunk,[-.12,1.6,.06],[x,b,z],.165,.09,8);
    rock(g,acacia?[0x69943b,pick([0x9dcc3c,0xd2cb46,0xbfda4e])]:[0xef6290,pick([0xffb8c6,0xffcfed,0xffb5d8])],x,b,z,rr(1.24,2),acacia?.62:1.17,1.36,1);
  }
 }else if(i===2){
  for(let k=0;k<6;k++){
   let x=rr(-1,1),z=rr(-1,1),h=rr(1.5,4.6);
   let col=pick([0xff6287,0xfda94f,0xcd6bf9]);
   sweep(g,[0x814390,col],[[0,0,0],[x,.5,z],[x*.45,h*.61,z],[x,h,z]],[.25,.21,.14,.13],8,8);
   orb(g,col,x,h,z,.13,.15,.13,8);
   for(let u of [-1,1]){
    let v=x+u*.7,t=h-rr(.19,.82);
    sweep(g,col,[[x*.6,h*.51,z],[v,h*.67,z],[v,t,z]],[.13,.1,.09],6,7);
    orb(g,0xffdc79,v,t,z,.16,.2,.16,8)
   }
  }
 }else if(i===4){
  for(let k=-2;k<=2;k++)crystal(g,k*.51,0,rand(),rr(1,2)+3-abs(k),pick([[0x713ddc,0x22cddd,0xb2fffc],[0xa93999,0xf557c1,0xffefa5]]));
 }else{
  cyl(g,0x5a6179,0,1.5,0,.13,.2,3);
  for(let k=0;k<4;k++){
   let r=1.43-k*.267;
   cyl(g,[0x1c7695,0x32aea8],0,1.5+k*.9,0,0,r,2.36,9);
   cyl(g,[0xbeebff,0xfffaff],0,1.77+k*.9,0,0,r*.94,2,9);
  }
 }
}
function toadstool(p,x,y,z,s,col){
 const g=group(p,x,y,z);g.scale.setScalar(s);g.rotation.z=rr(-.4,.4);
 cyl(g,[0xffa683,0xfff8ce],0,.6,0,.13,.21,1.3,11);
 orb(g,0xffebae,0,1.19,0,.75,.163,.75);
 orb(g,col,0,1.32,0,.84,.43,.84);
 for(let k=0;k<8;k++){
  let a=k*PI/4;
  orb(g,white,.58*sin(a),1.62,.58*cos(a),.11,.046,.1,7);
 }
}


const waterTime={value:0};
function water(p,x,y,z,w,h,tint=0x11cadf){
 let m=new T.ShaderMaterial({uniforms:{time:waterTime,tint:{value:new T.Color(tint)}},
 vertexShader:`varying vec2 v;void main(){vec4 pos=modelMatrix*vec4(position,1.);v=pos.xz;
 gl_Position=projectionMatrix*viewMatrix*pos;}`,
 fragmentShader:`varying vec2 v;uniform float time;uniform vec3 tint;
 void main(){
 vec2 q=v*vec2(3.,6.);
 float ripple=sin(q.x+sin(q.y+time)+time)+sin(q.y*1.3+sin(q.x+time*.7))+sin(q.y*1.6-.9*time);
 float a=smoothstep(2.24,2.38,ripple);
 float veins=cos(q.x*1.7+sin(q.y+time*.87))+sin(q.y*2.46+sin(q.x*.93+time*.61));
 float glimmer=smoothstep(1.68,1.81,veins+sin(time*1.7+q.y)*.41);
 vec3 c=mix(tint*.59,tint+vec3(.061,.023,.15),ripple*.12+.5);
 c+=.31*glimmer+smoothstep(1.45,1.59,abs(veins))*.074;
 c=mix(c,vec3(.76,.98,1.),.07+.027*sin(q.y));
 gl_FragColor=vec4(mix(c,vec3(.94,1.,1.),a*.79),1.);
 #include <colorspace_fragment>
 }`});
 let o=mesh(p,new T.CircleGeometry(1,64),m,x,y,z);o.scale.set(w,h,1);o.rotation.x=-PI/2;
}
function arc(p,c,r1,r2,y,a,b,n,m=mat){
 const g=grid(n,1,(u,v)=>{let r=mix(r1,r2,v),k=mix(a,b,u);return [r*sin(k),y,-r*cos(k)]});
 return mesh(p,paint(g,c),m);
}
function wall(p,c,r,y1,y2,a,b,n,m=mat){
 let g=grid(n,1,(u,v)=>[r*sin(mix(a,b,u)),mix(y1,y2,v),-r*cos(mix(a,b,u))]);
 return mesh(p,paint(g,c),m)
}
function rail(p,a,b,r=15.2,h=.84){
 let n=14;
 wall(p,0x50e7fb,r,.08,h,a,b,n,matteGlass);
 for(let [y,w,c] of [[.06,.12,navy],[h,.11,navy],[h+.091,.074,white],[h-.074,.029,0x63fff4]]){
  arc(p,c,r-.1,r+.1,y+w*.5,a,b,n);
  for(let k of [-.1,.1])wall(p,c,r+k,y-w*.5+.002,y+w*.5,a,b,n);
 }
 for(let j=0;j<=4;j++){
  let g=local(p,mix(a,b,j/4),r);
  cyl(g,navy,0,.46,0,.094,.158,.96,10);
  cyl(g,white,0,h-.09,0,.144,.14,.3,10);
  cyl(g,gold,0,h,0,.151,.152,.07,10);
  cyl(g,navy,0,h+.08,0,.155,.15,.082,10);
  cyl(g,white,0,.14,0,.174,.202,.24,10);
 }
}
function bamboo(p,x,y,z,h){
 let g=group(p,x,y,z);g.rotation.z=rr(-.26,.26);
 cyl(g,[0x458336,0x99de52],0,h*.5,0,.098,.15,h,9);
 for(let i=0;i<h;i+=.77){
  cyl(g,0xb3d557,0,i,0,.167-i*.006,.165-i*.006,.061,9);
  if(i>1&&rand()<.82){
   let u=pick([-1,1]);for(let j=0;j<4;j++)blade(g,[0x116638,0x8eda37],0,i,0,rr(.5,1.5),.15,u*1.4,rr(-.2,1.26));
  }
 }
}
function pen(i){
 let a=i*step,axis=local(scene,a,0),p=joint(axis,0,0,-RAD);pens.push(p);
 let s=group(p),rocks=stones[i];
 const sand=[0x8bd951,0xf1be66,0x68ddeb,0x91d65b,0x8656b4,0xeffcff][i];
 let ground=arc(axis,sand,15.1,29,0,-step/2,step/2,128);
 let gridGeo=grid(112,86,(u,v)=>{let r=mix(15.1,29,v),ang=step*(u-.5);return [r*sin(ang),0,-r*cos(ang)]});
 ground.geometry=paint(gridGeo,(x,y,z)=>{
   let shade=.824+.11*sin(x*2+z*3)*cos(z*1.37-x)+.046*sin(z*6-x*3.15)+.071*cos(x*8+z*3.66)*sin(z*9.44);
   shade*=1-.4*smooth((abs(x)-3)/3)-.31*smooth((-z-23)/4);
   return new T.Color(sand).multiplyScalar(max(.3,shade))
 });
 wall(axis,navy,29,-4,0,-step/2,step/2,40);
 rail(axis,-step/2,step/2);
 if(i===2||i===5)water(s,0,.024,0,8.2,5.39,i===2?0x17cbbf:0x0aa8e1);
 else if(i===0||i===3){
  water(s,i===0?-4.64:3.4,.025,-.92,2,4);
  for(let k=0;k<9;k++){
    let x=i===0?rr(-5.6,-3.6):rr(2.9,4.3),z=rr(-2.5,2.1);
    cyl(s,0x3aba88,x,.046,z,.24,.24,.03,12);
    if(k%3===0)flower(s,x,.099,z,.176,0xff7bac)
  }
 }
 // Layered, irregular silhouette behind each habitat, with windows to the horizon.
 for(let k=-7;k<=7;k++){
  let x=k*1.51,z=rr(-7,-5.4)+x*x*.04,h=rr(.87,2.02)+pow(abs(x)/9,2)*1.2;
  if(i===1||i===5)h*=k%6===0?1.7:1;
  rock(s,[rocks[0],pick(rocks)],x,0,z,rr(1.33,2.7),h,rr(1.4,2.2),1);
  if([0,3,5].includes(i))rock(s,i===5?0xfbffff:[0x108c66,0x81e34e],x,h*.74,z,1.72,.51,1.2,1);
  if(k%2!==0&&abs(x)>3.5){
    let o=i===0&&x>3&&x<6?.423:1;
    tree(s,i,x,h*.7,z,rr(.62,1.36)*o)
  }
  if(i===3&&abs(x)>1.2)for(let j=0;j<4;j++)bamboo(s,x+rr(-.86,.86),0,z+1.5,rr(3.1,6.5));
  if(i===0&&k%2===0)toadstool(s,x,h*.5,z+.91,rr(.6,1.58),pick([0x00cdd9,0xff6778]));
  if(i===1&&k%5===0){
   for(let j=0;j<4;j++)cyl(s,[0x9e4636,0xee9466],x+j*.23,j*.94,z,1.6-j*.18,1.44-j*.17,1.02,7);
  }
 }
 for(let side of [-1,1]){
  for(let j=0;j<6;j++){
   let x=(9-j*.42)*side,z=j*1.29-2.5;
   rock(s,pick(rocks),x,.1,z,rr(1,1.6),rr(.55,2),1.51,1);
   plant(s,i,x-.8*side,.38,z,rr(1,2.2));
   if(j===0||j===3)tree(s,i,x,.5,z,j===0?1.28:.89);
  }
  if(i===2||i===4){
   let loop=group(s,side*6,1,-4);
   loop.rotation.set(.18,side*-.78,side*-.48);
   hoop(loop,navy,0,0,0,4.55,.36);
   hoop(loop,i===2?0xffbefa:0xf9c24a,0,0,.29,4.55,.087,lit)
  }
 }
 for(let k=0;k<64;k++){
  let x=rr(-8,8),z=rr(-4.8,4.5);
  if(abs(x)<4.5&&z>-2.65&&z<3.75)continue;
  let f=z>3.75?.55:1;
  let w=rr(.25,.98)*f;
  rock(s,pick(rocks),x,.073,z,w,w*rr(.54,1.2),w*.87);
  if(abs(x)>1.4||z<2)plant(s,i,x+.36,.041,z,rr(.48,1.52)*f);
  if(i===4)crystal(s,x,.1,z,rr(.4,1.56),[0x1165ad,0x27cfee,0xa7fffe]);
  if(k%3===0)shadow(s,x,.033,z,w*3.4,w*3,.31)
 }
 for(let j=0;j<165;j++){
   let x=rr(-7.4,7.4),z=rr(-4,5.16);
   if([2,5].includes(i)&&abs(x)<5&&z<4)continue;
   if(abs(x)<2.84&&z<3.4&&z>-2.46&&rand()<.8)continue;
   if(i===0&&x< -3&&z<2.65&&z>-3)continue;
   let size=rr(.075,.365);
   if(rand()<.64)plant(s,i,x,0,z,size,4);
   else if([0,3,4].includes(i)){
    let col=pick([0xfffff9,0xffbb23,0xff7389,0xf976d5]);
    for(let k=0;k<3;k++)flower(s,x+rr(-.19,.19),size*.36+.055,z+rr(-.25,.25),size*rr(.24,.59),col);
   }else rock(s,pick(rocks),x,.015,z,size,size*.47,size*.81)
 }
 for(let j=-8;j<=8;j++){
   let x=j*.84,z=4.8+x*x*.024,f=abs(x)<2?.36:1;
   if(x>1.8&&x<4)f=.52;
   let h=f*rr(.55,1.4);
   plant(s,i,x,.035,z,h,9);
   if([0,3].includes(i))for(let k=0;k<3;k++)flower(s,x+rr(-.3,.3),h*.6,z,.21*f,pick([0xff4275,0xffb316,0xfff7bc]));
 }
 if(i===0){
   for(let [x,z,l] of [[-5.36,1.1,1.24],[-4.64,1.56,.73],[-5.8,1.72,.56],[4,-.5,1.27],[4.9,.8,.8],[3.6,-1,.5]])toadstool(s,x,0,z,l,0xff5272);
   for(let k=0;k<25;k++){
     let x=rr(-6,5);if(abs(x)<2.65)continue;
     let h=rr(.65,1.79);bar(s,0x118c68,[x,0,-2.4],[x,h,-2.4],.05);
     flower(s,x,h,-2.4,.42,pick([0xff5f89,0xffa62e]));
   }
 }
 if(i===1||i===3){
   let x=-4.68;
   if(i===1){
    tree(s,1,x,0,-.54,.83);
    for(let j=0;j<9;j++)rock(s,[0x508223,0x91c834],x+rr(.55,1.24),rr(1.8,2.34),rr(-.7,.17),.54,.4,.5,0);
   }else{
    for(let j=0;j<11;j++)bamboo(s,x+rr(-1,1),0,rr(-1.2,1.6),rr(2,4.7))
   }
 }
 if(i===5){
  for(let [x,z,w,d,h] of [[-.9,.5,2.92,1.84,.43],[-4.7,-1.71,1.4,1.47,.36],[2,-2.31,2.43,1.45,.23]]){
   let floe=group(s,x,0,z);floe.scale.z=d/w;
   cyl(floe,[0x37bee9,0xc3f5ff],0,h*.42,0,w,w*.91,h,10);
   cyl(floe,0xf8ffff,0,h,0,w,w*1.01,.16,10)
  }
 }
 if(i===4){
  cyl(s,0x573572,-.7,.059,0,3.31,3.62,.14,9);
  ring(s,0x64fffd,-.7,.138,0,2.86,.033,lit);
  ring(s,0xffc17a,-.7,.134,0,3.04,.024,lit);
 }
 // Landmarks along the fence where the two paths meet.
 for(let side of [1]){
  let lamp=local(axis,side*step*.5,15.71);
  let berm=local(axis,side*step*.5,17.53);
  for(let j=0;j<6;j++){
   rock(berm,0x59828e,0,.18,-j*1.59,1.21,1+j*.22,1.577,1);
   plant(berm,0,0,.54+j*.28,-j*1.59,1.11+j*.073);
  }
  for(let j=0;j<7;j++){
   let x=rr(-1,1),z=rr(.86,1.48);
   plant(berm,0,x,.04,z,.64);flower(berm,x,.499,z,.176,j%2===0?gold:0xff6857);
  }
  cyl(lamp,navy,0,1.46,0,.061,.123,3,10);cyl(lamp,white,0,1.5,0,.077,.132,2.56,10);
  ring(lamp,gold,0,2.71,0,.13,.061);
  orb(lamp,0xfff2b7,0,3,0,.23,.39,.23,10,lit);
  cyl(lamp,navy,0,3.328,0,.079,.273,.186,10);
  glow(lamp,0xffca65,0,2.97,0,1,.31);
 }
 bake(axis);
}
function park(){
 makeSky();
 for(let i=0;i<6;i++)pen(i);
 const paths=group(scene);
 arc(paths,0xbc926f,4.39,15.23,-.036,0,TAU,120);
 for(let j=0;j<120;j++){
   let a=j*TAU/120,b=a+TAU/120;
   for(let k=0;k<8;k++){
     let r=5+1.26*k,h=k%2*.015;
     arc(paths,pick([0xffdeab,0xfed2a1,0xf5ce99,0xf6d7ab]),r,r+1.24,0,a+h,b-.001+h,1);
   }
 }
 for(let r of [5.3,6.18,13.94,14.25,15]){
   arc(paths,r===13.94||r===6.18?0xfff2cd:navy,r,r+.108,.009,0,TAU,120)
 }
 // The arrival hall and its suspended orrery.
 cyl(paths,navy,0,-1.2,0,5.27,4,3.42,48);
 cyl(paths,white,0,.49,0,5.31,5.32,.21,48);
 cyl(paths,0x124666,0,.67,0,3.95,4.84,.35,48);
 water(paths,0,.64,0,5,5);
 cyl(paths,navy,0,1.6,0,1.28,1.46,2,36);
 for(let i=0;i<6;i++){
  let g=local(paths,(i+.5)*step,3.54);g.rotation.y+=PI;
  for(let k of [-1,1]){
   let post=group(g,k*1.751,0,-.2);
   cyl(post,white,0,2.12,0,.21,.197,3.7,12);
   cyl(post,navy,0,1.116,0,.202,.277,1.397,12);
   cyl(post,gold,0,1.758,0,.222,.222,.153,12);
   for(let j=0;j<4;j++)plant(g,0,k*rr(1.382,1.822),.65,rr(.27,.667),.87);
   for(let j=0;j<4;j++)flower(g,k*rr(1.256,1.704),1.22,rr(.27,.667),.18,0xff9249);
  }
  let color=[0x61efff,0xff9790,0xf08cff,0x58ffbe,0xfee273,0x71abff][i];
  hoop(g,white,0,2.043,.12,1.296,.226);
  hoop(g,color,0,2.043,.308,1.242,.062,lit);
  hoop(g,gold,0,2.043,.234,1.402,.057);
  let gate=mesh(g,new T.CircleGeometry(1.183,56),new T.ShaderMaterial({
    uniforms:{time:waterTime,col:{value:new T.Color(color)}},
    vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; uniform vec3 col;uniform float time;
    void main(){
     float d=length(v);
     float a=atan(v.y,v.x)+time*.74-4.*d;
     float n=sin(3.*a+time*.58)+sin(7.*a+sin(d*14.+time));
     vec3 c=mix(vec3(.017,.036,.176),col*.73,d*d+.12*n);
     float s=pow(max(0.,sin(d*27.-time*3.+.33*n)),32.);
     c+=s*col*.47+col*pow(d,6.);
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`
  }),0,2.043,.169);
  for(let j=0;j<29;j++){
   let a=rr(0,TAU),r=rr(.19,1.08);
   orb(g,white,r*sin(a),2.04+r*cos(a),.204,rr(.005,.022),.029,.012,6,lit)
  }
  roundBox(g,navy,0,3.598,.411,2.75,.59,.13,.239);
  let name=texture(768,156,(c,w,h)=>{
    c.textAlign='center';c.fillStyle='#fff0a9';c.font='700 96px Fredoka,Arial';c.fillText('ARRIVALS',w/2,114);
  });
  mesh(g,new T.PlaneGeometry(2.32,.481),new T.MeshBasicMaterial({map:name,transparent:true}),0,3.588,.49);
  for(let d of [-1,1])orb(g,color,d*1.16,3.6,.504,.078,.078,.048,9,lit);
  for(let j=0;j<4;j++)cube(g,j===0?gold:white,0,.696-.139*j,1.122+.34*j,2.26,.17,.357);
 }
 cyl(paths,navy,0,4.113,0,4.225,4.093,.641,64);
 cyl(paths,white,0,4.411,0,4.01,4.231,.292,64);
 ring(paths,gold,0,4.039,0,4.19,.073,lit);
 cyl(paths,navy,0,2.59,0,3.397,3.09,3.31,40);
 for(let k=0;k<3;k++){
  let g=group(paths,0,6.1,0);g.rotation.y=k*PI/3;
  hoop(g,k===0?gold:white,0,0,0,2.01,.085).rotation.x=.42;
 }
 orb(paths,[0x0fa0b1,0x4debf6],0,6.1,0,1.43,1.43,1.43,32);
 ring(paths,gold,0,6.1,0,2.59,.14).rotation.x=1.25;
 bake(paths);
 const loop=group(scene);
 for(let r of [32.5,33.2])ring(loop,white,0,4.11,0,r,.14,mat,176);
 ring(loop,navy,0,3.96,0,32.86,.24,mat,176);
 for(let j=0;j<24;j++){
   let g=local(loop,j*TAU/24,32.82);
   cyl(g,white,0,-2,0,.21,.85,12.2,9);cyl(g,navy,0,3.37,0,.67,.24,1.24,9);
 }
 bake(loop);
 for(let j=0;j<3;j++){
   let train=group(scene);
   for(let k=0;k<3;k++){
    let g=local(train,k*.096,32.81,4.8);
    orb(g,white,0,0,0,1.8,.75,.77);
    orb(g,navy,0,.1,0,1.83,.49,.834);
    orb(g,0x77e4ff,0,.11,0,1.74,.34,.844);
    for(let x of [-.81,0,.81])cube(g,navy,x,.1,0,.083,.87,1.6);
   }
   bake(train);ambient.push(t=>train.rotation.y=j*TAU/3-.107*t);
 }
}


