// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | a9940e0740e7261e
// Stream from measured campus plans, in the original game world. Render
// eviction never evicts openings. A cold query can build just one sector.
import * as T from './three.module.js'
import {polygon,limits} from './kit.js'
import {expandPlans,emitLevel,commonApron,emitApron} from './floorPlans.js'
import {emitRoom,roomTitles,southSportsHall} from './roomStyle.js'
import {partsOf,fine,moveDoor,touches,sweep,inSlab} from './insideParts.js'
import {envelopes,innerSkin} from './envelope.js'
import {libraryRoom,libraryPanes} from './libraryRooms.js'
import {swimmingRooms,sportsDoors} from './sportsRooms.js'
import {gableSigns} from './nanshan6.js'
import {indoorRoutes} from './insideNav.js'
import {sectorEnvelope,reachesRange} from './equipmentTiles.js'
const {min,max,hypot,abs,floor}=Math
const V=T.Vector3,vnormal=new V(),cell=8,bin=v=>floor(v/cell),key=(x,z)=>bin(x)+4096*bin(z)
const dot=(p,u,x,z)=>(x-p[0])*u[0]+(z-p[1])*u[1]
const empty=[]
const between=(v,a,b,r=0)=>a-r<=v&&v<=b+r
const zoneHas=(z,x,v)=>between(x,z.x0,z.x1)&&between(v,z.z0,z.z1)&&polygon(z.outline,x,v)&&!z.holes.some(h=>polygon(h,x,v))
// A stair can cross a deep roof build-up between separate storeys.
 // Release only the footprint of its return flight through that band.
