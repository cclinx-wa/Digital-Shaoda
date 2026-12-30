// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f4a9d5b722abe047
import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
import {garden} from './garden.js'
import {hexi} from './hexi.js'
import {roundTrees} from './camphor.js'
import {nanshan} from './nanshan.js'
import {boulevards} from './boulevards.js'
import {district} from './district.js'
import {streetside} from './yards.js'
import {makeAvatar} from './controls.js'
import {polygon,limits} from './kit.js'
const {cos,sin,PI,hypot,ceil,round,floor,max,min}=Math,V=(x,y,z)=>new T.Vector3(x,y,z)
let seed=78
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// Reusable small props. Author each piece once, merge into one vertex-coloured mesh, then instance by district.
function model(fn){
 let parts=[]
 function add(g,c,x=0,y=0,z=0,a=0,b=0){
  if(g.index)g=g.toNonIndexed()
  g.rotateX(b).rotateZ(a).translate(x,y,z)
  let n=g.attributes.position.count,buf=new Float32Array(n*3),color=new T.Color(c)
  for(let i=0;i<n;i++)color.toArray(buf,i*3)
  g.setAttribute('color',new T.BufferAttribute(buf,3));parts.push(g)
 }
 function box(c,x,y,z,w,h,d,a=0){add(new T.BoxGeometry(w,h,d),c,x,y,z,a)}
 function pipe(c,p,q,r,N=6){
  let u=V(...p),v=V(...q),dir=v.clone().sub(u)
  let g=new T.CylinderGeometry(r,r,dir.length(),N)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()))
  add(g,c,...u.lerp(v,.5).toArray())
 }
 fn({add,box,pipe})
 return mergeGeometries(parts)
}
const dark=0x263639,tyre=0x222321,chrome=0x909a98
function bicycle(paint){
 return model(({add,box,pipe})=>{
  let r=.315
  for(let s of [-1,1]){
   let x=s*.542
   add(new T.TorusGeometry(r-.02,.024,6,24),tyre,x,r,0)
   add(new T.TorusGeometry(r-.049,.011,4,24),chrome,x,r,0)
   for(let i=0;i<9;i++){
    let a=i*PI/9
    pipe(chrome,[x+(r-.046)*cos(a),r+(r-.046)*sin(a),0],[x-(r-.046)*cos(a),r-(r-.046)*sin(a),0],.003,4)
   }
   pipe(dark,[x,r,-.056],[x,r,.056],.049)
   for(let k of [-1,1]){
    pipe(paint,[x,r,k*.049],[s===1?.378:-.195,.74,k*.024],.018)
    pipe(chrome,[x,r,k*.049],[s===1?.411:-.105,s===1?.684:.308,k*.032],.013)
   }
  }
  pipe(paint,[-.14,.309,0],[.383,.681,0],.034)
  pipe(paint,[-.14,.317,0],[-.208,.829,0],.026)
  pipe(paint,[-.191,.684,0],[.383,.694,0],.018)
  pipe(chrome,[.414,.62,0],[.343,1.019,0],.021)
  pipe(dark,[.343,1.019,-.26],[.343,1.019,.26],.018)
  box(tyre,-.217,.838,0,.236,.077,.155)
  box(dark,.56,.862,0,.28,.026,.322)
  for(let s of [-1,1]){
   box(chrome,.56,.961,s*.15,.288,.02,.019)
   for(let j=0;j<5;j++)box(dark,.429+j*.067,.924,s*.15,.012,.13,.012)
   box(chrome,.56+s*.134,.963,0,.016,.02,.305)
  }
  pipe(dark,[-.092,.316,-.122],[-.092,.316,.122],.052)
  pipe(tyre,[-.13,.37,0],[-.17,0,.206],.01)
 })
}
// A step-through scooter. The broad fairing, basket, padded saddle and
// skirting remain separate silhouettes at a distance. Close views use
// profiled body panels with rolled edges, mirrors, hubs and kickstand.
function scooter(paint,k,low=false){
 const black=0x252a2e,tire=0x232323,trim=0x45494a,steel=0xb4b6b2
 return model(({box,pipe,add})=>{
  const bridge=(c,profile)=>{
   const pos=[],idx=[],uv=[],n=low?6:10
   for(let i=0;i<profile.length;i++){
    const [x,y,h,w]=profile[i]
    for(let j=0;j<n;j++){
     const a=j/n*PI*2
     const round=t=>Math.sign(t)*Math.pow(Math.abs(t),.64)
     pos.push(x,y+h*round(cos(a)),w*round(sin(a)));uv.push(i/profile.length,j/n)
     if(i){
      const t=i*n+j,s=i*n+(j+1)%n
      idx.push(t-n,s-n,s,s,t,t-n)
     }
    }
   }
   for(let t=1,a=(profile.length-1)*n;t<n-1;t++)idx.push(0,t+1,t,a,a+t,a+t+1)
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(idx);g.computeVertexNormals()
   add(g,c)
  }
  if(low){
   for(let j of [-1,1]){
    pipe(tire,[j*.529,.238,-.041],[j*.529,.238,.041],.238,8)
    pipe(black,[j*.529,.238,0],[j*.316,.671,0],.062,3)
   }
   box(paint,-.314,.522,0,.716,.364,.329)
   box(black,-.306,.723,0,.716,.109,.329)
   box(paint,.325,.556,0,.194,.674,.336,.231)
   box(black,.114,.209,0,.623,.088,.303)
   box(black,.346,.967,0,.084,.107,.621)
   box(k%2?trim:paint,.586,.743,0,.287,.193,.298)
   return
  }
  for(let j of [-1,1]){
   const x=j*.537,r=.239
   add(new T.TorusGeometry(.193,.047,4,16),tire,x,r)
   add(new T.TorusGeometry(.158,.013,4,14),steel,x,r)
   pipe(trim,[x,r,-.063],[x,r,.063],j<0?.145:.072,9)
   pipe(0x89938f,[x,r,-.071],[x,r,.071],j<0?.106:.055,8)
   for(let i=0;i<3&&j>0;i++){
    const a=i*PI/3,u=.157*cos(a),v=.157*sin(a)
    pipe(trim,[x+u,r+v,0],[x-u,r-v,0],.014,4)
   }
   for(let s of [-1,1]){
    pipe(trim,[x,r,s*.071],[j===1?.388:-.18,j===1?.619:.351,s*.074],.031,5)
    pipe(j>0?chrome:trim,[x,r,s*.074],[j===1?.477:-.514,j===1?.419:.593,s*.078],.037,6)
    pipe(steel,[x,.238,.071*s],[x,.238,.118*s],.026,5)
   }
  }
  bridge(paint,[[-.747,.569,.029,.104],[-.695,.552,.086,.151],[-.531,.521,.082,.168],
   [-.341,.478,.183,.172],[-.21,.434,.23,.176],[-.051,.411,.242,.161],[.032,.286,.095,.148]])
  bridge(black,[[-.717,.687,.027,.143],[-.65,.701,.072,.162],[-.427,.697,.07,.169],
   [-.202,.674,.064,.155],[-.071,.673,.053,.141],[-.029,.661,.035,.108]])
  bridge(black,[[-.23,.22,.072,.174],[.097,.22,.068,.183],[.254,.222,.057,.166],[.331,.319,.068,.153]])
  bridge(paint,[[.201,.317,.071,.148],[.246,.453,.176,.178],[.31,.563,.286,.195],[.389,.596,.209,.172],[.46,.678,.098,.151]])
  bridge(paint,[[.319,.471,.04,.044],[.461,.487,.042,.076],[.614,.49,.037,.074],[.698,.455,.034,.05]])
  pipe(trim,[.372,.663,0],[.321,.945,0],.039)
  pipe(trim,[.339,.976,-.299],[.339,.976,.299],.022)
  bridge(paint,[[.207,.96,.046,.12],[.242,.971,.081,.184],[.355,.974,.082,.167],[.436,.971,.064,.104]])
  pipe(chrome,[.418,.977,0],[.444,.977,0],.066,10)
  pipe(0xeef4ec,[.438,.977,0],[.451,.977,0],.055,10)
  for(const s of [-1,1]){
   pipe(black,[.339,.976,s*.222],[.339,.976,s*.342],.033)
   pipe(chrome,[.347,1.003,s*.206],[.373,1.229,s*.291],.009,4)
   add(new T.SphereGeometry(1,6,4).scale(.029,.043,.078),trim,.374,1.226,s*.298)
   box(0xa9b8b9,.346,1.226,s*.298,.008,.059,.113,.03)
   pipe(steel,[-.417,.639,s*.179],[-.777,.669,s*.166],.019,4)
   box(0xa52823,-.721,.572,s*.085,.056,.058,.121)
  }
  box(black,-.727,.457,0,.078,.213,.147,.319)
  box(k%2?0x41968b:0xe4bc52,-.774,.463,0,.015,.101,.166,.319)
  box(steel,-.788,.486,0,.021,.019,.111,.319)
  pipe(trim,[-.12,.204,.127],[-.243,.021,.276],.016)
  if(k%3===1){
   bridge(paint,[[-.912,.827,.059,.119],[-.863,.839,.139,.188],[-.659,.839,.14,.193],[-.594,.842,.091,.166]])
   box(trim,-.747,.862,0,.337,.039,.391)
   box(0xb44436,-.918,.861,0,.025,.065,.29)
  }
  const basket=k%2===0?0x485057:0x222628
  box(basket,.59,.657,0,.289,.043,.286)
  for(let s of [-1,1]){
   box(basket,.59,.858,s*.167,.349,.027,.023)
   box(basket,.59+s*.169,.858,0,.023,.028,.348)
   for(let j=0;j<5;j++){
    const d=j*.073-.145
    box(basket,.59+d,.751,s*.151,.026,.218,.014)
    box(basket,.59+s*.152,.751,d,.014,.218,.026)
   }
  }
  if(k===4||k===2){
   const shade=k===2?0x796f76:0xd0afaf
   bridge(shade,[[.09,.611,.317,.169],[.19,.626,.346,.246],[.279,.638,.338,.247],[.308,.705,.235,.191]])
   box(softCover(k),.201,.98,0,.241,.051,.524,-.117)
  }
 })
}
function softCover(k){return k===2?0x656575:0xa7786e}
function bikeLOD(paint){
 return model(({box,pipe,add})=>{
  const r=.314
  for(let s of [-1,1]){
   add(new T.TorusGeometry(r-.03,.032,3,9),tyre,s*.542,r,0)
   pipe(paint,[s*.542,r,0],[s*.311,.709,0],.037,3)
  }
  box(paint,-.091,.488,0,1.02,.121,.082)
  box(dark,-.225,.769,0,.268,.137,.259)
  pipe(chrome,[.414,.619,0],[.343,1.019,0],.037,3)
  box(dark,.346,1.021,0,.069,.046,.564)
 })
}
function carFar(paint){
 return model(({box,pipe,add})=>{
  // rounded layered body, side glazing, lamps, wheel arches
  const body=(rings,c)=>{
   let a=[],uv=[]
   function ring(x,y,w){
    return [[x,y,-w],[x,y,w]]
   }
   function triangle(u,v,w){a.push(...u,...v,...w);uv.push(0,0,1,0,1,1)}
   for(let i=1;i<rings.length;i++){
    let [a,b]=ring(...rings[i-1]),[p,q]=ring(...rings[i])
    triangle(a,b,p);triangle(p,b,q)
    triangle(a,p,[a[0],.295,a[2]]);triangle(p,[p[0],.295,p[2]],[a[0],.295,a[2]])
    triangle(b,[b[0],.295,b[2]],q);triangle(q,[b[0],.295,b[2]],[q[0],.295,q[2]])
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,c)
  }
  body([[-2.24,.304,.786],[-2.195,.815,.849],[-1.98,.908,.881],[-1.26,.944,.887],[1.28,.918,.889],[2.058,.786,.849],[2.203,.659,.83],[2.24,.304,.79]],paint)
  body([[-1.638,.916,.803],[-.99,1.37,.682],[-.68,1.48,.682],[.298,1.466,.695],[1.123,.91,.821]],0x34434c)
  box(paint,-.234,1.486,0,1.142,.052,1.38)
  box(dark,2.21,.456,0,.056,.153,1.224)
  for(let s of [-1,1]){
   box(0xebebda,2.151,.706,s*.628,.05,.112,.36)
   box(0xc33c39,-2.193,.719,s*.59,.052,.141,.425)
   box(paint,.745,1.051,s*.931,.195,.091,.185)
   for(let x of [-1.419,1.388]){
    pipe(tyre,[x,.329,s*.764],[x,.329,s*.912],.323,10)
    pipe(chrome,[x,.329,s*.915],[x,.329,s*.925],.197,9)
    pipe(dark,[x,.329,s*.926],[x,.329,s*.929],.077,6)
   }
   pipe(paint,[-.414,.919,s*.839],[-.414,1.458,s*.71],.048)
   for(let x of [-1.042,.224])box(chrome,x,.845,s*.884,.18,.034,.032)
  }
  box(0x235989,-2.229,.478,0,.034,.132,.45)
 })
}
// Four finishes across two silhouettes. The body shell is lofted from sections
// with a circular cut-out around each tyre. All pieces share the same draw.
function car(paint,index){
 return model(({box,pipe,add})=>{
  const wagon=index===2||index===1,track=.816,rx=1.378
  const steel=0xa6b2b9,smoke=0x1b282f,trim=0x232529,light=0xe0e6e2,black=0x101519
  const Y=wagon?.078:0
  function surface(c,grid,flip=false){
   const n=grid[0].length,idx=[],g=new T.BufferGeometry()
   for(let j=1;j<grid.length;j++)for(let i=1;i<n;i++){
    const a=(j-1)*n+i-1,b=a+1,d=a+n,e=d+1
    if(flip)idx.push(a,d,b,d,e,b);else idx.push(a,b,d,b,e,d)
   }
   g.setAttribute('position',new T.Float32BufferAttribute(grid.flat(2),3))
   g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*grid.length*2),2))
   g.setIndex(idx);g.computeVertexNormals();add(g,c)
  }
  const abs=Math.abs, sqrt=Math.sqrt,pow=Math.pow,unit=x=>min(1,max(0,x))
  const tail=x=>unit((-x-1.89)/.352),nose=x=>unit((x-1.68)/.565)
  const width=x=>.896-.11*tail(x)**3-.183*nose(x)**3-.021*cos(x*2.01)
  const height=x=>.938+Y-.108*nose(x)**1.42-.038*x-.071*tail(x)**1.6
  const wheel=x=>abs(abs(x)-rx)
  const arch=x=>wheel(x)<=.365001? .326+sqrt(max(0,.365**2-wheel(x)**2)):.211+.043*unit((abs(x)-1.8)/.38)
  const xs=[-2.24,-2.224,-2.15,-2.04,-1.912,-.91,-.73,-.38,-.122,.197,.57,.87,1.86,1.99,2.088,2.165,2.211,2.24]
  for(let w of [-rx,rx]){
   xs.push(w-.369,w+.369)
   for(let i=0;i<=14;i++)xs.push(w-.365*cos(i*PI/14))
  }
  xs.sort((a,b)=>a-b)
  const aSide=(x,y)=>width(x)-.033*pow(unit((.61-y)/.4),1.5)-.03*pow(unit((y-height(x)+.175)/.14),2)
  for(let s of [1,-1]){
   const low=xs.map(x=>{
    const h=arch(x),b=height(x)-.168
    return [h,h+(b-h)*.26,h+(b-h)*.87,b,b+.043,b+.077,b+.107].map(y=>[x,y,s*aSide(x,y)])
   })
   surface(paint,low,s===1)
   surface(trim,low.map(q=>[q[0],[q[0][0],q[0][1]+.008,s*.655]]),s!==1)
   // Facets across the hood and rear deck blend smoothly into the shoulders.
   surface(paint,xs.map((x,j)=>{
    const h=height(x),w=width(x)
    return [low[j].at(-1),[x,h-.033,s*(w-.052)],[x,h-.021,s*(w-.14)],[x,h-.008,s*(w-.224)],[x,h+.005,0]]
   }),s===1)
   for(const wx of [-rx,rx]){
    const arc=t=>[wx-.364*cos(t),.326+.364*sin(t),s*width(wx-.364*cos(t))]
    surface(wagon?trim:paint,Array.from({length:19},(_,i)=>{
     const t=PI*i/18,[x,y,z]=arc(t)
     return [[x,y,s*aSide(x,y)],[x-.012*cos(t),y+.012*sin(t),s*(aSide(x,y)+.012)],[x-.034*cos(t),y+.034*sin(t),s*(aSide(x,y)+.002)]]
    }),s===1)
    pipe(black,[wx,.327,s*.653],[wx,.327,s*.668],.361,22)
    // Rubber shoulders, alloy lip, brake disc and inset spokes.
    surface(0x232326,Array.from({length:25},(_,i)=>{
     let t=i*PI/12
     return [[.206,.089],[.249,.097],[.301,.094],[.326,.069],[.327,-.071],[.302,-.099],[.201,-.092]].map(([r,z])=>[wx+r*cos(t),.327+r*sin(t),s*(track+z)])
    }),s===1)
    pipe(0x303235,[wx,.327,s*.75],[wx,.327,s*.89],.217,24)
    pipe(0x626464,[wx,.327,s*.889],[wx,.327,s*.897],.163,18)
    add(new T.TorusGeometry(.214,.011,4,24),steel,wx,.327,s*.911)
    for(let i=0;i<6;i++){
     let t=i*PI/3+.31
     for(let dir of [-1,1]){
      const k=t+.12*dir
      pipe(steel,[wx+.034*cos(t),.327+.034*sin(t),s*.929],[wx+.214*cos(k),.327+.214*sin(k),s*.911],.013,4)
     }
    }
    pipe(steel,[wx,.327,s*.905],[wx,.327,s*.935],.06,12)
    pipe(trim,[wx,.327,s*.934],[wx,.327,s*.939],.035,12)
   }
   box(wagon?trim:paint,0,.229,s*.86,1.99,.086,.068)
   box(steel,0,.247,s*.895,1.866,.017,.01)
  }
  box(black,0,.217,0,4.27,.087,1.384)
  // The windscreen rolls into a painted roof, with tinted side lights.
  const base=x=>height(x)-.049
  const sections=wagon?
   [[-2.054,1.038,.797],[-1.96,1.314,.751],[-1.83,1.572,.697],[-1.739,1.611,.694],[-1.44,1.64,.693],[-.95,1.651,.693],[-.33,1.654,.702],[.241,1.62,.693],[.38,1.573,.69],[.689,1.363,.729],[1.09,1.024,.808],[1.154,.952,.82]]:
   [[-1.731,.978,.798],[-1.638,1.033,.788],[-1.211,1.316,.71],[-.979,1.438,.691],[-.802,1.488,.681],[-.42,1.514,.686],[-.098,1.503,.691],[.209,1.47,.691],[.336,1.428,.70],[.678,1.206,.74],[1.074,.927,.808],[1.134,.855,.819]]
  const crown=sections.map(([x,y,w])=>[-1,-.91,-.68,0,.68,.91,1].map(k=>[x,y-.065*k*k-.014*k**8,k*w]))
  const rear=wagon?2:3
  surface(smoke,crown.slice(0,rear+1));surface(paint,crown.slice(rear,9));surface(smoke,crown.slice(8))
  for(let s of [-1,1]){
   const belt=x=>[x,base(x),s*(width(x)-.048)]
   const top=sections.map(([x,y,w])=>[x,max(base(x)+.003,y-.079),s*w])
   const sides=top.map(([x,y,z])=>[belt(x),[x,y,z]])
   surface(smoke,sides,s===1)
   function line(c,l,r){for(let i=1;i<l.length;i++)pipe(c,l[i-1],l[i],r,5)}
   line(paint,top,.036);line(steel,sides.map(k=>k[0]),.014)
   line(trim,top.slice(1,-1).map(([x,y,z])=>[x,y-.036,z+.011*s]),.015)
   surface(paint,sides.slice(0,2),s===1)
   const b=5
   pipe(trim,[-.292,base(-.292),s*.848],[-.364,top[b][1],s*.707],.056,6)
   const dx=wagon?-1.22:-1.309
   pipe(wagon?trim:paint,[dx,base(dx),s*.861],[wagon?-1.14:-.96,top[wagon?4:3][1],s*.709],wagon?.033:.065)
   if(wagon){
    pipe(steel,[-1.71,1.647,s*.526],[.235,1.646,s*.526],.022)
    for(let x of [-1.58,.13])box(trim,x,1.617,s*.526,.178,.055,.054)
   }
   for(let [u,l] of [[-1.239,-.91],[-.283,-.241],[.948,.928]]){
    let h=base(u)
    const seam=[[u,h],[u-.009,h-.147],[u< -1?-.996:u-.013,.59],[l,.297]].map(([x,y])=>[x,y,s*(aSide(x,y)+.003)])
    line(0x525558,seam,.005)
   }
   for(let x of [-.986,-.057]){
    const y=base(x)-.121,z=s*width(x)
    box(trim,x,y,z,.167,.031,.02)
    box(steel,x,y+.017,z+s*.016,.157,.028,.026)
   }
   pipe(trim,[.815,base(.82),s*.827],[.757,1.005+Y,s*.993],.033)
   add(new T.SphereGeometry(1,10,6).scale(.102,.064,.122),paint,.747,1.032+Y,s*.994)
   add(new T.SphereGeometry(1,8,5).scale(.038,.051,.098),steel,.676,1.032+Y,s*.994)
   pipe(black,[.992,.958+Y,s*.607],[.916,1.044+Y,s*.034],.009)
  }
  // Radiused bumper returns, inset grille, lamp clusters and rear reflectors.
  for(let s of [-1,1]){
   const x=2.24*s,h=height(x)
   const c=width(x)
   surface(paint,[-1,-.95,-.76,0,.76,.95,1].map(t=>[[x-.053*s,.215,t*(c-.052)],[x,.28,t*(c-.021)],[x+.01*s,.42,c*t],[x,.58,c*t],[x,h-.057,c*t*.95],[x,h+.005-.046*t*t,c*t*.90]]),s===1)
   box(trim,x,.27,0,.063,.095,1.318)
   if(s===1){
    box(black,2.259,.435,0,.035,.284,1.06)
    for(let n=0;n<6;n++)box(0x4d575c,2.283,.32+n*.047,0,.014,.008,1.031-n*.042)
    box(steel,2.264,.642,0,.043,.024,.805)
   }else{
    box(trim,-2.255,.72,0,.021,.102,1.15)
    box(steel,-2.261,.846,0,.015,.022,1.13)
    box(black,-2.233,.951+Y,0,.079,.025,1.347)
   }
   for(let k of [-1,1]){
    const h=s===1?.627:.775+Y
    const edge=s>0?[[2.262,.36],[2.261,.603],[2.24,.701],[2.177,.801],[2.038,.883],[1.972,.895]]:[[2.262,.4],[2.26,.72],[2.246,.795],[2.213,.861],[2.121,.912],[2.016,.92]]
    const cluster=(c,a,b,offset)=>surface(c,edge.map(([u,v],i)=>{
     const x=s*(u+offset),y=h+i*.018,z=k*(v+offset)
     return [[x,y+a,z],[x,y+b-i*.006,z]]
    }))
    cluster(trim,-.079,.067,.0)
    cluster(s>0?0x9cabaf:0xa32021,-.069,.052,.006)
    cluster(s>0?light:0xef4030,.022,.049,.011)
    cluster(s>0?0xfcf7d0:0xfd7657,-.054,-.023,.013)
    box(s>0?black:0xb72d29,s*2.253,.382,k*.621,.026,s>0?.104:.04,.155)
   }
   const py=s===1?.498:.612
   box(black,s*2.278,py,0,.036,.162,.484)
   box(index===1||index===3?0x69aa81:0x275986,s*2.299,py,0,.009,.136,.45)
   for(let k of [-1,1])box(chrome,s*2.305,py+.046,k*.19,.008,.021,.021)
  }
 })
}

