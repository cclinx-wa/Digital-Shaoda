// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 7cdeb994d45c349e
// 南山 / 西区和文澜书院。详见 spatial/west_notes.md。
// All frames are attached to the actual footprint edges. The same mesh builder
// feeds Three and the Blender scene, including cills, eaves and elevated links.
import {education,westTowers,academicLink,languages,arcTerraces} from './pedagogy.js'
import {plantWalls,plantLid,roofCut} from './roofPlants.js'
const {sin,cos,PI,hypot,atan2,abs,round,min,max}=Math
const toRad=PI/180
const steel=0x59605e,ink=0x30383c,flashing=0x777e7e,limestone=0xdad8cc
const oxide=0x877059,cloud=0xe6e4de,soffit=0xd2cbb8,reveal=0x565856
const both=[-1,1]

export function westCampus(map,kit,tools){
 const {Frame,global,edges,dim,finish,seedOf,shell,entry,window,rail,duct,detail,
        stone,concrete,roof,residentialFinish}=tools
 const lookup=id=>map.buildings.find(b=>b.id===id)
 const block=(x,z,w,d,a=0)=>new Frame({x,z,w,d,a})
 const cream=residentialFinish(0xe5e2da)
 const sideWall=residentialFinish(0xd1ccbd)
 const slabTop=0x6c7071

 // Keep the cross street free below the suspended slab. Finish the walkway
 // flush with the adjacent classrooms. The frame, windows and handrail
 // carry their own collision, with a multi-level walking surface between.
 function span(b,A,B,d=3.18,level=4.026,covered=true){
  const [x,z]=A,[X,Z]=B,dx=X-x,dz=Z-z,w=hypot(dx,dz)+.32
  const f=block((X+x)*.5,(Z+z)*.5,w,d,atan2(-dz,dx))
  const h=level-.24
  const sill=h+.23,top=h+(covered?3.67:3.22),n=max(3,round(w/2.93))
  f.ground(0,0,w,d-.138,level,true)
  f.box(concrete,0,h-.036,0,w,.408,d)
  f.box(stone,0,level-.036,0,w,.072,d-.037)
  f.box(0x89857a,0,h-.247,0,w,.094,d-.42)
  f.box(ink,0,top,0,w,.22,d+.42)
  f.box(soffit,0,top-.124,0,w,.12,d+.18)
  for(const s of both){
   const v=s*(d*.5-.09)
   // Project the two return posts onto the curved gallery's rail.
   const cut=b.id==='NS-W10'&&arcTerraces(kit)?1.605+v*.10165:0
   f.box(cream,cut/2,h-.104,v,w-cut,.553,.294)
   f.box(flashing,cut/2,h+.205,v,w-cut,.105,.327)
   if(covered){
    f.box(limestone,0,sill+.361,v,w,.745,.224)
    for(let i=0;i<n;i++){
     const u=w*((i+.5)/n-.5)
     f.box(i%4===2?'lit':'glass',u,h+2.18,v,w/n-.082,2.34,.093)
     detail(true)
     f.box(steel,u,h+2.2,v,w/n*.025,2.38,.18)
     detail(false)
    }
    f.box(steel,0,top-.728,v,w,.064,.224)
   }else rail(f,steel,cut/2,sill,v,w-cut,1.08,1.16)
   for(let i=0;i<=n;i++)f.box(i%2?steel:limestone,cut/2+(i/n-.5)*(w-cut)+(cut&&i===0?.215:0),(h+top)/2,v,
       i%2?.101:.258,top-h,.303)
   f.box(limestone,0,top-.064,v,w,.234,.486)
  }
  const strips=max(1,round(w/6))
  for(let k=0;k<strips;k++){
   const u=w*((k+.5)/strips-.5)
   f.box(ink,u,h-.29,0,1.38,.12,.32)
   f.box('lit',u,h-.365,0,1.19,.048,.22)
   f.box(steel,u,top-.198,0,1.476,.069,.229)
   f.box('lit',u,top-.237,0,1.388,.028,.165)
   if(k)f.box(0x827f76,u-.5*w/strips,level+.001,0,.023,.003,d-.335)
   const [px,pz]=f.p(u,0)
   kit.lamps?.push(px,h-.44,pz)
  }
 }
 function links(b){
  const id=b.id
  if(id==='NS-W1'&&lookup('NS-W2')){
   for(const x of [-203.7,-168.5])span(b,[x,387.2],[x,411.85],3.35,4.026,false)
  }
  if(id==='NS-W10'&&lookup('NS-W1')){
   span(b,[-211.7,346.916],[-211.7,369.4],3.48,4.026,false)
   // The other span is part of the two-storey language centre.
  }
  if(id==='NS-W3'&&lookup('NS-W4'))academicLink(b,kit,tools)
  if(id==='NS-W4'&&lookup('NS-W5'))span(b,[-293.5,483.5],[-293.5,509.5],3.57)
  if(id==='NS-W6'&&lookup('NS-W3'))span(b,[-330.6,403.781],[-330.6,412.2],3.37)
  if(id==='NS-LABS-N'&&lookup('NS-LABS-M'))span(b,[-441.2,420.15],[-441.2,444.55],3.75,4.276)
  if(id==='NS-LABS-M'&&lookup('NS-LABS-S'))span(b,[-441.2,471.15],[-441.2,494.35],3.75,4.276)
  if(id==='NS-WEN-1'||id==='NS-WEN-3'){
   const other=lookup(id==='NS-WEN-1'?'NS-WEN-2':'NS-WEN-4')
   if(other){
    const f=dim(b),g=dim(other),u=(id==='NS-WEN-1'?1:-1)*.332*f.w
    span(b,f.p(u,f.d/2),g.p(u,-g.d/2),3.74,3.386,false)
   }
  }
 }

 // Painted reveals, a bronze drip edge and rain leaders cast independent
 // shadows. Only the joint hardware and secondary blades use the near LOD.
 function leader(e,u,H,v=.38){
  e.box(0x8e908a,u,H*.501,v,.127,H-.22,.147)
  detail(true)
  for(let y=1.435;y<H-.6;y+=3.94)e.box(0x515a57,u,y,v,.177,.098,.204)
  e.box(0x535858,u,.25,v+.076,.183,.301,.278)
  detail(false)
 }
 function ridge(e,h,wide=false){
  const L=e.w
  e.box(0x75746c,0,.318,.074,L,.691,.208)
  e.box(0xa09b8e,0,.69,.093,L,.094,.247)
  e.box(limestone,0,h+.337,0,L+.062,.722,.344)
  e.box(ink,0,h+.75,0,L+.093,.112,.452)
  e.box(wide?ink:flashing,0,h-.28,.162,L+.072,wide?.617:.237,wide?.643:.443)
 }
 function punched(e,n,unit,seed,main,width=6.32,solid=false,tower=false,number=0){
  const L=e.w,H=n*unit+.39
  if(L<2.96)return
  const count=max(1,round((L-1.4)/(tower?3.51:4.04))),p=(L-1.49)/count
  if(L>6.7){
   leader(e,-L*.5+.325,H)
   if(L>20.5)leader(e,L*.5-.325,H)
  }
  if(solid){
   if(L<6.5)return
   // A narrow shadow gap down the staircase wall, between two solid ends.
   const off=-L*.14,l=min(3.78,L*.22)
   e.box(0x5e625e,off,H*.5,.084,l+.45,H-1.66,.178)
   for(let j=0;j<n;j++){
    window(e,off,unit*(j+.562),l,unit*.623,j===1?'lit':'glass',ink,.206,2)
    e.box(0xbeb9ac,off,unit*(j+.23),.248,l+.403,.122,.32)
   }
   for(const s of both)e.box(cloud,off+s*(l/2+.224),H/2,.182,.263,H-1.36,.529)
   return
  }
  for(let i=0;i<count;i++){
   const x=p*(i-(count-1)*.5)
   const stair=count>=11&&(i===2||i===count-3)
   if(stair){
    e.box(steel,x,H*.499,.185,p-.172,H-1.065,.387)
    for(const s of both)e.box(cream,x+s*(p*.5-.08),H*.499,.273,.236,H-.88,.621)
   }
   for(let j=0;j<n;j++){
    const floor=unit*j,y=floor+unit*(stair?.52:.548)
    if(!j&&main&&(abs(x)<width*.5+p*.37||number===9&&x>0&&x<8.8))continue
    const amber=seed(i+Math.floor(e.x),j+Math.floor(e.z)),ww=stair?p-.5:p*(tower?.79:.728)
    const winH=unit*(stair?.793:j?.562:.594)
    const base=stair?.422:.138
    e.box(reveal,x,y,base-.055,ww+.211,winH+.231,.156)
    window(e,x,y,ww,winH,amber<.165?'lit':'glass',ink,base+.061,ww>2.76?3:2,false)
    e.box(0xb8b5aa,x,y-.5*winH-.072,base+.096,ww+.331,.149,.443)
    if(j&&!stair){
     e.box(limestone,x,y+.5*winH+.062,base+.151,ww+.294,.151,.541)
     detail(true)
     e.box(steel,x,y+.5*winH-.036,base+.307,ww+.237,.046,.136)
     if(amber>.55)e.box(0x94968c,x+ww*.46,y-.054,base+.151,.135,winH-.103,.096)
     detail(false)
    }
   }
  }
  if(L>12.75){
   e.box(0xc1bcb2,0,unit+.025,.125,L,.217,.32)
   e.box(steel,0,unit-.116,.16,L,.043,.386)
   for(let k=2;k<n;k++)e.box(0xcac6bc,0,unit*k,.088,L,.085,.176)
  }
 }
 function rooftop(f,H,seed,wide=false,cut=null){
  const {w,d}=f
  if(w<11.5||d<7)return
  const x=w*(seed(78,2)>.5?-.257:.257)
  if(cut){
   const X=f.local(...cut.room.door)[0]
   plantWalls(f,sideWall,x,0,5.68,4.66,cut.deck.y,H+2.252,X>x?'+x':'-x',1.50,2.13)
   plantLid(f,ink,x,H+2.348,0,6.02,.192,4.96,5.38,4.36)
  }else{
   f.box(sideWall,x,H+1.12,0,5.68,2.32,4.66)
   f.box(ink,x,H+2.348,0,6.02,.192,4.96)
  }
  for(const s of both){
   f.box(steel,x,H+.935,s*2.36,2.27,1.843,.147)
   detail(true)
   for(let i=0;i<10;i++)f.box(0x8d8e86,x,H+.225+i*.157,s*2.44,2.163,.087,.127)
   detail(false)
  }
  const y=H+.136,count=wide?7:3
  for(let i=0;i<count;i++)duct(f,-x*.871+(i-(count-1)/2)*2.62,y,.51)
  if(cut){
   // No. 7 crosses the shallow cable trough after the return flight.
   const lane=cut.room.v[0]<0?[[x+3.115,-d*.5,x+5.01,0]]:[]
   cut.box(f,0x818684,0,H+.034,-d*.295,w*.79,.122,.386,lane)
  }
  else f.box(0x818684,0,H+.034,-d*.295,w*.79,.122,.386)
 }
 // Recessed doorway treatments. Letters stay on the glass or on the
 // fixed frame so that they're readable from the walk and don't float.
 function revealEntrance(b,e){
  const n=b.number
  const w=n===7?7.81:n===9?7.53:n===8?5.84:n===12?7.44:6.73
  const depth=n===7?3.64:n===9?3.23:n===8?2.008:n===13?3.144:2.467
  const top=n===7?3.813:n===9?3.743:3.492
  const set=n===9||n===13,stonework=n===7||n===12
  entry(e,b,w,top,depth,set)
  const rim=w/2+.884,tint=set?0x735843:n===8?0x416057:0x626663
  for(const s of both){
   const u=s*rim
   if(stonework){
    e.box(stone,u,1.994,.371,.984,4.022,.763)
    e.box(0x827f75,u,.432,.454,1.015,.857,.935)
    for(let i=1;i<6;i++)e.box(0x9c9c92,u,.914+i*.511,.765,.982,.021,.021)
   }else if(set){
    for(let i=0;i<6;i++){
     const r=s*(rim-.528+.183*i)
     e.box(tint,r,1.943,.68,.106,3.959,.442)
    }
    e.box(ink,u,1.534,.463,1.15,3.043,.238)
   }else{
    e.box(tint,u,1.87,.527,.644,3.772,.437)
    e.box(0xa69d7e,u,.554,.742,.61,.055,.071)
   }
   if(n===7){
    // A broader visitor threshold and two slender fascias below the apse.
    e.box(0xae9a76,u,3.883,depth*.5,.161,.187,depth)
    e.box(0x3d4646,u+1.76*s,2.04,.242,1.2,1.95,.173)
    e.box(0xd1c7b5,u+1.76*s,2.04,.33,1.116,1.85,.042)
    e.box(0x80554b,u+1.76*s,2.689,.358,.918,.292,.026)
    for(let i=0;i<8;i++)e.box(0x827f75,u+1.76*s-.05,2.39-i*.122,.36,i===4?.589:.813,.04,.022)
   }
   if(n===13||n===11){
    e.box(0xb6aa87,u,2.26,.989,.123,.766,.122)
    e.box('lit',u,2.26,1.058,.082,.682,.056)
   }
  }
  if(n===13){
   // 南山分馆在一、二层。铭牌样式为推定。
   const x=w*.5+2.214
   e.box(0x3a413f,x,1.898,.244,2.317,.903,.164)
   e.box(0xede5ce,x,1.898,.339,2.232,.828,.039)
   e.sign('图书馆  南山分馆',x,2.06,.364,2.124,.335,'#273b3d',null)
   e.box(0xab7a48,x,1.852,.366,2.026,.023,.022)
   e.sign('1F  书库     2F  阅览室',x,1.696,.367,1.979,.182,'#77482e',null)
  }
  if(n===9){
   e.box(0x9b8d78,0,top+.172,depth*.451,w+2.784,.209,depth*.962)
   // Department name from the current college address. Mounting inferred.
   e.box(0x947853,6.24,3.296,.112,2.472,.676,.246)
   e.box(0xd0b890,6.24,3.296,.247,2.385,.571,.051)
   e.sign('外国语学院',6.24,3.334,.279,2.02,.401,'#36271c',null)
   e.box(0x7e6245,6.24,3.111,.284,2.111,.022,.021)
  }else if(n===8||n===12){
   const side=n===8?1:-1
   const off=side*(w*.5+3.631)
   e.box(0x354541,off,1.878,.539,4.084,1.381,.19)
   e.box(0xe4e2d7,off,1.87,.661,3.92,1.22,.081)
   e.box(tint,off,2.62,.469,4.427,.129,1.003)
   for(let i=-2;i<=2;i++){
    const x=off+i*.757
    e.box(i%3?0xf1eee2:0xb8c9ce,x,1.891,.714,.659,.932,.026)
    e.box(i%2?0x784937:0x3b6170,x,2.203,.734,.496,.097,.016)
    detail(true)
    for(let k=0;k<6;k++)e.box(0x87857b,x,2.061-k*.094,.738,k%3?.487:.341,.022,.016)
    detail(false)
   }
   for(const s of both){
    e.cyl(steel,off+s*1.762,.621,.422,.082,.082,1.334,9)
    e.obstacle(off+s*1.762,.42,.104,2.617)
   }
  }
  const half=w/2+.356
  if(set||stonework){
   e.box(0x3e4746,0,top+.089,depth+.036,w+2.98,.184,.144)
   e.box(0x928367,0,top-.117,depth+.061,w+2.88,.044,.136)
   for(const s of both){
    const u=s*(half+1.316)
    e.box(tint,u,top+.086,depth*.514,.116,.187,depth*1.012)
    e.beam(0x606563,[u,top+.92,.153],[u,top+.149,depth-.365],.034,.034)
   }
  }
  if(!stonework&&n!==9){
   for(let i=0;i<3;i++)e.box(0x3d484a,0,top-.25-i*.082,depth-.171,w-.86,.026,.113)
  }
  if(n===7)b.porch.hall=3
  // The building number is also readable by cyclists coming from the end
  // of a row. Draw the small plate within the reveal of the end stair.
  const end=edges(b.poly).filter(v=>v.s>.97&&v.w>13).sort((a,c)=>c.x-a.x)[0]
  if(end&&n!==12&&n!==13){
   // The east stair of No. 9 has a transom behind the usual sign
   // position. Mount the number on the masonry pier beside it.
   const u=end.w*.5-(n===9?1.265:2.39)
   end.box(0x384b4b,u,3.665,.452,1.852,2.057,.134)
   end.box(0xc7b48f,u,4.629,.529,1.842,.082,.057)
   end.sign(String(n),u,3.683,.539,1.567,1.492,'#fff9eb',null)
  }
 }
 function endBars(b){
  const unit=b.floors===1?3.65:3.91,H=b.floors*unit+.39
  const seed=seedOf(b.id),stepped=b.profile==='stepped',store=b.profile==='store'
  const apse=b.profile==='apse'
  const facade=stepped?cream:apse?residentialFinish(0xd7d1c3):b.number===8?residentialFinish(0xdfdfd8):sideWall
  const changed=stepped&&[12,13].includes(b.number)
  let body=b
  if(changed){
   const [x,z,X,Z]=b.parts[0].limits
   const p=block((x+X)/2,(z+Z)/2,X-x,Z-z)
   body={poly:p.rect(0,0,X-x,Z-z)}
   if(b.number===12){
    const [a,c,A,C]=b.parts[2].limits
    const q=block((a+A)/2,(c+C)/2,A-a,C-c)
    for(const e of shell({poly:q.rect(0,0,A-a,C-c)},facade,H,-.13,0x515555))if(e.s<.6)punched(e,b.floors,unit,seed,false,4.6)
   }
   westTowers(b,kit,tools)
  }
  const cut=roofCut(kit,b),topFinish=apse?slabTop:0x53595b
  const faces=shell(body,facade,H,-.12,cut?null:topFinish)
  if(cut)cut.polygon(global,topFinish,body.poly,H)
  let want=b.front?.[1]??0
  const front=store?null:[...faces].sort((l,r)=>{
   const suit=e=>e.w*(1+e.s*(b.front?.[0]??0)+e.c*want)
   return suit(r)-suit(l)
  })[0]
  const X=apse?b.projection[0]:0
  for(const e of faces){
   ridge(e,H)
   const L=e.w
   if(changed&&e.s>.977){
    // Stair light facing the gap to the stepped end bar. The remaining
    // part of the wall meets the perpendicular wing.
    const width=b.number===12?10.2:7.85
    const t=e.sub((b.number===12?1:-1)*(L-width)*.5,0,width,0)
    const u=b.number===12?-.431:.538
    t.box(0x6f8083,u,H*.508,.114,3.647,H-1.113,.217)
    for(let k=0;k<5;k++){
     const y=2.207+3.876*k
     window(t,u,y,3.428,3.042,k===2?'lit':'darkglass',steel,.267,3,false)
     t.box(0x737d7e,u,y-1.542,.36,3.471,.083,.228)
     t.box(0xbdbfbc,u,y-1.684,.258,3.56,.263,.554)
    }
    for(let s of both)t.box(cream,u+1.879*s,H/2,.304,.271,H,.837)
    t.box(cream,u,H-.087,.518,4.057,.446,1.247)
    const x=(b.number===12?1:-1)*(width/2-.352)
    leader(t,x,H)
    continue
   }
   if(apse&&e.z<b.projection[1]-.1){
    // Projecting north bay has its own bronze frame and narrow vertical fins.
    for(let k=0;k<b.floors;k++){
     const y=(k+.519)*unit,floor=k*unit
     const tall=k>0
     if(tall)e.box(0x9e9280,0,y,.109,L+.037,unit,.239)
     window(e,0,y,L-.305,tall?2.81:2.23,seed(k,round(e.x))<.24?'lit':'glass',ink,tall?.313:.185,2,false)
     e.box(limestone,0,floor+unit-.012,.362,L+.119,.21,.37)
     e.box(tall?oxide:ink,L/2-.044,y,.277,.259,unit,.636)
    }
    e.box(ink,0,H+.836,.067,L+.199,.211,.72)
    continue
   }
   if(apse&&abs(e.c)>.96&&e.z<476&&e.x<X){
    punched(e,b.floors,unit,seed,false,5,true);continue
   }
   punched(e,b.floors,unit,seed,e===front,6.92,
       e!==front&&(stepped?L<24.2:L<18.1),stepped&&L>31.4,b.number)
   if(!stepped&&b.number===8&&L>29.1){
    for(let i=1;i<5;i++)e.box(0x7e8884,0,i*unit-.324,.233,L+.12,.157,.683)
   }
   if(stepped&&L>28){
    for(const s of both){
     const u=s*(L*.5-.68)
     e.box(0xc3c0b5,u,H/2,.194,.458,H,.511)
     e.box(0x98988f,u,H-.71,.194,.548,.137,.577)
    }
   }
  }
  if(front&&b.name)revealEntrance(b,front)
  if(store){
   const f=dim(b)
   f.box(0x484e51,0,H+.842,0,f.w+.395,.237,f.d+.447)
  }else if(apse){
   const x=-205.75,w=87.1
   // Two opposed clerestories along the length of the teaching block.
   for(const s of both){
    const v=485.1+s*4.42
    global.box(0x3a3d3c,x,H+.641,v,w-.86,1.25,7.51)
    global.box(0xa0aaa6,x,H+1.016,v+s*3.76,w-.9,.68,.081)
    global.box(0x666966,x,H+1.319,v,w-.48,.224,7.96)
    global.box(ink,x,H+1.467,v,w-.41,.094,7.95)
    global.box(0xb8b3a6,x,H+.131,v-s*4.25,w-.526,.241,.779)
    for(let u=-39;u<=39;u+=3)global.box(0x444b4c,x+u,H+1.026,v+s*3.902,.103,.879,.221)
   }
   global.cyl(0x77776f,X,H+.179,473.08,10.6,10.6,.37,30)
   global.cyl(ink,X,H+.36,473.08,9.92,9.92,.096,30)
   global.cyl(0x666e72,X,H+.438,473.08,8.80,8.80,.078,30)
  }else if(stepped){
   for(let i=0;i<b.parts.length;i++){
    if(changed&&i===1)continue
    const [x,z,X,Z]=b.parts[i].limits
    const f=block((X+x)/2,(Z+z)/2,X-x,Z-z)
    if(i===0){
     rooftop(f,H,seed,false,cut)
     const cap=(...a)=>cut?cut.box(f,...a):f.box(...a)
     for(let s of both){
      cap(0x87887f,s*(f.w*.5-5.33),H+.41,.18,.483,.764,f.d-1.15)
      cap(0x3b4548,s*(f.w*.5-5.33),H+.835,.18,.539,.114,f.d-1.15)
     }
    }else{
     f.box(0x6a6f6d,0,H+.35,0,f.w-1.073,.716,f.d-1.05)
     f.box(0x4b5150,0,H+.729,0,f.w-.82,.117,f.d-.88)
    }
   }
  }else if(b.profile==='eastBar'){
   const f=dim(b)
   rooftop(f,H,seed,false,cut)
   // The eastern low cover meets the new service return on either side.
   const cover=(...a)=>cut?cut.box(f,...a,[[15.93,-3.022,22.017,5.467]]):f.box(...a)
   for(const s of both){
    cover(0xa7a397,f.w*.35*s,H+.51,0,5.76,1.06,f.d-.114)
    cover(0x464e53,f.w*.35*s,H+1.075,0,5.838,.149,f.d-.031)
   }
  }
 }

 function arcBuilding(b){
  const [x,z,r,t,start,end]=b.sector,H=b.floors*3.91+.39
  const step=(end-start)*toRad/20,seed=seedOf(b.id)
  const radial=(theta,radius,w,d,out=false)=>{
   const a=theta*toRad
   return block(x+sin(a)*radius,z-cos(a)*radius,w,d,(out?PI:0)-a)
  }
  const terraces=arcTerraces(kit)
  // For each chord, clip the edge protection against the actual side
  // rails of the two bridges, not a symmetric gap around a door centre.
  const bridges=terraces&&[
   [block(-211.7,346.916,0,0,-PI/2),1.65],
   [block(-246.475,366.999,0,0,atan2(-8.612,10.78)),1.873]
  ]
  function railing(e,i,w){
   const [q,half]=bridges[i<10?1:0]
   const offset=u=>q.local(...e.p(u,1.35))[1]
   const mid=offset(0),slope=offset(1)-mid
   const a=(-half-mid)/slope,b=(half-mid)/slope
   return [[-w/2,min(w/2,min(a,b))],[max(-w/2,max(a,b)),w/2]]
  }
  const all=shell(b,cream,H,-.15,0x5e6260)
  for(const e of all){
   ridge(e,H)
   const far=hypot(e.x-x,e.z-z)>r+t*.5+1
   if(far&&e.w>2.08){
    for(let j=1;j<b.floors;j++){
     window(e,0,j*3.91-.249,e.w-.672,2.42,'glass',ink,.12,2)
    }
    if(e.w>3.82)leader(e,-e.w*.5+.252,H)
   }
   if(e.w>12.2)punched(e,b.floors,3.91,seed,false,0,true)
  }
  for(let i=0;i<20;i++){
   const theta=start+(end-start)*(i+.5)/20
   for(const exterior of [false,true]){
    if(exterior&&b.risers.some(([l,h])=>theta>l-.89&&theta<h+.9))continue
    const R=r+t*(exterior?.5:-.5),w=2*R*sin(step*.5)
    const e=radial(theta,R*cos(step*.5),w,.2,exterior)
    const landing=!exterior&&[[-211.7,348.22],[-250.83,363.51]].map(p=>e.local(...p))
     .find(([u,v])=>abs(v-1.308)<.41&&abs(u)<w/2+1.45)
    const terrace=!exterior&&terraces,open=terrace&&railing(e,i,w)
    for(let j=0;j<b.floors;j++){
     const base=j*3.91,height=exterior?2.31:2.66
     if(j===0&&!exterior&&(i===8||i===9||i===10))continue
     const y=base+2.084
     const glass=seed(i+45,j)<.197?'lit':'glass'
     if(terrace&&j>0){
      const L=terrace[j],Y=L.y+.004
      const door=L.links?.find(p=>{
       if(!p.junction&&!p.gallery)return false
       const [u,v]=e.local(...p.c)
       return abs(u)<w/2&&abs(v)<.1
      })
      if(door){
       const [u]=e.local(...door.c)
       e.sidelights({lo:u-door.w/2-.11,hi:u+door.w/2+.11},0,w-.429,
        (a,d)=>window(e,a,y,d,height,glass,ink,.12,1))
      }else window(e,0,y,w-.429,height,glass,ink,.12,3)
      // Continuous bearing slab even at the openings to the two bridges.
      // Recess the joint on each side to avoid coplanar overlapping tops.
      const inset=1.415*Math.tan(step/2)
      e.ground(0,.63,w+.01,1.52,Y,true)
      e.box(0xb2ad9f,0,Y-.1455,.63,w-.004,.279,1.52)
      e.surface(0xb2ad9f,[[-w/2-.003,-.13],[w/2+.003,-.13],[w/2-inset,1.39],[-w/2+inset,1.39]],Y)
      for(const [a,b] of j===1?open:[[-w/2,w/2]])if(b-a>.104){
       const u=(a+b)/2,d=b-a
       e.box(cream,u,Y+.018,1.38,d-.052,.319,.239)
       rail(e,steel,u,Y+.076,1.35,d-.056,1.011,1.14)
      }
      if(i===0||i===19){
       const tip=e.sub((i===0?-1:1)*(w/2-.082),.704,1.312,.1,PI/2)
       tip.box(cream,0,Y+.018,0,tip.w,.319,.149)
       rail(tip,steel,0,Y+.076,0,tip.w,1.011,.81)
      }
      continue
     }
     window(e,0,y,w-(exterior?.71:.429),height,glass,ink,.12,3)
     if(!exterior&&j>0){
      const spans=landing&&j===1?[[-w/2,landing[0]-1.45],[landing[0]+1.45,w/2]]:[[-w/2,w/2]]
      for(const [a,b] of spans)if(b-a>.08){
       const u=(a+b)*.5,d=b-a
       e.box(0xb2ad9f,u,base+.063,.63,d-.004,.279,1.52)
       e.box(cream,u,base+.138,1.38,d-.052,.328,.239)
       rail(e,steel,u,base+.22,1.308,d-.076,.952,1.14)
      }
     }
    }
    const lift=!exterior&&(i===8||i===9)?3.81:0
    if(terrace){
     const overBridge=!open.some(([a,b])=>b-a>.1&&b>=w/2-.1)
     const foot=overBridge?7.327:lift
     e.box(cloud,w*.5-.029,(H+foot)/2,1.356,.246,H-foot,.255)
     if(overBridge)e.box(cloud,w*.5-.029,1.886,1.356,.246,3.772,.255)
    }else e.box(exterior?limestone:cloud,w*.5-.012,(H+lift)*.5,exterior?.19:1.194,
      exterior?.281:.246,H-lift,exterior?.442:.346)
    e.box(0x40494a,0,H+.679,exterior?.094:.368,w+.181,.265,exterior?.484:2.47)
    if(!exterior)e.box(0xb5b4a9,0,H+.424,.86,w+.144,.269,1.474)
    if(i%5===2)leader(e,-w*.5+.18,H,terrace?1.357:.337)
   }
   if(i%5===2){
    const f=radial(theta,r,3.91,3)
    duct(f,0,H+.03,.91)
    f.box(0x8a8a81,0,H+.127,-.76,3.42,.285,.385)
   }
  }
  const front=radial(start+(end-start)*.475,r-t/2-.105,8.429,.3)
  entry(front,b,6.75,3.53,2.74,false)
 }

 function newWest(b){
  const f=dim(b),H=b.height,seed=seedOf(b.id),n=b.floors
  const views=shell(b,cream,H,-.12,0x61615e)
  const front=views.find(e=>e.c<-.98)
  const trim=b.id.endsWith('M')?0x816e5d:0x7e7161
  for(const e of views){
   const wide=e.w>42,top=H-.93
   const bridge=wide&&((b.id!=='NS-LABS-N'&&e.c<-.98)||(b.id!=='NS-LABS-S'&&e.c>.98))
   const threshold=bridge?e.local(-441.2,e.z)[0]:Infinity
   ridge(e,H,true)
   const gap=wide?2.08:3.13,L=e.w-2*gap
   const bays=wide?16:5,p=L/bays
   const rows=[0,4.5,8.7,12.9,17.1,21.3]
   e.box(steel,0,top*.5+.4,.098,L+.548,top-.81,.242)
   for(let j=0;j<n;j++){
    const unit=rows[j+1]-rows[j],base=rows[j]
    e.box(0x8b8272,0,rows[j+1]-.147,.246,L+.754,.344,.431)
    e.box(0x525555,0,rows[j+1]-.466,.159,L+.106,.276,.351)
    for(let i=0;i<bays;i++){
     const u=(i+.5-bays*.5)*p,s=seed(i+round(e.x),j)
     if(e===front&&abs(u)<4.08&&j===0)continue
     const high=unit-(j?.976:1.35),y=base+unit*.503
     window(e,u,y,p-.193,high,s<.149?'lit':'glass',ink,.274,3,false)
     // Per-bay vertical brise-soleil. Window corners and shadows read
     // through the second skin from the walk below.
     if(j&&wide){
      for(let sign of both){
       if(j===1&&abs(u+sign*p*.273-threshold)<1.257)continue
       e.box(trim,u+sign*p*.273,y,.593,.088,high+.238,.44,.214)
       detail(true)
       e.box(0xb49b80,u+sign*p*.273+.037,y,.804,.077,high+.211,.039)
       detail(false)
      }
     }
     if(s<.283&&j>0){
      detail(true)
      e.box(0x6f7373,u-p*.184,y+.638,.385,p*.582,.938,.028)
      for(let k=0;k<6;k++)e.box(0xabb0a8,u-p*.184,y+.332+.119*k,.406,p*.574,.041,.032)
      detail(false)
     }
    }
   }
   for(let i=0;i<=bays;i++){
    const u=(i-bays/2)*p
    const bold=i===0||i===bays||i%4===0
    const h=i===bays/2&&e===front?H-4.5:H
    const pieces=abs(u-threshold)<1.44?[[H-h,4.136],[6.968,H]]:[[H-h,H]]
    for(const [a,z] of pieces)if(z>a)e.box(bold?cloud:0xd3cab9,u,(a+z)*.5,.504,bold?.692:.274,z-a,bold?1.233:.921)
    if(bold){
     e.box(0xbdb6a5,u,H-h+.347,.559,.697,.734,1.271)
     detail(true)
     for(let j=1;j<n;j++)e.box(0xa7a499,u,rows[j],1.137,.685,.027,.036)
     detail(false)
    }
   }
   e.box(cloud,0,H-.091,.479,e.w+.22,.93,1.319)
   e.box(0x4f5759,0,H+.404,.482,e.w+.319,.186,1.544)
   for(const sign of both)leader(e,sign*(e.w*.5-.49),H,.184)
  }
  entry(front,b,7.45,3.971,3.36,true)
  const cap=H+.096
  f.box(0x3d4447,0,cap,0,f.w-1.72,.235,13.33)
  for(const s of both){
   const w=f.w-6,d=5.8,mid=s*3.3
   f.box(0x777a74,0,cap+.247,mid,w+.27,.345,d+.02)
   const count=16
   for(let i=0;i<count;i++){
    const u=w*((i+.5)/count-.5)
    const e=f.sub(u,mid,w/count,d)
    const L=w/count-.18,X=L*.5
    const a=-2.725*s,c=2.725*s,Y=cap+.524,U=cap+1.218
    e.face(i%5===2?0x405969:0x384e5b,[[-X,Y,a],[X,Y,a],[X,U,c],[-X,U,c]],[0,1,0])
    for(const sign of both)e.beam(0x9d9b8f,[sign*X,Y,a],[sign*X,U,c],.072)
    e.box(0x9d9b8f,0,U,c,L,.066,.075)
    detail(true)
    for(let v=1;v<5;v++)e.box(0x637581,0,Y+(U-Y)*v*.2,a+(c-a)*v*.2,L,.03,.022)
    detail(false)
   }
  }
  for(const s of both){
   const u=s*(f.w*.5-1.86)
   f.box(0x6b6d67,u,H+.901,0,2.671,1.776,15.461)
   f.box(0x515758,u,H+1.833,0,2.976,.203,15.74)
   f.box(0x999a8e,0,H+.25,s*9.48,f.w-.91,.516,.381)
  }
 }

 // Keep the dormitory balcony/curtain kit. Change the ends, the silhouette
 // and the tiled surface so the four long ridges are continuous from eave
 // to eave. In local axes each row of tile laps remains parallel to its ridge.
 const roofTiles=new Map()
 function slateRoof(f){
  const yaw=round(f.a*1e5)
  if(!roofTiles.has(yaw)){
   const m=finish('roof','文澜灰瓦',0,`
      vec2 pitchAxis=vec2(${cos(f.a).toFixed(6)},${(-sin(f.a)).toFixed(6)});
      float run=dot(sxP.xz,pitchAxis),rise=dot(sxP.xz,vec2(-pitchAxis.y,pitchAxis.x));
      float shade=(.5+.5*cos(26.3*run))*(1.-smoothstep(.029,.162,fwidth(run)));
      float seam=smoothstep(.918,.993,fract(abs(rise)*3.16))*(1.-smoothstep(.023,.157,fwidth(rise)));
      diffuseColor.rgb*=.887+.242*shade-.21*seam+.047*sin(2.4*run+1.33*rise);
   `,0x464c4e)
   roofTiles.set(yaw,m)
  }
  return roofTiles.get(yaw)
 }
 function dormEnd(e,H,n,wall){
  const w=e.w,h=H/n
  e.box(0x696e6a,0,.42,.086,w,.849,.198)
  e.box(0xdbd8cf,0,H*.626,.111,w*.756,H*.668,.233)
  for(const s of both)leader(e,s*(w*.5-.446),H,.203)
  const width=4.2
  e.box(0x6f716f,0,H*.528,.221,width+.763,H*.864,.22)
  for(let j=0;j<n;j++){
   const y=(j+.534)*h
   window(e,0,y,width,h*.638,j%3===1?'lit':'glass',ink,.443,3)
   e.box(0xc0bcb0,0,y-1.144,.48,width+.439,.186,.742)
   for(let s of both){
    e.box(wall,s*(width*.5+.39),y,.448,.545,h,.878)
    e.box(wall,s*w*.379,y,.24,.26,h,.541)
   }
  }
 }
 function wenlan(b,f,H){
  const tile=slateRoof(f)
  const X=f.w/2+.65,Z=f.d/2+1.478,rise=b.id==='NS-WEN-5'?2.694:3.236
  const base=H+.34,Y=base+rise
  f.box(soffit,0,base-.167,0,2*X,.249,2*Z)
  for(let s of both){
   const A=[-X,base,Z*s],B=[X,base,Z*s],C=[X,Y,0],D=[-X,Y,0]
   f.face(tile,[A,B,C,D],[0,1,s])
   f.face(cloud,[[X*s,base,-Z],[X*s,Y,0],[X*s,base,Z]],[s,0,0])
   f.beam(ink,A,B,.209,.342)
   f.beam(ink,A,D,.237,.227)
   f.beam(ink,B,C,.237,.227)
   f.box(0x6c7370,0,base-.217,s*(Z+.12),2*X,.155,.227)
   const end=f.sub(s*(X+.047),0,2*Z,1,s*PI/2)
   end.box(0x676d6a,0,base+rise*.317,.054,3.26,.91,.083)
   for(let i=0;i<7;i++)end.box(0xadafa5,0,base+rise*.317-.342+i*.106,.112,3.33,.052,.134)
   // Sloped gutters meet a ring downpipe; clips show up at ground level.
   for(let k of both){
    const u=(X-1.479)*k,xz=s*(f.d/2+1.276)
    f.cyl(0x7f8580,u,H/2+.07,xz,.071,.071,H+.16,8)
    f.beam(0x7f8580,[u,H-.261,xz],[u,base-.034,s*Z],.144,.144)
    detail(true)
    for(let j=0;j<b.floors;j++)f.cyl(ink,u,j*3.27+1.16,xz,.087,.087,.057,8)
    detail(false)
    f.obstacle(u,xz,.083,H+.18)
   }
   // Small opaque roof vents above the stair cores. Keep room at the ridge.
   const count=b.id.endsWith('-5')?2:4
   for(let i=0;i<count;i++){
    const u=(i+.5-count*.5)*f.w/count,v=s*3.044
    const y=Y-rise*abs(v)/Z+.419
    f.box(0x8a8c84,u,y-.311,v,.723,.886,.534)
    f.box(0x373d3b,u,y+.093,v,.901,.128,.691)
    f.box(0x93958f,u,y+.197,v,.97,.085,.723)
   }
  }
  f.box(0x353c3e,0,Y,0,2*X+.271,.318,.372)
  f.box(0x717476,0,Y+.155,0,2*X+.297,.074,.254)
  links(b)
 }
 // IEC8 looks over No.1 onto the end, north facade and roof of No.3.
 // The rhythm of the bays, risers and rooftop plant varies across the court.
 function teaching(b){
  const f=dim(b),X=f.w*.5,Z=f.d*.5,N=b.number,seed=seedOf(b.id+'/ns'),
        third=N===3,fourth=N===4,H=third?20.3:fourth?19.24:19.85,unit=H/b.floors
  const plaster=third?cream:fourth?sideWall:residentialFinish(0xe8e6dd)
  const band=third?0xc0bdb4:fourth?0xaca79d:0xb4b1a7
  const ac=(e,x,y,v)=>{
   e.box(0xaea89b,x,y,v+.23,1.093,.644,.584)
   detail(true)
   e.box(cloud,x,y+.027,v+.492,1.047,.529,.104)
   e.box(0x585b56,x-.14,y+.018,v+.553,.523,.431,.046)
   for(let a=-2;a<=2;a++)e.box(0xaaa99c,x-.14,y+.015+a*.079,v+.579,.532,.026,.038)
   e.box(0x6e756e,x,y-.366,v+.234,1.20,.083,.769)
   detail(false)
   // A continuous bracket extends back to the masonry under the appliance,
   // including on the heavily recessed east return.
   for(const k of both){
    const q=x+k*.374
    e.box(0x67675c,q,y-.346,v*.47+.182,.078,.089,v+.455)
    e.box(0x646459,q,y-.512,.109,.082,.444,.178)
    detail(true)
    e.beam(steel,[q,y-.724,.112],[q,y-.384,v+.379],.049,.061)
    e.box(0x898675,q,y-.311,v+.204,.109,.068,.311)
    detail(false)
   }
   detail(true)
   const y0=y+.076
   for(let j of [-1,1]){
    const u=x+.563+(j+1)*.028
    e.box(j<0?ink:flashing,u,y0+.107*j,v+.162,.166,.057,.053)
    e.beam(j<0?steel:0xb8b6a4,[u+.069,y0+.107*j,v+.165],[u+.143,y0-.148+.083*j,.089],.069,.073)
   }
   detail(false)
  }
  shell(b,plaster,H,-.12,third?null:0x4a4b4e)
  for(const s of both){
   const e=f.sub(0,s*Z,f.w,0,s>0?0:PI),door=s>0
   const n=third?20:fourth?14:16
   const end=third?3.93:fourth?2.924:3.24,span=f.w-end*2,pitch=span/n
   ridge(e,H)
   for(const side of both){
    const dx=side*(X-end*.521)
    // A recessed vertical light well and stair lights.
    e.box(0x686a66,dx,H*.519,.11,end*.714,H*.913,.257)
    for(let j=0;j<b.floors;j++)window(e,dx,(j+.63)*unit,end*.645,unit*.545,j===1?'lit':'glass',steel,.202,2)
    for(const p of both)e.box(plaster,dx+end*.419*p,H*.5,.238,end*.209,H+.027,.638)
    e.box(cloud,dx,H-.167,.364,end+.31,.524,.787)
    if(fourth)e.box(band,dx,H-.57,.418,end*.812,.244,.879)
    leader(e,side*(span*.5-.139),H,.611)
   }
   for(let j=1;j<b.floors;j++){
    const y=unit*j
    e.box(band,0,y,.116,span,third?.455:.628,.429)
    e.box(0x8c8a80,0,y-.199,.213,span,.104,.512)
    e.box(cloud,0,y+.178,.298,span,.106,.508)
   }
   for(let i=0;i<=n;i++){
    const x=(i-n*.5)*pitch,major=i%2===0
    const w=third?(major?.396:.22):fourth?(major?.468:.253):.289
    const depth=third?(major?.948:.526):fourth?.602:.355
    const start=door&&abs(x)<4.41?unit+.286:.114
    e.box(major?plaster:cloud,x,(H+start)*.5,depth*.327,w,H-start,depth)
    if(major){
     e.box(0xbcb7a6,x,(H+start)*.5,depth*.842,w*.572,H-start-.146,.041)
     e.box(cloud,x,H+.068,depth*.423,w+.116,.173,depth)
    }
    if(i===n)continue
    const u=x+pitch/2
    for(let j=0;j<b.floors;j++){
     if(door&&!j&&abs(u)<4.86)continue
     const y=(j+.548)*unit,ww=pitch-(third?.401:.441),wh=unit*(j===b.floors-1?.548:.503)
     if(third&&j===b.floors-1){
      // Paired slits in a deep, near-solid tiled parapet.
      e.box(cream,u,y+.396,.153,pitch-.039,3.828,.314)
      for(let k of both){
       const q=u+k*pitch*.25
       e.box(0x575956,q,y-.186,.319,.763,2.589,.071)
       window(e,q,y-.167,.609,2.481,(i+j+k)%9===3?'lit':'darkglass',steel,.339,1)
       e.box(0x858578,q,y-1.43,.392,.792,.142,.337)
       detail(true)
       e.box(steel,q,y+.249,.432,.697,.081,.048)
       detail(false)
      }
      continue
     }
     const frame=fourth?0x878881:0x76776e
     e.box(frame,u,y,.077,ww+.189,wh+.206,.193)
     window(e,u,y,ww,wh,seed(i+6*s,j)>.838?'lit':fourth&&j===2?'blueglass':'glass',steel,.165,fourth?3:2,true)
     detail(true)
     for(let k of both){
      e.box(steel,u+k*(ww/2-.038),y,.271,.064,wh,.066)
      if(fourth)e.box(0xa6a398,u+k*(ww/2+.031),y,.351,.132,wh+.158,.21)
     }
     if((seed(i+11,j+s)<.191)&&j!==0){
      const a=u-ww*.5+.058,b=a+ww/(fourth?3:2)-.101,l=y+wh*.226,t=y+wh*.493
      for(let k of [a,b])e.beam(steel,[k,t,.275],[k,l,.519],.067,.075)
      e.box(ink,(a+b)/2,l,.522,b-a+.067,.081,.073)
      e.face(0x7e9398,[[a,t,.267],[b,t,.267],[b,l,.522],[a,l,.522]],[0,1,1])
      e.face(0x474f52,[[a,t,.262],[b,t,.262],[b,l,.513],[a,l,.513]],[0,-1,-1])
     }
     detail(false)
     if(fourth||!third&&door)e.box(limestone,u,y+wh*.5+.095,.298,ww+.296,.146,fourth?.851:.634)
     if(!door&&j>0&&j<=3&&(third?(i%3===1||i===5||i===9):i%5===2))ac(e,u,unit*j+.47,.524)
     if((i===2||i===n-3)&&j>0){
      detail(true)
      e.box(0x65695c,u,y-wh*.5+.264,.415,ww+.109,.043,.051)
      for(let k=-1;k<=1;k++)e.box(0x707369,u+k*ww*.448,y-wh*.5+.114,.413,.036,.378,.047)
      detail(false)
     }
    }
   }
   if(door){
    const awning=third?2.905:fourth?2.64:3.354
    entry(e,b,6.282,unit-.448,awning)
    for(const side of both){
     e.box(0x9f9d92,side*3.794,unit*.5,.355,.737,unit+.199,.822)
     e.box(band,side*3.794,.301,.397,.801,.608,.921)
    }
    e.box(0x1d3445,3.794,2.219,.802,.661,.862,.117)
    e.sign(String(N),3.794,2.209,.884,.424,.614,'#fbf7e7',null)
   }
  }
  for(const s of both){
   const e=f.sub(s*X,0,f.d,0,s*PI*.5)
   ridge(e,H)
   const cover=third&&s===1
   if(cover){
    // Flush east wall below the raised landing. The dirty recessed band
    // ends where the return faces the blue stairwell on the north side.
    const a=-2.768,l=9.047
    e.box(cream,4.218,H*.5,.162,6.273,H,.377)
    e.box(0xd3c8b4,a,H*.473,.022,l,H*.881,.172)
    e.box(cream,a,H-.436,.16,l+.08,1.943,.349)
    e.box(cream,.924,H*.451,.212,1.806,H*.901,.428)
    e.box(cream,-6.718,H*.451,.217,1.229,H*.901,.356)
    for(let j=0;j<b.floors;j++){
     const y=unit*(j+.514),u=-1.41
     kit.roomFace?.(e.a)
     window(e,u,y,2.609,1.585,j===1?'lit':'glass',steel,.222,4)
     kit.roomFace?.(null)
     e.box(0xb7a891,u,y+.86,.267,2.863,.174,.379)
     e.box(0x988b77,-3.074,y-.937,.245,6.138,.184,.441)
     const v=-4.877
     if(j<4)window(e,v,y-.021,1.465,1.472,'darkglass',steel,.227,2)
     ac(e,v-.036,y+(j===4?-.515:1.114),.369)
     e.box(0xbab0a1,-3.583,y-.966,.57,5.084,.159,1.098)
     if(j!==4){
      e.box(0xb5ac99,-3.58,y-.579,1.063,5.011,.742,.14)
      for(let s of both)e.box(0xb5ac99,-3.58+s*2.44,y-.579,.607,.142,.742,.829)
      e.box(0x9d9784,-3.572,y-.184,1.064,5.078,.083,.187)
     }
     detail(true)
     for(let k=0;k<25;k++){
      const q=-6.124+seed(j,k)*5.424,len=.103+seed(k,j)**3*.659
      e.box(k%2?0xb0a797:0xc1b59e,q,y-1.032-.5*len,.128,.056,len,.018)
     }
     detail(false)
    }
    leader(e,-3.576,H-1.293,.476)
    for(let side of both)e.box(cream,side*e.w*.491,H*.5,.052,.323,H,.444)
    continue
   }
   const x=-e.w*.155
   e.box(0xb9b6ab,x,H*.435,.091,e.w*.54,H*.874,.235)
   for(let j=0;j<b.floors;j++){
    const y=(j+.57)*unit
    window(e,x,y,3.098,1.876,seed(j+14,s)>.274?'glass':'lit',ink,.224,3)
    if(j<b.floors-1)e.box(0xc5c2b7,x,y+unit*.479,.26,e.w*.54,.197,.558)
   }
   for(const side of both)leader(e,side*(e.w*.5-.51),H)
   if(s>0||!fourth){
    const v=e.w*.315
    e.box(plaster,v,H*.5,.381,2.823,H+.105,.845)
    e.box(0x636663,v,H*.516,.827,2.104,H-.946,.091)
    for(let j=0;j<b.floors;j++)window(e,v,unit*(j+.546),1.91,unit*.782,'glass',ink,.941,2)
   }
  }
  // Brown-black waterproofing and earthed edge rails. Cast the parapet
  // shadow into the roof finish even once a block is outside the sun map.
  const edge=0x38383a,powder=0xb2b1a9,Q=PI*.5
  const hatch=[-26.27,1.38,-21.35,4.712]
  if(third){
   // Nanshan 3. The original waterproof finish wraps around the new
   // stairwell. Neither its soffit nor the standing seams bridge the void.
   const [a,b,c,d]=hatch,w=X-.1695,h=Z-.17
   const sheet=(x0,z0,x1,z1)=>f.box(edge,(x0+x1)/2,H+.028,(z0+z1)/2,x1-x0,.064,z1-z0)
   sheet(-w,-h,a,h);sheet(c,-h,w,h)
   sheet(a,-h,c,b);sheet(a,d,c,h)
  }else f.box(edge,0,H+.031,0,f.w-.339,.064,f.d-.34)
  for(let k of both){
   f.box(0x2b2928,0,H+.066,k*(Z-.536),f.w-.365,.026,.752)
   f.box(0x2c2a29,k*(X-.421),H+.066,0,.474,.025,f.d-1.832)
   for(let j of [0,1]){
    const a=f.sub(j?k*X:0,j?0:k*Z,j?f.d:f.w,0,j?k*Q:k>0?0:PI)
    const h=H+1.014,m=Math.ceil(a.w/1.938)
    a.box(steel,0,h,-.009,a.w+.013,.041,.044)
    for(let b=0;b<m;b++)a.box(powder,(b/m-.5)*a.w,h-.12,-.01,.035,.261,.038)
   }
  }
  for(let i=0;i<round(f.w/3.421);i++){
   const x=(i+.5)*f.w/round(f.w/3.421)-X
   const seam=(a,b)=>f.box(0x53514e,x,H+.079,(a+b)/2,.042,.027,b-a)
   const limit=Z-.2415
   if(third&&x>=hatch[0]-.021&&x<=hatch[2]+.021){
    seam(-limit,hatch[1]);seam(hatch[3],limit)
   }else seam(-limit,limit)
  }
  function penthouse(x0,x1,z0,z1,cap,clear,side,doorV,width,head,color){
   const base=H+.057,top=base+clear,cx=(x0+x1)*.5,cz=(z0+z1)*.5
   const skin=.15,w=x1-x0,d=z1-z0
   const doorX=side===1?x1-skin*.5:x0+skin*.5
   b.collision??=[b.poly]
   function wall(x,z,W,D,low=base-.012){
    f.box(color,x,(top+low)*.5,z,W,top-low,D)
    b.collision.push({poly:f.rect(x,z,W,D),ymin:low,ymax:top})
   }
   for(const s of both)wall(cx,cz+s*(d-skin)/2,w,skin)
   wall(cx-side*(w-skin)/2,cz,skin,d-2*skin)
   const jamb=(lo,hi,low)=>wall(doorX,(lo+hi)*.5,skin,hi-lo,low)
   jamb(z0+skin,doorV-width/2)
   jamb(doorV-width/2,doorV+width/2,base+head)
   jamb(doorV+width/2,z1-skin)
   f.box(soffit,cx,(top+H+cap-.046)*.5,cz,w,cap+H-.046-top,d)
   f.box(edge,cx,H+cap,cz,w+.217,.112,d+.194)
   f.box(ink,doorX+side*.114,base+head+.023,doorV,.351,.046,width+.298)
  }
  for(const side of both){
   const w=third?side<0?6.521:6.446:side<0?6.396:5.276,dx=side*(X-w*.5-.109)
   const v=third&&side<0?Z-2.61:-Z+2.441
   const rise=third?side>0?3.194:2.447:1.82
   if(third){
    if(side<0)penthouse(-26.67,-19.189,1.05,7.10,rise,2.295,1,3.884,1.446,2.226,plaster)
    else penthouse(20.248,dx+w/2,v-2.368,v+2.368,rise,2.98,-1,-4.909,1.446,2.299,plaster)
   }else{
    // Low 1.82 m housings hold the fan returns. Fit a service grille
    // within the enclosure instead of a 2 m door above its roof.
    f.box(plaster,dx,H+rise*.499,v,w,rise,4.736)
    f.box(edge,dx,H+rise,v,w+.251,.132,4.927)
    f.box(0x797973,dx-side*w*.491,H+.866,v,.159,1.348,1.043)
    for(let i=0;i<9;i++)f.box(ink,dx-side*(w*.5+.04),H+.302+i*.141,v,.072,.047,.989)
    f.box(ink,dx-side*w*.49,H+1.584,v,.271,.097,1.31)
    for(let i=0;i<(fourth?5:2);i++)duct(f,side*(X-7.26-i*2.772),H+.112,fourth?-6.471:3.446)
   }
   for(let i=0;i<4;i++){
    const u=side*(X-1.493)
    if(third)f.cyl(steel,u,H+.532+rise,v+1.315-.933*i,.079,.073,.96,8)
    else f.cyl(steel,u,H+.544,Z-1.158-2.038*i,.079,.073,.96,8)
   }
  }
  function turn(u,len,height,short=false){
   // Swept rectangular risers, including the quarter turn above the parapet.
   const r=short?.334:.567,x0=-Z-.921
   const y1=H+height,start=short?H-5.038:.251
   const pipe=short?powder:0xcfc8b6,a=short?.337:.473
   f.box(pipe,u,(start+y1-r)*.5,x0,a,y1-r-start,a)
   const loop=t=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([s,p])=>{
    const radial=r+p*a*.5
    return [u+s*a*.5,y1-r+radial*sin(t),x0+r-radial*cos(t)]
   })
   for(let j=0;j<9;j++){
    const lo=loop(Q*j/9),hi=loop(Q*(j+1)/9),t=Q*(j+.5)/9
    const n=[[-1,0,0],[0,sin(t),-cos(t)],[1,0,0],[0,-sin(t),cos(t)]]
    for(let k=0;k<4;k++)f.face(pipe,[lo[k],lo[(k+1)%4],hi[(k+1)%4],hi[k]],n[k])
   }
   f.box(pipe,u,y1,x0+r+len*.5,a,a,len+.053)
   const v=x0+r+len
   f.box(powder,u,H+height*.498+.125,v,.621,height+.222,.652)
   f.box(steel,u,H+.111,v,.891,.219,.964)
   f.box(flashing,u,H+.523,v+(.5*len-2.323),.412,.321,1.814)
   for(let j=1;j<=5;j++){
    const y=j*unit-.631
    if(y<start)continue
    f.box(0x736f64,u,y,x0,a+.042,.091,a+.044)
    f.box(flashing,u,y,x0+.284,a+.031,.075,.643)
   }
   for(let j=1;j<len;j+=1.962)f.box(flashing,u,y1,x0+r+j,a+.058,a+.041,.083)
  }
  if(third){
   // The terrace steps up to the eastern stair wall. Ducts cross from
   // the north wall to a raised spine, not into the far intake hood.
   // Preserve the span over the three bent risers. Leave the east
   // return clear between the spine and the east plant-room entrance.
   f.box(0x292829,1.89,H+.338,.14,32.019,.496,3.797)
   f.box(0x41403f,1.841,H+.643,.117,32.218,.141,3.983)
   for(let j=0;j<14;j++){
    f.box(0x53514c,16.396-j*2.246,H+.729,.126,.078,.043,3.947)
    f.box(ink,16.396-j*2.246,H+.351,-1.766,.119,.565,.151)
   }
   for(const [u,len,t,k]of [[4.574,5.96,1.416,1],[0,5.603,1.906],[-4.574,5.928,1.986]])turn(u,len,t,k)
   const cabin=f.sub(-X+5.217,-Z+3.649)
   penthouse(-23.59,-19.559,-Z+1.58,-Z+5.718,3.611,3.30,1,-4.12,1.466,2.342,cream)
   for(let s of both)cabin.box(0x979389,s*.366,H+1.907,-2.179,.086,3.827,.118)
   for(let j=0;j<10;j++)cabin.box(0x6a6864,0,H+.374+j*.37,-2.226,.793,.058,.057)
   // Original roof ladder, now against a real stair-side wall.
   for(let j=0;j<3;j++){
    duct(f,-17.811+2.757*j,H+.187,-Z+1.209,2.192)
    duct(f,-18.511+2.462*j,H+.145,Z-2.086,1.993)
   }
   const mast=f.sub(-X+11.651,-Z+4.12)
   mast.box(0x848785,0,H+.401,0,1.14,.801,1.08)
   mast.cyl(0x7b7e79,0,H+5.878,0,.138,.077,11.545,12)
   mast.cyl(edge,0,H+12.668,0,.043,.025,2.176,8)
   for(let s of both)mast.beam(0x80807c,[0,H+3.841,0],[s*1.982,H+.083,.571],.092,.098)
   for(let j=0;j<5;j++){
    const c=mast.sub(0,0,0,0,PI*2*j/5)
    for(let y of [6.24,9.135]){
     c.box(flashing,.432,H+y,0,.918,.113,.102)
     c.box(y>9?cloud:powder,.814,H+y+.094,0,.268,y>9?1.876:1.161,.367)
    }
   }
  }
  if(fourth){
   // The row of fan housings is visible at the right edge of IEC8.
   // The inner supports and return runs are inferred.
   for(const k of both){
    f.box(0x898782,0,H+.473,k*2.883,33.316,.511,.772)
    for(let j=-4;j<=4;j++){
     const u=j*3.564,v=k*2.883
     f.box(0x6b6b68,u,H+.226,v,2.128,.366,1.827)
     f.box(0x979890,u,H+.612,v,1.899,.644,1.516)
     f.cyl(0xd5d3ca,u,H+1.021,v,.787,.702,.671,14)
     f.cyl(0x373335,u,H+1.294,v,.814,.773,.118,14)
     f.cyl(cloud,u,H+1.438,v,.411,.901,.278,14)
     f.cyl(0xdfddd7,u,H+1.624,v,.222,.438,.124,14)
     const dx=u+k*.714,v2=k*4.197
     for(let side of both){
      f.box(0xc5bbab,dx+.243*side,H+1.131,v2-.57*k,.176,.158,1.448)
      f.box(0xc5bbab,dx+.243*side,H+.595,v2,.176,1.15,.161)
     }
    }
   }
   if(lookup('NS-A3'))span(b,[36.474,390.71],[36.136,418.097],3.211,3.976,false)
  }else if(N===5){
   for(let i=-5;i<=5;i++){
    f.box(steel,i*4.121,H+.303,.806,.167,.471,1.144)
    if(i%2)duct(f,i*3.08,H+.147,-3.492)
   }
   f.box(0xb2afa8,0,H+.551,.832,41.516,.153,.421)
   f.box(0x868c89,0,H+.493,.454,41.516,.109,.185)
  }
 }
 // Detached service building on the wooded side of the road.
