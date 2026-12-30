// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 23b950262b3ea008
// SX-01. All distances in campus metres, local nose -Z. The same world casts
// as walking and snow effects are used; the plane never writes to the map.
import * as T from './three.module.js'
const {sin,cos,atan2,asin,abs,hypot,max,min,PI}=Math
const V=T.Vector3, range=T.MathUtils.clamp, ease=T.MathUtils.smoothstep
const damp=(a,b,k,h)=>a+(b-a)*(1-Math.exp(-k*h))
const approach=(a,b,s)=>a+range(b-a,-s,s)
const diff=(a,b)=>atan2(sin(a-b),cos(a-b))
const H=1.245, STEP=1/80, NO_KEYS=new Set()
const north=new V(0,0,-1)
const fieldX=[40,74,33,81,45,69]
const hardLimit=615
const near=(x,y,z)=>new V(x,y,z)

// Each swept probe follows the rotating part's actual previous and next pose.
// Multiple rows per wing cover the leading edge, spar and mobile trailing edge.
// Braking and settling on paint stripes are resolved separately by the wheels.
function makeProbes(){
 const all=[]
 function add(name,x,y,z,r,gear=false){
  all.push({name,at:near(x,y,z),r,gear,prev:new V(),next:new V()})
 }
 add('机头',0,.077,-2.395,.331)
 for(let i=0;i<10;i++){
  const a=i*PI/5
  add('螺旋桨',.687*sin(a),.091+.687*cos(a),-2.364,.228)
 }
 for(const [y,z,r] of [
  [.003,-2.06,.395],[-.058,-1.588,.47],[-.078,-1.033,.518],[-.07,-.52,.571],[-.038,.017,.596],
  [-.029,.602,.532],[.045,1.23,.455],[.087,1.796,.357],[.134,2.308,.313],[.147,2.841,.261],
  [.161,3.274,.221],[.151,3.684,.194],[.182,4.02,.171]
 ])add('机身',0,y,z,r)
 for(const [z,y,r] of [[-.451,.388,.439],[.145,.539,.475],[.762,.47,.441],[1.296,.334,.355]])
  add('舱盖',0,y,z,r)
 for(const s of [-1,1]){
  const side=s<0?'左机翼':'右机翼'
  for(let i=0;i<=8;i++){
   const t=i/8,x=.639+t*3.838,y=-.316+t*.209
   add(side,x*s,y,-.449+.707*t,.292)
   add(side,x*s,y,.194+.315*t,.372)
   add(side,x*s,y,.745+.026*t,.284)
  }
  add(side,s*4.691,.09,.53,.309)
  add(side,s*4.804,.36,.728,.189)
  for(let i=1;i<=4;i++){
   const f=i/4,x=s*(.053+1.317*f)
   add('水平尾翼',x,.196,3.198+.442*f,.248)
   add('水平尾翼',x,.188,3.808+.086*f,.232)
  }
  add('主起落架',1.049*s,-.674,.287,.129,true)
  add('主起落架',1.066*s,-1.031,.312,.134,true)
 }
 for(let i=0;i<4;i++){
  add('垂直尾翼',0,.406+i*.308,2.995+i*.224,.198)
  add('方向舵',0,.406+i*.308,3.942+i*.022,.221)
  if(i<3)add('垂直尾翼',0,.42+i*.308,3.453+i*.136,.251)
 }
 add('前起落架',0,-.734,-1.632,.115,true)
 add('前轮',0,-1.071,-1.669,.092,true)
 return all
}
const wheels=[near(-1.066,-H,.312),near(1.066,-H,.312),near(0,-H,-1.669)]
function transform(dest,local,q,p){return dest.copy(local).applyQuaternion(q).add(p)}
const keyName={boundary:'校园边界',ground:'地面',water:'水面',wall:'墙面',roof:'楼顶',glass:'玻璃',bridge:'桥梁',fixture:'设施',lamp:'灯杆',tree:'树干',dynamic:'通道被占用'}
export class TourFlight {
 constructor(world,map,notify=()=>{}){
  this.world=world;this.bounds=map.bounds
  this.notify=notify;this.probes=makeProbes()
  this.p=new V();this.q=new T.Quaternion()
  this.next=new V();this.pose=new T.Quaternion();this.euler=new T.Euler(0,0,0,'YXZ')
  this.direction=north.clone();this.v=new V()
  this.a=new V();this.b=new V();this.c=new V();this.rg=new V();this.home=new V()
  this.assist=true;this.mode='off';this.engine=false
  this.pitch=0;this.roll=0;this.yaw=0;this.ground=0;this.agl=0
  this.throttle=0;this.speed=0;this.vy=0;this.gear=1;this.gearDown=true
  this.t=0;this.steps=0;this.hits=0;this.landings=0;this.takeoffs=0
  this.approach=null;this.hit=null;this.touch=0
 }
 get active(){return this.mode==='pilot'}
 get parked(){return this.mode==='parked'}
 get heading(){return (-this.yaw*180/PI%360+360)%360}
 get clearance(){return this.onGround?0:max(0,this.agl-.64-(H-.64)*this.gear)}
 muzzleAt(out){return out.set(0,.078,-3.07).applyQuaternion(this.q).add(this.p)}
 markAt(out){return this.muzzleAt(out).addScaledVector(this.direction,45)}
 get status(){
  return this.hit?'碰撞停机':this.approach?.stage==='braking'?'接地制动':this.approach?.stage==='final'?'引导进近':
   this.approach?'自动返场':this.boundary?'返回校园':this.onGround?(this.speed>.65?'地面滑行':this.engine?'等待起飞':'停机'):
   this.stall?'空速偏低':this.vy>1.1?'爬升':this.vy< -1.1?'下降':'平飞'
 }
 get stats(){
  return {active:this.active,parked:this.parked,onGround:!!this.onGround,assist:this.assist,engine:this.engine,
   status:this.status,auto:this.approach?.stage??null,heading:this.heading,speed:this.speed,vertical:this.vy,
   throttle:this.throttle,altitude:this.p.y,agl:this.agl,gear:this.gear,gearDown:this.gearDown,
   position:this.p.toArray(),yaw:this.yaw,pitch:this.pitch,roll:this.roll,
   hit:this.hit,landings:this.landings,takeoffs:this.takeoffs,hits:this.hits,probes:this.probes.length,steps:this.steps}
 }
 terrain(x,z,y){return (this.world.ground||this.world.floor)(x,z,y)}
 busy(x,y,z,r,h){return !!this.world.dynamic?.(x,y,z,r,h)}
 safeSpawn(p,yaw,inAir){
  const q=this.pose.setFromEuler(this.euler.set(0,yaw,0,'YXZ'))
  const w=this.world
  for(const pr of this.probes){
   if(pr.gear&&inAir)continue
   const a=transform(this.a,pr.at,q,p),r=pr.r+.027
   if(inAir){
    // The original pedestrian query treats water as an infinite exclusion
    // column. Its camera flag preserves the solid volume test at altitude.
    const occupied=w.mayHit?!Number.isFinite(a.y)||w.mayHit(a.x,a.y,a.z,r)&&w.base.blocked(a.x,a.z,a.y-r,r,true,2*r):
     w.base?.blocked?w.base.blocked(a.x,a.z,a.y-r,r,true,2*r):!w.clear(a.x,a.y-r,a.z,r,2*r)
    if(occupied||a.y-r<this.terrain(a.x,a.z,a.y))return false
   }else if(!w.clear(a.x,a.y-r,a.z,r,2*r)||w.water?.(a.x,a.z))return false
   if(this.busy(a.x,a.y-r,a.z,r,2*r))return false
   if(w.cast(this.b.copy(a).addScaledVector(this.c.set(0,1,0),-.005),a,r,'airframe'))return false
  }
  if(!inAir){
   for(const foot of wheels){
    const {x,y,z}=transform(this.a,foot,q,p)
    if(abs(this.terrain(x,z,y+.5)-y)>.12)return false
   }
   // Check the taxi corridor as well as the initial hull. A moving actor can
   // still enter it later, in which case the normal step checks stop the roll.
   for(let i=-4;i<=4;i++){
    this.a.set(i*1.15,-.382,-1.08).applyQuaternion(q).add(p)
    this.b.copy(this.a).addScaledVector(this.c.copy(north).applyQuaternion(q),43)
    if(w.cast(this.a,this.b,.47,'airframe'))return false
   }
   for(let i=0;i<=24;i+=3){
    const v=this.a.copy(north).applyQuaternion(q).multiplyScalar(i).add(p)
    if(this.busy(v.x,p.y-H+.03,v.z,4.95,2.31))return false
   }
  }
  return true
 }
 spawn(air,at){
  let loc=null,heading=0
  let [x0,z0,x1,z1]=this.bounds
  if(air){
   let x=range(at?.x??40,x0+170,x1-170),z=range(at?.z??724,z0+170,z1-170)
   if(!Number.isFinite(x+z)){x=40;z=724}
   heading=z>60?0:PI
   for(const [X,Y,Z] of [[x,133,z],[x,198,z],[40,150,724],[120,210,322]]){
    const a=near(X,Y,Z);if(this.safeSpawn(a,heading,true)){loc=a;break}
   }
  }else{
   outer:for(const z of [729,720,712])for(const x of fieldX){
    const y=this.terrain(x,z,1)+H
    const a=near(x,y,z)
    if(this.safeSpawn(a,0,false)){loc=a;break outer}
   }
  }
  if(!loc){this.notify(air?'空中净空不足，请稍后再试':'南山田径场暂时没有足够净空，可选空中出发');return false}
  this.p.copy(loc);this.home.copy(loc);this.airStart=air
  this.mode='pilot';this.onGround=!air;this.approach=null;this.hit=null
  this.engine=true;this.boundary=false;this.stall=false;this.rotation=false
  this.pitch=this.roll=this.vy=this.turn=this.rollRate=this.noseRate=this.mx=this.my=this.pitchTrim=0
  this.wheelSpin=this.touch=this.accum=this.rollAxis=this.noseAxis=this.yawAxis=0
  this.gear=air?0:1;this.gearDown=!air;this.gearManual=false
  this.yaw=heading;this.throttle=air?.594:0;this.speed=air?36:0
  this.ground=this.terrain(loc.x,loc.z,loc.y);this.agl=loc.y-this.ground
  this.q.setFromEuler(this.euler.set(0,heading,0,'YXZ'))
  this.direction.copy(north).applyQuaternion(this.q)
  this.v.copy(this.direction).multiplyScalar(this.speed)
  return true
 }
 drop(){this.mode='off';this.engine=false;this.approach=null;this.hit=null;this.throttle=this.speed=this.vy=0}
 canEnter(player){
  return !!(player&&this.parked&&abs(player.y+H-this.p.y)<1.8&&hypot(player.x-this.p.x,player.z-this.p.z)<4.4)
 }
 enter(player){
  if(!this.canEnter(player))return false
  this.mode='pilot';this.engine=true;this.throttle=this.accum=this.mx=this.my=0;this.pitchTrim=0
  return true
 }
 blocks(x,y,z,r=.345,h=1.7){
  if(!this.parked||abs(x-this.p.x)>5.3+r||abs(z-this.p.z)>4.8+r)return false
  for(const pr of this.probes){
   const a=transform(this.rg,pr.at,this.q,this.p)
   if(a.y+pr.r<y||a.y-pr.r>y+h)continue
   if((a.x-x)**2+(a.z-z)**2<(pr.r+r)**2)return true
  }
  return false
 }
 exit(previous){
  if(!this.active||!this.onGround||this.speed>.6||this.hit&&!this.hit.rolled){
   this.notify(this.hit?'请先安全复位':'请先放下起落架，落地后制动至停稳');return null
  }
  const w=this.world
  // The preferred walkway leaves room between the pilot, the broad
  // wing and the rear horizontal stabiliser. All options remain in F range.
  const options=[]
  // Reversing a climb should land back on the same side. This point
  // still needs every terrain, clearance, traffic and wing check.
  if(previous&&abs(previous.x)<3.34&&previous.z>1.41&&previous.z<3.08&&hypot(previous.x,previous.z)<4.4){
   options.push([previous.x,previous.z])
  }
  const order=previous?.x>0?[2.44,-2.44,2.98,-2.98]:[-2.44,2.44,-2.98,2.98]
  for(const z of [2.14,2.48,-1.61,2.95])for(const x of order)options.push([x,z])
  for(const [x,z] of options){
   const out=near(x,-H,z).applyQuaternion(this.q).add(this.p)
   out.y=this.terrain(out.x,out.z,this.p.y)
   if(abs(this.p.y-out.y-H)>.38||w.water?.(out.x,out.z)||!w.clear(out.x,out.y,out.z,.4,1.92)||this.busy(out.x,out.y,out.z,.4,1.92))continue
   this.mode='parked'
   if(this.blocks(out.x,out.y,out.z,.375,1.88)){this.mode='pilot';continue}
   this.engine=false;this.throttle=this.speed=this.vy=0;this.hit=null;this.approach=null
   return out
  }
  this.notify('舱门两侧没有安全落脚点，请滑行到开阔地');return null
 }
 command(code){
  switch(code){
   case 'KeyI':
    if(!this.active||this.hit)return false
    this.engine=!this.engine;this.throttle=this.engine&&!this.onGround?.55:0
    this.approach=null
    this.notify(this.engine?'发动机启动':'发动机关闭')
    return true
   case 'KeyG':
    if(!this.active||this.hit)return false
    if(this.onGround||this.agl<3&&this.gearDown){this.notify('接近地面，起落架保持放下');return false}
    this.gearManual=true;this.gearDown=!this.gearDown
    this.notify(this.gearDown?'放下起落架':'收起起落架')
    return true
   case 'KeyL':
    if(!this.active||this.hit)return false
    if(this.onGround){this.notify('升空后可启用返场引导');return false}
    if(this.approach){this.approach=null;this.pitchTrim=this.pitch;this.notify('已交回驾驶控制');return true}
    this.engine=true;this.gearManual=false;this.rotation=false;this.mx=this.my=0
    const x=fieldX.find(x=>!this.busy(x,.12,714,5.8,2.9))??40
    this.approach={x,side:this.p.x<x?-1:1,stage:'cruise'}
    this.notify('正在引导返场 · 南山田径场')
    return true
  }
  return false
 }
 impact(probe,hit,rolled=false){
  this.hits++
  this.hit={part:probe.name,type:hit.type,owner:hit.owner?.b?.id,point:hit.point?.toArray(),speed:this.speed,rolled}
  this.engine=false;this.approach=null
  this.throttle=this.vy=this.speed=this.turn=0;this.v.set(0,0,0);this.rotation=false
  this.notify(probe.name+'接触'+(keyName[hit.type]||'障碍物')+' · 请安全复位')
  return false
 }
 advance(dt,input={}){
  if(!this.active||this.hit||!Number.isFinite(dt)||dt<=0)return
  let keys=input.keys??NO_KEYS
  this.mx=range(this.mx+(input.dx||0)*.00214,-.92,.92)
  this.my=range(this.my-(input.dy||0)*.00181,-.46,.46)
  this.accum=min(this.accum+dt,STEP*12)
  while(this.accum>=STEP-1e-10&&!this.hit){
   this.accum-=STEP
   this.tick(STEP,keys)
  }
 }
 

