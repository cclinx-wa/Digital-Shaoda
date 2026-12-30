// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | cbfaf7ac562e0061
// Tree-lined walks at the south end of Shuren Lake. The survey drawing
// marks the two courts as one group. The opposite bank is a separate
// garden, without an invented bridge across the inlet.
import * as T from './three.module.js'
import {layeredHedge} from './garden.js'
import {glazing,indoorFinish,plantPot} from './rooms.js'
const {PI,sin,cos,abs,ceil,max,min,hypot}=Math
export function lakesideStudios(kit,{Frame,global,detail,block,finish,stone,tileRoof,seedOf}){
 const matte=0x393833,ink=0x292b2c,ash=0x5a554e,seal=0x794334,silver=0x807b72
 const basalt=0x72736f,base=0xbab7ad,brass=0xa78b5c,pale=0xe5dfcf
 const black=0x303233,grain=0x564435,dark=0x332e2a,reed=0x967653
 const render=finish('concrete','湖畔粉壁',4.63,`
   vec3 lime=mix(vec3(.713,.697,.632),diffuseColor.rgb,.132);
   float damp=1.-smoothstep(.126,.568,sxP.y);
   float t=dot(sxP.xz,vec2(.739,.617));
   diffuseColor.rgb=lime*(1.-damp*(.096+.048*sin(13.*t+sin(t*4.8))));
 `,0xe8e3da)
 const slabs=finish('stone','院内细凿条石',2.611,`
  vec2 uv=sxP.xz*vec2(.949,1.924);
  uv.x+=floor(uv.y)*.5;
  vec2 a=min(fract(uv),1.-fract(uv));
  vec2 e=1.-smoothstep(vec2(.003),vec2(.009)+min(fwidth(uv),vec2(.111)),a);
  float l=fract(sin(dot(floor(uv),vec2(13.41,5.237)))*124.153);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.414,.422,.401),.388)*(.93+.153*l-.333*max(e.x,e.y));
 `,0xbfb8ad)
 const trimmed=layeredHedge(kit)
 function yardPlant(f,x,z,w,h,d,i){
  const k=trimmed,[X,Z]=f.p(x,z),col=[0x457034,0x688b46,0x425f33,0x71813c,0x4f7537][i%5]
  kit.batch(k.base,k.body,X,.394+h*.315,Z,w,h,d,2.41*i,col)
  detail(true)
  kit.batch(k.accent,k.leaves,X,.389+h*.306,Z,w*.922,h,d*.95,2.41*i,col)
  detail(false)
 }
 const cedar=finish('concrete','工作室竖向木板',2.36,`
   float x=abs(sxN.x)>abs(sxN.z)?sxP.z:sxP.x;
   float q=fract(x*6.24);
   float plank=fract(sin(dot(vec2(floor(x*6.24),.22),vec2(.852,761.12)))*19.21);
   float join=(1.-smoothstep(.012,.044+fwidth(q)*.504,min(q,1.-q)))*(1.-smoothstep(.1,.62,fwidth(q)));
   float wave=sin(197.*x+1.8*sin(2.*sxP.y+plank))*(1.-smoothstep(.006,.02,fwidth(x)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.077,.057),.77)*(.877+.23*plank-.317*join+.058*wave);
 `,0x704e3c)
 const clay=finish('roof','弧面筒瓦',0,`
   float variation=sin(sxP.z*3.7+sxP.x*2.17);
   diffuseColor.rgb*=.918+.087*variation;
 `,0x3b4041)
 const glow=indoorFinish(kit,'临湖书案与窗棂',`
   outgoingLight+=diffuseColor.rgb*(.219+sxNight*.71)*vec3(1.,.845,.66);
 `)
 const panes=glazing(kit),unit=new T.BoxGeometry()
 const loft=(score,height,span)=>{
  // Flat backs and a rolled tile on each standing rib. One instanced
  // mesh per roof depth. Each eave ends with a small circular drip tile.
  const p=[],n=[],uv=[],ix=[]
  const R=.076
  for(let side of [-1,1]){
   const k=p.length/3
   for(let i=0;i<=5;i++)for(let j=0;j<=5;j++){
    const t=i/5,a=PI*j/5,skew=height*(.548+.904*t)/span
    const m=p.length/3,d=R*sin(a)
    p.push(R*cos(a),score(t)+d,side*(span*(1-t)+skew*d))
    n.push(cos(a),sin(a),skew*side*sin(a))
    uv.push(j/5,t)
    if(i<5&&j<5)if(side<0)ix.push(m,m+1,m+6,m+1,m+7,m+6)
    else ix.push(m,m+6,m+1,m+1,m+6,m+7)
   }
   const center=p.length/3
   p.push(0,-.012,side*span)
   n.push(0,0,side);uv.push(.5,0)
   for(let i=0;i<=8;i++){
    const a=PI*i/4
    p.push(.084*cos(a),.084*sin(a)-.01,side*span+.021*side)
    n.push(0,0,side);uv.push(i/8,0)
    if(i<8)if(side>0)ix.push(center,center+1+i,center+2+i)
    else ix.push(center,center+2+i,center+1+i)
   }
  }
  const geo=new T.BufferGeometry()
  for(const [k,v,w] of [['position',p,3],['normal',n,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(v,w))
  geo.setIndex(ix)
  return geo
 }
 const curls=new Map()
 function gable(f,y,rise,over=.657,flying=.13,tileEnd=.24){
  const X=f.w/2+tileEnd,Z=f.d/2+over
  const score=t=>rise*t*(.548+.452*t)
  const key=rise+'|'+Z
  if(!curls.has(key))curls.set(key,loft(score,rise,Z))
  const pots=curls.get(key)
  const lift=x=>flying*(abs(x)/X)**9
  const P=(x,t,s)=>[x,y+score(t)+lift(x),s*Z*(1-t)]
  // Continuous compound curvature from eave to ridge, white triangular
  // gables and a timber soffit which closes each sloping face from below.
  for(const s of [-1,1]){
   for(let j=0;j<12;j++){
    const a=-X+j*X/6,b=a+X/6
    for(let i=0;i<5;i++){
     const points=[P(a,i/5,s),P(b,i/5,s),P(b,(i+1)/5,s),P(a,(i+1)/5,s)]
     f.face(clay,points,[0,1,s])
     f.face(dark,points.map(([x,h,v])=>[x,h-.149,v]),[0,-1,-s])
    }
    const t=P(a,0,s),u=P(b,0,s)
    f.beam(ink,[a,t[1]-.111,t[2]],[b,u[1]-.111,u[2]],.126,.182)
    f.beam(ash,[a,t[1]-.2,t[2]-.113*s],[b,u[1]-.2,u[2]-.113*s],.183,.069)
    f.beam(0x454749,P(a,1,s),P(b,1,s),.246,.262)
   }
   const end=s*f.w*.5
   for(const side of [-1,1]){
    for(let i=0;i<5;i++){
     const a=P(end,i/5,side),b=P(end,(i+1)/5,side)
     f.face(render,[[end,y-.297,a[2]],[end,y-.297,b[2]],b,a],[s,0,0])
     f.beam(ink,P(s*X,i/5,side),P(s*X,(i+1)/5,side),.132,.159)
     f.beam(0x645e58,[a[0]+s*.038,a[1]-.18,a[2]],[b[0]+s*.038,b[1]-.18,b[2]],.089,.11)
    }
   }
  }
  detail(true)
  const n=ceil(2*X/.241)
  for(let j=0;j<n;j++){
   const u=X*((j+.5)*2/n-1),[x,z]=f.p(u,0),h=y+lift(u)
   const tint=[0x44484a,0x444646,0x50504e,0x48494a,0x4b4e50][(j*7)%5]
   kit.batch(pots,tint,x,h,z,1,1,1,f.a)
   if(!(j%2))for(const s of [-1,1]){
    f.box(0x5d483c,u,h-.228,s*(Z-over*.497),.083,.092,over-.012)
   }
  }
  detail(false)
 }
 function aperture(f,y,r){
  // Hexagonal lattice cutout in a dark inset at the top of the gable.
  const P=(i,r,z)=>[r*cos(i*PI/3),y+sin(i*PI/3)*r,z]
  f.face(ink,Array.from({length:6},(_,j)=>P(j,r,.018)),[0,0,1])
  for(let j=0;j<6;j++){
   f.beam(ash,P(j,r,.048),P(j+1,r,.048),.04,.047)
   f.beam(0x737063,P(j,r*.62,.075),P(j+1,r*.62,.075),.036,.032)
   f.beam(silver,P(j,r*.61,.081),P(j,r*.117,.081),.024,.019)
  }
 }
 function lightBox(f,t,u,y,v,w,h,d,a=0){
  const [x,z]=f.p(u,v)
  if(glow.isMaterial)kit.batch(unit,glow,x,y,z,w,h,d,a+f.a,t)
  else f.box(t,u,y,v,w,h,d,a)
 }
 function table(f,u,v,seed){
  const s=f.sub(u,v),rng=seedOf('笔'+seed)
  lightBox(s,0x976d4c,0,1.001,0,2.372,.086,1.092)
  lightBox(s,0xd4cbb5,0,1.051,0,1.479,.013,.803)
  lightBox(s,0x252721,.977,1.078,.042,.225,.043,.283,.13)
  lightBox(s,0x5e2c1f,-.896,1.089,-.189,.15,.08,.15)
  for(const side of [-1,1]){
   lightBox(s,0x70462d,side*.972,.619,0,.132,.727,.829)
   lightBox(s,grain,0,.891,.416*side,2.09,.146,.057)
   lightBox(s,0x694b38,0,.658,.892*side,1.76,.097,.34)
   for(const j of [-1,1])lightBox(s,grain,j*.684,.452,side*.892,.092,.431,.262)
  }
  detail(true)
  s.cyl(0x574537,.835,1.177,-.36,.072,.053,.269,12)
  for(let j=0;j<5;j++){
   s.beam(brass,[.824,1.249,-.36],[.777+.157*rng(j),1.637-.211*rng(j,1),-.48+.203*rng(j,2)],.019)
   if(rng(j,6)>.25)lightBox(s,0x64605a,(j-2)*.195,1.062,(rng(j,3)-.5)*.277,.054+rng(j,5)*.094,.009,.162+rng(j,4)*.228,rng(j)*2)
  }
  detail(false)
 }
 function shelf(f,u,v,w,t){
  const s=f.sub(u,v,w,.437),rnd=seedOf(t)
  lightBox(s,0x493c34,0,1.413,-.189,w,2.319,.041)
  for(const i of [-1,0,1])lightBox(s,grain,i*(w*.5-.036),1.413,0,.065,2.324,.432)
  for(let j=0;j<=5;j++)lightBox(s,0x795638,0,.298+j*.451,0,w,.064,.46)
  detail(true)
  for(let j=0;j<5;j++)for(const i of [-1,1]){
   for(let n=0;n<7;n++){
    const h=.214+rnd(31*i+n,j)*.18,col=[0x52483e,0x655849,0xa77b59,0x8d806d,0x536564,0x9c997d,0x8d5a48][Math.floor(rnd(j,n+8*i)*7)]
    lightBox(s,col,w*(i*.25+(n-3)*.054),.333+j*.451+h*.5,.041,w*.049,h,.259,.079*(rnd(n,j)-.45))
   }
  }
  detail(false)
 }
 function sash(f,w,y,h,door=false,tone=grain){
  const n=door?6:w>2.68?4:3,space=(w-.072)/n
  f.box(panes,0,y,-.096,w-.041,h-.024,.024)
  for(const j of [-1,1]){
   f.box(dark,0,y+j*(h-.087)/2,-.087,w+.03,.137,.247)
   f.box(dark,j*(w-.069)/2,y,-.095,.144,h,.243)
   f.box(ash,j*(w+.105)/2,y,.023,.065,h+.153,.058)
  }
  if(!door)f.box(basalt,0,y-h*.5-.032,.044,w+.221,.092,.156)
  for(let i=1;i<n;i++){
   const x=(i-n/2)*space
   f.box(tone,x,y,-.032,.099,h-.061,.127)
   if(door&&i===n*.5)for(const d of [-1,1])f.box(brass,x+d*.092,y-.186,.073,.027,.491,.05)
  }
  detail(true)
  for(const s of [-1,1]){
   f.box(tone,0,y+s*(h/2-.175),-.009,w-.066,.05,.085)
   f.box(tone,0,y+s*(h/2-.364),-.007,w-.124,.056,.043)
  }
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*space
   for(let j of [-1,1]){
    f.box(tone,x+j*(space/2-.088),y,-.014,.03,h-.163,.047)
    f.box(0x766853,x+j*space*.148,y+h*.5-.267,.007,.024,.177,.031)
    if(door)f.box(tone,x+j*space*.189,y,-.029,.027,h-.36,.043)
   }
   if(door)f.box(0x4d4036,x,y-h/2+.267,-.026,space-.14,.425,.106)
  }
  detail(false)
 }
 function facade(f,h,n,gap,wall,front,solidEnds=0){
  const foot=.216,top=foot+h,bar=.134
  const pitch=f.w/n,portal=gap>0
  const indices=Array.from({length:n},(_,i)=>i)
  const shift=i=>(i+.5)*pitch-f.w*.5
  for(const i of indices){
   const door=i===(n-1)*.5,pass=portal&&door
   const mid=shift(i)
   const width=pass?gap:door?min(4.06,pitch*.774):min(3.01,pitch*.637)
   const start=door?foot:foot+(wall===cedar?.712:.852)
   const end=pass?foot+3.214:foot+min(2.916,h-.274)
   const y=(start+end)*.5
   const part=(x,a,b,width)=>f.box(wall,x,(a+b)*.5,-bar,width,b-a,.268)
   if(i<solidEnds||i>=n-solidEnds){
    part(mid,foot,top,pitch)
    f.box(basalt,mid,.316,.007,pitch,.304,.061)
    continue
   }
   for(const s of [-1,1]){
    const w=(pitch-width)/2
    part(mid+s*(pitch-w)*.5,foot,top,w)
    if(!door||!pass)f.box(basalt,mid+s*(pitch-w)*.5,.299,.006,w,.262,.065)
   }
   if(!door){
    part(mid,foot,start,width)
    f.box(basalt,mid,.299,.007,width,.262,.063)
   }
   part(mid,end,top,width)
   if(pass){
    f.box(ink,mid,end+.032,.017,gap+.319,.192,.365)
    for(const s of [-1,1]){
     f.box(0x3e322b,s*(width*.5-.039),y,-.119,.141,end-start,.361)
     f.box(basalt,s*(width*.5-.039),.369,-.119,.197,.295,.403)
    }
   }else sash(f.sub(mid,0),width,y,end-start,door,wall===cedar?0x39322c:0x47392d)
   if(door&&front){
    for(let s of [-1,1]){
     f.box(ink,s*(width*.5+.261),2.318,.069,.132,.328,.16)
     f.box('lit',s*(width*.5+.261),2.32,.158,.079,.228,.022)
    }
   }
  }
  f.box(0x40342b,0,top-.111,.066,f.w+.014,.195,.189)
 }
 function gableWall(f,h,withWindow=true,vent=true){
  // The white gables and the small vent just below the ridge
  // are distinct from the five timber-clad bays on the north side.
  const w=f.w,center=w*.093,opening=min(3.256,w*.438)
  const wall=(x,y,d,H)=>f.box(render,x,y,-.144,d,H,.282)
  if(withWindow){
   const left=center-opening*.5+w*.5,right=w-opening-left
   wall((left-w)*.5,.216+h*.5,left,h)
   wall((w-right)*.5,.216+h*.5,right,h)
   wall(center,.709,opening,.986)
   wall(center,(h+3.11)*.5,opening,h-2.678)
   sash(f.sub(center,0),opening,2.048,1.693)
  }else wall(0,.216+h*.5,w,h)
  f.box(0xa5a59f,0,.353,.019,w,.278,.094)
  if(vent)aperture(f,h+.763,.335)
  detail(true)
  if(withWindow)for(const s of [-1,1]){
   const x=center+s*opening*.337
   f.box(0xa8a699,x,h-.332,.025,.433,.236,.042)
   for(let k=-1;k<=1;k++)f.box(0x84807b,x,h-.326+.053*k,.055,.356,.021,.024)
  }
  detail(false)
 }
 function hall(b,f,o={}){
  const {n=5,h=3.733,rise=2.332,pass=0,wood=false,light=true,
    openEnds=false,hip=false,name='',shelfSide=1}=o,W=f.w,D=f.d
  f.box('stone',0,.089,0,W+.282,.289,D+.278)
  f.box(0xc3b6a2,0,.216,0,W-.36,.023,D-.35)
  f.ground(0,0,W+.326,D+.306,.231)
  for(const j of [-1,1]){
   const front=f.sub(0,j*D/2,W,.268,j<0?PI:0)
   facade(front,h,n,pass,wood&&j<0?cedar:render,j<0,o.solidEnds||0)
   if(!pass){
    const links=kit.floorPlans?.buildings?.find(q=>q.id===b.id)?.levels[0]?.links
    const e=links?.find(q=>q.audit&&Math.hypot(q.c[0]-front.x,q.c[1]-front.z)<.045)
    if(e){
     // The timber back door meets either lawn or old stone paving.
     // Build a real tread and landing beyond the existing stone plinth.
     front.box(basalt,0,.112,.745,e.w+.379,.226,1.204)
     front.ground(0,.745,e.w+.379,1.213,.225)
     front.box(stone,0,.049,1.545,e.w+.527,.138,.407)
     front.ground(0,1.545,e.w+.532,.414,.118)
    }
   }
   const end=f.sub(j*W/2,0,D-.534,.268,j*PI*.5)
   gableWall(end,h,!openEnds,!hip)
   const piece=(W-pass)/2
   block(b,f,j*(pass+piece)*.5,0,piece,D,-.081,h+.215+rise*.489)
   if(pass){
    block(b,f,j*pass*.5,0,.247,D,-.06,h+.211)
    f.box(render,j*(pass*.5+.153),.216+h*.5,0,.282,h,D-.412)
    f.box(ink,j*(pass*.5-.006),.423,0,.064,.392,D-.445)
    for(let i=-1;i<=1;i++)f.box(0x523d2f,j*(pass*.5-.045),.216+h*.5,i*D*.381,.125,h,.157)
   }
  }
  const Y=h+.216
  f.box(dark,0,Y+.074,0,W+.019,.17,D+.047)
  lightBox(f,0xb7ac94,0,Y-.013,0,W-.49,.075,D-.48)
  for(let i=1;i<n;i++)f.box(0x533c31,(i-n/2)*W/n,Y-.168,0,.172,.268,D-.213)
  if(hip)tileRoof(f,Y+.111,rise,1,.943,.311,clay,true)
  else gable(f,Y+.113,rise,o.over??.631,o.flying??.144)
  if(pass)block(b,f,0,0,pass,D,Y-.255,Y+rise+.27)
  if(!light)return
  const count=pass?2:W>16?3:W>10?2:1
  for(let j=0;j<count;j++){
   const x=W*((j+.5)/count-.5)
   lightBox(f,0xd0b992,x,Y-.186,0,1.561,.075,.407)
   f.box('lit',x,Y-.233,0,1.443,.02,.328)
   if(!pass||abs(x)>pass*.5+1.4)table(f,x,o.tableV??D*.083,name+j)
  }
  if(pass)for(let t of [-1,1]){
   f.box('lit',0,Y-.174,t*D*.232,.597,.073,.367)
   f.box(brass,0,Y-.096,t*D*.232,.741,.088,.469)
  }
  for(const i of [-1,1]){
   plantPot(kit,f,i*(W*.5-.845),.238,i*(D*.5-.812),i>0?1.585:1.277,0x779550,i<0,i*2.1)
   if(D>5.6&&W>8.6)shelf(f.sub(i*(W*.5-.626),-i*(D*.5-1.599),0,0,-i*PI/2),0,0,1.733,name+i)
   if(D>7.1&&W>12){
    const x=i*(W*.29),z=shelfSide*(D*.5-1.448)
    f.box(0x836148,x,.792,z,2.169,1.029,.48)
    f.box(0x564236,x,1.356,z,2.269,.108,.546)
    for(let j=0;j<5;j++)lightBox(f,j%2?0xbbaf8c:0x85735b,x+j*.032-.29,1.462+j*.08,z,.655,.076,.393,.091*j)
   }
  }
 }
 function path(b,points,width=.0,h=.109,k='pave'){
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[q,t]=points[i],a=Math.atan2(z-t,q-x)
   const w=hypot(x-q,z-t)
   if(w<.023)continue
   const f=new Frame({x:(x+q)/2,z:(t+z)/2,a})
   if(width>0){
    f.box(k,0,h-.104,0,w+.054,.208,width)
    f.ground(0,0,w+.095,width+.046,h)
   }
   b.groundLinks.push([[x,z],[q,t]])
  }
 }
 function deck(f,x,z,w,d,h=.128,k='stone'){
  f.box(k,x,h-.119,z,w,.238,d)
  f.ground(x,z,w+.05,d+.05,h)
 }
 function lowRail(b,P,y=.126,spacing=2.43){
  for(let i=1;i<P.length;i++){
   const [x,z]=P[i-1],[q,t]=P[i],L=hypot(q-x,t-z),n=max(1,Math.round(L/spacing))
   const f=new Frame({x,z,a:Math.atan2(z-t,q-x)})
   block(b,f,L*.5,0,L+.161,.214,-.06,y+.96)
   f.box(0xaba89e,L*.5,y+.138,0,L,.238,.308)
   f.box(stone,L*.5,y+.884,0,L,.119,.164)
   for(let j=0;j<=n;j++){
    if(j>0||i===1){
     f.box(0xc2bfb3,L*j/n,y+.576,0,.222,1.155,.222)
     f.box(stone,L*j/n,y+1.088,0,.245,.079,.245)
     f.box(0xd4cdbc,L*j/n,y+1.191,0,.191,.086,.191)
    }
    if(j===n)continue
    const u=L*(j+.5)/n,w=L/n-.231
    f.box(stone,u,y+.481,0,w,.449,.136)
    f.box(base,u,y+.723,0,w,.062,.176)
    if(w<.41)continue
    detail(true)
    for(let s of [-1,1]){
     f.box(0x9f9b90,u,y+.499,.073*s,w-.231,.291,.027)
     f.box(0xbebcaf,u,y+.5,.089*s,w-.314,.214,.021)
     f.box(stone,u+w*.378*s,y+.797,0,.103,.183,.131)
    }
    detail(false)
   }
  }
 }
 function bollard(f,x,z,y){
  f.box(ash,x,y+.587,z,.143,1.171,.143)
  f.box(ink,x,y+.101,z,.227,.213,.227)
  f.box('lit',x,y+1.441,z,.116,.609,.116)
  f.box(ink,x,y+1.799,z,.196,.155,.196)
  for(const s of [-1,1])for(const j of [-1,1])f.box(ink,x+.075*s,y+1.464,z+.075*j,.033,.568,.033)
  f.obstacle(x,z,.112,1.883)
 }
 function court(b,v,d,isSouth=false){
  const f=global.sub(60.59,v,12.92,d)
  deck(f,0,0,f.w+.067,d+.147,.153,'pave')
  f.box(slabs,0,.151,0,3.12,.035,d+.053)
  f.box(slabs,0,.157,0,f.w-.017,.035,2.969)
  // Three orthogonal paths meet at each open threshold. Four narrow
  // stone-edged gardens leave generous clear space below the eaves.
  for(const s of [-1,1])for(const j of [-1,1]){
   const u=3.632*s,t=d*.281*j,D=isSouth?4.182:2.106,W=3.024
   f.box(basalt,u,.227,t,W,.177,D)
   f.box(stone,u,.341,t,W+.069,.097,D+.063)
   f.box('earth',u,.37,t,W-.294,.062,D-.312)
   block(b,f,u,t,W+.037,D+.04,.037,.972)
   if(s===j){
    const h=isSouth?2.154:1.542
    plantPot(kit,f,u,.354,t,h,0x648737,true,2.377*s)
   }
   const count=isSouth?5:3
   const R=seedOf(b.id+s+','+j)
   for(let k=0;k<count;k++)for(let i=-1;i<=1;i++){
    if(s===j&&k===(count-1)*.5&&!i)continue
    const a=u+i*.761+R(i,k)*.163-.081,z=t+j*(k-(count-1)*.5)*(isSouth?.736:.529)
    yardPlant(f,a,z,.46+R(k,i)*.146,.269+R(i-3,k)*.298,.41+R(k+4,i)*.185,k+i+8)
   }
  }
  for(let j of [-1,1]){
   const x=5.99*j
   f.box(grain,x,.617,d*.306,.484,.087,2.18)
   f.box(grain,x,.512,d*.306,.181,.132,2.072)
   block(b,f,x,d*.306,.48,2.181,.087,.641)
   for(let k of [-1,1])f.box(basalt,x,.36,d*.306+k*.832,.311,.421,.167)
  }
  path(b,[[39,v],[xWest,v],[60.59,v],[74.182,v],[76.796,v]],3.18,.12)
  for(const x of [46.931,74.271]){
   const sign=x<60?-1:1
   deck(global,x,v,1.074,3.193,.16)
   bollard(global,x+.263*sign,v-1.989,.074)
  }
 }
 const xWest=47.17
 function northGarden(b){
  // SCHOOL3 shows rough low rocks at the foot of freshly planted
  // shrubs. Keep the broad dark cladding visible over the shoreline.
  const r=seedOf('北岸青石'),g=global
  const rocks=[]
  for(let k=0;k<4;k++){
   const rock=new T.IcosahedronGeometry(1,1)
   const p=rock.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const f=.99+.103*sin(x*(5+k)+z*7.2+y*4.291)+.056*cos(x*7.414-z*5.13)
    p.setXYZ(i,f*x,min(.78,y*f+.183*x)*.823,z*f)
   }
   rock.computeVertexNormals()
   rocks.push(rock)
  }
  const line=[[49.41,-2.16],[51.66,-6.03],[54.17,-8.45],[58,-8.99],[68.99,-7.98],[76.92,-3.93]]
  for(let j=1;j<line.length;j++){
   const [x,z]=line[j-1],[u,v]=line[j],d=hypot(x-u,z-v),N=ceil(d/.77)
   for(let i=0;i<N;i++){
    const k=i+j*23,t=(i+.092+.823*r(i,j))/N
    const X=x+(u-x)*t,Z=z+(v-z)*t
    const stone=.41+r(i+13,j)*.658
    const off=.84+.597*r(i,j+5)
    const a=X+(z-v)*off/d,c=Z+(u-x)*off/d
    for(let n=0;n<2;n++)yardPlant(g,a+(n-.5)*.527,c+n*.27,.619+r(k,n+5)*.437,.259+r(i,n)*.436,.646,k+12*n)
    if(r(j,i+19)>.364){
     kit.batch(rocks[k%4],k%3?0x988e7b:0x81796d,a,.17,c,stone,stone*.751,.413+r(k,j)*.292,k*2.38,null,'gardenRock')
     g.obstacle(a,c,stone*.672,.823,0,'rock')
    }
   }
  }
  for(let i=0;i<3;i++){
   const count=9+i*3
   for(let j=0;j<count;j++){
    const u=(r(j,i)*.667+j)/count,x=51.674+u*14.737,v=x<54?(x-50)*.69:2.617
    const z=-v*(.113+i*.45)-.818*r(j+11,i)-.482
    if(x>72.495||x<51.6)continue
    yardPlant(g,x,z,.561+.167*r(j,i+2),.191+.524*r(j+13,i-1),.572,i*6+j)
   }
  }
  block(b,g,62,-1.827,14.916,2.514,-.132,.587)
 }
 function lakeBorder(b){
  const g=global
  deck(g,60.404,1.968,22.494,2.878,.141,'pave')
  deck(g,46.83,7.891,5.044,7.499,.124,'pave')
  deck(g,46.528,14.961,1.913,6.816,.138)
  path(b,[[39,12],[45.971,12],[45.971,6.564],[49.296,2.134],[68.13,2.134],[75.823,.662],[76.796,5.474]],2.175,.114)
  lowRail(b,[[43.314,7.847],[43.389,4.29],[47.541,1.11],[50.831,.555],[54.522,.555]])
  northGarden(b)
  deck(g,61.911,1.681,4.068,4.018,.154)
  for(const i of [-1,1]){
   const x=60.59+i*3.281
   g.box(matte,x,.973,.605,2.131,.053,.069)
   for(let j=0;j<15;j++)g.box(ash,x-.973+j*.139,.616,.605,.027,.655,.053)
   block(b,g,x,.605,2.161,.106,0,1.003)
  }
  bollard(g,63.11,.587,.142)
  bollard(g,46.787,7.677,.142)
  // Granite edge and a narrow footpath along the western lip of the inlet.
  path(b,[[76.796,5.474],[76.796,17.125],[76.796,38.13],[76.721,45],[75.613,49.319],[75.612,64.83],[68.46,64.83],[56.992,64.83],[51.26,64.83],[39.817,64.83]],2.436,.127)
  lowRail(b,[[79.582,8.072],[79.834,22.313],[79.71,38.838],[78.152,45.58]])
  for(const [x,z]of [[75.286,7.615],[78.52,21.97],[75.114,29.154],[78.395,42.681]])bollard(g,x,z,.073)
  // Keep a clear north/south route straight through the shared hall.
  path(b,[[60.59,17.125],[60.59,22.49],[60.59,29.923],[60.59,38.13],[60.59,46.65],[56.943,46.65],[56.943,64.83]],2.25,.106)
  // Only a low horizontal courtyard screen closes the south end.
  for(const x of [50.83,70.34]){
   g.box(render,x,1.221,46.483,6.521,2.38,.26)
   g.box(basalt,x,.241,46.49,6.559,.433,.32)
   g.box(clay,x,2.483,46.463,6.783,.194,.54)
  }
  for(let i=0;i<2;i++){
   const x=50.839+i*19.489
   block(b,g,x,46.503,6.55,.312,0,2.5)
  }
 }
 function pavilion(b,f){
  const r=3.889,n=6
  const P=(i,d=r)=>[d*cos(2*PI*i/n),d*sin(2*PI*i/n)]
  const F=(i,t)=>{
   const [u,v]=P(i,r*(1-t))
   return [u,4.136+.566*t+1.784*t*t+.517*(1-t)**3*cos(2*PI*i),v]
  }
  const ring=Array.from({length:n},(_,i)=>P(i))
  f.surface(stone,ring,.229)
  const plan=ring.map(([x,z])=>f.p(x,z))
  kit.grounds.push({poly:plan,height:.23})
  for(let i=0;i<n;i++){
   const [x,z]=P(i,r-.693),[u,v]=P(i+1,r-.693)
   f.cyl(basalt,x,-.174,z,.261,.286,.903,10)
   f.cyl(dark,x,1.974,z,.127,.172,3.73,16)
   f.cyl(stone,x,.469,z,.231,.239,.482)
   f.obstacle(x,z,.236,4.053)
   f.beam(dark,[x,3.771,z],[u,3.771,v],.223,.316)
   const a=P(i),d=P(i+1)
   f.beam(stone,[a[0],.097,a[1]],[d[0],.097,d[1]],.316,.291)
   if(i!==1&&i!==0){
    const dist=hypot(u-x,v-z)
    const s=f.sub((x+u)*.5,(z+v)*.5,dist,.27,Math.atan2(z-v,u-x))
    for(const h of [.316,.652,.978])s.box(grain,0,h,0,dist,.083,.098)
    for(let j=-3;j<=3;j++)s.box(dark,j*.357,.648,0,.059,.669,.059)
    s.box(reed,0,.672,0,dist,.072,.365)
    block(b,s,0,0,dist,.365,-.05,1.035)
   }
   for(let j=0;j<12;j++){
    const e=i+j/12,k=e+1/12
    for(let l=0;l<6;l++){
     const v=l/6,w=(l+1)/6
     const q=[F(e,v),F(k,v),F(k,w),F(e,w)]
     f.face(clay,q,[0,1,0])
     f.face(0x342f29,q.map(([a,y,c])=>[a,y-.144,c]),[0,-1,0])
     if(j===0)f.beam(0x505154,q[0],q[3],.158,.215)
     if(j%3===0&&l<5)f.beam(0x644230,[q[0][0],q[0][1]-.168,q[0][2]],[q[3][0],q[3][1]-.168,q[3][2]],.091,.125)
    }
    f.beam(0x454746,F(e,0),F(k,0),.132,.193)
   }
   f.beam(ink,F(i,0),[a[0]*1.143,5.137,a[1]*1.143],.148,.173)
  }
  f.cyl(ink,0,6.8,0,.031,.216,.878)
  f.cyl(brass,0,6.748,0,.182,.136,.174)
  f.cyl('lit',0,3.524,0,.206,.244,.386,10)
  f.cyl(grain,0,4.648,0,.059,.052,1.955)
  b.collision.push({poly:plan,ymin:3.64,ymax:7.17})
 }
 function compound(b){
  const make=q=>new Frame({x:q.x,z:q.z,w:q.width,d:q.depth,a:-q.angle*PI/180})
  const f=make(b),wing=Object.fromEntries(b.gardenWings.map(q=>[q.key,make(q)]))
  b.collision=[];b.groundLinks=[]
  switch(b.id){
   case 'HX-STUDIO-1':
    hall(b,f,{wood:true,name:'临湖',rise:2.419,h:3.651,flying:.086,over:.626})
    for(const [name,g] of [['西廊',wing.westPorch],['东廊',wing.eastPorch]]){
     hall(b,g,{n:3,h:3.349,pass:2.823,name,rise:1.807,openEnds:true,flying:.044})
    }
    hall(b,wing.bridgeHouse,{n:3,h:3.203,rise:1.669,name:'小桥',over:.572})
    court(b,17.125,10.81)
    lakeBorder(b)
    break
   case 'HX-STUDIO-2':
    hall(b,f,{name:'穿堂',pass:3.747,rise:2.433,h:4.327,n:5,solidEnds:1})
    for(const [name,g] of [['西厢',wing.southWest],['东厢',wing.southEast]]){
     hall(b,g,{n:5,h:3.49,rise:1.802,pass:2.583,openEnds:true,name})
    }
    court(b,38.13,16.48,true)
    break
   case 'HX-STUDIO-3':
    hall(b,f,{name:'后园',h:4.168,hip:true,rise:2.674})
    deck(global,66.55,62.982,14.32,1.799,.138)
    hall(b,wing.teaHall,{name:'水榭',h:3.31,rise:1.942,n:3})
    hall(b,wing.eastWalk,{name:'东岸',pass:2.671,h:3.377,rise:1.892})
    hall(b,wing.eastGate,{name:'园门',pass:2.418,h:3.29,rise:1.403,n:3,light:false})
    path(b,[[102.72,51.066],[100.218,42.856],[100.218,32.872],[100.212,19.865],[119.116,25.645]],2.14,.104)
    path(b,[[100.212,19.865],[94.366,18.206],[94.536,11.443]],2.326,.117)
    pavilion(b,new Frame({x:98.692,z:-.741,a:-PI*.167}))
    deck(global,98.687,3.14,4.015,3.351,.191)
    path(b,[[99.864,2.55],[106.885,4.936],[114.353,9.696],[116.81,16.722],[116.672,25.062]],1.835,.121)
    break
   case 'HX-STUDIO-4':
    hall(b,f,{name:'后舍',h:3.116,rise:1.614,n:3})
    hall(b,wing.southWalk,{name:'坡脚',h:3.184,rise:1.712,n:3})
    hall(b,wing.southHut,{name:'小院',h:3.293,rise:1.677,n:3,tableV:0})
    path(b,[[75.612,64.83],[77.087,72.71],[76.245,86.431],[74.011,93.487],[71,96]],1.967,.111)
    break
  }
  detail(false)
 }
 return compound
}
