// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | eeb70ea5f4fb46b5
// A cut through a thin solid needs a real end grain, not the two skins
// of a masonry wall. Keep the new faces in the original object's local
// space, in the SAME position / normal / UV buffers used for collision.
import {Vector3,Plane,Matrix3,Triangle} from './three.module.js'
const V=Vector3
// Only known convex, closed, single-material parts have this representation.
// Frames, bicycle assemblies and imported sheets keep the general clipper.
export function closedPart(meta){
 if(!meta.inst||!meta.section||!['bench','lamp','signal','bin','window'].includes(meta.section.role))return false
 const g=meta.geo
 return (g.type==='BoxGeometry'||g.type==='CylinderGeometry'&&!g.parameters.openEnded)
  &&Object.entries(g.attributes).every(([k,a])=>!a.isInstancedBufferAttribute&&['position','normal','uv'].includes(k))
}
function sectionPlane(hull,plane){
 const pts=[]
 // Intersect the actual triangle edges. A tapered column is not a disk
 // the size of its base. Weld seams before ordering the rim.
 let exterior=false,interior=false
 for(const tri of hull){
  let a=tri[2],u=plane.distanceToPoint(a)
  for(const b of tri){
   const v=plane.distanceToPoint(b)
   if(v>1e-7)exterior=true
   if(v< -1e-7)interior=true
   let p=null
   if(Math.abs(v)<1e-8)p=b
   else if((u<0)!==(v<0))p=a.clone().lerp(b,u/(u-v))
   if(p&&!pts.some(q=>p.distanceToSquared(q)<1e-15))pts.push(p)
   a=b;u=v
  }
 }
 if(!exterior||!interior||pts.length<3)return []
 const center=new V()
 for(const p of pts)center.add(p)
 center.multiplyScalar(1/pts.length)
 const x=pts[0].clone().sub(center).normalize()
 // Cutter normals point into the surviving material. Its newly exposed
 // faces point the other way so front-face rendering works from the gap.
 const y=x.clone().cross(plane.normal).normalize(),r=new V()
 const angle=p=>{r.subVectors(p,center);return Math.atan2(y.dot(r),x.dot(r))}
 return pts.sort((a,b)=>angle(a)-angle(b))
}
export function capParts(hull,local,holes,output,slice,remove){
 const normalMatrix=new Matrix3().getNormalMatrix(local)
 const t=new V(),p=new V(),q=new V(),normal=new V(),start=output.position.length
 for(const hole of holes)for(const plane of hole.planes){
  let poly=sectionPlane(hull,plane)
  if(poly.length<3)continue
  for(const other of hole.planes){
   if(plane===other)continue
   poly=slice(poly,other,-1)
   if(poly.length<3)break
  }
  if(poly.length<3)continue
  let kept=[poly]
  for(const h of holes)if(h!==hole)kept=kept.flatMap(ps=>remove(ps,h))
  normal.copy(plane.normal).negate().applyNormalMatrix(normalMatrix)
  const axis=Math.abs(plane.normal.y)>.8?new V(1,0,0):new V(0,1,0)
  t.crossVectors(axis,plane.normal).normalize()
  q.crossVectors(plane.normal,t)
  function vertex(v){
   p.copy(v).applyMatrix4(local)
   output.position.push(p.x,p.y,p.z)
   if(output.normal)output.normal.push(normal.x,normal.y,normal.z)
   if(output.uv)output.uv.push(v.dot(t)*3.71,v.dot(q)*4.77)
  }
  for(const ring of kept)for(let j=2;j<ring.length;j++){
   const a=ring[0],b=ring[j-1],c=ring[j]
   const dot=Triangle.getNormal(a,b,c,p).dot(plane.normal)
   if(Math.abs(dot)<.6)continue
   vertex(a);vertex(dot<0?b:c);vertex(dot<0?c:b)
  }
 }
 return (output.position.length-start)/9
}
