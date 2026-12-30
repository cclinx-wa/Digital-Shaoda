// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | aff0400fe7a4de23
// Hexi. The forecourt datum is the centre of the south front. See
// spatial/rocks.md for the measured spans, photographic evidence and limits.
import * as T from './three.module.js'
import {competitionVenue} from './mabaoxing.js'
import {deep,volume,gym} from './rock_letters.js'
import {glazing,tube,plantPot,indoorFinish} from './rooms.js'
const {PI,sin,cos,abs,min,max,round,hypot}=Math
const Q=PI*.5,sides=[-1,1]
const ink=0x23292d,steel=0x697174,silver=0xa6aaa6,eggshell=0xd7d8cf,
 smoke=0x454e53,shadow=0x14191d,alum=0x9a9d98,concrete=0xc3c2b9,slate=0x565c60

function cutShape(poly){
 const path=(a,p)=>{
  for(let j=0;j<a.length;j+=2)p[j?'lineTo':'moveTo'](.001*a[j],.001*a[j+1])
  p.closePath()
  return p
 }
 const s=path(poly[0],new T.Shape())
 s.holes=poly.slice(1).map(a=>path(a,new T.Path()))
 return s
}
const cache=new Map()
export function inscription(kit,f,profile,x,y,z,w,h,d,color){
 if(!kit.batch)return
 let g=cache.get(profile)
 if(!g){
  const forms=profile.rings.map(cutShape)
  g=new T.ExtrudeGeometry(forms,{depth:1,steps:1,bevelEnabled:false,curveSegments:1})
  g.userData.distScale=1.72
  cache.set(profile,g)
 }
 const [u,v]=f.p(x,z)
 kit.batch(g,color,u,y,v,w/profile.length,h,d,f.a)
}

// The two facilities share a blue double peak on an elliptical white base.
const emblem={length:1,rings:[[[-362,-358,-186,473,0,163,194,476,371,-358,149,-358,86,-141,0,-322,-81,-144,-142,-358]]]}
function badge(kit,f,x,y,z,w){
 if(!kit.batch)return
 if(!cache.has('ring')){
  for(const [name,h] of [['rim',.614],['oval',.564]]){
   const s=new T.Shape()
   s.absellipse(0,-.128,.5,h/2,0,2*PI)
   cache.set(name,new T.ExtrudeGeometry(s,{depth:.031,bevelEnabled:false,curveSegments:16}))
  }
 }
 const [u,v]=f.p(x,z),[u1,v1]=f.p(x,z+.032*w)
 kit.batch(cache.get('rim'),0xedece0,u,y,v,w,w,w,f.a)
 kit.batch(cache.get('oval'),0xdf541e,u1,y,v1,w*.934,w*.932,w,f.a)
 inscription(kit,f,emblem,x,y+.02*w,z+.063*w,w*1.053,.975*w,.034*w,0xecece0)
 inscription(kit,f,emblem,x,y+.02*w,z+.099*w,w,.945*w,.027*w,0x1558a3)
}

