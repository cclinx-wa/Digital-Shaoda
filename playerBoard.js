// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 5ad4d7cf6f4eebf3
// SX-01 access animation. The floor, step, access treads, cockpit rim,
// seat and pedal coordinates below are local metres from tools/aircraft/build.py.
// Keep this layer on the actual skinned player and the normal game clock.
import * as T from './three.module.js'
import {flightPose} from './players.js'
import {at,basis,bend,drive,turn,curl,resetRig} from './people.js'
const {min,max,abs,sin,cos,PI,atan2}=Math
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const X=v(1),Y=v(0,1),Z=v(0,0,1),flip=v(-1,1,-1)
const sat=t=>max(0,min(1,t)),mix=(a,b,t)=>a+(b-a)*t
const smooth=(x,a,b)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const wrap=x=>atan2(sin(x),cos(x))
const ground=-1.245
export const boardingSeconds=4.52
export function canopyAngle(t,first=0){
 // Remote entry skips the first steps. Open the lid sooner so the
 // shoulder can reach the same clearance before the pilot steps up.
 return (.627+.522*smooth(t,first,first?1.895:2.39))*(1-smooth(t,4,boardingSeconds))
}

// Monotone Hermite interpolation preserves a planted shoe between equal keys.
// Next to the wing, individual coordinates stop at different times.
function sample(data,t){
 let i=0
 while(i<data.length-2&&data[i+1][0]<t)i++
 const a=data[i],b=data[i+1],c=data[i-1],d=data[i+2]
 const dt=b[0]-a[0],u=sat((t-a[0])/dt),s=u*u*(3-2*u)
 const blend=(x,y)=>x*y>0?2*x*y/(x+y):0
 const p=[]
 for(let k=1;k<a.length;k++){
  const slope=(b[k]-a[k])/dt
  const m=c?blend(slope,(a[k]-c[k])/(a[0]-c[0])):0
  const n=d?blend(slope,(d[k]-b[k])/(d[0]-b[0])):0
  p.push(mix(a[k],b[k],s)+u*(1-u)*dt*((1-u)*m-u*n))
 }
 return p
}

// Positive X in a key is outboard, mirrored for a right-side dismount.
// Joint axes stay those of the source rig. A left shoe is never mirrored.
export function boardingPath(a,side,spot,heading=0){
 const x=abs(spot.x),z=spot.z,base=spot.y
 const size=a.scale,d=(size-.955)*.89
 const ankle=.089*size
 const rest=base+.89+d
 const course=atan2(x-.912,z-1.51)
 const facing=course+wrap(side*heading-course)
 const foot=(out,k,u,h=0,angle=course)=>{
  const r=out?.105:-.105
  return [k,mix(x,.898,u)+r*cos(angle),mix(base,ground,u)+ankle+h,mix(z,1.705,u)-r*sin(angle),angle,0]
 }
 const hip=[
  [0,x,rest,z,facing,.036],[.135,x,rest-.031,z,mix(facing,course,.48),.113],
  [.33,mix(x,.909,.272),mix(base,ground,.272)+.85+d,mix(z,1.699,.272),course,.16],
  [.545,mix(x,.909,.616),mix(base,ground,.616)+.877+d,mix(z,1.699,.616),course,.159],
  [.83,.963,-.403+d,1.701,.411,.213],
  [1.08,.947,-.387+d,1.667,.284,.404],
  [1.26,.908,-.322+d,1.591,.22,.481],
  [1.49,.842,.027+d,1.349,.181,.603],
  [1.735,.812,.275+d,1.003,.101,.515],
  [1.93,.811,.297+d, .915,.095,.514],
  [2.15,.81,.467+d,.627,.066,.416],
  [2.38,.831,.61+d,.383,.165,.333],
  [2.6,.84,.61+d,.205,.321,.372],
  [2.84,.729,.614+d,.104,.745,.419],
  [3.06,.645,.569+d,.065,.791,.514],
  [3.26,.448,.475+d*.7,.047,.498,.573],
  [3.48,.263,.439+d*.5,side<0?.051:.059,.313,.56],
  [3.64,.125,.378+d*.35,.079,.091,.504],
  [3.83,.045,.247+d*.2,.077,.051,.423],
  [4.06,.009,.068,.055,.011,.33],
  [4.28,0,-.015,.04,0,.08],[boardingSeconds,0,-.015,.04,0,.08]
 ]
 const tread=-.217+.019+ankle
 const outer=[
  foot(true,0,0,0,facing),foot(true,.133,.07,.102,mix(facing,course,.79)),foot(true,.3,.418),
  foot(true,.51,.418),foot(true,.662,.711,.111,mix(course,.32,.5)),foot(true,.836,1,0,.268),
  foot(true,1.255,1,0,.268),
  [1.43,1.007,-.805,1.642,.31,.54],
  [1.62,.923,-.409,1.312,.18,.497],[1.737,.825,-.073,1.012,.219,.067],
  [1.884,.755,tread,.642,.162,-.164],[2.297,.755,tread,.642,.162,-.164],
  [2.453,.872,.027,.412,.327,.008],[2.678,.881,-.139+ankle,.127,.53,-.068],
  [3.225,.881,-.139+ankle,.127,.53,-.068],[3.374,.782,.119,.077,.52,.125],
  [3.517,.568,.456,-.095,.47,-.093],[3.744,.283,.294,-.232,.247,-.312],
  [3.894,.186,.09,-.219,.022,.24],[4.025,.159,-.086,-.337,.014,.466],[4.131,side>0?.159:.145,-.219,-.455,0,-.07],[4.28,.125,-.384,-.537,0,-.78],
  [boardingSeconds,.125,-.384,-.537,0,-.78]
 ]
 // The port console is wider at the forward end of the throttle rail.
 const port=side>0?.028:0
 const inner=[
  foot(false,0,0,0,facing),foot(false,.249,0,0,mix(facing,course,.8)),
  foot(false,.41,.365,.114,course),foot(false,.554,.804,0,.616),
  foot(false,.822,.804,0,.616),[1.029,.722,-.794,1.476,.173,-.193],
  [1.172,.685,-.434,1.329,.111,-.098],
  [1.26,.681,-.588+ankle,1.224,.056,0],
  [1.93,.681,-.588+ankle,1.224,.056,0],
  [2.056,.711,-.074,1.164,.08,.178],[2.204,.693,.068,.662,.11,.045],
  [2.436,.722,-.143+ankle,.221,.074,-.09],[2.583,.722,-.143+ankle,.221,.074,-.09],
  [2.783,.663,.275,.078,.245,.034],[2.922,.478,.412,-.084,.27,-.05],
  [3.14,.104,.335,-.098,.186,-.06],[3.357,-.199+port,.195,-.11,.075,.074],
  [3.583,-.212+port,.047,-.265,0,.375],[3.712,-.187+port*.69,-.065,-.36,0,.47],[3.842,-.165,-.227,-.471,0,-.171],[4.115,-.125,-.384,-.537,0,-.78],
  [boardingSeconds,-.125,-.384,-.537,0,-.78]
 ]
 return {hip,outer,inner,side}
}

