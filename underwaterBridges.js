// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 331882ec96033326
// Cross sections of the existing bridge meshes, measured along each
// source road segment. Deck, arch void, piles and floating planters are
// separate. A plan projection is never interpreted as a solid column.
const {sin,cos,PI,ceil,abs,max,min,round,hypot,floor,sqrt}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const basin=-7

function axis(id,[x,z],[X,Z],width,offset=0,length=0){
 const L=hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L
 return {id,x,z,L,width,u,v,offset,length:length||L,
  at:(t,q)=>[x+t*u-q*v,z+t*v+q*u]}
}
function blend(fn,t,L,n){
 const k=clamp(t/L)*n,i=min(n-1,floor(k)),a=k-i
 return (1-a)*fn(i*L/n)+a*fn((i+1)*L/n)
}
// Match avenues.joint and the first/last plate of boulevards.viaduct.
// The local length of a mitred panel changes across its width. Rectangular
// end caps would create a thin, dry gap underneath the Shanyin bend.
function mitre(segment,prev,next){
 const {u,v,L}=segment
 const corner=b=>b?(v*b.u-u*b.v)/max(.59,1+u*b.u+v*b.v):0
 const start=corner(prev),end=corner(next),pitch=L/ceil(L/3.243)
 return (s,q)=>{
  const a=s+L*.5
  if(a<pitch&&start)return (a-q*start)*pitch/(pitch-q*start)-L*.5
  if(a>L-pitch&&end)return (a-L-q*end)*pitch/(pitch+q*end)+L*.5
  return s
 }
}
function barrel(k){
 // landscape.featureCrossing divides a semicircular arch into 38 panels.
 const u=Math.acos(clamp(-k,-1,1))*38/PI
 const i=min(37,floor(u)),s=i*PI/38,e=(i+1)*PI/38
 return sin(s)+(sin(e)-sin(s))*clamp((k+cos(s))/(cos(s)-cos(e)))
}
const arcades=[[.267,.076,1.878],[.5,.115,3.082],[.733,.076,1.878]]
function profiles(span,piece){
 const {L,id,width:w,length,offset}=span
 const half=w/2
 const support=(t,q,x,z,y,base,name='桥墩')=>piece(t,q,x,z,basin,y,base,name)
 const put=(t,q,x,z,y,Y)=>piece(t,q,x,z,y,Y,null,'横梁')
 if(id==='HX-BRIDGE-E'){
  const h=t=>.085+3.91*sin(PI*clamp(t/L))
  let a=0
  for(const [p,r] of arcades){
   const b=(p-r)*L
   support((a+b)/2,0,b-a,w-.38,-.317,-.317,'石拱桥基')
   a=(p+r)*L
  }
  support((a+L)/2,0,L-a,w-.38,-.317,-.317,'石拱桥基')
  function underside(t){
   for(const [p,r,H] of arcades){
    const f=(t/L-p)/r
    if(abs(f)<=1)return -.32+(H+.32)*barrel(f)
   }
   return -.32
  }
  return [h,underside]
 }
 if(id==='HD-CHUANXIN'){
  const h=t=>.085+2.94*smooth(min(t,L-t)/(.366*L))+.233*sin(PI*clamp(t/L))
  for(const t of [.275*L,.725*L]){
   support(t,0,2.03,.886*w,.535,-.152,'传信桥墩')
   put(t,0,1.71,w*.814,.535,1.365)
   put(t,0,2.293,w*.894,.97,1.33)
  }
  const underside=(t,q)=>{
   const rib=max(0,1-min(abs(t-L*.275),abs(t-L*.725))/10)
   return h(t)-(abs(q)>half-.34?.88+.682*rib*rib:abs(q)<.42*w?.687:.268)
  }
  return [h,underside]
 }
 if(id==='CITY-WY2'){
  // fengze.abutments uses two built-up cutwaters, three spans and five
  // longitudinal ribs beneath the high central arch.
  const h=t=>.053+4.48*sin(PI*clamp(t/L))
  for(const t of [61,L-61]){
   support(t,0,4.804,w-1.186,.067,-2.629,'廊桥基座')
   for(const d of [-1,1])piece(t,d*(half-.236),1.32,1.559,basin,.435,-2.542,'廊桥分水尖',PI/4)
  }
  const underside=(t,q)=>{
   const d=min(t,L-t),v=abs(q)
   if(d<5)return -2.5
   if(d<54.6)return min(h(d)-.787,.293+1.527*(1-((d-29.8)/24.8)**2))
   if(d<67.4)return -.24+.533*abs(d-61)/6.4
   const off=v<=10.2&&abs(v-round(v/5)*5)<.17?.182:v>half-1.96?.026:0
   return .293+3.127*(1-((2*t-L)/(L-134.8))**2)-off
  }
  return [h,underside]
 }
 if(id.startsWith('CITY-')){
  // boulevards.viaduct uses a piecewise-linear deck across all segments,
  // with a common cut at each joint in the winding Shanyin road.
  const n=ceil(L/3.243)
  const H=t=>.053+(w<6?.291:.66)*sin(PI*clamp((t+offset)/length))
  const h=t=>blend(H,t,L,n),t=L/(2*n)
  put(t,0,1.798,w-.402,h(t)-1.2885,h(t)-.5475)
  for(const d of [-1,1])piece(t,d*half*.553,1.524,1.524,basin,h(t)-.6725,-2.93-h(t),'圆桩',0,true)
  return [h,t=>h(t)-.759]
 }
 if(id==='NS-BRIDGE'){
  const h=t=>.061+.135*sin(PI*clamp(t/L))
  for(const t of [3.942,L-3.942])support(t,0,.74,w+.09,-.033,-1.161,'阳明湖桥台')
  return [(t,q)=>h(t)+(abs(q)>3.348?.133*clamp(min(t,L-t)/1.94):0),t=>blend(h,t,L,12)-.566]
 }
 if(id.startsWith('NS-YM-')){
  // shore.timberDeck. The reflected boards remain visible between piles.
  const main=id==='NS-YM-DECK',n=main?44:14
  const h=t=>.077+(main?.68*smooth(min(t,L-t)/6.7):(id==='NS-YM-N'?1.02:.91)*sin(PI*clamp(t/L)))
  for(let j=1;j<n;j+=2){
   const t=L*j/n,k=h(t)
   put(t,0,.374,w-.05,k-.443,k-.207)
   for(const side of [-1,1]){
    const q=side*(half-.16)*.88
    support(t,q,.307,.31,k-.29,-.438,'栈道桩')
    put(t,q,.346,.346,k-.502,k-.406)
   }
  }
  return [h,(t,q)=>blend(h,t,L,n)-(abs(q)>half-.236?.2755:.1835)]
 }
 if(id.startsWith('HX-CHANNEL-')){
  const north=id.endsWith('-N'),n=north?12:10
  const h=t=>.081+(north?.327:.254)*sin(PI*clamp(t/L))
  for(const t of [.33*L,.79*L]){
   put(t,0,.735,w-.04,h(t)-.402,h(t)-.152)
   for(const side of [-1,1])support(t,side*(half-.47),.47,.515,h(t)+.054,h(t)-.971,'水渠桩')
  }
  return [h,(t,q)=>blend(h,t,L,n)-(abs(q)>half-.323?.3465:.174)]
 }
 if(id.startsWith('HX-LINK-')){
  // quay.crossing. Both stone thresholds and the lower suspended deck
  // occur below the much higher covered gallery.
  const a=-306.827-span.z,b=-282.384-span.z
  const h=t=>1.166+.332*sin(PI*clamp((t-a)/(b-a)))
  for(const t of [-305.546-span.z,-284.947-span.z]){
   support(t,0,.738,w-.51,1.082,-.439,'水院桥台')
   put(t,0,1.057,w-.406,.69,.98)
  }
  for(const t of [a+.917,b-2.916])for(const side of [-1,1])
   support(t,side*2.428,.448,.449,1.488,-.238,'水院边柱')
  return [h,(t,q)=>t<a||t>b?-.293:h(t)-(abs(q)>half-.136?.4435:.384)]
 }
 const H=span.covered?.18:min(L*.047,span.named?1.52:1.18)
 const h=t=>.085+H*sin(PI*clamp(t/L)),n=ceil(L/1.75)
 for(let i=0;i<n;i++)if(!i||abs((i+.5)/n-.25)<.55/n||abs((i+.5)/n-.75)<.55/n){
  const t=(i+.5)*L/n
  support(t,0,1.23,w-.35,h(t)-.05,-.348,'石桥承台')
 }
 return [h,t=>blend(h,t,L,n)-.30]
}

