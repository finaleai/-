'use strict';
(()=>{
const $=id=>document.getElementById(id),T=THREE,V=(...a)=>new T.Vector3(...a),pi=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),rnd=Math.random;
const cvs=$('world'),fx=$('fx'),q=fx.getContext('2d'),mobile=matchMedia('(pointer:coarse)').matches;
function title(){
 const c=$('title').getContext('2d');c.save();c.transform(1,0,-.118,1,76,0);c.fillStyle=c.strokeStyle='#f4f0e4';c.font='1000 558px "Microsoft YaHei", "PingFang SC",sans-serif';c.lineWidth=14;c.lineJoin='bevel';
 c.strokeText('潮蚀',0,498);c.fillText('潮蚀',0,498);c.restore();
 c.globalCompositeOperation='destination-out';for(let i=0;i<26500;i++){let r=rnd()**7;c.fillStyle='rgba(0,0,0,'+rnd()*.9+')';c.fillRect(rnd()*1280,rnd()*590,1+r*6,1+r*4)}
 c.rotate(-.7);for(let i=0;i<190;i++){c.fillRect(rnd()*1200-400,rnd()*1200,rnd()**3*150,rnd()*2.7)}
}
title();
const renderer=new T.WebGLRenderer({canvas:cvs,antialias:true,powerPreference:'high-performance'});renderer.autoClear=false;
let W,H,quality=1,frames=0,span=0;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.045,150),view=new T.Scene(),eye=new T.PerspectiveCamera(64,1,.01,4);
camera.rotation.order='YXZ';
let keyLight=new T.DirectionalLight(0xe5f5ff,2.3);keyLight.position.set(-3,4,1);view.add(new T.HemisphereLight(0xb9eaff,0x716455,1.65),keyLight);
function resize(){
 W=innerWidth;H=innerHeight;fx.width=W;fx.height=H;
 renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(1550000/(W*H)))*quality);renderer.setSize(W,H,false);
 for(let cam of [camera,eye]){cam.aspect=W/H;cam.updateProjectionMatrix()}
}
resize();addEventListener('resize',resize);
const env=harbor(T,scene,camera,renderer);
let state='home',enemies=[],p={},keys={},time=0,dt=0,yaw=0,pitch=0,walk=0,aim=0,holding=false,zoom=false,score=0,round=1,wait=0,hit=0,red=0,kick=0,cast=0,recharge=0,warning=0,shock=0,impact=0,flash=0,storm=5,joyX=0,joyY=0,record=0,notice=0,info=0;
try{record=+localStorage.getItem('tidefall-rogue-best')||0}catch{}
$('best').textContent=record;
const arsenal=[
 {name:'电弧手套',cap:24,period:.142,reload:1.3,damage:1,color:'#6dfff2',tag:'连续放电'},
 {name:'霜晶枪',cap:12,period:.405,reload:1.6,damage:2.45,color:'#c2a0ff',tag:'贯穿减速'},
 {name:'赤潮枪',cap:6,period:.72,reload:1.86,damage:4.6,color:'#ff994c',tag:'扇形击退'}
];
const types=[
 ['溺行者',3,1,1.5,10,100],['疾行者',2,1.89,1.44,8,150],
 ['铁甲潜卫',15,.8,2,21,500],['跃礁者',4,1.56,1.44,12,220],
 ['毒囊尸',5,.9,1.5,9,260],['沉船领主',82,.83,2.53,26,1500]
];
const waves=[
 [0,0,0,0,0,0],[0,1,0,0,1,0,1,0],[3,0,1,0,0,3,1,0,0],
 [2,4,0,0,1,3,0,4,0,1],[3,1,4,3,0,1,2,0,1,3,0,4],
 [2,4,2,3,3,1,4,0,0,1,0,1,4],[2,3,4,2,1,4,3,0,1,2,3,1,0,4,1],
 [5,3,0,1,4,1,0,3,2,0,1,4,3,1,0,4]
];
const forecasts=['溺行者正从岸边靠近','疾行者会快速贴近','紫色跃礁者能登上箱顶','避开绿色毒液，留意铁甲潜卫','跃礁者将从多处逼近','毒囊尸与重甲编队','三名铁甲潜卫来袭','沉船领主会连续喷射毒液'];
const rigs=arsenal.map((_,i)=>makeCaster(i));
let rig=rigs[0],slot=0,run,climbing=null,climbTarget=null,bolts=[],loot=[],chosen=-1,rerolls=0,earned=0;
view.add(eye);for(const m of rigs)eye.add(m);
const orbGeo=new T.SphereGeometry(.155,10,8),orbMat=new T.MeshBasicMaterial({color:0xbaff48});
function clearBolts(){for(let o of bolts)scene.remove(o.mesh);bolts=[]}
function resetRun(){
 clearBolts();climbing=climbTarget=null;earned=0;
 run={coins:0,ranks:[1,1,1],energy:[24,12,6],max:100,armor:0,ice:1,crit:2,rate:1,move:1,reload:1,leech:0,pay:0,force:0,damage:1,history:[]};
 slot=0;equip(0,true);$('shop').hidden=true;$('status').textContent='';$('perks').textContent='';
}
function equip(i,init=false){
 if(!init){if(i===slot)return;run.energy[slot]=p.energy;cast=Math.max(.18,cast);sound(360+i*110,850,.16,.22)}
 slot=i;rig=rigs[i];rigs.forEach((r,k)=>r.visible=k===i);
 p.energy=run.energy[i];recharge=kick=0;
 const item=arsenal[i];
 $('weapon').textContent=(i+1)+'  '+item.name+'  Lv.'+run.ranks[i];$('cap').textContent=item.cap;
 $('power').firstElementChild.style.background=item.color;
 if(!init){tell(item.name+'  ·  '+item.tag,1.05);if(!p.energy)refill()}
}
const duration=()=>arsenal[slot].reload*run.reload;
function hitPlayer(n){
 let absorbed=Math.min(run.armor,n);run.armor-=absorbed;
 red=.75;p.hp=Math.max(0,p.hp-n+absorbed);sound(350,65,.38,.91,true)
}
function ice(){
 if(!run.ice)return tell('没有冰封芯片');
 run.ice--;clearBolts();impact=.4;
 for(let e of enemies)if(e.hp>0)e.stun=Math.max(e.stun,e.kind===5?2:4);
 tell('冰封已启动');sound(1450,180,.75,.41)
}
function inside(b,x,z,pad=0){return Math.abs(b.x-x)<b.w+pad&&Math.abs(b.z-z)<b.d+pad}
function floorHeight(x,z){let height=0;for(const b of env.blockers)if(b.climb&&inside(b,x,z))height=Math.max(height,b.h);return height}
function nearestLedge(){
 if(climbing||p.dy!==0)return null;
 let best=null,dist=1.46;
 for(let b of env.blockers){
 if(!b.climb||b.h<=p.y+.05||b.h-p.y>2.68)continue;
 let dx=clamp(p.x,b.x-b.w,b.x+b.w)-p.x,dz=clamp(p.z,b.z-b.d,b.z+b.d)-p.z,d=Math.hypot(dx,dz);
 if(d<dist&&(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)>-.12*d){
 let tx=clamp(p.x,b.x-b.w+.43,b.x+b.w-.43),tz=clamp(p.z,b.z-b.d+.43,b.z+b.d-.43);
 if(env.blockers.some(o=>o!==b&&o.h>p.y+.1&&[.25,.5,.75,1].some(k=>inside(o,p.x+(tx-p.x)*k,p.z+(tz-p.z)*k,.17))))continue;
 best={x:tx,z:tz,y:b.h};dist=d
 }
 }
 return best
}
function climb(){
 if(climbing)return;
 let ledge=nearestLedge();
 if(!ledge){tell('靠近并面向黄色箱沿',1.2);return}
 climbing={...ledge,from:{x:p.x,y:p.y,z:p.z},u:0};p.dy=0;sound(190,63,.45,.45,true)
}
function movePlayer(dx,dz){
 if(climbing){
 let a=climbing;a.u=Math.min(1,a.u+dt/.57);
 let u=clamp((a.u-.4)/.6,0,1);u=u*u*(3-2*u);
 p.x=a.from.x+(a.x-a.from.x)*u;p.z=a.from.z+(a.z-a.from.z)*u;
 p.y=a.from.y+(a.y-a.from.y)*Math.sin(Math.min(1,a.u*1.35)*pi/2)+.12*Math.sin(a.u*pi);
 if(a.u===1){p.y=a.y;climbing=null;pitch=Math.min(pitch,-.26);sound(116,48,.2,.3,true)}
 return
 }
 const clear=(x,z)=>Math.abs(x)<9.54&&z>-11.84&&z<19.38&&!env.blockers.some(b=>b.h>p.y+.025&&inside(b,x,z,b.climb?.01:.33));
 if(clear(p.x+dx,p.z))p.x+=dx;
 if(clear(p.x,p.z+dz))p.z+=dz;
 let h=floorHeight(p.x,p.z);
 p.dy-=15*dt;p.y=Math.max(h,p.y+p.dy*dt);if(p.y===h)p.dy=0
}
function clearLine(x,y,z,X,Y,Z){
 // Test the entire segment against each rectangular prism, including the roof.
 for(let b of env.blockers){
 let min=0,max=1;
 for(let [a,d,lo,hi] of [[x,X-x,b.x-b.w,b.x+b.w],[z,Z-z,b.z-b.d,b.z+b.d],[y,Y-y,-.1,b.h-.015]]){
  if(Math.abs(d)<1e-7){if(a<lo||a>hi){max=-1;break}continue}
  let u=(lo-a)/d,v=(hi-a)/d;
  min=Math.max(min,Math.min(u,v));max=Math.min(max,Math.max(u,v));
  if(min>max)break
 }
 if(max>=min)return false
 }
 return true
}
function spit(e){
 let start=V(e.x,e.y+types[e.kind][3],e.z);
 const speed=e.kind===5?7.7:6;
 for(let angle of e.kind===5?[-.24,0,.24]:[0]){
 let v=V(p.x,p.y+1.1,p.z).sub(start).normalize().multiplyScalar(speed);
 let x=v.x,z=v.z;v.x=x*Math.cos(angle)-z*Math.sin(angle);v.z=z*Math.cos(angle)+x*Math.sin(angle);
 let mesh=new T.Mesh(orbGeo,orbMat);mesh.position.copy(start);scene.add(mesh);
 bolts.push({mesh,v,life:4,power:e.kind===5?15:10})
 }
 sound(630,78,.4,.31,true)
}
function updateBolts(){
 bolts=bolts.filter(o=>{
 let a=o.mesh.position,old=a.clone();a.addScaledVector(o.v,dt);o.life-=dt;
 let gone=o.life<=0||a.y<0||!clearLine(old.x,old.y,old.z,a.x,a.y,a.z);
 if(!gone&&Math.hypot(p.x-a.x,p.z-a.z)<.56&&a.y>p.y-.12&&a.y<p.y+1.85){hitPlayer(o.power);gone=true}
 if(gone)scene.remove(o.mesh);return !gone
 })
}
function leap(e){
 let a=e.leap;a.u=Math.min(1,a.u+dt/.76);
 e.x=a.x+(a.tx-a.x)*a.u;e.z=a.z+(a.tz-a.z)*a.u;
 e.y=a.y+(a.ty-a.y)*a.u+Math.sin(a.u*pi)*1.7;
 if(a.u===1){e.y=a.ty;e.leap=null;e.cd=.4}
 pose(e,1.7)
}
function hunt(e){
 const high=e.y>0;
 let x=p.x-e.x,z=p.z-e.z,d=Math.hypot(x,z)||.001,dx=x/d,dz=z/d;
 const visible=clearLine(e.x,e.y+types[e.kind][3],e.z,p.x,p.y+1.17,p.z);
 if(e.leap){if(!e.stun)leap(e);return}
 if(e.kind===3&&!e.stun&&e.jump<=0&&high&&d>5.6){
  let best=Infinity,pt=null;
  for(let i=0;i<N;i++)if(open[i]&&Math.hypot(cx(i)-e.x,cz(i)-e.z)<4){
   const l=Math.hypot(cx(i)-p.x,cz(i)-p.z);
   if(l<best){best=l;pt={tx:cx(i),tz:cz(i)}}
  }
  if(pt){e.leap={x:e.x,y:e.y,z:e.z,...pt,ty:0,u:0};e.jump=2.5;return}
 }
 if(e.kind===3&&!e.stun&&e.jump<=0&&d<5.6&&(Math.abs(p.y-e.y)>.8||high&&d>1.5&&!visible)&&!climbing&&p.dy===0){
 let top=floorHeight(p.x,p.z);
 if(top||valid(p.x,p.z)){
 let tx=p.x,tz=p.z;
 for(let i=0;i<12;i++){
 const a=Math.atan2(-dz,-dx)+i*pi/6,nx=p.x+.87*Math.cos(a),nz=p.z+.87*Math.sin(a);
 if(top?floorHeight(nx,nz)===top:valid(nx,nz)){tx=nx;tz=nz;break}
 }
 e.leap={x:e.x,y:e.y,z:e.z,tx,ty:top,tz,u:0};e.jump=3.1;tell('跃礁者起跳！',.7);return
 }}
 if((e.kind===4||e.kind===5)&&!e.stun&&visible&&e.range<=0&&d<17){
 e.attack=1;spit(e);e.range=e.kind===5?2.4:3.7
 }
 let hidden=!high&&distanceToCover(e.x,e.z,dx,dz,.355)<d;
 if(hidden){
 let a=cell(e.x,e.z),b=route[a];
 if(b<0)b=[a+1,a-1,a-gridW,a+gridW,a-gridW+1,a+gridW-1,a+gridW+1,a-gridW-1].find(j=>route[j]>=0);
 if(b>=0&&b!==a){let dist=Math.hypot(cx(b)-e.x,cz(b)-e.z)||1;dx=(cx(b)-e.x)/dist;dz=(cz(b)-e.z)/dist}
 }
 if(d<.56&&!e.stun){
  const sx=d<.01?.16:-dx*.13,sz=d<.01?0:-dz*.13;
  if(!high)move(e,sx,sz);
  else if(floorHeight(e.x+sx,e.z+sz)===e.y){e.x+=sx;e.z+=sz}
 }
 let speed=e.stun||d<.91||(e.kind===4&&visible&&d<8.7)?0:e.speed*(1-e.hurt*.61)*(e.frost>0?.34:1);
 if(speed){
 for(let o of enemies){
 if(o===e||o.hp<=0||Math.abs(o.y-e.y)>.55)continue;let u=e.x-o.x,v=e.z-o.z,l=Math.hypot(u,v)||.01;
 if(l<.92){dx+=u/l*(.92-l)*2.4;dz+=v/l*(.92-l)*2.4}
 }
 if(high){
 let nx=e.x+dx*speed*dt,nz=e.z+dz*speed*dt;
 if(floorHeight(nx,nz)===e.y){e.x=nx;e.z=nz}
 }else move(e,dx*speed*dt,dz*speed*dt)
 }
 if(d<1.4&&visible&&e.cd<=0&&!e.stun&&Math.abs(p.y-e.y)<.78){
 e.cd=1.29;e.attack=1;hitPlayer(types[e.kind][4])
 }
 pose(e,speed)
}