 // Return via a wide dogleg north of the existing field. Below the approach
 // gate the altitude reference and slope are continuous, including flare.
 // Guidance requests attitude and throttle only. It cannot change position,
 // force a successful landing, skip a sweep or clear any campus obstacle.
 guide(){
  const plan=this.approach,p=this.p
  let {x,side,stage}=plan
  const dist=(a,b)=>hypot(p.x-a,p.z-b)
  if(stage==='braking')return {course:this.yaw,speed:0,vy:0}
  const corner=x+side*222
  if(stage==='cruise'&&dist(corner,-75)<65){
   if(p.y>185){stage=plan.stage='circle';plan.side=-side}
   else stage=plan.stage='join'
  }
  if(stage==='circle'){plan.stage='cruise';return {course:atan2(p.x-x+side*222,p.z+75),speed:38,vy:-10}}
  if(stage==='cruise'){
   return {course:atan2(p.x-corner,p.z+75),speed:38,vy:range((135-p.y)*.4,-13,12)}
  }
  if(stage==='join'){
   if(dist(x,130)<50)stage=plan.stage='align'
   else return {course:atan2(p.x-x,p.z-130),speed:33,vy:range((127-p.y)*.35,-10,10)}
  }
  if(stage==='align'){
   if(p.z>277&&p.z<339&&abs(p.x-x)<23&&abs(diff(this.yaw,PI))<.46&&p.y>93&&p.y<152)stage=plan.stage='final'
   else if(p.z>341||p.z< -160){plan.stage='cruise';return this.guide()}
   else return {course:atan2(p.x-x,-67),speed:30,vy:range((122-p.y)*.45,-9,9)}
  }
  // Cross the north rim of the infield with >20 m clearance, wings level.
  // The flare ends at the grass south of centre, leaving usable braking space.
  const s=p.z
  if(s>722||abs(p.x-x)>25){
   this.approach=null;this.rotation=true;this.gearManual=false
   this.notify('偏离进近线 · 复飞')
   return {course:PI,speed:35,vy:10}
  }
  const h=s<=660?(660-s)*.30+7.50:.003*max(0,710-s)**2
  const dh=s<=660?-.30:-.006*max(0,710-s)
  const v=range(16+(616-s)*.053,15.2,30)
  const depth=this.terrain(x,707,1)+H
  const vy=range(this.speed*dh+1.45*(h+depth-p.y)-.18,-min(12,this.speed*.50),9)
  return {course:atan2(p.x-x,-39),speed:v,vy}
 }
 tick(h,k){
  this.steps++;this.t+=h
  this.touch=max(0,this.touch-h)
  const w=this.world,p=this.p,q=this.q
  const gas=k.has('KeyW'),idle=k.has('KeyS'),boost=k.has('ShiftLeft')||k.has('ShiftRight')
  const brake=k.has('ControlLeft')||k.has('ControlRight')
  const rud=+k.has('KeyQ')-k.has('KeyE'),bank=+k.has('KeyA')-k.has('KeyD')
  const climb=+k.has('ArrowUp')-k.has('ArrowDown')
  const manual=gas||idle||boost||brake||rud||bank||climb||abs(this.mx)>.072||abs(this.my)>.064
  if(this.approach&&this.approach.stage!=='braking'&&manual){
   this.approach=null;this.pitchTrim=this.pitch;this.notify('手动驾驶')
  }
  if(gas||boost)this.engine=true
  if(this.engine)this.throttle=range(this.throttle+h*((+gas)*.74-(+idle)*.86),0,1)
  if(this.onGround&&brake)this.throttle=approach(this.throttle,0,1.8*h)
  if(this.onGround&&this.speed<.2&&this.throttle<.07)this.rotation=false
  if(this.onGround&&this.assist&&this.speed>13.3&&this.throttle>.66&&climb>=0&&!this.approach)this.rotation=true
  if(climb<0||idle||brake||this.agl>47)this.rotation=false
  let route=this.approach?this.guide():null
  const autobrake=this.approach?.stage==='braking'
  if(route){
   const goal=range((route.speed-4)/53+.142*(route.speed-this.speed),0,1)
   this.throttle=autobrake?0:damp(this.throttle,goal,4,h)
  }
  this.gear=approach(this.gear,+this.gearDown,1.17*h)
  if(!this.gearManual&&(this.assist||route)){
   if(this.agl>29&&this.vy>-.5)this.gearDown=false
   else if(this.agl<24&&this.vy<-.2||this.onGround)this.gearDown=true
  }
  if(route&&this.approach?.stage==='final'&&this.agl<55)this.gearDown=true
  const power=this.engine?(boost?1.28:this.throttle):0
  const floor=this.onGround
  const speed=this.speed
  let acc
  if(floor){
   acc=power*9.75-.0039*speed*speed-.79-(brake||autobrake?13.5:0)
   if(speed<1&&power<.14)acc-=2
  }else{
   const goal=(this.engine?4:0)+power*53
   acc=range((goal-speed)*.44,-8.8,8.4)-1.6*sin(this.pitch)-1.49*this.gear
   if(brake||(route&&route.speed+2.8<speed))acc-=6.6
   if(!this.engine)acc=max(acc,-3.8)
  }
  this.speed=range(speed+acc*h,0,floor?34:75)
  const v=this.speed
  if(autobrake&&v<.02){
   this.approach=null;this.throttle=0;this.engine=false;this.notify('已停稳 · 南山田径场')
  }
  this.noseAxis=damp(this.noseAxis,climb,6.8,h)
  this.rollAxis=damp(this.rollAxis,bank,6.8,h)
  this.yawAxis=damp(this.yawAxis,rud,6.8,h)
  let aimPitch,aimRoll,aimTurn
  if(this.assist){
   aimPitch=this.noseAxis*.426+this.my
   if(this.rotation&&!floor)aimPitch=max(aimPitch,.33)
   aimRoll=this.rollAxis*.867-this.mx*.66+this.yawAxis*.15
  }else{
   this.pitchTrim=range(this.pitchTrim+h*(this.noseAxis*.53+this.my*1.7),-.78,.81)
   aimPitch=this.pitchTrim
   aimRoll=range(this.roll+(this.rollAxis-this.mx)*.62,-1.19,1.19)
  }
  this.mx=damp(this.mx,0,2.72,h)
  this.my=damp(this.my,0,this.assist?1.86:3.8,h)
  if(floor){
   aimRoll=0
   aimPitch=(this.rotation||climb>0)?ease(v,11.2,17)*.173:0
   aimTurn=(this.yawAxis+this.rollAxis-this.mx)*min(v*.09,.91)/(1+v*.054)
  }else{
   aimTurn=.49*this.yawAxis+sin(this.roll)*.943-.345*this.mx
  }
  const [x0,z0,x1,z1]=this.bounds
  const fx=-sin(this.yaw),fz=-cos(this.yaw)
  const border=min(p.x-x0,x1-p.x,p.z-z0,z1-p.z)
  const lead=range(v*2.91,65,197)
  if(!floor&&!route&&border<lead&&(p.x+fx*lead<x0||p.x+fx*lead>x1||p.z+fz*lead<z0||p.z+fz*lead>z1)){
   if(!this.boundary)this.notify('接近校园边缘 · 正在转回')
   this.boundary=true
  }
  if(route||this.boundary){
   const center=atan2(p.x-(x0+x1)/2,p.z-(z0+z1)/2)
   const e=diff(route?.course??center,this.yaw)
   if(this.boundary&&abs(e)<.27)this.boundary=false
   aimTurn=range(e*1.74,-1.04,1.04)
   aimRoll=range(aimTurn*.81,-.84,.84)
   aimPitch=route?asin(range(route.vy/max(7,v),-.51,.49)):range((126-p.y)*.006,-.23,.36)
  }
  if(p.y>hardLimit-45)aimPitch=min(aimPitch,(hardLimit-21-p.y)*.021)
  if(!floor&&this.assist&&!route&&this.agl<13&&v<27&&this.vy<0&&this.gearDown){
   aimPitch=max(aimPitch,-.098-.003*this.agl)
  }
  if(!floor&&v<12.5)aimPitch=min(aimPitch,-.15*(1-ease(v,8,12.5)))
  const kRoll=route?7.4:5.65,kNose=floor?10:route?9.4:5.8
  this.rollRate=damp(this.rollRate,range((aimRoll-this.roll)*kRoll,-2,2),10,h)
  this.noseRate=damp(this.noseRate,range((aimPitch-this.pitch)*kNose,-1.21,1.21),route?19:11,h)
  this.turn=damp(this.turn,range(aimTurn,-1.06,1.06),route?8.5:6,h)
  const roll=range(this.roll+this.rollRate*h,-1.26,1.26)
  const pitch=range(this.pitch+this.noseRate*h,-.82,.84)
  const yaw=diff(this.yaw+this.turn*h,0)
  this.pose.setFromEuler(this.euler.set(pitch,yaw,roll,'YXZ'))
  if(floor&&pitch>.057&&v>15.45){
   this.onGround=false;this.takeoffs++;this.vy=max(.8,v*sin(pitch));this.notify('已离地')
  }
  const horizontal=v*cos(pitch)
  let desired=v*sin(pitch)*ease(v,7,14)-6.8*(1-ease(v,6.5,14))-.5*(1-cos(roll))
  if(route&&!floor)desired=desired*.35+route.vy*.65
  this.vy=this.onGround?0:damp(this.vy,desired,route?8.1:4.94,h)
  this.stall=!this.onGround&&v<13.5
  const next=this.next.set(p.x-sin(yaw)*horizontal*h,p.y+this.vy*h,p.z-cos(yaw)*horizontal*h)
  if(next.x<x0+6||next.x>x1-6||next.z<z0+6||next.z>z1-6){
   return this.impact({name:'机体'},{type:'boundary',point:p},this.onGround)
  }
  const ground=this.terrain(next.x,next.z,next.y)
  if(this.onGround){
   if(abs(ground-this.ground)>.27)return this.impact({name:'起落架'},{type:'ground',point:next},true)
   next.y=ground+H
  }
  if(!this.sweep(next,this.pose,ground,h))return
  this.ground=ground
  this.v.subVectors(next,p).multiplyScalar(1/h)
  p.copy(next);q.copy(this.pose)
  this.pitch=pitch;this.yaw=yaw;this.roll=roll
  this.agl=p.y-ground
  this.direction.copy(north).applyQuaternion(q)
  this.wheelSpin=(this.wheelSpin+(this.onGround?v:0)*h/.214)%(2*PI)
 }
 sweep(next,pose,ground,h){
  const w=this.world,p=this.p,q=this.q
  const radius=5.12+this.speed*h
  const close=w.mayHit?.(next.x,next.y,next.z,radius)??true
  const low=next.y-ground<=5.4,gear=this.gear>.82
  const busy=low&&this.busy(next.x,next.y-1.227,next.z,radius,2.78)
  if(close||low||busy){
   for(const pr of this.probes){
    if(pr.gear&&!gear)continue
    const b=transform(pr.next,pr.at,pose,next),r=pr.r
    if(close){
     const a=transform(pr.prev,pr.at,q,p)
     const hit=w.cast(a,b,r,'airframe')
     if(hit){
      if(!pr.gear||hit.point.y>ground+.265||hit.normal?.y<.56){
       return this.impact(pr,hit,this.onGround)
      }
     }
    }
    if(busy&&this.busy(b.x,b.y-r,b.z,r+.06,2*r+.11)){
     return this.impact(pr,{type:'dynamic',point:b},this.onGround)
    }
    // Ground contacts for the body use the same terrain height samples as
    // walking. The actual struts resolve via their three contact patches below.
    if(low&&!pr.gear&&b.y-r<ground+.225&&b.y-r<this.terrain(b.x,b.z,b.y)-.01)
     return this.impact(pr,{type:w.water?.(b.x,b.z)?'water':'ground',point:b})
   }
  }
  if(!low)return true
  let clearance=Infinity,water=false
  for(const wh of wheels){
   const v=transform(this.a,wh,pose,next)
   const y=this.terrain(v.x,v.z,v.y+.3)
   clearance=min(clearance,v.y-y)
   if(v.y-y<.18&&w.water?.(v.x,v.z))water=true
  }
  if(water&&gear)return this.impact({name:'起落架'},{type:'water',point:next})
  if(this.onGround){
   // Pivot around the main wheels during rotation; never sink into the pitch.
   next.y+=max(0,-clearance)
   return true
  }
  if(gear&&clearance<=.0001&&this.vy<.06){
   const landing=this.vy>=-4.9&&this.speed<32&&abs(this.roll)<.246&&this.pitch>-.224&&this.pitch<.328
   if(!landing)return this.impact({name:'起落架'},{type:'ground',point:next})
   next.y-=clearance
   this.touch=.39;this.landings++;this.onGround=true;this.rotation=false
   this.vy=0;this.throttle=0;this.pitchTrim=0;this.gearDown=true
   if(this.approach)this.approach.stage='braking'
   this.notify(this.approach?'已接地 · 自动制动':'已接地 · 可制动滑行')
  }
  return true
 }
}
