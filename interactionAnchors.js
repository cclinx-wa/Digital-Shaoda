// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f69e717f80bd3ec1
// Action anchors are in campus metres. Local -Z is forward, +X is right.
// Only the currently streamed room is queried for interior furniture.
import {Vector3} from './three.module.js'
const {abs,hypot,max,min,floor,cos,sin,PI}=Math
export const clamp01=x=>max(0,min(1,x))
export const smooth=x=>(x=clamp01(x),x*x*(3-2*x))
export const mixAngle=(a,b,f)=>a+Math.atan2(sin(b-a),cos(b-a))*f
export const offset=(point,right,front,y=point.y)=>new Vector3(point.x+cos(point.a)*right-sin(point.a)*front,y,point.z-sin(point.a)*right-cos(point.a)*front)
export const directionTo=(p,q)=>Math.atan2(p.x-q.x,p.z-q.z)
export function facing(c,target){
 const x=target.x-c.player.x,z=target.z-c.player.z
 return -(sin(c.yaw)*x+cos(c.yaw)*z)/max(.0001,hypot(x,z))
}
export function clearSegment(world,a,b,r=.08,allowance=.02,mask='camera'){
 const contact=world.cast(a,b,r,mask)
 return !contact||contact.distance>=a.distanceTo(b)-allowance
}
export function clearStanding(ctx,at,base=at.y,maxStep=.31){
 const {world,body}=ctx
 const y=world.ground(at.x,at.z,base)
 if(!Number.isFinite(y)||abs(y-base)>maxStep||!world.clear(at.x,y,at.z,body.radius,body.height))return null
 if(world.dynamic(at.x,y,at.z,body.radius,body.height))return null
 return new Vector3(at.x,y,at.z)
}
export function nearbyIndex(objects,span=5){
 const grid=new Map(),cell=(i,j)=>i+8192*j
 for(const o of objects){
  if(!Number.isFinite(o.x+o.z))continue
  const k=cell(floor(o.x/span),floor(o.z/span))
  let bin=grid.get(k)
  if(!bin)grid.set(k,bin=[])
  bin.push(o)
 }
 return (pos,r)=>{
  const found=[]
  for(let j=floor((pos.z-r)/span);j<=floor((pos.z+r)/span);j++)
  for(let i=floor((pos.x-r)/span);i<=floor((pos.x+r)/span);i++){
   const bin=grid.get(cell(i,j))
   if(bin)for(const o of bin)if((o.x-pos.x)**2+(o.z-pos.z)**2<r*r)found.push(o)
  }
  return found
 }
}
// One physical place may be approached from either face. Both aliases
// share the same occupancy key, including for the central NPC position.
export function seatSlots(seat,id){
 const count=seat.width<1.06?1:Math.min(6,Math.max(2,Math.floor((seat.width+.06)/.621)))
 const pitch=min(.705,(seat.width-.52)/max(1,count-1))
 const all=[]
 for(let j=0;j<count;j++){
  const shift=pitch*(j-(count-1)*.5)
  const x=seat.x+cos(seat.a)*shift,z=seat.z-sin(seat.a)*shift
  const slot={...seat,id:id+'#'+j,x,z,slot:j}
  all.push(slot)
  if(seat.both)all.push({...slot,a:seat.a+PI,work:null,reverse:true})
 }
 return all
}
// Cylinders have no intrinsic yaw. Resolve the working side from the
// nearest edge of the actual desk, not the cylinder's texture seam.
function workSurface(slabs,chair,x,z,back,a){
 let best=null,score=.49
 for(const d of slabs){
  const delta=d.y1-chair.y1
  if(delta<.197||delta>.443||d.sector!==chair.sector)continue
  const dx=d.x-x,dz=d.z-z,u=dx*d.ux+dz*d.uz,v=dz*d.ux-dx*d.uz
  const edge=abs(u)-d.w*.5,front=abs(v)-d.d*.5
  const gap=max(front,edge)
  if(gap<.084||gap>score||min(edge,front)>.09)continue
  const yaw=Math.atan2(-d.uz,d.ux)+(front>=edge?(v>0?PI:0):u>0?-PI/2:PI/2)
  if(back&&cos(a-yaw)<.933)continue
  const rating=gap+max(0,min(edge,front)+.137)*.55
  if(rating<score){
   score=rating
   best={key:d.key,gap,top:d.y1,bottom:d.y0,yaw,open:!back}
  }
 }
 return best
}
// The lounge sofas use one furniture group for a frame and 2–3
// independent pads. In Fengze Hall the long axis is the other way
// around. The pad and its matching high back define the sitting face.
const cushionRows=new WeakMap()
export function cushionPosition(seat){return cushionRows.get(seat)}
function cushions(parts,slabs,level,id){
 const hall=parts[0].role==='sofa'
 const pads=parts.filter(p=>p.shape==='box'&&p.w>.301&&p.d>.32&&p.h>.091&&p.h<.158&&
  p.y1-level>.425&&p.y1-level<.534)
 if(pads.length<2&&!hall)return null
 const backs=parts.filter(p=>p.h>.36&&p.y1-level>.818&&(hall?p.w<.122:p.d<.212&&p.w>.3))
 if(!pads.length||!backs.length)return null
 const first=pads[0],cross=Math.atan2(-first.uz,first.ux)+(hall?PI/2:0)
 const x=pads.reduce((a,p)=>a+p.x,0)/pads.length,z=pads.reduce((a,p)=>a+p.z,0)/pads.length
 const depth=(backs[0].x-x)*sin(cross)+(backs[0].z-z)*cos(cross)
 const a=cross+(depth<0?PI:0),c=cos(a),s=sin(a)
 const side=p=>(p.x-x)*c-(p.z-z)*s
 const front=p=>-(p.x-x)*s-(p.z-z)*c
 pads.sort((u,v)=>side(u)-side(v))
 // Only low coffee tables on this same floor have a narrow footwell.
 // High work surfaces are handled by deskPlan.
 let table=null
 for(const d of slabs){
  if(d.sector!==first.sector||d.y1-first.y1>.024||d.y1-first.y1<-.189)continue
  const sc=abs(d.ux*c-d.uz*s),ss=abs(d.ux*s+d.uz*c)
  const gap=front(d)-.5*(ss*d.w+sc*d.d)
  const half=.5*(sc*d.w+ss*d.d),u=side(d)
  if(gap<.28||gap>.936||abs(u)>half+.12||table&&gap>=table.gap)continue
  table={left:u-half,right:u+half,gap}
 }
 const lane=pads.map((pad,slot)=>{
  const width=hall?pad.d:pad.w
  return {x:pad.x,z:pad.z,a,top:pad.y1,width,y:level,group:id,keys:[pad.key],
   sofa:{table,along:side(pad),hall},type:'室内沙发',id:'室内/'+id+'#'+slot,slot}
 })
 for(let i=0;i<lane.length;i++)cushionRows.set(lane[i],{lane,i})
 return lane
}
// A tagged group often contains legs, stretchers, backrests and accessories.
// Select a horizontal bearing surface by its dimensions and elevation.
// Adjacent slats are one plank seat. Resolve direction from the actual back.
export function furnitureSeats(parts,level){
 const groups=new Map(),out=[],slabs=[]
 for(const p of parts){
  if(p.role==='desk'&&!p.removed&&p.shape==='box'&&p.w>.341&&p.d>.294&&p.h<.146)slabs.push(p)
  if(p.removed||!p.group||(p.role!=='chair'&&p.role!=='bench'&&p.role!=='sofa'))continue
  let group=groups.get(p.group)
  if(!group)groups.set(p.group,group=[])
  group.push(p)
 }
 for(const [id,group] of groups){
  const sofa=cushions(group,slabs,level,id)
  if(sofa){out.push(...sofa);continue}
  // The reading tables above a small dais are on the same logical
  // floor. Use the feet of their furniture group as the local datum.
  let base=Infinity
  for(const p of group)base=min(base,p.y0)
  if(base<level+.101||base>level+.485)base=level
  const planks=group.filter(p=>p.shape!=='bar'&&p.w>=(p.shape==='cylinder'?.288:.302)&&p.d>=(p.w>1?.108:.264)&&p.h<.165&&p.y1-base>.30&&p.y1-base<.691)
  if(!planks.length)continue
  planks.sort((a,b)=>b.y1-a.y1||b.w*b.d-a.w*a.d)
  const chair=planks[0],{ux,uz,y1:top,w:width}=chair
  const run=planks.filter(p=>abs(p.y1-top)<.018&&abs(p.ux-ux)+abs(p.uz-uz)<.03)
  const x=run.reduce((s,p)=>s+p.x,0)/run.length,z=run.reduce((s,p)=>s+p.z,0)/run.length
  const depth=p=>(p.z-z)*ux-(p.x-x)*uz
  const back=group.find(p=>p.w>.232&&p.d<.164&&p.y0>top+.026&&p.y1>top+.155&&abs(depth(p))>.083)
  // A side-facing reading chair can be built in the table's axes.
  // Identify the upright by its full transverse span and its height
  // above the pad. Short arm rests and cylindrical stools do not count.
  const across=p=>(p.x-x)*ux+(p.z-z)*uz
  const turned=!back&&width<.8&&chair.shape==='box'&&group.find(p=>
   p.shape==='box'&&p.w<.146&&p.d>.303&&p.d>chair.d*.86&&
   p.y0<top+.092&&p.y1>top+.328&&abs(depth(p))<.064&&
   abs(across(p))>.16&&abs(across(p))<width*.5+.06)
  const rear=back||turned,span=turned?chair.d:width
  const axis=Math.atan2(-uz,ux)+(turned?Math.sign(across(turned))*PI/2:back&&depth(back)<0?PI:0)
  const work=span<.8?workSurface(slabs,chair,x,z,rear,axis):null
  const a=work&&!rear?work.yaw:axis
  const seat={x,z,a,width:span,top,y:base,work,group:id,keys:run.map(p=>p.key),both:!rear,desk:span<.8,type:span<.8?'室内座椅':'室内长椅'}
  out.push(...seatSlots(seat,'室内/'+id))
 }
 linkDeskAisles(out)
 return out
}
// Paired straight-back chairs often leave a usable side step between
// them even when there is no space for a standing player at the desk.
// Store only adjacent seats facing the same desk edge in this room.
function linkDeskAisles(seats){
 const pairs=seats.filter(q=>q.work&&!q.work.open&&q.width>=.399&&q.width<=.425&&
  q.work.gap>=.25&&q.work.gap<=.342&&q.top-q.y<.51)
 for(const q of pairs){
  const c=cos(q.a),s=sin(q.a)
  for(const b of pairs){
   if(q===b||b.work.key!==q.work.key||cos(b.a-q.a)<.999)continue
   const x=b.x-q.x,z=b.z-q.z,h=c*x-s*z
   // Test the open span, not just the center spacing. A pair of
   // 414 mm seats can leave over 420 mm clear even on a short desk.
   // The seven body sweeps in deskPassage still check the approach.
   const gap=abs(h)-(q.width+b.width)*.5
   if(gap<.42||abs(h)>1.133||abs(x*s+z*c)>.018)continue
   q.work.passages??=[]
   const center=gap*.5+q.width*.5
   q.work.passages.push(Math.sign(h)*min(center,.525))
  }
 }
}
export function seatIndex({kit,inside,world}){
 const seats=[],counts={}
 const sources=[...(kit.campusBenches||[]).map(b=>({x:b.x,z:b.z,a:b.a,y:0,top:b.seat,type:'校园长椅',width:2,bench:b})),...(kit.restPlaces||[])]
 const keys=new Set()
 for(const q of sources){
  const id=[q.type,...[q.x,q.top,q.z].map(n=>n.toFixed(3))].join('/')
  if(keys.has(id))continue
  keys.add(id)
  const row=counts[q.type]??={objects:0,slots:0}
  const slots=seatSlots(q,id)
  row.objects++;row.slots+=slots.length/(q.both?2:1)
  seats.push(...slots)
 }
 const near=nearbyIndex(seats)
 let last=null,local=[],edition=-1
 function nearby(p,range){
  const found=near(p,range)
  const s=inside.at(p.x,p.y+.42,p.z)
  if(s){
   if(!last||last.s!==s||last.p.distanceToSquared(p)>.26||edition!==world.revision){
    local=furnitureSeats(inside.nearby(p.clone().setY(p.y+.56),range+1.08),s.l.y)
    last={s,p:p.clone()};edition=world.revision
   }
   for(const q of local)if((q.x-p.x)**2+(q.z-p.z)**2<range*range)found.push(q)
  }else if(last){last=null;local=[]}
  return found
 }
 return {seats,counts,nearby}
}