// All upgrades belong to the current run.
const paths={
 spark:'M14 2 4 14h7l-1 8 10-13h-7z',
 shield:'M12 2 3 6v5q1 8 9 11 8-3 9-11V6ZM8 12l3 3 5-6',
 heart:'M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5ZM9 12h6m-3-3v6',
 snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-1-1-4m15 7-4 1 1 4',
 speed:'M3 5h9l7 7-7 7H3l7-7Z',
 coin:'M12 2 3 7v10l9 5 9-5V7ZM15 8h-4a4 4 0 0 0 0 8h4',
 wave:'M2 10q4-4 10 0t10 0M2 15q4-4 10 0t10 0M2 5q4-4 10 0t10 0',
 focus:'M10 4a8 8 0 1 0 4 0M12 1v7m0 8v7M1 12h6m10 0h6',
 reload:'M3 10a9 9 0 1 1 1 7M3 4v6h6M12 8v5l4 2'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
const cards=[
 ['spark','过载核心','所有武器伤害 +20%',()=>run.damage+=.2],
 ['shield','深潜装甲','立即获得 45 点护盾',()=>run.armor+=45],
 ['heart','强韧体魄','生命上限和当前生命 +30',()=>{run.max+=30;p.hp+=30}],
 ['speed','乘风疾行','移动速度 +15%',()=>run.move+=.15],
 ['reload','快速充能','充能时间缩短 25%',()=>run.reload*=.75],
 ['focus','弱点追踪','面罩命中倍率 +0.6',()=>run.crit+=.6],
 ['heart','潮汐回流','每次击杀恢复 2 点生命',()=>run.leech+=2],
 ['wave','共振冲击','震退伤害 +3，冷却缩短',()=>run.force++],
 ['snow','极地储备','立即获得 3 枚冰封芯片',()=>run.ice+=3],
 ['coin','打捞合约','即得 35 金币，以后每波多得 20',()=>{run.coins+=35;run.pay+=20}],
 ['speed','超频驱动','所有武器攻击速度 +18%',()=>run.rate+=.18]
];
function roll(){
 let pool=cards.filter(c=>!loot.includes(c));loot=[];
 while(loot.length<3)loot.push(pool.splice(Math.floor(rnd()*pool.length),1)[0])
}
function shopHTML(){
 const done=chosen!==-1;
 $('cash').textContent=run.coins+' 金币';
 $('loot').innerHTML=loot.map(([img,name,desc],i)=>'<button class="choice '+(chosen===i?'selected':'')+'" data-card="'+i+'" '+(done?'disabled':'')+'>'+icon(img)+'<span><b>'+name+'</b><small>'+desc+'</small></span></button>').join('');
 $('drawAgain').disabled=done||run.coins<15||rerolls>=2;
 $('drawAgain').textContent=done?'已领取':rerolls>=2?'刷新已用尽':'刷新 · 15 金币';
 $('storeLabel').textContent=done?'本波强化 · '+loot[chosen][1]:'免费强化 · 三选一';
 const actions=shopList();
 $('goods').innerHTML=actions.map(([img,name,desc,cost,banned],i)=>'<button data-buy="'+i+'" '+(banned||run.coins<cost?'disabled':'')+'>'+icon(img)+'<span><b>'+name+'</b><small>'+desc+'</small></span><strong>'+(banned?'已满':cost+' 金')+'</strong></button>').join('');
 $('inventory').textContent='生命 '+p.hp+'/'+run.max+'  ·  护盾 '+run.armor+'  ·  医疗包 '+p.packs+'  ·  冰封 '+run.ice;
 $('next').disabled=!done;
 $('next').textContent=done?'迎战第 '+(round+1)+' 波':'请先选择强化'
}
function shopList(){
 return [...arsenal.map((a,i)=>[ ['spark','snow','wave'][i], a.name+' Lv.'+run.ranks[i],a.tag+' · 基础伤害 +40%',45+20*run.ranks[i],run.ranks[i]>=5,()=>{run.ranks[i]++;equip(i,true)}]),
 ['heart','医疗包','按 Q 恢复 45 点生命',25,p.packs>=4,()=>p.packs++],
 ['shield','护盾','立即获得 30 点护盾',40,false,()=>run.armor+=30],
 ['snow','冰封芯片','按 G 冻结全场并清除毒液',35,false,()=>run.ice++]]
}
function buy(i){
 if(state!=='shop')return;
 let [,name,,price,full,action]=shopList()[i];if(full||run.coins<price)return;
 run.coins-=price;action();sound(450,800,.19,.27);
 $('receipt').textContent=i<3?'已装备 '+arsenal[i].name+' Lv.'+run.ranks[i]:'已购买 '+name;
 shopHTML()
}
function choose(i){
 if(state!=='shop'||chosen!==-1||!loot[i])return;
 chosen=i;let c=loot[i];c[3]();run.history.push(c[1]);sound(620,1230,.3,.3);
 $('receipt').textContent='已获得 '+c[1]+'，剩余金币可留到下波';shopHTML()
}
function cashOut(){
 earned=80+20*round+run.pay;run.coins+=earned;score+=round*100;
 clearBolts();pulse.intensity=0;
 if(round===waves.length){end(true);return}
 release();state='shop';$('hud').hidden=$('touch').hidden=true;
 p.hp=Math.min(run.max,p.hp+20);
 run.energy=arsenal.map(a=>a.cap);p.energy=run.energy[slot];recharge=cast=kick=0;
 chosen=-1;rerolls=0;loot=[];roll();
 $('shop').hidden=false;$('shop').scrollTop=0;$('clearTitle').textContent='第 '+round+' 波已清除';
 $('payout').textContent='+'+earned+' 金币   /   生命恢复 20   /   电量补满';
 $('forecast').textContent='下波情报　'+forecasts[round];$('receipt').textContent='强化与金币仅本局有效';
 shopHTML()
}
function advance(){
 if(state!=='shop'||chosen<0)return;
 $('shop').hidden=true;round++;shock=impact=red=0;equip(slot,true);beginWave();start(false)
}
$('loot').onclick=e=>{const b=e.target.closest('[data-card]');if(b)choose(+b.dataset.card)};
$('goods').onclick=e=>{const b=e.target.closest('[data-buy]');if(b)buy(+b.dataset.buy)};
$('drawAgain').onclick=()=>{if(state==='shop'&&chosen<0&&run.coins>=15&&rerolls<2){run.coins-=15;rerolls++;roll();shopHTML()}};
$('next').onclick=advance;
function reset(){p={x:0,z:12,y:0,dy:0,hp:100,energy:24,packs:2};walk=aim=yaw=pitch=score=wait=hit=red=kick=cast=recharge=shock=impact=warning=notice=info=0;round=1;keys={};holding=zoom=false;resetRun()}
reset();
function actor(x,z,kind){
 let model=makeDiver(kind),shadow=new T.Mesh(new T.PlaneGeometry(1.75,1.5),new T.MeshBasicMaterial({map:env.flare,color:0x000000,transparent:true,opacity:.95,depthWrite:false}));
 shadow.rotation.x=-pi/2;scene.add(model,shadow);
 let hp=types[kind][1]*(1+Math.max(0,round-2)*.105);let e={x,z,y:0,jump:1.2,range:1.1+rnd()*1.8,frost:0,kind,model,shadow,hp,max:hp,speed:types[kind][2]+round*.077,cd:.5,attack:0,hurt:0,death:0,stun:0,offset:rnd()*5};
 enemies.push(e);pose(e)
}
function pose(e,speed=0){
 e.model.position.set(e.x,e.y,e.z);e.shadow.position.set(e.x,e.y+.012,e.z);
 e.model.rotation.y=Math.atan2(p.x-e.x,p.z-e.z);e.model.step(time+e.offset,speed,e.attack,e.hurt,e.death)
}
function clearActors(){for(let e of enemies){scene.remove(e.model,e.shadow);e.shadow.geometry.dispose();e.shadow.material.dispose()}enemies=[]}
let cases=[];
function supply(x,z){
 let obj=new T.Group();scene.add(obj);obj.position.set(x,0,z);
 function part(w,h,d,y,c){
 let o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}));o.position.y=y;obj.add(o);return o}
 part(.79,.48,.54,.26,0x16353b);part(.81,.038,.56,.35,0x54fbed);part(.39,.09,.09,.96,0x8effeb);part(.09,.39,.09,.96,0x8effeb);
 cases.push({obj,x,z,shine:env.halo(x,.83,z,1.9,1.9,0x32ffee,.61)})
}
supply(-3,1);supply(4,10);supply(-2,17);
function home(){
 clearActors();reset();state='home';document.exitPointerLock?.();$('overlay').hidden=$('hud').hidden=$('touch').hidden=true;$('home').hidden=false;$('best').textContent=record;
 for(let [x,z,k] of [[1.64,8.55,2],[-.2,6.36,0],[2.13,2,0],[-1.84,3.7,1],[.45,-1,0],[3.4,6.75,1]])actor(x,z,k);
 for(let b of cases)b.obj.visible=b.shine.visible=false
}
home();
function cameraHome(){
 let portrait=W/H<1;
 camera.position.set(0,portrait?1.14:1.49,portrait?13.35:12);
 camera.rotation.set((portrait?.092:.046)+Math.cos(time*.42)*.006,(portrait?-.20:.025)+Math.sin(time*.22)*.022,0,'YXZ');camera.fov=portrait?72:61;camera.updateProjectionMatrix()
}
let audio,mainGain,noiseBuffer,audible=true;
function soundInit(){
 if(audio){audio.resume();return}
 try{
 audio=new AudioContext();mainGain=audio.createGain();mainGain.connect(audio.destination);volume();
 noiseBuffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);let a=noiseBuffer.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=rnd()*2-1;
 let rain=audio.createBufferSource(),low=audio.createBiquadFilter(),g=audio.createGain();rain.buffer=noiseBuffer;rain.loop=true;low.frequency.value=1850;g.gain.value=.13;
 rain.connect(low).connect(g).connect(mainGain);rain.start()
 }catch{}
}
function volume(){
 if(mainGain)mainGain.gain.value=audible?+$('volume').value*.007:0;
 $('muted').style.display=audible?'none':'';$('waves').style.display=audible?'':'none'
}
volume();
function sound(hz,end,dur,v,noisy=false,delay=0){
 if(!audio||!audible)return;let t=audio.currentTime+delay,g=audio.createGain(),s=noisy?audio.createBufferSource():audio.createOscillator(),f=audio.createBiquadFilter();
 if(noisy){s.buffer=noiseBuffer;s.loop=true}else{s.type='triangle';s.frequency.setValueAtTime(hz,t);s.frequency.exponentialRampToValueAtTime(end,t+dur)}
 f.frequency.setValueAtTime(noisy?hz:3200,t);if(noisy)f.frequency.exponentialRampToValueAtTime(end,t+dur);
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 s.connect(f).connect(g).connect(mainGain);s.start(t);s.stop(t+dur+.02)
}
function strike(){sound(920,115,.18,.4);sound(4800,115,.24,.56,true);sound(172,42,.3,.46)}
let last=performance.now();
function loop(now){
 const delta=(now-last)/1000;dt=Math.min(.085,delta);last=now;
 if(state==='play'&&delta<.5){
   frames++;span+=delta;
   if(span>2.4){
     const fps=frames/span;frames=span=0;
     if(fps<32&&quality>.68){quality-=.17;resize()}
   }
 }
 if(state==='home'||state==='play'){
 time+=dt;flash=Math.max(0,flash-dt*4.4);storm-=dt;
 if(storm<=0){storm=7+rnd()*11;flash=1;sound(185,43,2.8,1.9,true,.4);sound(92,27,1.7,.38,false,.48)}
 if(state==='home'){cameraHome();for(let e of enemies)pose(e)}
 else tick();
 env.cargo.visible=state!=='home';
 env.render(time,dt,flash);
 if(state!=='home'){
 rig.step(time,walk,kick,aim,recharge>0?1-recharge/duration():climbing?.44:0,p.energy,W/H);
 renderer.clearDepth();renderer.render(view,eye);draw()
 }else q.clearRect(0,0,W,H)
 }
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop);



