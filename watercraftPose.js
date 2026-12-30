// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 60855766e47a953f
import * as T from './three.module.js'
import {resetRig,turn,bend,drive} from './people.js'
import {gripHand} from './interactionGrip.js'
import {smooth,clamp01} from './interactionAnchors.js'
const {sin,cos,PI,sqrt,min,max}=Math
const V=T.Vector3,Q=T.Quaternion,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
const across=turn(Y,PI/2),ahead=turn(Y,-PI/2)
const hullSpace=v=>new V(v.z,v.y,-v.x)
const mix=(a,b,k)=>a+(b-a)*k
export function paddleFrame(ride){
 const {cycle:f,weight:w,side,fold=0}=ride
 const ahead=cos((f-.067)*PI*2)*(ride.throttle<-.18?-1:1)
 const power=sin((f-.067)*PI*2)
 const recover=max(0,-power)
 const reach=ahead*w
 const sweep=ride.steer*w
 // During ducking, carry the T-handle forward around the path of the face.
 const arc=4*fold*(1-fold)
 const rise=.711+.131*w-.104*w*max(0,power)+.066*recover*w
 const port=mix(.047-.055*w+.021*sweep*side,.046,fold)+.012*arc
 const top=new V(-side*port,mix(rise,.43+.038*recover-.033*power*w,fold),
  mix(.444+.061*reach,.867+.024*reach,fold)+.052*arc)
 // Limit the shaft angle by the tangent to the near gunwale. Use
 // the widest section and a margin around the rail and shaft.
 const z=mix(.187+.247*reach-.374*w,-.381+.129*reach,fold)-.084*arc
 const radial=sqrt(max(0,1-z*z)),lift=top.y-.016,span=.557-port
 const angle=Math.atan2(lift,span)-Math.asin(.06/Math.hypot(lift,span))
 const tip=mix(.012,.027-.194*power+.028*sweep*side,w)
 // At the end of a turn the blade, not just the slim shaft, can
 // approach the rail. Keep its widening shoulder outside the hull.
 const sweepLimit=sqrt(max(0,radial*radial-.612*.612))
 const depth=min(radial*sin(angle),sweepLimit,(top.y+.295-tip)/1.6)
 const down=new V(-side*sqrt(max(0,radial*radial-depth*depth)),-depth,z)
 const up=down.clone().negate()
 const across=new V().crossVectors(up,Z).normalize()
 const normal=across.clone().cross(up).normalize()
 const orient=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(across,up,normal))
 return {top,lower:top.clone().addScaledVector(down,mix(.477+.056*w,.327,fold)-.044*arc),tip:top.clone().addScaledVector(down,1.6),
  up,across,normal,orient,reach,power,side}
}
export function positionPaddle(b,frame,k){
 const oar=b.paddle
 if(!oar)return
 const q=across.clone().multiply(frame.orient)
 const at=hullSpace(frame.top).add(b.seat)
 if(k<1){
  oar.position.lerpVectors(rideStore(b).position,at,k)
  oar.quaternion.slerpQuaternions(rideStore(b).quaternion,q,k)
 }else{
  oar.position.copy(at);oar.quaternion.copy(q)
 }
 oar.updateMatrixWorld(true)
}
function rideStore(b){
 return b.gripStart??={position:b.paddle.position.clone(),quaternion:b.paddle.quaternion.clone()}
}
export function rowPose(a,root,b,r,phase,seat,pivot,heading){
 const k=clamp01(seat),m=sin(PI*k),fold=r.fold||0,f=phase.reach*(1-.81*fold)
 a.seated(r.time,.36,.73,.255,.73,false,false)
 const {hips,spine,chest,head}=a.bones
 root.position.copy(pivot)
 root.quaternion.copy(b.frame.quaternion).multiply(ahead)
 if(k<1)root.quaternion.slerp(turn(Y,heading),1-k)
 hips.position.set(0,mix(.926*a.scale,a.scale<.977?.12:.115,k),-.031*k-.079*m)
 hips.rotateX(.112*k*m+.366*fold)
 spine.rotateX((.075+.13*f)*k+.239*m+.534*fold)
 chest.rotateX(.263*fold)
 chest.rotateY(phase.side*mix(.037,-.185-.024*f,r.weight)*k)
 chest.rotateZ(phase.side*.174*k)
 head.rotateX(-.134*f-.076*k-.303*fold)
 head.rotateY((.142-.036*f)*phase.side+.168*sin(.76*r.time))
 resetRig(a.rig)
 r.grip=[0,0]
 for(const l of a.limbs){
  const {side,thigh,calf,foot,toe}=l
  const active=side===-phase.side
  const z=mix(.032+side*.116*sin(7.2*r.time),.604+side*.042,k)
  const left=new V(side*.125,mix(.084,-.137,k)+.186*m*max(0,sin(5.21*r.time)*side),z)
  bend(thigh,calf,foot,left,new V(.166*side,.336,1))
  drive(foot,turn(Y,side*.089).multiply(l.flat));toe.quaternion.copy(l.toeNeutral)
  if(l.mark)l.mark.visible=false
  if(k<=.01)continue
  const goal=active?phase.lower:phase.top
  const axis=active?phase.up:phase.across.clone().multiplyScalar(-side)
  const along=active?phase.normal:new V(.11*side,.213,.94)
  r.grip[active?1:0]=gripHand(a,l,goal,axis,along,active?.0155:.014,k,
   active?new V(side*.554,-.36,-.632):new V(side*.82,-.34,.863))
 }
}
export function rowSplash({water,kit,sound,motion},ride,b,frame,dt){
 if(!b.paddle)return
 const tip=new V(0,-1.6,0).applyMatrix4(b.paddle.matrixWorld)
 const height=water.surface(tip.x,tip.z,kit.clock.value)
 const wet=tip.y<height
 ride.tip=tip.toArray()
 if(!ride.wet&&wet&&ride.weight>.27){
  sound('paddle',tip,.773);motion.splash(tip.clone().setY(height),.551,15,b.vx*.18,b.vz*.18)
  ride.splashes++
 }
 if(ride.wet&&!wet&&ride.weight>.26)motion.splash(tip,.316,9)
 if(wet&&ride.weight>.16&&(ride.tap-=dt)<=0){
  motion.touch(tip.x,tip.z,.53);ride.tap=.164
 }
 ride.wet=wet
}
