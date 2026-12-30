// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c62105f6f1189fe9
// The west entrance of the A/B/C group. V13, 00:16 to 00:20.
// Local u runs south along the glass, v points west towards Jingyue Road.
// Main dimensions estimated from the two entrance plans and the tower grid.
import * as T from './three.module.js'
import {glazing,indoorFinish,tube,plantPot,entranceLeaves} from './rooms.js'
const {PI,abs,sin,cos,max}=Math
const sides=[-1,1],ink=0x2d363c,steel=0x7d898c,tray=0x484e4f,light=0xe2e3dc
const pearl=0xe6e3d8,mist=0xbabebd,alum=0xb8b8ae,white=0xf0f0e7,sill=0x788283
const F=.513,R=8.63,Q=PI/2
const lighting=`
  vec2 around=sxP.xz-vec2(151.,533.);
  float inner=1.-smoothstep(8.2,12.11,abs(around.y));
  float gallery=inner*(1.-smoothstep(10.31,18.683,abs(around.x)));
  float high=1.-smoothstep(5.875,9.31,sxP.y);
  float reception=exp(-dot((around-vec2(.33,5.98))*.218,(around-vec2(.33,5.98))*.218));
  vec2 strips=abs(vec2(cos(around.x*1.07),cos(around.y*1.242)));
  float lamp=max(strips.x,strips.y);
  float spots=.218+lamp*.055+reception*.226;
  outgoingLight+=vec3(1.,.911,.758)*high*(.126+1.3*sxNight)*gallery*spots*(diffuseColor.rgb+.052);
`
export function sixthBuilding({kit,map,detail,global,finish,block}){
 const glass=glazing(kit),edge=glazing(kit,true),lamp=tube(kit)
 const s=indoorFinish(kit,'综合楼门厅',lighting)
 const pale=finish('concrete','综合楼立面',4.163,`
  float v=abs(sxN.x)>.66?sxP.z:sxP.x;
  vec2 p=vec2(v,sxP.y);
  vec2 groove=abs(fract(p*vec2(.773,1.23))-.5);
  vec2 grid=1.-smoothstep(vec2(.001),vec2(.003)+fwidth(p),groove);
  float stain=1.-smoothstep(.27,1.2,sxP.y);
  float joint=max(grid.x,grid.y)*(1.-smoothstep(.023,.143,length(fwidth(p))));
  diffuseColor.rgb=mix(vec3(.719,.701,.66),diffuseColor.rgb,.177)*(.993-.134*joint-.159*stain);
 `,0xe0e1de)
 const yard=indoorFinish(kit,'综合楼广场',lighting,finish('stone','综合楼地砖',2.843,`
   vec2 p=sxP.xz-vec2(140.,533.);
   vec2 uv=p/vec2(.923,.692),grid=abs(fract(uv+.5)-.5);
   vec2 line=1.-smoothstep(vec2(.00157),vec2(.0046)+fwidth(uv)*.59,grid);
   vec2 st=abs(fract(p/vec2(5.538,4.152))-.5);
   float inset=smoothstep(.055,.091,min(st.x,st.y));
   float join=max(line.x,line.y)*(1.-smoothstep(.03,.32,length(fwidth(uv))));
   float tile=fract(sin(dot(floor(uv),vec2(88.12,7.83)))*721.5);
   vec3 stone=mix(vec3(.542,.527,.463),vec3(.351,.391,.343),inset);
   diffuseColor.rgb=(stone+diffuseColor.rgb*.219)*(.839+.086*tile-.252*join);
 `,0xdadad1))
 const tile=indoorFinish(kit,'综合楼磨石',lighting,finish('stone','磨石拼缝',1.929,`
   vec2 p=abs(sxN.y)>.69?sxP.xz:vec2(abs(sxN.x)>.69?sxP.z:sxP.x,sxP.y);
   vec2 st=p/vec2(.826,.826);
   vec2 joint=1.-smoothstep(vec2(.0019),vec2(.005)+fwidth(st),abs(fract(st+.5)-.5));
   float j=max(joint.x,joint.y)*(1.-smoothstep(.015,.21,length(fwidth(st))));
   diffuseColor.rgb=(vec3(.378,.362,.317)+diffuseColor.rgb*.181)*(.962-j*.201);
 `,0xf1e8da))
 const whiteTile=finish('concrete','综合楼小面砖',2.817,`
   vec2 uv=sxP.zy*vec2(6.993,13.245);
   vec2 d=abs(fract(uv+.5)-.5);
   vec2 g=1.-smoothstep(vec2(.008,.018),vec2(.027,.05)+fwidth(uv)*.519,d);
   float seam=max(g.x,g.y)*(1.-smoothstep(.164,.944,length(fwidth(uv))));
   diffuseColor.rgb=mix(vec3(.593,.602,.599),diffuseColor.rgb,.185)*(.969-seam*.331);
 `,0xdbdeda)
 const plate=new T.CylinderGeometry(1,1,1,36).rotateX(PI/2)
 function node(p,g,m,u,y,v,w,h,d,a=0){
   const [x,z]=p.p(u,v)
   kit.batch?.(g,s,x,y,z,w,h,d,p.a+a,m)
 }
 function notice(p,w,h,name,base=1.744){
   const z=.129
   p.box(0x504c43,0,base,.034,w,h,.163)
   p.box(0x43423e,0,base,.114,w-.095,h-.094,.038)
   p.sign(name,0,base+.36*h,z+.014,w-.226,h*.147,'#efe6cf',null)
   for(let i=-1;i<=1;i++){
     const u=i*w*.303
     p.box(0x8c8679,u,base-.081*h,z+.019,.285*w,h*.641,.042)
     p.box(i?0xebe7d9:0xcbd6d4,u,base-.081*h,z+.044,.26*w,h*.593,.042)
     p.box(i?0x375e77:0x3f7676,u,base+.087*h,z+.074,.25*w,h*.169,.014)
     p.box(i===1?0xbf6658:0x4c7081,u,base-.287*h,z+.075,.25*w,h*.106,.021)
     detail(true)
     for(let j=0;j<6;j++)p.box(0x868f8d,u-(j%3===2?w*.023:0),base-(.041+j*.032)*h,z+.081,(j%3===2?.151:.208)*w,.009,.021)
     detail(false)
   }
 }
 function six(p){
   // A circular face plate above the display, attached to the tiled return.
   const t=p.sub(0,.112),Y=9.711
   node(t,plate,alum,0,Y,0,.897,.896,.133)
   node(t,plate,0x17657b,0,Y,.045,.856,.853,.134)
   t.sign('6',0,Y-.047,.125,.921,1.318,'#ffffff',null)
   t.sign('绍 兴 大 学',0,Y+.475,.128,.792,.171,'#f6f4ee',null)
 }
 function information(p){
   const Y=2.191
   p.box(0x372e28,0,Y,.122,6.018,2.453,.151)
   for(let j=-42;j<=42;j++){
     p.box(j%3?0x644e43:0x58483d,j*.069,Y,.229,.039,2.373,.066)
   }
   p.sign('绍兴大学  ·  综合楼',.127,Y+.792,.277,4.673,.335,'#f8ecd8',null)
   let shape=new T.CylinderGeometry(1,1,1,6).rotateX(Q).rotateZ(Q)
   for(let [x,y,d]of [[-2.051,-.164,.551],[-1.312,.284,.333],[-1.301,-.553,.317],[-.919,-.132,.172]]){
     node(p,shape,0xc3bfa7,x,Y+y,.302,d,d,.082)
     node(p,shape,0xd7e6d3,x,Y+y,.355,d*.91,d*.91,.095)
   }
   for(let k of [-1,1]){
     const x=1.04+.831*k
     p.box(k>0?0x9c4f27:0x2865a3,x,Y-.151,.321,1.542,1.047,.104)
     p.box(0xf4f1dc,x,Y-.173,.376,1.392,.911,.044)
     p.box(0x296395,x,Y+.123,.414,1.356,.218,.038)
     for(let r=-2;r<=2;r++)p.box(0x909a96,x,Y-.271+r*.072,.421,r===2?1.218:1.172,.021,.034)
   }
 }
 function glassFlank(t,H,w,n){
   t.box(0x40525d,0,H*.5,.183,w,H,.347)
   const grid=w/4,h=(H-.693)/n
   kit.roomFace?.(t.a)
   for(let i=0;i<4;i++){
     const x=grid*(i-1.5)
     for(let k=0;k<n;k++){
       const y=2.113+h*k
       t.box((k*13+i*3)%27?'darkglass':'glass',x,y,.359,grid-.033,h-.047,.087)
       t.box(ink,x,y-.368,.438,grid,.057,.091)
       t.box(0x273538,x,y+1.262,.437,grid,.056,.094)
       if((i+k*3)%5===3){
         t.box(0x59717c,x,y-.81,.541,grid-.142,.741,.087)
         t.box(ink,x,y-1.222,.587,grid-.141,.068,.098)
       }
     }
     t.box(0x27363e,x-grid*.5,H*.5,.435,.049,H,.086)
   }
   kit.roomFace?.(null)
   t.box(0x444d4e,0,H-.114,.379,w+.064,.261,.279)
 }
 function gable(b,e,H,n,marked){
   // The short face beside the sports hall is a largely blank wall between
   // two glazed returns, with a separate stair door near the south end.
   const ends=kit.floorPlans?.buildings.find(q=>q.id===b.id)?.entrances
   const door=ends?.find(a=>a.returnSteps&&a.v[0]*e.s<-.98)
   const head=door&&door.y+door.h
   // Keep the tiled returns and canopy. Cut all backing layers at the
   // surveyed pane and let the room system own both moving glass leaves.
   const skin=(u,v,w,d)=>{
     if(!door){e.box(whiteTile,u,H*.5,v,w,H,d);return}
     for(const [lo,hi] of [[u-w*.5,3.412-door.w*.5],[3.412+door.w*.5,u+w*.5]]){
       e.box(whiteTile,(lo+hi)/2,head/2,v,hi-lo,head,d)
     }
     e.box(whiteTile,u,(head+H)/2,v,w,H-head,d)
   }
   skin(0,.116,e.w,.241)
   const p=e
   for(let j of sides)glassFlank(p.sub(j*8.912,0,0,0),H,6.713,n)
   skin(.118,.219,11.166,.374)
   for(let j=1;j<10;j++){
     const y=j*4.362
     p.box(0x858881,.235,y,.411,2.118,.033,.019)
     p.box(mist,.235,y-.051,.417,2.118,.041,.041)
   }
   if(marked){
     for(let k=1;k<n;k++){
       const y=k*(H-.5)/n+1.984
       p.box(ink,3.41,y,.431,2.053,3.418,.222)
       p.box('darkglass',3.41,y,.551,1.889,3.251,.062)
       p.box(steel,3.41,y+.165,.597,2.101,.086,.117)
       p.box(sill,3.41,y-.557,.634,1.979,.983,.061)
       p.box(0x4f5553,3.41,y-1.043,.721,2.048,.064,.262)
     }
   }
   const t=p.sub(3.412,.357,0,0)
   if(door){
     const span=(3.228-door.w)/2,high=4.071-head
     for(const side of sides){
       const u=side*(door.w+span)/2
       t.box(ink,u,2.242,.122,span,3.719,.378)
       t.box(0x425158,u,1.917,.346,span-.065,2.783,.106)
       t.box(alum,u,.649,.406,span-.074,.186,.053)
       t.box(steel,u,1.746,.411,span-.061,.041,.042)
       block(b,t,u,.172,span,.601,0,3.895)
     }
     t.box(ink,0,head+high*.5,.122,door.w,high,.378)
     t.box('foyer',0,3.74,.346,3.083,.555,.101)
     t.box(0x435352,0,head+.081,.437,3.12,.155,.115)
     t.box(steel,0,3.745,.439,.066,.568,.074)
     t.box(ink,0,head+.073,.526,.279,.086,.084)
     t.box(0x447588,0,head+.071,.575,.152,.044,.019)
     // The interior sector owns the inward-facing sign and both hangers.
     // Keeping them on the outer shell would clip them at the new soffit.
   }else{
     t.box(ink,0,2.242,.122,3.228,3.719,.378)
     t.box('foyer',0,2.252,.346,3.083,3.527,.101)
     t.box(0x435352,0,3.451,.411,3.074,.112,.061)
     t.box(steel,0,1.656,.439,.066,2.794,.074)
   }
   t.box(whiteTile,0,4.291,.924,4.259,.547,2.657)
   t.box(0x969893,0,4.601,.917,4.337,.093,2.757)
   for(let i of sides){
     t.box(sill,i*(door?1.005:.973),1.937,.423,.058,3.281,.077)
     if(!door)t.box(alum,i*.138,1.656,.49,.041,.893,.119)
     t.box(lamp,i*.929,4.011,1.413,.222,.038,.214)
   }
   // Wrap every tread around both returns. Approaching the side of the
   // small stair must have the same height increments as approaching head-on.
   for(let j=0;j<4;j++){
     const h=.527-.13*j,d=1.725+.363*j,w=4.19+.725*j
     t.box(tile,0,h*.5,d*.5,w,h,d)
     t.ground(0,d*.5,w+.012,d+.016,h+.008)
     t.box(0x5e6769,0,h+.003,d-.047,w-.127,.011,.023)
     for(let k of sides)t.box(sill,k*(w*.5-.045),h+.002,d*.5,.018,.009,d-.096)
   }
   if(marked){
     six(p.sub(.561,.397,0,0))
     information(p.sub(-2.153,.449,0,0))
   }
   if(!door)block(b,t,0,.24,3.339,.44,0,3.895)
 }
 function doors(b,p,w,h,offset){
   const N=Math.max(8,Math.round(w/2.472)*2),pitch=w/N
   const half=pitch*2
   for(let i=0;i<=N;i++){
     const u=i*pitch-w*.5
     const low=abs(u)<half-.1?F+2.834:F
     if(i!==0&&i!==N)p.box(steel,u,(low+h)*.5,offset,.068,h-low,.139)
     if(i===N)continue
     const x=u+pitch*.5,open=abs(x)<half
     const a=open?F+2.802:F+.132
     p.box(glass,x,(a+h)*.5,offset,pitch-.023,h-a-.046,.042)
     for(const y of [F+2.86,F+4.495,6.471]){
       if(y>h-.08)continue
       p.box(alum,x,y,offset,pitch+.033,.075,.168)
     }
     if(!open){
       p.box(sill,x,F+.031,offset,pitch,.148,.165)
       p.box(0x859892,x,F+1.064,offset,pitch,.078,.056)
       p.box(0xc0cabe,x,F+1.138,offset,pitch,.019,.054)
     }
   }
   for(let k of sides){
     const x=1.514*pitch*k
     p.box(glass,x,F+1.396,offset,pitch-.029,2.659,.044)
     p.box(sill,pitch*k,F+1.391,offset,.069,2.81,.19)
     p.box(0x5184a5,x,F+1.032,offset,pitch,.103,.056)
     block(b,p,k*(w/2+pitch)*.5,offset,w/2-pitch,.179,0,h)
   }
   // The sliding leaves use a shared instanced rig with proximity sensing.
   entranceLeaves(kit,p.sub(0,offset-.062),pitch*4,F,2.84)
   p.box(0x717b78,0,F+2.944,offset+.071,pitch*4+.21,.206,.192)
   p.box(ink,0,F+2.897,offset+.186,.206,.091,.066)
   p.box(0x42615e,0,F+3.198,offset-.104,.657,.209,.111)
   p.sign('安全出口',0,F+3.204,offset-.174,.621,.174,'#e8ffdc',null,PI)
 }
 function staircase(p,width,v,y=F){
   for(let i=0;i<3;i++){
     const h=y-.143*(i+1),u=v+.206+i*.41
     p.box(tile,0,h*.5,u,width+.098*i,h,.418)
     p.box(sill,0,h+.003,u+.139,width-.145,.012,.03)
     p.ground(0,u,width+.089*i,.418,h+.011)
   }
 }
 // A palm is a living obstacle, independent of the removable ceramic
 // surround. Keep the roots at the sill even when the pot is chipped.
 const rings=new Map()
 function foyerPalm(f,u,v,h,tone,angle){
   plantPot(kit,f,u,F,v,h,tone,true,angle)
   const [x,z]=f.p(u,v)
   kit.obstacles.push({x,z,r:.283,kind:'tree',ymin:F,ymax:F+h*.82,crown:h,species:'palm'})
   // Tag the separate courses as one small prop, away from the wall
   // batches. A hit on its lip cannot open a door behind the palm.
   function ring(tint,y,t,b,h){
     if(!kit.batch)return
     if(!rings.has(tint))rings.set(tint,new T.CylinderGeometry(t,b,h,18))
     kit.batch(rings.get(tint),tint,x,F+y,z,1,1,1,0,null,'vessel')
   }
   ring(0x595d58,.032,.254,.258,.056)
   ring(0xc6bca8,.189,.331,.248,.266)
   ring(0x9c8a70,.32,.342,.337,.039)
   ring(0xe4ded0,.351,.342,.343,.025)
   ring(0x554637,.364,.308,.307,.005)
 }
 function glassPorch(b,f){
   const z=3.978,w=29.97,g=7.387
   // The main doors sit well behind the circular columns and the canopy.
   doors(b,f,w,g,z)
   f.box(tile,0,F*.5,z-1.243,w+.418,F,6.46)
   f.ground(0,z-1.243,w+.422,6.462,F+.008)
   staircase(f,w+.221,z+1.987)
   f.box(pale,0,7.477,z-2.166,w+.418,2.534,4.541)
   f.box(alum,0,8.801,z-2.16,w+.533,.14,4.675)
   f.box(0x617071,0,6.278,z+.106,w+.487,.114,.164)
   for(let i=-8;i<=8;i++){
     const x=i*1.742
     f.box(0xd5d5ca,x,7.533,z+.131,1.731,2.341,.037)
     f.box(0xb9bcb6,x,7.537,z+.15,1.718,.019,.008)
   }
   for(const k of sides){
     const r=f.sub(k*(w*.5),z*.474,4.019,0,k*Q)
     r.box(glass,0,3.467,0,4.314,5.839,.037)
     for(const h of [F+.039,3.442,4.928,6.299])r.box(steel,0,h,0,4.374,.078,.149)
     for(let j of [-2,-1,0,1,2])r.box(steel,j*1.05,3.341,0,.062,5.951,.129)
     block(b,r,0,0,4.218,.121,F,8.713)
   }
   for(let i=0;i<=5;i++){
     const u=(i-2.5)*5.927
     f.cyl(0xd5d7ce,u,3.313,4.792,.403,.403,5.723,20)
     f.cyl(0x8c928c,u,.642,4.792,.427,.422,.277,20)
     f.cyl(alum,u,5.286,4.792,.418,.429,.092,20)
     f.obstacle(u,4.792,.427,6.871)
     detail(true)
     for(let k=0;k<5;k++)f.cyl(0xa3aaaa,u,1.331+k*.864,4.792,.407,.407,.021,20)
     for(let s of sides){
       const x=u+.104*s
       f.beam(steel,[x,7.422,z+.215],[x,5.429,z+4.153],.05,.053)
       f.box(steel,x,7.426,z+.216,.078,.241,.133)
       f.box(0xd2d4c8,x,5.463,z+4.125,.159,.069,.136)
     }
     detail(false)
   }
   const depth=4.281
   for(let i=0;i<20;i++){
     const a=(i-9.5)*1.537
     f.box(edge,a,5.396,z+2.13,1.519,.055,depth)
     f.box(0x939d9c,a-.766,5.282,z+2.136,.104,.19,depth+.061)
     f.box(0xbfbdb0,a-.764,5.197,z+2.14,.144,.048,depth+.118)
     if(i%2===0)f.box(lamp,a-.421,5.292,z+1.837,.417,.081,.17)
   }
   for(let u of [-9.183,.077,9.481]){
     f.box(steel,u,4.377,z+1.804,.041,1.724,.064)
     f.box(0xdad6ca,u-.131,3.526,z+1.804,.281,.062,.058)
     f.box(tray,u-.276,3.544,z+1.794,.081,.098,.101)
   }
   f.box(0x949f98,0,5.309,z+depth+.018,31.134,.251,.191)
   f.box(0xceb67c,0,5.405,z+depth+.105,31.204,.079,.063)
   f.box(steel,0,5.192,z+1.947,30.747,.16,.182)
   f.box(0x6b7972,0,5.154,z+.891,30.571,.21,.197)
   for(const k of sides){
     const p=f.sub(11.206*k,z+1.928)
     p.box(steel,0,F+1.026,0,6.978,.056,.048)
     p.box(ink,0,F+.196,0,6.989,.053,.043)
     for(let i=-3;i<=3;i++){
       p.box(alum,1.142*i,F+.51,0,.044,1.047,.047)
       p.box(steel,1.142*i,F+.024,0,.186,.071,.132)
     }
     p.box(edge,0,F+.589,0,6.901,.779,.029)
     block(b,p,0,0,6.937,.071,0,F+1.059)
   }
   for(let u of [-6.783,6.783])foyerPalm(f,u,4.855,1.882,0x3a6236,u)
   // Return to a full-height wall at the two sides of the foyer.
   for(const k of sides){
     f.box(pale,12.196*k,3.499,.067,5.672,6.941,.077)
     f.box(pale,12.217*k,6.695,1.241,5.653,.268,2.468)
     for(let j of [-1,1])f.cyl(lamp,12.212*k+j*1.321,6.534,1.437,.113,.113,.052,12)
     // Stand the campus bulletin clear of the tower's lower glazing.
     const board=f.sub(12.057*k,k===1?.921:.137)
     if(k===1)for(const i of [-1,1]){
       board.box(ink,i*1.818,F+.643,-.088,.103,1.351,.124)
       board.box(steel,i*1.818,F+.032,-.088,.233,.087,.332)
     }
     notice(board,4.219,2.144,k===1?'校 园 生 活':'学 习 园 地',F+1.81)
   }
 }
 function writingDesk(f,b){
   // Low return, cast-metal toe rail, twin monitors and a staff chair.
   const p=f.sub(5.533,-5.614,0,0,-Q)
   p.box(0xb79875,0,F+.606,-.024,4.692,1.153,1.042)
   p.box(0xe1dcca,0,F+1.179,0,4.782,.079,1.127)
   p.box(0x78634d,0,F+.09,.49,4.482,.196,.121)
   p.box(0xa68464,1.857,F+.544,-1.531,.935,1.04,2.186)
   p.box(0xd7cbb2,1.844,F+1.089,-1.518,.986,.077,2.164)
   block(b,p,0,-.029,4.751,1.074,0,1.726)
   block(b,p,1.855,-1.531,.935,2.194,0,1.701)
   for(let i=-17;i<=17;i++)p.box(0x8c7056,i*.13,F+.602,.525,.031,.792,.063)
   p.box(0xcfbb9e,0,F+.698,.581,1.566,.472,.059)
   p.sign('值 班 台',0,F+.696,.622,1.157,.343,'#4d4a3e',null)
   for(let k of sides){
     const r=p.sub(k*1.186,-.085,0,0,k*-.213)
     r.box(ink,0,F+1.242,0,.253,.048,.203)
     r.box(sill,0,F+1.378,0,.081,.273,.075)
     r.box(0x343839,0,F+1.589,.035,.616,.391,.095)
     r.box(0x61727b,0,F+1.589,-.016,.585,.357,.017)
     r.box(0x273135,0,F+1.224,-.326,.373,.032,.129)
   }
   p.box(0x4e5553,-.286,F+.427,-1.276,.491,.137,.493)
   p.box(0x475451,-.286,F+.781,-1.53,.486,.583,.118)
   p.cyl(sill,-.286,F+.243,-1.276,.052,.052,.448)
   p.box(ink,-.286,F+.087,-1.276,.563,.104,.088)
   p.obstacle(-.286,-1.281,.379,F+1.201)
   plantPot(kit,p,-1.936,F+1.236,.089,.513,0x637846,false,.612)
 }
 function interior(f,b){
   // Transverse passage from the entrance to the courtyard. The opaque
   // stair cores are separated from the glazed two-storey public space.
   f.box(tile,0,F*.5,-10.836,19.044,F,21.902)
   f.ground(0,-10.842,19.015,21.887,F+.008)
   f.box(0x697477,0,F+.014,-8.817,5.549,.024,24.959)
   for(let k of sides)f.box(0xd2cdc2,k*2.614,F+.028,-8.804,.104,.013,24.945)
   f.box(pearl,0,R-.488,-10.831,19.249,.974,22.042)
   f.box(0x596061,0,R+.078,-10.897,18.557,.158,21.464)
   for(let k of sides){
     f.box(white,k*9.481,R+.239,-10.847,.226,.492,21.719)
     f.box(light,0,R+.22,-10.891+10.819*k,19.041,.517,.197)
     const t=f.sub(k*9.266,-10.963,21.871,0,-k*Q)
     t.box(light,0,4.009,0,21.915,7.913,.441)
     t.box(0x847261,0,1.463,.265,21.884,1.837,.198)
     t.box(0xbbab91,0,2.386,.273,21.853,.126,.287)
     t.box(tray,0,.674,.295,21.803,.298,.22)
     block(b,t,0,.184,21.858,.493,0,R)
     for(let i=-2;i<=2;i++){
       const x=i*4.411
       t.box(ink,x,5.577,.214,3.96,2.393,.135)
       kit.roomFace?.(t.a)
       t.box(k===1?'glass':'darkglass',x,5.609,.308,3.812,2.264,.068)
       kit.roomFace?.(null)
       t.box(tray,x,5.651,.394,3.976,.069,.108)
       for(let j of [-1,0,1])t.box(sill,x+j*.952,5.638,.383,.049,2.416,.098)
       t.box(pearl,x,4.263,.417,4.411,.196,.541)
       if(i===0||i===-2){
         // Timber stiles, glazed moving leaves and handles now share
         // one doorway with the opposite wing, at the original openings.
         for(const r of sides)t.box(0x524640,x+r*1.147,1.983,.397,.071,2.998,.234)
         t.box(0x524640,x,3.517,.392,2.366,.136,.22)
         t.box(0xc2c6be,x,3.794,.587,1.224,.389,.147)
         t.sign(k>0?'B 幢':'A 幢',x,3.794,.672,1.08,.331,'#255267',null)
       }else notice(t.sub(x,.376),3.73,1.794,'综 合 楼',2.021)
     }
   }
   for(let k of sides){
     for(let i=0;i<3;i++){
       const z=1.618-8.546*i
       f.cyl(0xe0e2dc,k*5.412,4.167,z,.409,.409,7.421,20)
       f.cyl(0x888f88,k*5.412,.813,z,.428,.431,.549,20)
       f.obstacle(k*5.412,z,.42,7.774)
     }
   }
   for(let j=0;j<=5;j++){
     const v=2.619-4.568*j
     f.box(0xafb2ac,0,7.523,v,18.644,.457,.338)
     for(let i=-2;i<=2;i++){
       const u=3.672*i
       f.box(steel,u,7.263,v,1.463,.126,.474)
       f.box(lamp,u,7.182,v,1.37,.053,.401)
       if(i%2===0){
         const [x,z]=f.p(u,v)
         kit.lamps?.push(x,7.132,z)
       }
     }
   }
   writingDesk(f,b)
   for(const [u,v]of [[-6.851,-2.151],[6.957,-12.43],[-6.715,-17.92],[7.522,-18.733]]){
     foyerPalm(f,u,v,1.762,0x4d6f41,u*.423)
   }
   for(let i of [-1,1]){
     const p=f.sub(-6.227,-8.864+i*3.841,0,0,Q)
     // One row of perforated public seats per column bay.
     p.box(steel,0,F+.332,0,3.747,.143,.119)
     for(let s of sides)p.box(alum,s*1.426,F+.199,0,.11,.399,.438)
     for(let j=-3;j<=3;j++){
       p.box(0x879ca0,.523*j,F+.433,0,.489,.078,.469)
       p.box(0x98aaa7,.523*j,F+.692,-.229,.488,.479,.071)
       detail(true)
       for(let k=-1;k<=1;k++)p.box(steel,.523*j,F+.687+k*.112,-.189,.419,.014,.018)
       detail(false)
     }
     block(b,p,0,0,3.662,.544,F,F+1.123)
   }
 }
 function hall(b){
   const outline=b.annex.outline
   const z=(outline[0][1]+outline[2][1])/2
   const x=Math.min(...outline.map(t=>t[0]))
   const f=global.sub(x,z,19,21.75,-Q)
   kit.paint?.(s)
   const front=f.sub(0,9.795)
   front.box(yard,-1.077,.024,0,46.379,.091,19.592)
   front.ground(-1.077,0,46.38,19.59,.073)
   // Raised ochre lines along the frontage stop at the side street.
   for(let j of [-.115,-.07,.07,.115])front.box(0xd6b359,1.434,.087,8.856+j,43.473,.016,.022)
   front.box(0xd6ae51,1.431,.078,8.856,43.459,.014,.324)
   f.box(yard,25.622,.035,9.493,17.783,.081,19.273)
   f.ground(25.622,9.493,17.777,19.29,.079)
   f.box(sill,12.882,.084,19.532,40.517,.022,.114)
   for(let u of [-4.072,32.663]){
     f.box(steel,u,.079,17.672,.594,.019,.33)
     detail(true)
     for(let k=-4;k<=4;k++)f.box(ink,u+.06*k,.091,17.672,.037,.011,.272)
     detail(false)
   }
   // The courtyard threshold and the outside stair face each other.
   const east=f.sub(0,-21.75,19,0,PI)
   east.box(yard,0,.021,17.48,18.986,.103,35.068)
   east.ground(0,17.478,18.976,35.06,.076)
   east.box(tile,0,F*.5,.861,13.26,F,1.757)
   east.ground(0,.858,13.21,1.767,F+.007)
   staircase(east,13.22,1.731)
   east.box(pale,0,7.816,-.137,19.266,1.656,.627)
   east.box(mist,0,4.318,1.168,14.181,.271,3.131)
   east.box(steel,0,4.098,1.328,13.85,.073,2.587)
   for(let i of sides){
     east.box(pale,i*8.234,3.729,-.149,2.57,7.282,.667)
     block(b,east,i*8.234,-.151,2.59,.686,0,7.34)
     east.box(lamp,i*3.88,4.032,1.537,1.871,.061,.299)
   }
   doors(b,east,14.17,7.081,.037)
   glassPorch(b,f)
   interior(f,b)
   kit.paint?.()
 }
 function links(b){
   // Enclosed transverse links at the two ends of the C-wing. Leave a
   // genuine opening at ground level between adjacent teaching blocks.
   const court=global.sub(201.76,533)
   // Join the rear exit to the south approach without cutting diagonally
   // through B's corner. The changes in direction match the two links.
   const rear=map.plazas.find(p=>p.id==='NS-SIX-COURT').poly
   global.surface(yard,rear,.071)
   kit.grounds.push({poly:rear,height:.076})
   for(let j=0;j<7;j++){
     const t=court.sub(22.82,16.68+4.866*j)
     t.box(sill,0,.076,0,9.567,.009,.055)
     if(j%3===0){
       t.box(steel,2.98,.083,0,.427,.019,.616)
       detail(true)
       for(let k=-4;k<=4;k++)t.box(ink,2.98,.096,k*.06,.356,.012,.028)
       detail(false)
     }
   }
   for(const [a,c]of [[[211.44,520.477],[225.08,531.442]],[[216.574,555.38],[242.033,553.091]]]){
     const w=Math.hypot(c[0]-a[0],c[1]-a[1])
     const p=global.sub((a[0]+c[0])*.5,(a[1]+c[1])*.5,w,4.12,Math.atan2(a[1]-c[1],c[0]-a[0]))
     // Keep the surveyed spandrels. Support the corridor at the
     // connected storeys instead of filling it between the windows.
     const floor=w<20?3.976:4.242
     p.box(0xb7b5ac,0,floor-.117,0,w,.234,4.106)
     p.box(pearl,0,8.321,0,w,.413,4.426)
     p.box(0x5f6666,0,8.583,0,w,.191,4.473)
     block(b,p,0,0,w,4.106,floor-.233,floor-.019)
     block(b,p,0,0,w,4.426,8.114,8.677)
     if(w>=20){
       const [l]=p.local(219,555.162),[r]=p.local(232.49,554.13)
       p.ground((l+r)*.5,0,r-l+.11,4.027,floor,true)
     }else p.ground(0,0,w+.002,4.027,floor,true)
     for(let i=-1;i<=1;i++)p.box(lamp,w*.242*i,8.047,0,1.762,.137,.243)
     for(let k of sides){
       const n=Math.ceil(w/3.67),pitch=w/n,t=p.sub(0,2.037*k,w,0,k>0?0:PI)
       t.box(light,0,(floor+4.906)*.5,-.024,w,4.906-floor,.332)
       t.box(0x647474,0,7.99,-.015,w,.301,.237)
       t.box(steel,0,5.293,-.136,w,.058,.079)
       kit.roomFace?.(t.a)
       for(let i=0;i<n;i++){
         const u=(i-(n-1)*.5)*pitch
         t.box(glass,u,6.539,0,pitch-.084,2.698,.103)
         t.box(ink,u-pitch*.5,6.476,.127,.089,3.237,.179)
         t.box(steel,u,7.307,.132,pitch,.081,.188)
         t.box(steel,u,6.467,.136,.059,2.913,.14)
         t.box(mist,u,4.976,.121,pitch,.343,.186)
       }
       kit.roomFace?.(null)
       if(w<20)continue
       t.box(light,0,2.014,-.562,.554,4.024,.557)
       block(b,t,0,-.567,.568,.561,0,4.011)
       kit.site?.('综合楼空中连廊',t.p(pitch*.24,0),6.935,.079)
     }
   }
 }
 return {gable,hall,links}
}

