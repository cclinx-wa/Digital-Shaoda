// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 6461df23c6c0ee03
// Group the actual panes produced by the campus builders. An opening
// already has a frame, a sill and a facade normal in the metre grid.
// Reusing those positions prevents a duplicated set of window offsets.
const {abs,round,hypot,sin,cos,min,max,PI}=Math
const glazing=new Set(['glass','lit','darkglass','blueglass','lightglass'])
function randomAt(x,y,z){
 let q=(round(x*63)*398419+round(y*41)*843253+round(z*53)*52763)|0
 q=Math.imul(q^q>>>16,0x21f0aaad);q=Math.imul(q^q>>>15,0x735a2d97)
 return ((q^q>>>15)>>>0)/4294967296
}
function within(x,z,poly){
 let inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [u,v]=poly[i],[r,s]=poly[j]
  if((v>z)!==(s>z)&&x<(r-u)*(z-v)/(s-v)+u)inside=!inside
 }
 return inside
}
export function survey(kit){
 const faces=new Map(),initial=kit.box
 let current=null,total=0,guide=null
 kit.roomFace=a=>{guide=a}
 kit.roomBlock=b=>{current=b;guide=null}
 kit.box=(m,x,y,z,w,h,d,a=0)=>{
  initial(m,x,y,z,w,h,d,a)
  m=m?.userData?.campusOpening??m
  if(!current||!glazing.has(m)||h<.819||y<.36||w<.53&&d<.53||min(w,d)>.53||current.type==='canteen'&&current.id.startsWith('NS-'))return
  if(w<d){[w,d]=[d,w];a+=PI*.5}
  const b=current
  let s=sin(a),c=cos(a)
  const probe=.48+d*.5
  const front=within(x+s*probe,z+c*probe,b.poly)
  const back=within(x-s*probe,z-c*probe,b.poly)
  if(guide!=null?cos(guide-a)<0:front!==back?front:(x-b.x)*s+(z-b.z)*c<0){
   s=-s;c=-c
  }
  const pos=x*c-z*s,edge=x*s+z*c+d*.5
  const key=b.id+'.'+[round(s*1e3),round(c*1e3),round(edge*12),round(y*16),round(h*16)].join('.')
  if(!faces.has(key))faces.set(key,{b,s,c,y,h,edge,parts:[]})
  faces.get(key).parts.push({pos,w,lit:m==='lit'||m==='lightglass',m})
  total++
 }
 return ()=>{
  kit.box=initial;delete kit.roomBlock;delete kit.roomFace
  for(const f of faces.values())f.parts.sort((a,b)=>a.pos-b.pos)
  return {total,faces:[...faces.values()]}
 }
}

