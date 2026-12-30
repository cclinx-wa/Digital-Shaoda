// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | cc59372c7a58b3a4
// A distance-clocked climb. Contacts spend the supporting half of the
// stride at a constant height / azimuth. The aiming rig uses +Z forward.
import * as T from './three.module.js'
import {at,basis,bend,drive,turn,axes,resetRig} from './people.js'
import {barkDistance,barkTop,onStem,onLimb,heelClearance} from './treeAnchors.js'

const {sin,cos,PI,min,max,abs,atan2,floor}=Math
const v=(...q)=>new T.Vector3(...q),X=v(1,0,0),Y=v(0,1,0)
const sat=x=>max(0,min(1,x))
const ease=x=>(x=sat(x),x*x*(3-2*x))
const arm=(angle)=>v(cos(angle),0,sin(angle))
function gait(distance,length,phase){
 const t=distance/length+phase,f=t-floor(t),lift=ease((f-.53)/.47)
 return {shift:(lift-f+.265)*length,off:sin(lift*PI)}
}
function toRig(p,anchor,yaw){
 return p.sub(anchor).applyAxisAngle(Y,PI-yaw)
}
function section(ride,y,angle){
 // A broad body follows a smooth portion of the leader. Hands and toes
 // below still sample the individual ridges, not this averaged radius.
 const q=onStem(ride.axis,y),out=arm(angle)
 const low=onStem(ride.axis,y-.065),high=onStem(ride.axis,y+.065)
 const r=.54*q.r+.23*(low.r+high.r)
 return q.multiplyScalar(.54).addScaledVector(low,.23).addScaledVector(high,.23).addScaledVector(out,r)
}
export function holdPosition(ride,lift,angle){
 const y=ride.ground+lift
 // Measure both pelvis and chest. The offset is relative to actual bark,
 // so the weight can follow a crooked leader or the heel of a buttress.
 const low=section(ride,y+.78,angle),high=section(ride,y+1.3,angle)
 const out=arm(angle)
 const p=low.lerp(high,.49).addScaledVector(out,.363)
 // Keep the face clear when a leaning leader curves back towards us.
 const cheek=section(ride,y+1.488,angle)
 let clearance=p.clone().sub(cheek).dot(out)
 if(ride.tree.other){
  const opposite=ride.other?ride.tree.stem:ride.tree.other
  const q=onStem(opposite,y+1.42)
  const delta=p.clone().sub(q)
  const side=abs(delta.x*out.z-delta.z*out.x)
  if(side<q.r+.134)clearance=min(clearance,delta.dot(out)-q.r)
  // The merged heel of a fork is considerably wider than either minor
  // radius. Blend out the extra chest room once the head clears it.
  const split=ride.tree.paths[2][0].y
  p.addScaledVector(out,.062*ease(1-abs(split-y-1.521)/.643))
 }
 if(clearance<.348)p.addScaledVector(out,min(.121,.348-clearance))
 p.y=y
 return {p,yaw:atan2(cos(angle),sin(angle))}
}
export function branchPosition(entry,branch,s){
 const path=branch.path,p=onLimb(path,s)
 // Use a shoe-length chord through a bend. Segment-local yaw and slope
 // jump abruptly at a knot even though the visible branch is continuous.
 const a=onLimb(path,max(0,s-.108)),b=onLimb(path,min(path.at(-1).arc,s+.108))
 const run=Math.hypot(a.x-b.x,a.z-b.z)
 const slope=atan2(b.y-a.y,run),yaw=atan2(a.x-b.x,a.z-b.z)
 p.y+=p.r/max(.56,cos(slope))
 const surface=barkTop(entry,branch.k,p,min(.195,max(.085,p.r*1.47)))
 if(surface!=null)p.y=surface
 return {p,yaw,slope,surface}
}
// The walk rig already knows which vertices support each shoe. Store
// their fitted offsets once, using the neutral animation and each avatar's
// own bind pose. Heel heights vary substantially between the two fits.
const contacts=new WeakMap()
function prepareSoles(a){
 if(contacts.has(a))return
 resetRig(a.rig)
 const skin=a.figures[0],points=(a.data.support||[]).map(i=>
  skin.getVertexPosition(i,v()).applyMatrix4(skin.matrixWorld))
 const feet={}
 for(const l of a.limbs){
  const ankle=at(l.foot),other=at(a.limbs.find(q=>q!==l).foot)
  const sole=points.filter(p=>p.distanceToSquared(ankle)<p.distanceToSquared(other)).map(p=>p.clone().sub(ankle))
  if(!sole.length)sole.push(v(.009*l.side,-.081,.092),v(0,-.068,.178),v(0,-.064,-.049))
  feet[l.side]=sole
 }
 contacts.set(a,feet)
}
function sole(l,a){
 const tall=a.scale>.98
 return v(.011*l.side,tall ? -.083 : -.079,tall ? .046 : .042)
}
function branchFoot(ride,frame,l,a){
 const b=ride.branch,k=ride.distance,side=l.side
 const stride=gait(k-b.start,.326,side>0 ? .07 : .57)
 let s=max(b.start-.027,min(b.end+.036,k+.042*side+stride.shift))
 let f=branchPosition(ride.e,b,s)
 for(let j=0;j<3&&f.surface==null;j++){
  s=(s+k)*.5;f=branchPosition(ride.e,b,s)
 }
 const yaw=f.yaw-frame.yaw
 const orientation=turn(Y,yaw+side*.042).multiply(turn(X,-f.slope))
 const p=toRig(f.p,frame.p,frame.yaw)
 p.x+=side*min(f.p.r*.403,.041)
 p.sub(sole(l,a).applyQuaternion(orientation))
 // Resolve heel, ball and toe separately on the upper face. A single
 // ankle-height sample would sink the shoe into a rising elbow.
 let support=-Infinity
 for(const offset of contacts.get(a)[side]){
  const point=offset.clone().applyQuaternion(orientation).add(p)
   .applyAxisAngle(Y,frame.yaw+PI).add(frame.p)
  const y=barkTop(ride.e,b.k,point,.135)
  if(y!=null)support=max(support,y-point.y)
 }
 p.y+=stride.off*.079*frame.motion+.003+(Number.isFinite(support)?max(-.089,min(.119,support)):0)
 return {p,orientation}
}
function gripContact(ride,frame,l,a,foot,trim=0){
 const side=l.side,phase=(side>0)!==foot ? .069 : .569
 const {angle,lift,startAngle}=ride
 const phaseY=gait(lift,foot ? .41 : .456,phase)
 const phaseX=gait((angle-startAngle)*.34,.218,phase)
 const stride=phaseY.shift
 const release=frame.motion*max(phaseY.off*frame.vertical,phaseX.off*frame.lateral)
 const t=frame.transfer
 const height=foot ? .296 : 1.459
 const rise=t>0?ride.landing.p.y-ride.hold.p.y:0
 const stepUp=foot?rise*.728*ease(t/.487+side*.036):min(.224,rise*.18)*ease(t/.183)
 const y=ride.ground+lift+height*a.scale+stride+stepUp+trim
 const stem=onStem(ride.axis,y)
 const half=foot ? .099 : .133
 const wrap=Math.asin(min(foot ? .67 : .91,half/max(.077,stem.r)))
 const theta=angle+wrap*side+phaseX.shift/.34
 const out=arm(theta),r=barkDistance(ride.e,stem,out,stem.r,0)
 const contact=stem.addScaledVector(out,r)
 const target=toRig(contact,frame.p,frame.yaw)
 const phi=theta-angle
 const normal=v(sin(phi),0,-cos(phi))
 if(foot){
  // The heel turns out and the toe bears on the bark. Correct with the
  // fitted trainer length instead of positioning the ankle on the surface.
  const shoe=turn(Y,-side*.198).multiply(turn(X,-.394))
  const tip=v(side*.013,-.055,a.scale>.98 ? .194 : .175).applyQuaternion(shoe)
  target.addScaledVector(normal,.012+release*.105).sub(tip)
  if(!trim&&frame.hold>.91){
   const hip=at(l.thigh),reach=l.calf.position.length()+l.foot.position.length()-.014
   if(hip.distanceTo(target)>reach){
    for(const shift of [.052,.107,.164,.217,.264,.317]){
     const higher=gripContact(ride,frame,l,a,true,shift)
     if(hip.distanceTo(higher.p)<reach)return higher
    }
   }
  }
  return {p:target,orientation:shoe,normal,release}
 }
 // Index above pinky, palm tangent to the inner side of the trunk.
 const tangent=v(side*cos(phi),.17,side*sin(phi)).normalize()
 // Tilt the index-to-pinky axis with a sloping contact patch. At a
 // swollen fork a vertical hand would push its opposing thumb inside.
 function depth(h){
  const q=onStem(ride.axis,h)
  return q.dot(out)+barkDistance(ride.e,q,out,q.r,0)
 }
 const slope=max(-.79,min(.79,(depth(y+.055)-depth(y-.055))/.11))
 const up=Y.clone().addScaledVector(normal,slope).normalize()
 target.addScaledVector(normal,.043+.092*release).addScaledVector(tangent,-.062*a.scale)
 return {p:target,tangent,normal,up,release}
}
// A single point on a round bole is insufficient at a swollen base or
// beside a crotch. Refine the wrist against the width of the actual hand
// after solving the curl. The toe sweep accounts for the shoe width too.
function surfaceGap(ride,frame,point,r){
 const p=point.applyAxisAngle(Y,frame.yaw+PI).add(frame.p)
 const q=onStem(ride.axis,p.y)
 const delta=p.sub(q),len=delta.length()
 if(!len||abs(delta.y)>.025)return Infinity
 return len-barkDistance(ride.e,q,delta.divideScalar(len),q.r,0)-r
}
function adjustFoot(ride,frame,l,a,goal){
 let gap=Infinity
 for(const offset of contacts.get(a)[l.side]){
  if(offset.z<.104)continue
  const p=offset.clone().applyQuaternion(goal.orientation).add(goal.p)
  gap=min(gap,surfaceGap(ride,frame,p,0))
 }
 const d=max(-.019,min(.084,.006-gap))
 goal.p.addScaledVector(goal.normal,d*(1-goal.release))
}
// Pivot about the ball of a planted foot, without shifting the toe's
// support ring. Reject any alternative that would overextend the leg.
function heelTurn(ride,frame,l,a,goal){
 if(!ride.e.template.geometry||ride.e.template.geometry.woodRings||goal.release>.62)return
 const rot=goal.orientation,hip=at(l.thigh)
 const tip=v(.01*l.side,-.065,a.scale>.98 ? .184 : .17)
 const pivot=tip.clone().applyQuaternion(rot).add(goal.p)
 const reach=l.calf.position.length()+l.foot.position.length()-.003
 const gap=(q,ankle,z)=>heelClearance(ride.e,v(0,-.048,z).applyQuaternion(q).add(ankle)
   .applyAxisAngle(Y,frame.yaw+PI).add(frame.p))
 const depth=(q,p)=>min(gap(q,p,-.026),gap(q,p,.034))
 let best=depth(rot,goal.p)
 if(best>=.051)return
 const angle=.642*ease((.051-best)/.046)*(1-ease(goal.release/.62))
 let change=null
 for(const dy of [angle*l.side,-angle*l.side]){
  const q=turn(Y,dy).multiply(rot)
  const ankle=pivot.clone().sub(tip.clone().applyQuaternion(q))
  if(hip.distanceTo(ankle)>reach)continue
  const g=depth(q,ankle)
  if(g>best+.002){change={q,ankle};best=g}
  if(best>=.054)break
 }
 if(change){
  goal.orientation=change.q
  goal.p=change.ankle
  adjustFoot(ride,frame,l,a,goal)
 }
}
function adjustPalm(ride,frame,l,goal,pole){
 let gap=Infinity
 for(const row of l.digits){
  const first=at(row[0]),middle=at(row[1]),last=at(row[2])
  gap=min(gap,surfaceGap(ride,frame,first,.021),
   surfaceGap(ride,frame,middle.clone(),.015),
   surfaceGap(ride,frame,last.clone(),.011),
   surfaceGap(ride,frame,last.lerp(middle,-.67),.009))
 }
 for(const b of l.thumb)if(b)gap=min(gap,surfaceGap(ride,frame,at(b),.014))
 const d=max(-.022,min(.076,.004-gap))*(1-goal.release)*ease((frame.hold-.82)/.18)
 if(abs(d)>.002){
  const q=basis(l.hand)
  const next=at(l.hand).addScaledVector(goal.normal,d)
  bend(l.arm,l.forearm,l.hand,next,pole)
  drive(l.hand,q)
 }
}
function reach(l,target){
 const origin=at(l.shoulder),toward=target.clone().sub(origin)
 const arm=at(l.arm).sub(origin),s=arm.length(),d=toward.length()
 const len=l.hand.position.length()+l.forearm.position.length()-.007
 if(!s||!d)return
 toward.normalize();arm.normalize()
 const dot=arm.dot(toward),want=min(1,(s*s+d*d-len*len)/(2*d*s))
 if(dot>=want)return
 const dir=arm.clone().addScaledVector(toward,-dot).normalize()
 dir.multiplyScalar(Math.sqrt(max(0,1-want*want))).addScaledVector(toward,want)
 drive(l.shoulder,new T.Quaternion().setFromUnitVectors(arm,dir).multiply(basis(l.shoulder)))
}
function palm(l,{tangent,up},weight){
 const {hand,digits,side}=l
 const before=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
 const aim=axes(up.clone().lerp(Y,1-weight),tangent)
 const q=basis(hand)
 drive(hand,q.clone().slerp(aim.multiply(before.invert()).multiply(q),weight))
 for(const row of digits)for(const [k,joint] of row.entries()){
  const angle=[.212,.254,.132][k]
  drive(joint,turn(Y,-side*angle*weight).multiply(basis(joint)))
 }
}
export function climbPose(actor,root,frame,ride){
 const a=actor
 const {p,yaw,hold,rest,motion,time,landing,air,step,approach}=frame
 const {hips,spine,chest,head}=a.bones
 const phase=ride.lift/.435*PI*2+.395
 const sway=motion*sin(phase),breathe=sin(2.23*time)
 const fromBranch=rest>0&&ride.branch
 root.position.copy(p);root.rotation.set(0,yaw,0,'YXZ')
 a.restore();a.pose(0,0,0,0);a.memo();a.glance(time)
 prepareSoles(a)
 hips.position.set(
  hold*(.029*sway+.006*sin(1.27*time))+rest*.014*sin(3.6*time),
  a.scale*(.934-.129*hold-.151*rest-.084*air-.287*landing-.097*step+.017*hold*motion*cos(phase*2)),
  -.022*hold-.049*rest-.069*landing)
 hips.rotateX(.058+hold*(.164+.026*motion*cos(phase))+.103*rest+.251*landing+.07*air)
 hips.rotateY(.076*hold*sway)
 spine.rotateX(.026+hold*(.082+.011*breathe)+.123*landing+rest*.023)
 chest.rotateY(-hold*(.145*sway+.023*sin(1.4*time))+.049*rest*sin(time*2.63))
 chest.rotateZ(-hold*.052*sway+rest*.047*sin(time*2.32))
 head.rotateX(-.067-.367*hold-.121*step+.059*rest-.192*frame.pitch+.016*breathe)
 head.rotateY(frame.look*.44+.063*hold*sin(time*.715)+rest*.084*sin(time*.666))
 resetRig(a.rig)
 for(const l of a.limbs){
  const {thigh,calf,foot,arm,forearm,hand,shoulder,side}=l
  const ankle=v(side*(.102+.053*landing),.082*a.scale+air*(.153+.06*side),-.018-air*.154)
  const orientation=new T.Quaternion()
  let stretch=0
  if(approach){
   const leg=gait(approach.distance,.642,side>0 ? .069 : .569)
   ankle.addScaledVector(approach.direction,leg.shift*approach.weight)
   ankle.y+=leg.off*.112*approach.weight
  }
  if(hold>0){
   const goal=gripContact(ride,frame,l,a,true)
   if(hold>.9){adjustFoot(ride,frame,l,a,goal);heelTurn(ride,frame,l,a,goal)}
   const take=ease((hold-.22)/.78)
   ankle.lerp(goal.p,take)
   orientation.slerp(goal.orientation,take)
   stretch=take
  }
  if(fromBranch){
   const goal=branchFoot(ride,frame,l,a)
   const take=ease((rest-.195+side*.057)/.756)
   ankle.lerp(goal.p,take);orientation.slerp(goal.orientation,take)
  }
  ankle.y+=step*(side<0 ? .165 : .059)
  const pole=v(side*(.12+.79*stretch),.024,1-.346*stretch)
  bend(thigh,calf,foot,ankle,pole)
  drive(foot,orientation.multiply(l.flat))
  drive(shoulder,turn(Y,-side*(.049+.211*hold)).multiply(basis(shoulder)))
  const balance=rest+air*.714
  const wrist=v((.221+.386*balance+.056*step)*side,.895*a.scale+.335*balance+.063*side*sin(time*2.61)*balance,.109+.086*rest+.18*landing)
  if(approach)wrist.z+=side*.126*cos(approach.distance/.642*PI*2)*approach.weight
  const goal=hold>0&&gripContact(ride,frame,l,a,false)
  if(goal)wrist.lerp(goal.p,ease(hold*1.21))
  const poleArm=()=>v(side*(.472+.236*hold),-.991,-.595)
  reach(l,wrist)
  bend(arm,forearm,hand,wrist,poleArm())
  if(goal){
   palm(l,goal,ease(hold*1.15))
   if(hold>.82)adjustPalm(ride,frame,l,goal,poleArm())
  }
 }
}
