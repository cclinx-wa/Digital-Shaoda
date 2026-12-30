// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 7aab8ff13b5cf837
// 南山餐厅. Coordinates are in metres measured along the east front,
// increasing north from the south gable. Eave break points follow V01/05,
// the square, returning flights and five southern folds follow V08/13 and
// the user's four entrance views. Dimensions remain estimates. See review.
import * as T from './three.module.js'
import {meals} from './tableware.js'
import {chairShell,plantPot,entranceLeaves,glazing,indoorFinish,tube} from './rooms.js'
const {PI,sin,cos,ceil,round,hypot,abs,min,max,atan2}=Math
const ink=0x30383e,coal=0x232a31,alloy=0x637073,pearl=0xd6d4ca
const birch=0xb78a62,steel=0xa9b1b2
const H=5.26,G=.476,S=.088,B=(H+S)*.5,side=[-1,1]
const hallBounce=`
float u=955.-sxP.z;
float v=sxP.x+20.;
float ceiling=step(5.13,sxP.y);
float altitude=sxP.y-mix(.476,5.26,ceiling);
float hood=u<62.?-12.62:(u<105.?-9.62:-7.412);
float envelope=1.-smoothstep(hood-.8,hood+1.2,v);
float along=cos((u-.438)*1.02935);
float across=cos((v+14.83)*1.3924);
float localGlow=.58+.143*along+.083*across+.042*along*across;
float up=clamp(.72+.24*sxN.y,0.,1.);
float ambientOcclusion=.69+.31*smoothstep(-.05,.39,altitude);
float spill=(1.-smoothstep(hood+.61,hood+6.,v))*(.16+.81*sxNight);
vec3 bounce=diffuseColor.rgb*ambientOcclusion*up*vec3(1.,.871,.723);
outgoingLight*=mix(1.,.68,envelope);
outgoingLight+=bounce*(envelope*(.139+.044*altitude+localGlow*(.151+.541*sxNight))+spill*.237);
float streetEye=smoothstep(hood-1.46,hood+4.61,cameraPosition.x+20.);
float inShade=streetEye*(1.-sxNight)*(.96-.026*ceiling);
outgoingLight*=1.-inShade*envelope*.889;
`
export function diningHalls(kit,{Frame,finish,detail,seedOf}){
 const molded=chairShell()
 const f=new Frame({x:-20,z:955,a:PI/2})
 const skin=glazing(kit),glass=glazing(kit,true),light=tube(kit)
 const room=indoorFinish(kit,'南山就餐区',hallBounce)
 const panel=finish('concrete','餐厅陶棕包柱',3.87,`
float weft=sin((sxP.x+sxP.z)*200.)*.013+sin(sxP.y*6.14)*.009;
float fleck=texture2D(sxPowder,sxP.zy*.826+sxP.x*.366).b;
diffuseColor.rgb=diffuse*mix(.824,1.18,fleck)*(1.+weft);
`,0xb07755)
 const roof=finish('metal','餐厅直立锁边',1,`
float seam=abs(fract((sxP.x+.049)*1.926)-.5);
float fade=1.-smoothstep(.036,.72,fwidth(sxP.x));
float rib=1.-smoothstep(.009,.026+fwidth(sxP.x)*.9,seam);
float scurf=texture2D(sxPowder,sxP.xz*.221).g;
diffuseColor.rgb*=.926+.142*scurf-.32*fade*rib;
`,0x8c9dac)
 const tile=indoorFinish(kit,'餐厅防滑地砖',hallBounce,finish('stone','nsRoom餐厅地砖',2.3,`
vec2 xy=sxP.xz/.8;
vec2 lineWidth=fwidth(xy);
vec2 seam=abs(fract(xy+.5)-.5);
vec2 atten=1.-smoothstep(vec2(.001),vec2(.005)+lineWidth*.55,seam);
float grout=max(atten.x,atten.y)*(1.-smoothstep(.018,.27,max(lineWidth.x,lineWidth.y)));
float shade=fract(sin(dot(floor(xy),vec2(12.3,32.1)))*2346.);
diffuseColor.rgb=mix(diffuse*.938,diffuseColor.rgb,.348)*(.963+.067*shade-.287*grout);
`,0xb8b6ae))
 const muted=finish('concrete','餐厅檐底',2.2,`
diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.278);
`,0x39414a)
 const random=seedOf('南山 · 蓝天')
 // Rasterise contact shadows once, separately for each floor. R and G
 // store the two floor masks; no dynamic shadow maps for table legs.
 const masks=kit.shade&&tile.isMaterial?new T.DataTexture(new Uint8Array(1120*392*2),1120,392,T.RGFormat,T.UnsignedByteType):null
 if(masks){
  masks.magFilter=T.LinearFilter;masks.minFilter=T.LinearMipmapLinearFilter
  masks.generateMipmaps=true;masks.needsUpdate=true
  const normal=tile.onBeforeCompile
  tile.onBeforeCompile=(s,r)=>{
   normal.call(tile,s,r)
   s.uniforms.tableShadow={value:masks}
   s.fragmentShader='uniform sampler2D tableShadow;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
vec2 floorMap=vec2((956.-sxP.z)/140.,(sxP.x+63.)/49.);
vec2 channel=texture2D(tableShadow,floorMap).rg;
outgoingLight*=1.-.91*mix(channel.r,channel.g,step(3.,sxP.y));
#include <opaque_fragment>`)
  }
 }
 function ao(u,v,y,r,d,power){
  if(!masks)return
  let x=(u+1)*8-.5,z=(v+43)*8-.5,a=r*8,b=d*8
  for(let i=max(0,Math.floor(x-a));i<=min(1119,x+a);i++)for(let j=max(0,Math.floor(z-b));j<=min(391,z+b);j++){
   const t=1-((i-x)/a)**2-((j-z)/b)**2
   if(t<=0)continue
   const k=2*(i+1120*j)+(y>3?1:0)
   let vals=masks.image.data
   vals[k]=round(vals[k]+(255-vals[k])*power*t*t)
  }
 }
 let current
 function stop(u,v,w,d,ymin=0,ymax=11.5,base=f){
  current.collision.push({poly:base.rect(u,v,w,d),ymin,ymax})
 }
 function mass(m,u,v,w,d,low,high,solid=false){
  f.box(m,u,(low+high)/2,v,w,high-low,d)
  if(solid)stop(u,v,w,d,low,high)
 }
 function slab(l,r,rear,edge,y,h,top=tile,under=muted){
  const u=(l+r)/2,v=(rear+edge)/2,w=r-l,d=edge-rear
  f.box(under,u,y-h*.5-.022,v,w,h-.044,d)
  f.box(top,u,y-.023,v,w,.046,d)
  f.ground(u,v,w+.016,d+.016,y,y>G)
  if(y>2.12)stop(u,v,w-.086,d-.086,y-h,y-.416)
 }
 function strip(l,r,v,y,h=.746){
  const w=r-l
  f.box(pearl,(l+r)/2,y-h*.5,v,w,h,.213)
  f.box(0x939693,(l+r)/2,y-.016,v+.012,w,.066,.237)
  f.box(ink,(l+r)/2,y-h+.018,v-.012,w,.049,.233)
  detail(true)
  for(let k=1,n=round(w/1.239);k<n;k++)f.box(0x8b8c88,l+w*k/n,y-h*.5,v+.108,.012,h-.078,.019)
  detail(false)
 }
 function guard(u0,v0,y0,u1,v1,y1=y0,cap=1.143,tone=ink,skirt=true){
  const len=hypot(u1-u0,v1-v0),n=ceil(len/1.37)
  if(len<.1)return
  const q=f.sub((u0+u1)/2,(v0+v1)/2,len,.1,atan2(v0-v1,u1-u0))
  const a=-len/2,b=len/2,h=(y1-y0)/n,t=len/n
  q.beam(tone,[a,y0+cap,0],[b,y1+cap,0],.084,.064)
  q.beam(alloy,[a,y0+.102,0],[b,y1+.102,0],.084,.109)
  if(skirt&&y0!==y1)q.beam(pearl,[a,y0-.12,0],[b,y1-.12,0],.183,.48)
  for(let i=0;i<=n;i++){
   let x=a+t*i,y=y0+i*h
   q.box(tone,x,y+cap*.496,0,.047,cap+.03,.056)
   if(i===n)break
   q.beam(glass,[x,y+(cap+.114)/2,0],[x+t,y+h+(cap+.114)/2,0],.019,cap-.145)
  }
  stop(0,0,len,.09,min(y0,y1)-.182,max(y0,y1)+cap,q)
 }
 function pier(u,v,y=10.38,w=.828,d=.988){
  mass(panel,u,v,w,d,.112,y,true)
  mass(0x948b80,u,v,w+.039,d+.04,-.05,.287)
  detail(true)
  const back=0x6b4939
  for(const sign of side){
   f.box(back,u+sign*(w/2-.061),y*.506,v+d/2,.013,y-.315,.013)
   f.box(0x996447,u+sign*(w/2),y*.506,v-d/2+.12,.012,y-.315,.013)
  }
  for(const sy of [.32,4.594,H+.11,9.76])if(y>sy)f.box(0x996447,u,sy,v,w+.012,.012,d+.013)
  detail(false)
 }

 // One folded shell, dark stepped fascia and lit soffit. The valley and
 // ridge run west-east, not along the long facade.
 function fold(l,r,rear,edge,valley,ridge,vent=0){
  const x=(l+r)*.5,z=(rear+edge)*.5,d=edge-rear
  for(const [a,c,y,t] of [[l,x,valley,ridge],[x,r,ridge,valley]]){
   const hi=[[a,y,rear],[c,t,rear],[c,t,edge],[a,y,edge]]
   const lo=hi.map(([u,Y,v])=>[u,Y-.479,v])
   f.face(roof,hi,[0,1,0])
   f.face(muted,lo,[0,-1,0])
   for(const [i,j,n] of [[0,1,[0,0,-1]],[2,3,[0,0,1]],[3,0,[-1,0,0]],[1,2,[1,0,0]]])
    f.face(ink,[hi[i],hi[j],lo[j],lo[i]],n)
   for(const [m,v,h,w,k] of [[0x56616c,edge+.014,.163,.225,-.072],[0x313940,edge-.17,.216,.417,-.411],
     [0x71777b,edge+.091,.052,.089,-.172],[ink,rear,.234,.286,-.164],[0x3a434a,edge-1.564,.458,.381,-.659]]){
    f.beam(m,[a,y+k,v],[c,t+k,v],w,h)
   }
   const mid=(a+c)/2,under=(y+t)/2-.511
   f.box(coal,mid,under,edge-3.66,.196,.079,1.872)
   f.box(light,mid,under-.051,edge-3.66,.118,.036,1.823)
   detail(true)
   for(let j=1;j<=7;j++)f.beam(0x2b3339,[a,y-.481,edge-j*.92],[c,t-.481,edge-j*.92],.021,.024)
   detail(false)
  }
  f.box(0x737e8b,x,ridge-.012,z,.25,.093,d+.073)
  f.box(0x4c5864,l,valley-.006,z,.251,.139,d+.141)
  f.box(0x57626d,l,valley-.305,z,.156,.431,d+.021)
  if(vent){
   // Raised clerestory and paired extract trunks on the kitchen roof.
   f.box(alloy,x,ridge+.13,rear+10.9,2.23,.694,18.81)
   f.box(0xa2acb1,x,ridge+.537,rear+10.9,2.533,.141,19.17)
   for(const j of side){
    const u=x+1.132*j
    f.box(coal,u,ridge+.22,rear+10.9,.095,.42,18.442)
    for(let i=0;i<15;i++)f.box(steel,u,ridge+.209,rear+1.766+1.3*i,.159,.464,.094)
   }
   if(vent>1)for(let j of side){
    const u=x+j*2.78
    f.box(0x73797b,u,ridge-.296,rear+4.4,2.91,1.136,5.417)
    f.box(alloy,u,ridge+.282,rear+4.4,2.993,.119,5.51)
    for(let i of side){
     f.cyl(0x9ea5a6,u,ridge+.601,rear+4.4+i*1.302,.866,.98,.652,20)
     f.cyl(ink,u,ridge+.935,rear+4.4+i*1.302,.761,.79,.026,20)
     f.cyl(steel,u,ridge+1.154,rear+4.4+i*1.302,.557,.912,.258,20)
    }
   }
   for(const i of side)f.box(steel,x+i*1.78,ridge-.108,rear+14.6,.681,.831,14.7)
  }
 }
 function flight(u0,v0,y0,u1,v1,y1,width,n,moving=false){
  const len=hypot(u1-u0,v1-v0),step=len/n,rise=(y1-y0)/n
  const support=moving?null:t=>y0+rise*max(0,min(n,Math.floor(t*n+1e-7)+1))
  const p=f.slope(u0,v0,y0-.001,u1,v1,y1-.001,width,moving?alloy:0x979690,true,support)
  let tread=0xb3b1a9
  if(moving&&kit.shade&&kit.mat('metal')?.clone){
   // Motion is per instance and uses the same horizontal speed as
   // the player conveyor. Clip both ends at the comb plates.
   const m=kit.mat('metal').clone()
   m.name='南山扶梯梯级'
   kit.shade(m,0,'nsRoom梯级')
   const shade=m.onBeforeCompile
   m.onBeforeCompile=(s,r)=>{
    shade.call(m,s,r)
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
float phase=fract(sxTime*${(.53/step).toFixed(7)});
transformed.xy+=phase*vec2(1.,${(rise/.263).toFixed(7)});
`)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
float along=955.-sxP.z;
if(along<${u0.toFixed(4)}||along>${u1.toFixed(4)})discard;
float grooves=.785+.182*cos(sxP.x*391.)*(1.-smoothstep(.005,.025,fwidth(sxP.x)));
float lip=max(0.,sxN.y)*smoothstep(.439,.468,abs(fract((along-${u0.toFixed(4)}-.53*sxTime)/${step.toFixed(7)})-.5));
outgoingLight=mix((outgoingLight+vec3(.221,.226,.226))*grooves,vec3(.731,.513,.067),lip);
#include <opaque_fragment>`)
   }
   tread=m
   current.conveyor={x:p.x,z:p.z,from:955-u0+.04,to:955-u1-.2,radius:width*.5-.121,speed:.53}
  }
  for(let i=moving?-1:0;i<n;i++){
   const x0=-len*.5+(i+.5)*step,y=y0+(i+1)*rise
   p.box(tread,x0,y-.1315,0,step,.263,width-.034)
   if(!moving){
    p.box(0x8e9290,x0-step*.5+.02,y+.003,0,.035,.008,width-.04)
    detail(true)
    for(const edge of [.072,.091])p.box(0x70716c,x0-step*.5+edge,y+.002,0,.008,.008,width-.191)
    detail(false)
   }
  }
  for(let i=0;i<n;i+=3){
   // A short stacked collider blocks the stringer from below and
   // permits access under the high end if headroom allows.
   const k=min(n,i+3),x=-len/2+(k+i)*step/2
   const low=y0+i*rise-.635,high=y0+i*rise-.371
   if(y0>1.8||high>0)stop(x,0,(k-i)*step,width-.08,low,high,p)
  }
  for(const side of [-1,1]){
   const z=side*width/2
   const uA=u0+z*(v0-v1)/len,vA=v0+z*(u1-u0)/len
   const uB=u1+z*(v0-v1)/len,vB=v1+z*(u1-u0)/len
   if(!moving)guard(uA,vA,y0,uB,vB,y1,1.091)
   else{
    p.beam(0xa5abaa,[-len/2,y0-.05,z],[len*.5,y1-.05,z],.245,.594)
    p.beam(ink,[-len/2,y0+.172,z],[len*.5,y1+.172,z],.151,.192)
    p.beam(glass,[-len/2,y0+.599,z],[len*.5,y1+.599,z],.063,.68)
    p.beam(0x222326,[-len/2,y0+.954,z],[len*.5,y1+.954,z],.098,.088)
    stop(0,z,len+1.41,.173,-.05,H+1.08,p)
    for(let t of [-1,1]){
     const x=len*t*.5,Y=t<0?y0:y1
     p.box(ink,x+.227*t,Y+.956,z,.467,.081,.093)
     p.box(glass,x+.227*t,Y+.584,z,.467,.739,.032)
     p.box(steel,x+.317*t,Y+.104,z,.664,.248,.207)
     p.box(0x263232,x+.631*t,Y+.269,z,.081,.14,.134)
     p.box(0x62bb92,x+.677*t,Y+.27,z,.02,.052,.097)
     for(let j=0;j<10;j++){
      const at=a=>[x+t*(.45+.356*sin(a)),Y+.6+.356*cos(a),z]
      p.beam(0x262729,at(j*PI/10),at((j+1)*PI/10),.095,.073)
     }
    }
   }
  }
 }
 // The ascending flight turns 90 degrees at an exposed landing, then
 // enters the projecting gallery. The two openings are handed opposites.
 function dogleg(origin,dir){
  const a=k=>origin+dir*k
  const deck=(l,r,v,w,y,h)=>slab(min(a(l),a(r)),max(a(l),a(r)),v,w,y,h)
  const cornice=(l,r,v,y,h)=>strip(min(a(l),a(r)),max(a(l),a(r)),v,y,h)
  const rail=(p,q,r,t,y)=>guard(a(p),q,y,a(r),t)
  flight(a(2.451),4.52,S,a(2.451),-.49,B,3.73,16)
  deck(.586,4.316,-4.26,-.49,B,.463)
  deck(4.316,14.05,-1.64,2.87,B,.463)
  cornice(4.316,14.05,2.88,B,.69)
  rail(.586,-4.26,.586,-.49,B)
  rail(.586,-4.26,4.316,-4.26,B)
  rail(4.316,2.874,14.05,2.874,B)
  rail(14.05,2.874,14.05,-1.64,B)
  rail(14.05,-1.64,4.316,-1.64,B)
  flight(a(4.316),-2.95,B,a(9.326),-2.95,H,2.62,16)
  deck(0,9.326,-9.63,-4.84,H,.577)
  deck(9.326,14.05,-9.63,-.553,H,.577)
  cornice(0,9.326,-4.84,H)
  cornice(9.326,14.05,-.553,H)
  rail(0,-4.84,9.326,-4.84,H)
  rail(9.326,-.553,14.05,-.553,H)
  rail(9.326,-.553,9.326,-1.64,H)
  rail(9.326,-4.26,9.326,-4.84,H)
  f.box(pearl,a(9.326),H-.377,-2.696,.191,.742,4.286)
  f.box(pearl,a(14.052),B-.351,.948,.143,.691,3.836)
  f.box(pearl,a(.578),B-.333,-2.375,.19,.659,3.77)
  f.box(ink,a(8.04),B-.492,1.829,6.11,.106,.167)
  f.box(light,a(8.04),B-.556,1.829,5.847,.038,.104)
  // Small vertical boards at the stair cheek. No temporary prices.
  for(const [i,col] of [0x264d43,0xb56c3f,0xe2d5b7].entries()){
   let u=a(4.926+i*.819)
   f.box(ink,u,1.03,3.126,.794,1.91,.074)
   f.box(col,u,1.03,3.179,.757,1.849,.034)
   print(f,['面点','小炒','轻食'][i],u,1.03,3.209,.748,1.842,{range:.46,width:512,height:1256,draw:(g,w,h)=>menuBoard(g,w,h,i)})
  }
  stop(a(5.741),3.139,2.48,.152,0,2)
 }
 // A real opening with sidelights and a transom, rather than a door
 // painted on an opaque food-hall wall. Aisles align with the openings.
 function screen(p,w,base,h,door=false,battens=false){
  const low=door?2.64:h*.714,e=h-low,mid=(base+low/2)
  p.box(ink,0,base+.068,0,w,.132,.151)
  p.box(ink,0,base+low,0,w,.138,.16)
  p.box(ink,0,base+h-.075,0,w,.15,.15)
  let n=door?4:max(2,round(w/1.145)),step=w/n
  if(!door)stop(0,0,w,.156,base-.17,base+h,p)
  for(let j=0;j<n;j++){
   let x=(j+.5-n/2)*step
   if(!door||j===0||j===3){
    p.box(skin,x,mid,0,step-.035,low-.09,.024)
    if(door)stop(x,0,step,.153,base-.17,base+h,p)
    if(door)for(const dir of side){
     p.box(steel,x-Math.sign(x)*step*.348,base+1.183,dir*.118,.039,1.228,.052)
     for(const k of side)p.box(alloy,x-Math.sign(x)*step*.348,base+1.183+.506*k,dir*.063,.03,.03,.149)
     p.box(0x89999d,x,base+.994,dir*.068,step,.081,.016)
    }
   }
   if(!door||j!==2)p.box(ink,x-step/2,mid,0,.064,low,.163)
   p.box(ink,x-step/2,base+low+e/2,0,.065,e,.166)
   p.box(battens?coal:skin,x,base+low+e/2,0,step-.024,e-.065,.042)
  }
  p.box(ink,w/2,base+h/2,0,.074,h,.16)
  if(door){
   entranceLeaves(kit,p,w,base,low)
   p.box(alloy,0,base+.012,0,step*2,.027,.271)
   p.box(coal,0,base+low-.094,.046,step*2,.134,.219)
   p.box(0x25262c,0,base+low-.094,.184,.17,.083,.064)
   p.box(0x68a784,0,base+2.875,-.172,.546,.222,.065)
   p.sign('安全出口',0,base+2.882,-.223,.473,.17,'#e4ffeb',null,PI)
  }
  if(battens){
   for(let k=1,n=round(w/.125);k<n;k++)p.box(0x8d5b42,k*w/n-w/2,base+low+e/2,.133,.053,e-.048,.118)
  }
 }
 function facade(l,r,wall,base,n,doors=[],slats=false){
  const w=(r-l)/n,h=(base===H?9.567:4.60)-base
  for(let j=0;j<n;j++){
   const u=l+w*(j+.5)
   screen(f.sub(u,wall),w,base,h,doors.includes(j),slats)
   if(base===H&&j===0)pier(l,wall,9.7,.44,.462)
   if(base===H)pier(l+w*(j+1),wall,9.7,.44,.462)
  }
  if(base===H)f.box(coal,(l+r)*.5,10.035,wall,r-l,1.026,.154)
 }
 function planter(u,v,y,w=1.64,h=.672,high=false){
  f.box(high?0x947155:pearl,u,y+h/2,v,w,h,.563)
  f.box(0x3b4231,u,y+h,v,w-.023,.016,.52)
  f.box(ink,u,y+.055,v,w+.026,.09,.593)
  ao(u,v,y,w,1.18,.389)
  stop(u,v,w,.561,y,y+h+.454)
  detail(true)
  const n=max(3,round(w*2.47))
  for(let i=0;i<n;i++){
   const x=u+w*((i+.5)/n-.5)
   const z=v+random(i,3)*.173-.083
   if(high&&i%2===0)plantPot(kit,f,x,y+h,z,1.126+.27*random(i,7),0x366335,true,i*5.96)
   plantPot(kit,f,x+.035,y+h,z,.512+.267*random(i,77),i%2?0x548545:0x476f36,false,i*3.28)
  }
  detail(false)
 }
 function diningSet(u,v,y,style=0,turn=0){
  const p=f.sub(u,v,1,1,turn),upper=style>1
  const top=upper?0xe0c59a:0xe2dfd4,legs=upper?0x858481:0x40484a
  const seat=[0x78b84b,0xdb773a,0xe0b73d,0xe8e3d4][style]
  ao(u,v,y,1.554,1.811,.386)
  for(const s of side){
   ao(u+.397*s*cos(turn),v-.397*s*sin(turn),y,.278,.358,.781)
   for(let t of side)ao(u+.397*s*cos(turn)+t*.782*sin(turn),v-.397*s*sin(turn)+t*.782*cos(turn),y,.493,.437,.456)
  }
  stop(0,0,1.49,1.963,y-.044,y+.826,p)
  p.box(top,0,y+.755,0,1.449,.064,.771)
  p.box(legs,0,y+.687,0,1.266,.12,.12)
  for(let i of side){
   const x=i*.397
   p.box(legs,x,y+.36,0,.091,.715,.12)
   if(!upper)p.box(legs,x,y+.296,0,.083,.067,1.31)
   for(let j of side){
    const z=j*.655
    const [X,Z]=p.p(x,z)
    kit.restPlaces?.push?.({type:'南山餐椅',x:X,z:Z,a:p.a+(j<0?PI:0),y,top:y+.456,width:.42,desk:true,
     work:{gap:.2695,top:y+.787,bottom:y+.723,aisle:i*j,rail:!upper}})
    kit.batch?.(molded,room,X,y+.447,Z,1,upper?.846:1,1,p.a+(j<0?PI:0),seat,'餐厅 · 座椅')
    p.box(legs,x,y+.393,j*.718,.369,.038,.041)
    for(let k of side){
     const dx=x+k*.171
     p.box(legs,dx,y+.389,j*.879,.026,.778,.026)
     if(upper)p.box(legs,dx,y+.215,j*.489,.028,.435,.028)
    }
    if(!upper){
     p.box(legs,x,y+.37,z,.073,.14,.138)
     p.box(legs,x,y+.821,j*.875,.382,.024,.031)
    }
   }
  }
 }
 const crockery=meals(kit,'南山餐厅 · 餐具',hallBounce)
 function serviceBay(u,v,y,w,upper,i,full){
  const p=f.sub(u,v),back=upper?0xe6dfd2:0xb68b63
  const title=(upper?['面 食','轻 食','自 选','小 炒','蒸 饭','茶 饮']:['现 炒','面 点','自 选','蒸 菜','米 饭','汤 粥'])[i%6]
  p.box(back,0,y+.47,0,w,.946,1.205)
  p.box(upper?0x476954:0xa37650,0,y+.46,.602,w-.126,.859,.038)
  p.box(0xc1bcb4,0,y+.939,.053,w+.014,.096,1.284)
  p.box(0x525555,0,y+.06,.636,w,.113,.036)
  p.box(alloy,0,y+2.444,-.232,w,.223,1.683)
  p.box(upper?0xe7d9c3:0x485557,0,y+2.777,.549,w,.602,.252)
  p.box(light,0,y+2.322,.364,w*.89,.036,.061)
  p.box(0x757c79,0,y+.456,-2.439,w,.917,.706)
  p.box(0xc1c1bb,0,y+.94,-2.24,w,.066,1.221)
  for(let k of side){
   p.box(back,k*(w/2-.096),y+1.782,0,.191,3.563,1.21)
   p.box(ink,k*w*.346,y+1.602,.462,.033,1.167,.05)
   p.box(0x97a19e,k*.971,y+1.437,-2.381,.76,.85,.613)
   p.box(0x292c2d,k*.971,y+1.469,-2.065,.576,.573,.023)
  }
  p.box(skin,0,y+1.885,.5,w-.27,.976,.022)
  p.box(alloy,0,y+1.389,.509,w-.261,.036,.048)
  ao(u,v,y,w*.938,1.831,.412)
  stop(u,v,w,1.268,y-.09,y+3.14)
  if(!full)return
  p.sign(title,0,y+2.775,.685,1.417,.448,upper?'#564330':'#fff2d9',null)
  detail(true)
  if(upper){
   for(let k=0;k<6;k++)p.box(0xacb7a6,0,y+.077+k*.143,.625,w-.143,.009,.013)
   for(let k=0;k<w/.159-1;k++)p.box(0xacb7a6,.08-w/2+k*.159,y+.468,.626,.009,.86,.013)
  }
  for(let k=0;k<6;k++){
   const x=(k-2.5)*.485
   p.box(steel,x,y+1.025,.102,.463,.122,.656)
   p.box([0x9c5032,0x9fbb57,0xde9b42,0x813628,0x678649,0xdcb669][(i+k)%6],x,y+1.089,.102,.41,.029,.593)
   for(let t=0;t<8;t++){
    p.box([0xad7643,0x93875b,0x7a9642,0xdc9854][(k+i+t)%4],
     x+random(k,t)*.31-.156,y+1.112,random(i+k,t)*.478-.11,.092,.042,.093,t*3.67)
   }
  }
  for(let k of side){
   const x=(w/2-.57)*k
   p.box(alloy,x,y+1.145,.492,.072,.334,.087)
   p.box(ink,x,y+1.305,.506,.369,.241,.079)
   p.box(0xb3dbcf,x,y+1.303,.551,.321,.186,.018)
   p.box(0x326762,x-.045,y+1.328,.566,.179,.031,.008)
   p.box(0x655e52,x,y+1.026,.642,.28,.081,.176)
  }
  detail(false)
 }
 function print(p,text,x,y,v,w,h,art,colour='#edf0e7',back=null){
  const [X,Z]=p.p(x,v)
  kit.label(text,X,y,Z,w,h,p.a,colour,back,art)
 }
 function letters(text,x){
  print(f,text,x,3.939,-12.332,4.168,1.162,{gain:1.94,width:928,height:268,draw(g,w,h){
   g.font='bold 194px "KaiTi","STKaiti","Microsoft YaHei"'
   g.textAlign='center';g.textBaseline='middle'
   g.shadowColor='#135bff';g.shadowBlur=21
   g.strokeStyle='#0d435d';g.lineWidth=14;g.strokeText(text,w/2,h*.51)
   g.fillStyle='#0e65c0';g.fillText(text,w/2+4,h*.53)
   g.shadowColor='#007eff';g.shadowBlur=14
   g.fillStyle='#37c5ff';g.fillText(text,w/2,h*.51)
  }},'#1eaff6')
 }
 function paymentScreen(g,w,h){
  g.fillStyle='#e2edf0';g.fillRect(0,0,w,h)
  g.fillStyle='#256481';g.fillRect(0,0,w,h*.215)
  g.fillStyle='#f1f4ed';g.font='500 39px "Microsoft YaHei"'
  g.textAlign='left';g.fillText('校园卡自助服务',39,h*.113)
  const title=['账户查询','校园卡挂失','转账记录','自助服务']
  for(let t=0;t<4;t++){
   const x=54+t%2*342,Y=154+Math.floor(t/2)*151
   g.fillStyle=['#4088a3','#3c7299','#457582','#397d9a'][t];g.fillRect(x,Y,312,126)
   g.font='500 35px "Microsoft YaHei"';g.fillStyle='#fcfbf3';g.textAlign='center'
   g.fillText(title[t],x+156,Y+62)
  }
  g.font='400 23px "Microsoft YaHei"';g.fillStyle='#346277';g.textAlign='left';g.fillText('请将校园卡放在感应区域',48,h-48)
 }
 function menuBoard(g,w,h,i){
  const col=['#173b2d','#a5522e','#e5d0a7'][i]
  const color=i===2?'#623727':'#fff4dc'
  const title=['面 点','小 炒','轻 食'][i],menus=[['雪菜肉丝面','笋干肉丁面','番茄鸡蛋面'],['青椒肉丝','时蔬小炒','番茄炒蛋'],['清蔬','杂粮','鲜果']][i]
  g.fillStyle=col;g.fillRect(0,0,w,h)
  g.strokeStyle=color;g.lineWidth=3;g.strokeRect(15,15,w-30,h-30)
  g.font='bold 87px "KaiTi"';g.textAlign='center';g.fillStyle=color;g.fillText(title,w/2,105)
  for(let k=0;k<3;k++){
   const cx=w/2,cy=301+k*324
   function ellipse(x,y,a,b,c,t=0){
    g.beginPath();g.ellipse(x,y,a,b,t,0,2*PI);g.fillStyle=c;g.fill()
   }
   ellipse(cx+8,cy+24,186,105,'rgba(30,15,8,.35)')
   ellipse(cx,cy+14,187,107,'#cbab86')
   ellipse(cx,cy,185,104,'#f2eddf')
   ellipse(cx,cy,155,87,'#e9be85')
   const colours=['#738a38','#3c6625','#d38d52','#8e4429','#e3b456','#cc4928','#d5c379','#e7dcb9']
   for(let n=0;n<184;n++){
    const a=2.4*n,D=139*Math.sqrt((185-n)/185)
    const x=cx+D*cos(a),y=cy+D*sin(a)*.52
    const tint=n%6===0?'#e9d3ac':colours[Math.floor(random(i*3+k,n)*6+i*.84)]
    if(i===0&&n<148){
     g.lineWidth=6;g.strokeStyle=n%2?'#ffe7b6':'#c68e4e'
     g.beginPath();g.moveTo(x-20,y);g.bezierCurveTo(x+8,y-18,x+3,y+33,x+24,y+10);g.stroke()
    }else{
     ellipse(x+1,y+5,17,9,'#623d1f',a)
     ellipse(x,y,17,9,tint,a)
     ellipse(x-2,y-3,7,3,'rgba(255,241,192,.322)',a)
    }
   }
   g.font='500 42px "Microsoft YaHei"';g.fillStyle=color;g.fillText(menus[k],cx,cy+158)
  }
 }
 function cultureWall(){
  // Location, spacing and illustration of the culture corridor are
  // interpretive. Only the subject and the dining hall are documented.
  const p=f.sub(61.842,-22.53,1,1,-PI/2)
  const porcelain=0xe0e5dc,green=0x235551
  const small=new T.SphereGeometry(1,10,6)
  p.box(0xdfd2bc,0,G+1.94,.102,15.61,3.876,.182)
  p.box(0x654733,0,G+.179,.246,15.67,.361,.213)
  p.box(birch,0,G+3.69,.326,15.737,.196,.801)
  p.box(light,0,G+3.57,.527,15.273,.047,.125)
  p.box(0x885e42,0,G+.784,.446,15.6,.816,.657)
  p.box(0xe9dcbd,0,G+1.177,.492,15.674,.101,.823)
  p.box(0x79523d,0,G+1.203,.738,15.694,.049,.334)
  p.box(green,0,G+2.88,.193,15.619,1.214,.122)
  p.sign('越乡民宴   ·   绍兴十碗头',0,G+2.908,.274,6.032,.61,'#edd9aa',null)
  for(let k of side){
   p.box(0xc4a981,k*5.417,G+2.927,.301,3.464,.019,.047)
   p.box(0xe5c58a,k*5.417,G+2.865,.292,2.754,.014,.038)
  }
  for(let i=-5;i<=5;i++){
   p.box(0xb89772,i*1.478,G+.707,.782,.039,.753,.038)
   p.box(0x654830,i*1.478,G+.768,.838,.178,.026,.054)
  }
  for(let j=-2;j<=2;j++){
   const u=j*2.938
   p.box(0x704534,u,G+1.761,.206,2.862,.982,.052)
   p.box(0xede4ce,u,G+1.761,.245,2.74,.889,.051)
   p.box(0x914027,u-1.172,G+1.918,.28,.082,.267,.036)
   p.sign(['绍三鲜','醋熘鱼','扣鸡','扣鹅','扣肉'][j+2],u,G+1.933,.287,1.653,.292,'#4c4539',null)
   for(let k of side){
    const X=u+k*.51,V=.487,Y=G+1.235
    p.cyl(porcelain,X,Y+.077,V,.219,.127,.145,24)
    p.cyl(green,X,Y+.147,V,.221,.218,.019,24)
    p.cyl(porcelain,X,Y+.159,V,.226,.22,.009,24)
    p.cyl(0x9f6236,X,Y+.165,V,.205,.183,.021,24)
    for(let i=0;i<16;i++){
     const d=.152*Math.sqrt(i/15),a=2.4*i
     const [x,z]=p.p(X+d*sin(a),V+d*cos(a))
     const hue=[0x96a542,0x5b672a,0xb4693c,0x873f23,0xdccba3,0xa44b2c][(j+2+i*(k>0?1:3))%6]
     kit.batch?.(small,room,x,Y+.198+(1-d/.18)*.066,z,.045,.035,.059,a,hue,'餐厅 · 食材')
    }
    p.box(skin,X,Y+.282,V,.632,.562,.599)
    p.box(0x957153,X,Y+.566,V,.676,.027,.633)
   }
  }
  for(let k of side){
   p.box(birch,7.851*k,G+1.886,.432,.167,3.772,.709)
   for(let j=0;j<14;j++)p.box(0x8e6041,k*(8.07+j*.138),G+1.962,.137,.071,3.918,.213)
  }
  stop(0,.415,15.924,.981,G,G+3.75,p)
  ao(61.331,-22.53,G,1.473,13.09,.783)
 }
 function kiosk(u,v,Y){
  const p=f.sub(u,v)
  p.box(ink,0,Y+1.292,-.057,2.187,2.583,.872)
  p.box(0xbadcef,0,Y+2.37,.382,2.195,.444,.087)
  p.sign('校园卡自助服务区',0,Y+2.393,.441,2.116,.316,'#1d5b91',null)
  for(let s of side){
   const x=s*.501
   p.box(0xb6bfc3,x,Y+1.021,.218,.924,2.029,.604)
   p.box(0x29678b,x,Y+.593,.525,.819,.91,.062)
   p.box(ink,x,Y+1.515,.551,.701,.649,.062)
   p.box(s<0?0x315068:0x9cbcd6,x,Y+1.514,.594,.619,.476,.037)
   if(s>0)print(p,'校园卡',x,Y+1.522,.621,.601,.463,{range:.24,draw:paymentScreen})
   p.box(0x252b38,x,Y+1.104,.641,.832,.067,.261)
   p.box(0x9cb9c9,x,Y+.765,.56,.513,.207,.009)
   p.box(0x1b2434,x,Y+.776,.567,.45,.077,.016)
   p.box(0xc24d37,x+.28,Y+.898,.56,.111,.043,.018)
  }
  stop(u,v,2.18,1.367,Y,Y+2.62)
 }
 function fittedHall(l,r,front,depth,publicRoom,k0=0,k1=2){
  const back=front-depth,w=r-l,u=(l+r)*.5
  const head=publicRoom?G:S
  // The plenum closes off the roof valley. The inner ceiling is visible
  // independently from the soffit through every recessed bay.
  if(!k0)mass(0xa99f93,u,back-.13,w,.26,0,10.26,true)
  for(let k=k0;k<k1;k++){
   const y=k?H:head,h=(k?9.456:4.577)-y
   const v=(back+front)*.5,high=!!k
   const top=y+h
   kit.paint?.(room)
   f.box(0xd8d5c9,u,top+.113,v,w,.232,depth+.08)
   f.box(pearl,u,y+h/2,back+.037,w,h,.092)
   f.box(ink,u,y+.086,back+.087,w,.17,.058)
   f.box(0xb8b8ad,u,y+h-.528,back+.083,w,.106,.057)
   if(high&&publicRoom){
    f.box(0x57473d,u,top-.041,v+.401,w,.076,6.347)
    for(let j=0;j<39;j++)f.box(birch,u,top-.146,v-2.754+.166*j,w,.175,.051)
   }
   const bays=max(3,round(w/6.174)),bay=w/bays,zones=ceil(depth/6.31)
   for(let i=0;i<bays;i++){
    const a=l+(i+.5)*bay
    for(let j=0;j<zones;j++){
     const z=front-(j+.5)*depth/zones
     const offset=high&&publicRoom&&abs(z-v-.4)<3.665?.29:.105
     f.box(0xb8b8af,a,top-offset,z,bay*.822,.081,.203)
     f.box(light,a,top-offset-.045,z,bay*.811,.044,.16)
     if(!high)f.box(0xd1cfc3,a,top-.139,z-1.043,bay,.314,.313)
     if(i>0&&j<zones-1){
      const x=a-bay/2,V=z-depth/zones*.5
      ao(x,V,y,1.271,1.371,.486)
      ao(x,V,y,.624,.647,.906)
      mass(0xcccac0,x,V,.559,.578,y,top,true)
      mass(high?0xd8d4c9:0xde9e72,x,V,.57,.589,y,y+1.471)
      f.box(0xbabbb4,x,y+1.33,V,.581,.074,.597)
      f.box(0x636461,x,y+.081,V,.593,.151,.605)
      if(publicRoom&&!high&&i%2){
       f.box(0x3f7790,x,y+1.921,V+.303,.411,.579,.03)
       for(let ix=0;ix<5;ix++)f.box(0xe8e3d7,x,y+2.108-ix*.078,V+.322,ix===0?.276:.33,.023,.017)
      }
     }
    }
    if(!high)f.box(pearl,a-bay*.5,top-.197,v,.384,.401,depth)
   }
   if(publicRoom){
    const stalls=round(w/4.913)
    for(let j=0;j<stalls;j++)serviceBay(l+(j+.5)*w/stalls,back+3.017,y,w/stalls,high,j+(l>1?2:0),j%2===0||l>1)
    // Keep broad transverse circulation aisles at the doors. The
    // partitions, pay terminals and dining groups all have local colliders.
    detail(true)
    for(let j=0;j<4;j++){
     const z=front-[2.152,4.763,8.237,10.877][j]
     for(let i=0;i<bays;i++){
      const x=l+bay*(i+.5)
      if(l>1&&i>=2&&j<2||l<1&&high&&(i===2||i===3)&&j<2||i===1&&j===2)continue
      for(let dir of side){
       if(!high&&l>1&&i===3&&dir>0)continue
       const a=x+dir*(l>1&&i>=2?1.689:.922)
       diningSet(a,z,y,high?(i%3===2?3:2):((i+j)%4===1?1:0))
       const table=(l?100:0)+i*10+j
       // Each key includes wing, column and row. Keep the passage on
       // either side of a dining group entirely outside its footprint.
       const pair=dir>0?(high?({13:12,123:15})[table]:({10:1,42:4,110:7})[table]):undefined
       const solo=dir<0?(high?({1:14,33:11,51:17,101:18,132:19})[table]:({2:0,21:3,50:6,123:9,133:10})[table]):undefined
       const place=pair??solo
       if(place!==undefined)crockery(f,a+.357,y+.787,z-.163,j+i,0,place)
       if(pair!==undefined)crockery(f,a+.357,y+.787,z+.163,j+i+1,PI,place+1)
       if(kit.scene?.isScene&&place!==undefined)for(const t of side){
        if(t>0&&solo!==undefined)continue
        const [X,Z]=f.p(a+.397,z+t*.655),slot=place+(t>0?1:0)
        ;(kit.diningSeats??=[]).push({slot,west:false,x:X,y,z:Z,yaw:f.a+(t<0?PI:0),read:solo!==undefined,depth:.655})
       }
      }
     }
    }
    detail(false)
    if(l<1){
     const x=l+bay*1.5
     if(high)planter(x,front-8.123,y,3.915,.842,true)
     else{
      // Alternating open shelves and planter boxes by the dining area.
      const z=front-8.21
      for(let j=0;j<4;j++)f.box(birch,x,y+.142+j*.546,z,4.411,.053,.408)
      for(let j=-3;j<=3;j++){
       f.box(ink,x+j*.735,y+.96,z,.035,1.673,.403)
       if(j<3)for(let a of [0,1,2])if((a+j)%2===0){
        const U=x+(j+.5)*.735
        f.box(0xc18d65,U,y+.964,z-.204,.74,1.69,.026)
        f.cyl(0xc9b99a,U,y+.271+a*.546,z,.132,.101,.162,10)
        f.cyl(0x3c6936,U,y+.439+a*.546,z,.148,.06,.277,8)
       }
      }
      stop(x,z,4.42,.462,y,y+1.819)
     }
    }else{
     for(let dir of side)planter(55.38+dir*5.479,front-1.345,y,1.71,.693,high)
     if(!high){
      // Card-controlled weighing / rice line, documented as in use
      // by USX in Sep 2026. The casing and station spacing are estimates.
      for(let j=0;j<2;j++){
       const x=54.258+j*1.791,z=front-5.007
       ao(x,z,y,1.142,1.271,.775)
       f.box(0x323d41,x,y+.087,z,.811,.171,.852)
       f.box(0xd9d7cc,x,y+.926,z,.842,1.63,.883)
       f.box(steel,x,y+1.767,z,.869,.063,.916)
       f.box(0x5c635f,x,y+.739,z+.446,.817,.02,.023)
       f.box(0x969a95,x+.302,y+.617,z+.448,.122,.024,.039)
       f.box(0x343736,x+.131,y+1.556,z+.469,.542,.307,.127)
       f.box(0x7192a6,x+.131,y+1.56,z+.538,.476,.249,.027)
       f.box(0x376279,x+.131,y+1.634,z+.562,.48,.089,.032)
       f.box(0x182425,x-.268,y+1.56,z+.486,.152,.274,.104)
       f.box(0x389876,x-.268,y+1.532,z+.543,.082,.023,.029)
       f.box(0x273133,x,y+.952,z+.433,.511,.112,.208)
       for(let k=-4;k<=4;k++)f.box(0x757f7e,x+k*.058,y+.874,z+.577,.028,.013,.202)
       f.box(ink,x,y+1.121,z+.453,.671,.544,.033)
       f.box(steel,x,y+1.103,z+.483,.084,.286,.085)
       f.box(0x6c7777,x,y+.835,z+.531,.712,.064,.415)
       f.cyl(pearl,x,y+.924,z+.54,.101,.068,.092,14)
       f.box(0x98c2d1,x+.124,y+1.519,z+.557,.296,.077,.019)
       f.sign('自助取饭',x+.13,y+1.631,z+.584,.42,.109,'#deebda',null)
       stop(x,z,.886,1.27,y,y+1.78)
      }
     }
    }
   }else{
    detail(true)
    for(let i=0;i<bays;i++)for(let j of [0,1]){
     const x=l+(i+.5)*bay
     diningSet(x-.98,front-2.072-j*2.71,y,high?3:i%2)
     diningSet(x+.98,front-2.072-j*2.71,y,high?2:i%2)
    }
    detail(false)
    for(let i=0;i<bays;i++){
     const x=l+(i+.5)*bay
     serviceBay(x,back+3.064,y,bay,high,i,false)
    }
   }
   kit.paint?.()
  }
 }

 // Glazed return, with no opaque backing between the observer and tables.
 function returnWall(u,dir,front,rear,base=G){
  const p=f.sub(u,(front+rear)/2,1,1,-dir*PI/2),w=front-rear
  const n=max(1,round(w/5.32))
  for(let j=0;j<n;j++){
   const x=(j+.5-n/2)*w/n
   for(const y of [base,H])screen(p.sub(x,0),w/n,y,(y===H?9.74:4.613)-y)
   p.box(panel,x-w/(2*n),4.887,.053,.455,9.773,.517)
  }
  p.box(pearl,0,4.943,.034,w,.689,.341)
  p.box(muted,0,9.888,0,w,.759,.22)
 }
 function service(l,r,back,front,end=false,cap=false){
  const w=r-l,depth=front-back,u=(l+r)/2,v=(front+back)/2
  mass(0xc9c6b8,u,v,w,depth,0,9.907,true)
  const p=f.sub(u,back,1,1,PI)
  for(const deck of [0,1]){
   p.box(0x848784,0,deck*4.964+.131,.045,w,.258,.152)
   p.box(0xdcd9ce,0,deck*4.964+4.63,.086,w,.36,.207)
   const n=round(w/4.131)
   for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*w/n
    p.box(0x9c988f,x-w/(2*n),deck*4.96+2.531,.03,.034,4.871,.048)
    if(j===1&&!deck){
     p.box(ink,x,1.791,.094,3.59,3.611,.188)
     p.box(alloy,x,1.743,.223,3.343,3.442,.109)
     for(let k=0;k<26;k++)p.box(0x868d8d,x,.166+.129*k,.291,3.325,.036,.038)
     p.box(ink,x,3.783,1.142,4.2,.139,2.516)
     continue
    }
    const y=deck*4.96+2.523
    p.box(ink,x,y,.115,w/n*.817,2.157,.243)
    if(j%3===1)for(let i=0;i<16;i++)p.box(alloy,x,y-.92+i*.122,.269,w/n*.802,.063,.115)
    else for(let i=0;i<3;i++)p.box('darkglass',x+(i-1)*w/n*.256,y,.244,w/n*.245,1.996,.044)
   }
  }
  for(let s of side){
   const x=(w/2-.38)*s
   p.cyl(0x777c7d,x,4.992,.32,.095,.095,9.986)
   for(let j=0;j<6;j++)p.cyl(0x696966,x,.612+j*1.709,.32,.116,.116,.081)
  }
  for(const dir of side)if(dir===1?cap:end){
   const q=f.sub(u+w*.5*dir,v,1,1,dir*PI/2)
   for(const Y of [2.161,7.139]){
    q.box(0x777b78,0,Y+2.291,.017,depth,.074,.13)
    for(let i=0,n=round(depth/3.44);i<n;i++){
     let x=(i+.5-n*.5)*depth/n
     q.box(ink,x,Y,.084,depth/n*.793,2.903,.171)
     q.box('glass',x,Y,.198,depth/n*.749,2.686,.083)
     q.box(panel,x-depth/(2*n),Y,.214,.213,4.69,.433)
     q.box(alloy,x,Y,.229,.048,2.872,.056)
    }
   }
  }
 }
 function southSection(l,r){
  const corner=l===0,w=r-l,v=-12.62,back=-34.84
  for(let i=l/12.4;i+.05<r/12.4;i++)fold(i*12.4,(i+1)*12.4,-52.422,-4.562,10.15,11.36,i===1?2:i===3?1:0)
  // Two piers per fold. Ten are visible in sequence at 03:45.
  for(let i=corner?0:6;i<=(corner?5:9);i++){
   const x=1.675+6.5167*i,y=9.942+1.21*(1-abs(1-x%12.4/6.2))
   pier(x,-6.48,y,1.066,1.184)
   f.box(muted,x,y-.421,-9.496,.77,.424,6.057)
  }
  facade(l,r,v,G,corner?6:4,corner?[]:[2,3],true)
  facade(l,r,v,H,corner?6:4,corner?[2,3]:[3],false)
  fittedHall(l,r,v,22.22,true)
  service(l,r,-52,back-.26,corner,false)
  // Transition to the deeper central building behind the outdoor stair.
  if(corner)returnWall(.088,-1,v,back)
  else {
   mass(0xb6b2a6,61.94,(v+back)/2,.148,v-back,G,9.812,true)
   mass(0xa08f7a,62,-10.903,.153,3.44,0,H-.388,true)
  }
  slab(l,r,back,v,G,.51)
  const head=corner?10.48:l
  slab(head,r,v,-7.416,G,.51)
  // Register the three low risers at the front edges of their original boxes.
  for(let j=0;j<3;j++){
   const y=S+(G-S)*(j+1)/3
   f.box(0xa5a39d,(head+r)/2,y-.094,-6.495-j*.369,r-head,.188,.373)
   f.box(0x6a6e6c,(head+r)/2,y+.002,-6.362-j*.369,r-head,.01,.035)
  }
  f.slope((head+r)/2,-6.288,S,(head+r)/2,-7.447,G,r-head,0x98988c,true,
   t=>S+(G-S)*max(0,min(3,Math.floor((t*1.159-.0205)/.369+1e-7)+1))/3)
  slab(l,r,back,v,H,.627)
  slab(head,r,v,-6.926,H,.627)
  strip(head,r,-6.926,H,.929)
  guard(head,-6.938,H,r,-6.938)
  for(let k=0;k<round(w/3.1);k++){
   const u=l+(k+.5)*3.1
   if(u<10.48)continue
   f.box(ink,u,4.586,-9.939,1.879,.08,.204)
   f.box(light,u,4.541,-9.939,1.78,.024,.141)
  }
  if(corner){
   // Walk-up and escalator share the same upper landing; tread channels
   // and the open end face remain clear of the supporting columns.
   flight(1.427,-10.664,S,10.48,-10.664,H,3.226,31)
   flight(1.427,-8.056,S,10.48,-8.056,H,1.354,27,true)
   f.box(steel,.87,S+.012,-8.056,1.131,.039,1.455)
   f.box(alloy,11.13,H+.021,-8.056,1.318,.044,1.456)
   mass(0x847f75,5.865,-12.501,11.772,.19,0,.566)
   for(const u of [1.26,3.42,5.58,7.74,9.9]){
    const y=S+(u-1.427)*(H-S)/9.053
    if(y<.76)continue
    f.box(0xb7b4ae,u,y*.5-.201,-10.624,.277,y-.392,3.171)
   }
   // Glazed sloped cheeks along the escalator, cap to the balustrade.
   guard(10.48,-7.371,H,10.48,-6.926)
   f.box(0xefe6ce,18.6,H+3.188,v+.313,11.064,.988,.249)
   f.sign('蓝 天 美 食 城',18.6,H+3.179,v+.446,6.821,.885,'#395f77',null)
   for(const x of [26.142,32.004]){
    detail(true);diningSet(x,-10.513,H,3);detail(false)
   }
  }else{
   // Lettering straddles the last pair of bays; the exterior post is
   // deliberately left in front of the sign, just as in the entrance views.
   letters('南  山',52.679)
   letters('餐  厅',58.901)
   f.sign('N A N S H A N',52.679,3.376,v+.245,2.786,.263,'#4e8ec7',null)
   f.sign('C A N T E E N',58.901,3.376,v+.245,2.786,.263,'#4e8ec7',null)
   for(const x of [52.7,58.9]){
    f.box(0x802c33,x,G+.02,-12.011,2.94,.029,1.009)
    // Flattened sill lights on the timber fascia.
    f.box(ink,x,4.435,v+.287,4.342,.046,.197)
   }
   detail(true)
   for(const u of [49.17,55.816])diningSet(u,-10.144,G,0,PI/2)
   detail(false)
   planter(45.068,-11.63,G,1.42,.567,false)
   kiosk(42.79,-11.646,G)
   kit.paint?.(room);cultureWall();kit.paint?.()
   f.box(0x387395,47.292,1.782,-5.866,.516,.792,.046)
   f.box(0xe3e6e4,47.292,1.736,-5.839,.461,.624,.019)
   f.sign('就餐须知',47.292,2.114,-5.825,.46,.117,'#ebf0ed',null)
   for(let i=0;i<6;i++)f.box(0x7d9dab,47.289,1.941-.074*i,-5.82,.334,.012,.016)
   guard(62,-6.926,H,62,-4.84)
  }
 }
 function teaBar(){
  const q=f.sub(79.1,-9.407)
  q.box(0xe1dad0,0,1.91,-.265,9.741,3.832,.271)
  q.box(0xb23532,0,3.49,.19,10.322,.712,.61)
  q.box(pearl,0,2.983,.31,10.342,.313,.743)
  q.box(light,0,2.798,.553,9.877,.112,.143)
  q.sign('冷 饮   ·   奶 茶',0,3.508,.523,4.321,.577,'#fbf4e6',null)
  q.box(0xc39a72,0,.51,1.051,9.624,1.018,.863)
  q.box(pearl,0,1.021,1.094,9.847,.11,1.031)
  q.box(ink,0,.084,1.466,9.61,.158,.068)
  for(const d of side){
   q.box(0xb89178,4.697*d,1.389,.538,.21,2.785,1.84)
   q.box(0x3a3635,1.881*d,1.319,1.363,.544,.393,.077)
   q.box(0x84a4ae,1.881*d,1.32,1.401,.481,.315,.038)
   q.box(0x555759,3.442*d,1.496,.808,1.061,1.069,.528)
   q.box(0x8a9493,3.442*d,1.776,1.041,.973,.46,.226)
   q.box(0xb94139,1.9*d,2.539,1.426,1.876,.4,.042)
   q.sign(d>0?'点餐口':'取餐口',1.9*d,2.552,1.458,1.217,.364,'#fff2e1',null)
   for(let i=0;i<6;i++)q.cyl(i%2?0xc9ad94:pearl,d*(.36+.188*i),1.194,.921,.071,.056,.266,12)
  }
  stop(79.1,-8.642,9.827,1.989,0,3.5)
  // Retain the conservative bounds for offline route planning. The
  // service counter and back wall have separate walkable gaps after a cut.
  ;(kit.meshFootprints??=new WeakSet()).add(current.collision.at(-1).poly)
 }
 function centre(){
  for(const [l,r,v,e,h,z,k] of [[62,68,-52.42,-21.249,10.011,10.593,0],[68,83.5,-52.42,2.179,10.27,11.88,1],
   [83.5,99,-52.42,2.179,10.27,11.88,2],[99,105,-52.42,-5.061,10.018,10.56,0]])fold(l,r,v,e,h,z,k)
  // Openings are staggered with respect to the deeper projecting bays.
  dogleg(62,1);dogleg(105,-1)
  slab(76.05,90.95,-9.63,-.553,H,.577)
  guard(76.05,-.553,H,90.95,-.553)
  strip(76.05,90.95,-.553,H)
  for(let i=0;i<5;i++)pier(68.374+i*7.563,.045,10.105+1.572*(i%2),.87,1.117)
  for(let i=0;i<8;i++){
   const x=69.914+i*3.85
   if(x>76&&x<91)f.box(light,x,4.639,-4.094,.142,.062,1.862)
  }
  const back=-24.836
  for(const y of [S,H]){
   const wall=-9.62
   slab(62,105,back,wall,y,y===S?.2:.631)
   for(let i=0;i<7;i++){
    const w=43/7,x=62+(i+.5)*w
    if(y===S?i!==2:i>0)screen(f.sub(x,wall),w,y,y===S?4.59-S:4.333)
    if(y===S)pier(62+i*w,wall,i===0?4.693:9.98,.535,.578)
   }
  }
  // Cut back the upper bay behind the stair. The open slot between
  // the folds is visible from the square and from the gallery.
  const split=62+43/7
  mass(muted,(split+105)/2,-9.62,105-split,.18,9.551,10.127)
  fittedHall(62,105,-9.62,15.216,false,0,1)
  fittedHall(split,105,-9.62,15.216,false,1,2)
  screen(f.sub(split,-15.635,1,1,-PI/2),12.03,H,4.333)
  mass(0x4e5759,split,-15.635,.175,12.03,9.55,9.887)
  mass(0x918c80,(62+split)/2,-23.237,split-62,3.198,H,9.69,true)
  for(let i=0;i<4;i++){
   const x=62.73+i*1.536
   f.box(coal,x,7.85,-21.617,1.31,1.787,.074)
   for(let k=0;k<12;k++)f.box(alloy,x,7.081+k*.14,-21.559,1.289,.049,.103)
  }
  guard(62,-9.664,H,split,-9.664)
  for(const s of side)planter(65.094+s*2.214,-11.293,H,1.527,.617,true)
  service(62,105,-52,back-.26,false,true)
  mass(pearl,62.069,-11.157,.155,3.12,0,9.908,true)
  mass(0xb2b4ae,104.98,-20.271,.17,21.3,0,9.767,true)
  teaBar()
 }
 // At the north end the lower panes line the building edge while the
 // upper ones face an outdoor gallery. The service core stops 5 m short
 // to leave room for working counters, shelving and a counter return.
 function endKitchen(back){
  const west=-43,edge=133.162,cut=127.976,z=(west+back)*.5,w=back-west
  const bay=w/6
  // The room index owns the four new sliding leaves. Keep the old
  // kitchens, including the crockery, hood and all four islands on
  // each storey. The original export without an index stays closed.
  const plan=kit.floorPlans?.buildings?.find(b=>b.id==='NS-FOOD')
  function galleryScreen(p,y,top,e){
   const d=p.local(...e.c)[0],a=d-e.w*.5,b=d+e.w*.5
   const left=a+bay*.5,right=bay*.5-b
   for(const [u,span] of [[a-left*.5,left],[b+right*.5,right]]){
    screen(p.sub(u,0),span,y,top-y)
    p.box(alloy,u,y+1.095,.039,span,.043,.133)
   }
   const h=top-y-e.h
   p.box(skin,d,top-h*.5,0,e.w,h-.075,.042)
   p.box(ink,d,top-.075,0,e.w,.15,.15)
   p.box(ink,d,top-h*.5,0,.059,h,.144)
   p.box(alloy,d,y+.008,0,e.w,.016,.23)
  }
  function bank(p,e){
   if(!e)return p
   const d=p.local(...e.c)[0]
   if(abs(d)>bay*.5+e.w*.5+.1)return p
   // Relocate the two end cabinets rather than leaving hidden worktops
   // inside the doorway. The woodwork above it retains its original span.
   const a=d<0?d+e.w*.5+.094:-bay*.5,b=d<0?bay*.5:d-e.w*.5-.094
   const r=(b-a)/bay,q=p.sub((a+b)*.5,0)
   return {
    box:(m,x,y,v,w,h,depth)=>q.box(m,x*r,y,v,w*r,h,depth),
    cyl:(m,x,y,v,t,u,h,n)=>q.cyl(m,x*r,y,v,t*r,u*r,h,n)
   }
  }
  service(105,cut,west,back-.26,true,false)
  slab(cut,edge,west,back,H,.653)
  slab(cut,edge,west,back,S,.176)
  mass(0xb6b4aa,(cut+edge)*.5,west,edge-cut,.233,S,9.872,true)
  mass(pearl,(cut+edge)*.5,back-.118,edge-cut,.236,S,9.872,true)
  mass(0xa6a29a,(edge+136.746)*.5,west,136.746-edge,.224,S,4.697,true)
  // Return end of the gallery. Keep a raised glazed screen above the
  // lower-level frame. Border caps must be on the observer's side.
  for(const y of [S,H]){
   const high=y===H,top=high?9.549:4.579
   const links=plan?.levels[high?1:0]?.links
   const entry=links?.find(e=>e.kitchen==='back'),out=links?.find(e=>e.kitchen==='gallery')
   for(let i=0;i<6;i++){
    const v=back-(i+.5)*bay
    const frame=f.sub(edge,v,1,1,PI/2)
    if(out&&i===0)galleryScreen(frame,y,top,out)
    else{
     screen(frame,bay,y,top-y)
     f.box(alloy,edge+.039,y+1.095,v,.133,.043,bay)
    }
    if(!high)screen(f.sub(136.744,v,1,1,PI/2),bay,y,top-y)
    if(i<5)mass(0xd4cfbf,edge-.157,v-bay*.5,.384,.344,y,top)
    if(i%2===0&&!high)diningSet(out?135.287:134.864,v-(out&&i===0?1.694:0),S,i%4?0:1,PI/2)
    if(i%2===1&&!high)planter(135.226,v,S,1.139,.571,true)
    // Implied operations, not an assertion of the actual kitchen layout.
    const p=bank(frame,entry)
    kit.paint?.(room)
    const steelTop=0xc2cbcb,metal=0x87969b,front=0xafbbbd
    frame.box(0xe4e3da,0,top+.101,-2.615,bay,.213,5.339)
    if(p!==frame){
     const d=frame.local(...entry.c)[0],a=max(-bay*.5,d-entry.w*.5-.094),b=min(bay*.5,d+entry.w*.5+.094)
     const h=top-y-entry.h
     frame.box(0xe1ded3,(a+b)*.5,top-h*.5,-5.133,b-a,h,.123)
    }
    p.box(0xe1ded3,0,(top+y)/2,-5.133,bay,top-y,.123)
    p.box(0x649487,0,y+1.353,-5.046,bay,.198,.054)
    p.box(0x535e60,0,y+.097,-5.041,bay,.179,.078)
    if(!high)frame.box(0xe3dfd5,0,top+.134,1.825,bay,.27,3.705)
    for(const d of high?[-1.442,-4.136]:[-1.442,-4.136,1.789]){
     frame.box(alloy,0,top-.092,d,bay*.736,.128,.276)
     frame.box(light,0,top-.159,d,bay*.68,.038,.209)
    }
    detail(true)
    const span=bay-.179
    p.box(metal,0,y+.486,-4.628,span,.839,.794)
    p.box(steelTop,0,y+.942,-4.618,span+.076,.098,.924)
    for(let j=-2;j<=2;j++){
     const x=j*span/5
     p.box(front,x,y+.511,-4.22,span/5-.028,.732,.033)
     p.box(alloy,x,y+.791,-4.184,.256,.045,.05)
    }
    if(i%3>0){
     for(const sign of side){
      const x=sign*.843
      for(let j=0;j<3;j++){
       const ht=y+1.416+j*.544
       p.box(steelTop,x,ht,-4.697,1.627,.058,.579)
       for(let b=-1;b<=1;b++){
        const k=x+b*.501
        if(i===4||j===1){
         p.box(j===1?0x718281:metal,k,ht+.163,-4.642,.405,.246,.36)
         p.box(front,k,ht+.288,-4.631,.435,.049,.395)
         p.box(pearl,k,ht+.18,-4.457,.207,.084,.024)
        }else{
         p.cyl(pearl,k,ht+.15,-4.586,.144,.113,.213)
         for(let t=0;t<5;t++)p.cyl(0xeeeee2,k,ht+.12+.034*t,-4.586,.147,.147,.019)
        }
       }
      }
      for(const t of side)p.box(metal,x+t*.762,y+2.011,-4.862,.045,2.064,.045)
     }
    }else{
     p.box(metal,0,y+2.327,-4.453,span,.356,1.165)
     p.box(steelTop,0,y+2.571,-4.519,span-.357,.189,.892)
     p.box(metal,0,(y+top+2.574)/2,-4.65,.922,top-y-2.574,.647)
     p.box(light,0,y+2.142,-4.023,2.477,.034,.046)
     for(const t of [-1,0,1]){
      const x=t*1.08
      p.box(0x394044,x,y+1.017,-4.578,.882,.046,.688)
      p.cyl(alloy,x,y+1.224,-4.576,.301,.266,.373,16)
      p.cyl(front,x,y+1.453,-4.576,.13,.319,.117,16)
      p.cyl(ink,x,y+1.526,-4.576,.065,.039,.058)
      p.box(coal,x,y+1.36,-4.576,.841,.05,.058)
     }
    }
    if(i!==0&&i!==4){
     frame.box(steelTop,0,y+.932,-1.413,2.718,.108,1.034)
     frame.box(metal,0,y+.265,-1.425,2.649,.071,.88)
     for(const s of side)for(const t of side)frame.box(metal,s*1.26,y+.469,-1.426+t*.401,.068,.889,.068)
     for(let j=-2;j<=2;j++){
      frame.box(0x78858a,j*.492,y+1.044,-1.381,.432,.126,.64)
      frame.box(steelTop,j*.492,y+1.116,-1.381,.458,.034,.672)
      frame.box(alloy,j*.492,y+1.149,-1.381,.124,.038,.052)
     }
    }
    detail(false);kit.paint?.()
   }
  }
  f.box(muted,edge,9.918,z,.288,.785,w)
  f.box(0xb9b9b2,136.739,4.643,z,.134,.141,w)
 }
 function north(){
  // Only landing/turn coordinates are shared with navigation. Its
  // regular capsule solver still has to validate every approach.
  const routes=[
   [[.18,-10.664],[11.947,-10.664]],
   [[64.451,5.31],[64.451,-2.815],[72.537,-2.815]],
   [[102.549,5.31],[102.549,-2.815],[94.463,-2.815]]
  ].map(steps=>steps.map(([a,b])=>f.p(a,b)))
  current.access={roof:H,rampExit:f.p(15.5,-9.219),lookAt:f.p(18.6,-13.409),
   entrances:routes.map(s=>s[0]),paths:routes,
   lift:{centre:f.p(6,-8.056),bottom:f.p(.26,-8.056),top:f.p(11.685,-8.056)},
   turns:[62,105].map((o,i)=>{
    const dir=i?-1:1
    return {level:B,path:i+1,from:f.p(o+dir*2.451,-1.071)}
   }),coverage:f.rect(68.5,-14.961,137.28,40.678)}
  fold(105,121,-43.641,1.586,10.103,11.46)
  fold(121,137.573,-43.641,1.586,10.103,11.46)
  const wall=-7.412,back=-20.41
  endKitchen(back)
  fittedHall(105,133.162,wall,12.998,false)
  slab(105,137,back,wall,S,.194)
  slab(105,137,back,-.621,H,.653)
  slab(133.162,137,-43,back,H,.653)
  slab(133.162,137,-43,back,S,.176)
  guard(105,-4.84,H,105,-.621)
  guard(105,-.621,H,137,-.621)
  strip(105,137,-.621,H)
  for(const y of [S,H])facade(105,133.162,wall,y,5)
  for(let j=0;j<5;j++)pier(105.617+7.737*j,-.049,10.218,.763,.97)
  // Wrap the upper gallery around the north end above the entrance road.
  returnWall(133.162,1,wall,back,S)
  mass(0xaaa797,105.096,-8.071,.191,3.92,0,H,true)
  guard(137,-.621,H,137,-42.943)
  guard(137,-42.943,H,133.162,-42.943)
  const p=f.sub(137,-21.815,1,1,-PI/2)
  p.box(pearl,0,H-.331,0,42.385,.683,.172)
  p.box(0x8b9294,0,H-.627,.091,42.384,.059,.048)
  for(let i=0;i<10;i++){
   const z=-4.575-i*4.01
   f.box(ink,135.078,9.619,z,.949,.142,.361)
   f.box(light,135.078,9.54,z,.882,.038,.211)
   pier(136.744,z,9.946,.489,.484)
   p.box(0x505b5b,(4.014*i-17.144),H-.313,.079,.018,.647,.029)
  }
 }
 return b=>{
  current=b
  b.collision=[]
  if(b.id==='NS-FOOD')north()
  if(b.id==='NS-REFECTORY'){southSection(37.2,62);centre()}
  if(b.id==='NS-REFECTORY-S')southSection(0,37.2)
  detail(false);kit.paint?.()
 }
}
