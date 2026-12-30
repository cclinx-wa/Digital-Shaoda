// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f010d7769c6ea23f
import {Vector3,Quaternion,Euler,Matrix4} from './three.module.js'
import {gripHand} from './interactionGrip.js'
import {resetRig} from './people.js'
import {smooth,clamp01} from './interactionAnchors.js'
const V=Vector3,Q=Quaternion
const {sin,cos,max,min,abs,exp,hypot}=Math
const Y=new V(0,1,0),Z=new V(0,0,1)
const mix=(a,b,k)=>a+(b-a)*k
const makeQ=(yaw,pitch,roll)=>new Q().setFromEuler(new Euler(pitch,yaw,roll,'YXZ'))
const place=(frame,local)=>local.clone().applyQuaternion(frame.q).add(frame.p)
const damp=(v,target,dt)=>mix(v,target,1-exp(-13*dt))
// Solve only above the walking hips. Feet, jump arc, clothing and turn
// rate remain owned by the underlying player. No limb scaling is used.
export function upperBody(a,root,pose,t){
 const {chest,head,spine}=a.bones
 const {pitch,weight:w,yaw}=t
 const delta=Math.atan2(sin(yaw-root.rotation.y),cos(yaw-root.rotation.y))
 spine.rotateX(-.072*pitch*w)
 chest.rotateY(min(.669,max(-.669,delta-.149))*w)
 chest.rotateX((-.198*pitch+.111*t.zoom-.061*t.run-.127*t.crouch)*w)
 head.rotateY((.143+.072*sin(t.time*2.6))*w)
 head.rotateX((.028-.15*pitch+.095*t.crouch)*w)
 resetRig(a.rig)
 const inv=new Matrix4().compose(root.position,root.quaternion,root.scale).multiply(
  new Matrix4().compose(a.rig.position,a.rig.quaternion,a.rig.scale)).invert()
 const rotation=new Q().setFromRotationMatrix(inv).normalize().multiply(pose.q)
 const approach=new V(0,0,-1).applyQuaternion(rotation)
 const result=[]
 for(const l of a.limbs){
  const left=l.side>0,node=left?pose.model.nodes.LeftGrip:pose.model.nodes.RightGrip
  const p=place(pose,node.position).applyMatrix4(inv)
  const long=new V(0,1,-pose.model.def.lean[+left]).applyQuaternion(rotation)
  const elbow=new V(l.side*(left?.57+.91*abs(t.roll):.53),-.74,left?-.387:-.532)
  const error=gripHand(a,l,p,long,approach,left?.015:.016,1,elbow)
  result.push(error)
 }
 return result
}
export function handFrame(model,t,fold=0){
 const {hold:[x,d,h,bank]}=model.def
 const {pitch,yaw,run,crouch,time,zoom,kick,jump}=t,stow=1-smooth(t.weight)
 const lower=max(stow,fold),fill=t.filling
 const bob=sin(t.step)*run
 const elevation=min(1.03,max(-1.1,pitch))
 const offset=sin(2.05*time)*.003*(1-zoom)
 const retract=.031*run+.014*jump+.013*kick+.081*lower
 const pivot=t.player.clone()
 const gripHeight=1.572-.463*crouch-.057*run+.042*jump+(t.scale-1)*1.025+t.lift
  +(.068+.107*(h-.227))*(1-zoom)*(1-lower)*(1-crouch)*clamp01(1.22-abs(elevation)*1.65)
 pivot.y+=gripHeight
 const lateral=mix(x,.155,zoom)+.056*run+.042*jump+.065*lower+.012*bob+.041*fill
 const fwd=d-retract-.09*crouch-.033*zoom+.019*(1-lower)*(1-zoom)*(1-run)*(1-crouch)*clamp01(1.22-abs(elevation)*1.65)
 const dist=mix(h,.187,zoom)+.081*run+.17*lower+.068*fill
 const side=sin(elevation)
 const offsetY=side*fwd+offset+.014*bob-dist*cos(elevation*.78)
 const reach=max(.213-.063*lower,cos(elevation*.77)*fwd+min(.048,side*dist))
 const local=new V(lateral,offsetY,-reach)
 const p=local.applyAxisAngle(Y,yaw).add(pivot)
 const roll=mix(bank,.005,zoom)+.013*sin(1.7*time)+.038*bob+.45*lower+.32*fill
 const aim=mix(elevation,-1.321,lower)-.167*run-.138*jump+.033*kick+.022*t.charge+.115*fill
 const q=makeQ(yaw-.116*lower+.065*fill,aim,roll)
 return {p,q,model,roll,muzzle:place({p,q},model.nodes.Muzzle.position)}
}
export function equipmentPose({controls:c,camera,world}){
 let fold=0,previous=null,speed=0,stride=0,clock=0,results=[]
 const chest=new V(),near=new V()
 // Sweep the centre and outer sleeve from a protected shoulder position.
 // A blocked pose cannot emit, even during the folding transition.
 function obstructed(frame){
  const r=frame.model.def.id==='gale'?.118:.083
  const tail=new V(0,.108,frame.model.def.tail).applyQuaternion(frame.q).add(frame.p)
  const tip=frame.muzzle.clone().addScaledVector(Z.clone().applyQuaternion(frame.q),-.018)
  return world.cast(chest,tail,r*.75,'camera')||world.cast(tail,tip,r,'camera')
 }
 function draw(model,state,dt){
  const a=c.avatar,root=a.root
  if(!a.rig)return null
  const foot=c.player
  clock+=dt
  if(previous&&dt>0){
   const v=hypot(foot.x-previous.x,foot.z-previous.z)/dt
   speed=damp(speed,clamp01((v-1.45)/4.54),dt)
   stride+=min(7,v)*dt*3.21
  }
  previous=foot.clone()
  const t={...state,time:clock,player:foot,yaw:c.yaw,pitch:c.pitch,scale:a.scale,
   crouch:c.crouch,jump:+!c.grounded,run:speed*(1-.76*state.flow)*(1-state.zoom),
   step:stride,lift:min(.057,max(-.044,root.position.y-foot.y))}
  chest.copy(foot);chest.y+=1.42-.404*c.crouch
  const direct=handFrame(model,t)
  const obstacle=obstructed(direct)
  fold=obstacle?1:damp(fold,0,dt)
  const pose=fold>.002?handFrame(model,t,fold):direct
  pose.blocked=!!obstacle||fold>.19
  pose.clips=pose!==direct&&!!obstructed(pose)
  const first=!root.visible
  results=upperBody(a,root,pose,{...t,roll:pose.roll})
  if(first){
   // Match crouch to the actual head. A fixed drop to the walking
   // collision eye puts a rendered collar across the entire lens.
   const tilt=max(t.crouch,smooth((.105-t.pitch)/.686))
   near.set(0,-.048+min(0,a.scale-1)*.52,.099).applyQuaternion(camera.quaternion)
   near.multiplyScalar(smooth(t.weight)*(1-.83*fold)*(1-t.zoom))
   near.add(camera.position)
   if(tilt>0){
    const front=-sin(t.yaw),along=-cos(t.yaw)
    const head=a.bones.head.getWorldPosition(chest)
    const depth=(head.x-foot.x)*front+(head.z-foot.z)*along
    const advance=max(.143,depth+.111+.125*smooth((-t.pitch-.642)/.84))
    const level=max(foot.y+1.17,min(foot.y+1.69,head.y+.104))
    near.lerp(chest.set(foot.x+front*advance,level,foot.z+along*advance),tilt)
   }
   const wall=world.cast(camera.position,near,.043,'camera')
   if(wall)camera.position.lerp(near,clamp01((wall.distance-.013)/max(.001,near.distanceTo(camera.position))))
   else camera.position.copy(near)
  }
  pose.first=first;pose.cameraGap=pose.p.distanceTo(camera.position)
  model.group.position.copy(pose.p)
  model.group.quaternion.copy(pose.q)
  model.group.visible=!pose.clips
  model.group.updateMatrixWorld(true)
  return pose
 }
 return {draw,get grip(){return results},reset(){fold=speed=stride=0;previous=null;results=[]}}
}