const handrail=[
 [.976,.634,.39,1.21],[1.34,.623,.298,1.032],[1.77,.567,.251,.803],[2.24,.563,.228,.224],
 [2.66,.588,.24,-.149],[3.024,.545,.239,-.33],[3.37,.216,.385,-.273],
 [3.61,-.226,.43,-.216],[4,-.382,.224,-.233],[4.35,-.163,.191,-.383]
]
const brace=[
 [2.21,.665,.315,.235],[2.84,.616,.216,.286],[3.53,.551,.225,.176],
 [3.851,.551,.467,.014],[4.051,.422,.463,-.116],[4.35,.184,.218,-.376]
]
export function boardingPose(a,seat,path,t,clock=0){
 const {side}=path,frame=seat.parent
 const [x,y,z,heading,bow]=sample(path.hip,t),yaw=heading*side
 const anchor=v(x*side,y,z)
 const {bones,limbs,rig,root}=a
 const seated=smooth(t,3.86,4.32)
 const toRig=p=>p.sub(anchor).applyAxisAngle(Y,-yaw).multiply(flip)
 let pilot
 if(seated){
  flightPose(a,clock,seat,frame.getObjectByName('Stick'))
  pilot=Object.values(bones).map(b=>[b,b.quaternion.clone()])
 }
 a.restore();a.pose(0,0,clock*.16,.1);a.memo()
 const {hips,spine,head,chest}=bones
 hips.position.set(0,0,0)
 hips.rotateX(bow*.36)
 spine.rotateX(bow*.58)
 chest.rotateX(bow*.16)
 chest.rotateY(side*.145*smooth(t,.63,1.32)*(1-smooth(t,3.32,4.05)))
 head.rotateX(.1-bow*.5+.22*smooth(t,1,2.24)*(1-smooth(t,3.49,4.04)))
 head.rotateY(side*.182*smooth(t,.6,1.25)*(1-smooth(t,3.04,3.84)))
 resetRig(rig)
 for(const l of limbs){
  const outer=l.side!==side
  const [fx,fy,fz,angle,pitch]=sample(outer?path.outer:path.inner,t)
  const target=toRig(v(fx*side,fy,fz))
  const lift=outer?0:smooth(t,.92,1.104)*(1-smooth(t,1.32,1.72))
  const sill=(outer?0:.335)*smooth(t,1.997,2.131)*(1-smooth(t,2.613,2.848))
  const wide=(outer?.168+((side>0?.405:.246)+.035*smooth(t,4.097,4.143))*smooth(t,4.034,4.127):side>0?.41:.437)*smooth(t,3.323,3.585)*(1-smooth(t,4.16,4.393))
  const pole=lift+smooth(t,2.74,3.65)
  bend(l.thigh,l.calf,l.foot,target,v(l.side*(.131+wide-sill-.44*lift+.11*smooth(t,.86,1.19)*(1-pole)),.96*pole,1-.49*pole))
  drive(l.foot,turn(Y,angle*side-yaw).multiply(turn(X,pitch)).multiply(l.flat))
  l.toe.quaternion.copy(l.toeNeutral)
  const {arm,forearm,hand,shoulder}=l
  const sway=(outer?1:-1)*.31*sin(t*11.95)*(1-smooth(t,.55,1.03))
  const old=basis(arm)
  drive(shoulder,turn(Z,-l.side*.168).multiply(basis(shoulder)))
  drive(arm,turn(X,.16+sway-bow*.32).multiply(turn(Z,l.side*.051)).multiply(old))
  drive(forearm,turn(X,-.229-min(.11,sway)).multiply(basis(forearm)))
  const load=outer?smooth(t,1.688,2.67):smooth(t,.654,1.28)
  if(load>.0001){
   const [hx,hy,hz]=sample(outer?brace:handrail,t)
   const wrist=at(hand).lerp(toRig(v(hx*side,hy,hz)),load)
   bend(arm,forearm,hand,wrist,v(l.side*(outer?.65:mix(-.685,.274,smooth(t,1.45,1.94))),-.398,-1))
  }
  curl(l,.29+load*.596)
  if(l.mark)l.mark.visible=false
 }
 if(pilot)for(const [b,q]of pilot)b.quaternion.slerp(q,seated)
 root.position.copy(anchor).applyMatrix4(frame.matrixWorld)
 root.quaternion.copy(frame.quaternion).multiply(turn(Y,yaw))
 root.visible=true
 for(const q of a.satchels||[])q.visible=false
 root.updateMatrixWorld(true)
}

