// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 2241b9b226419c35
// 河西 · 现役餐厅。门前的附属小屋作门廊尺度参考，轮廓以 1301 检测的折角为准。
// 两层公共空间分别设桌、餐线和出入口，后部保留分开的楼脚和采光口。
import * as T from './three.module.js'
import {meals} from './tableware.js'
import {tex} from './kit.js'
import {chairShell,indoorFinish} from './rooms.js'
const {PI,cos,sin,min,max,round,ceil,floor,abs}=Math
const signs=[-1,1],G=.196,S=4.487,H=G+S,E=H+S,F=28.689
const gray=0x979d94,charcoal=0x323d3f,coal=0x1f282f,dark=0x4d5859,steel=0xa6b2b4,white=0xe9e8df
const oak=0xcc9963,walnut=0x6e452e,brown=0x5e3824,sky=0x688791,foam=0xb3c1b3
const angle=29.64*PI/180,C=cos(angle),D=sin(angle)
const xy=`vec2 rel=sxP.xz-vec2(34.7,-527.3);
vec2 westUV=vec2(rel.x*${C}-rel.y*${D},rel.x*${D}+rel.y*${C});
`
const bounce=`${xy}
float high=step(4.55,sxP.y);
float floorY=mix(.196,4.683,high);
float altitude=sxP.y-floorY;
float outside=1.-smoothstep(-.3,2.4,min(westUV.y+7.85,min(28.78-westUV.y,26.52-abs(westUV.x+.51))));
float tubeX=cos(westUV.x*1.047198);
float tubeZ=cos((westUV.y-1.86)*1.191928);
float fres=.532+.098*tubeX+.073*tubeZ+.062*tubeX*tubeZ;
float contact=.703+.297*smoothstep(.02,.253,altitude);
float brighter=smoothstep(-.47,.94,-westUV.y+1.312);
vec3 diffuseBounce=diffuseColor.rgb*contact*mix(vec3(1.,.912,.812),vec3(1.,.851,.699),high);
outgoingLight*=.681;
outgoingLight+=diffuseBounce*(.166+.029*altitude+fres*(.229+.407*sxNight)+.241*brighter)*(.78+.22*sxN.y);
vec2 eye=cameraPosition.xz-vec2(34.7,-527.3);
float outdoors=smoothstep(27.9,31.41,eye.x*${D}+eye.y*${C});
outgoingLight*=1.-.768*max(.112*outside,outdoors)*(1.-sxNight);
`
export function westDining(kit,sets){
 const {block,detail,finish,stone,duct,seedOf,pane,light,oldTile,redFace,casing,shrub}=sets
 const chair=chairShell(),food=new T.IcosahedronGeometry(1,0)
 const random=seedOf('河西餐厅')
 const room=indoorFinish(kit,'河西餐厅 · 满堂光',bounce)
 // In the serving line and on stair landings the glass looks into
 // another room. The outdoor sky would blot out food and utensils.
 const casePane=kit.shade?new T.MeshStandardMaterial({color:0x90b5b1,transparent:true,
  opacity:.182,roughness:.196,metalness:.005,envMapIntensity:0,depthWrite:false}):pane
 if(kit.shade){
  casePane.name='河西餐厅 · 传菜口'
  kit.shade(casePane,0,'nsRoom餐线')
  const previous=casePane.onBeforeCompile
  casePane.onBeforeCompile=(shader,renderer)=>{
   previous.call(casePane,shader,renderer)
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
vec3 lookAtPanel=normalize(cameraPosition-sxP);
float oblique=1.-abs(dot(normalize(sxN),lookAtPanel));
float glazingEdge=smoothstep(.2,.963,oblique);
diffuseColor.a=.116+.179*glazingEdge;
float striplight=smoothstep(.989,1.,cos(lookAtPanel.y*19.16-1.372));
outgoingLight=vec3(.259,.337,.323)+.169*glazingEdge+.292*striplight;
#include <opaque_fragment>`)
  }
 }
 const tile=indoorFinish(kit,'河西餐厅 · 暖灰地砖',bounce,finish('stone','nsRoom河西防滑砖',1.91,`{
${xy}
vec2 uv=westUV/.761;
vec2 df=fwidth(uv);
vec2 edge=abs(fract(uv+.5)-.5);
vec2 f=(1.-smoothstep(vec2(.001),df*.64+vec2(.004),edge))*(1.-smoothstep(.027,.42,df));
float sep=max(f.x,f.y);
float varTile=fract(dot(floor(uv),vec2(.82735,.62141)));
diffuseColor.rgb=mix(vec3(.542,.487,.397),diffuseColor.rgb,.237)*(.941+.105*varTile-.308*sep);
}`,0xc4bfaa))
 // Footprint and leg shadows use floor channels in the same texture.
 const w=576,d=448,shadow=kit.shade&&tile.isMaterial?new T.DataTexture(new Uint8Array(w*d*2),w,d,T.RGFormat):null
 if(shadow){
  shadow.minFilter=T.LinearMipmapLinearFilter;shadow.magFilter=T.LinearFilter
  shadow.generateMipmaps=true;shadow.needsUpdate=true
  const prev=tile.onBeforeCompile
  tile.onBeforeCompile=(s,r)=>{
   prev.call(tile,s,r)
   s.uniforms.westShadow={value:shadow}
   s.fragmentShader='uniform sampler2D westShadow;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
vec2 samp=texture2D(westShadow,(westUV+vec2(36.,16.))/vec2(72.,56.)).rg;
outgoingLight*=1.-.945*mix(samp.r,samp.g,high);
#include <opaque_fragment>`)
  }
 }
 function shade(x,z,y,a,b,k){
  if(!shadow)return
  const U=(x+36)*8-.5,V=(z+16)*8-.5,u=a*8,v=b*8
  for(let i=max(0,floor(U-u));i<=min(w-1,U+u);i++)for(let j=max(0,floor(V-v));j<=min(d-1,V+v);j++){
   const t=1-((i-U)/u)**2-((j-V)/v)**2
   if(t<=0)continue
   const n=2*(i+j*w)+(y>3?1:0),a=shadow.image.data
   a[n]=round(a[n]+(255-a[n])*k*t*t)
  }
 }
 let b,f
 function solid(x,z,w,d,lo,hi,p=f){block(b,p,x,z,w,d,lo,hi)}
 function sign(p,name,u,y,v,w,h,art,ink='#f4ecdc',bg=null){
  const [X,Z]=p.p(u,v)
  kit.label(name,X,y,Z,w,h,p.a,ink,bg,art)
 }
 function slab(x0,x1,v0,v1,y,thick=.291){
  const x=(x0+x1)/2,z=(v0+v1)/2,w=x1-x0,d=v1-v0
  f.box(tile,x,y-.046,z,w,.092,d)
  f.box(0xd7d4c8,x,y-(thick+.091)*.5,z,w,thick-.091,d)
  f.ground(x,z,w+.008,d+.008,y,y>3)
 }
 function rear(){
  // The stair at the western end and the wall behind the serving line
  // form a U. The narrow roof joint stays open above the loading yard.
  // Keep the original folded parapet. Cut the extended stair shaft
  // through the old mass, its weather cap and collision proxy. The
  // upper slab and stair rails are built by floorPlans.stairHole().
  const chunks=[
   [-27.29,21.247,-28.86,-19.4],[26.153,27.31,-28.86,-19.4],
   [21.247,26.153,-28.86,-28.272],[21.247,26.153,-24.929,-19.4],
   [1.06,27.31,-19.4,-14.16],[10.51,27.31,-14.16,-11.01],
   [-27.29,-10.49,-19.4,-11.01],[-27.29,-15.73,-11.01,-8.91],
   [-27.29,26.26,-8.91,-7.31]]
  for(let [l,r,v,V] of chunks){
   const x=(l+r)/2,z=(v+V)/2,d=V-v,w=r-l
   solid(x,z,w,d,0,12.949)
   f.box(oldTile,x,6.438,z,w,12.861,d)
   f.box(0x899493,x,12.902,z,w,.094,d)
  }
  const spandrel=(p,len,n,levels=3)=>{
   const stride=len/n
   for(let y of [G,H,E].slice(0,levels)){
    p.box(oldTile,0,y+.448,.036,len,.869,.108)
    p.box(0xadae9c,0,y+.908,.137,len,.126,.307)
    kit.roomFace?.(p.a)
    for(let j=0;j<n;j++){
     const u=(j+.5-n*.5)*stride
     p.box(random(j,y*11)>.746?'lit':'blueglass',u,y+1.938,.091,stride-.797,1.932,.124)
     p.box(charcoal,u,y+2.497,.169,stride-.779,.067,.061)
     for(const s of signs)p.box(dark,u+s*(stride-.797)*.214,y+1.927,.171,.067,1.92,.062)
    }
    kit.roomFace?.(null)
    p.box(0xd5d0c4,0,y+3.059,.151,len+.13,.161,.446)
   }
   p.box(redFace,0,12.665,.084,len,.156,.208)
   p.box(oldTile,0,13.217,0,len,.566,.217)
   p.box(gray,0,13.541,0,len+.16,.132,.354)
  }
  spandrel(f.sub(.01,-28.854,0,0,PI),54.578,14)
  spandrel(f.sub(27.301,-19.924,0,0,PI/2),17.71,4)
  spandrel(f.sub(-27.282,-18.909,0,0,-PI/2),19.812,5)
  spandrel(f.sub(18.863,-11.017),16.61,4)
  // Keep all eight fans. The ducts turn north into an exposed header
  // instead of piercing the equipment rooms and the maintenance path.
  for(const x of [-24.192,-14.1,-9.91,-5.72,-1.53,2.66,6.85,11.04]){
   duct(f,x,12.961,-23.37,2.778)
   f.box(0xabb7b9,x,13.282,-25.1165,.992,.581,2.293)
   f.box(0x666d6a,x,13.589,-24.243,.151,.046,.132)
  }
  for(const [a,b] of [[-24.6815,-21.407],[-16.059,13.27]]){
   f.box(0x717c7e,(a+b)/2,13.262,-26.6,b-a,.477,.674)
  }
  // west_plant.py supplies the paired service doors, equipment, plaques
  // and roof guard. The east room is offset to clear the last landing.
  for(const u of [-18.733,15.944]){
   const wall=(x,z,w,d,lo=12.955,hi=15.302)=>{
    f.box(stone,u+x,(lo+hi)/2,z,w,hi-lo,d)
    solid(u+x,z,w,d,lo,hi)
   }
   for(const s of signs){
    wall(s*2.599,-24.172,.15,5.921)
    wall(s*1.712,-21.1365,1.924,.15)
   }
   wall(0,-27.2075,5.348,.15)
   wall(0,-21.1365,1.5,.15,15.125)
   wall(0,-24.172,5.348,6.221,15.302,15.4045)
   f.box(charcoal,u,15.51,-24.172,5.741,.211,6.556)
   f.box(dark,u,14.154,-27.333,3.774,1.375,.129)
   for(let k=0;k<=10;k++)f.box(0x919891,u,13.618+k*.115,-27.419,3.699,.057,.073)
  }
  f.box(oldTile,-.52,6.336,-7.412,53.531,12.664,.374)
  f.box(0x78858a,-.52,12.687,-7.216,53.804,.158,.249)
  for(let j=-6;j<=6;j++){
   const u=-.516+j*4.031
   kit.roomFace?.(f.a)
   f.box(j%3?'blueglass':'lit',u,10.915,-7.182,3.184,1.971,.135)
   kit.roomFace?.(null)
   f.box(dark,u,10.913,-7.093,.09,1.964,.096)
   f.box(oldTile,u,11.987,-7.025,3.573,.163,.468)
  }
 }
 function elevation(p,y,w,door,corner){
  casing(b,p,y,w,3.481,door,.735)
  p.box(oldTile,0,y+3.85,.01,w,.752,.384)
  p.box(0xa9a79d,0,y+4.382,.052,w,.533,.413)
  p.box(0xe3e0d6,0,y+3.419,.218,w+.065,.117,.281)
  if(!door){
   p.box(redFace,0,y+.241,.148,w,.47,.087)
   p.box(0xb4b6aa,0,y+.503,.187,w,.092,.162)
  }
  const m=corner?redFace:oldTile
  for(let i of signs){
   const u=i*(w/2-.132)
   p.box(m,u,y+2.242,.163,.271,4.476,.621)
   p.box(gray,u,y+.268,.246,.297,.539,.586)
   p.box(0xd1cfc4,u,y+4.11,.211,.284,.308,.758)
  }
 }
 function facade(){
  const bays=[-27.133,-21.448,-15.775,-10.242,-4.206,4.206,9.821,15.446,20.758,26.061]
  for(const y of [G,H]){
   for(let j=1;j<bays.length;j++){
    const x=(bays[j]+bays[j-1])*.5
    elevation(f.sub(x,F),y,bays[j]-bays[j-1],j===5&&y===G,j===5||j===1||j===9)
   }
   for(let i of signs){
    const x=i===1?26.061:-27.133
    for(let j=0;j<6;j++){
     elevation(f.sub(x,-5.7+(j+.5)*5.7315,0,0,i*PI/2),y,5.7315,j===1&&y===G,j===5)
    }
    f.box(oldTile,x,y+2.237,-6.694,.486,4.486,2.046)
    solid(x,-6.694,.477,2.061,y-.07,y+4.387)
    const q=f.sub(x,2.897,0,0,i*PI/2)
    if(y===G){
     q.box(oldTile,0,3.714,1.285,7.273,.361,3.226)
     q.box(0x696f6d,0,3.908,1.292,7.445,.072,3.263)
     q.box(stone,0,.113,1.266,7.292,.162,3.007)
     q.ground(0,1.364,7.285,3.14,G)
     q.box(light,0,3.498,1.15,1.653,.063,.21)
     for(let t of signs)q.box(0x74776f,3.018*t,1.776,2.399,.261,3.554,.292)
     for(let t of signs)solid(3.018*t,2.399,.268,.292,0,3.774,q)
    }
    const v=i>0?x+.337:x-.337
    if(y===G)f.box(0x939991,v,4.728,11.555,.374,.268,34.606)
   }
  }
  for(let u of [-26.97,-15.674,15.474,25.921])f.box(gray,u,4.796,29.215,.114,9.197,.136)
  f.box(0xbfc3b9,-.536,4.583,29.11,53.831,.346,.716)
  f.box(oldTile,-.536,9.434,28.918,54.115,.93,.793)
  f.box(0x875540,-.536,9.717,29.357,54.116,.213,.109)
  f.box(0x4c5a60,-.536,10.018,28.956,54.838,.228,1.23)
  for(let i of signs){
   const x=i===1?26.065:-27.116
   f.box(oldTile,x,9.494,10.812,.474,.851,36.665)
   f.box(0x626e6c,x,9.971,10.812,.796,.154,36.815)
   f.box(redFace,i*21.04,4.703,29.162,.883,9.478,.77)
  }
  // Long, low entrance canopy. White fascia below the red-brown band,
  // cable stays up to the second storey, shallow continuous landing.
  f.box(0x808887,0,4.407,F+2.08,15.781,.352,4.921)
  f.box(oldTile,0,4.121,F+2.075,15.638,.266,4.897)
  f.box(0x694233,0,4.518,F+4.564,15.668,1.205,.177)
  f.box(0xbfa47f,0,3.987,F+4.686,15.69,.065,.116)
  for(let i of signs){
   const x=i*6.528
   f.box(oldTile,x,2.081,F+3.636,.856,4.038,.946)
   f.box(0x7a776c,x,.593,F+3.636,.92,.968,1.036)
   f.box(redFace,x,2.578,F+4.133,.544,2.984,.17)
   solid(x,F+3.636,.93,1.047,0,4.178)
   f.beam(dark,[x,4.611,F+3.73],[x,7.788,F+.24],.118)
   for(let u=1;u<=4;u++)f.box(light,u*1.321*i,3.957,F+2.021,.645,.057,.291)
   shrub(f,i*5.321,G,F+1.388,1.769,i+3)
   solid(i*5.321,F+1.388,.631,.644,0,1.661)
  }
  for(let j=0;j<4;j++){
   const u=(j-1.5)*1.43,s='河西餐厅'[j]
   f.sign(s,u,4.549,F+4.679,1.216,1.222,'#3d2619',null)
   f.sign(s,u-.036,4.577,F+4.721,1.245,1.238,'#ffe1ab',null)
  }
  f.box(stone,0,.117,F+2.46,16.728,.148,5.315)
  f.box(0x9c9c96,0,.064,F+5.317,17.042,.115,.402)
  f.ground(0,F+2.428,16.739,5.389,G)
  f.ground(0,F+5.314,17.055,.499,.125)
  for(let j=0;j<5;j++)f.box(charcoal,0,G+.006,F+.495+.082*j,4.279,.023,.051)
 }
 function flight(x,v,V,lo,hi){
  const n=14,tread=(v-V)/n,rise=(hi-lo)/n,w=3.488
  const rail=1.757
  f.slope(x,v,lo,x,V,hi,w,0xb2b0a1)
  for(let j=0;j<n;j++){
   const z=v-(j+.5)*tread,y=lo+(j+1)*rise
   f.box(0xbdb7a7,x,y-.097,z,w,.194,tread+.002)
   f.box(0x626560,x,y+.005,z+tread*.402,w,.014,.051)
   f.box(0xe6d9b8,x,y-.039,z+tread*.5,w,.057,.014)
   if(j%2===0)solid(x,z-tread*.5,w,2*tread,0,y-rise-.226)
  }
  for(let i of signs){
   const u=x+rail*i
   f.beam(0x343d43,[u,lo+.956,v],[u,hi+.956,V],.081)
   f.beam(0x694533,[u,lo+1.039,v],[u,hi+1.039,V],.132,.094)
   f.beam(0x778181,[u,lo+.212,v],[u,hi+.212,V],.041)
   if(hi===H)f.box(light,u,hi-.158,V,.138,.163,1.032)
   for(let j=0;j<=n;j++){
    const z=v-tread*j
    f.box(dark,u,lo+rise*j+.524,z,.042,1.051,.041)
    if(j<n){
     f.box(0x9fa8a8,u,(lo+rise*j)*.5,z-tread/2,.083,lo+rise*j,tread+.003)
     solid(u,z-tread/2,.165,tread+.004,0,H+1.144)
    }
   }
  }
 }
 function stairs(x){
  const mid=(H+G)*.5
  flight(x,20.38,15.27,G,mid)
  flight(x,13.44,8.33,mid,H)
  slab(x-1.755,x+1.755,13.44,15.27,mid)
  // The lower floor behind each flight is enclosed up to the soffit.
  f.box(0xadaf9e,x,1.004,14.355,3.52,2.016,1.81)
  solid(x,14.355,3.522,1.848,0,mid-.236)
  f.box(0xc3baae,x,1.158,8.542,3.535,2.341,.187)
  f.box(0xb6b1a1,x,2.874,8.542,3.535,1.729,.187)
  for(let i of signs){
   const t=x+1.769*i
   f.box(0xcac5b5,t,1.13,14.355,.139,2.23,1.81)
   solid(t,14.355,.179,1.851,0,H+1.14)
   f.box(walnut,t,mid+1.039,14.355,.126,.091,1.871)
   for(let j=1;j<7;j++)f.box(dark,t,mid+.491,13.441+j*.261,.046,.964,.048)
   f.box(0x575f60,t,H+.07,14.355,.085,.174,12.08)
   f.box(walnut,t,H+1.111,14.355,.099,.086,12.129)
   f.box(casePane,t,H+.568,14.355,.033,.929,11.939)
   for(let j=0;j<9;j++)f.box(dark,t,H+.556,8.33+1.505*j,.055,1.082,.054)
  }
  for(let y of [.157,1.07])f.box(y<1?dark:walnut,x,H+y,20.38,3.617,.082,.108)
  for(let j=-3;j<=3;j++)f.box(charcoal,x+j*.573,H+.565,20.38,.056,1.017,.054)
  f.box(casePane,x,H+.593,20.38,3.562,.883,.031)
  solid(x,20.38,3.57,.111,H-.196,H+1.086)
  f.box(0x3a4949,x,G+3.325,20.454,3.061,.594,.171)
  f.sign('二 楼 美 食 城   ↑',x,G+3.334,20.554,2.814,.377,'#fff4d7',null)
  for(let i of signs)f.box(charcoal,x+i*1.17,G+3.773,20.432,.027,.628,.027)
 }
 function hall(){
  kit.paint?.(room)
  slab(-27.182,26.166,-7.264,F+.037,G,.14)
  slab(-27.182,26.166,-7.264,8.33,H)
  slab(-27.182,26.166,20.38,F+.036,H)
  slab(-27.182,-21.86,8.33,20.38,H)
  slab(-18.34,18.34,8.33,20.38,H)
  slab(21.86,26.166,8.33,20.38,H)
  for(let i of signs)stairs(20.1*i)
  for(const y of [G,H]){
   f.box(0xd4cebd,-.53,y+2.025,-7.209,53.368,4.158,.212)
   for(let j=0;j<5;j++){
    const z=1.86+j*5.272
    const opening=y===G&&z>7&&z<21
    if(opening){
     f.box(0xb8b3a6,0,y+4.03,z,36.618,.34,.553)
     for(let i of signs)f.box(0xb8b3a6,24.2*i,y+4.03,z,4.588,.34,.553)
    }else f.box(0xb8b3a6,-.54,y+4.03,z,53.113,.34,.563)
    for(let n=-4;n<=4;n++){
     const u=n*6
     if(opening&&abs(n)===3)continue
     for(let t of signs){
      f.box(0xb2b3aa,u,y+4.118,z+1.196*t,1.797,.166,.512)
      f.box(light,u,y+4.026,z+1.196*t,1.667,.036,.421)
     }
    }
   }
   for(let k of signs)for(let pos of [3.711,11.421,18.214])for(let z of [8.326,15.548,18.763]){
    if(pos>18&&z>8.4)continue
    const u=pos*k
    f.box(y>3?0xdabb98:0xe9e4d7,u,y+2.146,z,.523,4.282,.524)
    f.box(y>3?walnut:0xb7bcab,u,y+.61,z,.541,1.211,.542)
    f.box(0x807965,u,y+.067,z,.593,.154,.586)
    solid(u,z,.569,.569,y-.041,y+4.044)
    shade(u,z,y,.963,.967,.48)
   }
  }
  f.box(0xccc7bb,-.464,E-.249,10.705,53.552,.234,36.288)
  kit.paint?.()
  f.box(0x8e9996,-.468,E-.041,10.695,53.646,.217,36.334)
  // Shelter, low vents, and short galvanized duct runs projecting above
  // the dining hall. No billboard or high roof from the replacement plan.
  for(let i of signs){
   const x=i*17.022
   f.box(0xa8b2b6,x,E+.441,-1.295,1.392,.711,11.892)
   duct(f,x,E+.107,5.071,3.225)
   for(let j=-2;j<=2;j++)f.box(0x858e90,x,E+.444,-1.295+j*2.248,1.428,.754,.135)
  }
  for(let k=-1;k<=1;k++){
   const x=k*11.369
   f.box(stone,x,E+.27,14.199,4.631,.516,9.832)
   f.box(0xa1b1b2,x,E+.548,14.199,4.531,.133,9.726)
   for(let j=-3;j<=3;j++)f.box(0x747f7e,x,E+.639,14.199+j*1.599,4.692,.07,.067)
  }
  const paths=signs.map(i=>[22.852,20.38,15.27,13.44,8.33,6.216].map(z=>f.p(i*20.1,z)))
  b.access={localFloor:true,coverage:f.rect(-.471,11.273,53.742,35.483),roof:H,
   entrances:paths.map(p=>p[0]),rampExit:paths[0].at(-1),paths,cell:.326}
  b.groundLinks=[
   [f.p(0,35.112),f.p(0,2.897)],
   [f.p(-30.768,2.897),f.p(30.337,2.897)],
   [f.p(-20.1,22.852),f.p(20.1,22.852)]]
 }
 // Low-cost instanced shells, side stretcher and two rails. The upper
 // refectory has loose stained plywood seats, the lower has paler tops.
 function setting(x,z,y,index){
  const up=y===H,tint=up?0xc6a16f:0xe1b17a
  // Use the side with the tray for readers. Pair a
  // conversation across the same width of the same four-seat setting.
  const pair=up?({22:12,69:15})[index]:({4:1,29:4,57:7})[index]
  const solo=up?({30:14,38:11,49:17,82:18,92:19})[index]:({15:0,36:3,60:6,69:9,43:10})[index]
  const place=pair??solo,side=index%13===4?-1:1
  shade(x,z,y,1.498,1.774,.471)
  solid(x,z,1.473,1.844,y-.08,y+.811)
  f.box(up?0xd3b182:0xf1ede5,x,y+.771,z,1.432,.053,.782)
  f.box(up?walnut:0xc4a078,x,y+.739,z,1.433,.021,.787)
  f.box(0x736e64,x,y+.664,z,1.294,.116,.152)
  for(let i of signs){
   const u=x+i*.392
   f.box(dark,u,y+.352,z,.095,.712,.116)
   f.box(steel,u,y+.056,z,.112,.094,.638)
   shade(u,z,y,.321,.527,.682)
   for(let t of signs){
    const Z=z+t*(.657+.052*random(index,t*i))
    const [px,pz]=f.p(u,Z)
    if(kit.scene?.isScene&&place!==undefined&&i===side&&(pair!==undefined||t===-side)){
     const slot=place+(t===side?1:0)
     ;(kit.diningSeats??=[]).push({slot,west:true,x:px,y,z:pz,yaw:f.a+(t<0?PI:0),read:solo!==undefined,depth:Math.abs(Z-z)})
    }
    kit.restPlaces?.push?.({type:'河西餐椅',x:px,z:pz,a:f.a+(t<0?PI:0),y,top:y+.46,width:.42,desk:true,
     work:{gap:Math.abs(Z-z)-.3935,top:y+.7975,bottom:y+.7285}})
   kit.batch?.(chair,room,px,y+.451,pz,1,.953,1,f.a+(t<0?PI:0),tint,'河西餐厅 · 曲木椅')
    f.box(0x515a5a,u,y+.338,Z,.342,.039,.044)
    for(let k of signs){
     f.box(charcoal,u+k*.163,y+.383,Z+t*.2,.025,.764,.029)
     f.box(charcoal,u+k*.163,y+.222,Z-t*.145,.026,.444,.026)
     f.box(charcoal,u+k*.163,y+.389,Z,.033,.028,.354)
    }
    if(!up){
     f.box(walnut,u,y+.708,Z+.241*t,.366,.063,.022)
     f.box(walnut,u,y+.558,Z+.209*t,.367,.037,.018)
    }
    shade(u,Z,y,.468,.518,.507)
   }
  }
  if(place!==undefined)lunch(f,x+side*.366,y+.798,z-side*.163,index,side===1?0:PI,place)
  if(pair!==undefined)lunch(f,x+side*.366,y+.798,z+side*.163,index+2,side===1?PI:0,place+1)
  if(index%5===3){
   f.box(0x7f735d,x,y+.857,z,.201,.119,.109)
   f.box(0xeeeade,x,y+.94,z,.129,.064,.018)
   f.box(0x495954,x,y+.867,z+.069,.136,.049,.013)
  }
 }
 const pieces=[0xa75231,0x6e8e38,0xd3994e,0xa98459,0xa35d26,0xd7a439,0xc0b85c,0x7f982a,0xd66c41,0xb3572b]
 function morsel(p,u,y,v,w,h,d,a,color){
  const [X,Z]=p.p(u,v)
  kit.batch?.(food,room,X,y,Z,w,h,d,a+p.a,color,'河西餐厅 · 菜肴')
 }
 const lunch=meals(kit,'河西餐厅 · 餐具',bounce)
 // Graphic panels use short category names. Stalls are populated from
 // the published count, without inventing prices, brands or daily offers.
 function menu(g,w,h,labels,upper){
  const W=w/labels.length
  g.textAlign='center';g.textBaseline='middle'
  g.fillStyle=upper?'#252924':'#eee4cf';g.fillRect(0,0,w,h)
  for(const [j,name] of labels.entries()){
   const c=(j+.5)*W,u=j*W+11
   g.fillStyle=upper?['#89422b','#295643','#824c29','#6c2924','#314946'][floor(j/3)]:'#f2ebd6'
   g.fillRect(u,6,W-22,h-12)
   g.strokeStyle=upper?'#d1b06a':'#b37453';g.lineWidth=2.4
   g.strokeRect(u+8,13,W-38,h-26)
   g.font=upper?'bold 58px "KaiTi","Microsoft YaHei"':'bold 54px "Microsoft YaHei"'
   g.fillStyle=upper?'#fff6d5':'#772e1e'
   g.fillText(name,c+24,h*.501,W-114)
   g.beginPath();g.arc(u+47,h*.504,24,0,PI*2);g.fill()
   g.fillStyle=upper?'#342923':'#fff5cf'
   g.font='700 26px "Arial"'
   g.fillText(String(j+1).padStart(2,'0'),u+47,h*.518)
  }
 }
 function serving(y){
  const up=y===H
  const names=up?['米线','石锅饭','铁板烧','风味面','现炒','水饺','自选快餐','拌饭','盖浇饭','砂锅','卤味','汤粉','馄饨','点心','甜品']:
    ['汤 粥','蒸 菜','时 蔬','小 炒','半 份 菜','家 常 菜','家 常 菜','荤 菜','米 饭','面 点','小 吃','餐 具']
  const n=names.length,length=49.098,w=length/n,v=-3.146
  const wood=up?0x725239:0x664532,lid=up?0xe1b479:0xf1e7d8
  f.box(up?0x776250:0xd6d6c7,0,y+2.045,-6.911,52.953,4.119,.498)
  f.box(up?0x353934:0xe9e1cc,0,y+3.107,v,length,.952,1.27)
  f.box(up?0x504638:0xcac9b3,0,y+3.862,v-.516,length,.684,2.264)
  solid(0,v-.598,length,2.947,y-.103,y+3.674)
  // Single row of illustrated signboards. One texture and draw per floor.
  sign(f,up?'风味档口':'一楼餐线',0,y+3.065,v+.646,length,.87,{
   width:4096,height:114,gain:.948,range:1,draw:(g,w,h)=>menu(g,w,h,names,up)})
  for(let j=0;j<n;j++){
   const x=(j+.5-n/2)*w,p=f.sub(x,v)
   p.box(wood,0,y+.454,0,w,.927,1.177)
   p.box(up?0xa87948:0x5c382a,0,y+.493,.591,w-.062,.671,.055)
   p.box(0x352d27,0,y+.076,.598,w,.125,.08)
   p.box(0xd6d7cc,0,y+.949,.076,w,.097,1.391)
   p.box(0xa4a095,0,y+.792,.791,w,.087,.329)
   p.box(steel,0,y+.839,.947,w,.057,.021)
   p.box(light,0,y+2.552,.426,w-.342,.057,.096)
   p.box(0x858c89,0,y+2.626,-.108,w,.092,1.526)
   p.box(casePane,0,y+2.026,.506,w-.163,1.084,.023)
   p.box(steel,0,y+1.482,.516,w,.049,.062)
   for(let s of signs){
    p.box(0x788382,(w/2-.044)*s,y+1.832,.457,.085,1.733,.138)
    p.box(0x858f8e,(w/2-.278)*s,y+.439,.644,.043,.691,.053)
   }
   p.box(0x9aadb0,0,y+.469,-2.967,w-.026,.943,1.06)
   p.box(steel,0,y+.953,-2.719,w,.095,1.443)
   p.box(0x444b46,0,y+2.062,-2.859,w-.026,.264,1.404)
   p.box(light,0,y+1.91,-2.531,w*.748,.036,.096)
   // A stack of trays, the display behind the service hatch and the card reader.
   detail(true)
   for(let k=0;k<6;k++){
    const u=(k-2.5)*.424
    p.box(0x859290,u,y+1.019,.004,.411,.092,.655)
    p.box(steel,u,y+1.07,.004,.411,.035,.662)
    p.box(pieces[(j+k)%10],u,y+1.097,.004,.365,.019,.596)
    for(let a=0;a<11;a++){
     const dx=random(j+k,a)*.271-.126,dz=random(k-a,j)*.516-.26
     morsel(p,u+dx,y+1.112+.014*(a%3),dz,.063,.043,.08,a*2.67,pieces[(j+k+(a%4===1?1:0))%10])
    }
   }
   const c=w*.317
   p.box(dark,c,y+1.213,.663,.063,.428,.069)
   p.box(0x373e3c,c,y+1.427,.677,.389,.259,.068)
   p.box(0xb0cdc1,c,y+1.422,.715,.354,.21,.024)
   p.box(0x396255,c-.028,y+1.472,.735,.243,.033,.006)
   p.box(0x313c3a,c,y+1.046,.688,.241,.111,.196)
   for(let a=0;a<7;a++)p.box(0xdad8c7,c-.374,y+1.004+a*.019,.628,.313,.015,.243)
   for(let s of signs){
    const u=s*.774
    p.box(0x636966,u,y+1.021,-2.476,.801,.08,.642)
    p.cyl(0xb2b7b2,u,y+1.248,-2.498,.266,.228,.383,14)
    p.cyl(steel,u,y+1.472,-2.49,.083,.293,.106,12)
    p.box(dark,u,y+1.381,-2.498,.693,.089,.063)
    p.box(coal,u,y+1.547,-2.498,.125,.073,.054)
   }
   detail(false)
   if(j%2||!up)shrub(p,-w*.404,y+1.019,.574,.502,j)
   shade(x,v+.94,y,w*.778,2.362,.347)
  }
  for(let t of signs){
   f.box(0xd3c8b5,t*25.139,y+1.977,-4.895,.929,4.11,4.291)
   solid(t*25.293,-4.762,2.017,4.672,y-.052,y+3.982)
  }
 }
 function led(){
  const p=f.sub(0,26.481,0,0,PI)
  const w=8.375,h=2.911,mid=H+2.242
  p.box(0x2c3534,0,H+2.111,0,w+.372,4.277,.32)
  p.box(0x131918,0,mid,.163,w+.169,h+.194,.253)
  p.box(0x504840,0,H+.367,.249,w+.456,.621,.751)
  for(let t of signs){
   p.box(0x242b2b,t*3.711,H+.339,.645,.709,.357,.064)
   p.box(0x222c2e,t*4.477,H+2.14,.012,.376,4.28,.604)
   for(let j=0;j<8;j++)p.box(0x5e645d,t*3.711,H+.201+j*.039,.683,.657,.011,.016)
   shrub(p,t*4.976,H,.566,1.516,t+4)
   p.box(light,t*4.452,H+1.956,.334,.071,3.574,.027)
  }
  solid(0,.1,9.271,1.211,H-.1,E-.16,p)
  // The still is a render of the same game, shared with the campus museum.
  const xyz=[],uv=[],filename='exhibit-lake.jpg',name='河西美食城 · 湖畔大屏'
  for(let [x,y]of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   xyz.push(...p.xyz([(x-.5)*w,mid+(y-.5)*h,.312]))
   uv.push(x,y)
  }
  if(kit.printBatch)return kit.printBatch(xyz,uv,name,filename)
  if(!kit.scene?.isScene||typeof document==='undefined')return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const m=new T.MeshBasicMaterial({map:tex(filename,true),toneMapped:false})
  m.name=name;m.color.multiplyScalar(1.466)
  const screen=new T.Mesh(g,m)
  screen.name=name;screen.castShadow=false
  kit.add(screen)
 }
 function bar(){
  const p=f.sub(-14.728,25.471,0,0,PI)
  const blue=0x21467a
  // The service gap between the counter and back bar is not a solid.
  // Keep the coarse hull only for clients without fixture geometry.
  solid(0,0,7.864,3.193,H-.067,H+3.323,p)
  ;(kit.meshFootprints??=new WeakSet()).add(b.collision.at(-1).poly)
  p.box(blue,0,H+1.967,-1.532,7.858,3.914,.191)
  p.box(0xe8e7dd,0,H+.472,-1.017,7.657,.964,.562)
  p.box(0x4c4942,0,H+1.024,-1.034,7.809,.09,.781)
  p.box(blue,0,H+.574,1.048,7.863,1.103,.778)
  p.box(white,0,H+1.093,1.068,8.012,.084,.894)
  p.box(0x98a2a6,0,H+.102,1.451,7.863,.191,.043)
  p.box(light,0,H+1.004,1.475,7.853,.033,.036)
  p.box(blue,0,H+3.477,1.05,8.035,.898,1.096)
  p.box(white,0,H+3.032,1.042,8.102,.053,1.157)
  p.box(light,0,H+2.982,1.412,7.837,.044,.185)
  p.sign('瑞 幸 咖 啡',0,H+3.471,1.617,2.975,.723,'#f4f9f9',null)
  for(let s of signs){
   p.box(blue,s*3.856,H+2.016,-.17,.213,4.002,2.719)
   p.box(white,s*3.077,H+1.581,-1.118,1.036,.999,.812)
   p.box(0x434c58,s*3.077,H+1.576,-.696,.864,.739,.093)
   p.box(0xdde4ea,s*1.921,H+2.427,-1.401,1.12,.736,.122)
   for(let j=0;j<6;j++)p.box(blue,s*1.921,H+2.69-j*.091,-1.329,.924,.034,.023)
   for(let k=0;k<5;k++){
    const u=s*(1.402+.244*k)
    p.cyl(k===2?blue:white,u,H+1.241,1.167,.072,.058,.212,10)
    p.cyl(0xd6d8cf,u,H+1.355,1.167,.082,.073,.028,10)
    p.box(k===2?white:blue,u,H+1.214,1.243,.069,.076,.011)
   }
  }
  p.box(0xb7c4c3,0,H+1.422,-.87,1.89,.733,.903)
  p.box(0x202b29,0,H+1.361,-.402,1.657,.468,.096)
  for(let u of [-.512,0,.512]){
   p.cyl(steel,u,H+1.397,-.238,.083,.059,.197,10)
   p.cyl(0x604b38,u,H+1.963,-.868,.179,.117,.357,9)
  }
  p.box(coal,-.63,H+1.286,1.071,.131,.303,.147)
  p.box(0x1f2e3d,-.629,H+1.543,1.133,.613,.407,.068)
  p.box(0x446e88,-.629,H+1.534,1.171,.546,.319,.029)
  p.box(white,.73,H+1.322,1.106,.446,.365,.391)
 }
 function recycle(x,y){
  const p=f.sub(x,26.637,0,0,PI)
  const w=5.233
  p.box(0x7e8986,0,y+.492,0,w,.991,1.187)
  p.box(steel,0,y+1.03,0,w+.023,.097,1.321)
  solid(0,0,w,1.341,y-.074,y+2.814,p)
  p.box(0x8a9287,0,y+1.672,-.624,w,1.197,.142)
  p.box(0x485e57,0,y+2.536,-.575,w,.639,.254)
  p.sign('餐 具 回 收',0,y+2.528,-.435,2.333,.487,'#f6f7d5',null)
  for(let i=-1;i<=1;i++){
   const u=i*1.638
   p.box(0x465158,u,y+.527,.613,1.38,.567,.051)
   p.box(0x282f32,u,y+1.089,.179,1.246,.023,.655)
   p.box(0x9eaba4,u,y+1.095,.149,1.103,.039,.552)
   for(let j=0;j<5;j++)p.box(0xdcded1,u-.239,y+1.14+.031*j,.246,.424,.026,.356)
   p.cyl(white,u+.33,y+1.225,.188,.139,.088,.221,12)
  }
 }
 function furnish(){
  kit.paint?.(room)
  for(let y of [G,H]){
   serving(y)
   let idx=y===G?0:17
   for(let i of signs){
    for(let v of [6.744,9.938,13.96,17.15,20.39,25.161]){
     for(let u of [2.32,5.08,7.8,11.41,14.16,16.762,23.928]){
      if(v>24&&((u<5.11)||(u>10&&u<17.61)))continue
      setting(u*i,v,y,idx++)
     }
    }
    for(let z of [5.481,12.39,21.88]){
     shrub(f,i*25.547,y,z,1.336,idx++)
     shade(i*25.547,z,y,.618,.613,.469)
    }
    if(y===G||i>0)recycle(i*14.119,y)
    shrub(f,i*7.637,y,27.754,1.661,idx++)
   }
   if(y===G){
    for(let i of signs){
     f.box(walnut,i*3.211,y+1.836,27.88,.436,3.694,.166)
     f.box(0x3d615c,i*3.211,y+1.82,27.768,.479,2.433,.116)
    }
   }
  }
  bar();led()
  kit.paint?.()
  courtFront()
 }
 function courtFront(){
  for(let i of signs){
   for(let k=0;k<3;k++){
    const x=i*(8.117+k*5.988)
    f.box(0x7d7f77,x,.079,33.164,.112,.013,8.19)
    f.box(0xcfc8b3,x-.142,.079,33.164,.089,.013,8.19)
   }
   for(let j=0;j<2;j++){
    const u=i*(15.988+j*6.172)
    f.box(0x7e8175,u,.254,30.261,5.427,.486,1.055)
    f.box(stone,u,.531,30.261,5.623,.108,1.123)
    f.box(0x514532,u,.588,30.261,5.334,.018,.869)
    for(let n=0;n<10;n++)shrub(f,u+(n-4.5)*.537,.608,30.261,.593+.253*random(n,j),n)
    solid(u,30.261,5.613,1.124,0,1.137)
   }
   for(let k=0;k<7;k++){
    const x=i*(5.19+k*2.516)
    f.box(0xe1e0d5,x,.063,58.436,.089,.018,4.966)
    if(k)f.box(0xdbddcf,x-i*1.258,.063,56.013,2.509,.021,.099)
   }
  }
  f.box(0x737672,0,.083,35.272,45.43,.021,.177)
  f.box(0xb8baa8,0,.082,35.553,45.43,.021,.137)
 }
 return (building,frame)=>{
  b=building;f=frame
  rear();facade();hall()
  furnish()
 }
}
