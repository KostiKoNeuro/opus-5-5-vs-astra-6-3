'use strict';
const records=[
 {name:'Bloomtail',planet:'Flora IX',diet:'Sunfruit & nectar',risk:'Sleep-inducing pollen',detail:'Its three tails collect sunlight all day. At dusk, they open like flowers and scatter enough pollen to put a shuttle crew to sleep.',habit:'Watch the little one copy the adult’s pounce. The green bulbs on their heads twitch when a neighbor calls.',food:'Sunfruit',color:'#ffc751'},
 {name:'Giraffe',planet:'Earth',diet:'Leaves & tender shoots',risk:'Powerful kicks',detail:'A long tongue helps a giraffe pluck leaves from between acacia thorns. No two giraffes have the same pattern of patches.',habit:'Look for the calf between bites. The adults keep their heads high to listen for the next call across the park.',food:'Acacia leaves',color:'#ffca5d'},
 {name:'Cloudray',planet:'Pelagos',diet:'Floating bubble kelp',risk:'Lifts you off your feet',detail:'Cloudrays swim in the air above a warm reef. The golden ring is a gravity organ. One excited calf can float a whole bus of visitors.',habit:'Watch the wing tips as a ray banks. Its calf follows the air currents in the adult’s wake.',food:'Bubble kelp',color:'#73eceb'},
 {name:'Giant panda',planet:'Earth',diet:'Bamboo shoots',risk:'Bone-crushing bite',detail:'A panda’s extra wrist bone works like a thumb, helping it hold on to bamboo while its powerful jaws split the stalk.',habit:'Watch the cub while the adult eats. After a few sways, the cub tries a full roll.',food:'Bamboo',color:'#90e9a3'},
 {name:'Voltpod',planet:'Zyra B',diet:'Charged geodes',risk:'Throws sparks when happy',detail:'Eight tentacles pick up static from the crystal floor. Loose rocks hover around a charged Voltpod until a spark jumps between its horns.',habit:'Look up at the crown when it hops. A bright flash overhead means it just got a little too excited.',food:'Geode',color:'#d1a1ff'},
 {name:'Penguin',planet:'Earth',diet:'Fish & small crustaceans',risk:'Sharp beak',detail:'These rockhoppers move from ledge to ledge on two feet. Under water, their flippers work much like a bird’s wings in the air.',habit:'Keep an eye on the front of the pool. One swimmer races past the colony and leaps out for air.',food:'Fish',color:'#98deff'}
];
const pad=n=>String(n).padStart(2,'0');
const icons={
 alien:'M3 9C3 3 8 1 12 1S21 3 21 9Q21 16 12 23Q3 16 3 9Z M5.5 9Q11 10 11 15Q6 15 5.5 9Z M18.5 9Q13 10 13 15Q18 15 18.5 9Z',
 planet:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z M4.2 12C-7 23 18 14 22 7Q24 4 18 6',
 leaf:'M4 18Q-1 5 21 3Q22 21 6 19 M2 22L14 10',
 alert:'M10.5 3Q12 1 13.5 3L23 19Q23.5 21 21 21H3Q.5 21 1 19Z M12 9V14 M12 17V17.3',
 earth:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z M2 12H22 M12 2Q2 12 12 22Q22 12 12 2',
};
function signTexture(i){
 const d=records[i],alien=i%2===0;
 return texture(1024,927,(c,w,h)=>{
   function box(x,y,a,b,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,a,b,r);c.fill()}
   let bg=c.createLinearGradient(0,0,w*.45,h);bg.addColorStop(0,'#173d51');bg.addColorStop(1,'#0c2336');
   box(0,0,w,h,74,bg);
   const accent=alien?'#ffcd53':'#89f8c5';
   function icon(name,x,y,size,color,filled=false){
    c.save();c.translate(x,y);c.scale(size/24,size/24);
    c.lineJoin='round';c.lineCap='round';c.lineWidth=2.14;c.strokeStyle=c.fillStyle=color;
    let path=new Path2D(icons[name]);
    if(filled)c.fill(path,'evenodd');else c.stroke(path);
    c.restore()
   }
   function write(str,x,y,size,color,title=false,width=900){
    c.fillStyle=color;c.font=title?'700 '+size+'px Fredoka, Arial':'800 '+size+'px Nunito, Arial';
    c.fillText(str,x,y,width)
   }
   box(67,56,279,80,40,accent);icon(alien?'alien':'earth',90,70,51,'#102636',alien);
   write(alien?'ALIEN':'EARTH',156,113,47,'#112844');
   write('HABITAT  '+pad(i+1),w-377,116,45,'#a8c5ce');
   write(d.name,59,301,148,'#fff9e9',true,901);
   box(70,354,884,4,2,'#547083');
   [['planet','HOME PLANET',d.planet,'#61ebfc'],['leaf','DIET',d.diet,'#b4ef89'],['alert','DANGER',d.risk,'#ff9b77']].forEach(([glyph,label,value,color],k)=>{
    let y=415+k*169;
    icon(glyph,71,y+12,89,color);
    write(label,204,y+28,39,color);
    write(value,201,y+111,70,'#fffaf2',false,759)
   })
 })
}
function installSigns(){
 for(let i=0;i<6;i++){
   const p=group(pens[i],2.976,1.986,3.707);p.rotation.y=-.414;
   let w=2.468,h=w*927/1024;
   for(let d of [-1,1]){
    cyl(p,navy,d*.788,-1.324,0,.087,.14,1.484,12);
    cyl(p,white,d*.788,-1.547,0,.126,.129,.567,12);
    cyl(p,gold,d*.788,-1.316,0,.141,.141,.117,12);
   }
   roundBox(p,navy,0,0,-.058,w+.235,h+.235,.24,.279);
   roundBox(p,0xffedc1,0,0,.046,w+.148,h+.148,.169,.255);
   roundBox(p,navy,0,0,.127,w+.028,h+.028,.045,.192);
   bake(p);
   const surface=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:signTexture(i),alphaTest:.48,fog:false}),0,0,.156);
   surface.userData.index=i;signs.push(surface);
 }
}
let spread=0;
const book=by('book');
function showPage(i){
 spread=(i+6)%6;
 let d=records[spread];
 book.style.setProperty('--tint',d.color);
 by('tag').textContent=(spread%2?'Earth':'Alien')+'  /  Habitat '+pad(spread+1);
 by('species').textContent=d.name;
 by('story').textContent=d.detail;
 by('what').textContent=d.habit;
 by('facts').innerHTML=[['planet','Home planet',d.planet],['leaf','Diet',d.diet],['alert','Danger',d.risk]].map(([type,label,value])=>'<div><svg viewBox="0 0 24 24"><path d="'+icons[type]+'"/></svg><div><small>'+label+'</small>'+value+'</div></div>').join('');
 by('counter').textContent=pad(spread+1)+' / 06';
}
function guide(i){showPage(i);book.showModal()}
by('guide').onclick=()=>guide(current);
by('prev').onclick=()=>showPage(spread-1);
by('next').onclick=()=>showPage(spread+1);
by('visit').onclick=()=>{book.close();go(spread)};
by('close').onclick=()=>book.close();
book.onclick=e=>{if(e.target===book)book.close()};