// The west landing faces the side of the stairwell, while the east
// entrance opens into a short passage alongside room 115. Keep wayfinding
// on solid wall faces, so a reader remains clear of the glass door leaves.
export function gableSigns(s,w){
 if(s.b.id!=='NS-HIGH'||s.l.n!==1)return
 const east=s.l.rooms.find(r=>r.number==='115'),stair=s.l.stairs[0]
 for(const e of s.b.entrances){
  if(!e.returnSteps)continue
  const eastSide=e.v[0]<0,normal=eastSide?[1,0]:[0,-1],u=[normal[1],-normal[0]]
  // The original two exit signs face the arriving pedestrian inside.
  // Retain their measured centres, dimensions, colours and orientation.
  const head=e.y+e.h,exit=s.b.id+(eastSide?'-east-exit':'-west-exit')
  const at=(a,y,d)=>[e.c[0]+e.v[0]*d,y,e.c[1]+e.u[1]*a]
  const upper=s.l.top,lower=head-.047
  for(const side of [-1,1])w.box('sign',at(side*.276,(upper+lower)*.5,.837),
   [.019,upper-lower,.04],e.u,0x273031,'metal',exit)
  w.box('sign',at(0,head-.15,.837),[.772,.21,.05],e.u,0x2d655c,'metal',exit)
  w.sign(at(0,head-.145,.868),e.v,.702,.167,'安全出口',0x2d655c,0xd8ffda,exit)
  const x=eastSide?east.c[0]+east.w/2+.14:stair.c[0]-1.89
  const z=eastSide?e.c[1]:stair.c[1]-stair.width/2-stair.lane-.063-.128
  const group=s.b.id+(eastSide?'-east-board':'-west-board')
  const pos=(a,h,d)=>[x+u[0]*a+normal[0]*d,s.l.y+h,z+u[1]*a+normal[1]*d]
  const tide=0x24545a,trim=0xad9766,ivory=0xfff9e3
  const box=(a,h,d,W,H,D,color)=>w.box('sign',pos(a,h,d),[W,H,D],u,color,'metal',group)
  box(0,1.566,.018,1.474,.609,.036,0x706d64)
  box(0,1.566,.042,1.456,.592,.018,tide)
  box(0,1.838,.055,1.457,.045,.008,trim)
  box(.327,1.54,.056,.009,.388,.009,trim)
  w.sign(pos(-.198,1.671,.054),normal,.946,.128,eastSide?'6 号楼 · 东门':'6 号楼 · 西门',tide,ivory,group)
  w.sign(pos(.528,1.537,.054),normal,.342,.247,'1F',tide,ivory,group)
  w.sign(pos(-.049,1.42,.054),normal,.632,.122,eastSide?'101–115':'楼梯',tide,ivory,group)
  const tail=pos(-.433,1.42,.062),tip=pos(-.607,1.42,.062)
  w.bar('sign',tail,tip,.013,ivory,'metal',group)
  for(const k of [-1,1])w.bar('sign',tip,pos(-.539,1.42+k*.067,.062),.013,ivory,'metal',group)
 }
}
