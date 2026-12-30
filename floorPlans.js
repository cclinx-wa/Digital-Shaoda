// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | a9d5a49a3761841f
// Plans use X/Z horizontal coordinates and absolute foot heights. Shared floor
// templates are expanded into lightweight records once per campus session.
const point=(p,y)=>[p[0],y,p[1]]
const at=(p,u,x,v,z)=>[p[0]+u[0]*x+v[0]*z,p[1]+u[1]*x+v[1]*z]
const move=(p,u,d)=>[p[0]+u[0]*d,p[1]+u[1]*d]
const local=(s,x,z)=>at(s.c,s.u,x,s.v,z)
const lerp=(a,b,t)=>a+(b-a)*t
const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const {abs,max,min}=Math

// Existing Chinese names and campus groupings. Unnamed wings get a
// functional label, never an invented university building number.
const zones={HX:'河西',HD:'河东',NS:'南山'}
const uses={office:'办公区',academic:'教学区',service:'服务区',lab:'实验区',dorm:'学生公寓',auxiliary:'附属用房',canteen:'食堂'}
function publicName(b){
 const k=b.id
 if(b.name&&b.name!==k)return b.name
 if(k.startsWith('HX-ZL-'))return '志廉楼'
 if(k.startsWith('HX-LG-'))return '理工楼'
 if(k.startsWith('HX-LIB-'))return '河西图书馆'
 if(k.startsWith('HX-INT-'))return '行政服务中心'
 if(k.startsWith('HD-ART-'))return '越乔艺术楼'
 if(k.startsWith('HD-INT-'))return '国际教育组团'
 if(k.startsWith('NS-WEN-'))return '文澜书院'
 if(k.startsWith('NS-COMMON-'))return '南山学生社区'
 if(k.startsWith('NS-REFECTORY'))return '南山食堂'
 if(k.startsWith('NS-RISE-'))return '南山高层公寓'
 if(k==='NS-SERVICE')return '仲申书院'
 return zones[k.slice(0,2)]+(uses[b.type]||'校舍')
}
export function expandPlans(data){
 if(!data||data.version!==1||!Array.isArray(data.buildings))throw Error('无效的室内图集')
 return data.buildings.map(source=>{
  const {templates=[],levels,...b}=source
  b.title=publicName(b)
  b.levels=levels.map((head,i)=>{
   const {uses=[],t,...row}=head
   const template=templates[t]||{}
   const {stair,rooms=[],stairs,portals=[],route, ...other}=template
   const level={...other,...row,source:row.source||source.source,route:row.route||route,portals:row.portals||portals}
   level.rooms=(row.rooms||rooms).map((r,j)=>{
    const number=r.number||String(row.n)+String(j+1).padStart(2,'0')
    return {...r,number,id:r.id||b.id+'-'+number,source:r.source||'inferred',use:uses[j]||r.use}
   })
   const next=levels[i+1]
   level.stairs=(row.stairs||stairs||(stair?[stair]:[])).filter(s=>next||s.y1!=null).map(s=>({...s,y:row.y,y1:s.y1??next.y}))
   return level
  })
  return b
 })
}

// These glazed study bridges share the same indoor navigation graph as
// the exterior galleries. Their two dormitory floors sit 0.60 m lower.
export const readingWalkways=[85.76,144.34,221.33].map((x,i)=>({
 id:'NS-D'+(3*i+1)+'-reading',
 segments:[['NS-D'+(3*i+1)+'-2-reading','NS-D'+(3*i+2)+'-2-reading',[[x,3.996,844]]]]
}))

for(const deck of readingWalkways)deck.ends=deck.segments[0].slice(0,2)

function direct(a,b,level,side,id=a+'-'+b+'-'+side+'-'+level){
 const ends=[a+'-'+level+'-'+side,b+'-'+level+'-'+side]
 return {id,ends,segments:[[...ends,[]]]}
}
// Walkways whose decks, rails and facade returns belong to southwest.js
// or pedagogy.js. The small W1 octagon link is also a local graph edge.
export const westWalkways=[
 direct('NS-A2','NS-A3',2,'east'),
 direct('NS-W1','NS-W2',2,'west'),direct('NS-W1','NS-W2',2,'east'),
 direct('NS-W10','NS-W1',2,'straight'),direct('NS-W1','NS-W10',2,'curve'),
 ...[2,3].map(n=>direct('NS-W3','NS-W4',n,'twins')),
 direct('NS-W4','NS-W5',2,'south'),direct('NS-W6','NS-W3',2,'west'),
 direct('NS-LABS-N','NS-LABS-M',2,'first'),direct('NS-LABS-M','NS-LABS-S',2,'last'),
 direct('NS-WEN-1','NS-WEN-2',2,'language'),direct('NS-WEN-3','NS-WEN-4',2,'language'),
 {id:'NS-W1-pin',ends:['NS-W1-2-pinwest','NS-W1-2-pineast'],
  segments:[['NS-W1-2-pinwest','NS-W1-2-pineast',[]]]}
]

