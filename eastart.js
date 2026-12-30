// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 81e410bd25df52aa
// 河东艺术组团，u 沿门廊向右（北），v 向东。详见 spatial/eastart_notes.md。
import {glazing,tube,plantPot,entranceLeaves,indoorFinish} from './rooms.js'
import {eastLane} from './eastlane.js'
import {yueMing} from './yueming.js'
import {eastMuseum} from './chronicle.js'
import {wallPrints} from './artprints.js'
const {PI,sin,cos,atan2,hypot,max,min,ceil,round,abs}=Math
const sides=[-1,1],charcoal=0x2b3030,rim=0x474e4e,edge=0x787b74,linen=0xebe9dc
const trim=0xb7b6ad,orange=0xe25c22,soffit=0xb4451c,brick=0xb75235
const cedar=0x5b3825,chestnut=0x835137,steel=0x595a56,lite=0xbcbeb4
const rise=.554,mid=(u,v)=>(u+v)/2
export function eastArt(map,kit,{Frame,block,finish,seedOf,detail,stone,concrete,duct,artLink,entry}){
 const basis=map.buildings.find(b=>b.id==='HD-ART-1')?.surveyFrame
 if(!basis)return ()=>{}
 const [x,z,bearing]=basis
 const O=new Frame({x,z,a:-bearing*PI/180})
 const pane=glazing(kit),rail=glazing(kit,true),light=tube(kit),rng=seedOf('竹影')
 const paint=indoorFinish(kit,'越乔展厅',`
 float lamp=.166+.074*max(0.,sxN.y)+max(.0,sxN.z)*.036;
 outgoingLight+=diffuseColor.rgb*(lamp+sxNight*.571)*vec3(1.,.89,.742);
 `)
 const ivory=finish('concrete','越乔米白清水墙',4.732,`
 vec2 q=vec2(abs(sxN.x)>.7?sxP.z:sxP.x,sxP.y);
 float tint=.03*sin(q.x*.92+q.y*.88)+.018*sin(q.x*2.23+q.y*.51);
 float gap=abs(fract((q.x+.247)/2.88)-.5);
 diffuseColor.rgb=mix(vec3(.667,.633,.558)+tint,diffuseColor.rgb,.087);
 diffuseColor.rgb*=1.-.059*(1.-smoothstep(.001,.003+.48*fwidth(q.x),gap));
 `,0xe1dacc)
 const paving=finish('granite','竹庭石材',4.6,`
 vec2 p=(sxP.xz+vec2(.127,662.28))/vec2(.641,1.243);
 vec2 lines=abs(fract(p+.5)-.5);
 vec2 wid=fwidth(p);
 float joint=1.-min(smoothstep(.0,.006+.43*wid.x,lines.x),smoothstep(.0,.004+.43*wid.y,lines.y));
 float variation=fract(sin(dot(floor(p),vec2(45.2,172.1)))*848.81);
 diffuseColor.rgb=mix(vec3(.596,.567,.506),diffuseColor.rgb,.273);
 diffuseColor.rgb*=mix(.967-.086*variation-.339*joint,.923,smoothstep(.04,.31,length(wid)));
 `,0xd0c8b8)
 const fired=finish('brick','越乔陶砖花格',1.134,`
 vec2 p=vec2(abs(sxN.x)>.7?sxP.z:sxP.x,sxP.y-5.602);
 p*=vec2(2.684,4.615);
 p.x+=.49*mod(floor(p.y),2.);
 float tint=fract(sin(dot(floor(p),vec2(66.9,41.343)))*379.5);
 vec2 f=abs(fract(p+.5)-.5), w=fwidth(p);
 vec2 c=1.-smoothstep(vec2(.003),vec2(.028,.058)+.52*w,f);
 vec2 hole=1.-smoothstep(vec2(.172,.108),vec2(.236,.251)+.4*w,abs(fract(p)-.5));
 float j=max(c.x,c.y), falloff=smoothstep(.24,1.514,length(w));
 vec3 clay=mix(vec3(.477,.103,.046),vec3(.696,.191,.093),tint);
 vec3 brick=mix(clay,vec3(.281,.102,.051),j);
 vec3 face=mix(brick,vec3(.038,.012,.006),hole.x*hole.y);
 diffuseColor.rgb=mix(face,vec3(.402,.092,.052),falloff)*.94+diffuseColor.rgb*.06;
 `,0xb25943)
 const terrazzo=finish('granite','展厅水磨石',2.918,`
 vec2 p=vec2(abs(sxP.z+662.28),335.52-sxP.x);
 float bw=length(max(abs(p-vec2(6.282,10.173))-vec2(1.17,.376),0.));
 float seat=smoothstep(.02,.582,bw);
 float edges=length(max(abs(p-vec2(7.088,6.352))-vec2(3.424,.141),0.));
 edges=min(edges,length(max(abs(p-vec2(4.313,14.142))-vec2(3.424,.141),0.)));
 edges=min(edges,min(12.23-p.x,19.21-p.y));
 float wash=smoothstep(0.,.72,edges)*.305+.695;
 vec2 w=p/1.265, f=abs(fract(w+.5)-.5);
 float seam=1.-smoothstep(.001,.004+.4*length(fwidth(w)),min(f.x,f.y));
 float pool=smoothstep(.057,.51,cos((p.y-3.054)*2.555)*.23+.57);
 diffuseColor.rgb=(diffuseColor.rgb*.217+vec3(.232,.227,.217))*wash*(.58+.42*seat)*(1.-seam*.197)*(.922+.078*pool);
 `,0xababaa)
 if(terrazzo?.isMaterial){
  const shade=terrazzo.onBeforeCompile
  terrazzo.onBeforeCompile=(s,r)=>{
   shade.call(terrazzo,s,r)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.176,.163,.138)*(.81+1.29*sxNight);
   #include <opaque_fragment>`)
  }
  terrazzo.roughness=.41
 }
 function body(b,p,u,v,w,d,h,lo=-.117){
  block(b,p,u,v,w,d,lo,h)
 }
 function slab(p,x,z,w,d,h,mat=paving,bottom=-.062){
  p.box(mat,x,mid(bottom,h),z,w,h-bottom,d)
  p.ground(x,z,w,d,h)
 }
 function lights(p,n,span,y,z){
  for(let i=0;i<n;i++){
   const u=(i-.5*(n-1))*span
   p.cyl(charcoal,u,y,z,.114,.118,.036,12)
   p.cyl(light,u,y-.023,z,.092,.092,.018,12)
  }
 }
 function planks(p,x,v,y,w,h,d,bays,m=cedar){
  const pitch=w/bays
  for(let j=0;j<bays;j++){
   const u=x+(j+.5-bays*.5)*pitch
   p.box(m===cedar&&j%5===3?chestnut:m,u,y,v,pitch*.445,h,d)
  }
 }
 function threshold(p,w,front,base,target,n,step){
  for(let j=0;j<n;j++){
   const v=front-step*(j+.5),y=base+(target-base)*(j+1)/n
   slab(p,0,v,w,step+.001,y,stone)
   p.box(0x85837b,0,y-.033,v+step*.5+.006,w,.037,.026)
   detail(true)
   for(let i=1;i<=2;i++)p.box(0x857f74,0,y+.0015,v+step*.5-.033*i,w,.003,.009)
   detail(false)
  }
 }
 function door(b,p,w,h,floor=rise,doorH=3.128){
  const s=w/4,y=floor+doorH/2
  for(const k of sides){
   p.box(pane,k*s*1.5,y,.084,s-.076,doorH-.012,.064)
   p.box(rim,k*s*1.504,floor+.341,.122,s-.106,.066,.054)
   p.box(rim,k*s*1.51,floor+1.118,.123,s-.071,.065,.057)
   for(const n of [1,2])p.box(charcoal,k*s*n,y,.08,.089,doorH,.163)
   body(b,p,k*s*1.5,.075,s+.05,.17,floor+doorH)
  }
  if(h>doorH){
   p.box(pane,0,floor+(h+doorH)/2,.085,w-.086,h-doorH,.065)
   p.box(charcoal,0,floor+doorH,.107,w,.164,.297)
   body(b,p,0,.091,w,.21,floor+h,floor+doorH)
  }
  p.box(edge,0,floor+.021,.132,w,.041,.35)
  entranceLeaves(kit,p,w,floor,doorH)
 }
 function porch(b){
  const p=O
  // IEC5 and V14. The broad first tread sits just inside the yellow edge line.
  slab(p,0,369.48,21.23,2.934,.055)
  threshold(p,20.964,368.89,.055,rise,4,.414)
  slab(p,0,361.359,20.96,11.75,rise)
  slab(p,0,344.831,20.96,21.308,rise)
  for(const s of sides){
   p.box(trim,s*10.481,.234,367.389,.192,.695,3.16)
   p.box(rim,s*8.179,rise+.008,361.37,.077,.014,11.291)
   body(b,p,s*10.483,367.39,.214,3.165,.59)
   // Four fins on each side follow the perspective to the throat of the passage.
   for(let k=0;k<4;k++){
    const u=s*(9.981-1.012*k),v=367.31-1.495*k
    const base=k===0?.102:rise
    const dy=5.303-base
    p.box(ivory,u,base+dy/2,v,.958,dy,.43)
    for(let side of sides){
     let g=p.sub(u,v+.241*side,.808,.212,side===1?0:PI)
     g.box(0x352520,0,base+dy/2,0,.816,dy-.113,.07)
     planks(g,0,.072,base+dy/2,.804,dy-.143,.094,10)
     g.box(0xb59b75,0,3.473,.103,.791,.042,.074)
    }
    p.box(0x908d82,u,base+.081,v,.929,.166,.601)
    body(b,p,u,v,.965,.694,5.46)
   }
   // Two short side walls leave a clear path to the open bamboo court.
   p.box(ivory,8.44*s,2.875,359.412,4.081,4.662,6.537)
   p.box(trim,8.44*s,.734,359.412,4.112,.358,6.557)
   body(b,p,8.44*s,359.412,4.121,6.559,5.31)
   // Dark bronze tablet at standing height, using only the attested name.
   if(s===1){
    const plaque=p.sub(6.372,359.158,3.06,.091,-PI*.5)
    plaque.box(0x514237,0,2.444,0,3.207,1.281,.085)
    plaque.sign('越 乔 艺 术 楼',0,2.569,.049,2.409,.509,'#dac9a0','#46392e')
    plaque.box(0xbea782,0,2.14,.049,2.566,.021,.016)
    for(const x of [-1.534,1.534])for(const y of [1.87,3.02])plaque.cyl(0xa48b65,x,y,.054,.026,.026,.036)
   }
  }
  // Hipped lip at the eave. The underside has continuous shadow gaps.
  p.box(0x302f2b,0,5.313,361.761,21.106,.282,12.916)
  p.box(charcoal,0,5.478,368.207,21.218,.188,.178)
  body(b,p,0,361.762,21.11,13,7.462,5.017)
  for(let j=-89;j<=89;j++)p.box(j%4===0?0x4b4036:0x3f3933,j*.117,5.136,361.752,.047,.084,12.848)
  for(const v of [356.784,359.336,362.122,365.02,367.666])lights(p,9,2.325,5.081,v)
  for(const sign of sides){
   const eave=sign===1?368.303:355.277,span=6.513
   const roof=t=>5.542+1.36*t+.593*t*t
   for(let j=0;j<13;j++){
    const t=j/13,T=(j+1)/13,z=eave-sign*t*span,Z=eave-sign*T*span
    const h=roof(t),H=roof(T)
    p.beam('roof',[0,h,z],[0,H,Z],21.126,.107)
    p.box(0x444441,0,h+.063,z,21.197,.052,.079)
    for(let s of sides)p.beam(0x655e54,[10.51*s,h+.057,z],[10.51*s,H+.057,Z],.169,.165)
   }
   detail(true)
   for(let k=-46;k<=46;k++){
    for(let j=0;j<3;j++){
     const a=j/3,c=(j+1)/3
     p.beam(0x52504b,[k*.223,roof(a)+.096,eave-sign*a*span],[k*.223,roof(c)+.096,eave-sign*c*span],.046,.045)
    }
   }
   detail(false)
   p.face(charcoal,[[10.376*sign,5.412,355.47],[10.376*sign,7.403,361.81],[10.376*sign,5.412,368.2]],[sign,0,0])
  }
  p.box(0x504c48,0,7.581,361.79,21.185,.182,.223)
 }
 function revealWindow(p,w,h,v,y,n,bay,split=false){
  const pitch=w/n
  kit.roomFace?.(p.a)
  for(let j=0;j<n;j++){
   const x=(j+.5-n*.5)*pitch
   p.box(rng(j+round(p.x),round(y))>.132?'glass':'lit',x,y,v,pitch-.066,h,.08)
   p.box(charcoal,x-pitch/2,y,v+.028,.084,h,.138)
   if(split&&pitch>1.83)p.box(rim,x,y,v+.031,.055,h,.137)
   if(bay)p.box(steel,x,y+h*.5-.618,v+.068,pitch,.054,.074)
  }
  kit.roomFace?.(null)
  for(let s of sides)p.box(rim,0,y+s*(h/2-.026),v+.051,w,.059,.096)
  p.box(rim,w*.5,y,v+.028,.078,h,.128)
 }
 function rakedRoof(p,material,apron,fn,base,depth=1,n=12){
  // Each span uses endpoints of the same parabola as the lintels below.
  const w=p.w,d=p.d
  for(let j=0;j<n;j++){
   const t=j/n-.5,f=t+1/n,a=fn(t),b=fn(f)
   p.beam(material,[t*w,a,0],[f*w,b,0],d+.13,.167)
   for(let i of sides){
    const v=(d*.5-.004)*i
    p.face(apron,[[t*w,base,v],[f*w,base,v],[f*w,b,v],[t*w,a,v]],[0,0,i])
   }
  }
  for(let i of sides){
   const top=fn(i*.5),v=i*(.5*w-.052)
   p.box(apron,v,mid(top,base),0,.123,top-base,d)
   if(depth>0)p.box(rim,v,top+.017,0,.153,.201,d+.146)
  }
 }
 const plan=b=>kit.floorPlans?.buildings?.find(q=>q.id===b.id)
 function screen(b,row){
  let [u,v,U,V]=row
  const s=Math.sign(u),p=O,w=U-u,m=mid(u,U),d=V-v,c=mid(v,V)
  body(b,p,m,c,w,d,5.42)
  p.box(ivory,m,2.572,c-.1,w,5.439,d-.2)
  p.box(trim,m,.218,V-.096,w,.413,.146)
  const a=s*19.04
  p.box(ivory,s*(19.04+34.14)*.5,2.782,V-.074,15.1,5.784,.262)
  p.box(ivory,s*14.76,4.738,V-.074,8.58,1.306,.278)
  const g=p.sub(s*14.76,V,8.59,.41)
  g.box(0x413632,0,2.034,-.127,8.498,4.132,.121)
  g.box(orange,s*2.58,2.089,-.029,2.921,3.857,.034)
  g.box(0xcdc5b8,-s*1.944,2.743,-.014,4.213,2.223,.059)
  for(const y of [.301,2.279,3.76])g.box(rim,0,y,.091,8.497,.05,.113)
  planks(g,0,.169,2.07,8.589,4.153,.182,57,0x31261f)
  p.box(steel,m,5.389,c,w,.144,d)
  p.box(rail,m,5.902,V-.126,w,1.075,.055)
  p.box(rim,m,6.438,V-.126,w,.041,.068)
  for(let j=0;j<=14;j++)p.box(rim,u+j*w/14,5.943,V-.121,.038,1.056,.062)
  const upper=plan(b)?.levels[1]
  if(upper?.links?.some(e=>e.gallery)){
   // The steel apron already extends beneath the short return. Use
   // its two exposed strips and leave the brick wing and vents intact.
   const y=upper.y
   p.ground(m,mid(V,359.111),w,V-359.111+.035,y,true)
   p.ground(s*12.329,mid(359.111,v),3.698,359.111-v+.035,y,true)
   function guard(a,b0,length,turn=0){
    const g=p.sub(a,b0,length,0,turn)
    g.box(rail,0,y+.521,0,length,1.032,.055)
    g.box(rim,0,y+1.062,0,length,.064,.087)
    const columns=ceil(length/1.49)
    for(let j=0;j<=columns;j++)g.box(rim,length*(j/columns-.5),y+.52,0,.047,1.052,.07)
    body(b,g,0,0,length,.082,y+1.099,y-.155)
   }
   // Keep the original continuous glass front and close the two ends.
   body(b,p,m,V-.126,w,.078,y+1.025,y-.1)
   guard(s*34.017,360.927,3.61,PI/2)
   guard(s*10.602,c,15.792,PI/2)
   guard(s*12.32,v+.119,3.718)
  }
  const t=p.sub(s*24.188,352.982,20.018,12.257)
  body(b,t,0,0,t.w,t.d,11.33,5.362)
  t.box(fired,0,7.516,0,t.w,4.15,t.d)
  t.box(0x673429,0,5.538,0,t.w+.053,.135,t.d+.042)
  rakedRoof(t,0x474341,fired,k=>9.955+1.417*(.5+k*s)**2,9.537)
  // Face fibres of the fired brick catch the setting sun. Mortar and
  // recessed voids are resolved in the material, not thousands of boxes.
  detail(true)
  for(let j=0;j<21;j++){
   let y=5.617+j*.21675
   t.box(j%3?0xab5036:0xae5d3d,0,y,t.d*.5+.019,20.003,.032,.051)
   t.box(0x99432d,-s*10.013,y,0,.052,.036,12.222)
  }
  detail(false)
  for(let j=0;j<=18;j++){
   const a=j/18-.5
   t.box(0x5d5750,a*t.w,10.041+1.409*(.5+a*s)**2,0,.044,.054,t.d)
  }
  for(let j=0;j<2;j++){
   const u=s*(11.141+1.46*j)
   p.box(0xc3c4bf,u,5.798,354.8,1.306,.876,.501)
   p.cyl(0x484c4b,u,6.241,354.8,.191,.186,.034)
  }
  const w2=p.sub(m,v,23.62,0,PI)
  for(let k of [-1,1])revealWindow(w2.sub(5.985*k,0),10.23,3.18,.062,2.17,6,true)
  for(let j=-3;j<=3;j++)w2.box(ivory,j*3.824,2.661,.167,.441,5.344,.46)
  const side=p.sub(34.14*s,c,16,0,s*PI/2)
  revealWindow(side,11.68,2.962,.059,2.273,6,true)
  // The art court is above the drives. Two short flights connect both sides.
  const ramp=p.sub(s*10.477,341.58,8.694,0,s*PI/2)
  threshold(ramp,8.699,1.693,.041,rise,4,.423)
  slab(p,s*13.099,341.57,1.857,8.764,.041)
  const k=p.sub(s*10.48,351.9,8.97,0,-s*PI/2)
  k.box(rim,0,3.334,.089,8.934,.143,.424)
  revealWindow(k,8.413,2.63,.098,1.939,6,true)
  // Small planted court between the two halls, with thin steel edges.
  for(let sign of [-1,1]){
   const xx=s*(8.412+1.9*sign)
   p.box(steel,xx,.689,350.991,.164,.287,9.71)
  }
  p.box('earth',s*8.417,.633,350.991,3.698,.291,9.707)
  body(b,p,s*8.427,350.991,3.879,9.71,3.48)
  for(let sign of sides)p.box(rim,s*8.432,.683,350.991+4.854*sign,3.948,.303,.123)
 }
 function boulder(b){
  const p=O.sub(-24.12,365.591,2.361,.69,.074)
  const corners=[[-1.075,.002],[-1.184,.244],[-1.108,.739],[-.911,.936],[-.603,1.027],[.717,1.061],[1.084,.945],[1.151,.801],[1.223,.302],[1.03,.062],[.812,.011]]
  const outer=corners.map(([u,y])=>[u,y,.335])
  const inner=corners.map(([u,y],i)=>[u*(.97+.136*rng(i)),y*(.942+.134*rng(i+4)),.037])
  const back=corners.map(([u,y],i)=>[u*(.94+.1*rng(i+1)),y*(.9+.1*rng(i+7)),-.37])
  for(let i=0;i<corners.length;i++){
   const j=(i+1)%corners.length
   p.face(stone,[[0,.5,.335],outer[i],outer[j]],[0,0,1])
   p.face(stone,[[0,.49,-.37],back[i],back[j]],[0,0,-1])
   for(let [a,c] of [[outer,inner],[inner,back]])p.face(stone,[a[i],a[j],c[j],c[i]],[a[i][0],a[i][1]-.469,0])
  }
  body(b,p,.015,0,2.391,.736,1.151)
  p.sign('越乔艺术楼',0,.559,.349,1.523,.316,'#882e23',null)
  // A single timber service door is set in the plain render behind the stone.
  const e=plan(b)?.entrances.find(a=>a.stoneDoor)
  if(e){
   // Preserve the stone and the chestnut colour in the return casing.
   // The two handles belong to the moving leaves.
   const top=e.y+e.h
   for(const sign of sides){
    O.box(0x827366,-24.623+sign*(e.w*.5+.04),mid(e.y,top),363.022,.082,e.h,.15)
    O.box(chestnut,-24.623+sign*(e.w*.5+.031),mid(e.y,top),363.113,.061,e.h,.041)
   }
   O.box(chestnut,-24.623,top+.071,363.082,e.w+.146,.106,.134)
   return
  }
  p.box(0x827366,-.32,1.364,-2.664,1.724,2.641,.12,-.074)
  p.box(chestnut,-.312,1.315,-2.599,1.585,2.513,.085,-.074)
  p.box(0x534438,-.326,1.312,-2.553,.014,2.497,.013,-.074)
  for(let a of [-.423,-.229])p.box(0x423d34,a,1.271,-2.472,.026,.381,.057)
 }
 function stairCore(p,b,s,top,n=4){
  // p is the re-entrant corner. The split stair rises towards the west,
  // returns one bay farther inside, then wraps around the eastern corner.
  const step=(top-1.937)/n,run=9.618,w=5.436
  const q=p.sub(0,0,run,w,-s*PI/2)
  const wall=(m,t,y,z,l,h,d)=>q.box(m,-s*t,y,z,l,h,d)
  const leg=(m,t,z,y,T,Y,w,h)=>q.beam(m,[-s*t,y,z],[-s*T,Y,z],w,h)
  wall(orange,run/2,top*.49,-w+.157,run,top*.992,.324)
  wall(orange,run-.18,(top-.59)*.5,-w*.5,.393,top-.59,w)
  wall(ivory,run-1.345,(top-.619)*.5,-.123,2.69,top-.619,.324)
  wall(ivory,.226,top*.493,-3.83,.453,top*.974,3.21)
  body(b,q,-s*run*.5,-w*.5,run-.008,w,top)
  wall(soffit,4.393,top*.43,-2.67,4.34,top*.86,.162)
  wall(rim,4.393,top-.847,-2.67,4.46,.064,.207)
  for(let j=0;j<n;j++){
   const y=.083+j*step
   const hi=y+step*.5,Y=y+step,low=j===0
   for(const f of [0,1]){
    const z=f?-3.89:-1.273,m=f?y:hi,M=f?hi:Y,start=f?6.589:2.31,end=f?2.31:6.589
    const num=round((M-m)/.168)
    leg(soffit,start,z,m-.135,end,M-.135,2.047,.186)
    for(let k=0;k<num;k++){
     const a=(k+.5)/num,b=(k+1)/num,t=start+a*(end-start)
     wall(0xa5a39b,t,m+(M-m)*b-.092,z,abs(end-start)/num+.009,.187,2.046)
     if(!f)wall(0x5c5855,t+(end-start)*.44/num,m+(M-m)*b-.017,z,abs(end-start)*.077/num,.029,2.046)
    }
    for(const k of sides){
     leg(charcoal,start,z+k*.893,m+1.063,end,M+1.063,.062,.066)
     detail(true)
     for(let a=0;a<=9;a++){
      const f=a/9
      wall(rim,start+(end-start)*f,m+.616+(M-m)*f,z+k*.893,.035,1.043,.044)
     }
     detail(false)
    }
   }
   wall(soffit,1.181,hi-.166,-2.611,2.381,.318,5.134)
   wall(soffit,8.079,Y-.166,-2.627,3.026,.311,5.246)
   if(j<n-1)wall(steel,7.998,Y+1.337,-.987,.091,2.656,1.64)
   wall(0x323334,7.814,y+1.323,-2.484,.176,2.651,1.483)
   if(low)wall(orange,.237,1.137,-3.718,.421,2.243,3.61)
   // The parapet follows the first half-flight, with a complete 90° return.
   {
    wall(ivory,1.178,hi+.353,-.061,2.393,1.735,.313)
    leg(ivory,2.321,-.061,hi+.345,6.643,Y+.345,.312,1.73)
    wall(ivory,6.837,Y+.346,-.058,.506,1.74,.313)
    p.box(ivory,s*1.51,hi+.353,-.103,3.161,1.735,.414)
   }
   if(j===n-1){
    wall(ivory,4.62,top-.515,-.037,9.254,1.052,.327)
    wall(orange,4.563,top-1.014,-2.445,9.051,.141,4.634)
    p.box(ivory,s*2.729,top-.497,-.118,w,.994,.432)
   }
   // Narrow, real lights recessed into the landings, with a warm return.
   wall(light,1.197,hi-.347,-1.198,1.11,.052,.069)
  }
  for(let j=0;j<n;j++){
   const v=j%2?2.304:3.39
   p.box(ivory,s*((w+v)/2),j*step+2.233,-.117,w-v,step+.121,.421)
  }
 }
 function studioBays(p,H,n,lo=.072,want=2.844,deep=.535,firstOpen=false){
  const height=H-lo-.868,length=p.w
  if(length<1.38)return
  const count=max(1,round(length/want)),unit=height/n,pitch=length/count
  // Broad piers cast shadows down alternating, deeply inset vertical lights.
  p.box(ivory,0,lo+height+.36,0,length,.743,deep*.913)
  for(let j=0;j<=count;j++){
   const u=(j-.5*count)*pitch,side=j===0||j===count
   const width=side?.291:min(.779,pitch*.313)
   p.box(ivory,u,yCentre(),0,width,height+.078,deep*1.716)
   if(!side)p.box(0xaba79d,u-width*.495,yCentre(),deep*.53,.047,height,.369)
  }
  function yCentre(){return lo+height*.5}
  for(let j=0;j<count;j++){
   const u=(j+.5-count*.5)*pitch,ps=p.sub(u,0,pitch,0)
   const bay=pitch*.766
   for(let i=0;i<n;i++){
    const h=lo+unit*i
    revealWindow(ps,bay,unit-.471,.081,h+unit*.5+.21,1,false,true)
    ps.box(i===0?trim:0x77827c,0,h+.21,.046,pitch,.448,.284)
    ps.box(0xc8cac1,0,h+.442,.106,bay,.051,.24)
    ps.box(steel,0,h+unit*.71,.122,bay,.05,.123)
    detail(true)
    if(i&&j%3===1)ps.box(0x8d9089,0,h+.639,.137,bay,.119,.032)
    detail(false)
   }
  }
 }
 function apronRoof(p,H,amplitude=1.247,depth=1){
  rakedRoof(p,0x45474a,ivory,t=>H-amplitude*(1-4*t*t),H-amplitude-.232,depth,16)
 }
 function atelier(b,row){
  const [u,v,U,V,H]=row,s=Math.sign(u),a=min(abs(u),abs(U)),w=U-u,d=V-v
  const x=mid(u,U),z=mid(v,V),p=O.sub(x,z,w,d)
  const high=H-1.344,n=4,end=5.436,l=9.618
  const cc=O.sub(a*s,V)
  stairCore(cc,b,s,H,n)
  const first=d-l,rest=w-end
  p.box(ivory,0,high*.5,-l/2,w,high,first)
  p.box(ivory,s*end*.5,high*.5,(d-l)*.5,rest,high,l+.021)
  body(b,p,0,-l/2,w,first,high)
  body(b,p,s*end*.5,(d-l)*.5,rest,l,H)
  // The broad entrance side has three studio lights and a recessed orange loggia.
  const face=cc.sub(s*(end+4.14),0,8.131,.362)
  studioBays(face,high+.197,n,.123,2.71,.643)
  const box=cc.sub(s*(w-1.527),0,3.134,.311)
  box.box(orange,0,high*.5,.038,3.16,high,.143)
  for(let j=0;j<n;j++){
   const lo=.169+j*4.539
   box.box(0x692813,s*.992,lo+1.921,.088,.875,3.67,.125)
   box.box(steel,0,lo,-.406,2.959,.275,2.181)
   box.box(rail,0,lo+.563,.638,2.939,1.047,.054)
   box.box(charcoal,0,lo+1.112,.638,3.017,.077,.085)
   for(let k of sides)box.box(ivory,k*1.459,lo+2.388,.297,.279,4.776,.842)
  }
  const north=cc.sub(0,-(d+l)/2,first,0,-s*PI/2)
  studioBays(north,high+.342,n,.172,3.265,.631)
  const south=cc.sub(s*w,-d*.5,d,0,s*PI/2)
  studioBays(south,high+.342,n,.172,3.463,.518)
  for(let i=0;i<3;i++)p.box(trim,(i-1)*4.515,high+.072,0,2.611,.143,d-.772)
  apronRoof(p,H)
 }
 function inner(b,row){
  const [u,v,U,V,H]=row,s=Math.sign(u),w=U-u,d=V-v,P=O.sub(mid(u,U),mid(v,V),w,d)
  const A=H-.943
  P.box(ivory,0,A*.5,0,w,A,d)
  body(b,P,0,0,w,d,H)
  for(let k of sides){
   studioBays(P.sub(k*w/2,0,d-.139,0,k*PI/2),A,4,.132,3.086)
  }
  const west=P.sub(0,-d/2,w,0,PI)
  studioBays(west,A,4,.169,3.14)
  const c=P.sub(-s*(w/2-3.783),d/2,7.563,0)
  studioBays(c,A,4,.126,1.696,.718)
  const t=P.sub(s*(w/2-5.314),d/2,10.643,0)
  t.box(orange,0,A*.5,.054,10.342,A-.214,.121)
  t.box(soffit,-s*4.961,A*.5,.393,.468,A,.749)
  for(let j=0;j<4;j++){
   const a=.06+j*4.08,h=a+2.04
   t.box(0x4c392c,s*3.676,h,.179,1.783,2.731,.139)
   t.box(ivory,s*3.719,a+.324,.956,3.241,1.543,.292)
   t.box(ivory,-s*3.776,h+.304,.952,3.201,1.543,.299)
   t.beam(ivory,[s*2.19,a+.31,.951],[-s*2.196,h+.31,.951],.292,1.555)
   t.beam(charcoal,[s*2.19,a+1.171,.731],[-s*2.196,h+1.171,.731],.083,.068)
   t.beam(0x923614,[s*2.18,a-.181,.523],[-s*2.199,h-.181,.523],.854,.242)
   for(let k=0;k<13;k++){
    const u=s*(2-k/3),y=a+k*.167
    t.box(0xbdab9a,u,y,.586,.347,.166,.641)
   }
   for(let k of sides)t.box(ivory,k*5.01,h,.446,.632,4.129,1.084)
  }
  t.box(ivory,0,A-.449,.569,10.797,1.031,1.26)
  apronRoof(P,H,.966)
 }
 function west(b,row){
  const [u,v,U,V,H]=row,s=Math.sign(u),w=U-u,d=V-v
  const p=O.sub(mid(u,U),mid(v,V),w,d)
  p.box(ivory,0,(H-1.11)*.5,0,w,H-1.11,d)
  body(b,p,0,0,w,d,H)
  for(let i of sides)studioBays(p.sub(w*.5*i,0,d,0,i*PI/2),H-1,4,.117,2.742)
  if(s<0)studioBays(p.sub(0,-d/2,w,0,PI),H-1,4,.117,2.738)
  else{
   const t=p.sub(0,-d/2,w,0,PI)
   revealWindow(t,w-.8,3.543,.069,7.668,6,false,true)
   revealWindow(t,w-.8,3.571,.069,12.034,6,false,true)
  }
  apronRoof(p,H,1.121)
 }
 function crossing(b,row){
  const [u,v,U,V,H]=row,w=U-u,d=V-v
  const p=O.sub(mid(u,U),mid(v,V),w,d)
  p.box(rim,0,4.379,0,w,.482,d)
  p.box(ivory,0,H-.22,0,w,.447,d)
  for(let k of sides){
   const t=p.sub(0,k*d/2,w,0,k>0?0:PI)
   for(let j=0;j<2;j++)revealWindow(t,w,3.624,.011,6.449+j*4.281,4)
   t.box(ivory,0,8.594,0,w,.698,.496)
  }
  body(b,p,0,0,w,d,H,4.125)
 }
 function south(b,row){
  const [u,v,U,V,H,key]=row,p=O.sub(mid(u,U),mid(v,V),U-u,V-v)
  const w=p.w,d=p.d,high=H-1.32
  if(key==='southEast'){
   // The 5-storey corner facing the bridge has the same double return.
   const front=O.sub(u,V)
   stairCore(front,b,1,H,5)
   p.box(ivory,0,high*.5,-9.618/2,w,high,d-9.618)
   p.box(ivory,2.718,high*.5,(d-9.618)/2,w-5.436,high,9.62)
   const t=front.sub(0,-(d+9.618)/2,d-9.618,0,-PI/2)
   studioBays(t,high,5,.133,2.932,.612)
   const doorBay=front.sub(10.498,0,9.99,0)
   studioBays(doorBay,high,5,.123,2.531,.562)
   const q=front.sub(18.073,0,4.758,0)
   q.box(orange,0,high/2,.03,4.872,high,.138)
   const wing=plan(b)
   for(let j=0;j<5;j++){
    const door=wing?.levels[j]?.links?.find(e=>e.gallery)
    if(door){
     // Match the four inset balcony floors to their storeys. Extend
     // the original coping by 0.40 m to clear a standing visitor.
     const y=door.y,H=wing.levels[j].top-y+.209
     q.box(0x863e1d,1.275,y+1.411,.102,.743,2.822,.098)
     q.box(0x414e4b,.417,y+2.486,.123,1.734,.181,.158)
     q.box(steel,0,y-.135,.666,4.752,.272,1.448)
     q.ground(0,.666,4.752,1.448,y+.001,true)
     for(const k of sides){
      q.box(ivory,k*2.357,y+H/2,.446,.337,H,.913)
      q.box(rail,k*2.296,y+.618,1.121,.052,1.141,.521)
      q.box(charcoal,k*2.296,y+1.193,1.121,.088,.079,.568)
      body(b,q,k*2.296,.681,.149,1.393,y+1.243,y-.134)
     }
     q.box(rail,0,y+.618,1.36,4.719,1.141,.058)
     q.box(charcoal,0,y+1.193,1.36,4.708,.079,.085)
     body(b,q,0,1.36,4.713,.093,y+1.24,y-.134)
     continue
    }
    let y=j*4.145+.112
    q.box(0x863e1d,1.042,y+1.411,.102,1.17,2.822,.098)
    q.box(0x414e4b,.417,y+1.307,.123,1.517,2.412,.159)
    q.box(steel,0,y,.479,4.752,.272,1.011)
    q.box(rail,0,y+.667,.961,4.719,1.102,.058)
    q.box(charcoal,0,y+1.23,.961,4.708,.064,.085)
    for(const a of sides)q.box(ivory,a*2.357,y+2.121,.446,.337,4.264,.913)
   }
   const t2=front.sub(29.535,0,w-20.731,0)
   studioBays(t2,high,5,.105,3.582,.724)
   studioBays(p.sub(w*.5,0,d,0,PI/2),high,5,.132,3.39,.416)
   studioBays(p.sub(-7.408,-d*.5,w-14.88,0,PI),high,5,.173,3.24,.491)
  }else if(key==='southWest'){
   // The long low white podium follows the short garden wall.
   p.box(ivory,0,high*.5,0,w,high,d)
   for(const k of sides){
    const g=p.sub(0,k*d*.5,w,0,k>0?0:PI)
    studioBays(g,high,5,.116,3.557,.463)
    const m=p.sub(k*w*.5,0,d,0,k*PI/2)
    revealWindow(m,d-.861,2.264,.085,1.421,7)
    m.box(ivory,0,4.519,.618,d,3.389,1.251)
    for(let n=0;n<3;n++)revealWindow(m,d-2.064,3.875,.079,8.73+4.163*n,7,true)
   }
  }else{
   p.box(ivory,0,high/2,0,w,high,d)
   for(let k of sides){
    const f=p.sub(w*.5*k,0,d,0,k*PI/2)
    studioBays(f,high,5,.116,4.032,.523)
   }
  }
  body(b,p,0,0,w,d,H)
  apronRoof(p,H)
 }
 function kiln(b,row){
  const [u,v,U,V,H]=row,p=O.sub(mid(u,U),mid(v,V),U-u,V-v)
  const w=p.w,d=p.d
  p.box(concrete,0,2.064,0,w,4.481,d)
  body(b,p,0,0,w,d,H)
  for(const s of sides){
   p.beam('roof',[0,H,0],[s*(w*.5+.401),4.373,0],d+.43,.174)
   p.box(lite,s*(w*.5+.346),4.271,0,.141,.215,d+.59)
   p.face(concrete,[[0,H,d*.5*s],[w*.5,4.232,d*.5*s],[-w*.5,4.232,d*.5*s]],[0,0,s])
   p.box(edge,w*.5*s,.192,0,.086,.407,d)
   for(const k of sides){
    p.cyl(lite,s*(w*.5+.149),2.11,(d*.5-.223)*k,.052,.052,4.245)
    p.beam(lite,[s*(w*.5+.149),4.226,(d*.5-.223)*k],[s*(w*.5+.339),4.217,(d*.5-.223)*k],.145)
   }
  }
  const g=p.sub(-w/2,0,d,0,-PI/2)
  revealWindow(g,8.245,1.216,.064,2.706,5,true)
  const e=plan(b)?.entrances.find(a=>a.kilnDoor)
  if(e){
   const gap=e.w*.5+.015,strip=2.463*.5-gap
   for(const k of sides){
    const u=-6.219+k*(gap+strip*.5)
    g.box(0x525756,u,1.352,.049,strip,2.722,.109)
    for(let j=0;j<5;j++)g.box(steel,u,.417+j*.064,.106,strip-.053,.039,.054)
   }
   g.box(0x525756,-6.219,2.652,.049,2.463,.118,.109)
  }else{
   g.box(0x525756,-6.219,1.352,.049,2.463,2.722,.109)
   for(let j=0;j<5;j++)g.box(steel,-6.219,.417+j*.064,.106,2.204,.039,.054)
  }
  g.box(steel,-6.219,2.891,.644,3.022,.119,1.45)
  // The east end abuts the adjoining atelier. Keep its number on the
  // exposed wall of the same kiln bay beside the south service door.
  const t=g.sub(-4.488,0)
  t.box(0x192d48,0,2.214,.086,.663,.736,.172)
  t.box(0x2d4966,0,2.55,.181,.638,.056,.031)
  t.sign('13',0,2.21,.187,.576,.575,'#efece5',null)
 }
 function hall(b,row){
  const [u,v,U,V,H,key]=row,w=U-u,d=V-v,p=O.sub(mid(u,U),mid(v,V),w,d)
  let tall=key==='hall'
  if(!tall){
   // A narrow upper crossing leaves a transverse path to the studios.
   body(b,p,0,0,w,d,H,4.409)
   p.box(trim,0,4.677,0,w,.525,d)
   p.box(ivory,0,H-.447,0,w,.878,d)
   for(let s of sides){
    const q=p.sub(s*w*.5,0,d,0,s*PI/2)
    revealWindow(q,d-.094,5.528,.082,7.645,9,true)
    p.box(ivory,s*(w/2-.463),2.162,0,.627,4.708,.717)
    body(b,p,s*(w/2-.463),0,.634,.74,4.617)
   }
   slab(p,0,0,w+1.14,d,.082)
   lights(p,5,3,4.387,2.155)
   lights(p,5,3,4.387,-2.155)
   return
  }
  p.box(ivory,0,H/2,0,w,H,d)
  body(b,p,0,0,w,d,H)
  const q=p.sub(0,-d/2,w,0,PI)
  studioBays(q,H,3,.143,4.53,.66)
  for(let s of sides){
   const t=p.sub(s*w/2,0,d,0,s*PI/2)
   for(let j of [-1,0,1]){
    revealWindow(t,d-4.28,3.619,.134,8.7+j*5.273,8,true)
   }
   const g=p.sub(s*7.131,d*.5)
   revealWindow(g,1.693,4.32,.083,13.798,3)
   for(let k=0;k<12;k++)g.box(0x795e49,(k-5.5)*.137,13.784,.179,.057,4.386,.151)
  }
  p.box(rim,0,H+.019,0,w+.23,.175,d+.231)
  p.box(ivory,2.997,H+.911,-3.37,6.899,1.838,5.441)
  p.box(steel,2.997,H+1.863,-3.37,7.141,.159,5.662)
  for(let j=0;j<4;j++)p.box(0xa9a9a3,(j-1.5)*2.883,H+.181,4.249,2.16,.287,3.671)
 }
 function acUnit(p,u,y,v,small=1){
  p.box(0xcdcec6,u,y,v,.872*small,.597*small,.369*small)
  p.box(0xa4a7a2,u-.293*small,y,v+.189*small,.198*small,.523*small,.017)
  for(let k of [-.244,.244])p.box(0x717a74,u+k*small,y-.354*small,v,.073,.072,.531*small)
  detail(true)
  for(let k=0;k<7;k++)p.box(edge,u+.123*small,y+(k-3)*.066*small,v+.198*small,.568*small,.025,.043)
  p.beam(0xd5d1bf,[u-.343*small,y-.123,v],[u-.52*small,y-.618,v-.347],.047)
  detail(false)
 }
 function internationalCourt(b){
  // V14 at 398.7 seconds. The dark head beam spans the open north gate.
  // R095 is kept clear through the opening and beneath the inner walkway.
  const q=new Frame({x:353.105,z:-541.78})
  const coal=0x21272a,steel=0x393e3f,base=0x999892
  if(!Array.isArray(b.collision))b.collision=[b.poly]
  q.box(coal,0,4.367,.02,22.044,.828,.843)
  q.box(steel,0,4.822,0,22.938,.176,3.799)
  q.box(0x181f1e,0,4.953,0,23.214,.139,4.087)
  q.box(0x262b2c,0,4.717,-1.818,22.869,.213,.079)
  q.box(0x34393b,0,4.732,1.76,22.891,.193,.124)
  body(b,q,0,0,23.21,4.08,5.04,3.95)
  for(let s of sides){
   const width=s<0?62.94:104.271
   const f=q.sub(s*(9.581+width/2),.029,width,.361)
   f.box(0xe2e0d6,0,1.761,0,width,3.556,.361)
   f.box(0x2a3031,0,3.573,0,width+.059,.084,.428)
   f.box(base,0,.198,0,width,.399,.392)
   for(let i=0;i<round(width/3.519);i++){
    const pitch=width/round(width/3.519)
    f.box(0x66615c,-width/2+(i+.5)*pitch,(i%2===0?1.147:2.126),0,pitch,.026,.378)
    f.box(0x66615c,-width/2+i*pitch,1.91,0,.033,3.192,.379)
   }
   body(b,f,0,0,width,.388,3.626)
   q.box(coal,s*7.241,1.986,0,4.811,4.07,.594)
   for(let i of sides)planks(q,s*7.184,.348*i,2.021,4.669,3.931,.238,32,0x242522)
   q.box(0x202421,s*4.866,2.02,0,.273,4.064,1.072)
   body(b,q,7.182*s,0,4.957,.932,4.232)
   for(let j=0;j<8;j++)q.box(0x303532,s*(.61+j*1.384),4.663,0,.04,.141,3.591)
  }
  slab(q,0,2.991,9.503,10.19,.049)
  slab(q,1.452,10.515,12.398,7.165,.06)
  lights(q,6,1.571,3.914,-.239)
 }
 const musicTop=finish('concrete','月明深灰屋面',3.629,`
   vec2 s=abs(fract(sxP.xz/vec2(3.566,.463)+.5)-.5);
   float seam=1.-smoothstep(.001,.009+.336*fwidth(sxP.z),min(s.x,s.y));
   diffuseColor.rgb=(vec3(.036,.038,.041)+diffuseColor.rgb*.043)*(1.-seam*.34);
 `,0x414449)
 // A three-sided classroom wing wraps around a small planted lightwell.
 // The recital room forms the fourth side. Subdivide the real envelope
 // in world space so that roof coverage, collision and rain use one cut.
 function musicCourt(b,p,w,d,H){
  const [x,z,X,Z]=b.patio.bounds,[doorZ,span,top]=b.patio.west
  const a=p.x-d*.5,n=p.z-w*.5,s=p.z+w*.5
  const centre=mid(x,X),depth=Z-z,width=X-x
  const F=new Frame()
  const coral=0x753d32
  const build=(x0,z0,x1,z1,y=0,high=H)=>{
   const u=mid(x0,x1),v=mid(z0,z1)
   F.box(0xd1cbbd,u,mid(y,high),v,x1-x0,high-y,z1-z0)
   body(b,F,u,v,x1-x0,z1-z0,high,y?y:-.124)
  }
  build(a,n,X,z)
  build(a,Z,X,s)
  build(a,z,x,doorZ-span/2)
  build(a,doorZ+span/2,x,Z)
  build(a,doorZ-span/2,x,doorZ+span/2,top)
  const roofPart=(x0,z0,x1,z1)=>{
   const u=mid(x0,x1),v=mid(z0,z1)
   F.box(coral,u,H-.143,v,x1-x0,.786,z1-z0)
   F.box(musicTop,u,H+.267,v,x1-x0+.014,.093,z1-z0+.011)
  }
  roofPart(a-.626,n-.623,X+.636,z+.642)
  roofPart(a-.626,Z-.64,X+.636,s+.599)
  roofPart(a-.626,z+.643,x+.651,Z-.641)
  const aisle=new Frame({x:a,z:doorZ,a:PI/2})
  slab(aisle,0,(x-a)/2-.483,span+.025,x-a+3.262,.132,paving)
  slab(aisle,0,-2.577,span+.331,2.992,.064,paving)
  aisle.box(0xced1cb,0,top-.034,(x-a)/2,span,.071,x-a)
  for(const k of sides){
   const edge=k*(span*.5+.028)
   aisle.box(0xd8d3c3,edge,top*.5,(x-a)*.5,.106,top,x-a)
   aisle.box(0xb39980,edge,.553,(x-a)*.5,.123,.959,x-a-.023)
   aisle.box(0x6f6d64,edge,.18,(x-a)*.5,.15,.144,x-a-.021)
   for(const t of [-.135,x-a+.135]){
    aisle.box(0xe7e3d6,edge,top/2,t,.251,top,.347)
    aisle.box(trim,edge,.292,t,.282,.594,.395)
    aisle.box(steel,edge,top-.163,t,.291,.203,.395)
   }
   const v=mid(0,x-a)+k*1.274
   aisle.box(rim,0,top-.076,v,1.176,.074,.163)
   aisle.box(light,0,top-.107,v,1.105,.044,.115)
  }
  for(const t of [-.311,x-a+.347]){
   aisle.box(0xe8e4dc,0,top+.106,t,span+.531,.296,.751)
   aisle.box(0x8d8979,0,top+.233,t,span+.622,.103,.832)
  }
  const sideA=new Frame({x:centre,z,a:0,w:width})
  const sideB=new Frame({x:centre,z:Z,a:PI,w:width})
  const sideC=new Frame({x,z:mid(z,Z),a:PI/2,w:depth})
  const sideD=new Frame({x:X,z:mid(z,Z),a:-PI/2,w:depth})
  for(const e of [sideA,sideB,sideC,sideD]){
   const left=e===sideC,stage=e===sideD,n=left?4:stage?5:3
   const step=e.w/n
   for(let k=0;k<3;k++){
    const h=2.284+3.934*k
    for(let j=0;j<n;j++){
     const u=step*(j+.5-n/2),q=e.sub(u,0)
     if(left&&!k&&abs(q.z-doorZ)<span/2+1.314)continue
     if(stage&&k<2){
      q.box(0x795740,0,h+.415,.079,1.801,.847,.093)
      for(let r=-4;r<=4;r++)q.box(0x494844,0,h+.431+.074*r,.146,1.665,.037,.094)
     }else{
      revealWindow(q,step*.543,1.983,.126,h,2,true)
      q.box(0xacada7,0,h-1.013,.182,step*.594,.144,.42)
      if(!stage&&k>0&&(j+k)%3!==0)acUnit(q,step*.371,h+.178,.364,.835)
     }
    }
    if(e===sideA||e===sideB){
     e.box(0xeee9dd,0,h+1.361,.552,e.w,.242,1.531)
     e.box(0x85776b,0,h+1.278,1.327,e.w,.124,.076)
     if(k)for(let t of sides)e.box(steel,0,h-1.137+t*.337,1.201,e.w,.062,.067)
     if(k)for(let j=0;j<=14;j++)e.box(steel,e.w*(j/14-.5),h-1.311,1.202,.043,1.147,.049)
    }
   }
   for(let i of sides){
    const u=(e.w*.5-.597)*i
    if(!left)e.cyl(0xb4aca3,u,H/2,.249,.076,.076,H-.32,9)
    for(let j=0;j<6;j++)if(!left)e.box(0x736d69,u,.683+2.182*j,.252,.193,.028,.184)
   }
   e.box(0x66413a,0,H-.209,.42,e.w,.473,1.175)
   e.box(0x565552,0,H+.069,.43,e.w,.09,1.218)
  }
  // Four strips, separated from the grass by a low masonry kerb.
  const strip=2.243
  for(const i of sides){
   slab(F,centre,mid(z,Z)+i*(depth-strip)/2,width,strip,.122,paving)
   slab(F,centre+i*(width-strip)/2,mid(z,Z),strip,depth-strip*2,.119,paving)
   for(const t of sides){
    if(t>0)F.box(trim,centre, .177,mid(z,Z)+i*(depth/2-strip),width-2*strip,.196,.126)
    else F.box(trim,centre+i*(width/2-strip),.177,mid(z,Z),.126,.196,depth-strip*2)
   }
  }
  F.box('grass',centre,.044,mid(z,Z),width-2*strip,.167,depth-strip*2)
  F.ground(centre,mid(z,Z),width-2*strip,depth-strip*2,.139)
  for(const i of sides){
   const u=centre+i*6.197
   F.box(0x67564a,u,1.957,mid(z,Z)+3.776,.183,.556,.274)
   F.box(light,u-i*.11,1.954,mid(z,Z)+3.776,.21,.392,.216)
   const q=F.sub(centre,mid(z,Z)+i*3.519,0,0,i===1?0:PI)
   for(const k of sides){
    q.box(rim,1.161*k,.323,0,.106,.412,.47)
    q.box(steel,1.161*k,.546,0,.11,.064,.512)
   }
   for(let j=-2;j<=2;j++)q.box(cedar,0,.613,.108*j,2.887,.078,.094)
   body(b,q,0,0,2.882,.536,.659)
  }
 }
 function tiledBlock(b,row){
  const [u,v,U,V,H,key]=row,w=U-u,d=V-v,p=O.sub(mid(u,U),mid(v,V),w,d)
  const main=key==='tile'
  if(main)musicCourt(b,p,w,d,H)
  else{
   p.box(0xd1cbbd,0,H*.5,0,w,H,d)
   body(b,p,0,0,w,d,H)
  }
  for(let s of sides){
   if(main?s===1:s===-1)continue
   const q=p.sub(0,s*d/2,w,0,s>0?0:PI)
   const split=(m,y,z,h,d)=>{
    if(!main||y>3.339){q.box(m,0,y,z,w,h,d);return}
    const [zz,width]=b.patio.west
    const c=zz-q.z
    for(const l of sides){
     const len=w/2-c*l-width/2
     q.box(m,l*(w-len)/2,y,z,len,h,d)
    }
   }
   split(0xb9977a,.793,0,1.646,.234)
   const n=round(w/4.077),pitch=w/n
   for(let j=0;j<n;j++){
    const a=(j-(n-1)*.5)*pitch
    for(let k=0;k<3;k++){
     const t=q.sub(a,0)
     if(main&&s<0&&j===4&&k===0)continue
     if(main&&s<0&&j===6&&k===0){
      entry(q.sub(a,0,pitch,0),b,3.398,3.761,2.116,true)
      continue
     }
     const h=2.168+k*3.941
     const width=main?1.812:pitch*.734
     t.box(0x8e7f70,0,h,.069,width+.127,2.362,.181)
     revealWindow(t,width,2.147,.177,h,main?2:3,true)
     if(main&&k===0){
      for(let i of [-1,1])t.box(0x3c4442,0,h+i*.812,.317,width+.151,.044,.073)
      detail(true)
      for(let i=-6;i<=6;i++)t.box(0x424542,i*.156,h,.308,.026,2.208,.031)
      detail(false)
     }
     if((j+k)%5!==1||main)acUnit(t,-pitch*.387,h+.273,.409)
    }
   }
   detail(true)
   for(let i=1;i<56;i++)split(i<8?0x897666:0xb6b5ad,i*.224,.065,.013,.013)
   detail(false)
  }
  for(const s of sides){
   if(s>0&&!main)continue
   const t=p.sub(s*w*.5,0,d,0,s*PI/2)
   for(let j=0;j<3;j++){
    if(s>0&&main&&j<2){
     const short=t.sub(5.932,0)
     revealWindow(short,4.451,1.953,.126,2.186+j*3.936,3,true)
     continue
    }
    revealWindow(t,d-1.557,2.039,.047,2.217+j*3.941,6,true)
    if(s<0)t.box(0xe5e1d9,0,3.681+j*3.941,.54,d+1.139,.342,1.248)
   }
  }
  if(!main){
   p.box(0x753d32,0,H-.143,0,w+1.161,.786,d+1.264)
   p.box(musicTop,0,H+.267,0,w+1.29,.093,d+1.357)
  }else{
   const q=p.sub(0,-d*.5,w,0,PI)
   for(let j=-4;j<=4;j++)q.cyl(0xd6d3c8,j===1?6.329:j*4.816,H/2,.152,.072,.073,H)
  }
 }
 function gallery(b,row){
  const [u,v,U,V,H]=row,w=U-u,d=V-v,g=O.sub(0,V,w,d)
  // V14, the west stone apron between the dormitory and the studios.
  slab(O,-.21,269.668,52.143,13.439,.059)
  const bottom=rise,Y=4.366,rimHeight=H-.922
  slab(g,0,-d/2,w,d,bottom,paving)
  g.box(charcoal,0,4.592,-d/2-.31,w,.191,d-.644)
  g.box(0x817b6b,0,4.765,-d/2-.418,w,.187,d-.861)
  body(b,g,0,-d/2,w,d,H,4.356)
  const y=t=>10.91+1.094*t*t
  const f=t=>-1.047+1.046*t*t
  const shift=k=>k*.5*w/10
  const fx=k=>abs(k)<=2?f(.2):f(k/10)
  // Ground and roof share the curve. All uprights land on a panel boundary.
  for(let j=-10;j<10;j++){
   const x=shift(j),X=shift(j+1),z=fx(j),Z=fx(j+1)
   const p=g.sub(mid(x,X),mid(z,Z),hypot(x-X,z-Z),0,atan2(z-Z,X-x))
   const high=y((j+.5)/10)
   p.box(pane,0,mid(4.47,high),0,p.w+.055,high-4.46,.046)
   p.box(0x314644,0,4.621,.041,p.w+.054,.23,.098)
   p.box(rim,0,7.241,.041,p.w+.054,.082,.1)
   if(j< -2||j>=2){
    p.box(pane,0,mid(4.517,bottom),0,p.w+.021,4.523-bottom,.045)
    p.box(0x2b4040,0,3.553,.041,p.w+.057,.073,.109)
    p.box(rim,0,1.586,.032,p.w+.034,.069,.074)
    body(b,p,0,0,p.w+.021,.091,4.57)
   }
   if(abs(j)>=2)g.box(rim,x,mid(bottom,y(j/10)),z,.079,y(j/10)-bottom,.154)
   else g.box(rim,x,mid(3.554,y(j/10)),z,.079,y(j/10)-3.554,.154)
   g.beam(0x3e514e,[x,y(j/10),z],[X,y((j+1)/10),Z],.164,.166)
   // A shallow drip overhang traverses the joint between the two storeys.
   g.beam(edge,[x,4.554,z-.43],[X,4.554,Z-.43],.774,.241)
  }
  door(b,g.sub(0,fx(0)),4*shift(1),4.049,bottom,3.009)
  const ceilPlane=g.sub(0,-d*.5-.493,w,d-.964)
  rakedRoof(ceilPlane,0x4b504e,0xb9b9ad,t=>rimHeight+3.796*t*t,10.497)
  g.box(0xdbcfc1,0,10.449,-d/2-.61,w,.209,d-1.161)
  g.box(0xccd2bc,0,8.728,-7.713,18.132,3.559,.423)
  g.box(0x484c43,0,8.113,-7.428,18.162,.099,.19)
  for(let j=-7;j<=7;j++)g.box(0x9b9e84,j*1.221,9.387,-7.498,.067,2.042,.129)
  for(let k of sides){
   let a=g.sub(k*w*.5,-d*.5,d,0,k*PI/2)
   a.box(0xeee8d3,0,mid(4.615,rise),0,d,4.615-rise,.312)
   a.box(pane,0,8.133,0,d,6.967,.051)
   for(let j=-6;j<=6;j++)a.box(rim,j*d/13,8.173,.029,.067,7.016,.128)
   a.box(rim,0,8.067,.033,d,.088,.142)
   a.box(0x687775,0,11.683,0,d,.656,.144)
   body(b,a,0,0,d,.321,4.673)
  }
  // The stoneware cases of the older gallery now sit behind the curved glass.
  artLink(g.sub(0,-.88),w-.041,15.721)
  g.box(ivory,0,mid(bottom,4.589),-d,w,4.589-bottom,.334)
  g.box(0xc9c5b6,0,8.174,-d,w,7.213,.312)
  body(b,g,0,-d,w,.339,H)
  kit.paint?.(paint)
  const art=wallPrints(kit)
  const hanging=(p,i,W=1.142,B=2.16)=>{
   const y=2.357,f=.042
   p.box(0x927456,0,y,.051,W+.066,B+.063,.088)
   p.box(0xf0e9da,0,y,.106,W+.002,B+.003,.057)
   for(const s of sides){
    p.box(0xb89867,s*(W/2+.016),y,.133,f,B+.066,.054)
    p.box(0xc5aa77,0,y+(B/2+.016)*s,.133,W+.064,f,.055)
    p.box(0x978057,.209*W*s,(y+B/2+Y)/2,.053,.006,Y-y-B*.5,.008)
   }
   p.box(0xe5e3d6,W*.5+.173,1.792,.039,.137,.095,.024)
   for(let j=0;j<3;j++)p.box(j===0?0x696764:0x92918c,W*.5+.157,1.817-j*.018,.054,j?.081:.049,.006,.003)
   art(p,i,W*.819,B*.864,y,.14)
  }
  // V14 does not see the rear of this room. The exhibition fit-out is
  // inferred from the university visit on 11 April 2026, with original art.
  g.box(terrazzo,0,.553,-d/2-.563,w,.026,d-1.14)
  g.box(0x1f2323,0,4.508,-d/2-.58,w,.065,d-1.156)
  detail(true)
  for(let j=-34;j<=34;j++)g.box(0x444747,j*.358,Y,-d/2-.552,.028,.127,d-1.174)
  for(let j=0;j<=51;j++)g.box(0x414242,0,Y,-1.094-j*.354,w,.124,.027)
  detail(false)
  for(const s of sides){
   for(let n=0;n<3;n++){
    const x=(n===0?2.972:n===1?7.112:10.877)*s
    g.box(0x202223,x,Y-.096,-10.242,.067,.114,16.832)
    for(let k=0;k<7;k++){
     const z=-3.054-k*2.459
     g.cyl(0x252322,x,Y-.251,z,.087,.079,.225)
     g.cyl(light,x,Y-.367,z,.069,.073,.018)
    }
    g.box(light,s*(n===2?11.837:2.11+n*6.21),Y-.024,-14.15,.058,.077,9.144)
   }
   const side=g.sub(s*(w*.5-.162),-d*.5,d,0,-s*PI/2)
   for(let j=0;j<7;j++)hanging(side.sub((j-3)*2.372,0),(s===1?5:11)+j,1.071+(j%3)*.101,j%3===1?1.536:2.419)
   side.box(0x2f3333,0,.624,0,d,.137,.108)
   // Two walk-around partition walls and a pair of settees.
   for(let j=0;j<2;j++){
    const x=s*(j?4.313:7.088),z=-6.352-j*7.79
    g.box(0xe8e3d6,x,mid(.56,Y),z,6.859,Y-.641,.238)
    g.box(0x302e2a,x,.639,z,6.918,.176,.294)
    body(b,g,x,z,6.92,.296,4.28)
    for(let dir of sides){
     let t=g.sub(x,z+.121*dir,6.859,0,dir>0?0:PI)
     for(let k=-1;k<=1;k++)hanging(t.sub(k*2.039,0),((s+1)*4+j+2)*3+k+dir,1.053,j?2.169:1.695)
     t.box(light,0,Y-.107,.201,6.648,.046,.059)
    }
   }
   const a=g.sub(s*6.282,-10.173,2.273,.742)
   a.box(0x87583c,0,1.02,0,2.216,.111,.694)
   a.box(0x764027,0,.938,0,2.061,.085,.568)
   for(let k of sides)a.box(0x493d31,k*.892,.771,0,.109,.407,.597)
   body(b,a,0,0,2.217,.703,1.056)
   const pot=g.sub(s*11.553,-1.384)
   plantPot(kit,pot,0,.562,0,1.7,0x4c803d,true,s)
   body(b,pot,0,0,.71,.71,2.056)
   const t=g.sub(s*5.761,-16.472)
   t.box(0xdedacf,0,4.216,0,1.161,.14,1.138)
   t.box(0x575956,0,4.127,0,.861,.05,.802)
   for(let i=-4;i<=4;i++)t.box(0xb9b7aa,i*.084,4.091,0,.022,.025,.774)
  }
  for(let i=-5;i<=5;i++)hanging(g.sub(i*2.076,-d+.175),14+i,1.142,2.053)
  art.flush()
  kit.paint?.(null)
 }
 const innerLanes=eastLane(kit,{Frame,block,finish,detail,seedOf,ivory,slab,threshold,door,acUnit,duct,entry})
 const draw={porch,screen,glass:gallery,hall,link:hall,atelier,inner,crossing,west,kiln,southEast:south,southWest:south,southBar:south,tile:tiledBlock,tileBack:tiledBlock}
 return b=>{
  if(b.id==='HD-INT-1'){internationalCourt(b);return}
  if(/^HD-D[123]$/.test(b.id))return innerLanes.dorm(b)
  if(/^HD-OLD[2356]$/.test(b.id))return innerLanes.teaching(b)
  if(b.id==='HD-OLD1')return eastMuseum(b,kit,{Frame,block,finish,detail,slab,threshold,door,acUnit})
  b.collision=[]
  for(const v of b.volumes){
   if(v[5]==='musicLobby')continue
   if(v[5]==='recital')yueMing(b,kit,{Frame,block,finish,detail,slab,threshold,door,acUnit,duct})
   else draw[v[5]](b,v)
  }
  if(b.id==='HD-ART-1')boulder(b)
 }
}
