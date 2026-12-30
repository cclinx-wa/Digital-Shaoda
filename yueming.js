// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | ae95a2b0a9db96ae
// South side of the Yueqiao lawn. The north steps and the tiled return
// use V14. Inside, the spacing is a walking model informed by the school
// photographs of the recital room and the 2019 description of the studios.
import * as T from './three.module.js'
import {glazing,indoorFinish,tube,plantPot} from './rooms.js'

const {PI,cos,sin,round}=Math
const pair=[-1,1],ink=0x2b3031,alloy=0x848882,brass=0xb59960,pearl=0xe6e3d9
const tea=0x81523c,ivory=0xede9d8,edge=0x3e4142,coal=0x212426,walnut=0x5e382a

// A silent stage prop. Instruments and stools are drawn at world scale.
function piano(p,y,grand,detail){
 const w=1.53,b=0x151719,lacquer=0x252221
 p.box(b,0,y+.689,-.112,w,.157,.594)
 p.box(lacquer,0,y+.603,.157,w,.068,.081)
 for(const s of pair){
  const x=s*.717
  p.box(b,x,y+.779,.059,.096,.187,.293)
  p.box(b,x,y+.354,.113,.078,.517,.081)
  p.box(b,x,y+.552,.088,.099,.107,.146)
  p.box(brass,x,y+.078,.114,.064,.073,.068)
  p.cyl(edge,x,y+.031,.114,.054,.05,.053)
  const seat=grand?.914:.352
  for(const front of [-.137,.137])p.box(walnut,x*.35,y+.231,seat+front,.038,.408,.038)
 }
 const seat=grand?.914:.352
 p.box(b,0,y+.415,seat,.591,.066,.367)
 p.box(0x442f29,0,y+.468,seat,.614,.061,.381)
 p.box(b,0,y+.868,-.135,1.504,.168,.105)
 p.box(brass,0,y+.846,-.075,.136,.017,.012)
 p.box(b,0,y+.314,-.227,.162,.521,.068)
 p.box(brass,0,y+.101,-.196,.217,.092,.174)
 for(const x of [-.067,0,.067])p.box(brass,x,y+.073,-.054,.037,.034,.212)
 p.box(b,0,y+1.055,-.231,.764,.256,.039)
 p.box(0x3e322e,0,y+.931,-.19,.787,.031,.134)
 p.box(ivory,0,y+.763,.046,1.342,.037,.236)
 detail(true)
 for(let j=0;j<=51;j++){
  const x=(j-25.5)*.02576
  if(j!==0)p.box(0x5e5852,x-.0129,y+.784,.046,.0013,.007,.229)
  if(j<51&&![1,4].includes((j+2)%7))p.box(b,x+.0129,y+.794,.002,.0146,.032,.146)
 }
 detail(false)
 if(!grand){
  p.box(b,0,y+.594,-.326,1.493,1.151,.322)
  p.box(lacquer,0,y+1.192,-.284,1.566,.072,.471)
  for(const s of pair)p.box(b,s*.69,y+.049,-.128,.106,.082,.651)
  return
 }
 // Arc of the rim is sampled once in plan, then extruded.
 const rim=[[-.758,-.298],[.757,-.298],[.756,-.81],[.711,-.962],[.591,-1.033],
  [.396,-1.129],[.274,-1.247],[.187,-1.433],[.112,-1.69],[.024,-1.84],
  [-.104,-1.955],[-.311,-2.003],[-.54,-1.969],[-.687,-1.86],[-.759,-1.619]]
 p.surface(0x92632f,rim,y+.874)
 for(let i=0;i<rim.length;i++){
  const [x,z]=rim[i],[X,Z]=rim[(i+1)%rim.length]
  p.beam(lacquer,[x,y+.765,z],[X,y+.765,Z],.041,.292)
  p.beam(b,[x,y+.939,z],[X,y+.939,Z],.054,.058)
  p.beam(brass,[x,y+.904,z],[X,y+.904,Z],.009,.007)
 }
 for(let j=0;j<33;j++){
  const x=-.672+.042*j
  p.beam(0xb5a078,[x,y+.883,-.322],[x*.751-.083,y+.883,-1.144+.85*x],.005)
 }
 // Raised hinged lid, including the thin polished edge and the prop.
 const lid=([x,z],a)=>[x*.796-.15,y+.974+(.756-x)*.598+a,z]
 for(let j=1;j<rim.length-1;j++){
  const tri=[rim[0],rim[j],rim[j+1]]
  p.face(b,tri.map(q=>lid(q,.04)),[.598,.797,0])
  p.face(lacquer,tri.reverse().map(q=>lid(q,0)),[-.598,-.797,0])
 }
 for(let i=0;i<rim.length;i++){
  const a=rim[i],c=rim[(i+1)%rim.length]
  p.face(ink,[lid(a,0),lid(a,.04),lid(c,.04),lid(c,0)])
 }
 p.beam(lacquer,[-.72,y+.914,-.64],[-.477,y+1.605,-.663],.031)
 p.box(b,-.396,y+.377,-1.707,.086,.63,.083)
 p.cyl(brass,-.396,y+.044,-1.707,.057,.048,.088)
}

