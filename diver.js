// Drowned salvage crews. Parts are baked together per joint, then shared by
// every individual of that type. All dimensions before scaling are in metres.
(function (T) {
  'use strict';
  const { sin, cos, max, min, PI } = Math;
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const cloth = new T.MeshPhongMaterial({
    vertexColors:true, specular:0x384649, shininess:24
  });
  const ember = new T.MeshBasicMaterial({ vertexColors:true, toneMapped:false });
  const forms = new Map();
  const haloMap = new Uint8Array(64*64*4);
  for(let j=0;j<64;j++) for(let i=0;i<64;i++){
    const r = Math.hypot(i-31.5,j-31.5)/32;
    haloMap.set([255,255,255,255*max(0,1-r)**3],(64*j+i)*4);
  }
  const halo = new T.DataTexture(haloMap,64,64);
  halo.magFilter = halo.minFilter = T.LinearFilter;
  halo.needsUpdate = true;
  const flare = new T.SpriteMaterial({
    map:halo, color:0xff460b, depthWrite:false, blending:T.AdditiveBlending,
    transparent:true, fog:true, toneMapped:false
  });
  const rubber=0x192629, black=0x111819, iron=0x39474a, tin=0x84999a,
    copper=0xad6137, brass=0xe39946, salt=0xded6af, coral=0x973625,
    bone=0xd6aa77, rot=0x573434, kelp=0x304444;

  function sculpt(kind) {
    const heavy=kind===2||kind===5, fast=kind===1||kind===3;
    const coat=[0xbe6022,0x486c70,0x31474c,0x81509b,0x809c32,0xac2d21][kind];
    const panel=[0x6e391d,0x264145,0x223032,0x352746,0x254735,0x562232][kind];
    const glowColor=[0xff460b,0xff460b,0xff460b,0xe375ff,0xb7ff40,0xff264c][kind];
    const trim=heavy ? brass : salt;
    let seed=73821+kind;
    const rng=()=> (seed=seed*16807%2147483647)/2147483647;
    const root=new T.Group();
    function joint(parent,name,x,y,z) {
      const n=new T.Group();
      n.position.set(x,y,z);
      n.name=name;
      parent.add(n);
      return n;
    }
    let pos=[],norm=[],col=[];
    function bake(node,material=cloth) {
      const geo=new T.BufferGeometry();
      for(const [key,data] of [['position',pos],['normal',norm],['color',col]])
        geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
      node.add(new T.Mesh(geo,material));
      pos=[]; norm=[]; col=[];
    }
    // Weathering follows the facets, with a darkened underside and seams.
    function part(g,color,x,y,z,rotX=0,rotY=0,rotZ=0,wear=.14) {
      const q=rotX?.isQuaternion ? rotX : new T.Quaternion().setFromEuler(new T.Euler(rotX,rotY,rotZ));
      g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));
      const p=g.attributes.position, n=g.attributes.normal, idx=g.index;
      const c=new T.Color(color);
      let stain=1;
      for(let k=0;k<(idx?idx.count:p.count);k++){
        const i=idx?idx.getX(k):k;
        if(k%3===0) stain=1-wear*(rng()**3*2-.2);
        const s=stain*(1+wear*n.getY(i));
        pos.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);
        norm.push(n.getX(i),n.getY(i),n.getZ(i));
        col.push(c.r*s,c.g*s,c.b*s);
      }
    }
    function oval(color,x,y,z,w,h,d,rz=0,seg=9) {
      part(new T.SphereGeometry(1,seg,6).scale(w,h,d),color,x,y,z,0,0,rz);
    }
    function plate(color,x,y,z,w,h,d,rz=0,rx=0) {
      part(new T.BoxGeometry(w,h,d),color,x,y,z,rx,0,rz);
    }
    function rod(color,a,b,r,s=r,num=7) {
      const delta=v(...b).sub(v(...a)),l=delta.length();
      const q=new T.Quaternion().setFromUnitVectors(v(0,1,0),delta.normalize());
      part(new T.CylinderGeometry(s,r,l,num),color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,q);
    }
    function ring(color,x,y,z,r,t) {
      part(new T.TorusGeometry(r,t,5,18),color,x,y,z);
    }
    function hose(color,points,r) {
      const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)));
      part(new T.TubeGeometry(curve,14,r,6,false),color,0,0,0);
    }
    function reef(x,y,z,k,side) {
      for(let i=0;i<5;i++){
        const u=x+side*(rng()-.5)*.14*k, w=z+(rng()-.5)*.18*k;
        const a=[u,y,w], b=[u+side*rng()*.14*k,y+(.08+rng()*.10)*k,w-.05*k];
        const c=[b[0]+side*(rng()-.3)*.1*k,b[1]+rng()*.13*k,b[2]+(rng()-.5)*.1*k];
        rod(rot,a,b,.046*k,.023*k,5);
        rod(coral,b,c,.027*k,.011*k,5);
        rod(i%2 ? bone : copper,c,[c[0]+side*.019*k,c[1]+.039*k,c[2]],.014*k,.002*k,4);
        if(i%2) rod(coral,b,[b[0]+side*.12*k,b[1]+.035*k,b[2]],.017*k,.003*k,5);
      }
    }
    function barnacles(x,y,z,r,count) {
      for(let i=0;i<count;i++){
        const a=x+(rng()-.5)*r, b=y+(rng()-.5)*r, d=.009+rng()*.018;
        rod(i%3 ? bone : tin,[a,b,z],[a,b+.006,z+d*1.3],d,d*.72,6);
        rod(rot,[a,b+.006,z+d*1.3],[a,b+.006,z+d*1.4],d*.42,d*.42,5);
      }
    }
    const hip=joint(root,'hip',0,.87,0);
    oval(iron,0,.045,0,.213,.16,.146);
    plate(rubber,0,.085,0,.422,.083,.299);
    plate(tin,0,.085,.157,.105,.071,.022);
    for(const side of [-1,1]){
      plate(black,.168*side,.046,.13,.117,.149,.087,-.15*side);
      plate(kelp,.168*side,.058,.17,.115,.066,.029,-.15*side);
    }
    bake(hip);

    const chest=joint(hip,'chest',0,.105,0);
    oval(panel,0,.214,0,.226,.322,.156);
    oval(coat,0,.345,.008,.283,.23,.175);
    plate(iron,0,.298,-.17,.37,.54,.13);
    for(const side of [-1,1]){
      const tank=.106*side;
      rod(iron,[tank,.01,-.23],[tank,.54,-.23],.098,.098,10);
      oval(copper,tank,.55,-.23,.097,.079,.097);
      plate(black,tank,.638,-.23,.074,.056,.075);
      for(const y of [.1,.39]) rod(rubber,[tank,y,-.23],[tank,y+.043,-.23],.102,.102,10);
      oval(coat,side*.104,.283,.104,.112,.25,.085,-side*.11);
      plate(rubber,side*.127,.325,.175,.056,.418,.041,-side*.11);
      plate(trim,side*.131,.375,.198,.033,.152,.009,-side*.11);
      plate(tin,side*.113,.255,.203,.072,.041,.016,-side*.11);
      plate(black,side*.106,.142,.183,.154,.116,.04,-side*.06);
      plate(heavy?brass:coat,side*.106,.161,.211,.145,.052,.016,-side*.06);
      for(let i=0;i<4;i++){
        const length=rng()*.185+.067;
        rod(panel,[side*(.15+i*.022),.115,.039],[side*(.133+i*.034),.115-length,.055],.031,.004,4);
      }
      hose(rubber,[[tank,.635,-.23],[.237*side,.61,-.04],[.211*side,.41,.197],[.178*side,.285,.243],[.06*side,.40,.22]],.024);
    }
    for(let i=0;i<4;i++) plate(iron,0,.07+i*.088,.185,.041,.066,.042);
    rod(rubber,[0,.448,0],[0,.567,0],.201,.189,16);
    rod(heavy?brass:iron,[0,.49,0],[0,.55,0],.231,.219,18);
    rod(tin,[0,.55,0],[0,.563,0],.218,.21,18);
    if(heavy){
      plate(iron,0,.302,.211,.358,.28,.101);
      for(let i=0;i<5;i++) plate(i===0?brass:rubber,0,.214+i*.04,.265,.289,.029,.019);
      reef(.14,.55,-.245,1.18,1);
    }
    barnacles(-.133,.265,.194,.155,10);
    reef(-.173,.529,-.16,heavy?1.35:fast?.6:.89,-1);
    bake(chest);
    if(kind>=3){
      for(let side of [-1,1]){
        if(kind===4){
          for(let i=0;i<4;i++)oval(glowColor,side*(.26+i*.044),.48+i*.048,-.102,.116,.138,.116);
          oval(0xd2ff78,side*.092,.285,.205,.077,.08,.053)
        }else{
          for(let i=0;i<3;i++){
            const h=kind===5?.51:.29;
            rod(glowColor,[side*.28,.42,-.098+i*.083],[side*(.47+i*.058),.42+h-i*.09,-.15+i*.076],.065,.003)
          }
        }
      }
      bake(chest,ember)
    }

    const head=joint(chest,'head',0,.639,.04);
    oval(black,0,-.088,0,.116,.119,.114);
    oval(heavy?copper:iron,0,.023,0,.17,.19,.163,0,16);
    oval(heavy?brass:coat,0,.086,-.003,.178,.144,.164,0,14);
    for(const side of [-1,1]){
      rod(black,[side*.139,.01,0],[side*.192,.01,0],.082,.082,10);
      rod(heavy?brass:tin,[side*.177,.01,0],[side*.197,.01,0],.059,.056,10);
      hose(iron,[[side*.16,-.004,.008],[side*.153,-.101,.107],[side*.088,-.135,.177],[side*.051,-.098,.18]],.022);
    }
    rod(black,[0,.018,.056],[0,.018,.173],.154,.134,20);
    ring(heavy?brass:tin,0,.018,.15,.137,.019);
    ring(copper,0,.018,.17,.121,.008);
    for(let i=0;i<10;i++){
      const a=i*PI/5;
      plate(iron,.138*cos(a),.018+.138*sin(a),.168,.019,.017,.012,a);
    }
    plate(black,0,-.078,.178,.121,.102,.063);
    for(let i=0;i<4;i++) plate(tin,0,-.107+i*.021,.213,.079,.009,.011);
    for(const side of [-1,1]){
      plate(iron,side*.074,.086,.177,.116,.041,.021,side*.3);
      rod(rubber,[side*.093,.112,.175],[side*.086,-.059,.18],.007,.007,5);
    }
    if(fast) reef(.107,.12,-.035,.58,1);
    barnacles(-.118,.107,.125,.075,5);
    bake(head);
    for(const side of [-1,1]){
      if(kind===5)rod(glowColor,[side*.12,.115,0],[side*.23,.41,0],.06,.005);
      plate(glowColor,side*.051,.032,.181,.093,.054,.015,side*.24);
      plate(0xffce69,side*.051,.034,.19,.075,.031,.008,side*.24);
      plate(0xfffce1,side*.046,.033,.195,.032,.021,.003,side*.24);
    }
    bake(head,ember);
    const glow=new T.Sprite(flare.clone());glow.material.color.set(glowColor);
    glow.position.set(0,.03,.214);
    glow.scale.set(.63,.399,1);
    head.add(glow);

    for(const s of [-1,1]){
      const upper=joint(chest,'upper'+s,s*.284,.417,0);
      oval(coat,0,-.033,0,.121,.137,.125);
      rod(panel,[0,-.335,0],[0,0,0],.081,.112,10);
      rod(trim,[0,-.179,0],[0,-.143,0],.107,.11,10);
      rod(rubber,[0,-.201,0],[0,-.181,0],.107,.105,10);
      oval(iron,0,-.32,-.018,.089,.091,.093);
      if(s===-1||heavy){
        oval(heavy?iron:rot,.019*s,.006,0,.161,.144,.154);
        reef(s*.06,.075,0,heavy?1.03:.7,s);
        barnacles(.051*s,.015,.14,.135,8);
      } else {
        plate(iron,0,-.055,.115,.113,.108,.022);
        plate(trim,0,-.055,.127,.077,.031,.004);
      }
      bake(upper);
      const lower=joint(upper,'lower'+s,0,-.323,0);
      rod(coat,[0,-.26,0],[0,0,0],.067,.088,9);
      for(let i=0;i<4;i++){
        oval(i===3?trim:panel,0,-.064-i*.045,0,.089-i*.004,.022,.093-i*.004,s*.12);
      }
      rod(black,[0,-.309,0],[0,-.224,0],.068,.079,9);
      if(s===-1 || heavy) barnacles(0,-.091,.077,.119,6);
      bake(lower);
      const wrist=joint(lower,'wrist'+s,0,-.29,0);
      oval(rot,0,-.071,.004,.074,.098,.054);
      plate(iron,0,-.06,-.033,.125,.088,.039);
      for(let i=-2;i<=1;i++){
        const x=(i+.5)*.033, d=.204-Math.abs(i+.5)*.014;
        rod(rot,[x,-.102,.01],[x*1.31,-d,.018],.019,.013,5);
        rod(bone,[x*1.31,-d,.018],[x*1.26,-d-.057,.075],.014,.002,5);
      }
      rod(rot,[-s*.045,-.066,.02],[-s*.092,-.125,.06],.028,.012,6);
      bake(wrist);
      const thigh=joint(hip,'thigh'+s,s*.121,0,0);
      rod(kelp,[0,-.393,0],[0,0,0],.083,.112,10);
      oval(iron,s*.055,-.193,.012,.077,.113,.091);
      plate(rubber,s*.061,-.192,.082,.117,.125,.026);
      plate(iron,s*.061,-.168,.101,.111,.057,.021);
      rod(black,[0,-.316,0],[0,-.278,0],.099,.099,10);
      bake(thigh);
      const shin=joint(thigh,'shin'+s,0,-.393,0);
      oval(black,0,0,.008,.091,.098,.098);
      plate(iron,0,-.02,.084,.141,.136,.048);
      rod(panel,[0,-.365,0],[0,-.011,0],.067,.085,10);
      rod(black,[0,-.37,0],[0,-.18,0],.078,.095,10);
      rod(trim,[0,-.191,0],[0,-.157,0],.096,.096,10);
      for(let i=0;i<3;i++)plate(iron,0,-.248-i*.035,.081,.105,.017,.016);
      bake(shin);
      const foot=joint(shin,'foot'+s,0,-.377,0);
      oval(rubber,0,-.023,.05,.095,.082,.157);
      plate(black,0,-.074,.053,.177,.049,.294);
      plate(iron,0,-.034,.159,.161,.062,.088);
      bake(foot);
    }
    if(heavy) root.scale.set(1.54,1.295,1.39);
    if(fast) root.scale.set(.84,.973,.91);
    if(kind===5)root.scale.set(1.94,1.63,1.65);
    return root;
  }
  window.makeDiver=function(kind=0) {
    if(!forms.has(kind)) forms.set(kind,sculpt(kind));
    const root=forms.get(kind).clone(true);
    const bones={};
    root.traverse(n=>{ if(n.name) bones[n.name]=n; });
    const {hip,chest,head}=bones;
    const fast=kind===1||kind===3, heavy=kind===2||kind===5;
    const offset=Math.random()*PI*2;
    let stride=offset, previous;
    root.step=function(time,speed=0,attack=0,hurt=0,death=0) {
      const dt=previous==null?0:min(.1,max(0,time-previous));
      previous=time;
      stride+=dt*(2.7+speed*3.6)*(heavy?.81:1);
      const moving=min(1,speed*1.45)*(1-death), t=time*2.7+offset;
      const wave=sin(stride), sway=wave*moving;
      const fall=death*death, fold=sin(death*PI);
      hip.position.set(.039*sway,.867-.055*moving-.035*sway*sway+.009*sin(t)-.69*fall-.228*fold-.019*attack,-.15*death);
      hip.rotation.set(-1.56*fall,.155*sway,.052*sway-.17*fold);
      chest.rotation.set((fast?.415:heavy?.135:.239)+.036*sin(t)+.058*sway+.238*attack-.42*hurt+.25*fold,-.37*sway+.061*cos(t)-.25*attack,.039*cos(t*.9)-.087*sway+.145*hurt);
      head.rotation.set(-.78*chest.rotation.x+.037*sin(t*2.1)-.27*hurt+.27*fold,.213*sway+.108*sin(t*.61),-.131+.098*sin(t*.56)+.18*hurt);
      for(const s of [-1,1]){
        const ph=stride+(s===1?0:PI), swing=sin(ph), lift=max(0,cos(ph));
        const knee=.109+moving*(.207+lift*(fast?1.17:.783))+.967*fold;
        const thigh=-.5*knee-(fast?.734:.475)*swing*moving+.07*death;
        bones['thigh'+s].rotation.set(thigh,s*.086,s*(.082+.25*death));
        bones['shin'+s].rotation.x=knee;
        bones['foot'+s].rotation.x=-thigh-knee+lift*moving*.44;
        const reach=attack*(s===1?1:.81);
        const arm=-.57+(fast?.83:.46)*moving*swing+.105*sin(t+s)-.107*s;
        bones['upper'+s].rotation.set(arm*(1-reach)-1.94*reach+.5*hurt+.36*death,-.167*s,s*(.279+.105*cos(ph)+.47*death+.26*hurt));
        bones['lower'+s].rotation.x=-(fast?1.02:.54)*(1-reach)-.165*cos(t+s)-.103*reach;
        bones['wrist'+s].rotation.set(.29+.161*sin(ph),-.38*s,-s*.113);
      }
    };
    root.step(0,0,0,0,0);
    return root;
  };
})(THREE);
