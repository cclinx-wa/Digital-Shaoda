// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 719328e65bc93d7c
// Local pedestrian movement. No background timer, physics engine or second
// copy of the campus. This module is also used by review/crowdverify.mjs.
import {campusPaths,classTimes} from './crowdRoutes.js'
import {polygon,limits} from './kit.js'
import {Vector3} from './three.module.js'

const {cos,sin,PI,max,min,hypot,abs,round,atan2,floor}=Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const sq=(dx,dz)=>dx*dx+dz*dz
const diff=(a,b)=>atan2(sin(a-b),cos(a-b))
const yawOf=(u,v)=>atan2(-u,-v)
const roadStep=.184
const key=(x,z)=>floor(x/16)*4096+floor(z/16)
// Index kit.grounds by 16 m cell. The polygon, layer query and height
// functions are from kit.ground, retaining its ramp + stacked floor rules.
// Do not cast against roofs from a camera above an overpass.
// New thresholds live in the streamed indoor model and are absent from
// kit.grounds. Index only their short approaches, once per campus. Query
// current support (including cuts) at the feet rather than storing heights.
export function entranceSupport(world){
 const inside=world.inside,cells=new Map()
 // Stacked dormitory balconies share the same X/Z cells as ground-level
 // paths. Keep every entrance, including those spanning two height bands.
 const band=(x,z,y)=>key(x,z)*128+floor(y/3)
 if(inside)for(const s of inside.sectors)if(!s.room)for(const e of s.entries){
  if(e.existing||e.shared||e.leadsTo||e.junction)continue
  const [x,,z]=e.outside,[X,,Z]=e.inside,margin=.5*e.w+.759
  for(let i=floor((min(x,X)-margin)/16);i<=floor((max(x,X)+margin)/16);i++)
    for(let j=floor((min(z,Z)-margin)/16);j<=floor((max(z,Z)+margin)/16);j++){
     for(let t=floor((e.Y0-.52)/3);t<=floor((e.y+.53)/3);t++){
      const k=(i*4096+j)*128+t
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(e)
     }
    }
 }
 function at(x,z,y){
  const row=cells.get(band(x,z,y))
  if(row)for(const e of row){
   if(y<e.Y0-.52||y>e.y+.53)continue
   const dx=x-e.c[0],dz=z-e.c[1],t=dx*e.v[0]+dz*e.v[1]
   if(t<e.t0||t>e.t1||abs(dx*e.u[0]+dz*e.u[1])>e.w*.5)continue
   return inside.ground(x,z,y)
  }
 }
 // Longitudinal traffic can use every tread. A transverse road may
 // cut across the tall edge of a landing beside the portal. Allow the
 // side step only if both support samples are within walking reach.
 function edge(x,y,z){
  const row=cells.get(band(x,z,y))
  if(row)for(const e of row){
   if(!e.apron||y<e.Y0-.52||y>e.y+.53)continue
   const dx=x-e.c[0],dz=z-e.c[1],t=dx*e.v[0]+dz*e.v[1]
   if(t<e.t0-.27||t>.43)continue
   const u=dx*e.u[0]+dz*e.u[1],d=abs(u)-e.w*.5
   if(d<-.335||d>.486)continue
   const y0=clamp(t+.239,e.t0+.021,.238)
   const x0=e.c[0]+e.v[0]*y0,z0=e.c[1]+e.v[1]*y0
   const side=u>0?1:-1,near=side*(e.w*.5-.094),far=side*(e.w*.5+.156)
   const l=inside.ground(x0+e.u[0]*near,z0+e.u[1]*near,y)
   const h=inside.ground(x0+e.u[0]*far,z0+e.u[1]*far,y)
   if(abs(l-h)>.201)return true
  }
  return false
 }
 return {at,edge}
}
export function groundCells(kit,world){
 const steps=entranceSupport(world)
 const cells=new Map()
 const rows=kit.grounds
 let count=-1
 function rebuild(){
  cells.clear()
  count=rows.length
  for(const g of rows){
   const [x,z,X,Z]=g.bounds??limits(g.poly)
   const box={g,x,z,X,Z}
   for(let i=floor(x/4);i<=floor(X/4);i++)for(let j=floor(z/4);j<=floor(Z/4);j++){
    const k=i*4096+j
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(box)
   }
  }
 }
 const floorAt=(x,z,y)=>{
  const surface=steps.at(x,z,y)
  if(surface!==undefined)return surface
  if(!rows)return world.floor(x,z,y)
  if(count!==rows.length)rebuild()
  let h=0
  const cell=cells.get(floor(x/4)*4096+floor(z/4))
  if(cell)for(const box of cell){
   if(x<box.x||z<box.z||x>box.X||z>box.Z)continue
   const g=box.g
   if(!polygon(g.poly,x,z))continue
   const v=g.layerQuery?g.height(x,z,y):typeof g.height==='function'?g.height(x,z):g.height
   // The grid contains static footprints only. Consult the same live
   // support test as kit.ground on every raised deck, including lower
   // surfaces left underneath a broken bridge. Natural soil is retained.
   if((!g.multi||y>=v-.5)&&v>h&&(g.natural||!world.cuts?.length||!world.lost?.(x,z,v)))h=v
  }
  return h
 }
 return {floorAt,edge:steps.edge,rebuild:()=>{if(rows)rebuild()}}
}

// The chair generator owns these seat references. Cache loss of support
// across both pools, and inspect only cuts that could reach the seat.
export function seatSupports(kit,world){
 const closed=new Set()
 let revision=-1,lastCut=null,lastCount=-1
 const top=new Vector3(),bottom=new Vector3()
 function lost(seat,bench,cuts){
  if(bench&&seat.broken)return true
  const {x,z}=seat,y=(seat.y??0)+(bench?seat.seat:seat.west?.451:.447)
  const angle=bench?seat.a:seat.yaw,c=cos(angle),s=sin(angle)
  const nearby=cuts.filter(k=>!k.small&&!k.door&&k.inside&&k.center&&
    sq(k.center.x-x,k.center.z-z)+(k.center.y-y)**2<3.8**2)
  if(!nearby.length)return false
  let absent=0
  // Sample along the actual .11 m seat slats. Test the central contact
  // patch rather than invalidating an intact seat beside a damaged arm.
  for(const u of [0,-.111,.111])for(const v of [0,-.11,.11]){
   const X=x+c*u+s*v,Z=z-s*u+c*v
   if(!nearby.some(k=>k.inside(X,y-.012,Z)||k.inside(X,y+.006,Z)))continue
   const support=world.cast?.(top.set(X,y+.055,Z),bottom.set(X,y-.066,Z),0,'solid')
   if(support&&support.type!=='lining'&&abs(support.point.y-y)<.044)continue
   if((u===0&&v===0)||++absent>=4)return true
  }
  return false
 }
 function refresh(force=false){
  const cuts=world.cuts
  const count=cuts?.length||0,tail=cuts?.[count-1]||null
  if(!force&&revision===world.revision&&count===lastCount&&tail===lastCut)return
  revision=world.revision;lastCut=tail;lastCount=count
  closed.clear()
  if(!count)return
  for(const seat of kit.campusBenches||[])if(lost(seat,true,cuts))closed.add(seat)
  for(const seat of kit.diningSeats||[])if(lost(seat,false,cuts))closed.add(seat)
  // Damage may happen after the meal pool has updated on this frame.
  for(const a of kit.diners?.cache||[])if(a?.seat&&closed.has(a.seat))a.root.visible=false
 }
 const open=seat=>!closed.has(seat)&&!kit.playerSeatHeld?.(seat)
 kit.crowdSeatOpen=open
 refresh()
 return {open,refresh,get count(){return closed.size}}
}