const cell=16
const cellKey=(x,z)=>floor(x/cell)*65536+floor(z/cell)
export function bridgeProfiles(map,world){
 const table=new Map(),piers=[],bridges=[]
 function record(o,w,d){
  const X=abs(o.u)*w+abs(o.v)*d+3,Z=abs(o.v)*w+abs(o.u)*d+3
  for(let i=floor((o.x-X)/cell);i<=floor((o.x+X)/cell);i++)
  for(let j=floor((o.z-Z)/cell);j<=floor((o.z+Z)/cell);j++){
   const k=i*65536+j
   if(!table.has(k))table.set(k,[])
   table.get(k).push(o)
  }
 }
 for(const road of map.roads||[]){
  if(!(road.type==='bridge'||road.bridge)||road.entry)continue
  const segments=[]
  let len=0
  for(let i=1;i<road.points.length;i++){
   const a=road.points[i-1],b=road.points[i]
   if(hypot(a[0]-b[0],a[1]-b[1])<.01)continue
   const l=axis(road.id||'bridge',a,b,road.width||4,len)
   len+=l.L;segments.push(l)
  }
  for(let i=0;i<segments.length;i++){
   const l=segments[i]
   l.length=len;l.named=road.name?.includes('桥');l.covered=road.covered
   function piece(t,q,w,d,y,Y,extension,name,turn=0,round=false){
    const [x,z]=l.at(t,q),u=l.u*cos(turn)+l.v*sin(turn),v=l.v*cos(turn)-l.u*sin(turn)
    const p={id:l.id,name,x,z,u,v,w,d,y,Y,extension,round}
    if(extension!==null)piers.push(p)
    record(p,w/2,d/2)
   }
   const [h,low]=profiles(l,piece)
   const [x,z]=l.at(l.L/2,0)
   const joint=segments.length>1&&l.id.startsWith('CITY-')?mitre(l,segments[i-1],segments[i+1]):null
   record({id:l.id,x,z,w:l.L,d:l.width,u:l.u,v:l.v,h,low,joint},l.L/2,l.width/2)
   bridges.push(l)
  }
 }
 // Exact floating planter locations from garden.js. These constrain the
 // top few centimetres of a swim, never the entire water column beneath.
 if(map.water.some(a=>a.id==='NS-LAKE'))
  for(const [x,z,w,a] of [[-82,554,17,.108],[-87.7,568.5,13,.021],[-90.3,571.6,10,.059],[-62.3,574.8,9,.58]])
   record({x,z,w,d:2.322,u:cos(a),v:-sin(a),y:-.013,Y:.098,raft:true},w/2,1.161)
 function gap(x,z,r){
  return !!world?.cuts?.length&&!!world.base?.bridgeGap?.(x,z,r)
 }
 function removed(x,y,z,r){
  const cuts=world?.cuts
  if(cuts?.length)for(const c of cuts)
   if(c.inside&&abs(c.center.x-x)<3&&abs(c.center.z-z)<3&&c.inside(x,y,z,min(r,.345),0))return true
  return false
 }
 function profile(o){
  const {x,z}=o,list=table.get(cellKey(x,z))
  if(!list)return
  for(const a of list){
   const dx=x-a.x,dz=z-a.z,q=dz*a.u-dx*a.v
   if(abs(q)>a.d*.5)continue
   const pos=dx*a.u+dz*a.v,s=a.joint?a.joint(pos,q):pos
   if(abs(s)>a.w*.5+.00001||a.round&&dx*dx+dz*dz>(a.w*.5)**2)continue
   if(a.h){
    if(gap(x,z,0))continue
    const t=s+a.w*.5,top=a.h(t,q)
    o.bridge=a.id;o.deck=top;o.ceiling=min(o.ceiling,a.low(t,q))
   }else if(a.extension!=null&&world?.waterWorks){
    const band=world.waterWorks.opening(a,x,z,o.bed)
    if(band){
     o.pier=true;o.sill=max(o.sill??o.bed,band.lo);o.ceiling=min(o.ceiling,band.hi)
    }else if(!removed(x,clamp(0,a.y,a.Y),z,0)){
     o.pier=true;o.ceiling=min(o.ceiling,a.y)
    }
   }else if(!removed(x,clamp(0,a.y,a.Y),z,0)){
    if(a.extension!=null)o.pier=true
    o.ceiling=min(o.ceiling,a.y)
   }
  }
 }
 function blocked(x,y,z,r=.3,h=1.7,contact=null){
  // Include the submerged coping and the actual surviving faces of
  // edited foundations, even in cells without a bridge overhead.
  if(y<.009&&world?.waterWorks?.blocked(x,y,z,r,h,contact))return true
  const list=table.get(cellKey(x,z))
  if(!list)return false
  for(const a of list){
   const dx=x-a.x,dz=z-a.z,pos=dx*a.u+dz*a.v,q=dz*a.u-dx*a.v
   const s=a.joint?a.joint(pos,clamp(q,-a.d*.5,a.d*.5)):pos
   const u=max(0,abs(s)-a.w*.5-.00001),v=max(0,abs(q)-a.d*.5)
   if(u>r||v>r||u*u+v*v>r*r||a.round&&dx*dx+dz*dz>(a.w*.5+r)**2)continue
   let lo=a.y,hi=a.Y
   if(a.extension!=null&&y<a.extension&&world?.waterWorks){
    const cut=world.waterWorks.editedPier(a,x,y,z,r,h)
    if(cut===true)return true
    if(cut===false)lo=a.extension
   }
   if(a.h){
    // A road loses support as soon as the footprint overlaps a hole.
    // A swimmer can cross the slab only if the entire body fits. Keep
    // testing both skins and the interior with positive clearance below.
    const t=clamp(s+a.w*.5,0,a.w),a0=max(0,t-r),a1=min(a.w,t+r)
    hi=max(a.h(t,q),a.h(a0,q),a.h(a1,q))
    if(y>=hi)continue
    lo=min(a.low(t,q),a.low(a0,q),a.low(a1,q),a.low(t,q-r),a.low(t,q+r))
   }
   if(y>=hi||y+h<=lo)continue
   const u0=max(y,lo),u1=min(y+h,hi)
   if(!removed(x,u0,z,r)||!removed(x,u1,z,r)||!removed(x,(u0+u1)/2,z,r)){
    if(contact){
     contact.kind=a.raft?'raft':a.extension!=null?'pier':'bridge'
     contact.name=a.name||a.id
     contact.id=a.id
    }
    return true
   }
  }
  return false
 }
 function openness(x,z){
  const list=table.get(cellKey(x,z))
  if(!list||gap(x,z,.1))return 1
  let cover=1
  for(const a of list)if(a.h||a.raft){
   const dx=x-a.x,dz=z-a.z
   const q=dz*a.u-dx*a.v,pos=dx*a.u+dz*a.v
   const s=a.joint?a.joint(pos,clamp(q,-a.d*.5,a.d*.5)):pos
   const d=max(abs(s)-a.w*.5,abs(q)-a.d*.5)
   cover=min(cover,.18+.82*smooth((d+1.4)/2.8))
  }
  return cover
 }
 return {bridges,piers,profile,blocked,openness}
}
