// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 85c904de56a58c19
// For a normal seat the walking controller supplies the entire approach.
// Stadium rows have a wide aisle and a narrower footwell between
// two seat backs. Traverse only a connected, supported strip of the step.
// A side step always faces the pitch. Walking colliders are left intact.
import {cushionPosition,offset,clearStanding,clearSegment,smooth,clamp01,mixAngle} from './interactionAnchors.js'
const {sin,cos,abs,round,ceil,max,min,hypot}=Math
const geometry={
 side: {height:.0015,feet:.324,torsion:1.235,gap:.564},
 north:{height:.069,feet:.325,torsion:1.372,gap:1.12},
 pitch:{height:-.025,feet:.347,torsion:.331,gap:.549}
}
const localRight=q=>q.x*cos(q.a)-q.z*sin(q.a)
const localBack=q=>q.x*sin(q.a)+q.z*cos(q.a)
const Y=(p,y)=>p.clone().setY(y)
const lift=(p,h)=>Y(p,p.y+h)
function profile(q){
 if(!q.sofa)return geometry[q.tier]
 const narrow=q.sofa.table?.gap<.653
 return {height:q.sofa.elevation||0,feet:narrow?.378:q.sofa.hall?.408:.391,torsion:narrow?.83:.123}
}
export function footwell(q){
 const ref=profile(q)
 return offset(q,0,ref.feet,q.y+ref.height)
}
export function seatRows(ctx,index,taken,intact){
 const {world,body}=ctx,rows=new Map(),positions=new Map()
 for(const q of index.seats)if(q.tier){
  const k=[q.tier,round(q.a*1e4),round(q.y*1e4),round(localBack(q)*1e3)].join('/')
  if(!rows.has(k))rows.set(k,[])
  rows.get(k).push(q)
 }
 for(const list of rows.values()){
  list.sort((a,b)=>localRight(a)-localRight(b))
  let lane=[]
  for(const q of list){
   const prev=lane.at(-1)
   if(prev&&localRight(q)-localRight(prev)>geometry[q.tier].gap)lane=[]
   positions.set(q,{lane,i:lane.length})
   lane.push(q)
  }
 }
 rows.clear()
 const version=new WeakMap()
 function supported(q){
  const old=version.get(q)
  if(old?.revision===world.revision)return old.ok
  // A pre-existing landing can be slightly higher than the generated
  // room slab. Use the same top surface as the walking controller. The
  // bearing surface of the cushion stays at its original world height.
  const p=footwell(q)
  if(q.sofa){
   const y=world.ground(p.x,p.z,q.y)
   if(!(y>=q.y-.037&&y<=q.y+.113&&q.top-y>.347))return false
   q.sofa.elevation=y-q.y
   p.y=y
  }
  const test=dx=>{
   const point=offset(q,dx,profile(q).feet,p.y)
   if(q.sofa)return abs(world.ground(point.x,point.z,p.y)-p.y)<.031
   const floor=world.cast(lift(point,.115),lift(point,-.082),.004,'roof')
   return floor&&abs(floor.point.y-point.y)<.038
  }
  const ok=!!(test(0)&&test(.117)&&test(-.117))
  version.set(q,{revision:world.revision,ok})
  return ok
 }
 // Only the knees and lower shins pass below the seat pan. Above the
 // hips test the actual shoulder/torso envelope. No ray leaves this row.
 function strip(p,b){
  for(const [h,r] of [[.218,.055],[.504,.071],[.79,.126],[1.132,.152],[1.536,.135]]){
   if(!clearSegment(world,lift(p,h),lift(b,h),r,.018,'solid'))return false
  }
  return true
 }
 function clear(q){
  if(!supported(q)||!intact(q)||taken(q))return false
  const p=footwell(q)
  return !world.dynamic(p.x,p.y,p.z,.225,body.height)
 }
 function neighbor(q,sign){
  const {lane,i}=q.sofa?cushionPosition(q):positions.get(q),next=lane[i+sign]
  if(!next||!clear(q)||!clear(next))return null
  const p=footwell(q),b=footwell(next)
  if(!strip(p,b))return null
  const mid=p.clone().lerp(b,.5)
  if(world.dynamic(mid.x,mid.y,mid.z,.242,body.height))return null
  if(q.sofa)return abs(p.y-b.y)<.034&&abs(world.ground(mid.x,mid.z,mid.y)-mid.y)<.03?{next,mid}:null
  const h=world.cast(lift(mid,.105),lift(mid,-.08),.004,'roof')
  if(!h||abs(h.point.y-mid.y)>.038)return null
  return {next,mid}
 }
 // Move into the footwell in two legs. With a low table in front stay
 // outside its edge until the shoes line up with the gap, then side-step.
 function sofaLanding(q,from,returning){
  if(!clear(q))return null
  const {table,along}=q.sofa,to=footwell(q)
  const dx=from.x-q.x,dz=from.z-q.z
  const u=cos(q.a)*dx-sin(q.a)*dz,f=-sin(q.a)*dx-cos(q.a)*dz
  if(!returning&&f<.218)return null
  const sign=(returning?along:u+along)<0?-1:1
  function test(b){
   const p=clearStanding(ctx,b,to.y,.059)
   if(!p)return null
   if(!returning){
    const span=from.distanceTo(p)
    if(span>1.47||!clearSegment(world,lift(from,1.06),lift(p,1.06),.155))return null
    for(let t=.071;t<span-.022;t+=.071){
     const step=from.clone().lerp(p,t/span)
     if(!clearStanding(ctx,step,step.y,.093))return null
    }
   }
   const pos=(p.x-to.x)*cos(q.a)-(p.z-to.z)*sin(q.a)
   const turn=offset(q,pos,profile(q).feet,to.y)
   if(!strip(p,turn)||!strip(turn,to))return null
   for(let t=0,n=max(1,ceil(abs(pos)/.176));t<n;t++){
    const v=turn.clone().lerp(to,t/n)
    const h=world.ground(v.x,v.z,to.y)
    if(!Number.isFinite(h)||abs(h-to.y)>.059||world.dynamic(v.x,v.y,v.z,.233,body.height))return null
   }
   return p
  }
  if(!table){
   if(abs(u)<.315&&f>.55&&f<.91){
    const spot=test(from)
    if(spot)return spot
   }
   for(const front of [.72,.606,.871,.966])for(const x of [0,.145,-.145,.284,-.284]){
    const spot=test(offset(q,x*sign,front))
    if(spot)return spot
   }
  }else for(const dir of [sign,-sign]){
   const side=(dir>0?table.right:table.left)-along
   for(const d of [.381,.444,.338,.55,.644]){
    const x=side+dir*d
    if(abs(x)>1.827)continue
    for(const front of [.698,.756,.636,.864]){
     const spot=test(offset(q,x,front))
     if(spot)return spot
    }
   }
  }
  return null
 }
 function landing(q,from,returning=false){
  const {lane,i}=positions.get(q)
  if(i&&i<lane.length-1||!clear(q))return null
  const p=footwell(q),cfg=geometry[q.tier]
  const signs=i? [1]:lane.length===1?[-1,1]:[-1]
  for(const dir of signs){
   if(!returning&&dir*(localRight({...q,x:from.x,z:from.z})-localRight(q))<.227)continue
   const places=q.tier==='north'?[1.176,1.484,.778,1.724,1.984]:[.765,.951,.618,1.102,.494,1.293]
   for(const d of places)for(const f of [cfg.feet,cfg.feet-.138,cfg.feet+.118,cfg.feet-.248]){
    const b=clearStanding(ctx,offset(q,dir*d,f,p.y),p.y,.273)
    if(!b||!strip(p,b))continue
    if(!returning){
     const span=from.distanceTo(b)
     if(span>1.226||!clearSegment(world,lift(from,1.06),lift(b,1.06),.155))continue
     let free=true
     for(let t=.095;t<span-.032;t+=.113){
      const step=from.clone().lerp(b,t/span)
      if(!clearStanding(ctx,step,step.y,.223)){free=false;break}
     }
     if(!free)continue
    }
    return b
   }
  }
  return null
 }
 function exit(q){
  const {lane,i}=positions.get(q)
  for(const sign of (i<lane.length/2?[-1,1]:[1,-1])){
   let j=i
   while(lane[j+sign]&&neighbor(lane[j],sign))j+=sign
   if(lane[j+sign])continue
   const spot=landing(lane[j],null,true)
   if(spot)return spot
  }
  return null
 }
 return {supported,clear,neighbor,landing,exit,sofaLanding,position:q=>positions.get(q)}
}