function inRoofFlight(s,x,y,z){
 if(!s.toDeck||y<s.l.top-.58)return false
 for(const a of s.l.stairs){
  if(y>a.y1+.13)continue
  const u=dot(a.c,a.u,x,z),v=dot(a.c,a.v,x,z)
  if(u>=-.05&&u<=a.run+a.pad+.03&&abs(v)<=a.lane+a.width*.5+.02)return true
 }
 return false
}
const sq=(x,a,b)=>x<a?(a-x)**2:x>b?(b-x)**2:0
const live=o=>!o.removed
function nearEdge(z,x,v,r){
 for(const [a,b,dx,dz,s] of z.border){
  const u=x-a,w=v-b,t=max(0,min(1,(u*dx+w*dz)*s))
  if((u-t*dx)**2+(w-t*dz)**2<r*r)return true
 }
 return false
}
function makeZone(zone){
 const {outline,holes=[],omitEdge}=zone,[x0,z0,x1,z1]=limits(outline),sides=[]
 const border=omitEdge?[]:sides
 for(const ring of [outline,...holes]){
  let [x,z]=ring.at(-1),edge=ring.length-1
  for(const [X,Z] of ring){
   const dx=X-x,dz=Z-z
   const side=[x,z,dx,dz,1/(dx*dx+dz*dz||1)]
   sides.push(side)
   if(omitEdge&&(ring!==outline||!omitEdge.includes(edge)))border.push(side)
   edge=(edge+1)%ring.length
   x=X;z=Z
  }
 }
 return {x0,z0,x1,z1,outline,holes,sides,border,omitEdge,deck:!!zone.deck,balcony:!!zone.balcony,y:zone.y,top:zone.top,retained:!!zone.retained,release:!!zone.release}
}
function makeEntry(e,id){
 const a=e.outside,b=e.inside,t=dot(e.c,e.v,a[0],a[2]),T=dot(e.c,e.v,b[0],b[2])
 const entry={...e,t0:min(t,-.44),t1:max(T,.5),Y0:min(e.y,a[1],b[1]),Y1:max(e.y,a[1],b[1])+e.h}
 // The two facing porches already own full-width stone flights.
 if(id==='HX-TC'||id==='HX-KX'&&e.v[1]>0)entry.returnSteps=true
 if(e.rise>0)entry.stepCount=Math.ceil(e.rise/.163) // floorPlans.entranceSteps
 if(!entry.returnSteps&&((e.n||1)===1||e.terraceRise)&&!e.junction&&!e.existing&&!e.rise&&!e.leadsTo&&!e.gateEnd&&!e.covered){
  entry.apron=commonApron(e,entry.t0)
 }
 return entry
}
function entryAt(s,x,y,z,margin=0,pad=0){
 for(const e of s.entries){
  if(!between(y,e.Y0-.31,e.Y1+.03)||abs(dot(e.c,e.u,x,z))>e.w*.5+margin)continue
  if(between(dot(e.c,e.v,x,z),e.t0,e.t1,pad))return e
 }
 return null
}
export function createInside(ctx){
 const {plans,world,kit,controls:c}=ctx
 const terrain=world.terrain||kit.ground
 const buildings=expandPlans(plans),sectors=[],byId=new Map(),owners=new Map(ctx.map.buildings.map(b=>[b.id,{b}]))
 const existing=new Map(),grid=new Map(),hot=new Set(),removed=new Set(),holes=new Map(),gone=new Set()
 const stats={buildings:buildings.length,levels:0,rooms:0,native:0,sectors:0,created:0,evicted:0,liveParts:0}
 let serial=0,dirty=0,lastTrim=0,visual=null
 function register(s,pad){
  sectors.push(s);byId.set(s.id,s)
  for(let i=bin(s.x0-pad);i<=bin(s.x1+pad);i++)for(let j=bin(s.z0-pad);j<=bin(s.z1+pad);j++){
   const index=i+4096*j
   let row=grid.get(index)
   if(!row)grid.set(index,row={rooms:[],levels:[],high:-Infinity,low:Infinity})
   row[s.room?'rooms':'levels'].push(s)
   row.high=max(row.high,s.high);row.low=min(row.low,s.low)
  }
 }
 for(const b of buildings){
  for(const l of b.levels){
   const zones=(l.zones||(l.outline?[l]:[])).filter(z=>z.outline?.length>2).map(makeZone)
   const entries=b.entrances.filter(e=>(e.n||1)===l.n).concat(l.links||[]).map(e=>makeEntry(e,b.id))
   const top=max(l.top,...zones.map(q=>q.top??l.top))
   const id=b.id+'@'+l.n,low=l.y-(l.pool?1.57:.32),high=max(top+.23,...l.stairs.map(s=>s.y1+1.28))
   const ext=zones.map(z=>[z.x0,z.z0,z.x1,z.z1])
   for(const e of entries){
    const [x,y,z]=e.outside,[X,Y,Z]=e.inside
    ext.push([min(x,X)-e.w,min(z,Z)-e.w,max(x,X)+e.w,max(z,Z)+e.w])
   }
   stats.levels++;stats.rooms+=l.rooms.length
   if(l.native)stats.native++
   // A retained room may sit below a raised aisle in the same hall.
   // Its smaller footprint takes precedence over the surrounding deck.
   const finishes=l.nativeFloor?l.rooms.filter(r=>r.native&&r.y!=null&&r.y!==l.y):null
   const s={id,b,l,top,zones,entries,finishes,toDeck:!!b.levels[l.n]?.plant,low:min(low,...entries.map(e=>e.Y0-.25)),high,
    x0:min(...ext.map(v=>v[0])),z0:min(...ext.map(v=>v[1])),x1:max(...ext.map(v=>v[2])),z1:max(...ext.map(v=>v[3]))}
   register(s,1.5)
   for(const room of l.rooms){
    if(room.native){
     if(!existing.has(s))existing.set(s,[])
     existing.get(s).push(room);continue
    }
    const [x,z]=room.c,dx=(abs(room.u[0])*room.w+abs(room.v[0])*room.d)*.5,
     dz=(abs(room.u[1])*room.w+abs(room.v[1])*room.d)*.5
    register({id:room.id,b,l,room,low:(room.y??l.y)-.16,high:(room.top??top)+.1,x0:x-dx,z0:z-dz,x1:x+dx,z1:z+dz},1.6)
   }
  }
 }
 // A door joining two separately surveyed wings is built only once.
 // Both envelopes must however have a matching physical opening.
 for(const s of sectors)if(!s.room)for(const e of s.entries){
  if(!e.leadsTo||e.shared)continue
  const to=byId.get(e.leadsTo+'@'+(e.n||s.l.n))
  if(!to)continue
  to.entries.push({...e,outside:e.inside,inside:e.outside,v:e.v.map(t=>-t),
   t0:-e.t1,t1:-e.t0,shared:true})
 }
 stats.sectors=sectors.length
 const skins=envelopes({...ctx,panes:{faces:[...(ctx.panes?.faces||[]),...libraryPanes()]}},sectors);stats.envelope=skins.counts
 // In the four original gate offices the rendered floor sits slightly
 // above the navigation datum. Keep the threshold mask above both the
 // tile and its mat. The same boxes drive GL clipping and collision.
 for(const s of sectors){
  const west=s.id==='HX-GATE@1'
  if(!west&&s.id!=='NS-GATE@1')continue
  const datum=west?.267:.245,top=west?.304:.2695
  for(const box of s.boxes)if(box.kind==='portal'&&abs(box.y-datum-.012)<1e-6)
   box.y=top+.002
 }
 const cellOf=(x,z)=>grid.get(key(x,z))
 const inBox=(s,x,y,z,pad,h)=>x>=s.x0-pad&&x<=s.x1+pad&&z>=s.z0-pad&&z<=s.z1+pad&&y+h>=s.low&&y<=s.high
 const inRoom=(s,x,z,pad)=>abs(dot(s.room.c,s.room.u,x,z))<=s.room.w*.5+pad&&abs(dot(s.room.c,s.room.v,x,z))<=s.room.d*.5+pad
 const wasRemoved=group=>{
  if(!group||!gone.size)return false
  // Surveyed fixtures can have a single name with no child separator.
  for(let k=group;k;){
   if(gone.has(k))return true
   const end=k.lastIndexOf('/')
   if(end<=0)break
   k=k.slice(0,end)
  }
  return false
 }
 function refreshPart(p){
  p.removed=removed.has(p.key)||wasRemoved(p.group);p.cuts=holes.get(p.key)
 }
 function touch(s){
  s.last=++serial
  if(s.data)return s.data
  const d=partsOf(s)
  if(s.room)emitRoom(s.b,s.l,s.room,d.writer)
  else{
   innerSkin(s,d.writer);emitLevel(s.b,s.l,d.writer)
   // Frost the real panes around lavatories, including a shared strip
   // where the partition meets a classroom sash. Keep glass collisions.
   const wash=s.l.rooms.filter(r=>r.use==='washroom')
   if(wash.length)for(const p of d.parts)if(p.role==='window'&&p.mat==='glass'){
    if(wash.some(r=>abs(dot(r.c,r.u,p.x,p.z))<=r.w*.5+.38&&abs(dot(r.c,r.v,p.x,p.z))<=r.d*.5+1.12))p.frost=true
   }
   if(s.b.id==='NS-GYM'&&s.l.n===1){
    swimmingRooms(s,d.writer)
    sportsDoors(s,d.writer)
    for(const p of d.parts)if(p.mat==='glass'&&p.z>682.85&&p.z<687.36&&p.x>142.9&&p.x<166.2&&
       (p.role==='window'||p.door!=null&&p.z>683.45&&p.z<686.5))p.frost=true
   }
   // Double-height observation bays share a floor number, not a soffit.
   for(const z of s.zones)if(z.top>s.l.top&&!z.retained)d.writer.slab('ceiling',z.outline,z.holes,z.top+.039,.039,0xf0eee6,'concrete')
   for(const e of s.entries)if(e.apron&&!e.terraceRise)emitApron(e,d.writer)
   if(s.b.id==='NS-GYM'&&s.l.n<=2)southSportsHall(s,d.writer)
   if(s.b.id==='NS-HIGH'&&s.l.n===1)gableSigns(s,d.writer)
   if(s.b.id==='HX-LIB-4')libraryRoom(s,d.writer)
   // The finished floor may align with the lowest exterior panes.
   // A glazed balustrade keeps the landing protected without plastering
   // over the window. The floor plan supplies the existing handrail.
   if(s.l.n>1)for(const p of d.parts){
    if(p.role!=='rail'||p.mat!=='concrete'||p.shape!=='box'||p.h>1.02)continue
    if(!d.parts.some(q=>{
     if(q.role!=='window'||q.y0>=p.y1-.08||q.y1<=p.y0+.08||abs(q.ux*p.uz-q.uz*p.ux)>.094)return false
     const x=q.x-p.x,z=q.z-p.z
     return abs(x*p.uz-z*p.ux)<.89&&abs(x*p.ux+z*p.uz)<(p.w+q.w)*.5-.21
    }))continue
    const axis=[p.ux,p.uz],n=Math.ceil(p.w/1.74)
    p.mat='glass';p.color=0xb4d1d5;p.d=.031
    d.writer.box('rail',[p.x,p.y0+.034,p.z],[p.w,.068,.082],axis,0x6f7978,'metal')
    for(let j=0;j<=n;j++){
     const t=(j/n-.5)*(p.w-.0365)
     d.writer.box('rail',[p.x+p.ux*t,p.y,p.z+p.uz*t],[.036,p.h,.053],axis,0x65716f,'metal')
    }
   }
   // Bridge heads join two separate slabs. Keep a physical sill across
   // the joint, especially at the upper end of a short interior flight.
   // Existing threshold tiles and the lower steps have their own solids.
   for(const e of s.entries){
    if(e.shared||e.existing||e.apron||e.returnSteps||e.crop||e.bay||e.gateEnd||e.covered)continue
    if(s.l.n<2&&!e.rise)continue
    const riser=e.rise>0,stand=s.b.id==='NS-GYM'&&s.l.n===2&&e.y>5.7
    const from=riser?e.t0-.005:stand?-.076:-.154,to=riser?.012:stand?.118:.348
    const t=(from+to)*.5,thickness=riser?.106:.071
    d.writer.box('step',[e.c[0]+e.v[0]*t,e.y+.004-thickness*.5,e.c[1]+e.v[1]*t],
     [e.w+.012,thickness,to-from],e.u,0xbcb9ae,'ceramic')
   }
  }
  s.castBox??=sectorEnvelope(d)
  d.index()
  for(const p of d.parts)refreshPart(p)
  for(const o of d.doors)o.broken=wasRemoved(o.key)
  s.data=d;hot.add(s);stats.created++;stats.liveParts+=d.parts.length
  return d
 }
 function trim(force=false){
  if(!force&&(stats.liveParts<45000||stats.liveParts<56800&&serial-lastTrim<1500))return
  const sorted=[...hot].sort((a,b)=>a.last-b.last)
  lastTrim=serial
  for(const s of sorted){
   if(!force&&stats.liveParts<=31000)break
   if(s.visible)continue
   stats.liveParts-=s.data.parts.length
   s.data=null;hot.delete(s);stats.evicted++
  }
 }
 // Original dining halls, courts and galleries retain their custom
 // floors. Locate them for directions without carving the original mesh.
 const natives=new Map()
 for(const [s,rooms] of existing)for(const room of rooms){
  const r=hypot(room.w,room.d)*.5+1.3,[x,z]=room.c
  for(let i=bin(x-r);i<=bin(x+r);i++)for(let j=bin(z-r);j<=bin(z+r);j++){
   const k=i+4096*j
   if(!natives.has(k))natives.set(k,[])
   natives.get(k).push({s,room})
  }
 }
 function inPool(s,x,y,z){
  const p=s.l.pool
  return p&&y>=s.l.y-1.412&&y<=s.l.y+.09&&abs(x-p.x)<=p.width*.5&&abs(z-p.z)<=p.length*.5
 }
 function at(x,y,z){
  for(const s of cellOf(x,z)?.levels||empty){
   if(inPool(s,x,y,z))return s
   if(y<s.l.y-.24||y>s.top+.08)continue
   if(entryAt(s,x,y,z)||s.zones.some(k=>y>=(k.y??s.l.y)-.24&&y<=(k.top??s.l.top)+.08&&zoneHas(k,x,z)))return s
  }
  for(const {s,room:r} of natives.get(key(x,z))||empty){
   if(y<s.l.y-.23||y>s.l.top+.05)continue
   if(abs(dot(r.c,r.u,x,z))<=r.w*.5&&abs(dot(r.c,r.v,x,z))<=r.d*.5)return s
  }
  return null
 }
 function zoneAt(x,y,z){
  for(const s of cellOf(x,z)?.levels||empty){
   if(y<s.low||y>s.high)continue
   if(inPool(s,x,y,z))return s
   if(!s.l.native&&y>=s.l.y-.165&&y<=s.top+.17){
    for(const k of s.zones)if(!k.retained&&y>=(k.y??s.l.y)-.165&&y<=(k.top??s.l.top)+.17&&zoneHas(k,x,z))return s
   }
   if(entryAt(s,x,y,z))return s
  }
  return null
 }
 function forPoint(x,y,z,r,h,fn,structure=false){
  const row=cellOf(x,z)
  if(!row||y>row.high||y+h<row.low)return null
  const k=fine(x,z),pad=r+.39
  for(const s of row.levels){
   if(!inBox(s,x,y,z,pad,h))continue
   const d=touch(s)
   const o=fn(r>.84?d.parts:d.grid.get(k)||empty,s,d)
   if(o)return o
  }
  if(!structure)for(const s of row.rooms){
   if(!inBox(s,x,y,z,pad,h)||!inRoom(s,x,z,pad))continue
   const d=touch(s)
   const o=fn(r>.84?d.parts:d.grid.get(k)||empty,s,d)
   if(o)return o
  }
  return null
 }
 function probe(x,y,z,r,h,walking,openDoors){
  return forPoint(x,y,z,r,h,list=>{
   for(const o of list){
    if(openDoors&&o.door!=null)continue
    if(o.role==='water'&&!o.removed&&y<=o.y1+.8&&x>=o.x0&&x<=o.x1&&z>=o.z0&&z<=o.z1&&
      (o.shape!=='slab'||inSlab(o,x,z)))return o
    if(touches(o,x,y,z,r,h,walking))return o
   }
  })
 }
 const contact=(x,y,z,r=.32,h=1.72)=>probe(x,y,z,r,h,false,false)
 function doorState(x,y,z){
  return forPoint(x,y,z,.8,1,(list,s,d)=>{
   for(const o of d.doors){
    if(abs(o.y-y)>2.2||hypot(x-o.x,z-o.z)>max(.83,o.w*.55))continue
    return {key:o.key,open:o.open,width:o.w,broken:o.broken}
   }
  },true)
 }
 const activeDoors=new Set()
 function stepDoors(dt,p){
  const row=cellOf(p.x,p.z)
  const close=new Set()
  if(row&&row.low<=p.y+.46&&row.high>p.y)for(const s of row.levels){
   if(!inBox(s,p.x,p.y,p.z,2.6,.45))continue
   const d=touch(s)
   if(!d.doors.length)continue
   for(const o of d.doors){
    if(o.broken||p.y>o.y+o.h||o.y>p.y+.46)continue
    const x=p.x-o.x,z=p.z-o.z,[u,v]=o.u
    if(abs(x*u+z*v)<o.w*.5+.44&&abs(z*u-x*v)<2.12){
     close.add(o);activeDoors.add(o)
    }
   }
  }
  for(const o of activeDoors){
   const k=close.has(o)?min(1,o.open+dt*5.1):max(0,o.open-dt*2.1)
   if(k!==o.open){moveDoor(o,k);visual?.move(o)}
   if(!k&&!close.has(o))activeDoors.delete(o)
  }
  trim()
 }
 function ground(x,z,y){
  if(!Number.isFinite(y))return terrain(x,z,y)
  const row=cellOf(x,z)
  if(!row||y<row.low-.5||y>row.high+1.9&&!holes.size)return terrain(x,z,y)
  let best=-Infinity,claimed=false
  for(const s of row.levels){
   const {l}=s
   if(l.y>y+.45&&s.low>y+.01)continue
   const e=entryAt(s,x,y+.22,z)
   // Spectator boxes have measured risers running across, then INTO the
   // entrance. Replacing the first transversal steps with a flat foyer
   // would produce a two-riser jump when turning off the gallery stairs.
   if(e&&!e.existing&&!(s.b.id==='NS-GYM'&&l.n===2&&e.y>5.7)){
    const t=dot(e.c,e.v,x,z),k=max(0,min(1,(t-e.t0)/max(.01,-e.t0-.23)))
    // At the high block the original fan of four stone treads leads
    // up to the flat sill. Keep the exterior height at each actual tread.
    const h=e.returnSteps&&t<-.02?terrain(x,z,y):
     e.rise?e.y-Math.floor(max(0,min(1,(t-e.pad)/e.run))*e.stepCount+1e-8)*e.rise/e.stepCount:
     e.apron&&t<.286?e.apron.find(p=>t<p.end).h:e.outside[1]+k*(e.y-e.outside[1])
    // An apron leading down into a room ends at the last solid tile.
    // Past that edge the room slab itself owns the step (or the hole).
    const pastApron=e.apron&&e.inside[1]<e.y&&t>=e.apron[e.apron.length-1].end
    if(!pastApron&&h<=y+.46&&!world.cuts.some(o=>(o.steps||o.support||o.roof&&!o.small&&o.indoor?.length)&&o.inside(x,h,z,.065))){best=max(best,h);claimed=true}
   }
   // Existing roof courts use terrain support. A plant room has a real
   // slab with a stairwell and must be allowed to lose its support.
   if(l.roof&&!l.plant&&y>=l.y-1.45&&s.zones.some(k=>zoneHas(k,x,z))){
    const height=terrain(x,z,y)
    if(height>best&&height<=y+.45){best=height;claimed=true}
   }
   if(l.nativeFloor&&s.zones.some(k=>zoneHas(k,x,z))){
    let finish=l.y
    for(const r of s.finishes){
     if(abs(dot(r.c,r.u,x,z))<=r.w*.5&&abs(dot(r.c,r.v,x,z))<=r.d*.5){finish=r.y;break}
    }
    if(finish<=y+.45&&!world.lost?.(x,z,finish)){best=max(best,finish);claimed=true}
   }
   if(l.native||!s.zones.some(k=>zoneHas(k,x,z)))continue
   if(l.y>y+.45)continue
   // On the upper courts a real walkable deck sits just above the
   // last room ceiling. Approaching from below must not pull the player up.
   if(y>=l.top-.05&&y<=s.high+.68&&!inRoofFlight(s,x,y,z)){
    const deck=terrain(x,z,y)
    if(deck>=l.top-.07&&deck<=y+.45&&deck>best){best=deck;claimed=true}
   }
   if(y<=s.high+.62)claimed=true
   if(s.high<best)continue
   const d=touch(s),list=d.grid.get(fine(x,z))||empty
   for(const p of list){
    if(p.removed||p.y1<=best||p.y1>y+.45)continue
    if(p.role==='floor'&&p.shape==='slab'){
     if(!inSlab(p,x,z))continue
    }else if(p.role==='landing'||p.role==='floor'){
     if(abs(dotXZ(p,x,z))>p.w*.5+.005||abs(crossXZ(p,x,z))>p.d*.5+.005)continue
    }else continue
    if(!p.cuts?.some(h=>h.inside(x,p.y,z,.065)))best=p.y1
   }
   for(const ramp of d.ramps){
    const {a,b,w,ux,uz,d:length}=ramp
    const u=(x-a[0])*ux+(z-a[2])*uz,v=(z-a[2])*ux-(x-a[0])*uz
    if(u<-.025||u>length+.025||abs(v)>w*.5+.02)continue
    const t=min(1,max(0,u/length)),at=a[1]+(b[1]-a[1])*t
    if(at<=best||at>y+.46)continue
    if(world.cuts.some(h=>h.steps&&h.inside(x,at,z,.078)))continue
    best=at
   }
  }
  if(!claimed)return terrain(x,z,y)
  return best>-Infinity?best:min(y+.4,terrain(x,z,0))
 }
 const dotXZ=(p,x,z)=>(x-p.x)*p.ux+(z-p.z)*p.uz
 const crossXZ=(p,x,z)=>(z-p.z)*p.ux-(x-p.x)*p.uz
 function blocked(x,y,z,r,h,camera=false,openDoors=false){
  const row=cellOf(x,z)
  if(!row||y>row.high||y+h<row.low)return null
  const mid=y+min(.47,h*.48)
  let own=false,border=false,portal=false,deck=false
  for(const s of row.levels){
   if(!inBox(s,x,y,z,r,h))continue
   const e=entryAt(s,x,mid,z,-max(0,r-.018))
   if(e){
     // The tapered old building proxy is obsolete outside the sill,
     // but on the balcony AC units and railings remain real obstacles.
     if(!e.existing&&(!e.bay||dot(e.c,e.v,x,z)>-.5))own=true
     portal=true
    }
   if(inRoofFlight(s,x,y,z))own=true
   if(mid<s.l.y-.31||mid>s.top+.2)continue
   if(s.l.native&&!s.l.release){
    // A service door added inside an original hall must be physical.
    // Leave floors, the ramp, seats and wall collisions to the old hall.
    if(s.l.links?.length&&probe(x,y,z,r,h,!camera,openDoors))return true
    continue
   }
   for(const k of s.zones)if(mid>=(k.y??s.l.y)-.31&&mid<=(k.top??s.l.top)+.2&&zoneHas(k,x,z)){
    if(!s.l.native&&!k.retained)own=true
    if(k.deck&&s.l.plant||k.balcony)deck=true
    if(nearEdge(k,x,z,r+.042))border=true
   }
  }
  // The plan boundary also runs along retained balcony rails. After a
  // top-down hit the rail can be gone while the walking slab is intact.
  // Only relax that boundary when the edited source is clear. The interior
  // wall, furnishing and door checks below still apply to the whole body.
  if(border&&!portal&&!world.cuts.some(c=>!c.roof&&c.passable&&c.inside(x,y+.17,z,r,.05)&&c.inside(x,y+h-.09,z,r,.05))&&
     (!world.cuts.length||!world.clearedBody?.(null,x,y,z,r,h)))return true
  if(!own&&!deck)return null
  if(probe(x,y,z,r,h,!camera,openDoors))return true
  // Treat plant-room equipment, slabs and balustrades as solids but
  // also query the retained rooftop ductwork in the base geometry.
  return own?false:null
 }
 // A retained roof can sit above the last room's ceiling. Only its
 // original full-building volume spans the intervening band. Stop
 // testing that volume inside a matching cut through the walking slab.
 // All room, rim, stair and underlying mesh contacts remain in force.
 function deckOpening(o,s,x,y,z,r,h){
  if(!holes.size||!s.l.plant||o.owner?.id!==s.b.id||o.thickness<2.2||
     (o.poly!==o.owner.poly&&o.poly!==o.owner.body))return false
  const below=byId.get(s.b.id+'@'+(s.l.n-1))
  if(!below?.toDeck||below.l.native||y<below.l.top-.47||
     (o.ymin??-Infinity)>below.l.top||(o.ymax??Infinity)<s.l.y||
     !below.zones.some(k=>!k.retained&&zoneHas(k,x,z)&&!nearEdge(k,x,z,r+.042)))return false
  if(!s.zones.some(k=>k.retained&&k.deck&&(k.release||s.l.release)&&zoneHas(k,x,z)))return false
  for(const part of touch(s).grid.get(fine(x,z))||empty){
   if(part.role!=='floor'||!part.cuts||part.shape==='slab'&&!inSlab(part,x,z))continue
   if(part.cuts.some(c=>c.roof&&c.inside(x,part.y0+.002,z,r,.002)&&c.inside(x,part.y1-.002,z,r,.002)))
    return !probe(x,y,z,r,h,false,false)
  }
  return false
 }
 function released(o,x,y,z,r=.345,h=1.65){
  if(!o.poly||o.thickness<.78)return false
  for(const s of cellOf(x,z)?.levels||empty){
   if(y>s.l.top)continue
   if(y<s.l.y-.37){
    if(deckOpening(o,s,x,y,z,r,h))return true
    continue
   }
   for(const k of s.zones){
    if(!(k.release||s.l.release)||!zoneHas(k,x,z))continue
    if(k.balcony?o.owner?.id===s.b.id:o.thickness>=2.2)return true
   }
  }
  return false
 }
 function line(a,b,r=.31,openDoors=true){
  const N=Math.ceil(hypot(a.x-b.x,a.z-b.z)/.14)
  for(let i=1;i<=N;i++){
   const t=i/N,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t
   const value=blocked(x,y,z,r,1.67,false,openDoors)
   if(value??world.base.blocked(x,z,y,r,false,1.67))return false
  }
  return true
 }
 function scan(x,y,z,X,Y,Z,fn){
  const id=++serial
  for(let i=bin(x);i<=bin(X);i++)for(let j=bin(z);j<=bin(Z);j++){
   const list=grid.get(i+4096*j)
   if(!list||list.high<y||list.low>Y)continue
   for(const sectors of [list.levels,list.rooms])for(const s of sectors){
    if(s.checked===id)continue
    s.checked=id
    const pad=s.room?.45:.12
    if(s.low>Y||s.high<y||s.x0>X+pad||s.x1<x-pad||s.z0>Z+pad||s.z1<z-pad)continue
    fn(s)
   }
  }
 }
 function cast(a,v,r,limit,mask){
  const X=a.x+v.x*limit,Y=a.y+v.y*limit,Z=a.z+v.z*limit
  const x0=min(a.x,X)-r,x1=max(a.x,X)+r,y0=min(a.y,Y)-r,y1=max(a.y,Y)+r,z0=min(a.z,Z)-r,z1=max(a.z,Z)+r
  let hit=null,best=limit
  scan(x0,y0,z0,x1,y1,z1,s=>{
   // An evicted sector retains just its six extrema, including door
   // travel. The first probe always builds the actual room.
   if(s.castBox&&limit>8&&(mask==='all'||mask==='snow')
    &&!reachesRange(a,v,best,r*1.733+.044,s.castBox))return
   const d=touch(s)
   const list=x1-x0<1.45&&z1-z0<1.45?d.grid.get(fine((x0+x1)*.5,(z0+z1)*.5))||empty:d.parts
   for(const p of list){
    if(p.x1<x0||p.z1<z0||p.y1<y0||p.x0>x1||p.z0>z1||p.y0>y1)continue
    if(p.role==='water'&&s.l.pool&&(mask==='camera'||mask==='head'||mask==='solid'||a.y<s.l.y-.015))continue
    if(mask==='roof'&&!['ceiling','floor','landing','step'].includes(p.role))continue
    const t=sweep(p,a,v,r,best,mask,vnormal)
    if(t==null||hit&&t>=best)continue
    best=t
    const type=p.role==='water'?'water':p.mat==='glass'?'glass':p.role==='ceiling'||p.role==='floor'?'roof':p.room?'fixture':'wall'
    hit={type,distance:t,point:new V().copy(a).addScaledVector(v,t),normal:vnormal.clone(),part:p,material:p.mat,
     meta:{id:p.key,name:p.role,kind:p.mat,interior:true},n:p.id,owner:owners.get(s.b.id)||{b:s.b}}
   }
  })
  return hit
 }
 // A source building can contain one opaque massing box per wing. Only
 // the occupied room volume and its genuine portals replace that mass.
 function maskSource(meta,x,y,z,r=0,patch=null,count=0){
  if(meta.door||meta.natural)return false
  const row=cellOf(x,z)
  if(!row||y<row.low||y>row.high)return false
  for(const s of row.levels){
   const l=s.l
   if(y<l.y-.22||y>s.top+.23)continue
   if(skins.masking(s,x,y,z,r,patch,count))return true
  }
  return false
 }
 function nearby(center,r){
  const {x,y,z}=center,result=[]
  scan(x-r,y-r,z-r,x+r,y+r,z+r,s=>{
   for(const p of touch(s).parts)if(!p.removed&&sq(x,p.x0,p.x1)+sq(y,p.y0,p.y1)+sq(z,p.z0,p.z1)<=r*r)result.push(p)
  })
  return result
 }
 function invalidate(ids){
  for(const id of ids){
   const s=byId.get(id)
   if(!s?.data)continue
   for(const p of s.data.parts)refreshPart(p)
   for(const o of s.data.doors)o.broken=wasRemoved(o.key)
   visual?.rebuild(s)
  }
  dirty++
 }
 function restore(){
  if(!gone.size&&!removed.size&&!holes.size)return
  const ids=new Set([...hot].filter(s=>s.data.parts.some(p=>p.removed||p.cuts?.length)).map(s=>s.id))
  gone.clear();removed.clear();holes.clear()
  invalidate(ids)
 }
 function standingRoom(s,p){
  // Several surveyed rooms sit inside a larger gallery or sports hall.
  // Keep the outer footprint intact; name and inspect the local space.
  let result=null,area=Infinity
  for(const room of s.l.rooms){
   if(room.w*room.d>=area||p.y<(room.y??s.l.y)-.39||p.y>(room.top??s.top)+.1)continue
   if(abs(dot(room.c,room.u,p.x,p.z))>room.w*.5||abs(dot(room.c,room.v,p.x,p.z))>room.d*.5)continue
   result=room;area=room.w*room.d
  }
  return result
 }
 function describe(s,p){
  const r=standingRoom(s,p)
  return [s.b.title||s.b.name,s.l.n+' 层',r&&r.number+' '+(r.label||roomTitles[r.use]||''),'O 导览'].filter(Boolean).join('　·　')
 }
 function action(p){
  const s=at(p.x,p.y+.42,p.z)
  if(!s)return null
  const room=standingRoom(s,p),slot=room?.library?s:room?byId.get(room.id):s.b.id==='NS-GYM'&&s.l.n<=2?s:null
  if(!slot){
   if(!room?.native||c?.screening||c?.canSit)return null
   const title=room.label||roomTitles[room.use]||'公共空间'
   const spot=room.door||room.target
   const range=hypot(spot[0]-p.x,spot[1]-p.z)
   const guide=/更衣室/.test(title)?'可沿长凳旁的过道返回游泳馆接待处。':
    /观景廊/.test(title)?'东窗面向屋顶球场。请沿原楼梯下行。':
    room.source==='inferred-short-pool'?'根据建筑用途推定的六泳道短池，可从北侧护栏入口下水。':
    /门卫|值班/.test(title)?'入口朝向校内通道，进出时请留意来往车辆。':
    /餐/.test(title)?'沿桌间过道行走，留意取餐区和楼梯口。':
    /报告|观众厅/.test(title)?'靠近放映区的座位后，可按 E 入座。':
    /球场|场馆|训练|田径/.test(title)?'球场边线外设有通道。':
    /阅览/.test(title)?'请沿阅览桌间的通道返回楼梯。':'按 O 可选择本楼其他地点。'
   return {title:'查看'+title,description:title+'　·　'+s.l.n+' 层　'+guide+(room.door?' 距门口约 '+Math.max(1,Math.round(range))+' 米。':'')}
  }
  let best=null,b2=2.05**2
  for(const a of touch(slot).actions){
   if(wasRemoved(a.group))continue
   const [x,y,z]=a.point,d2=(x-p.x)**2+(z-p.z)**2
   if(d2>=b2||y-p.y>2.64)continue
   const eye=new V(p.x,p.y+1.61,p.z),d=new V(x,y,z).sub(eye),dist=d.length()
   const hit=cast(eye,d.normalize(),.009,max(.001,dist-.055),'camera')
   if(hit&&hit.distance<dist-.43&&!hit.part.group?.startsWith(a.group))continue
   best=a;b2=d2
  }
  return best
 }
 function update(dt,manual){visual?.update(dt,manual);trim()}
 const api={buildings,sectors,byId,at,zoneAt,released,forPoint,nearby,scan,contact,line,stepDoors,doorState,blocked,ground,cast,maskSource,touch,trim,restore,update,describe,action,
  setVisual(v){visual=v},get visual(){return visual},invalidate,gone,holes,removed,
  get stats(){return {...stats,cache:hot.size,activeDoors:activeDoors.size,edition:dirty,visual:visual?.stats}}}
 Object.assign(api,indoorRoutes(api,world))
 // Authored halls and roof courts have small overlays above or below
 // the walking plane. Follow only near-horizontal, intact surfaces within
 // 4 cm of that plane. Leave the walking height and movement rules alone.
 const shoeHi=new V(),shoeLo=new V()
 function finishAt(x,y,z){
  for(const {s,room:r} of natives.get(key(x,z))||empty){
   if(abs((r.targetY??r.y??s.l.y)-y)>.066)continue
   if(abs(dot(r.c,r.u,x,z))<=r.w*.5&&abs(dot(r.c,r.v,x,z))<=r.d*.5)return true
  }
  for(const s of cellOf(x,z)?.levels||empty)if(s.l.plant&&abs(s.l.y-y)<.066&&s.zones.some(t=>zoneHas(t,x,z)))return true
  return false
 }
 // Standing still reuses the same few patches of floor. Keep only
 // fixed finish heights at centimetre precision, never door contacts.
 // Any cut or restoration changes the version and clears the sample.
 const finishCells=new Map()
 let tileRevision=world.revision
 function shoeSurface(x,z,y,h=ground(x,z,y)){
  if(!Number.isFinite(h)||abs(h-y)>.20||!finishAt(x,h,z))return h
  if(tileRevision!==world.revision||finishCells.size>=512){
   finishCells.clear()
   tileRevision=world.revision
  }
  const cell=Math.round(x*100)*524288+Math.round(z*100)
  const prior=finishCells.get(cell)
  if(prior&&abs(prior[0]-h)<1e-6)return prior[1]
  const hit=world.cast(shoeHi.set(x,h+.047,z),shoeLo.set(x,h-.046,z),.0001,'foot')
  if(!hit||hit.type==='lining'||hit.normal.y<.96||hit.meta?.natural||hit.meta?.vehicle||hit.meta?.door||hit.part?.door!=null)return h
  const top=hit.point.y-.0001,delta=abs(top-h)
  const level=delta>.04||delta<.007?h:top
  finishCells.set(cell,[h,level])
  return level
 }
 ctx.players?.setIndoorGround?.(world.cast?{ground,finish:shoeSurface,finishAt}:api)
 return api
}
