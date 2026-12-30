// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | b62833ecb965af3b
// Nanshan, building 2 (Caizhen). Coordinates follow the GIS shell, not the
// displacement of the upper roof in the oblique 2024 photographs.
// Reference register STREET63–69. The first floor plan and classroom
// placement are interpretive. Public cut-throughs are kept open at grade.
import {roofCut,plantWalls,plantLid} from './roofPlants.js'
import * as T from './three.module.js'
import {glazing,tube,plantPot,indoorFinish} from './rooms.js'
const {PI,abs,sin,cos,atan2,round,ceil,min,max,hypot}=Math
const Q=PI/2,both=[-1,1]
const ink=0x232d30,shale=0x3b4143,steel=0x7e8a89,bright=0xd8d9ce,black=0x222529,
      ivory=0xe8e7de,rim=0xc0c1b9,brass=0xb7a476,putty=0x9a9b92,ash=0x737573
const H=17.622,F=4.56,R=20.26,K=.452,C=4.083
export function caizhen(map,kit,t){
 const {Frame,global:g,block,detail,finish,seedOf,stone,roof,dim,duct}=t
 const random=seedOf('财贞楼 · 南山')
 const glass=glazing(kit),light=tube(kit)
 const occupied=kit.floorPlans?.buildings?.some(b=>b.id==='NS-A6')
 const limestone=finish('stone','二号楼米黄石材',3.214,`
 vec2 uv=vec2(abs(sxN.x)>.7?sxP.z:sxP.x,sxP.y)/vec2(1.41,1.0831);
 vec2 seam=abs(fract(uv+vec2(.87,.297))-.5);
 vec2 line=1.-smoothstep(vec2(.0018),vec2(.0045)+fwidth(uv)*.68,seam);
 float join=max(line.x,line.y)*(1.-smoothstep(.013,.21,length(fwidth(uv))));
 float base=1.-smoothstep(.19,1.16,sxP.y);
 float off=fract(sin(dot(floor(uv+vec2(.37,-.203)),vec2(17.83,27.812)))*3023.);
 diffuseColor.rgb=mix(vec3(.707,.678,.593),diffuseColor.rgb,.183)*(.997+.042*off-.186*join-.31*base);
 `,0xece8de)
 const enamel=finish('concrete','财贞楼小方砖',3.877,`
 vec2 uv=vec2(abs(sxN.x)>.65?sxP.z:sxP.x,sxP.y)*vec2(5.626,11.253);
 vec2 seam=abs(fract(uv+.5)-.5);
 vec2 line=1.-smoothstep(vec2(.008,.014),vec2(.022,.041)+fwidth(uv)*.613,seam);
 float join=max(line.x,line.y)*(1.-smoothstep(.144,.991,length(fwidth(uv))));
 diffuseColor.rgb=mix(vec3(.616,.607,.569),diffuseColor.rgb,.135)*(.993-.314*join-.167*(1.-smoothstep(.14,1.04,sxP.y)));
 `,0xe7e7e2)
 const paving=finish('granite','财贞楼石阶',1.419,`
 vec2 uv=(sxP.xz+vec2(.476,.115))*vec2(1.122,1.683);
 vec2 edge=abs(fract(uv+.5)-.5);
 vec2 line=1.-smoothstep(vec2(.0025),vec2(.0055)+fwidth(uv)*.5,edge);
 float join=max(line.x,line.y)*(1.-smoothstep(.05,.273,length(fwidth(uv))));
 diffuseColor.rgb=(vec3(.363,.367,.361)+diffuseColor.rgb*.168)*(1.-.223*join);
 `,0xc0c0b4)
 const ambient=indoorFinish(kit,'财贞楼阶梯教室',`
 vec2 p=sxP.xz-vec2(92.326,481.4);
 float west=1.-smoothstep(5.713,7.,abs(p.x));
 vec2 row=abs(vec2(cos((p.x+.118)*.953),cos((p.y-.142)*1.14)));
 float lamp=.252+max(row.x,row.y)*.103;
 float open=1.-smoothstep(.6,4.7,4.33+p.y);
 float aisle=exp(-dot((p-vec2(8.961,-2.31))*.303,(p-vec2(8.961,-2.31))*.303));
 // Local occlusion on the floor under the eight banks and the window return.
 vec2 bench=abs(vec2(p.x+.86,abs(p.y-.144)-1.971))-vec2(4.021,1.435);
 float seats=(1.-smoothstep(-.026,.41,max(bench.x,bench.y)))*(1.-smoothstep(.45,.96,sxP.y));
 vec2 edge=abs(p)-vec2(6.014,4.217);
 float shadow=(1.-smoothstep(.438,1.11,sxP.y))*(1.-smoothstep(-.12,.469,-max(edge.x,edge.y)));
 float farWall=1.-smoothstep(.016,.171,abs(p.y-4.13));
 vec3 bulbs=vec3(1.,.945,.862)*((west*lamp+aisle*.236)*(.489+.434*sxNight));
 outgoingLight+=(diffuseColor.rgb+.018)*(bulbs+vec3(.216,.264,.285)*open*(1.-sxNight));
 outgoingLight*=vec3(.982,.977,.972)*(1.-.34*seats-.227*shadow);
 outgoingLight*=1.-.053*farWall*(1.-smoothstep(1.44,1.458,sxP.y));
 `)
 const enclosed=(b,f,x,z,w,d,y=0,h=C)=>block(b,f,x,z,w,d,y,h)
 function slab(f,x,z,w,d,h=.086,m=paving){
  f.box(m,x,h*.5,z,w,h,d)
  f.ground(x,z,w,d,h+.006)
 }
 function stairs(f,w,h=K,d=.392,n=3){
  for(let i=0;i<n;i++){
   const y=h-(i+1)*(h-.056)/(n+1),v=d*(i+.5)
   slab(f,0,v,w+.056*i,d+.003,y)
   f.box(ash,0,y+.003,v+d*.35,w+.056*i,.009,.031)
   detail(true)
   f.box(putty,0,y+.004,v+d*.227,w+.056*i,.01,.015)
   for(let u=-w*.5+.96;u<w*.5;u+=.96)f.box(ash,u,y+.001,v,.006,.006,d)
   detail(false)
  }
 }
 function panes(f,u,y,v,w,h,m){
  kit.roomFace?.(f.a)
  f.box(m,u,y,v,w,h,.084)
  kit.roomFace?.(null)
 }
 // The light piers stand well clear of the opaque spandrel. Only the
 // opening light above the transom tilts out from its frame.
 function newBay(f,u,step,i,j,inner=false){
  const dy=(H-F)/3,o=F+j*dy,win=2.251,
   middle=o+1.105+win*.5,open=(j<2&&random(17*i+12,j+round(f.x))<.171)
  const dark=j===2&&i%4===2?'darkglass':(i+3*j+round(f.z))%9===4?'lit':'blueglass'
  const width=step-.066
  f.box(0x363b3f,u,o+dy*.5,-.159,step+.009,dy+.011,.282)
  panes(f,u,middle,.024,width,win,dark)
  f.box(ink,u,o+1.043,.058,width,.131,.159)
  f.box(shale,u,middle+win/2+.127,.017,width,.211,.136)
  detail(true)
  const face=.121,bar=middle+.542
  f.box(steel,u,bar,face,width,.082,.096)
  f.box(steel,u,middle-1.212,.089,width,.059,.162)
  if(inner)f.box(steel,u+.054,middle-.341,face,.062,1.765,.099)
  else for(const v of both)f.box(ink,u+v*(width*.5-.063),middle,face,.067,win,.084)
  if(open){
   const L=u-width*.5+.135,B=u+width*.5-.135,y=middle+1.18
   for(let e of [L,B])f.beam(0xa0a9a8,[e,y,.154],[e,bar+.005,.405],.062,.069)
   f.box(steel,u,bar+.036,.402,B-L+.06,.073,.067)
   // Tilted upper lights stand clear of the new opening. Share the
   // two-sided view of the window without turning the sash into a blind.
   f.face(occupied?glass:0x93a4a9,[[L,y,.151],[B,y,.151],[B,bar+.012,.398],[L,bar+.012,.398]],[0,1,1])
   f.face(occupied?glass:0x56626a,[[L,y,.145],[B,y,.145],[B,bar+.012,.391],[L,bar+.012,.391]],[0,-1,-1])
  }
  detail(false)
 }
 function verticals(f,first,count,end,inner=false){
  const span=end-first,step=span/count
  for(let i=0;i<=count;i++){
   const x=first+i*step
   if(i<count)for(let j=0;j<3;j++)newBay(f,x+step*.5,step,i,j,inner)
   let w=inner?.344:i%2===1?.269:.558,d=inner?.605:i%2===1?.443:.833
   f.box(ivory,x,(H+F)*.5,.074+d/2,w,H-F+.124,d)
   detail(true)
   for(let side of both)f.box(0x36383a,x+side*(w/2+.039),11.125,.12,.085,13.054,.211)
   for(let j=1;j<8;j++)f.box(rim,x,F+j*1.632,d+.078,w,.011,.01)
   detail(false)
  }
  for(let [y,v,h,d,c] of [[F-.219,.184,.522,1.376,ivory],[F+.075,.345,.106,1.108,shale],[H+.149,.211,.479,1.518,ivory],[H+.423,.297,.093,1.428,putty]]){
   f.box(c,span*.5+first,y,v,span+.374,h,d)
  }
 }
 function mantle(f,a,z){
  const w=z-a,u=(a+z)/2
  f.box(limestone,u,(H+F)/2,.115,w,H-F+.117,.66)
  f.box(ink,u,F+.048,.278,w,.132,.525)
  f.box(limestone,u,F-.248,.032,w+.016,.525,.956)
  f.box(ivory,u,H+.117,.168,w+.021,.433,.929)
  f.box(putty,u,H+.392,.194,w+.033,.122,.948)
  // Transverse returns around the narrow joint are visible even on foot.
  for(let s of both)f.box(limestone,u+s*(w/2-.073),11.031,-.262,.144,12.927,.934)
 }
 function gable(b,f){
  const w=f.w,mid=.219
  mantle(f,-w*.5,mid-1.016)
  mantle(f,mid+1.016,w*.5)
  f.box(shale,mid,11.048,-.388,2.124,13.883,.386)
  for(let j=0;j<3;j++){
   const y=6.694+j*4.32
   panes(f,mid,y,-.107,2.045,3.899,j===1?'lit':'darkglass')
   f.box(ink,mid,y,-.025,.066,3.899,.128)
   f.box(ink,mid,y+.816,-.029,2.028,.084,.124)
  }
  f.box(ivory,mid,F-.283,.012,2.037,.515,.973)
  f.box(bright,mid,H+.195,.161,2.052,.541,.876)
  for(let s of both){
   const x=s*(w*.5-2.795)
   f.box(limestone,x,2.064,-.202,5.597,4.174,.927)
   enclosed(b,f,x,-.252,5.6,.933)
  }
  const m=(w-11.05)/4
  for(let i=-2;i<=2;i++){
   f.box(limestone,i*m,2.071,-.138,i===0?.773:.218,4.195,.516)
   if(i<2)panes(f,(i+.5)*m,2.145,-.217,m-.102,3.851,'darkglass')
  }
  f.box(shale,0,.187,-.14,m*4,.415,.462)
 }
 function eave(f,x1,x2,closed=0,accessible=false){
  const width=x2-x1,x=(x1+x2)/2,n=ceil(width/1.367),step=width/n
  if(accessible){
   // The occupied clerestory uses one physical clear panel per bay.
   // The old dark backing is retained only for the sealed edition.
   f.box(putty,x,18.166,-1.195,width,.172,.232)
   f.box(ash,x,20.059,-1.176,width,.186,.194)
   f.box(steel,x,19.01,-1.236,width,.049,.064)
  }else f.box(black,x,19.027,-1.44,width,2.252,.433)
  f.box(0x383c40,x,18.069,-.82,width,.226,.997)
  for(let i=0;i<n;i++){
   const u=x1+(i+.5)*step
   if(i<closed){
    f.box(0x3d3d40,u,19.073,-1.092,step+.011,2.16,.358)
    continue
   }
   if(accessible)panes(f,u,19.099,-1.104,step-.045,1.778,glass)
   else panes(f,u,19.072,-1.104,step-.045,1.913,random(i,round(x+f.x))<.132?'lit':'darkglass')
   f.box(shale,u-step/2,19.076,accessible?-1.081:-.983,.122,2.122,accessible?.379:.207)
   f.box(ink,u,19.798,-.96,step,.108,.167)
  }
  f.box(shale,x,R-.142,-.479,width,.248,2.212)
  f.box(black,x,R+.035,.578,width,.261,.211)
  detail(true)
  for(let i=0;i<n;i++)f.box(ink,x1+(i+.5)*step,20.005,-.257,.089,.138,1.783)
  detail(false)
 }
 // IEC8 shows the ends and two different setbacks. A low plant terrace
 // faces east. Above it is a folded roof around a narrow open service deck.
 function serviceBank(f,count,y){
  // The fittings below the surveyed condenser decks are inferred. Keep
  // the sight line and walking aisle between the stair and both exits.
  const span=count*2.61
  f.box(putty,0,y+.062,0,span,.124,1.312)
  f.box(0x817c6f,0,y+.086,.674,span,.081,.037)
  for(let k=0;k<count;k++){
   const x=(k+.5-count*.5)*2.61
   const skin=k%2?0xbcc5be:0xc4c8c5
   f.box(skin,x,y+.741,0,2.19,1.237,1.067)
   f.box(0x768782,x,y+1.393,0,2.235,.074,1.105)
   f.box(0x35494b,x-.366,y+.781,.546,1.232,.797,.045)
   for(let h=0;h<6;h++)f.box(steel,x-.366,y+.455+h*.13,.583,1.187,.034,.079)
   f.box(0x627470,x+.711,y+.907,.565,.478,.36,.067)
   f.box(0x172326,x+.711,y+.955,.605,.405,.167,.022)
   for(let s of both)f.box(s>0?0x73af86:0xcca45b,x+.69+s*.083,y+.809,.607,.083,.046,.025)
   f.box(0x889795,x,y+1.502,-.104,1.05,.146,.533)
   f.cyl(steel,x,y+1.771,-.104,.204,.204,.487,12)
   f.cyl(ash,x,y+2.064,-.104,.246,.246,.115,12)
  }
  f.box(0xc7cbc3,0,y+1.737,-.106,span+.412,.289,.451)
  for(const s of both)f.box(0x718583,s*span*.5,y+1.735,-.106,.062,.335,.505)
 }
 function plantRun(f,y,n,spacing=2.177){
  let w=n*spacing
  for(let k of both){
   f.box(putty,0,y+.088,k*.347,w+.19,.17,.219)
   f.box(steel,0,y+1.002+k*.156,-.91,w+.316,.144,.127)
  }
  f.box(shale,0,y+.021,.038,w+.38,.038,1.726)
  for(let i=0;i<n;i++){
   const u=(i-(n-1)/2)*spacing,high=1.458+(i%4===0?.285:0)
   f.box(0xd9d8cd,u,y+.163+high/2,0,1.191,high,.947)
   f.box(ink,u,y+.233+high*.472,.485,.995,high*.826,.051)
   f.box(0xbebdb6,u,y+.201+high,0,1.241,.091,1.022)
   f.cyl(shale,u,y+.282+high,0,.41,.408,.076,12)
   f.box(rim,u+.064,y+1.067,-.713,.128,.121,.691)
   detail(true)
   for(let q=0;q<7;q++)f.box(ash,u,y+.382+high*.12*q,.511,.988,.042,.028)
   f.cyl(steel,u,y+.321+high,0,.113,.105,.034,8)
   f.box(putty,u,y+.322+high,0,.811,.041,.049)
   f.box(putty,u,y+.322+high,0,.047,.041,.81)
   detail(false)
  }
 }
 function newRoof(n,e,cn,ce,plant){
  const x=100.776,z=472.446,W=49.167,L=522.61,iX=81.517,iZ=498.063
  const ledge=18.028,deck=R+.415
  // Close the upper storey above the window walls and return the end gables.
  if(plant)plant.box(g,0x555452,76.9,ledge-.104,485.249,58.37,.207,24.477)
  else g.box(0x555452,76.9,ledge-.104,485.249,58.37,.207,24.477)
  g.box(0x565551,94.8,ledge-.105,516.312,25.381,.207,37.573)
  g.box(0x565551,106.8,ledge-.106,485.954,1.375,.209,23.057)
  if(plant){
   // Keep the original shingled roof height. The clerestory now has a
   // continuous inner soffit; stop it at the tiled north-west enclosure.
   const soffit=(m,x,y,z,w,h,d)=>{
    const x0=x-w/2
    // Stop around the north enclosure without piercing the rain cover
    // above the staircase. Only the walking deck has a stair opening.
    g.box(m,(55.473+x+w/2)/2,y,z,x+w/2-55.473,h,d)
    g.box(m,(55.473+x0)/2,y,(482.13+z+d/2)/2,55.473-x0,h,z+d/2-482.13)
   }
   soffit(0xa9aba7,74.839,R-.008,485.276,51.383,.123,24.102)
   soffit(0x57575a,74.711,deck-.209,485.367,44.923,.414,18.716)
   g.box(0xa9aba7,91.209,R-.009,509.742,18.123,.123,24.984)
   g.box(0x57575a,91.321,deck-.207,508.2,12.074,.408,28.415)
   g.box(shale,49.594,19.168,489.854,.894,2.311,15.515)
   for(const [a,b] of [[81.9555,94.12],[96.42,100.5665]])g.box(shale,(a+b)/2,19.168,522.112,b-a,2.311,.85)
   g.box(shale,95.27,20.246,522.112,2.3,.144,.85)
   for(const x of [94.12,96.42])g.box(ash,x,19.101,522.112,.074,2.146,.894)
   if(plant.deck.rooms.some(r=>r.number==='604')){
    g.sign('604  屋面检修廊',97.26,19.625,522.544,1.205,.249,'#eef3f1','#2c514f')
    g.sign('设备间  602 · 603  →',93.171,19.625,521.68,1.445,.243,'#eef3f1','#2c514f',PI)
   }
   for(const [x,z,dx,dz,count] of [[52.21,486.221,5.379,0,9],[95.27,491.432,0,5.277,6]]){
    for(let i=0;i<count;i++){
     const u=x+i*dx,v=z+i*dz
     g.box(steel,u,20.177,v,dx?1.406:.266,.036,dz?1.406:.266)
     g.box(light,u,20.152,v,dx?1.338:.218,.018,dz?1.338:.218)
    }
   }
   // Keep the feed and return lines on the unused side of each arm.
   for(const [i,m] of [0x677379,0x995544].entries()){
    g.box(m,74.94,19.35+i*.242,475.072,37.47,.108,.113)
    g.box(m,86.14,19.35+i*.242,507.914,.108,.113,25.31)
   }
   for(let i=0;i<8;i++){
    g.box(putty,57.1+i*5.124,19.469,475.065,.105,.417,.187)
    g.box(steel,57.1+i*5.124,19.932,475.065,.044,.53,.044)
   }
   for(let i=0;i<6;i++){
    g.box(putty,86.14,19.469,496.79+i*4.593,.186,.417,.098)
    g.box(steel,86.14,19.932,496.79+i*4.593,.044,.53,.044)
   }
   serviceBank(new Frame({x:72.443,z:477.818}),4,plant.deck.y)
   serviceBank(new Frame({x:87.644,z:509.929,a:Q}),3,plant.deck.y)
  }else{
   g.box(0x57585a,74.839,R-.211,485.276,51.383,.416,24.102)
   g.box(0x57575a,74.711,deck-.258,485.367,44.923,.511,18.716)
   g.box(0x57585a,91.209,R-.202,509.742,18.123,.404,24.984)
   g.box(0x57585a,91.321,deck-.254,508.2,12.074,.502,28.415)
   g.box(shale,49.594,19.168,485.22,.894,2.311,24.789)
   g.box(shale,91.261,19.168,522.112,18.611,2.311,.85)
  }
  // The upper glass ribbon is flush on the north edge and 7 m in on
  // the east. Both arms stop short of the white stair enclosures.
  eave(n,n.x-x,n.x-(plant?55.44:W),3,plant)
  const recessed=new Frame({x:x-.55,z:e.z,a:Q})
  eave(recessed,e.z-L,e.z-z,2,plant)
  if(plant){
   // The old opaque strip crossed the stairwell. Recess the strip into
   // the parapet within this bay and retain the window rhythm outside.
   const r=Object.create(cn)
   r.box=(m,x,y,z,w,h,d)=>{
    const inner=z<-.5&&d<=1.51
    const trim=y>=19.5&&d>1.51
    cn.box(m,x,y,inner?z*.119:trim?.153:z,w,h,inner?d*.244:trim?.756:d)
   }
   eave(cn,W-cn.x,-6.432,0,true)
   eave(r,-6.432,-2.218,0,true)
   eave(cn,-2.218,17.21,0,true)
  }else eave(cn,W-cn.x,17.21)
  eave(ce,-18.891,L-ce.z,0,plant)
  // A separate, dark corner cheek faces the maintenance terrace.
  g.box(0x363639,x-.761,19.16,476.925,.741,2.348,8.203)
  g.box(limestone,103.493,15.273,473.154,5.15,5.291,.562)
  g.box(bright,103.823,18.072,473.193,5.062,.272,.47)
  for(let [u,v,w,d] of [[103.507,479.844,5.851,13.744],[103.507,510.664,5.851,18.277],[94.769,528.561,24.402,12.043]]){
   g.box(0x63615c,u,ledge+.014,v,w,.046,d)
  }
  for(let j=0;j<14;j++)g.box(0x474742,103.709,ledge+.053,475.572+j*3.443,6.202,.017,.071)
  for(let [u,v,w,d] of [[106.849,504.216,.192,59.974],[94.576,534.512,24.636,.189],[48.398,485.217,.186,23.637],[82.635,528.386,.232,12.481]]){
   g.box(enamel,u,18.237,v,w,.456,d)
   g.box(putty,u,18.477,v,w+.047,.046,d+.052)
  }
  // Pale tiled end stair vestibules and a bank of louvres.
  for(let [u,v,w,d,height] of [[104.539,523.883,4.644,5.074,2.344],[98.094,529.514,6.528,5.357,2.465],[52.018,477.604,6.841,8.99,2.651]]){
   if(plant){
    const gate=plant.deck.links.find(e=>e.pump&&Math.hypot(e.c[0]-u,e.c[1]-v)<4.6)
    const side=u<60?'+z':'-x',offset=side==='+z'?0:gate.c[1]-v
    plantWalls(g,enamel,u,v,w,d,ledge,ledge+height,side,gate.w,gate.h+plant.deck.y-ledge,offset)
   }else g.box(enamel,u,ledge+.5*height,v,w,height,d)
   if(plant)plantLid(g,shale,u,ledge+height+.062,v,w+.252,.137,d+.274,w-.3,d-.3)
   else g.box(shale,u,ledge+height+.062,v,w+.252,.137,d+.274)
   g.box(0x3c4141,u+w*.5,ledge+height*.463,v,.097,height*.818,d*.754)
   for(let j=-3;j<=3;j++)g.box(ash,u+.5*w+.094,ledge+height*.48+j*.223,v,.147,.056,d*.749)
  }
  // Paired ridges and an inner ledge. Each slope has closed soffits,
  // folded eaves, tile caps, and a shorter return above the inner court.
  const fold=(X,Z,y)=>[[W,y,Z],[X,y,Z],[X,y,L]]
  const top=R+2.194
  let sections=[fold(x,z,R+.133),fold(x-2.88,z+2.88,R+.901),
     fold(x-6.021,z+6.021,top),fold(x-10.462,z+10.462,deck+.062)]
  let returns=[fold(iX,iZ,R+.118),fold(iX+4.082,iZ-4.082,R+1.393),fold(iX+6.31,iZ-6.31,deck+.079)]
  for(let group of [sections,returns]){
   for(let i=0;i<group.length;i++)for(let j=0;j<2;j++){
    let a=group[i][j],b=group[i][j+1],lip=i===0
    g.beam(lip?ink:shale,a,b,lip?.219:.176,lip?.221:.174)
    if(!i)continue
    let c=group[i-1][j+1],d=group[i-1][j],loop=[a,b,c,d]
    g.face(roof,loop,[0,1,0])
    g.face(shale,loop.map(([u,h,v])=>[u,h-.172,v]),[0,-1,0])
    g.beam(0x686868,a,d,.122,.119)
    if(j)g.beam(shale,b,c,.147,.119)
    const side=j?[b,c]:[a,d]
    g.face(shale,[...side,[side[1][0],R-.048,side[1][2]],[side[0][0],R-.048,side[0][2]]],j?[0,0,1]:[-1,0,0])
   }
  }
  // Two banks on the upper plant walk. Preserve a clear gap so the
  // intake faces stay visible from the opposite side of the parapet.
  plantRun(new Frame({x:72.951,z:486.193,a:PI}),deck,14,2.153)
  plantRun(new Frame({x:89.286,z:504.046,a:-Q}),deck,12,2.188)
  plantRun(new Frame({x:104.867,z:512.21,a:Q}),ledge+.046,5,2.121)
  for(let zc of [489.66,490.306]){
   g.box(putty,72.867,deck+.321,zc,34.441,.211,.197)
   for(let i=-3;i<=3;i++)g.box(steel,72.867+i*5.26,deck+.145,zc,.113,.289,.231)
  }
  g.box(steel,102.437,ledge+.357,505.024,.144,.161,37.13)
  g.box(rim,102.441,ledge+.648,505.024,.186,.208,37.14)
  for(let i=0;i<=9;i++)g.box(ash,102.434,ledge+.331,486.612+4.028*i,.247,.649,.127)
 }
 function newUpper(b,n,e,cn,ce){
  const outline=b.poly
  b.collision=[{poly:outline,ymin:C,ymax:R+2.198}]
  const plant=roofCut(kit,b)
  if(plant){
   const points=[...outline,...plant.hole]
   const vector=([x,z])=>new T.Vector2(x,z)
   for(const face of T.ShapeUtils.triangulateShape(outline.map(vector),[plant.hole.map(vector)])){
    g.face(stone,face.map(i=>[points[i][0],H,points[i][1]]),[0,1,0])
   }
  }else g.surface(stone,outline,H)
  // Lower soffit is closed at the break between both arms, including
  // the small corner notch. Only a fragment of sky shows at the steps.
  for(const [x,z,w,d] of [[64.9,485.25,34.4,24.51],[94.05,504.05,23.9,62.1],[106.745,504.75,1.506,60.7]]){
   g.box(0xd7d6cc,x,(C+F)*.5,z,w,F-C,d)
  }
  verticals(n,-20.01,22,27.542)
  verticals(e,-28.47,22,20.074)
  mantle(n,-n.w*.5,-20.01)
  mantle(n,27.542,n.w*.5)
  mantle(e,-e.w*.5,-28.47)
  mantle(e,20.074,e.w*.5)
  // The narrow vertical black line continues up from the entrance.
  const hinge=[new Frame({x:106.106,z:473.548,a:Q}),new Frame({x:106.942,z:474.369,a:PI})]
  for(let f of hinge){
   f.box(ink,0,11.083,-.281,1.984,13.88,.425)
   for(let j=0;j<3;j++){
    let y=6.68+j*4.378
    panes(f,0,y,-.038,1.654,4.223,'darkglass')
    f.box(0x262a2b,0,y+.389,.048,1.678,.088,.096)
   }
   for(let s of both)f.box(black,s*.77,11.108,.021,.093,13.164,.117)
   f.box(limestone,0,F-.236,.108,2.135,.523,.776)
   f.box(putty,0,H+.289,.101,2.121,.252,.783)
  }
  verticals(cn,-16.931,14,16.971,true)
  verticals(ce,-18.674,15,18.407,true)
  gable(b,new Frame({x:94.8,z:535.1,a:0,w:25.4}))
  gable(b,new Frame({x:47.7,z:485.25,a:-Q,w:24.5}))
  newRoof(n,e,cn,ce,plant)
 }
 // The lecture photo shows honey-coloured tabletops, folding benches
 // on tubular silver supports, cream fans and violet blackout curtains.
 // It establishes the furniture type, not which exact room it was in.
 function lesson(b){
  const f=new Frame({x:92.357,z:477.132})
  const shell=0xe5e4dd,opal=0x829491,moss=0x21483e,deep=0x29483e
  const wood=0xd1a066,oak=0xb58754,stile=0x858c91,top=4.069
  kit.paint?.(ambient)
  slab(f,0,4.343,12.362,8.841,K,0xc6c3b9)
  f.box(shell,0,top-.048,4.315,12.319,.107,8.798)
  // A shallow ceiling beam above each bank, exposed raceway and switches.
  for(let x of [-4.99,-1.615,1.709,5.224]){
   f.box(0xe0ddd3,x,3.913,4.351,.291,.252,8.667)
   f.box(0xc5c3b7,x+.164,3.909,4.357,.042,.06,8.532)
  }
  f.box(0xdaD9cf,0,3.622,8.461,12.211,.116,.074)
  for(let x of [-4.86,-1.61,1.709,5.22]){
   f.box(0xcdcdc5,x,2.21,8.478,.058,2.786,.069)
   f.box(0xb9bdb3,x,.854,8.432,.269,.181,.093)
   for(let u of [-.078,0,.078]){
    f.box(0xf4f1e8,x+u,.854,8.382,.063,.102,.026)
    f.box(0x797771,x+u,.854,8.363,.031,.036,.011)
   }
  }
  f.box(0xdddbd2,-5.985,3.81,4.259,.11,.348,8.629)
  f.box(0xe7e4db,-5.969,2.123,4.149,.114,1.583,3.668)
  f.box(0x818380,-5.903,2.123,4.149,.058,1.551,3.656)
  f.box(0x2f504a,-5.861,2.123,4.149,.041,1.458,3.554)
  f.box(0xb8b8b4,-5.793,1.363,4.149,.219,.053,3.667)
  for(let i=0;i<3;i++)f.box(0xeeecdf,-5.727,1.403,3.41+i*.18,.021,.025,.108,.012*i)
  f.box(shell,-6.103,2.236,4.345,.203,3.72,8.782)
  f.box(shell,0,2.236,8.623,12.362,3.72,.238)
  f.box(shell,0,.856,.018,12.319,.831,.208)
  f.box(shell,0,3.837,.018,12.319,.444,.215)
  f.box(0x747775,0,.54,8.483,12.307,.156,.039)
  f.box(0x747775,-5.978,.54,4.357,.052,.149,8.471)
  f.box(0x747775,0,.54,.132,12.211,.156,.037)
  f.box(0xddd7c8,0,1.281,.04,12.27,.083,.496)
  for(let v of [.018,8.635])enclosed(b,f,0,v,12.31,.205)
  enclosed(b,f,-6.103,4.345,.213,8.782)
  for(let j=0;j<=4;j++){
   let u=(j-2)*3.029
   f.box(ivory,u,2.398,.011,.337,2.571,.261)
   if(j===4)continue
   let x=u+1.514
   for(let d of both){
    f.box(glass,x+d*.655,2.434,-.012,1.33,2.345,.039)
    f.box(shale,x+d*1.311,2.434,-.008,.089,2.341,.12)
   }
   f.box(shale,x,2.434,-.016,.084,2.346,.134)
   f.box(shale,x,3.044,.004,2.618,.086,.135)
   f.box(ink,x,3.608,-.013,2.739,.072,.129)
   f.box(steel,x,3.775,.282,3.11,.059,.092)
   for(let d of both){
    let count=j===1&&d===1?13:6
    for(let i=0;i<count;i++){
     let c=(i%3===2?0x846983:i%3===1?0xb59aab:0x9e839c)
     let xu=x+d*(1.385-i*.064)
     f.box(c,xu,2.421,.234+(i%3)*.04,.067,2.517,.136)
     f.box(i%3===1?0xdbd2d3:0xb8a8b1,xu,3.585,.246+(i%3)*.04,.069,.339,.144)
     f.box(i%3===1?0xd9cfcb:0xb8b3b1,xu,1.195,.243+(i%3)*.04,.069,.161,.147)
    }
   }
  }
  for(let [v,d] of [[.395,.816],[5.623,6.222]]){
   f.box(shell,6.117,K+1.841,v,.183,3.687,d)
   enclosed(b,f,6.117,v,.2,d)
  }
  f.box(shell,6.117,3.438,1.659,.202,1.192,1.767)
  for(let d of both)f.box(0x795739,6.106,1.692,1.657+d*.863,.251,2.48,.119)
  f.box(0x76583c,6.116,2.875,1.647,.254,.13,1.851)
  const leaf=f.sub(6.932,2.54,1.591,.067,-.083)
  leaf.box(0x946442,0,1.626,0,1.598,2.346,.067)
  leaf.box(0x425653,0,2.014,0,1.038,.733,.082)
  leaf.box(0xadb9b7,0,.602,0,1.555,.228,.072)
  for(let k of both){
   leaf.box(0xa8a798,.615,1.394,k*.05,.049,.345,.038)
   leaf.box(0xc2c2ba,.51,1.412,k*.081,.26,.039,.052)
  }
  enclosed(b,leaf,0,0,1.602,.077)
  f.box(0xb9bcb8,6.029,1.838,2.835,.041,.217,.365)
  for(let i=0;i<3;i++)f.box(0xefeee9,5.991,1.853,2.724+i*.108,.039,.138,.091)
  // A four-part sliding chalkboard and a rolled projection screen.
  const wall=f.sub(5.982,5.553,5.72,0,-Q)
  wall.box(0x7a807c,0,2.312,0,5.402,2.263,.127)
  for(let j of both)for(let i of both){
   let u=1.326*i,y=2.307+.535*j
   wall.box(i<0?moss:deep,u,y,.082,2.606,1.026,.073)
   wall.box(rim,u,y+.51,.126,2.64,.032,.038)
   wall.box(rim,u-1.305,y,.134,.035,1.07,.039)
  }
  wall.box(0xb0b6af,0,1.17,.153,5.488,.074,.212)
  wall.box(0x36413e,-.877,1.232,.189,.184,.063,.09)
  wall.box(0x925e39,-.877,1.273,.197,.185,.037,.107)
  for(let i=0;i<4;i++)wall.box(0xfffbdf,-.622+i*.044,1.221,.19,.012,.012,.091,i*.416)
  wall.box(ivory,0,3.739,.348,3.472,.148,.154)
  wall.box(0xd2d3cc,0,3.594,.358,3.225,.212,.036)
  wall.box(0x343a3d,0,3.497,.354,3.257,.035,.057)
  // Projector and lectern. Keep a clear front aisle beyond the door.
  wall.box(0x9d7953,1.284,.934,1.364,1.268,.932,.669)
  wall.box(0x696561,1.284,1.418,1.364,1.438,.074,.814)
  wall.box(0x565755,1.284,.55,1.364,1.348,.114,.757)
  wall.box(ink,1.22,1.481,1.426,.587,.042,.268)
  wall.box(0x383d40,1.305,1.599,1.382,.188,.251,.138)
  wall.box(0x35373b,1.305,1.775,1.312,.628,.424,.058)
  wall.box(0x22232a,1.305,1.779,1.349,.584,.376,.018)
  enclosed(b,wall,1.284,1.364,1.45,.818,0,1.991)
  for(let k of both)wall.box(0x474b4c,k*2.754,3.701,.069,.249,.417,.268)
  // Eight long bench rows, two sets of four places. Individual backs,
  // seats, shoes and edge bands share geometry through kit.batch.
  for(let row=0;row<8;row++){
   let x=2.511-row*.946
   for(let bank of both){
    const v=4.372+bank*1.983,d=2.497
    const bench=f.sub(x,v,d,.88,-Q)
    bench.box(wood,0,K+.754,0,d,.043,.379)
    bench.box(0xa1794d,0,K+.748,-.191,d,.044,.019)
    bench.box(oak,0,K+.561,-.139,d-.061,.313,.028)
    bench.box(stile,0,K+.421,.228,d-.041,.056,.047)
    bench.box(stile,0,K+.69,.055,d-.021,.058,.049)
    for(let j=0;j<=4;j++){
     let u=(j-2)*d*.25
     bench.box(stile,u,K+.375,0,.043,.75,.064)
     bench.box(stile,u,K+.056,.181,.056,.068,.629)
     bench.box(stile,u,K+.386,.468,.052,.78,.066)
     bench.box(0x767b7d,u,K+.025,-.146,.071,.041,.116)
     bench.box(0x767b7d,u,K+.025,.478,.074,.041,.112)
     if(j===4)continue
     u+=d*.125
     const maple=random(row*8+j,bank)>.51?0xd9a96f:0xd4a36a
     bench.box(maple,u,K+.443,.392,.551,.056,.304)
     bench.box(maple,u,K+.67,.522,.577,.285,.046)
     bench.box(0x92999b,u,K+.826,.515,.591,.06,.057)
     if(random(j+31*row,bank)<.077){
      bench.box(row%2?0x496b79:0x976754,u,K+.788,0,.213,.022,.279,.083)
      bench.box(0xe9e5d4,u,K+.807,0,.203,.019,.272,.083)
     }
    }
    enclosed(b,bench,0,.164,d+.042,.736,0,K+.88)
   }
  }
  f.box(0x868d91,.839,3.817,4.358,.07,.47,.073)
  f.box(0xe5e6e1,.84,3.556,4.358,.342,.151,.443)
  f.box(black,1.013,3.566,4.403,.03,.089,.104)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const u=i*3.417+.179,v=4.387+j*2.947
   f.box(0xede9de,u,3.744,v,.182,.087,1.677)
   for(let s of both){
    f.box(rim,u,3.886,v+s*.514,.013,.26,.012)
    f.box(light,u+s*.049,3.691,v,.044,.04,1.591)
   }
  }
  for(let i of both)for(let j of both){
   const u=2.449*i+.073,v=4.366+j*1.589
   f.cyl(0xe0dfcb,u,3.669,v,.042,.039,.681)
   f.cyl(0xe7dfc8,u,3.344,v,.133,.151,.176)
   f.cyl(0xcecbb7,u,3.258,v,.145,.07,.043)
   for(let k=0;k<3;k++){
    let a=k*PI*2/3+.297*i+.415*j
    f.box(0xd6d3c1,u+.408*cos(a),3.349,v-.408*sin(a),.639,.029,.127,a)
   }
  }
  f.box(0xe7e6db,5.486,1.457,.493,.618,1.994,.432)
  for(let i=0;i<8;i++)f.box(0x535b59,5.486,2.028+.041*i,.719,.512,.028,.042)
  enclosed(b,f,5.486,.493,.623,.444,0,2.462)
  kit.paint?.()
 }
 function entry(b,f,w){
  const door=1.247,m=.5*(w*.5-door)
  for(const d of both){
   const x=(door+m)*d
   f.box(glass,x,2.075,0,2*m-.029,3.148,.045)
   f.box(0x99aaa3,x,1.583,.016,2*m,.071,.028)
   f.box(0xd5dbd8,x,1.652,.022,2*m,.022,.018)
   for(let u of [door,w/2-.035])f.box(0x494c4c,d*u,2.178,0,.078,3.527,.162)
   f.box(ink,x,K+.097,.016,2*m,.197,.116)
   enclosed(b,f,x,0,2*m,.148)
  }
  f.box(0x333739,0,3.986,0,w,.314,.218)
  f.box(glass,0,3.538,0,door*2,.668,.042)
  f.box(shale,0,3.224,0,w,.116,.189)
  f.box(ink,0,3.789,0,w,.108,.166)
  f.box(steel,0,K+.013,-.113,door*2,.024,.341)
 }
 function marquee(b){
  // One continuous raised landing turns 90 degrees at the inside corner.
  slab(g,102.956,477.747,9.186,9.616,K)
  for(let [x,z,w,a] of [[102.956,472.939,9.186,PI],[107.549,477.747,9.616,Q]]){
   const f=new Frame({x,z,a})
   stairs(f,w)
   f.box(ash,0,K+.002,.018,w-.046,.015,.099)
  }
  for(let i=1;i<=3;i++){
   const len=i*.392,h=K-i*(K-.056)*.25
   slab(g,107.549+len-.196,472.939-len*.5,.391,len,h)
   if(i>1)slab(g,107.549+(len-.392)*.5,472.939-len+.196,len-.392,.391,h-.002)
  }
  for(let [x,z,w,d] of [[97.93,475.121,1.069,4.458],[105.527,483.044,4.618,1.078]]){
   g.box(limestone,x,2.105,z,w,4.211,d)
   g.box(0x757469,x,.136,z,w+.064,.295,d+.058)
   enclosed(b,g,x,z,w,d)
  }
  const N=new Frame({x:100.971,z:477.132,a:PI}),E=new Frame({x:103.458,z:479.841,a:Q})
  entry(b,N,4.997)
  entry(b,E,5.421)
  g.box(ink,103.46,2.27,477.146,.138,3.641,.152)
  g.box(0xd1d2c9,100.963,2.19,482.586,5.134,3.847,.17)
  g.box(shale,100.999,.547,482.484,4.977,.212,.066)
  g.box(0x474d4d,101.257,2.257,482.463,2.182,1.371,.074)
  g.box(0xe3e0d3,101.257,2.257,482.414,2.09,1.287,.028)
  N.sign('财贞楼',-.286,2.514,-5.256,1.329,.417,'#333d42',null)
  N.sign('CAIZHEN BUILDING',-.286,2.167,-5.257,1.412,.136,'#445856',null)
  N.box(0x916745,-.282,1.969,-5.263,1.63,.024,.018)
  for(let i=-1;i<=1;i++)N.box(0xa7a398,i*.451-.283,1.851,-5.254,.384,.019,.025)
  const tub=g.sub(99.214,481.887)
  tub.cyl(0x484c46,0,K+.055,0,.336,.323,.109,24)
  tub.cyl(0xb1a48f,0,K+.344,0,.336,.248,.571,24)
  tub.cyl(0xc8bca4,0,K+.601,0,.353,.345,.089,24)
  tub.cyl(0x3d3224,0,K+.652,0,.304,.296,.029,24)
  for(let j=0;j<8;j++)tub.cyl(0x877962,0,K+.139+j*.052,0,.281+.007*j,.281+.007*j,.012,24)
  plantPot(kit,g,99.214,K+.657,481.887,1.637,0x69834e,false,.24)
  g.obstacle(99.214,481.887,.329,1.86)
  for(let x of [100.35,105.212])for(let z of [475.363,480.517]){
   g.box(0x555956,x,4.024,z,.642,.071,.626)
   g.box(light,x,3.983,z,.571,.029,.559)
  }
  // Paired light fittings on the landing and two separate strips of stone
  // inset into the edge. Neither pad obstructs the road to Jingyue.
  for(let i=0;i<3;i++)g.box(0x74787a,101,K+.004,476.383+.281*i,1.907,.01,.255)
  for(let i=0;i<3;i++)g.box(0x74787a,103.699+.281*i,K+.004,479.837,.262,.01,1.989)
 }
 function wallRun(b,f,lo,hi,depth=0){
  // The long runs are separate glazing groups; the two passages are
  // omitted rather than cut out with a door texture.
  let span=hi-lo,n=ceil(span/3.435),p=span/n,x=(hi+lo)/2
  f.box(shale,x,2.122,depth-.182,span,4.079,.218)
  f.box(0x726e65,x,.233,depth-.056,span,.469,.414)
  for(let i=0;i<n;i++){
   let u=lo+p*(i+.5)
   panes(f,u,2.025,depth,p-.069,3.345,(i+round(f.x))%5===2?'lit':'darkglass')
   for(let j of [-1,0,1])f.box(0x424a4b,u+p*.5*j,2.092,depth+.073,.063,3.753,.123)
   f.box(0x515759,u,2.983,depth+.074,p,.088,.115)
   detail(true)
   f.box(0x829595,u,1.175,depth+.061,p,.071,.021)
   f.box(rim,u,1.233,depth+.065,p,.014,.014)
   detail(false)
  }
 }
 function link(b,f,d,w){
  // A crossing gallery linking the exterior arcade with the court. The
  // room survey sees the two flanking teaching bays from inside the cut.
  const p=f.sub(0,-d*.5,w,d)
  slab(p,0,0,w,d+.156,.101)
  for(let s of both){
   const face=p.sub(s*w*.5,0,d,0,-Q*s)
   wallRun(b,face,-d*.5,d*.5,-.024)
   for(let j=0;j<=4;j++)face.box(limestone,(j-2)*d*.246,2.11,.027,.411,4.161,.267)
   p.box(0x757875,s*w*.417,.102,0,.136,.012,d-.11)
  }
  let n=ceil(d/4.85)
  for(let j=0;j<n;j++){
   const z=(j+.5)*d/n-d*.5
   p.box(0xbcc0b9,0,3.951,z,w,.351,.372)
   p.box(light,0,3.739,z,1.738,.097,.137)
   for(let s of both)p.box(0x636669,s*1.076,3.752,z,.403,.071,.169)
  }
 }
 function arcade(b,f,xf,xl,gap,lane,stop){
  const d=4.119
  slab(f,.5*(xf+xl),-1.996,xl-xf,d+.247,.09)
  for(let i=0;i<=gap;i++){
   let u=i*(xl-xf)/gap+xf
   if(abs(u-lane)<3.06)continue
   f.box(limestone,u,2.086,-.314,.727,4.214,.807)
   f.box(0x76736f,u,.113,-.314,.772,.237,.859)
   enclosed(b,f,u,-.314,.762,.823)
   detail(true)
   f.box(0x898980,u,4.031,-2.371,.483,.109,.483)
   f.box(light,u,3.959,-2.371,.424,.048,.424)
   detail(false)
  }
  for(let x of [lane-3.58,lane+3.58]){
   f.box(limestone,x,2.09,-3.947,.599,4.184,.537)
   enclosed(b,f,x,-3.947,.621,.549)
  }
  const sign=lane-3.58
  f.box(0x1f3445,sign,2.477,-3.611,.638,.903,.161)
  f.sign('2',sign,2.477,-3.515,.433,.523,'#f4f3e9',null)
  f.box(shale,lane,3.807,-3.972,6.733,.58,.521)
  f.box(light,lane,3.486,-3.931,3.144,.091,.093)
  for(let u of [lane-2.56,lane+2.56])f.box(ash,u,.096,-1.95,.083,.012,3.964)
  if(stop){
   f.box(limestone,xf,2.112,-1.958,.853,4.226,4.294)
   enclosed(b,f,xf,-1.996,.861,4.306)
  }else{
   f.box(limestone,xl,2.112,-1.958,.853,4.226,4.294)
   enclosed(b,f,xl,-1.996,.861,4.306)
  }
 }
 function newWing(b){
  const n=new Frame({x:76.9,z:473,a:PI,w:58.4})
  const e=new Frame({x:107.5,z:504.75,a:Q,w:60.7})
  const cn=new Frame({x:64.9,z:497.5,w:34.4}),ce=new Frame({x:82.1,z:516.3,a:-Q,w:37.6})
  // Both stoops belong to the same level. Use the existing venue raster
  // for these narrow indoor aisles without adding an artificial upper storey.
  const paths=[[[100.971,470.382],[100.971,474.993]],[[110.11,479.841],[105.637,479.841]]]
  b.access={localFloor:true,cell:.132,roof:K+.006,paths,entrances:paths.map(q=>q[0]),rampExit:paths[0][1],
   coverage:[[85.911,476.5],[97.38,476.5],[97.38,471.661],[108.866,471.661],[108.866,482.809],[98.574,482.809],[98.574,485.92],[85.911,485.92]]}
  newUpper(b,n,e,cn,ce)
  // Keep both corridors, the classroom and the corner foyer hollow.
  for(let [l,r,a,d] of [[47.7,62.804,477.104,497.5],[69.376,86.245,477.104,497.5],
      [86.245,98.472,485.779,497.5],[98.472,103.447,482.543,497.5],
      [82.1,103.447,497.5,506.964],[82.1,103.447,513.536,535.1]]){
   enclosed(b,g,(l+r)/2,(a+d)/2,r-l,d-a)
  }
  marquee(b)
  lesson(b)
  const X=66.09,Z=510.25,lane=76.9-X,side=504.75-Z
  link(b,new Frame({x:X,z:477.065,a:PI}),20.484,6.572)
  link(b,new Frame({x:103.457,z:Z,a:Q}),21.408,6.572)
  arcade(b,n,-20.663,28.763,7,lane,false)
  arcade(b,e,-29.891,21.485,7,side,true)
  wallRun(b,n,76.9-86.247,lane-3.286,-4.052)
  wallRun(b,n,lane+3.286,29.204,-4.052)
  wallRun(b,e,-30.346,side-3.286,-4.052)
  wallRun(b,e,side+3.286,22.199,-4.052)
  wallRun(b,cn,-17.2,X-cn.x-3.286)
  wallRun(b,cn,X-cn.x+3.286,17.2)
  wallRun(b,ce,-18.8,Z-ce.z-3.286)
  wallRun(b,ce,Z-ce.z+3.286,18.8)
  for(let f of [cn,ce])for(let x of [-f.w/2,f.w/2]){
   f.box(limestone,x,2.11,0,.511,4.224,.389)
   enclosed(b,f,x,0,.523,.412)
  }
  for(let x of [62.594,69.586])g.box(limestone,x,2.061,497.426,.43,4.172,.422)
  for(let z of [506.754,513.746])g.box(limestone,82.198,2.061,z,.422,4.172,.426)
 }
 // Three solid characters read down the southwest end wall. Hand-drawn
 // outlines are kept in metre space so they remain in the Blender mesh
 // and cast their own shadows. Coordinates below use a 100-unit square.
 function lettering(f){
  const shapes=[]
  function stroke(k,points,ox=0,oy=0,sx=1,sy=1){
   const path=new T.Shape()
   for(let i=0;i<points.length;i+=2){
    const x=(points[i]*sx+ox-50)*.01696,y=(50-points[i+1]*sy-oy)*.01772-k*2.134
    if(i)path.lineTo(x,y);else path.moveTo(x,y)
   }
   path.closePath();shapes.push(path)
  }
  const shell=(k,x,y,s,h)=>{
   const add=p=>stroke(k,p,x,y,s,h)
   add([8,7,19,11,87,6,94,12,89,18,89,68,85,76,77,77,77,17,22,20,22,73,12,75])
   add([43,25,59,29,56,36,55,56,49,72,35,84,19,92,4,95,14,87,29,77,39,63,43,46])
   add([56,64,76,72,91,84,91,96,82,94,71,83,55,69])
  }
  shell(0,0,8,.503,.92)
  stroke(0,[47,30,94,23,99,28,95,33,52,39])
  stroke(0,[69,4,82,7,81,14,82,83,78,94,72,98,54,85,68,85,72,81,72,36])
  stroke(0,[67,35,75,39,63,59,50,70,41,72,54,58,62,44])
  stroke(1,[39,2,53,5,54,9,52,31,43,35])
  stroke(1,[50,15,81,11,87,17,81,21,51,23])
  shell(1,7,27,.86,.75)
  // 楼
  for(let a of [[3,29,31,24,38,28,35,33,6,39],[16,4,28,7,26,40,27,88,22,99,17,93],
   [16,34,23,35,15,55,2,70,0,66,9,50],[26,39,39,47,37,56,29,51],
   [59,3,71,6,69,49,62,53],[36,26,88,21,94,26,90,30,39,34],[41,8,55,15,55,25,49,23],
   [80,4,90,10,86,14,72,24,75,17],[55,30,63,32,54,45,40,53,31,53,46,43],
   [68,29,78,34,97,42,93,49,86,51,72,39],[32,60,87,55,97,59,92,65,35,68],
   [58,49,67,53,56,71,73,77,89,87,90,96,80,93,66,84,44,76],[73,62,83,65,78,74,68,86,55,93,37,97,29,94,45,89,60,81,69,71]])stroke(2,a)
  const g=new T.ExtrudeGeometry(shapes,{curveSegments:2,depth:.094,bevelEnabled:false})
  g.computeVertexNormals()
  g.userData.distScale=1.41
  const [x,z]=f.p(-1.583,.432)
  kit.batch?.(g,0x292d30,x,13.921,z,1,1,1,f.a)
 }
 // The former L-shaped school building survives on the west and south.
 // It has a flat waterproofed roof, paired top lights and wall-mounted AC.
 // The 2019 image is used for the bay sequence only, checked against the
 // two subsequent oblique views. The old sports courts were replaced.
 const pitch=3.927,top=5*pitch,wallHeight=top+.663
 function motor(f,u,y,z){
  f.box(0xcfcec3,u,y,z,.923,.622,.376)
  detail(true)
  f.box(0x8d918d,u-.088,y,z+.197,.634,.532,.044)
  f.box(0x545c5d,u-.086,y,z+.225,.528,.466,.016)
  for(let j=-4;j<=4;j++)f.box(0xbcc0ba,u-.083,y+j*.055,z+.239,.588,.021,.018)
  f.box(0xa7aaa8,u-.084,y,z+.242,.029,.464,.014)
  f.box(0x627479,u+.327,y+.174,z+.201,.139,.065,.021)
  f.box(0x969998,u+.245,y,z+.195,.011,.566,.024)
  for(let s of both){
   const x=u+s*.311
   f.box(0x656a67,x,y-.333,z-.046,.052,.067,.614)
   f.beam(0x636969,[x,y-.359,z+.178],[x,y-.624,z-.24],.042,.043)
  }
  f.beam(rim,[u+.452,y-.198,z],[u+.551,y-.257,z-.118],.068)
  f.beam(rim,[u+.551,y-.257,z-.118],[u+.557,y+.158,z-.259],.07)
  detail(false)
 }
 function sash(f,x,y,w,h,m,split=2,offset=.093,screen=false){
  f.box(0x40494a,x,y,offset-.113,w+.127,h+.096,.164)
  panes(f,x,y,offset,w,h,m)
  for(let j of both)f.box(0x9a9e9a,x+w*.5*j,y,offset+.066,.065,h+.056,.115)
  f.box(rim,x,y-h/2-.027,offset+.048,w+.172,.106,.312)
  detail(true)
  for(let i=1;i<split;i++)f.box(steel,x+w*(i/split-.5),y,offset+.083,.052,h,.089)
  f.box(0x747c7b,x,y+h*.248,offset+.071,w,.069,.092)
  f.box(putty,x,y+h/2,offset+.093,w+.079,.063,.087)
  if(screen){
   f.box(steel,x,y-h*.29,offset+.314,w+.117,.038,.051)
   for(let j=0;j<=10;j++)f.box(steel,x+w*(j/10-.5),y-h*.404,offset+.311,.015,.223*h,.017)
  }
  detail(false)
 }
 function bankWindows(f,w,side,old,panel){
  // Five bays, plus a narrow half bay at the entrance end in STREET68.
  let bays=old?[.344,1,1,1,1,1]:[1,1,1,1,1]
  const width=(w-.931)/bays.reduce((a,b)=>a+b,0)
  let from=-w/2+.464
  for(let [i,scale] of bays.entries()){
   let L=width*scale,c=from+L*.5,tiny=scale<.51
   f.box(enamel,from,top*.5,.316,.506,top-.213,.784)
   for(let j=0;j<5;j++){
    const high=j===4,y=j*pitch+(high?1.937:2.125),n=high?(tiny?1:5):tiny?1:old&&side?3:4
    const dx=(L-.482)/n
    f.box(j===4?enamel:0xe0dfd6,c,y+1.497,.108,L-.34,.714,.396)
    f.box(0x777978,c,y-1.167,.111,L-.33,.132,.314)
    for(let h=0;h<n;h++){
     let x=from+.241+(h+.5)*dx
     let lit=random(i+17*j,h+round(f.z))<.18
     if(high){
      sash(f,x,y,dx-.341,2.008,lit?'lit':'glass')
      f.box(0xd9d9d1,x,y,.222,.203,2.071,.243)
      f.box(enamel,x-dx*.5,y,.168,.323,2.733,.546)
     }else{
      const gap=dx-(side?.309:.456)
      sash(f,x,y,gap,2.161,lit?'lit':'glass',dx>2.653?3:2,.116,j===0)
      f.box(enamel,x-dx*.5,y,.211,side?.328:.429,2.259,.559)
     }
    }
    if(j>0&&!high)f.box(0xbfc2b9,c,y-1.269,.229,L-.449,.112,.478)
    if(j<4&&side&&!tiny&&(j===3||random(i+130,j)<.294)){
     const s=i%2?.365:-.365
     motor(f,c+L*s,y+1.796,.446)
     if(j===3&&i===5)motor(f,c-L*s,y+1.796,.446)
    }
    if(j===4&&!tiny){
     f.box(0x575d5a,c,y-1.214,.15,L-.391,.299,.156)
     detail(true)
     for(let i=-1;i<=1;i++)f.box(0xa9aaa4,c,y-1.205+.082*i,.257,L-.38,.028,.051)
     detail(false)
    }
   }
   if(!tiny){
    let x=from+.344
    detail(true)
    f.cyl(putty,x,8.714,.55,.048,.054,17.151,7)
    for(let i=0;i<5;i++)f.box(0x747b78,x,i*pitch+1.091,.453,.148,.046,.348)
    detail(false)
   }
   from+=L
  }
  f.box(enamel,from,top*.5,.314,.49,top-.224,.789)
  f.box(0xc0c3b8,0,.326,.182,w,.648,.498)
  f.box(enamel,0,top-.344,.24,w+.188,1.205,.934)
  f.box(0xbabab3,0,top+.211,.303,w+.202,.153,1.027)
  if(panel){
   f.box(0xd5d3c9,0,top+.439,.313,w+.121,.397,.781)
   f.box(0xb9b9b1,0,top+.672,.333,w+.244,.091,.843)
   for(let i=0;i<=27;i++)f.box(steel,(i/27-.5)*w,top+.858,.308,.021,.467,.021)
   f.box(steel,0,top+1.039,.311,w,.031,.028)
  }
 }
 function endStairs(b,f,w,left,marker){
  const y=top*.5,x=left?-(w*.5-2.173):w*.5-2.173
  f.box(enamel,0,y,.142,w,top+.033,.557)
  f.box(0xc2c2b7,0,.258,.396,w,.517,.12)
  if(marker){
   // The name runs down the light end wall, as seen across the track.
   for(let i=-2;i<=1;i++)sash(f,-.584+(i+.5)*2.846,17.57,1.639,2.108,i===1?'lit':'glass',2,.469)
   lettering(f)
   detail(true)
   for(let u of [-3.314,-2.889]){
    f.cyl(rim,u,6.101,.518,.049,.052,12.194,7)
    for(let k=0;k<4;k++)f.box(steel,u,.793+k*3.475,.463,.187,.046,.157)
   }
   for(let s of both)f.box(0x4c5151,-1.583+.59*s,15.137,.596,.298,.087,.261)
   detail(false)
   return
  }
  let L=left?top+.76:top-.416
  f.box(0xddddda,x,L*.5,.72,3.56,L,1.155)
  enclosed(b,f,x,.72,3.563,1.149,0,L)
  f.box(enamel,x,L+.135,.719,3.74,.283,1.362)
  f.box(0x878c8c,x,L+.27,.72,3.753,.072,1.441)
  for(let i=0;i<5;i++){
   const mid=1.878+i*pitch
   sash(f,x,mid,1.78,2.713,i===2?'lit':'darkglass',2,1.323)
   sash(f,-x*.843,mid+.027,2.28,2.069,i===3?'lit':'glass',2,.47)
  }
  if(!left){
   const q=f.sub(-x*.37,0,3.541,1.984)
   q.box(enamel,0,7.63,.996,3.381,15.011,1.623)
   for(let i=0;i<4;i++)sash(q,0,1.928+i*pitch,2.453,2.524,i===3?'lit':'glass',2,1.844)
   q.box(putty,0,15.162,.938,3.565,.102,1.928)
   enclosed(b,q,0,.997,3.389,1.764,0,15.221)
  }
 }
 function existing(b){
  const south=b.id==='NS-A5'
  const f=dim(b,'long',(south?-1:1)*abs(b.angle)*PI/180)
  const w=f.w,d=f.d,r=w*.5,v=d*.5
  b.collision=[{poly:f.rect(0,0,w+.371,d+.674),ymin:0,ymax:wallHeight}]
  f.box(enamel,0,top*.5,0,w,top,d-.219)
  for(let k of both){
   const e=f.sub(0,k*v,w,0,k>0?0:PI)
   const visible=south?k>0:k<0
   bankWindows(e,w,visible,south,visible)
   const end=f.sub(k*r,0,d,0,k*Q)
   if(!south||k>0)endStairs(b,end,d,!south,!south&&k<0)
  }
  f.box(0x464849,0,top+.168,0,w-.038,.327,d-.039)
  for(let k of both){
   f.box(enamel,k*(r-.089),top+.217,0,.296,.733,d+.188)
   f.box(putty,k*(r-.089),top+.61,0,.339,.067,d+.229)
   f.box(0x777674,0,top+.258,k*(v-.088),w,.551,.187)
  }
  for(let i=-3;i<=3;i++){
   let u=i*(w-5)/6
   f.box(0x303739,u,top+.343,0,.058,.029,d-.378)
  }
  for(const [i,u] of (south?[-19.611,-2.174,15.714]:[-16.05,-5.61,6.441,18.338]).entries()){
   const t=f.sub(u,south?-4.102:3.418)
   const size=south?3.811:4.108,high=i<1?.952:.609
   t.box(enamel,0,top+high*.5+.263,0,size,high,3.665)
   t.box(0xb1b2a8,0,top+high+.269,0,size+.086,.094,3.75)
   detail(true)
   t.box(0x696f6d,0,top+high-.143,1.854,size-.581,.467,.068)
   for(let j=-2;j<=2;j++)t.box(0x969b96,0,top+high-.112+j*.067,1.898,size-.541,.033,.031)
   detail(false)
  }
  if(south){
   f.box(enamel,r-.477,top*.5,-v+.61,1.111,top+.641,1.419)
   f.box(putty,0,top+.319,1.761,w-.271,.041,.064)
  }
 }
 function portal(b){
  // The four square piers belong to the 3-bay portico, not the stairs.
  // The centre bay aligns with R111, with just over 4.6 m of clear width.
  const f=new Frame({x:38.03,z:541.037,a:-atan2(27.65,22.153)})
  const spacing=5.612,W=spacing*3,D=4.175,high=12.012,Z=6.982
  const main=f.sub(0,3.181)
  b.collision.push({poly:f.rect(0,.194,35.554,9.067),ymin:3.96,ymax:20.571,link:true})
  b.collision.push({poly:f.rect(0,5.693,W+.98,3.198),ymin:3.831,ymax:high+.731,link:true})
  f.box(0xdad9d2,0,(top+3.979)/2,0,34.987,top-3.979,D*2)
  f.box(shale,0,top+.078,0,34.991,.246,D*2-.339)
  // Low stone walls and recessed windows at the first two landings.
  for(let front of [false,true]){
   const a=f.sub(0,(front?1:-1)*D,35.027,0,front?0:PI)
   for(let i=-5;i<=5;i++){
    const x=i*3.108
    for(let j=1;j<5;j++){
     const y=2.042+pitch*j
     const width=abs(i)>3?1.785:2.139
     sash(a,x,y,width,j<=2?2.41:2.146,random(32+j,i+12)<.292?'lit':'glass',2,.112)
     if(j>2||!front){
      a.box(enamel,x,y-1.423,.118,3.112,.641,.376)
      a.box(putty,x,y-1.094,.195,3.118,.062,.328)
     }
    }
   }
   a.box(enamel,0,top-.117,.051,34.985,1.043,.431)
   a.box(0xa3a396,0,top+.431,.052,35.115,.108,.551)
  }
  // Raised side stairwells form the shoulders of the cut corner.
  for(let k of both){
   const x=k*10.697
   const tower=f.sub(x,.453,4.043,9.236)
   tower.box(enamel,0,10.841,0,4.067,21.665,9.314)
   tower.box(0xc4c4bd,0,21.775,0,4.229,.197,9.453)
   tower.box(0x5a5b56,0,21.897,0,4.161,.079,9.303)
   enclosed(b,tower,0,0,4.084,9.315,0,21.788)
   const side=tower.sub(0,4.636)
   side.box(0xbebdb6,0,.247,0,4.098,.614,.239)
   side.box(0x3c4648,-k*.893,10.152,.018,1.469,18.087,.134)
   for(let j=0;j<5;j++){
    const y=j*pitch+1.958
    sash(side,-k*.893,y,1.253,3.046,j===2?'lit':'darkglass',2,.12)
    side.box(enamel,-k*.893,y+1.783,.079,1.615,.597,.265)
   }
   side.box(enamel,0,20.139,.046,4.052,.352,.236)
   const returnFace=tower.sub(k*2.026,0,9.413,0,k*Q)
   for(let j=0;j<5;j++)sash(returnFace,3.572*k,1.97+j*pitch,1.444,2.716,'glass',2,.093)
   for(let back of [false,true]){
    const face=f.sub(0,back?-D:D,35,0,back?PI:0)
    for(let i=0;i<2;i++)sash(face,k*(13.879+i*2.443),2.206,1.687,2.295,'glass',2,.137,true)
   }
   // Solid lower bays left and right, centre bay open through the building.
   f.box(0x9a9b93,k*10.113,2.067,-.463,14.992,4.033,7.426)
   enclosed(b,f,k*10.221,-.478,15.029,7.424,0,4.149)
   const lateral=f.sub(k*2.685,-.481,7.327,0,-k*Q)
   lateral.box(0xe5e2d6,0,2.083,.03,7.413,3.962,.136)
   lateral.box(0xb4ad99,0,.962,.141,7.362,1.031,.145)
   lateral.box(0x878584,0,1.531,.148,7.397,.056,.133)
   lateral.box(ash,0,.536,.192,7.366,.173,.158)
   lateral.box(0x495458,0,2.374,.142,3.336,1.266,.145)
   lateral.box(0xe3e2d5,0,2.374,.22,3.217,1.181,.027)
   for(let j=-1;j<=1;j++){
    lateral.box(j===0?0x284c4f:0x607d79,j*1.031,2.793,.243,.952,.185,.021)
    for(let l=0;l<5;l++)lateral.box(0x93998f,j*1.031-.058,2.612-l*.151,.246,.754-l*.053,.041,.016)
   }
   const door=main.sub(k*spacing,0,5.145,0)
   // The operable centre leaves and their sensor belong to the
   // shared door system. Keep the original sidelights and transom.
   for(const d of both){
    const m=d*1.775
    panes(door,m,1.879,.089,1.155,2.676,glass)
    door.box(ink,m,1.492,.147,1.144,.086,.044)
    for(const i of [1,2])door.box(0x807772,d*1.184*i,1.969,.111,.093,2.937,.132)
    door.box(0x434b4d,d*1.787,.536,.091,1.17,.184,.241)
    enclosed(b,door,d*1.924,.034,1.453,.233)
   }
   door.box(ink,0,3.501,.026,5.086,.718,.257)
   door.box(light,0,3.16,.204,3.024,.041,.035)
   const rear=f.sub(-k*spacing,-4.176,5.135,0,PI)
   sash(rear,0,2.273,4.407,2.49,'glass',4,.098)
   rear.box(enamel,0,.525,0,5.853,1.054,.358)
  }
  const awning=7.373
  for(let i=-3;i<=3;i+=2){
   let x=i*spacing*.5
   f.box(enamel,x,(high+.238)*.5,Z,.827,high+.238,.897)
   f.box(putty,x,.618,Z,.851,.349,.913)
   f.box(0xe2e1d7,x,11.97,Z,.968,.594,1.022)
   enclosed(b,f,x,Z,.851,.919,0,high+.36)
   for(let y=1.177;y<high;y+=1.178)f.box(rim,x,y,Z+.452,.828,.017,.015)
  }
  for(let j=1;j<=3;j++){
   let y=j===3?high:4.315+(j-1)*pitch
   f.box(0xc4c6bd,0,y-.131,5.637,W+.899,.427,3.641)
   f.box(enamel,0,y-.212,awning,W+.917,.747,.427)
   f.box(0xa8a998,0,y+.15,awning+.027,W+.984,.089,.513)
   if(j!==3){
    for(let k=-1;k<=1;k++){
     let x=k*spacing
     f.box(0x787d7b,x,y+1.142,7.222,spacing-.603,.073,.085)
     f.box(0x737775,x,y+.315,7.222,spacing-.613,.043,.084)
     detail(true)
     for(let i=-12;i<=12;i++)f.box(steel,x+i*.182,y+.715,7.222,.027,.927,.027)
     detail(false)
    }
   }
  }
  for(let j=-1;j<=1;j++)f.box(light,j*spacing,3.904,5.211,1.467,.078,.257)
  for(let j=0;j<3;j++)f.box(light,0,3.869,1.889-2.244*j,1.311,.101,.192)
  f.box(0xd0d0c8,0,3.901,-.455,5.413,.178,7.436)
  // A level landing below the three bays. A gentle, continuous ramp joins
  // the centre to the existing court path on the other side.
  slab(f,0,5.452,W+1.214,5.101,K)
  slab(f,0,-.665,5.466,7.18,K)
  stairs(f.sub(0,8.003),W+1.308)
  f.slope(0,-4.225,K+.006,0,-10.179,.074,5.365,paving,false)
  for(let s of both){
   const x=s*2.681
   f.beam(0x878781,[x,K+.062,-4.212],[x,.146,-10.224],.133,.141)
  }
  // A rectangular stone border stops short of the three treads.
  slab(f,0,12.397,W+2.064,6.476,.083)
  for(let v of [9.667,15.284])f.box(ash,0,.087,v,W+1.864,.014,.122)
  for(let s of both)f.box(ash,s*(W*.5+.867),.087,12.453,.12,.014,5.752)
 }
 function gallery(b,A,B,d,h,multi=false){
  const [x,z]=A,[X,Z]=B
  const w=hypot(X-x,Z-z)
  const f=new Frame({x:(x+X)/2,z:(z+Z)/2,w,d,a:atan2(z-Z,X-x)})
  const rise=3.992,M=multi?3:1
  // Each storey has its own deck. The top connecting floor drops
  // 350 mm to clear the lower opening at the north end of the wing.
  const at=j=>h+j*rise-(multi&&j===2?.35:0)
  for(let j=0;j<=M;j++){
   const y=at(j),adjust=at(j+1)-y-rise
   b.collision.push({poly:f.rect(0,0,w,d),ymin:y-.327,ymax:y+.142,link:true})
   f.ground(0,0,w+.012,d,y+.176,true)
   f.box(0xc4c2b5,0,y-.122,0,w,.41,d+.118)
   f.box(j===M?shale:paving,0,y+.13,0,w,.092,d)
   for(let k of both){
    f.box(enamel,0,y-.156,k*d*.5,w,.599,.318)
    f.box(putty,0,y+.131,k*d*.5,w,.098,.417)
   }
   if(j===M)break
   const n=5,span=w/n
   for(let k of both){
    let q=f.sub(0,k*(d/2-.096),w,0,k>0?0:PI)
    if(multi){
     q.box(limestone,0,y+.563,0,w,.856,.317)
     q.box(rim,0,y+3.481+adjust,0,w,.381,.27)
    }else{
     q.box(steel,0,y+1.214,.014,w,.078,.064)
     q.box(steel,0,y+.362,.014,w,.057,.057)
    }
    for(let i=0;i<n;i++){
     let u=(i+.5)*span-w*.5
     if(multi){
       q.box(glass,u,y+2.161+adjust*.5,.023,span-.156,2.398+adjust,.084)
       q.box(0x777b7b,u,y+2.153+adjust*.5,.115,.067,2.429+adjust,.103)
       q.box(0x868784,u,y+2.866+adjust,.115,span,.063,.104)
       if(i===2)kit.site?.('多层廊桥玻璃',q.p(u+.4,.023),y+2.15,.051)
     }else{
      detail(true)
      for(let l=-7;l<=7;l++)q.box(putty,u+l*span/16,y+.765,.014,.029,.879,.038)
      detail(false)
     }
     q.box(ivory,u-span/2,y+1.917+adjust*.5,.05,.283,3.598+adjust,.392)
    }
    q.box(ivory,w*.5,y+1.916+adjust*.5,.05,.285,3.58+adjust,.392)
   }
   for(let i=-1;i<=1;i++)f.box(light,i*w*.292,y-.376,0,1.414,.101,.117)
  }
 }
 function heritage(b){
  existing(b)
  const has=id=>map.buildings.some(o=>o.id===id)
  if(b.id==='NS-A4'){
   if(has('NS-A6'))gallery(b,[32.61,489.32],[48.01,489.32],4.65,4.349)
   if(has('NS-A5'))portal(b)
  }else if(has('NS-A6'))gallery(b,[90.412,534.924],[90.412,551.325],5.076,4.271,true)
 }
 return {newWing,heritage}
}
