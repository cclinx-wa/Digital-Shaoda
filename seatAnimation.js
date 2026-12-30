// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c1aa5be85fc5e1b5
// Shared by the walking, rest and boat controllers. All IK is solved in
// people.js's +Z-forward pose space and uses the fitted bone lengths.
import * as T from './three.module.js'
import {at,axes,basis,bend,drive,resetRig,turn} from './people.js'
import {smooth,clamp01} from './interactionAnchors.js'
const V=T.Vector3,UP=new V(0,1,0)
const {sin,cos,PI,abs,min,max}=Math

function paper(){
 const prose=[
  ['树人湖早记','　清早走下桥，湖面刚','起了风。白墙的倒影先','抖了一下，接着，半座','亭子都碎了。','','　岸边有人在读书。她','用手按住一页，让风把','另一页翻了过去。'],
  ['一支木桨','　穿过球场，沿着柳树','向南走。木舟还在原处，','船头系着一小截褪色的','棉绳。','','　我把木桨伸进水里。','只划了一下，桥洞里就','传来了两声回响。']
 ]
 function sheet(n){
  const [title,...lines]=prose[n]
  const page=document.createElement('canvas');page.width=768;page.height=1024
  const g=page.getContext('2d');g.scale(2,2)
  const inner=n?0:384
  const shade=g.createLinearGradient(inner,0,n?46:338,0)
  shade.addColorStop(0,'#dbd0b4');shade.addColorStop(1,'#fff9e9')
  g.fillStyle=shade;g.fillRect(0,0,384,512)
  g.fillStyle='#8e532c';g.fillRect(44,50,8,30)
  g.font='700 32px "Microsoft YaHei",sans-serif';g.fillStyle='#102c31';g.fillText(title,68,76)
  g.fillRect(44,97,292,2);g.fillStyle='#091917'
  g.font='600 27px "Microsoft YaHei",sans-serif'
  lines.forEach((line,i)=>g.fillText(line,49,142+i*36,287))
  g.fillStyle='#7f6c50';g.font='20px serif';g.textAlign='center';g.fillText('·   0'+(n+6)+'   ·',192,475)
  const texture=new T.CanvasTexture(page);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return new T.MeshStandardMaterial({map:texture,roughness:.96,color:0xe7e5db})
 }
 const book=new T.Group();book.name='随身读本 · 水乡札记'
 const cover=new T.MeshStandardMaterial({color:0x244d52,roughness:.8})
 const edges=new T.MeshStandardMaterial({color:0xe9dcbb,roughness:.94})
 for(const sign of [-1,1]){
  const half=new T.Group();half.rotation.z=sign*.165;book.add(half)
  for(const [w,h,d,y,m] of [[.143,.004,.204,0,cover],[.139,.014,.198,.009,edges]]){
   const shell=new T.Mesh(new T.BoxGeometry(w,h,d),m)
   shell.position.set(sign*w*.5,y,0);shell.castShadow=true;shell.receiveShadow=true;half.add(shell)
  }
  const face=new T.Mesh(new T.PlaneGeometry(.136,.195).rotateX(-PI/2).rotateY(PI),sheet(sign>0?0:1))
  face.position.set(.07*sign,.0163,0);half.add(face)
 }
 return book
}
// Keep the hands above the working surface as the torso lowers. The
// current garment and arm length still determine the actual reach.
function softenFingers(digits,side,weight){
 const bendAxis=new V(1,0,.24*side).normalize()
 for(const row of digits)for(const [i,b] of row.entries()){
  drive(b,turn(bendAxis,weight*(i===0?.179:.04)).multiply(basis(b)))
 }
}
function placeHands(a,q,t,weight,base,lower,read,plan,through){
 // Wrist thickness includes the cuff. Give the forearm room to move
 // across the edge and let the fingers settle only after the turn.
 const cuff=a.data.id.startsWith('standing')?.040:a.data.id.startsWith('cedar')?.0451:.038
 const hover=.082+.021*smooth((q.work.top-q.top-.326)/.059)
 // Lift over the leading edge as the book clears a crowded desk.
 const high=smooth((q.work.top-q.top-.36)/.026)
 const y=q.work.top-base+hover+(cuff-hover)*lower+.0006*sin(t*1.7)+.005*high+(plan ? .052*read*(1-read) : 0)
 for(const {side,arm,forearm,hand,digits} of a.limbs){
  const pad=side>0?plan?.left:plan?.right
  const wrist=pad?new V(pad.span*side,y+pad.lift+.069*(1-lower),pad.reach*lower+.124*(1-lower)):new V(.159*side,y,.27)
  if(through)wrist.lerp(new V(.136*side,.992,.168),through)
  const prev=basis(hand)
  bend(arm,forearm,hand,at(hand).lerp(wrist,weight),new V((plan ? .14+.612*lower : .752)*side,.128,-.449))
  const from=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
  const aim=axes(new V(-side,.204,-.265),new V(-side*.242,-.201,.967))
  drive(hand,prev.slerp(aim.multiply(from.invert()).multiply(basis(hand)),weight))
  softenFingers(digits,side,weight*(1-read))
 }
}
// Let each palm follow the thigh after the feet have found their floor.
// The near knee rises higher than the far one on a low stone bench.
function lapHands(a,weight,read){
 if(weight<=0)return
 for(const {side,arm,forearm,hand,digits,thigh,calf} of a.limbs){
  const hip=at(thigh),knee=at(calf)
  const slope=(knee.y-hip.y)/max(.21,knee.z-hip.z)
  const wrist=hip.lerp(knee,.413)
  wrist.x+=side*.016
  wrist.y+=(a.scale<.977?.140:.1535)*Math.hypot(1,slope)-.007*slope-(side<0?.003:0)
  const prev=basis(hand)
  bend(arm,forearm,hand,at(hand).lerp(wrist,weight),new V(.667*side,-.016,-.682))
  const from=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
  const aim=axes(new V(-side,.184,-.244),new V(-side*.241,slope*.87-.083,.967))
  drive(hand,prev.slerp(aim.multiply(from.invert()).multiply(basis(hand)),weight))
  softenFingers(digits,side,weight*(1-read))
 }
}
function readPose(a,t,weight,seat,book,work,plan){
 const rise=(work?max(.374,work+.134):.335)+.013*sin(2.25*t)+max(0,.415-seat)*.55,reach=(plan?.reach??.357)+.011*cos(t*.9)
 book.position.set(.003,seat+rise+(plan?.rise||0),reach);book.rotation.x=-.58+.026*sin(t*1.61)-.20*(1-smooth((reach-.266)/.081))
 book.scale.setScalar(max(.001,weight))
 for(const l of a.limbs){
  const {side,arm,forearm,hand,digits}=l
  const relative=(x,y,z)=>new V(x*side,y,z).applyQuaternion(book.quaternion).add(book.position)
  const wrist=relative(.172,.009,-.107)
  // Ease the elbow from its actual rest plane. Keeping the reading pole
  // at tiny weights used to twist the wrist just as it met a high desk.
  const initial=basis(hand),pole=new V(side*.49,-.38,-.61)
  if(weight<.38){
   const shoulder=at(arm),axis=at(hand).sub(shoulder).normalize()
   const radial=at(forearm).sub(shoulder)
   radial.addScaledVector(axis,-radial.dot(axis)).normalize()
   pole.lerp(radial,1-smooth(weight/.38))
  }
  const target=at(hand).lerp(wrist,weight)
  if(work){
   const arc=4*weight*(1-weight)
   target.y+=(plan?.raised?.13:.074)*arc
   // Let the fingertips clear the lip of a keyboard before moving inward.
   const clear=smooth(weight/.068)*(1-smooth(weight/.224))
   target.y+=.014*clear
   const pad=side>0?plan?.left:plan?.right
   if(pad?.span>.216)target.x+=side*.009*clear
   target.z-=.054*arc
  }
  bend(arm,forearm,hand,target,pole)
  const from=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
  const to=book.quaternion.clone().multiply(axes(new V(side*.78,.158,.549),new V(-side*.596,-.076,.788)))
  drive(hand,initial.slerp(to.multiply(from.invert()).multiply(basis(hand)),weight))
  if(l.thumb[0]&&l.thumb[2]){
   const [thumb,,end]=l.thumb
   const goal=relative(.138,.032,-.091).sub(at(thumb)).normalize()
   const rotation=new T.Quaternion().setFromUnitVectors(at(end).sub(at(thumb)).normalize(),goal)
   drive(thumb,basis(thumb).slerp(rotation.multiply(basis(thumb)),weight))
  }
  const axis=new V(1,0,0).applyQuaternion(book.quaternion)
  for(const row of digits)for(const joint of row)drive(joint,turn(axis,-weight*.094).multiply(basis(joint)))
 }
}
export function restAnimator({world,env}){
 const snapshots=new WeakMap()
 let book=null,read=0,copy=null
 // The full actor is hidden at eye height. Keep one instance of the same
 // pages in that lens only, reusing the real skinned pose and book texture.
 function pages(){
  if(!book?.parent)return null
  if(!copy){copy=book.clone();copy.matrixAutoUpdate=false}
  book.updateWorldMatrix(true,false)
  copy.matrix.copy(book.matrixWorld)
  copy.matrixWorldNeedsUpdate=true
  return copy
 }
 // Aim at the angular midpoint of the actual open pages. A book lifted
 // over a mug is closer to the eyes than one resting above the knees.
 // Ignore the unfolding scale and allow for breathing without oscillation.
 function pageFrame(eye,yaw){
  if(!book?.parent||read<.086)return null
  book.updateWorldMatrix(true,true)
  const c=cos(yaw),s=sin(yaw),point=new V(),corners=[]
  let low=0,high=-PI
  for(const half of book.children){
   const page=half.children.at(-1)
   const pos=page.geometry.attributes.position
   for(let j=0;j<pos.count;j++){
    point.fromBufferAttribute(pos,j).applyMatrix4(page.matrix).applyMatrix4(half.matrix)
    point.multiplyScalar(1/read).applyMatrix4(book.matrixWorld).sub(eye)
    const front=-s*point.x-c*point.z,side=c*point.x-s*point.z
    const angle=Math.atan2(point.y,front)
    low=min(low,angle);high=max(high,angle)
    corners.push([side,point.y,front])
   }
  }
  const pitch=max(-1.474,min(-.472,(low+high)*.5+.027))
  const cp=cos(pitch),sp=sin(pitch)
  let width=0,height=0
  for(const [side,y,front] of corners){
   const depth=max(.086,y*sp+front*cp-.022)
   width=max(width,(abs(side)+.004)/depth)
   height=max(height,(abs(y*cp-front*sp)+.016)/depth)
  }
  return {pitch,width,height}
 }
 function putAway(){book?.removeFromParent();read=0}
 function pose(a,c,q,yaw,w,dt,t,reading,plan,phase){
  const seat=q.top-c.y
  a.seated(t,.53,.798,seat,.68,false,false)
  const {bones,limbs}=a,{hips,spine,chest,head}=bones
  const f=smooth(w),motion=sin(PI*f)
  if(f<1){
   if(!snapshots.has(a))snapshots.set(a,Object.values(bones).map(b=>[b,b.position.clone(),b.quaternion.clone()]))
   const freeze=snapshots.get(a)
   for(const [b,p,quat] of freeze){p.copy(b.position);quat.copy(b.quaternion)}
   a.restore();a.pose(0,0,t*.13,0);a.memo()
   for(const [b,p,quat] of freeze){b.position.lerp(p,f);b.quaternion.slerp(quat,f)}
   hips.position.z-=(q.work?.012:.086)*motion
   spine.rotateX((q.work?.145:.35)*motion)
   chest.rotateX(.12*motion)
  }
  // Seated denim and the two cover cuts have different thicknesses.
  // Keep the thighs on top of the front slat. On higher seats the
  // knees follow the pelvis, the heel rises and the shoe rolls to toe
  // contact. On tall stools the lower leg can finally hang free.
  const short=a.scale<.977
  const high=q.tier==='pitch'?.016:q.tier?0:max(0,seat-(short?.429:.446))
  const low=clamp01((.4-seat)/.285)
  const fit=q.tier?(short?.011:.006)+clamp01((seat-.455)/.046)*.021-low*.017
   +(q.tier==='pitch'?.011:q.tier==='north'?-.007:0)
   :(short?.0057:.0058)-low*.017-clamp01((.408-seat)/.072)*.0085+clamp01((.258-seat)/.14)*.006
  if(q.work){
   const stride=smooth(phase/.443)*(1-f)
   if(q.work.rail&&short)hips.position.z+=.024*stride
   else hips.position.z-=(q.work.rail ? .02 : .058)*stride*(short?.45*clamp01((.238-(q.work.bottom-q.top))/.011):1)
   hips.position.y-=.043*stride*(short?0:1)
  }
  // Soft seats are deeper than the flat campus planks. Support the
  // distal thigh at the front seam while keeping the back near the pad.
  const soft=q.sofa?(q.sofa.elevation>.064?-.0045:q.sofa.hall?.011:q.sofa.table?.gap<.653?.009:.016)-(short?.003:0):0
  hips.position.y+=f*(fit+soft+(q.work?.rail ? .003 : 0))-(q.work?((plan.rear?.173:0.147)-.036*smooth((seat-.494)/.084))*smooth(phase/.556)*(1-f):0)
  read+=(Number(reading&&f>.98)-read)*(1-Math.exp(-dt*8.5))
  const look=sin(.425*t+.58)*.194+sin(.177*t)*.076
  chest.rotateY(look*.32*f*(1-read));head.rotateY(look*f*(1-read))
  head.rotateX((.075*sin(t*.82)+read*.394)*f)
  const upright=q.work?1-smooth(((plan.hands?.reach??.357)-.263)/.092):0
  spine.rotateX((.105-.274*upright)*read)
  head.rotateX(.224*upright*read)
  resetRig(a.rig)
  if(q.work)placeHands(a,q,t,smooth((phase+.106)/.147),c.y,smooth((f-.53)/.47),read,plan.hands,plan.passage?1-smooth((phase-.469)/.2):0)
  const right=cos(yaw),back=sin(yaw)
  for(const l of limbs){
   const {thigh,calf,foot,side}=l
   const index=side>0?1:0,first=side===plan.lead?0:1
   const n=plan.count,s=phase*n
   const i=max(first,min(n-2+first,first+2*Math.floor((s-first)*.5)))
   const from=plan.poses[i<2?0:i-1][index],to=plan.poses[i>=n-2?n:i+1][index]
   const r=smooth(s-i),lift=sin(PI*r)*(plan.tight?.069:.056)
   const px=from.x+r*(to.x-from.x),pz=from.z+r*(to.z-from.z)
   const dx=px-c.x,dz=pz-c.z
   let x=-right*dx+back*dz,z=-back*dx-right*dz
   if(plan.rear&&f>0){
    const join=smooth((f-.098)/.902)
    x+=(.139*side-x)*join
    z+=(.351+side*.024-z)*join
   }
   const footYaw=from.a+(to.a-from.a)*r-yaw
   let y=world.ground(px,pz,c.y)
   if(!Number.isFinite(y)||abs(y-c.y)>.235)y=c.y
   const ground=plan.tight?from.y+r*(to.y-from.y):y+(env.shoeLevel?.(px,pz,y)||0)
   const ankle=(a.scale<.977?.078:.083)-.0016*side
   const elevated=plan.work?max(smooth((seat-.492)/.074),.113*smooth((seat-.484)/.008)):0
   const raised=plan.work?(plan.rear?smooth((phase-.398)/.546):smooth((phase-(plan.count>10?.539:.346))/(plan.count>10?.313:.459))):0
   const reach=plan.work?high*f+raised*(1-f)*elevated*(plan.rear?.088:.083+.034*smooth((seat-.56)/.034)):high*f
   const depth=max(min(.18,max(-.18,ground-c.y)),reach)+lift
   const spread=plan.rear?smooth(phase/.27)*(1-smooth((f-.129)/.663)):0
   const out=q.work?.rail ? -plan.lead*smooth((phase-.51)/.39) : 0
   bend(thigh,calf,foot,new V(x,ankle+depth,z),new V((.079+spread*1.238)*side+.716*out,.3,1))
   const heel=q.tier?0:plan.work?min(.674,reach/(short?.142:.149)):min(.674,high/(short?.142:.149))*f
   drive(foot,turn(UP,.096*side+footYaw+.39*out).multiply(turn(new V(1,0,0),heel)).multiply(l.flat))
   l.toe.quaternion.copy(l.toeNeutral)
   if(l.mark){l.mark.visible=depth<ground-c.y+.029;l.mark.position.set(-x,depth+.004,-z-.045);l.mark.rotation.set(0,side*.096+footYaw,0)}
  }
  if(!q.work)lapHands(a,smooth((f-.176)/.721),read)
  if(read>.012){
   book??=paper()
   if(book.parent!==a.rig)a.rig.add(book)
   readPose(a,t,read,seat,book,q.work?q.work.top-q.top:0,plan.hands)
  }else if(book?.parent)book.removeFromParent()
 }
 return {pose,putAway,pages,pageFrame}
}
