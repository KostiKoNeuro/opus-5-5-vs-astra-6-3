'use strict';
const treats=[],effects=[];
let clockTime=0,feedTimer=0;
function drawEffect(type){
 return texture(128,128,c=>{
   c.translate(64,64);c.lineJoin='round';c.lineCap='round';
   if(type==='heart'){
    c.beginPath();c.moveTo(0,47);c.bezierCurveTo(-124,-24,-26,-85,0,-29);
    c.bezierCurveTo(26,-85,124,-24,0,47);c.closePath();
    c.lineWidth=8;c.strokeStyle='#fff4dc';c.stroke();c.fillStyle='#ff4870';c.fill();
    c.fillStyle='#ffe5c6';c.beginPath();c.ellipse(-26,-22,10,6,-.64,0,TAU);c.fill()
   }else if(type==='call'){
    c.rotate(.113);c.fillStyle='#fff4a6';c.strokeStyle='#344464';c.lineWidth=8;
    let path=new Path2D('M-32 12 Q-14 3 -9 8 L-9 -36 L40 -49 L40 21 Q37 41 13 36 Q-4 26 13 14 Q19 9 27 10 L27 -26 L4 -19 L4 28 Q0 49 -28 45 Q-55 34 -32 12Z');
    c.stroke(path);c.fill(path)
   }else{
    c.fillStyle='#fff8c4';c.fill(new Path2D('M0 -59 Q4 -4 47 0 Q4 4 0 59 Q-4 4 -47 0 Q-4 -4 0 -59'))
   }
 })
}
const stamps={heart:drawEffect('heart'),call:drawEffect('call'),star:drawEffect('star')};
function pop(pos,type,size,dx=0,duration=1.47){
 const o=sprite(scene,stamps[type],...pos.toArray(),size);
 if(type==='heart'){
  o.renderOrder=6;
  o.material.depthTest=false;
 }
 pos=pos.clone().addScaledVector(camera.position.clone().sub(pos).normalize(),.46);
 effects.push({o,pos:pos.clone(),size,dx,duration,start:clockTime})
}
function makeBite(i){
 let q=group(scene);
 if(i===0){
   orb(q,[0xfb3a19,0xffcd36],0,0,0,.178,.192,.178);
   orb(q,0x2ec673,.047,.214,0,.059,.128,.051).rotation.z=-.71;
 }else if(i===1||i===3){
   cyl(q,0xcae730,0,0,0,.028,.032,.47,7);
   for(let j=0;j<6;j++)blade(q,[0x30971d,0xbdfe39],0,-.063+j*.05,0,.25,.091,j*PI*.68,.49);
 }else if(i===2){
   for(let j=0;j<5;j++)orb(q,0xabffff,rr(-.12,.1),rr(-.11,.122),rr(-.088,.108),.11,.119,.1,10,lit);
   glow(q,0x38ffe4,0,0,0,.85)
 }else if(i===4){
   crystal(q,0,-.246,0,.54,[0xff6c24,0xffcd00,0xfffe9c]);glow(q,0xffea25,0,0,0,.96)
 }else{
   orb(q,0x5aceff,0,0,0,.27,.135,.084);
   bar(q,0xfc9062,[-.187,0,0],[-.357,0,0],.022,.14,5);
   spot(q,navy,.14,.045,.077,.028)
 }
 bake(q);q.visible=false;treats.push(q);
}
function alertNeighbors(a,reason){
 let here=a.root.getWorldPosition(V());
 for(let o of critters){
   if(o===a)continue;
   let dist=here.distanceTo(o.root.getWorldPosition(V()));
   const family=o.i===a.i;
   const adjacent=!o.baby&&o.i===(a.i+1)%6;
   if(!family&&(!adjacent||dist>26))continue;
   let when=clockTime+(family?.16:dist*.049);
   o.attention={who:a,when,reason,answer:reason!=='meal'&&(family||adjacent)};
 }
}
function bite(a,manual){
 let q=treats[a.i];
 let from=manual?V(.5,-.43,-1.38).applyMatrix4(camera.matrixWorld):
    pens[a.i].localToWorld([V(-2.6,1.6,-.4),V(-3.69,2.45,-.21),V(-.66,.2,.769),V(-2.18,1.42,.675),V(1.5,1,.147),V(-2,.3,2.75)][a.i]);
 for(let one of critters)if(one.i===a.i)one.meal=null;
 a.meal={from,manual,time:clockTime};q.visible=true;
 alertNeighbors(a,manual?'treat':'meal');
 if(manual){
   a.delight=clockTime+.817;
   feedTimer=clockTime+1.46;
   chime(460,.12,.059,760);
 }
}
function feed(chosen){
 if(clockTime<feedTimer||book.open)return;
 let a=chosen||critters.find(o=>o.i===current);
 bite(a,true)
}
function animateLife(t,dt){
 camera.updateMatrixWorld();
 for(let a of critters){
  let p=pens[a.i],i=a.i;
  let dist=a.root.getWorldPosition(V()).distanceTo(camera.position);
  let contact=clamp((14.4-dist)*.23);
  if(!a.wasNear&&dist<11.27){a.noticed=t;a.wasNear=true}
  if(dist>13.55)a.wasNear=false;
  // Calls propagate to this animal's companions and on to the next enclosure.
  if(a.nextCall===undefined)a.nextCall=1.43+i*2.45;
  if(!a.baby&&t>=a.nextCall&&!a.meal){
    a.callStart=t;a.nextCall=t+rr(12.2,16.9);
    alertNeighbors(a,'voice')
  }
  let turn=phase(t-(a.callStart??-10),0,1.86),sing=phase(t-(a.callStart??-10),.23,1.22);
  let listener=0;
  if(a.attention){
   const age=t-a.attention.when;
   if(age>2.21)a.attention=null;
   else if(age>=0&&!a.meal){
     let other=p.worldToLocal(a.attention.who.root.getWorldPosition(V()));
     const direction=wrap(atan2(other.x-a.root.position.x,other.z-a.root.position.z)-a.root.rotation.y);
     listener=phase(age,0,2.21);
     turn=clamp(direction,-1,1)*listener;
     if(a.attention.answer)sing=max(sing,phase(age,.82,1.21));
   }
  }
  if(sing>.62&&t>a.lastCall+1.15){
   a.lastCall=t;
   let pos=a.head.getWorldPosition(V()).add(V(turn*.77,(a.i===5?1:1.35)*a.scale,0));
   pop(pos,'call',.51,turn*.52,1.26);
   if(dist<14.6)voice(i,.34)
  }
  let family=critters.filter(o=>o.i===i);
  // Feed the entire colony from the same arrival cue, including the bird on the far floe.
  const range=i===5?family[0].root.getWorldPosition(V()).distanceTo(camera.position):dist;
  if(range<12.7&&a.autoAt===undefined){
    a.autoAt=t+(i===5?1.87+family.indexOf(a)*1.31:3.05+family.indexOf(a)*2.35)
  }
  if(range>16.42)a.autoAt=undefined;
  if(!a.meal&&t>=a.autoAt&&t>feedTimer+1.24&&!treats[i].visible){
    bite(a,false);a.autoAt=t+max(9.77,family.length*2.75)
  }
  const meal=a.meal?(t-a.meal.time)/.84:0;
  const chew=phase(meal,.83,1.44);
  const hi=phase(t-a.noticed,.07,1.98);
  const smile=phase(t-a.respond,.01,1.31)*(a.respond>0?1:0);
  let cam=p.worldToLocal(camera.position.clone());
  let desire=wrap(atan2(cam.x-a.root.position.x,cam.z-a.root.position.z)-a.root.rotation.y);
  let target=clamp(desire,-.91,.91)*contact*.94*(1-.87*abs(turn))+.823*turn+.103*sin(t*1.7+a.age);
  if(a.meal?.manual)target=clamp(desire,-.91,.91);
  a.gaze=mix(a.gaze||0,clamp(target,-1,1),min(1,dt*6));
  let u={
   magic:phase(t-(a.delight??-5),0,1.61),look:a.gaze,hi:hi+.52*listener,sing,bounce:smile+sing*.318+hi*.368+.197*listener,
   nod:chew*(.247+.151*sin(t*14))-.23*sing-.174*phase(meal,.48,.62)+.097*hi+.123*listener,
   open:1.17*phase(meal,.53,.77)+.66*sing+.62*chew*abs(sin(t*12))
  };
  a.move(t,u);
  a.shadow.position.x=a.root.position.x;a.shadow.position.z=a.root.position.z;
  let blink=(t+a.age)%(3.23+a.age*.21);
  a.eyes.forEach(g=>g.scale.y=1-.93*phase(blink,.01,.197)-.08*chew);
  if(a.meal){
    let q=treats[i],pos=a.mouth.getWorldPosition(V());
    if(meal<=1){
     q.position.lerpVectors(a.meal.from,pos,meal);q.position.y+=sin(meal*PI)*(a.meal.manual?1.56:.77);
     q.scale.setScalar((.89+.94*sin(meal*PI))*(1-smooth((meal-.91)/.09)));
     q.rotation.set(t*3,t*4,t*5);
    }else if(q.visible){
     q.visible=false;a.respond=t;
     if(a.meal.manual){alertNeighbors(a,'treat');surprise(a)}
     for(let j=0;j<6;j++)pop(pos.clone().add(V(rr(-.36,.36),rr(-.21,.18),rr(-.2,.2))),'star',rr(.13,.25),rr(-.62,.62),.68);
     if(a.meal.manual){
      for(let j=-1;j<=1;j++){
       let offset=V(.896*j,(a.i===1?.84:1.629)*a.scale-.44*abs(j),0).applyQuaternion(camera.quaternion);
       pop(pos.clone().add(offset),'heart',.539-.092*abs(j),j*.35,1.4+.214*j);
      }
      voice(i,.89)
     }
    }
    if(meal>2.43)a.meal=null
  }
 }
 for(let i=effects.length-1;i>=0;i--){
  let {o,start,pos,size,dx,duration}=effects[i],u=(t-start)/duration;
  if(u>=1){o.removeFromParent();o.material.dispose();effects.splice(i,1);continue}
  o.position.copy(pos).add(V(dx*u+.08*sin(u*TAU),u*1.28,0));o.material.opacity=smooth((1-u)*2.6);
  o.scale.setScalar(size*(.67+.42*sin(PI*u)));
 }
 for(let f of ambient)f(t,dt);
 waterTime.value=t;
}
function wildlife(){
 for(let i=0;i<6;i++){
  makeBite(i);
  let p=pens[i];
  for(let j=0;j<17;j++){
    let x=rr(-6,6),y=rr(.7,4.5),z=rr(-4,2);
    let o=sprite(p,stamps.star,x,y,z,.096,i===5?0xffffff:0xfffdaa);
    if(i===3)o.material.color.set(0xff87a3);
    ambient.push(t=>{
     let q=sin(t*2+j*4);
     o.position.set(x+.43*sin(j+t*.79),y+.22*cos(t+j),z+.29*q);
     o.scale.setScalar(.105+.058*q);o.material.opacity=.53+.44*q;
    })
  }
  if(i===2||i===5){
   for(let j=0;j<11;j++){
    let ripple=hoop(p,0xccffff,0,.041,0,.16,.012,lit,24);ripple.rotation.x=1.57;
    ambient.push(t=>{
     let u=(t*.56+j*.29)%1;
     ripple.position.set(sin(j*3.69)*5.1,.041,cos(j*2.16)*2.32+1.43);
     ripple.scale.set(1+u*2,1+u*2,.6);ripple.visible=u<.88
    })
   }
  }
 }
}
let ctx=null,master,sound=false,nextMusic=0,beat=0;
function chime(freq,dur,amount,end=freq,delay=0,kind='sine'){
 if(!sound)return;
 let osc=ctx.createOscillator(),vol=ctx.createGain(),t=ctx.currentTime+delay;
 osc.type=kind;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+dur*.82);
 vol.gain.setValueAtTime(.0001,t);vol.gain.exponentialRampToValueAtTime(amount,t+min(.041,dur*.19));
 vol.gain.exponentialRampToValueAtTime(.0001,t+dur);
 osc.connect(vol);vol.connect(master);osc.start(t);osc.stop(t+dur+.06)
}
function voice(i,gain){
 let n=[711,207,440,237,918,635][i];
 chime(n,.387,.113*gain,n*1.43,0,'triangle');
 chime(n*1.39,.53,.108*gain,n*.743,.177);
 if(i%2===0)chime(n*2.13,.623,.049*gain,n*2.81,.166)
}
function music(){
 if(!sound||ctx.currentTime<nextMusic)return;
 let i=beat%32,root=[196,164.81,130.81,146.83][Math.floor(i/8)];
 if(i%8===0){
   [1,1.501,2.519].forEach((r,k)=>chime(root*r,4,.043,root*r,k*.201));
   chime(root/2,3.82,.077,root/2);
 }
 let tone=root*[2,3,4,5.04,3,0,2.5,0][i%8];
 if(tone){chime(tone,1.5,.042);chime(tone*2,.69,.011)}
 if(i%13===4)for(let j=0;j<3;j++)chime(1600+j*83,.19,.014,2640,j*.181);
 nextMusic=ctx.currentTime+.432;beat++;
}
by('sound').onclick=async()=>{
 if(!ctx){
   ctx=new AudioContext();master=ctx.createGain();master.gain.value=.7;master.connect(ctx.destination)
 }
 sound=!sound;
 by('sound').setAttribute('aria-pressed',sound);
 by('sound').title=sound?'Mute sound':'Enable sound';
 if(sound){await ctx.resume();nextMusic=0;music()}else await ctx.suspend()
};


