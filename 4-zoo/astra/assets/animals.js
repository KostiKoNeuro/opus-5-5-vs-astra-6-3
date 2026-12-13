'use strict';
const milk=0xfff0ce,coal=0x211835;
function eye(p,x,y,z,r,eyes,iris=0x643245){
 const e=joint(p,x,y,z);eyes.push(e);
 orb(e,0x29162b,0,0,0,r*.96,r*1.13,r*.65,22);
 orb(e,[iris,0x271736],0,-r*.06,r*.18,r*.84,r*.96,r*.52,20);
 orb(e,0x181126,0,.11*r,r*.48,r*.68,r*.81,r*.31,18);
 orb(e,0xfffefa,-r*.28,r*.4,r*.765,r*.29,r*.29,r*.12,12,lit);
 orb(e,0xfffaed,r*.39,-r*.24,r*.74,r*.108,r*.108,r*.08,10,lit);
 return e;
}
function grin(p,x,y,z,w,c=coal){
 sweep(p,c,[[x-w,y+.03,z-.03],[x-w*.57,y-w*.28,z],[x,y-w*.36,z+.01],[x+w*.5,y-w*.28,z],[x+w,y+.03,z-.03]],[.012,w*.092,w*.092,w*.09,.012],7,11)
}
function padFoot(p,c,x,y,z,s){
 orb(p,c,x,y,z,s,s*.68,s*1.27);
 for(let j=-1;j<=1;j++)orb(p,c,x+j*s*.48,y-s*.12,z+s*.89,s*.39,s*.41,s*.48,10);
}
function spot(p,c,x,y,z,s){orb(p,c,x,y,z,s,s,.025,9)}
function begin(i,x,y,z,scale,baby=false){
 let root=group(pens[i],x,y,z);root.scale.setScalar(scale);
 let body=joint(root);return {i,root,body,eyes:[],baby,x,y,z,scale,age:rand()*TAU,lastCall:-1,meal:null,respond:0,noticed:0,wasNear:false};
}
function finish(a,w,d){
 a.shadow=shadow(pens[a.i],a.x,a.y+.024,a.z,w*a.scale,d*a.scale,.52);
 bake(a.root);a.root.userData.animal=a;
 critters.push(a);return a
}
function bloomtail(baby=false){
 const a=baby?begin(0,.91,0,1.24,.515,true):begin(0,-1.61,0,.301,1.086);
 const {root,body:b,eyes}=a;
 const fur=[0xdc392b,0xff9232],dark=0x9b3131,tip=[0xffcc66,0xfff6b8],red=0xe74223,leaf=0x079786;
 orb(b,fur,0,1.29,-.17,.914,.98,1.13,28);
 orb(b,milk,0,1.35,.4,.71,.81,.635,24);
 const legs=[],tails=[],ears=[],stems=[];
 for(let side of [-1,1]){
  for(let back of [false,true]){
   let l=joint(b,side*(back?.65:.51),1.26,back?-.69:.38);legs.push(l);
   orb(l,fur,0,-.34,0,back?.42:.294,.556,.36);
   orb(l,[0x652136,0xb93826],0,-.829,.017,.233,.372,.267);
   padFoot(l,milk,0,-1.045,.113,.302);
  }
 }
 // Three thick, curling plumes with a different petal in the heart of each.
 for(let k=-1;k<=1;k++){
  let t=joint(b,k*.32,1.31,-1);tails.push(t);
  t.rotation.y=k*-.62;
  let x=k===0?1:k;
  let pts=[[0,0,0],[x*.83,-.12,-.76],[x*1.73,.27,-1.14],[x*2.14,1.31,-1.03],[x*2.05,2.08,-.84],[x*1.75,2.59,-.72]];
  if(k===0)pts=[[0,0,0],[.28,.48,-.8],[.62,1.33,-1.2],[.79,2.04,-1.43],[.65,2.8,-1.65],[.21,3.46,-1.63]];
  sweep(t,[0xc32c36,0xff9e18],pts,[.28,.39,.58,.64,.46,0],16,22);
  let v=pts[3],end=pts[5];
  sweep(t,[0xffd74b,0xfff4a1],[v,pts[4],end,[end[0]-x*.18,end[1]+.24,end[2]]],[.65,.482,.185,.001],16,15);
  let collar=group(t,...pts[3]);collar.rotation.z=x*-.178;
  for(let j=0;j<8;j++){
    let g=group(collar);g.rotation.y=j*PI/4;
    orb(g,[0xfb682a,0xffb12c],0,.011,.423,.242,.392,.256,13)
  }
  let flowerTop=group(t,...end);flowerTop.rotation.z=x*.45;
  (a.blossoms??=[]).push(joint(flowerTop,0,.395,.126));
  for(let side of [-1,1]){
    orb(flowerTop,[leaf,0x42f6ab],side*.119,.09,0,.174,.48,.12,14).rotation.z=-side*.58;
  }
  orb(flowerTop,0xffda3d,0,.29,0,.153,.32,.15);
  for(let j=0;j<6;j++){
    let petal=group(flowerTop,0,.389,0);petal.rotation.z=j*PI/3;
    orb(petal,[0xff2e73,0xff9783],0,.211,0,.148,.259,.126,11);
  }
  orb(flowerTop,0xffca33,0,.394,.116,.189,.198,.112,13);
  glow(flowerTop,0xff720f,0,.385,.19,.872,.22);
 }
 // Ruff and head.
 for(let j=0;j<12;j++){
  let g=group(b,0,1.75,0);g.rotation.y=j*TAU/12;
  orb(g,tip,0,0,.69,.32,.276,.41,14).rotation.x=.24;
 }
 let head=a.head=joint(b,0,2.31,.6);
 orb(head,[0xfb4925,0xffa830],0,.217,.018,1.23,1.031,1.02,36);
 for(let side of [-1,1]){
   let e=joint(head,side*.765,.86,-.103);ears.push(e);e.rotation.z=-side*.55;
   sweep(e,[0xd53729,0xffa22b],[[0,-.25,0],[0,.39,0],[side*.06,.87,0],[side*.21,1.52,-.08]],[.26,.456,.33,.009],18,14,mat,.7);
   orb(e,0x982444,.019*side,.539,.283,.292,.644,.146,22).rotation.z=-side*.13;
   orb(e,[0xfd6969,0xffb575],.025*side,.52,.372,.205,.455,.09,16).rotation.z=-side*.17;
   for(let k=0;k<3;k++)orb(e,milk,(k-1)*.112,.257,.43,.088,.256-.047*abs(k-1),.065,11).rotation.z=(1-k)*.44;
   orb(e,[0x713047,0x592341],side*.16,1.27,-.056,.141,.39,.105,12).rotation.z=-side*.24;
   let st=joint(head,side*.327,1.04,.022);stems.push(st);
   sweep(st,0x714337,[[0,0,0],[side*.025,.32,0],[side*.19,.53,.065],[side*.27,.73,.03]],[.063,.047,.041,.04],9,8);
   orb(st,0x1bd3a3,side*.275,.76,.03,.144,.182,.144);
   orb(st,0xb7ff9f,side*.275,.8,.066,.124,.155,.138,14,lit);
   glow(st,0x58ff99,side*.275,.832,.153,.84,.49);
   for(let j=0;j<3;j++){
    let g=group(head,side*(.87+j*.027),.045-j*.13,.35-j*.056);
    sweep(g,tip,[[0,0,0],[side*.27,.016,0],[side*(.59-j*.025),.21-j*.133,-.11]],[.33,.217,.004],10,8)
   }
   orb(head,[0xffdaa0,0xfff6d8],side*.51,-.078,.624,.624,.446,.352,24).rotation.z=side*.29;
   let eyeObj=eye(head,side*.555,.327,.924,.205,eyes,0x8e582d);eyeObj.rotation.y=.36*side;
   orb(head,milk,side*.59,.693,.806,.203,.09,.057).rotation.z=-side*.18;
   orb(head,0xff8d6e,side*.778,-.004,.927,.166,.069,.035,14).rotation.y=side*.37;
   for(let k=0;k<3;k++)spot(head,milk,side*(.774+.093*k),.197+.062*k,.807-.085*k,.036);
   orb(head,milk,side*.16,-.027,.995,.317,.246,.208,18);
 }
 for(let j=-1;j<=1;j++){
  let g=group(head,j*.169,.902,.706);
  orb(g,red,0,0,0,.071,j===0?.289:.16,.081,15).rotation.x=-.84;
 }
 orb(head,coal,0,.096,1.203,.152,.093,.086,16);
 orb(head,0xffffff,-.044,.132,1.278,.047,.014,.01,8,lit);
 let jaw=a.jaw=joint(head,0,-.173,1.136);
 orb(jaw,0x6a2036,0,0,0,.142,.138,.041,14);
 orb(jaw,0xff6b7b,0,-.048,.026,.093,.081,.032,12);
 for(let d of [-1,1])grin(head,.11*d,-.069,1.196,.115);
 a.mouth=joint(head,0,-.13,1.32);
 a.move=(t,u)=>{
  let m=t+(baby?2:0),hop=pow(max(0,sin(m*2.87)),4);
  let walk=.5+.5*sin(m*1.18);
  root.position.x=a.x+sin(m*.78)*(baby?.34:.5);
  root.position.z=a.z+sin(m*1.1)*.47;
  root.rotation.y=(baby?-.49:.41)+cos(m*.78)*.39;
  b.position.y=.008+.02*sin(m*3.42)+hop*(baby?.26:.043)+u.bounce*.23;
  b.rotation.x=.03*sin(m*3.5);
  legs.forEach((l,k)=>{
    let phase=m*5.5+(k===0||k===3?PI:0);
    l.rotation.x=.14*sin(phase)*(.56+walk);
    l.position.y=1.235+.143*max(0,cos(phase))-.024*abs(sin(phase));
  });
  tails.forEach((o,k)=>{
   o.rotation.z=.127*sin(m*2.12+k)+.15*hop;
   o.rotation.y=(1-k)*.47+.18*cos(m*1.36+k);
   o.rotation.x=.084*sin(m*1.82+k)+.2*u.sing;
  });
  ears.forEach((o,k)=>o.rotation.z=(1-k*2)*(.52+.1*sin(m*2)+.38*pow(abs(sin(m*2+k)),18)-u.sing*.18));
  stems.forEach((o,k)=>o.rotation.z=.13*sin(m*3.4+k));
  head.rotation.set(.062*sin(m*2.3)+u.nod,u.look+.082*sin(m*.91),.088*sin(m*1.87)+.21*u.hi);
  jaw.scale.y=.4+u.open+.33*sin(m*2.9);
 };
 return finish(a,3.38,2.91)
}
// Seamless, irregular russet patches painted onto the giraffe's skin.
function spots(g,cols,rows){
 const tex=texture(768,768,(c,w,h)=>{
  const base=c.createLinearGradient(0,0,0,h);base.addColorStop(0,'#ffd367');base.addColorStop(.8,'#ffbd50');base.addColorStop(1,'#ffd68a');
  c.fillStyle=base;c.fillRect(0,0,w,h);
  let cells=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   cells.push([i+(j%2)*.5+rr(-.164,.164),j+rr(-.142,.142)])
  }
  c.scale(w/cols,h/rows);
  for(let [x,y] of cells){
   let points=[];
   for(let k=0;k<12;k++){
    let u=cos(TAU*k/12),v=sin(TAU*k/12),r=.62;
    for(let [ox,oy] of cells){
     let a=ox-x,b=oy-y;
     a-=cols*Math.round(a/cols);b-=rows*Math.round(b/rows);
     if(a*u+b*v>0)r=min(r,.5*(a*a+b*b)/(a*u+b*v))
    }
    points.push([x+.794*r*u,y+.85*r*v])
   }
   c.fillStyle=pick(['#ab4e23','#a6471e','#bc5421','#984020']);
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    c.save();c.translate(dx*cols,dy*rows);
    let p=points[11];c.beginPath();
    for(let k=0;k<=12;k++){
     let n=points[k%12],mid=[(p[0]+n[0])*.5,(p[1]+n[1])*.5];
     if(k===0)c.moveTo(...mid);else c.quadraticCurveTo(...p,...mid);
     p=n
    }
    c.closePath();c.fill();c.restore()
   }
  }
 });
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 g.material=new T.MeshLambertMaterial({map:tex});
}
function giraffe(baby=false){
 const a=baby?begin(1,1.27,0,-.48,.68,true):begin(1,-1.49,0,-.86,.98);
 const {root,body:b,eyes}=a;
 let fur=[0xec8e29,0xffca5c],patch=0x99431d,tail=joint(b,0,2.44,-1),legs=[],ears=[];
 sweep(tail,patch,[[0,0,0],[.12,-.4,-.35],[.13,-1,-.54]],[.071,.05,.038]);
 orb(tail,0x512433,.13,-1.1,-.54,.1,.3,.1);
 spots(orb(b,fur,0,2.24,0,.66,.748,1.24,34),13,7);
 orb(b,milk,0,1.914,.06,.55,.47,1.04);
 for(let d of [-1,1]){
  for(let k of [-1,1]){
   let g=joint(b,d*.353,2.09,k*.709);legs.push(g);
   spots(orb(g,fur,0,-.027,0,.281,.58,.313,18),5,5);
   cyl(g,fur,0,-.565,0,.197,.124,.92,10);
   orb(g,0xfaa53e,0,-1.083,0,.149,.18,.15);
   cyl(g,milk,0,-1.51,0,.114,.104,.82,10);
   cyl(g,0x4c2632,0,-1.948,.028,.117,.162,.287,10);

  }
 }
 let neck=joint(b,0,2.39,.649);
 spots(cyl(neck,fur,0,1.22,0,.222,.434,2.75,32),6,8);
 for(let j=0;j<10;j++){
  let y=j*.239+.28,r=.43-y*.077;
  orb(neck,0x853726,0,y,-r,.105,.184,.181,11);

 }
 let head=a.head=joint(neck,0,2.65,.056);
 orb(head,fur,0,.115,.036,.52,.59,.608,26);
 orb(head,fur,0,-.097,.428,.441,.407,.58);
 for(let d of [-1,1]){
   let e=joint(head,d*.334,.436,-.044);ears.push(e);
   orb(e,fur,d*.266,.143,0,.38,.162,.134).rotation.z=d*.54;
   orb(e,0xf98856,d*.277,.14,.081,.28,.092,.077).rotation.z=d*.54;
   bar(head,0xe69135,[d*.214,.456,0],[d*.31,.959,-.029],.097,.078);
   orb(head,0x703432,d*.31,.953,-.029,.131,.164,.131);
   eye(head,d*.342,.164,.465,.128,eyes).rotation.y=d*.41;
   orb(head,patch,d*.295,.412,.381,.117,.085,.1);
   orb(head,0xff9658,d*.382,-.029,.43,.114,.051,.038);
 }
 for(let j=-1;j<=1;j++)orb(head,patch,j*.093,.688,.1,.094,.23,.062,10).rotation.z=-j*.46;
 orb(head,0xffe4ad,0,-.158,.828,.481,.303,.427,24);
 for(let d of [-1,1])orb(head,0x82422e,d*.209,-.081,1.194,.054,.048,.047);
 let jaw=joint(head,0,-.318,.839);orb(jaw,0xf9d294,0,0,0,.4,.182,.33);
 grin(head,0,-.228,1.23,.21);
 a.mouth=joint(head,0,-.32,1.29);
 a.move=(t,u)=>{
  t+=baby?3:0;
  let eat=pow(max(0,sin(t*.88)),3),s=sin(t*.6);
  root.position.x=a.x+s*.71;root.position.z=a.z+.32+.49*cos(t*.58);
  root.rotation.y=(baby?-.51:-.637)+cos(t*.6)*.427-eat*.62;
  b.position.y=.012+.015*sin(t*3.4);
  neck.rotation.set(.263+.11*sin(t*1.58)+eat*.58-.1*u.hi,0,.13*cos(t*.9)+eat*.27);
  head.rotation.set(-neck.rotation.x+.17*sin(t*1.3)+u.nod,u.look-.28*eat,.13*sin(t*1.51));
  jaw.rotation.x=(.11+u.open*.13)*abs(sin(t*7.8));tail.rotation.z=.64*sin(t*2.35);
  ears.forEach((o,k)=>o.rotation.z=.22*sin(t*3+k));
  legs.forEach((l,k)=>{
   let m=t*3.4+(k===0||k===3?0:PI);
   l.rotation.x=.12*sin(m);
   l.position.y=2.078-b.position.y+.101*max(0,cos(m));
  });
 };
 return finish(a,2.65,4)
}


