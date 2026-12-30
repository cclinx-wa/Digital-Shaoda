// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 9c6fad2bb6c971ce
// HD-OLD1. Look north from the grass strip. Local +v points back out of the entrance.
// Geometry beyond the thresholds and the two courtyard trees is estimated.
import * as T from './three.module.js'
import {tex} from './kit.js'
import {glazing,tube,indoorFinish} from './rooms.js'
const {PI,sin,cos,abs,max,min,hypot,round}=Math
const pair=[-1,1],half=PI*.5,fl=.384,high=3.822
const ash=0x626663,skirting=0x575c60,oak=0x684532,ledge=0xaaa89d,tray=0x558270
const off=0xe2ddce,ink=0x303636,grey=0x858780,stone=0xc2bfb0,brass=0x98754c
export function eastMuseum(b,kit,{Frame,block,finish,detail,slab,threshold,door,acUnit}){
 const [X,Z]=b.forecourt
 const p=new Frame({x:X,z:Z}),k=4.22,lip=k*3.5,edge=420.08-X,left=X-381.41,depth=Z+742
 const pane=glazing(kit),caseGlass=glazing(kit,true),light=tube(kit)
 const gray=finish('concrete','校史馆灰面',3.47,`
  vec2 p=vec2(abs(sxN.x)>.7?sxP.z:sxP.x,sxP.y);
  vec3 wash=mix(vec3(.255,.267,.275),diffuseColor.rgb,.114);
  float w=.015*sin(p.x*.167+p.y*2.9)+.011*cos(p.x*.82+p.y*2.651);
  float base=smoothstep(.17,2.,p.y);
  diffuseColor.rgb=(wash+w*.371)*(.87+.13*base);
 `,0x86898b)
 const pink=finish('concrete','门厅玫瑰石材',1.85,`
  float x=abs(sxN.x)>.74?sxP.z:sxP.x,t=sxP.y+.127*sin(3.127*x)+.226*sin(1.74*x+2.*sxP.y);
  float cloud=.036*cos(t*13.258+x*3.9)+.017*cos(7.5*x-11.62*t);
  float vein=sin(t*8.27+sin(t*13.+5.*x)*.147+sin(1.57*x));
  float mark=smoothstep(.92,.999,vein)*.071;
  float grout=smoothstep(.491,.499,abs(fract((sxP.y-.384)/.84)-.5));
  diffuseColor.rgb=mix(vec3(.596,.383,.314)+cloud-mark-.08*grout,diffuseColor.rgb,.171);
 `,0xd4ac99)
 const floor=finish('granite','校史馆浅米地砖',2.33,`
  vec2 p=(sxP.xz-vec2(404.9,-697.69))/vec2(.838,.838);
  vec2 w=fwidth(p);vec2 f=abs(fract(p+.5)-.5);
  vec2 line=smoothstep(vec2(.0009),.53*w+vec2(.005),f);
  float seam=min(line.x,line.y);
  float tint=.031*sin(dot(floor(p),vec2(46.57,17.261)));
  diffuseColor.rgb=mix(vec3(.735,.638,.503)+tint,diffuseColor.rgb,.116)*(.71+.29*seam);
 `,0xd7c6a7)
 const wood=finish('teak','校史馆橡木',1.65,`
  diffuseColor.rgb=mix(vec3(.229,.103,.045),diffuseColor.rgb,.33);
 `,0x83522c)
 function warm(m,s=.31){
  if(!m?.isMaterial)return
  const base=m.onBeforeCompile
  m.onBeforeCompile=(sh,r)=>{
   base.call(m,sh,r)
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*vec3(1.,.906,.786)*(${s}+.64*sxNight);
    #include <opaque_fragment>`)
  }
 }
 warm(pink,.253);warm(floor,.202);warm(wood,.256)
 if(floor?.isMaterial)floor.roughness=.273
 const painted=indoorFinish(kit,'校史馆',`
  float nearTruss=1.-smoothstep(.0,.69,abs(3.744-sxP.y));
  outgoingLight+=diffuseColor.rgb*vec3(1.,.889,.765)*(.289+.123*nearTruss+.69*sxNight);
 `)
 const stop=(q,x,z,w,d,h=high,bottom=-.15)=>block(b,q,x,z,w,d,bottom,h)
 const wall=(q,m,x,z,w,d,y=high,y0=-.089)=>{
  q.box(m,x,(y+y0)/2,z,w,y-y0,d)
  stop(q,x,z,w,d,y,y0)
 }
 function cap(q,x,z,w,d,Y=3.873){
  q.box(ink,x,Y,z,w,.169,d)
  q.box(0xb1b1a9,x,Y-.038,z,w+.045,.096,d+.045)
 }
 function glass(q,x,z,w,y,H,n,div=true,active=true){
  const u=q.sub(x,z),t=w/n,h=H-y
  u.box(ash,0,y,0,w+.052,.093,.157)
  u.box(ash,0,H,0,w+.052,.081,.158)
  u.box(active?pane:'darkglass',0,(y+H)/2,-.013,w,h,.039)
  for(let j=0;j<=n;j++){
   const x=-w/2+j*t
   u.box(j%3?skirting:ash,x,(y+H)/2,.019,j%3?.041:.076,h,.123)
   if(div&&j<n&&j%3===1){
    u.box(ledge,x+t*.5,H-.266,.036,t-.056,.038,.048)
    u.box(ash,x+.085,H-.229,.052,.022,.371,.041)
   }
  }
  if(div)u.box(skirting,0,H-.51,.029,w,.051,.088)
  if(active)stop(u,0,0,w,.114,H,y-.087)
 }
 function vent(q,x,y,z,w,h){
  q.box(0x454d4e,x,y,z,w,h,.078)
  detail(true)
  let count=round(h/.073)
  for(let i=1;i<count;i++)q.box(grey,x,y+h*(i/count-.5),z+.04,w-.11,.044,.044)
  detail(false)
 }
 function trimWindow(a,u,width,lo,hi,parts,lit=false){
  a.box(ledge,u,.5*(lo+hi),.011,width+.108,hi-lo+.136,.065)
  a.box(lit?'lit':'glass',u,(lo+hi)*.5,.054,width,hi-lo,.041)
  a.box(off,u,hi+.082,.099,width+.173,.076,.242)
  a.box(grey,u,lo-.066,.114,width+.162,.126,.297)
  a.box(ledge,u,lo+(hi-lo)*.698,.092,width,.054,.052)
  for(let j=1;j<parts;j++)a.box(ledge,u+width*(j/parts-.5),(lo+hi)*.5,.083,.047,hi-lo,.054)
 }
 // Older building No. 4 above and behind the two-level exhibition court.
 function upper(){
  const w=left+edge,c=(edge-left)*.5,back=31.56
  wall(p,0xc6c3b8,c,-(depth+back)*.5,w,depth-back,15.447)
  p.box(0x6c3836,c,15.336,-(depth+back)*.5,w+.553,.793,depth-back+.578)
  p.box(0x77766d,c,15.811,-(depth+back)*.5,w+.752,.168,depth-back+.726)
  p.box(0x999991,c-9.404,16.27,-37.45,4.61,1.187,4.124)
  cap(p,c-9.404,-37.45,4.694,4.234,16.869)
  for(const s of pair){
   const a=p.sub(c,s<0?-depth:-back,w,0,s<0?PI:0)
   for(let j=0;j<11;j++){
    const x=w*((j+.5)/11-.5)
    a.box(stone,x,14.843,.237,.16,1.558,.477)
    for(let i=0;i<4;i++){
     if(s>0&&(i<2||i===2&&abs(x)>12.48))continue
     trimWindow(a,x,2.693,1.161+i*3.677,3.249+i*3.677,3,(i+j)%4===2)
     if(s<0&&i<3&&(i+j)%2===0)acUnit(a,x-.62,1.347+i*3.677,.304,.824)
    }
   }
  }
  for(let i=0;i<5;i++){
   const v=-(depth+back)*.5+(i-2)*2.215
   p.box(0xaea99d,2.04+i*2.677,15.99,v,1.74,.416,1.643)
  }
 }
 function tower(){
  const c=-(left+lip)*.5,w=left-lip
  // The grey stair tower coincides with three narrow windows and a lone slit.
  wall(p,gray,c,-6.593,w,13.186,10.564)
  const a=p.sub(c,0,w,0)
  a.box(skirtTone,0,.223,0,w+.075,.534,.053)
  for(let u of [-2.939,.052,1.419,2.781])trimWindow(a,u,.768,5.729,8.68,2)
  trimWindow(a,-1.739,1.42,1.31,2.739,2)
  trimWindow(a,-3.861,.467,.949,5.32,1)
  cap(a,0,-6.583,w+.175,13.32,10.583)
  a.box(0xc8c2b2,0,11.556,-7.201,w,1.873,10.58)
  a.box(0x783d36,0,12.685,-7.19,w+.541,.667,11.07)
  a.box(0x7d7e72,0,13.044,-7.19,w+.66,.093,11.22)
  for(let k=-2;k<=2;k++){
   a.box(off,k*1.997,12.381,-1.549,.083,.674,.493)
   a.beam(0xc8bdaa,[k*1.997,11.977,-1.846],[k*1.997,12.514,-1.237],.082)
  }
  const [x,z]=a.p(-2.942,.098)
  kit.label('4',x,9.47,z,1.009,1.009,a.a,'#fff','#243d66',{width:256,height:256,range:1.36,draw(g){
   for(const [r,col] of [[128,'#e2dfce'],[124,'#1e3755'],[108,'#eee7d5'],[106,'#1c3b60']]){
    g.fillStyle=col;g.beginPath();g.arc(128,128,r,0,PI*2);g.fill()
   }
   g.fillStyle='#fffdf1';g.font='bold 162px Arial';g.fillText('4',126,144)
   g.font='bold 21px Microsoft YaHei';g.fillText('河 东',128,37)
  }})
  const west=p.sub(-left,0,depth,0,-half)
  for(const z of [1.77,5.90,10.46]){
   trimWindow(west,-z,1.69,1.188,3.117,2)
   trimWindow(west,-z,1.354,6.113,8.144,2)
   acUnit(west,-z,(z>3?1.782:2.317),.465,1.216)
  }
  for(const z of [-.26,-8.054]){
   west.cyl(0xb2b4aa,z,5.112,.123,.061,.081,10.341)
   for(let j=0;j<5;j++)west.box(0x62696d,z,.733+j*2.16,.107,.184,.048,.176)
  }
  for(const s of pair){
   const e=s>0?edge:-left
   const side=p.sub(e,0,depth,0,s*half)
   const y=s>0?8.316:10.132
   const x=11.843*s
   // Rear bays along the service lane share a white frame.
   const z0=s>0?.15:13.186
   const d=31.56-z0
   const core=(x+e)*.5
   wall(p,gray,core,-(z0+d*.5),abs(e-x),d,y)
   p.box(ledge,core,y+.052,-(z0+d*.5),abs(e-x)+.159,.141,d+.102)
   for(let j=0;j<round(d/3.972);j++){
    const u=s*(z0+(j+.5)*d/round(d/3.972))
    for(let i=0;i<2;i++){
     trimWindow(side,u,2.118,1.261+i*4.001,3.229+i*4.001,3,i&&j%2===1)
     if(j%2&&!i)acUnit(side,u-1.076,.848,.234)
    }
   }
   for(let j=0;j<3;j++){
    for(let i=0;i<4;i++)trimWindow(side,s*(33.934+j*4.081),2.761,1.079+i*3.616,3.126+i*3.616,3,i===1)
   }
  }
  wall(p,gray,14.976,.001,.376,.282,8.339)
  wall(p,gray,-13.318,-7.598,3.02,11.122,10.035)
 }
 const skirtTone=0x797c7b
 function entrance(){
  // walkway and three low treads. A ramp approaches the left end from the west.
  slab(p,0,1.67,2*lip+.178,1.512,.065,'stone')
  slab(p,0,-4.421,2*lip,10.842,fl,'stone')
  threshold(p.sub(2.193,0),24.87,2.061,.056,fl,3,.36)
  p.slope(-14.892,1.83,.048,-10.214,1.83,fl,1.582,'stone',false)
  slab(p,-9.32,1.756,1.792,1.695,fl,'stone')
  for(const t of [1.037,2.626]){
   const y=j=>1.048+.336*j/4.678
   for(let j=0;j<=4;j++)p.cyl(ash,-14.861+j*1.148,y(j*1.148)-.477,t,.032,.047,1.002,9)
   p.beam(ash,[-14.892,y(0),t],[-10.214,y(4.678),t],.066)
   p.beam(ash,[-14.892,y(0)-.341,t],[-10.214,y(4.678)-.341,t],.039)
   stop(p,-12.553,t,4.698,.083,1.446)
  }
  for(let j=-3;j<=4;j++){
   const x=(j-.5)*k
   wall(p,gray,x,.133,.529,.638)
   p.box(0x656867,x,.596,.133,.579,.415,.682)
  }
  p.box(gray,0,3.894,-.42,2*lip+.578,.648,3.012)
  p.box(0xcccbc4,0,3.604,1.086,2*lip+.511,.076,.153)
  p.box(0x666664,0,4.226,-.42,2*lip+.699,.061,3.082)
  p.box(off,0,3.621,-.876,2*lip+.04,.205,1.974)
  for(let j=-6;j<=6;j++){
   p.cyl(skirtTone,2.117*j,3.512,-.836,.106,.108,.035,10)
   p.cyl(light,2.117*j,3.485,-.836,.092,.098,.022,12)
  }
  const f=p.sub(0,-1.937,2*lip,0)
  door(b,f,k,high-fl,fl,2.583)
  for(let s of pair){
   f.box(ink,k*.496*s,2.074,.061,.114,3.394,.206)
   const span=3*k
   glass(f,s*k*2,.029,span-.04,fl+.095,3.319,12)
   wall(f,gray,s*k*2,.031,span,.222,fl+.166)
   wall(f,gray,s*k*2,.031,span,.208,high,3.325)
   f.box(0xbfbdb2,s*k*2,fl+.199,.048,span,.069,.272)
   f.box(ash,k*2*s,1.39,.139,span,.071,.034)
   f.box(0xb5985d,k*.595*s,1.947,.198,.421,.681,.087)
   f.box(ink,k*.595*s,1.947,.246,.344,.575,.013)
  }
  f.box(ink,0,3.135,.199,4.339,.297,.293)
  f.box(0x2a3732,0,2.982,.356,.238,.092,.149)
  f.box(0x426942,0,2.976,.435,.089,.04,.017)
  // A second-floor ribbon, with the gallery lit behind the glass.
  wall(p,gray,0,-.173,2*lip,.311,5.113,3.91)
  p.box(0xb5b5ae,0,5.146,-.085,2*lip,.107,.437)
  glass(p,0,-.222,2*lip,5.171,6.891,27)
  wall(p,gray,0,-.189,2*lip,.343,8.395,6.934)
  cap(p,0,-4.259,2*lip+.153,8.55,8.419)
  p.box(0xb8b4ab,0,4.039,-5.02,2*lip,.426,9.856)
  stop(p,0,-5.019,2*lip,10.291,8.395,3.802)
  kit.paint?.(painted)
  p.box(off,0,6.089,-5.537,2*lip,3.875,.203)
  p.box(0x726253,0,4.314,-3.937,2*lip,.109,7.286)
  p.box(off,0,7.793,-3.802,2*lip,.127,7.119)
  for(let j=-6;j<=6;j++){
   const u=j*2.163
   p.box(j%2?0xdbc9b2:0xbd9e62,u,6.061,-5.376,1.749,2.005,.147)
   p.box(j%3?0x8d9789:0x80726a,u,6.04,-5.279,1.251,1.433,.084)
   p.box(light,u,7.49,-4.728,1.616,.065,.088)
   if(j%2===0)p.box(off,u,6.071,-2.658,.448,3.652,.449)
  }
  kit.paint?.(null)
 }
 function portico(){
  const depth=7.981
  slab(p,0,-(2.035+depth*.5),2*11.86,depth,fl+.006,floor)
  slab(p,0,-17.196,23.702,14.366,fl+.006,floor)
  for(let s of pair){
   wall(p,0xbfbeb6,s*11.916,-5.926,.261,8.051)
   wall(p,pink,s*12.115,-1.784,.413,.273)
   wall(p,off,s*11.855,-16.633,.348,13.362)
   p.box(0x746864,s*11.607,.495,-16.399,.282,.213,13.167)
   p.box(0xe0e0d7,s*10.721,3.949,-16.643,2.834,.255,13.784)
   p.box(0xbcb8ae,s*10.722,4.117,-16.643,2.841,.082,13.799)
   stop(p,10.738*s,-16.643,2.896,13.784,4.23,3.798)
   for(let i=0;i<3;i++){
    const u=s*(2.32+4.632*i)
    wall(p,pink,u,-8.626,.517,.528,3.801)
    p.box(0xb19881,u,.471,-8.626,.535,.186,.546)
    p.box(0xc3a692,u,3.703,-8.626,.689,.158,.711)
   }
   for(let j=0;j<4;j++)p.cyl(light,s*10.824,3.817,-11.63-j*3.113,.077,.081,.028,12)
  }
  // Large square coffers with narrow slots just inside the cut.
  p.box(off,0,3.888,-5.982,23.653,.188,8.539)
  p.box(pink,0,3.596,-8.633,23.489,.22,.451)
  p.box(off,0,3.822,-9.526,23.719,.113,1.114)
  kit.paint?.(painted)
  for(let j=-2;j<=2;j++){
   const x=j*4.638
   for(let s of pair){
    const z=s*1.638-5.29
    const c=p.sub(x,z)
    c.box(0xe5e0d1,0,3.757,0,4.606,.108,3.264)
    for(let side of pair){
     c.box(0xe1ded2,side*2.129,3.665,0,.397,.181,3.28)
     c.box(0xb3ab99,side*1.906,3.661,0,.054,.079,2.83)
     c.box(light,side*1.833,3.692,0,.068,.031,2.62)
     c.box(off,0,3.666,side*1.434,3.883,.181,.452)
     c.box(light,0,3.693,side*1.189,3.732,.029,.052)
    }
    c.box(0xbcbcaf,0,3.714,-.772,2.961,.121,.075)
    for(let dx of [-1.332,1.332]){
     c.cyl(0x959185,dx,3.692,.721,.107,.108,.033)
     c.cyl(light,dx,3.672,.721,.082,.082,.020)
    }
   }
   p.cyl(ash,x,3.534,-9.452,.018,.018,.459,8)
   p.cyl(ink,x,3.274,-9.452,.089,.095,.182,9)
   p.cyl(light,x,3.179,-9.452,.057,.058,.014,10)
  }
  kit.paint?.(null)
 }
 function court(){
  const z=-23.584,w=11.842
  // The middle mullion bay is now a working door. The gallery on
  // the far side of the court retains the five original display cases.
  wall(p,0xd6d4c9,0,-27.608,w*2,7.945,8.56,3.726)
  wall(p,0xcfc9b8,0,-30.405,w*2,2.306,3.806)
  const span=23.693/15
  for(const s of pair){
   glass(p,4*span*s,z,7*span,fl+.02,3.434,7)
   wall(p,pink,s*11.771,z-2.843,.202,5.81,3.798)
  }
  glass(p,0,z,span,2.814,3.434,1,false)
  // Portico tile ends at -722.069. Continue with a flush walking surface.
  slab(p,0,-26.816,23.584,4.874,fl+.006,floor)
  for(let j=-2;j<=2;j++){
   let x=j*4.686
   wall(p,off,x-2.222,z+.081,.318,.381,3.706)
   p.box(0xb7b5af,x,3.681,z+.094,4.762,.512,.593)
   trimWindow(p.sub(x,z+.004),0,4.148,4.426,6.905,3,j%2===0)
   p.box(ash,x,5.249,z+.237,4.512,.054,.048)
   for(let t=0;t<21;t++)p.box(ash,x+(t-10)*.211,4.836,z+.236,.022,.812,.043)
  }
  p.box(0x99968f,0,7.434,z+.131,2*w,.097,.231)
  p.box(0xb7b2a4,0,8.576,-27.628,2*w+.258,.151,8.114)
  const balcony=p.sub(0,-9.77,2*w,0,PI)
  balcony.box(0xb2af9f,0,5.944,-.13,2*w,3.981,.384)
  balcony.box(0xe5e3d8,0,4.711,-.123,2*w,1.037,.436)
  balcony.box(ledge,0,7.89,-.011,2*w,.269,.658)
  for(let j=-2;j<=2;j++)trimWindow(balcony,4.561*j,4.135,5.143,7.366,3,j===1)
  kit.paint?.(painted)
  for(let j=-2;j<=2;j++){
   let q=p.sub(j*4.706,z-4.86)
   q.box(wood,0,1.969,0,4.678,3.479,.221)
   for(let i=-1;i<=1;i++){
    q.box(0xddd6c2,1.37*i,1.835,.131,1.173,1.913,.067)
    q.box((i+j)%2?0x657a7c:0x9d9382,1.37*i,1.968,.174,.91,1.197,.037)
   }
   q.box(light,0,3.391,.416,4.464,.044,.139)
   q.box(0xc69e77,0,.914,2.442,2.972,1.05,1.421)
   q.box(off,0,1.451,2.442,3.047,.073,1.512)
   q.box(caseGlass,0,1.82,2.442,3.047,.692,1.512)
   for(let i=0;i<6;i++){
    q.box(i%2?0xaf9974:0x9a6939,-1.04+.422*i,1.546,2.44,.349,.12,.62)
   }
  }
  for(let [i,s]of pair.entries()){
   // Six framed chronology panels line the two courtyard walks.
   const q=p.sub(11.639*s,-16.662,13.195,.113,-s*half)
   for(let j=-1;j<=1;j++){
    const a=q.sub(j*4.38,s<0&&j!==0?.463:.063)
    a.box(wood,0,1.948,.047,2.766,1.757,.071)
    a.box(0xe6deca,0,1.948,.092,2.641,1.632,.041)
    a.box(0x566966,0,1.786,.131,2.487,.045,.027)
    for(let n=0;n<5;n++){
     const u=(n-2)*.477,h=.171+.125*(1+sin(17*n+4*i+6*j))
     a.box(n===0?0x9d553e:0xb3956b,u,1.807+.5*h,.135,.381,h,.036)
     a.box(0x75654d,u,1.68,.132,.031,.214,.027)
     for(let k=0;k<3;k++)a.box(0x887b66,u,1.524-.062*k,.134,k===2?.213:.343,.024,.026)
    }
    a.box(0x42595b,-.584,2.526,.126,1.237,.137,.023)
    a.box(light,0,2.846,.193,2.417,.048,.154)
   }
  }
  kit.paint?.(null)
 }
  function scenePanel(frame,index){
   const title=index?'传信桥畔':'树人湖畔'
   const filename=index?'exhibit-river.jpg':'exhibit-lake.jpg'
   const xyz=[],uv=[]
   for(const [x,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    xyz.push(...frame.xyz([(x-.5)*5.594,2.186+(t-.5)*1.936,.173]))
    uv.push(.001+x*.998,.001+t*.998)
   }
   if(kit.printBatch)return kit.printBatch(xyz,uv,title,filename)
   if(!kit.scene?.isScene||typeof document==='undefined')return
   const panel=new T.BufferGeometry()
   panel.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   panel.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   panel.computeVertexNormals()
   const paint=new T.MeshBasicMaterial({name:title,map:tex(filename,true),toneMapped:false})
   const item=new T.Mesh(panel,paint)
   item.name=title;item.castShadow=false
   kit.add(item)
  }
 function vitrines(){
  // The cabinets and the relief maquettes are scenery. No photograph or
  // archival document is reproduced.
  kit.paint?.(painted)
  for(let side of pair){
   const a=p.sub(11.052*side,-5.499,6.641,0,-side*half)
   a.box(wood,0,1.886,0,6.738,3.21,.089)
   a.box(0xd0c9bc,0,2.193,.086,6.449,2.342,.096)
   a.box(0x393e3d,0,2.187,.132,5.687,2.02,.069)
   scenePanel(a,side===1?0:1)
   a.box(light,0,3.271,.273,5.859,.074,.036)
   for(let i of [-1,1]){
    let q=a.sub(1.531*i,.849)
    q.box(wood,0,.721,0,2.997,.787,1.147)
    q.box(0x453d36,0,.494,0,2.88,.152,1.088)
    q.box(0xd7b68b,0,1.113,0,3.056,.058,1.191)
    q.box(off,0,1.163,0,2.94,.067,1.084)
    q.box(caseGlass,0,1.479,0,3.059,.598,1.178)
    stop(q,0,0,3.059,1.181,1.782)
    q.box(brass,0,1.782,.59,3.077,.033,.038)
    for(let n of pair)q.box(brass,n*1.515,1.479,.589,.035,.621,.035)
    for(let n=-2;n<=2;n++){
     if(i*side>0){
      const x=n*.482,h=.137+abs(n%2)*.071
      q.box(0xdab685,x,1.17+h*.51,0,.421,h,.62)
      q.box(0x6a5949,x,1.158+h,0,.437,.029,.679)
      for(let k=0;k<3;k++)q.box(oak,x+(k-1)*.106,1.17+h*.561,.317,.071,.081,.017)
     }else{
      q.box(0x83502d,n*.589,1.216,.044,.497,.042,.736)
      q.box(0xe1c391,n*.589,1.254,.044,.451,.034,.717)
      for(let k=0;k<6;k++)q.box(tray,n*.589,1.282,.041+(k-2.5)*.061,.286,.006,.007)
     }
    }
    q.box(0xd6b68a,0,.873,.581,.556,.314,.028)
   }
   for(let i of [0,1]){
    const q=p.sub((3.929+i*3.736)*side,-5.871)
    q.box(wood,0,.551,0,2.284,.364,.677)
    q.box(0x93603d,0,.777,0,2.386,.136,.712)
    q.box(0x4e3d32,0,.442,0,2.285,.098,.694)
    q.box(oak,0,.619,0,2.36,.042,.708)
    stop(q,0,0,2.391,.727,.866)
   }
  }
  kit.paint?.(null)
 }
 function garden(){
  const bronze=finish('granite','校史题刻',1.89,`
   vec3 sand=mix(vec3(.432,.211,.075),diffuseColor.rgb,.144);
   float diff=.081*smoothstep(.4,1.641,sxP.y);
   diffuseColor.rgb=sand+vec3(diff,diff*.86,diff*.31);
  `,0xb3804a)
  warm(bronze,.237)
  // The inscription faces the south lobby. Use a tapered back and bevel the
  // irregular upper edge, keeping the broad writing plane flat.
  const profile=[[-1.893,.056],[-1.715,.51],[-1.614,.678],[-1.374,.982],[-1.139,1.231],[-.911,1.467],[-.617,1.593],[-.176,1.711],[.041,1.728],[.205,1.631],[.407,1.474],[.739,1.334],[1.018,1.17],[1.236,.994],[1.531,.871],[1.762,.721],[1.887,.433],[1.997,.025]]
  function boulder(Q,s,h){
   const at=([x,y],i)=>[x*s*(1-[.063,.019,0,.024,.115][i]),fl+h*(.83+(y-.83)*[.923,.974,1,.981,.899][i]),[.246,.222,.178,-.217,-.304][i]]
   for(let j=0;j<profile.length;j++){
    const a=profile[j],d=profile[(j+1)%profile.length]
    for(let i=0;i<4;i++){
     const pts=[at(a,i),at(d,i),at(d,i+1),at(a,i+1)]
     Q.face(bronze,pts,[a[1]-d[1],d[0]-a[0],i<2?.591:-.451])
    }
    for(let i of [0,4])Q.face(bronze,[[0,fl+.689*h,at(a,i)[2]],at(a,i),at(d,i)],[0,0,i===0?1:-1])
   }
  }
  const a=p.sub(.463,-13.602)
  boulder(a,1,1)
  boulder(p.sub(-1.733,-14.117,1,1,-.269),.84,.871)
  a.sign('校史馆',-.068,1.159,.258,1.767,.735,'#731b0e',null)
  const q=p.sub(-2.003,-13.313,1,1,-.177)
  const gold=0xca9553
  q.box(gold,0,.563,0,.983,.246,1.936)
  q.box(0x976132,0,.436,0,.942,.174,1.832)
  q.beam(gold,[0,.926,.594],[0,2.345,-.746],.636,.616)
  q.beam(0xa46529,[0,.691,-.722],[0,2.311,-.744],.534,.403)
  q.box(0x955530,0,.927,.609,.636,.611,.024)
  q.box(0xae7737,0,.927,.625,.599,.57,.014)
  for(const s of pair){
   q.box(0x6f3217,0,.929+s*.261,.641,.557,.014,.017)
   q.box(0x6f3217,.279*s,.929,.641,.014,.531,.017)
  }
  for(let i=0;i<4;i++){
   const a=q.sub((i%2-.5)*.274,.642)
   const y=.923+(i<2?-.126:.129)
   const line=(u,v,w,h)=>a.box(0x703113,u,y+v,.002,w,h,.016)
   line(-.104,.021,.018,.194)
   line(.105,-.021,.018,.17)
   line(-.025,.108,.17,.022)
   line(.029,-.106,.163,.022)
   for(let j=0;j<4;j++){
    const side=(i+j)%2?1:-1
    line(.019*side,.068-.045*j,.171-.018*((j+i)%3),.016)
    line(-.056*side,.047-.045*j,.016,.048)
   }
  }
  // Small chisel grooves, with no reproduction of a real seal or document.
  detail(true)
  for(let i=0;i<9;i++){
   let u=(i-4)*.061
   q.box(0xb48145,u,.698,.847,.027,.03,.089)
   for(let j=0;j<4;j++){
    if((j*13+i*17)%5!==2)q.box(0x996334,u,.705,.251+j*.138,.037,.032,.083)
   }
  }
  detail(false)
  p.box(0x716f63,0,fl+.044,-16.563,18.347,.079,8.933)
  p.box('grass',0,fl+.093,-16.56,18.201,.046,8.769)
  // The low garden curb is one walkable step up from the museum court.
  // Keep the conservative fallback for the stand-alone route planner.
  // In the game, the bronze inscription, sculpture, trees and lamps
  // already have their own physical surfaces.
  p.ground(0,-16.56,18.25,8.918,fl+.116)
  stop(p,0,-16.56,18.25,8.918,2.567)
  ;(kit.meshFootprints??=new WeakSet()).add(b.collision.at(-1).poly)
  for(let s of pair){
   p.box(0xa69b86,s*9.095,.494,-16.563,.117,.073,8.961)
   p.box(0xa69b86,0,.496,-16.563+s*4.436,18.251,.091,.115)
   const x=s*8.721
   for(let j=0;j<3;j++){
    p.cyl(ink,x,.578,-13.529-j*2.859,.137,.132,.157,10)
    p.cyl(light,x,.651,-13.529-j*2.859,.093,.101,.037,10)
   }
  }
 }
 b.collision=[]
 upper();tower();entrance();portico();court();garden();vitrines()
}
