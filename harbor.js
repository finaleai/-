'use strict';
function harbor(T,scene,camera,renderer){
let seed=557;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),V=(...a)=>new T.Vector3(...a),pi=Math.PI;
const blockers=[], clockwork=[], batch=new Map();
const cargo=new T.Group();scene.add(cargo);let packing=false;
const cube=new T.BoxGeometry(), pole=new T.CylinderGeometry(1,1,1,12), ball=new T.SphereGeometry(1,12,8);
function solid(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 let key=(packing?'cargo':'')+g.id+'_'+(typeof c==='string'&&c[0]==='!'?c:'mat');
 if(!batch.has(key))batch.set(key,{g,items:[],lit:key.endsWith('mat'),parent:packing?cargo:scene});
 let m=new T.Object3D();m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);batch.get(key).items.push([m,new T.Color(typeof c==='string'&&c[0]==='!'?c.slice(1):c)]);return m
}
const box=(...a)=>solid(cube,...a),cyl=(c,x,y,z,r,h,...a)=>solid(pole,c,x,y,z,r,h,r,...a);
function beam(a,b,r,c){
 let v=V(...a),w=V(...b),l=v.distanceTo(w),m=cyl(c,...v.clone().lerp(w,.5).toArray(),r,l);
 m.quaternion.setFromUnitVectors(V(0,1,0),w.sub(v).normalize());return m
}
function cable(a,b,sag=1,r=.022,c=0x101923){
 let last=a;
 for(let i=1;i<=14;i++){let t=i/14,next=a.map((n,k)=>n+(b[k]-n)*t-(k===1?sag*4*t*(1-t):0));beam(last,next,r,c);last=next}
}
function canvas(w,h,fn){
 let cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);let t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t;
}
function panel(label,x,y,z,w,h,bg='#1e3136',fg='#dad5bf',rot=0){
 let map=canvas(768,256,(q,W,H)=>{
 q.fillStyle=bg;q.fillRect(0,0,W,H);q.fillStyle=fg;q.font='900 174px Arial';q.textAlign='center';q.textBaseline='middle';q.fillText(label,W/2,138,W*.89);
 for(let i=0;i<2100;i++){q.fillStyle='rgba(4,16,22,'+rand()*.5+')';q.fillRect(rand()*W,rand()*H,rand()*6,rand()*12)}
 });
 let sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));sign.position.set(x,y,z);sign.rotation.y=rot;(packing?cargo:scene).add(sign)
}
let flare=canvas(128,128,q=>{let g=q.createRadialGradient(64,64,0,64,64,64);[1,.51,.2,.075,0].forEach((a,i)=>g.addColorStop([0,.075,.23,.5,1][i],'rgba(255,255,255,'+a+')'));q.fillStyle=g;q.fillRect(0,0,128,128)});
function halo(x,y,z,w,h,color,intensity=1,mat=flare){
 let o=new T.Sprite(new T.SpriteMaterial({map:mat,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:intensity}));o.position.set(x,y,z);o.scale.set(w,h,1);scene.add(o);return o
}
const rust=0x873e24,steel=0x26363c,black=0x131d22,white=0xaeb9b6,gold=0xd87b23;
function block(x,z,w,d,h=1.08,climb=false){blockers.push({x,z,w:w/2,d:d/2,h,climb})}
scene.fog=new T.FogExp2(0x7799a6,.035);
let hemi=new T.HemisphereLight(0xc1eaff,0x887364,1.55),sun=new T.DirectionalLight(0xcdeaff,2.05);sun.position.set(-6,11,-9);scene.add(hemi,sun);
function lamp(x,y,z,c,p,range){let l=new T.PointLight(c,p,range,1.7);l.position.set(x,y,z);scene.add(l);return l}
let noise=canvas(512,512,(q,w,h)=>{
 let d=q.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){d.data[i]=rand()*255;d.data[i+1]=rand()*255;d.data[i+2]=rand()*255;d.data[i+3]=255}q.putImageData(d,0,0)
});noise.colorSpace=T.NoColorSpace;noise.wrapS=noise.wrapT=T.RepeatWrapping;
const uniforms={tm:{value:0},noiseMap:{value:noise},flash:{value:0}};
const fbm=`
 uniform sampler2D noiseMap;uniform float tm,flash;
 float n(vec2 p){return texture2D(noiseMap,p/512.).x;}
 float f(vec2 p){return .5*n(p)+.26*n(p*2.07)+.14*n(p*4.1)+.07*n(p*8.12)+.03*n(p*16.);}
 varying vec3 world;`;