function cloudray(baby=false){
 const a=baby?begin(2,1,.04,1.59,.38,true):begin(2,-1.11,.04,-.66,1.1);
 const {root,body:b,eyes}=a;
 const blue=[0x4340bb,0x00d5f5],aqua=0x6dfff0,lip=[0xffafdc,0xfffbdb];
 let head=a.head=joint(b,0,.01,.22),fins=[],feelers=[];
 orb(head,blue,0,.03,.161,1.45,1.063,1.646,36);
 orb(head,lip,0,-.406,.38,1.297,.799,1.479,32);
 // A wide, smiling mouth and grooves along the lower jaw.
 let smile=joint(head,0,-.369,1.791);
 orb(smile,0x56215d,0,.021,0,.53,.173,.081,20);
 orb(smile,0xee6997,0,-.021,.029,.32,.099,.064,16);
 for(let d of [-1,1]){
  sweep(head,0x341443,[[0,-.417,1.84],[d*.43,-.361,1.819],[d*.85,-.221,1.505],[d*1.16,-.04,1.097]],[.048,.044,.046,.013],7,15);
  eye(head,d*.884,.074,1.437,.215,eyes,0x3966bd).rotation.y=d*.47;
  orb(head,0xff83af,d*1.044,-.093,1.26,.191,.061,.075).rotation.y=d*.76;
  let g=joint(head,d*.76,.694,.29);feelers.push(g);
  sweep(g,[0x116de4,0xffb629],[[0,0,0],[d*.36,.32,-.18],[d*.42,.67,-.42],[d*.38,.97,-.78]],[.189,.131,.08,.006],9,11);
  for(let j=0;j<9;j++){
    let k=j*.314,r=.117-(j%3)*.024;
    let x=1.28*sin(k),z=1.41*cos(k);
    orb(head,j%3?aqua:0xffdf7c,d*x,.52+.099*cos(k*6),.179+z,r,r*.8,r,10,lit);
  }
  for(let j=0;j<5;j++){
    let x=d*(.13+.186*j),s=sqrt(1-(x/1.35)**2);
    sweep(head,0xe795cf,[[x,-.584,1.44*s+.378],[x,-.85,1.22*s+.354],[x,-1.013*s,.93],[x,-1.049*s,-.14]],[.012,.022,.022,.009],6,10)
  }
  for(let k=0;k<2;k++){
   let fin=joint(b,d*(k?.9:1.03),k?-.136:.011,k?-.67:.57);fins.push(fin);
   if(k)fin.scale.set(.63,.73,.7);
   const g=grid(18,22,(u,v)=>{
     let f=pow(sin(PI*v),.68),x=2.79*v,z=(u-.54)*1.98*(f+.18)*(1-.47*v)-1.35*v*v;
     return [x*d,.21*sin(PI*v*1.12)+.7*v*v+.125*sin(u*PI),z]
   });
   let hue=new T.Color();
   mesh(fin,paint(g,(x,y,z,i)=>{
    let k=(i%19)/18;
    if(k>.934||k<.041)return 0xffeca4;
    return hue.set(0x018af0).lerp(new T.Color(0xef75fa),abs(x)/2.78);
   }),mat);
   for(let j=1;j<=5;j++){
     let v=j/6;orb(fin,aqua,d*v*2.72,.21*sin(PI*v*1.12)+.69*v*v+.12,-1.32*v*v,.081,.062,.19-.015*j,8,lit)
   }
  }
 }
 const tail=joint(b,0,0,-.426);
 sweep(tail,blue,[[0,0,0],[0,0,-.92],[0,.12,-1.8],[0,.64,-2.87],[0,.86,-3.31]],[1.21,.94,.58,.28,.164],18,22,mat,.81);
 for(let d of [-1,1]){
  let g=group(tail,0,.751,-3.21);g.rotation.x=.76;g.rotation.y=-d*.51;
  orb(g,[0x5262ef,0x55ebed],d*.636,0,0,.971,.147,.502,18);
  orb(g,aqua,d*1.32,.057,.043,.189,.061,.173,11,lit);
 }
 const crown=joint(head,0,1.46,.147);
 ring(crown,gold,0,0,0,.674,.082);
 ring(crown,0xffefa8,0,.075,0,.651,.025,lit);
 for(let j=0;j<4;j++)rock(crown,0xfff498,.83*sin(j*PI/2),0,.83*cos(j*PI/2),.061,.184,.06,0,lit);
 glow(crown,0xffb43f,0,.06,.13,1.9,.32);
 a.mouth=joint(head,0,-.278,2.133);a.ring=crown;
 a.move=(t,u)=>{
  t+=baby?2.3:0;
  root.position.x=a.x+(baby?.61:1.08)*sin(t*.71);root.position.z=a.z+.95*cos(t*.84);
  root.rotation.y=cos(t*.71)*.77+(baby?-.35:.24);
  b.position.y=2.27+.45*sin(t*1.85)+.33*sin(t*.53)+.43*u.bounce+.404*u.magic;
  b.rotation.z=.18*sin(t*1.43);
  head.rotation.set(u.nod-.11*cos(t*1.85),u.look*.29,.046*cos(t*1.17));
  tail.rotation.x=sin(t*1.97)*.42;tail.rotation.y=.24*sin(t*1.06);
  crown.rotation.y=t*.98+u.magic;crown.position.y=1.44+.092*cos(t*2.13)+.45*u.magic;
  smile.scale.y=.4+.24*sin(t*2.9)+u.open*1.09;
  fins.forEach((f,k)=>f.rotation.z=(k<2?-1:1)*(.52*cos(t*2.07-k%2*.54)-.061));
  feelers.forEach((g,k)=>g.rotation.z=.14*cos(t*2+k));
 };
 return finish(a,4.5,4)
}
function panda(baby=false){
 const a=baby?begin(3,1.23,0,.89,.632,true):begin(3,-1.54,0,.24,1.14);
 const {root,body:b,eyes}=a;
 const black=[0x141126,0x303045],coat=[0xf5dfcc,0xfffcf1],arms=[];
 orb(b,coat,0,1.09,0,1.12,1.127,1,28);
 orb(b,black,0,1.685,0,1.095,.751,1);
 orb(b,coat,0,1.045,.424,.839,.926,.69,26);
 let h=a.head=joint(b,0,2.45,.16);
 orb(h,coat,0,.124,0,1.236,1.119,1.079,36);
 for(let d of [-1,1]){
  let leg=group(b,d*.777,.485,.786);
  leg.rotation.y=d*.4;leg.rotation.x=-.28;
  orb(leg,black,0,0,0,.512,.491,.634,21);
  orb(leg,0x674355,0,-.066,.61,.202,.192,.043);
  for(let j=-1;j<=1;j++)spot(leg,0xa26469,j*.149,.172-.061*abs(j),.552,.064);
  let arm=joint(b,d*.91,1.76,.38);arms.push(arm);
  orb(arm,black,0,-.34,.399,.364,.632,.415,20).rotation.x=-.633;
  orb(arm,black,0,-.57,.726,.35,.377,.41,18);
  orb(h,black,d*.846,.944,-.08,.41,.4,.315,22);
  orb(h,0x564457,d*.846,.962,.148,.249,.244,.134,17);
  orb(h,black,d*.522,.147,.927,.31,.443,.117,21).rotation.set(.09,d*.4,d*.51);
  eye(h,d*.482,.151,1.035,.145,eyes,0xa46746).rotation.y=d*.32;
  orb(h,0xffad99,d*.779,-.176,.826,.166,.067,.056).rotation.y=d*.61;
 }
 orb(h,0xfff4da,0,-.174,1.019,.466,.331,.229,20);
 orb(h,ink,0,-.127,1.251,.151,.099,.07);
 let jaw=joint(h,0,-.322,1.236);
 orb(jaw,0x671e2f,0,0,0,.148,.117,.032,13);orb(jaw,0xff7887,0,-.04,.016,.091,.073,.031,12);
 grin(h,0,-.257,1.251,.148);
 const snack=joint(arms[0],.136,-.534,.809);snack.rotation.z=-1.01;
 cyl(snack,0x86ba32,0,0,0,.076,.075,2.16,10);
 for(let j=-1;j<2;j++)cyl(snack,0xbeea32,0,j*.61,0,.088,.089,.079,11);
 for(let j=0;j<6;j++)blade(snack,[0x268232,0x8fdc3a],0,-.6,0,.69,.115,j*1.02,rr(1.4,2.41));
 a.mouth=joint(h,0,-.314,1.303);
 a.move=(t,u)=>{
  t+=baby?1.8:0;
  let bite=.5+.5*sin(t*2.65),roll=baby?TAU*smooth((t%7-2)/1.7):0;
  if(baby)root.position.x=a.x+.63*cos(t*.92);
  root.rotation.y=(baby?-.57:.28)+.22*cos(t*.73);
  b.position.y=(baby?1.799-1.799*cos(roll)-.444*abs(sin(roll)):0)+-.025+.019*sin(t*2)+u.bounce*.14;
  b.position.x=baby?1.701*sin(roll):0;
  b.rotation.z=.053*sin(t*1.96)+roll;
  h.rotation.set(.14+.08*bite+u.nod,u.look*.78,.13*sin(t*1.51)-.08*bite+.111*u.hi);
  arms[0].rotation.set(-.54-bite*.46,.38,-.073-.14*bite);
  arms[1].rotation.set(.07-.5*u.hi,-.41,.073-.51*u.hi);
  jaw.scale.y=.72+.51*sin(t*8.71)+u.open;
  snack.rotation.x=-.18*cos(t*3)
 };
 return finish(a,4.28,3.4)
}
function voltpod(baby=false){
 const a=baby?begin(4,-3.5,.15,-.26,.51,true):begin(4,-.53,.15,-.07,1.148);
 const {root,body:b,eyes}=a;
 const shell=[0x6023b6,0xe46bfa],lime=0xd4ff53;
 let h=a.head=joint(b,0,1.768,0),tentacles=[],shards=[],ears=[];
 orb(h,shell,0,.088,0,1.32,1.235,1.202,36);
 orb(h,[0x702799,0xff95ce],0,-.547,.512,.972,.666,.742,26);
 for(let j=0;j<3;j++){
  let x=(j-1)*.64,y=j===1?.49:.064,z=j===1?1.102:1.01,r=j===1?.366:.29;
  let g=group(h,x,y,z);
  g.rotation.y=(j-1)*.55;
  orb(g,0x712096,0,.04,0,r*1.43,r*1.47,.244,18);
  orb(g,0xfaf79b,0,0,.112,r*1.27,r*1.35,.234,18);
  eye(g,0,-.019,.278,r*.848,eyes,0x0cba9b);
 }
 for(let d of [-1,1]){
  let e=joint(h,d*1.026,.356,-.165);ears.push(e);
  for(let j=0;j<3;j++){
   let f=group(e);f.rotation.z=-d*(.87+j*.39);
   sweep(f,[0x5b22bc,0x10f4db],[[0,0,0],[0,.47,0],[d*.07,1,-.239]],[.133,.224,0],8,7,mat,.64);
  }
  for(let j=0;j<3;j++)spot(h,0xffd956,d*(.701+.155*j),-.411+.057*j,1.106-.114*j,.049);
 }
 let jaw=joint(h,0,-.441,1.213);
 orb(jaw,0x3b124f,0,0,0,.292,.211,.091,18);
 orb(jaw,0xff6985,0,-.084,.053,.177,.114,.05);
 for(let d of [-1,1])cyl(jaw,milk,d*.159,.084,.085,.052,.008,.14,9);
 for(let j=0;j<8;j++){
  let t=joint(b,0,1.169,0);t.rotation.y=j*PI/4;let l=joint(t,0,0,.27);tentacles.push(l);
  sweep(l,[0x5524b0,0xcd58f3],[[0,0,0],[.02,-.393,.431],[0,-.847,.624],[.16,-.887,1.051],[.39,-.696,1.244],[.452,-.436,1.17]],[.366,.33,.296,.222,.153,.027],12,17);
  for(let k=0;k<3;k++){
   orb(l,0xff78a6,.194+.095*k,-.931+.109*k,1.254+.071*k,.081,.082,.064,9)
  }
  ring(l,lime,0,-.594,.51,.309,.034,lit,18).rotation.x=1.04;
 }
 for(let j=-2;j<=2;j++){
  let r=group(h,j*.371,1.04-.076*abs(j),-.083);
  r.rotation.z=-j*.31;
  let s=(j===0?1.187:.863)-abs(j)*.119;
  cyl(r,[0x7022bd,0x2ce9eb],0,s*.36,0,.19,.236,s*.73,5);
  cyl(r,[0x2ce9eb,lime],0,s*.792,0,.01,.19,s*.351,5);
  glow(r,0x18ffed,0,s*.842,0,.68,.52)
 }
 for(let j=0;j<5;j++){
  let g=joint(b);shards.push(g);
  rock(g,[0x39327b,0x8051ba],0,0,0,.22,.291,.193);
  ring(g,lime,0,0,0,.217,.028,lit,12);glow(g,0xc2ff53,0,0,0,.616,.2);
 }
 let arcFlash=joint(h);a.bolts=arcFlash;
 for(let d of [-1,1])sweep(arcFlash,0xeeff60,[[d*.04,2.21,0],[d*.28,2.49,0],[d*.47,2.16,0],[d*.77,2.34,0],[d*.94,1.65,0]],[.015,.053,.029,.053,.016],5,8,lit);
 a.mouth=joint(h,0,-.437,1.389);
 a.move=(t,u)=>{
  t+=baby?1.2:0;
  let hop=max(0,sin(t*2.42)),bob=sin(t*4.84);
  root.position.x=a.x+.622*sin(t*.87);root.position.z=a.z+.561*cos(t*1.17);
  root.rotation.y=.353*cos(t*1.44)+(baby?.45:.063);
  b.position.y=hop*.66+u.bounce*.52;
  h.position.y=1.843+.17*bob;
  h.scale.set(1-bob*.046,1+bob*.09,1-bob*.055);
  h.rotation.set(u.nod,u.look*.84,.137*cos(t*2.42));
  jaw.scale.y=.661+.239*sin(t*4.9)+u.open;
  arcFlash.visible=hop>.717&&sin(t*38)>-.56||u.sing>.24||u.magic>.14;
  arcFlash.scale.set(1+.22*u.magic,1+.119*u.magic,1);
  tentacles.forEach((o,k)=>{o.rotation.x=.117*sin(t*4.84+k*.53)+.216*hop;o.rotation.z=.163*cos(t*3+k)});
  ears.forEach((o,k)=>o.rotation.z=(1-2*k)*.17*bob);
  shards.forEach((g,k)=>{let q=t*1.39+k*TAU/5+u.magic*2;g.position.set(sin(q)*(2.29+u.magic*.43),1.031+.39*sin(t*3.4+k)+.105*cos(q)+u.magic*.93*abs(sin(q)),cos(q)*1.434);g.rotation.set(t,k-t,t*.62)})
 };
 return finish(a,4.58,3.67)
}