// Small habitat-specific movements outside the main animal rigs.
function habitatDetails(){
 for(let i=0;i<6;i++){
   let p=pens[i],details=group(p);
   if(i===0||i===1||i===3){
    for(let j=0;j<355;j++){
      let x=rr(-6.2,6.2),z=rr(-3.6,5.21);
      if((i===0&&x< -2.5||i===3&&x>1.31)&&z<2.9)continue;
      let c=pick(i===1?[0xfdea99,0xe0a559,0xe8b761,0xffdd87]:[0x79ba4b,0xc6eb66,0x62bd53,0xb4e662]);
      let l=rr(.03,.145);
      orb(details,c,x,.006,z,l,.014,l*.455,6).rotation.y=rand()*PI;
      if(j%3===0){
       for(let k=-1;k<=1;k++)bar(details,c,[x,.012,z],[x+l*k*.667,l*(k===0?1.65:1.23),z-.055],l*.206,.002,4);
      }
    }
   }
   if(i===0||i===4){
    for(let j=0;j<4;j++){
     let butterfly=joint(details),wings=[],c=pick(i===0?[0xffad22,0x2efbeb,0xf8579a]:[0x7fffff,0xffdb2c]);
     orb(butterfly,coal,0,0,0,.024,.118,.025,8);
     for(let d of [-1,1]){
      let wing=joint(butterfly);wings.push(wing);
      orb(wing,navy,d*.111,.06,0,.104,.164,.018,11).rotation.z=-d*.713;
      orb(wing,c,d*.117,.068,0,.081,.131,.024,11,lit).rotation.z=-d*.713;
      orb(wing,c,d*.078,-.047,0,.066,.079,.023,9,lit);
      orb(wing,white,d*.156,.133,.016,.021,.027,.022,6,lit)
     }
     ambient.push(t=>{
      let a=j*4+t*1.05;
      butterfly.position.set((j%2?-1:1)*(3.21+1.147*cos(a*.79)),1.431+.71*sin(a*1.3)+.191*sin(a*4.23),1.035+1.58*sin(a*.5));
      butterfly.rotation.z=.366*sin(a*3);butterfly.rotation.x=.591*sin(a*2);
      wings[0].rotation.y=sin(a*21)*.99;wings[1].rotation.y=-sin(a*21)*.99
     })
    }
   }
   if(i===3){
    for(let j=0;j<30;j++){
     let petal=joint(details),x=rr(-5.6,5),z=rr(-2.33,3.74);
     orb(petal,0xffabc2,0,0,0,.065,.029,.041,7);
     ambient.push(t=>{
       let u=(t*.132+j*.19)%1;
       petal.position.set(x+.47*sin(t+j*8),5.9-5.89*u,z+u*.84);petal.rotation.set(t*2.99,j+t*1.421,t*1.65)
     })
    }
   }
   if(i===2){
    const bubble=texture(96,96,c=>{
      let g=c.createRadialGradient(47,47,6,47,47,46);
      g.addColorStop(0,'#abffff06');g.addColorStop(.71,'#bbffff19');g.addColorStop(.94,'#83fcffab');g.addColorStop(1,'#d2ffff00');
      c.fillStyle=g;c.fillRect(0,0,96,96);
      c.beginPath();c.arc(48,48,34,PI*1.09,PI*1.47);c.strokeStyle='#ffffffcd';c.lineWidth=6;c.stroke()
    });
    for(let j=0;j<23;j++){
     let o=sprite(p,bubble,0,0,0,rr(.118,.431)),x=rr(-5.5,4.2),z=rr(-1.8,3.5);
     ambient.push(t=>{
      let age=(t*.267+j*.474)%1;
      o.position.set(x+.176*sin(t*3.24+j),.02+age*4.4,z);o.material.opacity=.95*(1-smooth((age-.57)/.43))
     })
    }
   }
   if(i===5){
    const swimmer=critters[critters.length-1];
    for(let j=0;j<14;j++){
     let drop=joint(details);orb(drop,j%3===0?0xb3feff:0xf6ffff,0,0,0,.045,.083,.045,7,lit);
     ambient.push(t=>{
      let s=t+3*1.67,v=(s*4.15+PI*.2+j*.129)%TAU/TAU,h=4*v*(1-v);
      let x=-.75+2.671*sin((s-v*1.515)*.92);
      drop.position.set(x+.78*sin(j*1.933)*v,.046+h*(.26+j*.036),3.22+.37*sin(s*1.84)+.66*cos(j*1.933)*v);
      drop.scale.setScalar((1-v)*1.22);drop.rotation.z=.24*sin(j)
     })
    }
   }
   bake(details)
 }
}


