// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | ff0b3adc4a6bdaf4
// 河西行政楼及国际交流中心。五座楼体、裙房和两处天井共享正门的轴向。
// I38 locates the roof returns, SCHOOL0 and I42 constrain opposite fronts.
import {glazing,indoorFinish,tube,plantPot,entranceLeaves} from './rooms.js'
const {PI,sin,cos,ceil,max,min,abs,round,hypot}=Math
const both=[-1,1],ink=0x272c2d,silver=0xb4b7b0,dark=0x414645,white=0xe3e1da
const copper=0x846354,reed=0x684b43,linen=0xb2ab98,wood=0x82593a,trim=0x6a6c6a
const F=.17
export function exchangeCentre(map,kit,{Frame,block,finish,seedOf,detail,stone,concrete,duct}){
 const names=new Set(['HX-INT','HX-VISIT'])
 const bodies=map.buildings.filter(b=>names.has(b.group)||b.id==='HX-VISIT')
 if(!bodies[0]?.surveyFrame)return ()=>{}
 const [x,z,bearing]=bodies[0].surveyFrame
 const origin=new Frame({x,z,a:-bearing*PI/180})
 const parts=bodies.flatMap(b=>b.volumes)
 const panel=glazing(kit),light=tube(kit)
 const warm=indoorFinish(kit,'河西接待厅',`
  float ring=pow(max(0.,sxN.y),2.);
  outgoingLight+=diffuseColor.rgb*(.094+sxNight*(.235+.086*ring))*vec3(1.,.881,.729);
 `)
 const cloth=indoorFinish(kit,'交流中心纱帘',`
  float x=dot(sxP.xz,vec2(-.76302,.64638));
  float fold=sin(x*31.41+sin(x*7.931)*1.31)*.058+cos(x*15.7)*.056;
  float ebb=1.-smoothstep(.05,.35,fwidth(x));
  outgoingLight+=diffuseColor.rgb*(.277+.181*(1.-sxNight)+fold*ebb);
 `)
 const stoneTile=finish('granite','行政楼水磨石',4.1,`
  vec2 world=vec2(dot(sxP.xz,vec2(.64638,.76302)),dot(sxP.xz,vec2(-.76302,.64638)));
  vec2 g=world/vec2(1.17,.613);
  vec2 d=abs(fract(g+.5)-.5);
  vec2 j=1.-smoothstep(vec2(0.),vec2(.003,.006)+fwidth(g)*.64,d);
  float worn=smoothstep(.135,.78,length(fwidth(g)));
  float t=fract(sin(dot(floor(g),vec2(51.79,43.79)))*719.724);
  diffuseColor.rgb=mix(vec3(.417,.419,.397),diffuseColor.rgb,.262)*mix(1.-.073*t-.216*max(j.x,j.y),.947,worn);
 `,0xd9dad6)
 const cladding=finish('concrete','交流中心古铜色铝板',4.3,`
  float noise=sin(sxP.y*27.57)*.006;
  diffuseColor.rgb=mix(vec3(.182,.099,.073)+noise,diffuseColor.rgb,.12);
 `,0x947268)
 if(cladding?.isMaterial){cladding.metalness=.279;cladding.roughness=.381}
 const matt=finish('concrete','行政楼灰铜色金属板',4.6,`
  diffuseColor.rgb=mix(vec3(.114,.092,.086),diffuseColor.rgb,.079);
 `,0x836f63)
 if(matt?.isMaterial){matt.roughness=.48;matt.metalness=.167}
 const pair=(a,b)=>(a+b)*.5
 const solid=(b,p,x,z,w,d,h,lo=0)=>block(b,p,x,z,w,d,lo,h)
 function surfaces(vol,visit){
  const [x,z,X,Z]=vol
  const edge=(i,k,l,r,sign,key)=>{
   let rest=[[l,r]]
   for(const q of parts){
    if(q===vol||abs(q[sign>0?i:i+2]-k)>.002)continue
    const a=q[1-i],c=q[3-i]
    rest=rest.flatMap(([m,n])=>a<n&&c>m?[[m,min(n,a)],[max(m,c),n]]:[[m,n]])
   }
   for(const [a,c]of rest)if(c-a>.045){
    const s=pair(a,c)
    visit(origin.sub(i?s:k,i?k:s,c-a,0,i?(sign>0?0:PI):sign*PI/2),key)
   }
  }
  edge(0,x,z,Z,-1,'W')
  edge(0,X,z,Z,1,'E')
  edge(1,z,x,X,-1,'N')
  edge(1,Z,x,X,1,'S')
 }
 function glazingBay(p,lo,hi,n,rng,depth=.044,split=true){
  if(n<1||p.w<.533)return
  const w=p.w/n
  kit.roomFace?.(p.a)
  for(let j=0;j<n;j++){
   const u=w*(j-(n-1)/2)
   p.box(rng(j,round(lo*10))<.153?'lit':'glass',u,pair(lo,hi),depth,w-.079,hi-lo,.092)
   p.box(ink,u-w*.5,pair(lo,hi),depth+.039,.085,hi-lo+.039,.168)
   detail(true)
   if(split)p.box(ink,u,pair(lo,hi),depth+.058,.041,hi-lo,.093)
   p.box(ink,u,hi-.656,depth+.071,w,.056,.114)
   detail(false)
  }
  kit.roomFace?.(null)
  for(const y of [lo,hi])p.box(dark,0,y,depth+.079,p.w,.098,.154)
 }
 function regular(p,H,rng,id,hotel=false,closed=false){
  const n=max(1,round(p.w/(hotel?4.073:4.294))),w=p.w/n
  const unit=(H-.478-7.93)/3
  p.box(0x3d4442,0,H/2,-.136,p.w,H,.248)
  if(p.w<1.74){p.box(matt,0,H/2,.08,p.w,H,.228);return}
  p.box(concrete,0,.239,.069,p.w,.477,.274)
  glazingBay(p,.394,3.903,n,rng)
  glazingBay(p,4.31,7.685,n,rng,.12)
  p.box(stone,0,4.115,.147,p.w,.503,.511)
  p.box(trim,0,7.777,.279,p.w,.334,.773)
  if(unit<1){p.box(ink,0,H+.02,.245,p.w+.132,.101,.852);return}
  if(closed){
   // The red return visible above the hotel approach has no tall panes.
   p.box(cladding,0,pair(H,7.77),.249,p.w,H-7.77,.576)
   detail(true)
   for(let j=0;j<=18;j++)p.box(0x56372f,(j/18-.5)*p.w,pair(H,7.77),.54,.022,H-7.77,.046)
   for(let j=1;j<=6;j++)p.box(0x523832,0,7.77+j*(H-7.77)/7,.54,p.w,.021,.04)
   detail(false)
   p.box(ink,0,H+.07,.246,p.w+.126,.097,.841)
   return
  }
  for(let i=0;i<3;i++)glazingBay(p,7.946+i*unit,7.914+(i+1)*unit,n,rng,.233)
  for(let i=0;i<=n;i++){
   const u=w*(i-n/2),edge=!i||i===n
   p.box(stone,u,2.083,.221,edge?.22:.386,3.986,.512)
   p.box(hotel?cladding:matt,u,pair(7.89,H-.31),.396,edge?.212:hotel?.671:.33,H-8.2,.632)
   if(!edge&&i%3===1)p.box(ink,u+.29,H/2+3.791,.574,.068,H-8.21,.307)
  }
  for(let i=0;i<3;i++)p.box(0x413c38,0,7.937+unit*i,.265,p.w,.108,.254)
  p.box(hotel?cladding:matt,0,H-.216,.265,p.w,.435,.724)
  p.box(ink,0,H+.07,.246,p.w+.126,.097,.841)
 }
 function roof(q,index){
  const [x,z,X,Z,H,type]=q,w=X-x,d=Z-z
  const t=origin.sub(pair(x,X),pair(z,Z),w,d)
  t.box(0x555858,0,H-.197,0,w,.304,d)
  t.box(0xb0a99c,0,H-.04,0,w-.014,.062,d-.014)
  const strip=['middle','eastLink','hotel','office','northEast','westLink'].includes(type)
  for(let k of both){
   t.box(matt,k*(w/2-.098),H+.097,0,.203,.444,d)
   t.box(0x595854,0,H+.088,k*(d/2-.098),w,.432,.203)
   if(strip){
    t.box(0x847c71,0,H+.033,k*(d/2-1.08),w-1,.114,.681)
    t.box(0x726d67,k*(w/2-1.08),H+.041,0,.696,.129,d-1.18)
   }
  }
  for(const [i,len]of [w,d].entries())for(let k=1;k<ceil(len/4.27);k++){
   const v=len*(k/ceil(len/4.27)-.5)
   t.box(0x655e5a,i?0:v,H+.003,i?v:0,i?w-.14:.053,.018,i?.053:d-.14)
  }
  if(strip){
   const sideways=w>d
   const a=sideways?t.sub(0,0,d,w,PI/2):t
   const span=max(d,w),g=min(w,d)
   const pipe=type==='hotel'||type==='westLink'?0xac5831:0xb5b3ad
   a.box(0x383839,-g*.22,H+.138,0,.833,.254,span*.586)
   for(let j of both)a.box(pipe,-g*.22+.183*j,H+.349,0,.286,.237,span*.588)
   const m=type==='hotel'?4:type==='middle'?3:2
   for(let j=0;j<m;j++){
    const v=(j-(m-1)*.5)*4.226
    duct(a,-g*.22,H+.026,v)
    a.box(pipe,-g*.085,H+.311,v,3.489,.233,.341)
   }
   if(['middle','eastLink','northEast'].includes(type)){
    a.box(0x756b61,g*.199,H+.324,-span*.28,4.01,.677,4.346)
    a.box(0xb1aea4,g*.199,H+.724,-span*.28,4.15,.119,4.522)
   }
  }
 }
 // Model the door, sidelights and the rooms behind them separately. The
 // broad lobby glass has no backing plate, including the courtyard side.
 function curtain(b,p,width,h,gate=0,base=F){
  const H=h-base
  const doorH=3.31
  const zone=(l,r,y,Y,n)=>{
   if(r-l<.01||Y-y<.04)return
   const step=(r-l)/n
   for(let j=0;j<n;j++)p.box(panel,l+(j+.5)*step,pair(y,Y),.064,step-.033,Y-y-.049,.039)
   for(let j=0;j<=n;j++)p.box(ink,l+step*j,pair(y,Y),.084,.057,Y-y,.18)
   for(let t of [y,Y])p.box(ink,pair(l,r),t,.094,r-l,.077,.151)
  }
  const half=width/2,edge=gate*.5,D=base+doorH
  for(const s of both){
   const mid=(half+edge)*s/2
   const n=max(1,round((half-edge)/1.62))
   zone(mid-(half-edge)/2,mid+(half-edge)/2,base,min(D,h),n)
   p.box(trim,mid,base+.12,.101,half-edge,.244,.113)
   solid(b,p,s*(width+gate*.5)/4,.003,(width-gate*.5)*.5,.227,h,base-.122)
  }
  if(gate){
   for(const s of both){
    p.box(panel,s*gate*.373,pair(base,D),.089,gate*.247,doorH-.086,.039)
    p.box(silver,s*gate*.25,pair(base,D),.09,.083,doorH,.11)
    p.box(dark,s*gate*.502,pair(base,D),.117,.116,doorH,.15)
   }
   p.box(0x444a49,0,D-.021,.172,gate+.145,.208,.482)
   p.box(0x222625,0,D+.101,.44,.289,.132,.156)
   p.box(0x749993,0,D+.106,.523,.146,.037,.013)
   p.box(0x4b5050,0,base+.004,.112,gate*.7,.019,1.317)
   for(let j=-8;j<=8;j++)p.box(0x6c7071,0,base+.016,.113+j*.07,gate*.67,.012,.023)
   solid(b,p,0,.035,gate,.271,h,D-.1)
   entranceLeaves(kit,p,gate,base,doorH)
   const path=[p.p(0,2.42),p.p(0,-2.67)]
   ;(b.groundLinks??=[]).push(path)
  }
  const rows=ceil((h-D)/1.95)
  for(let i=0;i<rows;i++)zone(-half,half,D+i*(h-D)/rows,D+(i+1)*(h-D)/rows,max(1,round(width/1.614)))
 }
 function pot(b,p,x,z,h,palm=false){
  const t=p.sub(x,z)
  const r=h*.153
  p.cyl(0x53514b,x,F+r*.657,z,r*.757,r*.663,r*1.31)
  p.cyl(0x988f7a,x,F+r*1.31,z,r*.8,r*.782,.056)
  p.cyl(0x443525,x,F+r*1.344,z,r*.703,r*.716,.063)
  plantPot(kit,t,0,F+r*1.31,0,h,0x4b703c,palm,2*x+z)
  solid(b,p,x,z,r*1.55,r*1.55,h*.735)
 }
 function seats(b,p,n,col){
  const w=n*.861
  p.box(wood,0,F+.167,0,w-.263,.251,.762)
  p.box(col,0,F+.562,-.33,w,.72,.209)
  for(let s of both)p.box(col,s*(w/2+.031),F+.377,0,.154,.56,.914)
  for(let j=0;j<n;j++){
   const u=(j+.5-n/2)*.861
   p.box(col,u,F+.348,.066,.847,.197,.761)
   p.box(col,u,F+.679,-.24,.849,.49,.151)
   detail(true)
   p.box(0xafa68e,u,F+.398,.454,.843,.011,.015)
   detail(false)
  }
  solid(b,p,0,0,w+.167,.932,F+.947)
  p.cyl(0x443428,0,F+.221,1.403,.284,.221,.405)
  p.cyl(0xaa8460,0,F+.456,1.403,.546,.527,.078,22)
  p.box(0xe5ded4,-.128,F+.523,1.34,.203,.052,.307,.37)
  p.cyl(white,.208,F+.548,1.48,.062,.048,.093)
  solid(b,p,0,1.403,1,1,F+.494)
 }
 function counter(b,p,w,hotel){
  const tone=hotel?0x835b42:0x6b7770
  p.box(ink,0,F+.07,0,w-.124,.128,.837)
  p.box(tone,0,F+.522,0,w,.912,.915)
  p.box(0xe1dacc,0,F+1.01,.013,w+.104,.128,1.033)
  p.box(light,0,F+.912,.461,w-.143,.027,.033)
  p.box(0xc6ac81,0,F+.318,.462,w,.028,.021)
  for(let j of [-1,0,1]){
   p.box(0x4f5352,j*1.674,F+1.107,.017,.29,.062,.254)
   p.box(dark,j*1.674,F+1.258,.029,.089,.311,.077)
   p.box(ink,j*1.674,F+1.426,.034,.632,.378,.078)
   p.box(0x5c889b,j*1.674,F+1.43,-.008,.588,.343,.024)
   p.box(ink,j*1.674,F+1.093,-.374,.444,.029,.162)
   p.cyl(trim,j*1.674,F+.283,-1.061,.047,.062,.55)
   p.box(0x343c3b,j*1.674,F+.473,-1.061,.482,.112,.461)
   p.box(0x353c3b,j*1.674,F+.824,-1.283,.463,.531,.089)
  }
  p.box(0x715d48,0,F+1.183,.383,.836,.196,.049)
  p.sign(hotel?'服务台':'咨询',0,F+1.184,.418,.672,.157,'#f6eddb',null)
  solid(b,p,0,-.4,w+.084,1.85,F+1.466)
 }
 function pendant(p,x,z,h,drop,r){
  p.cyl(ink,x,h-drop/2,z,.014,.014,drop)
  p.cyl(0x906e48,x,h-drop,z,r,r*.896,.283,20)
  p.cyl(light,x,h-drop-.152,z,r*.88,r*.8,.069,20)
 }
 function hall(b,p,w,d,h,hotel){
  const mid=-d/2
  p.box(stoneTile,0,F-.137,mid,w,.274,d+.024)
  p.ground(0,mid,w+.047,d+.208,F+.005)
  kit.paint?.(warm)
  p.box(0xe2d9cc,0,h+.088,mid,w+.02,.173,d)
  for(let s of both){
   p.box(hotel?0xd6c6ae:0xdfddd6,s*(w/2-.091),h/2,mid,.243,h,d)
   p.box(0x504437,s*(w/2-.222),F+.114,mid,.045,.228,d)
   p.box(0xb6a284,s*(w/2-.237),4.01,mid,.133,.345,d)
   solid(b,p,s*(w/2-.093),mid,.282,d,h)
   for(let j=1;j<4;j++){
    if(!hotel&&j===2&&s<0)continue
    p.box(hotel?0x8b684b:0xb3b1a7,s*(w/2-.278),h/2,-j*d/4,.218,h,.431)
    p.box(0x7d715b,s*(w/2-.411),2.731,-j*d/4,.129,.724,.153)
    p.box(light,s*(w/2-.46),2.718,-j*d/4,.07,.57,.105)
   }
   p.box(0x5f6a66,s*w*.288,F+.006,mid,.113,.013,d)
   p.box(0x705c49,s*w*.321,h-.086,mid,.869,.24,d)
   p.box(light,s*w*.321,h-.213,mid,.072,.028,d-.726)
  }
  for(let j=-5;j<=5;j++)p.box(hotel?0x735444:0xa29987,0,h-.095,mid+d*j/11,w*.56,.186,.085)
  for(let k of [-1,0,1])for(let j of [-1,0,1])pendant(p,k*1.617,mid+j*1.64,h,hotel?1.75+.831*cos(k*1.56)*cos(j*1.56):1.219,.277)
  if(hotel){
   p.box(0xb79b76,0,h/2,-d+.121,w,h,.269)
   p.box(0x835c43,0,3.116,-d+.316,9.157,6.37,.235)
   for(let j=-8;j<=8;j++)p.box(0x976f4c,j*.507,3.381,-d+.444,.087,6.748,.08)
   p.box(0x493427,0,3.006,-d+.531,7.29,2.187,.112)
   p.sign('雷迪森维嘉酒店',0,3.224,-d+.606,5.31,.574,'#dfc598',null)
   p.sign('VEEGLE   BY   LANDISON',0,2.597,-d+.606,4.617,.263,'#dfc598',null)
   solid(b,p,0,-d+.246,w,.457,h)
   counter(b,p.sub(0,-d+2.975),7.128,true)
   for(let s of both){
    seats(b,p.sub(s*(w*.5-1.106),-4.914,0,0,-s*PI/2),3,s<0?0x628180:0x896452)
    seats(b,p.sub(s*(w*.5-1.106),-9.953,0,0,-s*PI/2),2,0x816855)
    pot(b,p,s*(w*.5-.957),-1.309,2.19,true)
    pot(b,p,s*4.657,-d+1.63,2.343)
   }
  }else{
   counter(b,p.sub(-w/2+2.032,-d*.52,0,0,PI/2),5.6,false)
   const west=p.sub(-w/2+.299,-d*.52,0,0,PI/2)
   west.box(0x3a4d50,0,2.587,0,6.197,1.582,.261)
   west.sign(d<10?'访客中心':'行政服务中心',0,2.746,.153,3.837,.432,'#f7efe1',null)
   west.sign('绍  兴  大  学',0,2.239,.153,2.789,.25,'#d0c1a4',null)
   for(let j of both){
    seats(b,p.sub(w/2-1.064,mid+3.089*j,0,0,-PI/2),3,0x5b6b6a)
    pot(b,p,-w/2+.975,mid+j*min(5.634,d/2-1.18),1.726,true)
   }
  }
  kit.paint?.()
 }
 function hotelFront(b,p,H,rng){
  const mid=p.w*.5
  const m=8.5-pair(-25.164,43.853),depth=3.38,span=18.979
  const bay=p.w/17
  // Each upper bay has a recessed opening, separate shades and a low spandrel.
  p.box(0x34383a,0,pair(7.7,H),-.244,p.w,H-7.7,.418)
  const pitch=(H-8.365)/3.254
  for(let i=0;i<=17;i++){
   const x=bay*(i-8.5)
   p.box(cladding,x,pair(7.786,H-.22),.217,i===0||i===17?.48:.931,H-8.006,.864)
   p.box(0x503733,x+.028,pair(7.91,H-.16),.691,.018,H-8.07,.034)
   if(i===17)continue
   const u=x+bay/2,w=bay-1.027
   for(let k=0;k<3;k++){
    const unit=k<2?pitch:pitch*1.254
    const base=7.878+pitch*k,Y=base+unit*.5
    const f=p.sub(u,0,w,0)
    const t=rng(i,k),g=t<.174
    f.box(0x496065,0,base+.363,.036,w,.767,.185)
    f.box(ink,0,base+.759,.166,w,.06,.152)
    f.box(g?'lit':'glass',0,Y+.274,.019,w,unit-.921,.069)
    // Narrow openings in the folds let the dark rooms show through.
    const gap=t<.156?.922:t>.782?.494:.042+rng(i,10+k)*.188
    const offset=(rng(i,19+k)-.5)*min(gap,1-gap)*w*.735
    detail(true)
    for(const s of both){
     const a=offset+s*gap*w*.5,A=s*(w/2-.055)
     const width=abs(a-A)
     const tint=g?0xdec195:k===2?0xe0e1d6:rng(k,i)<.33?0xb3c5bc:0xc9c5ac
     kit.paint?.(cloth)
     f.box(tint,pair(A,a),Y+.176,.09,width,unit-1.111,.031)
     for(let n=1;n<=3;n++)f.box(0x74776b,a+(A-a)*n/4,Y+.176,.115,.026,unit-1.09,.023)
    }
    kit.paint?.()
    detail(false)
    f.box(panel,0,Y+.291,.159,w-.076,unit-.937,.038)
    for(let j of [-.5,-.279,.248,.5])f.box(ink,w*j,Y+.227,.229,.057,unit-.621,.171)
    f.box(ink,0,base+unit-.613,.216,w,.056,.163)
    f.box(0x394343,0,base+unit-.093,.223,w,.175,.243)
   }
  }
  p.box(cladding,0,H-.32,.269,p.w+.787,.409,1.418)
  p.box(0x503632,0,H+.039,.247,p.w+.887,.094,1.476)
  // Ground return and high glass lobby under the copper canopy (I42).
  const start=-mid+4.34*bay
  const yRoof=7.931,gate=p.sub(m,depth,span,0)
  const wall=(a,c)=>{
   if(c-a<.06)return
   const q=p.sub(pair(a,c),depth,c-a,0)
   q.box(dark,0,3.94,-.166,c-a,7.874,.312)
   for(let k=0;k<2;k++){
    glazingBay(q,.32+3.811*k,3.938+3.811*k,round(q.w/3.74),rng,.029,true)
    q.box(0x394344,0,3.69+3.831*k,.076,q.w,.418,.131)
   }
   // Sheers on the lower level, with some windows open to the tables.
   const n=round(q.w/3.74),w=q.w/n
   kit.paint?.(cloth)
   for(let j=0;j<n;j++){
    const a=(j+.5-n/2)*w,q0=(rng(j+1,n)<.35?.251:.827)
    for(let s of both){
     const d=w*q0*.45,t=a+s*(w*.5-.089-d*.5)
     q.box(0x73a1a9,t,1.813,.145,d,2.627,.038)
     q.box(panel,t,1.811,.193,d+.029,2.641,.034)
     q.box(0x385666,t,3.183,.142,d,.087,.051)
    }
   }
   kit.paint?.()
   q.box(0x373733,0,.199,.126,q.w,.383,.292)
   for(let x of both)q.box(cladding,x*(c-a-.284)/2,3.886,.087,.475,7.798,.329)
   solid(b,q,0,-depth/2,c-a,depth+.183,7.84)
  }
  wall(start,m-span/2)
  wall(m+span/2,mid)
  const q=p.sub(pair(start,-mid),0,start+mid,0)
  q.box(stone,0,3.95,0,q.w,7.9,.881)
  for(let k=0;k<6;k++){
   const x=(k-2.5)*q.w/6
   q.box(ink,x,2.074,.443,1.321,3.222,.161)
   q.box('glass',x,2.077,.532,1.211,3.113,.057)
   q.box(ink,x,2.983,.617,1.26,.068,.187)
  }
  glazingBay(q,5.686,7.693,7,rng,.53)
  q.box(0x8a867d,0,5.41,.49,q.w,.307,.326)
  const eave=p.sub(pair(start,mid),0,mid-start,0)
  eave.box(cladding,0,yRoof-.107,2.91,eave.w+.748,.329,6.443)
  eave.box(0x634236,0,yRoof+.092,2.91,eave.w+.851,.089,6.539)
  eave.box(copper,0,yRoof-.335,6.115,eave.w+.776,.144,.14)
  detail(true)
  for(let j=0;j<=34;j++){
   const x=(j/34-.5)*eave.w
   eave.box(reed,x,yRoof+.143,2.83,.032,.041,6.362)
   eave.box(0x453730,x,yRoof-.283,4.834,.087,.043,2.497)
   if(j%2)eave.cyl(light,x,yRoof-.323,5.196,.106,.093,.035)
  }
  detail(false)
  for(let s of both){
   const q=p.sub(s<0?start:mid,depth/2,depth,0,s*PI/2)
   q.box(dark,0,3.879,0,depth,7.76,.248)
   glazingBay(q,.477,3.759,2,rng,.191)
   glazingBay(q,4.002,7.718,2,rng,.191)
  }
  hall(b,gate,span,14.7,7.512,true)
  curtain(b,gate,span,7.538,4.91)
  // A curved bronze vestibule with a double clear opening. Keep a straight,
  // usable centre passage to the reception desk.
  gate.cyl(0x6e5342,0,4.096,.97,4.61,4.534,.297,48)
  gate.cyl(0x9a7953,0,3.911,.97,4.509,4.509,.073,48)
  gate.cyl(0x393832,0,3.788,.97,2.575,2.547,.217,40)
  for(let s of both){
   for(let j=0;j<=12;j++){
    const a=j*.751/6-.401
    const x=2.42*cos(a)*s,z=2.42*sin(a)+1.189
    gate.cyl(0x958266,x,1.96,z,.035,.036,3.516,9)
    if(j<12){
     const A=a+.751/6
     gate.beam(panel,[x,1.955,z],[s*2.42*cos(A),1.955,2.42*sin(A)+1.189],.041,3.479)
    }
    if(j%2===0)solid(b,gate,x,z,.263,.282,3.747)
   }
   for(let j=1;j<7;j++){
    const a=s*(j-.5)*.217
    gate.cyl(light,sin(a)*3.862,3.864,.97+cos(a)*3.862,.078,.092,.048)
   }
  }
  gate.box(0x352e2b,0,4.412,5.432,5.266,.76,.186)
  gate.sign('雷迪森维嘉酒店',0,4.43,5.556,4.701,.498,'#f1dbb2',null)
  // Seal the side volumes and the space above this double-height foyer.
  const center=p.sub(m,-(21.84+14.7-depth)/2,0,0)
  solid(b,center,0,0,span,21.84-14.7+depth,H)
  for(let i of both){
   const e=i*mid,t=m+i*span/2
   solid(b,p,pair(e,t),-10.92,abs(e-t),21.84,H)
  }
  solid(b,p,m,pair(-21.84,depth),span,21.84+depth,H,7.5)
  const terrace=p.sub(m,4.293)
  terrace.box(stoneTile,0,.035,0,span+.38,.261,8.67)
  terrace.ground(0,0,span+.478,8.68,F+.003)
  for(let j of [-3,-2,-1,1,2,3]){
   const u=j*2.696
   terrace.cyl(0x363c3e,u,.49,4.166,.112,.119,.7)
   terrace.cyl(silver,u,.758,4.166,.116,.116,.048)
   solid(b,terrace,u,4.166,.257,.262,.868)
  }
 }
 // The service panels in this facade and in the west canopy share
 // the panel datum with the two automatic leaves in the floor plan.
 function entranceLink(b,n,code){
  return kit.floorPlans?.buildings?.find(q=>q.id===b.id)?.levels[n-1]?.links?.find(
   e=>e.code===b.id+'-'+n+'-'+code
  )
 }
 function officeFront(b,H,rng){
  const p=origin.sub(78.513,pair(-25.426,15.96),41.386,0,PI/2)
  const w=p.w,n=8,d=w/n
  p.box(0x3a4446,0,H/2,-.17,w,H,.307)
  const first=7.681,pitch=(H-first-.342)/3
  for(let i=0;i<3;i++){
   const y=first+pitch*i
   glazingBay(p,y+.071,y+pitch-.099,n*2,rng,.168)
   for(let j=0;j<2*n;j++){
    const x=(j+.5-n)*d*.5
    p.box(0x3a5055,x,y+.434,.244,d*.5-.035,.821,.128)
    if(j%2===0)p.box(ink,x,y+1.062,.244,d*.5,.045,.137)
    // Fabric and upper transom in the right wing of SCHOOL0. Between
    // the bronze fins, sash curtains close by different amounts.
    const s=j%2===0?1:-1,level=rng(j+35,i+111)
    const half=d*.5-.144,len=half*(level<.16?.862:level<.593?.395:.067)
    const pos=x+s*(len/2-half/2)
    const tint=level<.2?0xa7c0b8:level<.7?0x93acaf:0x97a298
    detail(true)
    kit.paint?.(cloth)
    p.box(tint,pos,y+pitch*.574,.245,len,pitch-.99,.035)
    kit.paint?.()
    p.box(panel,pos,y+pitch*.574,.281,len+.039,pitch-.99,.023)
    p.box(0x687477,x,y+pitch-.454,.269,half,.723,.023)
    p.box(panel,x,y+pitch-.455,.309,half,.723,.017)
    if((i===2&&j===8)||(i===0&&j===5)){
     for(let k=0;k<4;k++)p.box(0xdda375,x-.585,y+1.813+.04*k,.337,.061+k*.048,.04,.014)
    }
    detail(false)
   }
  }
  for(let y of [first,H-.177])p.box(matt,0,y,.412,w+.448,.369,1.107)
  for(let j=0;j<=n;j++){
   const x=(j-n*.5)*d,h=H-first-.232
   const W=j===0||j===n?.519:1.069
   p.box(matt,x,first+h/2,.488,W,h,.879)
   detail(true)
   for(let k of both)p.box(0x8b7762,x+k*(W*.5-.043),first+h/2,.935,.041,h,.047)
   for(let k=1;k<=2;k++)p.box(0x423931,x,first+pitch*k,.953,W,.036,.082)
   detail(false)
   if(j===n)continue
   for(let k of [-.25,0,.25]){
    p.box(ink,x+d*(k+.5),first+h/2,.322,.131,h,.494)
    p.box(0x786959,x+d*(k+.5),first+h/2,.59,.074,h,.116)
   }
  }
  const L=4.158
  p.box(stone,0,2.081,.116,w,4.148,.457)
  for(let j=0;j<15;j++){
   const x=(j-7)*w/15
   p.box(ink,x,1.951,.37,1.462,3.208,.148)
   p.box('glass',x,1.95,.452,1.299,3.033,.064)
   p.box(ink,x,2.765,.519,1.474,.065,.133)
  }
  glazingBay(p,L+.134,first-.216,20,rng,.096)
  p.box(white,0,L-.233,.378,w+.052,.533,.809)
  const stairBase=origin.sub(78.513,12.975,0,0,PI/2)
  const a=stairBase
  const step=.369,level=4.193,N=24,span=step*N,W=2.873,offset=2.112
  // The external stair and its gallery sit fully outside the ground lobby.
  const run=span+1.843
  const at=j=>j*step+(j>=12?1.843:0)
  const Y=j=>F+(level-F)*j/N
  const top=run+10.71
  a.box(stone,run+5.355,level-.274,offset,10.71,.528,W+.123)
  a.ground(run+5.355,offset,10.786,W+.147,level,true)
  solid(b,a,run+5.355,offset,10.71,W+.046,level-.21,level-.513)
  for(let k of [1.348,6.06,10.416]){
   a.box(stone,run+k,level/2,offset+.87,.33,level,.332)
   solid(b,a,run+k,offset+.87,.342,.341,level)
  }
  for(let j=0;j<N;j++){
   const x=at(j)+step*.5,h=Y(j+1)
   a.box(stone,x,h-.191,offset,step+.003,.38,W)
   a.box(0x77796e,x-step*.5+.038,h,offset,.024,.012,W)
   a.ground(x,offset,step+.009,W,h+.006,true)
   solid(b,a,x,offset,step,W,h-.213,h-.398)
  }
  const pad=12*step+.9215
  a.box(stone,pad,Y(12)-.219,offset,1.849,.431,W)
  a.ground(pad,offset,1.866,W,Y(12)+.004,true)
  solid(b,a,pad,offset,1.853,W,Y(12)-.215,Y(12)-.421)
  for(let [x,y,X,h] of [[0,F,12*step,Y(12)],[12*step,Y(12),at(12),Y(12)],[at(12),Y(12),run,level],[run,level,top,level]]){
   for(let s of both){
    if(x===run&&s<0)continue
    const z=offset+s*W/2
    a.beam(stone,[x,y+.238,z],[X,h+.238,z],.176,.992)
    a.beam(ink,[x,y+1.091,z],[X,h+1.091,z],.067,.068)
    const n=ceil((X-x)/.738)
    for(let j=0;j<n;j++){
     const k=(j+.5)/n,D=x+(X-x)*k,H=y+(h-y)*k
     a.box(0x4b5151,D,H+.942,z,.047,.303,.062)
     solid(b,a,D,z,(X-x)/n+.009,.156,H+1.093,H-.391)
    }
   }
  }
  a.box(stone,top,level+.438,offset,.201,.915,W+.122)
  solid(b,a,top,offset,.202,W+.121,level+1,level-.212)
  a.box(stoneTile,-1.217,F-.074,offset,2.437,.147,W+.107)
  a.ground(-1.217,offset,2.47,W+.164,F)
  for(let j of [run+2.157,top-2.688]){
   const e=entranceLink(b,2,j<run+3?'stairs':'gallery')
   if(e){
    // Align the opening to the plan. Keep the original reveal, wider
    // fixed light, centre mullion in the transom and stone threshold.
    const p=a.p(j,.466)
    const u=(e.c[0]-p[0])*e.u[0]+(e.c[1]-p[1])*e.u[1]
    const lintel=e.y+e.h+.025,head=level+3.236
    for(const s of both){
     const edge=u+s*(e.w*.5+.016),side=s*1.147
     const W=abs(side-edge),m=j+pair(edge,side)
     a.box(ink,m,pair(e.y,lintel),.466,W,lintel-e.y,.206)
     if(W>.108)a.box('glass',m,pair(e.y,lintel),.582,W-.096,lintel-e.y-.118,.056)
    }
    a.box(ink,j,pair(lintel,head),.466,2.294,head-lintel,.206)
    a.box('glass',j,pair(lintel,head),.582,2.061,head-lintel-.112,.056)
    a.box(ink,j,pair(lintel,head),.614,.061,head-lintel,.104)
    a.box(stone,j,e.y-.064,.519,2.812,.14,1.153)
    a.ground(j,.519,2.812,1.153,e.y+.006,true)
    continue
   }
   a.box(ink,j,level+1.6,.466,2.294,3.272,.206)
   a.box('glass',j,level+1.609,.582,2.061,3.069,.056)
   a.box(ink,j,level+1.6,.614,.061,3.178,.104)
   a.box(stone,j,level+.061,.519,2.812,.14,1.153)
  }
 }
 function eastEnd(b,p,H){
  p.box(matt,0,(H+7.86)*.5,.311,p.w,H-7.858,.951)
  p.box(0x2d3136,0,3.917,.034,p.w,7.866,.142)
  p.box(stone,0,1.96,.16,p.w,3.928,.413)
  glazingBay(p,4.18,7.793,6,seedOf('东翼'),.144)
  for(let i=-2;i<=2;i++){
   p.box(ink,i*2.39,1.994,.379,1.422,3.156,.134)
   p.box('glass',i*2.39,2,.472,1.267,3.021,.079)
  }
  for(let j=-7;j<=7;j++){
   const x=p.w*j/14
   p.box(j%4===0?0x52443b:0x483e38,x,(H+7.864)*.5,.805,.043,H-7.864,.05)
  }
  p.box(0x4f4743,0,H+.029,.34,p.w+.25,.143,1.136)
  p.box(0x83705f,0,7.823,.361,p.w+.24,.085,1.078)
  for(const [i,char]of [...'行政楼'].entries()){
   const u=1.803,y=H-1.811-1.741*i
   p.sign(char,u+.031,y-.039,.858,1.578,1.566,'#30221a',null)
   p.sign(char,u,y,.889,1.578,1.566,'#e1b289',null)
  }
 }
 function officeHall(b,p,H){
  const w=p.w,d=15.568,h=7.761
  hall(b,p,w,d,h,false)
  const inner=p.sub(0,-d,w,0,PI)
  for(let t of [p,inner]){
   curtain(b,t,w,h,6.01)
   t.box(0x6a6658,0,3.934,1.629,7.232,.24,3.378)
   t.box(0x4a4438,0,3.934,3.347,7.301,.318,.132)
   t.box(light,0,3.798,2.871,6.527,.038,.069)
   t.box(stoneTile,0,F-.138,2.369,w+.096,.275,4.75)
   t.ground(0,2.336,w+.13,4.816,F+.003)
   for(let i of both)pot(b,t,4.91*i,.933,1.624,true)
   t.box(0x2b3737,0,pair(H,h),-.114,w,H-h,.219)
   const pitch=(H-h-.355)/3
   for(let i=0;i<3;i++)glazingBay(t,h+.113+pitch*i,h-.013+pitch*(i+1),7,seedOf('行政中庭'+i),.071,false)
   t.box(0x504b45,0,H-.143,.094,w+.101,.332,.487)
  }
  for(let s of both)p.box(matt,s*(w*.5-.112),pair(H,h),-d/2,.267,H-h,d)
  p.sign('行政楼',0,3.953,3.428,2.526,.254,'#efddbd',null)
  solid(b,p,0,-d/2,w,d,H,h)
 }
 function visitor(b,p,w,d,h,rng){
  const front=p.sub(0,-d/2,w,0,PI)
  hall(b,front,w,d,4.238,false)
  curtain(b,front,w,4.238,4.641)
  front.box(stone,0,4.442,.569,w+.703,.549,1.891)
  front.box(0x50524f,0,4.729,.457,w+.914,.094,2.461)
  front.box(stone,0,2.196,-d,w,4.421,.203)
  front.box(0x71634a,0,4.058,1.523,3.68,.654,.116)
  front.sign('访客中心',0,4.073,1.594,2.133,.358,'#fff7e5',null)
  for(let s of both){
   front.box(stone,s*w*.5,h/2,-d*.5,.313,h,d+.026)
   front.box(stone,s*(w/2-.223),2.124,.419,.473,4.243,.576)
  }
  front.box(stone,0,.012,1.161,w+.014,.312,2.325)
  front.ground(0,1.161,w+.013,2.326,F+.002)
  solid(b,front,0,-d,w,.233,h)
  solid(b,front,0,-d/2,w,d,h,4.193)
 }
 function westEntry(b,p,H,rng){
  regular(p,H,rng,'westLink')
  const t=origin.sub(19.02,-25.164,10.557,0,PI)
  t.box(matt,0,3.827,2.449,11.476,.326,5.074)
  t.box(ink,0,3.816,5.018,11.553,.302,.181)
  t.box(panel,0,3.992,2.425,11.517,.044,4.881)
  for(let j=-5;j<=5;j++){
   t.box(trim,j*1.083,3.609,2.552,.047,.11,4.788)
   t.box(light,j*1.083,3.567,2.865,.031,.027,3.091)
  }
  for(let s of both)t.box(0x24302f,s*2.48,1.763,.55,.115,3.54,.33)
  t.box(stoneTile,0,.028,2.509,11.736,.241,5.157)
  t.ground(0,2.501,11.849,5.183,.147)
  const e=entranceLink(b,1,'canopy')
  if(e){
   // Preserve the glass side panels and the original head below the
   // canopy. The centre handles now travel with the two sliding leaves.
   const gap=e.w*.5+.015,edge=4.947/2,lintel=e.y+e.h+.026,top=3.616
   for(const s of both){
    const x=s*pair(gap,edge),width=edge-gap
    t.box(ink,x,pair(e.y,lintel),.454,width,lintel-e.y,.17)
    t.box('glass',x,pair(e.y,lintel),.574,width-.096,lintel-e.y-.174,.07)
    t.box(0x647273,x,1.147,.69,width,.099,.054)
    t.box(ink,s*1.183,pair(e.y,lintel),.637,.079,lintel-e.y,.123)
    solid(b,t,x,.347,width,.768,3.529)
   }
   t.box(ink,0,pair(lintel,top),.454,4.947,top-lintel,.17)
   t.box('glass',0,pair(lintel,top),.574,4.748,top-lintel-.114,.07)
   for(let j=-1;j<=1;j++)t.box(ink,j*1.183,pair(lintel,top),.637,.079,top-lintel,.123)
   return
  }
  t.box(ink,0,1.896,.454,4.947,3.44,.17)
  t.box('glass',0,1.897,.574,4.748,3.233,.07)
  t.box(0x647273,0,1.147,.69,4.791,.099,.054)
  for(let j=-1;j<=1;j++)t.box(ink,j*1.183,1.899,.637,.079,3.382,.123)
  for(let i of both)t.box(silver,i*.159,1.496,.741,.048,.896,.047)
  solid(b,t,0,.347,4.916,.768,3.529)
 }
 function court(b,east){
  const p=origin.sub(east?45.446:-.746,east?10.861:8.379)
  const size=east?26.826:23.831
  p.box(stoneTile,0,-.052,0,size+.881,.289,east?36.7:27.1)
  p.ground(0,0,size+.881,east?36.7:27.1,.096)
  for(let j of both){
   const u=east?j*7.513:-5.976,z=east?-.573:j*6.767
   const w=east?4.993:5.848,d=east?14.899:7.813
   p.box(0x615f55,u,.223,z,w,.348,d)
   p.box(0xb9b6ab,u,.423,z,w+.094,.12,d+.107)
   p.box(0x51422c,u,.49,z,w-.414,.065,d-.483)
   solid(b,p,u,z,w,d,.559)
   for(let i of [-1,0,1])plantPot(kit,p,u+.371*sin(i*4),.453,z+d*.263*i,i?1.722:3.973,i?0x46613b:0x456831,true,i*2)
   const q=p.sub(u+(east?-j:1)*w*.54,z,0,0,PI/2)
   const span=d*.636
   for(let i=-2;i<=2;i++)q.box(wood,0,.561,i*.081,span,.087,.068)
   for(let s of both)q.box(ink,s*span*.418,.324,0,.094,.478,.401)
   solid(b,q,0,0,span,.449,.571)
  }
  for(let j of [-1,1]){
   const x=east?j*9.722:6.093,z=east?j*12.739:j*9.375
   p.box(0x3b4946,x,.641,z,.178,1.135,.172)
   p.box(light,x,1.229,z,.138,.093,.134)
   p.box(0x485451,x,1.321,z,.205,.093,.205)
   solid(b,p,x,z,.199,.189,1.33)
  }
 }
 return b=>{
  const rng=seedOf(b.id)
  b.collision=[]
  for(const [index,q] of b.volumes.entries()){
   const [x,z,X,Z,H,id]=q
   const p=origin.sub(pair(x,X),pair(z,Z),X-x,Z-z)
   roof(q,index)
   if(id==='visitor'){
    visitor(b,p,p.w,p.d,H,rng)
    continue
   }
   if(id==='atrium'){
    officeHall(b,p.sub(p.w/2,0,p.d,0,PI/2),H)
    continue
   }
   if(id!=='hotel')solid(b,p,0,0,p.w,p.d,H)
   if(id==='office')officeFront(b,H,rng)
   if(id==='eastLink')court(b,true)
   if(id==='salon')court(b,false)
   surfaces(q,(e,side)=>{
    if(side==='E'&&(id==='northEast'||id==='office'))return
    if(side==='E'&&id==='eastLink')eastEnd(b,e,H)
    else if(id==='hotel'&&side==='W')hotelFront(b,e,H,rng)
    else if(id==='westLink'&&side==='N')westEntry(b,e,H,rng)
    else regular(e,H,rng,id,id==='hotel'||id==='westLink',id==='hotel'&&side==='S')
    const t=id==='eastLink'&&side==='E'?1.029:id==='office'?.466:.494
    if(!(id==='hotel'&&side==='W'))solid(b,e,0,t/2,e.w,t,H)
   })
   // Parapet reveals, incl. the walls over a lower adjacent wing.
   for(let i of both)for(let k of both){
    const e=p.sub(i<0?k*p.w/2:0,i<0?0:k*p.d/2,i<0?p.d:p.w,0,i<0?k*PI/2:k<0?PI:0)
    e.box(0x504c49,0,(H+7.751)*.5,-.289,e.w,H-7.751,.127)
   }
  }
 }
}