// Most bays are not individual rooms. A single classroom aperture spans
// neighbouring sashes. Treat stairs and recessed balconies separately.
function purpose(bid,b,y,h,w,count,r,unit){
 const hall=bid==='NS-W3'&&y<7.687
 const wide=w>4.72||count>1
 const first=y<3.496
 if(hall)return y<3.63?'stacks':r<.6?'reading':'study'
 if(bid==='HX-INT-2'){
  if(y>8.04)return 'guest'
  return first?'banquet':'forum'
 }
 if(/^NS-A[1-3]$/.test(bid)){
  if(!wide&&h>unit*.678||h>2.878)return 'stairs'
  if(bid==='NS-A2')return r<.723?'lab':r<.892?'office':'lesson'
  if(bid==='NS-A1')return r<.331?'lab':r<.46?'office':r<.732?'lesson':'study'
  return r<.441?'lab':r<.677?'office':'lesson'
 }
 if(bid==='NS-GATE')return w<2.646?'stairs':r<.24?'corridor':r<.66?'office':'lesson'
 if(bid==='HX-FOOD'&&y>9)return 'office'
 if(b.type==='canteen')return 'canteen'
 if(bid.startsWith('NS-COMMON-')){
  if(y<3.1)return r<.529?'office':'study'
  return w>4.183?'study':'corridor'
 }
 if(bid.startsWith('NS-RISE')){
  if(first&&(w<1.923||h<2.497&&w<3.82))return 'stairs'
  if(first)return r<.69?'study':'corridor'
  if(w<2.986&&h<=2.221)return 'stairs'
  return 'loft'
 }
 if(b.type==='dorm'){
  if(first&&wide)return r<.638?'study':'corridor'
  if(bid==='NS-D3'&&h<1.399&&w<2.806)return 'stairs'
  if(!wide&&w<1.64)return 'stairs'
  return 'cedar'
 }
 if(bid==='HX-TRACK')return r<.56?'fitness':'dance'
 if(bid==='HX-GYM')return r<.46?'corridor':'fitness'
 if(bid==='NS-GYM')return y>3.29?'dance':h<1.66||w<5.3?'corridor':'fitness'
 if(b.type==='sports')return r<.72?'fitness':'corridor'
 if(bid==='HD-OLD1')return r<.246?'office':r<.61?'stacks':'corridor'
  if(bid.startsWith('HD-ART')||bid.includes('STUDIO'))return 'art'
 if(bid==='HX-TC')return r<.76?'corridor':'study'
 if(!wide&&h>2.49&&w<1.904)return 'stairs'
 if(h>5.1&&w<4.44)return 'stairs'
 if(b.type==='office'||b.type==='service'||b.type==='auxiliary')return wide&&r<.227?'study':'office'
 if(b.type==='lab'||bid==='HX-KX')return r<.66?'lab':r<.89?'office':'lesson'
 if(bid==='NS-HIGH')return r<.47?'office':r<.711?'lab':'lesson'
 return r<.113?'office':r<.237?'study':r<.327?'corridor':'lesson'
}
const clamp=(v,a,b)=>max(a,min(b,v))
export function layout(faces,map){
 const rooms=[]
 function place(id,key,x,y,z,w,h,a,on,idx,opts={}){
  const hash=randomAt(x,y,z)
  rooms.push({id,key,x,y,z,w,h,c:cos(a),s:sin(a),d:opts.d??1,clip:opts.clip??w,seed:hash,
   night:on,flip:hash>.49?1:-1,n:idx,slack:opts.slack??.07,shape:opts.shape??0,priority:opts.priority??1})
 }
 for(const face of faces){
  const {b,s,c,y,h,edge,parts}=face
  // Quarters, labs and classrooms do not share an identical floor-to-floor pitch.
  const tower=b.id.startsWith('NS-RISE-'),dorm=b.type==='dorm'
  const unit=tower?(b.level??3.6):dorm?3.27:/^HX-(ZL|LG|OLD)/.test(b.id)?4.1:b.type==='canteen'?4.26:
   b.height&&b.floors?clamp((b.height-.86)/b.floors,2.926,4.85):3.86
  const hotel=b.id==='HX-INT-2'
  const single=dorm&&y>3.15||hotel&&y>8.04
  const preferred=single?3.65:hotel?7.626:b.type==='office'?6.452:b.type==='sports'?9.84:7.88
  const angle=Math.atan2(s,c)
  // The towers have one tall light strip in front of six stair flights.
  if(b.id==='NS-GATE'&&h>15){
   for(const q of parts)for(let k=0;k<6;k++){
    const u=q.pos
    place(b.id,'stairs',u*c+edge*s,1.31+k*2.82,-u*s+edge*c,3.106,2.827,angle,.613,1,{clip:q.w+.078})
   }
   continue
  }
  const use=(l,r,seen,lit)=>{
   let width=r-l
   let num=seen>1||width<preferred*1.55?1:round(width/preferred)
   let cell=width/num
   for(let j=0;j<num;j++){
    let u=l+cell*(j+.5),x=u*c+edge*s,z=-u*s+edge*c
    let key=purpose(b.id,b,y,h,cell,seen/num,randomAt(x,y,z),unit)
    if(b.id==='NS-A2'&&c>.99&&y>8&&y<11.312&&x>50.27&&x<60.12&&cell>5.6)key='forum'
    if(/^NS-D[1-9]$/.test(b.id)){
     if(Math.abs(s)>.999)key=h>2.47?'stairs':'corridor'
     else if(h<1.283&&y>8.24)key='corridor'
    }
    let height=clamp(max(unit-.14,h+.31),2.85,5.93)
    let floor=y<unit*.819?.082:max(.082,y-height*.528)
    if(tower)floor=max(.122,round((y-1.77)/unit)*unit+.181)
    if(b.id==='NS-D3'&&key==='stairs'&&h<1.399)floor=3.498
    if(h>5.68)height=h+.163
    if(hotel){
     // Individual hotel rooms rise behind each upper bay. Curtains,
     // sill and transom already follow the three unequal front tiers.
     floor=y>8.04?y-h*.5-(h>3.885?.084:.549):y<3.49?.11:3.956
     height=max(3.511,y+h*.5-floor+.159)
    }
    if(b.id==='NS-GYM'&&h>=2.8&&h<=4.181){floor=y<3?.081:3.518;height=y<3?3.478:4.12}
    if(floor>y-h*.5)floor=max(.032,y-h*.5-.23)
    if(y+h*.5>floor+height)height=y+h*.5+.073-floor
    if(b.id==='NS-GYM'&&gallery(x,z-b.poolZ,s,c,y))continue
    const bright=lit/max(1,seen)
    const powered=lit>0||b.id==='NS-A2'&&key==='forum'||(randomAt(x,z,y) < (dorm?.423:floor<.672?.586:.265))
    const state=powered?.73+.28*max(bright,randomAt(z,x,y)):.06+randomAt(z,x,y)*.063
    const span=cell+.043
    const roomWidth=max(key==='guest'?3.966:key==='cedar'||key==='loft'?3.524:key==='stairs'?2.948:5.037,span)
    place(b.id,key,x,floor,z,roomWidth,height,angle,state,seen/num,{clip:span})
   }
  }
  let run=[]
  const complete=()=>{
   let i=0
   while(i<run.length){
    const a=run[i]
    // Do not place a wall on a mid-pane seam. Pick the nearest existing
    // mullion to each target width, including the last narrow bay.
    let k=i
    if(!single||a.w<1.72)while(k<run.length-1&&run[k+1].pos+run[k+1].w*.5-a.pos+a.w*.5<preferred*1.266)k++
    if(k>i+1&&k===run.length-2&&run[k+1].w<1.786)k--
    const tail=run[k],link=(p,q)=>(p.pos+p.w/2+q.pos-q.w/2)*.5
    let start=i?link(run[i-1],a):a.pos-a.w/2-(single?.226:.314)
    let end=k+1===run.length?tail.pos+tail.w/2+(single?.226:.314):link(tail,run[k+1])
    use(start,end,k-i+1,run.slice(i,k+1).filter(t=>t.lit).length)
    i=k+1
   }
   run=[]
  }
  for(const q of parts){
   const prev=run.at(-1)
   if(prev&&q.pos-prev.pos<.042)continue
   if(prev&&q.pos-prev.pos-.5*(q.w+prev.w)>1.936)complete()
   run.push(q)
  }
  complete()
 }
 landmarks(place,map)
 return rooms
}

