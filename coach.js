// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 1d435a5e95e137fb
// A mid-length low-floor bus for the campus corridors. Shaoxing green/ivory
// and round lamps after the Ankai delivery photographs. Dimensions and trim
// are inferred. No route number, commercial livery, company logo or timetable.
import * as T from './three.module.js'
const {PI,abs,sin,cos,min,max,sqrt}=Math
const clamp=t=>max(0,min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const paint=0x83bb43,lime=0x9ac953,deep=0x3b8755,pine=0x286357,moss=0x6a9e37,
 blackSteel=0x1f282b,frame=0x20282c,seal=0x121819,ash=0x414a4d,tyre=0x212123,chrome=0xbec4c2,alloy=0x89928e,
 glass=0x496576,alabaster=0xe6e9d9,ivory=0xdadde1,pole=0xe1ac3d,stop=0xc53c24,
 lamp=0xe5ede6,fall=0xf6a32e
const doors=[-1.206,3.578],axles=[-2.662,2.411],W=1.191
function outline(w,h,r){
 const a=w*.5,b=h*.5,p=new T.Shape()
 r=min(a,b,r)
 p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,-b+r)
 p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b)
 p.lineTo(-a+r,b);p.quadraticCurveTo(-a,b,-a,b-r)
 p.lineTo(-a,-b+r);p.quadraticCurveTo(-a,-b,-a+r,-b)
 return p
}
function trim({add,pipe}){
 function tray(c,x,y,z,w,h,d,r=.055,b=.013){
  const g=new T.ExtrudeGeometry(outline(w-2*b,d-2*b,r),{depth:h-2*b,steps:1,bevelEnabled:b>0,
    bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:6})
  add(g.rotateX(-PI/2),c,x,y-.5*h+b,z)
 }
 function cover(c,x,y,z,w,h,depth,r=.032,angle=0){
  const g=new T.ExtrudeGeometry(outline(w,h,r),{depth,bevelEnabled:false,curveSegments:4})
  add(g.translate(0,0,-depth/2).rotateY(angle),c,x,y,z)
 }
 function panel(c,x,y,z,w,h,r=.039,angle=0){
  const g=new T.ShapeGeometry(outline(w,h,r),4)
  add(g.rotateY(angle),c,x,y,z)
 }
 function ring(c,x,y,z,w,h,r,thick,angle=0){
  const p=outline(w,h,r)
  p.holes.push(outline(w-2*thick,h-2*thick,max(.016,r-thick)))
  add(new T.ShapeGeometry(p,4).rotateY(angle),c,x,y,z)
 }
 function strip(c,points,r,n=6){
  for(let j=1;j<points.length;j++)pipe(c,points[j-1],points[j],r,n)
 }
 function grid(c,rows,flip=false){
  const n=rows[0].length,index=[],g=new T.BufferGeometry()
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const a=(j-1)*n+i-1,b=a+1,d=a+n,e=d+1
    if(flip)index.push(a,d,b,d,e,b);else index.push(a,b,d,b,e,d)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*rows.length*2),2))
  g.setIndex(index);g.computeVertexNormals();add(g,c)
 }
 return {panel,ring,tray,cover,strip,grid}
}
// Convex windscreen. A dark lip between the gasket and the central window
// gives depth where you can see the dashboard through the front.
function glassNose(grid,c,offset,side=1){
 let rows=[]
 for(let j=0;j<7;j++){
  const v=j/6,b=[]
  for(let i=0;i<21;i++){
   const k=i*.1-1
   const w=1.059-.066*(1-sin(PI*v))**8
   b.push([side*(4.565+.069*(1-k*k)-.047*v*v-.055*k**6+offset),
    1.126+1.482*v+.074*(1-2*v)*k**10,k*w])
  }
  rows.push(b)
 }
 grid(c,rows,side>0)
}
const atDoor=(side,i)=>side===1&&(i===3||i===-1)
const windowX=i=>1.196*i
const windowW=1.12
function glazing(model){
 return model(q=>{
  const {panel,grid}=trim(q)
  glassNose(grid,0x62828f,0)
  panel(glass,-4.591,2.002,0,1.88,1.059,.069,-PI/2)
  for(const s of [-1,1])for(let j=-3;j<=3;j++){
   if(atDoor(s,j))continue
   panel(glass,windowX(j),2.054,1.196*s,windowW,1.22,.042,s>0?0:PI)
  }
 })
}
function section(q,side,low,high){
 const {box,pipe}=q,{grid,strip}=trim(q)
 const list=[low,high]
 const edge=v=>v>=low&&v<=high
 for(let x of axles)if(edge(x)){
  list.push(x-.518,x+.518)
  for(let j=0;j<=18;j++)list.push(x-.513*cos(j*PI/18))
  const arch=(t,r,z)=>[x-r*cos(t),.436+r*sin(t),z*side]
  grid(frame,Array.from({length:19},(_,j)=>[
     arch(j*PI/18,.51,.973),arch(j*PI/18,.51,1.185),arch(j*PI/18,.525,1.21),
     arch(j*PI/18,.555,1.201),arch(j*PI/18,.561,1.19)]),side>0)
  pipe(seal,[x,.436,side*.866],[x,.436,side*.964],.505,24)
  box(tyre,x-.514,.279,side*1.058,.053,.376,.264)
 }
 list.sort((a,b)=>a-b)
 const skirts=list.map(x=>{
  const d=min(...axles.map(a=>abs(a-x)))
  const h=d>.51301?.254:.436+sqrt(max(0,.513**2-d*d))
  return [[x,h,side*(W-.014)],[x,h*.87+.151,side*W],[x,1.273,side*(W+.009)],[x,1.395,side*(W-.003)]]
 })
 grid(paint,skirts,side>0)
 grid(deep,skirts.map(p=>[p[0],[p[0][0],p[0][1]-.011,side*(W-.121)]]),side<0)
 const X=(low+high)*.5,L=high-low
 box(moss,X,1.042,side*(W+.013),L,.047,.013)
 box(lime,X,1.091,side*(W+.014),L,.033,.013)
 box(ash,X,1.367,side*W,L,.043,.045)
 box(chrome,X,1.385,side*(W+.017),L,.021,.029)
 for(let j=0;j<2;j++){
  const x=j?low+.019:high-.018
  strip(moss,[[x,.306,side*(W-.009)],[x,1.011,side*(W+.008)],[x,1.321,side*(W+.012)]],.008,4)
 }
}
function body(model){
 return model(q=>{
  const {box,pipe,add}=q,{tray,panel,cover,ring,grid,strip}=trim(q)
  // Deck, insulation, headers and soft roof corners.
  tray(seal,0,.308,0,9.11,.173,2.183,.294,.033)
  tray(0x555d5b,0,.418,0,9.047,.056,2.208,.253,.009)
  tray(frame,0,2.777,0,9.089,.218,2.37,.307,.037)
  tray(paint,0,2.912,0,9.085,.157,2.34,.31,.052)
  tray(0xc8d491,-.13,2.963,0,8.62,.079,2.143,.21,.037)
  tray(0x52695b,-.32,3.034,0,5.682,.117,1.679,.153,.033)
  tray(0xa9ca67,-.32,3.184,0,5.573,.257,1.564,.173,.098)
  for(let i=-1;i<=1;i++){
   const x=1.253*i-.37
   pipe(ash,[x,3.271,0],[x,3.326,0],.473,24)
   add(new T.TorusGeometry(.443,.019,5,25).rotateX(PI/2),alloy,x,3.333,0)
   for(let n=-3;n<=3;n++)box(alloy,x+n*.118,3.341,0,.028,.017,.878-.103*abs(n))
  }
  for(let j=-3;j<=3;j++)box(0x345037,2.465,3.189,j*.147,.031,.125,.082)
  for(let s of [-1,1]){
   for(let j=0;j<10;j++)box(0x425933,1.077+j*.107,3.189,s*.781,.073,.147,.027,-.317)
   for(let j=-3;j<=3;j++){
    if(atDoor(s,j))continue
    const x=windowX(j),z=s*W,angle=s>0?0:PI
    box(frame,x,1.414,z,1.202,.082,.038)
    box(seal,x,2.682,z,1.202,.067,.045)
    for(let v of [-1,1]){
     box(frame,x+.578*v,2.057,z,.048,1.339,.047)
     box(alloy,x+.571*v,2.059,z+.026*s,.008,1.293,.014)
    }
    ring(seal,x,2.054,z+.02*s,1.156,1.259,.065,.04,angle)
    box(ash,x,2.345,z+.028*s,1.128,.054,.037)
    box(chrome,x,2.361,z+.052*s,1.106,.013,.01)
    box(frame,x+.074,2.504,z+.029*s,.033,.288,.048)
    box(blackSteel,x+.159,2.41,z+.059*s,.13,.056,.017)
    box(frame,x,1.478,z-.121*s,1.164,.031,.036)
   }
   if(s===1){
    section(q,s,-4.236,-1.802);section(q,s,-.606,2.979)
   }else section(q,s,-4.236,4.236)
   // Rounded corners joining the tail and nose to the bodysides.
   for(let k of [-1,1]){
    const bend=(y,r,dx=0)=>Array.from({length:10},(_,i)=>{
     const a=i*PI/18
     return [k*(4.181+r*sin(a)+dx),y,s*(.799+r*cos(a))]
    })
    grid(paint,[bend(.266,.374),bend(.392,.395),bend(1.081,.397)],s*k>0)
    grid(k<0?paint:frame,[bend(1.063,.397),bend(1.429,.393)],s*k>0)
    grid(frame,[bend(1.413,.393),bend(2.637,.389,-.021),bend(2.81,.376,-.026)],s*k>0)
    box(frame,k*4.209,2.011,s*1.14,.119,1.346,.104)
   }
   // Wheel-side inspection doors, indicator repeaters and heat discharge.
   cover(moss,-3.72,.714,s*1.198,.937,.661,.018,.054)
   cover(paint,-3.72,.714,s*1.21,.91,.637,.016,.046)
   for(let j=-5;j<=5;j++)box(0x445538,-3.717+j*.071,.661,s*1.224,.041,.419,.014)
   for(let x of [-3.22,-.47,2.934]){
    cover(frame,x,.647,s*1.211,.144,.074,.012,.03)
    panel(fall,x,.647,s*1.224,.126,.054,.026)
   }
   // Roof rails and the black channel which carries the door gear.
   box(frame,0,2.764,s*1.146,8.597,.144,.089)
   box(0xd7ddc2,0,2.906,s*1.17,8.317,.025,.01)
  }
  for(let x of doors){
   for(let k of [-1,1])box(frame,x+.587*k,1.525,1.154,.031,2.31,.143)
   box(blackSteel,x,2.679,1.153,1.208,.178,.162)
   box(frame,x,.331,1.121,1.218,.128,.206)
   box(pole,x,.413,1.142,1.188,.041,.112)
  }
  // Front fascia with two circular projectors, moulded chin and chrome band.
  const H=PI/2
  cover(frame,4.557,2.748,0,1.827,.349,.071,.118,H)
  cover(frame,4.577,1.092,0,1.809,.214,.113,.091,H)
  cover(paint,4.544,.77,0,1.986,.515,.134,.115,H)
  cover(blackSteel,4.524,.444,0,1.966,.443,.167,.123,H)
  cover(alloy,4.621,.636,0,1.479,.217,.089,.077,H)
  cover(ivory,4.66,.664,0,1.254,.122,.039,.051,H)
  cover(frame,4.621,.376,0,.849,.201,.077,.033,H)
  cover(deep,4.674,.377,0,.476,.158,.024,.018,H)
  for(let j=0;j<5;j++)box(ash,4.616,.286+j*.042,0,.023,.019,1.078)
  for(let s of [-1,1]){
   const z=s*.807
   cover(frame,4.513,.72,z,.484,.434,.21,.188,H)
   const disk=(c,x,r,w=.049)=>pipe(c,[x,.734,z],[x+w,.734,z],r,24)
   disk(alloy,4.62,.187)
   disk(blackSteel,4.671,.157,.017)
   disk(0x779194,4.684,.127,.016)
   disk(lamp,4.703,.089,.021)
   add(new T.TorusGeometry(.142,.013,6,26).rotateY(H),chrome,4.702,.734,z)
   panel(fall,4.63,.454,z,.151,.054,.016,H)
   box(frame,4.55,.372,z,.117,.212,.29)
   pipe(0xd3d7bd,[4.596,.357,z],[4.632,.357,z],.049,16)
   strip(frame,[[4.521,1.089,s*.811],[4.53,1.233,s*.987],[4.487,2.481,s*1.016],[4.5,2.637,s*.918]],.081,9)
   strip(seal,[[4.648,1.148,.147*s],[4.676,1.323,.514*s],[4.621,1.39,.718*s]],.015)
   strip(ash,[[4.666,1.325,.296*s],[4.668,1.374,.577*s],[4.606,1.425,.861*s]],.012)
   // Both mirror casings have separate polished faces and braces.
   strip(frame,[[4.253,2.642,1.132*s],[4.339,2.763,1.339*s],[4.711,2.756,1.477*s],
    [4.819,2.618,1.489*s],[4.8,2.33,1.496*s]],.032,8)
   cover(seal,4.796,2.344,s*1.489,.222,.403,.105,.074,H)
   panel(0x809ca1,4.739,2.354,s*1.489,.18,.353,.053,-H)
   box(paint,4.857,2.364,s*1.489,.019,.044,.164)
   pipe(ash,[4.522,2.736,s*.837],[4.607,2.736,s*.837],.045,12)
  }
  // Rear face.
  cover(frame,-4.551,1.414,0,1.994,.171,.083,.057,-H)
  cover(frame,-4.523,2.675,0,1.926,.314,.143,.087,-H)
  cover(paint,-4.52,.843,0,1.977,1.012,.16,.167,-H)
  cover(moss,-4.547,.366,0,2.027,.245,.184,.113,-H)
  cover(frame,-4.624,.487,0,.692,.218,.06,.05,-H)
  cover(deep,-4.667,.488,0,.469,.164,.038,.013,-H)
  ring(seal,-4.606,2.002,0,1.961,1.126,.113,.069,-H)
  for(let j=0;j<5;j++)cover(0x47764d,-4.61,.787+j*.066,0,1.352,.038,.036,.017,-H)
  for(let s of [-1,1]){
   const z=s*.927
   cover(frame,-4.555,.87,z,.25,.793,.176,.112,-H)
   for(let [k,c] of [stop,stop,0xf57c22,alloy].entries())pipe(c,[-4.626,1.097-k*.16,z],[-4.677,1.097-k*.16,z],.064,14)
  }
  // Main saloon. A clear low floor runs from the front doors to the rear.
  for(let s of [-1,1]){
   box(0xaeb6ae,0,2.646,s*.887,7.746,.081,.39)
   box(0xffecc6,0,2.613,s*.63,7.844,.037,.107)
   box(ivory,-.2,2.621,s*.167,7.746,.065,.278)
   box(0x7d8a83,0,2.521,s*.739,8.073,.257,.032)
   pipe(pole,[-3.64,2.373,.47*s],[3.038,2.373,.47*s],.02)
   for(let i=0;i<11;i++){
    const x=-3.454+i*.616,t=.47*s
    box(ash,x,2.271,t,.034,.22,.023)
    strip(pole,[[x,2.197,t],[x-.084,2.064,t],[x+.084,2.064,t],[x,2.197,t]],.013,5)
   }
   for(let x of [-3.69,-1.969,-.551,1.43,2.91])pipe(pole,[x,.532,.48*s],[x,2.631,.48*s],.018)
   for(let x of axles)box(ash,x,.682,.907*s,1.186,.512,.506)
  }
  function seat(x,z,y,col){
   box(ash,x,y-.186,z,.163,.369,.184)
   box(col,x,y,z,.443,.086,.397)
   box(col,x-.216,y+.292,z,.091,.647,.414,.119)
   cover(col,x-.249,y+.578,z,.415,.21,.083,.061,H)
   box(0x3d6061,x-.154,y+.257,z,.023,.429,.351,.119)
   strip(chrome,[[x-.235,y+.622,z-.126],[x-.24,y+.732,z-.111],[x-.24,y+.732,z+.111],[x-.235,y+.622,z+.126]],.014)
  }
  for(let j=0;j<9;j++){
   let x=-3.866+.748*j
   for(let k of [-1,1]){
    if(k===1&&(j===3||j===4))continue
    const top=abs(x)>1.861?1.158:.897
    seat(x,k*.939,top,j===5?0xd98244:0x397e8b)
    if(x<-1.81||j===5)seat(x,k*.515,top,0x43828b)
   }
  }
  // Driver, steering column, handrail and fare reader.
  box(ash,3.957,1.046,-.338,.857,.359,1.343)
  box(frame,4.183,1.189,-.383,.433,.166,1.253)
  pipe(seal,[3.947,1.167,-.62],[3.754,1.498,-.62],.058)
  add(new T.TorusGeometry(.214,.021,6,22).rotateZ(.237).rotateX(1.034),frame,3.743,1.506,-.62)
  seat(3.211,-.609,1.047,0x324445)
  const skin=0xb18265,uniform=0x6995ad
  const form=(c,x,y,z,w,h,d)=>add(new T.SphereGeometry(1,11,8).scale(w,h,d),c,x,y,z)
  form(uniform,3.261,1.391,-.603,.139,.338,.234)
  pipe(skin,[3.28,1.637,-.607],[3.285,1.719,-.605],.067)
  form(skin,3.31,1.825,-.616,.115,.147,.101)
  form(0x262626,3.282,1.899,-.616,.121,.108,.109)
  form(0x262626,3.234,1.817,-.616,.056,.095,.095)
  form(skin,3.418,1.809,-.616,.019,.031,.016)
  for(let s of [-1,1]){
   const z=-.612+s*.188
   pipe(uniform,[3.268,1.591,z],[3.451,1.373,z+.029*s],.074,8)
   pipe(skin,[3.442,1.379,z+.029*s],[3.687,1.531,z-.036*s],.051,7)
   form(skin,3.677,1.549,z-.037*s,.069,.051,.053)
   form(0x3a2d25,3.414,1.841,-.616+s*.04,.008,.009,.018)
  }
  strip(pole,[[2.94,.451,.25],[2.94,1.451,.25],[2.94,1.451,1.011],[2.94,2.601,1.011]],.022,8)
  pipe(ash,[3.988,.518,.438],[3.988,1.337,.438],.032)
  box(0x334c4f,3.96,1.461,.438,.216,.311,.128,.161)
  box(0x9de5e4,3.941,1.506,.51,.151,.122,.009,.161)
 })
}
function wheel(model){
 return model(q=>{
  const {add,pipe}=q,{grid}=trim(q)
  const ring=(r,z,c,rho)=>add(new T.TorusGeometry(r,rho,5,26),c,0,0,z)
  const disk=(r,a,b,c)=>pipe(c,[0,0,a],[0,0,b],r,26)
  grid(tyre,Array.from({length:33},(_,j)=>{
   let a=j*PI/16
   return [[.277,.103],[.338,.117],[.39,.117],[.429,.093],[.439,.061],[.439,-.093],[.424,-.123],[.283,-.138]]
    .map(([r,z])=>[r*cos(a),r*sin(a),z])
  }))
  ring(.392,.117,0x2e3032,.005)
  ring(.311,.119,tyre,.009)
  ring(.289,.125,chrome,.016)
  disk(.286,.034,.122,alloy)
  disk(.169,.119,.152,0x737b7f)
  disk(.107,.152,.176,chrome)
  for(let i=0;i<10;i++){
   const a=i*PI/5,x=cos(a),y=sin(a)
   pipe(seal,[.221*x,.221*y,.119],[.221*x,.221*y,.127],.04,9)
   pipe(chrome,[.14*x,.14*y,.139],[.14*x,.14*y,.171],.016,6)
  }
 })
}
function door(model){
 return model(q=>{
  const {box}=q,{ring,cover}=trim(q)
  cover(paint,0,.638,0,.564,.461,.064,.025)
  cover(paint,0,2.534,0,.564,.206,.064,.036)
  for(let j of [-1,1]){
   box(seal,.286*j,1.51,0,.029,2.226,.079)
   box(paint,.238*j,1.638,0,.072,1.739,.065)
  }
  for(let k of [-1,1]){
   ring(paint,0,1.645,k*.033,.543,1.68,.034,.066)
   ring(frame,0,1.645,k*.037,.467,1.621,.194,.041)
  }
  box(frame,0,.467,0,.569,.059,.099)
  box(blackSteel,0,1.232,0,.438,.037,.042)
 })
}
function decals(){
 const page=document.createElement('canvas')
 page.width=1024;page.height=512
 const p=page.getContext('2d')
 p.textAlign='center';p.textBaseline='middle'
 p.fillStyle='#111d1b';p.fillRect(0,0,1024,126)
 p.fillStyle='#ffe490';p.font='bold 98px "Microsoft YaHei", sans-serif'
 p.fillText('绍 兴 公 交',513,61)
 p.fillStyle='#08131066'
 for(let x=0;x<1024;x+=6)p.fillRect(x,0,1.2,126)
 for(let y=0;y<126;y+=6)p.fillRect(0,y,1024,1.3)
 p.fillStyle='#efefe6';p.font='bold 77px "Microsoft YaHei"'
 p.fillText('绍 兴 公 交',512,181)
 p.font='37px Arial';p.fillText('S H A O X I N G   B U S',512,244)
 p.font='bold 40px "Microsoft YaHei"'
 p.fillText('绿 色 出 行',512,336)
 p.fillStyle='#173534';p.fillRect(0,402,1024,110)
 const g=p.createLinearGradient(0,0,780,0)
 g.addColorStop(0,'#fbcb41');g.addColorStop(.31,'#fbcb41');g.addColorStop(.315,'#62cc89');g.addColorStop(1,'#9edd92')
 p.fillStyle=g;p.fillRect(330,406,364,100)
 p.fillStyle='#113424';p.font='bold 69px "Microsoft YaHei"';p.fillText('纯 电 动',512,455)
 const tex=new T.CanvasTexture(page);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const material=new T.MeshBasicMaterial({map:tex,toneMapped:false,alphaTest:.33})
 const positions=[],uv=[],index=[]
 function place(x,y,z,a,w,h,l,t,b,r){
  const n=positions.length/3
  for(let [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   positions.push(x+cos(a)*i*w/2,y+h*j/2,z-sin(a)*i*w/2)
   uv.push((i===-1?l:r)/1024,1-(j===1?t:b)/512)
  }
  index.push(n,n+1,n+2,n,n+2,n+3)
 }
 place(4.603,2.72,0,PI/2,1.486,.269,136,2,123,888)
 place(-4.601,2.693,0,-PI/2,1.332,.228,136,2,123,888)
 for(let k of [-1,1]){
  const a=k>0?0:PI
  place(.913,.807,1.215*k,a,1.117,.32,237,131,271,787)
  place(k>0?.877:-1.211,1.216,k*1.218,a,.747,.172,347,283,381,673)
 }
  place(-4.691,.49,0,-PI/2,.44,.138,317,405,507,705)
  place(4.69,.376,0,PI/2,.44,.138,317,405,507,705)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
 return {geo,material}
}
function low(model){
 return model(q=>{
  const {pipe,box}=q,{tray}=trim(q)
  tray(paint,0,.801,0,9.188,1.089,2.398,.315,0)
  tray(0x283d46,0,2.08,0,9.173,1.475,2.399,.353,0)
  tray(paint,0,2.914,0,9.08,.193,2.337,.331,0)
  box(0xb1c681,-.31,3.12,0,5.55,.267,1.52)
  box(seal,4.595,.391,0,.131,.281,1.986)
  for(let s of [-1,1]){
   pipe(chrome,[4.618,.734,s*.803],[4.699,.734,s*.803],.162,12)
   for(let x of axles){
    pipe(tyre,[x,.436,s*1.084],[x,.436,s*1.224],.443,12)
    pipe(alloy,[x,.436,s*1.222],[x,.436,s*1.241],.254,10)
   }
  }
 })
}
// All three buses share this small set of meshes. Wheels turn by actual lane
// distance. Plug doors slide aside only inside the programmed stop interval.
export function coachParts(model){
 return {paintwork:body(model),doors:door(model),glass:glazing(model),
  panes:model(q=>trim(q).panel(glass,0,1.645,0,.423,1.567,.176)),tyres:wheel(model)}
}
export function parkedCoach(model,emit){
 const p=coachParts(model)
 emit('车厢',p.paintwork,0,0,0,0)
 emit('车窗',p.glass,0,0,0,0,true)
 for(const k of [-1,1]){
  for(const x of axles)emit('轮胎',p.tyres,x,.436,k*1.105,k>0?0:PI)
  for(const x of doors){
   emit('车门',p.doors,x+k*.295,0,1.208,0)
   emit('门窗',p.panes,x+k*.295,0,1.208,0,true)
  }
 }
}
export function buildCoach(model,finish,kit,pool){
 const p=coachParts(model),{paintwork}=p
 // A single baked light distribution for the cabin and dashboard. A separate
 // material lets it fade up with nightfall without adding lights to the scene.
 const inside=finish.onBeforeCompile
 finish.customProgramCacheKey=()=>'coach-lit'
 finish.onBeforeCompile=(s,r)=>{
  inside.call(finish,s,r)
  s.vertexShader='varying vec3 cabin;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncabin=position;')
  s.fragmentShader='varying vec3 cabin;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float inBus=(1.-smoothstep(1.046,1.142,abs(cabin.z)))*smoothstep(.551,1.119,cabin.y)*(1.-smoothstep(2.627,2.651,cabin.y));
   if(sxNight>0.&&inBus>.001){
    float bulb=smoothstep(2.56,2.602,cabin.y)*(1.-smoothstep(.051,.077,abs(abs(cabin.z)-.63)));
    outgoingLight+=sxNight*inBus*(vec3(.69,.734,.812)*diffuseColor.rgb*.448+vec3(.941,.942,.86)*bulb*.754);
   }
   #include <opaque_fragment>`)
 }
 paintwork.farShell=low(model)
 const windows=kit.shade(new T.MeshStandardMaterial({side:T.DoubleSide,transparent:true,
  opacity:.548,roughness:.141,metalness:.348,vertexColors:true,depthWrite:false,envMapIntensity:1.17}))
 windows.name='车窗玻璃';windows.forceSinglePass=true
 const panes=pool(p.glass,windows,false,3)
 const tyres=pool(p.tyres,finish,true,12)
 const rails=pool(p.doors,finish,true,12)
 const panel=pool(p.panes,windows,false,12)
 const sign=decals(),led=pool(sign.geo,sign.material,false,3)
 const o=new T.Object3D()
 function set(batch,m,x,y,z,a=0,b=0,visit){
  o.position.set(x,y,z);o.rotation.set(0,a,b,'YXZ');o.updateMatrix()
  o.matrix.premultiply(m)
  if(visit)visit(batch,o.matrix);else batch.setMatrixAt(batch.count++,o.matrix)
 }
 function show(c,m,high,visit){
  if(visit)visit(led,m);else led.setMatrixAt(led.count++,m)
  if(!high)return
  if(visit)visit(panes,m);else panes.setMatrixAt(panes.count++,m)
  const open=doorAmount(c)
  const gap=.534*smooth((open-.124)/.876),lift=.11*smooth(open/.194)
  for(let s of [-1,1]){
   for(let x of axles)set(tyres,m,x,.436,s*1.105,s===1?0:PI,-(c.roll||0)*s,visit)
   for(let x of doors){
    const X=x+s*(.295+gap),z=1.208+lift
    set(rails,m,X,0,z,0,0,visit)
    set(panel,m,X,0,z,0,0,visit)
   }
  }
 }
 return {paintwork,show}
}
export function doorAmount(c){
 return c.bus&&c.v<.02&&c.wait>.26?smooth((5.48-c.wait)/.729)*smooth((c.wait-.26)/.756):0
}
