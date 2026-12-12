// Tidefall / diver's field-induction glove. Model coordinates are centimetres.
window.makeCaster = function makeCaster(type=0) {
  const T = THREE, V = T.Vector3, pi = Math.PI
  const root = new T.Group(), rotor = new T.Group(), tip = new T.Object3D()
  root.scale.setScalar(.01)
  root.add(rotor,tip)
  root.tip = tip
  tip.position.set(0,18,-64)
  rotor.position.set(0,11,-46)
  const graphite=0x212c35, dark=0x101820, steel=0x7c939d, silver=0xb3c0c0,
        blue=[0x374e5f,0x323455,0x542b31][type], amber=[0xf5a02e,0xdadffc,0xe24829][type], copper=0xb87546, cyan=[0x56f5ff,0xb591ff,0xffad34][type]
  let seed = 9812
  const rand = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296
  function texture(w,h,paint) {
    const c=document.createElement('canvas')
    c.width=w; c.height=h
    paint(c.getContext('2d'))
    const t=new T.CanvasTexture(c)
    t.colorSpace=T.SRGBColorSpace
    return t
  }
  const patina=texture(256,256,c=>{
    c.fillStyle='#eeeeee'; c.fillRect(0,0,256,256)
    for(let i=0;i<8000;i++){
      c.fillStyle=rand()<.55?'#ffffff54':'#00000026'
      c.fillRect(rand()*256,rand()*256,rand()*3,rand()*1.7)
    }
    for(let i=0;i<270;i++){
      c.fillStyle=i%3?'#10223080':'#fff8'
      const x=rand()*256, y=i<100?rand()*256:rand()**3*17+(i%2?242:0)
      c.fillRect(x,y,rand()*8,rand()*2)
    }
  })
  patina.wrapS=patina.wrapT=T.RepeatWrapping
  const metal=new T.MeshStandardMaterial({map:patina,vertexColors:true,metalness:.32,roughness:.44})
  const rubber=new T.MeshStandardMaterial({map:patina,vertexColors:true,metalness:.05,roughness:.79})
  const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const batches=new Map()
  let target=root
  function part(g,x,y,z,col,mat=metal,rx=0,ry=0,rz=0){
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
    if(!batches.has(target)) batches.set(target,new Map())
    const map=batches.get(target)
    if(!map.has(mat)) map.set(mat,{position:[],normal:[],color:[],uv:[],index:[]})
    const b=map.get(mat), offset=b.position.length/3, n=g.attributes.position.count
    const c=new T.Color(col)
    for(let i=0;i<n;i++) b.color.push(c.r,c.g,c.b)
    for(const a of ['position','normal','uv']) for(const v of g.attributes[a].array) b[a].push(v)
    if(g.index) for(const v of g.index.array) b.index.push(offset+v)
    else for(let i=0;i<n;i++) b.index.push(i+offset)
    g.dispose()
  }
  function box(x,y,z,w,h,d,color,bevel=0,rx=0,ry=0,rz=0,mat=metal){
    if(!bevel) return part(new T.BoxGeometry(w,h,d),x,y,z,color,mat,rx,ry,rz)
    const shape=new T.Shape(), a=w*.5-bevel, b=h*.5-bevel, r=Math.min(a*.55,b*.55,bevel*1.7)
    shape.moveTo(-a+r,-b)
    for(const [u,v] of [[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]]) shape.lineTo(u,v)
    shape.closePath()
    const geo=new T.ExtrudeGeometry(shape,{depth:d-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1})
    geo.translate(0,0,-d*.5+bevel)
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/w+.5,uv.getY(i)/h+.5)
    part(geo,x,y,z,color,mat,rx,ry,rz)
  }
  function axle(x,y,z,r,d,col,mat=metal,n=24,back=r) {
    part(new T.CylinderGeometry(back,r,d,n),x,y,z,col,mat,pi/2)
  }
  function ring(x,y,z,r,t,col,mat=metal){
    part(new T.TorusGeometry(r,t,8,32),x,y,z,col,mat)
  }
  function bulb(x,y,z,w,h,d,col,rz=0){
    part(new T.SphereGeometry(1,14,9).scale(w,h,d),x,y,z,col,rubber,0,0,rz)
  }
  function cord(points,r,col,mat=rubber,segments=18) {
    const curve=new T.CatmullRomCurve3(points.map(a=>new V(...a)))
    part(new T.TubeGeometry(curve,segments,r,7,false),0,0,0,col,mat)
  }
  // Ribbed pressure sleeve, seal bands, and curled rubber fingers.
  axle(0,0,12,8,34,graphite,rubber,20,11.7)
  for(let i=0;i<13;i++) ring(0,0,3+i*1.65,8.6+i*.15,.87,i%4?blue:graphite,rubber)
  for(const z of [-9,-5,-1,4,9]){
    axle(0,0,z,9.5+z*.09,3.5,z===-5?amber:dark,metal,16)
    ring(0,0,z+1.5,9.6+z*.09,.42,steel)
  }
  bulb(0,-.2,-17,8.1,6.2,11.2,blue)
  for(let i=0;i<4;i++){
    const x=-5.8+3.9*i, z=-25+Math.abs(i-1.4)*1.4
    bulb(x,-.3,z,2.35,4.8,4.2,graphite)
    bulb(x,-3.4,z+3.4,2.1,2.7,4.4,dark)
    box(x,2.5,z,3.35,2.6,5,blue,.45,-.28)
  }
  bulb(-7.1,-1,-17,3,4,6.6,graphite,.32)
  bulb(-8.2,-1.6,-22,2.65,3.6,4.1,blue,-.2)
  box(-9.2,.25,-20,1.75,3,6.5,amber,.4,.14,0,.14)
  // Ceramic shroud, mounting plate and graduated induction rings.
  box(0,6.3,-13,14,6,33,graphite,.8)
  box(0,10.5,-6,17.5,9,15,blue,.9)
  box(0,14.85,-9.4,11.8,1.25,8.5,amber,.37)
  for(let j=-2;j<=2;j++) {
    box(j*1.75,15.5,-9.5,1.2,.16,5.9,graphite,.045,0,.24)
    box(j*1.75,15.59,-9.5,.33,.07,4.85,cyan,0,0,.24,0,light)
  }
  if(type===0){
  axle(0,11,-24,4,33,dark)
  axle(0,11,-27,4.9,26,cyan,light)
  for(let i=0;i<10;i++){
    const z=-15-i*2.48
    axle(0,11,z,5.75,1.42,i%3===1?copper:graphite)
    ring(0,11,z+.6,5.6,.32,steel)
    ring(0,11,z-.72,5.6,.18,cyan,light)
  }
  for(const s of [-1,1]){
    box(7.45*s,10.2,-10.5,3.8,9.2,23.3,amber,.6)
    box(7.55*s,10.7,-24.6,2.2,5.2,23,blue,.33)
    box(7.35*s,13.1,-26.9,1.7,1.6,23,steel,.22)
    box(7.35*s,14,-28.5,.58,.22,13,cyan,0,0,0,0,light)
    for(let i=0;i<6;i++) box(7.68*s,14.82,-8-1.9*i,2.5,.13,.85,graphite,0,0,.32*s)
    for(const z of [-3,-20]) part(new T.CylinderGeometry(.62,.62,.28,6),7.35*s,14.88,z,steel)
    // Exposed flexible high-voltage braids between wrist and forward ring.
    for(let i=0;i<2;i++){
      cord([[s*6,5,11],[s*(11+i),6,3],[s*(12+i),7,-10],[s*10,7.5,-20],[s*7,9,-36]],.86,i?dark:copper)
    }
    for(const z of [-12,-10,-8]) box(12.3*s,7,z,3,3.8,1.1,steel,.22)
    box(7.65*s,10,-1.2,3.1,7.7,5.7,graphite,.42)
    axle(s*7.45,10,1.7,1.1,.4,silver,metal,6)
    axle(s*7.45,10,2,.6,.24,dark,metal,6)
    box(s*6,4.8,6,4,6.4,7,amber,.62)
    for(let i=0;i<4;i++) box(s*6,7.85,3.7+i*1.5,3,.45,.65,graphite)
  }
  axle(0,11,-38,8.2,4.8,graphite,metal,16)
  ring(0,11,-35.8,7.2,.57,silver)
  ring(0,11,-37,8.15,.36,amber)
  axle(0,11,-43,5.8,7,cyan,light)
  axle(0,11,-49,4.5,10,silver,metal,12)
  axle(0,11,-55,2.6,6,cyan,light,12,4.5)
  ring(0,11,-55,3.5,.6,copper)
  // Three insulated field vanes rotate about a suspended plasma core.
  target=rotor
  axle(0,0,0,7.65,4,graphite,metal,18)
  ring(0,0,1.9,7,.55,cyan,light)
  ring(0,0,-1.9,7,.45,steel)
  for(let i=0;i<3;i++){
    const a=i*pi*2/3+.38, s=-Math.sin(a), c=Math.cos(a)
    box(s*7,c*7,-1,4.4,3,9,amber,.5,0,0,a)
    box(s*7,c*7,-9,3.1,2.35,12,blue,.44,0,0,a)
    box(s*8.2,c*8.2,-10.1,1.5,.34,8.7,cyan,0,0,0,a,light)
    box(s*6.35,c*6.35,-15,2.85,2.7,4.7,copper,.4,-.4,0,a)
    axle(s*7,c*7,3.6,.88,.47,steel,metal,6)
  }
  target=root
  }else if(type===1){
    // Ice prism floating between twin ceramic fins.
    box(0,8,-25,13,7,32,blue,.84)
    for(const s of [-1,1]){
      box(s*6.8,11,-33,4.9,9,51,amber,.92)
      box(s*6.9,15.5,-32,3,.37,44,blue)
      box(s*6.9,15.76,-32,.84,.18,40,cyan,0,0,0,0,light)
      for(let i=0;i<7;i++)box(s*7.3,13,-14-i*5,5.6,6,.92,steel,.16)
      box(s*6.8,11,-60,2.6,6,10,cyan,.48,0,0,0,light)
    }
    target=rotor
    part(new T.OctahedronGeometry(1).scale(4,4,17),0,2,5,cyan,light)
    for(let i=0;i<4;i++)ring(0,0,i*4,4.3,.37,silver)
    target=root
  }else{
    // A rotating field of amber sound-wave petals.
    axle(0,11,-21,9.55,23,blue,metal,10)
    for(let i=0;i<4;i++)ring(0,11,-14-i*5,9.46,.66,i%2?cyan:amber,i%2?light:metal)
    axle(0,11,-37,10,11,amber,metal,12,12.2)
    target=rotor
    for(let i=0;i<8;i++){
      const a=i*pi/4, x=-Math.sin(a),y=Math.cos(a)
      box(x*11,y*11,1,6,3,15,graphite,.6,0,0,a)
      box(x*12.5,y*12.5,0,4,.8,10,cyan,0,0,0,a,light)
      box(x*11.7,y*11.7,-6,6,3,4,amber,.5,0,0,a)
    }
    ring(0,0,-6,10,.58,cyan,light)
    target=root
  }
  // Sloped charge monitor, shield lip, and paired fasteners.
  const slope=-.68
  box(0,13.1,.45,13,9,5,dark,.6,slope)
  box(0,13.5,.98,12.55,8.57,4.55,amber,.51,slope)
  box(0,14.25,1.95,11.25,7.45,2.95,graphite,.44,slope)
  for(const s of [-1,1]) for(const j of [-1,1])
    part(new T.CylinderGeometry(.32,.33,.22,6),s*4.97,15.25+j*2.16,3.2-j*1.74,steel,metal,pi/2+slope)
  for(const [parent,map] of batches) for(const [material,a] of map){
    const g=new T.BufferGeometry()
    for(const name of ['position','normal','color','uv']) g.setAttribute(name,new T.Float32BufferAttribute(a[name],name==='uv'?2:3))
    g.setIndex(a.index)
    parent.add(new T.Mesh(g,material))
  }
  let ctx
  const screen=texture(256,160,c=>ctx=c)
  const monitor=new T.Mesh(new T.PlaneGeometry(8.8,5.5),new T.MeshBasicMaterial({map:screen,toneMapped:false}))
  monitor.position.set(0,15.25,3.21)
  monitor.rotation.x=slope
  root.add(monitor)
  let last=-1
  function display(value){
    last=value
    ctx.fillStyle='#04151d'
    ctx.fillRect(0,0,256,160)
    ctx.fillStyle=value>2?['#a7ffff','#dcc5ff','#ffd484'][type]:'#ff854a'
    ctx.font='bold 126px monospace'
    ctx.textAlign='center'
    ctx.fillText(String(value).padStart(2,'0'),125,109)
    for(let i=0;i<12;i++){
      ctx.fillStyle=i*[24,12,6][type]<value*12?['#32e1f7','#b591ff','#ffa23d'][type]:'#1b3741'
      ctx.fillRect(10+i*20,122,15,21)
    }
    screen.needsUpdate=true
  }
  root.step=function(t,walk,kick,aim,recharge,charge,aspect){
    if(last!==charge) display(charge)
    const dip=Math.sin(pi*recharge), breath=Math.sin(t*2.35)
    const sway=walk*Math.sin(t*8.8), bounce=walk*Math.cos(t*17.6)
    const narrow=Math.min(1,aspect*.92)
    root.position.set((.223-.15*aim)*narrow+.014*sway-.10*dip,
      -.323+.013*aim+.004*breath+.009*bounce-.127*dip+.006*kick,
      -.535-.085*aim+.046*kick-.11*(1-narrow))
    root.rotation.set(.139-.044*aim+.037*kick+.01*bounce+.095*dip,
      (.297-.192*aim)*narrow+.013*sway-.34*dip,
      .16-.11*aim+.011*breath+.018*sway+.89*dip,'YXZ')
    rotor.rotation.z=t*.46+kick*.31+recharge*2*pi
  }
  root.step(0,0,0,0,0,24,16/9)
  return root
}
