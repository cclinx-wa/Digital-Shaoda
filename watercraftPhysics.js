// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 3538b135d5358feb
import {Vector3} from './three.module.js'
import {cutWidth} from './watercraftHull.js'
const {abs,max,min,exp,sin,cos,hypot,atan2,ceil,PI}=Math
const clamp=(v,a,b)=>max(a,min(b,v))
const damp=(x,y,f,dt)=>y+(x-y)*exp(-f*dt)
const V=Vector3
export function hullPoint(b,u,y,v,out=new V()){
 return out.set(u,y,v).applyMatrix4(b.frame.matrixWorld)
}
export function createBoatPhysics({water,world,kit,swans,motion}){
 const speed=b=>b.vx*cos(b.yaw)-b.vz*sin(b.yaw)
 const fixed=new V(),other=new V(),touch={}
 let draft=Infinity
 const metrics={sweeps:0,blocked:0,contacts:{},last:null,shallowSeconds:0,belowKeel:Infinity,distance:0,peak:0,strokes:0,deck:Infinity,depth:Infinity}
 // Check the complete ripple envelope (including rain) rather than
 // making a crest or trough at one gunwale trap the hull at rest.
 // Buoyancy, spray and the oar still use the instantaneous surface.
 const wave=.034
 function under(q){return q.level-wave-q.bed}
 function contact(q,r,below,top){
  touch.kind=null
  if(water.blocked(q.x,q.level-wave-below,q.z,r,top+below+2*wave,touch)){
   metrics.last={...touch,x:q.x,z:q.z,depth:q.depth}
   return touch.kind||(q.pier?'pier':'bridge')
  }
  if(q.ceiling<q.level+wave+top){
   metrics.last={name:q.bridge,kind:q.pier?'pier':'bridge',x:q.x,z:q.z,depth:q.depth}
   return metrics.last.kind
  }
  return null
 }
 const poles=[]
 for(let j=-10;j<=10;j++){
  const x=j*.457,width=cutWidth(x)
  for(const z of [-width,width])poles.push([x,z])
 }
 function fit(b,x,z,yaw,passenger=true,fold=b.fold||0){
  const c=cos(yaw),s=sin(yaw)
  const t=kit.clock.value
  const low=b.condition==='intact'?.147:.211
  draft=Infinity;metrics.sweeps++
  for(const [u,v] of poles){
   const X=x+c*u+s*v,Z=z-s*u+c*v
   const q=water.sample(X,Z,t)
   const tip=abs(u)>4.01
   const below=low*(tip?.611:1)
   const top=tip?.789:.421
   if(!q||q.edge<.041||q.limit&&q.edge<.201)return 'bank'
   if(under(q)<below)return 'shoal'
   draft=min(draft,under(q)-below)
   const blocked=contact(q,.076,below,top)
   if(blocked)return blocked
   if(kit.boatOverlap?.(X,q.surface-below,Z,.092,top+below,b))return 'skiff'
   if(q.id==='HX-LAKE'&&swans?.family.visible){
    for(const bird of swans.family.children)
     if((X-bird.position.x)**2+(Z-bird.position.z)**2<.561)return 'bird'
   }
   metrics.depth=min(metrics.depth,q.depth)
  }
  // Centreline joins the gunwale tests at the keel. Check the crown of
  // the seated rower independently, not with a 2 m wall over both ends.
  for(let j=-6;j<=6;j++){
   const u=j*.711,X=x+c*u,Z=z-s*u,q=water.sample(X,Z,t)
   if(!q||under(q)<low)return 'shoal'
   // A loaded hull settles 16 mm. Retain 2 mm of that allowance
   // for heave lag, and use the measured maximum of the bent rig.
   const height=passenger&&abs(j)<2?1.515-.524*fold-.014:abs(j)===6?.802:.421
   draft=min(draft,under(q)-low)
   const blocked=contact(q,abs(j)===6?.186:.389,low,height)
   if(blocked)return blocked
   if(passenger&&j===0)metrics.deck=min(metrics.deck,q.ceiling-q.surface)
  }
  return null
 }
 function sweep(b,x,z,yaw){
  const c=cos(yaw),s=sin(yaw),last=b.center
  const u0=cos(b.yaw),v0=sin(b.yaw)
  // No gross shore proxy here. A stone landing or an exposed beam can
  // block the hull even if it lies just inside the water polygon.
  for(const u of [-4.38,-2.41,.08,2.41,4.38]){
   const r=abs(u)>4?.125:abs(u)>2?.298:.383
   fixed.set(last.x+u*u0,.241,last.z-u*v0);other.set(x+c*u,.241,z-s*u)
   let hit=world.cast(fixed,other,r,'solid')
   if(hit&&hit.type!=='water'&&!hit.meta?.ground&&hit.point.y>.107)return 'masonry'
   if(abs(u)>.2)continue
   fixed.y=other.y=1.031-.318*(b.fold||0);hit=world.cast(fixed,other,.268,'solid')
   if(hit&&hit.type!=='water')return 'overhead'
  }
  return null
 }
 function steer(b,dt,control){
  const p=b.center,a=b.yaw,c=cos(a),s=sin(a),f=speed(b)
  let forward=f,across=s*b.vx+c*b.vz
  const powered=!!control&&b.condition!=='unfit'
  const throttle=powered?control.thrust:0
  const turn=powered?control.turn:0
  // Close to a shoal the loss of water under the keel increases
  // resistance well before actual grounding. An astern stroke can
  // still move the boat off the shelf, even from rest.
  const shallow=clamp(1-(b.clearance??1)/.276,0,1)
  if(shallow>0&&abs(f)>.057)metrics.shallowSeconds+=dt
  const drag=(b.condition==='chipped'?1.49:1)+2.84*shallow*shallow
  forward+=(throttle-(.286+.103*abs(f))*f*drag)*dt
  across*=exp(-dt*3.68)
  b.omega+=dt*(turn*(1+.14*min(3.2,abs(f)))-b.omega*(1.419+.66*abs(b.omega)))
  const ang=clamp(b.omega,-.753,.753)*dt
  b.vx=c*forward+s*across;b.vz=-s*forward+c*across
  if(hypot(b.vx,b.vz)<.007&&abs(b.omega)<.003&&!throttle&&!turn){
   b.vx=b.vz=b.omega=0;return
  }
  const dx=b.vx*dt,dz=b.vz*dt
  function pass(X,Z,yaw){
   const hit=fit(b,X,Z,yaw,!!control)||sweep(b,X,Z,yaw)
   if(hit)return hit
   b.clearance=draft
   metrics.belowKeel=min(metrics.belowKeel,draft)
   metrics.distance+=hypot(p.x-X,p.z-Z)
   p.x=X;p.z=Z;b.yaw=yaw;b.heading=yaw-PI/2
   return null
  }
  const blocked=pass(p.x+dx,p.z+dz,a+ang)
  if(!blocked){b.contact=null;metrics.peak=max(metrics.peak,hypot(b.vx,b.vz));return}
  b.contact=blocked;metrics.blocked++
  metrics.contacts[blocked]=(metrics.contacts[blocked]||0)+1
  // Try swinging the clear end around the end in contact. This gives the
  // long skiff room to turn off the quay with a stroke, without strafing.
  if(abs(ang)>.00002)for(const pivot of [-3.78,3.78]){
   const X=p.x+dx*.63+pivot*(c-cos(a+ang))
   const Z=p.z+dz*.63+pivot*(sin(a+ang)-s)
   if(!pass(X,Z,a+ang)){b.vx*=.95;b.vz*=.95;return}
  }
  b.omega*=.16
  if((abs(dx)+abs(dz)>.00005)&&!pass(p.x+dx,p.z+dz,a))return
  const bank=water.shore(p.x,p.z,5.45)
  if(bank){
   const inward=dx*bank.nx+dz*bank.nz
   const x=dx-inward*bank.nx,z=dz-inward*bank.nz
   if(hypot(x,z)>.0001&&!pass(p.x+x,p.z+z,a)){
    b.vx=.71*x/dt;b.vz=.71*z/dt;return
   }
  }
  b.vx=b.vz=0
 }
 function float(b,dt,pose){
  const {x,z}=b.center,c=cos(b.yaw),s=sin(b.yaw),t=kit.clock.value
  function sample(u,v){return water.surface(x+c*u+s*v,z-s*u+c*v,t)}
  const left=sample(0,-.485),right=sample(0,.485),front=sample(3.617,0),back=sample(-3.617,0),middle=sample(0,0)
  const dy=b.condition==='unfit'?-.141:b.condition==='chipped'?-.028:0
  const mean=(2*middle+left+right+front+back)/6+dy-(pose?.loaded||0)*.016
  const pitch=atan2(front-back,7.234)+(pose?.lean||0)*.006
  const roll=atan2(left-right,.97)+(pose?.lean||0)*.035+speed(b)*b.omega*.018
  b.vy+=((mean-b.center.y)*44-b.vy*9.42)*dt
  b.vr+=((roll-b.roll)*21-b.vr*5.73)*dt
  b.vp+=((pitch-b.pitch)*32-b.vp*7.14)*dt
  b.center.y+=b.vy*dt;b.roll+=b.vr*dt;b.pitch+=b.vp*dt
 }
 function updateHull(b,dt,pose){
  const n=max(1,ceil(dt/.0334))
  for(let i=0;i<n;i++){
   const step=dt/n
   if(!b.moored)steer(b,step,pose)
   float(b,step,pose)
  }
  b.frame.rotation.set(b.roll,b.yaw,b.pitch,'YXZ')
  b.frame.updateMatrixWorld(true)
  for(const line of b.lines)line()
  if(pose){
   const v=speed(b)
   if(abs(v)>.108)motion.trail(b.center.x,b.center.z,Math.sign(v)*cos(b.yaw),-Math.sign(v)*sin(b.yaw),v)
  }
 }
 // The courtyard skiff has to negotiate two low spans. Look far enough
 // ahead to bend before the top grip reaches a beam, also in reverse.
 // The through-test still rejects a low soffit, sill or support.
 function lowering(b,dt,ride){
  let low=false
  const {x,z}=b.center,c=cos(b.yaw),s=sin(b.yaw),f=speed(b)
  const front=1.54+max(0,f)*.771,back=-1.54-max(0,-f)*.771
  const n=ceil((front-back)/.695)
  for(let j=0;j<=n&&!low;j++){
   const t=back+(front-back)*j/n
   const q=water.sample(x+t*c,z-t*s,kit.clock.value)
   low=!!(q?.bridge&&!q.pier&&q.ceiling-q.level-wave<1.555)
  }
  ride.brace=low?1:max(0,(ride.brace||0)-dt*3.4)
  ride.fold=b.fold=clamp((ride.fold||0)+(ride.brace?2.13:-1.624)*dt,0,1)
 }
 function update(b,dt,input,ride){
  lowering(b,dt,ride)
  const power=max(abs(input.forward),abs(input.side))
  const active=power>.021
  const fast=input.fast?1:0
  ride.weight=damp(ride.weight,active?1:0,5.311,dt)
  ride.throttle=damp(ride.throttle,input.forward,6.16,dt)
  ride.steer=damp(ride.steer,-input.side,6.397,dt)
  if(active)b.moored=false
  const cycle=ride.cycle
  const rate=(.65+.196*fast)*(.61+.39*power)
  if(active||ride.weight>.016)ride.cycle=(cycle+dt*rate)%1
  if(ride.cycle<cycle){
   metrics.strokes++
   ride.strokes++
  }
  const push=max(0,sin(PI*(ride.cycle-.067)/.533))
  const strength=(1.01+.318*fast)*(1-.273*ride.fold)
  const thrust=(ride.throttle<0?3.917:6.058)*strength*push*ride.throttle
  const turn=2.369*strength*push*ride.steer+.018*thrust*ride.side
  const pose={thrust,turn,loaded:1,lean:ride.side*push*ride.weight}
  updateHull(b,dt,pose)
 }
 return {fit,speed,updateHull,update,metrics}
}
