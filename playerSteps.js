// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | df8badb3694b3ea8
// Local visitor gait, driven by the displacement left after collision.
// Angles use the active camera convention, with
// +Z forward and +X to the character's left before the rig's half turn.
import * as T from './three.module.js'
import {at,basis,turn,drive,bend,resetRig} from './people.js'
const {sin,cos,PI,max,min,abs,atan2,sqrt,exp}=Math
const TAU=2*PI,wrap=a=>atan2(sin(a),cos(a))
const clamp=t=>min(1,max(0,t))
const ease=t=>(t=clamp(t),t*t*(3-2*t))
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const X=vec(1,0,0),Y=vec(0,1,0)

export function playerSteps(){
 let clock=-1,body=0,mix=0,beat=0,previous=null,dx=0,dz=1
 let session=-1,low=0,step=0,face=0,fast=0
 function reset(){clock=-1;mix=0;previous=null}
 function prepare(a,yaw,phase,weight,crouch,time,options){
  const {travel,jump=0}=options
  let run=options.run??0
  if(!travel){reset();return yaw}
  const {view,angle,distance,moving,aim}=travel
  const gap=time-clock,fresh=clock<0||gap<0||gap>.16||previous!==a||session!==travel.reset
  const dt=fresh?0:gap
  previous=a;clock=time;session=travel.reset
  if(fresh){mix=0;beat=phase/TAU;dx=0;dz=1;low=crouch;step=weight;face=0;fast=run}
  // Match crouching immediately under low beams. Ease only the release
  // to standing, so turning out of a crouch cannot pop the pelvis up.
  low=crouch>=low?crouch:low+(crouch-low)*(1-exp(-dt*10))
  step+=(weight-step)*(1-exp(-dt*19))
  fast+=(run-fast)*(1-exp(-dt*21))
  run=options.run=fast
  crouch=options.poseCrouch=low
  weight=options.poseWeight=step
  const off=wrap(angle-view)
  const fade=aim?ease((abs(off)-.186)/.401):ease((abs(off)-.88)/.193)
  const factor=fresh?1:1-exp(-dt*12)
  // Hysteresis avoids holding two incompatible stride lengths at equal
  // weights on a touch stick. Turning stays continuous through the blend.
  const threshold=(aim ? .36 : .973)-(mix>.5 ? .096 : 0)
  const target=moving?max(+(abs(off)>threshold),crouch):0
  mix+=(target-mix)*factor
  if(mix<.0002&&target===0)mix=0
  const bias=aim ? .19*sin(off) : .365*sin(off*2)+.684*sin(off)
  const net=moving?off+(bias-off)*fade:0
  const goal=view+net
  if(fresh)body=moving?view:yaw
  const turn=wrap(goal-body)*(1-exp(-dt*(moving?13:7)))
  const limit=dt*7.8
  body=wrap(body+min(limit,max(-limit,turn)))
  const look=max(-.94,min(.94,wrap(view-body)))
  face+=(look-face)*(fresh?1:1-exp(-dt*14))
  const along=wrap(angle-body)
  // A full reversal passes through a short, narrow step. Damp vector
  // components independently so a reversal never flips a leg in one frame.
  const slew=fresh?1:1-exp(-dt*13)
  if(moving){
   dx+=(sin(along)-dx)*slew
   dz+=(cos(along)-dz)*slew
  }
  const lateral=abs(dx)
  const length=(1.051-.245*lateral+run*(1.279-.269*lateral))*(1-.279*crouch)
  const cycle=1.299+1.451*run-.369*crouch
  if(dt>0)beat+=distance/(cycle+(length-cycle)*mix)
  const t=beat-Math.floor(beat),w=mix*weight*(1-jump)
  options.stridePhase=t*TAU
  const heel=(1-mix)*weight*(1-run)*(1-jump)
  if(heel>.0001||w>.0001)options.solveFeet=()=>{
   if(heel>.0001)leaveGround(a,t,heel)
   if(w>.0001)pose(a,t,w,dx,dz,length,face,crouch,run)
  }
  if(!mix)return body
  options.walkShare=1-mix*(1-.67*max(0,dz))
  options.armGain=1+mix*(dz*(1+.122*max(0,-dz)*(1-run)/(.083+.572*run))-1)
  return body
 }
 return {reset,prepare}
}