const ivy=[1,2,3].map(k=>'HD-INT-'+k+'-2-qingteng')
const elbow=[[345.18,4.126,-509.91],[346.72,3.621,-509.91],[390.196,3.621,-509.91]]
export const campusWalkways=[
 ...readingWalkways,...westWalkways,
 ...[74.128,141.872].map((x,i)=>{
   const ends=['HX-ZL-'+(4+i)+'-2-return','HX-ZL-'+(6+i)+'-2-return']
   const bend=[[x,4.52,-321.268],[x,4.52,-338.193]]
   return {id:'HX-ZL-return-'+(i?'east':'west'),ends,segments:[[...ends,bend]]}
 }),
 direct('NS-HIGH','NS-HIGHBASE-3',2,'atrium'),
 ...['west','east'].map((k,i)=>{
   const ends=['NS-HIGHBASE-1-1-'+k,'NS-HIGH-1-'+k]
   // Walk through the real reception between the benches and columns.
   // The long east approach turns beyond the second row of seats.
   const path=i?[[154.879,.521,525.173],[154.879,.521,530.131],[164.785,.521,530.131]]:
                [[153.706,.521,525.173],[153.706,.521,529.835],[155.963,.521,529.835]]
   return {id:'NS-HIGH-reception-'+k,ends,segments:[[...ends,path]]}
 }),
 direct('NS-A4','NS-A6',2,'caizhen'),
 ...[2,3,4].map(n=>direct('NS-A5','NS-A6',n,'corner')),
 {id:'HD-Qingteng',ends:ivy,segments:[
  [ivy[0],ivy[1],elbow],[ivy[1],ivy[2],[elbow[2]]],[ivy[0],ivy[2],elbow]
 ]}
]

export function routesFor(building){
 const nodes=[],kinds=[],levels=[],edges=[],rooms={},doors={},entrances=[],offsets=[]
 const add=(p,n,kind)=>{
  kinds.push(kind);levels.push(n);return nodes.push(p)-1
 }
 const connect=(...ids)=>{for(let i=1;i<ids.length;i++)if(ids[i]!==ids[i-1])edges.push([ids[i-1],ids[i]])}
 for(const l of building.levels){
  const base=nodes.length
  offsets.push(base)
  const {points=[],links=[]}=l.route||{}
  for(const [x,z,k='corridor',y=l.y] of points)add([x,y,z],l.n,k)
  for(const [a,b] of links)connect(base+a,base+b)
  for(const r of l.rooms){
   if(r.entry!==undefined)continue
   if(r.linkNodes){
    const arc=r.linkNodes.map(i=>i+base)
    doors[r.id]=arc;rooms[r.id]=arc[2]
    continue
   }
   const t=base+r.threshold
   const d=add(point(r.door,r.doorY??l.y),l.n,'door'),a=add(point(r.target,r.targetY??l.y),l.n,'target')
   doors[r.id]=[t,d,a];rooms[r.id]=a
   connect(t,d,a)
  }
 }
 for(let j=0;j<building.entrances.length;j++){
  const e=building.entrances[j],i=(e.n||1)-1,l=building.levels[i]
  const first=add(e.outside,l.n,'outside'),portal=add(point(e.c,e.y),l.n,'portal')
  const inside=offsets[i]+(e.index??l.portals[j])
  entrances.push([first,portal,inside]);connect(first,portal,inside)
 }
 // Some single-hall pavilions use the exterior entrance itself as the room
 // door. Source geometry and traversal share this exact same threshold.
 for(const l of building.levels)for(const r of l.rooms)if(r.entry!==undefined){
  const arc=entrances[r.entry]
  if(!arc)throw Error('无对应入口 '+r.id)
  doors[r.id]=arc
  rooms[r.id]=arc[2]
 }
 for(let i=0;i<building.levels.length;i++){
  const l=building.levels[i]
  for(const s of l.stairs){
   const mid=(s.y+s.y1)*.5
   const make=(x,z,y,role)=>add(point(local(s,x,z),y),l.n,role)
   const lo=offsets[i]+s.lower,hi=offsets[i+1]+s.upper
   const far=s.run+s.pad*.5
   connect(lo,make(0,-s.lane,s.y,'ramp'),make(s.run,-s.lane,mid,'ramp'),
     make(far,-s.lane,mid,'landing'),make(far,s.lane,mid,'landing'),
     make(s.run,s.lane,mid,'ramp'),make(0,s.lane,s.y1,'ramp'),hi)
  }
 }
 for(const arc of building.bridges||[]){
  const [lower,start,upper,end,...steps]=arc
  connect(offsets[lower-1]+start,...steps.map(p=>add(p,lower,'landing')),offsets[upper-1]+end)
 }
 return {nodes,edges,start:entrances[0]?.[0],rooms,kinds,levels,doors,entrances}
}

const wallColor=0xeee9df,plinth=0x8d8f87,sill=0xd2cfc5,beam=0x646e69,ivory=0xdcd9cf
const half=.07,doorWidth=1.42,doorHeight=2.14,jamb=.072

function doorFrame(w,c,u,y,width,h,tone,mat,external=false){
 const rail=external?.079:jamb
 const depth=external?.312:.174
 const sides=mat==='woodPane'?0x524640:external?0x445b5c:0x886044
 for(const s of [-1,1]){
  w.box('trim',point(move(c,u,s*(width+rail)*.5),y+(h+rail)*.5),[rail,h+rail,depth],u,sides,external?'metal':'wood')
 }
 w.box('trim',point(c,y+h+rail/2),[width,rail,depth],u,sides,external?'metal':'wood')
 w.door(point(c,y),u,width,h,tone,mat)
}

