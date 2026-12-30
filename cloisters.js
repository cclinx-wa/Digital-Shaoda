// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 535ba66136298474
// 理工楼、志廉楼。总平 TEACHING、UAD 秋季竣工照和两院活动照片。
// The axis goes through both open halls. All dimensions are in metres.
import {galleryDecks} from './walkways.js'
const {abs,sin,cos,hypot,max,min,ceil,floor,round,sqrt,PI,pow}=Math
export function cloisters(map,kit,{Frame,detail,block,finish,stone,roof,tileRoof,seedOf,rail}){
 const shells=map.buildings
 const lux=finish('generic','黄铜筒灯',0,`
   diffuseColor.rgb=vec3(.77,.63,.436);
   totalEmissiveRadiance+=vec3(3.62,2.57,1.47);
  `,0xffefd2)
 const light=0xe1dfd8,grey=0xb6b9b6,soot=0x2d3439,ink=0x20292e,blue=0x424c58,iron=0x505658
 const steel=0x343938,brass=0xa8916c,jasper=0x999b95,brown=0x563930
 const walkway=finish('stone','绍兴灰 · 庭院铺地',3.331,`
   vec2 coord=sxP.xz/vec2(.732,1.464);
   vec2 dF=max(fwidth(coord),vec2(.0001));
   vec2 q=abs(fract(coord+.5)-.5);
   vec2 j=(1.-smoothstep(vec2(0.),vec2(.006,.003)+.55*dF,q))*min(vec2(1.),vec2(.01,.005)/dF);
   float fleck=fract(sin(dot(floor(coord),vec2(18.61,42.48)))*157.37);
   diffuseColor.rgb=mix(vec3(.42,.43,.447),diffuseColor.rgb,.38)*(.939+.098*fleck-.366*max(j.x,j.y));
   float u=abs(sxP.x-108.),z=sxP.z;
   float axis=1.-smoothstep(5.22,5.64,u);
   float hall=max(1.-smoothstep(11.6,15.1,abs(z+254.64)),1.-smoothstep(11.37,14.67,abs(z+357.94)));
   float pool=smoothstep(2.42,5.326,u)*axis*hall;
   float ca=length(vec2(u-6.866,z+238.899));
   float cb=length(vec2(u-6.446,z+371.501));
   float cc=length(vec2(u-6.682,z+268.61));
   float foot=1.-smoothstep(.315,1.379,min(ca,min(cb,cc)));
   diffuseColor.rgb*=1.-.476*foot-.26*pool-.149*hall*axis;
   totalEmissiveRadiance+=vec3(.081,.054,.032)*hall*(pool+.156);

  `,0xb6babc)
 const shell=finish('stone','石材挂板 · 水院',3.1,`
   vec2 dim=vec2(abs(sxN.x)>.67?sxP.z:sxP.x,sxP.y);
   vec2 coord=dim/vec2(1.134,.653);
   vec2 aa=max(vec2(.0001),fwidth(coord)),g=abs(fract(coord+.5)-.5);
   vec2 bond=(1.-smoothstep(vec2(.0),aa*.51+vec2(.005,.008),g))*min(vec2(1.),vec2(.012,.017)/aa);
   float fleck=fract(sin(dot(floor(coord),vec2(138.61,12.5)))*854.37);
   float m=max(bond.x,bond.y);
   diffuseColor.rgb=mix(vec3(.718,.701,.674),diffuseColor.rgb,.09)*(.94+.073*fleck-.52*m);
   diffuseColor.rgb*=mix(.66,1.,smoothstep(.09,.816,sxP.y));
  `,0xdddcd9)
 const glow=finish('stone','门厅 · 米黄花岗石',2.9,`
   vec2 l=vec2(abs(sxN.x)>.5?sxP.z:sxP.x,sxP.y-.71);
   vec2 c=l/vec2(1.514,.503); c.x+=.5*mod(floor(c.y),2.);
   vec2 aa=max(vec2(.0001),fwidth(c)),g=abs(fract(c+.5)-.5);
   vec2 j=(1.-smoothstep(vec2(.0),aa*.57+vec2(.004,.009),g))*min(vec2(1.),vec2(.008,.018)/aa);
   float joint=1.-.577*max(j.x,j.y);
   vec3 stone=mix(vec3(.718,.664,.564),diffuseColor.rgb,.105)*(.952+.064*fract(sin(dot(floor(c),vec2(31.43,87.56)))*735.3));
   float pool=.22+.3*smoothstep(1.,4.115,sxP.y)+.32*pow(max(0.,.5+.5*cos(l.x*2.29)),2.);
   float down=exp(-.814*abs(sxP.y-4.487))*(.26+.61*pow(max(0.,.5+.5*cos(l.x*2.29)),4.));
   diffuseColor.rgb=stone*joint;
   totalEmissiveRadiance+=vec3(.84,.585,.301)*(.063+pool*.314+down*.512)*joint;
  `,0xded3bd)
 const soffit=finish('concrete','穿堂 · 铝格栅',2.86,`
   float lane=abs(fract(sxP.x*7.026)-.5);
   float close=1.-smoothstep(.016,.163,fwidth(sxP.x));
   diffuseColor.rgb=vec3(.065,.074,.083)*mix(.617,.13+.81*smoothstep(.15,.239,lane),close);
   totalEmissiveRadiance+=vec3(.04,.027,.014)*(.53+.36*cos(sxP.z*1.382));
  `,0x2e3337)
 const eaves=0x45494c
 const facade=s=>new Frame({x:s.x,z:s.z,w:s.width,d:s.depth})
 const post=(g,u,v,y,h,m,w=.364)=>{
  g.box(m,u,y+.5*h,v,w,h,w)
  g.box(iron,u,y+.123,v,w+.139,.261,w+.142)
  g.box(grey,u,y+.285,v,w+.058,.084,w+.061)
  g.box(soot,u,y+h-.114,v,w+.145,.228,w+.152)
 }
 function flagstones(g,u,v,w,d,h=.092,m=walkway){
  g.box(m,u,h*.5-.022,v,w,h+.044,d)
  g.ground(u,v,w,d,h)
 }
 function strip(f,u,v,w,d,y,c=light){
  f.box(c,u,y-.043,v,w,.086,d)
 }
 function col(b,g,u,v,r,h,y=.08){
  g.cyl(ink,u,y+h/2,v,r,r,h,16)
  for(let [H,V,R,t] of [[.115,.067,1.45,iron],[.11,.162,1.253,soot],[.054,.253,1.088,blue],[.18,h-.072,1.216,soot]])
   g.cyl(t,u,y+V,v,r*R,r*(R+.048),H,16)
  g.obstacle(u,v,r*1.268,h+y)
 }
 function pane(g,u,y,v,w,h,m,n=2,fan=true){
  g.box(m,u,y,v,w,h,.105)
  detail(true)
  const h1=h*(fan?.22:.317)
  for(let i=1;i<n;i++)g.box(ink,u+w*(i/n-.5),y,v+.072,.057,h,.079)
  if(h>1.79)g.box(iron,u,y+h1,v+.077,w,.062,.097)
  for(let s of [-1,1])g.box(soot,u+s*(w/2-.034),y,v+.06,.059,h,.129)
  if(fan&&h>2.2&&w>1.64){
   let x=u+w*(.5-.5/n)
   for(let t of [-1,1])g.box(steel,x,y+h1-.581+t*.543,v+.129,w/n-.075,.054,.093)
   g.box(grey,x,y+h1-1.054,v+.205,.232,.027,.06)
  }
  detail(false)
 }
 // Broad shallow masonry arch across the hall. Heights are referenced
 // to the same horizontal paving as the two glazed circulation cores.
 function arch(f,X,z,D,top,y0,rise,m=glow){
  const H=t=>y0+rise*(1-t*t)*(.986+.014*t*t)
  const n=30
  for(let i=0;i<n;i++){
   const a=i*2/n-1,b=a+2/n,A=a*X,B=b*X
   const y=H(a),k=H(b),p=z-D/2,q=z+D/2
   for(let s of [-1,1]){
    const v=s===1?q:p
    f.face(m,[[A,y,v],[B,k,v],[B,top,v],[A,top,v]],[0,0,s])
    f.beam(jasper,[A,y+.03,v],[B,k+.03,v],.043,.078)
    if(i%2===0)f.box(0x8f8a82,A,y+.078,v+s*.013,.014,.093,.031)
   }
   f.face(light,[[A,y,p],[B,k,p],[B,k,q],[A,y,q]],[0,-1,0])
   if(i%2===0)f.box(0x938e85,A,y-.003,z,.018,.007,D)
  }
 }
 function circle(f,b,w,h,R=1.89){
  // A round opening, cropped by its sill below pedestrian waist height.
  const yc=1.472,d=.387,tangent=sqrt(R*R-(yc-.091)**2)
  for(const s of [-1,1]){
   f.box(shell,s*(w*.5+R)/2,h/2,0,w/2-R,h,d)
   block(b,f,s*(w*.5+tangent)/2,0,w/2-tangent,d,-.06,h)
   f.box(iron,s*(w*.5+R)/2,.149,0,w/2-R,.122,d+.091)
  }
  const edge=[-.1935,.1935]
  for(let dir of [-1,1]){
   const n=dir===1?32:16,start=dir===1?0:Math.acos((yc-.091)/R)
   for(let i=-n;i<n;i++){
    const T=j=>{
     const a=start+(PI/2-start)*abs(j/n)
     return [(i<0?-1:1)*R*sin(a),yc+dir*R*cos(a)]
    }
    const [x,y]=T(i),[X,Y]=T(i+1),B=dir>0?h:.085
    for(const v of edge)f.face(shell,[[x,y,v],[X,Y,v],[X,B,v],[x,B,v]],[0,0,v])
    f.face(grey,[[x,y,edge[0]],[X,Y,edge[0]],[X,Y,edge[1]],[x,y,edge[1]]],[-x,-dir,0])
    for(const v of edge)f.beam(jasper,[x,y,v],[X,Y,v],.042,.069)
   }
  }
 }
 // Jamb and lobby glazing are on the inside face of the return. The
 // other wing retains a narrow lit notice case and a directory.
 function portal(g,b,lg,sgn,z,H,Y){
  const wall=g.sub(sgn*z,0,6.6,1)
  const h=3.26,w=5.68,y=Y+h/2+.031
  if(sgn===1){
   b.porch={x:wall.x,z:wall.z,a:wall.a,d:1.37,w,h:h+.34,hall:lg?0:3,pane:[.071,.064,w,y,h,Y]}
   wall.box('foyer',0,y,.071,w,h,.128)
  }else{
   kit.roomFace?.(wall.a)
   pane(wall,0,y,.079,w-.092,h-.019,'glass',4,false)
   kit.roomFace?.(null)
  }
  for(const s of [-1,1]){
   wall.box(soot,s*(w+.1)/2,y,.112,.143,h+.132,.173)
   wall.box(iron,s*w*.25,y,.164,.092,h,.099)
   wall.box(steel,s*.047,y,.155,.053,h-.021,.086)
   wall.box(grey,s*.181,Y+1.233,.248,.056,.759,.061)
   wall.box(iron,s*.181,Y+1.024,.216,.057,.044,.094)
  }
  wall.box(ink,0,y+h/2,.105,w+.235,.131,.227)
  wall.box(iron,0,Y+.049,.175,w+.168,.064,.147)
  wall.box(steel,0,Y+2.586,.182,w,.106,.091)
  wall.box(0x9b4b38,0,Y+1.164,.207,w,.089,.027)
  wall.box(0xb58255,0,Y+1.236,.207,w,.017,.027)
  wall.box(0x44413c,0,y+h/2+.079,.242,2.459,.386,.157)
  wall.sign(lg?(sgn>0?'理工楼':'教学区'):(sgn>0?'志廉楼':'实验区'),0,y+h/2+.081,.335,1.338,.289,'#f1e6cd',null)
  if(H>4.9){
   // Keep the complete directory on the return beside the cross-hall door.
   const board=lg&&abs(wall.p(-3.997,0)[1]+255)<1.76?wall.sub(-3.08,0):wall
   board.box(soot,-3.997,1.839,.073,1.237,1.734,.154)
   board.box(0xeeeae2,-3.997,1.841,.156,1.174,1.673,.041)
   board.box(0x496468,-3.997,2.531,.194,1.166,.253,.047)
   board.sign('楼层索引',-3.997,2.542,.222,.778,.189,'#fffcf6',null)
   detail(true)
   const count=lg?4:5
   for(let i=0;i<count;i++){
    const y=1.227+.255*i
    board.sign((i+1)+'F',-4.394,y,.189,.148,.109,'#474847',null)
    board.box(grey,-3.901,y-.088,.184,.84,.011,.023)
    board.box(0x758586,-4.026,y,.196,.428,.07,.016)
    board.box(0x8a9b99,-3.637,y,.196,.231,.07,.016)
   }
   detail(false)
  }
 }
 // Three places to read the paired halls: approach canopy, arched
 // opening, then a lower side lobby and the view through to the canal.
 function axis(b,f,lg,unit,high){
  const W=f.w/2,D=f.d/2,X=lg?5.432:5.384,Y=.102,H=unit
  // Streets and planting still use the outdoor arrival zone. The glass
  // door planes for the lobby renderer are set in the lateral reveals.
  b.approach={x:b.x,z:b.z+(lg?D:-D),a:f.a,d:5,w:15.42,h:4.3}
  b.collision=[]
  block(b,f,0,0,f.w,f.d,H-.372,high)
  for(const s of [-1,1]){
   const u=(W+X)*.5*s
   f.box(shell,u,H/2,0,W-X,H+.02,f.d)
   block(b,f,u,0,W-X+.124,f.d+.286,-.142,H+.33)
   f.box(glow,s*(X+.093),H*.5,0,.2,H,f.d+.06)
   f.box(stone,s*(X+.048),.41,0,.199,.664,f.d+.017)
   f.box(iron,s*X,.744,0,.102,.032,f.d+.029)
   const side=f.sub(s*X,0,2*D,H,-s*PI/2)
   portal(side,b,lg,s,lg?-4.981:0,H,Y)
   if(lg){
    f.box(shell,s*(X+.558),H*.5,D+1.21,1.116,H,2.42)
    f.box(glow,s*X,2.825,D+1.211,.081,5.645,2.42)
    block(b,f,s*(X+.558),D+1.21,1.116,2.42,-.072,H)
   }
   f.box(iron,s*X*.852,Y+.001,.109,.047,.006,f.d)
  }
  flagstones(f,0,0,2*X+.052,f.d,Y)
  flagstones(f,0,D+(lg?2.856:1.711),16.52,lg?5.716:3.431,Y)
  const spring=lg?3.382:3.162
  const sag=lg?1.474:1.209
  // The reference through-view has a single transverse arch across Ligong,
  // with its crown above the sightline to the pavilion.
  const crown=lg?-.297:D-4.032
  arch(f,X,crown,lg?1.387:.928,H,spring,sag)
  block(b,f,0,crown,X*2,lg?1.387:.928,spring,H)
  if(!lg){
   arch(f,X,4.058-D,.854,H,spring,sag)
   block(b,f,0,4.058-D,X*2,.854,spring,H)
  }
  const ext=lg?5.35:3.25,wide=lg?18.32:16.287
  f.box(soffit,0,H-.079,0,X*2+.076,.158,f.d+.036)
  f.box(ink,0,H+.135,D+ext*.5-.261,wide,.523,ext+.972)
  f.box(soffit,0,H-.138,D+ext*.5,wide-.326,.214,ext)
  f.box(iron,0,H+.337,D+ext*.5,wide+.19,.103,ext+.596)
  for(const s of [-1,1]){
   const c=lg?6.866:6.446
   col(b,f,s*c,D+ext-.749,lg?.311:.274,H-.089)
   f.box(soot,s*7.181,.283,D+1.387,1.794,.437,2.589)
   f.box(0x64734a,s*7.181,.583,D+1.387,1.496,.226,2.293)
   block(b,f,s*7.181,D+1.387,1.851,2.589,-.043,1.057)
   f.box('earth',s*7.181,.491,D+1.387,1.631,.066,2.365)
  }
  // Narrow black fins. The central section sweeps up toward the doorway.
  detail(true)
  const N=round(wide/.147)
  for(let i=0;i<=N;i++){
   const x=(wide-.282)*(i/N-.5)
   f.box(soot,x,H-.245,D+ext*.5,.061,.198,ext+.199)
   if(abs(x)>X)continue
   for(let j=0;j<3;j++){
    const L=j=>[x,H-.267+.147*sin(PI*j/2.872),D-j*1.277]
    f.beam(soot,L(j),L(j+1),.061,.182)
   }
   f.box(iron,x,H-.208,-1.807,.054,.113,f.d-4.036)
  }
  for(let i=-7;i<=8;i++)for(const side of [-1,1]){
   const v=i*1.759+.547
   if(v< -D+.31||v>D+ext-.375||(lg?abs(v-crown)<.818:abs(abs(v)-D+4.032)<.65))continue
   const x=(i%3?2.755:1.123)*side
   f.cyl(iron,x,H-.423,v,.113,.128,.073,12)
   f.cyl(lux,x,H-.478,v,.084,.092,.036,12)
   if(i%3===0)f.cyl(lux,side*4.353,H-.424,v,.072,.078,.048,12)
  }
  for(const side of [-1,1]){
   for(let i=0;i<6;i++){
    const z=D-1.414-i*2.742
    f.cyl(lux,side*4.583,H-.409,z,.071,.076,.056,10)
   }
   const c=lg?6.866:6.446
   const u=side*c
   for(const [v,r,h] of [[.401,.353,.044],[.423,.321,.034],[H-.361,.339,.055],[H-.422,.32,.043]])
    f.cyl(iron,u,v,D+ext-.749,r,r,h,16)
  }
  for(let j=0;j<3;j++)f.box(blue,0,H+.312-j*.091,D+ext+.234,wide,.039,.063)
  detail(false)
  f.sign(b.name,0,H+.142,D+ext+.284,2.76,.486,'#cec2a6',null)
  // Individual lights directly above the piers, not a luminous soffit.
  const back=f.sub(0,-D,2*W,D,PI)
  if(!lg){
   northCourt(b,back)
  }else{
   const area=f.sub(0,D,W*2,0)
   flagstones(area,0,8.832,59.282,17.66,.083)
   // Street trees and parking are kept clear of the axial opening.
   for(const s of [-1,1]){
    const x=s*15.348,z=7.155
    area.box(soot,x,.263,z,6.307,.432,3.426)
    area.box(grey,x,.496,z,6.368,.053,3.479)
    area.box('earth',x,.524,z,5.941,.076,3.019)
    area.box(0x60753a,x,.629,z,5.88,.161,2.981)
    block(b,area,x,z,6.307,3.426,-.052,1.145)
    area.obstacle(x,z,.276,5.32)
    for(let j=-4;j<5;j++){
     area.box(0x8e9191,x+j*.689,.306,z+1.728,.016,.327,.018)
     area.box(0x8e9191,x+j*.689,.306,z-1.728,.016,.327,.018)
    }
   }
   for(const side of [-1,1]){
    const v=-D-2.11
    col(b,f,side*6.682,v,.226,H-.079)
    f.box(soot,side*7.21,.247,v-1.688,1.416,.399,2.448)
    f.box(0x65743a,side*7.21,.581,v-1.688,1.229,.36,2.294)
    block(b,f,side*7.21,v-1.688,1.42,2.449,-.045,.96)
   }
   flagstones(back,0,4.984,57.08,9.99,.085)
   back.box(ink,0,H-.177,2.683,16.345,.418,5.839)
   back.box(soffit,0,H-.385,2.659,16.011,.133,5.627)
   back.box(iron,0,H+.043,2.798,16.514,.088,5.659)
   back.box(blue,0,H-.451,5.53,16.43,.09,.174)
   for(let j=-3;j<=3;j++)back.cyl(lux,j*1.868,H-.475,3.269,.115,.123,.092,12)
  }
  b.groundLinks=b.openWalks.map(p=>p.points)
 }
 function northCourt(b,g){
  // Glass entrance on the axis, paired circular openings to the low
  // timber walks. The middle of the canopy remains open to the stage.
  const H=4.52,t=4.109
  flagstones(g,0,5.15,58.13,10.29,.092)
  g.box(ink,0,H+.196,t,14.827,.445,9.926)
  g.box(soffit,0,H-.054,t,14.628,.149,9.712)
  g.box(iron,0,H+.448,t,15.111,.137,10.164)
  for(let i=0;i<4;i++)g.box(grey,0,H+.381-i*.065,9.169,14.91,.021,.058)
  for(let j=-3;j<=3;j++)for(let i=1;i<=3;i++)g.cyl(lux,j*1.873,H-.144,i*2.371,.113,.109,.112,12)
  for(const s of [-1,1]){
   const side=g.sub(s*6.773,t,7.97,H,s*PI/2)
   circle(side,b,7.97,H)
   col(b,g,s*6.771,8.385,.196,H-.083)
   const bay=g.sub(s*18.821,t,23.255,3.793,0)
   flagstones(bay,0,0,23.359,3.885,.112)
   bay.box(soot,0,3.593,0,bay.w,.226,bay.d+.285)
   tileRoof(bay,3.673,.913,0,.262,.099,roof)
   for(const k of [-1,1]){
    const v=1.593*k
    bay.box(brown,0,3.228,v,bay.w,.296,.226)
    bay.box(ink,0,3.422,v,bay.w,.096,.312)
    // Timbers are kept inside the column rows, at the actual collision points.
    for(let i=1;i<6;i++){
     const u=(i/6-.5)*bay.w
     post(bay,u,v,.112,3.114,brown,.262)
     block(b,bay,u,v,.337,.339,-.059,3.6)
     bay.box(iron,u,3.033,v,.493,.147,.426)
     for(let j of [-1,1])bay.beam(brown,[u,2.63,v],[u+j*.597,3.109,v],.162,.153)
    }
   }
   detail(true)
   for(let i=-14;i<=14;i++)bay.box(brown,i*.797,3.372,0,.126,.194,3.798)
   detail(false)
   // Broad lean-to of staggered fins over the round side openings.
   g.box(blue,s*5.948,H-.064,t,2.36,.138,8.914)
   for(let j=0;j<=5;j++){
    const u0=7.047-2.41*j/6,u1=u0-2.41/6
    g.beam(soot,[s*u0,H-.48+.08*j,t],[s*u1,H-.4+.08*j,t],8.187,.063)
   }
   detail(true)
   for(let i=0;i<72;i++){
    const z=t+8*(i/71-.5)
    g.beam(iron,[s*7.077,H-.53,z],[s*4.653,H-.079,z],.035,.063)
   }
   detail(false)
  }
 }
 // Recessed return behind the low, dark-tiled colonnades. Use shared
 // open spans instead of laying low windows along the pedestrian path.
 function wingShade(b,f,span,dep,y,front,slots=5){
  const Z=front?3.233:dep-.258
  f.box(ink,0,y-.101,dep/2,span,.223,dep+.066)
  f.box(brown,0,y-.247,Z,span,.176,.251)
  f.box(iron,0,y+.031,.384,span,.13,.883)
  for(let s of [-1,1])f.box(steel,s*span*.499,y+.205,dep/2,.113,.212,dep)
  const V=dep+.12
  f.beam(roof,[0,y+.11,V],[0,y+.918,0],span+.24,.124)
  f.box(blue,0,y+.158,V,span+.33,.208,.196)
  f.box(ink,0,y-.07,V-.023,span+.198,.158,.097)
  for(let i=0;i<=slots;i++){
   const u=(span-.892)*(i/slots-.5)
   col(b,f,u,Z,front?.151:.134,y-.24)
   f.box(steel,u,y-.399,Z,.572,.174,.438)
   if(i===slots)break
   f.cyl(lux,u+(span-.892)/slots/2,y-.221,Z*.55,.12,.125,.096,12)
  }
  detail(true)
  const n=round(span/.211)
  for(let i=0;i<=n;i++){
   const x=(i/n-.5)*span
   f.beam(0x575e65,[x,y+.197,V+.041],[x,y+.994,0],.055,.053)
   f.box(soot,x,y-.191,V-.389,.071,.083,.788)
  }
  detail(false)
 }
 function fascia(g,w,t,H,count,room,first=0,curtain=false,screen=false){
  if(w<1)return
  // Large off-white frames are built on top of a continuous, inset
  // dark wall. The transoms and operable lights have their own depth.
  const pitch=w/count,N=t.length-1
  for(const end of [-1,1])g.box(shell,end*(w/2-.262),(t[0]+H)/2,.245,.534,H-t[0],.501)
  g.box(shell,0,H-.262,.184,w,.528,.455)
  for(let i=0;i<count;i++){
   const x=pitch*(i+.5-count/2),frame=curtain?.16:screen?.272:.619
   const width=pitch-frame
   g.box(ink,x,(H+t[0])*.5,.097,pitch-.036,H-t[0]-.071,.272)
   if(i>0){
    const acc=curtain?soot:shell
    g.box(acc,x-pitch/2,(H+t[0])*.5,.362,frame-.047,H-t[0]-.024,curtain?.214:.526)
    if(!curtain&&i%2===1)g.box(0x555958,x-pitch/2,(H+t[0])*.5,.636,.032,H-t[0]-.123,.021)
   }
   for(let j=0;j<N;j++){
    const y0=t[j],y1=t[j+1],h=y1-y0
    const opening=curtain?h-.141:j===0&&y0<.35?min(3.62,h-.58):screen?h-.475:h-.828
    const y=y0+(j===0&&y0<.35?h*.47:h*.524)
    const m=room(i+first,j+17)<(curtain?.095:.17)?'lit':'glass'
    pane(g,x,y,.308,width-.061,opening,m,width<2.02?1:width<3.93?2:3,!curtain||i===1||i===count-2)
    if(!curtain){
     g.box(steel,x,y-opening/2-.084,.354,width,.164,.175)
     if(h>3.2)g.box(0x52565a,x,y+opening/2+.122,.283,width,.205,.066)
     detail(true)
     if(j>0)g.box(blue,x,y-opening/2-.164,.426,width-.029,.07,.154)
     detail(false)
    }
   }
  }
 }
 function cap(f,H,bayTop,over,wings=true){
  // Top band of louvers in the shadow of the swept hip roof.
  f.box(ink,0,.5*(H+bayTop),0,f.w+.08,H-bayTop+.039,f.d+.08)
  const n=round(f.w/(wings?.64:.327))
  for(const s of [-1,1]){
   f.box(soot,0,H-.134,s*(f.d/2+.094),f.w+.32,.293,.254)
   f.box(iron,0,bayTop+.04,s*(f.d/2+.259),f.w+.269,.122,.351)
   detail(true)
   for(let j=0;j<=n;j++){
    const u=(f.w-.452)*(j/n-.5)
    f.box(j%4===0?steel:blue,u,(H+bayTop)*.5,s*(f.d/2+.233),.082,H-bayTop,.179)
   }
   detail(false)
  }
  tileRoof(f,H+.128,wings?min(f.d*.17,3.262):3.258,.978,over,wings?.50:1.124,roof,!wings)
  if(!wings){
   const half=f.w/2+over
   for(let s of [-1,1]){
    for(let j=-16;j<16;j++){
     const p=i=>[half*i/16,H-.097+pow(abs(i/16),10)*1.105,s*(f.d/2+over-.167)]
     f.beam(ink,p(j),p(j+1),.658,.229)
    }
    for(let j of [-1,1])f.box(iron,s*(half-1.667),H+.466,j*(f.d/2+.378),2.882,.229,1.962)
   }
  }
 }
 function principal(b,lg,room){
  const f=new Frame({x:b.x,z:b.z,w:b.width,d:b.depth,a:lg?0:PI})
  const W=f.w/2,D=f.d/2,T=lg?[5.627,9.206,12.922,16.694]:[4.71,8.77,12.775,16.82,20.958]
  const H=T.at(-1),begin=T[0],C=lg?8.151:8.516,back=-D
  axis(b,f,lg,begin,H+1.448)
  f.box(ink,0,(H+begin)/2,0,f.w,H-begin,f.d)
  for(let s of [-1,1]){
   const mid=f.sub(0,s*D,f.w,2,s===1?0:PI),zone=lg?6:9
   fascia(mid,2*C,T,H,8,room,11+s,true)
   for(let j of [-1,1]){
    const A=(W+C)/2,side=mid.sub(j*A,0,W-C,1)
    fascia(side,W-C,T,H,zone,room,27+j*11)
    mid.box(shell,j*(C+.085),.5*(H+begin),.324,.933,H-begin,.762)
    mid.box(ink,j*(C-.371),.5*(H+begin),.397,.108,H-begin-.216,.124)
    const w=W-C-1.22
    // The original glass wall has a centre light in each bay. Align one
    // moving pair per wing with the aisle of a teaching or reading room.
    // All other full-height panes remain fixed, with the horizontal trim.
    const leaves=kit.floorPlans?.buildings?.find(q=>q.id===b.id)?.entrances
    const port=leaves?.find(e=>e.glazedBay&&abs(side.local(...e.c)[1])<.4&&
      abs(side.local(...e.c)[0])<w/2)
    const centre=port?side.local(...port.c)[0]:0
    const half=(W-C-.194)/2
    if(port){
     for(const sign of [-1,1]){
      const near=centre+sign*port.w/2
      side.box(jasper,(sign*half+near)/2,.21,.147,half-sign*near,.34,.286)
     }
    }else side.box(jasper,0,.21,.147,W-C-.194,.34,.286)
    side.box(shell,0,begin-.39,.363,W-C,.827,.525)
    const n=lg?4:6
    for(let k=0;k<n;k++){
     const x=w*((k+.5)/n-.5),p=w/n
     const mat=room(k+13*j,44+s)<.2?'lit':'glass'
     if(port&&abs(centre-x)<.05){
      const high=port.y+port.h
      for(const sign of [-1,1]){
       const near=centre+sign*port.w/2,end=x+sign*(p-.152)/2
       const span=abs(end-near),mid=(near+end)/2
       side.box(ink,mid,2.023,.086,span,3.584,.303)
       pane(side,mid,1.992,.274,span-.106,3.118,mat,1,false)
       side.box(0xbdbfbb,mid,1.312,.374,span-.105,.05,.044)
      }
      side.box(ink,centre,(high+3.815)/2,.086,port.w,3.815-high,.303)
      pane(side,centre,(high+3.551)/2,.274,port.w-.026,3.551-high-.058,mat,1,false)
      side.box(iron,centre,high+.037,.339,port.w+.059,.074,.122)
     }else{
      side.box(ink,x,2.023,.086,p-.152,3.584,.303)
      pane(side,x,1.992,.274,p-.394,3.118,mat,3)
      side.box(0xbdbfbb,x,1.312,.374,p-.376,.05,.044)
     }
    }
    // The south face of Zhilian leads directly to its moon gates.
    const lgFace=lg&&s===1
    if(!lg&&s===-1)continue
    wingShade(b,side,W-C-.877,lgFace?3.821:3.228,lgFace?3.64:3.443,lgFace,n)
    flagstones(side,0,1.678,W-C-.623,3.369,lg?.097:.082)
   }
   // Return wings cover the central fabric on the north bank.
   if(lg){
    const end=f.sub(W*s,0,2*D,2,s*PI/2)
    end.box(shell,0,.5*H,0,f.d,H,.25)
    fascia(end,f.d-.569,[.118,...T],H,6,room,31+s,false,true)
   }
  }
  cap(f,H+1.387,H,lg?2.023:2.263,false)
  if(!lg){
   const out=f.sub(0,-D-3.212,12.819,6.921)
   out.box(soot,0,4.969,0,out.w,.463,out.d+.234)
   for(let i=-9;i<=9;i++)out.box(iron,i*.685,5.202,0,.139,.15,out.d)
  }
 }
 function skylight(f,H,east){
  // Zhilian has two different roof lights. In the aerial, the long slit
  // on the east is much narrower than the west light.
  const W=east?3.59:8.714,L=east?7.928:6.127,u=east?7.106:-1.931,run=f.d/2+1.33
  for(const s of [-1,1]){
   const pt=(z,y=0)=>{const k=1-z/run;return [u,H+.158+3.262*(.69*k+.31*k*k)+y,z*s]}
   for(let i=0;i<4;i++){
    const a=i*L/4,b=(i+1)*L/4
    f.beam(0x3b5260,pt(a,.181),pt(b,.181),W,.181)
    detail(true)
    for(let j=0;j<9;j++){
     const p=pt(a,.339),q=pt(b,.339)
     p[0]=q[0]=u+(j/8-.5)*W
     f.beam(j===0||j===8?steel:grey,p,q,.073,.103)
    }
    detail(false)
    f.box(iron,...pt(b,.332),W+.13,.089,.118)
   }
   f.box(grey,...pt(L,.166),W+.176,.453,.173)
  }
 }
 // The north block wraps its south court. On the two returns the
 // ground floor is an open colonnade and the second floor an outside walk.
 // Original L-shaped galleries share a single walking level. The two
 // masonry returns open onto this deck, not onto a new ground entrance.
 function returnLevel(b){
  const plan=kit.floorPlans?.buildings?.find(q=>q.id===b.id),l=plan?.levels[1]
  return (l?.links||plan?.templates?.[l?.t]?.links)?.find(e=>e.code===b.id+'-2-return')?.y
 }
 function longGallery(b,g,w,depth,out,room){
  const level=returnLevel(b),X=w/2,H=level?level-.2755:4.531,V=depth-1.18
  if(level)g.ground(0,depth*.5,w+.012,depth+.049,level,true)
  const count=max(4,round(w/5.431))
  flagstones(g,0,depth/2,w,depth,.086)
  g.box(iron,0,8.904,depth/2,w,.214,depth+.192)
  g.box(light,0,H,depth/2,w,.451,depth+.054)
  g.box(ink,0,H+.221,depth/2,w,.109,depth+.146)
  g.box(brown,0,H-.311,depth-.355,w,.304,.39)
  g.box(ink,0,8.546,depth-.253,w,.267,.285)
  g.box(eaves,0,9.15,depth+.059,w+.35,.144,1.087)
  g.beam(roof,[0,8.996,depth+.688],[0,9.612,depth-1.957],w+.481,.148)
  g.box(ink,0,8.995,depth+.679,w+.538,.177,.152)
  g.box(brown,0,H-.583,depth-.282,w,.187,.361)
  g.box(brown,0,H-.441,depth-.02,w,.116,.162)
  for(let i=0;i<=count;i++){
   const u=(w-.674)*(i/count-.5)
   post(g,u,V,.09,H-.334,shell,.491)
   if(out)block(b,g,u,V,.535,.535,-.067,4.327)
   post(g,u,V,H+.25,3.957+4.531-H,light,.418)
   g.box(light,u,H-.461,V,.914,.304,.754)
   g.box(light,u,8.248,V,.901,.218,.811)
   for(let s of [-1,1])g.beam(0xa49a87,[u,8.127,V],[u+s*.584,8.519,V],.327,.201)
   if(i<count)g.cyl('lit',u+(w-.674)/count/2,H-.27,depth*.459,.137,.141,.127,10)
  }
  rail(g,0x70685f,0,H+.296,depth-.654,w-.132,1.032,.97)
  if(level){
   for(const k of [-1,1]){
    // The short return meets the north wall at one end and the inside
    // corner of the walk at the other. Keep that junction open.
    if(depth>6&&g.p(k*X,0)[1]>-330)continue
    const side=g.sub(k*(X-.121),(depth-.641)*.5,depth-.641,.12,PI/2)
    rail(side,iron,0,level,0,side.w,1.081,.927)
   }
  }
  detail(true)
  for(let j=0;j<=ceil(w/.247);j++){
   const u=-X+j*.247
   g.beam(0x5b606a,[u,9.069,depth+.68],[u,9.691,depth-1.967],.044,.069)
  }
  detail(false)
 }
 function waterfront(b,s,room){
  const f=facade(b),U=f.w/2,D=f.d/2,voidWidth=10.483
  const height=19.813,levels=[9.191,12.673,16.21,height]
  const L=f.w-voidWidth
  b.collision=[]
  // Room block set back from the stone quay. The 10 m bay at the
  // corner is a full-depth connection, not another closed classroom.
  const core=f.sub(s*voidWidth/2,-1.359,L,f.d-2.718)
  core.box(shell,0,4.505,0,L,9.031,core.d)
  block(b,core,0,0,L+.217,core.d+.386,-.102,9.328)
  block(b,f,0,0,f.w,f.d,8.661,21.77)
  for(const sign of [-1,1]){
   const frame=core.sub(0,sign*core.d/2,L,.4,sign===1?0:PI)
   fascia(frame,L,[.084,4.421,8.841],8.841,9,room,35+sign)
  }
  const tilt=core.sub(-s*L/2,0,core.d,1,-s*PI/2)
  fascia(tilt,core.d-.082,[.089,4.362,8.836],8.836,2,room,28)
  const hi=9.102
  f.box(soot,0,(height+hi)/2,0,f.w,height-hi,f.d)
  const inner=f.sub(-s*U,0,f.d,1,-s*PI/2)
  inner.box(iron,0,8.861,.242,f.d,.518,.49)
  inner.box(iron,0,4.613,.224,f.d,.383,.498)
  for(let j of [-1,1]){
   const u=5.312*j
   // Masonry piers continue the upper arcade to the corridor end.
   post(inner,u,0,4.721,4.05,shell,.492)
   inner.box(light,u,8.39,.018,1.001,.284,.696)
   inner.box(ink,u,4.223,.043,.865,.247,.706)
   post(inner,u,0,.086,4.32,shell,.49)
   block(b,inner,u,0,.546,.546,-.07,4.513)
  }
  inner.box(iron,0,4.289,.181,f.d,.168,.352)
  inner.box(0x655342,0,4.177,.277,f.d,.107,.162)
  inner.beam(roof,[0,8.831,1.039],[0,9.211,-.343],f.d+.275,.138)
  inner.box(blue,0,8.789,1.035,f.d+.307,.178,.205)
  for(const sign of [-1,1]){
   const wing=f.sub(0,D*sign,f.w,1,sign<0?PI:0)
   fascia(wing,f.w,levels,height,12,room,sign*32)
   const end=f.sub(U*sign,0,f.d,1,sign*PI/2)
   fascia(end,f.d,levels,height,3,room,sign*32+11)
   end.box(shell,0,10.132,0,f.d,.698,.52)
   end.box(iron,0,9.373,0,f.d,.22,.34)
   if(sign===s)fascia(end,f.d-2.748,[.091,4.362,8.843],8.843,3,room,71)
  }
  longGallery(b,f.sub(0,D-2.738,f.w,4.836),f.w,4.836,true,room)
  const walk=f.sub(-s*(U-voidWidth/2),-1.183,voidWidth,10.613)
  flagstones(walk,0,0,walk.w,walk.d,.097)
  const y=returnLevel(b),shift=y?4.811-y:0
  if(y){
   walk.ground(0,0,walk.w,walk.d+.074,y,true)
   // The corner is wider than the return gallery. Guard the exposed
   // north edge between the two original outer railings.
   rail(walk,iron,-s*3.708,y,-walk.d*.5+.12,2.804,1.081,.885)
  }
  walk.box(soot,0,4.613-shift,0,walk.w,.396,walk.d+(y?.068:0))
  walk.box(light,0,8.963,0,walk.w,.367,walk.d)
  // Keep a continuous walking strip by both bridgeheads.
  for(let j of [-1,1]){
   const x=-s*4.739,z=j*4.174
   post(walk,x,z,.119,4.218-shift,light,.479)
   post(walk,x,z,4.811-shift,4.012+shift,shell,.463)
   block(b,walk,x,z,.546,.546,-.11,4.663)
   walk.cyl('lit',0,4.366-shift,z,.143,.138,.116,10)
  }
  const low=walk.sub(-s*5.094,0,10.515,.1,-s*PI/2)
  rail(low,iron,0,4.819-shift,0,10.441,1.091,.893)
  cap(f,21.163,height,1.114)
 }
 function returnWing(b,s,room){
  const f=facade(b),d=f.d,w=f.w,H=19.812
  b.collision=[]
  const body=f.sub(s*2.748,0,4.497,d)
  body.box(shell,0,4.488,0,body.w,8.991,d)
  block(b,body,0,0,body.w+.237,d,-.11,9.001)
  block(b,f,0,0,w,d,8.82,21.201)
  const back=f.sub(s*w/2,0,d,2,s*PI/2)
  const east=f.sub(-s*w/2,0,d,2,-s*PI/2)
  const portico=f.sub(s*.401,0,d,6.371,-s*PI/2)
  const levels=[9.205,12.698,16.243,H]
  f.box(ink,0,14.374,0,w,10.876,d)
  fascia(back,d,[.087,4.511,...levels],H,5,room,41)
  fascia(east,d,levels,H,5,room,49)
  fascia(portico,d,[.087,4.511,9.109],9.109,5,room,51)
  longGallery(b,portico,d,6.151,true,room)
  // Tie the lower corridor to the raised bridge gallery.
  flagstones(f,-s*3.952,0,7.37,d+.177,.103)
  const widened=f.sub(0,1.52,w+1.668,d+4.216)
  cap(widened,21.163,H,1.008)
 }
 function finScreen(g,w,bayW,n,angle=1){
  // Narrow open trellis at the outer edge of the teaching blocks.
  const z=angle*bayW,H=7.984,J=z-.602*angle
  const count=max(3,round(w/4.53))
  for(let j=0;j<=count;j++){
   const u=(w-.467)*(j/count-.5)
   post(g,u,J,.093,H-.206,shell,.316)
   g.obstacle(u,J,.21,H)
   g.box(0xa4abad,u,H-.35,J,.522,.17,.811)
   g.beam(grey,[u,H-.739,J],[u,H-.186,z*.451],.136,.21)
  }
  g.box(light,0,H,z,w,.298,.3)
  g.box(iron,0,H-.388,z,w,.129,.116)
  g.box(grey,0,H-.003,z*.5,w,.142,.16)
  g.box(iron,0,H-.217,z*.065,w,.209,.295)
  for(let j=0;j<=n;j++){
   const x=w*(j/n-.5)
   g.box(grey,x,H-.041,z/2,.131,.266,abs(z)+.254)
   if(j%3===1)g.box(soot,x,H-.131,z/2,.166,.217,abs(z)+.238)
  }
  g.box(iron,0,4.02,z/2,w,.24,abs(z)+.174)
  g.box(light,0,4.248,z/2,w,.181,abs(z)+.23)
  rail(g,steel,0,4.341,z,w-.185,1.051,.912)
 }
 function otherWing(b,lg,n,s,room){
  const f=facade(b),X=f.w/2,D=f.d/2,annex=lg&&n>=6
  const wall=annex?7.726:lg?15.635:19.811
  const floors=annex?[.104,3.842,wall]:lg?[.093,4.144,7.998,11.914,wall]:[.123,4.34,8.297,12.175,16.047,wall]
  const H=wall+(annex?.538:lg?1.506:1.352)
  const count=annex?5:round(f.w/4.031)
  b.collision=[]
  block(b,f,0,0,f.w+.198,f.d+.313,-.164,H)
  f.box(shell,0,wall/2,0,f.w,wall,f.d)
  for(let j of [-1,1]){
   const g=f.sub(0,j*D,f.w,0,j===1?0:PI)
   const southCourt=lg&&(n===4||n===5)&&j===1
   const short=annex||southCourt
   const width=f.w-(short?4.092:1.342)
   fascia(g,width,floors,wall,count,room,j*29)
   for(let sign of [-1,1]){
    const w=(f.w-width)/2
    g.box(shell,(X-w/2)*sign,(wall-.199)/2,.092,w,wall+.041,.327)
   }
   g.box(shell,0,floors[1]+.017,.259,f.w,.584,.542)
   g.box(iron,0,.222,.191,f.w,.346,.369)
   if(lg&&!annex){
    const northEdge=n<4&&j===-1
    if(northEdge||n>=4&&j===-1){
     flagstones(g,0,1.493,g.w,2.903,.084)
     // On the south wings the north-facing trellis ends against the
     // projecting gallery. Its old continuous rail went across the deck.
     const cut=northEdge?0:2.886
     finScreen(g.sub(s*cut/2,0),g.w-.363-cut,northEdge?2.824:2.559,round((f.w-cut)/1.459))
    }
    if(southCourt){
     // Splayed shadow beneath the end return. Leave a recessed lobby.
     const recess=g.sub(-s*(X-5.18),0,10.19,2)
     flagstones(recess,0,1.046,9.862,2.07,.093)
     recess.box(ink,0,3.857,.957,9.943,.231,2.292)
     recess.box(shell,0,4.083,.977,10.091,.48,2.414)
     for(let i=-1;i<=1;i++){
      const u=4.533*i
      post(recess,u,1.989,.092,3.756,shell,.358)
      recess.obstacle(u,1.989,.257,3.972)
      recess.box('lit',u+.216,1.935,2.047,.058,3.18,.055)
     }
    }
   }
   const e=f.sub(j*X,0,f.d,0,j*PI/2),q=annex?1.241:1.52
   if(!lg&&j!==s)continue
   if(lg&&j===-s&&!annex){
    // The two stone end walls are visible head-on from the campus spine.
    const reveal=e.sub(-s*1.968,.418,1.338,1)
    e.box(shell,0,wall/2,.098,f.d,wall,.332)
    fascia(reveal,1.971,floors,wall,1,room,31)
    e.box(shell,0,4.04,.437,f.d,.532,.406)
    for(let side of [-1,1])e.box(soot,side*(D-.094),wall/2,.439,.139,wall,.084)
    continue
   }
   fascia(e,f.d-q,floors,wall,annex?3:round(f.d/4.51),room,j*31)
  }
  cap(f,H,wall,annex?.943:1.207)
  if(!lg)skylight(f,H,s===1)
 }
 function build(b){
  const [zone,id,i]=b.id.split('-'),lg=id==='LG',n=Number(i)
  const s=b.x>108?1:-1,room=seedOf(b.id)
  if(n===1)principal(b,lg,room)
  else if(!lg&&n>5)returnWing(b,s,room)
  else if(!lg&&n>3)waterfront(b,s,room)
  else otherWing(b,lg,n,s,room)
  detail(false)
 }
 // All walking surfaces are measured from the adjacent indoor finished
 // floors. Local +u points north and local +v points east on every bridge.
 function cover({x,z0,z1,width:w,kind,s,rows}){
  const L=z1-z0,mid=(z0+z1)/2,H=(rows.length+1)*3.98
  const f=new Frame({x,z:mid,w:L,d:w,a:PI/2})
  const outer=kind==='outer',centre=kind==='centre',court=kind==='court'
  // The small west/east annexes share the inboard edge of the deck.
  // Return the edge to the facade instead of putting a guard inside the room.
  const offset=outer?-.37*s:0,width=w+.092-(outer?.74:0)
  const support=side=>side*(outer&&side===s?.83:w/2-.228)
  // The inner runs have a shorter end bay next to the timber roofs over
  // the water. Keep the posts on either side of the door centre lines.
  const bays=centre?[z0+.209,...Array.from({length:8},(_,i)=>-269+(i-.5)*29/6),z1-.209]:null
  const intervals=bays?bays.length-1:round((L-.46)/4.737),pitch=(L-.418)/intervals
  const atPost=k=>bays?mid-bays[k]:pitch*(k-intervals*.5)
  flagstones(f,0,0,L,w+.284,.094)
  const planes=[]
  for(const row of rows){
   const [,,pts]=row.segments[0],A=pts[0],B=pts.at(-1)
   // The east/west courts differ by 186 mm across their two buildings.
   // Keep level aprons at the thresholds and a single gentle grade between.
   const h=z=>court?A[1]+(B[1]-A[1])*min(1,max(0,(z-A[2])/(B[2]-A[2]))):A[1]
   const y=u=>h(mid-u)
   const sections=court?[-L/2,mid-B[2],mid-A[2],L/2]:[-L/2,L/2]
   planes.push(y)
   f.ground(0,offset,L,width,court?(_,z)=>h(z):y(0),true)
   function lengthwise(m,v,delta,d,t){
    for(let k=1;k<sections.length;k++){
     const a=sections[k-1],b=sections[k]
     f.beam(m,[a,y(a)+delta,v],[b,y(b)+delta,v],d,t)
    }
   }
   // Pale exposed concrete with a recessed charcoal drip and stone coping.
   lengthwise(light,offset,-.314,width-.009,.368)
   lengthwise(ink,offset,-.098,width,.066)
   lengthwise(walkway,offset,-.033,width-.008,.066)
   lengthwise(0xbcbab4,offset,-.559,width-.52,.133)
   for(const side of [-1,1]){
    const v=side*(outer&&side===s?.834:centre?1.976:w/2-.149)
    if(court){
     kit.site?.('栏杆',f.p(0,v),y(0)+1.065,.046)
     for(const [height,depth,t] of [[1.065,.068,.071],[.127,.041,.057],[.527,.042,.038]])
      lengthwise(steel,v,height,depth,t)
     const count=ceil((L-.24)/.859)
     for(let k=0;k<=count;k++){
      const u=(L-.24)*(k/count-.5)
      f.box(steel,u,y(u)+.529,v,.054,1.058,.054)
     }
    }else{
     // Handrails stop at the returns of the actual doors, with a clear
     // opening on each side of the post line. Closed ends have cross rails.
     const cuts=side!==s?[]:outer?[[-261.5,-248.5]]:[[-270.06,-267.94],[-241.06,-238.94]]
     let from=z0+.117
     for(const [to,next] of [...cuts,[z1-.117,z1]]){
      if(to-from>.13)rail(f,steel,mid-(from+to)*.5,y(0),v,to-from,1.065,.862)
      from=next
     }
    }
   }
   if(centre)for(const dir of [-1,1]){
    const cross=f.sub(dir*(L/2-.117),0,3.985,.1,PI/2)
    rail(cross,steel,0,y(0),0,cross.w,1.065,.856)
   }
   // Surface movement joints and flush threshold nosings, all below 5 mm.
   detail(true)
   for(let k=1;k<intervals;k++){
    const u=atPost(k)
    f.box(0x8a8983,u,y(u)+.001,offset,.014,.003,width-.041)
   }
   for(let k=0;k<intervals;k++){
    const u=(atPost(k)+atPost(k+1))/2
    for(const side of [-1,1]){
     const v=offset+side*(width*.5-.379)
     f.box(iron,u,y(u)-.603,v,.29,.038,.183)
     f.cyl('lit',u,y(u)-.635,v,.078,.098,.036,10)
    }
   }
   detail(false)
  }
  for(const side of [-1,1]){
   const v=support(side)
   f.box(ink,0,H-.3,v,L,.389,.303)
   for(let k=0;k<=intervals;k++){
    const u=atPost(k)
    post(f,u,v,.074,H-.435,light,.353)
    f.obstacle(u,v,.23,H)
    for(const y of planes)f.box(iron,u,y(u)-.584,v,.688,.146,.366)
   }
  }
  f.box(soot,0,H,0,L,.383,w+.157)
  tileRoof(f,H+.228,centre?1.24:1.011,.226,.365,.214,roof)
  // Double-sided, suspended floor markers. Keep at least 2.47 m of headroom.
  planes.forEach((y,j)=>{
   const u=outer?-3.69:centre?1.95:0
   const g=f.sub(u,offset,1.52,.077,-PI/2),at=y(u)+2.653
   const top=j+1<planes.length?planes[j+1](u)-.599:H-.17
   for(const side of [-1,1])g.cyl(steel,side*.591,(at+top)/2,0,.014,.014,top-at,8)
   g.box(steel,0,at,0,1.512,.314,.076)
   g.box(brass,0,at-.138,0,1.495,.021,.082)
   const title=(court?'志廉楼':'理工楼')+'  /  '+(j+2)+' 层连廊'
   for(const side of [-1,1])g.sign(title,0,at+.014,side*.041,1.485,.251,'#f5f3e7','#244446',side<0?PI:0)
  })
 }
 function links(){
  const U=new Frame({x:108})
  for(const deck of galleryDecks)cover(deck)
  for(const s of [-1,1]){
   // Between the lobbies and the corridor, glass roof lights and
   // narrow bands of paving flank the bridge deck.
   flagstones(U,30.003*s,-273.693,5.29,12.673,.086)
   flagstones(U,30.003*s,-311.526,5.379,5.086,.086)
   const side=U.sub(18.746*s,-266.5,21.33,3.612,PI)
   finScreen(side,18.531,2.952,16)
   const seat=U.sub(14.784*s,-341.703,8.433,4.136)
   flagstones(seat,0,0,9.433,3.016,.094)
   // Side path at the water-facing ground floor.
   flagstones(U,29.748*s,-332.665,9.26,22.175,.082)
   flagstones(U,29.977*s,-269.261,8.117,5.414,.081)
   const court=U.sub(52.811*s,-309.375,43.526,6.741)
   flagstones(court,0,0,court.w,court.d,.076)
   flagstones(U,52.811*s,-312.984,43.52,1.081,.086)
   for(let i of [-2,-1,0,1,2]){
    const u=i*8.675
    court.box(0x93938e,u,.095,0,.051,.012,6.791)
   }
  }
 }
 return {build,links}
}