function penguin(k){
 const swim=k===3,baby=k===1;
 const a=begin(5,[-1.57,.184,-4.64,-3.3][k],swim?.06:k===2?.444:.519,[.39,1.055,-1.632,3.026][k],[1.18,.752,.91,.68][k],k!==0);
 const {root,body:b,eyes}=a;
 const coat=baby?[0x606782,0xbccad8]:[0x141431,0x224175],bell=[0xffeabd,0xfffffa];
 const orange=0xff9c18;
 let h=a.head=joint(b,0,2.283,.069),wings=[];
 orb(b,coat,0,1.261,0,.863,1.26,.798,30);
 orb(b,bell,0,1.164,.259,.743,1.03,.672,27);
 orb(h,coat,0,.057,0,.843,.826,.82,27);
 for(let side of [-1,1]){
   let w=joint(b,side*.683,1.766,0);wings.push(w);
   orb(w,coat,side*.172,-.475,.051,.183,.755,.268,18).rotation.z=side*.196;
   orb(h,white,side*.282,-.036,.504,.427,.556,.33,20).rotation.z=-side*.19;
   eye(h,side*.302,.066,.81,.112,eyes);
   orb(h,0xff9280,side*.472,-.093,.793,.119,.053,.028,12);
   if(!baby){
     for(let j=0;j<3;j++)orb(h,gold,side*(.56+j*.064),.535,.299-j*.092,.335,.068,.073,14).rotation.z=side*(.26+j*.218);
   }
   for(let j=-1;j<=1;j++)orb(b,orange,side*.37+j*.131,-.021+.166,.278,.142,.129,.393,13).rotation.y=j*.321;
 }
 if(baby)for(let k=-1;k<=1;k++)orb(h,0x6b7285,k*.076,.87,.013,.079,.193,.067,11).rotation.z=-k*.49;
 orb(h,orange,0,-.096,.923,.231,.104,.231,17);
 let jaw=joint(h,0,-.185,.849);orb(jaw,0xeb5a1f,0,0,.069,.176,.057,.173);
 a.mouth=joint(h,0,-.16,1.192);
 a.move=(t,u)=>{
   t+=k*1.67;
   let waddle=sin(t*5.177),wave=sin(t*.92);
   if(swim){
    root.position.x=-.75+2.671*wave;root.position.z=3.22+.376*sin(t*1.84);
    root.rotation.y=atan2(2.671*cos(t*.92),.75*cos(t*1.84));
    b.position.y=-.26+.82*max(0,sin(t*4.15));
    b.rotation.x=1.53-.46*cos(t*4.15);
   }else{
    root.position.x=a.x+wave*(k===2?.36:.591);root.position.z=a.z+.289*cos(t*.79);
    root.rotation.y=(k===0?.21:k===1?-.52:.714)+.39*cos(t*.92);
    b.position.y=-.029+.033*abs(waddle)+u.bounce*.281;
    b.rotation.z=.113*waddle;
   }
   h.rotation.set((swim?-.86:0)+u.nod+.086*cos(t*2),u.look,.149*wave);
   wings[0].rotation.z=-.42-.336*sin(t*4.19)-.563*u.hi;
   wings[1].rotation.z=.42+.336*sin(t*4.19)+.563*u.hi;
   jaw.rotation.x=.127+.27*u.open;
 };
 return finish(a,2.9,2.28)
}
// Off-world day trippers. Distinct silhouettes, cameras, hats and backpacks.
function visitor(p,x,z,yaw,s,k){
 let g=group(p,x,0,z);g.rotation.y=yaw;g.scale.setScalar(s);g.userData.anchor=g.getWorldPosition(V());
 let b=joint(g),col=pick([0x6fea9e,0xff97a0,0xb892fa,0x63d7f6,0xf8c54c]),shirt=pick([0xff5943,0x0dc8bc,0xffbc2a,0x8c65e8]);
 let h=joint(b,0,1.16,0);
 for(let d of [-1,1]){
  orb(g,navy,d*.144,.177,0,.137,.205,.164,11);
  orb(g,white,d*.149,.101,.052,.157,.111,.215,12);
  orb(b,white,d*.336,.683,.096,.132,.285,.126,10).rotation.z=d*.337;
  orb(b,col,d*.4,.526,.173,.128,.13,.136,9);
 }
 orb(b,white,0,.616,0,.362,.387,.316,14);
 cyl(b,shirt,0,.841,0,.358,.318,.163,14);
 roundBox(b,navy,0,.677,-.324,.495,.551,.16,.105);
 roundBox(b,shirt,0,.677,-.427,.423,.436,.084,.074);
 orb(b,white,0,.696,-.487,.089,.089,.028,9);
 orb(h,col,0,.116,0,.491,.431,.405,18);
 if(k%3===1){
  orb(h,white,0,.166,.308,.266,.28,.186,13);
  orb(h,ink,0,.18,.449,.146,.154,.094,15);
  spot(h,white,-.057,.249,.532,.037);
  for(let d of [-1,1]){
   bar(h,col,[d*.189,.361,0],[d*.311,.714,0],.076,.031);
   orb(h,col,d*.312,.722,0,.097,.112,.097,8)
  }
 }else{
  for(let d of [-1,1]){
   orb(h,coal,d*.175,.118,.366,.075,.112,.071,10);
   spot(h,white,d*.175-.019,.164,.421,.025);
   orb(h,col,d*.457,.154,0,.189,.084,.092,10).rotation.z=d*.494;
  }
  if(k%3===2){
   orb(h,shirt,0,.432,0,.457,.201,.439,14);orb(h,shirt,0,.426,.41,.362,.053,.28,11);
  }else{
   for(let j=-1;j<=1;j++)orb(h,col,j*.159,.498,0,.088,.237,.089,10).rotation.z=-j*.457
  }
 }
 grin(h,0,-.015,.41,.076);
 if(k%2===0){roundBox(b,navy,0,.672,.349,.369,.25,.102,.04);orb(b,0x508d9b,0,.662,.42,.108,.108,.072,11)}
 shadow(g,0,.012,0,1.08,.824,.41);bake(g);
 let v=rand()*8;
 ambient.push(t=>{b.position.y=.026+.026*sin(t*3+v);b.rotation.z=.041*sin(t*2+v);h.rotation.y=.443*sin(t*1.27+v);h.rotation.x=-.204+.126*cos(t*2+v)});
 if(z< -11){
   let pose=yaw>PI?TAU:0,cameraGlow=k%2===0?glow(b,0xfff5ad,0,.679,.542,2.7,0):null;
   let turn=0;
   ambient.push((t,dt)=>{
     let dist=camera.position.distanceTo(g.userData.anchor);
     let look=clamp((9.2-dist)/2.6);
     turn=mix(turn,look,min(1,dt*3.51));
     if(k%2===0||k%5===1){
       let aim=atan2(camera.position.x-g.userData.anchor.x,camera.position.z-g.userData.anchor.z)+p.rotation.y*-1;
       g.rotation.y=yaw+turn*(pose+wrap(aim)-yaw);
       h.rotation.x-=.127*turn;
       b.position.y+=turn*.123*pow(max(0,cos(t*4+v)),4);
       if(cameraGlow)cameraGlow.material.opacity=pow(max(0,sin(t*3.94+v)),31)*turn;
     }
   })
 }else{
   let bounce=0;ambient.push((t,dt)=>{
    let u=(t*.05+k*.25)%1;
    g.position.z=z+.165*sin(TAU*u);
    g.rotation.y=yaw+.213*cos(TAU*u);
    b.position.y+=.03*abs(sin(3*t+v))
   })
 }
 visitors.push(g);
}
function makeVisitors(){
 for(let i=0;i<6;i++){
   const p=local(scene,(i+.5)*step,0);
   for(let j=0;j<4;j++)visitor(p,(j-1.5)*1.17,-14.1+rand()*.4,PI+(1.5-j)*.44,rr(.84,1.27),i+j);
   for(let j=0;j<4;j++)visitor(p,(j-1.5)*1.34,-6.543+rand()*.39,PI+.38*(j-1.5),rr(.81,1.15),i+j+1);
 }
}
function populate(){
 for(let make of [bloomtail,giraffe,cloudray,panda,voltpod]){make(false);make(true)}
 for(let k=0;k<4;k++)penguin(k);
 makeVisitors()
}