// Static head unit above the two moving leaves. It does not change the
// door sensor or the original facade. Keep it outside the leaf sweep and
// within the jamb. No signs added to existing doors or balcony links.
function entrancePlate(b,l,e,w,seq){
 const n=[-e.v[0],-e.v[1]],u=[n[1],-n[0]]
 const H=min(.197,e.h-2.015),W=e.w-.158
 if(H<.131||W<.85)return
 const y=e.y+e.h-H*.5-.004
 const key=b.id+'@'+l.n+'/header'+seq
 const p=(x,t,z)=>point(at(e.c,u,x,n,z),y+t)
 const piece=(x,t,z,a,b,d,color)=>w.box('sign',p(x,t,z),[a,b,d],u,color,'metal',key)
 const ink=b.id.startsWith('NS-')?0x225451:b.id.startsWith('HD-')?0x254768:0x254c50
 const band=min(.268,W*.21),height=H*.803
 piece(0,0,.109,W,H,.111,0x485354)
 piece(0,0,.169,W-.018,H-.012,.015,ink)
 piece(band-W*.5,0,.18,.014,H-.037,.012,0xccac74)
 piece(0,-H*.5+.003,.164,W-.012,.012,.031,0xc3aa80)
 const marker=(x,width,text,tone)=>w.sign(p(x,0,.181),n,width,height,text,ink,tone,key)
 marker((band-W)*.5,band-.037,l.n+'F',0xffe3a8)
 marker(band*.5,W-band-.094,b.title,0xf9f6eb)
}

