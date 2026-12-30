// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | ed06d9089348b70c
// A standing spot and an actual gap behind two aligned chairs. The
// regular walking capsule remains active until reaching that spot.
// Inside the gap, test each step with horizontal ankle, knee, hip,
// shoulder and head sweeps, then use the same path to stand up.
import {offset,clearSegment,clearStanding} from './interactionAnchors.js'
const {abs,min,max}=Math
const lift=(p,h)=>p.clone().setY(p.y+h)
export function deskPassage(ctx,q,from,side,front,returning){
 const {world,body}=ctx,{passages}=q.work
 if(!returning&&(front>-.299||front< -1.44))return null
 const near=side<0?-1:1
 for(const direction of [near,-near]){
  const x=passages.find(v=>v*direction>0)
  if(!x)continue
  const turn=offset(q,x,.044)
  function sweep(a,b){
   for(const [h,r] of [[.155,.146],[.389,.151],[.555,.18],[.811,.178],[1.095,.172],[1.404,.212],[1.64,.133]]){
    if(!clearSegment(world,lift(a,h),lift(b,h),r,.018,'solid'))return false
   }
   for(let n=1;n<=7;n++){
    const p=a.clone().lerp(b,n/7)
    if(!(abs(world.ground(p.x,p.z,q.y)-q.y)<.046)||world.dynamic(p.x,p.y,p.z,.214,body.height))return false
   }
   return true
  }
  for(const depth of [min(-.586,max(-.72,front)),-.617,-.567,-.699,-.762]){
   const p=clearStanding(ctx,offset(q,x,depth),q.y,.044)
   if(!p)continue
   if(!returning){
    const span=p.distanceTo(from)
    if(span>1.14)continue
    let ok=true
    for(let t=.032;t<span-.009;t+=.032){
     const v=from.clone().lerp(p,t/span)
     if(!clearStanding(ctx,v,q.y,.044)){ok=false;break}
    }
    if(!ok)continue
   }
   if(!sweep(p,turn))continue
   // The advancing foot goes under the desk before moving sideways.
   // Do not test a diagonal path that crosses the player's own backrest.
   const toe=offset(q,x,.307),heel=offset(q,0,.307)
   if(!clearSegment(world,lift(toe,.166),lift(heel,.166),.092,.018,'solid'))continue
   if(!clearSegment(world,lift(turn,.958),lift(offset(q,0,.044),.958),.141,.018,'solid'))continue
   p.passage=x
   return p
  }
 }
 return null
}