const vert=`varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`;
let sky=new T.Mesh(new T.SphereGeometry(110,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms,vertexShader:vert,fragmentShader:fbm+`
void main(){
 vec3 dir=normalize(world-cameraPosition);float e=max(.001,dir.y);vec2 p=dir.xz/(e+.055)*2.1+vec2(tm*.065,12.);
 float cloud=smoothstep(.23,.71,f(p+f(p*.7)*3.));float rim=pow(max(0.,dot(dir,normalize(vec3(.07,.28,-1.)))),12.);
 vec3 col=mix(vec3(.25,.42,.51),vec3(.018,.046,.075),cloud*.82+e*.3)+vec3(.45,.63,.7)*rim*pow(1.-cloud,1.7);
 col=mix(vec3(.19,.33,.39),col,smoothstep(.03,.31,e));
 gl_FragColor=vec4(col*(1.+flash*1.7),1.);
 #include <colorspace_fragment>
}`}));
scene.add(sky);
// Harbor basin and the broken industrial skyline
for(let i=0;i<105;i++){
 let angle=i*2.4,rad=38+rand()*18,x=Math.cos(angle)*rad,z=Math.sin(angle)*rad,h=3+rand()**2*(z<0&&Math.abs(x)<12?7:16);
 box(steel,x,h/2-1,z,4+rand()*6,h,6);
 if(i%3===1){cyl(black,x,h+1,z,.24,7);cyl('!#ff502e',x,h+4.52,z,.15,.12)}
 for(let j=0;j<4;j++)box('!#ffce79',x+rand()*3-1,h*rand(),z+3.01,.35,.3,.05);
}
function crane(x,z,h,dir){
 const at=(a,b,c)=>[x+a*dir,h*b,z+c],brace=(a,b,r,c=gold)=>beam(at(...a),at(...b),r,c);
 for(let i of [-1,1])for(let j of [-1,1]){
 brace([i*2,-.06,j*2],[i*.83,.61,j*.94],.27,steel);
 brace([i*2,.03,j*2],[-i*.83,.58,j*.94],.098,steel)
 }
 box(steel,x,h*.57,z,4.7,.52,4.2);cyl(gold,x,h*.66,z,1.1,h*.19);
 box(rust,x-dir*2,h*.75,z,5,1.7,2.7);box(gold,x+dir*.6,h*.78,z+1,2.2,2.25,1.9);
 box(black,x+dir*.6,h*.8,z+1.96,1.99,.96,.03);
 for(let i of [-1,1]){
 brace([-2,.8,i],[-.8,1.13,i],.13);brace([1,.76,i],[-.8,1.13,i],.11);
 brace([-.8,1.13,i],[10,1.28,i*.55],.048,black);
 brace([-.8,1.13,i],[-4,.78,i],.047,black);
 for(let j=0;j<2;j++)brace([0,.73+j*.08,i*.55],[12,1.31+j*.08,i*.55],.105);
 for(let k=0;k<16;k++)brace([k*.75,.73+k*.58/16+k%2*.08,i*.55],[(k+1)*.75,.73+(k+1)*.58/16+(k+1)%2*.08,i*.55],.062);
 brace([11.9,1.34,i*.24],[11.9,.61,i*.24],.024,black)
 }
 box(black,...at(11.9,.61,0),.4,.6,.6);cyl('!#ff3010',...at(-.8,1.15,.9),.15,.2);halo(...at(-.8,1.15,1.02),2,2,0xff3010)
}
crane(15,-8,12,-1);crane(-21,-22,15,1);crane(-19,23,12,1);crane(25,22,17,-1);
const lx=5.65,lz=-15.6;
function tower(){
 for(let i=0;i<6;i++){
 let g=new T.CylinderGeometry(1.08+(5-i)*.145,1.08+(6-i)*.145,2.1,32);
 solid(g,i%2===1?0xaa3924:0xd2cfba,lx,1.05+i*2.1,lz,1,1,1);
 let r=1.08+(5.5-i)*.145;
 cyl(steel,lx,i*2.1,lz,r+.12,.07);
 box(black,lx,i*2.1+.95,lz+r,.37,.94,.14);
 box(i%2?'!#ffc682':steel,lx,i*2.1+.95,lz+r+.08,.21,.67,.02)
 }
 cyl(black,lx,12.64,lz,1.85,.32);cyl(steel,lx,13.1,lz,1.12,.75);
 for(let i=0;i<18;i++){
 let a=i*pi/9; cyl(black,lx+1.76*Math.cos(a),13.2,lz+1.76*Math.sin(a),.038,.96);
 if(i%2===0)cyl(steel,lx+Math.cos(a),14.28,lz+Math.sin(a),.06,1.76)
 }
 for(let y of [13.2,13.65]){let tor=new T.TorusGeometry(1.77,.045,6,44);solid(tor,steel,lx,y,lz,1,1,1,pi/2)}
 cyl('!#ffbd75',lx,14.22,lz,.86,1.42);cyl(black,lx,15,lz,1.38,.22);
 solid(new T.ConeGeometry(1.38,1.15,24),rust,lx,15.67,lz,1,1,1);cyl(black,lx,16.78,lz,.04,2.1);
 halo(lx,14.3,lz+1.2,8,8,0xff7d26,1);halo(lx,14.3,lz+1.25,12,.42,0xffb258,.75);
 let pivot=new T.Group();pivot.position.set(lx,14.22,lz);scene.add(pivot);
 let beamLight=new T.Mesh(new T.ConeGeometry(4.5,32,32,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying float a;void main(){a=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(1.,.78,.43,.22*a*a);}'}));
 beamLight.position.z=16;beamLight.rotation.x=-pi/2;pivot.add(beamLight);clockwork.push(t=>pivot.rotation.y=t*.47-1.2)
}
tower();
function depot(x,z,w,d,h,id){
 box(0x364953,x,h*.5,z,w,h,d);box(black,x,h,z,w+.46,.29,d+.46);
 for(let side of [-1,1]){
 let face=x+side*(w*.5+.04);
 for(let i=-d/2;i<d/2;i+=.4)box(0x495a60,face,h/2,z+i,.1,h,.078);
 for(let i=-d/2+1.5;i<d/2;i+=3){
 box(black,face+side*.1,h*.78,z+i,.14,1.55,2.82);
 for(let j=-1;j<=1;j++)for(let k of [-1,1])box(rand()<.23?'!#ffb45b':0x526975,face+side*.18,h*.78+k*.35,z+i+j*.9,.045,.61,.82);
 box(steel,face+side*.24,h*.5,z+i+1.5,.47,h,.24)
 }
 let p=face+side*.2;
 box(black,p,2.3,z,.35,4.6,5.9);
 for(let j=0;j<22;j++)box(0x566267,p+side*.18,.1+j*.19,z,.04,.13,5.3);
 panel(id,p+side*.23,5.12,z,5.4,1.24,'#b74721','#fff3cd',side*pi/2)
 }
 for(let i=-w/2;i<=w/2;i+=.39)box(0x4e6266,x+i,h/2,z+d/2,.09,h,.15);
 box(black,x,h*.6,z+d/2+.14,w,.2,.4);
 for(let j=0;j<4;j++)cyl(steel,x+j-w*.4,h+1,z,.29,3.7)
}
depot(-15,1,9,28,10,'干 船 坞');depot(16,10,11,19,8,'PIER 09');depot(-3,25,28,9,9,'泵 房');
function container(x,z,y,c,w=2.6,d=6){
 box(c,x,1.31+y,z,w,2.62,d);
 if(!y)block(x,z,w,d,2.64,true);
 else {const base=blockers[blockers.length-1];base.h=5.28;base.climb=false}
 for(let j of [-1,1]){
 for(let k=-d*.5+.2;k<d*.5;k+=.28)box(c,x+j*w*.5,1.32+y,z+k,.135,2.41,.11);
 for(let k of [.11,2.55])box(steel,x+j*w*.5,k+y,z,.17,.15,d+.1);
 for(let k of [-1,-.68,.68,1])cyl(steel,x+k,y+1.32,z+j*(d/2+.06),.045,2.41);
 for(let k of [.21,2.45])box(steel,x,k+y,z+j*d*.5,w,.12,.17)
 }
 panel('海 运',x,y+1.7,z+d*.5+.02,1.18,.48,'#213540','#e2e8dd')
}
container(-7.4,4,0,0x356373);container(-7.4,4,2.64,rust);container(-4.7,-6,0,rust);container(-7.55,-6,0,steel);container(7,-6.2,0,0x354f56);container(7,-6,2.64,0x934c2f);
container(-5.7,16,0,0x773729);container(6,15.8,0,steel);
// Yellow edges mark haul points on single containers and lower cargo stacks.
packing=true;
for(let [x,z] of [[-2.6,9.55],[2.8,-3.7],[-3.46,13.87],[3.75,14.1]]){
 block(x,z,1.95,1.84,1.53,true);
 box(0x314c55,x,.74,z,1.93,1.48,1.82);
 for(let side of [-1,1]){
  for(let i=-2;i<=2;i++)box(0x46646a,x+i*.345,.73,z+side*.915,.28,1.22,.045);
  for(let j of [-1,1])box(steel,x+.93*side,.76,z+j*.88,.14,1.52,.14);
  box(gold,x,.23,z+side*.95,1.8,.095,.05);
  panel('↑ UP',x,.94,z+side*.95,1,.48,'#19292d','#ffd070',side<0?pi:0)
 }
 box(0x43616b,x,1.47,z,1.94,.12,1.86);
}
for(let b of blockers.filter(b=>b.climb)){
 for(let s of [-1,1]){
  box('!#ffc358',b.x,b.h-.06,b.z+s*b.d,b.w*2,.095,.1);
  box('!#ffc358',b.x+s*b.w,b.h-.06,b.z,.1,.095,b.d*2);
  for(let i=-2;i<=2;i++)box(steel,b.x+i*.24,b.h+.008,b.z,.13,.016,.88)
 }
}
packing=false;
function street(x,z,side){
 let yy=6+rand();cyl(black,x,yy/2,z,.093,yy);cyl(steel,x,.58,z,.18,1.16);
 beam([x,yy-1,z],[x+side*.9,yy,z],.045,black);box(black,x+side*.79,yy,z,1.7,.12,.15);
 let p=x+side*1.46;box(steel,p,yy-.14,z,.82,.25,.48);box('!#fff9d7',p,yy-.29,z,.71,.07,.41);halo(p,yy-.4,z,3.8,3.8,0xffac54,1.1);halo(p,yy-.37,z,6,.25,0xffc37c,.62);
 return [x,yy-.23,z]
}
for(let side of [-1,1]){
 let a=street(side*8,-11,-side),b=street(side*8.85,1,-side),c=street(side*8.6,12,-side);
 for(let j=0;j<3;j++){cable(a,b,1.24+j*.22);cable(b,c,.84+j*.16);a[1]-=.09;b[1]-=.09;c[1]-=.1}
 for(let z of [-12.4,19.9]){
 box(steel,0,.17,z,21,.34,.34);for(let i=-10;i<=10;i+=2)cyl(black,i,.63,z,.055,1.19);
 for(let y of [.67,1.17])box(black,0,y,z,21,.055,.075)
 }
}
cable([-10,9,1],[10,9.3,5],2.2);cable([-10,9.3,1],[10,9.6,5],2.15);
for(let j of [-1,1])for(let i=-12;i<=20;i+=2){
 box(steel,j*10.15,.23,i,.45,.46,2);box(i%4?gold:black,j*10,.47,i,.18,.035,2)
}
// Disabled service van and burning engine bay
function van(x,z){
 block(x,z,2.38,4.66,2.38);
 box(black,x,.56,z,2.27,.37,4.52);box(0x964828,x,1,z,2.31,.82,4.46);
 box(steel,x,1.65,z-.96,2.34,1.63,2.37);box(black,x,1.8,z+.48,2.22,.99,1.13);
 box(rust,x,2.32,z+.44,2.37,.16,1.49);
 for(let s of [-1,1]){
 box(gold,x+s*1.12,1.86,z+1.06,.11,1,.12);
 box(white,x+s*1.16,1.29,z,.045,.09,4.4);
 for(let k of [-1.43,1.43]){
 cyl(black,x+s*1.09,.47,z+k,.48,.32,0,0,pi/2);
 cyl(steel,x+s*1.26,.47,z+k,.28,.04,0,0,pi/2)
 }
 box('!#fff0b0',x+s*.82,1,z+2.24,.42,.22,.06);halo(x+s*.82,1,z+2.32,1.6,1.6,0xff9436)
 }
 box(black,x,.63,z+2.25,2.41,.22,.22);for(let j=-4;j<=4;j++)box(black,x+j*.12,1,z+2.24,.067,.46,.06);
 panel('救 援',x-1.18,1.95,z-.99,1.8,.7,'#293e46','#eee8cb',-pi/2);
}
van(5.12,3.7);
for(let [x,z] of [[-4,8],[3.5,-8],[-2.7,16.9],[7.9,10]]){
 block(x,z,1.65,1.1);
 for(let j of [-.39,.39]){
 let k=x+j;cyl(rust,k,.53,z,.37,1.06);
 for(let h of [.04,.27,.79,1.05])cyl(black,k,h,z,.392,.05);cyl(gold,k,.66,z,.379,.12)
 }
}
for(let i=0;i<340;i++){
 let x=(rand()-.5)*20,z=rand()*32-12;if(Math.abs(x)<2.5&&rand()>.15)continue;
 let s=.035+rand()**4*.27;box(rand()<.14?rust:steel,x,.016,z,s,.22*s,s*.61,rand()*.4,rand()*6,0)
}
for(let {g,items,lit,parent} of batch.values()){
 let inst=new T.InstancedMesh(g,lit?new T.MeshPhongMaterial({shininess:18,specular:0x273335}):new T.MeshBasicMaterial(),items.length);
 items.forEach(([m,c],i)=>{m.updateMatrix();inst.setMatrixAt(i,m.matrix);inst.setColorAt(i,c)});parent.add(inst)
}

// Low-resolution mirrored pass sampled through the wet concrete shader
let mirror=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(640,360),screen=new T.Vector2();
const deck=canvas(1536,1536,(q,w,h)=>{
 q.fillStyle='#434c50';q.fillRect(0,0,w,h);q.translate(768,768);q.scale(38.4,38.4);
 for(let x=-12;x<12;x+=3)for(let y=-20;y<20;y+=4){
 q.fillStyle='rgba(0,0,0,'+rand()*.25+')';q.fillRect(x,y,3,4);q.strokeStyle='#252b30';q.lineWidth=.022;q.strokeRect(x,y,3,4)}
 for(let j of [-1,1]){
 q.fillStyle='#cf943d';q.fillRect(j*3,-16,.1,36);
 for(let z=-14;z<20;z+=2.2){q.fillStyle='#b1ada0';q.fillRect(j*2.8,z,.075,.95)}
 for(let z=-12;z<20;z+=4){q.fillStyle='#222629';q.fillRect(j*5,z,.48,.73);q.fillStyle='#454c4f';for(let i=0;i<8;i++)q.fillRect(j*5,z+.093*i,.48,.026)}
 }
 q.fillStyle='#eec477';q.font='bold 1.2px Arial';q.textAlign='center';q.fillText('09',0,7);q.fillRect(-1.12,7.15,2.24,.08);
 for(let b of blockers){q.fillStyle='rgba(0,0,0,.16)';for(let i=.08;i<1;i+=.12)q.fillRect(b.x-b.w-i,b.z-b.d-i,b.w*2+2*i,b.d*2+2*i)}
 for(let i=0;i<75000;i++){q.fillStyle=rand()<.5?'#141b2055':'#7e898b42';q.fillRect(rand()*24-12,rand()*39-19,rand()*.09,rand()*.046)}
});deck.anisotropy=4;
let floor=new T.Mesh(new T.PlaneGeometry(21,33),new T.ShaderMaterial({
 uniforms:{...uniforms,mirrorMap:{value:target.texture},deck:{value:deck},screen:{value:screen}},vertexShader:vert,
 fragmentShader:fbm+`
 uniform sampler2D mirrorMap,deck;uniform vec2 screen;
 void main(){
 vec2 pos=world.xz,uv=gl_FragCoord.xy/screen;uv.y=1.-uv.y;
 float rough=f(pos*2.8),wet=smoothstep(.36,.62,rough);
 vec2 shift=texture2D(noiseMap,pos*vec2(.071,.28)).rg-.5;
 float ripple=(n(pos*vec2(11.,65.)+tm*2.)-.5);
 uv+=vec2(.013,.068)*(shift+vec2(ripple*.21,ripple*.45))*(1.2-wet*.92);
 vec3 base=texture2D(deck,pos*.025+.5).rgb;
 vec3 ref=texture2D(mirrorMap,clamp(uv,.001,.999)).rgb;
 float dist=distance(world,cameraPosition);
 float spec=clamp(.09+wet*.41+dist*.011,0.,.74);
 vec3 result=base*(.48+rough*.42)*(1.-wet*.61)+ref*spec;
 float hot=length((pos-vec2(5.1,5.35))*vec2(1.,.7));
 result+=vec3(1.,.24,.028)*(.8+.12*sin(tm*19.))*exp(-hot*.78)*(.5+wet);
 result=mix(result,vec3(.19,.32,.38),1.-exp(-dist*dist*.00065));
 gl_FragColor=vec4(result,1.);
 #include <colorspace_fragment>
 }`
}));floor.rotation.x=-pi/2;floor.position.z=3.8;scene.add(floor);
let fire=lamp(5,2.35,5.65,0xff6813,48,10);lamp(-4,3,7,0xff802f,24,9);lamp(0,3,15,0x58cbff,18,9);
let smokeTexture=canvas(128,128,(q,w,h)=>{
 for(let i=0;i<180;i++){q.fillStyle='rgba(255,255,255,.07)';q.beginPath();q.arc(64+(rand()+rand()-1)*42,64+(rand()+rand()-1)*42,4+rand()*18,0,pi*2);q.fill()}
});
for(let [x,z,y,size] of [[5.04,5.27,1.46,1],[-5.4,-3,.12,.65],[-4,7.95,1.12,.55],[3.3,17,.02,.71]]){
 let glow=halo(x,y+.65,z+.32,5*size,5*size,0xff520a,1.26);
 clockwork.push(t=>{glow.material.opacity=1.04+.16*Math.sin(t*28)});
 for(let i=0;i<28;i++){
 let s=i<10,u=rand(),p=rand()*5,rx=rand()-.5;
 let o=halo(x,y,z,1,1,0xff6010,1,smokeTexture);
 if(s){o.material.blending=T.NormalBlending;o.material.color.set(0x202529);o.material.fog=true}
 clockwork.push(t=>{
 let a=(t*(s?.21:.94+u*.6)+i*.187)%1,k=size*(s?1.4+a*4:(1.04-a)*(.7+u));
 o.position.set(x+size*(rx*1.54+.21*Math.sin(t*4+p)+a*a*(s?3:.53)),y+size*(s?1.45+a*6:a*(1+2.38*u)),z+.28*Math.sin(p*7));
 o.scale.set(k,k*(s?1.12:1.96),1);o.material.rotation=s?p+t*.3:.21*Math.sin(t*7+p);
 o.material.opacity=(1-a)*(s?.72:1.04);if(!s)o.material.color.setRGB(1,.06+.73*(1-a)**4,.013)
 })
 }
}
let rainCount=2600,coords=new Float32Array(rainCount*6),geom=new T.BufferGeometry();
for(let i=0;i<coords.length;i+=6){coords[i]=rand()*32-16;coords[i+1]=rand()*17;coords[i+2]=rand()*43-17}
geom.setAttribute('position',new T.BufferAttribute(coords,3));let rain=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xbfe7ff,transparent:true,opacity:.26,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
const splashes=new T.InstancedMesh(new T.RingGeometry(.8,1,10),new T.MeshBasicMaterial({transparent:true,opacity:.24,color:0x9cbbc6,depthWrite:false}),260);
splashes.frustumCulled=false;scene.add(splashes);
let m=new T.Object3D();m.rotation.x=-pi/2;
function render(t,dt,flash){
 hemi.intensity=1.48+flash*3.5;sun.intensity=1.87+flash*6;fire.intensity=42+7*Math.sin(t*25)+4*Math.cos(t*42);
 uniforms.tm.value=t;uniforms.flash.value=flash;
 sky.position.copy(camera.position);for(let f of clockwork)f(t);
 for(let i=0;i<coords.length;i+=6){
 let v=11+i%7;coords[i]+=dt*2.1;coords[i+1]-=dt*v;
 if(coords[i+1]<0){coords[i]=rand()*32-16;coords[i+1]=16+rand();coords[i+2]=rand()*43-17}
 coords[i+3]=coords[i]-.045;coords[i+4]=coords[i+1]+v*.019;coords[i+5]=coords[i+2]
 }
 geom.attributes.position.needsUpdate=true;
 for(let i=0;i<260;i++){
 let s=((t*1.8+i*.316)%1)*.081;
 m.position.set(Math.sin(i*152.2)*9,.008,Math.sin(i*71)*16+4);m.scale.setScalar(s);m.updateMatrix();splashes.setMatrixAt(i,m.matrix)
 }
 splashes.instanceMatrix.needsUpdate=true;
 renderer.getDrawingBufferSize(screen);let w=Math.min(720,screen.x*.5)|0,h=Math.floor(w/camera.aspect);
 if(target.width!==w||target.height!==h)target.setSize(w,h);
 mirror.copy(camera);mirror.position.y*=-1;mirror.rotation.x*=-1;mirror.rotation.z*=-1;
 floor.visible=rain.visible=splashes.visible=false;
 renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,mirror);renderer.setRenderTarget(null);
 floor.visible=rain.visible=splashes.visible=true;renderer.clear();renderer.render(scene,camera)
}
return {blockers,render,halo,lamp,flare,canvas,cargo}
}

