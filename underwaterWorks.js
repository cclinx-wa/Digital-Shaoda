// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 3402dd31151a5da9
// Submerged masonry, including the extensions below the original piers.
// Only campusDamage can authorize a change. A successful prepare/apply
// draws and collides against the same closed, clipped solid until restore.
import * as T from './three.module.js'

const {abs,min,max,hypot,ceil,floor,sin,cos,PI}=Math,V=T.Vector3
const bin=x=>floor(x/8),stamp=(x,z)=>x+65536*z
const epsilon=1e-7
const face=(p,scar=0)=>({p,scar})
const normal=f=>T.Triangle.getNormal(f.p[0],f.p[1],f.p[2],new V())

function prism(row){
 const bottom=[],top=[]
 for(const [x,z] of row.ring){
  bottom.push(new V(x,row.bottom,z));top.push(new V(x,row.top,z))
 }
 const faces=[]
 for(let i=0;i<top.length;i++){
  const j=(i+1)%top.length
  faces.push(face([bottom[i],top[i],top[j],bottom[j]]))
 }
 faces.push(face(bottom),face(top.slice().reverse()))
 return faces
}
function ring(p){
 const {x,z,u,v,w,d}=p
 const local=(a,b)=>[x+a*u-b*v,z+a*v+b*u]
 const result=[]
 if(p.round){
  for(let i=0;i<16;i++)result.push(local(w*.5*cos(i*PI/8),d*.5*sin(i*PI/8)))
 }else{
  const a=w*.5,b=d*.5,c=min(.092,min(a,b)*.175)
  for(const [s,t] of [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]])
   result.push(local(s,t))
 }
 return result
}

// Faces stay convex. A shared intersection is reused by the two halves,
// including coplanar vertices, so a cut cannot expose a crack in its cap.
function split(f,plane,crossings=null){
 const p=f.p
 let below=false,above=false
 for(const a of p){
  const d=plane.distanceToPoint(a)
  below||=d< -epsilon
  above||=d>epsilon
 }
 if(!above)return [f,null]
 if(!below)return [null,f]
 let a=p.at(-1),u=plane.distanceToPoint(a)
 const left=[],right=[]
 for(const b of p){
  const v=plane.distanceToPoint(b)
  if(u< -epsilon&&v>epsilon||u>epsilon&&v< -epsilon){
   const c=a.clone().lerp(b,u/(u-v))
   left.push(c);right.push(c);crossings?.push(c)
  }
  if(abs(v)<=epsilon)crossings?.push(b)
  if(v<=epsilon)left.push(b)
  if(v>=-epsilon)right.push(b)
  a=b;u=v
 }
 return [left.length>=3?face(left,f.scar):null,right.length>=3?face(right,f.scar):null]
}
function close(points,n){
 const q=[]
 for(const a of points)if(!q.some(b=>a.distanceToSquared(b)<epsilon**2))q.push(a)
 if(q.length<3)return null
 const center=new V()
 for(const a of q)center.add(a)
 center.multiplyScalar(1/q.length)
 const x=q[0].clone().sub(center).normalize(),z=new V().crossVectors(n,x)
 const phase=a=>Math.atan2((a.x-center.x)*z.x+(a.y-center.y)*z.y+(a.z-center.z)*z.z,
  (a.x-center.x)*x.x+(a.y-center.y)*x.y+(a.z-center.z)*x.z)
 q.sort((a,b)=>phase(a)-phase(b))
 return face(q,1)
}
// Clip the original convex block to find the cutter faces *inside* it.
// Reversing them gives an outward-facing reveal with a real rear wall.
// A cutter that goes through a slim pile leaves a true opening instead.
function intersection(solid,planes){
 let current=solid
 for(const plane of planes){
  const kept=[],points=[]
  let clipped=false
  for(const f of current){
   const [inside,outside]=split(f,plane,points)
   if(inside)kept.push(inside)
   if(outside)clipped=true
  }
  if(!kept.length)return null
  if(!clipped)continue
  // A plane may coincide with an old edge. Include both endpoints even
  // when neither adjacent face was split across the plane.
  for(const f of kept)for(const a of f.p)if(abs(plane.distanceToPoint(a))<=epsilon)points.push(a)
  const cap=close(points,plane.normal)
  if(!cap)return null
  kept.push(cap);current=kept
 }
 return current
}
function subtract(faces,planes){
 const out=[]
 for(let f of faces){
  // Preserve all other pieces without further triangulating them.
  if(planes.some(p=>f.p.every(a=>p.distanceToPoint(a)>=-epsilon))){
   out.push(f);continue
  }
  for(const p of planes){
   const [inside,outside]=split(f,p)
   if(outside)out.push(outside)
   if(!inside)break
   f=inside
  }
 }
 return out
}
function area(faces){
 let a=0
 const u=new V(),v=new V()
 for(const {p} of faces)for(let i=2;i<p.length;i++)
  a+=u.subVectors(p[i-1],p[0]).cross(v.subVectors(p[i],p[0])).length()*.5
 return a
}
function cutRow(row,cut){
 let planes=cut.planes
 if(row.bank){
  // A vertical bank has compacted ground behind the facing. Retain a
  // finite inner skin rather than exposing the underside of the campus.
  const {x,z,nx,nz}=row.bank
  planes=planes.concat(new T.Plane(new V(-nx,0,-nz),x*nx+z*nz-.294))
 }
 const original=prism(row),inside=intersection(original,planes)
 if(!inside)return null
 const old=row.edit?.faces||original
 const outside=subtract(old,planes)
 if(area(old)-area(outside)<1e-7)return null
 let caps=inside.filter(f=>f.scar).map(f=>face(f.p.slice().reverse(),1))
 const prior=row.edit?.holes||[]
 for(const hole of prior)caps=subtract(caps,hole)
 return {row,faces:outside.concat(caps),holes:prior.concat([planes])}
}

