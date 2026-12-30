// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c067cbad78d0851d
// River-side residences and east gate teaching blocks. The white dormitory
// bays turn the corner into the dark, screened gallery filmed on V14.
import {glazing,indoorFinish,tube,plantPot} from './rooms.js'

const {PI,abs,round,ceil,sin,cos}=Math
const steel=0x69716f,rim=0x393f40,edge=0x535b5a,ink=0x242a2b,lead=0x353b3c
const chalk=0xdddcd5,white=0xebe8de,brass=0xbda26c,flax=0xc0b9ac,ash=0x9f9f98
const pair=[-1,1],H=PI/2

export function eastLane(kit,{Frame,block,finish,detail,seedOf,ivory,slab,threshold,door,acUnit,duct,entry}){
 const pane=glazing(kit),lamp=tube(kit)
 const lodge=indoorFinish(kit,'画室后巷 · 宿舍门厅',`{
  float cloud=.077*max(0.,sxN.y)+.055*cos(2.86*sxP.x+.414)*sin(1.618*sxP.z);
  float bounce=clamp((sxP.y-.15)*1.948,.6,1.);
  outgoingLight+=diffuseColor.rgb*vec3(1.,.942,.834)*bounce*(.217+.399*sxNight+cloud);
 }`)
 const offWhite=finish('concrete','河东窗间白墙',3.413,`{
  vec2 a=vec2(abs(sxN.x)>.65?sxP.z:sxP.x,sxP.y);
  float drip=sin(.851*a.x+.58*sin(3.861*a.x))*.017+sin(6.16*a.x)*.009;
  diffuseColor.rgb=mix(diffuse*.924,diffuseColor.rgb*1.241,.139)+drip;
 }`,0xe4e2db)
 const limestone=finish('stone','寓所外廊',2.711,`{
  vec2 q=sxP.xz/vec2(.451,.914);
  vec2 d=abs(fract(q+.5)-.5);
  float seam=1.-smoothstep(.003,.009+.48*length(fwidth(q)),min(d.x,d.y));
  diffuseColor.rgb=(diffuse*.728+diffuseColor.rgb*.484)*(1.-.236*seam);
 }`,0xb9b6a9)
 const skin=finish('concrete','河东旧楼 · 米黄面砖',4.11,`{
  vec2 q=vec2(abs(sxN.x)>.59?sxP.z:sxP.x,sxP.y)*vec2(4.317,14.498);
  q.x+=floor(q.y)*.5;
  vec2 d=abs(fract(q+.5)-.5),w=fwidth(q);
  vec2 join=1.-smoothstep(vec2(.004),vec2(.024,.049)+.472*w,d);
  float stripe=max(join.x,join.y)*(.27-.27*smoothstep(.37,1.96,max(w.x,w.y)));
  float tint=sin(.781*sxP.z+1.17*sxP.x+.412*sxP.y)*.044;
  float age=1.-smoothstep(.38,.72,cos(sxP.x*2.22)*.3+sin(sxP.z*.597)*.213+.5);
  diffuseColor.rgb=(diffuse*.768+diffuseColor.rgb*.407)*(1.+tint-.052*age+stripe);
 }`,0xc6a277)
 function glass(p,x,y,v,w,h,m='glass'){
  kit.roomFace?.(p.a)
  p.box(m,x,y,v,w,h,.078)
  kit.roomFace?.(null)
 }
 function wall(b,p,m,u,v,w,d,top,bottom=-.07){
  p.box(m,u,(bottom+top)*.5,v,w,top-bottom,d)
  block(b,p,u,v,w,d,bottom,top)
 }
 function louver(p,x,y,v,w,h,n,material=0x535958,ventilated=false){
  if(ventilated){
   // In occupied bays these fins are a privacy screen over the rail,
   // not a dark panel across an actual side window. Fixed end channels
   // continue the full span at low detail and stay physical at the sill.
   for(const s of pair)p.box(0x323b3b,x,y+s*(h-.065)/2,v,w-.039,.064,.112)
  }else p.box(0x23292a,x,y,v,w,h,.08)
  for(let s of pair)p.box(material,x+(w-.039)*s*.5,y,v+.047,.043,h,.076)
  detail(true)
  for(let a=0;a<n;a++)p.box(material,x,y+((a+.5)/n-.5)*h,v+.062,w-.037,.041,.098)
  detail(false)
 }
 function screen(p,x,z,W,trim=0){
  const q=p.sub(x,z),count=ceil(W/.156)
  q.box(0x222729,0,3.474-trim,0,W,.532,.276)
  q.box(rim,0,.213,0,W,.337,.261)
  q.box(0x2c3131,0,1.402,-.071,W,.072,.096)
  q.box(0x2c3131,0,2.594,-.071,W,.073,.096)
  for(let i=0;i<count;i++)q.box(ink,(i+.5-count/2)*W/count,1.798,0,.079,3.117,.16,.292)
  for(let j=0;j<4;j++)q.box(0x454b4a,0,3.296-trim+j*.121,.178,W,.061,.099)
 }
 function bay(p,y,w,r,k,blind,gate){
  // Work from the adjoining bedroom elevation, not the raised screen
  // datum. Keep a slim four-millimetre lip over the active floor.
  if(gate)y=gate.y-.2445
  const col=w/2,h=gate?3.367:3.333
  p.box(0xb8b6ae,0,y+.118,.666,w,.261,1.672)
  p.box(chalk,0,y+.279,1.459,w,.542,.153)
  p.box(0x293030,0,y+1.267,1.454,w-.133,.052,.067)
  p.box(edge,0,y+.576,1.459,w-.133,.044,.056)
  p.box(0xc9c8bf,-col+.084,y+h/2,.721,.197,h,1.563)
  p.box(offWhite,-col+.091,y+h/2,1.494,.254,h,.151)
  if(!gate){
   p.box(0x4e5654,-col+.856,y+1.529,.151,.116,2.597,.19)
   p.box(0x555d5d,.076,y+2.271,.134,w-.454,.062,.091)
  }
  const sign=blind?-1:1
  louver(p,sign*(col-.584),y+1.714,1.424,.813,2.561,16,0x717774,!!gate)
  detail(true)
  for(let j=0;j<13;j++)p.box(ink,w*(j-6)/14,y+.91,1.458,.018,.681,.027)
  p.cyl(0x303839,sign*(col-1.041),y+.935,1.461,.031,.031,.814,8)
  // Keep the hanging fabric and the handles out of the doorway sweep.
  const rod=gate?1.297:1.114
  for(let a of pair)p.box(edge,a*(col-.442),y+2.783,rod-.005,.066,.266,.119)
  p.box(steel,0,y+2.68,rod,w-.612,.039,.047)
  if(r<.313){
   const x=.239*sign,d=k%2?.677:.811
   p.beam(ash,[x-.206,y+2.456,rod-.043],[x,y+2.663,rod+.001],.017)
   p.beam(ash,[x+.206,y+2.456,rod-.043],[x,y+2.663,rod+.001],.017)
   const tone=[0x708490,0xa76d61,0xc4bfaa,0xc4c4c1,0x655b54][k%5]
   p.box(tone,x,y+2.485-d/2,rod-.045,.444,d,.061)
   for(let i of pair)p.box(tone,x+i*.268,y+2.311,rod-.035,.117,.287,.088,-i*.183)
  }
  detail(false)
 }
 function corridor(b,f,front,W,trim=0){
  const y=.321,w=2*W
  const counter=0x90674d
  slab(f,0,0,2*W,front*2+.252,y,limestone)
  for(let s of pair){
   const g=f.sub(0,s*front,w,0,s>0?0:PI)
   threshold(g,w-.47,1.114,.046,y,2,.497)
   g.box(ink,0,3.568,.672,w+.656,.248,2.137)
   g.box(0x939895,0,3.694-trim,.693,w+.732,.121,2.216)
   for(let k of pair){
    const side=W-2.267,u=k*(2.267+side/2)
    g.box(pane,u,1.841,.02,side,3.066,.069)
    g.box(lead,u,.543,.044,side,.348,.144)
    g.box(lead,u,2.732,.06,side,.067,.133)
    g.box(lead,u,1.876,.034,.065,3.075,.136)
    g.box(ink,k*(W-.121),1.829,.086,.274,3.54,.361)
    block(b,g,u,.024,side,.161,.0,3.88)
    g.box(lamp,k*2.284,3.437,.641,1.476,.035,.104)
    for(let j=0;j<8;j++)g.box(edge,k*2.49,3.403,.061+j*.206,1.901,.033,.063)
   }
   door(b,g.sub(0,.003),4.542,3.104,y,2.507)
   g.box(0x181f20,0,3.317,.034,w,.248,.267)
   g.box(0x3b4447,-2.537,1.661,.171,.336,.488,.079)
   g.box(0x679397,-2.537,1.708,.231,.273,.237,.038)
   g.box(0x599577,-2.537,1.508,.225,.144,.037,.019)
  }
  kit.paint?.(lodge)
  for(let s of pair){
   const g=f.sub(s*(W-.092),0,front*2,.185,-s*H)
   g.box(0xa38164,0,.89,0,2*front,1.136,.117)
   g.box(0xe1ded1,0,2.461,0,2*front,2.028,.144)
   g.box(0x5e4637,0,.411,.077,2*front,.136,.064)
   g.box(flax,0,y+.009,1.63,front*2,.017,.121)
   for(let j=0;j<6;j++){
    const u=(j-2.5)*(2*front-2.89)/6
    if(s===1&&j===4)continue
    if(s<0||j<3){
     g.box(0x535e57,u,1.537,.087,1.462,2.453,.116)
     g.box(0x977454,u,1.497,.162,1.326,2.331,.087)
     g.box(0x594838,u+.333,1.987,.219,.302,.52,.069)
     g.box(0xccbd9e,u-.191,1.637,.223,.38,.074,.062)
    }
    g.box(lamp,u,3.198,.141,.363,.074,.142)
   }
  }
  // Real furniture is only in the common room. Upper rooms use the
  // shared bedroom, curtain and desk instances from apertures.js.
  f.box(0xd9d5cc,0,3.484,0,w,.159,2*front)
  for(let i=-2;i<=2;i++)for(let s of pair)f.box(lamp,1.814*s,3.398,i*2.853,1.845,.054,.126)
  const a=f.sub(W-1.184,front-2.667)
  a.box(0x6c4b34,0,.824,0,1.954,.914,.753)
  a.box(flax,0,1.321,0,2.082,.089,.818)
  a.box(0x323a37,0,.462,.389,1.945,.128,.053)
  for(let j=-8;j<=8;j++)a.box(counter,.111*j,.876,.386,.073,.676,.052)
  a.box(rim,-.316,1.388,.037,.386,.036,.179)
  a.box(edge,-.316,1.491,.037,.064,.195,.045)
  a.box(ink,-.316,1.689,.074,.648,.392,.067)
  a.box(0x5d797a,-.316,1.699,.032,.604,.331,.025)
  a.box(0x423e32,.51,1.413,.112,.414,.086,.299)
  a.box(0xe7dbba,.511,1.449,.113,.395,.031,.277)
  block(b,a,0,0,2.089,.828,.27,1.93)
  a.box(ink,-.307,1.395,-.285,.596,.031,.172)
  for(let j=-2;j<=2;j++)a.box(steel,-.302,1.416,-.289+j*.029,.512,.014,.012)
  a.box(edge,.147,1.389,-.277,.083,.046,.133)
  a.cyl(0x465d59,.623,1.459,-.242,.068,.062,.193)
  for(let i=0;i<4;i++)a.cyl(i%2?0x573d29:0x272c3c,.592+i*.018,1.572,-.239,.006,.009,.117+i*.014,6)
  a.box(0x354147,-.319,.788,-.976,.558,.092,.495)
  a.box(0x435156,-.319,1.049,-1.217,.537,.508,.099)
  a.cyl(edge,-.319,.552,-1.019,.057,.061,.45)
  for(let j=0;j<5;j++)a.beam(lead,[-.319,.381,-1.019],[-.319+cos(j*1.257)*.32,.355,-1.019+sin(j*1.257)*.32],.061)
  block(b,a,-.319,-1.027,.548,.518,.274,1.332)
  const board=f.sub(W-.188,front-3.491,0,0,-H)
  board.box(0x543d2f,0,1.995,0,2.463,1.491,.11)
  board.box(0x425756,0,1.99,.072,2.39,1.411,.067)
  board.box(0xa7977e,0,1.303,.118,2.429,.041,.178)
  for(let i=-2;i<=2;i++)for(let j of pair){
   const u=i*.444,h=1.987+.324*j
   board.box(i===1?0xf1dfbd:i===-1?0xc4d2d0:0xeeeae3,u,h,.119,.39,.581,.014)
   board.box(j===1?0x766253:0x66564e,u,h+.178,.133,.267,.038,.012)
   for(let k=0;k<7;k++)board.box(0xaca89f,u,h+.109-.044*k,.139,.302,.013,.011)
   board.cyl(0xb74731,u,h+.287,.142,.021,.022,.044,8)
  }
  const cases=f.sub(-W+.389,-front+2.49,0,0,H)
  cases.box(0x908574,0,1.258,0,2.681,1.904,.624)
  for(let j=-2;j<=2;j++)for(let i=0;i<4;i++){
   cases.box((i+j)%3?0xcccac0:0xb0b4ac,.527*j,.619+i*.447,.323,.519,.436,.054)
   cases.box(0x716757,.527*j-.146,.679+i*.447,.362,.121,.037,.041)
  }
  block(b,cases,0,0,2.69,.694,.283,2.27)
  f.box(0xb19276,W-.518,.594,-front+1.957,.645,.536,.651)
  kit.paint?.(null)
  plantPot(kit,f,W-.518,.847,-front+1.957,1.91,0x4a753c,true,.449)
  block(b,f,W-.518,-front+1.957,.65,.66,.242,1.814)
 }

 function dorm(b){
  const f=new Frame({x:b.x,z:b.z,w:b.width,d:b.depth,a:b.entrySide<0?PI:0})
  const r=seedOf(b.id),L=f.w/2,B=f.d/2,F=B-1.547
  const n=round(f.w/4.195),pitch=f.w/n,half=4.108
  const H1=3.861,level=3.333,roof=H1+level*4
  // The repeated recesses are cut back from the measured envelope.
  // The grey screen is a physical grill in front of the shared windows.
  b.collision=[]
  for(let s of pair)wall(b,f,offWhite,s*(L+half)*.5,0,L-half,2*F,roof)
  wall(b,f,offWhite,0,0,half*2,F*2,roof,3.461)
  const deck=kit.floorPlans?.buildings.find(q=>q.id===b.id)?.levels?.[1]
  const trim=deck?.links?.some(e=>e.bay?.family==='hedong')?.108:0
  corridor(b,f,F,half,trim)
  for(let s of pair){
   const main=f.sub(0,F*s,f.w,1.55,s>0?0:PI)
   const face=f.sub(0,B*s,f.w,.13,s>0?0:PI)
   const doors=main.balconyDoors(b,'hedong')
   for(let side of pair){
    const span=L-half,x=side*(half+span*.5)
    main.box(lead,x,.354,.064,span,.703,.261)
    main.box(ink,x,3.323,.119,span,.652,.269)
    main.box(lead,x,trim?deck.y-.188:3.754,.719,span,.366,1.649)
    const unit=round(span/3.991)
    for(let k=0;k<unit;k++){
     const u=side*(half+(k+.5)*span/unit),w=span/unit
     glass(main,u,1.816,.166,w-.47,2.216,r(k,side*38)<.4?'lit':'blueglass')
     main.box(rim,u,2.449,.277,w-.337,.067,.084)
     main.box(ink,u,1.816,.246,.062,2.208,.085)
     for(let a of pair)main.box(edge,u+a*(w*.5-.228),1.814,.231,.087,2.34,.132)
     if(k<2){
      for(let j=-2;j<=2;j++)face.box(ink,u+j*.153,1.858,-.133,.092,3.184,.193)
     }
    }
    const end=span*.472
    screen(face,side*(L-end*.5),-.147,end,trim)
    block(b,face,side*(L-end*.5),-.757,end,1.497,.0,trim?deck.y-.023:3.857)
    face.box(lead,side*(L-end),1.833,-.194,.395,3.672,.429)
    block(b,face,side*(L-end),-.195,.396,.418,.0,3.713-trim)
    face.box(ink,side*half,1.831,-.18,.278,3.662,.289)
    block(b,face,side*half,-.18,.273,.291,.0,3.742-trim)
    for(let j=0;j<2;j++){
     const u=side*(half+span*(j+.5)/unit)
     block(b,face,u,-.132,.734,.209,.0,3.576)
    }
    slab(main,x,.285,span,2.572,.142,limestone)
   }
   face.box(lead,0,3.568-trim,-.063,f.w+.24,.393,.279)
   face.box(ink,0,trim?deck.y-.087:3.81,-.078,f.w+.246,.167,.333)
   for(let j=0;j<n;j++){
    const u=(j+.5)*pitch-L,q=main.sub(u,0)
    for(let k=0;k<4;k++){
     const y=H1+level*k
     const v=r(j,k+7*s),blind=r(j,k+17*s)
     const gate=doors?.[k+1]?.[j],tint=v>.403?'blueglass':'lit'
     // Retain each projecting louvre and split the original full-height
     // glazing around the measured portal. No painted door over a live leaf.
     if(gate){
      main.sidelights(gate,u,pitch-.498,(cx,width)=>{
       glass(main,cx,gate.y+1.343,.084,width,1.801,tint)
       main.box(rim,cx,gate.y+2.103,.143,width,.052,.074)
       main.box(steel,cx,gate.y+.414,.122,width+.072,.064,.216)
       if(width>1.36)main.box(rim,cx,gate.y+1.343,.132,.054,1.804,.079)
      })
     }else{
      glass(q,0,y+1.494,.084,pitch-.498,2.576,tint)
      q.box(rim,pitch*.316,y+1.429,.161,.054,2.448,.079)
     }
     bay(q,y,pitch,blind,j+k+2,(j+1)%4<2,gate)
     q.box(0x272d30,.044,y+2.892,.122,pitch-.191,.264,.272)
    }
   }
   main.box(offWhite,L-.079,10.553,.738,.19,13.484,1.52)
   face.box(0xc8c7c2,0,roof-.15,-.059,f.w+.221,.427,.218)
   face.box(0xc7c7be,0,roof+.271,-.077,f.w+.226,.677,.184)
   face.box(0x535b5a,0,roof+.633,-.056,f.w+.32,.103,.279)
   const t=f.sub(s*L,0,f.d,0,s*H)
   t.box(offWhite,0,(roof+H1)/2,0,f.d-.187,roof-H1,.197)
   t.box(lead,0,1.901,.081,f.d-.071,3.729,.233)
   t.box(ink,0,3.717,.224,f.d+.083,.309,.498)
   t.box(0xa4a6a0,0,roof+.272,-.071,f.d+.031,.719,.165)
   t.box(0x5e6361,0,roof+.637,-.046,f.d+.316,.092,.268)
   screen(t,0,.306,f.d-.043)
   block(b,t,0,.048,f.d,.715,.0,3.91)
   for(let j=0;j<4;j++){
    glass(t,-.918,5.424+j*level,.183,.638,2.187,'darkglass')
    t.box(steel,-.915,5.507+j*level,.231,.676,.075,.117)
   }
   t.box(0xe5e4de,1.841,10.312,.126,.177,13.075,.089)
   t.box(0x858a84,1.947,10.312,.124,.038,13.075,.064)
   t.box(0x303332,-2.401,1.802,.518,.319,.526,.084)
   t.box(0xc1c8be,-2.401,1.902,.565,.231,.179,.029)
   t.box(0x689682,-2.401,1.631,.565,.217,.034,.024)
  }
  f.box(0x8c8d87,0,roof-.029,0,f.w,.156,f.d)
  for(let j=1;j<8;j++)f.box(0xa3a7a2,(j/8-.5)*f.w,roof+.065,0,.039,.051,f.d-.147)
  for(let j=-2;j<=2;j++)f.box(0xa3a7a2,0,roof+.064,j*3.084,f.w-.212,.039,.041)
  f.box(0x797f7c,0,roof+.094,-.052,f.w-.741,.093,.587)
  for(let k of pair)f.box(0x505856,0,roof+.188,-.054+k*.253,f.w-.774,.11,.052)
  for(let s of pair){
   const x=L*.628*s
   f.box(0xdeddd6,x,roof+.864,.759,4.509,1.733,3.344)
   f.box(lead,x,roof+1.814,.759,4.882,.181,3.695)
   for(let j=0;j<2;j++)duct(f,x+s*(4.156+.015*j),roof+.116,-3.771+2.077*j,2.327)
   for(let j=-1;j<=1;j++)f.cyl(0xc8c9c2,x+j*.742,roof+.416,-1.518,.078,.084,.931)
  }
 }
 // The two blocks behind the east gate have a grey plinth and a common
 // horizontal sill. At the northeast corner the mass steps back to a light
 // gallery with paired railings. The rear elevations remain estimates.
 function teaching(b){
  const north=b.id==='HD-OLD3',flank=b.id==='HD-OLD5',warm=north||flank
  const f=new Frame({x:b.x,z:b.z,a:-b.angle*PI/180+(flank?PI:0),w:b.width,d:b.depth})
  const W=f.w,D=f.d,L=W*.5,B=D*.5,h=(b.height||15.98)-.572
  const level=h/b.floors,split=north?17.759:0,r=seedOf(b.id)
  const paint=warm?skin:offWhite,taupe=warm?0x7c705f:0x898b83
  const pale=warm?0xdbd8c9:0xd1cfc4,shade=0x555957
  const axis=north?L-split+.238:flank?-W*.167:b.id==='HD-OLD6'?W*.126:0
  const span=north?5.822:flank?5.46:5.86
  b.collision=[]
  function course(p,u,width,front,inside,mat){
   const center=(front+inside)/2,depth=front-inside
   wall(b,p,mat,u,center,width,depth,h,level-.213)
   wall(b,p,taupe,u,center,width,depth,level-.214)
   p.box(shade,u,.221,center,width+.069,.446,depth+.071)
   p.box(0xa4a299,u,h-.023,center,width+.064,.162,depth+.093)
  }
  const alley=1.276
  course(f,-split*.5,W-split,B,-B,paint)
  if(split)course(f,L-split*.5,split,B-alley,-B,offWhite)
  function sash(p,x,y,w,height,m,i,first,trim=chalk){
   p.box(shade,x,y,.044,w+.148,height+.156,.097)
   glass(p,x,y,.139,w-.075,height-.09,m)
   p.box(trim,x,y+height/2,.182,w+.121,.097,.157)
   p.box(trim,x,y-height/2,.205,w+.195,.13,.249)
   for(let s of pair)p.box(trim,x+s*w/2,y,.178,.096,height,.148)
   p.box(trim,x,y+height*.218,.192,w,.064,.097)
   const count=w>2.165?4:2
   for(let j=1;j<count;j++)p.box(trim,x+w*(j/count-.5),y,.183,.054,height-.083,.087)
   detail(true)
   p.box(0x635f57,x,y-height*.5-.106,.12,w+.125,.067,.13)
   if(first&&i%5<2){
    const n=round(w/.136)
    for(let k=0;k<n;k++)p.box(steel,x+w*((k+.5)/n-.5),y,.334,.014,height,.017)
    for(let s of pair)p.box(steel,x,y+s*.247*height,.339,w,.024,.023)
   }
   detail(false)
  }
  function stripe(p,A,C,kind,main=false,airy=false){
   const w=C-A
   if(w<1.622)return
   const x=(A+C)*.5,n=round(w/(airy?4.206:kind===1?3.649:4.181)),pitch=w/n
   for(let i=0;i<n;i++){
    const u=A+(i+.5)*pitch,open=airy?pitch*.814:kind===1?pitch*.704:pitch*.626
    const seam=kind===1&&i%3===0||i%5===1
    if(!airy&&seam){
     p.box(pale,u-pitch*.491,(h+level)*.5,.124,.168,h-level,.276)
     p.box(0xaea899,u-pitch*.491,level*.497,.075,.157,level-.069,.187)
    }
    const hasDrain=i===n-1||i%6===2
    if(hasDrain&&!airy){
     const X=u+pitch*.464
     p.cyl(0xc6c6ba,X,h*.5+.125,.236,.067,.068,h-.173,9)
     detail(true)
     for(let k=0;k<b.floors;k++){
      p.cyl(0x82877e,X,.563+level*k,.236,.075,.076,.091,10)
      p.box(0x9c9c92,X,.563+level*k,.114,.062,.053,.246)
     }
     p.beam(0xadaeaa,[X,.215,.23],[X,.126,.414],.13,.128)
     detail(false)
    }
    for(let k=0;k<b.floors;k++){
     const Y=k*level,t=r(5*k+i,round(A*9)+31)
     if(k===0&&main&&abs(u-axis)<span*.5+pitch*.41)continue
     const tall=airy?2.319:k===0?1.874:2.084
     const tint=t>.732?'lit':t>.594?'blueglass':t>.143?'glass':'darkglass'
     sash(p,u,Y+level*(airy?.527:.534),k===0?open*.924:open,tall,tint,i,k===0&&!airy,airy?steel:pale)
     if(airy)continue
     if(k>0&&(t>.56||i%5===1)&&!(i===n-1&&k===b.floors-1)){
      const ax=u+pitch*(seam?.276:-.303)
      acUnit(p,ax,Y+.478,.289,.895)
      detail(true)
      p.beam(0xc2b9a5,[ax-.29,Y+.388,.137],[u-pitch*.446,Y+.738,.093],.062,.068)
      detail(false)
     }
    }
   }
   p.box(0xbbbbb0,x,level-.154,.114,w+.014,.242,.344)
   p.box(0x8b8e88,x,level-.293,.204,w+.037,.059,.111)
   if(airy){
    // The open bands and handrails are in front of the recessed windows.
    for(let j=1;j<b.floors;j++){
     const y=level*j
     p.box(offWhite,x,y-.113,alley*.538,w+.211,.351,alley+.477)
     p.box(offWhite,x,y+.329,alley-.061,w+.13,.64,.172)
     p.box(steel,x,y+.996,alley-.044,w+.107,.052,.086)
     p.box(steel,x,y+.743,alley-.044,w,.029,.037)
     for(let k=0;k<=n*4;k++)p.box(steel,A+k*w/(n*4),y+.81,alley-.043,.043,.399,.046)
    }
    for(let i=0;i<=n;i++)p.box(offWhite,A+i*pitch+.155*(1-2*i/n),(level+h)*.5,alley-.101,.401,h-level,.41)
   }
   const e=airy?alley:0
   p.box(offWhite,x,h-.171,e*.5+.199,w+.059,.279,e+.613)
   p.box(warm?0x837967:0x615951,x,h-.024,e+.444,w+.144,.083,.168)
   p.box(pale,x,h+.208,e+.009,w+.041,.456,.194)
   p.box(0xa29e90,x,h+.459,e+.042,w+.129,.083,.273)
  }
  const face=f.sub(0,B,W,0)
  stripe(face,-L,L-split,warm?1:0,true)
  if(north)stripe(f.sub(0,B-alley),L-split,L,0,true,true)
  stripe(f.sub(0,-B,0,0,PI),-L,L,0)
  for(let s of pair){
   const q=f.sub(s*L,0,D,0,s*H)
   const len=D-(s>0?split?alley:0:0),u=s>0?(D-len)*.5:0
   q.box(pale,u,level-.154,.115,len,.238,.354)
   q.box(0x8c8c81,u,.501,.052,len,.138,.086)
   q.box(pale,u,h-.157,.171,len+.184,.272,.477)
   q.box(pale,u,h+.229,.046,len+.311,.47,.193)
   q.box(0xa29e90,u,h+.491,.011,len+.396,.082,.317)
   for(let k=0;k<b.floors;k++){
    const y=level*k
    const S=u+(s>0?.136:-.125)*len
    const hall=warm&&s>0&&k>=1
    sash(q,S,y+1.869,hall?1.278:2.46,hall?2.804:1.835,r(k,5+s)<.371?'lit':'glass',2,k===0,pale)
    if(k>0)louver(q,u+len*(s>0?-.296:.292),y+2.033,.122,.941,.754,7,0x9c9e94)
    if(!hall&&k>0)acUnit(q,S-1.62,y+.657,.241,.93)
   }
   q.cyl(0xbcbbae,u-len*.435,h*.503,.137,.059,.061,h-.051,9)
   for(let j=1;j<4;j++)q.box(0xdedbcd,u+len*.394,h*(j+.374)/5,.081,.169,level-.3,.186)
  }
  const e=face.sub(axis,north?-.067:0,span+1.938,0)
  entry(e,b,span,3.577,1.863,true)
  if(north){
   e.box(0x625e57,1.487,3.479,-.551,9.225,.294,1.439)
   for(let i=0;i<2;i++)e.box(0x7d7971,4.497+1.013*i,1.784,-.69,.186,3.572,1.175)
   block(b,e,4.998,-.606,1.219,1.252,.012,3.686)
  }
  for(let sign of pair){
   const v=sign*.318*D,x=sign*.256*W
   f.box(0xc2bfb3,x,h+.973,.123,5.713,1.896,3.891)
   f.box(lead,x,h+1.975,.13,6.076,.206,4.212)
   for(let j=0;j<2;j++)duct(f,x-sign*(4.731+2.453*j),h+.126,v*.685,1.798)
   f.box(0x8a8781,0,h+.122,v,W-.235,.093,.176)
   for(let i=0;i<7;i++)f.box(0xb4b2a7,(i-3)*W/7,h+.093,v*.63,.043,.054,D*.452)
  }
 }
 return {dorm,teaching}
}
