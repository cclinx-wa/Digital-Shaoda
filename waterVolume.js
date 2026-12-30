// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 34ef6913bef59efe
// Water at walking scale. x east, z south. All depths outside the short
// pool are an artistic reconstruction, not measured campus bathymetry.
import {bridgeProfiles} from './underwaterBridges.js'

const {min,max,floor,abs,sqrt,hypot,sin,cos}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const tide=.009, tile=16, step=.5, key=(i,j)=>i*65536+j
const pair=([x,z])=>x.toFixed(5)+','+z.toFixed(5)
const twice=poly=>poly.reduce((s,[x,z],i)=>{
 const [a,b]=poly[i?i-1:poly.length-1]
 return s+a*z-b*x
},0)

function trim(poly,bounds){
 // Outer district water can touch the playable rectangle without entering it.
 // Clip that geometry before treating an apparent city lake as a play area.
 let src=poly.map(([x,z])=>[x,z])
 if(bounds)for(let i=0;i<4&&src.length;i++){
  const a=i%2,b=1-a,value=bounds[i],sign=i<2?1:-1,out=[]
  let p=src.at(-1)
  for(const q of src){
   const left=sign*(p[a]-value)>=0,right=sign*(q[a]-value)>=0
   if(left!==right){
    const v=[]
    v[a]=value;v[b]=p[b]+(q[b]-p[b])*(value-p[a])/(q[a]-p[a])
    out.push(v)
   }
   if(right)out.push(q)
   p=q
  }
  src=out
 }
 return src.filter((p,i)=>pair(p)!==pair(src[i?i-1:src.length-1]))
}

function regions(map,buildings){
 const areas=[]
 for(const w of map.water){
  const poly=trim(w.poly,map.bounds)
  if(poly.length<3||abs(twice(poly))<1e-5)continue
  const holes=(w.holes||[]).map(p=>trim(p,map.bounds)).filter(p=>p.length>2&&abs(twice(p))>1e-5)
  areas.push({id:w.id,name:w.name||({'NS-WILLOW':'南山柳岸水塘','BG-W18':'风则江西北支河'})[w.id]||w.id,poly,holes,pool:false,
    level:tide,maxDepth:({'FZJ':5.2,'BG-W18':5.2,'HX-LAKE':3.8,'NS-LAKE':4.25,'NS-WILLOW':2.26,'NS-CREEK':2.76,'CX-CANAL':3.15,'XJ-SOUTH':4.45})[w.id]??3.25})
 }
 // Geometry and datum come from floorPlans.swimmingPool(), which also
 // supplies the matching tiled liner and a hole in the surrounding slab.
 for(const b of buildings)for(const l of b.levels||[])if(l.pool){
  const {x,z,width,length}=l.pool,X=width/2,Z=length/2
  areas.push({id:b.id+'-POOL',name:'南山游泳馆',pool:true,level:l.y-.015,base:l.y-1.371,maxDepth:1.356,
    poly:[[x-X,z-Z],[x+X,z-Z],[x+X,z+Z],[x-X,z+Z]],holes:[]})
 }
 return areas
}

