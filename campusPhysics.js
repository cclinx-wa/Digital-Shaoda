// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 944edd3def70c1f4
// Campus coordinate system: metres, +Y up, x east, z south.
// Reuse the walking polygons + layered ground. The fine grid below adds sweep
// tests against *rendered* instances and baked surfaces independent of culling.
import * as T from './three.module.js'
import {intactVehicleContact} from './destructionFixtures.js'
import {placeInstances} from './interactionHall.js'
import {rayCells,SurfaceEdits,addGroup,loosePose,packRanges,reachesRange} from './equipmentTiles.js'
import {polygon,limits} from './kit.js'
const {min,max,abs,floor,hypot,sqrt}=Math
const V=T.Vector3,cell=8,bin=x=>floor(x/cell),code=(i,k)=>i+65536*k
const treeTags=/^(tree|frond|bloom|broad|pool|herb|fringe|cycadStem|杏坛苏铁|室内盆栽)/
const vegetation=/绿篱|树皮|湖岸柳干|垂柳|草穗|观叶|叶片|树冠|蕨丛|灌丛|小枝|草丛|山林|落叶/
const skipMaterials=/^(?:grass|earth|shadow|ground|sky|water|grassBlades)$/i
const paved=/^(road|pave|paving|asphalt|marking|traffic|granite)$|铺地|路面|水泥地|人行道|石岸|石阶|地坪|车道|运动草皮|场地|地砖|球场地面/i
const glass=/glass|mirror|foyer|glaz|transom|nsPanel|hxSky|^lit$|幕墙|玻璃/i
export function surfaceKind(name){
 return glass.test(name)?'glass':/wood|oak|teak|timber|木/.test(name)?'wood':/metal|copper|brass|alloy|steel|metallic|alu|iron|铜|钢/i.test(name)?'metal':/brick|砖/i.test(name)?'brick':'concrete'
}
const A=new V(),B=new V(),C=new V(),D=new V(),ray=new T.Ray(),mat=new T.Matrix4()
const delta=new V(),normal=new V()
const corner=new T.Box3()
const drop0=new V(),drop1=new V()
function tri(geo,j){
 const pos=geo.attributes.position,ix=geo.index,k=j*3
 A.fromBufferAttribute(pos,ix?ix.getX(k):k)
 B.fromBufferAttribute(pos,ix?ix.getX(k+1):k+1)
 C.fromBufferAttribute(pos,ix?ix.getX(k+2):k+2)
}
// Transform a unit ray into the oriented local axes. Distances stay in metres.
// Parallel strips, reverse travel, an initial overlap, and a grazing hit all
// use the same interval as the normal time-of-impact calculation.
function boxTest(meta,idx,o,v,r,limit,topOnly=false){
 const a=meta.array,k=16*idx,b=meta.box
 const dx=o.x-a[k+12],dy=o.y-a[k+13],dz=o.z-a[k+14]
 let low=-Infinity,high=limit,side=0,sign=1
 for(let j=0;j<3;j++){
  let i=k+4*j,x=a[i],y=a[i+1],z=a[i+2],s=x*x+y*y+z*z
  if(s<1e-13)return null
  const l=1/s,q=(dx*x+dy*y+dz*z)*l,d=(v.x*x+v.y*y+v.z*z)*l
  const pad=(r+(meta.flat?.015:0))*sqrt(l),m=b.min.getComponent(j)-pad,M=b.max.getComponent(j)+pad
  if(abs(d)<1e-10){if(q<m||q>M)return null;continue}
  const enter=((d>0?m:M)-q)/d,exit=((d>0?M:m)-q)/d
  if(enter>low){low=enter;side=i;sign=d>0?-1:1}
  if(exit<high)high=exit
  if(low>high)return null
 }
 if(high<0||low>limit||topOnly&&low<-.0001)return null
 normal.set(a[side],a[side+1],a[side+2]).normalize().multiplyScalar(sign)
 return max(0,low)
}
function pillar(col,o,v,r,limit){
 const dx=o.x-col.x,dz=o.z-col.z,rr=r+col.r
 let a=v.x*v.x+v.z*v.z,b=dx*v.x+dz*v.z,c=dx*dx+dz*dz-rr*rr
 let lo=0,hi=limit
 if(a<1e-10){if(c>0)return null}
 else{const d=b*b-a*c;if(d<0)return null;let t=sqrt(d);lo=max(0,(-b-t)/a);hi=min(hi,(-b+t)/a)}
 let ny=0
 if(abs(v.y)<1e-10){if(o.y<col.low-r||o.y>col.high+r)return null}
 else{
  const l=(col.low-r-o.y)/v.y,h=(col.high+r-o.y)/v.y
  if(min(l,h)>lo){lo=min(l,h);ny=v.y>0?-1:1}
  hi=min(hi,max(l,h))
 }
 if(lo>hi)return null
 if(ny)normal.set(0,ny,0);else normal.set(dx+v.x*lo,0,dz+v.z*lo).normalize()
 return lo
}
// Ray against the cylinder of one triangle edge and its first end cap.
// Three such sweeps cover each vertex once. Unit direction, world distances.
// Test the finite axial interval even for a tangent or initial overlap.
const edgeN=new V()
function edgeTime(a,b,o,v,r,limit){
 const x=o.x-a.x,y=o.y-a.y,z=o.z-a.z
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,ss=dx*dx+dy*dy+dz*dz
 const h=x*v.x+y*v.y+z*v.z,k=x*x+y*y+z*z-r*r
 let best=Infinity,axis=0
 if(k<=0)best=0
 else if(h<0&&h*h>=k)best=k/(-h+sqrt(h*h-k))
 if(ss>1e-20){
  const dot=x*dx+y*dy+z*dz,rate=v.x*dx+v.y*dy+v.z*dz
  const q=dot/ss,d=rate/ss
  const A=1-rate*d,B=h-dot*d,C=k-dot*q
  let t=Infinity
  if(C<=0)t=0
  else if(A>1e-14&&B<0&&B*B>=A*C)t=C/(-B+sqrt(B*B-A*C))
  if(t<best&&t<=limit){
   const u=q+t*d
   if(u>=0&&u<=1){axis=u;best=t}
  }
 }
 if(best>limit||best===Infinity)return null
 edgeN.set(x+v.x*best-dx*axis,y+v.y*best-dy*axis,z+v.z*best-dz*axis)
 if(edgeN.lengthSq()>1e-20)normal.copy(edgeN).normalize()
 return best
}
// The merged assets include collapsed index strips. Their edges still
// have length and could stop a finite-radius sweep after the visible
// object had gone. Use the same area bound as the clipper and audit.
function physicalFace(){
 const x=B.x-A.x,y=B.y-A.y,z=B.z-A.z,a=C.x-A.x,b=C.y-A.y,c=C.z-A.z
 const i=y*c-z*b,j=z*a-x*c,k=x*b-y*a
 return i*i+j*j+k*k>1e-15
}
function triTest(meta,j,o,v,r,limit){
 tri(meta.geo,j)
 if(!meta.identity){A.applyMatrix4(meta.matrix);B.applyMatrix4(meta.matrix);C.applyMatrix4(meta.matrix)}
 const X=o.x+v.x*limit,Y=o.y+v.y*limit,Z=o.z+v.z*limit
 if(min(A.y,B.y,C.y)>max(o.y,Y)+r||max(A.y,B.y,C.y)<min(o.y,Y)-r||
    min(A.x,B.x,C.x)>max(o.x,X)+r||max(A.x,B.x,C.x)<min(o.x,X)-r||
    min(A.z,B.z,C.z)>max(o.z,Z)+r||max(A.z,B.z,C.z)<min(o.z,Z)-r)return null
 if(!physicalFace())return null
 T.Triangle.getNormal(A,B,C,normal)
 if(normal.dot(v)>0)normal.negate()
 if(!r){
  ray.set(o,v)
  if(!ray.intersectTriangle(A,B,C,false,D))return null
  const t=D.sub(o).dot(v)
  return t<=limit?t:null
 }
 const h=D.subVectors(o,A).dot(normal),speed=-normal.dot(v)
 if(h< -r-1e-9||h-limit*speed>r+1e-9)return null
 const t=h<=r?0:speed>1e-14?(h-r)/speed:Infinity
 if(t<=limit){
  D.copy(o).addScaledVector(v,t).addScaledVector(normal,t*speed-h)
  if(T.Triangle.containsPoint(D,A,B,C))return t
 }
 // The projected centre can be outside the polygon even while a swept
 // sphere still touches the reveal, an end cap or an oblique roof edge.
 let d=edgeTime(A,B,o,v,r,limit)
 d=edgeTime(B,C,o,v,r,d??limit)??d
 return edgeTime(C,A,o,v,r,d??limit)??d
}
// Group consecutive triangles in a stationary patch. Use the final
// draw vertices and the same transform as triTest. Surface identity
// changes on every recut and no reference survives through this map.
const rangeCache=new WeakMap()
function retainedRanges(edit){
 const {surface,faces}=edit
 const existing=rangeCache.get(surface)
 if(existing)return existing
 const vertex=new V(),box=new T.Box3(),attr=surface.geo.attributes.position
 const bounds=new Float64Array(Math.ceil(faces/8)*6)
 for(let i=0,k=0;i<faces;i+=8,k+=6){
  box.makeEmpty()
  for(let j=3*i,end=3*min(i+8,faces);j<end;j++)
   box.expandByPoint(vertex.fromBufferAttribute(attr,j).applyMatrix4(surface.matrix))
  box.min.toArray(bounds,k);box.max.toArray(bounds,k+3)
 }
 rangeCache.set(surface,bounds)
 return bounds
}
// Outside a cut, preserve the exact original contact even at the padded
// edge of a thin pane. Expand *every* plane, including front and back.
// Near any cut, test only triangles surviving the actual mesh edit.
function besideCut(holes,o,v,t,r){
 const x=o.x+t*v.x,y=o.y+t*v.y,z=o.z+t*v.z,pad=1.735*r+.00021
 for(const hole of holes){
  let near=true
  for(const p of hole.planes){
   const n=p.normal
   if(n.x*x+n.y*y+n.z*z+p.constant>pad){near=false;break}
  }
  if(near)return true
 }
 return false
}
// Test the vertical section occupied by a walking body. Clip triangles
// to the interval above the step limit and below the head, then compare
// their projection to the foot disk. No flattening of bridges or eaves.
// Two height planes plus at most 22 planes on a damage prism. Each
// plane adds at most one vertex to the convex section of a triangle.
const strips=[new Float64Array(96),new Float64Array(96)]
function clipHeight(src,dst,N,base,dir){
 let k=0,x=src[N-3],y=src[N-2],z=src[N-1],low=(y-base)*dir
 for(let j=0;j<N;j+=3){
  const X=src[j],Y=src[j+1],Z=src[j+2],high=(Y-base)*dir
  if((low<0)!==(high<0)){
   const t=low/(low-high)
   dst[k++]=x+t*(X-x);dst[k++]=base;dst[k++]=z+t*(Z-z)
  }
  if(high>=0){dst[k++]=X;dst[k++]=Y;dst[k++]=Z}
  x=X;y=Y;z=Z;low=high
 }
 return k
}
function clipCut(src,dst,N,plane){
 const n=plane.normal,k=-plane.constant
 let count=0,x=src[N-3],y=src[N-2],z=src[N-1],a=k-n.x*x-n.y*y-n.z*z
 for(let j=0;j<N;j+=3){
  const X=src[j],Y=src[j+1],Z=src[j+2],b=k-n.x*X-n.y*Y-n.z*Z
  if((a<0)!==(b<0)){
   const f=a/(a-b)
   dst[count++]=x+f*(X-x);dst[count++]=y+f*(Y-y);dst[count++]=z+f*(Z-z)
  }
  if(b>=0){dst[count++]=X;dst[count++]=Y;dst[count++]=Z}
  x=X;y=Y;z=Z;a=b
 }
 return count
}
// Circumscribe the walking disk. Use this extra clipping only for
// cut faces. A retained panel or frame may still span several floors.
const paneEdges=Array.from({length:12},(_,i)=>{
 const angle=i*Math.PI/6
 return {normal:new V(Math.cos(angle),0,Math.sin(angle)),constant:0}
})
function capsuleFace(meta,j,x,y,z,r,h,clearance=.441,cut=null,mask=null){
 tri(meta.geo,j)
 if(!meta.identity){A.applyMatrix4(meta.matrix);B.applyMatrix4(meta.matrix);C.applyMatrix4(meta.matrix)}
 const low=y+clearance,high=y+h-.024
 if(max(A.y,B.y,C.y)<low||min(A.y,B.y,C.y)>high)return false
 if(x+r<min(A.x,B.x,C.x)||x-r>max(A.x,B.x,C.x)||z+r<min(A.z,B.z,C.z)||z-r>max(A.z,B.z,C.z))return false
 if(!physicalFace())return false
 let a=strips[0],b=strips[1]
 A.toArray(a,0);B.toArray(a,3);C.toArray(a,6)
 const n=clipHeight(a,b,9,low,1)
 if(!n)return false
 let N=clipHeight(b,a,n,high,-1)
 if(!N)return false
 if(cut)for(const plane of cut.planes){
  N=clipCut(a,b,N,plane)
  if(N<9)return false
  const next=a;a=b;b=next
 }
 if(mask){
  for(const plane of paneEdges){
   plane.constant=-r-plane.normal.x*x-plane.normal.z*z
   N=clipCut(a,b,N,plane)
   if(N<9)return false
   const next=a;a=b;b=next
  }
  if(mask(meta,a[0],a[1],a[2],0,a,N))return false
 }
 let X=a[N-3],Z=a[N-1],inFace=false
 for(let k=0;k<N;k+=3){
  const u=a[k],v=a[k+2],dx=u-X,dz=v-Z
  if((v>z)!==(Z>z)&&x<X+(z-Z)*dx/dz)inFace=!inFace
  const t=min(1,max(0,((x-X)*dx+(z-Z)*dz)/(dx*dx+dz*dz||1)))
  if((x-X-dx*t)**2+(z-Z-dz*t)**2<r*r)return true
  X=u;Z=v
 }
 return inFace
}
const tempFace={identity:false,matrix:new T.Matrix4()}
function meshTest(meta,index,o,v,r,limit){
 tempFace.geo=meta.geo;tempFace.matrix.fromArray(meta.array,16*index)
 const N=(meta.geo.index||meta.geo.attributes.position).count/3
 let t=null,n
 for(let j=0;j<N;j++){
  const d=triTest(tempFace,j,o,v,r,t??limit)
  if(d!=null){t=d;n=normal.clone()}
 }
 if(t!=null)normal.copy(n)
 return t
}
export function createPhysics({map,kit,controls,scene,env,swans,renderer}){
 const base=controls.world,tiles=new Map(),metas=[],buildings=[],footprintTiles=new Map()
 const cuts=[],edits=new SurfaceEdits(),fittings=new Map(),upright=new Map()
 const stamp=(x,z)=>floor(x*.25)+4096*floor(z*.25)
 function registerFace(id,j,x,y,z,X,Y,Z){
  if(Y<.442||y>90||max(X-x,Z-z)>108)return
  if(max(X-x,Z-z)<.037&&Y-y<.045)return
  for(let i=floor((x-.62)*.25);i<=floor((X+.62)*.25);i++)for(let k=floor((z-.62)*.25);k<=floor((Z+.62)*.25);k++){
   const key=i+4096*k
   let cells=upright.get(key)
   if(!cells)upright.set(key,cells=[])
   cells.push(id,j)
  }
 }
 function remainingContact(edit,x,y,z,r,h,start=0,end=edit.faces){
  const mask=!edit.source.door&&!edit.source.natural?base.inside?.maskSource:null
  for(let j=start;j<end;j++)if(capsuleFace(edit.surface,j,x,y,z,r,h,.441,null,mask))return true
  return false
 }
 function surfaceFixture(x,y,z,r,h){
  const list=upright.get(stamp(x,z))
  if(!list)return null
  for(let i=0;i<list.length;i+=2){
   const meta=metas[list[i]],j=list[i+1]
    const edit=edits.size&&edits.at(meta,j),range=edit?.fragments?.get(j)
    if(range){
     if(!remainingContact(edit,x,y,z,r,h,range[0],range[1]))continue
    }else if(!capsuleFace(meta,j,x,y,z,r,h))continue
   return {meta,n:j}
  }
  return null
 }
 const counts={instances:0,triangles:0,ignored:0,excluded:{},unindexed:{},registered:{instances:0,triangles:0,proxies:0},eligible:{instances:0,triangles:0,proxies:0},source:{},custom:0,signs:0,trees:0,poles:0,grounds:kit.grounds.length,rounds:kit.obstacles.length}
 const initial=new T.Matrix4()
 let dynamic=()=>false,revision=0,castCount=0
 const t0=performance.now()
 function cover(x0,z0,x1,z1,fn){
  for(let iz=bin(z0);iz<=bin(z1);iz++)for(let ix=bin(x0);ix<=bin(x1);ix++)fn(code(ix,iz))
 }
 for(const b of map.buildings){
  if(b.invisible||!b.poly?.length)continue
  const [x,z,X,Z]=limits(b.poly),item={b,x,z,X,Z,height:0,proxies:0}
  buildings.push(item)
  cover(x-4,z-4,X+4,Z+4,id=>{
   let list=footprintTiles.get(id)
   if(!list)footprintTiles.set(id,list=[])
   list.push(item)
  })
 }
 function buildingAt(x,z,pad=2){
  let nearest=null,best=pad*pad
  for(const item of footprintTiles.get(code(bin(x),bin(z)))||[]){
   const {b}=item
   if(x<item.x-pad||z<item.z-pad||x>item.X+pad||z>item.Z+pad)continue
   if(polygon(b.poly,x,z))return item
   let last=b.poly.at(-1)
   for(const pt of b.poly){
    let dx=pt[0]-last[0],dz=pt[1]-last[1],u=x-last[0],v=z-last[1]
    const f=max(0,min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
    let d=(u-dx*f)**2+(v-dz*f)**2
    if(d<best){best=d;nearest=item}
    last=pt
   }
  }
  return nearest
 }
 function omit(meta,reason){
  const kind=meta.pillars?'proxies':meta.inst?'instances':'triangles'
  const table=counts.unindexed[kind]??={}
  table[reason]=(table[reason]||0)+1
  const tally=meta.skipped??={}
  tally[reason]=(tally[reason]||0)+1
 }
 function register(slot,n,x,y,z,X,Y,Z){
  const meta=metas[slot],kind=meta.pillars?'proxies':meta.inst?'instances':'triangles'
  if(!Number.isFinite(x+y+z+X+Y+Z))return omit(meta,'invalid')
  if(X<map.bounds[0]-48||x>map.bounds[2]+48||Z<map.bounds[1]-48||z>map.bounds[3]+48)return omit(meta,'outside')
  counts.eligible[kind]++
  if(max(X-x,Z-z)>650)return omit(meta,'terrainScale')
  const loose=loosePose(meta,n)
  counts.registered[kind]++
  meta.registered=(meta.registered||0)+1
  for(let iz=bin(z);iz<=bin(Z);iz++)for(let ix=bin(x);ix<=bin(X);ix++){
   const key=code(ix,iz);let tile=tiles.get(key)
   if(!tile)tiles.set(key,tile={max:-Infinity,ids:[]})
   tile.max=max(tile.max,Y)
   addGroup(tile,x,y,z,X,Y,Z,loose)
   tile.ids.push(slot,n)
  }
  return true
 }
 const seen=new Set()
 // Cell references index a dense table. A full campus used to retain
 // almost half a million object literals and nested segment objects.
 const wholeVehicles=new WeakSet()
 const stride=10,block=8192,pages=[]
 let bodies=0
 const furniture={
  get length(){return bodies},
  *[Symbol.iterator](){
   for(let i=0;i<bodies;i++){
    const a=pages[i>>>13],k=(i&8191)*stride
    const low=a[k+2],high=a[k+3]
    if(low>=1.75||high<=.44)continue
    const w=a[k+4],half=a[k+5],reach=w-half
    const dx=a[k+6]*2*reach,dz=a[k+7]*2*reach
    yield {low,high,half,edge:{x:a[k]-.5*dx,z:a[k+1]-.5*dz,dx,dz,inv:1/(dx*dx+dz*dz||1)}}
   }
  }
 }
 function bodyProxy(meta,n,x,y,z,X,Y,Z){
  const m=meta.array,k=16*n,box=meta.box
  if(y+Y<.44||y-Y>76||Y<.006||meta.ground&&Y<.095)return
  const tilted=abs(m[k+1])+abs(m[k+9])>.002
  const sx=sqrt(m[k]**2+m[k+2]**2),sz=sqrt(m[k+8]**2+m[k+10]**2)
  if(!sx&&!tilted)return
  let w=tilted?X:sx*(box.max.x-box.min.x)*.5,d=tilted?Z:sz*(box.max.z-box.min.z)*.5
  // A guardrail's long top tube must block the gaps between its uprights.
  // Keep broad flat trim out of the walking grid. The normal height test
  // still leaves the deck below a bridge clear, including after repair.
  const longRail=!tilted&&Y>=.012&&min(w,d)>=.011&&min(w,d)<.12&&Y<=.095
  if(max(w,d)<.027||min(w,d)>2.8||!longRail&&(max(w,d)>48||Y<.095&&max(w,d)>5.56))return
  let ax=tilted?1:m[k]/sx,az=tilted?0:m[k+2]/sx
  if(d>w){const tmp=ax;ax=-az;az=tmp;const f=d;d=w;w=f}
  const parked=meta.parked?.get(n)
  if(parked)wholeVehicles.add(parked)
  const i=bodies++,row=pages[i>>>13]??=new Float32Array(block*stride)
  const j=(i&8191)*stride
  row[j]=x;row[j+1]=z;row[j+2]=y-Y;row[j+3]=y+Y;row[j+4]=w;row[j+5]=d
  row[j+6]=ax;row[j+7]=az;row[j+8]=meta.id;row[j+9]=tilted||meta.name==='车漆与玻璃'||meta.geo.type==='SphereGeometry'&&w>2.8?-n-1:n
  cover(x-X-1,z-Z-1,x+X+1,z+Z+1,id=>{
   let a=fittings.get(id)
   if(!a)fittings.set(id,a=[])
   a.push(i)
  })
 }
 // Intersect the vertical axis of the body with the damage planes,
 // expanding only in the horizontal direction by the walking radius.
 // The polygon is conservative at corners and exact along a flat face.
 function touchesCut(c,x,y,z,r,h){
  let lo=y+.44,hi=y+h-.024
  if(hi<lo)lo=y
  for(const plane of c.planes){
   const n=plane.normal
   const w=r*sqrt(n.x*n.x+n.z*n.z)-plane.constant-n.x*x-n.z*z+.001
   if(n.y>0)hi=min(hi,w/n.y)
   else if(n.y<0)lo=max(lo,w/n.y)
   else if(w<0)return false
   if(hi<lo)return false
  }
  return true
 }
 function fixture(x,y,z,r,h){
  const objects=fittings.get(code(bin(x),bin(z)))
  if(objects)for(let m=0;m<objects.length;m++){
   const i=objects[m],a=pages[i>>>13],j=(i&8191)*stride
   const low=a[j+2],high=a[j+3]
   if(y+h-.024<low||high<=y+.024)continue
   const X=x-a[j],Z=z-a[j+1],ax=a[j+6],az=a[j+7]
   const u=max(0,abs(X*ax+Z*az)-a[j+4]),v=max(0,abs(Z*ax-X*az)-a[j+5])
   if(u*u+v*v>=r*r)continue
   const meta=metas[a[j+8]],t=a[j+9],n=t<0?-t-1:t
   const edit=edits.size&&edits.at(meta,n)
   if(edit&&!edit.faces)continue
   const vehicle=meta.parked?.has(n)
   if(!edit&&vehicle){
    // Intact wheel and bodywork contacts start at the shoe, not step height.
    tempFace.geo=meta.geo;tempFace.matrix.fromArray(meta.array,n*16)
    if(!intactVehicleContact(tempFace,x,y,z,r,h,capsuleFace))continue
   }else{
    if(y+h-.035<low)continue
    if(high<=y+.44){
     // The .44 m step allowance is for hard ledges. Stepping up onto
     // exposed soil must not make the planted hedge core disappear.
     // Keep the same horizontal body, until the feet clear its top.
     if(!banks.size||y<=.001||y>.5||!meta.natural||plantingSurface(x,z,0)<y-.002)continue
    }
    // Check a damaged vehicle, sheared post or detached frame against
    // its surviving mesh even when the hit was outside this body band.
    // Other long beams retain their intact profile far from the cut.
    if(edit&&(vehicle||edit.trimmed||edit.support||edit.caps||meta.custom&&!meta.geo.index||
       edit.holes.some(c=>touchesCut(c,x,y,z,r,h)))){
     if(!remainingContact(edit,x,y,z,r,h))continue
    }else if(t<0){
     tempFace.geo=meta.geo
     if(edit)tempFace.matrix.copy(edit.matrix)
     else tempFace.matrix.fromArray(meta.array,n*16)
     const count=(meta.geo.index||meta.geo.attributes.position).count/3
     let touched=false
     for(let q=0;q<count;q++)if(capsuleFace(tempFace,q,x,y,z,r,h)){touched=true;break}
     if(!touched)continue
    }
   }
   return {meta,n,x:a[j],z:a[j+1],low,high,w:a[j+4],half:a[j+5],ax,az}
  }
  return surfaceFixture(x,y,z,r,h)
 }
 const coreKeys=[]
 function catalogue(m,tag=''){
  if(!m?.isMesh||m.isSkinnedMesh||seen.has(m)||!m.geometry?.attributes.position)return
  seen.add(m)
  const geo=m.geometry,name=m.material?.name||m.name||'',total=m.instanceMatrix?.count||1
  const exclude=k=>{counts.excluded[k]=(counts.excluded[k]||0)+total}
  const hall=kit.hallDisplay
  if(m===hall?.rows)return exclude('seatLOD')
  if(m===hall?.bloom)return exclude('glare')
  const hallPart=m===hall?.chairs?'seat':m===hall?.signs?'sign':null
  if(treeTags.test(tag)||geo.userData.blades||vegetation.test(name)&&!name.includes('绿篱 · 内膛'))return exclude('vegetation')
  if(skipMaterials.test(name))return exclude(name)
  if(!m.material?.visible||m.material?.opacity<.045&&tag!=='sign')return exclude('lighting')
  if(m.material?.transparent&&m.material?.depthWrite===false&&!m.material.name&&tag==='noshadow')return exclude('decal')
  const rock=tag==='gardenRock',natural=rock||vegetation.test(name),ground=paved.test(name)
  const id=metas.length,kind=hallPart==='seat'?'wood':hallPart==='sign'?'metal':rock?'rock':natural?'tree':surfaceKind(name)
  const shape=geo.userData.proxyType||geo.type
  if(tag==='sign')counts.signs++
  counts.source[shape]=(counts.source[shape]||0)+total
  if(m.isInstancedMesh){
   const custom=!['BoxGeometry','PlaneGeometry'].includes(shape)
   if(custom)counts.custom+=total
   if(!geo.boundingBox)geo.computeBoundingBox()
   const box=geo.boundingBox,{array,originalLocal}=placeInstances(m)
   const meta={id,m,geo,name,kind,tag,natural,ground,custom,array,originalLocal,hallPart,box,flat:shape==='PlaneGeometry',inst:true}
   metas.push(meta);kit.parts?.attach(meta)
   const size=box.getSize(new V()).multiplyScalar(.5),cen=box.getCenter(new V())
   for(let n=0,k=0;k<array.length;n++,k+=16){
    const x=array[k+12]+cen.x*array[k]+cen.y*array[k+4]+cen.z*array[k+8]
    const y=array[k+13]+cen.x*array[k+1]+cen.y*array[k+5]+cen.z*array[k+9]
    const z=array[k+14]+cen.x*array[k+2]+cen.y*array[k+6]+cen.z*array[k+10]
    const X=abs(array[k])*size.x+abs(array[k+4])*size.y+abs(array[k+8])*size.z
    const Y=abs(array[k+1])*size.x+abs(array[k+5])*size.y+abs(array[k+9])*size.z
    const Z=abs(array[k+2])*size.x+abs(array[k+6])*size.y+abs(array[k+10])*size.z
    if(y+Y<-.42){counts.ignored++;omit(meta,'buried');continue}
    if(shape==='BoxGeometry'&&kit.bedBoxes?.has(y)){
     const part=kit.bedBoxes.get(y).get(x+'/'+z)
     if(part&&abs(part.height-2*Y)<1e-5&&abs(part.width-hypot(array[k],array[k+2]))<1e-5&&
        abs(part.depth-hypot(array[k+8],array[k+10]))<1e-5){
      (meta.bedParts??=new Set()).add(n)
      // The structural core reaches grade and spans the bed in both axes.
      if(part.width>=1&&part.depth>=.5&&abs(y-Y)<1e-5)coreKeys.push(id+':'+n)
     }
    }
    if(register(id,n,x-X,y-Y,z-Z,x+X,y+Y,z+Z))bodyProxy(meta,n,x,y,z,X,Y,Z)
    counts.instances++
    if(y+Y>1.85&&max(X,Y,Z)>.5){
     let owner=buildingAt(x,z,1.2)
     if(owner){owner.proxies++;owner.height=max(owner.height,y+Y)}
    }
   }
  }else{
   m.updateWorldMatrix(true,false)
   const matrix=m.matrixWorld.clone(),identity=matrix.equals(initial)
   const meta={id,m,geo,name,kind,tag,natural,ground,matrix,identity,inst:false}
   metas.push(meta)
   const N=(geo.index?.count||geo.attributes.position.count)/3
   for(let j=0;j<N;j++){
    tri(geo,j)
    if(!identity){A.applyMatrix4(matrix);B.applyMatrix4(matrix);C.applyMatrix4(matrix)}
    const x=min(A.x,B.x,C.x),y=min(A.y,B.y,C.y),z=min(A.z,B.z,C.z)
    const X=max(A.x,B.x,C.x),Y=max(A.y,B.y,C.y),Z=max(A.z,B.z,C.z)
    if(Y<-.42){counts.ignored++;omit(meta,'buried');continue}
    if(register(id,j,x,y,z,X,Y,Z))registerFace(id,j,x,y,z,X,Y,Z)
    counts.triangles++
    if(Y>1.85&&max(X-x,Y-y,Z-z)>1.2){
     const owner=buildingAt((x+X)*.5,(z+Z)*.5,1.3)
     if(owner){owner.proxies++;owner.height=max(owner.height,Y)}
    }
   }
  }
 }
 for(const {m,tag} of kit.levels)catalogue(m,tag)
 for(const m of kit.signs||[])catalogue(m,'sign')
 for(const m of scene.children){
  if(m.name==='越城 · 城市轮廓')catalogue(m,'context')
  if(m.name==='越城 · 延伸路网'||m.name==='永和塔 · 七重檐')catalogue(m,'district')
 }
 for(const g of scene.children)if(['gate','nanshan','hedong','eastsquare','library','yue','hall'].includes(g.name))g.traverse(m=>catalogue(m))
 // Sliding doors are animated outside the LOD batches. Index the whole
 // travel of both leaves once, then narrow-phase against the live transform.
 const hinges=new Map(),frame=new T.Matrix4()
 const track=(o,x,z,r)=>{
  cover(x-r-.86,z-r-.86,x+r+.86,z+r+.86,id=>{
   if(!hinges.has(id))hinges.set(id,[])
   hinges.get(id).push(o)
  })
 }
 function actuator(m,kind,local=false){
  const geo=m.geometry
  if(!geo.boundingBox)geo.computeBoundingBox()
  m.updateWorldMatrix(true,false)
  const array=local?new Float32Array(m.instanceMatrix.array.length):m.instanceMatrix.array
  const door={id:metas.length,m,geo,kind,name:m.name,inst:true,door:[],array,box:geo.boundingBox,local}
  metas.push(door)
  return door
 }
 function poseDoor(door,i){
  if(!door.local)return
  const m=door.m
  frame.fromArray(m.instanceMatrix.array,i*16).premultiply(m.matrixWorld)
  frame.toArray(door.array,i*16)
 }
 if(kit.doorSystem){
  for(const [name,m] of [['panes',kit.doorSystem.panes],['hardware',kit.doorSystem.trim]]){
   if(!m)continue
   const door=actuator(m,name==='panes'?'glass':'metal')
   for(const q of kit.entrances){
    const [x,z]=q.p.p(0,.198),r=q.step*2+.2
    for(const s of q[name]){
     const row={q,s,door,i:s.index}
     door.door[s.index]=row
     register(door.id,s.index,x-r,s.Y-s.height*.5,z-r,x+r,s.Y+s.height*.5,z+r)
     if(name==='panes')track(row,x,z,r)
    }
   }
   counts[name==='panes'?'doors':'doorFittings']=door.door.length
  }
 }
 counts.turnstiles=0
 for(const {parts,states,pose} of kit.swingSets||[]){
  for(const m of parts){
   const door=actuator(m,m===parts[0]?'metal':'glass',true)
   for(let j=0;j<states.length;j++){
    const q=states[j]
    q.broken??=new Set()
    for(let d=0;d<2;d++){
     const i=2*j+d
     const row={q,s:{d,index:i},i,door,pose:()=>{
      pose(q,j)
      for(const o of parts)o.instanceMatrix.needsUpdate=true
     }}
     door.door[i]=row
     poseDoor(door,i)
     const {array:a,box:b}=door,k=i*16
     const x=a[k+12],y=a[k+13],z=a[k+14]
     const reach=max(abs(b.min.x),abs(b.max.x))*hypot(a[k],a[k+2])+max(abs(b.min.z),abs(b.max.z))+.18
     register(door.id,i,x-reach,y+b.min.y,z-reach,x+reach,y+b.max.y,z+reach)
     if(m===parts[0]){track(row,x,z,reach);counts.turnstiles++}
    }
   }
  }
 }
 // Moving leaves block the player in their actual pose, but are not
 // permanently baked into route costs. The approach sensors still open.
 function mechanical(x,y,z,r,h){
  const rows=hinges.get(code(bin(x),bin(z)))
  if(!rows)return false
  for(const {door,i,q,s} of rows){
   if(q.broken.has(s.d))continue
   poseDoor(door,i)
   const k=i*16,a=door.array,b=door.box
   const sx=hypot(a[k],a[k+2]),sz=hypot(a[k+8],a[k+10])
   if(sx<1e-7||sz<1e-7||y+.12>a[k+13]+a[k+5]*b.max.y||y+h<a[k+13]+a[k+5]*b.min.y)continue
   const X=x-a[k+12],Z=z-a[k+14],u=(X*a[k]+Z*a[k+2])/sx,v=(X*a[k+8]+Z*a[k+10])/sz
   if(max(0,b.min.x*sx-u,u-b.max.x*sx)**2+max(0,b.min.z*sz-v,v-b.max.z*sz)**2<r*r)return true
  }
  return false
 }
 // Placement and instance translations use the same source in metres.
 // Match at the precision of the stored matrix (never a nearest search).
 const parked=new Map(),bay=(x,z)=>Math.fround(x)+','+Math.fround(z)
 for(const m of metas)if(m.inst&&m.geo?.userData?.parkedFrame){
  for(let p=0;p<m.array.length;p+=16)parked.set(bay(m.array[p+12],m.array[p+14]),m.id+':'+p/16)
 }
 // Each car has three broad walking discs. Their centres differ from
 // the instance origin, including the offset bays by the south gate.
 // Use the authored origin to bind all three to the visible vehicle.
 const carKeys=new Map()
 for(const m of metas)if(m.inst&&m.name==='车漆与玻璃'){
  for(let i=0;i<m.array.length;i+=16)carKeys.set(bay(m.array[i+12],m.array[i+14]),m.id+':'+i/16)
 }
 const cols={id:metas.length,pillars:[],kind:'stone',name:'site'}
 metas.push(cols)
 for(const ob of kit.obstacles){
  if(!Number.isFinite(ob.x+ob.z+ob.r)||ob.r<=0||ob.r>25)continue
  const {x,z,r}=ob,tree=ob.kind==='tree'||ob.kind==='evergreen'||!!ob.trunk,lamp=ob.kind==='lamp',rock=ob.kind==='rock'
  // landscape.js plants these trunks at the local terrain elevation.
  // Keep the half-metre root overlap used by terrain.js on a slope.
  // Woodland, the relief patches and garden pots already specify bounds.
  const rise=tree&&ob.ymin==null&&ob.ymax==null?max(0,kit.heightAt?.(x,z)||0):0
  if(rise>0)ob.ymin=max(0,rise-.5)
  const low=ob.ymin??0,high=ob.ymax??(tree?rise+max(2,(ob.crown||6)*.74):lamp?ob.pole:r<.18?2.2:r<.4?1.1:.84)
  // A ground post must not turn into an infinite column through an
  // overhead classroom or footbridge. Share the volume used by sweeps.
  if(ob.ymax==null&&Number.isFinite(high))ob.ymax=high
  if(tree)counts.trees++;if(lamp)counts.poles++
  // The batch index follows the authored vehicle through LOD sorting.
  // Keep the source-position join for generators without group labels.
  const group=(ob.parkedAt||ob.carAt)&&kit.parts?.proxy(ob)
  const body=group&&group.members.find(m=>m.meta&&!m.carried&&!m.visual&&m.meta.parked?.get(m.n)===group)
  const id=body&&body.meta.id+':'+body.n
  if(ob.parkedAt)ob.frameId=group?.type==='cycle'&&id||parked.get(bay(...ob.parkedAt))
  let col={x,z,r,low,high,type:tree?'tree':rock?'rock':lamp?'lamp':'fixture',ob,natural:tree||rock}
  if(ob.carAt)col.carKey=group?.type==='car'&&id||carKeys.get(bay(...ob.carAt))
  register(cols.id,cols.pillars.push(col)-1,x-r,low,z-r,x+r,high,z+r)
 }
 for(const t of tiles.values())packRanges(t)
 for(const [id,ids] of upright)upright.set(id,new Uint32Array(ids))
 counts.faceTiles=upright.size
 for(const [id,refs] of fittings)fittings.set(id,new Uint32Array(refs))
 counts.bodyProxies=furniture.length
 counts.bodyBytes=pages.length*block*stride*4
 base.fixture=fixture;base.furniture=furniture
 base.parkedMesh=o=>wholeVehicles.has(kit.parts?.proxy(o))
 // Determine where a hillside trunk starts on the immutable terrain,
 // independently of decks and cut surfaces above or below it.
 base.plantingHeight=kit.heightAt
 counts.tiles=tiles.size;counts.buildMs=Math.round(performance.now()-t0)
 function scan(x,z,X,Z,y,fn,visit){
  for(let iz=bin(z);iz<=bin(Z);iz++)for(let ix=bin(x);ix<=bin(X);ix++){
   const t=tiles.get(code(ix,iz))
   if(!t||t.max<y)continue
   if(visit){visit(t);continue}
   const ids=t.ids
   for(let i=0;i<ids.length;i+=2)fn(metas[ids[i]],ids[i+1])
  }
 }
 // Shoe contacts use a short vertical sweep. In the merged gate meshes
 // a single 8 m tile contains thousands of triangles. Filter by a smaller
 // fixed region once, then run the original narrow phase in source order.
 // Keep instances (including moving doors) and never cache a hit.
 const shoeTiles=new Map()
 let shoeRevision=revision
 function scanSole(x,z,X,Z,y,fn){
  const ix=floor(x*.5),iz=floor(z*.5)
  if(ix!==floor(X*.5)||iz!==floor(Z*.5))return scan(x,z,X,Z,y,fn)
  const tile=tiles.get(code(bin(x),bin(z)))
  if(!tile||tile.max<y)return
  if(tile.ids.length<256)return scan(x,z,X,Z,y,fn)
  if(shoeRevision!==revision){
   shoeTiles.clear()
   shoeRevision=revision
  }
  const iy=floor(y*2),id=ix+'/'+iz+'/'+iy
  let list=shoeTiles.get(id)
  if(!list){
   // y is the bottom of the swept volume, including its radius.
   // The only caller limits its total height to 102 mm.
   const x0=2*ix-1e-7,z0=2*iz-1e-7,y0=iy*.5-1e-7,x1=x0+2.000001,z1=z0+2.000001,y1=y0+.603
   const ids=tile.ids,keep=[]
   for(let i=0;i<ids.length;i+=2){
    const meta=metas[ids[i]],n=ids[i+1]
    if(meta.pillars)continue
    if(!meta.inst){
     tri(meta.geo,n)
     if(!meta.identity){A.applyMatrix4(meta.matrix);B.applyMatrix4(meta.matrix);C.applyMatrix4(meta.matrix)}
     if(max(A.x,B.x,C.x)<x0||min(A.x,B.x,C.x)>x1||
        max(A.z,B.z,C.z)<z0||min(A.z,B.z,C.z)>z1||
        max(A.y,B.y,C.y)<y0||min(A.y,B.y,C.y)>y1)continue
    }
    keep.push(ids[i],n)
   }
   list=new Int32Array(keep)
   if(shoeTiles.size>=16)shoeTiles.clear()
   shoeTiles.set(id,list)
  }
  for(let i=0;i<list.length;i+=2)fn(metas[list[i]],list[i+1])
 }
 const objKey=(meta,n)=>meta.id+':'+(meta.inst?n:'s')
 // Link helmet parts by their original placement, not by material
 // (the same generic box is also used on buildings and benches).
 for(const load of kit.cycleHelmets||[]){
  const id=parked.get(bay(...load.bay)),links=[]
  if(!id)continue
  const [slot,idx]=id.split(':').map(Number)
  const group=metas[slot].parked?.get(idx)
  if(group){
   // The same attachment is referenced by both legacy diagnostics and
   // fixture edits. Never collect a neighbouring object at a shared point.
   for(const {meta,n,carried} of group.members)if(meta&&carried)links.push({meta,n})
  }else for(const [u,v,h] of load.pieces){
   const x=Math.fround(u),z=Math.fround(v),y=Math.fround(h)
   scan(x,z,x,z,y-.16,(meta,n)=>{
    if(!meta.inst)return
    const a=meta.array,i=16*n
    if(a[i+12]===x&&a[i+13]===y&&a[i+14]===z)links.push({meta,n})
   })
  }
  if(links.length!==load.pieces.length)continue
  const [x,z,y]=load.anchor,gear={x,y,z,id,links}
  ;(metas[slot].carried??=new Map()).set(idx,gear)
  for(const {meta,n} of links)(meta.helmet??=new Map()).set(n,gear)
 }
 const water=(x,z)=>base.isWater(x,z)
 // A raised bed has a thin, textured earth finish and rigid lining.
 // When the lining is cut, retain a bank of compact earth under the
 // planting, instead of leaving the roots and a thin sheet unsupported.
 // One entry per opened bed, no work in the intact scene.
 const banks=new Map()
 function updateBanks(){
  for(const [k,b]of banks)if(!edits.has(k)){
   b.mesh.removeFromParent();b.geo.dispose();banks.delete(k)
  }
  if(!kit.bedBoxes||!kit.mat)return
  for(const k of coreKeys){
   const e=edits.get(k)
   if(!e)continue
   if(banks.has(k)){banks.get(k).holes=e.holes;continue}
   const m=e.matrix.elements,L=hypot(m[0],m[2]),W=hypot(m[8],m[10])
   const c=m[0]/L,s=-m[2]/L,x=m[12],z=m[14],height=m[5]+.002,lip=height-.072
   // Reproduce the inside dimensions and soil finish from yards.edging.
   const U=L*.5-.088,V=W*.5-.084,slope=.079
   const edge=(j,w,d,y)=>[(j===0||j===3?-1:1)*w,y,(j<2?-1:1)*d]
   const pos=[],uv=[]
   const point=(p,t)=>{pos.push(...p);uv.push(t,p[1])}
   const ring=(u,v,y)=>[0,1,2,3].map(j=>edge(j,u,v,y))
   const base=ring(U+slope,V+slope,0),rim=ring(U,V,lip),top=ring(U,V,height)
   const side=(low,high)=>{
    for(let j=0;j<4;j++){
     const n=(j+1)%4,len=j%2?2*V:2*U
     point(low[j],0);point(high[j],0);point(high[n],len)
     point(low[j],0);point(high[n],len);point(low[n],len)
    }
   }
   side(base,rim)
   const bank=pos.length/3
   // Include the retained top and four sides for sphere casts. The original
   // instanced soil finish already renders its sides and upper face.
   side(rim,top)
   for(const j of [0,2,1,0,3,2])point(top[j],0)
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.computeVertexNormals();geo.setDrawRange(0,bank)
   const mesh=new T.Mesh(geo,kit.mat('earth'))
   mesh.name='花坛 · 露土';mesh.receiveShadow=true;mesh.castShadow=true
   mesh.position.set(x,0,z);mesh.rotation.y=Math.atan2(s,c)
   mesh.updateMatrixWorld();mesh.matrixAutoUpdate=false
   scene.add(mesh)
   banks.set(k,{geo,mesh,array:mesh.matrixWorld.elements,U,V,x,z,c,s,lip,height,slope,
    extent:hypot(L,W)*.5,holes:e.holes})
  }
 }
 function plantingSurface(x,z,at){
  for(const b of banks.values()){
   const dx=x-b.x,dz=z-b.z
   if(abs(dx)>b.extent||abs(dz)>b.extent||at>=b.height)continue
   const inset=max(abs(dx*b.c-dz*b.s)-b.U,abs(dx*b.s+dz*b.c)-b.V)
   if(inset>=b.slope)continue
   const y=inset<=0?b.height:b.lip*(1-inset/b.slope)
   if(y>at&&b.holes.some(h=>h.inside(x,min(y,b.height-.004),z)))at=y
  }
  return at
 }
 // Horizontal faces still present at the bottom of a cut in solid
 // masonry. Test the clipped polygon itself, including edge slivers.
 const stockTops=[],stockProbes=[]
 function indexStock(){
  stockTops.length=stockProbes.length=0
  const active=new Set()
  for(const edit of edits.values())if(edit.stock){
   for(const cut of edit.holes)if(cut.roof&&cut.n.y>.99999)active.add(cut)
   for(const {poly,normal,cut}of edit.stock)if(normal.y>.99999){
    const p=poly[0],y=p.y
    stockTops.push({poly,y,cut,meta:edit.source})
   }
  }
  stockProbes.push(...active)
 }
 function stockHeight(x,z,y,h){
  for(const f of stockTops){
   const {center}=f.cut
   if(f.y<=h||f.y>y+.46||abs(x-center.x)>2.3||abs(z-center.z)>2.3)continue
   const poly=f.poly
   let side=0,a=poly.at(-1)
   for(const b of poly){
    const d=(x-a.x)*(b.z-a.z)-(z-a.z)*(b.x-a.x)
    if(abs(d)>1e-9){
     if(d*side<0){side=0;break}
     side=d
    }
    a=b
   }
   if(side&&!base.inside?.maskSource(f.meta,x,f.y,z,0))h=f.y
  }
  return h
 }
 // A solid fill can have a coarser body volume extending through
 // the cut plane. Release only the depth removed for this building
 // and only where the entire body fits. Keep adjacent spans solid.
 function stockOpen(o,x,y,z,r,h){
  if(!o.poly||o.thickness<1.35||!o.owner||!Number.isFinite(o.ymax))return false
  let limit=o.ymax
  for(const c of stockProbes){
   if(c.owner.id!==o.owner.id||abs(x-c.center.x)>2.3||abs(z-c.center.z)>2.3)continue
   const bottom=c.center.y-c.depth
   if(limit>c.center.y+c.front+.001||limit<=bottom||!c.inside(x,c.center.y,z,r,0))continue
   limit=bottom
   if(y>=limit-.0001||limit<o.ymin)return true
  }
  return false
 }
 const lost=(x,z,level,r=.055)=>cuts.some(c=>c.support&&abs(c.center.x-x)<3&&abs(c.center.z-z)<3&&c.inside(x,level,z,r,.008))
 function terrain(x,z,y,edge=.055){
  let top=kit.ground(x,z,y)
  if(!cuts.length)return top
  // Retain lower uncut decks and the natural terrain under an opening.
  if(top>0&&lost(x,z,top,edge))top=kit.ground(x,z,y,v=>lost(x,z,v,edge))
  if(stockTops.length)top=stockHeight(x,z,y,top)
  return banks.size?plantingSurface(x,z,top):top
 }
 base.bridgeGap=(x,z,r)=>cuts.some(c=>c.bridge&&abs(c.center.x-x)<3&&abs(c.center.z-z)<3&&
  c.inside(x,c.level,z,-min(.31,r),0))
 base.lostSurfaces=()=>cuts.filter(c=>c.support).map(c=>c.center)
 base.unsafeStep=(x,z,h)=>cuts.some(c=>c.support&&abs(c.center.x-x)<3&&abs(c.center.z-z)<3&&c.level>h+.46&&c.inside(x,c.level,z,.01))
 // Moving bodywork is queried in its current pose. A damaged car keeps
 // moving, including its opening doors and rolling wheels.
 // Only an unoccupied, parked plane is part of the static surroundings.
 // Walkers and sweeping rays share the actual GLB triangles, including the
 // canopy hinge and cut edges. Group consecutive meshlet runs in local
 // space so neither animation nor parking at a new angle rebuilds the tree.
 const hangar={id:'SX-01',nodes:[],active:()=>false},clusters=new WeakMap()
 const verticalRay=new V(0,1,0),heel=new V(),bestNormal=new V()
 function clustersFor(geo){
  let root=clusters.get(geo)
  if(root)return root
  const split=(start,end)=>{
   const box=new T.Box3(),node={box,start,end}
   if(end-start>32){
    const m=(start+end)>>>1
    node.l=split(start,m);node.r=split(m,end)
    box.copy(node.l.box).union(node.r.box)
   }else for(let i=start;i<end;i++){
    tri(geo,i)
    box.expandByPoint(A).expandByPoint(B).expandByPoint(C)
   }
   return node
  }
  root=split(0,(geo.index||geo.attributes.position).count/3)
  clusters.set(geo,root)
  return root
 }
 function frameQuery(asset,a,v,len,r,accept){
  if(!asset.active())return false
  const p=asset.center,bound=len+(asset.span||5.85)+r
  if(abs(a.x-p.x)>bound||abs(a.z-p.z)>bound||abs(a.y-p.y)>len+3.5+r)return false
  asset.prepare?.()
  let closest=-1
  const meta={}
  function visit(node,index){
   meta.box=node.box
   if(boxTest(meta,0,a,v,r,len)===null)return false
   if(node.l)return visit(node.l,index)||visit(node.r,index)
   for(let i=node.start;i<node.end;i++){
    if(!accept){
     if(capsuleFace(meta,i,a.x,a.y,a.z,r,len,.027))return true
    }else{
     const t=triTest(meta,i,a,v,r,len)
     if(t!=null&&t<len){closest=index;len=t;bestNormal.copy(normal)}
    }
   }
   return false
  }
  for(let i=0;i<asset.nodes.length;i++){
   const m=asset.nodes[i],geo=m.geometry
   if(!m.visible||!(geo.index||geo.attributes.position).count)continue
   meta.geo=geo;meta.matrix=m.matrixWorld;meta.array=meta.matrix.elements
   if(visit(clustersFor(geo),i))return true
  }
  if(closest<0)return false
  normal.copy(bestNormal)
  if(asset.skiff){
   accept(len,'vehicle',{id:'skiff/'+asset.id,name:asset.name,kind:'wood',vehicle:asset},closest)
   return true
  }
  const m=asset.nodes[closest],kind=m.material.name==='SX_Glass'?'glass':'metal'
  accept(len,'vehicle',{id:(asset.cycle?'cycle/':'parked/')+asset.id,name:asset.cycle?'校园单车':'停放的云雀',kind,vehicle:asset},closest)
  return true
 }
 function parkedContact(x,y,z,r=.345,h=1.72){
  return frameQuery(hangar,heel.set(x,y,z),verticalRay,h,r)
 }
 function cycleContact(asset,x,y,z,r=.32,h=1.72){
  return frameQuery(asset,heel.set(x,y,z),verticalRay,h,r)
 }
 const fleet=env.motors
 function vehicleContact(car,x,y,z,r,h){
  let touching=false
  fleet.pieces(car,(m,matrix,index)=>{
   if(touching)return
   const geo=car.panels?.get(index)?.patch||m.geometry
   if(!geo.attributes.position.count)return
   const row={geo,matrix,identity:false},N=(geo.index||geo.attributes.position).count/3
   for(let j=0;j<N;j++)if(capsuleFace(row,j,x,y,z,r,h)){touching=true;break}
  })
  return touching
 }
 function vehicleCast(a,v,len,r,accept){
  if(!fleet?.pieces)return
  for(const car of fleet.all){
   const pad=car.front+1.52+r
   if(abs(car.x-a.x)>len+pad||abs(car.z-a.z)>len+pad||abs(car.y-a.y)>len+4+r)continue
   fleet.pieces(car,(m,matrix,index)=>{
    const piece=car.panels?.get(index),geo=piece?.patch||m.geometry
    if(!geo.attributes.position.count)return
    if(!geo.boundingBox)geo.computeBoundingBox()
    const meta={array:matrix.elements,geo,box:geo.boundingBox}
    if(boxTest(meta,0,a,v,r,len)==null)return
    const d=meshTest(meta,0,a,v,r,len)
    if(d==null||d>=len)return
    len=d
    const kind=m.material?.name==='车窗玻璃'?'glass':'metal'
    accept(d,'vehicle',{id:'traffic/'+car.id,name:car.bus?'公交车':'城市车辆',kind,vehicle:car},index)
   })
  }
 }
 function cast(a,b,r=0,mask='all',ignoreCraft=null){
  const stamp=++castCount
  const v=delta.subVectors(b,a),len=v.length()
  if(len<1e-7)return null
  v.multiplyScalar(1/len)
  let best=len,hit=null
  function accept(t,type,meta,n){
   const p=new V().copy(a).addScaledVector(v,t)
   hit={distance:t,point:p,normal:normal.clone(),type,meta,n,material:meta?.kind??type}
   best=t
  }
  // The near-to-far traversal can visit coincident slabs in a different
  // order. Preserve the identity chosen by scan, including its first
  // occupied tile for objects spanning several tiles outside the ray.
  const precedes=(meta,n)=>{
   const right=bin(max(a.x,b.x)+r),bottom=bin(max(a.z,b.z)+r)
   for(let j=bin(min(a.z,b.z)-r);j<=bottom;j++)
   for(let i=bin(min(a.x,b.x)-r);i<=right;i++){
    const tile=tiles.get(code(i,j))
    if(!tile||tile.max<low)continue
    const ids=tile.ids
    for(let k=0;k<ids.length;k+=2){
     const m=metas[ids[k]],idx=ids[k+1]
     if(m===hit.meta&&idx===hit.n)return false
     if(m===meta&&idx===n)return true
    }
   }
   return false
  }
  let ordered=false
  const test=(meta,n)=>{
   let t,kind
   if(meta.pillars){
    if(mask==='roof'||mask==='solid'||mask==='head'||mask==='foot')return
    const col=meta.pillars[n]
    // Coarse walking discs have no surface material. For tracked objects
    // the authored meshes provide all physical hits, even after clipping.
    if(col.ob.frameId||col.carKey||col.ob.bed)return
    const group=kit.parts?.proxy(col.ob)
    if(group&&(wholeVehicles.has(group)||group.type!=='car'&&group.type!=='cycle'))return
    if(mask==='camera'&&kit.treeCast?.owns?.(col.ob))return
    t=pillar(col,a,v,r,best)
    if(t===null)return
    if(!col.natural&&cuts.length){
     const x=a.x+v.x*t,y=a.y+v.y*t,z=a.z+v.z*t
     if(cuts.some(c=>!c.small&&!c.fixture&&c.inside(x,y,z,r)))return
    }
    kind=col.type
   }else{
    if(meta.local)poseDoor(meta,n)
    const edit=edits.size&&edits.at(meta,n)
    const range=edit?.fragments?.get(n)
    if(edit&&(meta.inst||range)){
     if(!edit.faces)return
     // A large instance is registered in every tile it spans. This
     // query tests its whole remaining surface, bounded by a distance
     // that can only shrink. A second visit cannot find a nearer hit.
     // A merged mesh has separate face ranges and must keep each test.
     if(ordered&&meta.inst){
      if(edit.lastSweep===stamp)return
      edit.lastSweep=stamp
     }
     let d=meta.inst?boxTest(edit.meta,0,a,v,r,best):triTest(meta,n,a,v,r,best)
     if(d==null)return
     // The original mesh no longer describes a trimmed post, car,
     // unsupported frame or a newly closed cut. Trace that patch directly.
     const exact=edit.support||edit.trimmed||edit.caps||meta.parked?.has(n)
     if(!exact&&meta.inst&&meta.custom&&!meta.natural)d=meshTest(edit.meta,0,a,v,r,best)
     if(d==null)return
     // A downward foot ray may begin inside the former volume of a
     // clipped beam. An initial box overlap is not the surviving top.
     // A distant cut must not remove the padding on an intact plane,
     // or expose an underside inside an uncut box. Reuse the same
     // entry rules as the original there. Near the hit use real faces.
     if(!exact&&!besideCut(edit.holes,a,v,d,r+(meta.flat?.015:0))){
      if(mask==='roof'&&normal.y<.68||mask==='head'&&normal.y>-.62)return
      if((mask==='roof'||mask==='foot')&&meta.inst&&d===0&&boxTest(edit.meta,0,a,v,r,best,true)===null)return
      t=d
     }else{
      let saved=null
      const boxes=ordered&&meta.inst&&!range&&!meta.door&&!meta.local&&edit.faces>=96&&
       !edit.surface.geo.index&&retainedRanges(edit)
      const pad=r+.0003+len*1e-10
      for(let j=range?range[0]:0,end=range?range[1]:edit.faces;j<end;j++){
       if(boxes&&!(j&7)&&!reachesRange(a,v,t??best,pad,boxes,6*(j>>3))){
        j+=7;continue
       }
       const d=triTest(edit.surface,j,a,v,r,t??best)
       if(d==null||mask==='roof'&&normal.y<.68||mask==='head'&&normal.y>-.62)continue
       if(base.inside?.maskSource(meta,a.x+v.x*d,a.y+v.y*d,a.z+v.z*d,r))continue
       t=d;(saved??=new V()).copy(normal)
      }
      if(t==null)return
      normal.copy(saved)
     }
    }else{
     t=meta.inst?boxTest(meta,n,a,v,r,best,mask==='roof'||mask==='foot'):triTest(meta,n,a,v,r,best)
     if(t===null)return
     if(meta.custom&&!meta.natural){
      t=meshTest(meta,n,a,v,r,best)
      if(t===null)return
     }
     if((mask==='roof'&&normal.y<.68)||(mask==='head'&&normal.y>-.62))return
    }
    const y=a.y+t*v.y
    kind=meta.natural?meta.kind:meta.kind==='glass'?'glass':normal.y>.63&&meta.ground?'paving':normal.y>.63&&y>2?'roof':'wall'
   }
   if(kind!=='tree'&&kind!=='rock'&&base.inside?.maskSource(meta,a.x+v.x*t,a.y+v.y*t,a.z+v.z*t,r))return
   if(t<best||!hit||ordered&&t===best&&(hit.meta!==meta||hit.n!==n)&&precedes(meta,n))accept(t,kind,meta,n)
  }
  const low=min(a.y,b.y)-r
  function rangeVisit(tile){
   const ids=tile.ids,groups=tile.groups
   if(!groups){
    for(let k=0;k<ids.length;k+=2)test(metas[ids[k]],ids[k+1])
    return
   }
   const pad=(r+.015)*1.733+.035
   for(let i=0,m=-6;i<ids.length;i+=32,m+=6){
    if(i&&!reachesRange(a,v,best,pad,groups,m))continue
    for(let k=i,end=min(ids.length,k+32);k<end;k+=2)test(metas[ids[k]],ids[k+1])
   }
  }
  if(len>8&&(mask==='snow'||mask==='all')){
   ordered=true
   rayCells(a,b,v,len,r,cell,bin,()=>best,(i,j)=>{
    const tile=tiles.get(code(i,j))
    if(!tile||tile.max<low)return
    rangeVisit(tile)
   })
  }else{
   const query=mask==='foot'&&abs(v.y)>.999999&&len<=.1&&r>=0&&r<=.001?scanSole:scan
   query(min(a.x,b.x)-r,min(a.z,b.z)-r,max(a.x,b.x)+r,max(a.z,b.z)+r,low,test,
    mask==='solid'||mask==='roof'?rangeVisit:null)
  }
  if(kit.treeCast&&(mask==='snow'||mask==='camera'||mask==='airframe'||mask==='all')){
   const wood=kit.treeCast(a,v,best,r)
   if(wood&&(!hit||wood.distance<best)){hit=wood;best=wood.distance}
  }
  if(banks.size&&mask!=='roof'&&mask!=='head'&&min(a.y,b.y)<=.5+r){
   for(const bank of banks.values()){
    const d=bank.extent+r
    if(min(a.x,b.x)>bank.x+d||max(a.x,b.x)<bank.x-d||
       min(a.z,b.z)>bank.z+d||max(a.z,b.z)<bank.z-d)continue
    const t=meshTest(bank,0,a,v,r,best)
    if(t==null||t>=best&&hit)continue
    if(bank.holes.some(h=>h.inside(a.x+v.x*t-normal.x*r,a.y+v.y*t-normal.y*r,a.z+v.z*t-normal.z*r)))
     accept(t,'ground')
   }
  }
  if(base.inside){
   const room=base.inside.cast(a,v,r,best,mask)
   if(room){hit=room;best=room.distance}
  }
  const works=kit.waterWorks
  if(works&&min(a.y,b.y)-r<.12){
   const sub=works.cast(a,v,best,r,mask,triTest,normal)
   if(sub&&(!hit||sub.distance<best)){hit=sub;best=sub.distance}
  }
  // The protective back of a closed facade remains solid inside the
  // recess. It is not another destructible wall or a surveyed room.
  for(const c of cuts){
   if(!c.backed||c.center.distanceToSquared(a)>(best+4+r)**2)continue
   const slope=c.n.dot(v)
   if(slope>=-1e-6)continue
   const t=(r-c.depth-c.n.dot(a)+c.n.dot(c.center))/slope
   if(t<0||t>=best||!c.inside(a.x+t*v.x,a.y+t*v.y,a.z+t*v.z))continue
   normal.copy(c.n)
   accept(t,'lining')
  }
  if(mask==='snow'&&min(a.y,b.y)<45){
   // Only a snow sweep can meet a living subject. Never register one
   // as a cuttable scene object, a wall or an aim-assist candidate.
   const body={}
   function broad(p,rad,h,low=0){
    if(!p||p.y+h+r<min(a.y,b.y)||p.y+low-r>max(a.y,b.y))return null
    if(abs(p.x-a.x)>best+rad+r||abs(p.z-a.z)>best+rad+r)return null
    body.x=p.x;body.z=p.z;body.low=p.y+low;body.high=p.y+h;body.r=rad
    return pillar(body,a,v,r,best)
   }
   function touch(t,type){
    if(t!=null&&(t<best||!hit&&t===best))accept(t,type)
   }
   // A swing, stride or sit can put hands and heads outside the walk
   // capsule. The base actors and all streamed LODs share these joints.
   function limb(start,end,width,dy=0){
    if(!start||!end)return
    A.setFromMatrixPosition(start.matrixWorld)
    if(dy)B.set(0,dy,0).applyMatrix4(end.matrixWorld)
    else B.setFromMatrixPosition(end.matrixWorld)
    touch(edgeTime(A,B,a,v,r+width,best),'person')
    touch(edgeTime(B,B,a,v,r+width,best),'person')
   }
   function person(p,q,seated=false){
    if(!q?.root.visible||!q.bones||!q.limbs){
     touch(broad(p,.26,seated?1.394:1.73),'person')
     return
    }
    if(broad(p,1.18,2.44,-.19)==null)return
    q.root.updateMatrixWorld(true)
    const {head,chest,hips}=q.bones
    limb(head,head,.138,.091)
    limb(chest,head,.132)
    limb(hips,chest,.217)
    for(const l of q.limbs){
     limb(chest,l.arm,.135)
     limb(l.arm,l.forearm,.091)
     limb(l.forearm,l.hand,.081)
     limb(l.hand,l.digits?.[1]?.[2]||l.hand,.073)
     limb(l.thigh,l.calf,.122)
     limb(l.calf,l.foot,.094)
     limb(l.foot,l.toe,.087)
    }
   }
   for(const q of kit.crowdAgents||[])person(q.pos,q.student?.person,q.chair&&!q.standing)
   for(const q of kit.walkers?.pool||[])if(q.root.visible)person(q.root.position,q)
   for(const q of kit.diners?.cache||[])if(q?.root.visible)person(q.root.position,q,true)
   for(const q of kit.rides?.riders||[])if(q.person.root.visible)person(q.person.root.position,q.person)
   // Adults dip their heads almost a metre forward. Test actual animated
   // necks and plumage, leaving the water between smaller cygnets open.
   if(swans?.family.visible)for(const q of swans.family.children){
    if(!q.visible||broad(q.position,1.14,1,-.19)==null)continue
    q.updateMatrixWorld(true)
    for(const m of q.children)if(m.visible&&m.isMesh){
     touch(meshTest({array:m.matrixWorld.elements,geo:m.geometry},0,a,v,r,best),'swan')
    }
   }
  }
  if(min(a.y,b.y)<13&&(mask==='snow'||mask==='airframe'||mask==='camera'||mask==='all'))vehicleCast(a,v,best,r,accept)
  if(mask==='all'||mask==='snow'||mask==='camera'){
   frameQuery(hangar,a,v,best,r,accept)
   if(min(a.y,b.y)<2)for(const hull of kit.skiffs||[])if(hull!==ignoreCraft)frameQuery(hull,a,v,best,r,accept)
   if(min(a.y,b.y)<12)for(const q of kit.rides?.riders||[])if(q.vehicle)frameQuery(q.vehicle,a,v,best,r,accept)
  }
  if((mask==='all'||mask==='snow')&&!works?.submerged(a)){
   // Actual terrain heights and authored bridge decks. Never turn a whole
   // bridge into a column from the river bed to the top of its railings.
   if(min(a.y,b.y)-r<66){
    const steps=max(1,Math.ceil(best/1.1))
    const gap=t=>{
     const x=a.x+t*v.x,z=a.z+t*v.z,y=a.y+t*v.y
     // Walking feet can rest on a narrow surviving rim. The swept
     // sphere already tests that rim against its real radius above.
     // Do not give the underlying terrain a second walking margin.
     const h=terrain(x,z,y,0)
     return (h>y+1.1&&base.onBridge(x,z,.05))?y-r:y-r-h
    }
    let prev=gap(0)
    if(prev<-.001){if(!hit?.meta||best>.14){normal.set(0,1,0);accept(0,water(a.x,a.z)?'water':'ground')}}
    else for(let i=1;i<=steps;i++){
     let high=best*i/steps,g=gap(high)
     if(g<=0&&prev>=0){
      let low=best*(i-1)/steps
      for(let j=0;j<11;j++){const mid=(low+high)*.5;if(gap(mid)>0)low=mid;else high=mid}
      const x=a.x+high*v.x,z=a.z+high*v.z
      if(hit?.meta&&best-high<.14)break
      normal.set(0,1,0)
      accept(high,water(x,z)?'water':base.onBridge(x,z,.05)?'bridge':'ground')
      break
     }
     prev=g
    }
   }
  }
  if(hit&&hit.meta&&!hit.meta.pillars&&!hit.meta.vehicle&&!hit.part&&!hit.meta.waterworks){
   const p=hit.point
   const member=kit.parts?.at(hit.meta,hit.n)
   if(member&&!member.visual){
    hit.member=member;hit.material=member.kind
    hit.type=member.group.type==='lamp'?'lamp':'fixture'
    return hit
   }
   // Nearby buildings do not own freestanding planter walls. A local
   // cut must also release the overlapping pedestrian reservation.
   hit.owner=hit.meta.bedParts?.has(hit.n)?null:buildingAt(p.x,p.z,3.8)
   if(hit.meta.door)hit.door=hit.meta.door[hit.n]
   if(!hit.owner&&!['glass','tree'].includes(hit.type))hit.type=base.onBridge(p.x,p.z,.05)?'bridge':hit.type==='paving'?'paving':'fixture'
  }
  return hit
 }
 // Walking and navigation retain the original exact doorway/ramp logic.
 // Only promote a surface to a landing if approached from above. A low
 // doorway, a thin decorative sill or water cannot become a teleport target.
 function roofAt(x,z,y=130){
  if(!buildingAt(x,z,1.2))return null
  drop0.set(x,min(y,180),z);drop1.set(x,2,z)
  if(drop0.y<=2)return null
  const h=cast(drop0,drop1,0,'roof')
  return h?.owner&&h.normal.y>.68?h.point.y:null
 }
 function roofLanding(x,z,y,h=1.75,r=.29){
  if(!buildingAt(x,z,1.2))return null
  const origin=roofAt(x,z,y+.1)
  if(origin==null||origin<terrain(x,z,y)+1.9)return null
  // Avoid air vents, spires and the outside of parapets. Prefer a flat
  // support under both shoes near the flight position to an arbitrary snap.
  for(let row=0;row<=3;row++)for(let j=0;j<(row?8:1);j++){
   const a=j*Math.PI/4,u=x+.76*row*Math.cos(a),v=z+.76*row*Math.sin(a)
   const top=row?roofAt(u,v,y+.1):origin
   if(top==null||abs(top-origin)>2.65||top<terrain(u,v,y)+1.9)continue
   if(ceiling(u,top,v,r)<top+h+.06||fixture(u,top,v,r,h))continue
   let ok=true
   for(const [dx,dz] of [[r,0],[-r,0],[0,r],[0,-r]]){
    const height=roofAt(u+dx,v+dz,top+.61)
    if(height==null||abs(height-top)>.43){ok=false;break}
   }
   if(ok)return {x:u,y:top,z:v}
  }
  return null
 }
 function support(x,z,y){
  const h=terrain(x,z,y)
  if(!Number.isFinite(y)||y<h+1.9||y<2.1)return h
  const top=roofAt(x,z,y+.44)
  return top!=null&&top>h?top:h
 }
 function clear(x,y,z,r=.345,h=1.72){
  if(!Number.isFinite(x+y+z+r+h))return false
  if(base.blocked(x,z,y,r,false,h))return false
  return true
 }
 function ceiling(x,y,z,r=.2){
  const top=cast(drop0.set(x,y+.57,z),drop1.set(x,y+2.65,z),min(.145,r),'head')
  return top?top.point.y+.145:Infinity
 }
 function cameraEnd(eye,target,r=.16,ignoreCraft=null){
  const hit=cast(eye,target,r,'camera',ignoreCraft)
  return hit?max(0,hit.distance-.07):eye.distanceTo(target)
 }
 function feature(meta,n){
  const key=objKey(meta,n),old=edits.get(key)
  const matrix=old?.matrix.clone()??(meta.inst?new T.Matrix4().fromArray(meta.array,n*16):meta.matrix.clone())
  return {key,meta,n,matrix,old}
 }
 function fixturePart(part){
  const e=feature(part.meta,part.n)
  e.indices=new Set()
  const a=e.matrix.elements
  const w=hypot(a[0],a[2]),h=abs(a[5]),d=hypot(a[8],a[10])
  e.meta={...part.meta,kind:part.kind,section:{role:part.group.type,w,h,d,ux:a[0]/(w||1),uz:a[2]/(w||1)}}
  return e
 }
 function nearby(p,r){
  const result=new Map(),scope=new T.Box3().setFromCenterAndSize(p,new V(2*r,2*r,2*r))
  scan(p.x-r,p.z-r,p.x+r,p.z+r,p.y-r,(meta,n)=>{
   if(meta.pillars||meta.door||meta.natural||meta.hallPart)return
   const key=objKey(meta,n)
   if(meta.inst&&result.has(key))return
   if(meta.inst){
    const a=edits.get(key)?.matrix||mat.fromArray(meta.array,n*16)
    if(!corner.copy(meta.box).applyMatrix4(a).intersectsBox(scope))return
   }else{
    tri(meta.geo,n)
    if(!meta.identity){A.applyMatrix4(meta.matrix);B.applyMatrix4(meta.matrix);C.applyMatrix4(meta.matrix)}
    if(!scope.intersectsTriangle(_tri.set(A,B,C)))return
   }
   if(!result.has(key))result.set(key,{...feature(meta,n),indices:new Set()})
   if(!meta.inst)result.get(key).indices.add(n)
  })
  return result
 }
 const _tri=new T.Triangle()
 function refresh(){
  if(banks.size||edits.size)updateBanks()
  if(stockProbes.length||edits.size)indexStock()
  revision++;kit.invalidateBatches();renderer.shadowMap.needsUpdate=true
  controls.invalidateNav?.()
 }
 // A waist-high rail hit from above, a clipped post or the raised lower
 // edge of a fence can leave an invisible disc or wall behind. Check for
 // removed material at this step, then test the full standing cylinder
 // against the surviving triangles, including thin, long and tilted trim
 // left out of the normal walking grid. A nearby impact alone is not enough.
 // A hit from the side can overlap one from the front. Project the
 // standing disc onto the rail and find the last complete chord inside
 // each prism, starting from opposite ends. For a clipping plane, the
 // first failing chord either starts at the pole or at one of the two
 // line/circle intersections. Include both end caps of each prism.
 function railGaps(o,local,x,z,r,lo,hi){
  const {dx,dz}=o.e,d=hypot(dx,dz)
  if(d<1e-5||r<=0)return
  const u=dx/d,v=dz/d
  const aligned=c=>abs(u*c.n.x+v*c.n.z)<.025
  function extent(c,y,sign){
   let end=r
   for(const {normal:n,constant}of c.planes){
    const margin=-(n.x*x+n.y*y+n.z*z+constant)
    if(margin<0)return -Infinity
    const scale=hypot(n.x,n.z)
    if(margin>=r*scale)continue
    const along=(n.x*u+n.z*v)*sign/scale,side=abs(n.x*v-n.z*u)/scale
    const a=margin/scale
    if(-r*along>=a)return -Infinity
    end=min(end,a*along-side*Math.sqrt(max(0,r*r-a*a)))
   }
   return end
  }
  for(let i=1;i<local.length;i++)for(let j=0;j<i;j++){
   const a=local[i],b=local[j]
   if(!aligned(a)&&!aligned(b))continue
   const mid=max(lo,min(hi,(a.center.y+b.center.y)*.5))
   if(extent(a,mid,1)+extent(b,mid,-1)>=0||extent(a,mid,-1)+extent(b,mid,1)>=0)
    return [a,b]
  }
 }
 function clearedBody(o,x,y,z,r,h){
  if(h<1.1||!edits.size)return false
  const low=y+.441,high=y+h-.024,lo=max(low,o?.ymin??low),hi=min(high,o?.ymax??high)
  if(hi<=lo)return false
  const wide=o?.poly&&o.thickness>=1.65
  // A clipped seat, sports post or parked vehicle may leave the near rim of its old
  // circular volume outside the cut. Only consider its own centre if
  // an original face there was removed. The body must still clear every
  // neighbouring surface, including the uncut sides of the same object.
  const disc=o&&!o.poly&&!o.e&&!o.kind&&o.r>0&&o.r<=1&&o.ymax<=4
  const pin=disc?min(o.r,.105):0
  // A plank over a raised sidewalk can be lower than the stepping
  // threshold. Include that plank in the *ownership* test. A road
  // or the remaining foot of a chair is not a missing seat.
  const pinLow=disc&&o.ymax<=1.1?.295:.441
  let gaps,centres,local
  for(const c of cuts){
   if(c.door||c.fixture||c.small||abs(x-c.center.x)>3||abs(z-c.center.z)>3)continue
   if(c.backed&&c.n.x*(x-c.center.x)+c.n.z*(z-c.center.z)<-c.depth+r+.03)continue
   if(wide&&!c.mapped&&o.owner&&c.owner.id!==o.owner.id&&c.owner.type!=='site'&&
      (!o.owner.group||o.owner.group!==c.owner.group))continue
   const mid=max(lo,min(hi,c.center.y))
   if(c.inside(x,mid,z,r,0))(gaps??=[]).push(c)
   else if(o?.e&&o.r<=.34&&!gaps&&!c.backed&&c.localItem&&abs(c.n.y)<.05&&
     c.inside(x,mid,z,0,0))(local??=[]).push(c)
   if(disc&&c.localItem&&!c.bridge&&!c.backed&&c.inside(o.x,mid,o.z,0,0))(centres??=[]).push(c)
  }
  // Still require removed original faces and no surviving contact
  // below. This only supplements the broad aperture check.
  if(!gaps&&local?.length>1)gaps=railGaps(o,local,x,z,r,lo,hi)
  if(!gaps&&!centres)return false
  // A different edit of the same shared mesh is not evidence. Require
  // a section of this very face inside a matching prism. Large building
  // volumes do not get the rail allowance at the front or back.
  const near=wide?r:r+.18
  const reach=centres?max(near,r+o.r+pin):near
  function clippedHere(meta,j,edit){
   if(gaps)for(const c of gaps)if(edit.holes.includes(c)&&capsuleFace(meta,j,x,y,z,near,h,.441,c))return true
   if(centres)for(const c of centres)if(edit.holes.includes(c)&&capsuleFace(meta,j,o.x,y,o.z,pin,h,
     edit.source.ground?.441:pinLow,c))return true
   return false
  }
  let removed=false,solid=false
  scan(x-reach,z-reach,x+reach,z+reach,centres?y+pinLow:low,(meta,n)=>{
   if(solid||meta.pillars||meta.door)return
   const edit=edits.get(objKey(meta,n))
   if(!meta.inst){
    const range=edit?.fragments?.get(n)
    if(range){
     if(!removed&&clippedHere(meta,n,edit))removed=true
     solid=remainingContact(edit,x,y,z,r,h,range[0],range[1])
    }else solid=capsuleFace(meta,n,x,y,z,r,h)
    return
   }
   const span=edit?reach:r
   const matrix=edit?.matrix||mat.fromArray(meta.array,16*n)
   const box=corner.copy(meta.box).applyMatrix4(matrix)
   if(box.min.y>high||box.max.y<(centres&&edit?y+pinLow:low)||box.min.x>x+span||box.max.x<x-span||box.min.z>z+span||box.max.z<z-span)return
   if(edit){
    solid=remainingContact(edit,x,y,z,r,h)
    if(solid||removed)return
   }
   tempFace.geo=meta.geo;tempFace.matrix.copy(matrix)
   const count=(meta.geo.index||meta.geo.attributes.position).count/3
   for(let j=0;j<count;j++)if(edit?clippedHere(tempFace,j,edit):capsuleFace(tempFace,j,x,y,z,span,h)){
    if(edit)removed=true
    else solid=true
    break
   }
  })
  return removed&&!solid
 }
 base.opening=(o,x,y,z,r,h)=>{
  if(o.bed){
   // Restrict only the spare margin of each coarse walking disc.
   // Test the uncut core and surviving geometry normally below.
   const {x:a,z:b,c,s,half,side}=o.bed
   const dx=x-a,dz=z-b
   const u=max(0,abs(dx*c-dz*s)-half),v=max(0,abs(dx*s+dz*c)-side)
   if(u*u+v*v>r*r)return true
  }
  // A composite installation has physical pieces on either side of an
  // accessible gap. Let fixture() below the polygon loop decide body
  // contact. Camera tests use a short band and skip that later pass.
  if(o.poly&&kit.meshFootprints?.has(o.poly))
   return h>=1.1||!fixture(x,y-.441,z,r,h+.441)
  if(!cuts.length||o.kind==='tree'||o.kind==='evergreen'||o.kind==='rock'||o.trunk)return false
  if(stockProbes.length&&stockOpen(o,x,y,z,r,h))return true
  if(o.frameId){
   const edit=edits.get(o.frameId)
   if(!edit)return false
   // Body tests finish with fixture(). Short camera bands do not.
   return h>=1.1||!remainingContact(edit,x,y-.441,z,r,h+.441)
  }
  if(!o.poly&&!o.e){
   const group=kit.parts?.proxy(o)
   if(group?.damaged&&(group.type!=='car'&&group.type!=='cycle'||wholeVehicles.has(group)))return true
   // Release an authored coarse disc only where the cut overlaps the
   // walking body. Remaining posts, seats and rails still get the exact
   // triangle/instance test in fixture(), including partial cuts from above.
   const hi=min(y+h-.028,o.ymax??(o.pole||y+h)),lo=max(y+min(.438,h*.5),o.ymin??0)
   for(const c of cuts){
    if(c.door||c.fixture||c.small||!c.passable&&!c.roof||abs(x-c.center.x)>3||abs(z-c.center.z)>3)continue
    const mid=max(lo,min(hi,c.center.y))
    if(c.inside(x,mid,z,r,.012))return true
   }
   return clearedBody(o,x,y,z,r,h)
  }
  for(const cut of cuts){
   if(cut.door||cut.fixture)continue
   if(cut.roof){
    // Some authored floors also have a thin solid between the soffit
    // and the tiles. Release it only within the through-cut. Leave
    // adjacent walls, lower storeys and the real clipped edges solid.
    if(cut.support&&o.poly&&o.ymax-o.ymin<=1.25&&
       cut.inside(x,o.ymin+.002,z,r,.002)&&cut.inside(x,o.ymax-.002,z,r,.002))return true
    continue
   }
   // The far side of a railing can be open air, so a ground route is
   // not a valid test for a gap. Test the actual vertical overlap of the
   // body with this low, narrow proxy. The remaining spans and posts still
   // go through fixture() and support is determined independently.
   if(o.poly&&!cut.small&&o.thickness<1.05&&o.ymax-o.ymin<=1.67&&
      (!o.owner||o.owner===cut.owner||o.owner.id===cut.owner?.id)){
    const lo=max(o.ymin,y+.025),hi=min(o.ymax,y+h-.025)
    if(hi>lo&&cut.inside(x,lo,z,r,.01)&&cut.inside(x,hi,z,r,.01))return true
   }
   // The lateral cut preserves the indoor walking slab. While stepping
   // down outside, the foot can be below that slab with the back of the
   // capsule still over the old building volume. Check clearance from
   // the preserved sill only for that wall within one walkable step.
   const rise=cut.sill-y
   const onSill=h>=1.1&&cut.sill!=null&&rise>=-.04&&rise<=.45&&cut.passable&&cut.mapped&&
    o.poly&&o.owner&&o.owner.id===cut.owner?.id
   const foot=onSill?max(y,cut.sill):y
   // With an oblique jamb the broad wall proxy can project across the
   // shoe even when the nearest retained face is outside the capsule.
   // Allow a low lip (8 cm) at a measured sill. Keep the original body
   // radius, head clearance and detailed remaining-face check.
   if(!cut.inside(x,foot+(onSill?.22:.16),z,r,.14)||!cut.inside(x,y+h-.15,z,r,.14))continue
   if(o.owner&&!cut.mapped&&cut.owner!==o.owner&&(!o.owner.group||o.owner.group!==cut.owner?.group))continue
   if(!cut.passable){
    if(!cut.backed||cut.n.x*(x-cut.center.x)+cut.n.z*(z-cut.center.z)<-cut.depth+r+.03)continue
   }
   if(!o.poly||o.thickness<1.65||cut.backed||cut.mapped)return true
  }
  return clearedBody(o,x,y,z,r,h)
 }
 // A top-down cut into a low railing or a freestanding post may clear a
 // ground path without making a wall-shaped aperture. Reconsider only the
 // local cells. The rasteriser still checks occupancy, ground and water.
 // A top-down cut through a seat can also intersect the pavement. In
 // that case the ground pass must reconsider the cells as well as the
 // support pass, which can only close cells. Never add a bridge gap.
 const lowGap=c=>!c.door&&(!c.small||c.parked)&&!c.backed&&c.center.y<3.1&&c.center.y>-.15&&
   (!c.support||!c.bridge&&c.level>=-.05&&c.level<.44&&c.center.y>c.level+.25)
 base.passages=()=>cuts.filter(c=>c.passable||lowGap(c)).map(c=>c.center)
 base.above=(o,x,y,z)=>{
  if(!controls.roofWalk||y<2)return false
  if(!o.poly&&o.ymax==null)return y>(o.crown||o.pole||2.4)
  if(!o.poly)return false
  const surface=roofAt(x,z,y+.46)
  return surface!=null&&surface<=y+.46
 }
 base.reopen=(x,z)=>{
  // Only request a local re-raster. The navigation grid independently
  // tests the surviving mesh, neighbours, water and head clearance.
  if(cuts.some(c=>c.parked&&(x-c.center.x)**2+(z-c.center.z)**2<3.24||
    c.passable&&c.inside(x,.88,z,.44)))return true
  if(!cuts.some(c=>lowGap(c)&&abs(x-c.center.x)<3&&abs(z-c.center.z)<3))return false
  const y=base.ground(x,z,0)
  return Number.isFinite(y)&&!base.unsafeStep(x,z,y)&&!base.isWater(x,z,.405)&&clearedBody(null,x,y,z,.405,1.65)
 }
 function coverage(){
  return buildings.map(({b,height,proxies})=>({id:b.id,name:b.name,at:[b.x,b.z],collision:b.collision===false?0:(b.collision??[b.poly]).length,
   scanned:proxies,maxSurfaceY:Math.round(height*100)/100,openPlan:!!b.access,kind:b.type}))
 }
 const debug=new T.Group();debug.name='碰撞检查';scene.add(debug)
 const display=new Set()
 let lastDebug=-10
 const colors={buildings:0xffb35a,trees:0x56ff86,player:0x62e2ff,roads:0x4dc7ff,damage:0xff5555,modules:0xf387fc,nav:0xdd8cff,missing:0xff2865,bike:0xffe379}
 function resetDebug(){for(const line of [...debug.children]){debug.remove(line);line.material.dispose();line.geometry.dispose()}}
 function drawDebug(p,t,body,crowd,bike){
  if(!display.size||t-lastDebug<.15)return
  lastDebug=t;resetDebug()
  const data={}
  const line=(k,x,y,z,X,Y,Z)=>{(data[k]??=[]).push(x,y,z,X,Y,Z)}
  function ring(k,x,y,z,r,h){
   for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+Math.PI/8,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
    for(const j of [y,y+h])line(k,u,j,v,x+r*Math.cos(b),j,z+r*Math.sin(b))
    if(i%4===0)line(k,u,y,v,u,y+h,v)
   }
  }
  if(display.has('player'))ring('player',body.x,body.y,body.z,body.radius,body.height)
  if(display.has('bike')&&bike)for(const q of bike)ring('bike',q.x,q.y,q.z,q.r,q.h)
  if(display.has('trees'))for(const o of cols.pillars)if(hypot(p.x-o.x,p.z-o.z)<48)ring('trees',o.x,o.low,o.z,o.r,o.high-o.low)
  if(display.has('roads')||display.has('nav'))for(const road of base.roads){
   const {e,r}=road,d=hypot(e.dx,e.dz)||1
   if(hypot(e.x-p.x,e.z-p.z)>d+66)continue
   const y=kit.ground(e.x,e.z)+.14,Y=kit.ground(e.x+e.dx,e.z+e.dz)+.14
   for(const off of [-r,r]){let x=e.x-e.dz*off/d,z=e.z+e.dx*off/d;line('roads',x,y,z,x+e.dx,Y,z+e.dz)}
   line('nav',e.x,y,e.z,e.x+e.dx,Y,e.z+e.dz)
  }
  if(display.has('nav'))for(const n of crowd?.agents||[]){const q=n.pos||n.position||n.root?.position||n;if(Number.isFinite(q.x+q.z+q.y))ring('nav',q.x,q.y,q.z,.32,1.69)}
  if(display.has('buildings')||display.has('modules')||display.has('missing')||display.has('damage')){
   for(const item of buildings){
    if(hypot(item.b.x-p.x,item.b.z-p.z)>150)continue
    const {b}=item
    if(!item.proxies){let prev=b.poly.at(-1);for(const v of b.poly){line('missing',prev[0],1,prev[1],v[0],1,v[1]);prev=v}}
   }
   const processed=new Set()
   scan(p.x-27,p.z-27,p.x+27,p.z+27,p.y-30,(meta,n)=>{
    if(meta.pillars||processed.size>3800||!display.has('modules')&&!display.has('buildings'))return
    if(!meta.inst){
     const id=meta.id+'t'+n
     if(processed.has(id))return
     tri(meta.geo,n)
     if(!meta.identity){A.applyMatrix4(meta.matrix);B.applyMatrix4(meta.matrix);C.applyMatrix4(meta.matrix)}
     if(A.distanceToSquared(p)>20**2||edits.get(objKey(meta,n))?.rows.has(n))return
     processed.add(id)
     const k=display.has('modules')&&buildingAt(A.x,A.z,3.8)?'modules':'buildings'
     line(k,A.x,A.y,A.z,B.x,B.y,B.z)
     line(k,C.x,C.y,C.z,B.x,B.y,B.z)
     return
    }
    const key=objKey(meta,n)
    if(processed.has(key))return
    processed.add(key)
    const m=edits.get(key)?.matrix||mat.fromArray(meta.array,n*16),v=m.elements
    if(hypot(v[12]-p.x,v[14]-p.z)>38||v[13]<-500)return
    const pts=[]
    for(let i=0;i<8;i++){
     const a=meta.box.min,b=meta.box.max
     pts.push(new V(i&1?b.x:a.x,i&2?b.y:a.y,i&4?b.z:a.z).applyMatrix4(m))
    }
    const k=edits.has(key)?'damage':display.has('modules')&&buildingAt(v[12],v[14],3.8)?'modules':'buildings'
    if(k==='damage')return
    for(let i=0;i<8;i++)for(const j of [1,2,4])if(!(i&j))line(k,...pts[i].toArray(),...pts[i+j].toArray())
   })
   for(const c of cuts)for(let i=0;i<c.rim.length;i++)line('damage',...c.rim[i].toArray(),...c.rim[(i+1)%c.rim.length].toArray())
  }
  for(const k of display){
   if(!data[k]?.length)continue
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(data[k],3))
   const layer=new T.LineSegments(g,new T.LineBasicMaterial({color:colors[k],transparent:true,opacity:k==='buildings'?.46:.9,depthTest:false,depthWrite:false}))
   layer.renderOrder=4000;debug.add(layer)
  }
 }
 function toggle(key,on){if(on)display.add(key);else display.delete(key);resetDebug();lastDebug=-10}
 function mayHit(x,y,z,r){
  for(let j=bin(z-r);j<=bin(z+r);j++)for(let i=bin(x-r);i<=bin(x+r);i++)if(tiles.get(code(i,j))?.max>=y-r)return true
  return false
 }
 return {hangar,parkedContact,cycleContact,walker:controls.player,fleet,vehicleContact,portals:kit.entrances||[],metas,mechanical,fixture,clearedBody,coverage,cast,clear,mayHit,floor:support,terrain,lost,ground:terrain,roofAt,roofLanding,ceiling,cameraEnd,water,buildingAt,nearby,feature,fixturePart,counts,edits,cuts,refresh,base,drawDebug,toggle,display,
  get revision(){return revision},get casts(){return castCount},dynamic:(...a)=>dynamic(...a),setDynamic(fn){dynamic=fn}}
}