// Leave the actual walk and flight controllers in charge. When an input
// takes over, reveal the normal camera and player from that very frame.
// No second scene, renderer, timer, saved control state or replacement avatar.
export function aircraftPassage({aircraft,players,controls:c,camera,renderer,world}){
 let state=null,overlay=null
 const up=v(0,1),lens=new T.Matrix4()
 function capture(){return {position:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov}}
 function uncover(){
  if(!overlay)return
  const {pos,q,fov,root,base,view,visible,covered}=overlay
  camera.position.copy(pos);camera.quaternion.copy(q)
  camera.fov=fov;camera.updateProjectionMatrix()
  root.position.copy(base);root.quaternion.copy(view);root.visible=visible
  for(const [o,b] of covered)o.visible=b
  overlay=null
 }
 function cancel(){
  if(!state)return
  uncover()
  state.canopy.rotation.x=aircraft.parked?.627:0
  state.canopy.updateMatrixWorld(true)
  const previous=state
  state=null;renderer.shadowMap.needsUpdate=true
  return previous
 }
 function start(inward,point=null,from=null,previous=null){
  cancel()
  const frame=aircraft.frame,seat=aircraft.seat,a=players?.character
  // The procedural fallback has no boarding rig. Flight itself stays available.
  if(!frame||!seat?.parent||!a?.bones)return
  frame.updateWorldMatrix(true,true)
  const canopy=frame.getObjectByName('Canopy')
  if(!canopy)return
  const loc=point&&frame.worldToLocal(point.clone())
  const side=loc?.x>0?1:-1
  const full=loc&&loc.z>1.41&&abs(loc.x)>1.1&&loc.z<3.08&&abs(loc.x)<3.34&&abs(loc.y-ground)<.14
  // For a remote summon the establishing cut already takes us to the sports
  // field. Only play the climb, without an invented walk across the map.
  const spot=full?loc:v(side*2.44,ground,2.14)
  const first=full?0:.866
  const path=boardingPath(a,side,spot,full?c.yaw-aircraft.stats.yaw:side)
  const cockpit=inward?aircraft.view===1:
   from&&from.position.distanceToSquared(v(0,.676,.071).applyMatrix4(frame.matrixWorld))<.28
  const reverse=previous&&previous.inward!==inward&&previous.data===a.data&&previous.seat===seat&&
   previous.spot.distanceToSquared(spot)<.01
  state={inward,first,path:reverse&&previous.first===first?previous.path:path,spot,from,cockpit,
   data:a.data,canopy,seat,time:reverse?previous.time:inward?first:boardingSeconds,
   lidFrom:reverse?previous.lidFrom:first,
   foot:inward?null:c.player.clone(),yaw:c.yaw,pitch:c.pitch,third:c.third}
 }
 function tick(dt){
  if(!state)return
  const {inward,first,data,path,seat,canopy,foot,yaw,pitch,third}=state
  const frame=seat.parent,a=players.character,root=a.root
  if(data!==a.data||!frame||c.flying||c.photo||c.screening||
     (inward?(!aircraft.active||!aircraft.stats.onGround||aircraft.speed>.4):
     (!aircraft.parked||aircraft.damaged||foot.distanceToSquared(c.player)>.0001||
      abs(c.yaw-yaw)+abs(c.pitch-pitch)>.014||c.third!==third))){
   cancel();return
  }
  const t=state.time+=min(.08,max(0,dt))*(inward?1:-1)
  if(t<=first&&!inward||t>=boardingSeconds&&inward){cancel();return}
  const covered=[]
  for(const q of a.satchels||[])covered.push([q,q.visible])
  for(const l of a.limbs)if(l.mark)covered.push([l.mark,l.mark.visible])
  overlay={pos:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov,root,
   base:root.position.clone(),view:root.quaternion.clone(),visible:root.visible,covered}
  canopy.rotation.x=canopyAngle(t,state.lidFrom)
  canopy.updateMatrixWorld(true)
  boardingPose(a,seat,path,t,t)
  // Start behind the step, then move forward to keep the hands visible
  // as the pilot clears the sill. The landing camera stays outside the wing.
  const pan=smooth(t,1.36,3.887),side=path.side
  const target=v(side*mix(1.06,0,smooth(t,1.83,3.933)),mix(-.07,.364,smooth(t,.85,1.994)),mix(1.32,0,smooth(t,1.482,3.255)))
  const offset=v(side*mix(5.353,4.162,pan),mix(1.244,1.402,pan),mix(4.208,-1.411,pan))
  target.applyMatrix4(frame.matrixWorld)
  offset.applyMatrix4(frame.matrixWorld)
  const delta=offset.clone().sub(target)
  const obstruction=world.cast(target,offset,.12,'camera')
  if(obstruction&&obstruction.distance>1.03&&obstruction.distance<delta.length())
   offset.copy(target).addScaledVector(delta,(obstruction.distance-.182)/delta.length())
  const approach=first===0?smooth(t,0,.771):1
  const depart=smooth(t,state.cockpit?3.661:3.335,boardingSeconds)
  const amount=approach*(1-depart)
  const from=state.from
  if(from&&(inward?approach<1:depart>0)){
   camera.position.copy(from.position);camera.quaternion.copy(from.q);camera.fov=from.fov
  }
  // Blend the points of regard in world space so the framing still follows
  // the pilot while the camera swings out to its normal trailing position.
  const cabin=state.cockpit&&depart>0
  const fromFoot=!third&&approach<1
  const dist=max(cabin?2.24:.741,target.distanceTo(camera.position))
  const focus=v(0,0,-dist).applyQuaternion(camera.quaternion).add(camera.position).lerp(target,amount)
  // A first-person view can point away from the step. Interpolating
  // the look-at points in this case can pass the lens and flip the view.
  if(fromFoot)focus.copy(target)
  camera.position.lerp(offset,amount)
  if(cabin)camera.position.y+=4.526*amount*(1-amount)
  const look=new T.Quaternion().setFromRotationMatrix(lens.lookAt(camera.position,focus,up))
  camera.quaternion.slerp(look,fromFoot?min(1,Math.sqrt(amount)*1.1):smooth(amount,0,.093))
  const fov=2*Math.atan(Math.tan(.365)*max(1,.89/camera.aspect))*180/PI
  camera.fov=mix(camera.fov,fov,amount);camera.updateProjectionMatrix()
  // Keep a first-person camera clear of the head as it leaves/enters
  // the cockpit. At ground level the walking camera has the same constraint.
  if(cabin&&amount<.132||fromFoot&&camera.position.distanceToSquared(root.position)<1.09)root.visible=false
  renderer.shadowMap.needsUpdate=true
 }
 return {start,cancel,uncover,tick,capture,get active(){return !!state},
  get status(){return state&&{inward:state.inward,time:state.time,port:state.path.side<0,from:state.first}}}
}