function indexBanks(areas,bounds){
 const rows=new Map(),shorelines=new Map()
 // Rows retain the seam for ID lookup. It is deliberately absent from
 // shoreline distance, the terrain cut and all collision or wall meshes.
 for(const a of areas){
  a.area=0
  const rings=[a.poly,...a.holes]
  for(const p of rings){
   if((twice(p)<0)===(p===a.poly))p.reverse()
   a.area+=twice(p)*.5
   for(let i=0;i<p.length;i++){
    const start=p[i],end=p[(i+1)%p.length],[x,z]=start,[X,Z]=end,dx=X-x,dz=Z-z,L=hypot(dx,dz)
    if(L<1e-6)continue
    const u=pair(start),v=pair(end)
    const k=u<v?u+'|'+v:v+'|'+u
    const limit=!!bounds?.some((value,j)=>abs(start[j%2]-value)<1e-5&&abs(end[j%2]-value)<1e-5)
    const s={x,z,X,Z,dx,dz,nx:-dz/L,nz:dx/L,inv:1/(L*L),id:a.id,area:a,limit,u,v}
    if(shorelines.has(k))shorelines.delete(k)
    else shorelines.set(k,s)
    for(let j=floor(min(z,Z)/tile);j<=floor(max(z,Z)/tile);j++){
     if(!rows.has(j))rows.set(j,new Map())
     const row=rows.get(j)
     if(!row.has(a))row.set(a,[])
     row.get(a).push(s)
    }
   }
  }
 }
 // Track closed rings, including any actual dry islands inside a lake.
 const starts=new Map()
 for(const s of shorelines.values())starts.set(s.u,s)
 const loops=[]
 for(const start of shorelines.values())if(starts.has(start.u)){
  let e=start,points=[]
  while(e&&starts.delete(e.u)){
   points.push([e.x,e.z])
   if(e.v===start.u)break
   e=starts.get(e.v)
  }
  if(e?.v===start.u&&points.length>=3)loops.push(points)
 }
 function where(x,z){
  const row=rows.get(floor(z/tile))
  if(row)for(const [a,edges] of row){
   let inside=false
   for(let i=0;i<edges.length;i++){
    const q=edges[i]
    if((q.z>z)!==(q.Z>z)&&x<q.x+q.dx*(z-q.z)/q.dz)inside=!inside
   }
   if(inside)return a
  }
  return null
 }
 const edges=[...shorelines.values()],cells=new Map()
 function dist2(s,x,z){
  const dx=x-s.x,dz=z-s.z,t=clamp((dx*s.dx+dz*s.dz)*s.inv)
  return (dx-t*s.dx)**2+(dz-t*s.dz)**2
 }
 function candidates(x,z){
  const i=floor(x/tile),j=floor(z/tile),k=key(i,j)
  let list=cells.get(k)
  if(list)return list
  // A bank farther from the cell centre than the nearest bank plus
  // one cell diagonal cannot be nearest anywhere in this cell.
  const u=(i+.5)*tile,v=(j+.5)*tile
  let least=Infinity
  for(const e of edges)least=min(least,dist2(e,u,v))
  const limit=(sqrt(least)+Math.SQRT2*tile+.001)**2
  list=edges.filter(e=>dist2(e,u,v)<=limit)
  cells.set(k,list)
  return list
 }
 function nearest(x,z){
  let value=Infinity,edge=null
  const a=candidates(x,z)
  for(let i=0;i<a.length;i++){
   const d=dist2(a[i],x,z)
   if(d<value){value=d;edge=a[i]}
  }
  return edge
 }
 function distance(x,z){
  const s=nearest(x,z)
  return s?sqrt(dist2(s,x,z)):Infinity
 }
 function shore(x,z,maxDistance=3){
  if(!Number.isFinite(x+z)||maxDistance<0||!edges.length)return null
  const s=nearest(x,z)
  if(!s||s.limit||dist2(s,x,z)>maxDistance**2)return null
  const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv)
  const u=s.x+t*s.dx,v=s.z+t*s.dz,d=hypot(x-u,z-v)
  let nx=s.nx,nz=s.nz
  // A normal at a convex corner must let the swimmer clear both edges.
  if((t<.001||t>.999)&&d>.001){
   const sign=where(x,z)?1:-1
   const du=(x-u)*sign/d,dv=(z-v)*sign/d
   if(where(u+du*.18,v+dv*.18)&&!where(u-du*.18,v-dv*.18)){nx=du;nz=dv}
  }
  return {id:s.id,x:u,z:v,nx,nz,distance:d,pool:s.area.pool,surface:s.area.level}
 }
 return {where,distance,shore,edges,loops,nearest,dist2}
}