// When the measured exterior skin replaces a room's back wall, carry
// each partition into the reveal. Intersect each end separately, since
// curved returns, courts and stepped wings can have different setbacks.
// The glass is centred 52 mm inside the elevation and is 18 mm thick.
// End the room dividers against its inner face, including across the
// larger panes which have two different classrooms behind them.
const glassStop=.052+.018*.5
function partitionReturn(l,p,v,sides){
 let distance=Infinity,corner=null
 for(const z of l.zones||[l]){
  if(z.retained)continue
  for(const ring of [z.outline,...(z.holes||[])]){
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i],x=a[0]-p[0],y=a[1]-p[1]
    const dx=b[0]-a[0],dy=b[1]-a[1],den=v[0]*dy-v[1]*dx
    if(abs(den)<1e-8)continue
    const t=(x*v[1]-y*v[0])/den
    if(t<-.0001||t>1.0001)continue
    const d=(x*dy-y*dx)/den
    if(d<0||d>=distance)continue
    distance=d;corner=null
    if(ring===z.outline&&z.omitEdge?.includes(j))corner=t<.5?a:b
   }
  }
 }
 // At an open joint the lower wing can project past a room corner.
 // Close only that short reveal. Leave the adjoining corridor full width.
 if(corner&&distance<=.91){
  const end=move(p,v,distance)
  const d=span(end,corner)
  if(d>2*half&&d<.37){
   const axis=[(corner[0]-end[0])/d,(corner[1]-end[1])/d]
   sides.add(move(move(end,v,-.11),axis,d*.5),axis,d,0,0,-half,0)
  }
 }
 return distance<=.91?max(0,distance-half-glassStop):0
}
// Adjacent rooms can have different depths. Quantising wall centres can
// both miss a shared plane and collapse two returns across a real opening.
// Project the jamb-to-facade spans onto their common line instead. Keep
// the paint and the shorter skirting as separate interval unions; no
// window, sill, door leaf, header, stair, furniture or other finish layer
// enters this pass. Plain full-height jamb returns can also abut a side.
function partitions(l,w){
 const lines=[]
 function add(p,u,width,wallStart,wallEnd,skirtStart,skirtEnd){
  let line,d=0,sign=1
  for(const row of lines){
   const [x,z]=row.u
   if(abs(x*u[1]-z*u[0])>.000001)continue
   const dx=p[0]-row.p[0],dz=p[1]-row.p[1]
   if(abs(dx*z-dz*x)>.0025)continue
   line=row;d=dx*x+dz*z;sign=x*u[0]+z*u[1]<0?-1:1
   break
  }
  if(!line){
   const len=Math.hypot(...u)
   line={p,u:[u[0]/len,u[1]/len],wall:[],skirt:[]}
   lines.push(line)
  }
  function put(rows,a,b){
   rows.push(sign===1?[d+a,d+b]:[d-b,d-a])
  }
  put(line.wall,-width*.5-wallStart,width*.5+wallEnd)
  put(line.skirt,-width*.5-skirtStart,width*.5+skirtEnd)
 }
 function run(row,intervals,role,height,thickness,tint,mat){
  intervals.sort((a,b)=>a[0]-b[0])
  let [lo,hi]=intervals[0]
  for(let i=1;i<=intervals.length;i++){
   const next=intervals[i]
   if(next&&next[0]<=hi+.0015){hi=max(hi,next[1]);continue}
   const p=move(row.p,row.u,(lo+hi)*.5)
   if(role!=='wall'||!w.windowReveal?.(p,row.u,hi-lo,l.y,height,thickness,tint,mat))
    w.box(role,point(p,l.y+height*.5),[hi-lo,height,thickness],row.u,tint,mat)
   if(next){lo=next[0];hi=next[1]}
  }
 }
 function finish(){
  for(const row of lines){
   run(row,row.wall,'wall',l.top-l.y,.14,wallColor,'concrete')
   run(row,row.skirt,'trim',.105,.163,plinth,'ceramic')
  }
 }
 return {add,finish}
}
function roomWalls(b,l,r,w,sides){
 const {u,v,c,door}=r
 const y=l.y,H=l.top-y
 const side=(x,z)=>at(c,u,x,v,z)
 const len=r.w+2*half,deep=r.d+2*half
 const outer=side(0,deep*.5),joined=r.backLink===true||(!r.solidBack&&w.back?.(r,outer)===true)
 const wall=(origin,axis,width,base=0,height=H,depth=.14,tint=wallColor)=>{
  if(width>.003&&height>.009)w.box('wall',point(origin,y+base+height*.5),[width,height,depth],axis,tint,'concrete')
 }
 const skirt=(origin,axis,width,base=.105)=>{
  w.box('trim',point(origin,y+base*.5),[width,base,.163],axis,plinth,'ceramic')
 }
 // Party walls are shared by neighbouring rooms and cut only once.
 for(const k of [-1,1]){
  const edge=side(k*len*.5,0)
  // An octagonal classroom extends into the existing diagonal window
  // bay. Stop its side partition at the adjacent classroom, retaining
  // the complete jamb and the exterior shell on both sides.
  // These doorways open into the side of a flat-ended office. Preserve
  // the original perimeter wall and carry the opening through its lining.
  const gate=r.serviceDoor
  if(gate?.side===k){
   const t=(gate.c[0]-edge[0])*v[0]+(gate.c[1]-edge[1])*v[1]
   const extent=gate.w*.5+.028
   // The rear jamb still meets the original outer skin. Carry only
   // that end across the setback, leaving the measured door cut intact.
   const extra=joined?partitionReturn(l,move(edge,v,deep*.5),v,sides):0
   for(const s of [-1,1]){
    const L=deep*.5-extent-s*t
    const c=move(edge,v,t+s*(extent+.5*L))
    sides.add(c,v,L,s<0?half:0,s>0?half+extra:0,0,s>0&&extra?extra+glassStop:0)
   }
   wall(move(edge,v,t),v,extent*2,gate.h,H-gate.h)
   continue
  }
  const recess=r.returnGap?.[k<0?0:1]
  if(recess){
   sides.add(move(edge,v,-recess*.5),v,deep-recess,half,0,-half,0)
   continue
  }
  const end=move(edge,v,deep*.5),curved=joined?w.facadeReturn?.(end,v):undefined
  const extra=joined?(curved??partitionReturn(l,end,v,sides)):0
  sides.add(edge,v,deep,half,half+extra,-half,-half+(extra>0||curved!=null?extra+glassStop:0))
 }
 // A stepped entrance has its jambs, landing and lintel on the common
 // envelope. For a room on a narrow return the opening can be off centre.
 if(!r.stairEntry){
  const gap=doorWidth+2*jamb
  const offset=r.sideDoor?(door[0]-c[0])*u[0]+(door[1]-c[1])*u[1]:0
  for(const s of [-1,1]){
   const leaf=(r.w-gap)*.5-s*offset
   const q=move(door,u,s*(gap+leaf)*.5)
   sides.add(q,u,leaf,0,0,0,0)
  }
  const head=doorHeight+jamb
  if(r.id==='HX-OLD-3-101'||r.id==='HX-OLD-3-102'){
   // The outer wall adjoins the solid entrance terrace. Set two
   // individual glazed lights over the office leaf, facing the hall.
   const start=head+.103,finish=start+.647
   wall(door,u,gap,head,start-head)
   wall(door,u,gap,finish,H-finish)
   for(const t of [start,finish])w.box('trim',point(door,y+t),[gap,.054,.156],u,beam,'metal')
   for(const t of [-1,0,1]){
    const p=move(door,u,t*(gap*.5-.028))
    w.box('trim',point(p,y+(start+finish)*.5),[.057,finish-start,.142],u,beam,'metal')
   }
   for(const t of [-1,1]){
    const p=move(door,u,t*(gap*.25-.014))
    w.box('window',point(p,y+(start+finish)*.5),[gap*.5-.087,finish-start-.052,.024],u,0xb2d2d6,'glass')
   }
  }else wall(door,u,gap,head,H-head)
  const timber=b.type==='dorm'||b.type==='office'
  doorFrame(w,door,u,y,doorWidth,doorHeight,timber?0xb4865c:0x82a9ac,timber?'wood':'glass')
 }
 // Windows are made from discrete sill, transom, frame and glass parts.
 // Through-rooms use the measured rear leaf. The partitions above
 // already reach the envelope on both sides of the opening.
 if(joined)return
 if(r.solidBack){wall(outer,u,r.w);skirt(outer,u,r.w);return}
 const sillY=max(.794,min(.978,H*.285)),headY=min(2.715,H-.318)
 const width=max(.7,r.w-.54),light=headY-sillY
 wall(outer,u,r.w,0,sillY)
 wall(outer,u,r.w,headY,H-headY)
 skirt(outer,u,r.w)
 for(const s of [-1,1])wall(move(outer,u,s*(r.w+width)*.25),u,(r.w-width)*.5,sillY,light)
 for(const t of [sillY,headY]){
  w.box('trim',point(outer,y+t),[width+.12,.063,t===sillY?.242:.146],u,t===sillY?sill:beam,t===sillY?'ceramic':'metal')
 }
 const cols=max(1,Math.round(width/1.36)),step=width/cols
 for(let j=0;j<=cols;j++){
  const offset=-width/2+j*step
  w.box('trim',point(move(outer,u,offset),y+sillY+light*.5),[.048,light,.114],u,beam,'metal')
  if(j<cols)w.box('window',point(move(outer,u,offset+step*.5),y+sillY+light*.5),[step-.047,light-.063,.024],u,0xb2d2d6,'glass')
 }
}

