// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 58f7e3427be30a1a
// West facade of the former administration building. The paired stairs
// face the library across the ceremony lawn. UAD TC11 / STREET102.
const {PI,sin,cos,abs,max,min,ceil,round}=Math
export function oldOffice(kit,{Frame,block,detail,stone,concrete,roof,tileRoof,seedOf,finish}){
 const f=new Frame({x:182.5,z:-169,a:-PI/2,w:28,d:15})
 const ink=0x282e33,steel=0x42484e,graphite=0x353b40,pearl=0xebe7df,sill=0xb5b7b3,iron=0x60676b
 const glass='glass',shadow=0x414442,plinth=0x949590,wood=0x755a41
 const floor=.086,storey=4.218,level=3.862,high=19.667
 const panel=finish('stone','老行政楼 · 浅石分缝',3.67,`
    vec2 basis=abs(sxN.y)>.72?sxP.xz:vec2(abs(sxN.x)>.72?sxP.z:sxP.x,sxP.y);
    vec2 uv=basis/vec2(1.218,1.421);
    vec2 fw=max(fwidth(uv),vec2(.0002));
    vec2 edge=abs(fract(uv+.5)-.5);
    vec2 groove=(1.-smoothstep(vec2(.0),vec2(.0049,.0042)+fw*.69,edge))*min(vec2(1.),vec2(.009)/fw);
    float fleck=fract(sin(dot(floor(uv),vec2(39.731,80.37)))*362.56);
    diffuseColor.rgb=mix(vec3(.688,.671,.625),diffuseColor.rgb,.127)*(.957+.066*fleck-.306*max(groove.x,groove.y));
 `,0xe6e3db)
 const strip=finish('generic','老行政楼 · 嵌灯',0,`
    totalEmissiveRadiance+=vec3(2.484,2.171,1.77);
 `,0xffedc6)
 function pane(p,m,x,y,z,w,h,n=3,out=false){
  p.box(m,x,y,z,w,h,.109)
  p.box(ink,x,y-h/2-.031,z+.044,w+.141,.082,.179)
  p.box(steel,x,y+h/2+.031,z+.028,w+.139,.104,.225)
  for(let j of [-1,1])p.box(steel,x+j*(w*.5+.046),y,z+.039,.094,h+.152,.175)
  detail(true)
  for(let j=1;j<n;j++)p.box(ink,x+w*(j/n-.5),y,z+.076,.054,h,.084)
  p.box(steel,x,y+h*.242,z+.078,w,.073,.099)
  if(out)p.box(iron,x,y-h*.309,z+.078,w,.064,.107)
  detail(false)
 }
 function line(p,span,n,key,start=0,levels=5){
  const ran=seedOf(key),gap=.757,r=(span-gap*2)/n
  kit.roomFace?.(p.a)
  p.box(plinth,0,.26,.09,span,.482,.316)
  for(let i of [-1,1]){
   p.box(panel,i*(span*.5-gap*.521),8.022,.103,gap,15.883,.467)
   p.box(steel,i*(span*.5-gap*.521),17.587,.103,gap,3.924,.336)
  }
  for(let j=0;j<n;j++){
   const x=(j+.5-n/2)*r
   p.box(shadow,x,9.892,.001,r-.051,19.342,.115)
   for(let k=start;k<levels;k++){
    const upper=k===levels-1,h=k===0?3.486:upper?3.053:3.236
    pane(p,ran(j,k*6)<.134?'lit':glass,x,(k===0?2.192:storey+(k-.5)*level),.101,r-.487,h,3,ran(j,k)<.247)
    if(upper){
     detail(true)
     for(let t=-3;t<=3;t++)p.box(steel,x+t*r*.123,17.701,.374,.061,3.186,.188)
     detail(false)
    }
   }
   if(j===0)continue
   p.box(panel,x-r*.5,8.058,.337,.427,15.584,.702)
   p.box(graphite,x-r*.5,17.686,.316,.279,3.274,.607)
  }
  p.box(panel,0,4.119,.284,span+.08,.756,.698)
  p.box(panel,0,15.913,.298,span+.184,.821,.748)
  p.box(ink,0,19.431,.29,span+.233,.207,.927)
  for(const y of [7.953,11.817])p.box(steel,0,y,.151,span-1.334,.253,.158)
  kit.roomFace?.(null)
 }
 function side(b,s){
  const W=b.width,D=b.depth,p=new Frame({x:b.x,z:b.z,w:W,d:D})
  // Long sides and the court flank share the dark upper glazing,
  // but the end looking towards the square is predominantly stone.
  p.box(shadow,0,9.808,0,W-.213,19.621,D-.223)
  for(let k of [-1,1]){
   const t=p.sub(0,k*D/2,W,D,k<0?PI:0)
   if(k===s)line(t,W,round(W/3.644),b.id+'ext')
   else{
    const a=p.sub(210-b.x,k*D/2,24.5,D,k<0?PI:0)
    line(a,24.5,7,b.id+'court')
    p.box(panel,190-b.x,18.667,k*D*.5,15.412,1.964,.42)
    if(s<0) p.box(panel,231-b.x,10.003,k*D*.5,2,19.177,.389)
    else p.box(panel,234-b.x,10.003,k*D*.5,8,19.177,.389)
   }
  }
  line(p.sub(W*.5,0,D,W,PI*.5),D,4,b.id+'end')
  tileRoof(p,high,1.967,.859,.896,.135,roof,true)
  const g=f.sub(23*s,.5,18,W)
  kit.roomFace?.(g.a)
  for(const a of [[-7.773,2.383],[-2.26,2.75],[5.82,6.38]]){
   g.box(panel,s*a[0],9.975,.071,a[1],11.812,.586)
   g.box(panel,s*a[0],17.707,.023,a[1],3.58,.471)
  }
  for(const [x,w]of [[-5.088,2.73],[.866,3.276]]){
   for(let i=0;i<4;i++){
    const y=storey+(i+.5)*level
    g.box(ink,s*x,y,-.011,w+.364,level,.181)
    pane(g,i===2?'lit':glass,s*x,y,.085,w-.14,level-.529,2,true)
    for(let j of [-1,1])g.box(panel,s*(x+j*w/2),y,.301,.238,level+.01,.833)
    if(i>2)for(let j=-3;j<=3;j++)g.box(steel,s*x+j*w*.122,y,.359,.061,3.413,.249)
   }
  }
  g.box(panel,0,15.952,.241,17.995,.813,.803)
  g.box(steel,0,19.375,.17,18.26,.326,.786)
  g.box(ink,0,2.203,.1,17.934,4.346,.336)
  // Recessed dark doors at the level of the square. North wing uses
  // the same apron as the previous approach so its connection is retained.
  g.box(panel,s*6.576,2.032,.291,4.75,4.014,.389)
  g.box(panel,-s*7.911,2.083,.311,2.142,4.152,.411)
  for(let j=0;j<7;j++){
   const u=s*(-6.017+j*1.528)
   if(j===1||j===2){
    pane(g,glass,u,1.622,.29,1.411,3.067,1)
    g.box(wood,u+s*(j===1?.53:-.53),1.216,.432,.053,.912,.073)
   }else{
    g.box(steel,u,1.728,.291,1.49,3.383,.168)
    detail(true)
    for(let k=0;k<6;k++)g.box(graphite,u, .492+.53*k,.388,1.453,.035,.048)
    detail(false)
   }
  }
  kit.roomFace?.(null)
  block(b,g,0,.178,17.97,.596,-.07,19.44)
  g.box(panel,s*3.871,4.174,1.986,14.822,.905,4.179)
  g.box(panel,s*-6.196,4.174,.255,5.402,.905,.609)
  g.box(steel,s*3.87,4.691,2,14.918,.141,4.234)
  g.box(steel,s*-6.196,4.691,.262,5.426,.141,.674)
  for(const u of [5.356,10.569]){
   g.box(panel,s*u,1.995,3.67,1.21,4.032,.811)
   block(b,g,s*u,3.67,1.213,.811,0,3.83)
  }
  g.box(panel,s*8.035,1.89,3.832,5.268,3.82,.536)
  block(b,g,s*8.035,3.832,5.268,.54,0,3.811)
  for(let j=0;j<3;j++)g.box(strip,s*(j*2.41-1.32),3.687,2.279,1.134,.048,.085)
  if(s<0)b.approach={x:g.x,z:g.z,a:g.a,d:3.62,w:9.3,h:3.76}
 }
 function bridge(b){
  // Low east side of the courtyard. Keep its taller roof separate from
  // the science building behind it. No new gate is assumed here.
  const p=new Frame({x:b.x,z:b.z,w:28,d:8,a:-PI*.5})
  p.box(shadow,0,4.015,0,27.615,8.102,7.711)
  for(const k of [-1,1]){
   const a=p.sub(0,4*k,28,8,k<0?PI:0)
   kit.roomFace?.(a.a)
   for(let i=-4;i<=4;i++){
    const x=i*3.057
    for(let j=0;j<2;j++)pane(a,(i+j)%5?glass:'lit',x,2.105+j*3.841,.047,2.621,3.179,2)
   }
   for(let j=-4.5;j<=4.5;j++)a.box(panel,j*3.057,4.069,.201,.363,7.921,.388)
   a.box(panel,0,4.002,.242,28.13,.492,.449)
   a.box(panel,0,7.932,.216,28.125,.416,.532)
   kit.roomFace?.(null)
  }
  tileRoof(p,8.367,1.071,.922,.736,.186,roof)
 }
 function front(){
  f.box(shadow,0,9.754,-7.53,27.745,19.55,14.831)
  line(f.sub(0,-15,28,15,PI),28,8,'oldAtrium')
  const p=f.sub(0,-7.5,28,15)
  tileRoof(p,high-.121,1.713,.92,.926,.218,roof,true)
  // Deep bands at the joints of the paired wings frame the original
  // administrative lobby. Only fixed parts of the renovated facade.
  kit.roomFace?.(f.a)
  for(const k of [-1,1]){
   f.box(panel,k*13.668,10.015,.581,.807,19.392,1.243)
   f.box(iron,k*13.642,19.198,1.221,.871,.347,.224)
  }
  const W=26.612/9
  for(let i=0;i<9;i++){
   let x=(i-4)*W
   for(let j=0;j<4;j++){
    let y=storey+(j+.5)*level
    if(!j&&i>=2&&i<=6)continue
    pane(f,(i*13+j*9)%11?glass:'lit',x,y,.083,W-.279,j===3?3.029:3.498,3)
    if(j===3)for(let k=-2;k<=2;k++)f.box(iron,x+k*.522,y,.242,.048,3.374,.163)
   }
  }
  for(let j=-4.5;j<=4.5;j++){
   f.box(panel,j*W,10.043,.245,.244,11.73,.431)
   f.box(steel,j*W,17.754,.241,.184,3.831,.466)
  }
  for(let s of [-1,1]){
   f.box(panel,s*4.435,10.041,.343,.449,11.698,.643)
   f.box(panel,s*7.395,10.005,.333,.446,11.776,.62)
  }
  for(let y of [8.093,11.887])f.box(steel,0,y,.182,26.813,.321,.329)
  f.box(panel,0,15.995,.338,27.218,.646,.773)
  f.box(iron,0,19.162,.362,27.401,.232,.718)
  f.box(ink,0,19.386,.419,27.86,.185,.783)
  for(let k=-25;k<=25;k++)f.box(steel,k*.532,19.056,.47,.121,.171,.785)
  f.box(graphite,0,2,.121,27.974,4.012,.374)
  f.box(panel,0,4.196,.271,27.994,.597,.684)
  for(let i=-4;i<4;i++){
   const x=(i+.5)*1.739
   pane(f,glass,x,6.082,.35,1.573,3.501,1)
   f.box(sill,x,5.537,.41,1.57,.092,.021)
   if(abs(x)<3.59)f.box(iron,x+(i%2?-.641:.641),5.521,.504,.059,1.109,.128)
  }
  kit.roomFace?.(null)
 }
 function pot(b,u){
  const v=6.781
  f.cyl(iron,u,floor+.064,v,.197,.217,.102)
  f.cyl(pearl,u,floor+.289,v,.323,.225,.407,16)
  f.cyl(sill,u,floor+.492,v,.328,.333,.084,16)
  f.cyl(0x443d30,u,floor+.535,v,.277,.28,.042)
  for(let j=0;j<39;j++){
   const a=j*2.4,h=.612+j*.012,d=.339-.0065*j
   const leaf=(x,y,z)=>[u+x*cos(a)+z*sin(a),floor+y,v+x*sin(a)-z*cos(a)]
   const A=leaf(.036,.541,0),B=leaf(d*.45+.084,h+.07,-.066),C=leaf(d+.092,h+.036,.003),D=leaf(d*.45+.084,h+.074,.055)
   const c=[0x39552c,0x486939,0x708749,0x587838][j%4]
   f.face(c,[A,B,C,D],[0,1,0]);f.face(c,[D,C,B,A],[0,-1,0])
  }
  block(b,f,u,v,.613,.602,0,.994)
 }
 function entrance(b){
  front()
  // The entrance platform belongs to the raised floor. The paving
  // below the projecting stone balcony remains independently walkable.
  // Keep both 12+12 flights, risers, pitch and mid-rest. Pull the
  // toe back to 17.96: the old 19.269 m toe and its cheek crossed
  // the west wing door centrelines at |u|=19.275. The 8.277 m upper
  // terrace still extends beyond the rail and both exits.
  const head=8.712,run=.328,count=12,landing=1.376,turn=head+count*run
  const foot=turn+landing+count*run,rise=(storey-floor)/(2*count)
  const lip=8.277,edge=8.122,near=1.28,far=5.449,ax=(near+far)/2
  function fill(m,u0,u1,y0,y1,v0,v1){
   f.box(m,(u0+u1)*.5,(y0+y1)*.5,(v0+v1)*.5,abs(u0-u1),abs(y0-y1),abs(v0-v1))
  }
  function tile(a,c,j,k,h=floor){
   f.box('pave',.5*(a+c),h-.076,.5*(j+k),abs(a-c),.152,abs(j-k))
   f.ground(.5*(a+c),.5*(j+k),abs(a-c),abs(j-k),h)
  }
  tile(-34,34,8.402,10.449)
  tile(-7.66,7.66,.02,8.402)
  for(const s of [-1,1]){
   tile(s*7.66,s*foot,.02,5.879)
   tile(s*foot,s*33.811,.531,8.403)
   fill(sill,s*7.683,s*foot,.011,.123,8.333,8.43)
   fill(sill,s*7.683,s*foot,.016,.121,5.863,5.978)
   fill(sill,s*(foot-.07),s*foot,.012,.122,5.863,8.383)
   fill('grass',s*7.683,s*(foot-.071),-.053,.092,5.935,8.379)
   f.ground(s*(foot+7.683)*.5,7.176,foot-7.683,2.442,.092)
   f.box(iron,s*foot+.31*s,.0871,3.662,.103,.012,5.46)
  }
  f.box(panel,0,3.936,4.078,16.594,.437,8.032)
  f.box(stone,0,storey-.044,4.137,16.573,.088,7.897)
  for(let j=-6;j<=6;j++)f.box(plinth,1.299*j,storey,4.06,.016,.006,7.78)
  for(let i=1;i<=6;i++)f.box(plinth,0,storey,1.169*i,16.419,.006,.012)
  f.box(iron,0,storey-.006,1.216,10.38,.026,1.196)
  f.box(graphite,0,1.939,2.999,16.143,3.848,6.011)
  f.box(ink,0,2.038,6.078,10.85,3.911,.179)
  for(let k=-43;k<=43;k++)f.box(iron,k*.122,1.754,6.184,.052,3.306,.146)
  block(b,f,0,3.072,16.058,6.197,-.13,3.851)
  block(b,f,0,.183,27.99,.62,0,19.5)
  f.ground(0,3.2,16.612,6.38,storey)
  f.ground(0,7.218,16.612,1.672,storey,true)
  f.box(panel,0,4.281,edge-.139,16.863,2.936,.313)
  f.box(iron,0,5.787,edge-.141,16.994,.084,.416)
  f.box(steel,0,2.835,edge-.101,16.838,.082,.302)
  for(let j=-4.5;j<=4.5;j++)f.box(iron,j*1.694,4.293,edge+.019,.026,2.904,.027)
  block(b,f,0,edge-.144,16.944,.34,2.815,5.825)
  for(let x of [-3.885,-2.017,0,2.017,3.885])pot(b,x)
  for(let s of [-1,1]){
   const side=(a,t,v,w,y,h)=>block(b,f,s*.5*(a+t),v,abs(a-t),w,y,h)
   f.box(panel,s*6.982,1.534,6.093,3.082,3.062,.571)
   f.box(ink,s*5.514,1.476,6.399,.133,2.836,.203)
   f.box(iron,s*6.939,1.538,6.38,2.811,.033,.024)
   side(5.448,8.481,6.112,.639,-.076,3.031)
   f.box(panel,s*(lip+.046),4.524,.796,.316,2.138,.851)
   f.box(panel,s*(lip+.046),4.188,6.852,.316,2.851,2.342)
   for(const [x,w]of [[.787,.88],[6.828,2.435]]){
    f.box(iron,s*(lip+.041),5.677,x,.371,.095,w)
    side(lip-.127,lip+.218,x,w,2.813,5.761)
   }
   // Thin graphite blades mask the side flights. The head of the
   // stair is open onto the upper entrance terrace.
   f.box(ink,s*11.693,8.524,3.539,6.852,.311,6.803)
   f.box(steel,s*11.697,8.777,3.543,6.908,.219,6.869)
   f.box(iron,s*11.692,8.577,6.926,6.865,.623,.164)
   f.box(steel,s*11.669,8.268,3.892,6.531,.146,5.439)
   for(let z of [1.074,5.816]){
    for(let x of [9.334,14.645]){
     f.box(graphite,s*x,4.134,z,.321,8.287,.324)
     f.box(steel,s*x,.288,z,.472,.478,.455)
     side(x-.169,x+.169,z,.349,-.079,8.514)
    }
   }
   for(let j=0;j<46;j++){
    const y=1.496+j*.149
    f.box(j%2?steel:graphite,s*11.718,y,6.091,6.669,.063,.221)
    if(y>4.83)f.box(steel,s*11.736,y,6.232,6.61,.034,.095)
   }
   for(let x of [8.476,10.181,11.775,13.387,15.009])f.box(steel,x*s,4.756,6.054,.077,6.648,.196)
   side(8.347,15.076,6.138,.211,1.474,8.161)
   f.box(strip,s*11.716,8.167,3.133,2.513,.054,.115)
   // A closed riser meets the paved forecourt; the middle rest is
   // modelled in both geometry and the stair-height calculation below.
   const w=far-near
   for(let j=0;j<2*count;j++){
    const t=foot-j*run-(j>=count?landing:0)
    const h=floor+(j+1)*rise
    fill(stone,s*t,s*(t-run-.002),h-rise-.061,h,near-.011,far+.016)
    f.box(plinth,s*(t+.003),h-.048,ax,.019,.036,w)
    detail(true)
    for(const d of [.037,.081])f.box(sill,s*(t-d),h-.004,ax,.02,.016,w-.11)
    detail(false)
   }
   fill(stone,s*(turn+landing),s*turn,floor-.073,floor+count*rise,near,far)
   fill(stone,s*lip,s*head,floor-.031,storey,near,far)
   f.ground(s*(head+lip)*.5,ax,head-lip+.015,w,storey)
   f.ground(s*(head+foot)*.5,ax,foot-head,w,(x,z)=>{
     const q=foot-abs(f.local(x,z)[0])
     return floor+rise*min(2*count,max(0,min(count,ceil(q/run))+max(0,ceil((q-count*run-landing)/run))))
   })
   for(let v of [near-.167,far+.167]){
    side(lip-.02,foot+.097,v,.325,-.1,5.564)
    for(const [a,t,h0,h1] of [[foot,turn+landing,floor,floor+count*rise],
      [turn+landing,turn,floor+count*rise,floor+count*rise],[turn,head,floor+count*rise,storey],[head,lip,storey,storey]]){
     f.beam(panel,[s*a,h0+.326,v],[s*t,h1+.326,v],.326,1.513)
     f.beam(steel,[s*a,h0+1.121,v],[s*t,h1+1.121,v],.363,.105)
     if(a===foot||a===turn){
      f.beam(shadow,[s*a,h0-.209,ax],[s*t,h1-.209,ax],w,.37)
      f.face(graphite,[[s*a,-.041,v],[s*t,-.041,v],[s*t,h1-.29,v],[s*a,h0-.29,v]],[0,0,v<near?-1:1])
     }
    }
    f.box(iron,s*foot,.648,v,.091,1.17,.364)
   }
  }
  // Dark soffit, metal fascia and the rectangular aperture in the centre.
  for(const [u,v,w,d]of [[-7.6,4.88,5.8,9.673],[7.6,4.88,5.8,9.673],[0,1.223,9.41,2.405],[0,8.408,9.412,2.648]]){
   f.box(graphite,u,10.037,v,w,.734,d)
   f.box(ink,u,9.696,v,w,.146,d)
   f.box(iron,u,10.467,v,w,.124,d)
  }
  for(let j=-48;j<=48;j++){
   const u=j*.214
   if(abs(u)>4.66)f.box(steel,u,9.629,4.86,.049,.084,9.523)
   else{
    f.box(steel,u,9.632,1.219,.049,.081,2.379)
    f.box(steel,u,9.632,8.354,.049,.081,2.536)
   }
  }
  for(let j=-19;j<=19;j++)f.box(iron,j*.237,10.345,4.765,.095,.216,4.785)
  f.box(ink,0,9.799,9.725,21.058,.204,.158)
  for(let j=-5;j<=5;j++)f.box(steel,j*1.909,10.186,9.762,1.884,.561,.127)
  for(const u of [-6.95,0,6.95]){
   for(const v of [1.787,8.232])f.box(strip,u,9.581,v,.096,.058,1.246)
   if(u)f.box(strip,u,9.58,4.72,.096,.058,2.669)
  }
  for(let s of [-1,1]){
   f.box(ink,s*7.892,6.952,5.684,.403,5.735,.431)
   f.box(steel,s*7.896,4.561,5.678,.521,.651,.553)
   block(b,f,s*7.892,5.684,.512,.553,4.011,9.869)
  }
  const link=(a,j,t,k)=>[f.p(a,j),f.p(t,k)]
  b.groundLinks=[link(-foot-1.431,ax,foot+1.431,ax),link(-6.482,1.62,6.482,1.62),
   link(-6.482,4.614,6.482,4.614),...[-5.536,0,5.536].map(u=>link(u,1.53,u,5.666))]
 }
 return b=>{
  b.collision=[b.poly]
  if(b.id==='HX-OLD-3')entrance(b)
  else if(b.id==='HX-OLD-4')bridge(b)
  else side(b,b.id==='HX-OLD-1'?-1:1)
  detail(false)
 }
}
