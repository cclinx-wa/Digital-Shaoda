// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 54c19a9449810274
// World-space climbing anchors are built from the same planted matrices
// as the renderer. LOD swaps, merging and visible-prefix counts never move
// the anchors. Only a small working set needs fully transformed limbs.
import * as T from './three.module.js'
import {streetTimber} from './climbSections.js'

const {abs,min,max,hypot,sqrt,round,floor,atan2}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const V=T.Vector3, v=(...a)=>new V(...a)
const key=(x,z)=>Math.fround(x)+','+Math.fround(z)
const tags={
 tree_small_02:'阔叶行道树',jacaranda_tree:'蓝花楹',woodland:'山林常绿树',
 '湖岸柳干':'垂柳','银杏 · 树皮':'银杏','栾树 · 树皮':'栾树',
 '造型松树皮':'造型松','针叶乔木 · 涂白':'针叶乔木',
 '圆冠乔木 · 涂白':'圆冠乔木','圆冠乔木 · 树皮':'圆冠乔木'
}
const vegetation={
 palm:'门厅棕榈',banana:'芭蕉',sago:'苏铁',cycad:'苏铁',bamboo:'竹丛',
 leafPot:'盆栽',hedge:'绿篱',pine:'造型松',willow:'垂柳'
}
function readRings(geo){
 // Average closed cross-sections once per distinct tree shape. Skip the
 // duplicated texture seam vertex. All subsequent pruning is already baked.
 const p=geo.attributes.position
 return geo.woodRings.map(([first,n,count])=>{
  const line=[]
  for(let row=0;row<count;row++){
   const i=first+row*(n+1)
   let x=0,y=0,z=0,r=0
   for(let j=i;j<i+n;j++){x+=p.getX(j);y+=p.getY(j);z+=p.getZ(j)}
   x/=n;y/=n;z/=n
   for(let j=i;j<i+n;j++)r+=hypot(p.getX(j)-x,p.getY(j)-y,p.getZ(j)-z)
   line.push([x,y,z,r/n])
  }
  return line
 })
}
function sample(a,b,t){
 const q=a.clone().lerp(b,t)
 q.r=a.r+(b.r-a.r)*t
 q.arc=a.arc+(b.arc-a.arc)*t
 q.yaw=atan2(a.x-b.x,a.z-b.z)
 q.slope=atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z))
 return q
}
export function onStem(stem,y){
 let k=1
 while(k+1<stem.length&&stem[k].y<y)k++
 const a=stem[k-1],b=stem[k]
 return sample(a,b,clamp((y-a.y)/max(.0001,b.y-a.y),0,1))
}
export function onLimb(path,s){
 let k=1
 while(k+1<path.length&&path[k].arc<s)k++
 const a=path[k-1],b=path[k]
 return sample(a,b,clamp((s-a.arc)/max(.0001,b.arc-a.arc),0,1))
}
function anchors(entry){
 const {x,y,z,w,h,d,c,s,template}=entry
 const scale=min(w,d),paths=[],branches=[]
 for(const line of template.lines){
  const path=[]
  for(const [u,t,f,r] of line){
   const q=v(x+u*w*c+f*d*s,y+t*h,z+f*d*c-u*w*s)
   q.r=r*scale
   q.arc=path.length?path.at(-1).arc+path.at(-1).distanceTo(q):0
   path.push(q)
  }
  paths.push(path)
 }
 // The left-hand leader of the forked jacaranda is a second trunk.
 // Select the outside leader from the approach side and keep it all the
 // way back down. Both leaders still stop the camera and frost effects.
 const stem=paths[0],other=entry.family==='jacaranda_tree'?
  [...stem.filter(p=>p.y<paths[2][0].y-.0005),...paths[2]]:null
 function limit(axis){
  let top=axis[0].y
  for(let j=1;j<axis.length;j++){
   const a=axis[j-1],b=axis[j]
   if(b.r<.043||b.y<a.y||hypot(b.x-a.x,b.z-a.z)>max(.31,1.36*(b.y-a.y)))break
   top=b.y
  }
  return top
 }
 const top=limit(stem),otherTop=other&&limit(other)
 for(let k=1;k<paths.length;k++){
  if(other&&k===2)continue
  const path=paths[k],alt=!!other&&k===3,axis=alt?other:stem
  const joint=path[0],a=onStem(axis,joint.y)
  if(joint.y>(alt?otherTop:top)-.04||joint.distanceTo(a)>a.r+.076||joint.r<.063)continue
  // Only the continuous load-bearing portion from a real junction can
  // be used. Drooping willow tips and the thin upper whorls are never
  // included. Thresholds describe gameplay, not measured wood strength.
  let end=0
  for(let j=1;j<path.length;j++){
   const b=path[j],a=path[j-1],rise=b.y-a.y,run=hypot(b.x-a.x,b.z-a.z)
   if(b.r<.061){
    end=a.arc+(b.arc-a.arc)*clamp((a.r-.061)/(a.r-b.r),0,1)
    break
   }
   if(a.arc>.29&&abs(rise)>max(.29,1.32*run))break
   end=b.arc
  }
  let start=0
  for(;start<end;start+=.05){
   const p=onLimb(path,start),q=onStem(axis,p.y+.21)
   if(hypot(p.x-q.x,p.z-q.z)>q.r+.21&&abs(p.slope)<.96)break
  }
  if(end-start<.41)continue
  let last=start
  for(let dist=start;dist<=end;dist+=.045){
   const p=onLimb(path,dist),q=onStem(axis,p.y+.32)
   if(abs(p.slope)>1.015||hypot(p.x-q.x,p.z-q.z)<q.r+.181)break
   last=dist
  }
  if(last-start<.36)continue
  const foot=onLimb(path,start+.14)
  branches.push({entry,k,path,alt,joint,start:start+.113,end:last-.112,
   angle:atan2(foot.z-joint.z,foot.x-joint.x)})
 }
 return {entry,paths,stem,other,top,otherTop,branches}
}