// A common upholstered profile, with the slipcover pulled over the curve.
// No heavyweight modifier mesh or per-chair lights in the repeated rows.
function cushions(){
 const shape=rings=>{
  const a=[],idx=[],n=rings.length
  for(let i=0;i<n;i++){
   const [z,y,w]=rings[i],p=i*2,q=(i+1)%n*2
   a.push(-w,y,z,w,y,z)
   idx.push(p,p+1,q,q,p+1,q+1)
  }
  const ends=T.ShapeUtils.triangulateShape(rings.map(([z,y])=>new T.Vector2(z,y)),[])
  for(let s of pair){
   const k=a.length/3
   for(const [z,y,w]of rings)a.push(w*s,y,z)
   for(const [a,b,c]of ends)idx.push(k+a,k+(s<0?b:c),k+(s<0?c:b))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(a,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.userData.distScale=.548
  return g
 }
 return [
  shape([[-.145,.353,.224],[.189,.353,.239],[.242,.369,.238],[.26,.409,.23],
   [.237,.472,.239],[.181,.481,.25],[.017,.46,.258],[-.068,.469,.26],
   [-.079,.605,.264],[-.118,.853,.245],[-.216,.852,.258],
   [-.175,.489,.267],[-.174,.389,.241]]),
  shape([[-.229,.798,.264],[-.087,.814,.256],[-.112,.951,.254],[-.137,1.069,.247],
   [-.15,1.099,.218],[-.179,1.112,.168],[-.221,1.109,.178],[-.253,1.09,.238],
   [-.269,1.047,.248],[-.256,.898,.257]]),
  shape([[-.178,.583,.038],[.175,.583,.036],[.21,.602,.037],[.225,.622,.029],
   [.195,.644,.032],[-.131,.659,.039],[-.17,.637,.041]])]
}

export function yueMing(b,kit,{Frame,block,finish,detail,slab,threshold,door,acUnit,duct}){
 const [x,z]=b.forecourt,lobby=new Frame({x,z,a:PI}),hall=new Frame({x:410.06,z:-627.48})
 const y=.573,stone=0xa6a29a,pane=glazing(kit),led=tube(kit)
 const interior=indoorFinish(kit,'月明木饰面',`{
  vec2 local=sxP.xz-vec2(410.06,-627.48);
  float wallDist=min(9.29-abs(local.x+.279),min(local.y,24.367-local.y));
  float h=sxP.y;
  float dy=abs(sxP.z+605.83);
  float stage=1.-smoothstep(3.6,6.,dy);
  float light=.139+.267*stage+.038*sxNight+.054*max(0.,sxN.y);
  float facing=clamp(.32+.59*abs(sxN.y)-.24*sxN.x,.0,1.);
  float pool=pow(.5+.5*cos((local.y-1.613)*2.046),1.733);
  float perimeter=smoothstep(-.3,1.452,wallDist)*smoothstep(.43,1.22,h)*(1.-smoothstep(5.592,7.34,h));
  float dim=smoothstep(.01,.15,abs(local.y));
  float wood=sin(sxP.y*144.+.43*sin(sxP.y*69.+1.43*sxP.z));
  light*=.93+.063*wood;
  light+=.16*stage*pow(.5+.5*sin(local.x*2.19),2.);
  outgoingLight*=vec3(.783,.763,.746);
  float accent=pow(.5+.5*cos((sxP.x-410.06)*2.32),1.7);
  outgoingLight+=diffuseColor.rgb*vec3(1.,.936,.83)*(light+.077*pool+.081*accent*facing);
  outgoingLight*=.597+.25*perimeter+.093*facing+.079*dim;
  float foot=1.-smoothstep(.552,.937,h);
  float row=step(.62,abs(local.x))*step(abs(local.x),7.816)*step(3.,local.y)*step(local.y,16.39);
  outgoingLight*=1.-.423*row*foot;
  outgoingLight+=vec3(.031,.021,.014)*(1.-dim);
 }`)
 const limestone=finish('concrete','月明灰色门套',2.418,`{
  vec2 a=vec2(abs(sxN.x)>.51?sxP.z:sxP.x,sxP.y);
  vec2 q=a/vec2(1.713,.881),d=abs(fract(q+.5)-.5),w=fwidth(q);
  vec2 bar=1.-smoothstep(vec2(.001),vec2(.003)+.53*w,d);
  float h=fract(sin(dot(floor(q),vec2(.794,17.24)))*1884.);
  diffuseColor.rgb=(.628*diffuse+.531*diffuseColor.rgb)*(1.-.097*h-.215*max(bar.x,bar.y));
 }`,0x9d9990)
 const floor=finish('stone','月明门厅地砖',3.12,`{
  vec2 q=(sxP.xz-vec2(402.67,-632.14))/.819;
  vec2 d=abs(fract(q+.5)-.5);
  float tile=1.-smoothstep(.001,.004+.43*length(fwidth(q)),min(d.x,d.y));
  diffuseColor.rgb=(diffuse*.756+.413*diffuseColor.rgb)*(1.-.357*tile);
 }`,0xd6caba)
 const solid=(p,u,v,w,d,top,bottom=-.19)=>block(b,p,u,v,w,d,bottom,top)
 function wall(p,m,u,v,w,d,top,base=0){
  p.box(m,u,(base+top)/2,v,w,top-base,d)
  solid(p,u,v,w,d,top,base)
 }
 function glazed(p,u,v,w,h,base,count,transom=true){
  for(let i=0;i<count;i++){
   const x=u+w*((i+.5)/count-.5)
   p.box(pane,x,base+h*.5,v,w/count-.048,h,.062)
   p.box(alloy,x-w/count*.5,base+h*.5,v,.055,h,.118)
  }
  p.box(alloy,u+w/2,base+h*.5,v,.069,h,.14)
  for(const a of transom?[0,.672,1]:[0,1])p.box(alloy,u,base+h*a,v,w,.063,.137)
  solid(p,u,v,w,.127,base+h,base)
 }
 const down=(p,u,h,v,r=.104)=>{
  p.cyl(ink,u,h,v,r+.025,r+.025,.033,12)
  p.cyl(led,u,h-.016,v,r,r,.025,12)
 }
 function face(){
  const f=lobby
  // Old upper return and the middle key. The high centre stands proud
  // of both recessed wings and supports the raised lettering.
  for(let s of pair){
   const wing=f.sub(12.832*s,-2.827)
   // The two ground-floor archive rooms and four studios keep their
   // original window rhythm. The west return now meets the existing stair.
   wall(wing,pearl,0,-.662,6.786,2.332,y-.164)
   wall(wing,pearl,0,-.662,6.786,2.332,9.138,7.613)
   wall(wing,pearl,0,-1.792,6.786,.128,4.797,y)
   wall(wing,pearl,s*3.325,-.662,.136,2.332,7.613,y)
   wall(wing,pearl,0,.501,6.786,.183,1.555,y)
   wall(wing,pearl,0,.501,6.786,.183,4.83,3.525)
   wing.box(0x865f44,-s*.96,4.838,-.648,8.698,.104,2.33)
   wing.box(pearl,0,7.585,-.689,6.679,.092,2.423)
   const rear=(a,b,base=4.829)=>wall(wing,pearl,.5*(a+b),-1.78,b-a,.108,7.613,base)
   if(s>0){
    rear(-3.393,-3.232)
    rear(-3.232,-2.013,7.147)
    rear(-2.013,3.393)
   }else rear(-3.393,3.393)
   // Centre partition has a real door towards the windows.
   wall(wing,pearl,0,-1.264,.121,1.126,7.613,4.881)
   wall(wing,pearl,0,.446,.121,.119,7.613,4.881)
   wall(wing,pearl,0,-.641,.121,2.256,7.613,7.123)
   for(let j of [-1,0,1]){
    wing.box(pearl,j*2.827,4.558,.501,j===0?1.517:1.127,6.008,.183)
   }
   // Inferred shelving for scores and documents. Bindings lie inside
   // the plinth rather than merging with the original masonry.
   const shelf=wing.sub(s*2.829,-.707,0,0,-s*PI*.5)
   kit.paint?.(interior)
   shelf.box(walnut,0,1.693,-.207,1.549,2.21,.049)
   for(const j of pair)shelf.box(walnut,j*.778,1.693,0,.055,2.226,.459)
   for(let k=0;k<6;k++){
    const h=.625+.427*k
    shelf.box(tea,0,h,.006,1.521,.047,.428)
    if(k===5)break
    for(let t=0;t<10;t++){
     const a=(t-4.5)*.142,H=.285+.07*sin(2*t+.741*k)**2
     shelf.box([0xa88c66,0x38565d,0x925349,0x56555d][(k+t)%4],a,h+.024+.5*H,.027,.129,H,.304)
     shelf.box(ivory,a,h+.229,.18,.081,.077,.007)
    }
   }
   down(wing,0,4.767,-.649)
   kit.paint?.(null)
   wing.box(0xbebfb5,0,9.14,-.647,6.942,.152,2.451)
   for(let j of pair){
    const x=j*1.513
    for(let h of [2.54,6.364]){
     if(h>5){
      wing.box(pearl,x,5.107,.506,1.538,.589,.181)
      wing.box(pearl,x,7.508,.506,1.538,.356,.181)
      wing.box(pane,x,h,.594,1.526,1.97,.066)
      kit.paint?.(interior)
      const u=s===1&&j===-1?-1.156:x
      piano(wing.sub(u,-1.156),4.881,false,detail)
      wing.box(0xc0a06d,x+.622,6.77,-1.699,.679,.686,.058)
      wing.box(0x463b2f,x+.633,6.758,-1.655,.028,.487,.052)
      wing.box(led,x,7.506,-.443,1.211,.061,.184)
      kit.paint?.(null)
     }else{
      wing.box(pane,x,h,.594,1.526,1.97,.066)
     }
     wing.box(ink,x,h,.657,.059,2.02,.116)
     wing.box(ink,x,h+.465,.663,1.568,.066,.093)
     wing.box(0xacaba1,x,h-.988,.666,1.732,.102,.294)
    }
   }
   f.box(0xded9cc,12.818*s,.858,-2.301,6.827,1.342,.134)
  }
  // A raised passage links both pairs of rooms, behind the stone
  // fascia. The two short flights and their landing slabs are in floorPlans.
  wall(f,pearl,0,-3.248,18.942,2.817,9.63,8.164)
  wall(f,pearl,0,-4.601,18.942,.122,8.164,4.81)
  wall(f,pearl,0,-2.119,18.942,.551,8.164,6.51)
  f.box(0xc0bfb4,0,9.655,-3.249,19.064,.19,2.951)
  f.box(limestone,0,5.72,-1.106,19.438,1.424,2.491)
  f.box(0xa39d91,0,6.454,-1.012,19.602,.136,2.801)
  solid(f,0,-1.106,19.4,2.491,6.56,5.011)
  for(const x of [-5,0,5])down(f,x,8.14,-3.42,.143)
  for(let s of pair){
   // Doors into both ground floor rooms, with a free headroom of 2.293 m.
   wall(f,limestone,9.169*s,-1.028,1.148,2.867,4.772)
   wall(f,limestone,9.169*s,-4.252,1.148,.831,4.772)
   wall(f,limestone,9.169*s,-3.149,1.148,1.375,4.772,2.866)
   const frame=f.sub(s*7.526,-3.40,0,0,s*PI*.5)
   wall(frame,pearl,-.895*s,0,.328,.126,8.164,4.881)
   wall(frame,pearl,.985*s,0,.508,.126,8.164,4.881)
   wall(frame,pearl,0,0,1.462,.126,8.164,7.698)
   f.box(0xb9b2a4,9.17*s,.562,.261,1.389,.988,.431)
   wall(f,0xdbd6cb,5.274*s,-1.314,.571,.847,5.133)
   f.box(0xf3efe8,5.272*s,2.783,-.834,.527,4.37,.111)
   f.box(limestone,5.266*s,.942,-.829,.648,.747,.266)
   glazed(f,s*7.08,-1.764,3.047,4.452,y,3)
   glazed(f,s*3.738,-1.745,2.467,4.452,y,2)
   f.box(0x828685,s*3.718,1.604,-1.681,2.418,.064,.033)
   for(let i=0;i<2;i++){
    const a=s*(6.052+1.73*i)
    f.box(pearl,a,7.834,-1.816,.942,.928,.119)
    for(let j=-4;j<=4;j++)f.box(0x929086,a,7.811+j*.079,-1.737,.806,.032,.052)
   }
   const u=s*5.617
   f.box(limestone,u,.362,.689,.586,.763,2.82)
   f.box(0x8e897f,u,.779,.687,.669,.12,2.884)
   solid(f,u,.689,.612,2.812,.848)
  }
  door(b,f.sub(0,-1.798),5.007,4.436,y,3.048)
  f.box(0xbcaf95,0,8.931,-1.746,1.17,1.162,.287)
  for(let i=0;i<8;i++){
   const a=i*PI*.25
   f.box(0x776754,cos(a)*.415,8.923+sin(a)*.419,-1.57,.158,.146,.112)
  }
  f.cyl(0x8a724c,0,8.931,-1.556,.154,.144,.312,10)
  f.box(0x41423f,0,6.557,.176,8.833,.078,.094)
  for(let j=-2;j<=2;j++)f.box(0x3b3c36,j*1.797,6.748,.189,.029,.461,.066)
  f.sign('月  明  音  乐  楼',0,7.083,.298,8.882,1.157,'#272622',null)
  f.box(0xc4bdb1,0,5.186,-.123,10.651,.421,1.012)
  for(let j=-5;j<=5;j++)down(f,j*1.534,4.994,-.639,.078)
  threshold(f,10.66,2.157,.049,y,4,.383)
  slab(f,0,-2.018,17.658,5.286,y,floor)
  f.box(0x4b514e,0,y+.011,-1.191,5.436,.024,.928)
  for(let i=-4;i<=4;i++)f.box(0x686762,0,y+.029,-1.195+.093*i,5.274,.014,.029)
  // Full-height vestibule. Clear crossing from the front door to the
  // offset rear pair. No simulated windows are used inside this space.
  kit.paint?.(interior)
  f.box(0xdfdacf,0,5.092,-3.18,14.986,.116,2.929)
  for(let s of pair)f.box(0xdfdacf,8.487*s,4.754,-3.18,1.989,.121,2.929)
  f.box(0x6c4632,2.72,2.612,-4.558,12.106,4.076,.128)
  f.box(0xd0c6b4,2.617,2.733,-4.471,6.847,2.537,.068)
  for(let j=-27;j<=27;j++){
   const a=j*.106,freq=sin(.27*j),size=.495+.552*freq*freq+.496*sin(j*.417+.36)
   f.box(j%6===2?0xa16034:0x6a4933,2.667+a,2.742,-4.409,.064,.293+size,.092)
  }
  for(let j=-4;j<=4;j++)down(f,j*1.788,5.042,-3.126,.081)
  for(let s of pair){
   f.box(0xa48b60,4.816*s,.577,-2.577,.039,.015,3.995)
   f.box(0x504943,4.816*s+.122,.577,-2.577,.088,.021,3.995)
  }
  const bench=f.sub(2.689,-3.862)
  kit.restPlaces?.push?.({type:'月明楼长椅',x:bench.x,z:bench.z,a:bench.a,y,top:y+.5025,width:3.551,both:true})
  bench.box(0x514539,0,y+.228,0,3.386,.406,.453)
  bench.box(0x8e4e32,0,y+.449,0,3.551,.107,.552)
  solid(bench,0,0,3.53,.544,1.116)
  kit.paint?.(null)
  for(let u of [7.852,-4.527]){
   f.cyl(0x5c4840,u,y+.031,-4.014,.211,.234,.062)
   f.cyl(0x967454,u,y+.275,-4.014,.277,.188,.451)
   f.cyl(0xc3aa88,u,y+.487,-4.014,.293,.294,.087)
   f.cyl(0x534233,u,y+.531,-4.014,.265,.265,.018)
   plantPot(kit,f,u,y+.536,-4.014,1.824,0x41632e,true,.131*u)
   solid(f,u,-4.014,.497,.497,2.2)
  }
 }
 function room(){
  const p=hall
  // Existing west and rear wings form two of the enclosing walls.
  wall(p,pearl,5.704,.098,9.252,.238,8.44)
  wall(p,pearl,-6.832,.098,6.982,.238,8.44)
  wall(p,walnut,-1.131,.091,4.43,.273,8.44,3.563)
  door(b,p.sub(-1.13,.166,0,0,PI),4.417,3.024,y,2.588)
  wall(p,0xe0d9ce,9.873,12.805,.914,25.61,8.792)
  wall(p,0xd5cfc4,-10.136,12.805,.381,25.61,8.51)
  wall(p,0xe5e1d7,0,25.391,20.66,.438,8.55)
  wall(p,pearl,0,12.805,20.66,25.61,13.18,8.352)
  // Street face. The upper rooms run along the east return.
  const east=p.sub(10.33,12.805,25.61,0,PI*.5)
  east.box(0xb48e70,0,.648,.034,25.613,1.329,.138)
  for(let j=0;j<9;j++){
   const u=(j-4)*2.763
   for(const h of [2.846,6.821,10.711]){
    const high=h>9
    const H=high?1.832:.827,W=high?1.672:2.27
    east.box(0x8f8679,u,h,.087,W+.164,H+.188,.147)
    if(high){
     kit.roomFace?.(east.a)
     east.box(j%3?'glass':'lit',u,h,.172,W,H,.068)
     kit.roomFace?.(null)
    }else east.box(0x3f4b4c,u,h,.173,W,H,.072)
    east.box(0x8b8982,u,h,.239,.046,H,.062)
    east.box(0xaca798,u,h-H/2,.223,W+.235,.094,.396)
   }
   acUnit(east,u,1.366,.403,.896)
   if(j%2===0)acUnit(east,u+1.099,10.215,.381,.827)
  }
  for(let j=0;j<36;j++)east.box(0xb6b1a7,0,1.421+j*.302,.021,25.63,.014,.049)
  p.box(0x804534,0,12.879,12.805,21.604,.743,26.892)
  p.box(0x9d9e96,0,13.297,12.805,21.813,.136,26.977)
  for(let j=-8;j<=8;j++)p.box(0x82867f,1.217*j,13.361,12.805,.054,.048,26.811)
  for(const k of pair){
   p.box(0x5a5853,10.699*k,13.411,12.805,.294,.146,26.831)
   p.box(0x5a5853,0,13.407,12.805+13.351*k,21.745,.137,.179)
  }
  for(let i=0;i<3;i++)duct(p,6.226,13.36,5.35+i*3.019)
  {
   const f=p.sub(4.407,-.028,5.014,0,PI)
   for(let i=0;i<3;i++){
    const a=i*2.047-2.471
    kit.roomFace?.(f.a)
    f.box('glass',a,10.941,.046,1.19,1.92,.066)
    kit.roomFace?.(null)
    f.box(ink,a,10.947,.104,.062,1.99,.058)
    f.box(0x908e84,a,10.027,.102,1.472,.139,.26)
   }
  }
  kit.paint?.(interior)
  const woodFloor=finish('stone','月明木地板',1.423,`{
    vec2 q=sxP.xz-vec2(410.06,-627.48);
    float h=sxP.y;
    vec2 d=q/vec2(1.852,.173);
    d.x+=floor(d.y)*.411;
    vec2 w=abs(fract(d+.5)-.5);
    float seam=1.-smoothstep(.0004,.0018+.54*length(fwidth(q)),min(w.x*1.852,w.y*.173));
    float tint=fract(sin(dot(floor(d),vec2(.5721,17.321)))*12338.);
    diffuseColor.rgb=mix(diffuse*.762,diffuseColor.rgb*1.722,.276)*(.94+.158*tint-.326*seam);
    diffuseColor.rgb*=1.+sin(q.y*276.+2.77*sin(.863*q.x+q.y*.729))*.027;
   }`,0xb97a4c)
  const boards=indoorFinish(kit,'舞台木板',`{
    vec2 q=sxP.xz-vec2(410.06,-627.48);
    float carpet=1.-smoothstep(17.7,19.,q.y);
    float edge=min(9.037-abs(q.x),min(q.y,24.181-q.y));
    float wash=smoothstep(-.518,1.47,edge);
    float side=pow(.5+.5*cos(.917*q.x),1.99);
    float broad=pow(.5+.5*cos(1.614*(q.y-21.2)),1.499);
    float light=(.164+.401*(1.-carpet)+.098*sxNight)+.147*side*broad;
    vec2 body=q-vec2(-2.018,21.97);
    vec2 stool=q-vec2(-.491,21.872);
    float occlusion=exp(-dot(body,body*vec2(1.62,2.95)))+.814*exp(-dot(stool,stool*vec2(23.,14.)));
    float seats=smoothstep(.787,1.67,abs(q.x))*(1.-smoothstep(6.588,7.986,abs(q.x)))*smoothstep(2.17,3.58,q.y)*(1.-smoothstep(15.97,16.896,q.y));
    outgoingLight+=diffuseColor.rgb*vec3(1.,.907,.772)*light;
    outgoingLight*=(.57+.43*wash)*(1.-.676*occlusion-.55*seats);
   }`,woodFloor)
  slab(p,0,12.782,19.67,25.617,y,boards)
  p.box(0x705143,0,y+.006,9.756,2.019,.012,18.226)
  for(let s of pair){
   p.box(walnut,s*8.672-.189,y+.008,9.475,1.497,.019,18.509)
   p.box(0xb99c7a,s*1.028,y+.015,9.755,.033,.013,18.327)
   const t=p.sub(s*9.54-.265,12.485,22,0,-s*PI*.5)
   t.box(0x6a4430,0,3.36,0,24.61,5.624,.329)
   for(let j=-13;j<=13;j++){
    const u=j*.89
    t.box(j%3===0?0x976645:0xa57555,u,2.477,.202,.857,3.83,.204)
    t.box(0x7e5037,u,1.204,.318,.861,1.261,.063)
    for(let i=0;i<2;i++)t.box(0xb99c6c,u,2.611+i*1.741,.321,.851,.022,.051)
    if((j+1)%5===0){
     t.box(brass,u,2.872,.371,.484,.451,.194)
     t.box(led,u,2.869,.481,.344,.354,.107)
     t.box(0x885739,u,2.875,.537,.112,.504,.058)
    }
   }
   t.box(0x483027,0,4.702,.24,24.61,.622,.106)
   t.box(0xdbcbb1,0,5.748,.21,24.61,1.481,.196)
   t.box(led,0,5.063,.36,24.61,.043,.049)
   solid(t,0,.234,24.65,.196,5.99)
  }
  // High timber diffusers above the entry reflect the same grid as the walls.
  for(let j=-21;j<=21;j++){
   const u=.424*j-.228
   p.box(j%3===0?0x936443:0x845936,u,4.884,.281,.396,2.692,.144)
   if(Math.abs(u+1.131)>2.686){
    p.box(0x85624b,u,2.061,.287,.398,2.979,.146)
    p.box(0x654331,u,1.151,.369,.398,1.121,.041)
   }
  }
  for(let i=-4;i<=4;i++)p.box(0x6c422d,-1.173,4.281+.134*i,.398,5.314,.081,.067)
  p.box(0x263e34,-1.13,3.32,.453,.82,.289,.092)
  p.sign('出 口',-1.13,3.315,.508,.687,.265,'#9cebc6',null)
  for(let i=0;i<8;i++){
   const v=1.613+i*3.07,h=6.572+.096*i
   p.box(0xe6dcca,0,h,v,18.604,.351,2.981)
   p.box(led,0,h-.173,v+1.411,16.902,.038,.045)
   for(let j=-3;j<=3;j++)down(p,j*2.379,h-.179,v,.104)
  }
  // Eleven rows of pale upholstered seats. Three aisles, a transverse
  // passage and the front steps stay clear. Individual arms share a post.
  const [seat,cover,arm]=cushions()
  for(let i=0;i<11;i++)for(let s of pair){
   const v=3.473+1.15*i+(i>=5?.938:0)
   solid(p,s*4.239,v,6.205,.688,y+1.169)
   p.box(0x4b4037,s*4.239,y+.251,v,6.117,.104,.093)
   for(let j=0;j<=10;j++){
    const x=s*(1.492+j*.612)
    const [U,Z]=p.p(x,v),ax=U-s*.304
    const cloth=(i*7+j*13)%9===0?0xbdbeba:0xdadbd4
    const use=g=>kit.batch?.(g,interior,U,y,Z,1,1,1,0,g===cover?cloth:0x722d2f,'月明 · 排椅')
    if(j<10){
     use(seat);use(cover)
     p.box(0x5d322c,x,y+.796,v-.229,.431,.027,.029)
    }
    kit.batch?.(arm,interior,ax,y,Z,1,1,1,0,0x54372c,'月明 · 排椅')
    p.box(0x382e29,x-s*.304,y+.305,v,.062,.567,.113)
    p.box(0x543832,x-s*.304,y+.051,v,.109,.081,.372)
   }
  }
  // Red curtains from the archival images, without event banners.
  const deck=y+.589
  slab(p,0,21.978,17.673,6.172,deck,boards)
  p.box(0xc7925f,0,deck-.029,18.903,17.698,.102,.143)
  p.box(walnut,0,y+.066,18.892,17.64,.091,.052)
  for(let j=0;j<3;j++){
   for(let u of [-6.92,0,6.92]){
    const q=j===0?2.581:2.567
    slab(p,u,17.882+j*.408,q,.411,y+(j+1)*.147,0x905d3b,y-.021)
    p.box(0xdfb681,u,y+(j+1)*.147-.042,17.681+j*.408,q,.059,.044)
   }
  }
  for(let s of pair)solid(p,s*3.47,18.964,4.29,.167,deck+.04)
  for(let i=0;i<136;i++){
   const u=(i-67.5)*.127
   p.box([0x421321,0x58202c,0x76242e,0x68212a][i%4],u,3.951,24.49+.079*cos(i*1.57),.147,5.957,.189)
  }
  solid(p,0,24.521,17.7,.503,7.419)
  for(let s of pair){
   for(let j=-8;j<=8;j++)p.box((j+9)%3===1?0x86212c:0x5e121b,s*7.796+j*.153,3.984,20.962+.086*sin(j*2.237),.181,5.756,.394)
   solid(p,s*7.79,20.967,2.717,.517,6.752)
   for(let j=0;j<7;j++)p.box(0x3f2220,s*8.759,3.882,21.189+j*.478,.284,5.498,.611)
   p.box(ink,s*8.119,4.117,20.392,.714,1.177,.622)
   p.box(0x141316,s*8.116,4.117,20.072,.656,1.111,.047)
   for(let j=-3;j<=3;j++)p.box(0x434142,8.116*s+j*.081,4.119,20.046,.012,1.081,.012)
  }
  p.box(0x70202a,0,6.213,20.806,17.513,.966,.416)
  for(let j=-44;j<=44;j++)p.box(j%2?0x872935:0x942734,j*.187,6.219,20.551,.126,.96,.081)
  p.box(0xe6dbcf,0,6.78,19.846,17.619,.297,2.16)
  for(let j=-6;j<=6;j++)down(p,j*1.287,6.604,19.523)
  const pianoFrame=p.sub(-1.414,21.943,0,0,PI/2+.087)
  piano(pianoFrame,deck,true,detail)
  solid(pianoFrame,0,-.861,1.451,2.052,deck+1.337)
  solid(pianoFrame,0,.912,.632,.437,deck+.527)
  kit.paint?.(null)
 }
 face()
 room()
 kit.yueMing={entrance:lobby.p(0,-1.7),inner:hall.p(-1.13,.089),seats:220,studios:4,deck:y+.589}
}