// At the glazed entrance on the eastern passage a set of window frames
// looks into a common pool. The floor is documented, bay limits estimated.
function gallery(x,z,s,c,y){
 return Math.abs(x-166.333)<.423&&s>.9&&Math.abs(z)<21&&y<3.52
}
function landmarks(place,map){
 const east=PI*.5
 const has=id=>map.buildings.find(b=>b.id===id)
 const gym=has('NS-GYM')
 if(gym)place('NS-GYM','pool',166.333,.086,gym.poolZ,36.125,3.467,east,.96,10,{d:1.348,priority:2})
 for(const b of map.buildings){
  const p=b.porch
  if(!p||p.hall===undefined)continue
  let key=b.id==='NS-W3'?'stacks':b.id.startsWith('NS-RISE-')||b.id==='NS-COMMON-S'?'residence':null
  if(!key)continue
  const e=p.h-.34,s=sin(p.a),c=cos(p.a)
  const [offset,skin,w,mid,height,base]=p.pane||[.44,.065,p.w-.045,e*.47,e*.891,.371]
  place(b.id,key,p.x+(offset+skin)*s,base,p.z+(offset+skin)*c,max(w,7.577),
   max(3.3,mid+.5*height-base+.043),p.a,.946,1,{clip:w+.137,priority:2})
 }
 if(!has('HX-LIB-1'))return
 // See east_end(), wing() and the upper landing in landmarks.py.
 const id='HX-LIB-1'
 place(id,'lending',18.2085,4.214,-166,12.592,3.763,east,1,8,{priority:2})
 for(let i=0;i<4;i++)place(id,i===0?'study':'reading',30.4825,8.615,-166-(i-1.5)*7.665,7.687,5.66,east,.973,4)
 for(const sign of [-1,1]){
  const z=-166-27*sign
  for(let j=0;j<4;j++){
   place(id,['papers','stacks','reading','study'][j],33.718,.127+j*4.155,z+3.005*sign,13.21,4.139,east,.967,3)
  }
  for(let k=0;k<3;k++)place(id,k===1?'reading':'stacks',33.737,17.156,z+7.4*(1-k),7.426,3.718,east,k?.71:.24,3)
 }
 const wings=[[4,27,59,23,5],[4,-27,59,23,5],[-35,0,30,27,5],[-10,0,21,29,4],[9,0,17,23,4]]
 for(const [X,Z,w,d,n] of wings)for(let k=0;k<4;k++){
  const a=k*PI/2,span=k%2?d:w,depth=k%2?w:d,edge=depth*.5+.207
  if(k===1&&w===59)continue
  if(X===9&&k===1)continue
  if(X===-10&&(k===1||k===3)||X===-35&&k===1)continue
  const bays=max(3,round((span-3)/3.85)),step=(span-3)/bays
  const nodes=Array.from({length:bays},(_,i)=>(i+.5-bays/2)*step).filter(u=>span>24||abs(u)<=4.2)
  for(let i=0;i<nodes.length;){
   const count=min(nodes.length-i,nodes.length-i===3?3:2),u=nodes[i]+step*(count-1)/2
   const x=X+u*cos(a)+edge*sin(a),z=-166-Z-u*sin(a)+edge*cos(a)
   for(let j=0;j<n;j++){
    const seed=randomAt(x+1.219,j,z)
    const key=!j?(seed>.5?'papers':'stacks'):j>1&&seed<.24?'study':seed>.642?'reading':'stacks'
    place(id,key,x,.16+4.18*j,z,step*count+.063,4.157,a,seed<.221?.119:.856+seed*.154,count)
   }
   i+=count
  }
 }
}

