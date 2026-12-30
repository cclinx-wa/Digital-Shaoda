// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | b72cf2db12fa2258
import * as T from './three.module.js'
import {clearSegment,clearStanding,clamp01,smooth,facing,directionTo,mixAngle} from './interactionAnchors.js'
import {skiffContact} from './watercraftFringe.js'
import {createHullFleet,parkPaddle} from './watercraftHull.js'
import {hullPoint,createBoatPhysics} from './watercraftPhysics.js'
import {rowPose,positionPaddle,paddleFrame,rowSplash} from './watercraftPose.js'
const {max,min,sin,cos,atan2,hypot,PI,abs,exp}=Math
const V=T.Vector3,top=(p,y)=>p.clone().setY(y)
const speed=b=>hypot(b.vx,b.vz)
export function createWatercraft(ctx,swimming){
 const {controls:c,camera,players,body,notify,water,kit,world,follow,sound}=ctx
 const {shore}=swimming
 const hulls=createHullFleet(ctx)
 const physics=createBoatPhysics(ctx)
 const contact=skiffContact(kit,ctx.env,hulls)
 const counts={boarded:0,fromWater:0,left:0,leaps:0,unfit:0,strokes:0}
 let r=null,state='walk',exit=null,exitTimer=0,elapsed=0,homeBusy=false
 function access(b,from,wet=false,held=false){
  if(!b.paddle||b.condition==='unfit'||speed(b)>.862)return null
  const p=b.center,x=from.x-p.x,z=from.z-p.z
  if(water.sample(p.x,p.z,kit.clock.value)?.ceiling<2.037)return null
  if(abs(from.y-p.y)>1.14||hypot(x,z)>3.366)return null
  const u=x*cos(b.yaw)-z*sin(b.yaw),v=x*sin(b.yaw)+z*cos(b.yaw)
  if(abs(u)>2.41||abs(v)>(wet?1.993:held?2.82:2.631))return null
  const side=v<0?-1:1
  const pos=hullPoint(b,min(1.933,max(-1.933,u)),.302,side*.49)
  const face=facing(c,pos)
  if(!wet&&face<(held?-.081:.122))return null
  const reach=from.distanceTo(pos)
  if(reach>(wet?2.138:held?2.64:2.452))return null
  if(!wet&&!clearStanding(ctx,from,from.y,.387))return null
  if(!pathClear(from,pos,wet))return null
  return {id:'skiff:'+b.id,label:'登船',detail:b.name+(b.condition==='chipped'?' · 船舷受损':''),
   score:reach+.622*(1-face)-.854,b,side,pos,x:pos.x,y:pos.y,z:pos.z}
 }
 function pathClear(from,pos,wet){
  const base=max(from.y,.035)
  for(const [h,radius] of [[.59,.143],[1.006,.209],[1.52,.16]]){
   const a=top(from,base+h),b=top(pos,pos.y+h-.12)
   if(!clearSegment(world,a,b,radius,.032,'solid'))return false
   if(!wet&&kit.treeCast?.overlaps(a,radius,.328))return false
  }
  return true
 }
 function candidate(held){
  if(r||c.player.y>1.37||!c.grounded||c.flying||c.crouch>.737)return null
  for(const b of hulls){
   const q=access(b,c.player,false,held==='skiff:'+b.id)
   if(q)return q
  }
  return null
 }
 function boatSeat(s){
  if(r||s.deep>.24||s.q.surface-c.player.y>.734)return null
  for(const b of hulls){
   const q=access(b,c.player,true,true)
   if(q)return q
  }
  return null
 }
 function enter(target,wet=null){
  if(r||!target?.b)return false
  const b=target.b,start=c.player.clone(),valid=access(b,start,!!wet,true)
  if(!valid)return false
  const home=wet?.home?.clone()||start.clone(),homeYaw=wet?.homeYaw??c.yaw
  const heading=directionTo(start,b.center)
  r={b,home,homeYaw,start,heading,side:-valid.side,port:valid.side,fromWater:!!wet,cycle:.724,weight:0,
   steer:0,throttle:0,brake:0,stopping:false,time:0,age:0,tap:0,splashes:0,strokes:0,turn:0,wet:false,bank:null,
   begin:c.yaw,step:valid.pos,duration:1.246+min(1.13,valid.pos.distanceTo(start)*.37)}
  state='boarding';b.vx=b.vz=b.omega=0;elapsed=0;exit=null;exitTimer=0
  counts.boarded++
  if(wet)counts.fromWater++
  sound('wood',b.center,.53);return true
 }
 function landExit(b,home){
  const check=p=>{
   if(!p||water.where(p.x,p.z)||abs(p.y-b.center.y)>1.006)return null
   if(hypot(p.x-b.center.x,p.z-b.center.z)>3.021)return null
   const safe=clearStanding(ctx,p,p.y,.339)
   if(!safe)return null
   const d=b.frame.worldToLocal(safe.clone())
   const step=hullPoint(b,max(-1.681,min(1.681,d.x)),.302,d.z>=0?.49:-.49)
   if(step.distanceTo(safe)>2.348||!pathClear(safe,step,false))return null
   return {safe,step}
  }
  const current=check(home)
  if(current)return current
  for(const u of [0,-1.34,1.34]){
   const p=hullPoint(b,u,.24,0),bank=water.shore(p.x,p.z,1.851)
   if(!bank)continue
   for(const d of [.772,1.184,.537]){
    const x=bank.x-bank.nx*d,z=bank.z-bank.nz*d,y=world.ground(x,z,.329)
    if(!Number.isFinite(y))continue
    const v=check(new V(x,y,z))
    if(v)return v
   }
  }
  return null
 }
 function waterExit(b){
  for(const side of [-r.port,r.port])for(const x of [0,1.367,-1.367,2.141,-2.141])for(const z of [1.43,1.107,1.884]){
   const spot=hullPoint(b,x,0,z*side)
   const q=water.sample(spot.x,spot.z,kit.clock.value)
   if(!shore.free(q,1.285)||!swimming.free(q,max(q.bed+.694,q.surface-.434)))continue
   if(!pathClear(spot,top(c.player,.321),true))continue
   return q
  }
  return null
 }
 function depart(point){
  if(!r)return
  const b=r.b
  b.fold=0
  parkPaddle(b)
  if(point)c.player.copy(point)
  counts.strokes+=r.strokes;counts.left++
  r=null;exit=null;state='walk'
 }
 function cancel(){
  if(!r)return null
  const landing=landExit(r.b,r.home)
  const p=landing?.safe||shore.safeReturn(r.home)||r.home
  r.b.vx=r.b.vz=r.b.omega=0
  depart(p);return p
 }
 function leap(broken=false){
  if(!r)return false
  const b=r.b,q=waterExit(b)
  if(q){
   const start=hullPoint(b,b.seat.x,.46,0)
   const data={start,q,heading:directionTo(start,q),leap:!broken,home:r.home,homeYaw:r.homeYaw}
   if(ctx.intoWater?.(data)){
    b.vx*=.47;b.vz*=.47;b.omega*=.18
    counts.leaps++;depart(null)
    return true
   }
  }
  if(broken){cancel();return true}
  notify('这侧水面有障碍，请把船划到开阔处')
  return false
 }
 // The same control means stop and then go ashore. Keep it a stop
 // command through the end of a stroke, a hard bank contact and a
 // second tap. Space / the separate jump button stays explicit.
 // A hull can lose most of its speed in a single masonry contact.
 // Keep the rower's stop intent until the hull is almost at rest.
 function moving(b){return speed(b)>.155||abs(b.omega)>.118}
 function braking(){return r.stopping||r.brake>0||moving(r.b)}
 function action(){
  if(!r)return
  if(state==='boarding'){cancel();return}
  if(state!=='boating')return
  if(braking()){
   if(!r.stopping)notify('正在收桨，停稳后可离船')
   r.stopping=true;r.brake=.351
   return
  }
  exit=landExit(r.b,r.home)
  if(!exit){leap();return}
  r.b.vx=r.b.vz=r.b.omega=0;r.age=0;r.bank=exit
  state='disembarking';r.heading=directionTo(c.player,exit.safe)
  r.start=exit.safe;r.step=exit.step;r.duration=1.488+exit.step.distanceTo(exit.safe)*.259
 }
 function changed(cut){
  if(!r||!cut?.skiff||r.b.id!==cut.skiff)return
  if(r.b.condition==='unfit'){counts.unfit++;leap(true);notify('木舟失去支撑，已安全离船')}
  else notify('船体局部受损，阻力增大')
 }
 const lowerEye=new V(),lowerEnd=new V()
 function boom(from,to){
  const range=world.cameraEnd(from,to,.118,r.b)
  // A ray from the eyes can just clear a quay rail while the whole
  // boarding step is hidden by it. Protect a second line to the chest.
  if(range<.92||from.y<1.061||to.y<from.y+.159)return range
  lowerEye.copy(from);lowerEnd.copy(to)
  lowerEye.y-=.546;lowerEnd.y-=.374
  const hit=world.cast(lowerEye,lowerEnd,.188,'camera',r.b)
  return hit?min(range,max(.012,hit.distance-.144)):range
 }
 function animate(dt){
  const {b}=r,at=hullPoint(b,b.seat.x,b.seat.y,0)
  const loaded=state==='boating',leaving=state==='disembarking'
  const k=loaded?1:clamp01(r.age/r.duration)
  const t=leaving?1-k:k
  const seat=loaded?1:smooth((t-.56)/.44)
  const pivot=at.clone()
  if(!loaded){
   const step=top(r.step,.357)
   if(t<.466){
    pivot.lerpVectors(r.start,step,smooth(t/.466))
    if(r.fromWater&&!leaving){
     // The root on the swimming side is the pelvis.
     pivot.y-=.819*(1-smooth(t/.432))
    }
   }else pivot.lerpVectors(step,at,smooth((t-.466)/.534))
   pivot.y+=.171*sin(t*PI)
   if(!leaving)c.setView(mixAngle(r.begin,b.heading,smooth(t/.913)),c.pitch)
   if(r.fromWater&&!leaving&&t>.275&&!r.splashed){
    r.splashed=true;ctx.motion.splash(top(r.step,.015),.438,21)
   }
  }
  c.player.copy(pivot)
  const frame=paddleFrame(r)
  positionPaddle(b,frame,smooth((seat-.159)/.841))
  const eye=pivot.clone()
  const low=r.fold||0
  eye.y+=body.height-.099-(body.height-.931)*seat-.402*low
  if(loaded&&!c.third){
   const forward=.074+.083*frame.reach+.486*low
   eye.x-=sin(b.heading)*forward;eye.z-=cos(b.heading)*forward
   const tilt=smooth((-c.pitch-.39)/.953)
   if(tilt>0){
    const see=eye.clone()
    see.x-=sin(c.yaw)*.314*tilt;see.z-=cos(c.yaw)*.314*tilt
    const wall=world.cast(eye,see,.045,'camera',b)
    if(wall)eye.lerp(see,clamp01((wall.distance-.016)/max(.001,.314*tilt)))
    else eye.copy(see)
   }
  }
  // Keep the bank rail behind the lens as the leading foot steps onto
  // the thwart. Ease out to the full chase distance after turning.
  const cross=smooth((t-.225)/.705)
  const shown=follow(eye,dt,{distance:3.158+1.705*cross-.623*low,offset:.392+.105*cross-.185*low,
   height:.158+.286*cross-.413*low,clip:boom})
  players.action('row',shown,dt,(a,root)=>rowPose(a,root,b,r,frame,seat,pivot,r.heading))
  if(loaded)rowSplash(ctx,r,b,frame,dt)
  if(!loaded&&k>=1){
   if(leaving){
    const safe=clearStanding(ctx,r.bank.safe)
    if(safe){depart(safe);return}
    notify('岸边暂时被占用，请稍后再试')
   }
   r.age=0;state='boating';exit=landExit(b,r.home)
   sound('wood',b.center,.81)
  }
 }
 function drive(dt,input){
  if(!r)return
  elapsed+=dt;r.time+=dt;r.age+=dt
  const {b}=r
  if(b.condition==='unfit'){leap(true);return}
  if(state==='boating'){
   if(input.jump){leap();return}
   const hold=r.brake
   // Allow time to reach the stop button after releasing the stick.
   // A deliberate brake already confirms intent, so the shorter debounce
   // there guards against a double tap without delaying a normal landing.
   const controlled=input.low||r.stopping
   const rowing=abs(input.forward)>.08||abs(input.side)>.08
   r.brake=controlled?max(moving(b) ? .311 : 0,r.brake-dt):
    (moving(b)||rowing) ? .956 : max(0,r.brake-dt)
   if(hold&&!r.brake)exitTimer=0
   if(controlled){
    b.vx*=exp(-dt*3.7);b.vz*=exp(-dt*3.7);b.omega*=exp(-dt*3.9)
    if(speed(b)<.09&&abs(b.omega)<.073)r.stopping=false
    input={forward:0,side:0,fast:false}
   }
   physics.update(b,dt,input,r)
   if((exitTimer-=dt)<=0){exitTimer=.18;exit=speed(b)>.81?null:landExit(b,r.home)}
   if(abs(input.side)>.06)c.setView(c.yaw+b.omega*dt,c.pitch)
  }else physics.updateHull(b,dt,{loaded:.6,turn:0,thrust:0,lean:r.port*.526})
  animate(dt)
 }
 function update(dt){
  for(const b of hulls){
   if(r?.b===b){b.frame.visible=true;continue}
   const dist=camera.position.distanceToSquared(b.center)
   b.frame.visible=dist<341*341
   if(!b.frame.visible&&speed(b)<.008){for(const f of b.lines)f();continue}
   if(dt)physics.updateHull(b,dt,null)
  }
  contact()
 }
 function clearInput(){
  if(!r)return
  const {b}=r
  b.vx=b.vz=b.omega=0;r.steer=r.throttle=r.weight=r.brake=0;r.stopping=false
 }
 function reset(){cancel();for(const b of hulls)b.resume();contact()}
 function extra(){if(state==='boating')leap()}
 return {candidate,boatSeat,access,enter,action,drive,update,extra,cancel,reset,changed,clearInput,hulls,physics,landExit,
  get anchor(){return r&&{x:r.home.x,y:r.home.y,z:r.home.z,yaw:r.homeYaw}},
  get active(){return !!r},get state(){return state},
  get hint(){return state==='boarding'?'取消登船':state==='boating'?braking()?'停船':exit?'上岸':'离船入水':''},
  get touchHelp(){return this.status+(state==='boating'?' · 前后划桨，左右转向':'')},
  get help(){return this.status+(state==='boating'?'  ·  W S 划桨　A D 转向　C 停船':'')},
  get status(){
   if(state==='boarding')return r.b.name+' · 登船'
   if(state==='disembarking')return '正在上岸'
   if(!r)return ''
   const k=({bank:'岸边',shoal:'浅滩',pier:'桥墩',bridge:'桥下净空不足',skiff:'船只',bird:'黑天鹅',masonry:'岸壁',overhead:'上方受阻',raft:'浮岛'})[r.b.contact]
   return (k||(r.fold>.6?'低桥俯身 · 短桨':r.b.clearance<.156?'浅水慢行':r.b.name))
  },
  get extraHint(){return state==='boating'&&(exit||braking())?'跳入水中':''},
  get stats(){return {...counts,state,slowing:state==='boating'&&braking(),id:r?.b.id,grip:r?.grip,fold:r?.fold||0,stroke:r?.cycle,tip:r?.tip,wet:r?.wet,splashes:r?.splashes,
   strokes:counts.strokes+(r?.strokes||0),exit:exit?.safe.toArray(),metrics:{...physics.metrics},
   hulls:hulls.map(b=>({id:b.id,center:b.center.toArray(),yaw:b.yaw,heading:b.heading,speed:speed(b),clearance:b.clearance,
    condition:b.condition,contact:b.contact,holes:b.holes,moored:b.moored,paddle:!!b.paddle,roll:b.roll,pitch:b.pitch}))}}
 }
}