// Shared collision hulls for movement, routing and occlusion
function valid(x,z,r=.37){
 return Math.abs(x)<9.91-r&&z> -12.21+r&&z<19.75-r&&!env.blockers.some(b=>Math.abs(b.x-x)<b.w+r&&Math.abs(b.z-z)<b.d+r)
}
function move(e,dx,dz,r=.37){
 if(valid(e.x+dx,e.z,r))e.x+=dx;
 if(valid(e.x,e.z+dz,r))e.z+=dz
}
function distanceToCover(x,z,vx,vz,r=0){
 let result=100;vx=vx||1e-9;vz=vz||1e-9;
 for(let b of env.blockers){
 let x1=(b.x-b.w-r-x)/vx,x2=(b.x+b.w+r-x)/vx,z1=(b.z-b.d-r-z)/vz,z2=(b.z+b.d+r-z)/vz,
 enter=Math.max(Math.min(x1,x2),Math.min(z1,z2)),leave=Math.min(Math.max(x1,x2),Math.max(z1,z2));
 if(enter<=leave&&leave>0)result=Math.min(result,Math.max(0,enter))
 }
 return result
}
// A flow field to the player, refreshed as they move
const gridW=41,N=gridW*65,route=new Int16Array(N),open=new Uint8Array(N);
const cell=(x,z)=>Math.round((z+12)*2)*gridW+Math.round((x+10)*2),cx=i=>i%gridW*.5-10,cz=i=>Math.floor(i/gridW)*.5-12;
for(let i=0;i<N;i++)open[i]=valid(cx(i),cz(i),.4)?1:0;
let prior=-1;
function routeMap(){
 let target=cell(p.x,p.z);if(target===prior)return;prior=target;
 if(!open[target]){let near=Infinity;for(let k=0;k<N;k++)if(open[k]){let d=(cx(k)-p.x)**2+(cz(k)-p.z)**2;if(d<near){near=d;target=k}}}
 route.fill(-1);let todo=[target];route[target]=target;
 for(let k=0;k<todo.length;k++){
 let i=todo[k];for(let j of [i-1,i+1,i-gridW,i+gridW])if(open[j]&&route[j]<0){route[j]=i;todo.push(j)}
 }
}
function say(s,duration=1.8){$('notice').textContent=s;notice=duration}
function tell(s,duration=1.3){$('status').textContent=s;info=duration}