export function crowdFlow({map,kit,env,world,outfits,available=()=>true}){
 const paths=campusPaths(map,kit,env),seats=seatSupports(kit,world)
 const {floorAt,edge}=groundCells(kit,world)
 const agents=[],activeDoors=new Set(),carPool=[],neighbours=[]
 const profile={steps:0,denied:0,turns:0,joined:0,passed:0,spawns:0,retired:0,revision:0,detours:0,stalled:0,rejoined:0,yielded:0,rises:0,priority:0}
 const supply=new Array(outfits.length).fill(0)
 const styles=[]
 for(let i=0;i<outfits.length;i++)styles.push(i)
 let randomState=0x134522a
 function rnd(){
  randomState=Math.imul(1664525,randomState)+1013904223>>>0
  return randomState/4294967296
 }
 const newGroup=()=>++sequence
 let density=0,distance=0,sequence=0,uid=0,time=0,previous=-1,oldMode=-1,oldCount=-1
 let floor=0,near=0,target=0,range=0,lastRefresh=-10,stages=[],cursor=0,reserve=0
 let player=null,eye=null,times=classTimes(14,0),indoor=false
 const last=new Vector3(1e6,1e6,1e6),dir=new Vector3()
 kit.crowdDoor=q=>activeDoors.has(q)
 kit.crowdAgents=agents
 const valid=(x,y,z,r=.306)=>Number.isFinite(y)&&!edge(x,y,z)&&world.clear(x,y,z,r,1.819)&&!world.obstructsNPC?.(x,y,z,r,1.8)
 const inside=(x,z)=>!(x>8&&x<106&&z>598&&z<776)&&!!env.inBlock?.(x,z,0)
 // Reserve the actual sensor axis and every navigator stair segment. The
 // same rules also apply to students whose original route crossed the
 // entrance from the side, including chat groups and slow phone users.
 const lanes=paths.lines.filter(l=>l.door||l.kind==='stair').map(l=>{
  const door=!!l.door
  return {x:l.x,z:l.z,u:l.u,v:l.v,y:l.y,dy:door?0:(l.endY-l.y)/l.span,
   from:door?4.5:0,to:door?13.5:l.span,door,across:0,along:0}
 })
 const activeLanes=[]
 const trail={u:0,v:0,from:0,to:2.56,dy:0,across:0,along:0,foot:true}
 let lastX=NaN,lastZ=NaN,paceUntil=0,priorityUntil=0
 function aimTrail(x,z,contact=false){
  const d=hypot(x,z)
  if(d<.003||d>1.06)return
  if(contact){
   priorityUntil=time+.44
   // One blocked step may be followed by independent x/z slide probes.
   // Do not let those pivot the right-of-way corridor on the same frame.
   if(trail.at===time)return
   trail.at=time
  }else if(priorityUntil>time)return
  trail.u=x/d;trail.v=z/d
  paceUntil=time+.63
 }
 function reserveLanes(){
  activeLanes.length=0
  if(!player){lastX=lastZ=NaN;paceUntil=priorityUntil=0;return}
  if(Number.isFinite(lastX))aimTrail(player.x-lastX,player.z-lastZ)
  lastX=player.x;lastZ=player.z
  trail.x=player.x;trail.z=player.z;trail.y=player.y
  if(paceUntil>time)activeLanes.push(trail)
  for(const g of lanes){
   const dx=player.x-g.x,dz=player.z-g.z
   const d=dx*g.u+dz*g.v,r=dz*g.u-dx*g.v
   if(d<g.from-4.12||d>g.to+4.12||abs(r)>2.16)continue
   if(abs(player.y-g.y-g.dy*clamp(d,g.from,g.to))>2.11)continue
   g.along=d;g.across=r
   activeLanes.push(g)
  }
 }
 function laneAt(x,y,z,all=false,prior=null){
  let best=null,direct=null,score=Infinity
  for(const g of all?lanes:activeLanes){
   const dx=x-g.x,dz=z-g.z
   const d=dx*g.u+dz*g.v,r=dz*g.u-dx*g.v
   if(g.foot&&(d<-.34||d>g.to||abs(r)>1.36))continue
   const t=clamp(d,g.from,g.to),e=d-t,h=abs(y-g.y-g.dy*t)
   if(abs(e)>1.14||abs(r)>1.62||h>1.04)continue
   // Opposite entrances may overlap on one collinear passage. Retain
   // the same left/right reference until that passage ends.
   if(g.foot&&d>-.14&&abs(r)<.95)direct=g
   const s=sq(r,e)+h*h-(prior===g?.614:0)+(g.foot?3.22:0)
   if(s<score){best=g;score=s}
  }
  // On a balcony or landing, a player can walk across the reserved
  // doorway axis. A student already waiting beside that door must then
  // make room for the crossing, even when the original axis is clear.
  // The corridor can continue parallel to the glass door but offset by
  // more than a shoulder width. The student who yielded to its original
  // axis must also clear the actual path (YueMing's recital hall turn).
  if(direct&&best&&direct!==best&&(abs(best.across)>.51||abs(best.u*direct.u+best.v*direct.v)<.812))return direct
  return best
 }
 function doorway(x,y,z,signal=false){
  for(const d of paths.doors){
   if(abs(x-d.x)>4.2||abs(z-d.z)>4.2||abs(y-d.y)>1)continue
   const q=d.door,[u,v]=q.p.local(x,z)
   if(signal&&abs(v)<3.62&&abs(u)<2.61)activeDoors.add(q)
   if(abs(v-.198)<.43&&abs(u)<2*q.step+.228&&abs(u)+.357>q.open*q.step*.996)return true
  }
  return false
 }
 function refreshCars(){
  let n=0
  for(const c of env.motors?.all||[]){
   if(sq(c.x-eye.x,c.z-eye.z)>(range+16)**2)continue
   const v=carPool[n]??={}
   v.x=c.x;v.y=c.y;v.z=c.z;v.cos=cos(c.a);v.sin=sin(c.a)
   v.front=c.front;v.width=c.bus?1.24:.942;v.speed=c.v??0
   n++
  }
  carPool.length=n
 }
 function nearCar(x,y,z,r){
  for(const c of carPool){
   const dx=x-c.x,dz=z-c.z
   if(abs(dx)>17||abs(dz)>17||y>c.y+3.3||y+1.76<c.y)continue
   const along=dx*c.cos-dz*c.sin
   if(abs(dx*c.sin+dz*c.cos)>c.width+r)continue
   if(along> -c.front-r&&along<c.front+r+min(9,c.speed*1.14))return true
  }
  return false
 }
 function clearOf(x,y,z,r=.33,ignore=null){
  for(const b of agents){
   if(ignore===b)continue
   const q=b.pos
   if(y>q.y+1.81||y+1.74<q.y||sq(x-q.x,z-q.z)>(r+b.r)**2)continue
   if(player&&!ignore&&abs(y-player.y)<.39&&sq(x-player.x,z-player.z)<.48**2)aimTrail(x-player.x,z-player.z,true)
   return false
  }
  return true
 }
 // Crowd placement runs before the riders are drawn. The previous
 // visibility and pose can describe the opposite side of campus after a
 // camera jump. Reserve the live lane position, including the front wheel.
 // Some public paths pass underneath a building. Keep their shelter
 // for weather and lighting, while sharing a real, walkable lane with
 // bicycles. Indoor rooms, queue positions and stairways stay separate.
 const coveredWays=new Set(env.lines.filter(({road})=>road.covered&&road.under&&road.id).map(({road})=>road.id))
 const bikes=[]
 function reserveBikes(mode){
  bikes.length=0
  if(mode>=2)return
  for(const b of kit.rides?.riders||[]){
   if(b.stop||!b.line?.at||!Number.isFinite(b.distance))continue
   const p=b.line.at(b.distance)
   if(sq(p.x-eye.x,p.z-eye.z)>(range+5)**2)continue
   const h=floorAt(p.x,p.z,0)
   if(!Number.isFinite(h))continue
   const lead=.72+min(.42,(b.pace||0)*.095)
   bikes.push({x:p.x,y:h,z:p.z,u:p.u,v:p.v,lead,pace:b.pace,course:b.line})
  }
 }
 function nearBike(k,x,z){
  const dx=x-k.x,dz=z-k.z,d=clamp(dx*k.u+dz*k.v,-.57,k.lead)
  return sq(dx-d*k.u,dz-d*k.v)
 }
 const others=(x,y,z,r,me,allowEscape,pool=agents)=>{
  const blocked=(p,gap)=>{
   if(!p||abs(y-p.y)>1.78)return false
   const distance=sq(x-p.x,z-p.z)
   if(distance>gap*gap)return false
   return !me||!allowEscape||distance<sq(me.pos.x-p.x,me.pos.z-p.z)+.00001
  }
  if(blocked(player,r+.483))return true
  if(player&&kit.playerCycle)for(const q of kit.playerCycle.probes){
   if(blocked(q,r+q.r+.145))return true
  }
  // The street walker already reserves space for a student's next step.
  // Reserve the converse step as well: at a turn, an extended arm or
  // stride reaches past the two foot circles, even with the walker still.
  // The same escape rule lets people already inside this margin separate.
  const passGap=max(r+.38,times.wet?1.285:.902)
  for(const o of kit.walkers?.pool||[])if(o.root.visible&&blocked(o.root.position,passGap))return true
  for(const k of bikes){
   if(abs(y-k.y)>1.78||abs(x-k.x)>3.5||abs(z-k.z)>3.5)continue
   // A pedestrian already near a wheel must still be able to step
   // away. Use the same swept segment for the old and the new foot.
   const d=nearBike(k,x,z)
   if(d<(r+.733)**2&&(!me||!allowEscape||d<nearBike(k,me.pos.x,me.pos.z)+.000001))return true
  }
  for(const b of kit.rides?.riders||[])if(b.at&&b.person.root.visible&&blocked(b.person.root.position,r+1.04))return true
  for(const b of pool)if(b!==me&&blocked(b.pos,r+b.r+.064+(times.wet&&!b.inside&&!me?.inside&&b.session>.22?.478:0)))return true
  return nearCar(x,y,z,r+.31)
 }

 function retire(index){
  const b=agents[index]
  if(b.student)b.student.root.visible=false
  supply[b.style]--
  agents.splice(index,1)
  profile.retired++
 }
 function pickStyle(x,z,role,action){
  const running=role==='jog'||role==='run'||action==='stretch'
  const fitting=role==='school'
  let score=-1e4,pick=-1
  for(const i of styles){
   if(!available(i)||supply[i]>0)continue
   const [model,,extras]=outfits[i]
   if(running&&(model===1||extras.includes('tote')||extras.includes('pack')))continue
   if(action==='parcel'&&extras.includes('tote'))continue
   if(action==='call'&&extras.includes('phones'))continue
   let value=rnd()-(i>=32?.961:0)
   if(fitting&&extras.includes('pack'))value+=.834
   if(running&&[2,4,7].includes(model))value+=.91
   if(model<=1)value+=.121
   for(const a of agents){
    const d=sq(x-a.pos.x,z-a.pos.z)
    if(d>31*31)continue
    if(outfits[a.style][0]===model)value-=d<8*8?5:.514
   }
   if(value>score){pick=i;score=value}
  }
  return pick
 }
 function roleAt(n,roll){
  if(n.tag==='seat')return ['rest',n.area==='library'||roll<.48?'book':roll<.77?'phone':'drink']
  if(n.tag==='track')return roll<.35?['run','']:roll<.78?['jog','']:roll<.87?['walk','']:['warmup',roll<.945?'stretch':'drink']
  if(n.tag==='queue')return ['queue','']
  if(n.tag==='stair')return ['stairs','']
  if(n.tag==='door')return [n.area==='academic'?'school':'enter',n.area==='library'?'book':'']
  if(n.area==='library')return roll<.31?['read','book']:['walk',roll<.86?'book':'phone']
  if(n.area==='dorm'&&roll<.49)return ['delivery','parcel']
  if(n.area==='sports'&&roll<.24)return ['warmup',roll>.12?'drink':'stretch']
  if(n.area==='academic'&&roll<.51)return ['school',roll<.12?'phone':'']
  if(roll<.18)return ['wait',roll<.081?'call':'phone']
  if(roll<.4)return ['chat','talk']
  return ['walk',roll<.54?'phone':roll<.64?'call':roll<.716?'book':'']
 }
 function speedFor(role,action){
  if(role==='stairs')return .957+.169*rnd()
  if(role==='run')return 3.9+.884*rnd()
  if(role==='jog')return 2.28+.717*rnd()
  if(role==='school')return 1.43+.27*rnd()
  if(action==='tray')return .877+.188*rnd()
  return (action==='phone'||action==='book'?1.045:1.192)+rnd()*.324
 }
 // Avoid forming stationary groups across a tall step or parapet.
 // Moving students keep the route and fit each shoe to the tread.
 function roomToStand(x,y,z){
  for(let i=0;i<8;i++){
   const a=i*PI*.25,u=x+.282*cos(a),v=z+.282*sin(a)
   if(abs(floorAt(u,v,y)-y)>.112)return false
  }
  return true
 }
 function spawn(n){
  const {route,tag,bench}=n
  const group=newGroup(),rain=times.wet
  if(bench&&(!seats.open(bench)||agents.some(a=>a.chair===bench)))return 0
  const roll=rnd()
  let [role,action]=roleAt(n,roll)
  const queue=role==='queue',enter=tag==='door'
  const chat=role==='chat',sit=role==='rest',track=tag==='track'
  const stay=sit||['chat','wait','warmup','read'].includes(role)
  const count=role==='stairs'?1:queue?3:chat?2+ +(rnd()<.4):enter?2:stay||track?1:roll>.72?(roll>.922?3:2):1
  const members=min(target-agents.length,count)
  const sign=track||queue||enter&&(rain||rnd()<.751)?1:rnd()<.5?1:-1
  const step=rain?1.517:.963
  const broad=route?.broad
  const lane=route?.side??0
  const centred=enter||queue||track||chat
  let offset=centred?0:broad?sign*lane*(.57+.31*rnd()):sign*lane*(.153+.43*rnd())
  const aligned=!sit&&!queue&&!chat&&!track&&lane*1.37>(members-1)*step
  const along=aligned?.364:queue?1.188:enter?1.56:1.31
  const speed=speedFor(role,action)
  const waitFor=chat?11+16*rnd():stay?7+12*rnd():0
  const d0=track?n.d+(rnd()-.5)*8:n.d
  let total=0,leader=null
  for(let i=0;i<members;i++){
   const delta=aligned?(i-(members-1)*.5)*step:0
   const r=chat?(i===0?-.74:i===1?.74:0):clamp(offset+delta,-lane,lane)
   const d=chat?n.d+(i===2?1.128:0):d0-i*along*sign
   if(!sit&&(d<0||d>route.span))continue
   const p=sit?{x:bench.x-.047*sin(bench.a),z:bench.z-.047*cos(bench.a)}:route.at(d,r)
   const {x,z}=p
   const baseY=tag==='stair'?route.y+(route.endY-route.y)*(d/route.span):route?.y??0
   let y=floorAt(x,z,baseY)
   if(sit){
    y=0
    const aheadX=x-.72*sin(bench.a),aheadZ=z-.72*cos(bench.a)
    if(!valid(aheadX,y,aheadZ,.321)||abs(floorAt(aheadX,aheadZ,y)-y)>.091||others(aheadX,y,aheadZ,.48,null,false))continue
   }else if(!valid(x,y,z,.345)||doorway(x,y,z)||abs(y-baseY)>(queue||track?.17:enter?1:2.05))continue
   if(!sit&&(stay&&(!roomToStand(x,y,z)||laneAt(x,y,z,true))||player&&sq(x-player.x,z-player.z)<5.86**2&&laneAt(x,y,z)))continue
   if(enter&&d>9&&!inside(x,z)&&!valid(x,y,z,.454))continue
   if(sq(eye.x-x,eye.z-z)<3.38**2||others(x,y,z,total?.317:.81,null,false))continue
   if(rain&&tag==='track')continue
   if(!total&&agents.some(b=>sq(x-b.pos.x,z-b.pos.z)<(queue?2.38:3.09)**2&&abs(y-b.pos.y)<2.1))continue
   const style=pickStyle(x,z,role,action)
   if(style<0)continue
   const yaw=sit?bench.a:chat?yawOf(-r*p.v+(i===2?p.u:0),r*p.u+(i===2?p.v:0))+PI:yawOf(p.u*sign,p.v*sign)
   const base=style*.73+rnd()*4.553
   const b={uid:++uid,style,pos:new Vector3(x,y,z),group,tag,role,action:chat&&i===1?'wave':queue&&i===0?'tray':i>0&&!chat&&action==='parcel'?'':action,
    route,sign,d,r:.292,offset:r,shift:0,yaw,face:yaw,busy:0,wait:waitFor,stopped:stay||queue,chair:bench,leader,
    session:rnd(),phase:base*1.53,age:0,base,speed,actual:stay||queue?0:speed,blend:stay||queue?0:1,
    inside:!!route?.indoor||inside(x,z),lastChoice:time,exposure:0,failures:0,stall:0,blocked:0,walking:0,turn:0,
    refresh:0,student:null,queued:queue?(i+1)*5.18:0,retire:false,lastSafe:{x,y,z}}
   if(queue)b.order=i
   if(sit){
    b.standing=b.session<.39?1:0
    b.sitAt=b.standing?.42+.61*rnd():-3
    b.riseAt=19+29*rnd()
    b.seatStart=b.pos.clone()
    b.seatEnd=b.pos.clone().add(new Vector3(-.72*sin(bench.a),0,-.72*cos(bench.a)))
    b.pos.lerp(b.seatEnd,b.standing)
   }
   if(leader&&aligned)b.relative=d-leader.d
   if(!leader)leader=b
   agents.push(b)
   supply[style]++;total++;profile.spawns++
  }
  if(leader&&total===1&&chat){leader.role='wait';leader.action='call'}
  if(total>1)profile.joined+=total
  return total
 }

 function freeStep(a,dx,dz,pool=agents){
  const p=a.pos,x=p.x+dx,z=p.z+dz
  const y=floorAt(x,z,p.y)
  if(abs(y-p.y)>.266||!valid(x,y,z,a.r)||doorway(x,y,z,true))return false
  if(others(x,y,z,a.r,a,true,pool))return false
  p.set(x,y,z)
  profile.steps++
  return true
 }
 function walkable(p,u,v,span){
  let y=p.y
  const n=Math.ceil(span/.194)
  for(let i=1;i<=n;i++){
   const x=p.x+u*span*i/n,z=p.z+v*span*i/n
   const h=floorAt(x,z,y)
   if(abs(h-y)>.218||!valid(x,h,z,.323)||doorway(x,h,z)||nearCar(x,h,z,.49))return false
   y=h
  }
  return true
 }
 function join(a,b){
  a.route=b;a.d=0;a.offset=0;a.sign=1;a.shift=0;a.leader=null
  a.blocked=a.stall=a.failures=a.wait=a.actual=0
  a.stopped=false
  a.lastSafe={x:a.pos.x,y:a.pos.y,z:a.pos.z}
  profile.rejoined++
 }
 function reroute(a){
  const p=a.pos,route=a.route
  if(!route.loop&&!route.indoor&&route.kind!=='stair'&&route.kind!=='door'){
   const link=paths.connection(p,route,rnd,walkable)
   if(link){join(a,link);a.tag='road';return true}
  }
  // Let a nearby student visibly pause and yield before trying again.
  // A distant, fully blocked path may be recycled by the population pool.
  if(a.student?.root.visible&&a.pos.distanceToSquared(eye)<24*24){
   a.stopped=true;a.actual=0;a.wait=1.21+rnd()*.94
   a.stall=a.blocked=a.failures=0
   a.lastSafe={x:p.x,y:p.y,z:p.z}
   profile.yielded++
   return true
  }
  return false
 }
 function reverse(a){
  a.sign=-a.sign
  a.turn=1
  a.blocked=0
  a.stall=0
  a.shift=0
  a.leader=null
  a.wait=.343+.419*rnd()
  a.stopped=true
  a.actual=0
  a.failures++
  a.lastSafe={x:a.pos.x,y:a.pos.y,z:a.pos.z}
  profile.turns++
 }
 function endRoute(a){
  if(a.route.loop){a.d=(a.d+a.route.span)%a.route.span;return}
  if(a.role==='queue'){
   a.d=a.route.span
   a.stopped=true
   a.action='tray'
   a.actual=0
   a.queued=2.6+1.32*a.session
   return
  }
  if(a.role==='collect'){
   // After picking up a tray, turn into the clear aisle beside the
   // counter. Furniture and a passing diner can still stop each step.
   if(a.route.kind!=='aisle'){
    const aisle=paths.aisle(a.pos,a.route,a.session<.5?-1:1,walkable)
    if(aisle){join(a,aisle);return}
   }
   a.stopped=true;a.wait=3.64;a.role='meal';a.actual=0
   return
  }
  const e=a.route.into||paths.next(a.route,a.sign,rnd)
  if(!e){
   if(a.route.kind!=='door'&&a.route.kind!=='stair'){
    const link=paths.connection(a.pos,a.route,rnd,walkable)
    if(link){join(a,link);return}
   }
   reverse(a);return
  }
  const old=a.route
  a.sign=e.sign;a.d=e.d;a.route=e.route
  a.offset=clamp(a.offset,-a.route.side,a.route.side);a.shift=0
  a.leader=null
  if(old.kind==='door'&&a.inside)a.wait=1.51+2.4*rnd()
  a.failures=0
  profile.passed++
 }
 function serviceStep(a,dt){
  a.queued-=dt
  if(a.queued>0)return
  if(a.d>a.route.span-.02){
   a.role='collect'
   a.sign=-1;a.action='tray';a.offset=a.session>.5?1.34:-1.34
   a.speed=.877+.119*rnd();a.leader=null
  }
  a.stopped=false
 }
 function escape(a,dt){
  a.blocked+=dt;a.stall+=dt
  if(a.blocked>.51){
   // A single random retreat per obstruction. If there remains no exit,
   // withdraw the route until the next arrival, never spin indefinitely.
   if(a.route.loop&&a.blocked<1.54)return
   if(a.failures>=2||a.stall>2.61||a.route.loop){
    if(reroute(a))return
    a.retire=true
    profile.stalled++
   }else reverse(a)
  }
 }
 function leaveBrokenSeat(a){
  const start=a.seatStart,end=a.seatEnd
  for(const side of [0,.32,-.32,.59,-.59]){
   const x=end.x+cos(a.yaw)*side,z=end.z-sin(a.yaw)*side
   const y=floorAt(x,z,start.y)
   if(abs(y-start.y)>.16||!valid(x,y,z,.314)||doorway(x,y,z)||others(x,y,z,.327,a,false))continue
   // Never stand up through a panel, pillar or barrier in front of a seat.
   const from=new Vector3(start.x,start.y+1.02,start.z),to=new Vector3(x,y+1.02,z)
   if(world.cast?.(from,to,.146,'solid'))continue
   const path=paths.connection({x,y,z},null,rnd,walkable)
   if(!path)continue
   a.pos.set(x,y,z)
   a.chair=null;a.tag='road';a.role='walk';a.action=''
   a.ready=false;a.out=null;a.standing=1
   join(a,path)
   a.wait=.31
   profile.rises++
   return true
  }
  return false
 }
 function resting(a,dt){
  const p=a.pos
  a.stopped=true
  if(a.age>=a.riseAt&&!a.out){
   const q=a.seatEnd
   if(!valid(q.x,q.y,q.z,.305)||others(q.x,q.y,q.z,.345,a,false)){
    a.riseAt=a.age+2.1;return
   }
   a.out=paths.connection(q,null,rnd,walkable)
   if(!a.out){a.riseAt=a.age+7;return}
  }
  const u=a.out?clamp((a.age-a.riseAt)/1.53):1-clamp((a.age-a.sitAt)/1.47)
  a.standing=u*u*(3-2*u)
  p.copy(a.seatStart).lerp(a.seatEnd,a.standing)
  if(a.out&&u===1){
   a.role='walk';a.tag='road';a.chair=null
   a.action=a.action==='book'?'book':''
   join(a,a.out)
   a.out=null
   profile.rises++
  }
 }
 // Yield before the normal pause/queue/turn logic. Hold one shoulder
 // until the walker has passed. A glass bank is narrow within its own
 // plane, so first step back out of the track of the two sliding leaves.
 // All moves, including a retreat, use the regular floor, door, obstacle
 // and other-body checks. There is no collision mask exception for a yield.
 function priorityStep(a,dt){
  if(!player||!activeLanes.length)return false
  const p=a.pos
  if(abs(player.y-p.y)>2.66||sq(p.x-player.x,p.z-player.z)>(paceUntil>time?5.37:2.77)**2)return false
  const g=laneAt(p.x,p.y,p.z,false,a.reserve)
  if(!g)return false
  const {u,v}=g
  const x=p.x-g.x,z=p.z-g.z
  const d=x*u+z*v,r=z*u-x*v
  const lateral=clamp(g.across,-.29,.29)
  const away=d>=g.along?1:-1
  if(a.reserve!==g){
   a.reserve=g
   a.side=abs(r-lateral)>.096?(r>lateral?1:-1):a.uid%2?1:-1
   a.attempt=0
   profile.priority++
  }
  a.stall=a.blocked=0
  const gap=(r-lateral)*a.side
  const retreat=g.door&&abs(d-9)<.63&&gap<.93
  if(!retreat&&gap>=(g.door?1.17:g.foot&&a.makeRoom>time?1.24:1.04)){
   a.actual=0
   return true
  }
  const span=min(.103,1.73*dt)
  const move=(f,s)=>{
   const dx=span*(f*u-s*v),dz=span*(f*v+s*u)
   if(!freeStep(a,dx,dz))return false
   a.walking+=hypot(dx,dz)
   a.face=yawOf(dx,dz)
   a.yaw+=clamp(diff(a.face,a.yaw),-5.76*dt,5.76*dt)
   if(!a.route.loop){
    a.d=clamp(a.d+dx*a.route.u+dz*a.route.v,0,a.route.span)
   }
   a.actual=0;a.attempt=0
   return true
  }
  if(retreat&&move(away,0))return true
  if(move(0,a.side)||move(.761*away,.648*a.side)||move(-.47*away,.882*a.side))return true
  // A rail can limit the width. Keep any usable side space already won
  // and let the player pass before trying to return to the original path.
  if(gap>.794){a.actual=0;return true}
  if(move(away,0))return true
  // If two people yield towards the same shoulder, a third may be
  // squeezed between the walker and a waiting companion. A step along
  // the sum of the two unit normals increases both distances, even
  // when a direct sidestep would run into the outer companion.
  if(g.foot&&abs(r)<.795){
   let q=null,nearest=(times.wet?1.24:.755)**2
   for(const b of agents){
    if(b===a||abs(p.y-b.pos.y)>1.78)continue
    const d2=sq(p.x-b.pos.x,p.z-b.pos.z)
    if(b.reserve===g&&d2<1.4**2)b.makeRoom=time+.5
    if(d2<nearest){q=b.pos;nearest=d2}
   }
   if(q){
    const toPlayer=hypot(x,z),toOther=Math.sqrt(nearest)
    const dx=x*toOther+(p.x-q.x)*toPlayer,dz=z*toOther+(p.z-q.z)*toPlayer
    const len=hypot(dx,dz)
    if(len>.00001&&move((dx*u+dz*v)/len,(dz*u-dx*v)/len))return true
   }
  }
  a.attempt+=dt
  if(a.attempt>.176&&gap<.794){
   a.side=-a.side
   a.attempt=0
  }
  a.actual=0
  return true
 }
 // On a shared street a paused student may stand right on the
 // bicycle line. Step to the clearer shoulder, keeping ordinary door,
 // seat, floor and neighbour checks, then resume the original activity.
 function yieldCycle(a,dt){
  if(dt<=0||!bikes.length||a.tag==='track'||a.role==='queue'||
     (a.inside&&(a.route?.indoor||!coveredWays.has(a.route?.id)))||
     a.route?.door||a.route?.kind==='bridge'||a.route?.kind==='stair'||!a.route?.at)return false
  const p=a.pos
  for(const k of bikes){
   const x=p.x-k.x,z=p.z-k.z
   if(abs(x)>3.75||abs(z)>3.75||abs(p.y-k.y)>1.55)continue
   const d=x*k.u+z*k.v,s=z*k.u-x*k.v
   // Parcels and trays extend in front of the torso. Begin clearing
   // the inside of a turn before the front wheel reaches the carrier.
   const wide=a.action==='parcel'||a.gesture==='parcel'||a.action==='tray'||a.gesture==='tray'
   // Finish the sidestep past the rider's body reservation (r + 1.04)
   // even after clearing the narrower tyre sweep.
   const passing=a.route.broad&&a.bikeUntil>time&&a.bikeCourse===k.course
   if(d<(passing||wide?-.21:.28)||d>(wide?2.95:2.27)+min(1,k.pace*.31)||abs(s)>(passing?1.46:wide?1.2:1.02))continue
   const sign=s>.04?1:s<-.04?-1:a.uid%2?1:-1
   const cur=a.route.at(a.d,a.offset)
   const step=min(.096,dt*1.59)
   const oncoming=a.route.broad&&(cur.u*k.u+cur.v*k.v)*a.sign<-.5
   for(const f of oncoming?[0,.21,-.37,.64,.87]:[.21,.64,0,.87,-.37]){
    const t=sign*Math.sqrt(1-f*f)
    const dx=step*(f*k.u-t*k.v),dz=step*(f*k.v+t*k.u)
    // On a broad street measure the available space from the actual
    // centreline. After a detour a normal walking line can be on the
    // opposite side of the rider, leaving no way out with a personal cap.
    const lateral=(p.z+dz-cur.z)*cur.u-(p.x+dx-cur.x)*cur.v
    if(a.route.broad?abs(a.offset+lateral)>a.route.side:abs(lateral)>(wide?1.93:1.67))continue
    if(!freeStep(a,dx,dz))continue
    if(a.route.broad){
     a.shift=lateral
     a.bikeCourse=k.course
     a.bikeUntil=time+1.25
    }
    a.walking+=hypot(dx,dz)
    a.face=yawOf(dx,dz)
    a.yaw+=clamp(diff(a.face,a.yaw),-dt*5.76,dt*5.76)
    if(!a.route.loop)a.d=clamp(a.d+dx*cur.u+dz*cur.v,0,a.route.span)
    a.actual=0
    a.stall=a.blocked=0
    return true
   }
  }
  return false
 }
 function step(a,dt){
  if(a.retire)return
  a.age+=dt
  const p=a.pos
  const track=a.tag==='track'
  if(a.chair){resting(a,dt);return}
  if(a.route?.door)doorway(p.x,p.y,p.z,true)
  a.yielding=priorityStep(a,dt)||yieldCycle(a,dt)
  if(a.yielding)return
  a.reserve=null
  if(a.wait>0&&a.role!=='rest'){
   if(track&&a.role==='warmup')a.wait=min(a.wait,3.6)
   a.wait=max(0,a.wait-dt)
   if(!a.wait&&a.stopped){
    if(a.role==='meal'){
     if(a.student?.root.visible&&p.distanceToSquared(eye)<17*17&&a.route.kind==='aisle'){
      a.role='collect'
      a.sign=-a.sign
      a.wait=.145;a.stopped=false;a.stall=0
     }else{a.retire=true;return}
    }
    if(a.role==='chat'||a.role==='wait'||a.role==='read'||a.role==='warmup'){
     a.role='walk';a.action=a.action==='book'?'book':'';a.sign=a.route.loop?1:a.session<.45?-1:1
    }
    a.stopped=false
   }
  }
  if(a.role==='chat'&&a.action==='wave'&&a.age>3.1+a.session)a.action='talk'
  if(a.role==='queue'&&a.stopped)serviceStep(a,dt)
  if(a.stopped||a.wait>0||a.chair){
   a.actual=max(0,a.actual-dt*4.6)
   if(a.turn){
    const b=a.route.at(a.d)
    a.face=yawOf(a.sign*b.u,a.sign*b.v)
    a.yaw+=clamp(diff(a.face,a.yaw),-4.19*dt,4.19*dt)
   }
   return
  }
  const route=a.route
  const cur=route.at(a.d,a.offset)
  const leader=a.leader
  const groupSpeed=leader?.route===route&&leader.sign===a.sign&&a.relative!=null?
    clamp((leader.d+a.relative-a.d)*a.sign*.72,-.426,.276):0
  let desired=a.speed*(1+.033*sin(a.age*1.717+a.base))+groupSpeed
  if(track){
   // A faster student eases in behind a jogger until that lane opens.
   // Do not turn against the flow of a running lap.
   for(const b of agents)if(b!==a&&b.route===route){
    const ahead=(b.d-a.d+route.span)%route.span
    if(ahead>0&&ahead<6)desired=min(desired,max(0,b.actual+(ahead-1.84)*1.31))
   }
  }
  const u=cur.u*a.sign,v=cur.v*a.sign
  let bias=0,limit=1
  function predict(q,r){
   if(!q||abs(q.y-p.y)>1.79)return
   const x=q.x-p.x,z=q.z-p.z
   const front=x*u+z*v,side=z*u-x*v
   if(front<.02||front>3.37||abs(side)>r)return
   if(front<1.63)limit=min(limit,clamp((front-.317)/1.07,.08,1))
   if(track||route.door||route.kind==='stair'||a.role==='queue')return
   const gap=(r-abs(side))*(1.326-.143*front)
   const yieldLeft=(side>.039||abs(side)<.04)
   const s=(yieldLeft?-1:1)*a.sign
   const lane=max(.55,min(route.side,3.43))
   let move=clamp(s*gap,-lane-a.offset,lane-a.offset)
   if(abs(move)<.41)move=clamp(-s*(gap+.39),-lane-a.offset,lane-a.offset)
   if(abs(move)>abs(bias))bias=move
  }
  if(player){
   const ridden=kit.playerCycle
   if(!ridden||track||route.door||route.kind==='stair'||a.role==='queue')predict(player,1.172)
   else if(abs(player.y-p.y)<1.79){
    const ahead=(player.x-p.x)*u+(player.z-p.z)*v
    if(ahead> -1.25&&ahead<4.4){
     // Project the four wheel, frame and rider circles onto this street.
     // Choose one side around the whole bike, not between its wheels.
     let lo=Infinity,hi=-Infinity
     for(const q of ridden.probes){
      const cross=(q.z-cur.z)*cur.u-(q.x-cur.x)*cur.v
      const room=a.r+q.r+(times.wet?.58:.27)
      lo=min(lo,cross-room);hi=max(hi,cross+room)
     }
     if(lo<0&&hi>0){
      const lane=max(.55,route.side)
      const left=a.offset+lo>=-lane,right=a.offset+hi<=lane
      if(left||right)bias=left&&(!right||-lo<hi)?lo:hi
      const current=(p.z-cur.z)*cur.u-(p.x-cur.x)*cur.v
      if(ahead>0&&ahead<1.96&&current>lo+.17&&current<hi-.17)
       limit=min(limit,clamp((ahead-.65)/.86,.36,1))
     }
    }
   }
  }
  // The prediction rectangle extends 3.37 m ahead and 1.38 m to
  // either side, giving a 3.642 m radius even for open umbrellas.
  // The same local list also covers every candidate footstep below
  // (at most .184 m) including close members of our own group.
  const overlap=times.wet?1.38:.968
  let count=0
  for(const b of agents){
   if(b===a||abs(b.pos.x-p.x)>3.72||abs(b.pos.z-p.z)>3.72)continue
   neighbours[count++]=b
   if(b.group!==a.group)predict(b.pos,overlap)
  }
  neighbours.length=count
  for(const b of kit.walkers?.pool||[])if(b.root.visible)predict(b.root.position,1.079)
  // Hold the chosen side briefly instead of steering straight back
  // across that bicycle. Other neighbours can still change our target.
  // Every actual step continues through freeStep, including bike checks.
  const passing=route.broad&&a.bikeUntil>time
  for(const b of kit.rides?.riders||[]){
   if(passing&&a.bikeCourse===b.line)continue
   if(b.at&&b.person.root.visible)predict(b.person.root.position,1.561)
  }
  if(passing&&!bias)bias=a.shift
  a.shift+=clamp(bias-a.shift,-1.316*dt,1.316*dt)
  const goal=route.at(a.d+a.sign*.857,a.offset+a.shift)
  let dx=goal.x-p.x,dz=goal.z-p.z
  const len=hypot(dx,dz)||1
  dx/=len;dz/=len
  a.face=yawOf(dx,dz)
  let angle=diff(a.face,a.yaw)
  a.yaw+=clamp(angle,-3.88*dt,3.88*dt)
  const rolling=clamp((1.62-abs(angle))*1.146,0,1)
  const pace=desired*limit*rolling
  a.actual+=clamp(pace-a.actual,-8.63*dt,3.79*dt)
  if(abs(angle)<.21)a.turn=0
  const amount=min(roadStep,a.actual*dt)
  if(rolling<.06||amount<.0001)return
  const x=p.x,z=p.z
  if(!freeStep(a,amount*dx,amount*dz,neighbours)){
   profile.denied++
   let success=false
   // Small lateral steps on the same walkable path, never around a
   // closed glass door or off the side of a running track or bridge.
   if(!track&&!route.door&&route.kind!=='bridge'&&a.role!=='queue'){
    for(const sign of [1,-1]){
     const sx=(dx*.43-dz*.903*sign)*amount,sz=(dz*.43+dx*.903*sign)*amount
     if(abs((x+sx-cur.x)*v-(z+sz-cur.z)*u)>1.57)continue
     if(freeStep(a,sx,sz,neighbours)){
      profile.detours++
      a.shift=clamp(a.shift+a.sign*sign*.21,-1.23,1.23)
      success=true
      break
     }
    }
   }
   if(!success){
    a.actual=max(0,a.actual-5.1*dt)
    escape(a,dt)
    return
   }
  }
  const travel=hypot(p.x-x,p.z-z)
  const advance=(p.x-x)*cur.u+(p.z-z)*cur.v
  a.d+=advance
  a.walking+=travel
  a.blocked=max(0,a.blocked-dt*.53)
  if(sq(p.x-a.lastSafe.x,p.z-a.lastSafe.z)>3.11**2){
   a.lastSafe={x:p.x,y:p.y,z:p.z}
   a.failures=0;a.stall=0
  }else a.stall+=dt
  if(a.stall>9.3){
   if(!reroute(a)){a.retire=true;profile.stalled++}
   return
  }
  if(route.door&&a.sign===1&&a.d>=8.4&&a.d<9.7)a.inside=a.d>9
  if(track&&a.role==='run')a.speed=3.912+.557*a.session+.156*sin(.613*a.age)
  if(a.sign>0?a.d>route.span:a.d<0)endRoute(a)
 }
 function invalidate(){
  seats.refresh(true)
  previous=-1;lastRefresh=-10
  reserve=0
 }
 function update(dt,camera,quality,clock,mode,body){
  time+=dt;eye=camera.position;player=body
  camera.getWorldDirection(dir)
  times=classTimes(clock,mode)
  
  floor=floorAt(eye.x,eye.z,eye.y)
  const height=eye.y-floor
  indoor=inside(eye.x,eye.z)&&height<3.84&&floor<9.5
  const far=height>39||height< -2
  const maxRange=distance||[47,67,81,95][quality]
  range=indoor?min(38,maxRange):maxRange
  const total=density||[17,31,46,54][quality]
  target=far?0:round(total*times.ratio*(height>19?.21:height>9?.53:indoor?.422:1))
  if(indoor)target=min(16,target)
  // A multi-storey window or hall can overlook busy roads. Keep the
  // outdoor range and student count, even when deep inside a stair tower.
  const floorPlan=!far&&!indoor&&height>=3.84&&world.inside?.zoneAt?.(eye.x,eye.y,eye.z)
  const elevated=floorPlan?.l?.n>1&&!floorPlan.l.native&&!floorPlan.l.plant
  if(elevated)indoor=true
  const revision=world.revision??0
  const changed=revision!==previous
  seats.refresh()
  profile.unavailableSeats=seats.count
  if(changed){previous=revision;profile.revision=revision}
  refreshCars()
  reserveBikes(mode)
  reserveLanes()
  activeDoors.clear()
  const jump=last.distanceToSquared(eye)>range*range*.92
  if(oldMode!==mode||oldCount!==target||changed||jump||last.distanceToSquared(eye)>8.51**2||time-lastRefresh>3.81){
   lastRefresh=time;last.copy(eye)
   stages=target?paths.candidates(eye,dir,range,times,rnd):[]
   cursor=0;reserve=0
   oldMode=mode;oldCount=target
   for(let i=agents.length-1;i>=0;i--){
    const a=agents[i],p=a.pos
    a.inside=!!a.route?.indoor||inside(p.x,p.z)
    const away=sq(eye.x-p.x,eye.z-p.z)>range*range
    if(a.chair&&!seats.open(a.chair)&&!leaveBrokenSeat(a)){retire(i);continue}
    // A stationary student may wait for several seconds without a
    // walking update. Recheck support *and* replant on a shallow dry
    // step immediately, both when a deck is cut and when it returns.
    let blocked=false
    if(changed&&!a.chair){
     const h=floorAt(p.x,p.z,p.y)
     blocked=abs(h-p.y)>.27||!valid(p.x,h,p.z,a.r)
     if(!blocked&&h!==p.y){p.y=h;a.ready=false}
    }
    if(far||away||blocked||times.wet&&(a.chair||a.tag==='track')||times.night&&a.tag==='queue')retire(i)
   }
   if(agents.length>target){
    agents.sort((a,b)=>a.pos.distanceToSquared(eye)-b.pos.distanceToSquared(eye))
    while(agents.length>target)retire(agents.length-1)
   }
  }
  const count=agents.length
  // Keep a bounded activation budget, even if a camera jumps across town.
  let trials=0
  while(agents.length<target&&cursor<stages.length&&trials++<54&&agents.length-count<12){
   const {n}=stages[cursor++]
   spawn(n)
  }
  // Remaining road space may take a second cohort at a different phase
  // and lateral position without duplicating fixed benches or lunch lines.
  if(cursor>=stages.length&&agents.length<target&&reserve<2){
   stages=stages.filter(e=>e.n.tag==='road'||e.n.tag==='track')
   cursor=0;reserve++
  }
  near=0
  for(let i=agents.length-1;i>=0;i--){
   const a=agents[i]
   a.frame=0
   if(a.retire){retire(i);continue}
   const d2=a.pos.distanceToSquared(eye)
   if(d2<16*16)near++
   const n=max(1,Math.ceil(dt*(a.speed>2?32:17)))
   const prior=a.walking
   for(let k=0;k<n;k++)step(a,dt/n)
   a.frame=a.walking-prior
   // At walking speed the full step fits. In a queue or a tight turn
   // a short shuffle must not send either shoe a full stride forward.
   const stride=dt>0?min(1,a.frame/(1.112*dt)):a.blend
   a.blend+=clamp(stride-a.blend,-dt*5.67,dt*5.24)
   if(a.route?.door||paths.doors.length)doorway(a.pos.x,a.pos.y,a.pos.z,true)
   if(a.chair)continue
   if(a.pos.distanceToSquared(eye)>(range+2.4)**2)a.retire=true
   // An action can release its lane while a gate or chunk appears under it.
   if(world.obstructsNPC?.(a.pos.x,a.pos.y,a.pos.z,a.r,1.78))a.retire=true
  }
  neighbours.length=0
 }
 return {agents,paths,profile,clearOf,update,invalidate,
  setDensity(value){density=clamp(round(Number(value)||0),0,60);lastRefresh=-10},
  setDistance(value){distance=+value?clamp(+value,24,158):0;lastRefresh=-10},
  get times(){return times},get target(){return target},get range(){return range},
  get near(){return near},get time(){return time},get indoor(){return indoor},
  get doors(){return activeDoors.size},get ground(){return floorAt}}
}
