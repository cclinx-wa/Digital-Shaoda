// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 366b2add79cf0c33
// All endpoints below are in actor space, relative to the pelvis. Actors
// differ in shoulder height, shin and forearm lengths. No bone is scaled.
import {Vector3} from './three.module.js'
import {at,bend,basis,axes,drive,turn,resetRig} from './people.js'
const V=Vector3,X=new V(1,0,0),Y=new V(0,1,0)
const {sin,cos,max,min,PI,abs}=Math
const mix=(a,b,t)=>a+(b-a)*t
const tau=PI*2

// Elliptical pulling stroke with a submerged return when diving. At the
// surface a raised elbow leads a relaxed forward recovery above the water.
function stroke(l,s,shoulder,up,front,phase,driveStroke,depth){
 const {side}=l
 const pull=sin(phase),along=cos(phase),wide=.5-.5*cos(phase*2)
 const u=up.clone().multiplyScalar(.474*along)
 const reach=.328*max(0,pull)-(.252-.212*depth)*max(0,-pull)+.038
 u.addScaledVector(front,reach)
 u.x+=side*(.011+wide*(pull>0?.064:.211))
 const relax=shoulder.clone().add(new V(side*(.251+.118*sin(s.time*2.13+side*.27)),
  -.204+.048*cos(s.time*4.26),.232+.095*cos(s.time*2.13)))
 const p=relax.lerp(u.multiplyScalar(s.scale).add(shoulder),driveStroke)
 const pole=new V(side*.537,-.393,-.33).lerp(new V(side*.79,.61,-.58),driveStroke)
 return {p,pole}
}
// Stop each ankle on the approach surface before crossing the lip.
// A plant stays at a world-space point even during a moving camera turn.
function stepIn(ankle,s,side){
 const p=s.path,leg=p.arrival,{count,gait,drop,along,near,stride}=leg
 const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x))
 const j=min(count-1,Math.floor(gait)),i=side>0?0:1
 const last=j===count-1,moving=j%2===i
 const back=p.cap>leg.ground+.059?min(.022,leg.edge-.565):.022
 const fixed=step=>step<0?back:step===count-1?near:stride*(step+1)
 const head=fixed(j),tail=fixed(j-1)
 const lift=last&&p.cap>leg.ground+.06?max(0,min(1,(fixed(j-2)+.771-leg.edge)/.23)):0
 const delay=.021+.301*lift
 const swing=ease((gait-j-delay)/((last?.902:.957)-delay))
 let base=moving?mix(fixed(j-2),head,swing):tail
 let y=leg.ground+.079
 if(moving){
  const h=last?p.cap-leg.ground:0
  y+=(.098-min(.058,h*.189))*sin(PI*swing)
  if(last)y+=h*ease((gait-j)/.431)
 }
 if(last){
  // As the trailing leg comes past, keep the heel above the top
  // until it has actually cleared the edge.
  const advance=moving?ease((drop-.156)/.468):ease((gait-j-.77+drop*2.49)/1.031)
  const reach=moving?-.183:.183
  base=mix(base,along+reach,advance)
  if(!moving)y=mix(y,p.cap+.101,ease((gait-j-.785+drop*2.77)/.347))
  y+=(moving?.077:.092)*sin(PI*advance)
  const lower=ease((drop-(moving?.493:.291))/.333)
  y=mix(y,s.pivot.y-.714*s.scale,lower)
 }
 const k=new V(side*.117,y-s.pivot.y,min(.564,max(-.495,base-along)))
 ankle.lerp(k,1-ease((drop-.681)/.319))
}
// Footfalls relative to the same edge as the palms. During the pull,
 // the leading foot stays fixed in world coordinates while the pelvis
 // advances past it. The other ankle clears the coping in its own arc.
