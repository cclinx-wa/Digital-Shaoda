// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f4160d4444202f89
// One graph per building. Exterior legs remain with the campus navigator.
// The same graph and vertical coordinates drive both directions of the trip.
import {routesFor as layoutRoutes,campusWalkways} from './floorPlans.js'
import {walkways} from './walkways.js'
const {abs,min,max,hypot}=Math
const pt=([x,y,z])=>({x,y,z})
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const combine=(...paths)=>paths.flat().filter((p,i,l)=>i===0||distance(p,l[i-1])>.005)
export function indoorRoutes(inside,world){
 const cache=new Map(),map=new Map(inside.buildings.map(b=>[b.id,b]))
 const outside=new Map(),approaches=[]
 const hash=(x,z)=>Math.round(x*100)+'/'+Math.round(z*100)
 function anchor(b,x,y,z){
  const id=hash(x,z)
  if(!outside.has(id))outside.set(id,[])
  outside.get(id).push({b,y})
 }
 for(const b of inside.buildings){
  for(const e of b.entrances){
   anchor(b,...e.outside)
   approaches.push({b,p:pt(e.outside)})
  }
  for(const l of b.levels)for(const r of l.rooms)if(r.native)anchor(b,r.target[0],r.targetY??l.y,r.target[1])
 }
 function graph(b){
  if(typeof b==='string')b=map.get(b)
  if(cache.has(b))return cache.get(b)
  const g=layoutRoutes(b),points=g.nodes.map(pt),adj=points.map(()=>[])
  for(const [a,c] of g.edges){
   const edge={l:distance(points[a],points[c]),good:true,version:-1}
   adj[a].push([c,edge]);adj[c].push([a,edge])
  }
  const row={g,points,adj}
  cache.set(b,row);return row
 }
 // Upstairs links are part of the same pedestrian network. Assemble only
 // the small connected group being queried. A building can also have
 // independent entrances (gatehouses); each still has a street route.
 const joins=[],portals=new Map(),clusters=new Map()
 for(const b of inside.buildings)for(const l of b.levels)for(const e of l.links||[]){
  if(e.junction)portals.set(e.code,{b,e})
  if(e.leadsTo==='NS-HIGHBASE-2'){
   const to=map.get(e.leadsTo),dest=to?.levels.find(t=>t.n===l.n)
   const out=l.route?.points?.[2],end=dest?.route?.points?.[3]
   if(!out||!end)continue
   joins.push({a:b,b:to,path:[[out[0],l.y,out[1]],[214.838,e.y,522.935],
     e.outside,[e.c[0],e.y,e.c[1]],[end[0],dest.y,end[1]]].map(pt)})
  }
 }
 for(const bridge of [...walkways,...campusWalkways])for(const [from,to,path] of bridge.segments){
  const a=portals.get(from),b=portals.get(to)
  if(a&&b)joins.push({a:a.b,b:b.b,path:combine([pt(a.e.outside)],path.map(pt),[pt(b.e.outside)])})
 }
 for(const {a,b} of joins){
  const members=new Set([...(clusters.get(a)?.members||[a]),...(clusters.get(b)?.members||[b])])
  const cluster={members}
  for(const q of members)clusters.set(q,cluster)
 }
 function alongBridge(p){
  if(!(p.y>2.9))return
  for(const {a,path} of joins){
   for(let i=1;i<path.length;i++){
    const s=path[i-1],e=path[i]
    const X=e.x-s.x,Z=e.z-s.z,t=max(0,min(1,((p.x-s.x)*X+(p.z-s.z)*Z)/(X*X+Z*Z||1)))
    if(abs(p.y-(s.y+(e.y-s.y)*t))<.44&&(p.x-s.x-X*t)**2+(p.z-s.z-Z*t)**2<2.42**2)return a
   }
  }
 }
 function assembled(b){
  const cluster=clusters.get(b)
  if(!cluster)return graph(b)
  if(cluster.graph)return cluster.graph
  const {members}=cluster,points=[],adj=[],offset=new Map()
  function join(i,j){
   const e={l:distance(points[i],points[j]),good:true,version:-1}
   adj[i].push([j,e]);adj[j].push([i,e])
  }
  for(const m of members){
   const g=graph(m),n=points.length
   offset.set(m,n)
   points.push(...g.points)
   for(const links of g.adj)adj.push(links.map(([k,e])=>[k+n,e]))
  }
  const index=(m,p)=>{
   const i=graph(m).points.findIndex(q=>distance(p,q)<.009)
   return i===-1?-1:offset.get(m)+i
  }
  for(const {a,b,path} of joins){
   if(!members.has(a))continue
   let i=index(a,path[0]),end=index(b,path.at(-1))
   if(i<0||end<0)continue
   for(let k=1;k<path.length-1;k++){
    const j=points.length
    points.push(path[k]);adj.push([]);join(i,j);i=j
   }
   join(i,end)
  }
  return cluster.graph={points,adj}
 }
 function building(p){
  if(p.bid&&map.has(p.bid))return map.get(p.bid)
  const entry=outside.get(hash(p.x,p.z))?.find(t=>abs(t.y-p.y)<.36)
  if(entry)return entry.b
  // A physical stop on an exterior step is rarely centred to one cm.
  // Match the adjacent landing within half a capsule, on the same level,
  // with a clear link. Room targets and distant streets use their own rules.
  let best=.17**2,building
  for(const {b,p:q} of approaches){
   const d=(p.x-q.x)**2+(p.z-q.z)**2
   if(d>=best||abs(p.y-q.y)>.36)continue
   if(!inside.line(p,q,.325,true)||world.cuts.length&&!clear(p,q))continue
   best=d;building=b
  }
  // Shared porches can be inside the neighbouring wing's footprint.
  // Give a verified nearby entrance the same priority as its exact centre.
  return building||inside.at(p.x,p.y+.32,p.z)?.b||alongBridge(p)
 }
 function clear(a,b){
  const L=distance(a,b)
  if(abs(a.y-b.y)>.44||!inside.line(a,b,.325,true))return false
  for(let i=0,n=max(1,Math.ceil(L/.136));i<=n;i++){
   const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t
   if(abs(inside.ground(x,z,y)-y)>.42)return false
  }
  return true
 }
 // Overlay local detours on the immutable circulation plan. No baked route
 // may cross a missing slab, even after its sector has left the render cache.
 function withCuts(row){
  if(!world.cuts.length)return row
  if(row.overlay===world.revision)return row.current
  row.overlay=world.revision
  const points=row.points.slice(),adj=row.adj.map(a=>a.slice())
  row.current={points,adj}
  for(const c of world.cuts){
   if(c.door||c.small||!c.passable&&!c.roof&&!c.steps)continue
   const {x,y,z}=c.center
   if(!row.points.some(q=>abs(q.x-x)<20&&abs(q.z-z)<20&&abs(q.y-y)<3.15))continue
   const candidates=[]
   if(c.roof||c.steps){
    const r=max(.87,...c.rim.map(q=>hypot(q.x-x,q.z-z)))+.345
    for(let j=0;j<12;j++){
     const t=j*Math.PI/6,X=x+r*Math.sin(t),Z=z+r*Math.cos(t),Y=inside.ground(X,Z,y+.39)
     if(abs(Y-y)<.52)candidates.push({x:X,y:Y,z:Z})
    }
   }
   if(c.passable&&!c.roof){
    for(const s of [-1,0,1]){
     const X=x+.54*s*c.n.x,Z=z+.54*s*c.n.z,Y=inside.ground(X,Z,y)
     if(y-Y>=-.04&&y-Y<=2.34&&c.inside(X,Y+.43,Z,.32,.14)&&c.inside(X,Y+1.64,Z,.32,.14))
      candidates.push({x:X,y:Y,z:Z})
    }
   }
   for(const p of candidates){
    if(!Number.isFinite(p.y)||!clear(p,p))continue
    const a=points.length,branches=[]
    for(let j=0;j<a;j++){
     const q=points[j]
     if(abs(q.y-p.y)>.44||abs(q.x-p.x)>15||abs(q.z-p.z)>15)continue
     const l=distance(p,q)
     if(l<.1||l>15||!clear(p,q))continue
     branches.push([j,{l,version:world.revision,good:true}])
    }
    if(!branches.length)continue
    points.push(p);adj.push(branches)
    for(const [j,e] of branches)adj[j].push([a,e])
   }
  }
  return row.current
 }
 function nearest(p,row){
  let best=Infinity,id=-1
  const options=[]
  for(let i=0;i<row.points.length;i++){
   const q=row.points[i],d=distance(p,q)
   if(d<.00001)return i
   if(d<best){best=d;id=i}
   if(abs(p.y-q.y)<.77&&d<16)options.push([d,i])
  }
  if(options.length){
   options.sort((a,b)=>a[0]-b[0])
   for(const [,i] of options.slice(0,22)){
    const q=row.points[i]
    if(!inside.line(p,q,.286,true))continue
    if(!world.cuts.length||abs(p.y-q.y)>.44||clear(p,q))return i
   }
  }
  if(id<0||best>20)return -1
  // May stand halfway up a long flight, far above the lower end.
  return inside.line(p,row.points[id],.247,true)?id:-1
 }
 function valid(a,b,e){
  if(e.version===world.revision)return e.good
  e.version=world.revision;e.good=true
  const range=(e.l*.5+3.4)**2
  for(const c of world.cuts){
   const p=c.center
   if((p.x-(a.x+b.x)*.5)**2+(p.z-(a.z+b.z)*.5)**2+(p.y-(a.y+b.y)*.5)**2>range)continue
   if(c.small||!c.roof&&!c.steps)continue
   for(let i=0,n=max(1,Math.ceil(e.l/.14));i<=n;i++){
    const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t
    if(abs(inside.ground(x,z,y)-y)>.47)return e.good=false
   }
  }
  return true
 }
 // A newly opened wall can isolate both endpoints from their old
 // corridor nodes while giving a perfectly usable shortcut between them.
 // Test the actual crossing before snapping either endpoint to that graph.
 // This check never relaxes the intact floor plan or jumps a floor cut.
 function acrossOpening(a,b){
  if(!world.cuts.length||abs(a.y-b.y)>.42)return false
  const L=distance(a,b)
  if(!(L>0&&L<=15))return false
  const r=world.pedestrian?.radius??.325,h=world.pedestrian?.height??1.75
  const X=b.x-a.x,Y=b.y-a.y,Z=b.z-a.z
  for(const c of world.cuts){
   // An impact may chip a neighboring stair as well as the wall.
   // Check support on the segment itself, not elsewhere in the cut.
   if(!c.passable||c.small||c.roof||c.door)continue
   const {center:p,n}=c,d=X*n.x+Z*n.z
   if(abs(d)<1e-5)continue
   const k=((p.x-a.x)*n.x+(p.z-a.z)*n.z)/d
   if(k<0||k>1)continue
   const x=a.x+X*k,y=a.y+Y*k,z=a.z+Z*k
   if(!c.inside(x,y+.32,z,r,.075)||!c.inside(x,y+h-.12,z,r,.075))continue
   let last=a.y
   for(let i=0,N=Math.ceil(L/.072);i<=N;i++){
    const t=i/N,u=a.x+X*t,v=a.z+Z*t,H=a.y+Y*t,g=inside.ground(u,v,H)
    if(!Number.isFinite(g)||abs(g-H)>.42||abs(last-g)>.43)return false
    const foot=max(g,last),solid=inside.blocked(u,foot,v,r,h,false,true)
    if(solid??world.base.blocked(u,v,foot,r,false,h))return false
    if(world.mechanical?.(u,foot,v,r,h))return false
    last=g
   }
   return true
  }
  return false
 }
 function path(b,a,c){
  const row=withCuts(assembled(b)),{points,adj}=row,N=points.length
  const i0=nearest(a,row),i1=nearest(c,row)
  if(i0<0||i1<0)return null
  const cost=new Float64Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1)
  const todo=[[i0,0]]
  cost[i0]=0
  while(todo.length){
   const [i,di]=todo.pop()
   if(i===i1)break
   if(cost[i]!==di)continue
   for(const [j,e] of adj[i]){
    const d=di+e.l
    if(cost[j]<=d||!valid(points[i],points[j],e))continue
    cost[j]=d;prev[j]=i
    let k=todo.length
    while(k>0&&todo[k-1][1]<d)k--
    todo.splice(k,0,[j,d])
   }
  }
  if(!Number.isFinite(cost[i1]))return null
  const result=[]
  for(let i=i1;i>=0;i=prev[i])result.push(points[i])
  return combine([a],result.reverse(),[c])
 }
 const exits=(b,from,to)=>b?b.entrances.map(e=>pt(e.outside)).sort((a,c)=>distance(a,to)-distance(c,to)):[from]
 function route(a,c,street){
  if(!a||!c)return null
  if(acrossOpening(a,c))return [a,c]
  const b=building(a),d=building(c)
  if(!b&&!d)return street?.(a,c)??null
  if(b&&(b===d||clusters.get(b)?.members.has(d))){
   const direct=path(b,a,c)
   if(direct)return direct
  }
  if(!street)return null
  for(const u of exits(b,a,c)){
   const start=b?path(b,a,u):[a]
   if(!start)continue
   for(const v of exits(d,c,a)){
    const end=d?path(d,v,c):[c]
    if(!end)continue
    const link=street(u,v)
    if(link)return combine(start,link,end)
   }
  }
  return null
 }
 return {route,routesFor:b=>graph(b).g}
}
