// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 68057e8519313d5e
// The front gardens, lanes and service entrances between the street model
// and the campus. No new central carriageway is inferred from a land plan.
import * as T from './three.module.js'
import {glazing,indoorFinish,tube} from './rooms.js'
import {Frame,plate,type,speed} from './outdoor.js'
const {PI,cos,sin,abs,min,max,hypot,atan2,floor,ceil}=Math
const pebble=0xb7b3a8,weathered=0x76796f,white=0xe3dfd4,metal=0x515859,bronze=0x463d32,slate=0x354040
const red=0xb33729,yellow=0xddae42,H=PI/2
import {layeredHedge} from './garden.js'
import {roundTrees} from './camphor.js'
import {conifers} from './cedar.js'
import {yuanpei} from './yuanpei.js'
import {eastGarden} from './eastgarden.js'
import {centreGarden} from './exchange.js'
import {openField} from './openfield.js'
export function streetside(kit,map,env,props){
 const {cars,finish,bikes,material}=props
 const helmets=kit.cycleHelmets=[]
 const {base:hedge,accent,body:green,leaves}=layeredHedge(kit)
 const {detail}=kit,root=new Frame(kit,0,0,0,env)
 let seed=11221
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const np=new Frame(kit,158.5,422.5,.75*PI,env)
 function open(x,z,r){
  return !env.inBlock(x,z,r)&&!env.inRoad(x,z,r)&&env.clear(x,z,r)&&!map.places.some(p=>hypot(x-p.x,z-p.z)<r+1.3)&&!(kit.heightAt?.(x,z)>.061)
 }
 function vehicle(p,v=1){
  if(![-1.41,0,1.41].every(u=>open(...p.p(u,0),1.07)))return false
  kit.parts?.begin?.('car',p.x,p.z,p.a+(v>0?0:PI),'yards')
  kit.site?.('停放汽车',p.p(0,0),.85,1.1)
  p.geo(cars[floor(rnd()*cars.length)],finish,0,.049,0,1,1,1,v>0?0:PI)
  for(let j of [-1.311,0,1.311])p.obs(j,0,.908,1.629).carAt=p.p(0,0)
  p.ao(0,0,6.1,3.32,.073)
  for(let j of [-1.42,1.42])for(let s of [-1,1])p.ao(j,.821*s,1.059,.681,.073)
  kit.parts?.end?.()
  return true
 }
 // The shell, visor and trim remain in their original colour batches.
 // Remember the precise attachment and instance positions for a strike
 // to the helmet or to the saddle / basket underneath it.
 function onRack(q,x,y){
  kit.parts?.cargo?.()
  const pieces=[]
  helmets.push({bay:[q.x,q.z],anchor:[...q.p(x,0),y],pieces})
  return (g,m,u,h,v,...dims)=>{
   pieces.push([...q.p(u,v),y+h])
   if(g)q.geo(g,m,u,y+h,v,...dims)
   else q.box(m,u,y+h,v,...dims)
  }
 }
 function moped(p,u,v,a=0,pad){
  const slot=p.sub(u,v,a)
  if(!open(slot.x,slot.z,.757))return
  // The scatter pass uses the original slots for spacing. Do not let
  // a shifted bay add or remove other vehicles, plants or random draws.
  const q=pad?p.sub(...pad):slot
  if(pad)for(const i of [-.478,.421])env.reserve(...slot.p(i,0),.237)
  const shell=pad?new Frame(kit,q.x,q.z,q.a):q
  kit.parts?.begin?.('cycle',q.x,q.z,q.a,'yards')
  kit.site?.('停放两轮车',q.p(0,0),.51,.45)
  q.geo(bikes[floor(rnd()*bikes.length)],material,0,.061,0,1,1,1)
  shell.cycleStop(-.478,.237,1.477);shell.cycleStop(.421,.237,1.477)
  q.ao(0,0,2.79,1.468,.074)
  kit.parts?.end?.()
 }
 function shrub(p,u,v,r=.611,h=.517,s=0){
  const c=[0x475e31,0x536d33,0x5d7639,0x6e8139][floor(rnd()*4)],H=h+.123*rnd()
  p.geo(hedge,green,u,.218,v,r,H,r,s,c)
  detail(true);p.geo(accent,leaves,u,.218,v,r,H,r,s,c);detail(false)
 }
 function tree(p,u,v,r,t=1){
  const [x,z]=p.p(u,v)
  if(!open(x,z,1.155))return
  env.plant(t,x,z,r,true);p.ao(u,v,r*.93,r*.81,.082)
 }
 function hedgeFence(p,x,n,s,step=3.55,h=1.866){
  const t=x+n*step/2
  for(let i=0;i<=n;i++){
   const u=x+i*step
   p.box('stone',u,h/2,s,.421,h,.442)
   p.box(slate,u,h+.036,s,.482,.119,.506)
  }
  p.box(0xacaea9,t,.247,s,n*step,.416,.223)
  p.box(metal,t,h-.332,s,n*step,.072,.08)
  p.box(metal,t,.498,s,n*step,.073,.081)
  detail(true)
  for(let i=0;i<n*17;i++)p.box(metal,x+i*step/17,h*.544,s,.037,h-.696,.046)
  detail(false)
  map.walls.push({id:'sidewall-'+map.walls.length,points:[p.p(x,s),p.p(x+n*step,s)],width:.365,low:true,ymax:h})
 }
 // Annexe gatehouses. The main Nanshan entrance has its own detailed
 // model. Cabinetry is inferred for the two smaller staff entrances.
 const insideGuard=indoorFinish(kit,'门房内层',`
   float fixture=.83+.17*smoothstep(.22,2.72,sxP.y);
   float orientation=.817+.117*sxN.y;
   outgoingLight+=vec3(1.,.878,.697)*diffuseColor.rgb*fixture*orientation*(.117+sxNight*.817);
 `)
 const sideGlass=glazing(kit),barLight=tube(kit)
 function gatehouse(p,side,west){
  const a=p.sub(side,-1.813),frame=0x5c6260,paper=0xe2dfce,al=0xd6d7cf
  const warm=west?0x9f7d58:0x8b7259,navy=0x263f52,lining=0x8d908a
  const foot=.186,sill=1.089,head=2.798
  // Stone plinth and a door facing the inner walk, clear of the main lane.
  a.box(0x575b58,0,.098,0,2.713,.213,3.507)
  a.box(0xd0cebb,0,foot+.027,0,2.444,.056,3.197)
  a.box('stone',0,.596,1.594,2.626,.91,.23)
  for(const sign of [-1,1]){
   a.box('stone',sign*1.218,.592,0,.214,.927,3.391)
   a.box('stone',sign*.912,.592,-1.601,.811,.927,.213)
   a.box(frame,sign*1.226,1.072,0,.257,.114,3.421)
   a.box(frame,sign*.899,1.073,-1.599,.813,.116,.251)
   for(let k of [-1,1]){
    a.box(frame,sign*1.221,1.953,k*1.626,.158,1.848,.188)
    a.box(al,sign*1.274,1.951,k*1.676,.097,1.861,.088)
   }
  }
  a.box(frame,0,1.064,1.586,2.591,.122,.249)
  const door=a.sub(0,-1.632,PI)
  // The leaf and handle now follow the live door model in the floor plan.
  // Keep this booth's original aluminium returns and enamel lintel.
  for(let k of [-1,1]){
   door.box(slate,k*.598,1.47,0,.082,2.563,.096)
   door.box(al,k*.586,1.477,.054,.045,2.51,.045)
  }
  door.box(frame,0,2.785,.056,1.234,.169,.116)
  door.box(navy,0,2.804,.308,.734,.157,.094)
  door.mark('值 班 室',0,2.804,.364,.521,.112,'#f5f3e9')
  door.box(0xa4a49b,0,.093,.372,1.221,.087,.638)
  kit.grounds.push({poly:[[-1.22,-1.66],[1.22,-1.66],[1.22,1.6],[-1.22,1.6]].map(q=>a.p(...q)),height:.241})
  kit.grounds.push({poly:[[-.61,.02],[.61,.02],[.61,.69],[-.61,.69]].map(q=>door.p(...q)),height:.1365})
  kit.site?.('门卫室座椅',a.p(.029,-.027),.748,.091)
  kit.site?.('门卫室柜',a.p(west?.892:-.892,-.948),.921,.155)
  kit.site?.('门卫室岗亭',a.p(0,1.594),.572,.182)
  for(const [e,length,n,slot]of [[a.sub(0,1.607),2.385,3,1],
     [a.sub(-1.239,0,-H),3.24,4,west?2:-1],[a.sub(1.239,0,H),3.24,4,west?-1:2],
     [a.sub(-.874,-1.61,PI),.708,1,-1],[a.sub(.874,-1.61,PI),.708,1,-1]]){
   const span=length/n
   e.box(al,0,1.138,.061,length+.04,.049,.121)
   e.box(frame,0,2.439,0,length+.023,.086,.082)
   e.box(sideGlass,0,2.635,0,length-.028,.299,.019)
   for(let i=0;i<n;i++){
    const x=span*(i+.5)-length/2
    e.box(al,x-span/2,1.968,.039,.049,1.712,.072)
    const open=slot===i
    const width=open?span*.349:span-.044,U=open?x-span*.307:x
    e.box(sideGlass,U,1.771,open?.009:.035,width,1.24,.018)
    if(open){
     e.box(frame,U+width*.5,1.771,.038,.041,1.271,.068)
     e.box(al,U+width*.5-.034,1.524,.081,.032,.202,.044)
    }
    e.box(0xb4b7b0,x,1.171,.084,span,.027,.041)
    detail(true)
    e.box(0x465350,x-span/2+.033,1.789,.078,.018,1.261,.025)
    e.box(0x535c60,x-span/2+.014,1.192,.087,.109,.04,.037)
    detail(false)
   }
   e.box(al,length/2,1.968,.039,.049,1.712,.072)
   e.box(0x7b827f,0,1.044,.116,length+.061,.042,.152)
   if(slot>=0){
    const pos=span*(slot+.5-n/2)
    e.box(0xb8bbb7,pos,1.096,.229,1.086,.055,.321)
    for(let s of [-1,1])e.beam(frame,[pos+s*.425,.823,.111],[pos+s*.425,1.07,.362],.043)
   }
  }
  a.box(0xd9d8ca,0,2.861,0,2.927,.151,3.788)
  a.box(0x444e4f,0,3.019,0,3.231,.197,4.246)
  a.box(0xa6a9a5,0,3.135,0,3.236,.056,4.25)
  for(let i=0;i<3;i++)a.box(lining,0,3.196+i*.117,0,2.987-.537*i,.134,3.976-.61*i)
  for(let i of [-1,1]){
   a.box(frame,0,2.791,.679*i,1.343,.074,.246)
   a.box(barLight,0,2.738,.679*i,1.233,.037,.176)
   a.box(barLight,.835*i,2.842,1.813,.238,.038,.158)
   a.box(0xb1b3a8,0,3.023,2.128*i,2.971,.026,.016)
  }
  a.box(navy,0,.727,1.738,1.631,.365,.052)
  a.box(0xb0bfc7,0,.727,1.762,1.599,.337,.021)
  a.box(navy,0,.727,1.781,1.571,.306,.019)
  a.mark('门 卫 值 班 室',0,.723,1.798,1.282,.199,'#faf7de')
  kit.paint?.(insideGuard)
  // L counter, desk phone, logbook, monitor and a tucked-in task chair.
  const hand=west?-1:1
  a.box(warm,0,1.083,1.108,2.34,.083,.784)
  a.box(warm,hand*.884,1.083,.104,.532,.082,1.244)
  a.box(0x645c4c,hand*.856,.649,1.038,.398,.817,.56)
  for(let j=0;j<3;j++){
   a.box(0xa7aaa3,hand*.856,.393+j*.231,.754,.41,.215,.048)
   a.box(slate,hand*.856,.468+j*.231,.72,.129,.018,.047)
  }
  a.box(0x1c292e,.514*hand,1.152,1.288,.414,.049,.222)
  a.box(0x252f33,.514*hand,1.301,1.316,.068,.315,.096)
  const computer=a.sub(.514*hand,1.307,.278*hand)
  computer.box(0x20272a,0,1.529,0,.677,.405,.061)
  computer.box(0x3a5262,0,1.524,-.039,.635,.351,.018)
  computer.box(0x3a4143,0,1.511,.046,.169,.105,.04)
  computer.box(0x2c3639,0,1.157,-.354,.464,.034,.136)
  computer.box(0x414949,-.309,1.16,-.373,.068,.046,.096)
  detail(true)
  for(let r=0;r<3;r++)for(let c=-4;c<=4;c++)computer.box(0x616562,c*.044,1.177,-.381+r*.034,.036,.01,.026)
  for(let r=0;r<4;r++)computer.box(r%2?0x6897ab:0x69847c,-.058,1.611-r*.056,-.053,.438-r*.051,.022,.006)
  detail(false)
  const note=a.sub(-.226*hand,1.067,-.116*hand)
  note.box(navy,0,1.145,0,.39,.035,.298)
  note.box(paper,0,1.169,0,.375,.025,.28)
  note.box(0x58687e,0,1.19,0,.008,.012,.273)
  note.box(0x345883,.089,1.196,.019,.012,.014,.149,.206)
  a.cyl(0xa3aeae,-.875*hand,1.29,1.362,.056,.06,.339,12)
  a.cyl(slate,-.875*hand,1.474,1.362,.057,.058,.045,12)
  const phone=a.sub(-.731*hand,.993,.132*hand)
  phone.box(0x2c393d,0,1.188,0,.247,.121,.208)
  phone.box(slate,-.092,1.273,0,.069,.055,.259)
  for(let j=0;j<3;j++)phone.box(0xabb1ad,.036,1.251,-.072+j*.044,.116,.014,.026)
  const seat=a.sub(.029,-.027,west?.274:-.179)
  seat.cyl(0x363e42,0,.516,0,.048,.064,.573,11)
  seat.box(0x354959,0,.748,0,.527,.127,.531)
  seat.box(0x36495b,0,1.126,-.261,.539,.691,.098)
  seat.box(0x25343b,0,1.136,-.328,.114,.676,.042)
  for(let j=0;j<5;j++){
   const r=seat.sub(0,0,j*PI*.4)
   r.box(0x313b41,0,.344,.129,.053,.051,.334)
   r.cyl(slate,0,.281,.312,.05,.05,.075,8)
  }
  for(let j of [-1,1]){
   seat.box(0x374249,.291*j,.926,0,.051,.251,.058)
   seat.box(0x343a3b,.291*j,1.059,0,.057,.044,.317)
  }
  const tray=a.sub(-hand*.892,-.948)
  tray.box(0x8a928b,0,.921,0,.503,1.355,.721)
  for(let j=0;j<2;j++){
   tray.box(0xbcc3bd,0,.621+j*.659,.371,.481,.628,.037)
   tray.box(metal,.17,.604+j*.659,.398,.046,.114,.028)
  }
  detail(true)
  for(let j=0;j<6;j++){
   tray.box([0x275076,0x455563,0x8b5645,0x426e82][(j+Number(west))%4],.153-j*.06,1.759,.045,.056,.311,.23)
   tray.box(paper,.153-j*.06,1.782,.162,.031,.11,.017)
  }
  detail(false)
  kit.paint?.()
  a.stop(-1.235,1.614,1.235,1.614,.116,3.182)
  for(let s of [-1,1]){
   a.stop(1.235*s,-1.614,1.235*s,1.614,.126,3.182)
   a.stop(.612*s,-1.614,1.235*s,-1.614,.108,3.182)
  }
 }
 function smallGate(p,width,name,west=false){
  const w=width*.5
  const k=west?1:-1,side=(w+2.154)*k
  p.tile('pave',0,.018,0,width+12.68,12.91)
  for(let s of [-1,1]){
   const u=(w+.379)*s
   p.box(0xa9a498,u,1.242,0,.809,2.484,1.014)
   p.box(0xb8b4aa,u,2.602,0,.918,.196,1.152)
   p.box(0x414440,u,2.739,0,1.012,.089,1.216)
   p.box(0x434546,u,1.777,.541,.548,.947,.152)
   for(let j=-2;j<=2;j++)p.box(env.glowMat,u,1.79+j*.151,.625,.313,.055,.043)
   p.obs(u,0,.494,2.82)
  }
  // Small service pavilion and sheltered pedestrian wicket. The through lane
  // is left unobstructed, including the route to Jingyue Road.
  gatehouse(p,side,west)
  const x=-k*(w+3.446)
  p.box('granite',x,.716,0,5.421,1.376,.561)
  p.box('stone',x,1.478,0,5.544,.154,.703)
  p.mark(name,x,1.074,.298,4.772,.626,'#251e15')
  p.mark('SHAOXING UNIVERSITY',x,.645,.298,3.863,.194,'#44382a')
  p.stop(x-2.622,0,x+2.622,0,.228,1.561)
  for(let j=0;j<7;j++)shrub(p,x-2.434+j*.824,.788,.511,.267)
  p.box(0x495353,w-.16,.727,-.22,.438,1.418,.379)
  for(let i=0;i<5;i++){
   const u=w-.199-(i+.5)*.292
   p.beam(0xbdbcb1,[u-.146,.169,-.22],[u+.146,1.28,-.22],.082,.119)
   p.beam(0x797a74,[u+.146,.169,-.233],[u-.146,1.28,-.233],.082,.119)
   p.box(metal,u,1.307,-.219,.292,.071,.073)
  }
  p.stop(w-.073,-.225,w-1.624,-.225,.149,1.406)
  for(let j=-4;j<=4;j++)p.box(j%2?yellow:slate,j*.572,.071,2.396,.555,.091,.296)
  p.ao(side,-1.826,5.774,6.741,.057)
  let [x0,z0]=p.p(side,0);kit.lamps.push(x0,2.934,z0)
 }
 // The west exit was opened to the road extension in late 2025.
 const west=new Frame(kit,-430.81,336,-H,env)
 smallGate(west,10.06,'绍兴大学  南山校区',true)
 hedgeFence(west,-74.77,18,0)
 hedgeFence(west,9.66,8,0)
 for(let k of [-1,1]){
  west.tile('pave',12.4*k,.013,21.94,15,43.62)
  for(let i=0;i<5;i++){
   let z=8.8+5.808*i
   west.tile(0xc1bcaf,13.101*k,.044,z,1.432,1.386)
   tree(west,13.131*k,z,6.321+rnd()*1.316)
   west.box(0x858677,13.123*k,.146,z,1.44,.145,1.522)
  }
 }
 const east=new Frame(kit,315.48,532.267,H-.064,env)
 smallGate(east,6.778,'绍兴大学')
 // Broad paved strip at the foot of the east teaching buildings.
 const zone=[[190,173],[247,205],[363,237],[533,324],[644,388],[656,433],[628,541],[546,615],[478,617],
             [419,571],[246,405],[186,335],[156,292],[124,256],[122,223],[140,192]]
 root.poly('pave',zone,.009)
 root.poly('pave',[[305,176],[411,207],[465,240],[549,268],[631,322],[642,388],[564,354],[383,266],[304,218]],.011)
 // Pave the gaps between building aprons and the walk, avoiding the water edge.
 for(let b of map.context){
  if(b.type!=='city'||b.externalYard)continue
  const q=new Frame(kit,b.x,b.z,-b.angle*PI/180,env)
  let {width:w,depth:d}=b
  if(b.setback<54){
   q.tile('pave',0,.012,0,w+3.714,d+4.49)
   let [x,z]=q.uv(...b.facing)
   const along=abs(z/d)>abs(x/w),l=along?w:d
   const t=along?q.sub(0,Math.sign(z)*d*.5,z>0?0:PI):q.sub(Math.sign(x)*w*.5,0,x>0?H:-H)
   const r=map.roads.find(r=>r.id===b.frontStreet)
   if(!r)continue
   const N=max(0,b.setback-r.width/2-3.37)
   if(N>2.9&&N<17.8)t.tile('pave',0,.015,N*.452,l*.487,N+.123)
   for(let i=-l/2+2.6;i<l/2-1;i+=7.71){
    const [u,v]=t.p(i,3.8)
    if(u>165&&u<249&&v>320&&v<383)continue
    if(N>7&&rnd()>.53)tree(t,i,4.4,5.144+rnd()*2.188,rnd()>.51?1:0)
    else if(rnd()>.58){
     // Leave the through path and green strips clear. The terrace
     // gardens end at +/-17.30 m and the apron continues to 21.115 m.
     let bay
     if(b.fabric==='terrace'&&abs(i)>1.5){
      // YC-01 has two occupied slots on the same side and a paved
      // forecourt. Keep its inner bay against the outside of the hedge.
      bay=b.id==='YC-01'&&i>0&&i<10?[i,3.47,0]:[Math.sign(i)*19.21,1.36,0]
     }
     moped(t,i,1.331,-.914,bay)
    }
   }
  }
 }
 // Round hardscape at the opposite entrance and the row of small parking bays
 // on the northeast side of Chengnan Avenue. The number of occupied spaces varies.
 np.poly('pave',[[-81,77.296],[-38,76.126],[-23,75.74],[37,76.25],[91,79.08],[99,105.12],[35,122.6],[0,154],[-68,133]],.019)
 np.tile('pave',-21.969,.049,80.436,43.12,4.293)
 np.tile('pave',26.155,.048,80.186,32.647,4.131)
 np.poly('grass',[[-68,84.82],[-32,84.82],[-22,86.63],[-12.86,92.473],[-9.95,96.93],[-11.46,103.94],[-25.494,109.17],[-50.91,102.52],[-61.43,97.87]],.07)
 np.curb([[-68,84.82],[-32,84.82],[-22,86.63],[-12.86,92.473],[-9.95,96.93],[-11.46,103.94],[-25.494,109.17],[-50.91,102.52],[-61.43,97.87]],.157,.181,'granite',.135,true)
 for(let i=0;i<10;i++){
  tree(np,-18.8-i*4.864,92.369+sin(i*.849)*3.842,6.62+rnd()*4.296,i%3?1:0)
  for(let j=0;j<3;j++)shrub(np,-19-i*4.37-j,89.771+sin(i)*1.833,.916,.664)
 }
 np.disc('stone',32.466,.053,96.358,9.563,9.818)
 for(let i=0;i<=4;i++)np.cyl(i===4?'grass':'granite',32.466,.064+.081*i,96.358,8-i*.88,8-i*.88,.111,36)
 for(let i=0;i<8;i++)shrub(np,32.466+cos(i*PI*.25)*3.26,96.358+sin(i*PI*.25)*3.16,.991,.681)
 tree(np,32.469,96.36,8.252,1)
 np.tile('road',75.831,.047,88.927,73.643,10.49)
 for(let i=0;i<23;i++){
  let u=44.633+i*2.816
  np.tile(0xe8e4d5,u,.058,87.453,.094,5.561)
  np.tile(white,u+1.397,.056,90.211,2.795,.087)
  if(i%5!==1&&i<22)vehicle(np.sub(u+1.394,87.389,H),i%2===1?-1:1)
 }
 for(let i=0;i<7;i++)moped(np,19.212+i*.965,85.3,-H+.217)
 for(let i=0;i<9;i++)moped(np,-30.34-i*.935,82.543,H+.129)
 // The narrow lanes and staggered low terraces beyond the Chengnan crossing.
 // The alleys connect the row ends and stop before each building threshold.
 function alley(x,z,u,v,w,rank){
  const n=hypot(u-x,v-z),p=new Frame(kit,x,z,atan2(z-v,u-x),env)
  p.tile('road',n*.5,.034,0,n,w)
  p.tile('granite',n*.5,.035,w*.5,n,.193)
  p.tile(0x61605a,n*.5,.039,-w*.5,n,.094)
  for(let s=5.673;s<n-1.166;s+=11.302){
   p.disc(0x515352,s,.045,w*.311,.328)
   p.disc(0x757873,s,.047,w*.311,.259)
   if(rank===0)continue
   const k=(floor(s/10)+rank)%2?1:-1,q=p.sub(s,k*(w/2+1.691))
   if(!vehicle(q,k)){
    for(let j=-1;j<=1;j++)moped(p,s+j*.894,k*(w/2+1.053),1.32*k)
   }
  }
 }
 alley(230.95,304.76,299.66,316.17,3.356,0)
 alley(225.72,325.71,299.43,339.164,4.551,1)
 alley(299.43,339.164,345.47,346.65,3.47,0)
 alley(230.5,351.17,335.34,368.334,4.142,2)
 alley(282.11,374.75,285.92,336.721,3.433,0)
 alley(285.92,336.721,298.836,315.711,3.414,0)
 alley(232.136,344.95,241.432,287.627,3.392,0)
 for(const [x,z,a] of [[249.77,356.92,.189],[278.22,361.63,.194],[281.62,382,.46],[236.43,303.89,.16],[300.41,371.96,.18]]){
  const p=new Frame(kit,x,z,-a,env)
  for(let i=-4;i<5;i++)if(open(...p.p(i*.746,0),.721))shrub(p,i*.746,0,.587,.522)
  for(let j of [-1,1])tree(p,j*2.08,0,5.889+rnd()*2.193)
 }
 // Small covered cycle shelter. Keep the parked bikes behind the kerb.
 {
  const p=new Frame(kit,268.38,377.743,-.184,env)
  p.tile('granite',0,.051,0,15.496,4.28)
  for(let i=-2;i<=2;i++){
   p.cyl(metal,i*3.752,1.321,-1.2,.058,.072,2.571)
   p.obs(i*3.752,-1.2,.104,2.628)
   p.beam(metal,[i*3.752,1.857,-1.211],[i*3.752,2.521,1.073],.093,.119)
  }
  p.beam(0x7b8984,[0,2.65,-1.886],[0,2.411,1.811],15.684,.118)
  p.box(0x414949,0,2.403,1.83,15.718,.179,.109)
  // The grass edging clips the west corner of the slab. Tighten
  // the pitch on that half, and follow the kerb with the first bay.
  for(let i=-7;i<=7;i++){
   const pad=i<0?[i*.848,i===-7?-.598:.052,-1.46]:null
   moped(p,.975*i,.052,-1.41,pad)
  }
 }
 // Extend the paving across gaps around stops and zebra ramps. The curb itself
 // remains broken at driveways, service gates and road mouths.
 for(let b of env.streets.stops){
  const p=new Frame(kit,b.x,b.z,b.a,env)
  p.tile('pave',0,.028,-1.394,b.length+5.792,5.917)
 }
 for(const a of env.streets.axes.values()){
  if(a.walk<=0||a.r.type==='bridge')continue
  for(let e of a.events){
   if(e.k==='slip'||e.p===a.len&&a.id!=='CHENGNAN')continue
   for(let k of [-1,1]){
    let W=a.w+a.bike
    for(let j of [-1,1]){
     let t=e.p+j*e.w
     if(t<=1||t>=a.len-.1)continue
     const p=a.at(t,k*(W+a.walk*.63))
     // The two returns at the Hexi gate sit inside the open apron. Avoid
     // laying another coplanar strip over the asphalt at the crossing.
     if(a.id==='CHENGNAN'&&k<0&&Math.hypot(p.x+81.8,p.z-50.79)<18.5)continue
     p.tile('pave',0,.024,0,9.921,a.walk*1.38)
    }
   }
  }
 }
 // Long rain awning and bicycle parking inside the boundary at Wenyuan Road.
 // Separate steel bays follow the curve just behind the wall.
 for(let t of [358,375.9,393.8,411.7]){
  const p=env.streets.axes.get('WY1').at(t,-20.324)
  p.tile('pave',0,.029,0,17.866,5.018)
  p.beam(0x51758b,[0,2.829,-2.14],[0,3.192,0],17.883,.135)
  p.beam(0x456780,[0,2.829,2.14],[0,3.192,0],17.883,.135)
  p.box(metal,0,3.237,0,17.897,.097,.18)
  for(let k of [-1,1]){
   p.box(0x45647a,0,2.813,k*2.097,17.846,.185,.092)
   p.box(white,0,2.717,k*2.093,17.85,.059,.099)
  }
  for(let j=-2;j<=2;j++){
   const u=j*4.356
   p.box(metal,u,1.509,-1.566,.117,3.018,.121)
   p.obs(u,-1.566,.105,3.17)
   p.beam(metal,[u,2.166,-1.564],[u,2.845,1.493],.096,.116)
   p.box(white,u,2.849,0,.121,.094,4.138)
   p.box(env.glowMat,u+.612,2.836,.207,.871,.063,.102)
  }
  for(let i=-8;i<=8;i++)if(i!==4)moped(p,i*.981,-.267,H+.14*sin(i))
 }
 // The triangular reserve between Changxi Road and Chengnan Avenue still
 // has open soil, patchy cover and long narrow strips in the aerial view.
 // Do not infer buildings from a proposal or a superseded footprint.
 const makeSurface=(key,color,scale,name,code)=>{
  const orig=kit.mat(key)
  if(!kit.shade||!orig?.clone)return color
  const m=orig.clone()
  m.name=name
  m.color.setHex(color)
  m.normalScale.setScalar(.347)
  kit.shade(m,scale,name)
  const build=m.onBeforeCompile
  m.onBeforeCompile=(s,r)=>{
   build.call(m,s,r)
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+code+'\n')
  }
  return m
 }
 // East entry at Huancheng West Road. Local +v faces the street. Match
 // the white stone, annual border, two lane markings and the folding gate
 // in the university's EAST0 plate. Keep both walk-through gaps open.
 function eastCourt(){
  const p=new Frame(kit,509,-663,H,env),steel=0x888e8d,orange=0xe24a24,ink=0x23282b
  const glass=env.glowMat
  // The carriageway forks before the low circular stone apron. The two
  // routes have their own centrelines in spatial/perimeter.py. Keep a
  // single asphalt surface across the seam between them.
  function ground(m,loop,h){
   p.poly(m,loop,h)
   kit.grounds?.push({poly:loop.map(([u,t])=>p.p(u,t)),height:h})
  }
  const half=[[13.2,12.33],[13.2,-15.09],[5.24,-26.66],[5.29,-36.17],[5.913,-39.188],
    [11.998,-48.82],[12.64,-52.56],[12.64,-64.75],[10.782,-68.73],[4.63,-74.22],[4.5,-79.84]]
  const mirror=ps=>ps.concat(ps.slice().reverse().map(([x,z])=>[-x,z]))
  ground('road',mirror(half),.064)
  ground('pave',[[-14.88,11.265],[14.88,11.265],[14.88,13.695],[-14.88,13.695]],.069)
  const island=mirror([[1.182,-49.073],[2.822,-49.26],[4.419,-49.61],[5.284,-50.004],
    [5.937,-50.55],[6.419,-51.417],[6.51,-52.49],[6.51,-63.019],[6.227,-63.716],
    [5.282,-64.819],[3.16,-66.016],[1.8,-66.58],[.749,-66.809]])
  const blocks=makeSurface('stone',0xcec1af,2.311,'河东门内广场',`
    vec2 a=fwidth(sxP.xz);
    vec2 p=(sxP.xz-vec2(456.,-663.))/vec2(.442,.862);
    p.y+=mod(floor(p.x),2.)*.5*sign(p.y);
    vec2 v=abs(fract(p+.5)-.5)*vec2(.442,.862);
    vec2 g=1.-smoothstep(vec2(.001),vec2(.004)+a*.7,v);
    float m=max(g.x,g.y);
    float split=1.-smoothstep(.006,.012+a.y*.61,abs(sxP.z+663.));
    vec3 seed=fract(floor(p).xyx*vec3(.1031,.1030,.0973));
    seed+=dot(seed,seed.yzx+33.33);
    float f=fract((seed.x+seed.y)*seed.z);
    vec3 base=mix(diffuse,diffuseColor.rgb*1.982,.422);
    diffuseColor.rgb=base*(1.-(.113*f+.284*m)/(1.+8.*length(a)))*(1.-.52*split);
  `)
  ground(blocks,island,.102)
  p.curb(island,.138,.126,'wyStone',.095,true)
  p.curb(island.map(([x,z])=>[x*1.055,(z+58)*1.043-58]),.136,.008,yellow,.072,true)
  const turf=mirror([[5.656,-54.593],[6.248,-54.857],[6.248,-62.937],
    [5.97,-63.569],[5.107,-64.589],[3.094,-65.76],[1.753,-66.315],[.745,-66.56]])
  ground('grass',turf,.181)
  p.curb(turf,.138,.171,'stone',.165,true)
  p.stop(-1.55,-53,1.52,-53,.684,.73)
  p.obs(0,-53,.511,3.78)
  p.stop(-2.616,-53.86,-.66,-53.86,.315,1.02)
  p.stop(.376,-51.961,4.003,-51.961,.285,.389)
  p.stop(2.266,-52.06,3.19,-52.06,.28,.63)
  p.stop(-3.95,-53.237,-3.95,-51.69,.272,.529)
  p.ao(0,-53,7.76,4.529,.113)
  p.ao(2.21,-51.961,6.11,1.446,.119)
  p.ao(-3.95,-52.465,1.36,3.61,.119)
  // The planters remain solid even when the visual nursery is disabled.
  for(const [u,v,h,yaw] of [[-4.929,-53.436,.577,.869],[4.772,-53.381,.476,1.797]]){
   kit.flowers?.cycad?.(p,u,v,h,yaw)
   p.obs(u,v,.193,.854+h,0,'sago')
  }
  for(const k of [-1,1]){
   const edge=(a,b,v=0)=>half.slice(a,b).map(([x,z])=>[(x+v)*k,z])
   const pavement=edge(1,11)
   ground('pave',pavement.concat(edge(1,11,1.709).reverse()),.044)
   p.curb(edge(1,11,.048),.139,.102,'granite',.066)
   p.curb(edge(0,3,-.261),.145,.008,yellow,.073)
   p.curb(edge(2,11,-.237),.132,.008,white,.073)
   p.tile(yellow,k*.189,.073,-25.67,.151,32.72)
   p.tile(white,k*9.433,.074,-55.432,.086,2.788)
   p.tile(white,k*9.433,.074,-61.432,.086,2.788)
   p.box(glass,k*1.732,.701,-52.527,.108,.033,.059)
   const [a,b]=p.p(k*1.731,-52.49)
   kit.lamps.push(a,.742,b)
   p.geo(eastSpill,env.spill,k*1.578,.125,-52.96,4.637,1,3.636,0,null,'noshadow')
   p.sub(k*6.381,-44.901,-.555*k).arrow(0,0,1.093,3.619,k<0,.079)
   p.arrow(k*3.24,-22.08,1.11,4.55,k<0,.079)
   p.arrow(k*8.44,-8.42,1.31,4.58,k<0,.079)
   p.box(ink,k*8.05,.114,.77,4.77,.092,.385)
   p.ao(k*8.05,.77,6.03,.936,.084)
   for(let j=-5;j<=5;j++)if(j%2===0)p.box(yellow,k*8.05+j*.428,.126,.77,.416,.097,.389)
   // Keep the southern walkway clear where it meets the entrance.
   for(const t of [-13.4,-3.7,k<0?3.675:6.27]){
    const u=13.96*k
    p.cyl(0x5d6163,u,2.92,t,.045,.092,5.8)
    p.cyl(0x9a9b92,u,.297,t,.119,.151,.58)
    p.beam(0x646965,[u,5.8,t],[u-k*.33,6.08,t],.083)
    p.box(0x4c5152,u-k*.777,6.12,t,.939,.092,.219)
    p.box(glass,u-k*.846,6.063,t,.741,.055,.171)
    p.obs(u,t,.126,5.87)
    const [x,z]=p.p(u-k*.852,t)
    kit.lamps.push(x,6,z)
    p.geo(eastSpill,env.spill,u-k*2.018,.08,t,11.119,1,10.466,0,null,'noshadow')
   }
  }
  for(const t of [-9.5,-7.36,-5.22,2.44,4.831]){
   const x=t<0?-10.882:-9.962
   p.box(ink,x,.098,t,.338,.057,.338)
   p.cyl(orange,x,.391,t,.025,.157,.56)
   for(const h of [.258,.476])p.cyl(white,x,h,t,.175-h*.233,.195-h*.233,.089)
   p.obs(x,t,.134,.69)
   p.ao(x,t,.944,.898,.085)
  }
  p.rail(-10.64,-5.11,-10.64,2.383,.995,white)
  p.rail(-13.16,-5.11,-13.16,2.383,.995,white)
  p.box(ink,-5.87,.722,.224,.4,1.284,.39)
  p.box(white,-5.87,.773,.231,.265,1.217,.4)
  p.box(0x3384ae,-5.87,1.388,.243,.415,.11,.431)
  p.obs(-5.87,.264,.227,1.42)
  const r=p.sub(-5.85,.243)
  r.beam(white,[0,1.244,0],[-.761,4.96,0],.091,.107)
  for(let i=0;i<7;i++)r.beam(0x246199,[-.1087*i,1.244+.531*i,.009],[-.1087*i-.047,1.244+.531*i+.232,.009],.099,.115)
  // Recess the folding steel fence on the north flank. Diagonal links,
  // caster wheels and a square end post share one small collision strip.
  p.stop(5.58,.576,7.823,.576,.201,1.42)
  p.box(0x363b3f,7.75,.742,.557,.349,1.337,.399)
  p.box(0x949a96,7.75,.754,.766,.257,1.185,.022)
  p.box(0x222b2a,7.75,1.14,.783,.231,.152,.019)
  p.box(steel,7.75,1.43,.557,.373,.062,.422)
  for(let i=0;i<9;i++){
   const u=5.57+.24*i
   for(const v of [.428,.704]){
    p.box(steel,u,.836,v,.038,1.266,.034)
    for(const dir of [-1,1])p.beam(0xa9aca7,[u,dir===1?.271:1.294,v+.032],[u+.22,dir===1?1.294:.271,v+.032],.04,.033)
   }
   p.box(steel,u,1.479,.566,.046,.052,.313)
   p.cyl(ink,u,.141,.641,.089,.089,.143,8)
  }
  p.ao(6.69,.546,4.222,1.187,.087)
  // A deep mixed border with raised planters and pink annuals.
  p.box(0x63665d,0,.119,2.143,10.356,.107,.764)
  p.box('earth',0,.173,2.143,10.29,.019,.704)
  let seed=11
  const ran=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296)
  kit.flowers?.wall?.(p,11,2.5,ran)
  p.stop(-5.12,2.061,5.12,2.061,.375,.741)
  p.ao(0,1.44,14.629,4.44,.082)
  for(let j=-2;j<=2;j++){
   p.box(0x313439,j*2.02,.38,2.394,.223,.209,.173)
   p.box(glass,j*2.02,.487,2.375,.168,.025,.129)
   p.geo(eastSpill,env.spill,j*2,.081,2.77,4.92,1,4.666,0,null,'noshadow')
  }
  p.cyl(steel,7.692,1.928,-25.749,.047,.067,3.82)
  p.obs(7.692,-25.749,.068,4.19)
  for(const y of [3.652,2.842]){
   p.dial(steel,7.692,y,-25.688,.386)
   p.dial(0x81847e,7.692,y,-25.698,.385,.385,PI)
  }
  p.art('限速 20',7.692,3.652,-25.669,.807,.807,c=>speed(c,20))
  p.art('禁鸣标志',7.692,2.842,-25.669,.807,.807,c=>{
   c.fillStyle='#c4281d';c.beginPath();c.arc(128,128,121,0,PI*2);c.fill()
   c.fillStyle='#f7f6ec';c.beginPath();c.arc(128,128,99,0,PI*2);c.fill()
   c.fillStyle='#131921';c.fillRect(52,118,61,25)
   c.beginPath();c.moveTo(103,118);c.lineTo(164,74);c.lineTo(164,181);c.lineTo(103,143);c.closePath();c.fill()
   c.beginPath();c.arc(135,129,59,-.57,.57);c.strokeStyle='#131921';c.lineWidth=10;c.stroke()
   c.beginPath();c.moveTo(54,52);c.lineTo(203,205);c.lineWidth=21;c.strokeStyle='#c4281d';c.stroke()
  },0,'禁止鸣笛')
  p.art('校门禁鸣文字',7.692,2.259,-25.669,.897,.254,c=>{
   plate(c,'#f8f7ea','#212625',7);type(c,'禁止鸣笛',128,141,158,'#212625')
  },0,'禁止鸣笛')
  // On the south side a footpath steps out from the drive, then rounds
  // the planted corner. Root crowns stay in soil along its inner edge.
  const walk=[[-13.45,-13.48],[-16.862,-14.657],[-18.658,-18.09],[-20.26,-24.757],[-20.28,-29.63]]
  for(let j=1;j<walk.length;j++){
   const [x,z]=walk[j],[x0,z0]=walk[j-1]
   p.tile('pave',(x+x0)/2,.013,(z+z0)/2,hypot(x-x0,z-z0)+.086,1.981,atan2(z0-z,x-x0))
   if(j<4)p.disc('pave',x,.0144,z,.991)
  }
  p.tile('pave',-14.774,.012,-31.09,12.91,2.136)
  p.tile('pave',-20.274,.0132,-29.732,1.968,2.642)
  const camphor=roundTrees(kit,env,true),cedar=conifers(kit,env)
  // Seen from the outside, the larger broadleaf group is to the left.
  // Stable positions avoid the pedestrian doors and the approaches.
  for(const [x,t,h,w,i,a,tint] of [
   [-16.08,-5.94,12.43,1.033,1,1.773,0xedf5ce],
   [-18.767,-12.356,11.1,.954,0,.613,0xfbffe3],
   [-15.998,-21.03,12.46,1.074,0,.981,0xeff7c3],
   [-12.927,-27.14,13.38,.925,1,2.17,0xf5ffe2],
   [-14.438,-39.74,14.398,.834,0,-.17,0xd3f5c6],
   [-16.652,-48.749,10.372,1.069,0,-1.63,0xfbffe3],
   [-16.7,-62.466,13.11,.922,1,-1.68,0xe6f1cc],
   [16.66,-9.012,11.96,.938,1,1.715,0xf6ffd4],
   [16.078,-17.189,10.37,.992,0,-1.191,0xe7ffd8],
   [16.314,-26.239,12.986,.917,1,.739,0xedfccc],
   [15.68,-37.599,10.66,.951,0,.02,0xf6ffe1],
   [16.22,-45.399,10.663,.861,0,1.205,0xe6ffd7],
   [17.81,-55.87,10.969,.937,1,.756,0xf6fbda],
   [16.496,-65.921,13.31,1.04,0,-2.761,0xe4f6cf]
  ]){
   const [aX,aZ]=p.p(x,t)
   if(!env.inBlock(aX,aZ,h*.28)&&!env.inRoad(aX,aZ,.84))camphor(aX,aZ,h,w,i,a,tint,-.044)
  }
  for(const [x,t,h,w,i,a,tint] of [
   [-4.731,-59.291,15.768,1.146,1,.259,0xe9ffde],
   [-2.426,-62.711,14.01,1.083,0,-.991,0xd5f5d3],
   [.457,-59.804,16.941,1.018,1,-2.394,0xe2efcc],
   [2.603,-62.581,13.029,1.027,0,-2.988,0xf8ffd3],
   [4.71,-59.638,16.576,1.11,0,1.206,0xd8f8d0],
   [-8.49,-36.179,17.117,1.037,1,-.702,0xeaf3cc],
   [-8.888,-28.344,16.21,.995,0,.836,0xe3f3dd]
  ])cedar(...p.p(x,t),h,w,i,a,tint,t<-55?.175:-.042)
  // The low retaining strip sits behind the stone, under the first branches.
  const band=[[-6.114,-57.571],[6.114,-57.571],[6.114,-58.283],[-6.114,-58.283]]
  p.curb(band,.136,.216,'stone',.287,true)
  p.tile('earth',0,.345,-57.927,12.174,.668)
  kit.grounds?.push({poly:band.map(([u,v])=>p.p(u,v)),height:.359})
  for(let k=-9;k<=9;k++){
   const c=[0x516c26,0x597529,0x6d822d,0x4c6029][(k+9)%4],w=.627+.022*sin(k*2.17),h=.278+.061*cos(k*2.09)
   p.geo(hedge,green,k*.638,.341,-57.94,w,h,.556,.061*k,c)
   detail(true);p.geo(accent,leaves,k*.638,.341,-57.94,w,h,.556,.061*k,c);detail(false)
  }
  p.ao(0,-57.857,16.194,2.167,.194)
  for(let j of [-1,1]){
   const u=j*7.26,t=-37.823
   p.cyl(steel,u,2.677,t,.038,.079,5.421)
   p.cyl(0x6b6c66,u,.429,t,.092,.149,.879)
   p.beam(steel,[u,5.336,t],[u-j*.327,5.61,t],.087)
   p.box(0x777b72,u-j*.771,5.633,t,.961,.095,.235)
   p.box(glass,u-j*.822,5.578,t,.746,.043,.181)
   p.obs(u,t,.113,5.4)
   const [x,z]=p.p(u-j*.822,t)
   kit.lamps.push(x,5.53,z)
   p.geo(eastSpill,env.spill,u-j*2.27,.085,t,11.119,1,10.465,0,null,'noshadow')
  }
  // The freestanding dark display visible between the east gate and the fork.
  const u=11.854,v=-35.962
  p.cyl(0x6c7974,u,1.611,v,.176,.242,3.23)
  p.obs(u,v,.247,5.73)
  p.box('stone',u,.163,v,1.66,.332,1.223)
  p.box(0x373b3a,u,4.059,v,4.708,2.682,.318)
  p.box(0x242927,u,4.059,v+.166,4.566,2.563,.027)
  p.ao(u,v,6.176,3.771,.023)
  for(let j=-5;j<=5;j++)p.box(0x292e2a,u+j*.407,4.059,v-.19,.04,2.59,.07)
 }
 const eastSpill=new T.PlaneGeometry(1,1).rotateX(-H)
 eastCourt()
 function openGround(){
  const f=root
  let seed=928762
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const site=openField(kit),soil=site?.soil||'earth'
  const pad=(p,y=.004)=>{site?.patches.push([p,y]);f.poly(soil,p,y)}
  if(site)f.poly(site.green,site.outline,-.024)
  pad([[-449,-172],[-435,-216],[-389,-226],[-303,-109],[-282,-56],[-313,-11],[-385,-33],[-425,-76]])
  pad([[-454,103],[-392,81],[-318,35],[-207,9],[-129,94],[-195,144],[-319,131],[-381,165],[-387,301],[-447,314]],.007)
  pad([[-371,318],[-382,168],[-283,158],[-265,193],[-325,242],[-318,289]],.005)
  pad([[-192,245],[-165,157],[-122,114],[-52,185],[-31,226],[-97,235],[-152,281],[-188,266]],.006)
  // Shallow beds use a two-season surface in the game. The offline geometry
  // exporter keeps material tags and tints, without requiring a GPU.
  function bed(x,z,u,v,len,dx,dz,count){
   const spacing=hypot(dx,dz)/count
   for(let i=0;i<count;i++){
    let q=(i+.5)/count,span=len(q)*(1-next()*.063)
    let a=new Frame(kit,x+dx*q,z+dz*q,-atan2(v,u),env)
    let w=spacing*(.66+.211*next())
    const tint=next()>.48?0x929381:next()>.4?0x8a9173:0x658266
    site?.rows.push([a,span,w*.5])
    a.box(site?.soil||tint,span/2,.029,0,span,.063,w)
    const material=next()>.45?'grass':'earth'
    a.tile(site?(material==='grass'?site.green:soil):material,span/2,.074,0,span-.219,w-.313)
    a.tile(site?.soil||0x555f49,span*.48,.081,w*.357,span*.93,.316)
    for(let j=1;j<6;j++){
     const t=span*j/6
     a.tile(site?.soil||0x6e7960,t,.083,0,.161,w*.936)
    }
   }
  }
  bed(-451,92,0,1,q=>220-10*q,64,0,9)
  bed(-381,144,1,.01,q=>201+q*61,3,-76,10)
  bed(-398,-39,-.435,-1,q=>154-97*q,97,-38,11)
  bed(-369,7,.682,-.73,q=>119-38*q,77,63,12)
  bed(-440,-178,.706,-.727,q=>66-15*q,38,37,6)
  bed(-451,5,1,.097,q=>151-102*q,0,75,13)
  // Service tracks and the waterlogged low point in the middle of the site.
  for(let line of [[[-330,323],[-295,292],[-242,268],[-185,262],[-135,250],[-76,233],[-12,224],[17,219]],
    [[-452,318],[-389,310],[-331,310],[-301,271],[-276,231],[-215,209],[-194,217],[-185,262]],
    [[-392,80],[-312,35],[-272,30],[-253,38],[-216,56],[-175,53],[-158,43]]]){
   for(let j=1;j<line.length;j++){
    let [x,z]=line[j-1],[u,v]=line[j],d=hypot(u-x,v-z)
    const a=new Frame(kit,x,z,atan2(z-v,u-x),env)
    site?.tracks.push([a.sub(-.57,0),d+1.14,2.44])
    a.tile(soil,.5*d,.092,0,d+.8,4.452)
    if(!site)for(let k of [-1,1])a.tile(0x8b795d,.5*d,.096,k*.897,d,.421)
   }
  }
  const bank=[[-264,192],[-243,189],[-230,194],[-220,190],[-197,190],[-195,205],[-211,221],[-218,211],[-224,208],[-228,216],[-234,226],[-249,213],[-263,213]]
  if(site)kit.openCover=site.plant(bank)
  f.poly(site?.wet||0x464c36,bank,.027)
  if(!site)f.poly(0x394640,[[-258,196],[-241,195],[-232,201],[-236,217],[-249,207],[-258,207]],.036)
  if(!site)f.poly(0x45534d,[[-219,196],[-200,194],[-211,215],[-215,205]],.033)
  for(let i=0;i<100;i++){
   const u=-382+next()*303,v=153+next()*149
   if(abs((v-263)+(u+208)*.232)<6||u>v-299||u<-197&&v>290)continue
   if(i%5===2)tree(f,u,v,3.7+next()*3.918)
   else shrub(f,u,v,1.941+.921*next(),.477+next()*.717)
  }
  // Skip the gated entrances and all road junctions. The perimeter strip is
  // intentionally discontinuous and leaves the access track open.
  for(let [id,side,lo,hi,t] of [['X',-1,123,635,16.1],['CHENGNAN',1,346,883,21.36]]){
   const A=env.streets.axes.get(id)
   for(let s=lo;s<hi;s+=5.7){
    const a=A.at(s,t*side)
    if(A.events.some(e=>abs(e.p-s)<e.w+6))continue
    if(open(a.x,a.z,1.921)){
     for(let j=-2;j<=2;j++)shrub(a,j*1.073,0,.854,.582+next()*.396)
     if(next()>.331)tree(a,0,2.029*side,next()*3.825+5.021,1)
    }
   }
  }
 }
 openGround()
 // Pocket courts and the small glazed entrance pavilion on Wenyuan Road.
 const block=new Frame(kit,186,-24,-25.7*PI/180,env)
 for(let u of [2.97,61.6,119.48,177.5,235]){
  block.tile('pave',u,.021,59,3.829,129)
  for(let v=-3;v<122;v+=9.461)for(let k of [-1,1]){
   const x=u+k*3.979
   tree(block,x,v,4.641+rnd()*3.922,rnd()>.55?0:1)
   if(open(...block.p(x,v),.85))for(let a of [-1,0,1])shrub(block,x,v+a*.749,.816,.518)
  }
 }
 for(let v of [-3.38,38.3,81.4,122.67])block.tile('pave',119.3,.026,v,234,2.95)
 for(let b of map.context)if(b.fabric==='terrace'){
  const p=new Frame(kit,b.x,b.z,-b.angle*PI/180,env)
  p.tile('pave',0,.03,0,42.23,18.12)
  for(const k of [-1,1]){
   p.tile('grass',k*9.38,.038,7.951,15.842,1.973)
   for(let i=-4;i<=4;i++)shrub(p,k*9.38+i*1.577,8.117,.884,.498)
   for(const x of [-13,-4,4,13]){
    tree(p,x,k*12.137,4.137+3.186*rnd(),rnd()>.5?1:0)
   }
  }
 }
 {
  const p=block.sub(1.917,39.38,-H)
  p.tile('granite',0,.041,3.613,23.934,16.61)
  p.box(slate,0,3.971,0,18.725,.451,10.08)
  p.box(white,0,4.221,0,18.924,.226,10.211)
  for(const k of [-1,1]){
   p.box('glass',k*5.854,1.843,0,5.034,3.781,6.749)
   p.box(bronze,k*5.796,.296,0,5.326,.587,6.917)
   for(let j=-2;j<=2;j++)p.box(white,k*5.85+j*1.24,1.849,3.431,.086,3.737,.122)
   for(let j=-1;j<=1;j++)p.stop(k*3.521,j*2.271,k*8.166,j*2.271,.983,3.718)
  }
  p.mark('春 映 堂 前',5.837,1.922,3.517,3.339,.691,'#f3dbae','#413e37')
 }
 // A visible connection from the rows of houses to street paving. Short trees
 // and bollards complete wide gaps between neighbouring frontages.
 for(let A of env.streets.axes.values()){
  if(!A.r.name||A.r.type!=='street'||A.walk<2.31)continue
  for(let s of [-1,1])for(let [a,b]of A.spans(s,6.528)){
   for(let t=a+4.613;t<b-3;t+=9.676){
    const p=A.at(t,s*(A.w+A.bike+A.walk+2.188))
    if(A.id==='CHENGNAN'&&t>1040&&t<1277)continue
    const [x,z]=p.p(0,0)
    if(!open(x,z,1.178))continue
    if(rnd()<.493){
     for(let i=-2;i<=2;i++)shrub(p,i*.851,0,.787,.547)
    }else tree(p,0,0,4.472+rnd()*3.35,rnd()>.36?1:0)
   }
  }
 }
 // 西门、7 号楼及文澜书院。坡向和停车区域取自交通图，车位划分和车辆为场景估计。
 function bayRow(p,count,period,rate,turn=1,limit=0){
  const span=period*count
  for(let j=0;j<=count;j++){
   const u=period*(j-.5*count)
   p.tile(0xe5e1cd,u,.052,0,.082,4.997)
   for(let s of [-1,1])p.tile(0xe5e1cd,u,.053,2.474*s,.652,.084)
   if(j===count)continue
   const x=u+period*.5
   if(abs(x)>limit){
    p.box(0x515356,x,.094,-1.926*turn,1.426,.15,.179)
    for(let s of [-1,1])p.box(0xcead58,x+s*.447,.153,-1.926*turn,.28,.057,.193)
    if(rnd()<rate)vehicle(p.sub(x,.054*turn,H+.061*(rnd()-.5)),rnd()<.8?turn:-turn)
   }
  }
  p.box(0xb6af9d,0,.08,-turn*2.65,span,.139,.226)
  p.tile(0xebe8d7,0,.051,-turn*2.453,span,.081)
  detail(true)
  for(let i=1;i<Math.floor(span/6);i++){
   let u=-span*.5+6*i
   p.tile(0x40494a,u,.047,-2.198*turn,.617,.287)
   for(let j=-3;j<=3;j++)p.tile(0x848581,u+.075*j,.053,-2.198*turn,.039,.26)
  }
  detail(false)
 }
 function smallP(p,u,v,turn=0){
  if(!open(...p.p(u,v),.45))return
  p.stake(u,v,2.713,.079,metal);p.obs(u,v,.117,2.913)
  p.box(metal,u,2.473,v,.683,.88,.102,turn)
  const q=p.sub(u,v,turn)
  q.box(white,0,2.473,.073,.656,.84,.069)
  q.box(0x285e87,0,2.473,.115,.611,.8,.022)
  q.mark('P',0,2.49,.131,.579,.687,'#fafafa')
 }
 function edging(p,x,z,l,w=.85,h=.386,pink=false){
  const mid=p.sub(x,z)
  const pieces=ceil(l/1.18)
  for(let k=0;k<=pieces;k++)if(!open(...mid.p(l*(k/pieces-.5),0),w*.52))return
  // Finish the structural infill 2 mm under the earth finish. Earth
  // itself is a natural covering and is excluded from rigid sweeps.
  // The building search radius can include a neighbouring dormitory.
  // Record only these seven structural boxes, using the exact Float32
  // centres written by kit.batch. Soil and plant meshes stay separate.
  const solid=(m,u,y,v,width,height,depth)=>{
   mid.box(m,u,y,v,width,height,depth)
   const [X,Z]=mid.p(u,v),Y=Math.fround(y)
   const shapes=kit.bedBoxes??=new Map()
   let locations=shapes.get(Y)
   if(!locations)shapes.set(Y,locations=new Map())
   locations.set(Math.fround(X)+'/'+Math.fround(Z),{width,height,depth})
  }
  solid(0x746d5e,0,(h+.051)*.5,0,l,h+.051,w)
  mid.box('earth',0,h+.017,0,l-.176,.072,w-.168)
  for(const s of [-1,1]){
   solid('granite',0,h*.54,s*w*.48,l+.012,h*1.08,.106)
   solid(0xb3b1a3,0,h+.05,s*w*.48,l+.072,.073,.134)
   solid('granite',s*(l*.5-.046),h*.53,0,.116,h*1.063,w)
  }
  const count=Math.ceil(l/.329)
  for(let i=0;i<count;i++){
   const u=(i+.5-count*.5)*l/count
   const [X,Z]=mid.p(u,w*(rnd()-.5)*.47)
   const Y=h+.042
   const r=.283+rnd()*.131,t=H*4*rnd(),a=rnd()
   if(!pink||a>.82){
    const c=a<.445?0x496c33:a<.77?0x597436:0x63843f
    mid.geo(hedge,green,u,Y+.04,0,r,.371+.284*rnd(),r,t,c)
    detail(true)
    mid.geo(accent,leaves,u,Y+.016,0,r,.453+r*.39,r,t,c)
    detail(false)
   }else{
    const col=a<.32?0xede2be:a<.713?0xca3459:0xc6417d
    kit.flowers?.flower?.(X,Y,Z,t,.86+.18*a,.794+.38*a,a<.22,0x486530,col)
    const [U,V]=mid.p(u,.254)
    kit.flowers?.flower?.(U,Y,V,-t,1.065,.739+.26*a,false,0x67943a,a<.271?0xf0cba8:0xe4a6a4)
   }
  }
  // Keep the planting bed solid up to the soil. The leaves above it
  // bend underfoot and cannot support a player landing from a window.
  // Preserve the pedestrian and planting reservations and their order.
  // The cap overhangs the stone by 24 mm. Tag the series so physics
  // can clip its ends to the rim and sweep the rendered faces directly.
  const begin=kit.obstacles.length
  mid.stop(-l*.5+.188,0,l*.5-.188,0,w*.477,h+.0525)
  const bed={x:mid.x,z:mid.z,c:mid.c,s:mid.s,half:l*.5+.036,side:w*.48+.067}
  for(let i=begin;i<kit.obstacles.length;i++)kit.obstacles[i].bed=bed
  mid.ao(0,0,l+1.39,w+1.145,.063)
 }
 // Keep this group after the other roads to avoid altering their random seed.
 const court=new Frame(kit,-404.5,354.75,0,env)
 court.tile('road',0,.023,0,46.241,20.725)
 court.tile('road',19.63,.024,-11.23,6.24,9.624)
 court.tile('road',25.8,.026,2.31,8.893,6.143)
 bayRow(court.sub(-1.85,6.37),15,2.68,.442,-1)
 bayRow(court.sub(-4.53,-5.97),12,2.68,.288)
 smallP(court,22.992,5.71,H)
 edging(court,-3.1,12.366,16.6,1.081)
 const hall=new Frame(kit,-187.6,464.48,0,env)
 bayRow(hall.sub(-12.01,1.771),4,2.637,.447)
 bayRow(hall.sub(16.381,-4.924),4,2.636,.328)
 smallP(hall,-18.66,-.733,-PI)
 edging(hall,-16.219,5.69,9.688,1.177,.417,true)
 edging(hall,15.997,5.69,9.698,1.177,.417,true)
 const wen=new Frame(kit,-62.5,1175.1,-13*PI/180,env)
 wen.tile('road',0,.022,0,67.037,22.65)
 wen.tile('road',-42.12,.023,0,18.15,6.214)
 wen.tile('pave',-20,.018,-15.41,4.273,8.684)
 bayRow(wen.sub(-1.67,6.04),22,2.753,.18,-1)
 bayRow(wen.sub(-17.43,-6.642),9,2.753,.133)
 smallP(wen,-32.16,3.88,-H)
 // Low curbs, painted cycle pads, small trees and delineated walk-through gaps.
 for(const [x,z,a,n]of [[-233.89,421.463,0,6],[-306.05,441.2,0,5],[-171.96,404.5,PI,4],[-415.3,523.91,0,7]]){
  const p=new Frame(kit,x,z,a,env)
  let W=n*.899
  if(env.inRoad(x,z,1.163)||!env.clear(x,z,.4))continue
  p.tile('pave',0,.022,0,W+.655,2.672)
  for(let i=0;i<=n;i++){
   const u=(i-n*.5)*.899
   p.tile(0xdcd8b9,u,.044,0,.052,2.111)
   if(i<n&&rnd()<.694)moped(p,u+.471,-.152+rnd()*.286,H+.17*(rnd()-.5))
  }
  p.box(0x95928a,0,.074,1.15,W+.534,.129,.17)
 }
 for(const [x,z,a,num]of [[-214.147,422.271,H,3],[-349.41,428.6,H,2],[-381.416,406,H,3],[-349.03,498.27,0,3],[-203.871,406.47,0,3]]){
  const p=new Frame(kit,x,z,a,env)
  for(let i=0;i<num;i++)edging(p,(i-.5*(num-1))*3.78,0,3.678,.812,.343,i===1)
 }
 for(const b of map.buildings){
  if(!b.profile||!b.porch||b.profile==='wenlan')continue
  const {x,z,a,w}=b.porch
  const p=new Frame(kit,x,z,a,env)
  for(let s of [-1,1]){
   edging(p,s*(w/2+3.37),2.398,3.688,.904,.337,(b.number||0)%2===0)
  }
 }
 // Local wayfinding. On the reverse, both the text and the azimuth
 // change, so a pedestrian can read the sign from either sidewalk.
 const notices=[]
 function directory(x,z,a,title,latin,left,right){
  const p=new Frame(kit,x,z,a,env),L=2.32,shade=0x304540
  if(!open(x,z,.65))return
  notices.push(title)
  p.box(0x918c80,0,.138,0,.784,.251,.656)
  p.box(shade,0,1.579,0,.181,2.773,.174)
  p.box(0xb29b68,0,.512,0,.212,.074,.211)
  p.box(shade,0,2.513,0,L,1.169,.157)
  p.box(0xbba780,0,3.103,0,L+.084,.067,.236)
  p.box(shade,0,3.166,0,L+.178,.069,.251)
  p.box(0xbfad89,0,1.913,0,L,.035,.19)
  p.obs(0,0,.293,3.19)
  for(const k of [-1,1]){
   const l=k>0?left:right,r=k>0?right:left
   const q=p.sub(0,0,k>0?0:PI)
   const caption='← '+l+'   '+title+'   '+r+' →'
   q.art('南山路标'+title+k,0,2.511,.089,L-.075,1.13,g=>{
    g.fillStyle='#223e3c';g.fillRect(0,0,256,256)
    g.strokeStyle='#cfbd92';g.lineWidth=1.38;g.strokeRect(6,8,244,240)
    g.textBaseline='middle';g.textAlign='center'
    g.fillStyle='#fff4d3';g.font='700 59px "KaiTi","Microsoft YaHei"'
    g.fillText(title.split('').join(' '),128,62,211)
    g.fillStyle='#d6cdaf';g.font='bold 23px Arial'
    g.fillText(latin,128,117,189)
    g.fillRect(18,146,220,2.18);g.fillRect(127.36,168,1.28,57)
    g.fillStyle='#fcfaee';g.font='500 37px "Microsoft YaHei"'
    g.fillText(l,77,197,78);g.fillText(r,179,197,78)
    for(const side of [-1,1]){
     g.lineWidth=3.3;g.strokeStyle='#efdbac'
     g.beginPath();g.moveTo(128+94*side,186);g.lineTo(128+107*side,196);g.lineTo(128+94*side,206)
     g.moveTo(128+107*side,196);g.lineTo(128+90*side,196);g.stroke()
    }
   },0,caption)
   detail(true)
   for(const s of [-1,1])q.box(0x887f6a,s*1.139,2.511,0,.049,1.127,.194)
   detail(false)
  }
  p.ao(0,0,1.157,.992,.063)
 }
 directory(2.45,446.12,0,'寅初路','YINCHU  LU','阳明湖','南山校门')
 directory(-1.38,463.23,-H,'元培南路','YUANPEI  NANLU','寅初路','食堂')
 directory(126.37,517.75,-H,'景岳路','JINGYUE  LU','南山校门','体育中心')
 directory(103.9,575.69,0,'景岳路口','JINGYUE  LU','田径场','综合楼')
 directory(-17.17,790.09,H,'生活区','RESIDENCES','南山食堂','阳明湖')
 directory(110.613,835.5,0,'阳明广场','YANGMING  SQUARE','食堂','学生公寓')
 directory(-54.64,1053.68,-H,'文澜书院','WENLAN  COLLEGE','小桥','南楼')
 kit.wayfinding=notices
 // A low raised edge around three beds leaves all four approaches to
 // Yangming Square clear. Timber treads wrap the side facing the path.
 function seatBed(x,z,ang,count){
  const p=new Frame(kit,x,z,ang,env),L=2.14*count
  if(![-.48,0,.48].every(t=>open(...p.p(t*L,0),1.175)))return
  p.tile(0x938e83,0,.036,0,L+.431,2.048)
  edging(p,0,-.09,L,1.314,.382,true)
  for(let j=0;j<count;j++){
   const u=(j+.5-count/2)*2.14
   for(const s of [-1,1]){
    p.box(0x434743,u+s*.744,.291,.804,.131,.423,.579)
    p.box(0x515651,u+s*.744,.46,.807,.158,.083,.708)
   }
   for(let i=0;i<5;i++){
    p.box(0x96674a,u,.517,.583+i*.104,2.122,.091,.093)
    detail(true)
    for(const s of [-1,1])p.cyl(0xc2b5a6,u+s*.744,.566,.583+i*.104,.011,.011,.009,6)
    detail(false)
   }
  }
  p.stop(-L*.5+.312,.79,L*.5-.312,.79,.287,.582)
  p.ao(0,.65,L+.781,1.281,.071)
 }
 seatBed(104.72,832.619,0,3)
 seatBed(104.72,855.343,PI,3)
 seatBed(127.77,855.343,PI,2)
 seatBed(127.77,832.619,0,2)
 // The east square is continuous below the galleries. The dark inlays
 // follow the front column grid, with much smaller staggered stone joints.
 function mealCourt(){
  const poly=map.plazas.find(q=>q.id==='NS-MEAL-COURT')?.poly
  if(!poly)return
  const y=.084
  const stone=kit.mat('stone')
  let square=stone
  if(kit.shade&&stone?.clone){
   square=stone.clone()
   square.color.setHex(0xc4c1bb);square.normalScale.setScalar(.166)
   square.name='南山花岗石广场'
   kit.shade(square,3.46,square.name)
   const shade=square.onBeforeCompile
   square.onBeforeCompile=(s,r)=>{
    shade.call(square,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
#include <map_fragment>
vec2 grid=vec2(953.325-sxP.z,sxP.x+26.48);
vec2 spacing=vec2(6.5167,6.14);
vec2 mask=abs(fract(grid/spacing+.5)-.5)*spacing;
vec2 f=fwidth(grid);
vec2 band=1.-smoothstep(vec2(.196)-f*.35,vec2(.207)+f*.52,mask);
float border=max(band.x,band.y);
vec2 block=vec2(.8145875,.38375);
vec2 q=grid/block;
q.x+=.5*mod(floor(q.y),2.);
vec2 line=abs(fract(q+.5)-.5)*block;
vec2 joint=1.-smoothstep(vec2(.0006),vec2(.0027)+f*.41,line);
float gap=max(joint.x,joint.y)*(1.-smoothstep(.02,.145,max(f.x,f.y)));
float variation=fract(sin(dot(floor(q),vec2(22.727,65.923)))*452.32);
vec3 base=mix(diffuse,diffuseColor.rgb*1.47,.201);
float wear=texture2D(sxPowder,grid*.08).r;
diffuseColor.rgb=base*mix(1.,.324,border)*(.863+.084*variation+.139*wear-.256*gap);
`)
   }
  }
  root.poly(square,poly,y)
  kit.grounds.push({poly,height:y})
  env.addPaving('stone',y,()=>poly)
  const counts={racks:0,shade:0,bikes:0}
  const posts=new T.SphereGeometry(1,16,10)
  const p=root.sub(-20,955,H)
  // Parking rows on the road side, below both half-landings and at
  // the two columns south of the doorway. Clear run to stairs and doors.
  const yellow=0xd4b565
  function parking(x,z,n,dir,gap=.922,spread=.28,mark=false){
   const base=root.sub(x,z,H),half=n*gap/2
   if(mark){
    for(const s of [-1,1])base.tile(yellow,0,y+.009,s*1.121,2*half,.053)
    for(let i=0;i<=n;i++)base.tile(yellow,i*gap-half,y+.009,0,.048,2.21)
   }
   for(let j=0;j<n;j++){
    if(n>5&&rnd()<.11)continue
    const u=(j+.5)*gap-half+.068*(rnd()-.5)
    const v=(rnd()-.5)*spread
    const q=base.sub(u,v,H*dir+(rnd()-.5)*.267)
    const k=rnd()<.62?3+floor(rnd()*2):floor(rnd()*3)
    const scale=.928+.105*rnd()
    kit.parts?.parked?.(q,'yards')
    q.geo(bikes[k],material,0,y+.005,0,scale,scale,scale)
    q.cycleStop(-.463,.224,1.44);q.cycleStop(.398,.232,1.44)
    q.ao(0,0,2.895,1.485,y+.021)
    if(rnd()>.58&&k>=3){
     detail(true)
     const cap=onRack(q,-.163,y+.005+scale*.739)
     cap(posts,'generic',-.163,.117,0,.143,.127,.136,0,[0xdabcd2,0x7d91ae,0xeae1ce,0xb38f70][floor(rnd()*4)])
     cap(null,0x474745,-.067,.083,0,.099,.045,.231)
     detail(false)
    }
    kit.parts?.end?.()
    counts.bikes++
   }
   counts.racks++
  }
  parking(-23.419,912.369,5,1,.936,.47)
  parking(-18.519,883.47,7,-1,.95,.436)
  parking(-18.426,860.13,6,-1,.933,.357)
  parking(-6.26,914.68,13,1,.92,.353,true)
  parking(-6.19,929.62,6,1,.942,.229,true)
  parking(-16.48,945.38,12,1,.918,.461,true)
  parking(2.26,869.13,16,-1,.946,.35,true)
  parking(2.368,851.46,7,-1,.93,.31,true)
  for(let j=0;j<10;j++)p.ao(1.675+6.5167*j,-6.5,3.114,2.742,y+.013)
  // Stainless slot drains on the tread line. Service covers are set
  // flush into the paving and split into two square access panels.
  for(let [u,v,len] of [[56.12,-6.012,11.423],[39.23,-6.012,12.307],[25.62,-6.012,12.346],[13.95,-6.012,9.812]]){
   p.tile(0x434445,u,y+.007,v,len,.088)
   detail(true)
   for(let k=0,n=ceil(len/.109);k<n;k++)p.box(0x858981,u+(k+.5-n*.5)*len/n,y+.011,v,.038,.012,.092)
   detail(false)
  }
  for(let [u,v] of [[48.074,3.482],[23.41,9.831],[91.732,12.12],[122.21,12.398]]){
   p.tile(0x7c7e79,u,y+.008,v,.924,.918)
   for(let k of [-1,1])p.tile(0xb6b3ab,u+.219*k,y+.013,v,.426,.864)
   for(let a of [-1,1])for(let b of [-1,1])p.disc(0x666966,u+.358*a,y+.018,v+.34*b,.023)
  }
  for(const u of [.025,1.494,2.962]){
   const x=-24.26+u*1.14
   root.geo(posts,0xb5b4af,x,.297,951.71,.242,.242,.242)
   root.cyl(0xa9372f,x,.301,951.71,.245,.245,.033,16)
   root.cyl(0x888882,x,.133,951.71,.149,.204,.139,16)
   root.ao(x,951.71,1.137,1.127,y+.02);root.obs(x,951.71,.251,.548)
  }
  // Tapered charcoal planters set back from the tactile strip.
  for(let j=0;j<12;j++){
   const q=root.sub(-3.697,902.29+1.667*j,H)
   if(j===5)continue
   for(let s of [-1,1])q.box(0x545356,s*.476,.17,0,.139,.168,.454)
   for(let i=0;i<4;i++)q.box(0x505154,0,.221+i*.104,0,1.191+.052*i,.114,.44+.043*i)
   q.box(0x63635f,0,.59,0,1.416,.076,.617)
   q.box('earth',0,.623,0,1.332,.055,.526)
   for(let k=-2;k<=2;k++){
    const r=.215+.076*rnd(),x=k*.237
    q.geo(hedge,green,x,.691,0,r,.234+rnd()*.221,r,.6*k,0x788449)
    detail(true);q.geo(accent,leaves,x,.684,0,r,.337,r,.6*k,0x99a864);detail(false)
    const [X,Z]=q.p(x,.102)
    kit.flowers?.flower?.(X,.724,Z,k,rnd()*.263+.663,.713,false,0x547038,k%2?0xeccbd1:0xeee7d2)
   }
   q.ao(0,0,2.473,1.263,y+.014)
   for(const x of [-.474,0,.474])q.obs(x,0,.325,.787)
  }
  // Kerbside hydrant, two curved light standards and low vision guide.
  for(const [x,z] of [[-3.631,910.64],[-15.399,874.016]]){
   const q=root.sub(x,z,H)
   q.cyl(0x393f40,0,.182,0,.15,.176,.215)
   q.cyl(red,0,.561,0,.101,.109,.633,14)
   q.cyl(0xe2d8c5,0,.511,0,.113,.112,.071)
   q.cyl(red,0,.937,0,.058,.131,.158,16)
   q.box(red,0,.772,0,.493,.131,.134)
   for(const k of [-1,1])q.box(0xd3c3a5,k*.229,.773,0,.082,.172,.169)
   q.obs(0,0,.193,1.077);q.ao(0,0,1.34,1.26,y+.019)
  }
  for(const [x,z] of [[-1.762,909.927],[-1.693,929.816],[9.936,881.23],[9.862,853.48]]){
   const q=root.sub(x,z)
   q.cyl(0x494d4b,0,3.136,0,.051,.101,6.217)
   q.cyl(0x515557,0,.363,0,.105,.167,.527)
   const at=t=>[1.06*(1-cos(t)),6.22+1.074*sin(t),0]
   for(let j=0;j<9;j++)q.beam(0x545959,at(j*H/9),at((j+1)*H/9),.094)
   q.box(0x545959,1.217,7.294,0,.776,.095,.232)
   q.box(env.glowMat,1.217,7.236,0,.556,.051,.21)
   const [X,Z]=q.p(1.217,0);kit.lamps.push(X,7.21,Z)
   q.obs(0,0,.108,6.43);q.ao(0,0,1.361,1.421,y+.017)
  }
  {
   const p=root.sub(-1.691,914.106,H)
   p.cyl(0xccc9bf,0,2.792,0,.053,.074,5.438)
   p.cyl(0xe1dfd7,0,.449,0,.096,.109,.743)
   p.box(0xb4b6b6,0,5.419,0,1.088,.06,.072)
   p.box(0xd2d1c9,.147,3.291,.093,.354,.494,.247)
   p.box(0x99a0a1,.147,3.289,.223,.303,.402,.051)
   for(const d of [-1,1]){
    const q=p.sub(.465*d,0,0,-.224*d)
    q.box(0xc3c6c2,0,5.492,0,.043,.178,.087)
    q.box(0xe1e1dd,0,5.611,.042,.206,.13,.361)
    q.box(0x313a42,0,5.609,.223,.146,.097,.054)
   }
   p.obs(0,0,.1,5.665)
   p.ao(0,0,1.142,1.231,y+.017)
  }
  for(const x of [-2.515,8.259]){
   const q=root.sub(x,917.994,H)
   q.tile(yellow,0,x<0?.097:.021,0,21.435,.371)
   detail(true)
   for(let k=-2;k<=2;k++)q.box(0xe2c378,0,x<0?.106:.028,k*.067,21.416,.012,.028)
   detail(false)
  }
  for(let k=-5;k<=5;k++)root.tile(0xe9e6d8,3+.69*k,.056,923.91,.362,4.021)
  for(let s of [-1,1]){
   const q=root.sub(3+5.303*s,923.925)
   q.tile(yellow,0,s<0?.101:.024,0,2.216,.361)
   detail(true)
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)q.disc(0xe4bd68,.07*i,s<0?.108:.029,j*.07,.018)
   detail(false)
  }
  // Rail along the short east water garden. Leave the ramp to the
  // pedestrian crossing open.
  for(const [x,z,t,n] of [[-3.617,838.728,H,11],[7.601,811.271,-H,10],[-3.269,839.187,0,4]]){
   const q=root.sub(x,z,t)
   for(let j=0;j<=n;j++){
    const u=j*2.419
    q.box(0xbdbcb7,u,.794,0,.216,1.109,.222)
    q.box(pebble,u,1.367,0,.264,.142,.268)
    q.cyl(0xd6d6d0,u,1.477,0,.063,.105,.131)
    if(j===n)continue
    q.box(0xcecec7,u+1.2095,.702,0,2.271,.631,.137)
    q.box(0xaaa9a2,u+1.2095,1.069,0,2.332,.088,.167)
    q.box(0xd4d4cc,u+1.2095,1.178,0,2.332,.104,.18)
   }
   map.walls.push({id:'meal-stream-'+n,points:[q.p(0,0),q.p(n*2.419,0)],width:.19,ymax:1.43})
  }
  for(const [x,z] of [[-6.174,814.34],[-5.612,835.43],[7.288,865.37],[6.937,878.81],[-42.43,957.905],[-75.365,898.8]]){
   if(!open(x,z,1.08))continue
   const q=root.sub(x,z)
   q.tile(0x9d9b91,0,.096,0,1.81,1.79)
   q.tile('earth',0,.104,0,1.692,1.703)
   for(let s of [-1,1]){
    q.box(pebble,s*.856,.135,0,.127,.128,1.836)
    q.box(pebble,0,.135,s*.856,1.781,.128,.129)
   }
   env.plant(0,x,z,6.88+1.041*rnd(),true)
   counts.shade++
  }
  kit.mealCourt=counts
 }
 mealCourt()
 // River residences. A fixed seed keeps the number and the paint of cars
 // at other campuses independent of these newly fitted parking bays.
 function riversideBays(){
  const f=root.sub(34.7,-527.3,29.64*PI/180)
  const p=map.plazas.find(q=>q.id==='HX-MEAL-COURT')
  if(!p)return
  const state=seed
  seed=0x91b7de
  const counts={cars:0,scooters:0,bikes:0,trees:0,bays:0}
  const ground=.052
  let main=kit.mat('stone')
  if(kit.shade&&main?.clone){
   main=main.clone()
   main.name='河西食堂广场'
   main.color.setHex(0xc7c1ad);main.normalScale.setScalar(.22)
   kit.shade(main,2.69,main.name)
   const old=main.onBeforeCompile
   main.onBeforeCompile=(shader,renderer)=>{
    old.call(main,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{
 vec2 p=sxP.xz-vec2(34.7,-527.3);
 vec2 axis=vec2(dot(p,vec2(.86915,-.49454)),dot(p,vec2(.49454,.86915)));
 vec2 q=(axis-vec2(0.,28.689))/vec2(.581,.386);
 q.x+=step(.5,fract(.5*floor(q.y)))*.5;
 vec2 d=fwidth(q);
 vec2 seam=1.-smoothstep(vec2(.0005),d*.63+.007,abs(fract(q+.5)-.5));
 vec2 grout=seam*(1.-smoothstep(vec2(.02),vec2(.45),d));
 vec2 band=1.-smoothstep(vec2(.021),vec2(.025)+fwidth(axis)/6.,abs(fract((axis-vec2(0.,28.7))/6.)-.5));
 float hue=fract(dot(floor(q),vec2(.791,.139)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.376,.323),.655)*(.93+hue*.117-.336*max(grout.x,grout.y)-.311*max(band.x,band.y));
}`)
   }
  }
  root.poly(main,p.poly,ground)
  env.addPaving('stone',ground,()=>p.poly)
  kit.grounds.push({poly:p.poly,height:ground})
  for(let i of [-1,1]){
   for(let k=0;k<6;k++){
    const x=(6.448+k*2.516)*i
    const turn=k%3===0?-H:H
    const q=f.sub(x,58.491,turn+.032*(rnd()-.5))
    if(k!==2&&vehicle(q,1))counts.cars++
    for(let s of [-1,1])q.box(0x807e6d,turn>0?1.891:-1.891,.106,s*.569,.121,.154,.558)
   }
   // Bike markings and shade on the far side of the forecourt.
   const bay=f.sub(i*11.838,65.219)
   rack(bay,12,false)
   for(let t of [-1,1]){
    const u=i*11.838+7.242*t,v=65.478
    const [x,z]=f.p(u,v)
    if(open(x,z,1.171)){
     f.tile(0x8e8676,u,.058,v,1.71,1.693)
     f.tile(0x574f40,u,.064,v,1.436,1.43)
     for(let k=-4;k<=4;k++)f.tile(0x7d7364,u+k*.154,.067,v,.081,1.326)
     tree(f,u,v,7.31+rnd()*.871,t>0?1:0);counts.trees++
    }
   }
  }
  function rack(q,n,canopy){
   const len=n*.884,shedH=2.522
   const ok=(x,v,r)=>open(...q.p(x,v),r)
   // Reserve a bay only if its entire width clears paths and obstacles.
   for(let i=0;i<=n;i++)for(let v of [-.75,.75])if(!ok((i-n*.5)*.884,v,.545))return
   q.tile('pave',0,.048,0,len+.871,2.936)
   counts.bays++
   if(canopy){
    for(let i of [-1,1]){
     q.box(0x527168,0,2.429,i*1.342,len+.871,.116,.091)
     q.box(0x6e847a,0,2.517,i*.672,len+.874,.087,1.351)
     for(let x of [-len/2,0,len/2]){
      if(i===-1){
       q.box(metal,x,1.213,-1.13,.095,2.426,.096)
       q.obs(x,-1.131,.122,2.568)
       q.beam(metal,[x,1.855,-1.137],[x,2.449,.827],.061)
      }
      if(i===1)q.box(metal,x,2.44,0,.089,.115,2.695)
     }
    }
    for(let j=0;j<=n*2;j++)q.box(0x586c67,(j-n)*.442,shedH+.054,0,.032,.061,2.731)
    q.ao(0,0,len+2.113,4.166,.073)
   }
   q.tile(0xd9bc80,0,.055,1.158,len+.16,.056)
   for(let i=0;i<n;i++){
    let x=.884*(i+.5-n/2)
    q.tile(0xd8ba7a,x-.44,.054,0,.037,2.282)
    if(rnd()<.149)continue
    const turn=(rnd()-.5)*.139+(rnd()<.172?H:-H)
    const b=q.sub(x+.07*(rnd()-.5),.17*(rnd()-.5),turn)
    const e=rnd()<.462&&props.scooters?.length,kind=e?props.scooters:bikes,s=.931+rnd()*.072
    kit.parts?.parked?.(b,'yards')
    b.geo(kind[floor(rnd()*kind.length)],material,0,.055,0,s,s,s)
    b.cycleStop(-.431,.275,1.255);b.cycleStop(.466,.261,1.289)
    b.ao(0,0,2.611,1.284,.064)
    kit.parts?.end?.()
    if(e)counts.scooters++;else counts.bikes++
   }
   q.tile(0xd8ba7a,len/2,.054,0,.042,2.273)
  }
  for(const b of map.buildings.filter(b=>/^HX-D[1-9]$/.test(b.id))){
   const p=root.sub(b.x,b.z,-b.angle*PI/180+(b.entrySide<0?PI:0))
   for(const s of [-1,1]){
    rack(p.sub(s*11.551,b.depth/2+2.221),8,s<0||b.entrySide<0)
    // Paved strip below the bottom corridor and a narrow break by the door.
    p.tile('pave',s*(b.width/4+2.064),.019,b.depth/2-.244,b.width/2-4.124,2.883)
   }
  }
  const court=root.sub(-11,-603,28*PI/180)
  for(let j=0;j<9;j++){
   const u=-30.5+j*7.688,v=-18.314-.452*rnd()
   const [x,z]=court.p(u,v)
   if(!open(x,z,1.361))continue
   tree(court,u,v,6.981+rnd()*2.69,j%2);counts.trees++
   for(let i of [-1,0,1])shrub(court,u+1.023*i,v-.574,.815,.816,3.15*rnd())
  }
  for(let j=0;j<42;j++){
   const u=rnd()*242-155,v=-693+rnd()*79
   if(!open(u,v,2.86))continue
   if(env.plant(j%2,u,v,7.421+2.667*rnd()))counts.trees++
  }
  seed=state
  kit.hexilife=counts
 }
 riversideBays()
 // Two pockets at the outer wedge, then a few vehicles in the recess
 // between the service block and the sprint lanes. Keep crossings clear.
 function sportsBays(){
  if(!map.buildings.some(b=>b.id==='NS-GYM'))return
  let n=861234
  const roll=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  const {scooters}=props
  const helmet=new T.SphereGeometry(1,10,7)
  let bicycles=0,electric=0
  function group(x,z,turn,y,count,pitch){
   const p=root.sub(x,z,turn)
   const span=count*pitch
   p.tile(0xd7b262,0,y+.009,1.121,span,.053)
   for(const s of [-1,1])p.tile(0xdebb6d,s*span/2,y+.009,.014,.057,2.261)
   for(let i=0;i<count;i++){
    const u=(i+.5-count*.5)*pitch
    if(roll()<.081)continue
    const v=roll()*.213-.095,a=(roll()-.5)*.18,back=roll()<.19?PI:0
    const q=p.sub(u+(roll()-.5)*.094,v,back-H+a)
    const scale=.914+roll()*.108,bike=roll()<.298
    if(bike)bicycles++
    else electric++
    const shape=bike?bikes[floor(roll()*3)]:scooters[floor(roll()*scooters.length)]
    kit.parts?.parked?.(q,'yards')
    q.geo(shape,material,0,y,0,scale,scale,scale)
    q.cycleStop(-.471,.272,1.288);q.cycleStop(.399,.256,1.346)
    q.ao(0,0,2.66,1.413,y+.01)
    q.ao(-.412,0,.938,.821,y+.01)
    if(!bike&&roll()<.515){
     const dx=roll()>.746?.603:-.206,cap=onRack(q,dx,(dx>0?.691:.739)*scale+y)
     detail(true)
     cap(helmet,[0x31373b,0xdbb8af,0xd1e1eb,0xf0eedb,0xe6983c][floor(roll()*5)],dx,.126,.002,.152,.141,.147)
     cap(helmet,0x3e4952,dx+.101,.122,.002,.084,.08,.132)
     cap(null,0x343539,dx-.016,.012,.002,.216,.028,.227)
     detail(false)
    }
    kit.parts?.end?.()
   }
  }
  root.box(0xaeaea3,118.691,.049,596.07,8.616,.102,3.965)
  root.box(0xaeaea3,148.632,.048,596.153,12.119,.104,3.758)
  for(const [x,w]of [[118.691,8.616],[148.632,12.119]]){
   const lane=root.sub(x,596.122,0)
   kit.grounds?.push({poly:[[-w/2,-1.791],[w/2,-1.791],[w/2,1.792],[-w/2,1.792]].map(t=>lane.p(...t)),height:.1})
  }
  group(118.367,596.312,PI,.106,9,.839)
  group(145.708,596.693,PI,.111,6,.813)
  group(151.664,596.721,PI,.111,5,.847)
  group(146.069,652.433,-H,.117,5,.844)
  group(146.018,647.994,-H,.117,4,.877)
  group(159.846,644.381,0,.117,5,.858)
  group(144.608,723.82,H,.116,5,.858)
  group(120.168,777.732,0,.111,6,.849)
  kit.sportsBays={bicycles,electric}
  if(!map.buildings.some(b=>b.id==='NS-HIGHBASE-1'&&b.annex))return
  // West parking line and a separate short return along the tower corner.
  group(128.688,522.687,H,.077,13,.887)
  group(129.057,551.725,H,.077,6,.871)
  group(143.651,551.083,H,.078,5,.849)
  kit.sixBays={bicycles:bicycles-kit.sportsBays.bicycles,electric:electric-kit.sportsBays.electric}
  const edge=root.sub(138.54,573.12)
  edge.box(0xaaa99d,0,.041,0,13.11,.274,5.83)
  edge.box('earth',0,.179,0,12.86,.089,5.59)
  for(const s of [-1,1]){
   edge.box(0xc8c7ba,0,.176,2.806*s,13.194,.223,.216)
   edge.box(0xc8c7ba,6.461*s,.169,0,.237,.23,5.677)
  }
  function row(p,u,z,len,a=0){
   const n=Math.ceil(len/.578)
   for(let j=0;j<=n;j++){
    const q=p.sub(u,z,a).sub(len*(j/n-.5),0)
    const r=roll()
    const k=r<.45?0x632837:r<.78?0x72343c:0x57333a
    const h=.472+roll()*.028
    q.geo(hedge,green,0,.496,0,.551,h,.538,r,k)
    q.ao(0,0,1.766,1.673,.232);q.obs(0,0,.364,.964,0,'hedge')
    detail(true)
    q.geo(accent,leaves,0,.489,0,.559,h,.551,r,k)
    detail(false)
   }
  }
  for(const s of [-1,1]){
   row(edge,0,2.231*s,11.898)
   row(edge,s*5.886,0,4.171,H)
  }
  for(const [x,z,h]of [[-4.3,.4,.948],[-2.7,.5,1.287],[-1.4,-.394,.745],[.8,.59,.826],[3.941,.163,1.296]]){
   const k=roll()>.42?0x556937:0x50703a
   edge.geo(hedge,green,x,.232+h*.39,z,h*.77,h*.624,h*.765,0,k)
   detail(true)
   edge.geo(accent,leaves,x,.237+h*.39,z,h*.78,h*.617,h*.766,0,k)
   detail(false)
  }
  const elm=roundTrees(kit,env,true)
  elm(140.194,572.936,6.112,.926,1,1.34,0xb6c996,.22)
 }
 sportsBays()
 // Four tower entrances share one asphalt apron. Keep the walking lines
 // across it open, with parking constrained to the shoulders of the aisle.
 function commons(){
  const courtyard=map.plazas.find(p=>p.id==='NS-D-APRON')
  if(!courtyard)return
  let seed=711971
  const roll=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const {scooters}=props
  const Y=.079,g=.117,lightSteel=0xb8bcba,pair=[-1,1]
  const shell=new T.SphereGeometry(1,9,6)
  const survey={electric:0,bikes:0,rows:0,stands:0}
  function grade(m,poly,y){
   root.poly(m,poly,y)
   kit.grounds.push({poly,height:y})
  }
  grade('road',courtyard.poly,Y)
  for(const [x,z,a,w,d,len]of [[71.652,994,H,8.912,7.51,13.56],[118.48,994,-H,8.722,7.62,12.312],[108.226,1046.12,PI,9.173,4.72,4.75]]){
   const f=root.sub(x,z,a)
   const poly=[[w/2,0],[w/2,d],[3.391,d],[3.391,len],[-3.391,len],[-3.391,d],[-w/2,d],[-w/2,0]].map(t=>f.p(...t))
   grade('pave',poly,g)
   f.tile(0xb0afa7,0,g+.001,d*.5,w-.106,d-.111)
   for(let l of pair){
    f.tile(0x777877,l*3.282,g+.005,len*.5,.111,len)
    f.tile(0xb8b6ac,l*(w/2-.102),g+.005,d*.5,.162,d)
   }
   detail(true)
   for(let j=0;j<len;j+=.784)f.tile(0x989a95,0,g+.003,j+.068,j<d?w:6.729,.012)
   for(let j=-5;j<=5;j++)f.tile(0x989a95,.649*j,g+.003,len*.5,.009,len)
   detail(false)
  }
  function park(f,kind,rotation){
   const q=f.sub(0,0,rotation)
   const scale=.927+.109*roll(),ride=kind<0?bikes[floor(roll()*3)]:scooters[kind]
   kit.parts?.parked?.(q,'yards')
   q.geo(ride,material,0,Y+.002,0,scale,scale,scale)
   q.cycleStop(-.482,.252,1.23);q.cycleStop(.417,.256,1.348)
   q.ao(0,0,2.971,1.539,Y+.008)
   if(kind<0){kit.parts?.end?.();survey.bikes++;return}
   survey.electric++
   q.ao(.504,0,.947,.703,Y+.009)
   q.ao(-.504,0,.853,.742,Y+.009)
   const r=roll()
   if(r>.42){
    const x=r>.93?.599:-.216,cap=onRack(q,x,(r>.93?.691:.739)*scale+Y+.002)
    detail(true)
    cap(shell,[0xe4e2d7,0x719cbb,0xd8b1ad,0xe3b246,0x52474a,0x8ea08a][floor(roll()*6)],x,.126,.004,.158,.139,.148)
    cap(shell,0x404348,x+.101,.122,0,.084,.071,.132)
    cap(null,0x303439,x-.023,.011,0,.225,.024,.237)
    detail(false)
   }
   kit.parts?.end?.()
  }
  function pick(k){return k<.124?-1:k<.341?0:k<.47?1:k<.593?2:k<.746?3:k<.846?4:k<.942?5:6}
  function row(x,z,count,a=H,s=1,p=.863,rate=.917,model=-2){
   const f=root.sub(x,z,a),len=count*p
   survey.rows++
   for(let d of pair)f.tile(0xd0a645,0,Y+.004,1.083*d,len,.054)
   detail(true)
   for(let j=0;j<=count;j++)f.tile(0xc5a35b,j*p-len*.5,Y+.004,0,.038,2.183)
   detail(false)
   for(let j=0;j<count;j++){
    if(roll()>rate)continue
    const u=(j+.5)*p-len/2
    const q=f.sub(u+.077*(roll()-.5),.219*(roll()-.5),H*s+(roll()-.5)*.239)
    park(q,model===-2?pick(roll()):model,roll()>.881?PI:0)
   }
  }
  for(let i=0;i<6;i++){
   const x=[73.987,77.452,80.101,84.38,90.474,93.919][i]
   for(let s of pair){
    const n=i<3?12:i===3?13:i===4?16:14
    row(x,994+s*(4.589+n*.43),n,H,i%2?1:-1,.863,i===5?.78:.904)
   }
  }
  // The smaller eastern clusters run along the grass, outside the gate.
  row(104.844,981.723,16,H,1,.872)
  row(104.844,1004.444,14,H,1,.872)
  row(107.11,1016.627,9,H-.392,-1,.848)
  for(let i=0;i<2;i++){
   row(91.76+i*2.667,1020.984,19,H,i?1:-1)
   row(82.502,1036.837+i*2.804,7,0,i?-1:1)
  }
  row(96.619,1043.997,10,0,-1,.881,.821)
  // Keep ten marked bays and their occupants clear of the 14 east service door.
  const service=kit.floorPlans?.buildings?.find(b=>b.id==='NS-COMMON-S')?.entrances.some(e=>e.endWall)
  row(service?117.426:118.95,1043.986,10,0,-1,service?.841:.886,.833)
  row(123.609,1024.324,16,0,1,.874)
  row(89.787,970.082,10,H,-1,.871)
  row(104.029,953.812,20,H,-1,.854)
  row(93.35,960.783,27,H,1,.838)
  row(86.197,955.892,15,H,-1,.85)
  row(87.873,986.965,6,H,1,.856,.774,5)
  row(88.031,1001.766,6,H,-1,.851,.737,5)
  // STREET60 shows the fire lane on the south side of No. 5. The text
  // reads from the canteen towards the stair. Leave the entire box free.
  function laneMark(){
   const paint=0xe4b539,t=.057,q=root.sub(19.821,931,-H)
   for(const s of pair){
    q.tile(paint,2.884*s,t,0,.109,3.714)
    q.tile(paint,0,t,1.818*s,5.876,.111)
   }
   q.art('南山消防车道字',0,t+.002,0,5.247,3.249,ctx=>{
    for(const [j,run]of ['消防车道','禁止占用'].entries()){
     for(let i=0;i<4;i++)type(ctx,run[i],32+64*i,j*122+64,54,'#ebb83d')
    }
   },0,'消防车道 禁止占用',-H)
   const left=22.377,right=74.383,half=(left+right)*.5,span=right-left
   root.tile(paint,half,t,928.085,span,.108)
   root.tile(paint,50.378,t,933.944,48.01,.108)
   root.tile(0xd4a848,half,t,930.952,span,.093)
   root.tile(0xebb63e,left,t,929.538,.11,3.031)
   root.tile(0xe4b757,right,t,929.538,.11,3.031)
   // Buff tactile strip between the lane and its adjacent paved pocket.
   root.tile(0xd1ae67,44.032,.061,935.477,57.832,.343)
   // The companion bay turns out of the fire lane along the southern
   // planted edge. Round the entry behind the two mature shade trees.
   const asphalt=.051,ink=.066,tone=0xd8ab41
   const edge=[[20.595,934.21],[21.158,935.7],[21.245,938.54],[21.744,940.661],
    [23.319,943.113],[26.711,945.23],[29.864,945.887],[65.385,945.887],
    [67.876,944.875],[69.217,942.39],[69.217,938.217],[30.288,938.217],
    [28.15,937.912],[26.782,936.51],[26.31,934.21]]
   grade('road',edge,asphalt)
   root.curb(edge,.125,.114,'stone',.082)
   const paintLine=(a,b,width=.086,h=ink)=>{
    const [x,z]=a,[X,Z]=b
    root.tile(tone,(x+X)*.5,h,(z+Z)*.5,hypot(Z-z,X-x)+.019,width,atan2(z-Z,X-x))
   }
   const rim=[[21.104,934.448],[21.536,935.712],[21.633,938.505],[22.129,940.468],
    [23.655,942.833],[26.797,944.869],[29.92,945.49],[65.311,945.49],
    [67.619,944.548],[68.881,942.24],[68.882,938.568],[30.248,938.568],
    [27.97,938.259],[26.426,936.71],[25.954,934.448]]
   for(let j=1;j<rim.length;j++)paintLine(rim[j-1],rim[j])
   for(let x of [32.469,48.524,64.58])paintLine([x,938.594],[x,945.45])
   for(const x of [32.469,48.524]){
    paintLine([x,938.643],[x+16.051,945.442],.091,ink+.001)
    paintLine([x,945.441],[x+16.051,938.643],.091,ink+.001)
   }
   // The lamp heads lean towards the lane. They stand in the verge,
   // away from the dormitory door and the turning head.
   for(const [x,z,a]of [[29.863,927.174,0],[46.583,927.274,0],[31.262,936.629,PI]]){
    const m=root.sub(x,z,a)
    m.cyl(0x535858,0,2.766,0,.052,.084,5.482,10)
    m.cyl(0x3d4545,0,.246,0,.119,.125,.44,10)
    const curve=t=>[0,5.491+Math.sin(t)*1.233,1.04*(1-Math.cos(t))]
    for(let j=0;j<9;j++)m.beam(0x5b6360,curve(j*H/9),curve((j+1)*H/9),.091)
    m.box(0x585b58,0,6.714,1.316,.227,.091,.834)
    m.box(env.glowMat,0,6.663,1.339,.172,.045,.697)
    kit.lamps?.push(x,6.618,z+cos(a)*1.34)
    m.obs(0,0,.119,6.592)
    m.ao(0,0,1.147,1.213,.042)
   }
   detail(true)
   for(let s of [-.121,-.038,.038,.121])root.tile(0xd9b66e,44.032,.073,935.477+s,57.812,.028)
   for(let x of [16.11,28.579,45.601,61.004]){
    root.disc(0x3b3d3e,x,.043,932.596,.302)
    root.disc(0x716e64,x,.047,932.596,.267)
    for(let k=-2;k<=2;k++)root.tile(0x515251,x,.052,932.596+.083*k,.398-.023*k*k,.027)
   }
   detail(false)
  }
  laneMark()
  // Do not park on the north mouth of the crossing or the stair landing.
  grade('pave',[[75.79,917.107],[99.39,917.107],[101.949,920.423],[101.949,926.869],[75.79,926.869]],Y)
  root.curb([[75.793,926.944],[94.381,926.944]],.133,.143,'stone',.086)
  root.curb([[75.911,922.378],[90.388,922.378]],.126,.133,'stone',.085)
  const prior=seed
  row(85.793,925.257,21,0,1,.873,.891)
  seed=prior
  // A curved parking strip turns into the zebra crossing between the old
  // and new residences. Offset the second line along the same centre.
  const cx=78,cz=950.547
  for(let k=0;k<2;k++){
   const r=[8.18,11.794][k],n=[13,19][k]
   for(let j=0;j<n;j++){
    const t=1.433*(j+.45)/n+.087
    const f=root.sub(cx+r*cos(t),cz-r*sin(t),t)
    if(roll()>.114)park(f,pick(roll()),(k?PI:0)+(roll()-.5)*.25)
    for(let s of pair)f.tile(0xd6ad5b,s*1.054,Y+.006,0,.059,1.455*(r+s*1.05)/n)
   }
  }
  function barrier(x,z,len,a){
   // Tubular crowd barriers capture the shallow zigzag feet in the view
   // toward the west portico. Leave the paved entrance entirely clear.
   const n=Math.round(len/2.221),step=len/n
   const f=root.sub(x,z,a)
   detail(true)
   for(let i=0;i<n;i++){
    const p=f.sub((i-(n-1)/2)*step,0,(roll()-.5)*.114)
    for(const s of pair){
     const u=s*(step/2-.099)
     p.box(lightSteel,u,.591,0,.038,.867,.041)
     p.beam(lightSteel,[u,.997,0],[u-.131*s,1.106,0],.042)
     p.box(steelFoot,u,.126,0,.049,.062,.467)
    }
    for(const h of [.327,1.102])p.box(lightSteel,0,h,0,h<.4?step-.156:step-.429,.042,.044)
    for(let j=-4;j<=4;j++)p.box(lightSteel,j*(step-.48)*.104,.729,0,.021,.736,.019)
    for(let j=-1;j<=1;j++)p.obs(j*step*.316,0,.357,1.152)
    survey.stands++
   }
   detail(false)
  }
  const steelFoot=0x767b7e
  for(let d of pair){
   barrier(81.256,994+3.882*d,13.611,0)
   barrier(95.425,994+11.833*d,13.973,H)
   barrier(104.367,d>0?1012.175:974.026,2.198,0)
  }
  barrier(87.221,1030.392,5.712,0)
  function cone(x,z){
   const p=root.sub(x,z,roll())
   p.box(0x272c2d,0,Y+.039,0,.403,.078,.403)
   p.cyl(0xac4b53,0,Y+.392,0,.056,.169,.659,10)
   for(let i=0;i<=2;i++)p.cyl(0xdadccd,0,Y+.205+i*.194,0,.139-i*.032,.156-i*.032,.097,10)
   p.cyl(0x3e484b,0,Y+.748,0,.047,.071,.144,10)
   p.obs(0,0,.179,.941)
   p.ao(0,0,1.247,.991,Y+.01)
  }
  for(let v of [991.552,996.55])cone(93.11,v)
  for(let v of [991.574,993.265,995.011,996.615])cone(106.215,v)
  // Perforated locker shelter attached to the east end of No. 12.
  const s=root.sub(84.65,1024,H)
  s.box(0x4d5355,0,3.193,1.06,12.848,.181,3.434)
  s.box(0x989b98,0,3.307,1.06,12.942,.087,3.436)
  // Preserve all ninety compartments and the measured roof. Frame the
  // end entrance instead of running a locker and post through its axis.
  const split=kit.floorPlans?.buildings?.find(b=>b.id==='NS-RISE-C')?.entrances.some(e=>e.endWall)
  const posts=split?[-6.056,-3.768,-1.612,1.236,3.556,6.056]:[-6.056,-3.028,0,3.028,6.056]
  for(const u of posts){
   s.box(lightSteel,u,1.624,2.631,.067,3.214,.072)
   s.box(0x828988,u,3.02,1.097,.091,.173,3.12)
   s.obs(u,2.631,.086,3.294)
  }
  const pitch=split?.648:.763,span=1.256,axis=-.186
  if(split){
   for(const side of [-1,1]){
    const length=(side<0?7:8)*pitch
    s.box(0x606968,axis+side*(span+length/2),1.292,.071,length,2.427,.783)
   }
  }else s.box(0x606968,0,1.292,.071,11.535,2.427,.783)
  for(let i=-7;i<=7;i++){
   const u=split?axis+(i<0?-span:span)+(i+.5)*pitch:i*.763
   s.obs(u,.097,pitch*.535,2.544)
   for(let j=0;j<6;j++){
    const y=.379+j*.369
    s.box(i%3===0&&j===4?0xb9aa83:0x969d99,u,y,.485,pitch-.024,.351,.074)
    s.box(0x444949,u+.143,y+.021,.53,.132,.142,.022)
    s.box(0xd4d4c8,u-.157,y+.103,.53,.211,.046,.025)
   }
  }
  s.tile('stone',0,g,1.147,12.486,3.482)
  root.tile('stone',85.454,g,964.411,2.932,3.146)
  for(let j=0;j<8;j++)root.tile(0xe2dfd3,95.313+j*.824,.055,931.022,.458,6.37)
  // Slender bent lampposts set outside the aisle.
  for(const [x,z,a]of [[106.857,985,PI],[106.94,1007.426,PI],[87.939,1018.137,0],[85.448,958.609,0],[95.499,950.969,0],[114.968,1033.65,H]]){
   const p=root.sub(x,z,a)
   p.cyl(slate,0,3.612,0,.057,.106,7.13,9)
   p.cyl(0x586262,0,.277,0,.138,.162,.392)
   const at=t=>[1.045*(1-cos(t)),7.121+1.045*sin(t),0]
   for(let j=0;j<11;j++)p.beam(0x454949,at(j*H/11),at((j+1)*H/11),.086)
   p.box(0x414545,1.37,8.166,0,.891,.109,.361)
   p.box(env.glowMat,1.371,8.117,0,.842,.066,.299)
   const [lx,lz]=p.p(1.37,0)
   kit.lamps?.push(lx,8.037,lz)
   if(env.spill)p.tile(env.spill,1.392,.1,0,12,12)
   p.ao(0,0,1.936,1.859,.101)
   p.obs(0,0,.123,7.19)
  }
  root.curb([[106.46,975],[106.46,990.62],[118,990.62]],.143,.131,'stone',.099)
  root.curb([[118,997.38],[106.46,997.38],[106.46,1010.79],[107.56,1014.53],[111.2,1018.93],[119.14,1022.07],[128.7,1022.07]],.134,.143,'stone',.099)
  root.curb([[83.91,961.54],[83.91,950.52],[83.4,946.71],[81.75,943.02],[79.5,940.81],[74,938.93],[68,938.93]],.13,.127,'stone',.093)
  // Restore the two garden exits at the east community wing. Leave a
  // clear line through both the hedge row and the groups round the trees.
  // Bend the northern approach away from its original trunk.
  const exits=kit.floorPlans?.buildings?.find(b=>b.id==='NS-COMMON-E')?.entrances?.filter(
   e=>!e.existing&&abs(e.c[0]-118)<.06&&e.v[0]>.999)||[]
  function gardenShrub(x,z,w,h,a){
   if(x>108&&x<118)for(const e of exits){
    const bend=e.c[1]<990?min(.686,max(0,115.58-x)*.32):0
    const axis=e.c[1]-bend,t=z-axis
    if(abs(t)>=1.205+w*1.42)continue
    // Keep the same specimen, colour and draw order. Allow for the
    // swept leaves as well as the solid core and the exposed tread.
    w*=.864
    z=axis+(t<0?-1:1)*(1.205+w*1.42+abs(t)*.192)
    break
   }
   shrub(root,x,z,w,h,a)
   return z
  }
  for(let [x,z,h] of [[114.151,1001.825,6.618],[112.362,1006.754,7.424],[116.255,1011.137,8.381],
    [114.372,985.673,7.922],[112.288,981.277,6.114],[121.967,1015.562,8.214],
    [81.033,950.311,5.248],[77.093,944.011,6.222],[71.285,941.116,7.24]]){
   env.plant(h>7?1:0,x,z,h,true)
   for(let i=0;i<8;i++){
    const r=roll()*1.657,t=roll()*2*PI
    gardenShrub(x+r*cos(t),z+r*sin(t),.537+roll()*.584,.419+roll()*.795,t)
   }
  }
  for(let j=0;j<40;j++){
   const z=976.328+j
   if(abs(z-994)<5.435)continue
   const x=z<1010?116.72-roll()*.885:116+(z-1010)*1.888
   const bed=gardenShrub(x,z,.724+roll()*.546,.679+roll()*.862,j*.881)
   if(j%2)kit.flowers?.flower?.(x-.917,.224,bed,j,.988,.792,false,0x657538,j%3?0xd49a97:0xdfdcd2)
  }
  // The east–west lane has poured panels with narrow saw cuts, tree pits
  // and a yellow bicycle line along one side. Its centre is kept open.
  function marketLane(){
   const paving=makeSurface('stone',0xbdb5a5,3.51,'生活街 · 混凝土板',`
vec2 p=sxP.xz/vec2(4.516,3.903);
vec2 d=abs(fract(p+.5)-.5)*vec2(4.516,3.903);
float sampleSize=max(fwidth(sxP.x),fwidth(sxP.z));
float seam=1.-smoothstep(.004,.009+sampleSize*.7,min(d.x,d.y));
float pitch=fract(sin(dot(floor(p),vec2(17.43,42.06)))*41612.);
vec3 base=diffuseColor.rgb;
diffuseColor.rgb=(.18*diffuse + .711*base)*(.941+.114*pitch);
diffuseColor.rgb*=1.-.481*seam/(1.+sampleSize*8.);
`)
   const tiles=makeSurface('concrete',0x9d5146,1.68,'生活街 · 陶砖',`
vec2 p=sxP.xz/vec2(.307,.147);p.x+=.5*mod(floor(p.y),2.);
vec2 d=abs(fract(p+.5)-.5)*vec2(.307,.147);
float pixel=max(fwidth(sxP.x),fwidth(sxP.z));
float seam=1.-smoothstep(.002,.005+pixel*.43,min(d.x,d.y));
float a=fract(sin(dot(floor(p),vec2(12.93,57.056)))*41539.);
diffuseColor.rgb=(diffuse*.31+diffuseColor.rgb*.71)*(.93+.157*a)*(1.-.452*seam/(1.+pixel*23.));
`)
   const slab=(m,x1,z1,x2,z2,y)=>grade(m,[[x1,z1],[x2,z1],[x2,z2],[x1,z2]],y)
   const canopy=roundTrees(kit,env,true)
   const ground=.062,walk=.122,brick=.118
   slab(paving,18.5,884.074,252.39,891.926,ground)
   for(const [a,b]of [[25,53.76],[68.02,96.54],[134.7,158.36],[172.11,194.5],[211.85,229.95],[241.52,251.87]]){
    const len=b-a
    root.tile(0xd3ac4d,(a+b)/2,ground+.004,889.653,len,.087)
    for(let i=0;i<len-.5;i+=2.659)root.tile(0xd8d5c9,a+i,ground+.003,890.763,.096,2.126)
    for(let z of [883.961,892.017])root.curb([[a,z],[b,z]],.17,.137,0x817e71,.074)
   }
   for(const b of map.buildings){
    if(!b.groundUses)continue
    const c=b.x,z=b.z+b.depth*.5,h=b.width/2
    const lane=b.id==='NS-D2'||b.id==='NS-D5'
    const l=c-h+1.046,r=b.groundUses[1].length?c+h-1.022:c+4.273,end=lane?884.092:z+(b.id==='NS-D6'?12.707:10.52)
    slab('stone',l,z+.009,r,end,walk)
    detail(true)
    for(let x=l+.371;x<=r-.201;x+=1.06){
     root.tile(0x797c7c,x,walk+.001,end-(end-z)*.5,.009,end-z-.122)
    }
    for(let v=z+.907;v<end;v+=.917)root.tile(0x797c78,(l+r)/2,walk+.002,v,r-l-.032,.011)
    detail(false)
    if(lane){
     const d=(b.id==='NS-D2'?74.938:181.899)
     slab(tiles,d-5.263,878.856,d+5.398,883.899,walk+.009)
     const table=(x,z,angle)=>{
      const p=root.sub(x,z,angle)
      p.cyl(0x7c5143,0,.939,0,.628,.633,.083,20)
      p.cyl(0x424747,0,.917,0,.665,.665,.066,20)
      p.cyl(slate,0,.539,0,.074,.092,.796)
      p.cyl(0x484843,0,.173,0,.371,.39,.091)
      p.ao(0,0,2.738,2.427,.151)
      if(x<d){
       const tea=(u,v,c)=>{
        p.cyl(c,u,1.068,v,.054,.042,.179)
        p.cyl(0xf8eee0,u,1.165,v,.059,.058,.018)
        p.cyl(0x43545c,u-.023,1.237,v,.0075,.0075,.15,6)
        p.cyl(0xdcdbb7,u,1.047,v,.051,.047,.058)
       }
       tea(.214,.247,0xc68e51)
       tea(-.112,-.331,0x885741)
       p.box(0x333933,.196,.99,-.236,.084,.015,.153,-.4)
       p.box(0x607991,.196,.999,-.236,.079,.006,.139,-.4)
       p.box(0x648379,-.214,1.006,.118,.231,.049,.289,.276)
       p.box(0xe9e4cb,-.213,1.007,.116,.228,.038,.291,.276)
       p.box(0xded9cd,-.214,1.033,.023,.111,.005,.023,.276)
      }
      p.obs(0,0,.54,1.027)
      for(let j=0;j<4;j++){
       const dir=j*H+roll()*.15
       const s=p.sub(1.084*sin(dir),1.084*cos(dir),dir+.261*(roll()-.5))
       s.box(0x684636,0,.572,0,.413,.047,.424)
       for(let t of pair){
        s.beam(metal,[.195*t,.148,.216],[.195*t,1.017,.223],.026)
        s.beam(metal,[.195*t,.148,-.232],[.195*t,.543,-.161],.031)
        s.box(metal,.195*t,.539,.025,.029,.027,.422)
       }
       for(let k=0;k<3;k++)s.box(0x7a5544,0,.793+.081*k,.222,.439,.064,.046)
       s.obs(0,0,.269,1.062)
       s.ao(0,0,1.118,.961,.152)
      }
     }
     table(d-2.72,881.446,.273)
     table(d+2.17,880.877,-.376)
    }else for(let s of [-1,1]){
     const x=s<0?l+.476:r-.462
     canopy(x,end-1.74,8.481,.93,s<0?0:1,roll()*PI,0xf3f2df,walk)
     root.disc('earth',x,walk+.009,end-1.74,.482)
    }
   }
   // A raised brick apron and intermittent parking replace the turf
   // directly below the shade trees, with open cut-throughs at each door.
   for(const [l,r]of [[21.4,110.3],[124.7,197.812],[208.93,250.2]]){
    slab('pave',l,891.961,r,894.486,brick)
   }
   slab(tiles,80.914,892.042,101.865,898.193,brick+.011)
   slab(tiles,138.929,892.042,158.417,896.727,brick+.011)
   for(let [sign,z]of [[1,882.215],[-1,893.727]]){
    for(const [i,x]of [23.79,30.121,36.839,43.439,50.031,56.891,66.498,75.424,82.367,89.437,96.172,102.736,109.532,
     127.184,134.373,141.441,148.116,155.325,160.482,169.761,177.654,184.411,191.672,197.735,
     209.84,216.531,223.763,230.011,239.118,246.279].entries()){
     let X=x+.271*(roll()-.5),Z=z+.263*(roll()-.5)
     if(sign===1&&(abs(X-75)<5.673||abs(X-182)<5.914))continue
     if(sign<0&&(abs(X-62.6)<4.63||abs(X-163.1)<4.38||abs(X-232.2)<4.32))continue
     if(!env.clear(X,Z,.877))continue
     const p=root.sub(X,Z)
     const h=9.871+roll()*2.783,crown=.937+.197*roll()
     const a=sign>0?0:PI
     const k=i%2
     canopy(X,Z,h,crown,k,a+roll()*.43,[0xf2f0dd,0xbee0ad,0xd5e5b8,0xbad9a6][floor(roll()*4)],.089)
     p.tile('earth',0,.135,0,1.414,1.371)
     for(let s of pair){
      p.box(0x767b71,0,.13,s*.711,1.548,.116,.083)
      p.box(0x899182,s*.717,.13,0,.083,.11,1.378)
     }
     for(let i=0;i<9;i++){
      const t=i*PI*2/9
      shrub(p,.493*cos(t),.504*sin(t),.311+roll()*.162,.203+roll()*.126,t)
     }
     p.ao(0,0,2.943,2.694,.139)
    }
   }
   // Recess the posts into the pavement edge, off the sight line
   // between the road and every building entrance.
   for(const [x,z]of [[33.751,883.424],[70.775,883.441],[105.811,883.611],
    [143.825,883.321],[179.191,883.571],[211.792,883.513],[245.2,883.447]]){
    const p=root.sub(x,z)
    p.cyl(0x445157,0,2.746,0,.043,.083,5.303,10)
    p.cyl(0x657476,0,.361,0,.087,.159,.576,10)
    p.beam(0x354247,[0,5.122,0],[0,5.54,.776],.065)
    p.box(0x495958,0,5.529,1.038,.376,.113,.884)
    p.box(env.glowMat,0,5.458,1.039,.33,.046,.811)
    p.ao(0,0,1.092,.922,.146)
    p.obs(0,0,.141,5.655)
    kit.lamps?.push(x,5.416,z+1.039)
    if(env.spill)p.tile(env.spill,0,.128,2.462,9.353,10.723)
   }
   for(const x of [31.639,76.254,103.945,149.753,184.01,218.382]){
    for(let j=0;j<4;j++){
     const X=x+j*.814,Z=890.859
     const f=root.sub(X,Z,H-.177+.277*roll())
     const s=.947+.06*roll()
     kit.parts?.parked?.(f,'yards')
     f.geo(bikes[j===3?0:2],material,0,ground+.001,0,s,s,s)
     f.cycleStop(.419,.224,1.181);f.cycleStop(-.45,.236,1.0)
     f.ao(0,0,2.94,1.344,ground+.009)
     kit.parts?.end?.()
    }
   }
   for(const [x,z]of [[95.716,883.39],[135.208,883.198],[217.736,893.906],[33.521,894.233]]){
    for(let s of pair){
     const p=root.sub(x+s*.405,z,roll()*.164)
     const color=s<0?0x3d6652:0x535e62
     p.box(color,0,.596,0,.616,.925,.652)
     p.box(0x263738,0,1.004,-.321,.459,.168,.067)
     p.box(color,0,1.132,0,.682,.108,.719)
     p.box(0xb8beb9,0,.709,-.346,.301,.285,.019)
     p.box(color,0,.714,-.364,.192,.151,.018)
     p.obs(0,0,.399,1.2);p.ao(0,0,1.522,1.411,.148)
    }
   }
  }
  marketLane()
  kit.dormApron=survey
 }
 commons()
 centreGarden(kit,map,env,{Frame,cars,finish,tree,shrub})
 eastGarden(kit,map,env,{base:hedge,body:green,accent,leaves},{...props,vehicle,moped})
 yuanpei(kit,map,env,{base:hedge,body:green,accent,leaves},props)
 // Square inlays and a narrow tramline frame the pedestrian cross.
 for(const row of [-1,1])for(const dir of [-1,1]){
  const mid=root.sub(116.86+dir*9.24,844+row*10.14)
  const w=dir===1?10.758:14.812
  const ash=0x918c83
  for(const d of [-1,1]){
   mid.tile(ash,d*w*.485,.035,0,.102,9.761)
   mid.tile(ash,0,.035,4.84*d,w*.975,.106)
  }
 }
 detail(false)
}

