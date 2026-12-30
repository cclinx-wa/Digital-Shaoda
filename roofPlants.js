// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 5b56803bc7976704
// Shared helpers for occupied service roofs. Existing details can retain
// their material, their local frame and their place in the original batches.
import {stairHole} from './floorPlans.js'
import {ShapeUtils,Vector2} from './three.module.js'

function clip([x0,z0,x1,z1],[l,t,r,b]){
  if(r<=x0||l>=x1||b<=z0||t>=z1)return [[x0,z0,x1,z1]]
  const a=Math.max(x0,l),c=Math.min(x1,r)
  return [[x0,z0,a,z1],[c,z0,x1,z1],[a,z0,c,t],[a,b,c,z1]]
         .filter(([x,z,X,Z])=>X-x>.001&&Z-z>.001)
}

// The stair runs parallel to one of the authored frame's horizontal axes.
// Extra optional cut rectangles are [left,back,right,front] in that frame.
export function roofCut(kit,b){
  const data=kit.floorPlans?.buildings?.find(q=>q.id===b.id)
  if(!data||data.levels.length<2)return null
  const read=h=>({...data.templates?.[h.t],...h})
  const deck=read(data.levels.at(-1))
  if(!deck.roof||!deck.plant)return null
  const prev=read(data.levels.at(-2))
  const stairs=prev.stairs||(prev.stair?[prev.stair]:[])
  if(!stairs.length)return null
  const holes=stairs.map(stairHole)
  const cache=new WeakMap()
  function aperture(f){
    if(cache.has(f))return cache.get(f)
    const bounds=holes.map(loop=>{
      const local=loop.map(([x,z])=>f.local(x,z))
      const X=local.map(p=>p[0]),Z=local.map(p=>p[1])
      return [Math.min(...X)-.005,Math.min(...Z)-.005,Math.max(...X)+.005,Math.max(...Z)+.005]
    })
    cache.set(f,bounds)
    return bounds
  }
  function patches(f,x,z,w,d,extra){
    let a=[[x-w/2,z-d/2,x+w/2,z+d/2]]
    for(const bounds of aperture(f))a=a.flatMap(q=>clip(q,bounds))
    for(const bounds of extra||[])a=a.flatMap(q=>clip(q,bounds))
    return a
  }
  function box(f,m,x,y,z,w,h,d,extra){
    for(const [l,t,r,b] of patches(f,x,z,w,d,extra))
      f.box(m,(l+r)/2,y,(t+b)/2,r-l,h,b-t)
  }
  function surface(f,m,x,z,w,d,y,extra){
    for(const [l,t,r,b] of patches(f,x,z,w,d,extra))
      f.surface(m,[[l,t],[r,t],[r,b],[l,b]],y)
  }
  // Concave or stepped footprints cannot be replaced by a rectangular
  // deck. Keep their exact outline and triangulate the shaft into it.
  function polygon(f,m,outline,y){
    const ring=outline.map(([x,z])=>new Vector2(x,z))
    const gaps=aperture(f).map(([x,z,X,Z])=>[
      new Vector2(x,z),new Vector2(X,z),new Vector2(X,Z),new Vector2(x,Z)])
    const tris=ShapeUtils.triangulateShape(ring,gaps)
    const points=ring.concat(...gaps)
    for(const tri of tris)f.face(m,tri.map(i=>[points[i].x,y,points[i].y]),[0,1,0])
  }
  return {deck,room:deck.rooms?.[0],hole:holes[0],holes,box,surface,polygon}
}

// Outer dimensions, absolute foot and soffit heights. The 150 mm walls
// match the front door and plaque geometry. Offset follows +z or +x.
export function plantWalls(f,m,x,z,w,d,y,top,side,doorWidth,doorHeight,offset=0){
  const axis=side[1]==='x'
  const sign=side[0]==='+'?1:-1
  const L=axis?d:w,B=(axis?w:d)/2-.075
  const wall=(u,v,width,depth,base=y)=>{
    if(width<=.001||depth<=.001||base>=top)return
    const h=top-base
    if(axis)f.box(m,x+v,base+h/2,z+u,depth,h,width)
    else f.box(m,x+u,base+h/2,z+v,width,h,depth)
  }
  wall(0,-sign*B,L,.15)
  for(const s of [-1,1]){
    wall(s*(L/2-.075),0,.15,2*B-.15)
    const span=(L-doorWidth)/2-s*offset
    wall(s*(L-span)/2,sign*B,span,.15)
  }
  wall(offset,sign*B,doorWidth,.15,y+doorHeight)
}

// Retain the surveyed cap and its dark edge while giving the mechanical
// room a pale lining. All six pieces abut, including the exposed underside.
export function plantLid(f,m,x,y,z,w,h,d,innerW,innerD){
  const trim=.043,base=y-h/2+trim/2
  f.box(m,x,y+trim/2,z,w,h-trim,d)
  const edgeX=(w-innerW)/2,edgeZ=(d-innerD)/2
  for(const s of [-1,1]){
    f.box(m,x+s*(w-edgeX)/2,base,z,edgeX,trim,d)
    f.box(m,x,base,z+s*(d-edgeZ)/2,innerW,trim,edgeZ)
  }
  f.box(0xdbdedb,x,base,z,innerW,trim,innerD)
}