function bin(){
 return model(({box})=>{
  for(let s of [-1,1]){
   box(dark,s*.272,.437,0,.516,.834,.51)
   for(let j=0;j<6;j++)box(0x6f6052,s*.272+(j-2.5)*.073,.403,.255,.062,.61,.029)
   box(s===1?0x6c9b96:0x497793,s*.272,.621,.277,.2,.12,.018)
   box(0x121c21,s*.272,.813,.226,.372,.139,.091)
  }
  box(chrome,0,.956,0,1.174,.079,.599)
 })
}
export function street(kit,map,env){
 const {box,batch,scene,lamps,obstacles,detail}=kit
 const {lines,clear,inBlock,inRoad,reserve,keepOpen,ao}=env
 const paints=[0x5cadc5,0xd9e3d8,0xe8ad35,0x444646,0xa2c6bd]
 const bikes=paints.map((k,i)=>{
  const b=i>2?scooter(k,i+1):bicycle(k)
  b.farShell=i>2?scooter(k,i+1,true):bikeLOD(k)
  b.userData.distScale=i>2?.303:.448
  b.userData.parkedFrame=true
  return b
 })
 const cars=[0xe3e4df,0x2f373c,0x91a2aa,0x3e5368].map((tint,i)=>{
    const high=car(tint,i)
    high.farShell=carFar(tint);high.userData.distScale=.603;return high
 })
 const rubbish=bin(),material=kit.shade(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.66,metalness:.14}))

 const finish=kit.shade(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.26,metalness:.31,envMapIntensity:1.24}))
 env.motorPool={cars,finish,model}
 finish.name='车漆与玻璃'
 const weathered=finish.onBeforeCompile
 finish.customProgramCacheKey=()=>'sx-paint-2026'
 finish.onBeforeCompile=(s,r)=>{
  weathered.call(finish,s,r)
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float darkRubber=1.-smoothstep(.0015,.005,max(abs(vColor.g-vColor.b),abs(vColor.g-vColor.r)));
     darkRubber*=1.-smoothstep(.014,.05,vColor.r);
     roughnessFactor=mix(roughnessFactor,.69,darkRubber);
     if(vColor.r<.016&&vColor.b>.022)roughnessFactor=mix(.104,roughnessFactor,sxSnow*facing);
  `)
 }

 const bays=[]
 let nb=0,nc=0,nr=0,quayBikes=0,quayCars=0
 // The terrace replaces the old river verge. Hold the same slots in
 // the scatter index without emitting road furniture or collision.
 function open(x,z,r){return !(z>-210&&z<-112&&Math.abs(x-108)<36+r||hypot(x-108,z+110)<41+r)&&clear(x,z,r)&&!inRoad(x,z,r)&&!inBlock(x,z,r)&&!keepOpen(x,z,r)&&!kit.heightAt?.(x,z)}
 function obstacle(x,z,r){reserve(x,z,r);const o={x,z,r};obstacles.push(o);return o}
 for(let {l,w,road} of lines){
  if(road.entry||road.id?.startsWith('HX-ENTRY')||road.id?.startsWith('HX-PLAZA')||hypot(l.x+49,l.z-23)<36||l.L<14||road.type==='bridge'||road.type==='street'||road.covered)continue
  const side=rnd()>.5?1:-1
  if(l.L>18&&rnd()<.49){
   let [x,z]=l.at(3.7,side*(w/2+.82))
   if(open(x,z,.58)){
    if(env.inCourt(x,z,1.16))reserve(x,z,.47)
    else {kit.parts?.begin?.('bin',x,z,l.a+(side>0?PI:0),'street');kit.site?.('垃圾箱',[x,z],.56,.42);batch(rubbish,material,x,.022,z,1,1,1,l.a+(side>0?PI:0));obstacle(x,z,.47);ao(x,z,2.3,1.29,.048,l.a);kit.parts?.end?.();nr++}
   }
  }
  if(w<4||l.L<23)continue
  for(let s of [-1,1]){
   let offset=s*(w/2+3.48),t=6+rnd()*(l.L-12),[x,z]=l.at(t,offset)
   let distance=min(...map.buildings.filter(b=>b.type==='dorm'||b.type==='academic'||b.type==='canteen'||b.type==='lab'||b.type==='library').map(b=>hypot(b.x-x,b.z-z)))
   if(distance<76&&nb<195&&open(x,z,1.05)&&rnd()>.24){
    let count=0
    for(let j=-4;j<=4;j++){
     let [p,q]=l.at(t+j*.872,offset)
     if(!open(p,q,.41)||!open(p-l.v*.79,q+l.u*.79,.34)||!open(p+l.v*.79,q-l.u*.79,.34))continue
     let scale=.9+.16*rnd()
     if(env.inCourt(p,q,1.45)){rnd();rnd();reserve(p,q,.366);nb++;count++;quayBikes++;continue}
     // The last section beside Hexi's dormitory fence narrows toward
     // the north end. Keep the whole paved strip in front of its plinth.
     if(road.id==='R075'&&l.x===-115&&s<0){
      reserve(p,q,.366)
      ;[p,q]=l.at(t+j*.872,offset+.83)
     }
     const bike=bikes[floor(rnd()*bikes.length)],yaw=l.a+s*(1.36+rnd()*.25)
     kit.parts?.begin?.('cycle',p,q,yaw,'street')
     batch(bike,material,p,.045,q,scale,scale,scale,yaw)
     box('pave',p,-.024,q,.874,.109,2.35,l.a)
     kit.site?.('停放两轮车',[p,q],.5,.45);obstacle(p,q,.366).parkedAt=[p,q];ao(p,q,.94,2.06,.054,l.a);kit.parts?.end?.();nb++;count++
    }
    continue
   }
   if(l.L<34||nc>49||distance>110)continue
   offset=s*(w/2+5.04)
   for(let j=-2;j<3;j++){
    let [p,q]=l.at(t+j*2.84,offset)
    if(!open(p,q,1.32)||!open(p-l.v*1.72,q+l.u*1.72,1.01)||!open(p+l.v*1.72,q-l.u*1.72,1.01))continue
    if(env.inCourt(p,q,2.84)){
     if(rnd()>.23){
      rnd()
      for(let i of [-1,0,1])reserve(p+i*l.v*1.31,q-i*l.u*1.31,.892)
      nc++;quayCars++
     }
     continue
    }
    // Keep the two renovated stair approaches clear on Library East Rd.
   const readingBay=road.id==='HX-WEST'&&p>35&&p<41&&Math.abs(q+166)<23.05
   const pos=t+j*2.84+(readingBay?Math.sign((q+166)*l.v)*11.36:0)
   if(readingBay)[p,q]=l.at(pos,offset)
   box('road',p,-.025,q,2.844,.116,5.42,l.a)
    let [u,v]=l.at(pos-1.34,offset)
    box(0xeae7d8,u,.039,v,.081,.009,5.29,l.a)
    let [sx,sz]=l.at(pos,s*(w/2+1.18))
    if(!inBlock(sx,sz,1.05)){
     box('pave',sx,-.044,sz,2.84,.113,2.501,l.a)
     bays.push({x:sx,z:sz,l})
    }
    for(let k of [-1,1]){
     const [bx,bz]=l.at(pos+k*.762,offset+s*1.81)
     box(0x333331,bx,.097,bz,.57,.13,.146,l.a)
     box(0xc09745,bx,.123,bz,.338,.089,.157,l.a)
    }
    if(rnd()>.23){
     kit.parts?.begin?.('car',p,q,l.a+s*PI/2,'street')
     batch(cars[floor(rnd()*cars.length)],finish,p,.037,q,1,1,1,l.a+s*PI/2)
     kit.site?.('停放汽车',[p,q],.81,1.12)
     for(let i of [-1,0,1])obstacle(p+i*l.v*1.31,q-i*l.u*1.31,.892).carAt=[p,q]
     ao(p,q,3.5,6.11,.061,l.a)
     for(const u of [-.816,.816])for(const v of [-1.378,1.378]){
      const [ax,az]=l.at(pos+u,offset+v)
      ao(ax,az,.64,.78,.048,l.a)
     }
     kit.parts?.end?.();nc++
    }
   }
  }
 }
 nb-=quayBikes;nc-=quayCars
 // Lower the curb where an actual bay backs onto the street.
 for(const {x,z,l,len,flush} of env.curbs){
   const dropped=flush||bays.some(b=>l===b.l&&hypot(x-b.x,z-b.z)<2.43)
   box(0xaaa99f,x,dropped?-.031:.069,z,len-.014,.156,.188,l.a)
 }
 // Small racks at residential entrances. Each group shares the same five cycle geometries.
 for(const b of map.buildings){
  if(b.type!=='dorm'||!b.porch)continue
  const f=b.porch,a=f.a,xy=(u,v)=>[f.x+u*cos(a)+v*sin(a),f.z-u*sin(a)+v*cos(a)]
  let count=0
  for(let side of [-1,1]){
   if(count>=3)break
   let first=true
   for(let j=0;j<8;j++){
    let u=side*(5.06+.891*j),v=3.29
    let [x,z]=xy(u,v),[u1,v1]=xy(u,v-.89),[u2,v2]=xy(u,v+.89)
    if(!open(x,z,.53)||!open(u1,v1,.29)||!open(u2,v2,.29))continue
    if(first){
     for(let s=2.188;s<Math.abs(u)-.497;s+=.61){
      const [X,Z]=xy(side*s,v)
      if(inBlock(X,Z,.33)||inRoad(X,Z,.21)||!clear(X,Z,.23))continue
      box('stone',X,-.007,Z,.588,.099,1.418,a)
     }
     first=false
    }
    // Park the rack, paint and wheels together, outside the Nanshan
    // reading room and the raised flower trough at the service building.
    // Reserve the generated slot as well so the next iteration does not
    // fill the just-vacated spot behind it.
    if((b.id==='NS-D7'&&u< -10&&u> -11)||(b.id==='NS-SERVICE'&&u<0&&u> -7)){
     reserve(x,z,.39)
     if(b.id==='NS-D7')u+=1.77
     else v+=1.56
     ;[x,z]=xy(u,v)
    }
    const n=Math.abs(Math.round(f.x*23+j*47))
    const d=.935+(n%7)*.014
    kit.parts?.begin?.('cycle',x,z,a+1.445+.175*sin(n),'street')
    batch(bikes[n%bikes.length],material,x,.044,z,d,d,d,a+1.445+.175*sin(n))
    box('pave',x,-.019,z,.881,.111,2.41,a)
    box(0xe1d8bc,x+.43*cos(a),.041,z-.43*sin(a),.055,.008,2.37,a)
    kit.site?.('停放两轮车',[x,z],.5,.45);obstacle(x,z,.39).parkedAt=[x,z];ao(x,z,.962,2.17,.057,a);kit.parts?.end?.();nb++;count++
   }
  }
 }
 // Parked cycles on the south side of the Yueqiao lawn.
 for(let j=0;j<27;j++){
  let p=386.08+j*.734,q=-645.616+.084*sin(j*.717)
  if(!clear(p,q,.43)||inBlock(p,q,.65)||j===4||j===10||j===16)continue
  kit.parts?.begin?.('cycle',p,q,PI*.425+.097*sin(41*j),'street')
  batch(bikes[j===22?0:2],material,p,.053,q,.94,.94,.94,PI*.425+.097*sin(41*j))
  kit.site?.('停放两轮车',[p,q],.54,.45);obstacle(p,q,.354).parkedAt=[p,q];ao(p,q,1.06,2.17,.064);kit.parts?.end?.();nb++
 }
 for(let j of [1,4,8,10]){
  let p=382.65+2.5*j,q=-684.744
  if(!clear(p,q,2.32)||inBlock(p,q,2.32))continue
  kit.parts?.begin?.('car',p,q,PI/2,'street')
  batch(cars[(j+1)%4],finish,p,.048,q,1,1,1,PI/2)
  kit.site?.('停放汽车',[p,q],.81,1.12)
  for(let t of [-1,0,1])obstacle(p,q+t*1.32,.91).carAt=[p,q]
  ao(p,q,3.36,6.15,.058);kit.parts?.end?.();nc++
 }
 // Small navigation signs use actual destinations and point toward the mapped entrance.
 for(let p of map.places){
  if(p.planYear&&p.id!=='NS-D5'&&p.id!=='NS-WEN-1')continue
  if(!['library','academic','dorm','canteen','sports','hall','gate'].includes(p.type)||['HX-GATE','HX-TC','HX-KX','NS-RISE-A'].includes(p.id))continue
  let a=Math.atan2(p.x-p.tx,p.z-p.tz)
  for(let side of [1,-1]){
   let x=p.x+side*5.38*cos(a),z=p.z-side*5.38*sin(a)
   if(p.id==='HX-ZL'&&hypot(x-107,z+397)<25.65)continue
   if(inBlock(x,z,.74)||inRoad(x,z,.36)||!clear(x,z,.75)||kit.heightAt(x,z)>.08)continue
   box(0x354e4b,x,1,z,.16,2.1,.15,a)
   box(0x244740,x,1.88,z,2.29,.58,.095,a)
   box(0xdbc5a1,x,2.163,z,2.29,.027,.103,a)
   kit.label(p.name,x+.058*sin(a),1.88,z+.058*cos(a),2.14,.377,a,'#f2ecda')
   kit.site?.('导向牌立柱',[x,z],1,.088);obstacle(x,z,.145);break
  }
 }
 garden(kit,map,env)
 nanshan(kit,map,env)
 hexi(kit,map,env)
 district(kit,map,env)
 boulevards(kit,map,env)
 const scooters=[0xf1eae0,0x494e50,0x899d9e,0x86b4bf,0xe7cbc6,0xecad2c,0x473b44].map((paint,k)=>{
  const g=scooter(paint,k)
  g.farShell=scooter(paint,k,true)
  g.userData.distScale=.248
  g.userData.parkedFrame=true
  return g
 })
 streetside(kit,map,env,{cars,finish,bikes,material,scooters})
 // Trees framing the stepped stone screen. Keep the plate and sightline clear.
 {
  const canopy=roundTrees(kit,env)
  for(const [x,z,h,wide,shape,angle,tint] of [
   [234.682,-229.522,10.72,.815,2,0,0xdfe5cf],
   [239.838,-229.614,11.99,.715,3,0,0xe4eeea],
   [247.113,-229.518,10.285,.819,2,0,0xc8dca2],
   [263.617,-229.516,11.52,.721,3,0,0xd6e4c6],
   [271.61,-229.553,11.834,.695,2,0,0xf1e7ba],
   [277.418,-229.591,10.657,.827,3,0,0xdde6cc],
   [244.41,-213.179,10.93,.811,3,PI,0xd5dfa1],
   [267.41,-212.974,10.64,.832,2,PI,0xe2e8c3]
  ]){
   canopy(x,z,h,wide,shape,angle,tint,.013)
  }
 }
 // Low foundation planting. Placed after vehicle bays and trees to keep
 // the silhouettes of signs and the newly measured routes clear.
 let bankCount=0
 for(const b of map.buildings){
  const f=b.approach||b.porch
  if(!f||!['dorm','canteen','lab','academic','office'].includes(b.type))continue
  let A=f.a,width=f.w/2
  for(const sign of [-1,1]){
   let v=.98+.13*Math.sin(f.x),n=5+Math.round(1.92*Math.sin(f.z+sign))
   for(let j=0;j<n;j++){
    const u=sign*(width+1.21+j*.891)
    const x=f.x+u*cos(A)+v*sin(A),z=f.z-u*sin(A)+v*cos(A)
    if(!open(x,z,.394)||kit.heightAt?.(x,z)>.03)continue
    if(!inBlock(x-sin(A)*1.18,z-cos(A)*1.18))continue
    const h=.599+.31*(.5+.5*sin(j*1.965+f.z))
    if(env.plant(2,x,z,h,true))bankCount++
   }
  }
 }
 console.info('Entrance planting',bankCount)
 console.log('Street props',nb,nc,nr)
}

export function pedestrians(kit,env,controls){
 const routes=[]
 for(let {road,l,w} of env.lines){
  if(road.id?.startsWith('CITY-')||road.entry&&road.type!=='path'||road.type==='street'||l.L<22||l.L>180||w<3)continue
  let offset=w>.1?(.32*w)*(rnd()>.5?1:-1):0
  if(road.type==='bridge')offset=w*.21
  let start=2,end=l.L-2,valid=true
  for(let t=start;t<end;t+=.38){
   let [x,z]=l.at(t,offset)
   if(controls.blocked(x,z,kit.ground(x,z,0),.28)){valid=false;break}
  }
  if(valid)routes.push({start,end,offset,l,w,shift:0,delay:0,swerve:0,move:1,lift:road.type==='bridge'?.009:road.type==='path'?.019:.033,speed:1.11+rnd()*.39,bias:rnd()*7,id:routes.length})
 }
 const feet=new T.PlaneGeometry(.87,.68).rotateX(-Math.PI/2)
 const pool=Array.from({length:5},(_,i)=>{
  const [type,variant]=[[1,1],[0,1],[2,0],[0,2],[1,0]][i]
  const o=kit.residents?.spawn(kit.scene,type,variant)||makeAvatar(kit.scene)
  o.root.name='校园行人'
  o.canopy=o.equip?.(i)
  let colors=[0x596e81,0x995646,0xd7d2c8,0x687856,0x4b4141]
  o.root.scale.setScalar([.97,1.007,.981,.954,1.02][i])
  if(!o.figures)o.root.traverse(m=>{
   if(!m.isMesh)return
   let color=m.material.color.getHex()
   if(color===0xe5ded0||color===0xd3cab8)m.material.color.setHex(colors[i])
   if(color===0x354e4b)m.material.color.setHex([0x34302f,0x243439,0x735433,0x732e25,0x243844][i])
  })
  o.meshes=[]
  o.root.traverse(m=>{if(m.isMesh)o.meshes.push(m)})
  const contact=new T.Mesh(feet,env.contact)
  contact.name='脚下软阴影';contact.position.y=.014;contact.renderOrder=2;o.root.add(contact)
  return o
 })
 // Yield in the lateral direction within the same path. Finish a
 // sidestep only if all intermediate points are walkable. On a narrow
 // bridge, let the other person pass first instead of leaving the deck.
 function avoid(r,x,z,yaw,back,dt,player){
  const {l,speed,offset,w}=r
  let target=0,gate=1,closest=15
  const face=back?-1:1
  // A player or another pedestrian can push the intended sidestep into a
  // bicycle even when the centre of the original path clears the rider.
  // Keep both wheels and the rider reserved independently of who has the
  // nearest right of way. Allow separation if a cyclist just came into view.
  const mounted=player&&player.y<2.28&&kit.playerCycle
  const riders=mounted?[mounted,...(kit.rides?.riders||[])]:kit.rides?.riders
  const wheelDistance=(p,a,b,lead)=>{
   const dx=a-p.x,dz=b-p.z
   const d=max(-.48,min(.62+lead,dx*p.u+dz*p.v))
   return (dx-d*p.u)**2+(dz-d*p.v)**2
  }
  function entersBike(s,forward=0){
   if(!riders)return false
   const X=x-l.v*s+face*l.u*forward,Z=z+l.u*s+face*l.v*forward
   for(const rider of riders){
    const p=rider.at
    if(!p||!rider.person.root.visible||Math.abs(X-p.x)>2.1||Math.abs(Z-p.z)>2.1)continue
    const lead=min(.37,(rider.pace||0)*dt)
    const d=wheelDistance(p,X,Z,lead)
    if(d<.91**2&&d+.000001<wheelDistance(p,x-l.v*r.shift,z+l.u*r.shift,lead))return true
   }
   return false
  }
  // The closest person may already be passing behind us. A different
  // student can still occupy the next step, or the space on our other
  // side. Check each proposed movement against every student in reach.
  function towardStudent(s,forward=0){
   const X=x-l.v*s+face*l.u*forward,Z=z+l.u*s+face*l.v*forward
   const a=x-l.v*r.shift,b=z+l.u*r.shift
   for(const {pos:p}of kit.crowdAgents||[]){
    if(p.y>=2.28||Math.abs(p.x-X)>1.38||Math.abs(p.z-Z)>1.38)continue
    const d=(p.x-X)**2+(p.z-Z)**2
    if(d<(kit.rain.value>.5?1.203:.794)**2&&d+.000001<(p.x-a)**2+(p.z-b)**2)return true
   }
   return false
  }
  function pass(node,radius,approach,cycle=false){
   const dx=node.x-x,dz=node.z-z
   if(dx*dx+dz*dz>approach*approach)return
   const gap=(dx*l.u+dz*l.v)*face,side=dz*l.u-dx*l.v
   if(gap< -1||gap>=closest||Math.abs(side)>=radius)return
   const dir=Math.abs(side-r.shift)>.06?Math.sign(side-r.shift):Math.sign(offset)
   const drift=side-dir*radius
   const safe=t=>{
    // Stepping around a bicycle parked across a path can require
    // one stride across the centre. Keep the outer edge and terrain.
    const span=cycle?Math.max(1.61,Math.abs(offset)+.48):1.61
    if(Math.abs(offset+t)>w*.5-.29||Math.abs(t)>span||entersBike(t))return false
    for(let i=0;i<=3;i++){
     const a=r.shift+(t-r.shift)*i/3
     const u=x-l.v*a+face*l.u*i*.34,v=z+l.u*a+face*l.v*i*.34
     if(entersBike(a,i*.34)||controls.blocked(u,v,kit.ground(u,v,0),.28))return false
    }
    return true
   }
   closest=gap
   if(safe(drift))target=drift
   else if(gap>1.55&&safe(side+dir*radius))target=side+dir*radius
   else target=r.shift
   if(gap>0&&Math.abs(side-r.shift)<radius*.697)gate=Math.min(gate,Math.max(0,(gap-1.047)*2.24))
  }
  if(!mounted&&player&&player.y<2.28)pass(player,kit.rain.value>.5?1.289:1.115,3.73)
  if(riders)for(const rider of riders)if(rider.at&&rider.person.root.visible){
   const p=rider.at
   const across=Math.abs(p.u*l.v-p.v*l.u)
   if(rider===mounted)pass(p,1.1+.49*across,5.67,true)
   else pass(p,1.078+.42*across,5.67)
  }
  for(const a of kit.crowdAgents||[])if(a.pos.y<2.28)pass(a.pos,kit.rain.value>.5?1.281:.816,3.26)
  for(const other of pool)if(other.id!==r.id&&other.root.visible&&other.id<r.id)pass(other.root.position,kit.rain.value>.5?1.346:.826,2.98)
  // A diagonal pass can be blocked by the front wheel even with a clear
  // gap beside the walker. If a stopped rider and a walker are holding
  // each other up, finish a lateral step first, on the same path.
  if(riders&&dt>0&&entersBike(r.shift,speed*dt)){
   const X=x-l.v*r.shift,Z=z+l.u*r.shift
   for(const rider of riders){
    const p=rider.at
    if(!p||!rider.person.root.visible||rider.pace>.08||Math.abs(X-p.x)>2||Math.abs(Z-p.z)>2)continue
    const forward=face*(l.u*(p.x-X)+l.v*(p.z-Z))
    if(forward<=0||forward>1.81)continue
    const gap=(p.z-Z)*l.u-(p.x-X)*l.v
    const width=.979+.66*Math.abs(l.u*p.v-l.v*p.u)
    if(Math.abs(gap)>=width)continue
    const goal=r.shift+gap-(Math.sign(gap)||Math.sign(offset)||1)*width
    const step=Math.sign(goal-r.shift)*min(1.19*dt,Math.abs(goal-r.shift))
    const t=r.shift+step
    // A diagonal crossing can use up the ordinary sidestep before
    // the walker has cleared the front wheel. On a stopped encounter
    // only, use the rest of this lane up to its centre line. Never
    // relax the edge, swept wheel, neighbour or terrain tests.
    if(Math.abs(offset+t)>w*.5-.29||Math.abs(t)>Math.max(1.61,Math.abs(offset))||entersBike(t))continue
    const nx=x-l.v*t,nz=z+l.u*t
    if(wheelDistance(p,nx,nz,0)<=wheelDistance(p,X,Z,0))continue
    const clear=(o,d)=>!o||o.y>2.28||(nx-o.x)**2+(nz-o.z)**2>=min(d*d,(X-o.x)**2+(Z-o.z)**2)
    if(!clear(player,.884)||kit.crowdAgents?.some(o=>!clear(o.pos,.812))||
       pool.some(o=>o.id!==r.id&&o.root.visible&&!clear(o.root.position,.812)))continue
    const floor=kit.ground(nx,nz,0)
    if(!Number.isFinite(floor)||Math.abs(floor-kit.ground(X,Z,0))>.21||controls.blocked(nx,nz,floor,.28))continue
    target=goal;gate=0
    break
   }
  }
  // After a sustained standstill a pedestrian near the kerb can be face
  // to face with a student. The outer shoulder is outside the walkway.
  // Try the inner one only beyond both wheels. Hold the side briefly
  // and re-test each footstep against students, ground and lane edges.
  let bypass=0
  if(dt>0&&dt<=.09&&kit.rain.value<.5&&w>=3.78&&
     (r.paused>2.4||r.turnOut)&&(!player||player.y>=2.28||(player.x-x)**2+(player.z-z)**2>3.73**2)){
   const current=x-l.v*r.shift,z0=z+l.u*r.shift
   let turn=r.turnOut
   if(turn&&(turn.face!==face||turn.left<=0||Math.abs(turn.goal-r.shift)<.002))turn=null
   if(!turn&&r.paused>2.4&&r.move<.15&&!riders?.some(o=>{
    if(!o.at||!o.person.root.visible)return false
    const p=o.at,dx=p.x-current,dz=p.z-z0
    if(dx*dx+dz*dz>3.6**2)return false
    const along=face*(p.u*l.u+p.v*l.v)
    return face*(dx*l.u+dz*l.v)+max(.62*along,-.48*along)>-.09
   })){
    let ahead=1.15
    for(const {pos:p}of kit.crowdAgents||[]){
     const dx=p.x-x,dz=p.z-z
     const f=(dx*l.u+dz*l.v)*face,s=dz*l.u-dx*l.v
     if(p.y>=2.28||f<=.01||f>ahead||Math.abs(s-r.shift)>.773)continue
     const sign=Math.sign(s-r.shift)||Math.sign(offset)||1
     if(Math.abs(offset+s-sign*.947)<=w*.5-.29)continue
     const goal=s+sign*.947
     if(Math.abs(offset+goal)>w*.5-.29||Math.abs(goal)>1.61)continue
     turn={goal,face,left:2.12};ahead=f
    }
   }
   r.turnOut=turn
   if(turn){
    turn.left-=dt
    const toward=Math.sign(turn.goal-r.shift)*min(Math.abs(turn.goal-r.shift),1.19*dt)
    const y=kit.ground(current,z0,0)
    const free=(t,d)=>{
     const X=x-l.v*t+face*l.u*d,Z=z+l.u*t+face*l.v*d
     const clear=(p,gap)=>p.y>=2.28||(X-p.x)**2+(Z-p.z)**2>=min(gap*gap,(current-p.x)**2+(z0-p.z)**2)
     if(Math.abs(t+offset)>w*.5-.29||entersBike(t,d)||towardStudent(t,d)||
        kit.crowdAgents?.some(o=>!clear(o.pos,.831))||pool.some(o=>o.id!==r.id&&o.root.visible&&!clear(o.root.position,.84)))return false
     const floor=kit.ground(X,Z,0)
     return Number.isFinite(floor)&&Math.abs(floor-y)<=.21&&!controls.blocked(X,Z,floor,.28)
    }
    for(const [a,b]of [[1,0],[.75,.25],[.5,.62],[.25,.75],[0,.85],[0,.354],[.25,0]]){
     const t=r.shift+a*toward,d=speed*dt*b
     if(!free(t,0)||d&&(!free(t,d*.5)||!free(t,d)))continue
     target=t;gate=b;bypass=1
     break
    }
   }
  }else r.turnOut=null
  let side=Math.max(-1.19*dt,Math.min(1.19*dt,(target-r.shift)*(bypass?1:1-Math.exp(-3.89*dt))))
  if(side&&(entersBike(r.shift+side)||towardStudent(r.shift+side)))side=0
  const nx=x-l.v*(side+r.shift),nz=z+l.u*(side+r.shift)
  if((r.shift||side)&&controls.blocked(nx,nz,kit.ground(nx,nz,0),.28)){
   side=0
   if(!entersBike(0)&&!towardStudent(0))r.shift=0
  }else r.shift+=side
  // Delay the next longitudinal advance if only the lateral move fits.
  if(gate&&(entersBike(r.shift,speed*dt*gate)||
     towardStudent(r.shift,speed*dt*gate+.024)))gate=0
  r.paused=gate===0&&Math.abs(side)<.001?(r.paused||0)+dt:0
  r.delay+=speed*dt*(1-gate)
  const velocity=dt?side/dt:0
  r.swerve+=(-Math.atan2(velocity*face,Math.max(.46,speed*gate))-r.swerve)*(1-Math.exp(-8*dt))
  r.move+=(Math.min(1,hypot(gate,velocity/speed))-r.move)*(1-Math.exp(-14*dt))
  if(Math.abs(r.shift)<.0001)r.shift=0
  if(Math.abs(r.swerve)<.0001)r.swerve=0
  if(r.move>.9999)r.move=1
  return {x:x-l.v*r.shift,z:z+l.u*r.shift,yaw:yaw+r.swerve}
 }
 kit.walkers={pool,routes,tick}
 let pos=V(0,0,0),time=0
 function tick(dt,camera,q,player){
  time+=dt
  const closest=[]
  let clear=false,close=false
  for(let r of routes){
   let {start,end,offset,l,speed,bias}=r
   const len=end-start,u=(time*speed+bias-r.delay)%(2*len),back=u>len
   const along=back?2*len-u:u,margin=min(along,len-along),f=min(1,margin/.56)
   const turn=f*f*(3-2*f),eased=margin*f*(2-f)
   const prog=along<len*.5?eased:len-eased
   const yaw=Math.atan2(-l.u,-l.v)+(back?PI:0)+Math.sign((along-len*.5)*(back?-1:1))*PI*.5*(1-turn)
   const [x,z]=l.at(start+prog,offset),dist=hypot(camera.position.x-x,camera.position.z-z,camera.position.y)
   if(dist>92)continue
   closest.push({r,dist,x,z,yaw,back,weight:turn,phase:(back?2*len-prog:prog)*2*PI/1.342})
  }
  closest.sort((a,b)=>a.dist-b.dist)
  let seen=new Set()
  for(let i=0;i<min(closest.length,[1,3,4,5][q]);i++){
   let {r,x,z,yaw,dist,weight,phase,back}=closest[i],actor=pool.find(o=>o.id===r.id)||pool.find(o=>!seen.has(o)&&!closest.slice(0,5).some(a=>a.r.id===o.id))||pool.find(o=>!seen.has(o))
   // The five nearest routes can change abruptly at a camera turn.
   // Admit a new walker only when the path is empty at that point.
   // Existing walkers keep their identity and keep yielding even when
   // farther than the camera's close-up range.
   const entering=!actor.root.visible||actor.id!==r.id
   let nearStudent=false,occupied=false
   for(const {pos:p}of kit.crowdAgents||[]){
    if(p.y>=2.28||Math.abs(p.x-x)>4||Math.abs(p.z-z)>4)continue
    nearStudent=true
    if(entering&&(p.x-x+r.l.v*r.shift)**2+(p.z-z-r.l.u*r.shift)**2<
       (kit.rain.value>.5?1.28:.88)**2){occupied=true;break}
   }
   if(occupied)continue
   if(nearStudent||dist<9.5||r.shift||r.swerve||r.move<1||kit.rides?.riders?.some(b=>
    b.at&&b.person.root.visible&&(b.at.x-x)**2+(b.at.z-z)**2<5.67**2)){
    ;({x,z,yaw}=avoid(r,x,z,yaw,back,dt,player))
    weight*=r.move
   }
   if((x-camera.position.x)**2+(z-camera.position.z)**2<.555)continue
   const cast=dist<46
   if(actor.root.visible&&actor.cast&&(actor.id!==r.id||!cast))clear=true
   if(actor.cast!==cast){for(const mesh of actor.meshes)mesh.castShadow=cast;actor.cast=cast}
   seen.add(actor);actor.id=r.id;actor.root.visible=true
   if(cast)close=true
   actor.lod?.(dist,q)
   actor.speed=r.speed*weight
   const floor=kit.ground(x,z,0)
   actor.update(pos.set(x,floor+(r.lift===.009?r.lift:env.shoeLevel(x,z,floor)),z),yaw,0,phase/((actor.scale||1)*actor.root.scale.y),weight,0,false,false,0,time,{rain:kit.rain.value>.5})
  }
  for(let o of pool)if(!seen.has(o)){
   if(o.root.visible&&o.cast)clear=true
   o.root.visible=false
  }
  return {close,clear}
 }
 return tick
}