function hillside(b){
  const f=dim(b,'east',-b.angle*toRad),W=f.w,D=f.d
  const e=f.sub(W/2,0,D,W,PI/2),west=f.sub(-W/2,0,D,W,-PI/2)
  const rise=1.66
  const H=b.height-rise-.18,unit=H/b.floors
  const salt=seedOf(b.id),ivory=sideWall,pier=0xd8d4c8
  const gray=0x929995,panel=0x4d5859,metal=0x596567,bronze=0x674f3f
  const front=(e,service=false)=>{
   const basis=e.w,cols=7,step=(basis-.64)/cols
   e.box(0x717672,0,.203,.064,basis,.443,.247)
   e.box(0x91938a,0,.49,.114,basis,.144,.296)
   for(let j=0;j<b.floors;j++){
    const y=unit*j,h=unit*(.634)
    e.box(pier,0,y+unit-.456,.153,basis,.768,.365)
    e.box(metal,0,y+unit-.103,.292,basis+.35,.086,.509)
    for(let q=0;q<cols;q++){
     const x=(q+.5-cols*.5)*step,s=j===0&&Math.abs(x)<4.02
     if(service&&s){
      e.box(metal,x,1.795,.144,step-.321,3.1,.18)
      e.box(0x6b7375,x,1.811,.235,step-.506,2.946,.093)
      detail(true)
      for(let i=0;i<20;i++)e.box(0xa6a99e,x,.363+.145*i,.291,step-.601,.035,.038)
      e.box(ink,x,1.02,.307,.2,.145,.053)
      detail(false)
      continue
     }
     const air=service&&j>0&&(q+j)%4===1,lighting=salt(q+2,j+(service?10:1))
     const winW=step*(.659),y0=y+unit*.498
     if(air){
      e.box(ink,x,y0,.098,winW,h,.19)
      for(let c=0;c<13;c++)e.box(metal,x,y0-h*.5+(c+.5)*h/13,.204,winW+.12,.102,.183)
     }else{
      window(e,x,y0,winW,h*(service?.8:1),lighting<.46?'lit':'glass',panel,.133,2,true)
      detail(true)
      e.box(metal,x,y0-h*(service?.392:.491),.238,winW,.061,.146)
      if(!service){
       e.box(ink,x,y0+h*.47,.216,winW,.074,.162)
       for(const s of both)e.box(panel,x+s*(winW*.5-.02),y0,.21,.064,h,.152)
       if(j===0&&lighting>.58)for(let k=0;k<6;k++)
        e.box(0x9eaa9e,x,y0+h*.374-k*.131,.202,winW-.13,.035,.036)
      }
      detail(false)
     }
    }
   }
   for(let i=0;i<=cols;i++){
    const u=(i-cols*.5)*step,thick=i===0||i===cols||!(i%3)
    const inside=0
    e.box(thick?ivory:pier,u,(H+inside)*.5,.244,thick?.452:.155,H-inside,thick?.61:.277)
    if(thick){
     if(!inside)e.box(0x898780,u,.394,.314,.468,.812,.716)
     detail(true)
     e.box(0xb5b6ac,u+.176,(H+inside)*.5,.551,.031,H-inside,.032)
     detail(false)
    }
   }

   if(service){
    e.box(metal,0,3.456,1.017,10.79,.119,2.131)
    for(const side of both){
     e.beam(gray,[side*4.86,4.03,.22],[side*4.86,3.517,2.071],.061)
     for(const t of [0,1,2]){
      const u=side*(6.5+2.127*t)
      e.box(steel,u,.237,.621,1.476,.374,.416)
      e.box(0x8d9493,u,1.053,.621,1.313,1.392,.374)
      for(let j=0;j<12;j++)e.box(panel,u,.634+.077*j,.821,1.102,.042,.04)
      e.obstacle(u,.598,.402,1.816)
     }
    }
   }
   for(const sign of both)leader(e,sign*(basis*.5-.456),H,.644)
  }
  shell(b,ivory,H-.113,-.124,metal)
  front(e)
  front(west,true)
  for(const s of both){
   const end=f.sub(0,s*D*.5,W,1,s>0?0:PI)
   const n=4,bay=(W-.684)/n
   end.box(0x777c79,0,.411,.096,W,.833,.191)
   for(let j=0;j<b.floors;j++){
    const v=unit*(j+.521)
    end.box(0xc4c0b4,0,(j+1)*unit-.32,.12,W+.35,.57,.289)
    for(let i=0;i<n;i++){
     const u=(i+.5-n*.5)*bay
     if(i===1||i===n-2){
      end.box(0xbdbcb1,u,v,.09,bay-.113,unit*.799,.217)
      window(end,u,v,bay*.298,unit*.591,'glass',panel,.276,1)
     }else window(end,u,v,bay*.756,unit*.556,salt(i,j+s)<.34?'lit':'glass',steel,.123,3)
    }
   }
   for(let i=0;i<=n;i++)end.box(pier,(i-n*.5)*bay,H*.5,.194,.317,H,.532)
   for(const i of both)leader(end,i*(W*.5-.316),H,.57)
  }
  // Steel sheet and shallow pitches. Model the seams separately for the
  // skyline and keep long eave edges continuous from every direction.
  const ext=.656,X=W*.5+ext,Z=D*.5+ext
  const skin=slateRoof(f)
  const ridge=H+rise
  for(const s of both){
   const a=[-X,H,s*Z],d=[X,H,s*Z],c=[X,ridge,0],t=[-X,ridge,0]
   f.face(skin,[a,d,c,t],[0,1,s])
   // Closed soffit below the overhang, including the exposed gable end.
   const lower=[a,d,c,t].map(([x,y,z])=>[x,y-.143,z])
   f.face(0x635e53,lower,[0,-1,-s])
   f.face(ink,[a,lower[0],lower[1],d],[0,0,s])
   f.face(steel,[d,lower[1],lower[2],c],[1,0,0])
   f.face(steel,[a,t,lower[3],lower[0]],[-1,0,0])
   f.beam(ink,a,d,.208,.224)
   f.beam(0x828984,a,t,.183,.174)
   f.beam(0x828984,d,c,.183,.174)
   f.box(soffit,0,H-.158,s*(Z-.5*ext),W+.531,.107,ext+.167)
   for(let j=1,n=Math.round(W/1.34);j<n;j++){
    const u=-X+2*X*j/n
    f.beam(0x4c5453,[u,H+.008,s*Z],[u,ridge+.019,0],.043,.061)
   }
   f.face(pier,[[s*W/2,H-.245,-D/2],[s*W/2,H-.245,D/2],[s*W/2,ridge,0]],[s,0,0])
   const cl=f.sub(s*(W/2+.044),0,D,1,s*PI/2)
   cl.box(metal,0,H+.677,.028,4.16,.628,.108)
   for(let j=0;j<7;j++)cl.box(0xb6b8ad,0,H+.429+j*.085,.112,4.096,.037,.148)
  }
  f.box(ink,0,ridge+.036,0,X*2+.12,.172,.396)
  {
   const a=e.sub(-4.326,0,5.6,1)
   a.box(steel,0,3.037,1.007,4.714,.15,2.09)
   if(!kit.floorPlans){
    a.box(0x3b494d,0,1.478,.272,3.11,2.98,.275)
    a.box(0xb0b2aa,0,.303,.312,3.33,.613,.43)
    for(let j=0;j<3;j++)a.box(steel,(j-1)*1.517,1.523,.423,.096,2.88,.073)
    return
   }
   // Preserve the surveyed awning and return its steel frame to the
   // actual sash. The opaque spandrel belongs above the vision panels.
   const shift=4.326-(e.w-.64)/7
   a.box(0x3b494d,shift,2.677,.272,3.11,.582,.275)
   a.box(0xb0b2aa,shift,.287,.312,3.33,.581,.43)
   for(const side of both){
    a.box(0x3b494d,shift+side*1.402,1.481,.272,.306,1.813,.275)
    a.box(steel,shift+side*1.517,1.523,.423,.096,2.88,.073)
   }
   a.box(steel,shift,1.523,.423,.061,2.88,.073)
  }
 }
 function west(b){
  if(b.id==='NS-W7')education(b,kit,tools,{punched,revealEntrance,ridge,rooftop})
  else if(b.profile==='languages')languages(b,kit,tools,{ridge,leader,revealEntrance,rooftop})
  else if(b.profile==='arc')arcBuilding(b)
  else if(b.profile==='newWest')newWest(b)
  else endBars(b)
  links(b)
 }
 return {west,wenlan,dormEnd,teaching,hillside}
}