export function stairHole(s){
 const end=s.run+s.pad
 const wide=s.lane+s.width/2+.063
 return [[0,-wide],[end,-wide],[end,wide],[0,wide]].map(([x,z])=>local(s,x,z))
}
function flights(s,w,guardOnly=false){
 const {lane,width,run,pad,u,v,count,y,y1}=s
 const mid=(y+y1)*.5,step=run/count,rise=(mid-y)/count
 const extent=lane+width*.5+.063
 const pos=(x,h,z)=>point(local(s,x,z),h)
 const rail=(x1,x2,h1,h2,z,r=.029)=>{
  w.bar('rail',pos(x1,h1,z),pos(x2,h2,z),r,0x655346,'wood')
 }
 if(guardOnly){
  for(const sign of [-1,1]){
   const z=sign*(extent+.034)
   w.box('rail',pos((run+pad)*.5,y1+.42,z),[run+pad,.84,.095],u,0xdcd8ca,'concrete')
   rail(0,run+pad,y1+1.049,y1+1.049,z,.044)
   const n=Math.ceil((run+pad)/1.74)
   for(let i=0;i<=n;i++)w.cylinder('rail',pos((run+pad)*i/n,y1+.931,z),.021,.225,beam,'metal')
  }
  // On the terminal floor there is no following upward flight over
  // the lower run. Close only that half of the stair opening. The upper
  // return stays open along its full width for descent and evacuation.
  const endFace=-.044,stub=-extent*.5
  w.box('rail',pos(endFace,y1+.42,stub),[extent+.104,.84,.103],v,0xdcd8ca,'concrete')
  w.bar('rail',pos(endFace,y1+1.049,-extent-.034),pos(endFace,y1+1.049,.044),.044,0x655346,'wood')
  for(const delta of [-extent+.015,-.014]){
   w.cylinder('rail',pos(endFace,y1+.931,delta),.022,.225,beam,'metal')
  }
  w.box('rail',pos(run+pad+.034,y1+.493,0),[extent*2+.13,.986,.098],v,ivory,'concrete')
  w.bar('rail',pos(run+pad+.034,y1+1.023,-extent),pos(run+pad+.034,y1+1.023,extent),.038,0x655346,'wood')
  return
 }
 const stairWall=(p,axis,L)=>{
  if(!w.windowReveal?.([p[0],p[2]],axis,L,y,y1-y,.128,wallColor,'concrete',true))
   w.box('wall',p,[L,y1-y,.128],axis,wallColor,'concrete')
 }
 for(const sign of [-1,1]){
  const z=sign*lane,start=sign<0?0:run,end=run-start
  const lo=sign<0?y:mid,hi=sign<0?mid:y1
  w.ramp(pos(start,lo,z),pos(end,hi,z),width)
  for(let i=0;i<count;i++){
   const h=lo+(i+1)*rise
   const depth=rise+.13
   const x=start-sign*(i+.5)*step
   w.box('step',pos(x,h-depth*.5,z),[step,depth,width+.045],u,0xd7d3c6,'concrete')
   w.box('trim',pos(x+sign*(step*.5-.037),h-.012,z),[.045,.024,width-.063],u,0x858880,'ceramic')
  }
  for(const off of [-1,1]){
   const line=z+off*(width*.5-.045)
   rail(start,end,lo+.91,hi+.91,line)
   for(let i=0;i<=3;i++){
    const f=i/3
    w.cylinder('rail',pos(lerp(start,end,f),lerp(lo,hi,f)+.463,line),.019,.921,beam,'metal')
   }
  }
  stairWall(pos((run+pad)*.5,mid,sign*(extent+.064)),u,run+pad)
 }
 stairWall(pos(run+pad+.064,mid,0),v,2*extent+.256)
 w.box('wall',pos(run*.5,mid,0),[run,y1-y,.098],u,0xe3dfd4,'concrete')
 w.box('landing',pos(run+pad*.5,mid-.096,0),[pad,.192,extent*2],u,0xd3d1c7,'concrete')
 w.box('lamp',pos(run+pad-.069,mid+1.331,0),[.572,.145,.115],v,0xffeccb,'light')
}
function insideZone(p,z){
 const contains=ring=>{
  let yes=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const a=ring[i],b=ring[j]
   if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes
  }
  return yes
 }
 return contains(z.outline)&&!(z.holes||[]).some(contains)
}
function lights(l,w){
 const line=l.corridor||[]
 // Real rear-door routes pass through furnished rooms. Their own
 // luminaires already cover the portion between the two thresholds.
 const dwellings=l.rooms.filter(r=>r.through&&(r.bays?.length||r.serviceDoor))
 const furnished=c=>dwellings.some(r=>{
  const x=c[0]-r.c[0],z=c[1]-r.c[1]
  return abs(x*r.u[0]+z*r.u[1])<r.w*.5+.27&&abs(x*r.v[0]+z*r.v[1])<r.d*.5+.27
 })
 if(line.length<2){
  // Irregular galleries may split at entrance courts or floor setbacks.
  // Use the already clearance-checked walkway segments to align fixtures.
  const {points=[],links=[]}=l.route||{}
  const placed=[]
  for(const [i,j] of links){
   const a=points[i],b=points[j],d=span(a,b)
   if(d<1.15)continue
   const u=[(b[0]-a[0])/d,(b[1]-a[1])/d]
   const n=max(1,Math.round(d/4.88))
   for(let k=0;k<n;k++){
    const c=move(a,u,d*(k+.5)/n)
    if(placed.some(p=>span(p,c)<3.42))continue
    const area=l.zones?.find(z=>insideZone(c,z))
    if((l.zones&&!area)||area?.noLight||furnished(c))continue
    placed.push(c)
    w.box('lamp',point(c,(area?.top??l.top)-.041),[.96,.08,.176],u,0xfff3d9,'light')
   }
  }
  return
 }
 const a=line[0],b=line.at(-1)
 const length=span(a,b)
 if(length<1.6)return
 const u=[(b[0]-a[0])/length,(b[1]-a[1])/length]
 const n=max(1,Math.round(length/4.7))
 for(let i=0;i<n;i++){
  const c=move(a,u,length*(i+.5)/n)
  const area=l.zones?.find(z=>insideZone(c,z))
  if((l.zones&&!area)||area?.noLight||furnished(c))continue
  w.box('lamp',point(c,(area?.top??l.top)-.041),[1.047,.08,.179],u,0xfeefd4,'light')
 }
}
function poolRim(pool){
 const {x,z,width,length}=pool
 const a=width*.5,b=length*.5
 return [[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]]
}

