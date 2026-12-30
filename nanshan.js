// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 675b1bbac105195e
// 城南大道 900 号 · 与 Nanshan.blend、spatial/perimeter.py 使用相同局部坐标。
import * as T from './three.module.js'
import {Frame,plate,type,speed} from './outdoor.js'
import {layeredHedge} from './garden.js'
import {roundTrees,ginkgo} from './camphor.js'
const {PI,sin,cos,atan2,ceil,hypot,abs,min,max}=Math
const ink=0x15191d,chalk=0xe6e4da,alum=0xa7aaa6,steel=0x595f61,red=0xaf3128,dark=0x292e30,amber=0xe5ad26,blue=0x214e83
const half=PI/2,heading=PI*.75
const pad=0x686a64
export function nanshan(kit,map,env){
 const f=new Frame(kit,158.5,422.5,heading,env)
 const {detail,lamps}=kit
 let seed=900
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const glow=env.glowMat
 // Split vehicular lanes and the sheltered pedestrian approaches.
 function lanes(){
  f.tile('pave',0,.012,36.31,75.6,30.24)
  f.tile('stone',0,.025,46.16,74.4,10.1)
  f.tile('road',0,.029,26.08,54.31,7.27)
  f.tile('pave',0,.018,-38.9,46.1,25.49)
  f.tile('stone',0,.021,-40.7,38.9,16.7)
  f.tile('pave',0,.022,-7.1,27.52,40.48)
  f.tile('road',0,.021,16.47,22.26,14.66)
  f.poly('road',[[-5.89,13.224],[5.89,13.224],[11.32,22.648],[11.18,28.6],[-11.18,28.6],[-11.32,22.648]],.026)
  f.tile('pave',0,.033,30,20.99,2.373)
  for(let k of [-1,1]){
   const pts=[[4,-31],[4,10.6],[4.4,12.6],[6.4,16.9],[9.59,24.9],[10.6,30.24],[10.6,50.43],[9.64,55.49],
               [22.23,55.49],[21.39,49.12],[21.39,32.07],[20.96,27.04],[19.83,23.65],[18.1,20.39],[11.78,13.45],[10.68,10.37],[10.68,-31.6]]
   f.poly('road',pts.map(([u,v])=>[k*u,v]),.036)
   f.tile('pave',26.136*k,.053,36.455,9.241,19.459)
   f.tile('granite',26.136*k,.057,37.213,8.93,7.604)
   for(let i=0;i<=6;i++)f.tile('stone',26.136*k,.063,33.8+i*1.12,8.894,.088)
   for(let j of [-1,1]){
    const p=k*16.21+j*2.693
    if(k>0){
     const flip=j<0
     f.arrow(p,flip?38.272:39.472,.901,flip?3.707:4.914,false,.052)
     if(flip){
      for(const [letter,z]of [['进',41.54],['口',42.804]])f.art('车道 '+letter,p,.054,z,1.118,1.241,c=>{
       type(c,letter,128,135,228,'#e8e3d5','"SimHei",sans-serif',800)
       let n=834
       for(let i=0;i<96;i++){n=(Math.imul(n,48271)+1)>>>0;c.clearRect(n%256,(n>>>10)%256,1+n%9,1+n%3)}
      },0,'',-half)
     }
    }else f.arrow(p,41.038,1.067,3.482,true,.054)
    f.arrow(p,30.81,.972,3.344,k<0,.059)
    // The two speed humps and their anchors are modelled in Nanshan.blend.
   }
   const x=16.21*k
   // Same clipped corners and finished floor as Nanshan.blend. The sidewalk
   // and low speed table stay traversable even at a diagonal.
   const island=[]
   for(let i=0;i<4;i++)for(let n=0;n<=5;n++){
    const th=(i+n*.2)*half
    island.push(f.p(x+(i===0||i===3?.748:-.748)+.188*cos(th),(i<2?40.687:34.853)+.188*sin(th)))
   }
   kit.grounds?.push({poly:island,height:.2865})
   kit.grounds?.push({poly:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>f.p(26.136*k+4.47*a,37.213+b*3.804)),height:.064})
   for(let j of [-1,1])for(let z of [35.57,42.38]){
    const u=x+2.693*j
    kit.grounds?.push({
     poly:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>f.p(u+2.146*a,z+.201*b)),
     height:(a,b)=>{const [x,t]=f.uv(a,b);return .036+.068*max(0,1-((t-z)/.197)**2)*min(1,max(0,(2.161-abs(x-u))/.19))}
    })
   }
   f.tile(0x282d30,x,.051,42.983,10.654,.423)
   f.tile(0x60615e,x,.054,43.148,10.655,.046)
   detail(true)
   for(let i=-57;i<=57;i++)f.box(0x737570,x+i*.092,.058,42.978,.033,.008,.401)
   for(let j=0;j<16;j++){
    for(let u of [21.76,29.82])f.tile(0xc2beb3,k*u,.066,31.1+j*.86,.112,.794)
   }
   detail(false)
   f.curb(pts.slice(9,17).map(([a,b])=>[k*a,b]),.158,.123,'granite',.096)
   f.curb([[k*10.68,-30.84],[k*10.68,10.03]],.154,.126,'stone',.096)
   f.curb([[k*10.53,30.23],[k*10.53,44.33],[k*9.65,44.99],[0,44.99]],.151,.124,'stone',.111)
   // Extend apron into the two circumferential roads, including side gates.
   const cross=map.roads.find(o=>o.id==='NS-CROSS').points
   const at=k>0?0:cross.length-1
   const [a,b]=f.uv(...cross[at]),[c,d]=f.uv(...cross[at+k])
   f.beam('road',[a,-.027,b],[c,-.027,d],6.37,.111)
   f.disc('road',c,.031,d,3.17)
   f.tile('road',k*39.03,.033,24,36.03,6.32)
   for(let s of [-1,1]){
    f.tile('pave',k*41.23,.017,24+s*3.961,38.83,1.82)
    f.curb([[k*22.51,24+3.18*s],[k*54.94,24+3.18*s]],.111,.106,'granite',.072)
   }
   for(let u of [13,17,21,25,29,33])f.tile('pave',u*k,.014,30.88,4.01,6.944)
   f.arrow(7.36*k,-2.43,1.19,4.347,k<0,.056)
   f.tile(0x343639,7.34*k,.055,-17.89,6.692,.335)
  }
  // The stone spheres sit at the ends of the roadside rail, on individual
  // sockets with a narrow reflective belt and a recessed foot.
  const ball=new T.SphereGeometry(1,18,12)
  const arc=new T.SphereGeometry(1,18,2,0,2*PI,half-.153,.306)
  for(const k of [-1,1]){
   const u=k*21.685,v=43.049
   f.cyl('granite',u,.091,v,.217,.243,.116,18)
   f.cyl(0x90908b,u,.172,v,.149,.178,.071,18)
   f.geo(ball,'granite',u,.349,v,.216,.216,.216)
   f.geo(arc,red,u,.349,v,.218,.218,.218)
   f.ao(u,v,.896,.864,.078)
   f.obs(u,v,.217,.565)
   // A strip drain spans the non-motorized approach, leaving the tactile
   // walk clear. Small delineators sit only on the edge of the split.
   f.tile(0x3c3d3a,k*23.904,.067,42.979,4.284,.412)
   detail(true)
   for(let j=0;j<42;j++){
    f.tile(0x787975,k*(21.871+.1*j),.071,42.981,.031,.401)
    f.tile(0x414648,k*(21.892+.1*j),.072,42.981,.051,.372)
   }
   for(let i of [-1,0,1])f.tile(0x858683,k*23.891,.074,42.981+i*.184,4.27,.019)
   for(let j=0;j<10;j++){
    const a=k*(21.938+j*.431)
    f.box(j%2?ink:amber,a,.073,42.29,.427,.049,.346)
    f.box(j%2?ink:amber,a,.101,42.29,.424,.028,.187)
    for(let d of [-1,1])f.cyl(steel,a+.102*d,.118,42.29,.015,.015,.009,7)
   }
   detail(false)
   const strip=[21.74,26.017]
   kit.grounds?.push({
    poly:[[strip[0],42.09],[strip[1],42.09],[strip[1],42.493],[strip[0],42.493]].map(([x,v])=>f.p(k*x,v)),
    height:(x,z)=>.055+.06*max(0,1-((f.uv(x,z)[1]-42.29)/.2)**2)
   })
  }
  // Weathered non-motorized lane stencilling and a directional arrow.
  const words='非机动车'
  for(let i=0;i<4;i++){
   const character=words[i]
   f.art('南山地字 '+character,22.983,.074,38.841+i*.823,.849,.786,c=>{
    type(c,character,128,136,215,'#e8e5d7','SimHei',600)
    let seed=(i+5)*345
    for(let q=0;q<428;q++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0
     c.clearRect(seed&255,(seed>>>11)&255,(seed>>>19)%8+1,(seed>>>23)%4+1)
    }
   },0,'',-half)
  }
  f.arrow(23.01,30.529,.772,2.633,false,.071)
  f.arrow(-23.01,30.529,.772,2.633,true,.071)
  // The open junction has no kiosk or traffic island between the colonnade
  // and building 2. Pair the stone medallions with bays 1 and 2 on each side.
  // The middle bay is clear for pedestrians and cycles (STREET63 and V13).
  // The two semicircular windows meet the same asphalt apron as the
  // pillars. Keep both carriageways darker and finer than the outer road.
  let asphalt='road'
  const coarse=kit.mat('road')
  if(coarse?.clone&&kit.shade){
   asphalt=coarse.clone();asphalt.name='南山门区广场';asphalt.normalScale?.setScalar(.31)
   kit.shade(asphalt,4.273,asphalt.name)
   const paint=asphalt.onBeforeCompile
   asphalt.onBeforeCompile=(shader,r)=>{
    paint.call(asphalt,shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 nsTar=diffuseColor.rgb;
     float nsGrit=fract(52.982*fract(dot(sxP.xz,vec2(103.31,67.79))))-.5;
     diffuseColor.rgb=vec3(.116,.119,.124)+.286*(nsTar-vec3(.207,.201,.197))+.043*nsGrit;
    `)
   }
  }
  function tar(path,y){
   if(asphalt!=='road')env.addPaving?.('road',y,()=>path.map(v=>f.p(...v)))
   f.poly(asphalt,path,y)
  }
  const halfApron=[[0,-24.29],[3.96,-24.29],[3.969,-27.064],[10.87,-27.064],[15.68,-27.72],[21.28,-27.526],
    [25.208,-27.625],[32.57,-32.527],[39.822,-30.813],[47.351,-23.166],[49.226,-29.145],[38.519,-40.59],
    [35.323,-44.231],[25.391,-52.272],[17.063,-58.923],[12.043,-63.785],[9.681,-62.809],
    [7.118,-61.675],[3.912,-60.666],[.747,-60.221],[0,-60.27]]
  tar([...halfApron,...halfApron.slice(1,-1).reverse().map(([x,z])=>[-x,z])],.047)
  for(let s of [-1,1]){
   tar([[4.013,-27.072],[4.013,10.407],[6.299,16.867],[9.69,24.925],[19.932,24.95],[18.139,20.327],
    [11.786,13.466],[10.681,10.367],[10.681,-27.072]].map(([u,v])=>[s*u,v]),.043)
  }
  // Parking seen on the left from inside. Leave a clear strip around
  // the last pier, and a walkway between the cars and the entrance.
  const lot=f.sub(31.531,-43.253,-.655)
  const cell=2.616,{cars,finish}=env.motorPool
  for(let j=-2;j<=3;j++){
   const x=(j-.5)*cell
   lot.tile(0xd8d8d2,x,.056,0,.081,5.316)
   if(j===3)continue
   lot.tile(0xd8d8d2,x+cell*.5,.056,2.626,cell,.092)
   for(let side of [-1,1])lot.box(0x343638,cell*j+side*.694,.11,1.906,.576,.138,.141)
   if(![-1,0].includes(j))continue
   const pos=cell*j
   kit.parts?.parked?.(lot,'nanshan','car',pos,.04,PI*.5+(j===0?.013:-.015))
   lot.geo(cars[j===0?0:1],finish,pos,.057,.04,1,1,1,PI*.5+(j===0?.013:-.015))
   lot.ao(pos,.071,3.268,5.546,.065)
   for(let z of [-1.28,0,1.28])lot.obs(pos,z,.881,1.576).carAt=lot.p(pos,.04)
   kit.parts?.end?.()
  }
  // Drive aisle behind the marked parking, joining the cross street.
  tar([[18.667,-55.673],[22.653,-55.563],[27.132,-53.98],[29.52,-56.972],[29.94,-59.64],
    [36.62,-59.793],[37.082,-53.413],[40.826,-48.499],[42.518,-42.375],[39.34,-37.296],[22.807,-39.719]],.044)
  f.curb([[39.29,-37.371],[42.428,-42.37],[40.749,-48.498],[37.012,-53.38],[36.744,-56.251]],.116,.124,'granite',.094)
  f.curb([[22.701,-55.494],[27.126,-53.892],[29.574,-56.952]],.116,.124,'granite',.094)
  f.curb([[-19.09,-57.147],[-25.005,-52.153],[-35.028,-44.143],[-38.191,-40.194]],.116,.124,'granite',.094)
  const marker=new T.CircleGeometry(1,60).rotateX(-PI*.5)
  const discAt=(m,u,y,v,r)=>f.geo(marker,m,u,y,v,r,1,r,0,null,'noshadow')
  for(let s of [-1,1])for(let bay of [1,2]){
   const a=bay*2*Math.asin(30.96/54.5)/7,u=54.5*s*sin(a),v=12.2-53.75*cos(a)
   const raised=(c,y,r)=>discAt(c,u,.049+y*.0027,v,r*1.133)
   raised(0x595958,0,2.164)
   raised(0x797971,1,2.067)
   raised(0xcfcabd,2,1.983)
   if(bay===2){
    raised(0x77756f,3,1.725)
    raised(0xd3cfc4,4,1.658)
    raised(0x939186,5,1.236)
    raised(0xcec8b8,6,1.141)
    raised(0x99978c,7,.856)
    raised(0xd6d0c6,8,.772)
   }
   raised(0x737371,9,.347)
   raised(0x444440,10,.298)
   raised(0x66675e,11,.224)
   f.tile(0xb6b3a6,u,.061,v+2.407,.436,.137)
   f.tile(0xb8b8ab,u+s*.452,.061,v+2.407,.173,.137)
   detail(true)
   for(let i=0;i<20;i++){
    const rad=i*PI*.10+a*.5
    f.tile(0x9a978f,u+cos(rad)*1.864,.066,v+sin(rad)*1.864,.177,.012,-rad)
   }
   for(let i=-3;i<=3;i++)f.tile(0x444649,u+.051*i,.084,v,.017,.287-.013*i*i)
   detail(false)
  }
  for(let u of [-2.47,2.47]){
   f.tile(0x41413e,u,.053,-42.433,1.163,.636)
   f.tile(0x50524e,u,.058,-42.433,1.071,.568)
   detail(true)
   for(let j=0;j<15;j++)f.tile(0x292c2e,u+(j-7)*.068,.064,-42.433,.036,.448)
   detail(false)
  }
  for(const s of [-1,1]){
   f.curb([[s*19.574,-30.833],[s*19.478,-33.236],[s*20.697,-36.012],[s*20.881,-38.442],
     [s*20.44,-40.214],[s*19.29,-42.116],[s*17.089,-45.398],[s*14.923,-50.793]],.079,.014,0xd0cfc4,.064)
  }
  for(let i of [-1,1]){
   f.tile(0xaaa698,i*27.11,.053,46.27,15.22,.213)
   f.tile(0xd4b878,i*26.14,.066,45.35,.363,5.97)
   detail(true)
   for(let j of [-1,0,1])f.tile(0xf1cd7f,i*26.14+j*.093,.069,45.37,.028,5.93)
   detail(false)
  }
  f.tile(0xe4c377,0,.047,47.99,19.59,.366)
  // Non-slip bands at the line between campus apron and street paving.
  for(let i=-4;i<=4;i++)f.tile(pad,i*2.04,.048,46.08,1.911,.098)
 }
 function reader(x,t,a){
  const F=f.sub(x,t,a)
  F.ao(0,0,.546,.53,.293)
  F.obs(0,0,.114,2.48)
 }
 function pillar(k,sign){
  const x=16.21*k
  // Double lanes, a small control cabinet, separate lights and striped arms.
  for(let j of [-1,1]){
   const u=x+.717*j,t=39.21
   const z=k>0?t:36.39
   f.ao(u,z,.93,.978,.294)
   f.obs(u,z,.217,1.34)
   const a=j>0&&k>0?.92:0,L=3.79
   const at=d=>[u+j*(.107+d*cos(a)),1.203+d*sin(a),z+.051*k]
   const z0=at(L)
   // The pedestrian bypass stays open. No invisible barrier under the roof.
   if(!a)f.stop(u,z,z0[0],z,.071,1.26)
   else for(let d=.1;d<L;d+=.174){const [x,y,v]=at(d);f.obs(x,v,.072,y+.057,y-.064)}
   reader(x+.565*j,k===1?40.206:35.081,k===1?0:PI)
  }
  if(k<0){
   f.box(steel,x,.84,37.66,1.171,1.158,1.359)
   f.box(alum,x,1.456,37.66,1.228,.107,1.416)
   f.box(0x505557,x,.915,38.342,1.043,.823,.026)
   f.obs(x,37.65,.671,1.52)
   for(let j=-3;j<=3;j++)f.box(0x949c99,x,.871+j*.076,38.373,.746,.031,.04)
  }
  f.rail(x,40.97,x,43.224,.82,chalk,2.3)
  for(const t of [40.97,43.23]){
   f.cyl(amber,x,.127,t,.097,.246,.157,6)
   f.cyl(0xc3332a,x,.833,t,.054,.06,1.489)
   for(let j=0;j<3;j++)f.cyl(chalk,x,.42+.411*j,t,.061,.064,.189)
  }
  f.cyl(steel,x,1.934,43.23,.031,.031,1.009,12)
  f.box(alum,x,1.925,43.319,.477,.796,.033)
  f.art(sign,x,1.925,43.34,.468,.785,c=>{
   plate(c);type(c,sign[0],128,74,106);type(c,sign[1],128,189,106)
  })
  f.box(steel,x+.041,1.176,41.059,.082,2.1,.062)
  f.box(0x69757d,x+.04,1.748,41.183,.807,1.106,.045)
  f.art('减速慢行 5 一车一杆',x+.04,1.748,41.209,.793,1.088,c=>{
   plate(c,'#275795');type(c,'减 速 慢 行',128,36,30);c.save();c.translate(128,128);c.scale(1.338,1);speed(c,5,0,0,61);c.restore()
   type(c,'一 车 一 杆',128,223,30)
  })
  f.ao(x,37.77,4.672,9.6,.064)
  f.ao(x,41.42,1.47,4.259,.068)
 }
 // Modeled as ten pairs of independently hinged hollow tubes. One draw
 // call for all lanes. Opening never blocks the accessible centre passage.
 const cabinets=[-3.861,-2.441,-.942,.942,2.441,3.861]
 function swingLanes(){
  if(!kit.scene?.isScene)return
  const p=(x,y)=>new T.Vector3(x,y,0)
  const path=new T.CurvePath()
  path.add(new T.LineCurve3(p(.005,.846),p(.446,.846)))
  path.add(new T.QuadraticBezierCurve3(p(.446,.846),p(.542,.846),p(.542,.752)))
  path.add(new T.LineCurve3(p(.542,.752),p(.542,.523)))
  path.add(new T.QuadraticBezierCurve3(p(.542,.523),p(.542,.425),p(.446,.425)))
  path.add(new T.LineCurve3(p(.446,.425),p(.005,.425)))
  const rail=new T.TubeGeometry(path,36,.021,9,false)
  const tube=new T.MeshStandardMaterial({color:0xc1c4c2,metalness:.548,roughness:.275,envMapIntensity:2.342})
  const all=new T.InstancedMesh(rail,tube,20)
  all.name='南山 · 两侧雨棚下的摆闸'
  all.instanceMatrix.setUsage(T.DynamicDrawUsage)
  all.castShadow=all.receiveShadow=true
  all.position.set(f.x,0,f.z);all.rotation.y=heading
  // A hand-set envelope covers both fully open and fully closed frames.
  all.boundingSphere=new T.Sphere(p(0,.64).setZ(37.32),30.91)
  const lanes=[]
  for(const side of [1,-1])for(let j=1;j<cabinets.length;j++){
   const L=cabinets[j-1]+26.14*side+.162,R=cabinets[j]+26.14*side-.162
   lanes.push({L,R,C:(L+R)*.5,turn:0,direction:0,target:0})
  }
  const a=new T.Matrix4()
  function setLane(lane,index){
   const angle=lane.turn*lane.turn*(3-2*lane.turn)*lane.direction*half
   const d=(lane.R-lane.L-.049)/1.084
   for(const left of [true,false]){
    a.makeScale(d,1,1)
    a.premultiply(rot.makeRotationY(left?angle:PI-angle))
    a.setPosition(left?lane.L:lane.R,lane.broken?.has(left?0:1)?-4000:.024,37.32)
    all.setMatrixAt(index*2+(left?0:1),a)
   }
  }
  const rot=new T.Matrix4()
  ;(kit.swingSets??=[]).push({parts:[all],states:lanes,pose:setLane})
  lanes.forEach(setLane)
  all.userData.lanes=lanes
  kit.scene.add(all)
  let distant=false
  kit.updateLanes=(actor,dt,instant=false)=>{
   const dx=actor.x-f.x,dz=actor.z-f.z
   const u=dx*f.c-dz*f.s,v=dx*f.s+dz*f.c-37.32
   const far=abs(v)>84||abs(u)>117||actor.y>72
   if(distant&&far)return false
   all.visible=!far
   distant=far
   let dirty=false
   for(let i=0;i<lanes.length;i++){
    const a=lanes[i]
    const across=abs(a.C-u)
    const open=actor.y<2.76&&across<(a.R-a.L)*.5+(a.turn>0?.562:.251)&&abs(v)<(a.turn>0?4.31:3.92)
    if(open&&!a.direction)a.direction=v>=0?1:-1
    const before=a.turn
    a.target=+open
    a.turn=instant||far||open&&abs(v)<1.249?+open:open?min(1,before+dt*3.98):max(0,before-dt*2.375)
    if(!a.turn)a.direction=0
    if(before===a.turn)continue
    setLane(a,i);dirty=true
   }
   if(dirty)all.instanceMatrix.needsUpdate=true
   return dirty
  }
 }
 swingLanes()
 function checks(s){
  const p=f.sub(s*26.14,37.32)
  // Five entry lanes, including the wider central accessible one.
  for(const x of cabinets){
   // Housings, readers and pivots are grouped by material in the GLB.
   p.ao(x,0,1.26,2.26,.081)
   p.stop(x,-.606,x,.606,.172,1.637)
   for(const k of [-1,1]){
    const direction=k*s>0?'进口':'出口'
    p.art(direction,x,.557,k*.781,.223,.407,c=>{
     plate(c);type(c,direction[0],128,74,106);type(c,direction[1],128,189,106)
    },k>0?0:PI)
    p.art('南山蓝屏',x,1.461,k*.562,.136,.162,c=>{
     const g=c.createLinearGradient(0,40,40,206)
     g.addColorStop(0,'#163147');g.addColorStop(1,'#488e9f')
     c.fillStyle=g;c.fillRect(0,0,256,256)
     c.fillStyle='#a2e4ef';c.beginPath();c.arc(128,92,34,0,PI*2);c.fill()
     c.beginPath();c.ellipse(128,163,72,31,0,PI,2*PI);c.fill()
     c.fillRect(46,197,164,3)
     type(c,'通   行',128,222,30,'#a7eaff')
    },k>0?0:PI,'')
   }
  }
  for(let k of [-1,1]){
   p.rail(k*2.403,.886,k*2.403,5.103,.98,chalk)
   p.rail(k*3.926,.886,k*3.926,4.714,.97,chalk)
   p.rail(k*2.403,-1.319,k*2.403,-4.138,.962,steel)
   p.box(glow,k*2.19,3.329,0,.077,.044,5.55)
   const [x,z]=p.p(k*2.19,0)
   lamps.push(x,3.232,z);p.geo(new T.PlaneGeometry(1,1).rotateX(-half),env.spill,k*2.19,.088,0,6.6,1,9.8,0,null,'noshadow')
  }
  const w=f.sub(s*33.57,40.72)
  w.box(0x25405e,-1.109*s,3.594,.089,3.56,.576,.126)
  w.art('门卫室',-1.109*s,3.589,.157,3.493,.553,c=>{
   plate(c,'#193b54');type(c,'门  卫  室',128,94,112);type(c,'SECURITY',128,193,55,'#c7d7e8','Arial')
  })
  const k=s*30.114
  // Portable notice board and folded yellow safety rails.
  stand(k,42.53,-.11*s)
  for(let i=0;i<3;i++){
   const q=f.sub(s*(32.5+i*.28),42.094,-PI*.421)
   for(const j of [-1,1]){
    q.box(dark,j*.683,.517,0,.067,.86,.056)
    q.box(0x493f32,j*.683,.128,0,.093,.098,.456)
   }
   q.box(amber,0,.945,0,1.513,.121,.075)
   for(let j=-3;j<=3;j++)q.box(ink,j*.215,.945,.041,.087,.111,.016)
  }
  f.stop(32.25*s,41.468,33.03*s,42.821,.251,1.08)
  for(const k of [-1,1])f.ao(s*26.14+k*4.234,40.232,2.775,2.876,.07)
 }
 function stand(x,z,r){
  const p=f.sub(x,z,r)
  for(let s of [-1,1])for(let j of [-1,1])p.beam(steel,[s*.372,.068,j*.362],[s*.372,1.226,0],.046,.047)
  p.box(blue,0,.714,.169,.749,1.036,.072)
  p.art('来访登记',0,.714,.21,.727,1.015,c=>{
   plate(c);type(c,'绍兴大学',128,45,28,'#fff','KaiTi');type(c,'来访登记',128,114,42)
   type(c,'请至门卫室',128,171,29);type(c,'VISITORS',128,219,21,'#d0e1f2','Arial')
  })
  p.obs(0,0,.351,1.25)
 }
 function retractable(){
  f.tile('grass',0,.102,37.74,20.97,14.341)
  f.tile('stone',0,.126,41.36,13.41,2.078)
  for(let k of [-1,1]){
   f.rail(10.42*k,32.74,10.42*k,43.657,1.015,chalk)
   f.rail(10.42*k,43.657,9.58*k,44.799,1.015,chalk)
   f.box(0x394141,k*10.016,.873,35.11,.594,1.493,.516)
   f.box(0x808581,k*10.016,1.653,35.11,.616,.103,.531)
   f.box(alum,k*10.016,.88,35.38,.504,1.284,.043)
   f.box(0x2c3132,k*10.016,1.36,35.407,.456,.126,.023)
   for(let i=0;i<6;i++)f.box(0x555c5f,k*10.016,.531+i*.064,35.406,.37,.036,.024)
  }
  // Expanding grille with crossed scissor members and top hoops.
  for(let j=0;j<=32;j++){
   const x=(j-16)*.598
   for(const k of [-1,1]){
    f.box(0x676b6b,x+.141*k,.904,35.138,.052,1.268,.095)
    f.beam(alum,[x+.141*k,1.531,35.138],[x+.081*k,1.651,35.138],.092,.067)
    f.box(steel,x+.141*k,.617,35.128,.074,.294,.112)
   }
   f.box(alum,x,1.651,35.138,.181,.074,.088)
   f.box(steel,x,.257,35.138,.415,.092,.145)
   if(j%2===0)f.box(dark,x,.191,35.138,.197,.164,.296)
   if(j<32){
    f.beam(steel,[x,.277,35.123],[x+.597,1.368,35.123],.061,.086)
    f.beam(alum,[x+.597,.277,35.182],[x,1.368,35.182],.067,.086)
    f.dial(alum,x+.298,.817,35.237,.061)
   }
  }
  f.stop(-10.33,35.119,10.33,35.119,.187,1.651)
  f.ao(0,41.34,16,3.822,.141)
  for(let i=-2;i<=2;i++){
   let u=i*2.02
   f.ao(u,43,1.129,.937,.134)
   f.geo(litPlane,env.spill,u,.153,42.84,4.216,1,3.974,0,null,'noshadow')
  }
  stand(10.151,44.094,.21)
 }
 const litPlane=new T.PlaneGeometry(1,1).rotateX(-half)
 // Road end, looking in. The blue signs stand to the left of the
 // no-horn and speed signs. The far face has a single blue sign.
 function bedMark(k){
  const p=k===0?f.sub(.824,-23.614,PI):f.sub(k*1.184-.341,9.735)
  p.cyl(alum,0,1.236,-.081,.042,.055,2.318)
  p.obs(0,0,.102,2.603)
  const blueDisc=c=>{
   c.fillStyle='#214d83';c.beginPath();c.arc(128,128,126,0,2*PI);c.fill()
   c.strokeStyle='#e5ebf0';c.lineWidth=5;c.beginPath();c.arc(128,128,121,0,2*PI);c.stroke()
   for(let j=0;j<3;j++){
    c.save();c.translate(128,128);c.rotate(j*2*PI/3+.2)
    c.lineWidth=13;c.beginPath();c.arc(0,0,58,-2.36,-1.035);c.stroke()
    c.fillStyle='#f3f3f1';c.beginPath();c.moveTo(47,-28);c.lineTo(52,-67);c.lineTo(11,-41);c.closePath();c.fill()
    c.restore()
   }
  }
  for(let i=0;i<(k===0?1:2);i++){
   const y=(k===0?1.923:2.38)-i*.841
   if(k<0&&i){
    p.box(alum,0,y,-.002,.808,.808,.051)
    p.art('行人过街',0,y,.03,.783,.783,c=>{
     plate(c,'#1e528d')
     c.fillStyle='#ebece8';c.beginPath();c.moveTo(128,22);c.lineTo(235,213);c.lineTo(21,213);c.closePath();c.fill()
     c.strokeStyle=c.fillStyle='#152732';c.lineWidth=13;c.lineCap='round'
     c.beginPath();c.arc(142,87,12,0,2*PI);c.fill()
     c.beginPath();c.moveTo(136,106);c.lineTo(117,151);c.lineTo(90,183);c.moveTo(117,151);c.lineTo(149,184)
     c.moveTo(103,142);c.lineTo(133,111);c.lineTo(158,142);c.stroke()
     for(let j=0;j<6;j++)c.fillRect(59+j*24,195,15,7)
    })
   }else{
    p.dial(alum,0,y,.019,.396)
    p.dial(0x81847e,0,y,-.02,.38,.38,PI)
    if(k<=0)p.art('环岛行驶',0,y,.023,.763,.763,blueDisc)
    else if(i)p.art('限速 20',0,y,.023,.76,.76,c=>speed(c,20))
    else p.art('禁止鸣笛',0,y,.023,.76,.76,c=>{
     speed(c,'');c.fillStyle=c.strokeStyle='#292a2b'
     c.beginPath();c.moveTo(48,128);c.lineTo(140,79);c.lineTo(140,161);c.lineTo(48,143);c.fill()
     c.lineWidth=11;c.beginPath();c.arc(159,121,32,0,Math.PI*2);c.stroke()
     c.strokeStyle='#bb3321';c.lineWidth=22;c.beginPath();c.moveTo(46,46);c.lineTo(211,211);c.stroke()
    })
   }
  }
 }
 // Through the entrance, facing the classroom corner in V13 and STREET63.
 // The open parking apron belongs to the east side of the Jingyue turn.
 // The green inside corner on the opposite side leads to two sets of steps.
 function teachingSquare(){
  const g=new Frame(kit,0,0,0,env)
  const camphor=roundTrees(kit,env)
  const paver=(x,z,w,d,y=.066,m='pave')=>g.tile(m,x,y,z,w,d)
  const line=(pts,w=.13,h=.126,m='granite',y=.081)=>g.curb(pts,w,h,m,y)
  const chalk=0xd5d4cd
  function walk(x,z,X,Z,w,h=.069){
   const dx=X-x,dz=Z-z,L=hypot(dx,dz),p=g.sub((x+X)*.5,(z+Z)*.5,atan2(-dz,dx))
   p.tile('pave',0,h,0,L+.119,w)
   for(let s of [-1,1])p.tile(0xa7a69b,0,h+.004,s*(w/2-.123),L,.153)
   detail(true)
   for(let i=1;i<L/1.274;i++)p.tile(0x777974,i*1.274-L/2,h+.006,0,.018,w-.385)
   detail(false)
  }
  // Two paths from the arcade go right through the building to the court.
  walk(66.09,457.759,66.09,473.198,5.056)
  walk(107.393,510.25,119.896,510.25,5.156)
  walk(66.09,497.345,66.09,510.32,4.737)
  walk(37.424,510.25,82.239,510.25,4.678,.074)
  walk(66.09,511.871,66.09,541.978,3.614)
  walk(80.236,511.788,80.236,541.73,2.795)
  walk(37.714,499.076,81.792,499.076,2.566,.078)
  walk(79.214,540.98,79.214,550.591,3.529,.064)
  g.tile('granite',66.09,.081,510.25,6.424,6.348)
  for(let i=0;i<3;i++){
   let d=6.14-i*.386
   line([[66.09-d/2,510.25-d/2],[66.09+d/2,510.25-d/2],[66.09+d/2,510.25+d/2],[66.09-d/2,510.25+d/2],[66.09-d/2,510.25-d/2]],.068,.012,i%2?0xb3b0a2:0x696a68,.088)
  }
  // Natural split around the new wing. Break the edge stone at paths.
  paver(99.731,465.438,5.767,13.464,.067)
  paver(114.396,479.378,14.893,5.454,.071)
  paver(102.577,470.768,10.347,2.374,.075,'granite')
  paver(109.218,477.892,2.051,9.699,.077,'granite')
  paver(108.379,472.329,2.598,2.765,.079,'granite')
  line([[102.699,469.565],[102.71,459.204],[107.233,460.076],[109.849,461.085],[112.829,462.638],[115.37,464.573],[117.777,467.368],[119.338,470.037],[120.825,473.534],[121.108,476.556],[110.179,476.556]])
  line([[96.735,470.784],[96.729,459.158],[90.92,458.819],[79.228,458.492],[68.679,458.114]])
  line([[63.532,458.079],[48.231,457.792]])
  line([[110.19,482.25],[121.771,482.245],[120.497,493.776],[119.363,506.182],[119.019,507.695],[108.6,507.695]])
  line([[108.433,512.971],[118.907,512.971],[118.642,520.711],[118.646,537.917]])
  line([[118.685,542.88],[118.687,564.395],[119.815,573.608]])
  // Paint peels away at the open junction. Keep a dashed amber line on the
  // cross street but leave the area under the gate unmarked.
  for(let i=0;i<6;i++)g.tile(0xcca657,62.26+i*7.222,.059,453.737+i*.218,3.746,.102,-.032)
  g.tile(0xe1dbcb,123.286,.071,473.989,7.643,.284,.162)
  // Light stone edge on the corner is flush at the small forecourt.
  g.poly('road',[[127.57,479.531],[134.487,479.911],[145.094,489.373],[161.676,491.896],[163.449,505.824],[142.77,506.376],[138.091,508.633],[125.937,508.646],[125.551,506.094]],.063)
  const {cars,finish}=env.motorPool
  function parking(p,list,step=2.664){
   const w=list.length*step
   p.tile('road',0,.067,0,w+.12,5.759)
   for(let i=0;i<=list.length;i++)p.tile(chalk,i*step-w/2,.074,0,.078,5.479)
   p.tile(chalk,0,.075,-2.731,w,.082)
   for(let j=0;j<list.length;j++){
    const x=(j+.5)*step-w/2
    p.tile(chalk,x,.075,2.721,step-.127,.071)
    for(let s of [-1,1]){
     p.box(ink,x+s*.694,.135,-1.861,.559,.171,.128)
     p.box(0xe3b548,x+s*.694,.168,-1.847,.259,.138,.139)
    }
    if(list[j]==null)continue
    const a=(list[j]<0?PI:0)+(j%3-1)*.024
    const q=p.sub(x+.052*sin(13*j),.093*cos(4*j),a)
    kit.parts?.parked?.(q,'nanshan','car',0,0,PI*.5)
    q.geo(cars[abs(list[j])],finish,0,.077,0,1,1,1,PI*.5)
    for(let u of [-1,0,1])q.obs(0,u*1.299,.86,1.56).carAt=q.p(0,0)
    q.ao(0,0,3.73,6.263,.083)
    for(let i of [-1,1])for(let s of [-1,1])q.ao(i*.764,s*1.361,.808,.932,.093)
    kit.parts?.end?.()
   }
  }
  parking(g.sub(132.219,487.862,-half),[0,-2,1],2.66)
  parking(g.sub(152.645,501.625,PI),[0,1,null,-3,2,0],2.657)
  // Stoop trees, flanking lawn and the deeper shade behind the parked cars.
  for(let [i,[x,z,h,w]] of [
   [106.42,466.632,5.876,.688],[113.177,467.196,4.283,.611],[117.956,474.783,5.169,.689],
   [113.191,489.597,9.6,.894],[113.793,502.987,8.743,.831],[91.021,462.666,5.321,.639],
   [84.48,466.183,8.612,.89],[50.328,465.612,9.327,.831],[71.87,468.097,7.855,.896],
   [48.718,516.719,7.531,.927],[57.593,526.533,8.871,.906],[74.032,523.981,8.771,.862],
   [137.342,488.873,9.566,.983],[141.939,498.46,8.208,1.115],[158.437,497.823,9.91,1.066],
   [139.628,480.518,9.74,1.067],[153.433,486.362,10.131,.981]
  ].entries()){
   if(env.inBlock(x,z,h*.217))continue
   if(i>=12){
    g.tile('earth',x,.084,z,1.814,1.774)
    for(let j=0;j<4;j++)g.sub(x,z,j*half).box(0xb4b1a3,0,.119,.867,1.719,.155,.136)
   }
   camphor(x,z,h,w,i%2,i*.924,[0xeff9ec,0xe5f0c4,0xfbf4c4][i%3],i>=12?.077:.013)
  }
  g.box(0x506660,110.076,.53,462.667,1.446,.947,.672,-.58)
  g.box(0x566055,110.076,1.017,462.667,1.515,.084,.723,-.58)
  g.box(0xbcbfb5,110.076,.137,462.667,1.539,.195,.708,-.58)
  g.obs(110.076,462.667,.738,1.092)
  // A short light arm and metal cabinet visible to the left of the steps.
  const lamp=g.sub(118.65,470.9,.514)
  lamp.cyl(0x51585d,0,3.862,0,.063,.107,7.684)
  lamp.cyl(0x424a4c,0,.394,0,.13,.18,.619)
  lamp.beam(steel,[0,7.183,0],[1.231,7.669,0],.079,.078)
  lamp.box(ink,1.29,7.641,0,.677,.114,.336)
  lamp.box(glow,1.33,7.583,0,.552,.043,.27)
  lamp.obs(0,0,.17,7.73)
  const [lx,lz]=lamp.p(1.33,0)
  lamps.push(lx,7.579,lz)
 }
 function green(){
  const camphor=roundTrees(kit,env)
  let placed=0
  const {base:shell,accent:leaf,body,leaves:material}=layeredHedge(kit)
  const tone=[0x638b36,0x82983e,0x778c35,0x839639,0x5b7732]
  const russet=[0x8a3933,0x853534,0x733235,0x853936,0x8f4641]
  function bush(x,z,w,d,h,colors){
   const c=colors[Math.floor(rand()*colors.length)],a=rand()*.693-.352
   f.geo(shell,body,x,.17,z,w,h*1.07,d,a,c)
   detail(true)
   f.geo(leaf,material,x,.17,z,w,h*1.065,d,a,c)
   detail(false)
  }
  // I67 from the road and I68/I69 from the portico. The green sides
  // are cut flush with the kerb. Only the centre bed carries a pattern.
  const lo=-24.42,hi=9.664
  const rim=[[-4,lo],[4,lo],[4,hi],[-4,hi]]
  f.tile('grass',0,.078,(lo+hi)/2,7.917,hi-lo)
  f.curb(rim,.132,.135,'stone',.112,true)
  const main=map.buildings.find(b=>b.id==='NS-GATE')
  main?.collision?.push({poly:rim.map(([x,z])=>f.p(x,z)),ymin:0,ymax:.814})
  const cube=new T.BoxGeometry()
  const tint=c=>c[Math.floor(rand()*c.length)]
  const green=[0x618132,0x6e8b32,0x627e2d,0x739532,0x819a3b]
  const burgundy=[0x70343b,0x693035,0x643137,0x743a3c,0x743538]
  const edge=[0x91a63e,0x819834,0x94ae41]
  function top(x,z,w,h,c,base,leaves=true){
   const Y=base-h*.78,a=rand()*2.15-1.03
   f.geo(shell,body,x,Y,z,w,h,w,a,c)
   if(leaves){
    detail(true)
    f.geo(leaf,material,x,Y,z,w*.903,h,w*.903,a,c)
    detail(false)
   }
  }
  const dz=(hi-lo-.156)/54,dx=7.844/13
  for(let i=0;i<54;i++)for(let j=0;j<13;j++){
   const x=(j-6)*dx,z=lo+.078+(i+.5)*dz
   f.geo(cube,body,x,.336,z,dx+.002,.497+rand()*.015,dz+.002,0,tint(green))
   const jitter=()=>rand()*.228-.114
   top(x+(j===0||j===12?0:jitter()),z+(i===0||i===53?0:jitter()),.426+rand()*.079,.199+rand()*.055,tint(green),.646+rand()*.035)
  }
  // A low, broad S comes in from the left edge of the bed and exits
  // at the right, several metres short of the two road signs.
  const line=new T.CatmullRomCurve3([[-3.82,-17.61],[-1.89,-17.123],[-.687,-16.31],
   [-.137,-15.23],[.006,-12.21],[.246,-6.467],[.972,-3.226],[2.072,-1.605],[5.621,2.426]].map(([x,z])=>new T.Vector3(x,0,z)))
  const L=line.getLength(),N=ceil(L/.413)
  for(let i=0;i<=N;i++){
   const p=line.getPointAt(i/N),t=line.getTangentAt(i/N)
   for(let j=-3;j<=3;j++){
    const gap=j*.341,x=p.x+t.z*gap,z=p.z-t.x*gap
    if(abs(x)>3.807)continue
    const bevel=abs(j)===3
    top(x,z,bevel?.305:.373,.246,tint(bevel?edge:burgundy),(bevel?.722:.794)+rand()*.023)
   }
  }
  // Three separate clipped roundels by the columns. The middle one
  // sits slightly further from the band. Green remains between all four.
  for(const [u,v,r] of [[-2.586,-20.786,1.038],[-.097,-22.062,1.065],[2.423,-20.937,1.019]]){
   top(u,v,r*.951,.258,tint(burgundy),.748,false)
   top(u,v,.419,.194,tint(burgundy),.797)
   for(let j of [1,2]){
    const count=7*j
    for(let k=0;k<count;k++){
     const a=k*2*PI/count+j*.48,d=r*(j===1?.375:.713)
     top(u+d*sin(a),v+d*cos(a),.38,.222,tint(burgundy),.778-j*.017+rand()*.023)
    }
   }
  }
  bedMark(0)
  // The two bordering lawns have no second planting ribbon. Save
  // the exact random sequence of the street trees on either side.
  seed=3168227066
  for(let s of [-1,1]){
   bedMark(s)
   const inner=[[10.802,-27.1],[10.804,9.811],[11.388,12.024],[13.409,14.894],[17.481,19.253],[18.97,19.653]]
   const area=[...inner,[48.75,19.653],[47.56,-1.034],[44.741,-8.58],[40.806,-15.607],[36.976,-20.662],[30.031,-26.272],[24.924,-28.324],[16.3,-27.38]].map(([u,v])=>[u*s,v])
   f.poly('grass',area,.074)
   f.curb(inner.map(([u,v])=>[s*u,v]),.126,.158,'stone',.102)
   f.curb([[s*18.994,19.64],[s*50.443,19.64]],.149,.158,'stone',.102)
   for(let i=0;i<945;i++)rand()
   // Figures follow the curved lawn edges in IEC8. The exact species is
   // uncertain. A dense, evergreen branching habit is recognisable in both views.
   for(const [u,v,h,w,form,a,c] of [
     [15.155,-21.851,14.47,1.227,0,1.92,0xf6ffcd],
     [22.066,-17.221,14.91,1.234,1,.09,0xdef4bc],
     [30.781,-16.214,15.24,1.112,0,-1.846,0xefedba],
     [37.264,-8.581,12.382,.897,1,-2.92,0xe7ffdf],
     [38.109,4.539,11.792,.843,0,1.722,0xefffd2]
   ]){
    // The east lawn carries broad crowns, the other has an open edge
    // with just a few slender trees in front of the classroom windows.
    if(s>0&&u>28)continue
    const [x,z]=f.p(s*u,v)
    if(!env.inRoad(x,z,.944)&&!env.inBlock(x,z,1.56))placed=camphor(x,z,h,w,form,a*s+s*1.418,c)
   }
   for(let [u,v,h,i]of[[40.44,-3.4,11.73,0],[45.181,4.94,9.03,1],[44.241,15.49,10.93,1],[29.67,14.227,7.941,0],[34.74,15.81,8.1,1],[42.57,32.71,9.62,1],[47.94,32.311,8.21,0],[53.5,33.619,9.66,1],[59.981,32.7,7.56,1]]){
    const [x,z]=f.p(u*s,v)
    if(env.inRoad(x,z,1.06)||env.inBlock(x,z,.56))continue
    const openLawn=s>0&&v<19
    env.plant(i,x,z,h*(.973+rand()*.132),true,openLawn)
    if(!openLawn)f.ao(u*s,v,h*.97,h*.88,v>28?.056:.087)
   }
   for(let [u,v]of[[11.678,-6.72],[21.542,18.26],[39.101,18.19],[43.72,29.2]]){
    const [x,z]=f.p(s*u,v)
    f.cyl(0x50575b,u*s,3.362,v,.062,.103,6.534,8)
    f.cyl(0x343d43,u*s,.577,v,.119,.19,1.033,8)
    f.beam(steel,[u*s,6.382,v],[(u-1.49)*s,6.87,v],.092,.112)
    f.box(steel,(u-1.562)*s,6.861,v,.721,.118,.327)
    f.box(glow,(u-1.55)*s,6.787,v,.576,.077,.262)
    f.obs(u*s,v,.164,6.66)
    lamps.push(x,6.645,z)
    f.geo(litPlane,env.spill,s*(u-2.24),.089,v,13.699,1,11.474,0,null,'noshadow')
   }
   // Retain the existing planting sequence along the two outer walks.
   for(let j=0;j<56;j++)rand()
   for(let i=0;i<13;i++)bush(s*(36.56+i*.717),38.487,.769,.794,.611,i%4===1?russet:tone)
  }
  // Light spring crowns bracketing the darker, rounder groups.
  const fan=ginkgo(kit,env)
  for(let [u,v,h,w,i,a,tint]of [
   [-12.804,-16.05,12.753,.864,0,.201,0xdef3cb],
   [-18.802,-11.111,11.161,.811,1,-1.983,0xd6f5c3],
   [-31.89,1.756,10.541,.907,1,.873,0xe9f6e1],
   [12.746,-15.576,12.587,.851,1,1.138,0xeffed2],
   [27.621,-10.074,10.862,.687,0,-2.04,0xeaeab4],
   [33.526,1.373,10.77,.726,1,2.381,0xdff7e7]
  ])fan(...f.p(u,v),h,w,i,a,tint)
  console.info('Round crowns',placed)
  // Campus LED screen on the left planted island.
  const p=f.sub(-23.613,-1.304,.153)
  p.cyl(0x383a3c,0,1.294,0,.22,.256,2.421)
  p.box(0x292b2a,0,3.279,0,6.267,3.427,.331)
  for(let j of [-1,1])p.beam(0x373b3a,[0,.96,0],[2.127*j,1.62,0],.085,.161)
  p.art('校内大屏',0,3.264,.184,6.043,3.187,c=>{
   const fade=c.createLinearGradient(0,0,249,179);fade.addColorStop(0,'#120d14');fade.addColorStop(.56,'#362629');fade.addColorStop(1,'#6a262a')
   c.fillStyle=fade;c.fillRect(0,0,256,256)
   c.fillStyle='#531c21';c.beginPath();c.moveTo(0,231);c.bezierCurveTo(176,168,198,84,256,29);c.lineTo(256,256);c.lineTo(0,256);c.fill()
   type(c,'绍 兴 大 学',128,84,45,'#f2ce9b','KaiTi')
   type(c,'修 德 求 真',128,151,37,'#eee8da','KaiTi')
   c.fillStyle='#c89259';c.fillRect(49,115,158,1)
   for(let i=0;i<256;i+=3){c.fillStyle='#11151c4c';c.fillRect(0,i,256,.9)}
  })
  p.obs(0,0,.272,3.1)
  p.ao(0,0,3.73,2.474,.089)
  const rock=new T.DodecahedronGeometry(1,1)
  for(let i=0;i<11;i++)f.geo(rock,i%2?0x5b5145:0x61574a,22.58+rand()*3.986,.427,-5.174+rand()*2.039,.7+rand(),.394+rand()*.726,.624+rand()*.499,rand()*PI)
  f.stop(22.86,-4.27,26,-4.27,.932,1.33)
 }
 lanes();retractable()
 const booth=f.p(16.21,37.917)
 f.ao(16.21,37.77,2.683,3.224,.295)
 f.art('南山执勤岗',16.545,2.28,38.693,.406,.214,c=>{
  plate(c,'#214971','#9ba9c7',7)
  type(c,'校园安全',128,77,58)
  type(c,'南山校区执勤岗',128,170,37,'#d5e4f5')
 })
 lamps.push(booth[0],2.512,booth[1])
 for(let s of [-1,1]){pillar(s,s>0?'进口':'出口');checks(s)}
 green()
 if(map.buildings.some(b=>b.id==='NS-A6'))teachingSquare()
 // Warm pools projected from the crossed suspension bars at night.
 for(let j=-3;j<=3;j++){
  let a=j*2*Math.asin(30.96/54.5)/7,u=54.5*sin(a),v=12.2-53.75*cos(a)
  f.geo(litPlane,env.spill,u,.082,v,14.13,1,14.339,-a,null,'noshadow')
  const [x,z]=f.p(u,v)
  lamps.push(x,abs(j)<3?17.56:13.52,z)
 }
 detail(false)
}