// Build one permanent mesh and one compact mesh of changed rows. Untouched
// faces are not rewritten on edits. No material, texture or shadow clones.
function build(rows,changed=false){
 const pos=[],uv=[],index=[],scar=[]
 for(const row of rows){
  const data=changed?row.edit:row
  data.from=index.length/3
  for(const f of changed?data.faces:prism(row)){
   const n=normal(f),k=pos.length/3
   for(const p of f.p){
    pos.push(p.x,p.y,p.z)
    if(abs(n.y)>.67)uv.push(p.x,p.z)
    else uv.push(p.x*n.z-p.z*n.x,p.y)
    scar.push(f.scar)
   }
   for(let i=2;i<f.p.length;i++)index.push(k,k+i-1,k+i)
  }
  data.to=index.length/3
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('scar',new T.Float32BufferAttribute(scar,1))
 g.setIndex(index)
 return g
}
function cover(table,item){
 for(let z=bin(item.z);z<=bin(item.Z);z++)for(let x=bin(item.x);x<=bin(item.X);x++){
  const k=stamp(x,z)
  if(!table.has(k))table.set(k,[])
  table.get(k).push(item)
 }
}
function register(water){
 const table=new Map(),rows=[],supports=new Map()
 function add(poly,top,bank,pier){
  const x=poly.map(a=>a[0]),z=poly.map(a=>a[1]),id='sub/'+(bank?bank.id:pier.id)+'/'+rows.length
  const name=bank?(bank.limit?'地图边界':'水下岸脚'):pier.name+'基础'
  const meta={id,kind:'concrete',tag:'waterworks',waterworks:true,name,natural:!!bank?.limit,identity:true}
  const row={x:min(...x),z:min(...z),X:max(...x),Z:max(...z),top,bottom:-6.9,
   ring:poly,meta,bank,pier,edit:null,serial:0}
  if(pier)supports.set(pier,row)
  rows.push(row);cover(table,row)
 }
 for(const e of water.edges)if(!e.area.pool){
  // landscape.js uses a 630 mm coping block centred on the mapped edge.
  // Meet its immersed front instead of leaving a dark shelf underneath.
  const midX=(e.x+e.X)*.5,midZ=(e.z+e.Z)*.5
  const court=e.id==='FZJ'&&midX>72.66&&midX<143.34&&midZ< -282.4&&midZ> -318.24
  const landing=e.id==='FZJ'&&hypot(midX-340.1,midZ+224.17)<12.04
  const trim=e.limit||e.id==='BG-W18'||court||landing?0:.317
  const dx=.432*e.nx,dz=.432*e.nz,x=e.x+trim*e.nx,z=e.z+trim*e.nz
  const X=e.X+trim*e.nx,Z=e.Z+trim*e.nz,pad=trim?.036:0
  const u=e.nz*pad,v=-e.nx*pad
  add([[X+u,Z+v],[x-u,z-v],[x-u-dx,z-v-dz],[X+u-dx,Z+v-dz]],.0088,
   {x,z,nx:e.nx,nz:e.nz,id:e.id,limit:e.limit},null)
 }
 for(const p of water.piers){
  if(!water.where(p.x,p.z)&&!water.shore(p.x,p.z,hypot(p.w,p.d)/2))continue
  add(ring(p),p.extension,null,p)
 }
 return {rows,table,supports}
}

function inRing(ring,x,z){
 let inside=false,last=ring.at(-1)
 for(const p of ring){
  if((last[1]>z)!==(p[1]>z)&&x<last[0]+(z-last[1])*(p[0]-last[0])/(p[1]-last[1]))inside=!inside
  last=p
 }
 return inside
}
function nearSegment(x,z,r,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1]
 const t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)))
 return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2<=r*r
}
function overlaps(row,x,y,z,r,h){
 const low=max(y,row.bottom),high=min(y+h,row.top)
 if(high<=low||x<row.x-r||x>row.X+r||z<row.z-r||z>row.Z+r)return false
 const inside=inRing(row.ring,x,z)
 if(!row.edit){
  if(inside)return true
  let a=row.ring.at(-1)
  for(const b of row.ring){
   if(nearSegment(x,z,r,a,b))return true
   a=b
  }
  return false
 }
 // The centre can lie inside a thick solid without touching any face.
 if(inside){
  const center=new V(x,(low+high)*.5,z)
  if(!row.edit.holes.some(hole=>hole.every(p=>p.distanceToPoint(center)<epsilon)))return true
 }
 // Clip to the actual vertical interval first. This covers slanted chips,
 // a head near a sill, and the true ring of a severed pile.
 const a=new T.Plane(new V(0,-1,0),low),b=new T.Plane(new V(0,1,0),-high)
 for(const f of row.edit.faces){
  const lower=split(f,a)[0],slice=lower&&split(lower,b)[0]
  if(!slice)continue
  const p=slice.p.map(q=>[q.x,q.z])
  if(inRing(p,x,z))return true
  let prev=p.at(-1)
  for(const q of p){
   if(nearSegment(x,z,r,prev,q))return true
   prev=q
  }
 }
 return false
}

