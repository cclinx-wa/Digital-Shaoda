// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | de48a6878b9e40a2
// Chainage is longitudinal distance in metres along the OSM polyline. The two
// ends of every bridge retain the source vertices, as do all side-street mouths.
import {Frame} from './outdoor.js'
const {hypot,min,max,atan2,abs,PI}=Math
export const bound=(x,a,b)=>max(a,min(x,b))
// [distance from first node, clear half-width, treatment, crossing road, open side]
// Additional reserved space for a flare, parking bay or bus stop is recorded
// independently of the actual vehicle lane count.
const openings={
 CHENGNAN:[[42,10,'slip','山阴路',1],[224.90,24,'junction','常禧路'],[512.07,10,'cross','河西西门',-1],[727.84,8,'access','',-1],
  [771.68,30.6,'junction','绍兴大学',-1],[832.99,12,'access','',-1],[958.02,24.2,'junction','文渊路',-1],
  [1038.64,10,'cross','寅初路',1],[1184.23,26.14,'junction','南山路'],[1375.11,13.2,'cross','南山侧门',1],
  [1700.83,20,'junction','西江路']],
 WY1:[[0,26.7,'junction','城南大道'],[314.66,10.7,'drive','河西校区',-1],[158.32,15.8,'access','长城路',1],[433.34,10.1,'drive','',1]],
 WY3:[[0,6.7,'access','河东校区',-1],[73.38,11,'slip'],[104.94,24,'junction','环城西路']],
 NS:[[0,24.7,'junction','城南大道'],[204.39,12.7,'junction','长城路']],
 X:[[0,26.89,'junction','城南大道'],[99.43,8.13,'access','',1],[687.37,14.41,'cross','南山西门',-1]],
 CX1:[[0,26.31,'junction','城南大道']],CX3:[],
 HC:[[100.37,8,'access','',-1],[212.27,23.68,'junction','河东校区',1],[489.41,11.2,'slip'],[549.64,21.32,'junction','文渊路'],[599,13.4,'slip']],
 HCT:[[0,24.9,'junction','环城西路'],[54.61,10.6,'slip']],
 CC:[[0,12.9,'junction','南山路']], 'CC-W':[[0,14.21,'access'],[176.45,14.07,'access']],
 SY:[[42,9,'slip','',1],[193.86,13,'cross','',-1]],
 'XJ-S':[[228.64,20.55,'junction','城南大道']],
 'HD-E':[[0,14,'access']], 'SY-W':[[0,10,'access']],
 'CX-W-E':[[95.97,11,'access']]
}
const main={
 // lanes for each direction, median half-width, outer cycle space, sidewalk, median construction
 CHENGNAN:[3,.471,2.972,3.72,'beam'],'CHENGNAN-E':[3,.471,2.972,3.72,'beam'],WY1:[2,1.216,1.956,3.142,'green'],WY3:[2,1.216,1.956,3.142,'green'],
 HC:[3,.552,1.967,2.99,'bar'],X:[2,.358,0,4.919,'bar'],CX1:[2,.247,1.421,2.825,'line'],CX3:[2,.247,1.421,2.825,'line'],
 'CC-W':[1,.143,0,2.898,'line'],CC:[1,.143,0,2.547,'line'],NS:[1,.123,0,2.979,'line'],HCT:[2,.213,1.3,2.253,'line'],
 SY:[2,.521,1.358,2.534,'bar'],'SY-N':[2,.521,1.358,2.534,'bar'],'XJ-S':[1,.123,0,2.336,'line'],
 'SY-W':[1,.088,0,2.131,'line']
}
export function mainSignal(A,e){
 return A.id==='WY1'&&e.p<30?false:A.id==='HC'||A.id==='CHENGNAN'||A.id==='WY1'||A.id==='NS'&&e.name==='长城路'
}
export function deckLevel(A,s){
 return .053+(A.r.crest??.66)*Math.sin(Math.PI*bound(s/A.len,0,1))
}
export function aspect(majorWay,time){
 const t=(time+4)%54
 return majorWay?(t<27?2:t<30?1:0):(t>=32&&t<49?2:t>=49&&t<52?1:0)
}
export function survey(kit,map,env){
 const axes=new Map()
 for(const r of map.roads){
  if(!r.id.startsWith('CITY-')||!['street','bridge'].includes(r.type))continue
  const id=r.id.slice(5),segments=[],w=r.width/2
  let len=0
  for(let i=1;i<r.points.length;i++){
   const [x,z]=r.points[i-1],[X,Z]=r.points[i],L=hypot(X-x,Z-z),a=atan2(z-Z,X-x)
   if(L<.01)continue
   segments.push({f:new Frame(kit,x,z,a,env),l:len,h:len+L,L})
   len+=L
  }
  const slot=s=>segments.find(q=>s<q.h-1e-6)||segments[segments.length-1]
  const at=(s,t=0,a=0)=>{const q=slot(s);return q.f.sub(s-q.l,t,a)}
  const [lanes,half,bike,walk,style]=main[id]||[w>=3.05?1:0,.066,0,/^HC-/.test(id)?0:1.36,'line']
  const joint=(s,t=0)=>{
   const q=slot(s)
   if(!t||s<.005||s>len-.005||abs(s-q.l)>.004)return q.f.p(s-q.l,t)
   const a=q.f,b=segments[segments.indexOf(q)-1]?.f
   if(!b)return a.p(0,t)
   const dot=max(.59,1+a.s*b.s+a.c*b.c)
   return [a.x+t*(a.s+b.s)/dot,a.z+t*(a.c+b.c)/dot]
  }
  // A chain with mitred joins. Sampling the same cross-section for the base,
  // kerb, blind track and painted lines avoids gaps on curved approaches.
  const chain=(l,h,t)=>[joint(l,t),...segments.filter(q=>q.h>l+.01&&q.h<h-.01).map(q=>joint(q.h,t)),joint(h,t)]
  function band(m,l,h,v,d,y){
   if(h-l<.05||d<=.009)return
   const q=slot(l)
   if((h<q.h-.005||h>=len-.005&&q.h>=len-.005)&&(l>q.l+.005||l<=.005)){
    q.f.tile(m,(h+l)/2-q.l,y,v,h-l,d);return
   }
   const points=chain(l,h,v-d*.5).concat(chain(l,h,v+d*.5).reverse())
   new Frame(kit,0,0).poly(m,points,y)
  }
  const events=(openings[id]||[]).map(([p,w,k,name='',side=0])=>({
   p:abs(p-len)<5?len:bound(p,0,len),w,k,name,side
  }))
  // Separate openings in the central divider from cuts on just one sidewalk.
  function spans(side=0,extra=0){
   let list=[],l=0
   for(const e of events){
    if(side!==0&&e.side&&e.side!==side&&e.k!=='junction'&&e.k!=='cross')continue
    if(!side&&(e.k==='slip'||e.k==='drive'||e.k==='access'))continue
    const w=e.w+(typeof extra==='function'?extra(e):extra)
    if(e.p-w>l+.12)list.push([l,min(e.p-w,len)])
    l=max(l,e.p+w)
   }
   if(l<len-.12)list.push([l,len])
   return list.filter(([a,b])=>b-a>.13)
  }
  let shoulder=id==='X'?1.666:id==='CC'?1.663:id==='NS'?1.184:.201
  const lane=(w-half-shoulder)/max(1,lanes)
  const axis={r,id,w,events,at,slot,len,spans,joint,chain,band,segments,half,bike,walk,style,lanes,lane,shoulder}
  axes.set(id,axis)
 }
 return axes
}
// Routing uses the rendered stripe positions and carriageway widths. A broad
// street may be crossed off the markings if the player starts in it, but a
// shortcut along a live lane should never outrank an adjacent pavement.
export function walkSurfaces(axes){
 const pavement=[],lanes=[],crossings=[]
 for(let A of axes.values()){
  if(!A.r.avenue&&A.r.type!=='bridge')continue
  const bridge=A.r.type==='bridge'
  const edge=bridge?A.w-(A.r.walk??(A.id==='CHENGNAN-B'?2.919:A.w<3?.37:A.id==='SY-B'?1.772:1.375)):A.w
  if(edge<2.7)continue
  const foot=bridge?A.w-edge:A.walk
  const travel=edge+(bridge?0:A.bike)
  for(let k of [-1,1]){
   // Narrow city bridges have one usable pedestrian strip inside each rail.
   const t=bridge?A.w-((A.r.galleries?0:.242)+foot*.5):travel+foot*.538
   const d=bridge?Math.max(.58,foot*.421):Math.max(1.19,foot*.58)
   pavement.push({points:A.chain(0,A.len,t*k),width:d*2})
  }
  lanes.push({points:A.r.points,width:bridge?2*(A.r.galleries?edge:A.w-1.82):2*(travel-.055)})
  for(let e of A.events){
   if(e.k!=='junction'&&e.k!=='cross')continue
   for(let k of [-1,1]){
    const s=e.p+k*e.w
    if(s<1.433||s>A.len-1.432)continue
    const p=A.at(s),d=travel+foot*.812
    crossings.push({points:[p.p(0,-d),p.p(0,d)],width:A.w>=8.2?3.28:2.36})
   }
  }
 }
 return {pavement,lanes,crossings}
}
export function stops(axes){
 const south=axes.get('CHENGNAN'),east=axes.get('HC')
 const stop=(axis,s,t,name,lines)=>{const f=axis.at(s,t,t>0?PI:0);return {kind:'bus',axis:axis.id,s,t,x:f.x,z:f.z,a:f.a,name,lines,length:12.36,surfaceY:.048}}
 const cn=['9','24','33','101','111','118','303']
 const b=south.at(1231.92,20.872,PI)
 return [stop(south,1236.31,15.977,'绍兴大学南山校区',cn),stop(south,550.67,16.122,'绍兴大学河西校区',cn),
  stop(east,263.79,14.06,'绍兴大学河东校区',['13','13A','35','36','D0009']),
  {kind:'bike',x:b.x,z:b.z,a:b.a,name:'南山校区',length:14.5,count:14,surfaceY:.046}]
}