function swimmingPool(pool,y,w){
 const {x,z,width,length}=pool,X=width*.5,Z=length*.5
 const along=[1,0],across=[0,1],ivory=0xe1ebe7,chrome=0x799194,navy=0x255172
 const box=(role,dx,h,dz,W,H,D,color,mat='ceramic')=>
   w.box(role,[x+dx,y+h,z+dz],[W,H,D],along,color,mat)
 // The ledge overhangs the wall by 40 mm. Lane stripes, anti-slip coping,
 // stand-off rails and the continuous walk around the basin are independent.
 box('floor',0,-1.457,0,width+.266,.172,length+.266,0x6db2c0)
 // The cut in the terrain now exposes the original structural slab.
 box('water',0,-1.364,0,width-.014,.016,length-.014,0x76cddd,'poolLining')
 box('water',0,-.021,0,width-.017,.012,length-.017,0x48b3d8,'poolWater')
 for(const s of [-1,1]){
  box('wall',s*(X+.062),-.69,0,.124,1.38,length+.186,0x88bdc4)
  box('wall',0,-.69,s*(Z+.062),width+.248,1.38,.124,0x88bdc4)
  box('trim',s*(X+.093),.018,0,.268,.036,length+.5,ivory)
  box('trim',0,.018,s*(Z+.093),width-.041,.036,.268,ivory)
  box('trim',s*(X+.279),.005,0,.095,.01,length+.559,navy)
  box('trim',0,.005,s*(Z+.279),width+.469,.01,.095,navy)
 }
 const lanes=6,pitch=width/lanes
 for(let i=0;i<lanes;i++){
  const u=-X+(i+.5)*pitch
  box('trim',u,-1.351,0,.25,.013,length-2.92,navy)
  // Starting platforms are on the far bank, inside its safety barrier.
  box('equipment',u,.249,Z+.062,.371,.466,.309,chrome,'metal')
  box('equipment',u,.525,Z-.008,.634,.107,.614,ivory)
  box('trim',u,.587,Z-.008,.607,.019,.586,0x255880,'plastic')
  w.sign([x+u,y+.289,z+Z-.108],[0,-1],.316,.279,String(i+1),0x203d60,ivory)
  for(const s of [-1,1]){
   box('trim',u,-1.351,s*(Z-1.55),1.25,.015,.25,navy)
   box('trim',u,-.784,s*(Z-.008),.18,1.117,.018,navy)
   box('trim',u,-.583,s*(Z-.01),.83,.181,.022,navy)
  }
  if(!i)continue
  const line=u-pitch*.5
  for(let j=0;j<17;j++){
   const color=j<3||j>13?0xce634f:j%2?0x2b6d9a:0xd5e2d8
   box('equipment',line,-.011,(j-8)*length/17,.086,.068,length/17-.014,color,'plastic')
  }
 }
 for(const sign of [-1,1])for(const side of [false,true]){
  const extent=(side?Z:X)+.419,offset=sign*((side?X:Z)+.419)
  const pos=(t,h)=>[x+(side?offset:t),y+h,z+(side?t:offset)]
  const count=Math.ceil(2*extent/2.08)
  const u=side?across:along,entry=sign===-1&&!side
  const opening=-X+1.5*pitch,left=opening-.74,right=opening+.74
  const post=t=>w.cylinder('rail',pos(t,.554),.031,1.105,chrome,'metal')
  for(let i=0;i<count;i++){
   const t=lerp(-extent,extent,i/count)
   if(!entry||t<left-.07||t>right+.07)post(t)
  }
  if(entry){post(left);post(right)}
  for(const [a,b] of entry?[[-extent,left],[right,extent]]:[[-extent,extent]])
   for(const h of [.245,.665,1.08])w.box('rail',pos((a+b)*.5,h),[b-a,.052,.055],u,chrome,'metal')
 }
 for(const xOffset of [-5.25,0,5.25])for(let i=-2;i<=2;i++){
  box('lamp',xOffset,6.901,i*5.112,1.877,.13,.358,0xe5f7fc,'light')
  for(const sign of [-1,1])box('trim',xOffset+.802*sign,7.586,i*5.112,.022,1.274,.022,chrome,'metal')
 }
}