// Stand on the last two palms of concrete between seat pans. Pair the
// footfalls so the trailing foot never cuts through the leading shoe.
// A long exit changes elevation only at the aisle, not over the whole row.
export function rowPlan(p){
 const q=p.seat,cfg=profile(q),to=footwell(q)
 const from=p.shift?.mid||p.stand
 const x=from.x-to.x,z=from.z-to.z
 const along=x*cos(q.a)-z*sin(q.a)
 const delta=p.yaw-mixAngle(p.yaw,q.a,1)
 const turns=abs(delta)>2?2:abs(delta)>.09?1:0
 const pairs=max(1,ceil(abs(along)/.287))
 const entry=q.sofa&&!p.shift?1:0
 const count=2*(turns+pairs+entry),poses=[]
 const seconds=.538+.156*count
 const rate=f=>clamp01((count*f*.5-turns-entry)/pairs)
 const turn=f=>turns?mixAngle(p.yaw,q.a,smooth(count*f*.5/turns)):q.a
 const step=f=>entry?smooth(count*f*.5-turns):smooth(rate(f)*max(1,abs(along)/.679))
 function position(f){
  const side=along*(1-rate(f)),edge=step(f)
  const front=(x*sin(q.a)+z*cos(q.a))*(1-edge)
  return to.clone().set(to.x+side*cos(q.a)+front*sin(q.a),from.y+(to.y-from.y)*edge,to.z-side*sin(q.a)+front*cos(q.a))
 }
 for(let i=0;i<=count;i++){
  const f=2*ceil(i/2)/count,a=turn(f),pt=position(f)
  const degree=step(f),open=p.shift?1:degree
  const pair=[]
  for(const sign of [-1,1]){
   const side=sign*(.097+.034*open)
   const forward=.013*(1-open)
   pair.push({x:pt.x-side*cos(a)-forward*sin(a),z:pt.z+side*sin(a)-forward*cos(a),y:pt.y,
    a:a+sign*(cfg.torsion-.096)*open})
  }
  poses.push(pair)
 }
 p.plan={count,poses,turn,position,fraction:1-.498/seconds,seconds,lead:along>0?1:-1,tight:true}
 p.duration=seconds
}
