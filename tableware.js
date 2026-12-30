// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | debeeb7647b66340
import * as T from './three.module.js'
import {indoorFinish} from './rooms.js'

// A meal is one coloured, indexed mesh. The surface, food and crockery
// are instanced together, with a shared, short draw distance in both halls.
const dishes=[]
function tableware(variant){
 const pos=[],norm=[],col=[],uv=[],idx=[]
 let seed=13513+variant*761
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function bake(g,rgb,rotate,x,y,z,scale=null){
  if(scale)g.scale(...scale)
  if(rotate)g.rotateY(rotate)
  const {position:p,normal:n}=g.attributes,k=pos.length/3
  const c=new T.Color(rgb)
  for(let i=0;i<p.count;i++){
   const t=.804+.096*n.getY(i)+.093*(1-Math.exp(-Math.max(0,p.getY(i)+y-.014)*39))
   pos.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z)
   norm.push(n.getX(i),n.getY(i),n.getZ(i))
   col.push(c.r*t,c.g*t,c.b*t)
   uv.push(p.getX(i),p.getZ(i))
  }
  if(g.index)for(const i of g.index.array)idx.push(k+i)
  else for(let i=0;i<p.count;i++)idx.push(k+i)
  g.dispose()
 }
 const ivory=variant===1?0xdce0db:0xf6f1e6
 const brown=0x54321c
 function pot(x,z,color,profile,segments=20){
  bake(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments),color,0,x,0,z)
 }
 // Round over the four corners of the tray, including its raised lip.
 let last
 for(const [w,d,r,y,rgb] of [[.189,.126,.026,.002,0xa39980],[.206,.143,.033,.027,ivory],[.206,.143,.033,.031,ivory],[.199,.136,.032,.031,ivory],[.181,.118,.018,.013,0xc5bda6],[.163,.102,.014,.013,ivory]]){
  const base=pos.length/3,c=new T.Color(rgb)
  for(let k=0;k<4;k++)for(let i=0;i<5;i++){
   const a=(k+.25*i)*Math.PI/2,l=Math.sin(a),n=Math.cos(a)
   pos.push((k<2?w-r:r-w)+r*l,y,(k===0||k===3?d-r:r-d)+r*n)
   norm.push(.24*l,.971,.24*n);uv.push(l,n);col.push(c.r,c.g,c.b)
   const p=k*5+i,q=(p+1)%20
   if(last!==undefined)idx.push(last+p,last+q,base+p,base+p,last+q,base+q)
  }
  last=base
 }
 for(let i=1;i<19;i++)idx.push(last,last+i,last+i+1)
 // White porcelain bowl, a thin glazed rim, and a gently domed serving.
 const x=.084,z=.006
 pot(x,z,0xc8b89c,[[0,.0134],[.063,.0134],[.064,.014],[0,.014]])
 pot(x,z,0xf5f4ed,[[0,.014],[.052,.014],[.052,.022],[.068,.033],[.082,.061],[.089,.097],[.089,.102],[.083,.103],[.081,.088],[.078,.082]],24)
 const rice=new T.SphereGeometry(.0819,21,7,0,Math.PI*2,0,Math.PI*.545)
 const P=rice.attributes.position
 for(let i=0;i<P.count;i++){
  const u=P.getX(i),v=P.getZ(i)
  P.setY(i,P.getY(i)*.546+.00416*Math.sin(u*144+1.12)*Math.cos(v*147))
 }
 rice.computeVertexNormals()
 bake(rice,0xfff6df,variant,x,.095,z)
 for(let i=0;i<53;i++){
  const a=2.4*i,r=.078*Math.sqrt((i+.4)/53),dx=r*Math.cos(a),dz=r*Math.sin(a)
  const h=.095+.546*Math.sqrt(.0819**2-r*r)+.00416*Math.sin(dx*144+1.12)*Math.cos(dz*147)
  bake(new T.OctahedronGeometry(1),i%4?0xfff7e5:0xe2d9c0,a,x+dx,h,z+dz,[.003,.0031,.0053])
 }
 // Three small servings, with separate colours for leaves, garnish and sauce.
 const sauces=[[0x753b20,0x486e2b,0xb95420],[0xa33c1e,0x475528,0x9f632c],[0xad762b,0x487331,0x8a421d]][variant]
 const menu=[[0x934121,0xe97924,0x8e331a,0xda7132,0x793c23],[0x367523,0x53803a,0x96ad36,0xa9bf62,0x47873d],[0xe59222,0xf1bb39,0xe66126,0xbd311d,0xeac044]]
 for(let j=0;j<3;j++){
  const u=[-.121,-.063,-.102][j],v=[-.058,.054,.008][j]
  bake(new T.SphereGeometry(1,10,4),sauces[j],j*.377,u,.022,v,[.067,.011,.049])
  for(let i=0;i<15;i++){
   const t=i*2.399,dx=Math.cos(t),dz=Math.sin(t),r=Math.sqrt((i+.3)/15)
   const type=j===1||rand()<.35,scale=.67+rand()*.35
   const color=menu[j][(variant+i)%5]
   const g=new T.IcosahedronGeometry(1,0)
   g.scale((type?.012:.024)*scale,(type?.007:.019)*scale,(type?.031:.02)*scale)
   g.rotateX(rand()*.764-.36)
   bake(g,color,t+rand(),u+dx*r*.052,.037+.019*(1-r)+rand()*.008,v+dz*r*.034)
  }
 }
 // Wooden chopsticks, a drink with a rolled lip, and contact darkening.
 for(const r of [-1,1]){
  const g=new T.CylinderGeometry(.0027,.0047,.243,8)
  g.rotateX(Math.PI/2)
  bake(g,brown,.079+.014*r,.237+r*.009,.005,.008)
 }
 pot(-.25,-.035,0x9b8b70,[[0,.0008],[.046,.0008],[.046,.0019],[0,.0019]],16)
 pot(-.25,-.035,variant?0xe5ebdf:0xcad9d0,[[0,.001],[.035,.001],[.042,.118],[.043,.126],[.039,.126],[.037,.095]],18)
 pot(-.25,-.035,0x82532c,[[.039,.115],[.036,.113],[0,.113]],18)
 const g=new T.BufferGeometry()
 for(const [key,data,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',col,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
 g.setIndex(idx)
 g.userData.limit=25
 return g
}
const quiet=new Set([0,1,2,6,7,8,12,13,18])
const late=new Set([0,6,9,17])
// Share a bit mask between occupants and their trays, so a quiet hall
// never fills up with unattended lunches.
export const mealHours=slot=>1|(quiet.has(slot)?2:0)|(late.has(slot)?4:0)
export function meals(kit,name,light){
 const surface=indoorFinish(kit,name,light)
 if(surface?.isMaterial)surface.vertexColors=true
 return (frame,u,y,v,i,turn,slot)=>{
  if(!kit.batch)return
  const [x,z]=frame.p(u,v),id=i%3,g=dishes[id]??=tableware(id)
  kit.batch(g,surface,x,y,z,1,1,1,frame.a+turn,null,'餐厅 · 餐盘'+mealHours(slot))
 }
}