// Trace contact rays against the actual bark, including all variation in
// the two GLBs and the ridges of every procedural cross-section. This
// small triangle index lives on the chosen template, never per instance.
function woodIndex(template){
 if(template.bands)return template.bands
 const g=template.geometry
 if(!g)return null
 const bands=new Map(),p=g.attributes.position,ix=g.index
 const add=(a,b,c,path=-1)=>{
  const lo=floor(50*min(p.getY(a),p.getY(b),p.getY(c))),hi=floor(50*max(p.getY(a),p.getY(b),p.getY(c)))
  for(let i=lo;i<=hi;i++){
   const row=bands.get(i)
   if(row)row.push(a,b,c,path);else bands.set(i,[a,b,c,path])
  }
 }
 if(g.woodRings){
  for(const [path,[first,n,count]] of g.woodRings.entries())for(let j=1;j<count;j++)for(let k=1;k<=n;k++){
   const i=first+j*(n+1)+k
   add(i-n-2,i-1,i,path);add(i-n-2,i,i-n-1,path)
  }
 }else for(let j=0;j<ix.count;j+=3)add(ix.getX(j),ix.getX(j+1),ix.getX(j+2))
 template.bands=bands
 return bands
}
const ray=new T.Ray(),A=v(),B=v(),C=v(),point=v()
export function barkDistance(entry,origin,dir,estimate,path=-1){
 const {template,w,h,d,c,s,x,y,z}=entry
 const bands=woodIndex(template)
 if(!bands)return estimate
 ray.origin.set(((origin.x-x)*c-(origin.z-z)*s)/w,(origin.y-y)/h,((origin.z-z)*c+(origin.x-x)*s)/d)
 ray.direction.set((dir.x*c-dir.z*s)/w,dir.y/h,(dir.z*c+dir.x*s)/d)
 const scale=ray.direction.length()
 if(scale<1e-8)return estimate
 ray.direction.divideScalar(scale)
 const p=template.geometry.attributes.position,low=50*ray.origin.y
 const high=low+50*dir.y*(estimate*2.45+.068)/h
 let best=Infinity
 for(let i=floor(min(low,high));i<=floor(max(low,high));i++){
  const row=bands.get(i)
  if(!row)continue
  for(let k=0;k<row.length;k+=4){
   if(path>=0&&row[k+3]>=0&&row[k+3]!==path)continue
   A.fromBufferAttribute(p,row[k]);B.fromBufferAttribute(p,row[k+1]);C.fromBufferAttribute(p,row[k+2])
   if(!ray.intersectTriangle(A,B,C,false,point))continue
   const t=ray.origin.distanceTo(point)/scale
   if(t>estimate*.43&&t<estimate*2.45+.068&&abs(t-estimate)<abs(best-estimate))best=t
  }
 }
 return best===Infinity?estimate:best
}

