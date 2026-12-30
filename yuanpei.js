// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 42f72cead2f5efa1
// 元培南路。V13 约 84–103 秒，球场与阳明湖分列道路东西两侧。
// 所有纵向距离均从地图道路的折点起算，停车线、苗圃与路面共用路轴。
// 树株数量、围网开口、路灯和减速带里程按可见路段推定。
import * as T from './three.module.js'
import {Frame} from './outdoor.js'
import {roundTrees} from './camphor.js'

const {PI,sin,cos,atan2,abs,hypot,min,max,ceil}=Math
const H=PI/2,D=[-1,1],white=0xe7e6d8,ochre=0xe8b943,alloy=0x394447,stone=0x9c9d94
export function yuanpei(kit,map,env,garden,props){
 const path=map.roads.find(r=>r.id==='NS-AXIS')
 if(!path)return
 const root=new Frame(kit,0,0,0,env)
 const {detail}=kit,{cars,finish}=props,{base,body,accent,leaves}=garden
 let seed=341183
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const tree=roundTrees(kit,env,true)
 const record=kit.yuanpei={grove:[],mesh:[],gates:[],walk:[],parked:[],icons:[],lights:[],rows:0}
 const roadX=z=>{
  const p=path.points
  let i=1
  while(i<p.length-1&&z>p[i][1])i++
  const [x,a]=p[i-1],[u,b]=p[i]
  return x+(u-x)*max(0,min(1,(z-a)/(b-a)))
 }
 const at=(z,side=0)=>roadX(z)+side
 function segment(a,b,d=0){
  const x=at(a,d),z=at(b,d)
  return [root.sub(x,a,-atan2(b-a,z-x)),hypot(b-a,z-x)]
 }
 function hedge(p,u,v,h=.662,r=1.17){
  const t=rand(),s=(rand()-.5)*.228
  const leaf=t<.211?0x4e6629:t<.61?0x516334:t<.932?0x486132:0x60723c
  const w=r*(.742+rand()*.071),d=r*.474
  p.geo(base,body,u,h*.515,v,w,h,d,s,leaf)
  detail(true)
  p.geo(accent,leaves,u,h*.51,v,w,h,d,s,t<.63?0x638540:0x597b38)
  detail(false)
 }
 // Double kerb on the long green strip. Interrupt both the hedge and the
 // tactile walk at crossings. The poles sit behind the planting line.
 function planting(a,b,d,r=.987,h=.714,edging=true){
  const [p,L]=segment(a,b,d),n=ceil(L/(r*.796))
  if(edging){
   p.tile('earth',L*.5,.056,0,L,r*.912)
   for(const s of D)p.box(stone,L*.5,.088,s*r*.475,L+.02,.163,.102)
   for(const k of [0,L])p.box(stone,k,.088,0,.112,.163,r)
  }
  for(let k=0;k<n;k++){
   const u=(k+.5)*L/n
   hedge(p,u,.081*(rand()-.5),h*(.96+.114*rand()),r)
   if(k%3===0)p.ao(u,0,3.91,1.874,.063)
  }
 }
 function canopy(u,v,h,k,spread,dir){
  if(env.inBlock(u,v,2.61)||kit.heightAt?.(u,v)>.075)return
  if(kit.obstacles.some(o=>o.ymax!==0&&hypot(u-o.x,v-o.z)<.58+o.r))return
  // South China evergreens. Slightly different sun and water-side crowns.
  const shade=rand()>.5?0xdae8c6:rand()<.5?0xf3e9c5:0xd3e6cd
  if(env.inRoad(u,v,.371))return
  tree(u,v,h,spread,k,dir,shade,.026)
  record.grove.push([u,v,h,k])
 }
 function row(a,b,d,count){
  for(let i=0;i<count;i++){
   const z=a+(b-a)*(i+.5+.158*(rand()-.5))/count
   const x=at(z,d+.231*(rand()-.5))
   const h=11.738+3.722*rand(),turn=rand()*2*PI
   canopy(x,z,h,(i+(d>0?1:0))%2,.919+.317*rand(),turn)
  }
 }
 function light(z,dir){
  const x=at(z,dir===1?4.571:-6.938)
  if(kit.obstacles.some(o=>hypot(x-o.x,z-o.z)<o.r+.28))return
  const p=root.sub(x,z,dir<0?H:-H)
  p.cyl(alloy,0,3.379,0,.054,.094,6.685)
  p.cyl(0x42494b,0,.343,0,.114,.149,.682)
  p.cyl(0x212829,0,.053,0,.211,.227,.113)
  for(let i=0;i<5;i++){
   const a=H*i/5,b=H*(i+1)/5
   p.beam(alloy,[0,6.685+sin(a)*.768,(1-cos(a))*.755],[0,6.685+sin(b)*.768,(1-cos(b))*.755],.085)
  }
  p.box(alloy,0,7.454,.994,.087,.092,.573)
  p.box(0x383c3b,0,7.451,1.416,.334,.112,.729)
  p.box(env.glowMat,0,7.383,1.416,.281,.041,.568)
  kit.lamps.push(x-dir*1.416,7.352,z)
  p.geo(newTile,env.spill,0,.066,2.842,10.282,1,11.175,0,null,'noshadow')
  p.obs(0,0,.117,6.773)
  record.lights.push([x,z])
 }
 const newTile=env.stamp
 function grate(p,u,v){
  detail(true)
  p.tile(0x232929,u,.048,v,.678,.418)
  for(const side of D){
   p.tile(0x535755,u+.326*side,.051,v,.024,.396)
   p.tile(0x626564,u,.051,v+.191*side,.641,.024)
  }
  for(let i=-5;i<=5;i++)p.tile(0x656666,u+.056*i,.052,v,.026,.387)
  p.tile(0x666965,u,.053,v,.67,.033)
  detail(false)
 }
 function sewer(p,u,v){
  detail(true)
  p.disc(0x393f3b,u,.044,v,.395)
  p.disc(0x5c615b,u,.047,v,.365)
  p.disc(0x444a46,u,.05,v,.322)
  p.disc(0x555954,u,.054,v,.303)
  for(let i=0;i<12;i++){
   const angle=PI*i/6
   p.tile(0x414744,u+.264*sin(angle),.057,v+.264*cos(angle),.069,.021,angle)
  }
  for(const s of D)p.disc(0x353836,u+.127*s,.057,v,.036)
  detail(false)
 }
 function cross(z){
  const [p,L]=segment(z-2.371,z+2.371)
  for(let k=-7;k<=7;k++){
   p.tile(white,L*.5,k%2?.061:.06,k*.528,4.116,.292)
  }
  for(const k of D)p.tile(white,L*.5+k*2.788,.057,k*1.984,.225,3.533)
 }
 function markings(){
  for(const [a,b]of [[463.35,516.784],[516.784,576.54],[583.368,665.98],[665.98,759.01],[759.01,793.631]]){
   const [p,L]=segment(a,b)
   p.tile(ochre,L/2,.045,0,L+.011,.149)
  }
  for(const [a,b]of [[463.422,515],[521,576.278],[584.706,664],[668.38,758.99],[758.99,790.674]]){
   const [p,L]=segment(a,b)
   p.tile(ochre,L/2,.043,-3.727,L+.007,.113)
   p.tile(ochre,L/2,.043,3.812,L+.007,.107)
   for(let j=6.26;j<L;j+=24.626)grate(p,j,-3.713)
   for(let j=L-7.141;j>0;j-=46.4)sewer(p,j,1.613)
  }
  for(const z of [459.322,796.539])cross(z)
 }
 function parking(a,b,carsAt=[]){
  const [p,L]=segment(a,b,0)
  const n=Math.round(L/6.132),length=L/n
  p.tile('road',L/2,.035,5.106,L+.009,2.28)
  p.box(stone,L/2,.08,6.281,L,.174,.163)
  for(let k=0;k<=n;k++){
   const u=k*length
   p.tile(white,u,.046,5.021,.094,2.067)
   const sides=k===n?[-1]:k===0?[1]:D
   for(const side of sides)p.tile(white,u+.423*side,.045,4.042,.815,.091)
  }
  record.rows+=n
  for(const j of carsAt){
   if(j>=n)continue
   const u=length*(j+.5)+rand()*.287,v=5.124
   const q=p.sub(u,v,rand()*.023-.012)
   if([-1.464,0,1.464].some(i=>{const[x,z]=q.p(i,0);return kit.obstacles.some(o=>hypot(o.x-x,o.z-z)<o.r+1.029)}))continue
   kit.parts?.parked?.(q,'yuanpei','car')
   q.geo(cars[Math.floor(rand()*cars.length)],finish,0,.038,0,1,1,1,0)
   q.ao(0,0,6.11,2.882,.058)
   for(const i of [-1.38,0,1.38])q.obs(i,0,.871,1.568).carAt=q.p(0,0)
   for(const i of D)for(const s of D)q.ao(1.415*i,.76*s,1.084,.62,.053)
   kit.parts?.end?.()
   record.parked.push([q.x,q.z])
  }
 }
 // Small blue square placards with movement silhouettes on the far mesh.
 // Use shared hard-surface batches so they also remain editable in Blender.
 function emblem(p,u,i){
  const q=p.sub(u,.055)
  const y=2.521,bone=0xdee7db
  q.box(0x11618a,0,y,0,.976,1.074,.032)
  record.icons.push([q.x,q.z,i])
  detail(true)
  const line=(a,b,c,d,w=.043)=>q.beam(bone,[a,y+b,.022],[c,y+d,.022],.012,w)
  const joint=(a,b,r)=>q.dial(bone,a,y+b,.03,r)
  for(const k of D){
   q.box(0x8ca6a1,k*.477,y,.019,.019,1.065,.012)
   q.box(0x8ca6a1,0,y+.526*k,.019,.975,.017,.012)
  }
  const pose=[
   [-.017,.252,.049,.121,.05,-.101,[-.277,.085,-.349,.187],[.238,.269,.232,.30],[-.224,-.183,-.354,-.37],[.211,-.262,.351,-.342]],
   [.143,.233,.081,.092,-.068,-.134,[-.14,.063,-.243,-.031],[.22,.041,.344,.192],[-.173,-.283,-.397,-.291],[.182,-.142,.143,-.391]],
   [0,.239,.003,.118,-.081,-.092,[-.209,.073,-.294,.275],[.2,.08,.31,.273],[-.22,-.203,-.32,-.364],[.197,-.209,.335,-.42]],
   [-.196,.195,-.145,.061,.085,-.135,[-.265,-.071,-.331,-.322],[.071,.223,.266,.289],[-.083,-.211,-.214,-.401],[.177,-.215,.367,-.39]]
  ][i%4]
  const [hx,hy,sx,sy,cx,cy,...arms]=pose
  joint(hx,hy,.068);line(sx,sy,cx,cy,.109)
  for(let j=0;j<4;j++){
   const [a,b,c,d]=arms[j],x=j>1?cx:sx,t=j>1?cy:sy
   line(x,t,a,b,j>1?.069:.054);line(a,b,c,d,j>1?.057:.044)
   joint(a,b,.028);joint(c,d,.023)
  }
  if(i%4===0){
   for(let k=0;k<12;k++){
    const a=PI*k/6,b=PI*(k+1)/6
    line(.223+.066*cos(a),.371+.092*sin(a),.223+.066*cos(b),.371+.092*sin(b),.022)
   }
   joint(-.26,.369,.031)
  }else if(i%4===2){
   line(-.387,.301,.387,.301,.025)
   for(const s of D)q.box(bone,.362*s,y+.301,.024,.042,.192,.011)
  }else if(i%4===3)joint(.301,.322,.078)
  detail(false)
 }
 function rail(p,a,b,icons=false){
  const len=b-a,n=Math.round(len/3.155),pitch=len/n,height=3.411
  const lock=0x2f3833
  const pos=(u)=>p.p(u,0)
  record.mesh.push([...pos(a),...pos(b)])
  p.box(kit.sportFence??0x365844,(a+b)/2,.174+height/2,0,len,height,.016)
  p.box(0x898a7a,(a+b)/2,.106,0,len+.099,.178,.221)
  for(let y of [.229,1.695,3.581])p.box(lock,(a+b)/2,y,0,len+.056,.048,.042)
  for(let j=0;j<=n;j++){
   const u=a+j*pitch
   p.cyl(lock,u,1.838,0,.041,.046,3.681,9)
   detail(true)
   p.cyl(0x38433b,u,3.689,0,.034,.053,.037,9)
   p.box(0x777973,u,.213,0,.186,.063,.177)
   for(let y of [.239,1.686,3.59])p.box(lock,u,y,.012,.144,.083,.048)
   detail(false)
   if(icons&&j%2===0&&j<n-1)emblem(p,u+pitch*.5,(j/2+Math.round(b/4))%4)
  }
  p.stop(a,0,b,0,.156,3.742)
 }
 function mesh(){
  const west=root.sub(3.411,0,-H)
  const long=[[592.683,605.255],[610.293,685.183],[690.541,761.161],[766.187,781.489]]
  for(const [a,b] of long)rail(west,a,b,true)
  // Wrap into the two short edges with gates opposite the public paths.
  const north=root.sub(0,592.683),south=root.sub(0,781.489)
  for(const [p,spans]of [[north,[[3.451,23.8],[29.1,48],[67,94.15]]],[south,[[3.451,18],[25.61,54.18],[62.16,84.36]]]]){
   for(const [a,b]of spans)rail(p,a,b)
  }
  for(const z of [607.771,687.842,763.687]){
   const x=at(z,4.044)
   root.tile('pave',(x+8.008)/2,.051,z,8.008-x,4.662)
   record.gates.push([z,x,8.035])
   for(let i of D){
    const p=root.sub(3.428,z+i*2.55)
    p.box(alloy,0,1.836,0,.097,3.664,.107)
    for(const y of [.205,1.271,2.25])p.box(alloy,.693,y,-.136*i,1.374,.065,.054,.192*i)
    p.box(alloy,1.352,1.224,-.26*i,.071,2.112,.071)
    p.box(kit.sportFence??0x567264,.687,1.237,-.135*i,1.295,2.008,.024,.192*i)
    p.stop(0,0,1.274,-.281*i,.07,2.273)
   }
  }
 }
 // The camera turns west from the long avenue onto the low stone bridge.
 // The numbered wings are to either side of the far forecourt.
 function west(){
  const bands=[
   [-12.5,453,-23,453],
   [-48,453,-152,451],
   [-152,451,-206,451],
   [-206,451,-249.649,451]
  ]
  const warm=0x8d857d
  const mat=kit.mat('stone')
  let tint='concrete'
  if(mat?.clone&&kit.shade){
   tint=mat.clone();tint.name='阳明湖岸混凝土';tint.color.setHex(0xb2aaa1)
   tint.normalScale?.setScalar(.365)
   kit.shade(tint,4.185,tint.name)
   const shade=tint.onBeforeCompile
   tint.onBeforeCompile=(s,r)=>{
    shade.call(tint,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>
float sxWearing=texture2D(sxPowder,sxP.xz*.129).g;
float sxJoint=abs(fract(sxP.x/5.54+.274)-.5)*5.54;
float sxWear=.918+.104*sxWearing+.033*cos(sxP.x*.71+sxP.z);
diffuseColor.rgb=mix(diffuseColor.rgb*1.26,diffuse,.653)*sxWear;
diffuseColor.rgb*=.83+.17*smoothstep(.001,.01+fwidth(sxP.x)*.45,sxJoint);
`)
   }
  }
  kit.yuanpeiPave=tint
  record.west=[]
  for(const [j,[a,b,x,z]]of bands.entries()){
   const L=hypot(x-a,z-b)
   const p=root.sub(a,b,-atan2(z-b,x-a))
   const B=3.37
   p.tile(tint,L*.5,.039,0,L+.006,B*2)
   env.addPaving('concrete',.039,()=>[[0,-B],[L,-B],[L,B],[0,B]].map(q=>p.p(...q)))
   if(j!==3){
    for(const s of D){
     p.tile('pave',L/2,.027,s*(B+1.029),L-.049,2.101)
     const [start,end]=j===1?[0,L-4.086]:j===0?[2.51,L]:[4.011,L-5.329]
     p.box(stone,(end+start)/2,.071,s*(B+.047),end-start,.148,.171)
     if(j<2)p.tile(ochre,(end+start)/2,.05,s*(B-.201),end-start,.106)
    }
   }
   for(let u=2.56;u<L-.12;u+=5.54)p.tile(warm,u,.046,0,.021,B*2-.073)
   if(j!==3)p.tile(ochre,L*.5,.051,0,L+.009,.124)
   else p.tile(ochre,(L+9.965)*.5,.051,0,L-9.965,.124)
   if(j===0){
    for(let i=-6;i<=6;i++)p.tile(white,2.879,.057,.544*i,3.09,.27)
    p.tile(white,5.251,.054,0,.227,6.399)
   }
   if(j===1||j===2){
    const u0=j===1?3.813:6.339,u1=j===1?L-7.123:L-5.129
    for(const s of D){
     const d=(s<0?6.879:6.477)*s
     const n=Math.round((u1-u0)/8.68)
     for(let i=0;i<n;i++){
      const u=u0+(i+.51+rand()*.256)*(u1-u0)/n
      canopy(...p.p(u,d),12.603+rand()*3.168,(i+(s<0?0:1))%2,1.018+rand()*.231,rand()*PI*2)
     }
     for(let u=u0;u<u1;u+=1.121){
      if(j===2&&s<0&&abs(u-39)<4)continue
      hedge(p,u,d-s*.762,.541,.888)
     }
     if(j===1){
      const q=p.sub(29.071+21.56*s,s*3.791,s>0?PI:0)
      q.cyl(alloy,0,3.244,0,.058,.09,6.513)
      q.cyl(alloy,0,.239,0,.143,.177,.523)
      q.beam(alloy,[0,6.373,0],[0,6.906,.975],.076)
      q.box(0x434944,0,6.89,1.217,.314,.109,.808)
      q.box(env.glowMat,0,6.821,1.219,.28,.047,.631)
      kit.lamps.push(q.x,6.765,q.z)
      q.obs(0,0,.127,6.661)
     }
    }
   }
   if(j===2||j===3){
    const c=j===2?.1:-.2
    const start=j===2?5.04:10.19,finishU=j===2?L-5.662:L-1.959
    const N=j===2?7:5,dx=(finishU-start)/N
    if(j===2)p.tile(tint,(start+finishU)*.5,.042,4.279,finishU-start,2.561)
    else for(const i of [0,4])p.tile(tint,start+dx*(i+.5),.042,4.279,dx,2.561)
    for(let i=0;i<=N;i++){
     if(j===3&&(i===2||i===3))continue
     const u=start+dx*i
     p.tile(white,u,.053,4.269,.087,2.054)
     for(const e of (i===0||j===3&&i===4?[1]:i===N||j===3&&i===1?[-1]:D))p.tile(white,u+.34*e,.055,3.309,.683,.097)
    }
    const slots=j===2?[0,3,6]:[0,4]
    for(const i of slots){
     const q=p.sub(start+dx*(i+.5)+c,4.298)
     if([-1.479,0,1.479].some(u=>{const [x,z]=q.p(u,0);return kit.obstacles.some(r=>hypot(x-r.x,z-r.z)<r.r+1.036)}))continue
     kit.parts?.parked?.(q,'yuanpei','car',0,0,PI)
     q.geo(cars[Math.floor(rand()*cars.length)],finish,0,.047,0,1,1,1,PI)
     for(const k of [-1.366,0,1.366])q.obs(k,0,.857,1.592).carAt=q.p(0,0)
     q.ao(0,0,5.81,3.14,.068)
     kit.parts?.end?.()
     record.west.push([q.x,q.z])
    }
   }
   if(j===3){
    for(let k=-6;k<=6;k++){
     const v=.515*k
     p.tile(0xbf7767,6.889,.052,v,3.397,.487)
     p.tile(white,6.895,.056,v,3.414,.276)
    }
    const lawnTree=roundTrees(kit,env,false)
    for(const [i,d] of [[13.537,6.521],[17.255,6.077],[25.642,6.776],[32.638,6.118],[38.483,6.973]]){
     const [x,z]=p.p(i,d),h=12.84+1.284*rand(),k=i%2>1?0:1
     lawnTree(x,z,h,(i===13.537?.59:.734)+rand()*.107,k,2*rand()*PI,0xe4dfc8,i===13.537?-.123:-.057)
     record.grove.push([x,z,h,k])
    }
   }
  }
 }
 function court(){
  const tint=kit.mat('stone')
  let slate='stone'
  if(tint?.clone&&kit.shade){
   slate=tint.clone();slate.name='西区花岗岩广场'
   slate.color.setHex(0xcecdc4);slate.normalScale?.setScalar(.136)
   kit.shade(slate,4.6,slate.name)
   const shade=slate.onBeforeCompile
   slate.onBeforeCompile=(s,r)=>{
    shade.call(slate,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>
vec2 block=vec2(sxP.x+253.81,sxP.z-450.15)/vec2(.928,.526);
vec2 gap=abs(fract(block+.5)-.5);
float shade=.944+.058*fract(sin(dot(floor(block),vec2(53.68,97.73)))*273.341);
vec2 AA=fwidth(block);
vec2 lines=1.-smoothstep(vec2(.0),vec2(.004)+AA*.517,gap);
float toner=1.-.106*max(lines.x,lines.y)*(1.-smoothstep(.053,.183,max(AA.x,AA.y)));
float band=abs(fract(block.x*.125+.5)-.5);
float bandZ=abs(fract(block.y*.0833333+.5)-.5);
float grey=1.-.169*(1.-smoothstep(.015,.019+fwidth(band),min(band,bandZ)));
diffuseColor.rgb=grey*shade*toner*mix(diffuse,diffuseColor.rgb*1.444,.276);
   if(sxP.z>454.26 && sxP.z<463.94 && abs(sxP.x+228.3)<21.4){
    vec2 local=vec2(sxP.x+228.3,461.256-sxP.z);
    // A new pair of triangles starts at every fourth run of brick.
    float s=max(0.,local.y)*.082+1.;
    float x=local.x/s;
    float fan=abs(fract(x/2.457+.5)-.5);
    float edge=1.-smoothstep(.006,.006+fwidth(fan)*.657,abs(fan-.262));
    float stripe=smoothstep(.253-fwidth(fan)*.57,.253+fwidth(fan)*.57,fan);
    vec2 brick=vec2(local.x/.304+.5*mod(floor(local.y/.119),2.),local.y/.119);
    float variety=fract(543.163*sin(dot(floor(brick),vec2(13.915,84.349))));
    vec2 aa=fwidth(brick);
    vec2 seams=1.-smoothstep(vec2(.007,.012),vec2(.011,.016)+aa*.536,abs(fract(brick+.5)-.5));
    float seam=max(seams.x,seams.y)*(1.-smoothstep(.115,.967,aa.y));
    vec3 paver=mix(vec3(.625,.603,.523),vec3(.371,.36,.339),stripe);
    float ends=smoothstep(.0,.158,6.905-local.y)*(1.-smoothstep(15.34,15.742,abs(x)));
    vec3 fanColor=(.86+.158*variety-.12*seam-.067*edge)*paver;
    diffuseColor.rgb=mix(diffuseColor.rgb,fanColor,ends);
   }
`)
   }
  }
  function apron(coords,y){
   root.poly(slate,coords,y)
   kit.grounds.push({poly:coords,height:y})
   env.addPaving('stone',y,()=>coords)
  }
  const nose=map.buildings.find(b=>b.id==='NS-W7')
  if(nose){
   const rim=nose.apron.map(([u,v])=>[nose.projection[0]-u,nose.projection[1]-v])
   apron([[-249.5,454.291],[-204.139,454.291],[-204.139,475.798],...rim,[-249.49,475.798]],.069)
  }
  apron([[-290.72,435.389],[-284.443,435.389],[-284.443,428.412],[-268.7,428.412],[-268.7,437.277],
    [-265.118,441.277],[-260.132,443.966],[-249.516,445.263],[-245.26,445.352],[-245.26,447.617],
    [-249.515,447.617],[-249.515,474.443],[-256.731,473.288],[-261.969,470.431],[-265.151,466.984],
    [-267.811,463.614],[-271.212,461.13],[-274.961,460.449],[-290.72,460.381]],.072)
  // R107 and the shaded link to the old teaching wings.
  root.tile('stone',-300.166,.062,448.765,21.596,12.597)
  for(let [a,b]of [[414,445.345],[472.81,495.993],[495.993,543.321]]){
   root.tile('stone',-258,.042,(a+b)*.5,7.086,b-a)
   root.box(stone,-261.583,.07,(a+b)*.5,.139,.157,b-a)
  }
  // The tree lawn on the opposite side. Keep the parked cars at its ends.
  const service=root.sub(-222.982,445.732)
  service.cyl(0xbfc4bf,0,1.562,0,.053,.079,3.152)
  service.cyl(0x63686c,0,.079,0,.187,.214,.184)
  service.box(0xb9bcb4,0,3.032,0,.857,.088,.087)
  for(let s of D)service.cyl(0xadb4b1,s*.383,3.203,0,.071,.071,.335)
  for(let s of D){
   const c=service.sub(.379*s,0,.261*s)
   c.box(0xa9abaa,0,3.393,0,.225,.159,.414)
   c.box(0x24272a,0,3.396,.213,.151,.115,.063)
   c.box(0x62666b,0,3.497,.033,.247,.04,.521)
  }
  service.obs(0,0,.167,3.612)
  const bin=root.sub(-222.331,443.014,-H+.16)
  bin.box(0x343634,0,.588,0,1.171,.967,.516)
  for(let s of D){
   bin.box(0x373832,s*.535,.52,0,.056,1.072,.607)
   bin.box(0x956339,s*.264,.431,0,.482,.568,.563)
   for(let j=-3;j<=3;j++)bin.box(0x774727,s*.264+j*.067,.43,.289,.011,.579,.013)
   bin.box(s===1?0x548883:0x9c644b,s*.264,.817,.269,.507,.105,.037)
   bin.box(0x1b211e,s*.264,.943,.26,.451,.133,.048)
   bin.box(0x94806a,s*.264,1.106,0,.523,.059,.627)
   bin.obs(s*.275,0,.356,1.123)
  }
  // Inspection cover, paired recessed ground lights and a flush rain grate.
  const cover=root.sub(-227.664,444.88,-.631)
  cover.cyl(0x8b8a7f,0,-.027,0,.496,.537,.128,24)
  cover.cyl(0x4a4b47,0,.028,0,.439,.439,.023,24)
  cover.cyl(0x696962,0,.034,0,.397,.397,.027,24)
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(i*i+j*j<=12)cover.box(0x444542,i*.093,.048,j*.093,.041,.016,.049)
  for(const x of [-225.311,-235.652]){
   const q=root.sub(x,445.331,PI)
   q.box(0x39413e,0,.149,0,.121,.306,.115)
   q.beam(0x383a38,[0,.177,-.076],[0,.449,.161],.48,.097)
   q.beam(0xada999,[0,.233,-.091],[0,.479,.119],.431,.026)
   q.box(0x656761,0,.023,.032,.217,.074,.201)
   q.ao(0,0,1.084,.947,.032)
   q.obs(0,.077,.222,.497)
  }
  for(let s of D){
   const q=root.sub(-228.3+5.53*s,458.195)
   q.box(0x746f64,0,.071,0,.643,.018,.542)
   q.box(0x3f423b,0,.081,0,.594,.003,.467)
   for(let j=-6;j<=6;j++)q.box(0x747368,j*.047,.084,0,.028,.009,.439)
   q.box(0x7e7d71,0,.084,0,.626,.012,.038)
  }
  // A sparse scattering of fallen leaves around the trunks. Each leaf
  // has a central fold; avoid placing debris through the steelwork.
  if(kit.batch){
   let h=31717
   const next=()=>((h=h*16807%2147483647)/2147483647)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([-.56,.018,0,-.025,.043,.248,.492,0,.017,.03,.04,-.21,0,.104,.011],3))
   g.setAttribute('uv',new T.Float32BufferAttribute([0,.5,.5,1,1,.5,.5,0,.5,.5],2))
   g.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);g.computeVertexNormals();g.userData.distScale=.147
   for(let j=0;j<495;j++){
    const x=-239.294+next()*16.782,z=435.089+12.062*next(),scale=.072+.072*next()
    if(hypot(x+227.664,z-444.88)<.583||env.inRoad(x,z,.062)||abs(x+228.3)>z-431.336)continue
    root.geo(g,[0x9f8441,0xc6a443,0x836137,0x775022,0xa37232][j%5],x,.006+next()*.013,z,scale,scale,scale,PI*2*next())
   }
  }
  const tap=root.sub(-202.813,455.032)
  tap.cyl(0x4f5253,0,.152,0,.196,.191,.149)
  tap.cyl(0x9d332d,0,.516,0,.128,.147,.637)
  tap.cyl(0xa74233,0,.833,0,.204,.193,.12)
  tap.cyl(0xad4835,0,.923,0,.091,.191,.114)
  tap.box(0x923c33,0,.611,0,.577,.135,.154)
  tap.obs(0,0,.162,.943)
  // End of the teaching court, north of the slanted service road.
  // The long cycle ranks stand to the sides, not across the octagon door.
  record.racks=[]
  function ranks(x,z,a,n,s=1,y=.079){
   const p=root.sub(x,z,a),h=.856
   const l=n*h
   p.tile(0xb3b1a4,0,y,0,l+.223,2.343)
   for(let i=0;i<=n;i++){
    const u=(i-n*.5)*h
    p.tile(0xf0ede4,u,y+.006,0,.039,2.257)
    if(i===n||i===4&&n>7)continue
    const v=.151*(rand()-.5),d=u+h*.5+.065*(rand()-.5)
    const q=p.sub(d,v,s*H+(rand()-.5)*.259)
    if([-.503,0,.503].some(b=>{
     const [x,z]=q.p(b,0)
     return env.inBlock(x,z,.28)||kit.obstacles.some(g=>hypot(x-g.x,z-g.z)<g.r+.293)
    }))continue
    const j=rand()>.821?Math.floor(rand()*3):3+(i%2)
    const t=.942+.053*rand()
    kit.parts?.parked?.(q,'yuanpei')
    q.geo(props.bikes[j],props.material,0,y+.008,0,t,t,t)
    q.ao(0,0,2.835,1.296,y+.013)
    q.cycleStop(-.461,.239,1.53);q.cycleStop(.401,.244,1.48)
    kit.parts?.end?.()
    record.racks.push([q.x,q.z,j])
   }
   p.tile(white,0,y+.008,-1.11,l,.061)
   p.tile(white,0,y+.008,1.11,l,.061)
  }
  ranks(-286.735,439.175,0,8,1,.079)
  ranks(-286.553,456.827,0,8,-1,.079)
  ranks(-272.321,431.277,0,6,1,.077)
  // A small forecourt at 9. Keep the uninterrupted southern edge of R105
  // and the gap between 9 and the two-storey wing open in both directions.
  const east=[
   [-247.759,388.126],[-244.379,381.773],[-242.118,383.29],[-239.173,386.03],
   [-231.016,386.67],[-226.115,381.281],[-220.696,381.318],[-219.813,386.835],
   [-208.551,386.841],[-208.584,395.111],[-205.731,398.017],[-205.731,404.362],
   [-215.381,409.357],[-215.381,424.42],[-215.478,427.648],[-218.207,429.457],
   [-246.059,403.02],[-247.753,397.374]]
  apron(east,.077)
  apron([[-248.349,368.688],[-244.3,368.221],[-237.131,367.163],[-222.116,369.297],
    [-206.14,369.5],[-206.222,364.127],[-236.719,358.25],[-248.341,365.571]],.056)
  root.tile(slate,-214.341,.075,368.34,7.704,6.143)
  // Stone bands fan out from the octagonal landing, flush with the granite.
  for(let i=0;i<5;i++){
   const z=392.711+5.603*i,x=i<3?-244.366:-242.413+5.687*(i-3)
   root.tile(0xacada6,(x-215.718)/2,.082,z,-215.718-x,.218)
  }
  ranks(-229.872,390.488,0,5,1,.086)
  ranks(-239.567,390.071,-.314,4,1,.086)
  ranks(-211.091,392.944,H,5,-1,.086)
  ranks(-216.921,416.622,H,9,1,.086)
  ranks(-251.183,366.641,.871,5,-1,.064)
  // Colour-coded waste containers line the green bed beside the walkway.
  const bins=root.sub(-244.345,389.456,H)
  for(let i=0;i<4;i++){
   const k=(i-1.5)*.644
   const tone=[0x388875,0x347492,0x575856,0xb64346][i]
   bins.box(tone,k,.557,0,.557,.939,.738)
   bins.box(tone,k,1.031,0,.591,.117,.803)
   bins.box(0xc6d1cc,k,.796,.386,.331,.136,.018)
   bins.box(0x42454c,k,1.047,.382,.31,.094,.078)
   bins.obs(k,0,.369,1.09)
  }
  // Redraw the warm, unmarked length where R104 bends towards 10.
  for(let [a,b,c,d]of [[-209.047,448.109,-245,414],[-245,414,-278,381]]){
   const L=hypot(c-a,d-b)
   const pave=root.sub(a,b,-atan2(d-b,c-a))
   const base=kit.yuanpeiPave??0xaaa299
   if(b>427){
    const coords=[[-213.651,447.72],[-212.294,448.37],[-204.369,448.37],[-208.907,443.679]]
    root.poly(base,coords,.043)
    env.addPaving('concrete',.043,()=>coords)
   }
   pave.tile(base,L*.5,.044,0,L+.021,6.491)
   for(let i=0;i<L-.18;i+=5.61)pave.tile(0x867e77,i,.048,0,.017,6.377)
   for(let i=0;i<6;i++){
    const u=3.113+i*7.454
    const [x,z]=pave.p(u,4.763)
    if(!env.inRoad(x,z,.54))canopy(x,z,12.081+rand()*2.373,i%2,.958,rand()*PI)
   }
  }
  // A planted perimeter to the north and south of the open teaching link.
  for(let [x,z,h,t]of [[-265.633,463.087,10.428,.749],[-252.894,469.363,9.677,.773],[-282.636,434.582,8.89,.636],
   [-263.743,433.959,9.73,.716],[-274.516,465.221,8.361,.667],[-241.21,400.223,13.779,.927],
   [-231.733,419.236,15.237,1.083],[-224.278,426.445,14.38,1.016],[-217.207,434.041,13.846,.873]]){
   root.tile('earth',x,.09,z,1.577,1.577)
   for(let j of D){
    root.box(stone,x+j*.809,.116,z,.088,.178,1.704)
    root.box(stone,x,.118,z+j*.804,1.523,.183,.082)
   }
   canopy(x,z,h,h>11?0:1,t,.399+x)
  }
  for(let [x,z,w,h]of [[-265.536,463.218,5.778,.77],[-252.894,469.598,5.824,.723],[-282.696,436.299,5.011,.62],
    [-263.416,435.353,5.922,.76],[-281.661,458.781,4.991,.745]]){
   const n=Math.round(w/.598)
   for(let j=0;j<n;j++)for(let k of D)hedge(root,x+w*((j+.5)/n-.5),z+k*.462,h*(.91+.24*rand()),.881)
  }
  // Guarded trees in square pits, all set out of the crossing and door swing.
  for(let i=0;i<3;i++){
   const x=-204.719-i*4.296,z=456.711
   const p=root.sub(x,z)
   p.box('stone',0,.224,0,2.156,.342,2.158)
   p.tile('earth',0,.401,0,1.893,1.875)
   for(let s of D){
    p.box(0xadaea6,s*1.006,.345,0,.169,.156,2.169)
    p.box(0xadaea6,0,.345,s*1.006,1.846,.154,.176)
   }
   const h=7.618+rand()*1.686
   tree(x,z,h,.552,i%2,1.419*i,0xe5efbe,.343)
   for(let k=0;k<4;k++){
    const a=k*H+.741
    p.beam(0x3d695a,[cos(a)*.996,.414,sin(a)*.996],[cos(a)*.113,3.131,sin(a)*.113],.062)
    p.obs(.66*cos(a),.66*sin(a),.268,2.58)
   }
   p.cyl(alloy,0,2.937,0,.166,.172,.237)
   p.ao(0,0,3.46,3.34,.091)
  }
  for(let i=0;i<5;i++){
   const x=-254.574,z=424.21+4.338*i
   if(i>0)canopy(x,z,11.817+1.721*rand(),i%2,.862,5.57*i)
  }
  for(let i=0;i<6;i++){
   const z=479.383+i*10.511
   for(const s of D){
    const x=-258+5.363*s
    if(!env.inRoad(x,z,.729)&&!env.inBlock(x,z,2.796))canopy(x,z,10.671+3.134*rand(),i%2,.828,2.893*i)
   }
  }
  // Dwarf planting strip, a light pole, and a low cluster beside the old facade.
  for(let i=0;i<13;i++){
   hedge(root,-279.86-i*.957,462.497,.873,.878)
   hedge(root,-252.124,426.1+i*.872,.622,.843)
  }
  const basket=root.sub(-264.294,438.924)
  basket.cyl(alloy,0,3.818,0,.069,.089,7.629)
  basket.beam(alloy,[0,7.55,0],[1.518,8.077,0],.088,.117)
  basket.box(alloy,1.712,8.077,0,.782,.074,.321)
  basket.box(env.glowMat,1.712,8.032,0,.641,.039,.266)
  basket.obs(0,0,.144,7.662)
  kit.lamps.push(-262.582,8.0,438.924)
 }
 function build(){
  markings()
  // The left-hand edge from the canteen has occasional parking, with
  // openings for the lakeside walk. No parking on the bridge approaches.
  for(const [a,b,slots]of [[468.1,510.34,[0,3,5]],[526.328,568.774,[1,4]],[593.571,642.448,[1,4,6]],[677.211,750.217,[2,7]]]){
   parking(a,b,slots)
   planting(a,b,-6.994,1.112,.663)
  }
  for(const [a,b]of [[461,512.482],[525.11,571.1],[588.71,660.41],[671.18,787.712]]){
   const [q,L]=segment(a,b,-6.936)
   if(b<650)q.tile('pave',L*.5,.025,1.879,L,1.936)
   row(a,b,-7.91,Math.round((b-a)/9.029))
  }
  for(const [a,b]of [[462.191,512.364],[526.171,575.937],[584.817,604.779],[610.788,685.084],[690.638,760.967],[766.348,788.64]]){
   planting(a,b,4.781,1.151,.699)
   row(a,b,5.962,Math.round((b-a)/8.68))
  }
  for(const [a,b]of [[594.112,604.78],[611.566,684.556],[691.471,760.197],[767.756,779.115]]){
   const L=b-a
   planting(a,b,11.913,.959,.649)
   for(let j=2.38;j<L-1;j+=7.118){
    const u=a+j
    const x=at(u,10.48)
    canopy(x,u,6.348+2.517*rand(),j%3>1?1:0,.756,rand()*PI*2)
   }
  }
  // Side walk behind the verge. A single row of tactile paving follows
  // the same bends as the carriageway and lines up with all three exits.
  for(const [a,b]of [[459.11,515.08],[521.7,576.334],[583.44,666],[666,759],[759,793.156]]){
   const [p,L]=segment(a,b,8.182)
   p.tile('pave',L*.5,.031,0,L,2.496)
   p.tile(0xc6a456,L*.5,.041,.173,L,.316)
   for(const s of D)p.box(stone,L*.5,.021,s*1.26,L,.071,.091)
   detail(true)
   for(let j=-1;j<=1;j++)p.tile(0xe2bd68,L/2,.045,.173+.09*j,L,.027)
   detail(false)
   record.walk.push([...p.p(0,0),...p.p(L,0)])
  }
  for(let z of [473.83,536.43,604.22,664.322,727.962,787.016])light(z,1)
  for(let z of [505.59,564.79,632.421,701.437,745.745])light(z,-1)
  mesh()
  west()
  court()
 }
 build()
}