// An apron is measured from the outdoor approach towards the hinge line.
// Keep the exact same tread intervals for geometry, physics and step tests.
export function commonApron(e,t0){
 const {outside:a,c,v}=e
 t0??=min((a[0]-c[0])*v[0]+(a[2]-c[1])*v[1],-.44)
 const count=max(1,Math.ceil(abs(e.y-a[1])/.152))
 const steps=[]
 let start=t0
 for(let i=1;i<=count;i++){
  const end=i===count?.286:t0*(1-i/count)-.267*i/count
  const h=a[1]+(e.y-a[1])*i/count+.005
  steps.push({start,end,h,thickness:max(.079,h-min(a[1],e.y)+.043)})
  start=end
 }
 return steps
}
export function emitApron(e,writer){
 const {u,v,c,w}=e
 const apron=e.apron??commonApron(e)
 const pos=(t,h)=>point(move(c,v,t),h)
 for(const {start,end,h,thickness} of apron){
  const colour=apron.length===1?0x8e908d:0xb7b3a9
  writer.box('step',pos((start+end)*.5,h-thickness*.5),[w+.055,thickness,end-start],u,colour,'ceramic')
  for(const t of [.036,.079])writer.box('step',pos(start+t,h+.001),[w-.039,.002,.017],u,0x63665f,'concrete')
 }
}

function entranceSteps(e,w){
 const {u,v,y,pad,run,rise}=e
 const N=Math.ceil(rise/.163),pitch=run/N,width=e.w+.212
 const position=(x,t,h)=>point(at(e.c,u,x,v,t),h)
 const footprint=(role,t,h,d)=>{
  const height=h-y+rise
  w.box(role,position(0,t,h-height*.5),[width,height,d],u,0xd2cec3,'concrete')
 }
 footprint('landing',pad*.5,y,pad)
 for(let i=0;i<N;i++){
  const t=pad+(i+.5)*pitch,h=y-i*rise/N
  footprint('step',t,h,pitch)
  w.box('step',position(0,t+pitch*.5-.029,h+.004),[width-.105,.008,.044],u,0x696d69,'ceramic')
 }
 for(const s of [-1,1]){
  const x=s*(width*.5-.046)
  w.bar('rail',position(x,pad,y+.914),position(x,pad+run,y+.914-rise),.034,0x7a624b,'wood')
  for(let i=0;i<=N;i++){
   const t=pad+pitch*i,h=y-i*rise/N
   w.cylinder('rail',position(x,t,h+.461),.019,.922,beam,'metal')
  }
 }
}

// The original Yangming end towers enclose both southern corners.
// Continuous rails close the open sides and tie into those tower walls.
function roofGuard(area,y,w){
 const X=area.outline.map(p=>p[0]),Z=area.outline.map(p=>p[1])
 const x0=min(...X),x1=max(...X),z0=min(...Z),z1=max(...Z)
 function rail(p,u,d){
  const at=(s,h)=>point(move(p,u,s),y+h)
  const tint=0x535e63
  w.box('rail',at(d/2,.642),[d,.607,.048],u,0xbac5c1,'metal')
  for(const h of [.345,.937,1.081])
   w.bar('rail',at(0,h),at(d,h),h>1?.033:.023,tint,'metal')
  const count=Math.ceil(d/1.317)
  for(let i=0;i<=count;i++)w.cylinder('rail',at(i*d/count,.54),.029,1.08,tint,'metal')
 }
 if(area.guard){
  for(const [p,q] of area.guard){
   const d=span(p,q)
   rail(p,[(q[0]-p[0])/d,(q[1]-p[1])/d],d)
  }
  return
 }
 rail([x0+.26,z0+.25],[1,0],x1-x0-.52)
 rail([x0+2.78,z1-.25],[1,0],x1-x0-5.56)
 for(const x of [x0+.26,x1-.26])rail([x,z0+.25],[0,1],z1-z0-3.92)
}

// Five lower bays of the original Fengze GLB had luminaires and plaques
// but no work surfaces. Furnish only these bays. Use each actual door as
// the local origin and keep the middle of the entry route unobstructed.
function hallFittings(l,w){
 for(const r of l.rooms){
  const i=r.fengze
  if(![0,1,6,7,10].includes(i))continue
  const u=r.u,v=r.v,c=r.door,side=i===10?-1:1
  const item=(name,x,y,z,a,h,d,color,mat='wood')=>{
   w.box(name,point(at(c,u,side*x,v,z),l.y+y),[a,h,d],u,color,mat,r.id+'/'+name+(x<0?'-L':'-R'))
  }
  const bench=(x,z)=>{
   const s=x<0?-1:1
   item('sofa',x,.212,z,.642,.326,1.44,0x795b43)
   item('sofa',x+s*.268,.659,z,.106,.566,1.44,0x96694d)
   for(const t of [-1,1]){
    item('sofa',x-s*.045,.432,z+t*.336,.55,.116,.664,0xb48c67)
    item('sofa',x+s*.163,.697,z+t*.336,.096,.41,.664,0xb08962)
    item('sofa',x,.49,z+t*.704,.648,.23,.058,0x825d47)
   }
  }
  if(r.use==='lounge'){
   for(const s of [-1,1]){
    bench(s*1.99,1.19)
    item('table',s*1.98,.279,2.373,.296,.556,.386,0x835e47)
    item('table',s*1.98,.59,2.373,.67,.066,.68,0xb18563)
    item('prop',s*1.98,.65,2.361,.286,.054,.198,0xd3d1bf)
   }
  }else{
   bench(-1.484,1.145)
   item('cabinet',1.49,.503,1.124,.514,.976,1.4,0x825c40)
   item('cabinet',1.49,1.019,1.124,.584,.056,1.451,0xc4a081)
   for(const t of [-1,1]){
    item('cabinet',1.218,.495,1.124+.338*t,.03,.873,.658,0xa17857)
    item('cabinet',1.183,.697,1.124+.075*t,.04,.192,.018,0xb99a5e,'metal')
   }
   for(let n=0;n<4;n++)item('prop',1.49,1.068+n*.042,.78,.275,.04,.39,n%2?0xc5bc9e:0x597278)
   item('prop',1.481,1.17,1.513,.286,.246,.352,0xb29770)
   item('prop',1.33,1.185,1.513,.017,.086,.202,0xf3e9cc)
  }
 }
}