// A secondary branch on an imported tree can be behind a heel even
// with an exposed toe. Intersect just the narrow band at this height.
export function heelClearance(entry,p){
 const {template,w,h,d,c,s,x,y,z}=entry
 const row=woodIndex(template)?.get(floor(50*((p.y-y)/h)))
 if(!row)return .15
 const g=template.geometry.attributes.position
 const u=(p.x-x)*c-(p.z-z)*s,t=(p.y-y)/h,f=(p.z-z)*c+(p.x-x)*s
 let closest=.15*.15,left=0,right=0
 for(let k=0;k<row.length;k+=4){
  let i=row[k],j=row[k+1],l=row[k+2]
  const m=g.getY(i)>t,n=g.getY(j)>t,o=g.getY(l)>t
  if(m===n&&m===o)continue
  if(m===n){const a=i;i=l;l=a}else if(m===o){const a=i;i=j;j=a}
  const a=g.getY(i),q=(t-a)/(g.getY(j)-a),r=(t-a)/(g.getY(l)-a)
  const X=g.getX(i),Z=g.getZ(i)
  const x0=(X+(g.getX(j)-X)*q)*w-u,z0=(Z+(g.getZ(j)-Z)*q)*d-f
  const x1=(X+(g.getX(l)-X)*r)*w-u,z1=(Z+(g.getZ(l)-Z)*r)*d-f
  const dx=x1-x0,dz=z1-z0
  if((z0>0)!==(z1>0)){
   if(x0-z0*dx/dz>0)right++
   else left++
  }
  const along=clamp(-(x0*dx+z0*dz)/max(1e-12,dx*dx+dz*dz),0,1)
  closest=min(closest,(x0+dx*along)**2+(z0+dz*along)**2)
 }
 return sqrt(closest)*(left%2&&right%2?-1:1)
}

// Vertical projection against upward-facing bark. A proposed foothold
// must hit a real triangle of the selected limb. In particular, a gap
// between two independently modelled GLB forks is never a floor.
export function barkTop(entry,path,p,span=.176){
 const {template,w,h,d,c,s,x,y,z}=entry
 const bands=woodIndex(template)
 if(!bands)return null
 const u=((p.x-x)*c-(p.z-z)*s)/w,f=((p.z-z)*c+(p.x-x)*s)/d
 const g=template.geometry.attributes.position
 const lo=floor(50*(p.y-y-span)/h),hi=floor(50*(p.y-y+span)/h)
 let top=null
 for(let i=lo;i<=hi;i++){
  const row=bands.get(i)
  if(!row)continue
  for(let k=0;k<row.length;k+=4){
   if(row[k+3]>=0&&row[k+3]!==path)continue
   const a=row[k],b=row[k+1],c=row[k+2]
   const x=g.getX(a),z=g.getZ(a),bx=g.getX(b)-x,bz=g.getZ(b)-z,cx=g.getX(c)-x,cz=g.getZ(c)-z
   const det=bz*cx-bx*cz
   if(det<=1e-13)continue
   const r=((f-z)*cx-(u-x)*cz)/det,t=(bz*(u-x)-bx*(f-z))/det
   if(r<-.00001||t<-.00001||r+t>1.00001)continue
   const hit=y+h*(g.getY(a)*(1-r-t)+g.getY(b)*r+g.getY(c)*t)
   if(abs(hit-p.y)<=span&&(top==null||hit>top))top=hit
  }
 }
 return top
}