// Only rays beginning in the water need a riverbed sweep. Reconstruct the
// exact lattice cells along the ray using the rendered mesh diagonal. This
// also works at the edge of the streamed patch and before its first draw.
function bottomSweep(water){
 const g=new T.BufferGeometry(),s=water.step
 const p=new T.Float32BufferAttribute(new Float32Array(12),3)
 g.setAttribute('position',p)
 g.setIndex([0,3,1,0,2,3])
 const meta={identity:true,geo:g}
 return (a,v,len,r,triangle,accept)=>{
  const n=max(1,ceil(max(abs(v.x),abs(v.z))*len/s))
  for(let k=0;k<n;k++){
   const lo=len*k/n,hi=len*(k+1)/n
   const x=a.x+lo*v.x,z=a.z+lo*v.z,X=a.x+hi*v.x,Z=a.z+hi*v.z
   const y=a.y+lo*v.y,Y=a.y+hi*v.y
   if(min(y,Y)-r>.009){
    if(v.y>=0)break
    continue
   }
   for(let j=floor((min(z,Z)-r)/s);j<=floor((max(z,Z)+r)/s);j++)
   for(let i=floor((min(x,X)-r)/s);i<=floor((max(x,X)+r)/s);i++){
    const h=water.node(i,j),b=water.node(i+1,j),c=water.node(i,j+1),d=water.node(i+1,j+1)
    if(min(y,Y)-r>max(h,b,c,d)||max(y,Y)+r<min(h,b,c,d))continue
    p.setXYZ(0,i*s,h,j*s);p.setXYZ(1,(i+1)*s,b,j*s)
    p.setXYZ(2,i*s,c,(j+1)*s);p.setXYZ(3,(i+1)*s,d,(j+1)*s)
    for(let t=0;t<2;t++){
     const distance=triangle(meta,t,a,v,r,len)
     if(distance!=null){
      const area=water.where(a.x+distance*v.x,a.z+distance*v.z)
      if(area&&!area.pool)accept(distance,null)
     }
    }
   }
  }
 }
}

