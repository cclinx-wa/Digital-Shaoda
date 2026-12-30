// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 6889c79cc52dc139
// An open-top book tote worn on a diagonal shoulder strap. All surfaces
// share one draw and a tiny repeating warp/weft sample. The rig is in
// chest space, where the player faces +Z.
import * as T from './three.module.js'
const {PI,sin,cos,abs,pow}=Math
const tau=PI*2
const V=(...a)=>new T.Vector3(...a)
const curve=(p,e=.51)=>Math.sign(p)*pow(abs(p),e)
const tan=0xb98755,web=0x305852,twill=0x23453f,ivory=0xe0d3b4
const hem=0xc9b98e,thread=0xeee4c9,zip=0xc3a466

function weave(){
 const N=64,texels=new Uint8Array(N*N*4)
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const s=(i%4-1.5)/2,t=(j%4-1.5)/2
  const f=((i>>2)^(j>>2))&1
  const g=249-37*(f?s*s:t*t)-7*(1+sin(i*7+j*5))
  texels.set([g,g,g,255],(j*N+i)*4)
 }
 const a=new T.DataTexture(texels,N,N)
 a.wrapS=a.wrapT=T.RepeatWrapping
 a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter
 a.generateMipmaps=true;a.anisotropy=4;a.needsUpdate=true
 return new T.MeshStandardMaterial({map:a,vertexColors:true,side:T.DoubleSide,roughness:.88})
}
function sew(male,jacket){
 const pts=[],uv=[],rgb=[],faces=[]
 const add=(p,color,x,y,amount=1)=>{
  pts.push(p.x,p.y,p.z);uv.push(x*46,y*46)
  const c=new T.Color(color)
  rgb.push(c.r*amount,c.g*amount,c.b*amount)
 }
 function panel(W,H,fn){
  const base=pts.length/3
  for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){
   fn(i/W,j/H,i,j)
   if(i&&j){
    const a=base+j*(W+1)+i,b=a-W-1
    faces.push(b-1,b,a,b-1,a,a-1)
   }
  }
 }
 // A slightly fuller gusset at the bottom. The waxed base turns up
 // over the canvas. Two folds gather at each strap attachment.
 const base=male?-.112:-.105
 const around=t=>Math.atan2(curve(sin(tau*t),1/.37),curve(cos(tau*t),1/.59))
 const point=(a,t,d=0)=>{
  const s=curve(sin(a),.37),q=curve(cos(a),.59)
  const x=s*(.167+.008*t+.004*sin(4*t+3*s)+d)
  const y=.013+.019*s-.309*(1-t)-t**3*(.026*(1-s*s)+.005*cos(12*s))
  const r=.039+.027*(1-t)+.005*cos(5*t)
  const wrinkle=.004*sin(s*14+t*3.3)+.003*sin(s*4-t*13)
  const z=base-.057*(1-t)-(jacket?.013:0)+q*(r+d+wrinkle)
  return V(x-.047,y,z-.019)
 }
 function body(t0,t1,n,tint,pad,light=1){
  panel(68,n,(s,t)=>{
   const y=t0+(t1-t0)*t
   add(point(around(s),y,pad),tint,s*.8,.307*y,(.86+.14*y)*light)
  })
 }
 body(0,.216,5,web,.002)
 body(.205,.963,12,ivory,0)
 body(.946,1,2,hem,.001)
 body(.986,1,1,ivory,.002)
 body(.797,.999,3,hem,-.005,.69)
 for(const t of [0,.804,1])panel(68,1,(s,b)=>{
  const p=point(around(s),t,t===0?.002:t===1?.002-b*.007:-.009)
  // Fan the base and internal lining toward the centre. Spanning
  // opposing points creates long chords through the gathers.
  if(t!==1)p.lerp(V(-.047,t===0?-.296:-.061,base-(t===0?.08:.036)),b)
  add(p,t===1?thread:t===0?twill:0x3b382d,s*.8,b*.09)
 })
 const path=a=>new T.CatmullRomCurve3(a.map(v=>v.isVector3?v:V(...v)))
 function cord(color,r,p,n=15){
  const spline=path(p)
  const {normals,binormals}=spline.computeFrenetFrames(n,false)
  panel(6,n,(s,t,i,j)=>{
   const v=spline.getPointAt(t).addScaledVector(normals[j],r*cos(tau*s)).addScaledVector(binormals[j],r*sin(tau*s))
   add(v,color,s*.01,t*.29)
  })
 }
 // The pocket and insignia stay on the curved outside face.
 const skin=(x,t,off=.0025)=>point(PI-Math.asin(curve(x,1/.37)),t,off)
 const arc=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 for(const k of [-1,1])cord(hem,.002,arc(10,s=>point(k*1.916,.212+s*.788,.001)),16)
 for(const y of [.192,.232,.956])cord(y<.22?0x7e9684:thread,.00085,arc(24,s=>skin(s*1.96-.98,y,.0032)),34)
 panel(14,9,(s,t)=>{
  const p=skin((s-.5)*1.014,.325+.336*t,.006+.007*t*sin(PI*s))
  add(p,0xd0c29f,s*.171,t*.107)
 })
 for(const k of [-1,1])cord(hem,.0013,arc(9,t=>skin(k*.508,.322+.339*t,.0069)))
 cord(thread,.002,arc(14,s=>skin((s-.5)*1.014,.661,.006+.007*sin(PI*s))),22)
 panel(12,3,(s,t)=>add(skin((s-.5)*.412,.461+.111*t,.016),twill,s*.07,t*.036))
 for(const t of [.492,.513,.534]){
  cord(0xe4d3af,.0015,arc(12,s=>skin((s-.5)*.27,t+.009*sin(s*tau),.017)),15)
 }
 // Stitched webbing handles. One relaxed against the front, one
 // standing just above the book pocket. Reinforce the fasteners.
 function band(p,w,h,color,n,axis,ridge=false){
  const spline=path(p),rail=[],delta=V()
  for(let i=0;i<=n;i++){
   const t=i/n,at=spline.getPointAt(t),a=spline.getTangentAt(t)
   const b=axis(t),c=V().crossVectors(a,b).normalize()
   b.crossVectors(c,a).normalize()
   rail.push({at,b,c})
  }
  panel(12,n,(s,t,i,j)=>{
   const {at,b,c}=rail[j]
   const x=curve(cos(s*tau),.34),z=curve(sin(s*tau),.86)
   const v=delta.copy(at).addScaledVector(b,w*x).addScaledVector(c,h*z)
   add(v,color,x*w,t*.62,abs(x)>.97?.68:1)
  })
  if(ridge)for(const k of [-1,1])
    cord(0x9b9576,.00096,rail.map(({at,b,c})=>at.clone().addScaledVector(b,k*w*.81).addScaledVector(c,h*.71)),n)
  return rail
 }
 const lift=male?.023:-.001
 const ht=.253+lift+(jacket?.016:0)
 const forward=(male?.017:0)+(jacket?.015:0)
 // Diagonal strap, rotating into a vertical band at the hip.
 const webbing=band([
   [.111,-.01,-.155],[.122,.086,-.109],[.122,ht-.068,-.066],
   [.122,ht-.015,-.027],[.116,ht+.009,.021],[.109,ht-.001,.07],
   [.092,ht-.039,.112+forward*.71],[.049,.157,.161+forward],
   [.005,.098,.185+forward*.69],[-.049,.033,.193+forward*.67],
   [-.11,-.035,.173+forward],[-.155,-.097,.138+forward],
   [-.181-forward*.58,-.13,.09],[-.193-forward*.61,-.137,.021],
   [-.194-forward*.61,-.116,-.05],[-.205,-.083,-.117],
   [-.211,-.047,-.139]
 ],.017,.0038,web,55,t=>V(Math.min(1,(1-t)*3.2),-Math.max(0,Math.min(1,(t-.39)*2.9)),.055*cos(t*PI)),true)
 for(const j of [26,28]){
  const {at,b,c}=webbing[j]
  cord(zip,.0021,[-1,0,1].map(k=>at.clone().addScaledVector(b,k*.02).addScaledVector(c,.0045)),5)
  if(j===26)for(const k of [-1,1])cord(zip,.0021,webbing.slice(26,29).map(p=>p.at.clone().addScaledVector(p.b,.02*k).addScaledVector(p.c,.0045)),5)
 }
 for(const side of [-1,1]){
  const z=base-(jacket?.013:0)
  const front=side===1
  const edge=x=>front?V(x-.047,.011,z+.013):skin(x/.167,.843,.008)
  const p=.079
  band([edge(-p),[-.129,.003,z+.042*side-.019],[-.121,.051,z+.056*side-.019],
    [-.07,.089,z+.048*side-.02],[-.018,.088,z+.047*side-.022],
    [.028,.052,z+.047*side-.021],[.035,.009,z+.042*side-.017],edge(p)],
    .0095,.003,front?twill:web,26,t=>V(cos(PI*t),-sin(PI*t),.11))
  if(front)continue
  for(const s of [-1,1]){
   panel(3,4,(x,y)=>add(skin(s*.473+.132*(x-.5),.767+.121*y,.012),tan,.02*x,.038*y))
   for(const a of [-1,1])cord(thread,.00076,[-1,0,1].map(t=>skin(s*.473+.048*t,.828+.041*t*a,.013)),5)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}

export function createTotes(){
 const geometry=new Map()
 let mat
 function fit(look){
  const key=look.sex+'/'+look.outfit
  if(!geometry.has(key))geometry.set(key,sew(look.sex==='male',look.outfit==='jacket'))
  const mesh=new T.Mesh(geometry.get(key),mat??=weave())
  mesh.name='鉴湖 · 斜挎帆布包'
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
 }
 // Use a separate player copy. NPCs and their lighter distant bags
 // share the unmodified original. The front webbing clears the lapels
 // and the shoulder arc sits just above the actual cloth.
 function tailor(mesh,look){
  const male=look.sex==='male',jacket=look.outfit==='jacket'
  const key=mesh.geometry.uuid+'/'+look.sex+'/'+look.outfit
  if(!geometry.has(key)){
   const g=mesh.geometry.clone(),p=g.attributes.position
   const blend=T.MathUtils.smoothstep
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const shoulder=blend(y,.126,.278)*blend(z,-.157,-.032)
    const front=blend(z,-.062,.174)
    const lower=1-blend(y,.126,.293)
    const extra=male?(jacket?.054:.019):jacket?.029:.001
    const rise=male?(jacket?.018:-.003):(jacket?-.013:-.034)
    const forward=male?(jacket?.023:.007):jacket?.01:-.009
    const wrap=blend(abs(x),.117,.18)*(1-blend(y,.015,.117))*blend(z,-.172,.021)
    p.setXYZ(i,x+Math.sign(x)*wrap*(male?.013:jacket?.008:-.006),y+rise*shoulder,
      z+front*(extra*lower+forward*(1-lower)))
   }
   g.boundingBox=null;g.boundingSphere=null
   geometry.set(key,g)
  }
  mesh.geometry=geometry.get(key)
  return mesh
 }
 function dispose(){
  for(const g of geometry.values())g.dispose()
  geometry.clear();mat?.map.dispose();mat?.dispose();mat=null
 }
 return {fit,dispose,tailor}
}
