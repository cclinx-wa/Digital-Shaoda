// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | cdddb09731074694
// Cylindrical grips, in people.js pose space. The clavicle can follow a
// distant wrist, but arm lengths, bind proportions and palm size stay fixed.
import {Vector3,Quaternion} from './three.module.js'
import {at,basis,axes,turn,bend,drive} from './people.js'
const V=Vector3,Q=Quaternion
const {max,min,sqrt}=Math
const aim=(joint,next,goal)=>{
 const start=at(joint)
 const axis=at(next).sub(start).normalize()
 const q=new Q().setFromUnitVectors(axis,goal.sub(start).normalize())
 drive(joint,q.multiply(basis(joint)))
}
function reach(l,to){
 const {shoulder,arm,hand,forearm}=l
 const a=at(shoulder),ac=at(arm).sub(a),toward=to.clone().sub(a)
 const extended=hand.position.length()+forearm.position.length()-.004
 const span=ac.length(),len=toward.length()
 if(span<.0001||len<.0001)return
 const limit=max(-1,min(.989,(len*len+span*span-extended*extended)/(2*span*len)))
 ac.normalize();toward.normalize()
 const dot=ac.dot(toward)
 if(dot>=limit)return
 const dir=ac.clone().addScaledVector(toward,-dot).normalize()
 dir.multiplyScalar(sqrt(max(0,1-limit*limit))).addScaledVector(toward,limit)
 drive(shoulder,new Q().setFromUnitVectors(ac,dir).multiply(basis(shoulder)))
}
export function gripHand(a,l,centre,long,approach,radius=.016,weight=1,pole=null){
 const {arm,forearm,digits,side,hand}=l
 const up=long.clone().normalize()
 const forward=approach.clone().addScaledVector(up,-approach.dot(up)).normalize()
 const outward=new V().crossVectors(up,forward).normalize().multiplyScalar(side)
 const p=(x,y,z)=>centre.clone().addScaledVector(outward,x).addScaledVector(up,y).addScaledVector(forward,z)
 const broad=/^(willow|cedar)/.test(a.data.id),short=false
 const bias=(broad?.004:0)+radius-.016
 const target=p(.053+bias,-.014,(short?-.083:-.088)-(broad?.003:0))
 const wrist=at(hand).lerp(target,weight)
 reach(l,wrist)
 bend(arm,forearm,hand,wrist,pole||new V(.62*side,-.693,-.586))
 const rel=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
 const dest=axes(up.clone(),forward.clone().addScaledVector(outward,-.251))
 drive(hand,basis(hand).slerp(dest.multiply(rel.invert()).multiply(basis(hand)),weight))
 if(weight>.63){
  for(const [j,[base,middle,end]] of digits.entries()){
   const level=at(base).sub(centre).dot(up)
   const pad=bias+(short&&j===0?.004:0)
   aim(base,middle,p(.004+pad,level,.031+pad))
   aim(middle,end,p(-.017-pad,level,.023+pad))
   drive(end,turn(up,-side*.837).multiply(basis(end)))
  }
  const [base,middle,end]=l.thumb
  if(base&&middle&&end){
   aim(base,middle,p(.006,.039,-.05-bias))
   aim(middle,end,p(-.018,.038,-.025-bias))
   drive(end,turn(up,side*.105).multiply(basis(end)))
  }
 }
 return at(hand).distanceTo(target)
}
