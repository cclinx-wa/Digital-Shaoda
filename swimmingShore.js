// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | b93d0b6631882262
// Crossing the shoreline is deliberate. Never loosen the 2D mask shared by
// foot traffic, routes and riders. Test the actual standing and swimming sides.
import {Vector3} from './three.module.js'
import {clearStanding,clearSegment,facing} from './interactionAnchors.js'
const {max,min,abs,hypot,atan2,sin,cos}=Math
const point=(x,y,z)=>new Vector3(x,y,z)
export function createShore(ctx){
 const {water,world,body,controls:c,kit}=ctx
 const label=new Map(water.areas.map(row=>[row.id,row.name]))
 const clock=()=>kit.clock.value
 function free(q,height=1.63){
  if(!q||q.edge<.337||q.depth<.10||q.limit&&q.edge<.61||q.ceiling-q.surface<height)return false
  if(water.blocked(q.x,q.surface-.11,q.z,.285,height+.11))return false
  if(kit.boatOverlap?.(q.x,q.surface-.13,q.z,.31,height+.14))return false
  return true
 }
 function passage(start,q){
  const {x,y,z}=start
  if(!free(q)||!Number.isFinite(y)||y-q.surface>1.18||q.surface-y>.16)return false
  if(hypot(x-q.x,z-q.z)>3.62)return false
  const top=max(y,q.pool?q.surface:.009)
  // A low curb is a step, but a parapet, railing, glass door or tree is solid.
  for(const [h,r] of [[.642,.148],[.961,.212],[1.458,.156]]){
   const a=point(x,y+h,z),b=point(q.x,top+h,q.z)
   if(!clearSegment(world,a,b,r,.017,'solid'))return false
   if(kit.treeCast?.overlaps(a,r,h))return false
  }
  const end=point(q.x,top+.589,q.z)
  return clearSegment(world,point(x,y+1.19,z),end,.128,.06,'solid')
 }
 function candidate(held,leap=false){
  if(!c.grounded||c.flying||c.crouch>.7)return null
  const p=c.player
  if(p.y>1.31||p.y<-.173)return null
  const bank=water.shore(p.x,p.z,held?.startsWith('water:')?2.18:1.91)
  if(!bank||water.where(p.x,p.z)||p.y-bank.surface>1.18)return null
  const {nx,nz,x,z,id}=bank
  const face=facing(c,bank)
  if(face<(leap?.62:.17))return null
  const alpha=atan2(-nx,-nz)
  const yaw=leap?(c.yaw-alpha):0
  for(const length of leap?[1.88,1.36,.96]:[.83,1.214,.615]){
   const side=leap?sin(yaw)*length*.715:0
   const q=water.sample(x+nx*length-nz*side,z+nz*length+nx*side,clock())
   if(!q||!passage(p,q))continue
   if(leap&&!clearSegment(world,point(p.x,p.y+1.82,p.z),point(q.x,q.surface+1.81,q.z),.175,.01,'solid'))continue
   return {id:'water:'+id,label:'下水',detail:label.get(id),q,bank,x:q.x,y:q.surface,z:q.z,
    score:bank.distance+.51+.821*(1-face),leap}
  }
  return null
 }
 function exit(p,preferred){
  const bank=water.shore(p.x,p.z,1.71)
  if(!bank||p.y<bank.surface-1.28)return null
  const q=water.sample(p.x,p.z,clock())
  if(!q||q.ceiling<bank.surface+1.461)return null
  const {x,z,nx,nz}=bank
  function check(point){
   if(!point||water.where(point.x,point.z)||hypot(point.x-p.x,point.z-p.z)>3.166)return null
   const safe=clearStanding(ctx,point,point.y,.387)
   if(!safe||safe.y-q.surface>1.15||safe.y<q.surface-.135||!passage(safe,q))return null
   return {safe,bank}
  }
  if(preferred&&hypot(preferred.x-x,preferred.z-z)<1.46){
   const v=check(preferred)
   if(v)return v
  }
  for(const [back,side] of [[.771,0],[1.21,0],[.514,0],[.934,.57],[.934,-.57],[1.41,.99],[1.41,-.99],[1.67,0]]){
   const X=x-nx*back-nz*side,Z=z-nz*back+nx*side
   if(water.where(X,Z))continue
   const y=world.ground(X,Z,.33)
   if(!Number.isFinite(y))continue
   const answer=check(point(X,y,Z))
   if(answer)return answer
  }
  return null
 }
 function safeReturn(home){
  if(!home)return null
  const ok=clearStanding(ctx,home,home.y,.422)
  if(ok)return ok
  for(let i=1;i<=89;i++){
   const d=.434*Math.sqrt(i),a=i*2.399963
   const q=point(home.x+d*cos(a),home.y,home.z+d*sin(a))
   const alt=clearStanding(ctx,q,q.y,.536)
   if(alt)return alt
  }
  return world.base.safe(home.x,home.z,home.y)
 }
 return {label,candidate,exit,passage,free,safeReturn}
}