export function createWaterWorks({water,kit,world},group,material){
 const {rows,table,supports}=register(water)
 const base=new T.Mesh(build(rows),material)
 base.name='水下岸脚与桥墩基础'
 const initial=base.geometry.index.array.slice()
 for(const row of rows){row.meta.m=base;row.meta.geo=base.geometry}
 group.add(base)
 const revision=new Set(),bed=bottomSweep(water)
 let patch=null,counter=0
 function scan(x,z,X,Z,test){
  const id=++counter
  for(let j=bin(z);j<=bin(Z);j++)for(let i=bin(x);i<=bin(X);i++){
   const cells=table.get(stamp(i,j))
   if(!cells)continue
   for(const row of cells){
    if(row.serial===id)continue
    row.serial=id
    if(row.x>X||row.X<x||row.z>Z||row.Z<z)continue
    if(test(row))return true
   }
  }
  return false
 }
 function publish(next){
  if(patch){patch.removeFromParent();patch.geometry.dispose()}
  patch=next
  if(!patch)return
  for(const row of revision){row.meta.m=patch;row.meta.geo=patch.geometry}
  group.add(patch)
 }
 function prepare(hit,cut){
  if(!cut?.planes?.length||!cut.rim?.length||hit.door||hit.part||hit.meta?.natural||cut.small||cut.vessel)return null
  const n=cut.n,F=cut.front,D=-cut.depth
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
  for(const p of cut.rim){
   x=min(x,p.x+F*n.x,p.x+D*n.x);X=max(X,p.x+F*n.x,p.x+D*n.x)
   y=min(y,p.y+F*n.y,p.y+D*n.y);Y=max(Y,p.y+F*n.y,p.y+D*n.y)
   z=min(z,p.z+F*n.z,p.z+D*n.z);Z=max(Z,p.z+F*n.z,p.z+D*n.z)
  }
  if(y>.009||Y< -6.9)return null
  const entries=[]
  scan(x,z,X,Z,row=>{
   if(row.meta.natural||y>row.top||Y<row.bottom)return
   const change=cutRow(row,cut)
   if(change)entries.push(change)
  })
  if(!entries.length)return null
  const parts=entries.map(e=>e.row.meta.id)
  // Build the new shared buffer and all offsets without touching the
  // ranges still used by live underwater rays or the previous draw.
  const pending=new Map()
  for(const row of revision)pending.set(row,{...row.edit})
  for(const change of entries)pending.set(change.row,change)
  const next=new T.Mesh(build(Array.from(pending.values(),edit=>({edit})),true),material)
  next.name='水下 · 岸脚与桥墩残面'
  return {parts,discard(){next.geometry.dispose()},apply(){
   const ix=base.geometry.index
   for(const change of entries){
    const row=change.row
    if(!row.edit){
     ix.array.fill(0,3*row.from,3*row.to)
     ix.addUpdateRange(3*row.from,3*(row.to-row.from));revision.add(row)
    }
   }
   for(const [row,edit] of pending)row.edit=edit
   ix.needsUpdate=true
   cut.waterworks=parts
   publish(next)
  }}
 }
 function restore(){
  if(!revision.size)return
  for(const row of revision){
   row.edit=null
   row.meta.m=base;row.meta.geo=base.geometry
  }
  revision.clear()
  const ix=base.geometry.index
  ix.array.set(initial);ix.clearUpdateRanges();ix.addUpdateRange(0,initial.length);ix.needsUpdate=true
  publish(null)
 }
 function blocked(x,y,z,r=.3,h=1.7,contact=null){
  if(y>=.009||y+h< -6.9)return false
  return scan(x-r,z-r,x+r,z+r,row=>{
   if(!overlaps(row,x,y,z,r,h))return false
   if(contact){
    contact.kind=row.pier?'pier':row.bank?.limit?'bank':'masonry'
    contact.name=row.meta.name
    contact.id=row.meta.id
   }
   return true
  })
 }
 function editedPier(p,x,y,z,r,h){
  const row=supports.get(p)
  return row?.edit?overlaps(row,x,y,z,r,h):null
 }
 // A surviving post above an opening must not clamp the pelvis to the
 // original pile bottom. Intersect the vertical probe with its cutter
 // half-spaces. The actual body radius is checked against the remaining
 // triangles by editedPier before motion is admitted.
 function opening(p,x,z,bed){
  const row=supports.get(p)
  if(!row?.edit)return null
  const bands=[]
  for(const hole of row.edit.holes){
   let lo=max(bed,row.bottom),hi=row.top
   for(const plane of hole){
    const n=plane.normal,d=n.x*x+n.z*z+plane.constant
    if(abs(n.y)<epsilon){if(d>epsilon){hi=-Infinity;break}}
    else if(n.y>0)hi=min(hi,-d/n.y)
    else lo=max(lo,-d/n.y)
   }
   if(hi>lo)bands.push({lo,hi})
  }
  bands.sort((a,b)=>a.lo-b.lo)
  let best=null,last=null
  for(const band of bands){
   if(last&&band.lo<=last.hi+epsilon)last.hi=max(last.hi,band.hi)
   else last=band
   if(!best||last.hi-last.lo>best.hi-best.lo)best=last
  }
  return best&&best.hi-best.lo>.53?best:null
 }
 function submerged(p){
  if(p.y>.102)return false
  const a=water.where(p.x,p.z)
  return !!a&&p.y<a.level
 }
 function cast(a,v,len,r,mask,triangle,normal){
  if(mask!=='all'&&mask!=='snow'&&mask!=='camera')return null
  const end=a.y+v.y*len,low=min(a.y,end)-r,high=max(a.y,end)+r
  if(low>.102||high< -6.9)return null
  const start=a.y<.102?water.where(a.x,a.z):null
  if(start?.pool)return null // The indoor slab, liner and walls own this pool.
  let hit=null,best=len
  const accept=(t,row)=>{
   if(t>best||t===best&&hit)return
   best=t
   const meta=row?.meta
   const type=!meta||meta.natural?'ground':row.pier?'bridge':'fixture'
   hit={distance:t,point:a.clone().addScaledVector(v,t),normal:normal.clone(),
    material:meta?.kind??'earth',meta,n:0,type}
  }
  const X=a.x+v.x*len,Z=a.z+v.z*len
  scan(min(a.x,X)-r,min(a.z,Z)-r,max(a.x,X)+r,max(a.z,Z)+r,row=>{
   if(row.top<low||row.bottom>high)return
   const data=row.edit||row
   for(let i=data.from;i<data.to;i++){
    const t=triangle(row.meta,i,a,v,r,best)
    if(t!=null)accept(t,row)
   }
  })
  const inWater=start&&a.y<start.level
  if(inWater||mask==='camera'&&low<.009&&(start||water.where(X,Z))){
   bed(a,v,best,r,triangle,accept)
   if(inWater&&mask!=='camera'&&v.y>1e-7){
    const t=max(0,(start.level-r-a.y)/v.y)
    if(t<best){
     normal.set(0,-1,0);accept(t,null)
     hit.type=hit.material='water'
    }
   }
  }
  return hit
 }
 function dispose(){
  restore()
  if(kit.waterWorks===api)delete kit.waterWorks
  if(world?.waterWorks===api)delete world.waterWorks
 }
 const api={prepare,cast,restore,blocked,editedPier,opening,submerged,dispose,
  get stats(){return {pieces:rows.length,foundations:supports.size,limits:rows.filter(r=>r.meta.natural).length,
   edited:revision.size,sourceFaces:initial.length/3,retainedFaces:patch?patch.geometry.index.count/3:0}}}
 kit.waterWorks=api
 if(world)world.waterWorks=api
 return api
}
