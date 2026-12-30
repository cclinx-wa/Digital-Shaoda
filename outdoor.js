// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 630d2bdecb7e322e
// Local metres. u along a frontage or road, v towards the viewer or the right curb.
// All opaque repeated components use kit.batch for per-cell instance culling.
import * as T from './three.module.js'
import {flat} from './kit.js'
const {sin,cos,PI,hypot,ceil,atan2,abs}=Math
const tile=new T.PlaneGeometry(1,1).rotateX(-PI/2)
const blade=new T.BoxGeometry()
const tilted=new Map()
const disk=new T.CircleGeometry(1,22).rotateX(-PI/2)
const shield=new T.CircleGeometry(1,24)
const set=new WeakMap()
function signs(kit){
 if(set.has(kit))return set.get(kit)
 if(!globalThis.document?.createElement||typeof window==='undefined')return null
 const el=document.createElement('canvas');el.width=el.height=2048
 const ctx=el.getContext('2d')
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const mat=new T.MeshStandardMaterial({map:tex,transparent:false,alphaTest:.54,roughness:.62,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.17})
 mat.name='城市标识'
 const atlas={el,ctx,tex,mat,marks:new Map()}
 set.set(kit,atlas);return atlas
}
export function type(ctx,t,x,y,size,c='#fff',font='"Microsoft YaHei",sans-serif',weight='700',limit=246){
 ctx.fillStyle=c;ctx.font=weight+' '+size+'px '+font
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y,limit)
}
export function plate(ctx,color='#245892',stroke='#eff5ed',edge=5){
 ctx.fillStyle=color;ctx.fillRect(0,0,256,256)
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.strokeRect(edge,edge,256-2*edge,256-2*edge)}
}
export function speed(ctx,n,x=128,y=128,r=120){
 ctx.fillStyle='#b42b22';ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill()
 ctx.fillStyle='#f5f3e8';ctx.beginPath();ctx.arc(x,y,r*.79,0,PI*2);ctx.fill()
 type(ctx,String(n),x,y+5,r*(n>9?1.07:1.31),'#192226','Arial',900,r*1.41)
}
export class Frame{
 constructor(kit,x,z,a=0,env=null){
  Object.assign(this,{kit,x,z,a,env,c:cos(a),s:sin(a)})
 }
 p(u,v){return [this.x+u*this.c+v*this.s,this.z-u*this.s+v*this.c]}
 uv(x,z){return [(x-this.x)*this.c-(z-this.z)*this.s,(x-this.x)*this.s+(z-this.z)*this.c]}
 sub(u,v,r=0){return new Frame(this.kit,...this.p(u,v),this.a+r,this.env)}
 box(m,u,y,v,w,h,d,r=0){let [x,z]=this.p(u,v);this.kit.box(m,x,y,z,w,h,d,this.a+r)}
 cyl(m,u,y,v,r,t,h,n=12){let [x,z]=this.p(u,v);this.kit.cyl(m,x,y,z,r,t,h,n)}
 geo(g,m,u,y,v,w,h,d,r=0,tint=null,tag=''){let [x,z]=this.p(u,v);this.kit.batch(g,m,x,y,z,w,h,d,this.a+r,tint,tag)}
 tile(m,u,y,v,w,d,r=0){
  this.geo(tile,m,u,y,v,w,1,d,r,null,'noshadow')
  if(w*d>.24)this.env?.addPaving?.(m,y,()=>{
   const q=this.sub(u,v,r)
   return [q.p(-w/2,-d/2),q.p(w/2,-d/2),q.p(w/2,d/2),q.p(-w/2,d/2)]
  })
 }
 disc(m,u,y,v,w,d=w,r=0){
  this.geo(disk,m,u,y,v,w,1,d,r,null,'noshadow')
  if(w*d>.15)this.env?.addPaving?.(m,y,()=>{
   const q=this.sub(u,v,r)
   return Array.from({length:22},(_,i)=>q.p(w*cos(i*PI/11),d*sin(i*PI/11)))
  })
 }
 dial(m,u,y,v,w,h=w,r=0){this.geo(shield,m,u,y,v,w,h,1,r,null,'noshadow')}
 ao(u,v,w,d,y=.079,r=0){this.env?.ao(...this.p(u,v),w,d,y,this.a+r)}
 poly(m,p,y){
  const course=p.map(([u,v])=>this.p(u,v)),g=flat(course,y)
  this.env?.addPaving?.(m,y,()=>course)
  this.kit.add(new T.Mesh(g,this.kit.mat(m)))
 }
 beam(m,[l,y,p],[u,Y,v],w,h=w){
  const dx=u-l,dz=v-p,dy=Y-y,L=hypot(dx,dz)
  if(L<.0001){this.box(m,l,(y+Y)/2,p,w,abs(dy),h);return}
  if(abs(dy)<.0001){this.box(m,(u+l)/2,y,(p+v)/2,L,h,w,atan2(-dz,dx));return}
  // Reuse sloped geometry for diagonal braces, sloping booms and tree stakes.
  if(this.kit.batch?.pitch){
   const [x,z]=this.p((l+u)/2,(p+v)/2)
   this.kit.batch(blade,m,x,(y+Y)/2,z,hypot(L,dy),h,w,this.a+atan2(-dz,dx),null,'',atan2(dy,L))
   return
  }
  const key=[L,dy,h,w].map(x=>Math.round(x*1000)).join('/')
  if(!tilted.has(key))tilted.set(key,blade.clone().scale(hypot(L,dy),h,w).rotateZ(atan2(dy,L)))
  this.geo(tilted.get(key),m,(l+u)/2,(y+Y)/2,(p+v)/2,1,1,1,atan2(-dz,dx))
 }
 curb(ps,w=.139,h=.125,m='stone',y=.091,closed=false){
  for(let j=1;j<ps.length+(closed?1:0);j++){
   const [x,z]=ps[j-1],[u,v]=ps[j%ps.length]
   this.beam(m,[x,y,z],[u,y,v],w,h)
  }
 }
 mark(text,u,y,v,w,h,col='#fff',bg=null,r=0){let [x,z]=this.p(u,v);this.kit.label(text,x,y,z,w,h,this.a+r,col,bg)}
 art(key,u,y,v,w,h,draw,r=0,caption=key,slope=0){
  const atlas=signs(this.kit)
  if(!atlas){
   if(!slope&&caption)this.mark(caption,u,y,v,w,h,'#faf9f0','#205791',r)
   return
  }
  const {ctx,mat,tex,marks}=atlas
  if(!marks.has(key)){
   if(marks.size>=64){this.mark(caption,u,y,v,w,h,'#faf9f0','#205791',r);return}
   const pos=marks.size,X=pos%8,Y=Math.floor(pos/8)
   ctx.save();ctx.translate(X*256,Y*256);ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip()
   draw(ctx);ctx.restore();tex.needsUpdate=true
   marks.set(key,[X,Y])
  }
  const [X,Y]=marks.get(key),g=new T.PlaneGeometry(w,h),p=g.attributes.uv
  for(let i=0;i<p.count;i++)p.setXY(i,(X+.008+p.getX(i)*.984)/8,(7-Y+.008+p.getY(i)*.984)/8)
  const [x,z]=this.p(u,v)
  g.rotateX(slope).rotateY(this.a+r).translate(x,y,z)
  const mesh=new T.Mesh(g,mat);mesh.name=caption;this.kit.add(mesh)
 }
 obs(u,v,r,ymax=3,ymin=0,garden){
  const [x,z]=this.p(u,v),o={x,z,r,ymax,ymin}
  if(garden){o.kind=garden==='rock'?'rock':'tree';o.garden=garden}
  this.kit.obstacles.push(o);this.env?.reserve(x,z,r)
  return o
 }
 // Keep the placement reference, including shifted bays. Different
 // vehicles can share a geometry, a colour or a row, never a body.
 cycleStop(u,r,ymax){
  this.obs(u,0,r,ymax).parkedAt=[this.x,this.z]
 }
 stop(l,p,u,v,r=.116,h=1.35){
  const n=ceil(hypot(u-l,v-p)/(r*2+.127))
  for(let i=0;i<=n;i++)this.obs(l+(u-l)*i/n,p+(v-p)*i/n,r,h)
 }
 stake(u,v,h=1.05,w=.078,c=0xe9e9e1){
  this.cyl(c,u,.087+h/2,v,w*.5,w*.55,h,8)
  this.cyl(0x9a9b94,u,.126,v,w*.77,w*.89,.105,8)
  this.cyl(c,u,h+.111,v,.016,w*.61,.061,8)
 }
 rail(l,p,u,v,h=1,m=0xe7e6dc,pitch=2.43,solid=true){
  const L=hypot(u-l,v-p)
  if(L<.08)return
  const f=this.sub(l,p,atan2(p-v,u-l))
  const n=ceil(L/pitch)
  this.kit.site?.('街面栏杆',f.p(L/2,0),h+.045,.057)
  f.box(m,L/2,h+.045,0,L,.052,.049);f.box(m,L/2,.228,0,L,.053,.046)
  for(let i=0;i<=n;i++)f.stake(L*i/n,0,h,.092,m)
  const k=ceil(L/.173)
  this.kit.detail(true)
  for(let i=1;i<k;i++)f.box(m,i*L/k,(h+.28)/2,0,.026,h-.182,.022)
  this.kit.detail(false)
  if(solid)f.stop(0,0,L,0,.106,h+.13)
 }
 arrow(u,v,w=1.09,h=4.35,flip=false,y=.062,c=0xe1dfd5){
  const f=this.sub(u,v,flip?PI:0)
  f.poly(c,[[-.144,.5],[-.144,-.109],[-.5,-.029],[0,-.5],[.5,-.029],[.144,-.109],[.144,.5]].map(([a,b])=>[a*w,b*h]),y)
 }
}