function beginWave(){
 clearActors();wait=0;let sites=[[0,3.6],[-2,1],[2,-1],[-3.7,4.5],[1.1,-5],[.15,-9],[3.3,1.8],[-2.9,11],[1.2,18],[4.2,-10],[8,8],[-7,11],[-8.5,-10],[-1,15]];
 for(let i=0;i<waves[round-1].length;i++){
 let [x,z]=sites[i]||[0,0];
 for(let trial=0;trial<150;trial++){
 if(valid(x,z,.55)&&Math.hypot(x-p.x,z-p.z)>6.5&&!enemies.some(e=>Math.hypot(e.x-x,e.z-z)<1.7))break;
 x=rnd()*18-9;z=rnd()*30-11
 }
 actor(x,z,waves[round-1][i])
 }
 for(let b of cases)b.shine.visible=b.obj.visible=true;
 say('第 '+round+' 波潮袭');sound(110,54,.85,.45);sound(220,110,.65,.23,false,.2);
 tell(round===1?(mobile?'滑动转向，按住攻击':'1 / 2 / 3 切换武器　·　F 攀爬黄边箱'):forecasts[round-1],4)
}
let chain=[],sparks=[],beamDir=V(),pulse=env.lamp(0,0,0,0x2cdfff,0,7);
function hurt(e,n){
 e.hp-=n;e.hurt=1;
 if(e.hp<=0){score+=types[e.kind][5];p.hp=Math.min(run.max,p.hp+run.leech);sound(210,33,.5,.38,true);e.death=.001}
}
function refill(){
 if(recharge||p.energy===arsenal[slot].cap)return;
 recharge=duration();sound(143,750,1.25,.26)
}
function heal(){
 if(!p.packs)return tell('医疗包已用完');
 if(p.hp===run.max)return tell('生命值已满');
 p.hp=Math.min(run.max,p.hp+45);p.packs--;tell('治疗完成');sound(380,790,.42,.38)
}
function shove(){
 if(shock>0)return tell('震退冷却中',.65);
 shock=3/(1+.22*run.force);impact=.4;sound(238,35,.54,1,true);
 for(let e of enemies){
 let dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz)||.01;
 if(e.hp>0&&d<3.6&&Math.abs(e.y-p.y)<1.3&&clearLine(p.x,p.y+1,p.z,e.x,e.y+1,e.z)){
 e.stun=1.25;e.cd=1.6;hurt(e,1+run.force*3);if(e.y>0||e.leap)continue;
 for(let j=0;j<14;j++)move(e,dx/d*.18,dz/d*.18)
 }}
}
function shoot(){
 if(state!=='play'||cast>0||recharge>0||climbing||wait>0)return;if(!p.energy){refill();return}
 const a=arsenal[slot];cast=a.period/run.rate;p.energy--;kick=1;
 if(!slot)strike();else if(slot===1){sound(1950,225,.41,.51);sound(880,351,.48,.36,false,.04)}else{sound(120,32,.52,.81);sound(650,80,.4,.88,true)}
 camera.getWorldDirection(beamDir);
 let scale=Math.hypot(beamDir.x,beamDir.z),dx=beamDir.x/scale,dz=beamDir.z/scale;
 let targets=[];
 for(let e of enemies){
 if(e.hp<=0)continue;
 let x=e.x-p.x,z=e.z-p.z,d=x*dx+z*dz,off=Math.abs(x*dz-z*dx),y=camera.position.y+d*beamDir.y/scale-e.y,head=types[e.kind][3];
 let cone=slot===2?d*(zoom?.145:.265):0;
 if(d<=0||d>(slot===2?10:42)||y<.03-cone*.48||y>head+.38+cone*.48||off>(e.kind===5?.78:e.kind===2?.59:.39)+(mobile?.026:.006)*d+cone)continue;
 if(!clearLine(p.x,camera.position.y,p.z,e.x,e.y+clamp(y,.13,head+.2),e.z))continue;
 targets.push({e,d,crit:y>head-.17&&y<head+.34&&off<(e.kind===2?.36:.28)+.008*d})
 }
 targets.sort((a,b)=>a.d-b.d);
 let damage=a.damage*run.damage*(1+.4*(run.ranks[slot]-1));
 for(let {e,d,crit} of targets.slice(0,[1,4,12][slot])){
 hit=crit?.25:.14;
 hurt(e,damage*(crit?run.crit:1)*(slot===2&&d>6?.64:1));
 if(slot===1)e.frost=2.3;
 if(slot===2&&!e.y&&!e.leap&&e.kind!==5)for(let i=0;i<7;i++)move(e,dx*.17,dz*.17);
 if(e.hp<=0&&crit)score+=25
 }
 if(targets.length)sound(620,270,.14,.24);
 chain=Array.from({length:13},()=>[rnd()-.5,rnd()-.5]);
 sparks=Array.from({length:13},()=>[rnd()-.5,rnd()-.5]);
 if(!p.energy)refill()
}
function player(){
 const reduce=dt*9;aim+=((zoom?1:0)-aim)*Math.min(1,reduce*1.4);
 yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*2;
 pitch=clamp(pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*1.4,-1.23,1.23);
 let h=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joyX,v=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joyY,
 l=Math.hypot(h,v),s=dt*(keys.ShiftLeft||keys.ShiftRight?6.7:4.4)*(1-.42*aim)/Math.max(1,l);
 s*=run.move;movePlayer((h*Math.cos(yaw)-v*Math.sin(yaw))*s,(-h*Math.sin(yaw)-v*Math.cos(yaw))*s);
 walk+=(Math.min(1,l)-walk)*Math.min(1,reduce);
 climbTarget=nearestLedge();$('ledge').textContent=climbing?'攀爬中':climbTarget?(mobile?'可攀爬':'F　攀爬'):p.y>1&&p.dy===0?'高处 · 走到边缘可下落':'';
 camera.fov=(W/H<1?78:65)-aim*19;camera.updateProjectionMatrix();
 camera.position.set(p.x,1.51+Math.sin(time*13)*.034*walk+p.y,p.z);
 camera.rotation.set(pitch+.009*kick,yaw,red*Math.sin(time*43)*.024,'YXZ');
 if(recharge){recharge=Math.max(0,recharge-dt);if(!recharge){p.energy=arsenal[slot].cap;sound(810,1250,.12,.17)}}
 if(holding||keys.KeyE)shoot();
 pulse.position.copy(camera.position).addScaledVector(camera.getWorldDirection(V()),.84);pulse.color.set(arsenal[slot].color);pulse.intensity=kick*6;
 for(let b of cases){
 if(!b.obj.visible)continue;b.obj.rotation.y=time*.87;b.obj.position.y=.09+Math.sin(time*3)*.065;
 if(p.y<.9&&Math.hypot(b.x-p.x,b.z-p.z)<1.18&&(p.packs<4||p.energy<arsenal[slot].cap)){
 b.shine.visible=b.obj.visible=false;p.energy=arsenal[slot].cap;recharge=0;let pack=p.packs<4;if(pack)p.packs++;tell(pack?'医疗包 +1  ·  电量已满':'电量已满');sound(440,1200,.32,.25)
 }}
}
function tick(){
 if(notice>0&&(notice-=dt)<=0)$('notice').textContent='';
 if(info>0&&(info-=dt)<=0)$('status').textContent='';
 hit=Math.max(0,hit-dt);red=Math.max(0,red-dt*1.65);kick=Math.max(0,kick-dt*7.3);cast=Math.max(0,cast-dt);shock=Math.max(0,shock-dt);impact=Math.max(0,impact-dt);
 player();routeMap();updateBolts();let live=0;
 for(let e of enemies){
 if(e.hp<=0){e.death=Math.min(1,e.death+dt*1.95);pose(e);e.model.position.y=e.y-e.death*.24;if(e.death===1)e.model.visible=e.shadow.visible=false;continue}
 live++;
 e.hurt=Math.max(0,e.hurt-dt*4);e.stun=Math.max(0,e.stun-dt);e.attack=Math.max(0,e.attack-dt*3.7);e.cd-=dt;
 e.frost-=dt;e.jump-=dt;e.range-=dt;hunt(e)
 }
 if(p.hp<=0){end(false);return}
 if(!live){
 if(!wait){wait=1.1;sound(330,660,.62,.28);clearBolts()}
 wait-=dt;if(wait<=0){cashOut();return}
 }
 $('wave').textContent='0'+round;$('count').textContent='剩余 '+live+'   /   得分 '+score;
 $('hp').textContent=p.hp;$('packs').textContent='✚  '+p.packs+'   ·   护盾 '+run.armor;
 $('fund').textContent=run.coins+' 金币　'+(mobile?'':'G ')+'冰封 ×'+run.ice;
 $('boss').hidden=true;
 let boss=enemies.find(e=>e.kind===5&&e.hp>0);
 if(boss){$('boss').hidden=false;$('bossHp').style.width=boss.hp/boss.max*100+'%'}
 $('energy').textContent=String(p.energy).padStart(2,'0');$('hpbar').firstElementChild.style.width=p.hp/run.max*100+'%';$('power').firstElementChild.style.width=p.energy/arsenal[slot].cap*100+'%';
 if(p.hp<=0)end(false)
}
function draw(){
 q.clearRect(0,0,W,H);$('shade').style.opacity=Math.max(red,p.hp<26?.25:0);
 let x=W/2,y=H/2;
 q.save();q.translate(x,y);q.lineCap='round';
 if(kick>.01&&chain.length){
 let v=rig.tip.getWorldPosition(V()).project(eye);
 let ox=v.x*x,oy=-v.y*y;
 q.globalAlpha=Math.min(1,kick*1.8);q.strokeStyle=arsenal[slot].color;q.shadowColor=arsenal[slot].color;q.shadowBlur=13;
 if(slot===2){
 for(let i=-3;i<=3;i++){q.beginPath();q.moveTo(ox,oy);q.lineTo(i*H*.056,(i%2-.4)*H*.045);q.lineWidth=3;q.stroke()}
 }else if(slot===1){
 q.beginPath();q.moveTo(ox,oy);q.lineTo(0,0);q.lineWidth=6;q.stroke();q.strokeStyle='#fff';q.lineWidth=2;q.stroke()
 }else for(let pass=0;pass<2;pass++){
 q.beginPath();q.moveTo(ox,oy);
 for(let j=1;j<13;j++){let a=j/13;q.lineTo(ox*(1-a)+chain[j][0]*(pass?35:16),oy*(1-a)+chain[j][1]*(pass?35:16))}
 q.lineTo(0,0);q.lineWidth=pass?1.2:3.6;q.stroke()
 }
 q.fillStyle=hit?'#ffa354':'#acffff';for(let [u,v] of sparks)q.fillRect(u*(1-kick)*120,v*(1-kick)*120,2,4);
 q.globalAlpha=1
 }
 q.shadowBlur=3;q.shadowColor='black';
 if(impact){q.strokeStyle='rgba(112,255,249,'+impact*2+')';q.lineWidth=7;q.beginPath();q.arc(0,0,W*(.4-impact)*1.6,0,pi*2);q.stroke()}
 q.strokeStyle=hit?'#ff754c':'white';q.lineWidth=2;
 q.save();if(hit)q.rotate(pi/4);for(let i=0;i<4;i++){q.rotate(pi/2);q.beginPath();q.moveTo(6+kick*4,0);q.lineTo(12+kick*5,0);q.stroke()}q.restore();
 q.fillStyle='white';q.fillRect(-1,-1,2,2);
 if(recharge){q.strokeStyle='#74faff';q.beginPath();q.arc(0,0,25,-pi/2,pi*2*(1-recharge/duration())-pi/2);q.stroke();q.font='bold 14px sans-serif';q.textAlign='center';q.fillText('充能中',0,49)}
 for(let e of enemies){
 if(e.hp<=0)continue;let a=Math.atan2(e.x-p.x,p.z-e.z)+yaw,d=Math.hypot(e.x-p.x,e.z-p.z);
 if((d<9||enemies.filter(o=>o.hp>0).length<=2)&&Math.cos(a)<.68){q.save();q.rotate(a);q.translate(0,-Math.min(x,y)*.54);q.fillStyle=d<3?'#ff5236':'#ffa15d';q.beginPath();q.moveTo(0,-7);q.lineTo(6,4);q.lineTo(-6,4);q.fill();q.restore()}
 }
 q.restore();
 for(let e of enemies){
 if(e.hp<=0||(!e.hurt&&e.stun<=0&&e.frost<=0&&e.kind<3&&e.hp===e.max))continue;
 let pos=V(e.x,e.y+types[e.kind][3]+.55,e.z).project(camera);
 if(pos.z>1||pos.z<0||Math.abs(pos.x)>1||Math.abs(pos.y)>1||!clearLine(p.x,camera.position.y,p.z,e.x,e.y+types[e.kind][3],e.z))continue;
 let px=(pos.x+1)*x,py=(1-pos.y)*y;
 q.fillStyle='#06171c';q.fillRect(px-24,py,48,5);
 q.fillStyle=e.stun>0||e.frost>0?'#88faff':e.kind===3?'#e49aff':e.kind===4?'#c3ff62':'#ff7346';q.fillRect(px-24,py,48*e.hp/e.max,4);
 if(e.kind>=3||e.stun>0){q.font='bold 13px sans-serif';q.textAlign='center';q.shadowColor='#000';q.shadowBlur=4;q.fillText(e.stun>0?'冻结':types[e.kind][0],px,py-5);q.shadowBlur=0}
 }
}


