// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | d9a09cc526e08c92
// Walking graph. Coordinates are metres in the same world as controls.js.
// A seed is a potential entry point, never permission to stand or walk there.
// Each placement and each individual step still has to pass collision tests.
const {cos,sin,PI,min,max,hypot,abs,floor,ceil,round}=Math
const sq=(dx,dz)=>dx*dx+dz*dz
const compact=(x,z)=>floor(x/24)*4096+floor(z/24)
const radius=1.82
const asClass=t=>t==='lab'?'academic':t
function line(x,z,u,v,span,side,kind='path',id='',y=0){
 return {x,z,u,v,span,side,kind,id,y,
  at(d,r=0){return {x:x+u*d-v*r,z:z+v*d+u*r,u,v}}
 }
}
function circuit(id,cx,cz,a,y,lane){
 const c=cos(a),s=sin(a)
 const h=42.195,r=36.5+1.22*(lane+.5),arc=PI*r
 const span=4*h+2*arc
 return {span,y,kind:'track',id,lane,side:0,loop:true,
  at(d){
   d=(d%span+span)%span
   let x,z,u,v
   if(d<2*h){x=r;z=d-h;u=0;v=1}
   else if(d<2*h+arc){
    const t=(d-2*h)/r
    u=-sin(t);v=cos(t);x=r*v;z=h-r*u
   }else if(d<4*h+arc){x=-r;z=3*h+arc-d;u=0;v=-1}
   else{
    const t=(d-4*h-arc)/r
    u=sin(t);v=-cos(t);x=r*v;z=-h-r*u
   }
   return {x:cx+c*x+s*z,z:cz-s*x+c*z,u:c*u+s*v,v:-s*u+c*v}
  }}
}

export function classTimes(clock,mode){
 const night=clock<5.75||clock>=22.4
 const late=night||clock>=20.55||clock<6.6
 const lunch=(clock>10.9&&clock<13.65)||(clock>16.9&&clock<19.25)||(clock>6.75&&clock<8)
 const study=(clock>=7.1&&clock<11.8)||(clock>13.2&&clock<16.9)||(clock>=18.5&&clock<20.1)
 const sport=(clock>15.9&&clock<20.4)||(clock>=5.94&&clock<8.9)
 const wet=mode===2
 const ratio=(night?.195:late?.7:1)*(wet?.68:mode===3?.88:1)
 return {night,late,lunch,study,sport,wet,ratio}
}

