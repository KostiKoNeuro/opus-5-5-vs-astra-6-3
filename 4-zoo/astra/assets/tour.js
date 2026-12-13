'use strict';
let current=0,seconds=0,free=false,paused=false,prevTime=0,yaw=0,pitch=0,walk=0;
const portrait=()=>matchMedia('(max-aspect-ratio:1/1) and (min-height:550px)').matches;
let pocketIndex=-1;
by('pocket').onclick=()=>guide(current);
const held=new Set(),stick={x:0,y:0},ray=new T.Raycaster();
const stops=records.map((d,i)=>{
 let btn=document.createElement('button');btn.innerHTML='<b></b>';
 btn.title=d.name;btn.setAttribute('aria-label','Visit '+d.name);btn.onclick=()=>go(i);
 by('stops').appendChild(btn);return btn.firstChild;
});
function sync(){
 document.body.classList.toggle('free',free);
 document.body.classList.toggle('stop',paused);
 by('tourLabel').textContent=paused?'Paused':'Auto tour';
 by('pause').title=(paused?'Resume':'Pause')+' tour (Space)';
 by('pause').setAttribute('aria-label',(paused?'Resume':'Pause')+' tour');
 by('mode').lastChild.textContent=free?'Auto tour':'Free walk';
}
function go(i){
 seconds=i*10+.7;current=i;free=false;paused=false;sync()
}
function toggle(){
 free=!free;
 held.clear();
 if(free){
  let v=camera.getWorldDirection(V());yaw=atan2(v.x,-v.z);pitch=Math.asin(v.y)
 }
 sync()
}
function pause(){paused=!paused;sync()}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setPixelRatio(min(devicePixelRatio,1.6,sqrt(2304000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);
}
by('mode').onclick=toggle;by('pause').onclick=pause;
by('feed').onclick=()=>feed();
by('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){by('full').hidden=true}
};
addEventListener("resize",resize);
addEventListener("blur",()=>held.clear());
document.addEventListener("visibilitychange",()=>prevTime=0);
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(book.open){
   if(e.key==='ArrowLeft')showPage(spread-1);
   if(e.key==='ArrowRight')showPage(spread+1);
   if(e.code==='KeyG')book.close();
   return
 }
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
 held.add(e.code);if(e.repeat)return;
 if(e.code==='KeyC')toggle();
 if(e.code==='KeyF')feed();
 if(e.code==='KeyG')guide(current);
 if(!free&&e.code==='Space')pause();
 if(!free&&e.code==='ArrowRight')go((current+1)%6);
 if(!free&&e.code==='ArrowLeft')go((current+5)%6);
 if(e.code.startsWith('Digit')&&Number(e.key)>=1&&Number(e.key)<=6)go(Number(e.key)-1);
});
addEventListener('keyup',e=>held.delete(e.code));
let pointer=null;
by('zoo').onpointerdown=e=>{
 if(pointer)return;
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};by('zoo').setPointerCapture(e.pointerId);
};
by('zoo').onpointermove=e=>{
 if(pointer&&e.pointerId===pointer.id){
   let dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
   pointer.d+=abs(dx)+abs(dy);pointer.x=e.clientX;pointer.y=e.clientY;
   if(free){yaw+=dx*.00455;pitch=clamp(pitch-dy*.00455,-1.21,1.12)}
 }
};
by('zoo').onpointerup=e=>{
 if(!pointer||e.pointerId!==pointer.id)return;
 if(pointer.d<9){
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-2*e.clientY/innerHeight},camera);
   let hits=ray.intersectObjects([...signs.filter(o=>o.parent.visible),...critters.map(a=>a.root)],true);
   if(hits.length&&hits[0].distance<21){
    let o=hits[0].object;
    if(signs.includes(o))guide(o.userData.index);
    else{
     while(o&&!o.userData.animal)o=o.parent;
     if(o)feed(o.userData.animal)
    }
   }
 }
 pointer=null
};
by('zoo').onpointercancel=()=>pointer=null;
function joystick(e){
 let r=by('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 let n=max(32,Math.hypot(x,y));stick.x=x/n;stick.y=-y/n;
 by('stick').firstElementChild.style.transform='translate('+stick.x*31+'px,'+(-stick.y*31)+'px)';
}
by('stick').onpointerdown=e=>{by('stick').setPointerCapture(e.pointerId);joystick(e)};
by('stick').onpointermove=e=>{if(by('stick').hasPointerCapture(e.pointerId))joystick(e)};
by('stick').onlostpointercapture=()=>{stick.x=stick.y=0;by('stick').firstElementChild.style.transform=''};
const heights=[1.98,2.533,2.16,1.893,2.112,1.96];
function tour(){
 let i=Math.floor(seconds/10),s=seconds-i*10;
 let u=clamp((s-6.27)/3.73),m=smooth(u);
 let angle=step*(i+m),q=seconds-10*i-m*10;
 let offset=(q-3.12)*.029;
 let a=angle+offset;
 let mobile=portrait();
 let tight=mobile?-.25:clamp((1.53-camera.aspect)*1.42);
 let radius=10.655+.485*sin(q*.613)-8.25*m*(1-m)-tight*1.73;
 let y=2.674+.154*cos(q*.868)+1.472*m*(1-m)+.051*sin(seconds*PI*2)*(.22+3.11*m*(1-m));
 camera.position.set(radius*sin(a),y,-radius*cos(a));
 let aim=angle+.312*m*(1-m)+.0045*cos(s*.63);
 let h=mix(heights[i],heights[(i+1)%6],m)-.96*m*(1-m);
 if(mobile){aim-=.042;h-=1.061}
 let p=V(RAD*sin(aim),h,-RAD*cos(aim));
 camera.lookAt(p);
 current=(i+(m>.52?1:0))%6;
 let time=pad(Math.floor(seconds/60))+':'+pad(Math.floor(seconds)%60);
 if(by('elapsed').textContent!==time)by('elapsed').textContent=time;
 stops.forEach((b,i)=>b.style.width=clamp((seconds-i*10)*.1)*100+'%');
 return a
}
function stroll(dt){
 const key=k=>Number(held.has(k));
 yaw+=(key('ArrowRight')-key('ArrowLeft'))*1.72*dt;
 pitch=clamp(pitch+(key('KeyR')-key('KeyV'))*dt,-1.18,1.22);
 let x=key('KeyD')-key('KeyA')+stick.x,z=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')+stick.y;
 let speed=(held.has('ShiftLeft')?6.72:3.81)*dt/max(1,Math.hypot(x,z));
 let p=camera.position;
 p.x+=(sin(yaw)*z+cos(yaw)*x)*speed;p.z+=(-cos(yaw)*z+sin(yaw)*x)*speed;
 let r=Math.hypot(p.x,p.z),n=clamp(r,5.92,14.49)/r;
 p.x*=n;p.z*=n;
 for(let g of visitors){
   let anchor=g.userData.anchor,dx=p.x-anchor.x,dz=p.z-anchor.z;
   let gap=.47*g.scale.x+.222,dist=Math.hypot(dx,dz);
   if(dist<gap){
    p.x=anchor.x+gap*dx/max(.001,dist);
    p.z=anchor.z+gap*dz/max(.001,dist)
   }
 }
 r=Math.hypot(p.x,p.z);n=clamp(r,5.92,14.49)/r;
 p.x*=n;p.z*=n;
 walk+=Math.hypot(x,z)*speed*2.7;
 p.y=mix(p.y,2.04+.038*sin(walk),clamp(dt*4.1));
 camera.rotation.order='YXZ';camera.rotation.set(pitch,-yaw,0);
 let a=atan2(p.x,-p.z),best=-Infinity;
 for(let i=0;i<6;i++){
   let v=pens[i].getWorldPosition(V()).sub(p),dist=v.length();
   let score=v.normalize().dot(camera.getWorldDirection(V()))-dist*.067;
   if(score>best){best=score;current=i}
 }
 return a;
}
function draw(dt){
 if(!free&&!paused&&!book.open)seconds=(seconds+dt)%60;
 let a=free?stroll(book.open?0:min(.09,dt)):tour();
 let narrow=!free&&portrait();
 for(let sign of signs)sign.parent.visible=!narrow;
 if(narrow&&pocketIndex!==current){
   let data=records[current];
   by('pocket').innerHTML='<strong>'+data.name+'</strong>'+[['planet',data.planet],['leaf',data.diet],['alert',data.risk]].map(([icon,value])=>'<span><svg viewBox="0 0 24 24"><path d="'+icons[icon]+'"/></svg>'+value+'</span>').join('');
   pocketIndex=current;
 }
 let fov=free?65:max(narrow?59:52,2*Math.atan((narrow?.391:.73)/camera.aspect)*180/PI);
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
 let x=sin(a),z=-cos(a);
 sky.position.copy(camera.position);
 sun.target.position.set(x*16.5,0,z*16.5);
 sun.position.set(x*5+z*14,23,z*5-x*14);
 fill.position.set(-z*11+x*8,8,x*11+z*8);
 by('feed').classList.toggle('busy',feedTimer>clockTime);
 clockTime+=dt;
 animateLife(clockTime,min(.16,dt));music();
 renderer.render(scene,camera)
}
function frame(now){
 let dt=prevTime?(now-prevTime)*.001:0;prevTime=now;
 if(dt<0)dt=0;
 draw(dt);requestAnimationFrame(frame)
}
async function start(){
 resize();
 await Promise.all([document.fonts.load('700 60px Fredoka'),document.fonts.load('800 60px Nunito')]).catch(()=>{});
 park();installSigns();populate();wildlife();habitatDetails();sync();draw(0);
 requestAnimationFrame(()=>{
   by('opening').style.opacity=0;setTimeout(()=>by('opening').remove(),460);
   document.body.dataset.ready='yes';
   requestAnimationFrame(frame)
 })
}
start().catch(e=>{console.error(e);by('opening').lastElementChild.textContent='The park could not open. '+e.message});