// Arrival court opposite the sports hall. Its paving, not the general verge
// planting, determines the edges of the parking bays and pedestrian spaces.
export function centreGarden(kit,map,env,{Frame,cars,finish,tree,shrub}){
 const data=map.buildings.find(b=>b.id==='HX-INT-1')
 if(!data?.surveyFrame)return
 const [x,z,alpha]=data.surveyFrame
 const root=new Frame(kit,x,z,-alpha*PI/180,env)
 const Y=.064,ht=.082,stone=0xa8a59e,paint=0xe6e0ce
 const occ=(q,w,d,y)=>kit.grounds.push({poly:[q.p(-w/2,-d/2),q.p(w/2,-d/2),q.p(w/2,d/2),q.p(-w/2,d/2)],height:y})
 const surface=(x,z,w,d,h=Y,mat='granite')=>{
  root.tile(mat,x,h,z,w,d)
  occ(root.sub(x,z),w,d,h+.001)
 }
 const seat=(x,z,dir)=>{
  const q=root.sub(x,z,dir)
  for(let j of both){
   q.box(ink,1.119*j,.289,0,.178,.426,.584)
   q.obs(1.119*j,0,.284,.64)
  }
  for(let k=-2;k<=2;k++)q.box(0x735438,0,.54,k*.13,2.874,.101,.114)
  q.obs(0,0,.36,.651)
  q.ao(0,0,3.52,1.71,.082)
 }
 const garden=(x,z,w,d,kind=0)=>{
  const q=root.sub(x,z)
  q.box(0x858580,0,.128,0,w,.167,d)
  q.tile('grass',0,.216,0,w-.29,d-.293)
  occ(q,w,d,.213)
  if(kind===0)return
  for(let k of both)for(let i=0;i<4;i++)shrub(q,k*(w*.5-.565),d*(i-1.5)*.24,.814,.739,k*1.77)
  for(let j of [-1,1])tree(q,j*w*.194,j*d*.286,kind===2?6.823:5.837,j<0?1:0)
 }
 // Recessed gravel strip, low freestanding letters and a row of six stools
 // opposite the curb, as visible from above in I38 and at eye level in I42.
 surface(-49.44,8.534,31.03,69.451,.05,'stone')
 surface(-69.964,7.532,10.012,66.493,Y)
 surface(-55.102,6.93,5.909,75.255,.064,'road')
 surface(-57.487,7.944,19.672,5.777,.067)
 surface(-43.154,17.237,7.881,53.157,ht,'stone')
 surface(-41.085,-17.45,12.045,16.33,ht)
 for(let u of [-52.19,-58.02]){
  for(let [a,b]of [[-28.12,4.55],[12.766,41.63]]){
   root.tile(0xc9c2b2,u,.074,pair(a,b),.114,b-a)
  }
 }
 function pair(a,b){return .5*(a+b)}
 for(let z of [-24.13,-15.139,-6.149,2.841,14.451,23.441,32.43,41.42]){
  for(let x of [-52.2,-58.032]){
   const t=root.sub(x,z)
   t.box(0x494f51,0,.083,0,.267,.042,.741)
   for(let k=-3;k<=3;k++)t.box(0x716e67,0,.105,.091*k,.245,.013,.031)
  }
 }
 const parked=[]
 for(let side of both){
  // All three gaps remain clear. The central gap is also a routing link.
  for(const [j,z]of [-25.23,-19.342,-13.454,-7.566,-1.678,17.711,23.599,29.487,35.375,41.263].entries()){
   const x=side<0?-59.619:-49.628
   const q=root.sub(x,z,PI/2)
   for(let k of both){
    q.tile(paint,0,.067,1.264*k,5.832,.047)
    q.tile(paint,2.911*k,.068,0,.048,2.568)
   }
   if(side<0&&(j===3||j===9)||side>0&&[0,2,3,4,6,8].includes(j))continue
   const r=q.sub(.113*cos(j),.106*sin(j*2.54),sin(j*6.77+side*3)*.034)
   if(![-1.39,0,1.39].every(a=>env.clear(...r.p(a,0),.993)))continue
   const c=(j*3+(side>0?1:2))%cars.length
   kit.parts?.parked?.(r,'exchange','car',0,0,j%5===2?0:PI)
   r.geo(cars[c],finish,0,.084,0,1,1,1,j%5===2?0:PI)
   for(let u of [-1.293,0,1.293])r.obs(u,0,.926,1.704).carAt=r.p(0,0)
   r.ao(0,0,6.137,3.532,.086)
   for(let k of both)for(let s of both)r.ao(k*1.4,s*.797,1.056,.669,.091)
   kit.parts?.end?.()
   parked.push(r.p(0,0))
  }
 }
 kit.exchangeCars=parked
 const sign=root.sub(-43.76,-14.376,-PI/2)
 sign.box(0x43403b,0,.221,0,12.311,.297,1.418)
 sign.box(0x574d40,0,.742,0,11.828,1.055,.222)
 sign.mark('雷 迪 森 维 嘉 酒 店',0,.883,.133,10.487,.644,'#f4ebce',null)
 sign.mark('VEEGLE    BY    LANDISON',0,.435,.138,9.912,.229,'#c2b284',null)
 for(let j=-6;j<=6;j++)sign.obs(.908*j,0,.46,1.28)
 for(let i of both){
  garden(-41.472,-14.796+3.684*i,2.64,5.782,1)
  garden(-64.157,8.69+20.751*i,5.131,17.786,1)
  garden(-72.311,8.74+15.42*i,4.93,15.942,0)
  for(let j of [-1,0,1])shrub(root,-72.234,8.74+15.42*i+j*3.948,1.387,.978,.541*j)
  const q=root.sub(-68.96,8.69+9.84*i)
  for(let j of [-1,0,1]){
   const z=1.767*j
   q.box(0x625c51,0,.231,z,1.19,.32,1.273)
   q.box(0xb8b1a1,0,.537,z,1.065,.323,1.029)
   q.obs(0,z,.667,.752)
   q.ao(0,z,1.88,1.873,.087)
  }
 }
 // The two narrow lawns in front of the administrative wing frame the
 // glass door. The public stair is outside the grass, alongside the wall.
 surface(88.944,6.67,21.66,52.88,Y,'stone')
 surface(86.527,-25.686,16.211,12.574,.059)
 for(let j of both){
  garden(86.095,-6.009+j*5.361,4.199,8.264)
  const q=root.sub(86.096,-6.032+j*5.37)
  for(let k of both)q.box(0xb3afa6,k*2.088,.209,0,.105,.054,8.267)
 }
 garden(85.027,-21.326,6.119,7.961,1)
 garden(92.469,9.1,2.919,11.028,1)
 for(const x of [82.474,88.663]){
  root.tile(0x6e6f68,x,.088,-7.47,.147,27.869)
  for(let j of [-1,0,1])root.tile(0xb5aa99,x,.088,21.052+j*1.037,.038,.992)
 }
 seat(86.182,4.147,0)
 seat(92.469,17.232,0)
 for(let z of [17.22,27.98])for(let x of [81.178,85.752]){
  root.box(0x49514f,x,.447,z,.205,.776,.205)
  root.box(env.glowMat,x,.816,z,.193,.094,.193)
  root.box(0x3c413d,x,.886,z,.263,.057,.268)
  root.obs(x,z,.171,1.01)
 }
 // Small shrubs at the bases of the trees in both light wells.
 for(let [index,q]of [root.sub(45.446,10.861),root.sub(-.746,8.379)].entries())for(let s of both){
  const east=index===0,[x,z]=east?[7.513*s,-.573]:[-5.976,s*6.767]
  for(let i=-2;i<=2;i++)for(let j of both)shrub(q,x+1.417*j,z+i*(east?2.333:1.043),.966,1.039,.541*i)
 }
}