const flourishes=[];
const petalStamp=texture(128,128,c=>{
 c.translate(64,64);c.fillStyle='#ff7994';
 for(let i=0;i<5;i++){
  c.rotate(TAU/5);c.beginPath();c.ellipse(0,-30,18,29,0,0,TAU);c.fill();
 }
 c.beginPath();c.arc(0,0,19,0,TAU);c.fillStyle='#ffea6e';c.fill()
});
function surprise(a){
 if(a.i%2)return;
 let pos=a.root.getWorldPosition(V()),start=clockTime;
 if(a.i===0){
  a.blossoms.forEach((flower,k)=>{
   let point=flower.getWorldPosition(V());
   for(let j=0;j<12;j++){
    let r=rr(.47,1.41),an=rr(0,TAU),drop=rr(1.3,2.52),w=rr(.091,.239);
    let o=sprite(scene,j%3===0?petalStamp:stamps.star,...point.toArray(),w);
    flourishes.push({o,start,duration:rr(.97,1.89),animate:u=>{
     let x=an+1.83*u;
     o.position.copy(point).add(V(r*sin(x)*u*1.91,u*2.81-u*u*drop*1.81,r*cos(x)*u*1.91));
     o.material.rotation=x;o.material.opacity=1-smooth((u-.56)/.44);o.scale.setScalar(w*(1+.4*sin(PI*u)))
    }})
   }
  });
  [784,987.77,1174.66,1568].forEach((f,j)=>chime(f,1,.033,f,j*.097))
 }else{
  let ray=a.i===2;
  if(ray)pos=a.ring.getWorldPosition(V());
  else pos.y+=.076;
  for(let j=0;j<3;j++){
    let o=mesh(scene,new T.TorusGeometry(1,.013,6,56),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:ray?0xffeb92:j%2?0x69ffff:0xe8ff65}));
    o.rotation.x=PI/2;o.position.copy(pos);
    flourishes.push({o,start:start+j*.209,duration:1.218,animate:u=>{
      o.visible=u>=0;
      o.scale.setScalar((ray?.63:.75)+(ray?1.28:2.58)*u);
      o.position.y=pos.y+(ray?u*1.874:sin(PI*u)*.149);o.material.opacity=1-u*u;
    }})
  }
  for(let j=0;j<24;j++){
   let x=j*TAU/24,y=rr(.41,1.17);
   let o=sprite(scene,stamps.star,...pos.toArray(),rr(.161,.35),ray?0xffef9b:0xa9fff7);
   flourishes.push({o,start,duration:rr(.8,1.59),animate:u=>{
    let r=ray?.64+1.57*u:2.73;
    o.position.copy(pos).add(V(r*sin(x+u),y*u*1.83,r*cos(x+u)));
    o.material.opacity=1-u*u
   }})
  }
  if(ray)chime(186,.79,.12,517);
  else [165,330,660,1320].forEach((f,k)=>chime(f,.23,.048,f*1.97,k*.071,'triangle'))
 }
}
ambient.push(t=>{
 for(let j=flourishes.length-1;j>=0;j--){
   let {o,animate,start,duration}=flourishes[j],u=(t-start)/duration;
   if(u<1)animate(u);
   else{o.removeFromParent();if(o.isMesh)o.geometry.dispose();o.material.dispose();flourishes.splice(j,1)}
 }
});