// Unit ray against the truncated cone between two successive bark rings
// and its rounded caps. Sphere sweeps expand each radius by the probe.
function contact(a,b,o,u,pad,limit){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
 const x=o.x-a.x,y=o.y-a.y,z=o.z-a.z
 const dd=dx*dx+dy*dy+dz*dz,h=x*u.x+y*u.y+z*u.z,q=x*x+y*y+z*z
 let best=Infinity
 function cap(k,r){
  const X=x-dx*k,Y=y-dy*k,Z=z-dz*k,m=X*X+Y*Y+Z*Z-r*r
  if(m<=0){best=0;return}
  const b=X*u.x+Y*u.y+Z*u.z
  if(b<0&&b*b>=m)best=min(best,m/(-b+sqrt(b*b-m)))
 }
 cap(0,a.r+pad);cap(1,b.r+pad)
 if(dd>1e-12&&best!==0){
  const along=(x*dx+y*dy+z*dz)/dd,rate=(u.x*dx+u.y*dy+u.z*dz)/dd
  const dr=b.r-a.r,R=a.r+pad+along*dr,K=rate*dr
  const A=1-rate*rate*dd-K*K,B=h-along*rate*dd-R*K,C=q-along*along*dd-R*R
  if(C<=0&&along>=0&&along<=1)return 0
  const disc=B*B-A*C
  if(disc>=0&&abs(A)>1e-10){
   const t=(-B-sqrt(disc))/A
   const s=along+rate*t
   if(t>=0&&s>=0&&s<=1)best=min(best,t)
  }
 }
 return best<=limit?best:Infinity
}
function coarseHeight(line,h,rScale){
 let last=0
 for(const point of line){
  if(point[3]*rScale<.043)break
  last=point[1]*h
 }
 return last
}