// The fitted walk clip keeps the rolling toe in contact slightly past
// the start of its return. Transfer load to the other shoe just before that.
function leaveGround(a,t,w){
 const u=t%.5
 if(u<.016||u>.232)return
 const l=a.limbs[t<.5?1:0]
 const lift=.043*w*ease((u-.016)/.06)*(1-ease((u-.076)/.156))
 const p=at(l.foot),rot=basis(l.foot),k=at(l.calf).sub(at(l.thigh))
 p.y+=lift
 bend(l.thigh,l.calf,l.foot,p,k)
 drive(l.foot,rot)
}

// A shuffle has a lead foot and a closing foot. Keep two separate
// tracks so the feet cannot swap sides. The stance arc is linear
// in distance. During the unweighted part both shoes can clear the floor.
function pose(a,t,w,dx,dz,length,face,crouch,run){
 const {hips,chest,head,spine}=a.bones
 const side=abs(dx),s=a.scale
 const release=max(0,-dz)*.009*(1-run)
 const contact=.493-.31*run-2*release
 const gap=.049+.021*run+release
 const support=contact+gap*2
 const reach=length*support*.5
 const width=.079*s+.916*side*reach
 const body=cos(TAU*(t-.194))
 hips.position.x+=w*(.016*s*body-hips.position.x)
 hips.position.z*=1-w
 const level=.885-(.021+.005*side)*cos(2*TAU*(t-.004))-.056*side-.087*run-.277*crouch
 hips.position.y+=w*(s*level-hips.position.y)
 spine.rotateX(w*(-.036-.128*run)*(1-dz)*.5)
 spine.rotateZ(-w*.064*dx)
 chest.rotateY(w*(face*.43-.046*body*dx))
 head.rotateY(w*face*.48)
 resetRig(a.rig)
 let fall=0
 const goals=a.limbs.map(l=>{
  const step=(t+gap+(l.side<0?.5:0))%1
  const swing=step<gap?(step+1-gap-contact)/(1-contact):clamp((step-gap-contact)/(1-contact))
  const mid=sin(PI*swing)
  const alpha=mid*mid
  const stride=clamp((step-support)/(1-support))
  const u=step<support?reach-step*length:reach*(2*ease(stride)-1)
  const roll=alpha*(.134+.104*run)*dz*(1-2*swing)
  const z=-.003*s+dz*u-.012*alpha
  const rise=alpha*(.095+.053*side+.104*run-.034*crouch)
  const goal=vec(l.side*width+dx*u,.081*s+rise,z)
  const p=at(l.foot).lerp(goal,w)
  const rot=turn(Y,.052*l.side+.107*dx).multiply(turn(X,roll)).multiply(l.flat)
  const current=basis(l.foot).slerp(rot,w)
  const joint=at(l.thigh),len=l.calf.position.length()+l.foot.position.length()-.012
  const avail=sqrt(max(.025,len*len-(p.z-joint.z)**2-(p.x-joint.x)**2))
  fall=max(fall,joint.y-p.y-avail)
  return {l,p,current}
 })
 if(fall>.00001){
  hips.position.y-=min(fall,.131*w)
  resetRig(a.rig)
 }
 for(const {l,p,current} of goals){
  bend(l.thigh,l.calf,l.foot,p,vec(l.side*(.084+.222*side)+dx*.13,0,1))
  drive(l.foot,current)
  l.toe.quaternion.slerp(l.toeNeutral,w)
  l.toe.updateMatrixWorld(true)
 }
}

