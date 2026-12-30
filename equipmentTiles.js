// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c8f59dd00fb233b7
// Conservative supercover for long equipment sweeps in the existing metre grid.
// A padded box can extend by sqrt(3) times the local pad after rotation.
// Keep the original rectangle as the outer limit, including grid-line ties.
// No extra scene or per-instance buffers are allocated.
const {min,max,abs}=Math
export function rayCells(a,b,v,len,r,cell,bin,limit,visit){
 const pad=(r+.015)*1.733+.032
 const x0=bin(min(a.x,b.x)-r),x1=bin(max(a.x,b.x)+r)
 const z0=bin(min(a.z,b.z)-r),z1=bin(max(a.z,b.z)+r)
 const sx=v.x<0?-1:1,sz=v.z<0?-1:1
 const dx=abs(v.x)<1e-10?0:1/v.x,dz=abs(v.z)<1e-10?0:1/v.z
 // Sweep row slabs in travel order. Refine the interval after every
 // occupied tile so a nearby facade can prune a long, nearly level ray.
 for(let j=sz<0?z1:z0;j>=z0&&j<=z1;j+=sz){
  const z=j*cell-a.z
  const near=dz?max(0,(sz<0?z+cell+pad:z-pad)*dz):0
  const end=min(len,limit()+.00001)
  if(near>end)break
  const far=dz?min(end,(sz<0?z-pad:z+cell+pad)*dz):end
  if(far<near)continue
  const u=a.x+near*v.x,w=a.x+far*v.x
  const lo=max(x0,bin(min(u,w)-pad)),hi=min(x1,bin(max(u,w)+pad))
  for(let i=sx<0?hi:lo;i>=lo&&i<=hi;i+=sx){
   const x=i*cell-a.x
   const front=dx?(sx<0?x+cell+pad:x-pad)*dx:0
   if(front>limit()+.00001)break
   visit(i,j)
  }
 }
}

// A long sweep tests ground repeatedly, including eleven refinements at a
// contact. Index the fixed outlines once, in original insertion order.
// Heights, floor selection and the live holes are still evaluated by kit.
export function surfaceCells(rows,limits){
 const cells=new Map(),empty=[]
 const bin=value=>Math.floor(value/24)
 let seen=0
 return function at(x,z){
  if(seen>rows.length){cells.clear();seen=0}
  while(seen<rows.length){
   const g=rows[seen++]
   const [left,top,right,bottom]=g.bounds??=limits(g.poly)
   for(let i=bin(left);i<=bin(right);i++)for(let j=bin(top);j<=bin(bottom);j++){
    const key=i+j*4096
    const group=cells.get(key)
    if(group)group.push(g)
    else cells.set(key,[g])
   }
  }
  return cells.get(bin(x)+bin(z)*4096)||empty
 }
}

// Keep the existing string keys for damage, rollback and diagnostics.
// Indexed geometry queries need only the original batch and instance.
// Mirror writes so a second cut never reads a stale surviving triangle.
export class SurfaceEdits extends Map {
 #entries=new Map()
 set(key,edit){
  const source=edit.meta
  let row=this.#entries.get(source.id)
  if(!row)this.#entries.set(source.id,row=new Map())
  row.set(source.inst?edit.n:-1,edit)
  return super.set(key,edit)
 }
 at(source,n){
  return this.#entries.get(source.id)?.get(source.inst?n:-1)
 }
 delete(key){
  const edit=this.get(key)
  if(edit){
   const source=edit.meta,row=this.#entries.get(source.id)
   row.delete(source.inst?edit.n:-1)
   if(!row.size)this.#entries.delete(source.id)
  }
  return super.delete(key)
 }
 clear(){this.#entries.clear();super.clear()}
}

// Bounds gate. Avoid a divide for stationary axes including horizontal
// sweeps exactly on the boundary. The narrow phase remains authoritative.
export function reachesRange(o,v,limit,pad,b,k=0){
 let t=0,end=limit
 for(let j=0;j<3;j++){
  const x=j===0?o.x:j===1?o.y:o.z,d=j===0?v.x:j===1?v.y:v.z
  const a=b[k+j]-pad-x,z=b[k+j+3]+pad-x
  if(Math.abs(d)<1e-10){if(a>0||z<0)return false;continue}
  const p=a/d,q=z/d
  t=Math.max(t,Math.min(p,q))
  end=Math.min(end,Math.max(p,q))
  if(t>end)return false
 }
 return true
}

// Only stationary, orthogonal source boxes can use the compressed
// bounds. The exact test works in local axes and is authoritative.
// Unusual shears and animated door leaves always pass broad phase.
export function loosePose(meta,n){
 if(!meta.inst)return false
 if(meta.door)return true
 const a=meta.array,k=16*n
 for(let i=k;i<k+8;i+=4){
  const x=a[i],y=a[i+1],z=a[i+2],s=x*x+y*y+z*z
  for(let j=i+4;j<k+12;j+=4){
   const u=a[j],v=a[j+1],w=a[j+2],dot=x*u+y*v+z*w
   if(dot*dot>s*(u*u+v*v+w*w)*1e-12)return true
  }
 }
 return false
}
// Build groups from consecutive source entries. Each interval covers
// all registered source entries in its group. First group
// stays unfiltered to avoid allocating bounds for almost-empty tiles.
export function addGroup(tile,x,y,z,X,Y,Z,loose){
 const count=tile.ids.length/2
 if(count<16)return
 if(loose){x=y=z=-Infinity;X=Y=Z=Infinity}
 const g=tile.groups??=[]
 if(!(count&15)){g.push(x,y,z,X,Y,Z);return}
 const k=g.length-6
 if(x<g[k])g[k]=x
 if(y<g[k+1])g[k+1]=y
 if(z<g[k+2])g[k+2]=z
 if(X>g[k+3])g[k+3]=X
 if(Y>g[k+4])g[k+4]=Y
 if(Z>g[k+5])g[k+5]=Z
}

// Preserve the full bounds of all elements once a streamed sector has
// been built. Cuts remove matter but do not enlarge its original shape.
// Include full door travel regardless of the live opening fraction.
export function sectorEnvelope(d){
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
 for(const p of d.parts){
  const travel=p.door!=null?d.doors[p.door].w*.5+.1:0
  b[0]=Math.min(b[0],p.x0-travel)
  b[1]=Math.min(b[1],p.y0)
  b[2]=Math.min(b[2],p.z0-travel)
  b[3]=Math.max(b[3],p.x1+travel)
  b[4]=Math.max(b[4],p.y1)
  b[5]=Math.max(b[5],p.z1+travel)
 }
 return b
}

// Keep the insertion order, including equal-time hits. Each six-value
// interval bounds 16 registrations. The first 16 never need an interval.
export function packRanges(tile){
 tile.ids=new Int32Array(tile.ids)
 if(tile.groups)tile.groups=new Float32Array(tile.groups)
}