export function createTreeAnchors({kit,world,map}){
 const entries=[],grid=new Map(),roots=new Map(),owned=new WeakMap(),stock=new Map()
 const cache=new Map(),byId=new Map(),groups={}
 const bin=x=>floor(x/8),cell=(x,z)=>x+65536*z
 const cols=world.metas?.find(m=>m.pillars)
 for(let i=0;i<kit.obstacles.length;i++){
  const ob=kit.obstacles[i]
  if(!(ob.kind==='tree'||ob.kind==='evergreen'||ob.trunk))continue
  roots.set(key(ob.x,ob.z),ob)
 }
 const number=new WeakMap()
 if(cols)for(let j=0;j<cols.pillars.length;j++)if(cols.pillars[j].type==='tree')number.set(cols.pillars[j].ob,j)
 function summarize(name,exclude){
  const q=groups[name]??={total:0,eligible:0,excluded:{},reached:0}
  q.total++
  if(exclude)q.excluded[exclude]=(q.excluded[exclude]||0)+1
  else q.eligible++
 }
 function model(geometry,family){
  const id=geometry||family
  if(stock.has(id))return stock.get(id)
  const lines=streetTimber[family]||geometry?.woodRings&&readRings(geometry)
  if(!lines)return null
  let extent=0,above=0,below=0
  for(const line of lines)for(const [x,y,z,r] of line){
   extent=max(extent,hypot(x,z)+r);above=max(above,y+r);below=min(below,y-r)
  }
  const template={lines,geometry,extent,above,below}
  stock.set(id,template)
  return template
 }
 const [x0,z0,x1,z1]=map.bounds
 for(const batch of kit.levels){
  const {m,tag,origin}=batch,family=m.material?.name
  if(!m.isInstancedMesh||!Object.hasOwn(tags,family))continue
  let geometry=origin||m.geometry
  if(streetTimber[family]||family==='woodland'){
   if(tag!=='treenear')continue
   const mesh=kit.scene.getObjectByName(family==='woodland'?'山林 · 常绿树皮':'行道树干 '+family)
   geometry=mesh?.geometry
  }
  const template=model(geometry,family),species=tags[family]
  const data=batch.raw||m.instanceMatrix.array
  for(let i=0;i<data.length;i+=16){
   const x=data[i+12],y=data[i+13],z=data[i+14],w=hypot(data[i],data[i+2]),h=data[i+5],d=hypot(data[i+8],data[i+10])
   const ob=roots.get(key(x,z))
   if(!template||!(w*h*d>0)){summarize(species,'无有效近景树干');continue}
   const id='tree/'+family+'/'+round(x*1000)+'/'+round(z*1000)
   const scale=min(w,d),reach=max(w,d)*template.extent
   const cap=coarseHeight(template.lines[0],h,scale)
   const excluded=x<x0||z<z0||x>x1||z>z1?'场景可步行范围外':
    cap<2.04?'连续可握主干过短或过细':null
   const e={x,y,z,w,h,d,c:data[i]/w,s:data[i+8]/d,species,family,id,template,ob,n:ob&&number.get(ob),
    top:y+template.above*h,bottom:y+template.below*h,reach,cap,excluded,seen:0,nearVisit:0}
   if(ob)owned.set(ob,e)
   entries.push(e);byId.set(id,e);summarize(species,excluded)
   for(let j=bin(z-reach);j<=bin(z+reach);j++)for(let k=bin(x-reach);k<=bin(x+reach);k++){
    const key=cell(k,j)
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(e)
   }
  }
 }
 for(const ob of roots.values())if(!owned.has(ob)){
  const name=ob.species||ob.garden
  summarize(vegetation[name]||name||'其他植被',vegetation[name]?'低矮、密丛或非承重植株':'无可配对的真实枝干')
 }
 let stamp=0
 function near(x,z,r,fn){
  const visit=++stamp
  for(let j=bin(z-r);j<=bin(z+r);j++)for(let k=bin(x-r);k<=bin(x+r);k++){
   const list=grid.get(cell(k,j))
   if(!list)continue
   for(const e of list){
    if(e.nearVisit===visit||(e.x-x)**2+(e.z-z)**2>r*r)continue
    e.nearVisit=visit;fn(e)
   }
  }
 }
 function resolve(e){
  if(!e||e.excluded)return null
  const cached=cache.get(e)
  if(cached)return cached
  if(cache.size>=72)cache.delete(cache.keys().next().value)
  const result=anchors(e);cache.set(e,result)
  return result
 }
 function cast(o,u,limit,r=0,body=false,footing=null,only=null){
  if(limit<0||!Number.isFinite(limit))return null
  const visit=++stamp
  let hit=null,best=limit
  const end=o.z+limit*u.z
  for(let j=bin(min(o.z,end)-r);j<=bin(max(o.z,end)+r);j++){
   const d0=abs(u.z)<1e-8?0:(j*8-r-o.z)/u.z,d1=abs(u.z)<1e-8?best:((j+1)*8+r-o.z)/u.z
   const a=o.x+clamp(d0,0,best)*u.x,b=o.x+clamp(d1,0,best)*u.x
   for(let k=bin(min(a,b)-r);k<=bin(max(a,b)+r);k++){
    const list=grid.get(cell(k,j))
    if(!list)continue
    for(const e of list){
     if(e.seen===visit||only&&only!==e)continue
     e.seen=visit
     const y=o.y+u.y*best
     if(min(o.y,y)-r>e.top||max(o.y,y)+r<e.bottom)continue
     const X=o.x-e.x,Z=o.z-e.z,q=u.x*u.x+u.z*u.z
     const d=clamp(q>1e-12?-(X*u.x+Z*u.z)/q:0,0,best)
     if((X+d*u.x)**2+(Z+d*u.z)**2>(e.reach+r)**2)continue
     let obj=cache.get(e)
     if(!obj){
      if(cache.size>=72)cache.delete(cache.keys().next().value)
      obj=anchors(e);cache.set(e,obj)
     }
     for(let i=0;i<obj.paths.length;i++){
      const path=obj.paths[i]
      if(i&&path[0].r<(body ? .046 : .027))continue
      for(let f=1;f<path.length;f++){
       const p=path[f-1],q=path[f],pad=r+max(p.r,q.r)
       if(min(o.y,y)>max(p.y,q.y)+pad||max(o.y,y)<min(p.y,q.y)-pad)continue
       if(body&&(max(p.r,q.r)<.036||o.x<min(p.x,q.x)-pad||o.x>max(p.x,q.x)+pad||
        o.z<min(p.z,q.z)-pad||o.z>max(p.z,q.z)+pad))continue
       // A rising support passes between the balancing feet. Only this
       // limb has shin clearance, never a neighbouring bough or the bole.
       const base=footing?.entry===e&&footing.k===i
       const t=base?contact(p,q,shin,u,r,best-.25):contact(p,q,o,u,r,best)
       if(!Number.isFinite(t))continue
       if(body)return true
       const point=o.clone().addScaledVector(u,t),axis=q.clone().sub(p)
       const normal=point.clone().sub(p)
       normal.addScaledVector(axis,-clamp(normal.dot(axis)/max(1e-12,axis.lengthSq()),0,1))
       if(normal.lengthSq()<1e-12)normal.copy(u).negate()
       normal.normalize()
       hit={distance:t,point,normal,type:'tree',treeId:e.id,branch:i,material:'wood',n:e.n,
        meta:e.n!=null?cols:{id:e.id,kind:'tree',name:e.species,natural:true}}
       best=t
      }
     }
    }
   }
  }
  return hit
 }
 cast.owns=ob=>owned.has(ob)
 // The climbing capsule checks the actual crown, including neighbouring
 // branches and either leader of a fork. Ignore pliable leaf-bearing tips.
 const vertical=v(0,1,0),from=v(),shin=v()
 // A ground circle can end inside the sloping side of a real bole.
 // Use the same vertical capsule as a prospective grip. Only query the
 // registered tree in this bucket, near its planting level. A climb
 // which explicitly ignores that column must never add it back.
 cast.trunkContact=(ob,x,y,z,r,height)=>{
  if((ob.x-x)**2+(ob.z-z)**2>(ob.r+1)**2)return false
  const tree=owned.get(ob)
  if(!tree||abs(tree.y-y)>.93)return false
  const pad=min(r,max(.212,r*.8))
  return !!cast(from.set(x,y+.306,z),vertical,max(.01,height-.465),pad,true,null,tree)
 }
 cast.overlaps=(p,r=.168,height=1.63,footing=null)=>{
  if(footing)shin.set(p.x,p.y+.556,p.z)
  return !!cast(from.set(p.x,p.y+.306,p.z),vertical,max(.01,height-.465),r,true,footing)
 }
 // Full per-tree expansion is deliberately opt-in for the coverage audit.
 function survey(){
  const rows=[]
  for(const e of entries){
   const tree=resolve(e)
   rows.push({id:e.id,species:e.species,x:e.x,y:e.y,z:e.z,proxy:e.n??null,reason:e.excluded,
    travel:tree?max(0,tree.top-e.y-1.62):0,branches:tree?.branches.length||0})
  }
  return rows
 }
 return {entries,byId,groups,near,resolve,cast,survey,get cached(){return cache.size}}
}