export function emitLevel(b,l,w){
 if(b.id==='HX-HALL'&&l.n===1)hallFittings(l,w)
 const i=l.n-1,prev=b.levels[i-1],incoming=prev?.stairs||[]
 const zoneList=l.zones||[l]
 if(!l.native){
  for(let k=0;k<zoneList.length;k++){
   const a=zoneList[k],include=s=>zoneList.length===1||insideZone(local(s,s.run*.52,0),a)
   if(a.deck){
    const holes=(a.holes||[]).concat(incoming.filter(include).map(stairHole))
    w.slab('floor',a.outline,holes,l.y,.197,0x555d61,'concrete')
   }
   if(a.deck||a.crown||l.crown){
    // A small threshold settles the final riser across the exact roof
    // aperture edge. Its cap sits 2 mm below the existing roof finish.
    for(const s of incoming.filter(include)){
     w.box('landing',point(local(s,.011,s.lane),l.y-.044),
           [.082,.084,s.width-.016],s.u,0x818787,'metal')
    }
   }
   if(a.deck){
    roofGuard(a,l.y,w)
    continue
   }
   if(a.retained){
    // The existing gatekeeper booth already has wall finishes and a
    // ceiling. Nest only its support below the original terrazzo surface.
    w.slab('floor',a.outline,a.holes||[],a.y??l.y,.159,0xaca495,'ceramic')
    continue
   }
   const holes=a.holes||[]
   const floorHoles=holes.concat(incoming.filter(include).map(stairHole))
   const ceilingHoles=holes.concat(l.stairs.filter(include).map(stairHole))
   if(a.pool)floorHoles.push(poolRim(l.pool))
   if(!a.noFloor)w.slab('floor',a.outline,floorHoles,a.y??l.y,.201,a.pool?0xd9d7c8:0xc5c1b7,'ceramic')
   if(!a.noCeiling)w.slab('ceiling',a.outline,ceilingHoles,(a.top??l.top)+.039,.039,0xf0eee6,'concrete')
   // A low side wing meets the higher hall in one uninterrupted space.
   // Close the step in the soffit above the joint, leaving the passage open.
   if(a.top<l.top)for(const j of a.omitEdge||[]){
    const p=a.outline[j],q=a.outline[(j+1)%a.outline.length],d=span(p,q)
    const u=[(q[0]-p[0])/d,(q[1]-p[1])/d]
    w.box('wall',point(move(p,u,d*.5),(l.top+a.top)*.5),[d,l.top-a.top,.143],u,wallColor,'concrete')
   }
  }
  if(l.pool)swimmingPool(l.pool,l.y,w)
  for(const s of l.stairs)flights(s,w)
  for(const s of incoming)if(!l.stairs.some(k=>span(k.c,s.c)<.03))flights(s,w,true)
  const sides=partitions(l,w),bands=[]
  for(const r of l.rooms)if(!r.native&&!r.pump){
   if(r.y==null&&r.top==null){roomWalls(b,l,r,w,sides);continue}
   // A raised room above a taller lobby has its own sill and wall bases.
   // Do not merge its side skirting into that of the lower corridor.
   const y=r.y??l.y,top=r.top??l.top
   let band=bands.find(a=>a.level.y===y&&a.level.top===top)
   if(!band){
    const level={...l,y,top}
    bands.push(band={level,sides:partitions(level,w)})
   }
   roomWalls(b,band.level,r,w,band.sides)
  }
  for(const band of bands)band.sides.finish()
  sides.finish()
  if(!l.plant)lights(l,w)
 }
 for(const e of [...b.entrances,...(l.links||[])]){
  if((e.n||1)!==l.n||e.existing||e.open)continue
  if(e.rise)entranceSteps(e,w)
  else if(e.terraceRise)emitApron(e,w)
  const tint=e.kilnDoor?0x525756:e.stoneDoor?0x835137:e.pump?0x717979:e.woodPane||e.wood?0x93775d:0x9fc2c6
  const mat=e.pump||e.kilnDoor?'metal':e.woodPane?'woodPane':e.wood?'wood':'glass'
  doorFrame(w,e.c,e.u,e.y,e.w-.158,e.h-.079,tint,mat,true)
  if(mat==='glass'){
   const index=b.entrances.indexOf(e)
   if(index>=0)entrancePlate(b,l,e,w,index)
  }
 }
}