let hadLock=false,drag=null,joyId=null,fireId=null;
function release(){
 keys={};holding=zoom=hadLock=false;drag=joyId=fireId=null;joyX=joyY=0;$('knob').style.transform='';
 if(document.pointerLockElement)document.exitPointerLock()
}
function lock(){
 if(mobile||document.pointerLockElement||!cvs.requestPointerLock)return;
 try{let r=cvs.requestPointerLock();r?.catch(()=>tell('拖动转向，按 E 攻击',3))}catch{tell('拖动转向，按 E 攻击',3)}
}
function start(fresh){
 soundInit();$('overlay').hidden=$('home').hidden=true;$('hud').hidden=false;$('touch').hidden=!mobile;
 state='play';last=performance.now();
 if(fresh){reset();beginWave()}lock()
}
function modal(type){
 state=type;release();$('touch').hidden=true;
 $('overlay').hidden=false;
 let paused=type==='pause',end=type==='won'||type==='lost';
 $('heading').textContent={pause:'已暂停',help:'操作指南',settings:'游戏设置',won:'港区守住了',lost:'港区失守'}[type];
 $('summary').textContent=end||paused?'第 '+round+' 波　·　得分 '+score+'　·　最高分 '+record:type==='help'?'抵御八波潮袭。每波后领取随机强化，用金币升级装备。':'调整转向速度和游戏音量。';
 if(end&&type==='won')$('summary').textContent+='　终波奖励 +'+earned+' 金币';
 $('perks').hidden=!paused&&!end;$('perks').textContent='本局强化　'+(run.history.join(' · ')||'暂无');
 $('guide').hidden=type!=='help'&&!paused;$('options').hidden=type!=='settings'&&!paused;
 $('back').hidden=!paused&&!end;$('restart').hidden=!paused;$('close').hidden=end;
 $('proceed').textContent=end?'再玩一次':paused?'继续游戏':type==='help'?'开始游戏':'完成'
}
function end(won){
 if(score>record){record=score;try{localStorage.setItem('tidefall-rogue-best',record)}catch{}}
 modal(won?'won':'lost');sound(won?330:180,won?880:38,1.45,.5)
}
function dismiss(){
 if(state==='pause')start(false);else if(state==='settings'||state==='help'){state='home';$('overlay').hidden=true}
}
$('start').onclick=()=>start(true);$('help').onclick=()=>modal('help');
$('proceed').onclick=()=>state==='settings'||state==='pause'?dismiss():start(true);
$('restart').onclick=()=>start(true);$('close').onclick=dismiss;
$('back').onclick=()=>{release();home();$('shade').style.opacity=0;pulse.intensity=0};
$('settings').onclick=()=>modal(state==='play'?'pause':'settings');
$('volume').oninput=()=>{soundInit();audible=true;volume()};
$('sound').onclick=()=>{soundInit();audible=!audible;volume();$('sound').ariaLabel=audible?'关闭音效':'开启音效'};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}};
if(!document.fullscreenEnabled)$('full').hidden=true;
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===cvs)hadLock=true;else if(hadLock&&state==='play')modal('pause')
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')modal('pause');if(document.hidden)audio?.suspend();else audio?.resume()});
window.addEventListener('blur',()=>{if(state==='play')modal('pause')});
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='KeyM')$('sound').click();
 if(e.code==='Escape'&&hadLock)return;
 if(e.code==='Escape'||e.code==='KeyP'){
 if(state==='play')modal('pause');else dismiss();return
 }
 if(state!=='play')return;
 e.preventDefault();keys[e.code]=true;
 if(e.code==='KeyQ')heal();
 if(e.code==='KeyR')refill();
 if(e.code==='KeyV')shove();
 if(e.code==='Space'&&!climbing&&p.dy===0)p.dy=5.4;
 if(e.code==='KeyF')climb();
 if(e.code==='KeyG')ice();
 if(/^Digit[123]$/.test(e.code))equip(+e.code.slice(-1)-1)
});
window.addEventListener('keyup',e=>keys[e.code]=false);
function turn(dx,dy){
 let k=+$('sens').value*.000023*(1-aim*.4);
 yaw-=dx*k;pitch=clamp(pitch-dy*k,-1.23,1.23)
}
document.addEventListener('mousemove',e=>{if(state==='play'&&document.pointerLockElement===cvs)turn(e.movementX,e.movementY)});
document.addEventListener('mousedown',e=>{
 if(state!=='play'||document.pointerLockElement!==cvs)return;
 if(e.button===0){holding=true;shoot()}
 if(e.button===2)zoom=true
});
document.addEventListener('mouseup',e=>{if(e.button===0)holding=false;if(e.button===2)zoom=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
cvs.addEventListener('pointerdown',e=>{
 if(state!=='play')return;
 if(e.pointerType!=='touch'){
 if(e.button===0){holding=true;shoot()}if(e.button===2)zoom=true;
 if(document.pointerLockElement)return
 }
 cvs.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}
});
window.addEventListener('pointermove',e=>{
 if(state!=='play')return;
 if(joyId===e.pointerId){
 let b=$('stick').getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,s=Math.max(36,Math.hypot(x,y));
 joyX=x/s;joyY=y/s;$('knob').style.transform='translate('+joyX*32+'px,'+joyY*32+'px)'
 }else if(e.pointerId===drag?.id&&!document.pointerLockElement){
 turn((e.clientX-drag.x)*1.91,(e.clientY-drag.y)*1.91);drag.x=e.clientX;drag.y=e.clientY
 }
});
for(let name of ['pointerup','pointercancel'])window.addEventListener(name,e=>{
 if(drag?.id===e.pointerId)drag=null;
 if(e.pointerId===joyId){joyX=joyY=0;joyId=null;$('knob').style.transform=''}
 if(e.pointerId===fireId){fireId=null;holding=false}
 if(e.pointerType!=='touch'){if(e.button===0)holding=false;if(e.button===2)zoom=false}
});
$('stick').onpointerdown=e=>{joyId=e.pointerId;$('stick').setPointerCapture(joyId)};
$('zap').onpointerdown=e=>{fireId=e.pointerId;$('zap').setPointerCapture(fireId);holding=true;shoot();drag={id:fireId,x:e.clientX,y:e.clientY}};
window.addEventListener('wheel',e=>{if(state==='play'&&e.deltaY)equip((slot+(e.deltaY>0?1:2))%3)});
 $('climb').onclick=climb;$('freeze').onclick=ice;$('swap').onclick=()=>equip((slot+1)%3);
 $('med').onclick=heal;$('charge').onclick=refill;
if(mobile)$('keys').innerHTML='<span>左摇杆移动</span><span>滑动屏幕转向</span><span>按住攻击并拖动</span><span>切换更换武器</span><span>黄边箱旁点攀爬</span><span>冰封冻结全场</span><span>右上角暂停</span>';
})();


