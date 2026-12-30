// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | fd8d09e04720c5d0
// Conservative broad phase for an immutable, affine instanced mesh.
// Test the most interior corner against each cutting plane. The usual
// world AABB would lose the rejection for an oblique, very long wall.
import {Box3,BufferAttribute,DynamicDrawUsage} from './three.module.js'
const localBox=new WeakMap()
export function outsideCut(geo,matrix,planes){
 let box=localBox.get(geo)
 if(!box){
  box=new Box3().setFromBufferAttribute(geo.attributes.position)
  localBox.set(geo,box)
 }
 const a=box.min,b=box.max,e=matrix.elements
 for(let i=0;i<planes.length;i++){
  const p=planes[i],{x,y,z}=p.normal
  const u=e[0]*x+e[1]*y+e[2]*z
  const v=e[4]*x+e[5]*y+e[6]*z
  const w=e[8]*x+e[9]*y+e[10]*z
  if(p.constant+e[12]*x+e[13]*y+e[14]*z+
     u*(u>=0?a.x:b.x)+v*(v>=0?a.y:b.y)+w*(w>=0?a.z:b.z)>.00001)return true
 }
 return false
}

// An already visible chip cannot be resurrected by a later opening.
// Keep its first tessellation and colors stable. Remove only triangles
// whose centroids are swallowed by the new prism. The entire indexed
// skin remains private to this opening and is disposed on restore.
export function hideCoveredFaces(mesh,cut,prepare=false){
 const g=mesh.geometry,p=g.attributes.position.array
 const n=Math.min(g.drawRange.count,p.length/3)
 if(!n)return
 const old=g.index?.array
 let scratch=null,next=0
 for(let i=0;i<n;i+=3){
  const v=old?old[i]:i,b=3*v
  const x=(p[b]+p[b+3]+p[b+6])/3
  const y=(p[b+1]+p[b+4]+p[b+7])/3
  const z=(p[b+2]+p[b+5]+p[b+8])/3
  if(cut.inside(x,y,z)){
   if(!scratch){
    scratch=p.length/3>=65535?new Uint32Array(n):new Uint16Array(n)
    if(old)scratch.set(old.subarray(0,i))
    else for(let j=0;j<i;j++)scratch[j]=j
   }
   continue
  }
  if(scratch){
   scratch[next]=v;scratch[next+1]=v+1;scratch[next+2]=v+2
  }
  next+=3
 }
 if(!scratch)return
 const attr=g.index||(next?new BufferAttribute(scratch,1).setUsage(DynamicDrawUsage):null)
 // Keep the original index in place until every neighbouring cap has
 // been built. Reuse the GPU buffer once a cap already has an index.
 const commit=()=>{
  g.setDrawRange(0,next)
  mesh.visible=next>0
  if(!next)return
  if(old)old.set(scratch.subarray(0,next))
  else g.setIndex(attr)
  attr.clearUpdateRanges()
  attr.addUpdateRange(0,next)
  attr.needsUpdate=true
 }
 if(prepare)return commit
 commit()
}
