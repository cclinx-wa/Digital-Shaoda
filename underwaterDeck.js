// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 467c48567c3c7d66
// The original exterior paving and gymnastics core predate the 25 m pool.
// Slice the authored rectangles in their own frames before instancing. The
// pool's existing structural walls cover the edges of the opening. Deck,
// curb and road heights elsewhere on the sports campus are unchanged.
const {abs,min,max}=Math

function apronWriter(f,plan){
 const p=plan?.levels?.find(l=>l.pool)?.pool
 let hole=null
 if(p&&p.width>0&&p.length>0){
  const [x,z]=f.local(p.x,p.z)
  // NS-GYM is axis aligned. Derive the two half-spans in Frame space, so
  // the same plan also works with its quarter-turn and nested local frames.
  const u=(abs(f.c)*p.width+abs(f.s)*p.length)*.5
  const v=(abs(f.s)*p.width+abs(f.c)*p.length)*.5
  hole={x:x-u,X:x+u,z:z-v,Z:z+v}
 }
 function pieces(x,z,w,d,emit){
  const a=x-w*.5,b=x+w*.5,c=z-d*.5,e=z+d*.5
  if(!hole||b<=hole.x||a>=hole.X||e<=hole.z||c>=hole.Z){
   emit(x,z,w,d)
   return
  }
  const l=max(a,hole.x),r=min(b,hole.X),t=max(c,hole.z),s=min(e,hole.Z)
  if(l-a>.001)emit((a+l)*.5,z,l-a,d)
  if(b-r>.001)emit((r+b)*.5,z,b-r,d)
  if(t-c>.001)emit((l+r)*.5,(c+t)*.5,r-l,t-c)
  if(e-s>.001)emit((l+r)*.5,(s+e)*.5,r-l,e-s)
 }
 function box(m,x,y,z,w,h,d){
  pieces(x,z,w,d,(u,v,W,D)=>f.box(m,u,y,v,W,h,D))
 }
 function ground(x,z,w,d,y){
  pieces(x,z,w,d,(u,v,W,D)=>f.ground(u,v,W,D,y))
 }
 return {box,ground,hole}
}

export function poolApron(f,V,slab,plan){
 const {box,ground}=apronWriter(f,plan)
 box(0x545e65,0,V-.063,0,f.w,.125,f.d)
 ground(0,0,f.w,f.d,V)
 for(let j=-7;j<=7;j++)box(slab,0,V+.009,j*11.7,f.w,.018,.17)
 for(let j=-4;j<=4;j++)box(slab,j*11.7,V+.009,0,.17,.019,f.d)
}

export function poolStrip(f,apron,plan){
 apronWriter(f,plan).box(apron,-19.222,.08,0,37.537,.066,177.989)
}

export function poolStripGround(f,plan){
 apronWriter(f,plan).ground(-16.613,0,39.274,177.91,.116)
}

export function poolCore(f,plan){
 // The east curtain wall encloses a solid shell masked by the interior
 // shader. Keep all four sides and the original roof over the new void.
 const {box,hole}=apronWriter(f,plan)
 const m=0x434d4e
 box(m,-15.467,3.815,2.19,23.048,7.514,31.603)
 if(hole){
  const {x,X,z,Z}=hole,top=3.815+7.514*.5
  f.box(m,(x+X)*.5,top-.042,(z+Z)*.5,X-x,.084,Z-z)
 }
}
