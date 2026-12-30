// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | dd536f1e24606783
// The swimmer is driven at pelvis level. This owner never changes the road,
// navigation or bicycle collision layers, including while the camera dives.
import {Vector3} from './three.module.js'
import {clamp01,smooth,mixAngle,directionTo,clearStanding} from './interactionAnchors.js'
import {swimPose} from './swimmingPose.js'
import {createShore} from './swimmingShore.js'
const {sin,cos,PI,exp,abs,max,min,hypot,ceil,atan2}=Math
const V=Vector3
const mix=(a,b,t)=>a+(b-a)*t
const clamp=(x,a,b)=>max(a,min(b,x))
const damp=(a,b,rate,dt)=>mix(a,b,1-exp(-rate*dt))
const pi2=PI*2
export function createSwimming(ctx){
 const {controls:c,water,kit,players,body,world,follow,sound,notify,motion}=ctx
 const shore=createShore(ctx)
 const local=new V(),end=new V(),eye=new V()
 const counters={entered:0,departed:0,blocked:0,recovered:0,splashes:0,deepest:0}
 let s=null,exit=null,boat=null,elapsed=0,nextLook=0
 const state=()=>s?.phase||'walk'
 const clock=()=>kit.clock.value
 const swim=()=>s&&!s.path
 function candidate(held){return shore.candidate(held)}
 function scale(){return players?.character?.scale??body.height/1.781}
 function sea(q,amount,depth){
  const standing=q.bed+.858*scale()
  const float=q.surface-.552+.307*amount+.027*sin(2.445*elapsed+.54)
  const mixBy=smooth((q.depth-.808)/.549)
  return clamp(mix(standing,float,mixBy)-depth,q.bed+.309,q.ceiling-.37)
 }
 function free(q,y,speed=0,heading=0){
  if(!q||!Number.isFinite(y)||q.edge<.343||y<q.bed+.209||q.limit&&q.edge<.398)return false
  // Reserve clearance for the exit even when wading above the retaining cap.
  if(!q.pool&&q.edge<.72&&kit.waterWorks?.blocked(q.x,q.surface-.11,q.z,.285,.211))return false
  const low=max(q.bed+.054,y-.261),top=y+max(.297,.81-.52*speed)
  if(water.blocked(q.x,low,q.z,.285,top-low)||kit.boatOverlap?.(q.x,low,q.z,.287,top-low))return false
  if(y>-.957&&ctx.swans?.family?.visible){
   for(const bird of ctx.swans.family.children){
    const u=bird.position
    if((u.x-q.x)**2+(u.z-q.z)**2<.63)return false
   }
  }
  if(speed>.17){
   // Head and shoulder clearance as the upper body leans into a stroke.
   const d=.542*speed,x=q.x-sin(heading)*d,z=q.z-cos(heading)*d
   const front=water.sample(x,z,clock())
   if(!front||front.edge<.139||water.blocked(x,y-.101,z,.185,top-y+.124)||kit.boatOverlap?.(x,y-.107,z,.208,top-y+.184))return false
  }
  return true
 }
 function capAt(q,bank,land){
  if(!bank)return land.y
  if(q.pool)return max(q.surface,land.y)
  let height=land.y
  for(const d of [-.192,0,.197]){
   const above=new V(bank.x+d*bank.nx,land.y+.59,bank.z+d*bank.nz)
   const h=world.cast(above,above.clone().setY(min(land.y,q.surface)-.13),.008,'solid')
   if(h&&h.point.y>height)height=h.point.y
  }
  return height
 }
 function riseAt(p){return new V(p.x,p.y+scale()*.935,p.z)}
 function init(home,heading){
  elapsed=0;nextLook=0;exit=boat=null
  s={home:home.clone(),homeYaw:c.yaw,heading,theta:0,step:0,phase:'enteringWater',vx:0,vz:0,vy:0,
   moving:0,swim:0,deep:0,dive:0,bank:0,pace:0,tilt:0,burst:0,tap:0,blocked:0,age:0,
   pivot:c.player,ballistic:0,climbing:0,time:0,floor,hold}
  counters.entered++
 }
 function enter(item){
  if(s)return false
  const home=c.player.clone(),q=item.q
  if(!shore.passage(home,q))return false
  init(home,directionTo(home,q))
  const leap=!!item.leap
  const start=riseAt(home),goal=new V(q.x,sea(q,0,0),q.z)
  s.path={start,goal,bank:item.bank,cap:capAt(q,item.bank,home),age:0,leap,toward:true,span:leap?.818:.742+start.distanceTo(goal)*.108}
  if(!leap&&item.bank){
   const p=s.path,edge=hypot(item.bank.x-home.x,item.bank.z-home.z)
   const near=max(0,edge-.069),approach=max(0,near-.536)
   const count=1+ceil(approach/.559)
   const stride=approach/max(1,count-1)
   p.arrival={count,stride,near,edge,drop:0,gait:0,along:0,ground:home.y,
    toe:max(0,near-min(.183,near*.33)),length:hypot(start.x-goal.x,start.z-goal.z)}
   p.walk=count*.339+min(.136,(p.cap-home.y)*.309)
   p.span=p.walk+.605+.095*min(1,abs(goal.y-start.y))
  }
  s.q=q;s.heading0=c.yaw
  c.player.copy(start)
  return true
 }
 // Called by the skiff only after both ends have passed the same collision
 // checks. Losing the hull mid-stroke never creates a new land spawn.
 function fromBoat(data){
  const {home,start,heading,q,homeYaw,leap=true}=data
  if(s||!q||!free(q,sea(q,0,0)))return false
  init(home,heading);s.homeYaw=homeYaw
  s.q=q;s.heading0=heading;s.phase='enteringWater'
  s.path={start:start.clone(),goal:new V(q.x,sea(q,0,0),q.z),age:0,leap,toward:true,span:.859}
  c.player.copy(start)
  return true
 }
 function leave(p,backup=false){
  s=null;boat=exit=null
  if(p)c.player.copy(p)
  if(backup)counters.recovered++
  else counters.departed++
  return p
 }
 function cancel(){
  if(!s)return null
  const local=!s.path&&shore.exit(c.player,s.home)
  return leave(local?.safe||shore.safeReturn(s.home)||s.home)
 }
 function scanExit(){
  if(!swim())return
  exit=shore.exit(c.player,s.home)
  boat=ctx.boatSeat?.(s)||null
  nextLook=.151
 }
 function action(ashore=false){
  if(!swim())return
  scanExit()
  if(boat&&!ashore){
   const pending=s
   if(ctx.board?.(boat,pending))leave(null)
   return
  }
  if(!exit){notify('靠近低矮开阔的岸边再上岸');return}
  const {safe,bank}=exit
  const start=c.player.clone(),goal=riseAt(safe)
  const distance=hypot(start.x-goal.x,start.z-goal.z)
  const out=(start.x-bank.x)*bank.nx+(start.z-bank.z)*bank.nz
  const land=(bank.x-safe.x)*bank.nx+(bank.z-safe.z)*bank.nz
  const edge=distance*clamp01(out/max(.01,out+land))
  s.path={start,goal,safe,bank,cap:capAt(s.q,bank,safe),age:0,toward:false,
   distance,edge,along:0,span:1.281+min(.962,distance*.359)}
  s.heading0=s.heading;s.heading=directionTo(start,goal)
  s.phase='climbingOut';s.vx=s.vz=s.vy=s.dive=0
  exit=boat=null
 }
 function extra(){
  if(!swim())return
  if(boat&&exit){action(true);return}
  if(s.deep>.1||s.dive>.08){s.dive=0;s.vy=.87;return}
  if(s.q.depth<1.06){notify('先向深水处游动');return}
  s.dive=min(1.288,s.q.depth-.572)
 }
 function floor(x,z){
  if(s.path){
   const p=s.path,t=clamp01(p.age/p.span)
   const land=p.toward?p.start:p.goal
   const y=land.y-.935*scale()
   const line=p.toward?smooth(t):1-smooth(t)
   if(p.bank){
    const a=s.headingPath??s.heading
    const dx=c.player.x-x*cos(a)-z*sin(a)-p.bank.x
    const dz=c.player.z+x*sin(a)-z*cos(a)-p.bank.z
    const side=dx*p.bank.nx+dz*p.bank.nz
    if(!p.toward){
     if(side>.248){
      const X=dx+p.bank.x,Z=dz+p.bank.z
      return (water.where(X,Z)?water.bed(X,Z):s.q.bed)-c.player.y
     }
     return mix(y,p.cap,smooth((side+.457)/.248))-c.player.y
    }
    if(p.arrival){
     // The heel may lower progressively once it clears the coping.
     if(side>.319)return max(s.q.bed,p.cap-2.08*(side-.319))-c.player.y
     return mix(y,p.cap,smooth((side+.351)/.054))-c.player.y
    }
    if(side<.411)return mix(y,p.cap,smooth((side+.544)/.24))-c.player.y
   }
   return mix(y,s.q.bed,line)-c.player.y
  }
  const a=s.heading,p=c.player
  const X=p.x-x*cos(a)-z*sin(a),Z=p.z+x*sin(a)-z*cos(a)
  return (water.where(X,Z)?water.bed(X,Z):s.q.bed)-p.y
 }
 function hold(side){
  const {bank}=s.path,dx=c.player.x-bank.x,dz=c.player.z-bank.z
  const z=clamp(dx*bank.nx+dz*bank.nz-.035,.085,.455)
  return new V(side*.249,clamp(s.path.cap+.038-c.player.y,-.44,.308),z)
 }
 function impact(q,amp=1){
  sound('splash',c.player,amp)
  motion.splash({x:c.player.x,y:q.surface,z:c.player.z},amp,54)
  counters.splashes++;s.burst=.21
 }
 function crossing(dt){
  const p=s.path,{toward,start,goal}=p
  p.age+=dt
  const t=clamp01(p.age/p.span),a=smooth(t)
  const pathTime=toward?t:1-t
  const k=smooth((pathTime-.543)/.461)
  s.swim=smooth((s.q.depth-.808)/.549)*k
  s.moving=.41*sin(t*PI);s.tilt=.216*s.swim
  s.step+=dt*6.387;s.headingPath=mixAngle(s.heading0,s.heading,smooth(t*3.8))
  c.player.lerpVectors(start,goal,p.leap?t:a)
  if(p.arrival){
   // Walk to the coping with alternating planted steps. Only the final
   // stride drops into the water. The Space leap has a separate arc.
   const leg=p.arrival,sc=scale()
   const a=leg.gait=min(leg.count,p.age/p.walk*leg.count)
   const last=leg.count-1,apron=last*leg.stride
   const enter=leg.drop=clamp01((p.age-p.walk)/(p.span-p.walk))
   const f=smooth((a-last+.206)/1.206)
   const approach=max(0,(a-.338)*leg.stride)
   const toe=leg.toe
   const travel=mix(min(approach,apron),toe,f)
   leg.along=mix(travel,leg.length,1-(1-enter)**1.42)
   c.player.lerpVectors(start,goal,leg.along/max(.01,leg.length))
   const hip=mix(start.y,p.cap+.791*sc,smooth((a-last-.681+enter*1.57)/.704))
   const curb=min(1,(p.cap-leg.ground)/.31)*smooth(a-last+1)
   const dip=(.079*sc*sin(PI*min(1,a/.55))+.044*sc*abs(sin(a*PI)))*(1-.84*curb)+.012*sc
   const drop=smooth((enter-.218)/.782)
   c.player.y=mix(hip-dip+.048*sin(PI*min(1,enter*1.941)),goal.y,drop)
   s.swim=smooth((s.q.depth-.808)/.549)*smooth((enter-.554)/.446)
   s.step=a*PI
   s.moving=smooth(a*2.64)*(.676-.537*enter)
   s.ballistic=.314*sin(PI*enter)
   s.tilt=.182*s.swim+.083*f*(1-drop)
   if(!p.wet&&enter>.594){impact(s.q,.71);p.wet=true}
  }else if(toward){
   s.ballistic=p.leap?sin(PI*t):.44*sin(PI*t)
   c.player.y+=sin(t*PI)*(p.leap?.829:.451)
   if(!p.wet&&t>.682){impact(s.q,p.leap?1.19:.71);p.wet=true}
  }else{
   // Wade to the coping before lifting out of the water. A hand plant
   // precedes the leading knee, then the trailing foot comes ashore.
   const sc=scale(),edge=p.edge,reach=max(0,edge-.517)
   const knee=max(reach,edge-.328),up=min(p.distance,edge+.063)
   const approach=smooth(t/.304),press=smooth((t-.248)/.245)
   const extend=smooth((t-.429)/.268),exit=smooth((t-.619)/.381)
   p.along=reach*approach+(knee-reach)*press+(up-knee)*extend+(p.distance-up)*exit
   c.player.lerpVectors(start,goal,p.along/max(.01,p.distance))
   const y=max(p.cap-.117*sc,min(start.y,p.cap+.187*sc))
   const wet=mix(start.y,y,approach)+(p.cap+.397*sc-y)*press
   const crown=p.cap+.821*sc
   c.player.y=wet+(crown-p.cap-.397*sc)*extend+(goal.y-crown)*exit
   s.climbing=smooth(t/.271)*(1-smooth((t-.389)/.246))
   s.moving=clamp01(.817*sin(PI*t)+.283*approach-.283*exit)
   s.swim=smooth((s.q.depth-.808)/.549)*(1-smooth(t/.311))
   s.tilt=.216*s.swim+.217*s.climbing
   if(!p.wet&&t>.169){impact(s.q,.56);p.wet=true}
  }
  if(t<1)return
  s.ballistic=s.climbing=0;s.path=null;s.headingPath=null
  if(!toward){
   const safe=clearStanding(ctx,p.safe,p.safe.y)
   if(safe){leave(safe);return}
   c.player.copy(start);notify('岸边已被占用，请换个位置')
  }
  s.phase=s.q.depth>1.152?'swimming':'wading'
  s.q=water.sample(c.player.x,c.player.z,clock())
  if(!s.q){leave(shore.safeReturn(s.home)||s.home,true);return}
  scanExit()
 }
 function strike(next,y){
  const from=c.player
  if(abs(next.x-from.x)+abs(next.z-from.z)<.00001)return false
  const top=from.y+(.51-.381*s.swim*s.moving)
  local.set(from.x,top,from.z);end.set(next.x,y+(top-from.y),next.z)
  const h=world.cast(local,end,.168,'solid')
  if(!h)return false
  // Flexible lane floats stay above the swimmer. Rigid walls, seats,
  // footing, guardrails and other above-water fixtures remain solid.
  if(next.pool&&h.part?.mat==='plastic'&&h.part?.role==='equipment'&&h.part.h<.08)return false
  const blocked=h.type!=='water'&&!(h.meta?.ground&&top<next.surface+.288&&water.where(h.point.x,h.point.z))
  if(blocked)s.contact={type:h.type,id:h.meta?.id,name:h.meta?.name,point:h.point.toArray(),part:h.part?.role}
  return blocked
 }
 function move(q,dx,dz,dt){
  const p=c.player
  const tilt=max(s.deep,s.swim*min(1,s.moving*1.48))
  function tryStep(x,z){
   const probe=water.sample(x,z,clock())
   if(!probe)return null
   const y=clamp(p.y,probe.bed+.309,probe.ceiling-.31)
   if(!free(probe,y,tilt,s.heading)){
    s.contact={type:'extent',edge:probe.edge,ceiling:probe.ceiling,y,tilt,heading:s.heading}
    return null
   }
   if(strike(probe,y))return null
   p.x=x;p.z=z
   return probe
  }
  if(hypot(dx,dz)>.00001){
   const next=tryStep(p.x+dx,p.z+dz)
   if(next){q=next;s.blocked=0}
   else{
    counters.blocked++;s.blocked+=dt
    const u=tryStep(p.x+dx,p.z)
    if(u)q=u;else s.vx=0
    const v=tryStep(p.x,p.z+dz)
    if(v)q=v;else s.vz=0
   }
  }else q=water.sample(p.x,p.z,clock())
  return q
 }
 function waterStep(dt,input){
  const {side,forward,fast,lift,low}=input
  const p=c.player,yaw=c.yaw
  const power=min(1,hypot(side,forward))
  const speed=fast?3.68:2.181
  const target=mix(1.477,speed,s.swim)*(1-.104*s.deep)
  const dx=side*cos(yaw)-forward*sin(yaw),dz=-side*sin(yaw)-forward*cos(yaw)
  const glide=s.swim*clamp01(s.moving*1.45)
  const rate=mix(8.811,3.341,s.swim)
  s.vx=damp(s.vx,target*dx,rate,dt)
  s.vz=damp(s.vz,target*dz,rate,dt)
  const v=hypot(s.vx,s.vz)
  const desired=power>.018?atan2(-dx,-dz):s.heading
  s.bank=damp(s.bank,sin(desired-s.heading),4,dt)
  s.heading=mixAngle(s.heading,desired,1-exp(-6.87*dt))
  const q=move(s.q,s.vx*dt,s.vz*dt,dt)
  if(!q||!Number.isFinite(p.x+p.y+p.z)){
   leave(shore.safeReturn(s.home)||s.home,true);notify('已回到之前的安全岸边');return
  }
  s.q=q
  const away=q.depth>.915&&q.edge>.651
  const depth=max(0,q.surface-p.y)
  const limit=max(0,q.depth-.595)
  const old=s.dive
  if(low&&away)s.dive+=dt*1.51
  if(lift)s.dive-=dt*2.14
  if(!away)s.dive-=dt*3.7
  s.dive=clamp(s.dive,0,limit)
  if(s.dive<.083&&!low)s.dive=0
  s.deep=damp(s.deep,smooth(min(1,s.dive/.264)),6.182,dt)
  const swimByDepth=smooth((q.depth-.808)/.549)
  s.swim=damp(s.swim,max(s.deep,swimByDepth),8.62,dt)
  s.pace=damp(s.pace,+(fast&&power>.18),3.75,dt)
  s.moving=damp(s.moving,clamp01(v/2.16),6.21,dt)
  const horizontal=max(s.deep,glide)
  const ideal=sea(q,horizontal,s.dive)
  const lowY=q.bed+mix(.266,.431,s.deep)
  const highY=q.ceiling-(.793-.446*horizontal)
  // Semi-implicit, damped buoyancy at a bounded step. Hold a chosen
  // exploration depth without requiring a key to be held indefinitely.
  s.vy+=((ideal-p.y)*72.3-s.vy*14.681)*dt
  const planted=smooth((1.134-q.depth)/.284)*(1-s.deep)
  const Y=clamp(mix(p.y+s.vy*dt,ideal,planted),lowY,highY)
  if(planted>.95)s.vy=0
  if(Y===lowY||Y===highY)s.vy=0
  if(highY>=lowY&&!water.blocked(p.x,Y-.205,p.z,.247,.552)&&!kit.boatOverlap?.(p.x,Y-.205,p.z,.253,.571))p.y=Y
  else s.vy=0
  s.tilt=damp(s.tilt,mix(.206,1.224,glide)*s.swim*(1-s.deep)+s.deep*(1.496-clamp(.179*s.vy,-.329,.222)),8.67,dt)
  s.theta+=dt*(2.92+1.741*s.moving+1.417*s.pace)
  s.step+=dt*v*4.293
  s.tap-=dt;s.burst-=dt
  if(s.dive>.04&&s.deep>.036)s.phase=low&&old<s.dive&&depth<.672?'diving':'underwater'
  else if(depth>.641&&s.swim>.52||s.deep>.071)s.phase='surfacing'
  else if(q.depth>(s.phase==='wading'?1.203:1.048))s.phase='swimming'
  else s.phase='wading'
  if(depth>.654&&s.burst<=0){
   const e=local.set(p.x-.49*sin(s.heading),p.y+.155,p.z-.49*cos(s.heading))
   motion.bubbles(e,3,-s.vx*.09,-s.vz*.09)
   s.burst=.277+.122*sin(s.time)
  }
  if(depth<.684&&s.tap<=0){
   const hand=s.theta%pi2>PI?1:-1
   const X=p.x+hand*.273*cos(s.heading),Z=p.z-hand*.273*sin(s.heading)
   if(s.moving>.103){
    motion.splash({x:X,y:q.surface,z:Z},.262+.271*s.moving,8,-s.vx*.17,-s.vz*.17)
    sound(s.swim>.51?'swim':'wet',p,.643+.424*s.moving)
   }else motion.touch(X,Z,.146)
   s.tap=mix(.783,.389,s.moving)
  }
  counters.deepest=max(counters.deepest,q.surface-p.y)
 }
 function clip(a,b,len){
  // Do not use the pedestrian ground at y=0 for a camera under the lake.
  const h=world.cast(a,b,.102,'camera')
  let d=h?.distance??len
  if(h?.type==='water'||h?.meta?.ground&&a.y<.064&&water.where(h.point.x,h.point.z))d=len
  const n=ceil(d/.119)
  for(let i=1;i<=n;i++){
   const u=i*d/n,x=mix(a.x,b.x,u/len),y=mix(a.y,b.y,u/len),z=mix(a.z,b.z,u/len)
   const wet=water.where(x,z)
   const edge=wet?.level??.009
   if(y<(wet?water.bed(x,z):world.ground(x,z,a.y))+.121||water.blocked(x,y-.103,z,.105,.206)||
    kit.boatOverlap?.(x,y-.103,z,.118,.206)||s.deep>.81&&a.y<edge-.042&&y>=edge-.04||
    s.deep<.18&&a.y>edge+.05&&y<edge+.042)return max(.012,(i-1)*d/n)
  }
  return d
 }
 function render(dt){
  const p=c.player,heading=s.headingPath??s.heading,tilt=s.tilt,sc=scale()
  const eyeUp=.697*sc
  const forward=sin(tilt)*eyeUp+.082
  eye.set(p.x-forward*sin(heading),p.y+eyeUp*cos(tilt)+.052*sin(tilt),p.z-forward*cos(heading))
  if(!s.path){
   const level=s.q.pool?s.q.surface:.009
   if(s.dive===0&&s.deep<.112)eye.y=max(level+.124,eye.y)
   eye.y=min(s.q.ceiling-.115,max(s.q.bed+.216,eye.y))
  }
  if(c.third){
   const f=s.swim*.721
   eye.x=mix(eye.x,p.x,f);eye.z=mix(eye.z,p.z,f)
   eye.y-=.102*s.swim*s.deep
  }else if(!s.path&&s.swim>.07){
   // The head leads a prone swimmer by roughly 75 cm. Keep the lens a
   // little short of the stone instead of touching it with the near plane.
   // Reuse surviving faces after cuts. The pelvis and collision do not move.
   const obstructed=t=>{
    const x=mix(p.x,eye.x,t),z=mix(p.z,eye.z,t)
    return water.blocked(x,eye.y-.109,z,.308,.218)||kit.boatOverlap?.(x,eye.y-.109,z,.249,.218)
   }
   if(obstructed(1)){
    let a=0,b=1
    for(let i=0;i<7;i++){
     const t=(a+b)*.5
     if(obstructed(t))b=t
     else a=t
    }
    eye.x=mix(p.x,eye.x,a);eye.z=mix(p.z,eye.z,a)
   }
  }
  const land=s.path?smooth((s.path.toward?1-s.path.age/s.path.span:s.path.age/s.path.span)-.01):0
  // Only a shore path meets the walking camera. It measures eye height
  // from the soles, while riseAt() tracks a scaled point above the ground.
  // Slide between the two before changing ownership. A boat leap stays
  // relative to the swimmer, and the water/bridge sweep still runs last.
  if(s.path?.bank&&land>.62){
   const stance=smooth((land-.62)/.38)
   eye.x=mix(eye.x,p.x,stance)
   eye.y=mix(eye.y,p.y+1.7-.935*sc,stance)
   eye.z=mix(eye.z,p.z,stance)
  }
  const visible=follow(eye,dt,{distance:3.384+.496*land,offset:.274+.296*land,height:.334*(1-s.deep)-.044*land,clip})
  s.time=elapsed
  players.action('swim',visible,dt,(a,root)=>swimPose(a,root,{...s,heading}))
 }
 function drive(dt,input){
  if(!s)return
  elapsed+=dt
  if(s.path)crossing(dt)
  else{
   const n=max(1,ceil(dt/.022))
   for(let i=0;i<n&&s;i++)waterStep(dt/n,input)
   if(s&&(nextLook-=dt)<=0)scanExit()
  }
  if(s)render(dt)
 }
 function clearInput(){if(s){s.vx=s.vz=s.vy=s.moving=s.pace=0}}
 return {candidate,enter,action,extra,drive,cancel,clearInput,reset:cancel,shore,free,fromBoat,clip,
  jump(){const q=shore.candidate(null,true);return q&&ctx.enterWater(q)},
  get anchor(){return s&&{x:s.home.x,y:s.home.y,z:s.home.z,yaw:s.homeYaw}},
  get active(){return !!s},get state(){return state()},
  get hint(){return swim()?boat?'登船':exit?'上岸':'':''},
  get extraHint(){return !swim()?'':boat&&exit?'上岸':s.deep>.1||s.dive>.08?'浮出水面':s.q.depth>1.06?'下潜':''},
  get touchHelp(){
   if(!s||s.path)return ''
   const name=shore.label.get(s.q.id)||'水域'
   return name+' · '+(s.swim>.46?s.deep>.1?'潜游':'游泳':'涉水')
  },
  get help(){
   if(!s)return ''
   if(s.path)return s.path.toward?s.path.leap?'跳入水中':'进入水中':'攀上岸边'
   const text=({wading:'涉水',swimming:'游泳',diving:'下潜',surfacing:'上浮',underwater:'潜游'})[s.phase]||''
   const hint=s.swim>.46?'  ·  C 下潜　空格上浮':''
   return (shore.label.get(s.q.id)||'水域')+'  ·  '+text+hint
  },
  get immersion(){return s?s.q.surface-c.player.y:-Infinity},
  get stats(){return {...counters,state:state(),area:s?.q.id,depth:s?.q.depth,bodyDepth:s?s.q.surface-c.player.y:0,
   heading:s?.heading,swim:s?.swim,tilt:s?.tilt,dive:s?.dive,velocity:s&&[s.vx,s.vy,s.vz],height:s?.q.bed,
   contact:s?.contact,target:exit?.safe.toArray(),boat:boat?.id,clip:!!s?.path}}
 }
}
