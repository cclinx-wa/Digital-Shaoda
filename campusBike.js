// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f996ebc524541d75
import * as T from './three.module.js'
import {cityBike} from './cycle.js'
const {abs,min,max,cos,sin,atan2,hypot,exp}=Math
const clamp=(n,a,b)=>max(a,min(b,n))
const damp=(a,b,s,t)=>a+(b-a)*(1-exp(-t*s))
const wrap=a=>atan2(sin(a),cos(a))
export function playerBike({scene,kit,controls:c,camera,world,players,notify}){
 const root=new T.Group();root.visible=false;root.name='玩家 · 城市通勤车';scene.add(root)
 const bike=root.userData.bike=cityBike(root,1)
 const p=c.player,lens=new T.Vector3(),target=new T.Vector3(),arm=new T.Vector3()
 let active=false,yaw=0,speed=0,steer=0,bank=0,path=0,crank=0,cameraArm=1,halt=1,elapsed=0,angle=0,elevation=0
 let priorThird=true,blocked=0,collision=null,viewYaw=0,viewPitch=-.14
 const parts=[[.77,.188,.71],[-.606,.204,.76],[.285,.353,1.27],[-.147,.328,1.87]]
 // Share the adopted pose, never a proposed move. These four planar
 // footprints are reused across updates and are not extra scene objects.
 const traffic={at:{},person:{root},pace:0,probes:parts.map(([f,r,h])=>({f,r,h}))}
 function reserve(){
  if(!kit)return
  const t=traffic.at
  t.x=p.x;t.y=p.y;t.z=p.z;t.u=-sin(yaw);t.v=-cos(yaw)
  traffic.pace=speed
  for(const q of traffic.probes){
   q.x=t.x+t.u*q.f;q.z=t.z+t.v*q.f;q.y=t.y
  }
  kit.playerCycle=traffic
 }
 function probes(x,z,y,heading){
  const s=-sin(heading),k=-cos(heading)
  return parts.map(([f,r,h])=>{
   const u=x+s*f,v=z+k*f,Y=world.ground(u,v,y)
   return {x:u,z:v,y:Y,r,h}
  })
 }
 function can(x,z,y,h,from,record=false){
  const checks=probes(x,z,y,h),base=world.ground(x,z,y)
  for(const q of checks){
   if(!Number.isFinite(q.y)||abs(q.y-y)>.34||abs(base-q.y)>.32||!world.clear(q.x,q.y,q.z,q.r,q.h)||world.dynamic(q.x,q.y,q.z,q.r,q.h,from)){
    if(record)collision={x:q.x,y:q.y,z:q.z,r:q.r,kind:'车轮或车架'}
    return false
   }
  }
  // Sweep the upper body where a road polygon alone misses an overhang.
  if(world.mayHit(x,y+1,z,1.2)&&world.ceiling(x,y,z,.16)<y+1.72){
   if(record)collision={x,y,z,kind:'净高'}
   return false
  }
  return true
 }
 function mount(){
  if(active)return true
  if(!players?.ride||!c.grounded||c.roofWalk||c.flying||c.photo||c.screening||!can(p.x,p.z,p.y,c.yaw,p)){
   notify('请到开阔平坦的路面再上车');return false
  }
  c.resetMotion();priorThird=c.third;c.setThird(true)
  active=true;speed=steer=bank=crank=angle=blocked=path=elapsed=elevation=0;halt=1
  viewYaw=yaw=c.yaw;viewPitch=-.14;root.visible=true;cameraArm=1;collision=null
  update(0,{keys:new Set(),pad:{}})
  notify('单车　W 踩踏　A / D 转向　S 制动　B 下车')
  return true
 }
 function dismount(force=false){
  if(!active)return true
  let foot=null
  for(const d of [-.59,.59,-.94,.94,0]){
   const x=p.x+cos(yaw)*d,z=p.z-sin(yaw)*d,y=world.ground(x,z,p.y)
   if(abs(y-p.y)<.34&&world.clear(x,y,z,.345,1.78)&&!world.dynamic(x,y,z,.325,1.78,p)&&world.ceiling(x,y,z)>y+1.78){foot={x,y,z};break}
  }
  if(!foot&&!force){notify('旁边空间不足，向前挪一点再下车');return false}
  if(kit?.playerCycle===traffic)kit.playerCycle=null
  active=false;root.visible=false;players.unride(.016);speed=0
  c.setThird(priorThird);c.resetMotion()
  if(!force&&foot)c.teleport(foot.x,foot.z,{yaw,pitch:-.04,y:foot.y})
  return true
 }
 function update(dt,{keys,pad}){
  if(!active)return false
  elapsed+=dt
  const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')||pad.fast
  const gas=clamp((keys.has('KeyW')?1:0)+max(0,pad.z||0),0,1)
  const brake=keys.has('KeyS')||keys.has('Space')||keys.has('ControlLeft')||keys.has('ControlRight')||pad.z<-.2
  const turn=clamp(+keys.has('KeyA')-keys.has('KeyD')-(pad.x||0),-1,1)
  const n=max(1,Math.ceil(dt*90)),step=dt/n
  let actual=0
  for(let i=0;i<n;i++){
   const cruise=fast?8.6:5.46
   const acc=brake?-7.45:gas&&elapsed>.22?clamp((cruise-speed)*1.48,-1,3.5)*gas:-.49-speed*.097
   speed=clamp(speed+acc*step,0,8.6)
   steer=damp(steer,turn*(.562-.032*speed),9,step)
   const dist=speed*step
   const dyaw=steer*step*(1.08+min(3.1,speed*.74))
   if(dist<1e-6&&abs(dyaw)<1e-6)continue
   const next=yaw+dyaw,x=p.x-sin(next)*dist,z=p.z-cos(next)*dist
   const newY=world.ground(x,z,p.y)
   if(abs(newY-p.y)>.235||!can(x,z,p.y,next,p,true)){
    if(speed>.32)blocked++
    speed=0
    if(abs(dyaw)>0&&can(p.x,p.z,p.y,next,p))yaw=next
    break
   }
   p.set(x,newY,z);yaw=next;actual+=dist
  }
  reserve()
  path+=actual
  if(gas&&!brake)crank=(crank+actual*1.565)%(2*Math.PI)
  halt=damp(halt,speed<.4?1:0,8,dt)
  bank=damp(bank,clamp(steer*speed*.12,-.28,.28),7,dt)
  const front=world.ground(p.x-sin(yaw)*.597,p.z-cos(yaw)*.597,p.y),rear=world.ground(p.x+sin(yaw)*.448,p.z+cos(yaw)*.448,p.y)
  root.position.set(p.x,(front*.448+rear*.597)/1.045+.021,p.z)
  root.rotation.set(atan2(front-rear,1.045),yaw,bank,'YXZ')
  players.ride(root.position,yaw,path,crank,steer,bank,halt,dt,root,!c.third)
  angle=damp(angle,0,2.6,dt)
  elevation=damp(elevation,0,2,dt)
  viewYaw+=wrap(yaw+angle-viewYaw)*(1-exp(-10*dt))
  viewPitch=damp(viewPitch,(c.third?-.163:-.088)+elevation,11,dt)
  c.setView(viewYaw,viewPitch)
  lens.set(p.x,p.y+1.52,p.z);camera.position.copy(lens)
  if(c.third){
   arm.set(.49,.374,4.94).applyQuaternion(camera.quaternion)
   target.copy(lens).add(arm)
   let k=min(1,world.cameraEnd(lens,target,.2)/arm.length())
   cameraArm=min(k,damp(cameraArm,k,7.5,dt))
   if(cameraArm<.175)c.avatar.root.visible=false
   else camera.position.addScaledVector(arm,cameraArm)
  }else camera.position.addScaledVector(arm.set(0,0,-.26).applyQuaternion(camera.quaternion),1)
  return true
 }
 return {root,mount,dismount,update,get active(){return active},get yaw(){return yaw},get speed(){return speed},
  get stats(){return {active,speed,distance:path,crank,steer,bank,blocked,collision}},
  get probes(){return active?probes(p.x,p.z,p.y,yaw):null},
  look(x,y){angle=wrap(angle-x*.0031);elevation=clamp(elevation-y*.0031,-.73,.9)}}
}