function stepOut(ankle,s,side){
 const p=s.path,t=min(1,p.age/p.span),lead=side>0
 const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x))
 const swing=lead?ease((t-.219)/.27):ease((t-.526)/.219)
 const stride=lead?ease((t-.729)/.154):ease((t-.866)/.134)
 const planted=p.edge+(lead?.058:min(.283,(p.distance-p.edge)*.53))
 const drag=max(-.431,min(-.114,p.edge-.658-p.along))
 const z=mix(mix(drag,planted-p.along,swing),p.distance-p.along+.028,stride)
 const footY=p.cap+.082-s.pivot.y
 const tuck=sin(PI*swing)
 const target=new V(side*(.121+tuck*.066),
   mix(-.701*s.scale,footY,swing)+tuck*(lead?.295:.321)+sin(PI*stride)*.106,
   min(.481,max(-.468,z)))
 const retiring=ease((t-.681)/.156)
 const y=s.floor(target.x,target.z)+.079
 target.y=mix(target.y,y+sin(PI*stride)*.094,retiring)
 ankle.lerp(target,ease((t-.083)/.187))
}
function handPose(l,weight,cycle,stroke,depth,plant){
 const {side,digits,hand}=l
 const from=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
 const sweep=.517*sin(cycle)-.266
 const along=new V(-side*.36,-.12,.9).lerp(new V(-side*.081,sweep,1),stroke)
 const over=new V(side,.105*cos(cycle),.13)
 if(plant){
  along.lerp(new V(-side*.192,-.112,1),plant)
  over.lerp(new V(side,0,.108),plant)
 }
 const to=axes(over,along)
 drive(hand,basis(hand).slerp(to.multiply(from.invert()).multiply(basis(hand)),weight))
 const curl=mix(.12+.063*sin(cycle)+depth*.075,.016,plant)
 for(let j=0;j<digits.length;j++)for(const finger of digits[j])
  drive(finger,turn(X,(curl+.017*j)*weight).multiply(basis(finger)))
}
export function swimPose(a,root,s){
 const {hips,spine,chest,head}=a.bones
 const {time:t,theta,swim,deep,moving,pace,heading,pivot,step,ballistic=0,climbing=0}=s
 const glide=moving*swim
 const strokeWeight=min(1,glide*1.48),walk=(1-swim)*moving
 const sc=a.scale
 const kick=theta*2.0
 s.scale=sc
 a.glance(t);a.restore();a.pose(0,0,t*.17,0);a.memo()
 root.position.copy(pivot);root.rotation.set(0,heading,0)
 const tilt=s.tilt
 const up=new V(0,cos(tilt),sin(tilt)),front=new V(0,-sin(tilt),cos(tilt))
 const turnBody=glide*(.255+.124*pace)*sin(theta-.39)
 const inhale=(1-deep)*sin(theta*.5+.485)*strokeWeight
 hips.position.set(0,0,0)
 hips.quaternion.premultiply(turn(X,tilt+.052*walk+.158*ballistic+.325*climbing))
 hips.rotateY(turnBody*.48+.062*sin(t*2.34)*(1-glide))
 spine.rotateX(-.109*strokeWeight+.142*climbing+.027*sin(2.23*t))
 chest.rotateY(turnBody*.72+.076*walk*sin(step))
 chest.rotateZ(s.bank*.107)
 head.rotateX(-min(.96,tilt*.779)+.112*deep+.043*sin(2.54*t)-.18*climbing)
 head.rotateY(.116*sin(1.41*t)+.421*inhale)
 head.rotateZ(-.325*inhale)
 resetRig(a.rig)
 for(const l of a.limbs){
  const {arm,hand,forearm,side,thigh,calf,foot,toe}=l
  const phase=theta+(side<0?PI:0),leg=kick+(side>0?PI:0)
  const gait=step+(side>0?0:PI),run=sin(gait)
  const lift=max(0,-cos(gait))*walk
  const floor=s.floor(side*.108,.212*run*walk)
  const y=max(-.846*sc,floor+.077+.159*lift)
  const ankle=new V(side*(.101+.045*climbing),y,.227*run*walk+.033)
  const hang=new V(side*(.164+.046*sin(leg)),-.689+.123*cos(leg),-.111+.197*sin(leg))
  const kickTarget=up.clone().multiplyScalar(-(.805-.066*cos(leg))*sc)
   .addScaledVector(front,(.136+.067*pace)*sin(leg)-.039)
  kickTarget.x=side*.106
  const flutter=max(strokeWeight,deep*(.858+.058*sin(leg)))
  ankle.lerp(hang.lerp(kickTarget,flutter),swim)
  ankle.lerp(new V(side*.129,-.599+side*.126,side*.259),ballistic)
  if(s.path?.arrival)stepIn(ankle,s,side)
  if(s.path&&!s.path.toward)stepOut(ankle,s,side)
  const ground=s.floor(ankle.x,ankle.z)
  const slope=swim<.4&&!s.path?Math.atan2(ground-s.floor(ankle.x,ankle.z+.159),.159):0
  const toeAngle=(1-swim)*Math.min(.36,Math.max(-.412,slope))+max(0,tilt+.951*flutter+.49*swim+.158*lift+.092*sin(leg)*swim)*(1-climbing*.819)
  const keep=s.floor(ankle.x,ankle.z+.173*cos(toeAngle))
  ankle.y=max(ankle.y,ground+.078,keep+.04+.17*sin(toeAngle))
  const knee=new V(side*.118,.031,1).lerp(front.clone().add(new V(side*.214,0,0)),flutter)
  bend(thigh,calf,foot,ankle,knee)
  drive(foot,turn(X,toeAngle).multiply(turn(Y,side*.072)).multiply(l.flat))
  toe.quaternion.copy(l.toeNeutral)
  if(l.mark)l.mark.visible=false

  const shoulder=at(arm)
  const line=stroke(l,s,shoulder,up,front,phase,strokeWeight,deep)
  const wrist=new V(side*(.269+.064*sin(t*2.8)),-.021+.181*lift,.154-run*.158*walk)
  wrist.lerp(line.p,swim)
  wrist.lerp(new V(side*.413,.212+.108*side,-.145),ballistic)
  if(climbing&&s.hold){
   wrist.lerp(s.hold(side),climbing)
   line.pole.lerp(new V(side*.721,.439,-.71),climbing)
  }
  wrist.y=max(s.floor(wrist.x,wrist.z)+mix(.12,.036,climbing),wrist.y)
  bend(arm,forearm,hand,wrist,line.pole)
  handPose(l,max(swim,climbing),phase,strokeWeight,deep,climbing)
 }
}