export function campusPaths(map,kit,env){
 const cells=new Map(),ends=new Map(),lines=[],doors=[]
 const places=map.places.filter(p=>!['bridge','water','street','gate'].includes(p.type))
 function nearest(x,z){
  let minD=46*46,kind='path'
  for(const p of places){
   const dist=min(sq(p.x-x,p.z-z),sq(p.tx-x,p.tz-z))
   if(dist<minD){minD=dist;kind=asClass(p.type)}
  }
  if(x>-76&&x<-12&&z>828&&z<959)return 'canteen'
  if(x>-4&&x<116&&z>588&&z<783)return 'sports'
  return kind
 }
 function node(p,route,d,tag,extra={}){
  const key=compact(p.x,p.z)
  if(!cells.has(key))cells.set(key,[])
  const ordinal=cells.get(key).length
  const factor=Math.abs(Math.sin(p.x*35.519+p.z*.473+ordinal))*.73+.32
  cells.get(key).push({x:p.x,z:p.z,route,d,tag,area:nearest(p.x,p.z),factor,...extra})
 }
 function connect(route,spacing=7,tag='road'){
  if(route.span<.65)return
  const n=max(1,ceil(route.span/spacing))
  for(let i=0;i<n;i++){
   const d=(i+.5)*route.span/n
   node(route.at(d),route,d,tag)
  }
  if(!route.loop)for(const sign of [1,-1]){
   const d=sign===1?0:route.span
   const {x,z}=route.at(d),k=compact(x,z)
   if(!ends.has(k))ends.set(k,[])
   ends.get(k).push({x,z,route,sign,d})
  }
  lines.push(route)
 }
 for(const {l,w,road} of env.lines){
  // City carriageways carry live motor vehicles. The campus student flow
  // uses the campus paths instead. Keep all bridges on their actual decks.
  if(road.type==='street'||road.avenue||road.id?.startsWith('CITY-')||l.L<.72)continue
  const bridge=road.bridge||road.type==='bridge'
  const range=max(.05,w*.5-(bridge?1.1:.6))
  const route=line(l.x,l.z,l.u,l.v,l.L,min(4.9,range),bridge?'bridge':road.type,road.id)
  route.broad=w>=6&&!bridge
  connect(route,w>5?5.25:6.75)
 }
 // Short approach paths at actual arrival points, facing each building.
 // The centre of a polygon is only a direction, never a walkable target.
 for(const p of places){
  const span=hypot(p.x-p.tx,p.z-p.tz)
  if(span<3||p.id.endsWith('TRACK'))continue
  const route=line(p.x,p.z,(p.tx-p.x)/span,(p.tz-p.z)/span,min(span-1,23),2.28,'approach',p.id)
  connect(route,4.5,'approach')
 }
 // Use the same stair / landing waypoints as the campus navigator. Each
 // tread is traced at human step intervals to reject a route through a
 // column, a gap, a non-walkable landing or an abrupt storey change.
 for(const b of map.buildings)if(b.access?.paths&&['HX-FOOD','NS-FOOD','HX-GYM','NS-RISE-A'].includes(b.id)){
  for(const points of b.access.paths){
   let y=0
   const links=[]
   for(let j=1;j<points.length;j++){
    const [x,z]=points[j-1],[X,Z]=points[j],span=hypot(X-x,Z-z)
    if(span<.6)continue
    const section=line(x,z,(X-x)/span,(Z-z)/span,span,.147,'stair',b.id,y)
    const tests=ceil(span/.127)
    let ok=true
    for(let k=0;k<=tests;k++){
     const p=section.at(k*span/tests),h=kit.ground(p.x,p.z,y)
     if(k===0)section.y=h
     else if(abs(h-y)>.263)ok=false
     y=h
    }
    if(!ok)break
    section.endY=y
    links.push(section)
   }
   for(let i=0;i<links.length;i++){
    const q=links[i]
    q.after=links[i+1];q.before=links[i-1]
    connect(q,5,'stair')
   }
  }
 }
 for(const door of kit.entrances||[]){
  const [x,z]=door.p.p(0,.198),[a,b]=door.p.p(0,-.802)
  const u=a-x,v=b-z,route=line(x-u*9,z-v*9,u,v,14,max(.03,min(.6,door.step-.43)),'door','',door.y)
  route.door=door
  doors.push({x,z,y:door.y,door})
  connect(route,3.5,'door')
 }
 for(const b of kit.campusBenches||[])node(b,null,0,'seat',{bench:b})
 // Same two 84.39 m straights, 1.22 m lanes and 36.50 m bends built by
 // architecture.js. Hexi's roof track is offset by half the 4.15 m ledge.
 for(const lane of [0,2,4,6]){
  connect(circuit('NS-TRACK',57,687,0,.137,lane),13.92,'track')
  const a=-47.7*PI/180
  connect(circuit('HX-TRACK',-296+2.075*cos(a),-375-2.075*sin(a),a,10.256,lane),13.92,'track')
 }
 // Service bays share exact frame and frontage with the two halls, with
 // separate floor tests so that the upper floor is never selected below.
 function service(id,cx,cz,a,u,v,y){
  const c=cos(a),s=sin(a)
  const x=cx+c*u+s*v,z=cz-s*u+c*v
  const route=line(x+3.94*s,z+3.94*c,-s,-c,3.94,.03,'queue',id,y)
  route.indoor=true
  node(route.at(route.span),route,route.span,'queue',{area:'canteen'})
 }
 for(const [from,to] of [[0,37.2],[37.2,62]]){
  const n=round((to-from)/4.913)
  for(let i=1;i<n;i+=2)for(const y of [.476,5.26])
   service('NS-FOOD',-20,955,PI/2,from+(i+.5)*(to-from)/n,-31.823+1.34,y)
 }
 for(const y of [.196,4.683])for(let i=0;i<12;i+=2)
  service('HX-FOOD',34.7,-527.3,29.64*PI/180,(i-5.5)*49.098/12,-3.146+1.354,y)

 function nearby(x,z,r,source,each){
  const x0=floor((x-r)/24),z0=floor((z-r)/24),x1=floor((x+r)/24),z1=floor((z+r)/24)
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
   const cell=source.get(i*4096+j)
   if(cell)for(const n of cell)each(n)
  }
 }
 // Branch preference favours forward walking, with occasional turns. Door
 // routes only use the central gap. The next step will test any connector.
 function next(route,sign,random){
  if(route.kind==='stair'){
   const n=sign>0?route.after:route.before
   return n?{route:n,sign,d:sign>0?0:n.span}:null
  }
  const p=route.at(sign>0?route.span:0)
  let best=-1,choice=null
  nearby(p.x,p.z,radius,ends,b=>{
   if(b.route===route||sq(b.x-p.x,b.z-p.z)>radius*radius||abs(b.route.y-route.y)>.82)return
   const facing=sign*b.sign*(p.u*b.route.u+p.v*b.route.v)
   const cost=random()+.427*facing+(route.id===b.route.id?.122:0)
   if(cost>best){best=cost;choice=b}
  })
  return choice
 }
 function candidates(eye,dir,r,times,random){
  const sorted=[]
  nearby(eye.x,eye.z,r,cells,n=>{
   const {route,area,tag}=n
   const dx=n.x-eye.x,dz=n.z-eye.z,d=hypot(dx,dz)
   if(d>r-.5||d<2.52)return
   if((tag==='track'||tag==='seat')&&(times.wet||times.night))return
   if(tag==='queue'&&(times.night||times.late||!times.lunch&&random()<.71))return
   if(route?.y>4&&eye.y<route.y-1.5)return
   const inFront=(dx*dir.x+dz*dir.z)/d
   let score=(1.08+d*.059)*(.89+random()*.34)*(inFront>.67?.54:inFront>0?.97:1.36)
   if(tag==='stair')score*=times.lunch?.269:.562
   if(tag==='door')score*=times.wet?.16:.313
   if(tag==='seat')score*=area==='library'?.183:.541
   if(tag==='queue')score*=times.lunch?.244:.81
   if(tag==='track')score*=times.sport?.252:.483
   if(tag==='approach')score*=times.wet?.64:.71
   if(area==='academic'&&times.study||area==='sports'&&times.sport||area==='canteen'&&times.lunch)score*=.69
   // Let individual rows and random arrivals differ on successive passes.
   sorted.push({n,score:score*(.881+.19*n.factor)})
  })
  sorted.sort((a,b)=>a.score-b.score)
  return sorted
 }
 // Search a short walkable connector, for instance after a fallen obstacle
 // or two groups stall at a crossing. Validate the complete middle of the
 // segment, not just its endpoints. A new obstacle can still stop any step.
 function connection(p,avoid,random,clear){
  const list=[]
  nearby(p.x,p.z,9.38,cells,n=>{
   const b=n.route
   if(!b||b===avoid||b.loop||b.indoor||b.kind==='stair'||abs(b.y-p.y)>.854)return
   const d=clampDistance((p.x-b.x)*b.u+(p.z-b.z)*b.v,b.span)
   const at=b.at(d)
   const length=hypot(at.x-p.x,at.z-p.z)
   if(length<.38||length>8.72||list.some(k=>k.b===b))return
   list.push({b,d,at,length,score:length*(.81+random()*.44)})
  })
  list.sort((a,b)=>a.score-b.score)
  for(const {b,d,at,length} of list.slice(0,6)){
   const u=(at.x-p.x)/length,v=(at.z-p.z)/length
   if(!clear(p,u,v,length))continue
   const link=line(p.x,p.z,u,v,length,.03,'link','',p.y)
   link.into={route:b,d,sign:d<b.span*.47?1:-1}
   return link
  }
  return null
 }
 function aisle(p,b,side,clear){
  const u=b.v*side,v=-b.u*side
  for(const way of [1,-1])for(const span of [8.6,5.34,2.79]){
   if(!clear(p,u*way,v*way,span))continue
   const aisle=line(p.x,p.z,u*way,v*way,span,.236,'aisle',b.id,p.y)
   aisle.indoor=true
   return aisle
  }
  return null
 }
 function clampDistance(d,span){return min(span-.13,max(.13,d))}
 return {cells,lines,doors,candidates,next,nearest,connection,aisle}
}