export function createWaterVolume({map,plans,kit,world}){
 const areas=regions(map,world?.inside?.buildings||plans?.buildings||[])
 const banks=indexBanks(areas,map.bounds)
 const spans=bridgeProfiles(map,world)
 // Position-dependent roughness. Positive y remains up on both sides of
 // zero. The reflected surface is a plane, its capillary ripples are small.
 function wave(x,z,time){
  const chop=1+.42*(kit?.rain?.value||0)
  return tide+chop*(.0125*sin(.65*x+.39*z+time*1.37)+.0075*cos(.28*x-.96*z-time*1.72)+.0035*sin(1.8*x+.44*z+time*2.51))
 }
 function surface(x,z,time=0){
  const a=banks.where(x,z)
  return a?.pool?a.level:wave(x,z,time)
 }
 function normal(x,z,time=0){
  if(banks.where(x,z)?.pool)return {x:0,y:1,z:0}
  const chop=1+.42*(kit?.rain?.value||0)
  const a=.0125*cos(.65*x+.39*z+time*1.37)
  const b=-.0075*sin(.28*x-.96*z-time*1.72)
  const c=.0035*cos(1.8*x+.44*z+time*2.51)
  const dx=-(.65*a+.28*b+1.8*c)*chop,dz=-(.39*a-.96*b+.44*c)*chop
  const t=1/hypot(dx,1,dz)
  return {x:dx*t,y:t,z:dz*t}
 }
 // The lattice has an identical diagonal to the rendered triangles. Local
 // tiles are discarded outside a bounded cache. Grid nodes use the global
 // map phase, so an evicted tile always has exactly the same heights.
 const side=tile/step,cache=new Map()
 function node(i,j){
  const a=floor(i/side),b=floor(j/side),k=key(a,b)
  let data=cache.get(k)
  if(!data){
   if(cache.size>=64)cache.delete(cache.keys().next().value)
   data=new Float32Array(side*side)
   cache.set(k,data)
  }
  const index=(j-b*side)*side+(i-a*side)
  if(data[index]!==0)return data[index]
  const x=i*step,z=j*step,area=banks.where(x,z)
  if(!area)data[index]=-.123
  else if(area.pool)data[index]=area.base
  else{
   const d=banks.distance(x,z),m=area.maxDepth
   const profile=1-Math.exp(-d*(.605+.06*cos(.127*x-.093*z))/(m-.128))
   const shoal=.208*sin(.217*x+.171*z)+.153*cos(.314*z-.17*x)+.088*cos(.563*x-.62*z)
   const silt=.056*sin(.869*x+1.297*z)+.028*cos(2.571*x-1.981*z)
   const deep=(m-.128+shoal)*profile+silt*clamp(.33*d)
   data[index]=tide-(.128+deep)
  }
  // Remove sub-micron differences between first access and a cached hit.
  return data[index]
 }
 function interpolate(x,z){
  const u=x/step,v=z/step,i=floor(u),j=floor(v),a=u-i,b=v-j
  const A=node(i,j),D=node(i+1,j+1)
  if(a>b)return A*(1-a)+node(i+1,j)*(a-b)+D*b
  return A*(1-b)+node(i,j+1)*(b-a)+D*a
 }
 function bed(x,z){
  const a=banks.where(x,z)
  return a?.pool?a.base:interpolate(x,z)
 }
 function sample(x,z,time=0){
  if(!Number.isFinite(x+z+time))return null
  const a=banks.where(x,z)
  if(!a)return null
  const b=banks.nearest(x,z),edge=sqrt(banks.dist2(b,x,z))
  const t=clamp(((x-b.x)*b.dx+(z-b.z)*b.dz)*b.inv)
  const s=a.pool?a.level:wave(x,z,time),y=a.pool?a.base:interpolate(x,z)
  const result={id:a.id,x,z,level:a.level,surface:s,bed:y,depth:s-y,edge,
   nx:edge>1e-5?(x-b.x-t*b.dx)/edge:b.nx,nz:edge>1e-5?(z-b.z-t*b.dz)/edge:b.nz,
   ceiling:Infinity,deck:null,bridge:null,pier:false,pool:a.pool,limit:b.limit}
  if(!a.pool)spans.profile(result)
  return result
 }
 return {areas,sample,shore:banks.shore,blocked:spans.blocked,where:banks.where,openness:spans.openness,
  bed,node,step,surface,normal,edges:banks.edges,loops:banks.loops,piers:spans.piers,bridges:spans.bridges,
  get stats(){return {areas:areas.length,shoreSegments:banks.edges.length,contours:banks.loops.length,
   bridges:spans.bridges.length,piers:spans.piers.length,depthTiles:cache.size}}}
}
