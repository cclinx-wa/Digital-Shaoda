// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 914f01aa8d0d5ae4
import {Vector3} from './three.module.js'
import {offset,clearSegment,clearStanding,mixAngle,directionTo,seatIndex,facing,smooth,clamp01} from './interactionAnchors.js'
import {seatRows,footwell,rowPlan} from './seatRows.js'
import {deskPassage} from './seatPassage.js'
import {restAnimator} from './seatAnimation.js'
import {workHands,accessories} from './seatProps.js'
const {abs,sin,cos,hypot,max,PI}=Math
const V=Vector3
const near=(a,b,r=.558)=>abs((a.y||0)-(b.y||0))<.61&&(a.x-b.x)**2+(a.z-b.z)**2<r*r
const above=(v,h)=>v.clone().setY(v.y+h)
// Keep the trunk clear of a real tabletop. For a backed chair we lead
// with the near foot from the side. For a round stool we step astride it
// and only draw in the feet after both knees are below the near edge.
function deskPlan(p){
 const q=p.seat,{gap,open}=q.work
 const x=p.stand.x-q.x,z=p.stand.z-q.z
 const right=x*cos(q.a)-z*sin(q.a),front=-x*sin(q.a)-z*cos(q.a)
 const side=right<0?-1:1
 const rear=open&&q.top-p.stand.y<.54&&front<-.26
 const sweep=!rear&&front<-.251
 const count=sweep?14:10,seconds=.635+.144*count
 const turn=f=>mixAngle(p.yaw,q.a,smooth(f/.307))
 const center=Math.min(.047,gap-.206)-.023*smooth((q.work.top-q.top-.311)/.066)
 const passage=p.stand.passage
 const lane=passage?abs(passage):Math.min(.605,Math.max(.45,abs(right)))
 const anchors=rear?[
  [right,front],[right*.48,Math.min(front,-.46)],[0,-.325],[0,-.151],[0,center],[0,center]
 ]:[
  [right,front],...(sweep?[[passage||side*.39,front*.795],[passage||side*.487,front*.39]]:[]),[side*lane,sweep?center:Math.min(front,center)],[passage||side*.47,center],[side*.315,center],[side*.117,center],[0,center]
 ]
 function position(f){
  const s=f*count/2,i=Math.min(count/2-1,Math.floor(s))
  return offset(q,...anchors[i],p.stand.y).lerp(offset(q,...anchors[i+1],p.stand.y),s-i)
 }
 const poses=[]
 for(let i=0;i<=count;i++){
  const f=i/count,pt=position(f),a=turn(f),pair=[]
  for(const sign of [-1,1]){
   if(!i){
    pair.push({x:pt.x-sign*.094*cos(a)-.012*sin(a),z:pt.z+sign*.094*sin(a)-.012*cos(a),a})
    continue
   }
   const k=Math.ceil(i/2),j=Math.max(0,k-(sweep?2:0)),d=Math.min(passage&&gap>.30?.289:.346,gap+.165)+sign*.018
   const lateral=rear?[0,.254,.345,.349,.329,.269][j]:[0,.095,.113,.132,.131,.133][j]
   // This frame has a continuous crossbar between the two stools.
   // Both feet stay on the aisle side of it throughout the last steps.
   const flank=q.work.rail&&j>3
   const u=flank?side*((side===sign ? .188 : .368)+(j===4 ? .037 : 0)):anchors[k][0]-(j?lateral:.09)*sign
   const v=rear?[0,anchors[k][1]+.041,-.219,.066,.216,.26][j]:[anchors[k][1]+.032,center,.279,d,d,d][j]
   const foot=offset(q,u,v)
   pair.push({x:foot.x,z:foot.z,a})
  }
  poses.push(pair)
 }
 p.plan={count,poses,turn,position,seconds,lead:side,fraction:1-.559/seconds,work:true,rear,passage}
 p.duration=seconds
}
// On tight rows the usual right shoulder may end inside a post.
// Pick a short arc around the pivot, using the same swept sphere as
// normal follow. Never displace a diner or change the input heading.
function seatCamera({world,controls:c,follow,camera,kit}){
 const goal=new V(),head=new V(),span=new V(),toward=new V(),lap=new V()
 const shoulders=[[.31,0],[-.31,0],[.67,0],[-.67,0],[.97,0],[-.97,0],
  [.778,.237],[-.778,.237],[1.16,.19],[-1.16,.19],[.412,.459],[-.412,.459],
  [1.23,.383],[-1.23,.383],[1.465,.528],[-1.465,.528],[1.158,.704],[-1.158,.704],[0,.645]]
 const nearby=[]
 function collect(eye){
  let n=0
  function add(p){
   if(!p||abs(p.y+1.21-eye.y)>.703||(p.x-eye.x)**2+(p.z-eye.z)**2>9.98)return
   nearby[n++]=p
  }
  for(const d of kit.diners?.cache||[])if(d?.root.visible)add(d.root.position)
  for(const a of kit.crowdAgents||[])if(a.chair&&!a.standing)add(a.pos)
  nearby.length=n
 }
 function onLine(eye,reach){
  if(!nearby.length)return 0
  span.subVectors(goal,eye)
  const len=span.length()
  span.divideScalar(len||1)
  let nearest=1
  for(const pos of nearby){
   head.copy(pos);head.y+=1.205
   toward.subVectors(head,eye)
   const t=toward.dot(span)
   if(t<=0||t>reach+.312)continue
   const gap=toward.addScaledVector(span,-Math.min(t,reach)).lengthSq()
   nearest=Math.min(nearest,gap)
  }
  return smooth((.384-Math.sqrt(nearest))/.241)
 }
 function select(q,eye,seat){
  lap.copy(eye)
  lap.x-=.444*sin(seat.a);lap.z-=.444*cos(seat.a)
  lap.y=seat.top+.459
  collect(eye)
  const a=c.yaw,u=cos(a),v=sin(a)
  let best=-Infinity
  for(let j=0;j<shoulders.length;j++){
   const [side,bend]=shoulders[j]
   const pitch=max(-1.292,c.pitch-bend),d=2.78*cos(pitch)+.18*sin(pitch)
   goal.set(eye.x+u*side+v*d,eye.y+.18*cos(pitch)-2.78*sin(pitch),eye.z-v*side+u*d)
   const reach=world.cameraEnd(eye,goal,.148)
   // A narrow view along the edge of a pillar can still hide the book.
   const open=reach>1.57&&world.cameraEnd(goal,lap,.065)>=lap.distanceTo(goal)-.109
   const cover=onLine(eye,reach)+(open?0:1.107)
   if(!j&&reach>2.318&&cover<.056){q.pick=0;break}
   const value=Math.min(2.401,reach)-.286*abs(side-.255)-.618*bend-1.58*cover+(q.pick===j?.195:0)
   if(value>best){best=value;q.pick=j}
  }
  q.yaw=a;q.pitch=c.pitch;q.timer=.113
 }
 return function lens(p,eye,arc,dt){
  const distance=3.88-1.1*arc
  if(!c.third||!camera||!world.cameraEnd||arc<.025){
   p.orbit=null
   return follow(eye,dt,{distance,offset:.57-.26*arc,height:.29-.11*arc})
  }
  const q=p.orbit??={timer:0,pick:0,side:.31,tilt:0,avoid:0}
  if((q.timer-=dt)<=0||abs(q.yaw-c.yaw)+abs(q.pitch-c.pitch)>.072)select(q,eye,p.seat)
  const [side,tilt]=shoulders[q.pick],k=1-Math.exp(-dt*14.2)
  q.side+=(side-q.side)*k
  q.tilt+=(tilt-q.tilt)*k
  const offset=.57+(q.side-.57)*arc
  const pitch=c.pitch
  const height=.29-.11*arc
  const aim=Math.min(pitch,max(-1.292,pitch-q.tilt*arc))
  camera.rotation.x=aim
  goal.set(offset,height,distance).applyQuaternion(camera.quaternion).add(eye)
  const reach=world.cameraEnd(eye,goal,.118)
  const turn=Math.max(-.164,Math.min(.164,mixAngle(q.last??c.yaw,c.yaw,1)-(q.last??c.yaw)))
  q.last=c.yaw
  // Sample the upcoming shoulder a fraction of a second ahead. On a
  // fast sweep this starts the retraction before reaching the column.
  let warning=reach
  if(abs(turn)>.001||abs(q.side-side)>.077){
   const a=c.yaw+turn*Math.min(11,.141/max(.007,dt))
   const drift=offset+(side-q.side)*.77*arc,d=distance*cos(aim)+height*sin(aim)
   goal.x=eye.x+cos(a)*drift+sin(a)*d
   goal.z=eye.z-sin(a)*drift+cos(a)*d
   warning=world.cameraEnd(eye,goal,.168)
  }
  // While crossing between two clear shoulders, a column can pass
  // behind both. Let the lens rise on the near side of the column.
  const dip=arc*smooth((1.84-Math.min(warning,reach))/.917)*max(0,1.045+aim)
  q.avoid+=(dip-q.avoid)*(1-Math.exp(-dt*(q.avoid<dip?15.2:9.6)))
  const emergency=reach<.826?smooth((.826-reach)/.198)*max(0,.811+aim):0
  if(q.avoid<.001)q.avoid=0
  const extra=Math.max(q.avoid,emergency)
  camera.rotation.x=Math.min(aim,max(-1.247,aim-extra))
  const shown=follow(eye,dt,{distance,offset,height,clip:extra?null:()=>reach})
  if(!shown){camera.rotation.x=pitch;q.prev=null;return false}
  // At a convex corner the distance to first contact can change by
  // metres in one frame. Slide towards the near side of the post first,
  // validating both the new line of sight and the short lens movement.
  const at=camera.position,prev=q.prev
  if(prev&&dt&&arc>.98){
   const step=dt*9.65,travel=prev.distanceTo(at)
   if(travel>step+.006){
    goal.copy(prev).lerp(at,step/travel)
    const clear=()=>world.cameraEnd(eye,goal,.118)>=eye.distanceTo(goal)-.002&&
       world.cameraEnd(prev,goal,.083)>=prev.distanceTo(goal)-.002
    if(clear())at.copy(goal)
    else{
     const dist=eye.distanceTo(prev)
     goal.copy(prev).lerp(eye,step/max(.01,dist))
     if(dist>step+.772&&clear())at.copy(goal)
    }
   }
  }
  q.prev=(prev||new V()).copy(at)
  // Keep the horizon level and the subject on screen even on phones.
  span.subVectors(at,eye)
  const a=c.yaw,x=span.x*cos(a)-span.z*sin(a),z=span.x*sin(a)+span.z*cos(a)
  const half=Math.min(.158,Math.tan(camera.fov*PI/360)*camera.aspect*.464)*span.length()
  const sideView=x-Math.sign(x)*Math.min(abs(x),half)
  if(sideView||abs(z-distance)>.05){
   const tilt=Math.atan2(height,distance)-Math.atan2(span.y,hypot(z,sideView))
   camera.rotation.set(tilt,a+Math.atan2(sideView,z),0,'YXZ')
  }
  return true
 }
}
export function createRest(ctx){
 const {kit,world,players,body,controls:c,notify,follow}=ctx
 const index=seatIndex(ctx),anim=restAnimator(ctx),lens=seatCamera(ctx)
 let pose=null,elapsed=0,reading=false,revision=-1
 const rows=seatRows(ctx,index,taken,intact)
 // The lower Fengze back is 27.5 mm nearer the cushion centre.
 // A coat adds thickness, so leave a small amount of ease at rest.
 // Local and web actors share two skeletal scales but have different
 // head clearance capsules. Fit the contact pose and eye to the rig.
 const shortRig=()=>players?.character?.scale!=null?players.character.scale<.977:body.radius<.3
 const seatDepth=q=>q.sofa?(shortRig()?-.011:-.025)+(q.sofa.hall?.0275:0):q.tier==='pitch'?.081:.049
 const totals={shifts:0,reservations:0,refused:0,interrupted:0,completed:0,blocked:0}
 // crowdFlow consults this synchronously before it claims a bench centre.
 // Student and diner pools already own their seats until leaving or retiring.
 kit.playerSeatHeld=b=>!!pose&&near(pose.seat,b)
 function taken(q){
  for(const agent of kit.crowdAgents||[]){
   if(agent.chair&&near(q,agent.chair)||near(q,agent.pos,.539))return true
  }
  for(const a of kit.diners?.cache||[])if(a?.root.visible&&a.seat&&near(q,a.seat))return true
  return false
 }
 function intact(q){
  if(q.bench?.broken)return false
  if(q.keys?.some(key=>world.inside.removed.has(key)))return false
  if(q.bench&&q.slot===1&&!kit.playerSeatHeld(q.bench)&&kit.crowdSeatOpen?.(q.bench)===false)return false
  // Re-query only patches touched by a cut, including when the sector
  // holding the original chair has since been evicted and streamed back.
  if(!world.cuts.some(k=>!k.door&&k.center&&Math.abs(k.center.y-q.top)<2.6&&
   (k.center.x-q.x)**2+(k.center.z-q.z)**2<8.4))return true
  let valid=0
  for(const i of [0,-.107,.107])for(const j of [0,-.107,.107]){
   const a=offset(q,i,j,q.top+.067),b=a.clone().setY(q.top-.086)
   const h=world.cast(a,b,.004,'solid')
   if(h&&abs(h.point.y-q.top)<.048&&h.type!=='lining'&&(!q.group||h.part?.group===q.group))valid++
   else if(!i&&!j)return false
  }
  return valid>=6
 }
 // Look first for the space at the player's feet. Narrow desks use an
 // aisle-side approach, never an approach through a tabletop or backrest.
 function access(q,from,returning=false){
  if(q.sofa)return rows.sofaLanding(q,from,returning)
  if(q.tier)return returning?rows.exit(q):rows.landing(q,from)
  const dx=from.x-q.x,dz=from.z-q.z,front=-sin(q.a)*dx-cos(q.a)*dz
  const side=cos(q.a)*dx-sin(q.a)*dz
  const sideSign=side<0?-1:1
  const open=q.work?.open
  const passage=q.work?.passages?()=>deskPassage(ctx,q,from,side,front,returning):null
  if(!open&&!returning&&front<-.16&&(!q.desk||abs(side)<.47))return passage?.()||null
  if(returning&&pose?.stand.passage)return passage()
  const candidates=[]
  if(returning&&pose?.stand)candidates.push(pose.stand)
  const rear=open&&q.top-q.y<.54
  if(rear?front<-.457&&front>-.69&&abs(side)<.322:
   (front>.46||q.desk&&abs(side)>.51&&front>-.137||open&&front<-.32)&&hypot(dx,dz)<1.12)candidates.push(from)
  // A paired table can have a walkable cross aisle behind it even
  // where the tabletop leaves too little room for a side approach.
  const aisle=q.work?.aisle
  if(aisle&&front<-.28&&side*aisle>.13){
   // First keep the walker's line through a narrow gap. A diagonal
   // shortcut to an otherwise clear stance can clip the table corner.
   const parallel=Math.min(-.58,Math.max(-.78,front))
   for(const v of [parallel,-.627,-.672,-.58,-.711,-.78]){
    candidates.push(offset(q,aisle*.525,v))
    candidates.push(offset(q,aisle*.578,v))
   }
  }
  if(open){
   for(const u of [.216,-.216,0,.303,-.303]){
    candidates.push(offset(q,u*sideSign,-.55))
   }
  }
  const d=q.row?.52:.712
  if(!rear)for(const [u,v] of q.desk?[[.69,.1],[-.69,.1],[.77,.27],[-.77,.27],[0,.69],[.93,.03],[-.93,.03]]:
    [[0,d],[0,d+.133],[.303,d],[-.303,d],[.61,d],[-.61,d],[.76,.435],[-.76,.435]]){
   candidates.push(offset(q,u*sideSign,v))
  }
  if(q.desk&&!rear)for(const u of [.571,-.571,.694,-.694,.876,-.876]){
   for(const v of [-.071,-.139])candidates.push(offset(q,u*sideSign,v))
  }
  const seatEye=offset(q,0,.053,q.top+.574)
  for(const candidate of candidates){
   const spot=clearStanding(ctx,candidate,q.y,q.row?.37:.232)
   if(!spot)continue
   if(q.work&&!open){
    const u=cos(q.a)*(spot.x-q.x)-sin(q.a)*(spot.z-q.z)
    if(abs(u)<.435)continue
   }
   if(!returning){
    const span=from.distanceTo(spot)
    if(span>1.64||!clearSegment(world,above(from,1.08),above(spot,1.08),.153))continue
    let free=true
    const stride=aisle ? .027 : .17
    for(let t=stride;t<span-.008;t+=stride){
     const test=from.clone().lerp(spot,t/span)
     if(!clearStanding(ctx,test,test.y,.223)){free=false;break}
    }
    if(!free)continue
   }
   if(!clearSegment(world,seatEye,above(spot,1.053),.115))continue
   // A low obstacle may be clear at eye level.
   const foot=offset(q,0,q.work?.open?.026:.20,q.top+.12)
   if(!clearSegment(world,foot,above(spot,.635),.047,.095,'solid'))continue
   const y=world.ground(q.x,q.z,spot.y)
   if(!Number.isFinite(y)||abs(y-spot.y)>.5)continue
   return spot
  }
  return passage?.()||null
 }
 function candidate(held){
  if(!c.grounded||!players||c.crouch>.65)return null
  const p=c.player,eye=above(p,1.53),options=[]
  for(const q of index.nearby(p,2.45)){
   if(q.tier){
    const {i,lane}=rows.position(q)
    if(i&&i<lane.length-1)continue
   }
   const same=q.id===held
   if(abs(q.y-p.y)>(q.row?.45:.254))continue
   const dist=hypot(q.x-p.x,q.z-p.z)
   const face=facing(c,q)
   if(dist>(same?2.43:2.14)||dist<.27||face<(same?-.22:.044))continue
   const score=dist+.758*(1-face)-(same?.19:0)
   options.push({q,score})
  }
  options.sort((a,b)=>a.score-b.score)
  for(const {q,score} of options.slice(0,8)){
   if(taken(q)||!intact(q))continue
   const sight=offset(q,0,.052,q.top+.512)
   if(!clearSegment(world,eye,sight,.041,.068))continue
   const stand=access(q,p)
   if(stand)return {id:q.id,x:q.x,y:q.top,z:q.z,score,label:'坐下',detail:q.type,seat:q,stand}
  }
  return null
 }
 // The same path is travelled backwards on rising. Each stance foot
 // retains a world-space position and heading until the other lands.
 function steps(p){
  if(p.seat.tier||p.seat.sofa)return rowPlan(p)
  if(p.seat.work){
   deskPlan(p)
   const {seat,end}=p,{work,a}=seat
   if(seat.group&&ctx.inside){
    const shift=-sin(a)*(end.x-seat.x)-cos(a)*(end.z-seat.z)
    const objects=accessories(ctx.inside.nearby(above(end,work.top-end.y),1.33),seat)
    p.plan.hands=workHands(work.gap,shift,objects)
   }
   return
  }
  const q=p.seat
  const side=p.yaw-mixAngle(p.yaw,q.a,1)
  const seat=q.top-p.end.y,low=clamp01((.4-seat)/.285)
  const reach=q.desk?.326:.359+low*.292
  const mid=offset({...q,x:p.end.x,z:p.end.z},0,reach,p.stand.y)
  const dist=p.stand.distanceTo(mid)
  const count=abs(side)>2.3||dist>.58?6:abs(side)>.58||dist>.182?4:2
  const turn=f=>mixAngle(p.yaw,q.a,smooth(f/.77))
  const position=f=>p.stand.clone().lerp(mid,smooth((f-.268)/.732))
  const poses=[]
  for(let i=0;i<=count;i++){
   const f=i/count
   const a=turn(f),pt=position(f),h=smooth(f),pair=[]
   for(const sign of [-1,1]){
    const x=sign*(.093+h*.039),z=.018+sign*.028*h
    pair.push({x:pt.x-x*cos(a)-z*sin(a),z:pt.z+x*sin(a)-z*cos(a),a})
   }
   poses.push(pair)
  }
  const seconds=.526+.159*count
  const fraction=1-.506/seconds
  p.plan={count,poses,turn,position,fraction,seconds,lead:side<0?1:-1}
  p.duration=seconds
 }
 function enter(target){
  const seat=target.seat,start=c.player.clone()
  const stand=access(seat,start)
  if(pose||!stand||taken(seat)||!intact(seat)){totals.refused++;return false}
  const end=offset(seat,0,seat.work?Math.min(0.042,seat.work.gap-0.203-.066*smooth((seat.work.top-seat.top-.311)/.066)):seat.desk?.043:seatDepth(seat),seat.tier||seat.sofa?footwell(seat).y:stand.y)
  const distance=stand.distanceTo(start)
  const length=distance>.045?.225+distance/1.96:0
  pose={view:c.yaw,seat,start,stand,end,yaw:c.yaw,heading:directionTo(start,stand),length,
   time:0,rise:0,phase:length?'approach':'sit',progress:0,anchor:{x:stand.x,y:stand.y,z:stand.z,yaw:seat.a}}
  steps(pose)
  reading=false;revision=world.revision;elapsed=0;totals.reservations++
  return true
 }
 function release(at,broken){
  restoreZoom()
  pose=null;anim.putAway();reading=false
  if(at)c.player.copy(at)
  if(broken){totals.interrupted++;notify('座面失去支撑，已回到旁边')}
  else totals.completed++
 }
 function cancel(broken=false){
  if(!pose)return
  const {seat:q,stand,start}=pose
  const exit=access(q,stand,true)||clearStanding(ctx,start)||world.base.safe(stand.x,stand.z,stand.y)
  const at=exit||start
  release(at,broken)
  return at
 }
 function changeSeat(p,side){
  if(p.phase!=='rest'||!p.seat.tier&&!p.seat.sofa)return
  const shift=rows.neighbor(p.seat,side)
  if(!shift){notify('这一边没有可到达的空座');return}
  p.shift=shift;p.yaw=p.seat.a
  steps(p)
  p.phase='rise';reading=false
 }
 function resumeSeat(p){
  const {next,mid}=p.shift
  const ok=rows.clear(next)&&(!next.sofa||rows.sofaLanding(next,p.stand,true))
  if(ok){
   p.seat=next
   p.end=offset(next,0,seatDepth(next),footwell(next).y)
   totals.shifts++
  }else notify('座位已被占用或损坏')
  p.phase='sit';p.time=0;p.yaw=p.seat.a
  steps(p)
  c.player.copy(mid)
 }
 function action(){
  if(!pose)return false
  if(pose.shift){pose.exitAfter=true;return true}
  if(pose.phase==='rise')return true
  if(pose.phase==='approach'){cancel();return true}
  const exit=access(pose.seat,pose.stand,true)
  if(!exit){totals.blocked++;notify('周围暂时有人或障碍物，请稍后再起身');return true}
  pose.stand=exit
  if(pose.phase==='rest'||pose.progress>=pose.plan.fraction){
   pose.yaw=pose.seat.tier||pose.seat.sofa?pose.seat.a:c.yaw
   steps(pose)
  }
  pose.phase='rise';reading=false;return true
 }
 let savedZoom=null
 function restoreZoom(){
  if(savedZoom===null)return
  ctx.camera.zoom=savedZoom
  ctx.camera.updateProjectionMatrix()
  savedZoom=null
 }
 function fitPages(p,dt){
  const lens=ctx.camera
  if(!lens||c.third||p.phase!=='rest'){
   p.sheet=null
   return restoreZoom()
  }
  if(!reading){
   p.sheet=null
   if(savedZoom!==null){
    lens.zoom+=(savedZoom-lens.zoom)*(1-Math.exp(-dt*13))
    if(abs(savedZoom-lens.zoom)<.001)return restoreZoom()
    lens.updateProjectionMatrix()
   }
   return
  }
  if(!p.sheet){
   p.sheet=anim.pageFrame(lens.position,p.seat.a)
   if(!p.sheet)return
   if(p.tilt&&p.looking)p.tilt.pitch=p.sheet.pitch
  }
  const half=Math.tan(lens.fov*PI/360)
  const room=Math.min(.859,1-111/Math.max(260,globalThis.innerHeight||900))
  const target=Math.min(savedZoom??lens.zoom,.928*lens.aspect*half/p.sheet.width,room*half/p.sheet.height)
  if(savedZoom===null){
   if(target>=lens.zoom)return
   savedZoom=lens.zoom
  }
  lens.zoom=abs(target-lens.zoom)<.001?target:lens.zoom+(target-lens.zoom)*(1-Math.exp(-dt*13))
  if(lens.zoom===savedZoom)savedZoom=null
  lens.updateProjectionMatrix()
 }
 function readView(p,dt){
  // Ease in on the page when it is opened, then let the player keep
  // looking around. Any input during the ease takes over immediately.
  if(c.third||p.phase!=='rest'){
   p.looking=false;p.tilt=null;p.browse=null;return
  }
  const a=c.yaw,b=c.pitch
  if(p.looking&&!p.tilt&&p.browse&&(abs(mixAngle(a,p.seat.a,1)-a)>.04||abs(b-(p.sheet?.pitch??-1.164))>.04))p.browse=null
  if(reading!==!!p.looking){
   p.looking=reading
   if(reading){
    p.browse={a,b}
    p.tilt={a,b,target:p.seat.a,pitch:-1.164,time:0}
   }else if(p.browse)p.tilt={a,b,target:p.browse.a,pitch:p.browse.b,time:0}
  }
  const h=p.tilt
  if(!h)return
  if(abs(h.a-a)+abs(h.b-b)>.002){p.tilt=null;p.browse=null;return}
  const k=1-Math.exp(-dt*8)
  c.setView(mixAngle(a,h.target,k),b+(h.pitch-b)*k)
  h.a=c.yaw;h.b=c.pitch
  if((h.time+=dt)>.765)p.tilt=null
 }
 function drive(dt,input){
  if(!pose)return
  const p=pose,{seat:q,start,stand,end}=p
  if(revision!==world.revision){
   revision=world.revision
   if(!intact(q)||(q.tier||q.sofa)&&!rows.supported(q))return cancel(true)
  }
  elapsed+=dt;p.time+=dt
  const side=Math.abs(input.side)>.621?Math.sign(input.side):0
  if(side!==p.side&&side&&p.phase==='rest'&&(q.tier||q.sofa))changeSeat(p,side)
  p.side=side
  if(p.phase==='approach'){
   const f=clamp01(p.time/p.length)
   const next=start.clone().lerp(stand,smooth(f))
   if(!clearStanding(ctx,next,next.y,.245)){cancel();return}
   c.player.copy(next)
   const yaw=mixAngle(p.yaw,p.heading,smooth(f*4))
   const eye=above(next,1.7)
   const visible=follow(eye,dt,{distance:3.88,offset:.57,height:.29})
   c.avatar.root.visible=visible
   c.avatar.update(next,yaw,c.pitch,start.distanceTo(next)*5.25,sin(PI*f)**.55,0,false,false,0,elapsed)
   if(f>=1){p.phase='sit';p.time=0;p.yaw=yaw;steps(p)}
   return
  }
  if(p.phase==='rise'){
   p.progress=max(0,p.progress-dt/p.duration)
   if(p.progress<=0){
    if(p.shift){resumeSeat(p);return}
    const safe=clearStanding(ctx,stand)
    if(!safe){
     const next=access(q,stand,true)
     if(next){release(next);return}
     p.phase='sit';p.time=p.progress*p.duration;notify('起身处暂时被挡住了');return
    }
    release(safe);return
   }
  }else if(p.phase==='sit'){
   p.progress=clamp01(p.time/p.duration)
   if(p.progress>=1){
    p.phase='rest';p.shift=null;ctx.sound?.('sit',c.player,.36)
    if(p.exitAfter){p.exitAfter=false;action()}
   }
  }else if(input.jump){action()}
  readView(p,dt)
  const k=p.progress,plan=p.plan,f=clamp01(k/plan.fraction),yaw=plan.turn(f)
  if(!c.third&&p.phase==='sit'&&f<1)c.setView(mixAngle(p.view,q.a,smooth(f/.773)),c.pitch)
  const startBend=plan.fraction-.093
  const bend=clamp01((k-startBend)/(1-startBend))
  const move=smooth(bend),arc=smooth(k/.835)
  c.player.copy(plan.position(f)).lerp(end,move)
  const eye=above(c.player,1.7+move*(q.top-end.y+body.height-2.653))
  if(!c.third&&p.phase==='rest'){
   // The sitting pivot is over the pelvis. Look from in front of the
   // collar, and stop the lens short of any nearby wall or partition.
   const lens=eye.clone()
   lens.x-=sin(yaw)*.183;lens.z-=cos(yaw)*.183
   lens.y=q.top+(shortRig()?.778:.814)
   const h=world.cast(eye,lens,.043,'camera')
   if(h)eye.lerp(lens,clamp01((h.distance-.012)/max(.001,lens.distanceTo(eye))))
   else eye.copy(lens)
  }
  const visible=lens(p,eye,arc,dt)
  players.action('rest',visible,dt,(a,root)=>{
   root.position.copy(c.player);root.rotation.set(0,yaw,0)
   anim.pose(a,c.player,q,yaw,bend,dt,elapsed,reading,plan,f)
  })
  fitPages(p,dt)
 }
 return {candidate,enter,action,drive,cancel,rows,reset:()=>cancel(),index,taken,intact,access,
  changed(){if(pose&&(!intact(pose.seat)||(pose.seat.tier||pose.seat.sofa)&&!rows.supported(pose.seat)))cancel(true)},
  extra(){if(pose?.phase==='rest')reading=!reading},
  get pages(){
   return pose?.phase==='rest'&&cos(c.yaw-pose.seat.a)>.232?anim.pages():null
  },
  get anchor(){return pose?.anchor},get active(){return !!pose},
  get tier(){return !!(pose?.seat.tier||pose?.seat.sofa)},
  get state(){return pose?.phase||'walk'},get hint(){return pose?.shift?'换座后起身':pose?.phase==='rest'?'起身':pose?.phase==='rise'?'正在起身':'取消坐下'},
  get reading(){return reading&&pose?.phase==='rest'},
  get extraHint(){return pose?.phase==='rest'?reading?'收起书本':'看书':''},
  get touchHelp(){return pose?.phase==='rest'?pose.seat.type+(this.tier?' · 左右推摇杆换座':''):''},
  get help(){return pose?.phase==='rest'?pose.seat.type+(this.tier?'　·　A D 换座':'')+'　·　V 切换视角':''},
  get stats(){return {...totals,state:pose?.phase,id:pose?.seat.id,seat:pose&&[pose.seat.x,pose.seat.top,pose.seat.z,pose.seat.a],reading,progress:pose?.progress}}
 }
}