export function riverside(map,kit,helpers){
 const {Frame,block,detail,finish,roof,stone,duct}=helpers
 const glass=glazing(kit),railGlass=glazing(kit,true),light=tube(kit)
 const tile=finish('concrete','岩土中心浅灰石板',3.771,`
  vec2 tex=sxP.xz-vec2(-202.9,-330.);
  vec2 xz=vec2(dot(tex,vec2(.8784,.4779)),dot(tex,vec2(-.4779,.8784)));
  float yAxis=abs(dot(sxN.xz,vec2(.8784,.4779)));
  vec2 face=abs(sxN.y)>.7?xz:vec2(mix(xz.x,xz.y,step(.7,yAxis)),sxP.y);
  vec2 uv=(face+vec2(.322,-.191))/vec2(1.151,.586);
  vec2 seam=abs(fract(uv+.5)-.5);
  vec2 w=max(fwidth(uv),vec2(.0001));
  vec2 band=1.-smoothstep(vec2(.003,.006),vec2(.008,.014)+w*.64,seam);
  float line=max(band.x,band.y)*(1.-smoothstep(.058,.34,max(w.x,w.y)));
  float fleck=fract(sin(dot(floor(uv),vec2(1.918,12.178)))*2793.);
  vec3 rock=mix(vec3(.597,.581,.53),vec3(.652,.672,.671),smoothstep(28.,29.,xz.x));
  float drip=(.49+.5*sin(39.*face.x+sin(21.47*face.x)))*(1.-smoothstep(.14,1.21,sxP.y));
  diffuseColor.rgb=mix(rock,diffuseColor.rgb,.148)*(.976+.047*fleck-.203*line-.144*drip-.23*(1.-smoothstep(.05,.47,sxP.y)));
  `,0xd1d0c8)
 const paint=indoorFinish(kit,'河西实验厅',`
  float rise=smoothstep(.1,3.9,sxP.y);
  float l=.88+.12*rise;
  vec3 room=vec3(.206,.232,.251)+sxNight*vec3(.174,.163,.135);
  outgoingLight=outgoingLight*mix(.45,.18,sxNight)*l+diffuseColor.rgb*room*l;
 `)
 const louver=0x666c6f,windowFrame=0x465159,seal=0x262b2e
 function panel(f,x,y,z,w,h,panes=2,material='darkglass',vent=true){
  // A real reveal on four sides. The aperture survey is associated with
  // this face, including the return of each step in the outer wall.
  f.box(seal,x,y,z-.052,w+.089,h+.084,.094)
  kit.roomFace?.(f.a)
  f.box(material,x,y,z+.026,w-.038,h-.062,.068)
  kit.roomFace?.(null)
  f.box(silver,x,y-.5*h,z+.091,w+.154,.072,.201)
  detail(true)
  for(const sign of sides){
   f.box(windowFrame,x+sign*(.5*w-.023),y,z+.075,.053,h,.071)
   f.box(windowFrame,x,y+sign*(.5*h-.035),z+.084,w,.053,.085)
  }
  for(let j=1;j<panes;j++)f.box(windowFrame,x+w*(j/panes-.5),y,z+.071,.043,h,.086)
  if(vent)f.box(steel,x,y-h*.257,z+.081,w,.053,.094)
  detail(false)
 }
 function grill(f,x,y,z,w,h,n=11){
  f.box(ink,x,y,z,w,h,.081)
  detail(true)
  for(let i=0;i<n;i++)f.box(louver,x,y+((i+.5)/n-.5)*h,z+.071,w-.047,min(.068,h/n*.38),.114)
  detail(false)
 }
 const fan=new T.RingGeometry(.196,.226,18)
 function cooler(f,u,y,z,size=1){
  const p=f.sub(u,z,0,0)
  const a=(m,x,h,d,w,t,b)=>p.box(m,x*size,y+h*size,d*size,w*size,t*size,b*size)
  a(0xdddcd2,0,0,.341,.946,.653,.422)
  a(steel,.101,-.016,.566,.681,.59,.034)
  a(ink,.103,-.008,.583,.523,.539,.022)
  detail(true)
  const [x,v]=p.p(.103*size,.604*size)
  kit.batch?.(fan,alum,x,y,v,size,size,size,p.a)
  for(let j=-4;j<=4;j++)a(alum,.105+j*.054,-.006,.609,.012,.483,.018)
  for(let j=-3;j<=3;j++)a(0x778081,.103,j*.067,.604,.49,.014,.019)
  a(0x315881,-.338,.113,.566,.168,.066,.014)
  for(const k of sides){
   a(steel,k*.339,-.369,.303,.06,.064,.581)
   a(steel,k*.339,-.422,.082,.071,.505,.078)
   p.beam(alum,[k*.339*size,y-.678*size,.079*size],[k*.339*size,y-.359*size,.53*size],.035,.031)
  }
  a(0xb1b3b2,-.524,-.228,.254,.044,.577,.058)
  a(0xb1b3b2,-.524,-.513,.152,.044,.041,.251)
  detail(false)
 }
 function boxTop(f,x,v,w,d,y,collar=true){
  f.box(roof,x,y-.112,v,w+.022,.201,d+.029)
  if(!collar)return
  for(const k of sides){
   f.box(0x9b9b94,x+k*(w/2-.091),y+.14,v,.181,.326,d+.011)
   f.box(0x9b9b94,x,y+.14,v+k*(d/2-.09),w,.326,.178)
  }
 }
 function roofPlant(p,x,y,z){
  p.box(steel,x,y+.213,z,5.767,.425,2.855)
  p.box(0xa4b4b7,x,y+1.267,z,5.631,1.849,2.725)
  for(const k of sides){
   for(let j=0;j<6;j++)p.box(silver,x+(j-2.5)*.928,y+1.267,z+k*1.368,.041,1.903,.066)
   for(const t of [-.88,0,.88])p.box(silver,x,y+1.267+t,z+k*1.381,5.67,.041,.066)
  }
  p.box(silver,x,y+2.21,z,5.803,.122,2.761)
  for(let j=-2;j<=2;j++)p.cyl(steel,x+j*1.035,y+2.308,z,.339,.42,.167,14)
 }
 function deepFront(b,f){
  b.collision=[]
  const body=(l,r,back,front,h,bottom=-.18,m=tile)=>{
   const x=(l+r)/2,z=(back+front)/2,w=r-l,d=front-back
   f.box(m,x,.5*(bottom+h),z,w,h-bottom,d)
   block(b,f,x,z,w,d,bottom,h)
  }
  // A 7-level bar, both ends set back by one stone bay. Keep a clear
  // recessed lobby in the centre and separate the three stepped rear bays.
  const A=-17.35,Y=23.8,flank=6.39
  body(-20.48,20.78,A,-6.89,Y-.17)
  body(-20.485,-flank,-6.94,-.215,Y-.185)
  body(flank,20.775,-6.94,-.215,Y-.187)
  body(-flank,flank,-6.93,-.204,Y-.189,3.956)
  body(-23.52,-20.47,A,-1.865,Y-.23)
  body(20.767,23.52,A,-1.86,Y-.21)
  const vertical=(x0,x1,v,y=19.44)=>f.box(tile,(x0+x1)/2,(y+3.929)*.5,v,abs(x1-x0),y-3.929,.394)
  const strip=(u,w,h,y,m=tile,v=0)=>f.box(m,u,y,v,w,h,.396)
  strip(.151,41.291,.263,23.665,alum,.084)
  strip(.151,41.291,.336,20.592,steel,.047)
  strip(.15,41.3,.697,19.989)
  strip(.15,41.3,.389,23.365)
  for(let i=0;i<19;i++){
   const x=.119+(i-9)*1.958
   panel(f,x,21.937,-.171,1.024,2.174,1,'blueglass',false)
   f.box(tile,x+.987,21.946,-.024,.872,2.418,.377)
  }
  for(const k of sides){
   f.box(tile,.151+k*19.575,21.91,-.026,2.153,2.427,.371)
   f.box(alum,.15+k*22.082,23.653,-1.91,2.8,.272,.36)
  }
  for(const k of sides){
   const left=k<0
   const columns=[[4.533,1.116],[6.247,1.079],[8.436,1.123],[10.155,1.077],[12.327,1.108],[14.036,1.134],[16.392,1.131]]
   const center=.113
   // Split stone piers cast actual relief shadows down five rows of glass.
   const gap=[[3.643,3.952],[5.112,5.682],[6.822,7.857],[9.014,9.588],[10.726,11.759],
              [12.899,13.45],[14.621,15.808],[17.004,left?20.592:20.667]]
   for(const [from,to] of gap)vertical(center+k*from,center+k*to,-.007)
   for(let j=0;j<5;j++){
    const y=5.676+j*3.151
    for(let i=0;i<columns.length;i++){
     const [u,w]=columns[i],x=center+k*u
     panel(f,x,y,-.174,w,1.85,1,(j*3+i+(left?7:2))%11===2?'lit':'blueglass')
     if(j<4)f.box(0xaca9a5,x,y+1.578,-.132,w+.07,1.322,.165)
    }
   }
   // Ground-floor bays have a higher transom and a raised granite sill.
   for(const [x,w] of [[7.09,1.583],[9.796,2.94],[13.756,2.947],[16.386,1.146]]){
    const cx=center+k*x
    panel(f,cx,2.019,-.16,w,2.222,w>2.1?3:1,'darkglass',false)
    f.box(steel,cx,2.608,-.087,w,.067,.114)
    f.box(tile,cx,3.937,-.005,w+.203,1.546,.362)
    f.box(tile,cx,.416,-.015,w+.203,.844,.398)
   }
   f.box(0xaaaba0,13.49*k+.14,.157,.196,14.13,.307,.105)
  }
  // A cool dark central strip and a louver on either side of its windows.
  f.box(0x646867,.114,12.15,-.043,7.564,15.338,.348)
  for(let j=0;j<5;j++){
   const y=5.67+3.151*j
   panel(f,.114,y,.105,5.447,1.896,6,j===2?'lit':'darkglass')
   for(const k of sides)grill(f,.114+k*3.221,y,.149,.689,1.911,12)
   if(j<4)f.box(0x656b6c,.114,y+1.59,.134,7.33,1.187,.03)
  }
  for(const [x,y,s] of [[-13.6,21.246,.998],[-9.54,21.246,1.03],[4.02,21.244,.875],[11.668,21.246,1.067],
   [-13.23,16.874,.886],[-9.91,16.94,1.021],[10.31,16.963,.877],[-13.32,13.96,.972],[-10.11,13.929,.98],
   [3.889,13.931,.83],[9.11,13.916,.926],[-13.34,7.476,1.022],[-5.051,7.438,.852]])cooler(f,x,y,.177,s)
  for(const k of sides){
   const x=k*22.147+.073
   for(let i=0;i<6;i++){
    const y=i?5.65+(i-1)*3.151:2.02
    panel(f,x,y,-1.833,1.538,i?1.912:2.446,1,i===2?'lit':'darkglass')
    if(i)grill(f,k*21.066+.075,y,-1.827,.543,1.84,10)
   }
   panel(f,x,21.58,-1.831,1.552,2.812,1,'blueglass')
   const side=f.sub(k*23.52,(A-1.86)*.5,15.49,0,k*Q)
   const p=k*1.29
   for(let j=1;j<=6;j++)panel(side,p,5.61+(j-1)*3.169,.039,2.106,j>3?3.198:2.066,1,'blueglass',false)
   panel(side,p,1.563,.043,2.189,2.957,2,'darkglass',false)
   side.box(0xa3a39f,p,3.317,.698,3.073,.172,1.622)
   side.box(alum,0,23.634,.026,15.78,.328,.244)
   side.box(steel,-5.2*k,11.673,.073,.094,23.34,.099)
   for(let i=1;i<7;i++)side.box(ink,-5.2*k,.44+i*3.22,.103,.133,.076,.139)
   f.box(0xada69c,.15+20.685*k,19.682,.243,.068,8.184,.092)
  }
  boxTop(f,.15,-8.728,41.26,17.29,Y-.142,false)
  for(const k of sides)boxTop(f,k*22.05,-9.682,2.981,15.35,Y-.19,false)
  roofPlant(f,-7.481,23.754,-9.67)
  for(const x of [-14,-2.2,5.201,12.704])duct(f,x,23.715,-13.711)
  roofLetters(f)
  rockLobby(b,f)
  rockWings(b,f)
 }
 function roofLetters(f){
  // Letter baselines stand on open triangular braces. The sky remains
  // visible between characters when the viewpoint is down on the street.
  for(const h of [24.127,24.821])f.box(steel,-.414,h,-.405,36.451,.056,.064)
  for(let i=0;i<23;i++){
   const x=-18.32+i*1.623
   f.box(steel,x,24.677,-.447,.048,1.934,.053)
   f.beam(alum,[x,25.529,-.427],[x,23.785,-1.5],.053,.049)
   f.box(smoke,x,23.809,-1.034,.117,.085,1.499)
   if(i%2)f.box(0x97978d,x,23.899,-.097,.248,.158,.226)
  }
  inscription(kit,f,deep,.863,25.19,-.373,34.05,1.937,.138,0x13499d)
  badge(kit,f,-17.54,25.241,-.516,2.55)
 }
 function rockWings(b,f){
  const wing=(a,c,z0,z1,h,levels,flag=0)=>{
   const w=c-a,d=z1-z0,x=(a+c)/2,v=(z0+z1)/2
   block(b,f,x,v,w,d,0,h)
   f.box(tile,x,h*.5-.153,v,w,h+.113,d)
   boxTop(f,x,v,w+.229,d+.175,h-.133)
   const wall=(side,len,isNorth=false)=>{
    for(let j=0;j<levels;j++){
     const n=round(len/(levels===1?4.77:3.43))
     const pitch=len/n
     for(let i=0;i<n;i++){
      const u=pitch*(i+.5-n*.5)
      if(j===0&&isNorth&&i===Math.floor(n/2)){
       panel(side,u,1.51,.048,2.484,2.938,3,'darkglass',false)
       side.box(slate,u,3.197,.661,3.154,.15,1.543)
       if(levels===1)continue
      }else{
       const y=levels===1?h*.68:2.093+j*3.27
       panel(side,u,y,.041,levels===1?pitch*.706:1.743,levels===1?1.979:1.719,levels===1?3:2,j===2&&i%3===1?'lit':'blueglass')
       if(levels>2&&((i*4+j*5)%11===3||(i===1&&j===4)))cooler(side,u+.582,y-1.167,.11,.961)
      }
     }
    }
    for(const k of sides)side.box(steel,(len*.5-.367)*k,(h-.35)*.5,.058,.094,h-.18,.087)
    side.box(silver,0,h-.412,.061,len+.112,.276,.199)
   }
   wall(f.sub(x,z0,w,0,PI),w,true)
   if(flag!==0)wall(f.sub(flag<0?a:c,v,d,0,flag*Q),d)
   else for(const k of sides)wall(f.sub(k<0?a:c,v,d,0,k*Q),d)
   for(let i=0;i<(levels===1?1:3);i++)duct(f,x+(i-1)*2.9,h,v+2.72,1.834)
   return {x,v,w,d}
  }
  // The 1F bays each contain high equipment. The western corner is cropped.
  wing(-23.52,-10.32,-32.67,-17.35,9.904,1,-1)
  f.box(tile,-14.888,4.751,-34.737,9.133,9.776,4.222)
  boxTop(f,-14.888,-34.737,9.169,4.293,9.748)
  block(b,f,-14.888,-34.737,9.136,4.22,-.1,9.921)
  const rear=f.sub(-14.888,-36.85,9.132,0,PI)
  for(const u of [-2.365,2.365])panel(rear,u,6.37,.046,3.217,1.922,3)
  panel(rear,1.103,1.501,.042,2.603,2.905,2,'darkglass')
  wing(-10.32,4.32,-39.85,-17.35,17.296,5)
  wing(4.32,23.52,-43.59,-17.35,10.2,1,1)
  const upper=f.sub(0,-17.35,47.04,0,PI)
  for(let j=0;j<4;j++)for(let i=-6;i<=6;i++){
   const h=12.049+j*3.136
   if(abs(i*3.372+3.16)<7.46&&h<17.7)continue
   panel(upper,i*3.372,h,.031,2.214,1.941,2,'darkglass')
  }
 }
 function rockLobby(b,f){
  // The atlas now connects both inner doorways to the teaching spaces.
  const F=.205
  const doors=kit.floorPlans?.buildings.find(q=>q.id===b.id)?.levels[0]?.links
    ?.filter(e=>e.code?.startsWith('HX-GEO-1-reception-'))
  const through=doors?.length===2
  const lock=(x,z,w,d,lo=0,hi=4.188)=>block(b,f,x,z,w,d,lo,hi)
  const open=7.976,side=2.37
  f.box(stone,0,.032,.165,13.812,.173,5.912)
  f.box(0xaea99b,0,.124,1.807,12.757,.162,1.403)
  f.ground(0,2.91,13.804,1.319,.115)
  f.ground(0,-2.127,12.662,9.407,F)
  f.box(tile,0,3.921,1.017,12.796,1.529,2.337)
  f.box(silver,0,4.708,1.23,13.286,.177,2.49)
  f.box(slate,0,4.594,2.279,12.834,.074,.23)
  lock(0,1.023,12.784,2.396,3.167,4.781)
  f.box(ink,0,3.115,1.421,open+.074,.168,1.587)
  f.box(silver,0,3.015,2.544,7.342,.119,1.091)
  for(const k of sides){
   f.box(tile,k*5.185,1.516,1.034,side+.038,3.395,2.246)
   lock(k*5.182,.921,2.416,2.474)
   f.box(0x777a74,5.185*k,.397,2.188,2.413,.405,.152)
   f.box(0x555a5b,3.984*k,1.572,1.136,.072,2.978,2.137)
   f.box(alum,k*5.875,4.257,2.329,.285,.196,.315)
   f.box(silver,k*5.875,4.176,2.442,.27,.097,.158)
   if(k===1)grill(f.sub(6.39,.77,2.112,0,Q),0,.698,.032,1.472,.951)
   for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const x=k*(4.441+.71*i),y=1.76+.475*j
    f.box(0x785b38,x,y,2.179,.648,.406,.042)
    f.box(0xbe985b,x,y,2.211,.607,.365,.031)
    detail(true)
    for(const [v,w] of [[.067,.342],[-.003,.421],[-.074,.271]])f.box(0x836037,x,y+v,2.232,w,.021,.009)
    detail(false)
   }
   for(const v of [.12,1.232,2.293])f.box(alum,k*3.947,1.587,v,.094,2.956,.086)
   for(const v of [.59,1.789])f.box(steel,k*3.942,2.966,v,.121,.176,1.116)
   // Two fixed leaves on either side of the paired centre opening.
   for(let j=0;j<2;j++){
    const x=k*(2.25+j*1.121)
    f.box(glass,x,1.562,.078,1.095,2.681,.048)
    for(const a of sides)f.box(0x4d514d,x+a*.553,1.568,.089,.059,2.794,.126)
    f.box(silver,x,1.228,.124,1.062,.056,.024)
   }
   f.box(ink,k*1.416,1.57,.075,.398,2.795,.089)
   f.box(steel,k*1.422,1.578,.132,.323,2.748,.045)
   lock(k*2.616,.046,2.814,.193)
   const door=f.sub(k*1.144,-.516,1.104,0,k*Q)
   door.box(glass,0,1.372,0,1.116,2.261,.038)
   for(const u of sides){
    door.box(alum,u*.542,1.369,0,.053,2.264,.052)
    door.box(steel,0,1.375+u*1.109,0,1.135,.067,.071)
   }
   door.box(steel,k*.401,1.299,-.064,.047,1.241,.051)
   lock(k*1.157,-.522,.107,1.153)
  }
  f.box(glass,0,2.724,.053,2.446,.437,.037)
  f.box(steel,0,2.503,.062,2.452,.061,.117)
  f.box(silver,0,2.932,.089,8.029,.118,.131)
  inscription(kit,f,deep,.61,4.089,2.192,8.749,.622,.068,0x124b8c)
  badge(kit,f,-4.459,3.976,2.171,1.007)
  f.sign('State Key Laboratory of Intelligent Deep Metal Mining and Equipment',.616,3.595,2.235,8.648,.215,'#ad4a24',null)
  // Short accessible ramp, with the curb kept outside the walking width.
  f.slope(-3.63,5.427,.037,-3.63,2.133,F,1.342,stone,false)
  for(const x of [-4.261,-3.004]){
   for(const z of [2.206,3.816,5.362])f.cyl(silver,x,.568,z,.021,.028,.967,10)
   for(const h of [.471,.791,1.041])f.beam(silver,[x,h+.072,2.204],[x,h-.082,5.393],.042,.041)
   lock(x,3.793,.043,3.184,0,1.051)
  }
  kit.paint?.(paint)
  f.box(0xc3beb3,0,.026,-3.505,12.893,.354,9.948)
  f.box(0xdfdecf,0,3.83,-3.436,12.863,.273,7.026)
  if(through){
   // Each original timber surround keeps its station. Keep the central
   // logo panel intact and leave the moving leaves to the indoor draw list.
   const half=doors[0].w/2,top=F+doors[0].h,side=6.472-3.651-half
   f.box(0xc7cbc9,0,1.947,-6.817,2*(3.651-half),3.566,.29)
   for(const s of sides){
    const u=3.651*s
    f.box(0xc7cbc9,s*(6.472-side/2),1.947,-6.817,side,3.566,.29)
    f.box(0xc7cbc9,u,(3.73+top)/2,-6.817,2*half,3.73-top,.29)
    f.box(ink,u,top+.044,-6.607,2*half+.124,.088,.096)
    for(const j of sides)f.box(ink,u+j*(half+.031),top/2,-6.607,.062,top,.096)
   }
  }else f.box(0xc7cbc9,0,1.947,-6.817,12.944,3.566,.29)
  for(const k of sides){
   f.box(0xe1ded5,k*4.308,1.994,-.373,3.372,3.72,.507)
   f.box(0xc0bdb3,k*5.652,1.961,-3.51,1.512,3.613,6.683)
   f.box(0x363c3e,k*4.874,.323,-3.413,.079,.263,6.22)
   lock(k*5.662,-3.497,1.526,6.912)
   const u=3.651*k
   if(!through){
    f.box(ink,u,1.526,-6.619,1.99,2.711,.103)
    for(const j of sides){
     f.box(0x796554,u+.46*j,1.453,-6.554,.859,2.482,.08)
     f.box(0x535d60,u+.46*j,1.85,-6.5,.44,.989,.048)
     f.box(silver,u+.165*j,1.377,-6.466,.039,.357,.049)
    }
   }
   f.box(0x195544,u,3.184,-6.643,.508,.199,.069)
   f.box(light,u,3.18,-6.597,.204,.062,.03)
   for(let j=0;j<3;j++)f.box(light,1.884*k,3.685,-.88-2.312*j,1.19,.064,.292)
   for(let j=0;j<=4;j++)f.box(0x878987,k*(j+.5),.212,-3.515,.009,.014,6.124)
   const px=k*(through?3.296:4.316),pz=through?-1.061:-5.68
   plantPot(kit,f,px,F,pz,1.736,0x499457,true,k*1.54)
   lock(px,pz-.004,.502,.486,0,.79)
  }
  for(let j=0;j<8;j++)f.box(0x878987,0,.212,-.618-.813*j,9.893,.012,.011)
  f.box(0xbfbeba,0,1.757,-6.622,5.09,2.967,.179)
  f.box(0x818681,0,.308,-6.483,5.156,.226,.188)
  badge(kit,f,-1.814,2.201,-6.501,.846)
  f.sign(deep.title,.521,2.228,-6.487,3.481,.197,'#243e55',null)
  // Keep the original counter, catalogue and sample case in place.
  const x=2.735,z=-2.956
  f.box(0x725746,x,.648,z,2.664,.929,.928)
  lock(x,z,2.761,1.07,0,1.274)
  f.box(0xc4c2b6,x,1.141,z,2.756,.093,1.008)
  f.box(0x9b7f62,x,.763,z+.474,2.521,.394,.104)
  f.box(ink,x,1.481,z,.605,.354,.072)
  f.box(shadow,x,1.305,z,.043,.239,.047)
  f.box(ink,x,1.204,z,.239,.028,.211)
  f.box(0xe1d6b8,x-.751,1.227,z+.204,.452,.071,.291)
  f.box(0x635750,x,.731,z-.796,.467,1.048,.512)
  const casework=f.sub(-4.494,-3.033,3.005,0,Q)
  casework.box(0x6d5145,0,.657,0,3.319,.906,.651)
  lock(-4.494,-3.033,.706,3.325,0,2.315)
  for(const y of [1.151,1.838,2.512])casework.box(silver,0,y,0,3.398,.048,.715)
  for(const k of [-1.624,-.532,.532,1.624])casework.box(ink,k,1.863,.297,.044,1.436,.04)
  for(let i=0;i<6;i++){
   const x=-1.339+i*.539
   for(let j=0;j<2;j++){
    const y=1.18+j*.687
    casework.cyl([0xa5a3a2,0x9a755e,0x636c6e,0x48382d][(j+i)%4],x,y+.183,0,.114+i*.004,.116,.362,8)
    casework.box(eggshell,x,y+.106,.223,.143,.064,.041)
   }
  }
  casework.box(glass,0,1.823,.298,3.262,1.357,.029)
  kit.paint?.()
 }
 function testHall(b,f){
  const a=f.sub(40.66,-.76,21.48,50.48),X=10.74,D=50.48,H=b.height
  b.collision=[{poly:b.poly,ymin:0,ymax:H+.19}]
  const stripe=0x5b6161
  const hallPane=(f,u,y,v,w,h,n=2,shade=glass)=>{
   f.box(shade,u,y,v-.166,w+.029,h+.022,.045)
   for(const k of sides){
    f.box(windowFrame,u+k*(w/2-.044),y,v-.069,.078,h,.183)
    f.box(windowFrame,u,y+k*(h/2-.056),v-.059,w,.092,.193)
   }
   f.box(0xbab9b1,u,y-h*.5,v-.042,w+.089,.086,.272)
   for(let j=1;j<n;j++)f.box(windowFrame,u+w*(j/n-.5),y,v-.078,.058,h,.114)
   if(h>1.87)f.box(steel,u,y+.277*h,v-.081,w,.061,.127)
  }
  const wall=(p,l,r,bottom,top,m=tile,h=-.18,d=.355)=>{
   if(top-bottom>.01&&r-l>.01)p.box(m,.5*(l+r),.5*(bottom+top),h,r-l,top-bottom,d)
  }
  const levels=[[1.20,3.485],[4.423,6.283],[7.545,9.392],[10.708,12.631]]
  const bands=(p,slots,length,door,side=false)=>{
   let prev=-.23
   for(let n=0;n<4;n++){
    const [lo,hi]=levels[n]
    const openings=n===0&&!side?[[-8.548,-5.192,3],[-4.32,4.32,6],[5.192,8.548,3]]:slots
    for(const [l,r,m] of openings){
     const ground=n===0
     const begin=ground&&door&&(l===-4.32||r===4.32)
     const fill=ground&&!side&&abs((l+r)*.5)>4.6
     if(begin)continue
     const window=ground?(fill?3:4):m
     wall(p,l,r,prev,lo)
     if(!side&&abs((l+r)*.5)<1){
      for(const k of sides){
       p.box(0x5e6365,3.694*k,(hi+lo)/2,-.065,1.244,hi-lo,.261)
       detail(true)
       for(let j=0;j<13;j++)p.box(steel,3.694*k,lo+.072+.141*j,.083,1.074,.025,.052)
       detail(false)
      }
      hallPane(p,0,(hi+lo)*.5,0,6.167,hi-lo,window)
     }else hallPane(p,(l+r)*.5,(hi+lo)*.5,0,r-l,hi-lo,window)
    }
    prev=hi
   }
   let last=-length/2
   for(const [l,r] of slots){
    const gap=l-last
    wall(p,last,l,!side&&gap>0&&gap<.46?3.485:-.238,12.641)
    last=r
   }
   wall(p,last,length/2,-.238,12.641)
   wall(p,-length/2,length/2,12.63,H-.116)
   p.box(silver,0,H-.157,.061,length+.112,.334,.272)
   p.box(stripe,0,H-.384,.028,length,.066,.174)
  }
  const front=[[-8.548,-7.072,1],[-6.653,-5.192,1],[-4.32,4.32,6],[5.192,6.653,1],[7.072,8.548,1]]
  // Two broad first-level windows replace the paired lights above the sill.
  const closeFront=(p,main)=>{
   bands(p,front,2*X,true)
   for(const k of sides){
    p.box(0x424b50,k*3.573,2.108,-.079,1.443,4.497,.342)
    if(k<0&&main){
     p.box(0x69767b,k*3.543,1.297,.118,1.012,2.311,.094)
     p.box(steel,k*3.543,1.563,.187,.682,.417,.025)
     p.box(0xbfb999,k*3.897,1.133,.218,.027,.374,.088)
    }
   }
   p.box(0x838d97,0,2.203,-.246,5.838,4.469,.188)
   p.box(slate,0,4.201,-.025,8.686,.475,.297)
   p.box(alum,0,4.131,.64,7.416,.168,1.626)
   p.box(stripe,0,4.118,1.446,7.419,.117,.053)
   p.box(eggshell,0,4.183,1.479,7.497,.043,.033)
   detail(true)
   for(let i=0;i<38;i++)p.box(0x737e86,0,.151+.102*i,-.131,5.821,.021,.064)
   for(const k of sides){
    p.box(ink,2.876*k,2.068,-.087,.13,3.867,.17)
    p.beam(alum,[3.38*k,4.641,-.041],[3.38*k,4.205,1.42],.047,.047)
   }
   detail(false)
  }
  closeFront(a,true)
  closeFront(a.sub(0,-D,0,0,PI),false)
  const face=a.sub(0,0)
  face.box(0x969997,0,6.938,-.013,8.729,1.125,.25)
  inscription(kit,face,volume,.632,6.939,.126,6.824,.812,.137,0x5a4b42)
  badge(kit,face,-3.343,6.988,.131,1.198)
  for(const k of sides){
   const p=a.sub(k*X,-D*.5,D,0,k*Q),ls=[]
   for(let i=0;i<11;i++){
    const m=4.213*(i-5)
    ls.push([m-1.292,m+1.292,3])
   }
   bands(p,ls,D,false,true)
   for(const u of [-22.81,-10.662,10.662,22.84]){
    p.box(0xb1b6b7,u,7.851,.134,.119,15.46,.156)
    detail(true)
    for(let i=0;i<7;i++)p.box(steel,u,.738+2.393*i,.146,.163,.079,.213)
    detail(false)
   }
  }
  boxTop(a,0,-D*.5,2*X,D,H-.11,false)
  for(const u of [-8.86,-6.473,-4.17,-1.943,1.852,4.056,6.319,8.472])
   a.box(0xb2b8b5,u,H-.011,-25.24,.092,.064,D-.432)
  kit.paint?.(paint)
  a.box(0xbac1bd,0,-.041,-25.24,21.419,.387,D-.05)
  a.box(0xe1e1d1,0,15.232,-25.24,21.02,.284,D-.3)
  a.box(0x58937c,-.63,.166,-25.24,3.407,.029,D-.36)
  for(const k of sides)a.box(0xe1bc68,-.63+k*1.664,.189,-25.24,.119,.017,D-.375)
  for(let j=0;j<12;j++){
   const z=-2.078-j*4.189
   a.box(0x737e7f,0,14.639,z,20.903,.437,.352)
   a.box(0x808688,0,13.295,z,20.903,.143,.189)
   for(let i=-4;i<4;i++){
    a.beam(0x8c9998,[i*2.486,13.315,z],[(i+.5)*2.486,14.655,z],.103,.111)
    a.beam(0x8c9998,[(i+.5)*2.486,14.655,z],[(i+1)*2.486,13.315,z],.103,.111)
   }
   for(const k of sides){
    const x=9.7*k
    a.box(0xd2d6d0,x,7.465,z,.595,14.981,.623)
    a.box(0x747c7b,x*.945,10.365,z,1.962,.393,.789)
    a.box(light,k*4.905,13.049,z,2.25,.109,.43)
   }
  }
  for(const k of sides)a.box(0x587478,8.711*k,10.912,-25.28,.511,.748,48.98)
  for(const z of [-13.11,-32.842]){
   a.box(0xdb9347,0,11.854,z,18.297,.494,.411)
   a.box(0x7b7a75,1.633,11.388,z,1.562,.493,1.369)
   a.box(0x434846,1.631,9.953,z,.072,2.479,.064)
   a.box(0xd09f4a,1.625,8.774,z,.38,.25,.241)
  }
  // Shallow control bay, a desk, displays and a row of instrument cabinets.
  const bay=a.sub(-6.142,-4.276)
  for(let i=0;i<28;i++){
   const t=i*.791
   bay.box(i%2?0x6da3ad:0x72afc0,-2.361+.116*i,2.729,3.632+.023*cos(t),.124,1.463+.062*sin(t),.033)
  }
  bay.box(0xe1e2da,0,3.973,0,7.627,.24,7.592)
  bay.box(0xabb4b5,0,1.991,-3.622,7.679,3.621,.23)
  // Keep the original control room and equipment. Only its east return
  // opens into the testing hall. The moving leaves belong to the atlas.
  const entry=kit.floorPlans?.buildings.find(q=>q.id===b.id)?.levels[0]?.links?.find(e=>e.code==='HX-GEO-E-1-control')
  if(entry){
   const side=(7.238-entry.w)*.5,top=3.7855,head=entry.y+entry.h
   for(const k of sides)bay.box(silver,3.741,1.955,k*(side+entry.w)*.5,.152,3.661,side)
   bay.box(silver,3.741,(top+head)*.5,0,.152,top-head,entry.w)
   const frame=bay.sub(3.741,0,0,0,Q)
   frame.box(0x294954,0,head+.264,.091,1.171,.31,.036)
   frame.sign('试验中控室',0,head+.264,.113,.848,.17,'#f0f1eb',null)
  }else bay.box(silver,3.741,1.955,0,.152,3.661,7.238)
  for(const x of [-2.379,-.437,1.533]){
   bay.box(0xb2c0bc,x,.896,1.716,1.889,.139,.851)
   bay.box(0x79969d,x,.583,1.772,1.704,.685,.515)
   bay.box(ink,x,1.393,1.569,.824,.423,.066)
   bay.box(0x296071,x,1.395,1.626,.782,.391,.031)
   bay.box(silver,x,.979,1.514,.049,.408,.046)
   bay.box(ink,x,.99,1.953,.592,.055,.179)
   bay.box(0x254657,x,.635,2.787,.431,.102,.487)
   bay.box(0x355363,x,.934,2.976,.441,.539,.066)
   bay.box(steel,x,.404,2.802,.079,.504,.081)
   bay.box(light,x,3.841,.56,.707,.051,.702)
  }
  for(let i=0;i<6;i++){
   const x=-2.722+i*1.075
   bay.box(0x667781,x,1.486,-3.19,.969,2.674,.59)
   bay.box(0x414e51,x,1.858,-2.841,.613,.395,.137)
   bay.box(0x899393,x,1.043,-2.834,.842,.842,.119)
   bay.box(i%2?0x3eaf6c:0xc38d38,x+.219,2.291,-2.865,.081,.094,.109)
  }
  function testFrame(x,v,h,w){
   const q=a.sub(x,v,0,0,x>0?-Q:Q)
   q.box(0x306774,0,.638,0,w+.773,.992,3.883)
   for(const k of sides){
    const u=k*(w*.5-.443)
    q.box(0x23737c,u,h*.5,0,1.098,h,2.694)
    q.box(0x194b5e,u,h*.53,1.431,.924,h*.781,.292)
    q.cyl(silver,u,h*.44,1.694,.117,.117,h*.773,12)
    q.box(0x487d8d,k*.68,1.118,2.124,.243,.319,3.831)
   }
   q.box(0x246575,0,h-.537,0,w+.226,1.095,2.954)
   q.cyl(0x939b9d,0,h-1.646,0,.934,.789,1.535,24)
   q.cyl(0x7c8582,0,h*.48,0,.534,.614,h*.394,18)
   q.box(0x4d5b5f,0,1.906,.321,w*.522,1.364,2.438)
   q.box(0x365a62,0,1.802,2.461,2.23,.441,1.893)
  }
  testFrame(5.716,-5.032,7.574,5.24)
  testFrame(5.473,-18.491,8.786,5.733)
  testFrame(-5.72,-29.162,8.149,5.493)
  testFrame(5.407,-39.34,8.721,5.83)
  for(let i=0;i<7;i++){
   const z=-1.63-2.122*i
   a.cyl(silver,1.834,.718,z,.036,.039,1.131,9)
   a.cyl(steel,1.834,.212,z,.196,.223,.111,12)
   if(i)a.box(0xa6212d,1.834,1.245,z+1.061,.034,.073,2.118)
  }
  kit.paint?.()
 }
 function rockFrontage(b,f){
  const slab=(m,l,r,p,q,y)=>f.box(m,(l+r)/2,y-.043,(p+q)/2,r-l,.086,q-p)
  // R069 is the centre of a narrow through drive. R068 already owns
  // the asphalt of the main loop. Continuous inlets along both kerbs.
  slab(stone,-23.719,23.585,-2.178,10.647,.053)
  slab('road',23.568,29.953,-55.396,12.103,.046)
  slab('road',29.904,54.172,-.861,8.538,.042)
  slab('road',51.401,57.943,-53.249,5.002,.049)
  slab('road',25.413,55.841,-56.871,-51.379,.043)
  slab('road',-9.871,25.536,-50.339,-46.013,.039)
  slab('road',57.919,77.421,-31.219,3.299,.048)
  for(const x of [23.711,29.754,51.67,57.705]){
   const end=x<25?10.432:-.917
   f.box(steel,x,.055,(end-50.702)*.5,.242,.027,end+50.702)
   detail(true)
   for(let i=0;i<9;i++){
    const z=-47.152+5.79*i
    f.box(ink,x,.074,z,.192,.024,.68)
    for(let t=-3;t<=3;t++)f.box(steel,x,.091,z+.092*t,.201,.018,.036)
   }
   detail(false)
  }
  for(const k of sides){
   f.box(0x959792,12.814*k,.078,10.543,21.188,.107,.163)
   f.box(0x6497b0,12.748*k,.041,10.82,21.284,.014,.083)
   f.box(0xbebeb0,26.68+k*2.492,.055,-24.408,.059,.014,47.79)
   for(let i=0;i<5;i++)f.box(0xd7a84f,k*(2.697+i*4.861),.042,13.8,2.386,.014,.116)
  }
  for(let j=-4;j<=4;j++)if(j&&j!==-4)f.box(0x939492,j*5.568,.058,5.362,.022,.009,9.885)
  for(const x of [61.328,74.224]){
   for(let j=0;j<=12;j++){
    const z=-29.166+j*2.56
    f.box(0xd4d1c5,x,.062,z,5.291,.016,.089)
    if(j!==12){
     const xx=x+(x<62?-1:1)*1.842
     f.box(steel,xx,.152,z+1.28,.16,.212,1.722)
     for(const k of sides)f.box(0xd49c4a,xx,.162,z+1.28+k*.511,.183,.23,.233)
    }
   }
  }
  function bed(x,v,w,d){
   f.box(0x534234,x,.091,v,w,.168,d)
   for(const k of sides){
    f.box(alum,x,.129,v+k*d/2,w+.118,.182,.133)
    f.box(alum,x+k*w/2,.128,v,.129,.176,d)
   }
  }
  bed(19.56,2.71,6.921,4.934)
  bed(-20.05,2.38,6.273,4.694)
  bed(33.823,.426,7.426,1.49)
  bed(47.546,.426,7.236,1.489)
  for(const x of [16.338,-15.937]){
   const v=5.071
   f.cyl(silver,x,2.338,v,.039,.058,4.636,10)
   f.cyl(slate,x,.323,v,.083,.141,.59,10)
   f.obstacle(x,v,.094,4.712)
   const [px,pz]=f.p(x,v)
   kit.lamps?.push(px,4.62,pz)
   for(const k of sides){
    f.beam(alum,[x,4.064,v],[x+.363*k,4.703,v],.057)
    f.box(alum,x+.398*k,4.715,v,.234,.118,.406)
    f.box(light,x+.398*k,4.657,v,.208,.055,.337)
   }
  }
  const u=22.883,v=5.525
  f.cyl(0xa23e2e,u,.465,v,.082,.094,.798,12)
  f.cyl(0xbd4838,u,.893,v,.036,.129,.126,12)
  f.box(silver,u,.643,v,.368,.109,.132)
  f.cyl(steel,u,.137,v,.142,.164,.164,12)
  f.obstacle(u,v,.122,.987)
 }
 function build(b){
  const f=new Frame({x:b.frontAnchor[0],z:b.frontAnchor[1],a:-b.angle*PI/180})
  if(b.id==='HX-GEO-E')testHall(b,f)
  else {deepFront(b,f);rockFrontage(b,f)}
 }
 const title=(f,...args)=>inscription(kit,f,gym,...args)
 return {build,...competitionVenue(kit,helpers,{glass,railGlass,light,panel,grill,title})}
}
