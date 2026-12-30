// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 2d16f19b267317c1
// Public streets, crosswalks and canal-side paths. Real geometry at eye level,
// grouped into the same spatial instance tiles as the campus.
import * as T from './three.module.js'
import {Frame,plate,type,speed} from './outdoor.js'
import {survey,stops,bound,mainSignal,aspect,walkSurfaces} from './avenues.js'
import {layeredHedge} from './garden.js'
import {transit} from './transit.js'
import {fengze} from './fengze.js'
import {beyond} from './fringe.js'
import {shopfronts} from './shopfronts.js'
const {PI,sin,cos,atan2,abs,min,max,ceil,floor,hypot}=Math
const H=PI/2,ivory=0xe5e2d6,yellow=0xd7a543,ash=0xb3b2a9,iron=0x414849,dark=0x273237,white=0xe5e6de,grey=0x797f7c,steel=0x969e9f
const bulb=new T.SphereGeometry(1,7,5)
const plane=new T.PlaneGeometry(1,1).rotateX(-H)
const leaf=new T.IcosahedronGeometry(1,1)
const roads={CHENGNAN:'城南大道',WY1:'文渊路',WY3:'文渊路',HC:'环城西路',X:'常禧路',CX1:'常禧路',CX3:'常禧路',NS:'南山路',CC:'长城路',HCT:'和畅堂',SY:'山阴路','XJ-S':'西江路'}
const roman={'城南大道':'Chengnan Dadao','文渊路':'Wenyuan Lu','环城西路':'Huancheng Xi Lu','常禧路':'Changxi Lu','南山路':'Nanshan Lu','长城路':'Changcheng Lu','和畅堂':'Hechangtang','山阴路':'Shanyin Lu','西江路':'Xijiang Lu'}
const major=id=>['CHENGNAN','HC','WY1','WY3','SY','SY-N'].includes(id)
const diagonal=new T.PlaneGeometry(1,1)
export function boulevards(kit,map,env){
 const axes=survey(kit,map,env),root=new Frame(kit,0,0,0,env),st=stops(axes)
 const {detail}=kit
 const {base:bed,accent:foliage,body:privet,leaves:leafMat}=layeredHedge(kit)
 const stats={streetLength:0,markedLength:0,streetTrees:0,lightPoles:0,crossings:0,signals:0,streetSigns:0,bridges:0}
 let seed=29607
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function isStop(x,z,pad){
  return st.some(s=>{const u=x-s.x,v=z-s.z;return abs(u*cos(s.a)-v*sin(s.a))<s.length/2+pad&&abs(u*sin(s.a)+v*cos(s.a))<1.81+pad})
 }
 function clearOfGoals(x,z,r){
  return !map.places.some(p=>hypot(x-p.x,z-p.z)<r)
 }
 const med=(points,w,h=1.2)=>map.walls.push({id:'ST-M-'+map.walls.length,type:'median',low:true,points,width:w,ymax:h})
 function pole(p,height,side,paired=false,base=.026){
  kit.parts?.begin?.('lamp',p.x,p.z,p.a,'boulevards')
  stats.lightPoles++
  kit.site?.('道路灯杆',p.p(0,0),base+1.45,.102)
  const h=height+base,k=-side
  p.cyl(dark,0,h/2,0,.05,.103,h,8)
  p.cyl(iron,0,base+.327,0,.103,.188,.657,8)
  p.cyl(0x414848,0,base+.717,0,.116,.12,.071,8)
  const arm=(y,q,L)=>{
   kit.parts?.section?.(q===1?0:1)
   p.beam(dark,[0,y-.44,0],[0,y,k*L*q],.088,.086)
   p.beam(dark,[0,y-.823,0],[0,y-.247,k*L*q*.55],.043,.053)
   p.box(0x2a3436,0,y+.02,k*q*(L+.21),.388,.119,.913)
   p.box(env.glowMat,0,y-.057,k*q*(L+.21),.319,.062,.778)
   let [x,z]=p.p(0,k*q*(L+.21))
   kit.lamps.push(x,y-.17,z)
   p.geo(plane,env.spill,0,base+.087,k*q*(L+1.69),height*1.86,1,height*1.43,0,null,'noshadow')
  }
  arm(h-.117,1,2.21)
  if(paired)arm(h-.117,-1,2.21)
  else if(height>8.4)arm(h-1.69,-1,1.291)
  kit.parts?.section?.(null)
  p.obs(0,0,.146,h);p.ao(0,0,1.607,1.56,base+.065)
  kit.parts?.end?.()
 }
 function tree(p,i,a){
  const x=p.x,z=p.z
  const tall=a.id==='CHENGNAN'||a.id.startsWith('WY')
  const young=a.id==='X',h=(young?4.71:tall?7.51:6.13)+rnd()*(young?1.2:2.33)
  if(env.inBlock(x,z,.933)||env.inRoad(x,z,.286)||!env.clear(x,z,.982)||!clearOfGoals(x,z,2.54)||isStop(x,z,1.67))return
  if(kit.heightAt?.(x,z)>.06)return
  env.plant(young||i%6===1?0:1,x,z,h,true);stats.streetTrees++
  p.tile(0x615744,0,.071,0,1.533,1.493)
  p.ao(0,0,6.17,4.48,.078)
  for(let j of [-1,1]){
   p.box(0x878783,.766*j,.106,0,.097,.114,1.59)
   p.box(0x878783,0,.106,.762*j,1.496,.114,.098)
  }
  detail(true)
  for(let j=0;j<3;j++){
   const q=p.sub(0,0,(i%9)*.49+j*PI*2/3)
   q.beam(0x786851,[0,.124,.637],[0,1.779,.137],.059,.062)
  }
  p.cyl(0x385452,0,1.73,0,.167,.167,.114,8)
  if(!young)for(let k=0;k<6;k++){
   const phi=k*PI/3
   p.geo(leaf,0x414f26,.417*cos(phi),.138,.428*sin(phi),.314,.191,.326,phi)
  }
  detail(false)
 }
 function border(p,a,b,t,y,d,color,ritual=false){
  // Narrow centre barriers are traversable only at a cut or a crossing.
  const pitch=ritual?2.359:2.941,len=b-a,n=ceil(len/pitch)
  if(n<=0)return
  p.box(color,len/2,y+.578,t,len,.078,.089)
  p.box(iron,len/2,y+.136,t,len,.047,.071)
  for(let i=0;i<=n;i++){
   let u=len*i/n
   p.box(dark,u,y+.35,t,.083,.69,.092)
   p.box(0x70716e,u,y+.046,t,.212,.065,.261)
   p.box(0xb8b9b2,u,y+.734,t,.11,.079,.126)
   if(i<n)for(let j=1;j<=5;j++)p.box(color,u+len/n*j/6,y+.36,t,.021,.42,.036)
  }
 }
 function central(A,l,h){
  const {chain,style,band,half,id,at}=A
  if(h-l<.449)return
  for(let k of [-1,1])band(yellow,l,h,k*half,style==='line'?.094:.113,.052)
  if(style==='line')return
  const ribbon=chain(l,h,0)
  const plant=style==='green',beam=style==='beam'
  med(ribbon,plant?half*1.915:beam?.317:.122,plant?.916:beam?.836:.86)
  let dist=0
  for(let j=1;j<ribbon.length;j++){
   let [x,z]=ribbon[j-1],[u,v]=ribbon[j],L=hypot(u-x,v-z)
   const p=new Frame(kit,x,z,atan2(z-v,u-x),env)
   if(plant){
    p.tile('grass',L/2,.098,0,L,2*half-.22)
    p.box(0x4c622f,L/2,.317,0,L,.441,1.802)
    for(let k of [-1,1])p.box(ash,L/2,.159,k*(half-.155),L,.233,.195)
    let N=ceil(L/1.036)
    for(let m=0;m<N;m++){
     const t=L*(m+.5)/N,green=m%17<12
     for(const k of [-1,1])p.geo(bed,privet,t,.471,k*.448,.866,.392+rnd()*.076,.693,rnd()*.317,green?(m%2?0x4c5e31:0x41532a):0x6b322b)
     detail(true)
     for(const k of [-1,1])p.geo(foliage,leafMat,t,.476,k*.471,.814,.449,.66,m*.137,green?(m%2?0x6b813d:0x658235):0x963f31)
     detail(false)
     if(m%6===3){
      const a=rnd()*1.11
      p.geo(bed,privet,t,.671,0,.799,.836,.736,a,0x42542b)
      detail(true)
      p.geo(foliage,leafMat,t,.561,0,.827,.972,.813,a,0x688435)
      detail(false)
     }
    }
   }else if(beam){
    p.box(0xbab9ad,L/2,.457,0,L,.591,.154)
    p.box(0x3b4647,L/2,.767,0,L,.065,.187)
    const n=ceil(L/3.68)
    for(let i=0;i<=n;i++){
     p.box(iron,i*L/n,.44,0,.147,.781,.332)
     p.box(iron,i*L/n,.127,0,.211,.17,.544)
     detail(true)
     p.box(0xcfcaaf,i*L/n,.56,0,.085,.091,.343)
     if(i<n)for(let q of [-1,1])p.box(0x636963,(i+.5)*L/n,.232,q*.081,L/n,.075,.035)
     detail(false)
    }
   }else border(p,0,L,0,.055,0,0x475052)
   dist+=L
  }
  for(let end of [l,h]){
   if(end<=.02||end>=A.len-.02)continue
   const p=at(end,0,end===l?-H:H)
   const r=plant?.94:.34
   p.disc(0xe9c05d,0,.069,0,r,r*1.49)
   p.cyl(0xf4c050,0,.399,0,.188,.251,.679,12)
   p.cyl(0x3b3e39,0,.433,0,.221,.228,.172,12)
   if(plant){
    p.cyl(steel,0,1.117,0,.036,.044,1.764,8)
    p.art('右侧通行',0,1.878,.058,.623,.623,c=>{
     c.fillStyle='#184b88';c.beginPath();c.arc(128,128,125,0,2*PI);c.fill()
     type(c,'↙',128,128,192)
    })
   }
  }
 }
 function bandWall(A,l,h,t,width,height,m,y){
  const p=A.chain(l,h,t)
  for(let i=1;i<p.length;i++)root.beam(m,[p[i-1][0],y,p[i-1][1]],[p[i][0],y,p[i][1]],width,height)
 }
 // The new connection has a surveyed extent only. Show the roadworks, with a
 // continuous footway along each side, no through motor lane or live signals.
 function works(A){
  const {len,w,at,band}=A,l=17.1,r=len-15.83
  for(let k of [-1,1]){
   band('pave',l,r,k*6.423,2.858,.044)
   band(0xdcbf78,l,r,k*6.12,.298,.052)
   bandWall(A,l,r,k*5,.213,.166,ash,.116)
  }
  band(0x968f7b,l,r,0,w*1.971,.043)
  for(let [s,a] of [[l,H],[r,-H]]){
   const t=at(s,0,a)
   for(let i=-3;i<=3;i++){
    const x=i*1.263
    t.box(i%2?0xbd4734:ivory,x,.419,0,1.236,.743,.33)
    t.box(0x434947,x,.103,0,1.249,.124,.619)
    t.box(i%2?white:0xb23420,x,.578,.186,1.201,.093,.051)
    t.box(white,x,1.156,0,.072,.824,.069)
    t.cyl(0xe38a26,x,1.617,0,.07,.083,.157)
   }
   t.box(iron,0,1.226,0,3.793,1.123,.113)
   t.art('长城路道路施工',0,1.226,.079,3.721,1.059,c=>{
    plate(c,'#105478');type(c,'长 城 路 道 路 施 工',128,73,81,'#fff')
    type(c,'注 意 安 全',128,183,72,'#fff')
   })
   t.stop(-4.269,0,4.269,0,.198,1.266)
  }
  for(let s=l+2;s<r;s+=6.148){
   for(const k of [-1,1]){
    const p=at(s,4.276*k)
    p.box(0xdbd7c2,0,.278,0,1.493,.407,.472);p.cyl(0xc14722,0,.844,0,.053,.231,.762)
    p.cyl(white,0,.891,0,.114,.146,.13)
   }
  }
  for(let j=0;j<3;j++){
   const p=at(l+29.6+31.4*j,j%2?-1.43:1.437)
   p.geo(bulb,0x627455,0,.106,0,6.169+j,.892,1.819,.057)
   for(let i=-1;i<=1;i++)p.box(ash,i*2.22,.341,-1.07,2.117,.629,.332)
  }
 }
 function sidewalks(A){
  const {w,bike,walk,id,at,band,lanes,lane,half,shoulder,spans,len}=A
  const arterial=major(id),W=w+bike
  const paint=lanes>0
  if(walk>0){
   // The full street is continuous below the opening masks. Do not paint
   // crossing roadbeds over the parallel kerb faces.
   for(let k of [-1,1]){
    if(bike>.2)band('road',0,len,k*(w+bike*.5),bike+.117,.026)
    // Leave the whole zebra free of the raised bike separator, including
    // the last kerbstone. Preserve the broad pedestrian fan at Nanshan.
    const setback=e=>{
     if(!['cross','junction'].includes(e.k))return 1.481
     if(id==='CHENGNAN'&&k===1&&abs(e.p-1184.23)<1)return 9.976
     // The access from the west and the Hexi gate share a level apron.
     // Join the cuts rather than leaving 94 cm of kerb across the tarmac.
     if(id==='CHENGNAN'&&k===-1&&e.name==='绍兴大学')return 3.86
     return (w>=8.2?2.43:1.72)+.389
    }
    for(let [lo,hi] of spans(k,setback)){
     if(id==='WY1')hi=min(hi,len-13)
     if(id==='WY3')lo=max(lo,13)
     if(hi-lo<.231)continue
     band('pave',lo,hi,k*(W+walk/2),walk+.232,.04)
     bandWall(A,lo,hi,k*(W+.074),.201,.144,'granite',.102)
     if(walk>2.1){
      band('stone',lo,hi,k*(W+walk-.048),.251,.046)
      const t=W+walk*(walk>=3?.69:.488)
      band(0xc0a15c,lo,hi,k*t,.334,.056)
      for(let i of [-1,0,1])band(0xe3bf73,lo,hi,k*t+.093*i,.037,.061)
      if(hi-lo>2){
       for(let j of [lo+.232,hi-.232]){
        const p=at(j,k*t)
        p.tile(0xe0bc74,0,.066,0,.448,.581)
        detail(true)
        for(let x of [-1,0,1])for(let z of [-1,0,1])p.box(0xc9a661,.114*x,.078,.149*z,.062,.018,.063)
        detail(false)
       }
      }
     }
     if(bike>1&&id==='CHENGNAN'){
      // Keep the concrete separator out of the two actual bus pull-ins.
      const cuts=st.filter(b=>b.axis===id&&k>0&&b.s>lo&&b.s<hi).map(b=>b.s).sort((a,b)=>a-b)
      const stretches=[]
      let left=lo
      for(const u of cuts){stretches.push([left,u-20]);left=u+20}
      stretches.push([left,hi])
      for(const [lo,hi] of stretches){
       if(hi-lo<.1)continue
       bandWall(A,lo+.025,hi-.023,k*(w+.163),.251,.128,ash,.094)
       if(hi-lo<=13)continue
       const a=ceil((hi-lo-5)/3.641)
       for(let j=0;j<a;j++){
        const p=at(lo+2.5+(j+.5)*(hi-lo-5)/a,k*(w+.292))
        p.box(0x6b6b54,0,.203,0,(hi-lo-5)/a-.113,.22,.523)
        for(let q of [-1,0,1])p.geo(leaf,0x5b6832,q*(hi-lo-5)/a*.317,.392,0,.928,.213,.371)
       }
      }
     }
     if(paint&&w>3.4)band(ivory,lo,hi,k*(w-shoulder),.136,.052)
     if(hi-lo>24&&lanes&&w>4.8){
      const N=ceil((hi-lo)/37.524)
      for(let i=0;i<N;i++){
       const s=lo+(i+.5)*(hi-lo)/N,q=at(s,k*(W-.211))
       q.tile(0x4f5451,0,.057,0,.724,.339)
       detail(true)
       for(let n=-4;n<=4;n++)q.tile(0x7d8079,n*.074,.061,0,.03,.316)
       detail(false)
       if(bike>1.62||shoulder>1.41){
        const d=bike>1.62?w+bike*.575:w-shoulder*.421
        const b=at(s,k*d,k<0?PI:0)
        if(!isStop(b.x,b.z,5.641))b.art('自行车道',0,.058,0,1.142,1.718,c=>{
         c.lineWidth=14;c.strokeStyle='#deddd0';c.lineJoin='round';c.lineCap='round'
         for(let y of [48,204]){c.beginPath();c.ellipse(128,y,41,31,0,0,2*PI);c.stroke()}
         c.beginPath();c.moveTo(128,204);c.lineTo(91,128);c.lineTo(128,76);c.lineTo(168,131);c.lineTo(128,204)
         c.moveTo(90,128);c.lineTo(168,131);c.moveTo(128,48);c.lineTo(128,78);c.moveTo(82,71);c.lineTo(174,71);c.stroke()
        },-H,'',-H)
       }
      }
     }
    }
   }
  }
  for(const [lo,hi] of spans(0,A.style==='green'?4.31:3.36)){
   if(!paint||hi-lo<.584)continue
   stats.markedLength+=hi-lo
   central(A,lo+.08,hi-.08)
   for(let k of [-1,1])for(let i=1;i<lanes;i++){
    const v=k*(half+i*lane),pitch=8.92
    const run=hi-lo,solid=min(run*.296,17.9)
    for(let a=lo;a<=hi-1.23;a+=pitch){
     const b=min(hi,a+3.88)
     if(k===1&&hi-b<solid||k===-1&&a-lo<solid)continue
     band(ivory,a,b,v,.126,.055)
    }
    if(k===1&&hi<len-.1)band(ivory,hi-solid,hi,v,.151,.057)
    if(k===-1&&lo>.1)band(ivory,lo,lo+solid,v,.151,.057)
   }
  }
  // The white numerals on roadside signs are reconstructed locally, with
  // no vendor map or photograph embedded in the scene.
  if(walk>1.9&&w>3.73)for(let k of [-1,1]){
   for(let [lo,hi]of spans(k,4.671)){
    const pitch=id==='X'?9.942:arterial?9.722:id==='CC'?16.942:12.4
    for(let x=lo+(k>0?4.4:6.71);x<hi-1.626;x+=pitch){
     let p=at(x,k*(W+(walk>3?1.114:walk-.657)))
     if(id==='CC'&&map.avenues?.shops.some(q=>hypot(q.x-p.x,q.z-p.z)<q.w/2+1))continue
     tree(p,floor(x/pitch),A)
    }
    const step=id==='CC'?35.6:arterial?38.3:34.41
    for(let s=lo+(k>0?6.106:18.95);s<hi-3.69;s+=step){
     const p=at(s,k*(W+.589))
     if(isStop(p.x,p.z,2.02)||!env.clear(p.x,p.z,.54)||env.inBlock(p.x,p.z,.463)||!clearOfGoals(p.x,p.z,2.39))continue
     if(env.inRoad(p.x,p.z,.164)||kit.heightAt?.(p.x,p.z)>.09)continue
     pole(p,arterial?9.103:id==='CC'?6.84:7.76,k)
    }
   }
  }
 }
 // One small signal cycle drives all four approaches. Main axis green,
 // amber, clearance, side axis green, amber, clearance, then repeat.
 const phases=[[0xbb2f24,0xe8991f,0x269777],[0xbb2f24,0xe8991f,0x269777]].map(
  cols=>cols.map(c=>new T.MeshStandardMaterial({color:0x1a2322,roughness:.36,emissive:c})))
 const signalFaces=[]
 function updateSignals(t){
  for(let n=0;n<2;n++){
   let lit=aspect(n===1,t)
   phases[n].forEach((m,i)=>m.emissiveIntensity=i===lit?2.863:.025)
  }
  for(let [m,positive,group]of signalFaces)m.visible=(aspect(!group,t)===2)===positive
 }
 const wifi=new Map()
 function pedFace(p,positive,group){
  if(!kit.scene?.isScene||typeof document==='undefined'){
   if(!positive)p.mark('行人灯',0,2.13,.198,.44,.348,'#ff4936','#121412')
   return
  }
  const id=[positive,group].join()
  if(!wifi.has(id)){
   const c=document.createElement('canvas');c.width=112;c.height=768
   const g=c.getContext('2d'),col=positive?'#5be8aa':'#ff4728'
   g.fillStyle='#131614';g.fillRect(0,0,112,768)
   g.shadowColor=col;g.shadowBlur=14;g.fillStyle=col;g.strokeStyle=col;g.lineWidth=7;g.lineCap='round'
   g.beginPath();g.arc(56,31,9,0,PI*2);g.fill()
   g.beginPath();g.moveTo(56,47);g.lineTo(56,79)
   for(let k of [-1,1]){
    g.moveTo(56,51);g.lineTo(56+k*(positive?22:14),positive?61+k*9:77)
    g.moveTo(56,77);g.lineTo(56+k*(positive?20:8),105)
   }
   g.stroke()
   const t=positive?'行人请通行':'行人禁止通行'
   for(let i=0;i<t.length;i++)type(g,t[i],56,186+(i+.5)*(540/t.length),78,col)
   g.shadowBlur=0;g.fillStyle='#05070747'
   for(let j=0;j<768;j+=4)g.fillRect(0,j,112,1)
   const t0=new T.CanvasTexture(c);t0.colorSpace=T.SRGBColorSpace
   const m=new T.MeshBasicMaterial({map:t0,toneMapped:false})
   wifi.set(id,m);signalFaces.push([m,positive,group])
  }
  p.geo(diagonal,wifi.get(id),0,1.63,.199,.453,2.745,1,0,null,'noshadow')
 }
 function pedestrian(p,g){
  p.box(0x30302e,0,1.58,0,.587,3.159,.373)
  p.box(0x212323,0,3.173,0,.681,.085,.584)
  p.box(iron,0,.16,0,.708,.297,.483)
  p.box(iron,0,2.616,.197,.607,.065,.152)
  for(let b of [false,true])pedFace(p,b,g)
  p.obs(0,0,.307,3.25);p.ao(0,0,1.989,1.61,.066)
 }
 function nameboard(p,label){
  if(!roman[label])return
  stats.streetSigns++
  kit.site?.('街道路名牌',p.p(0,0),1.3,.079)
  p.cyl(0x818582,0,1.662,0,.057,.073,3.168,10)
  p.cyl(steel,0,.232,0,.108,.145,.391,10)
  p.box(steel,0,2.927,.093,2.721,.833,.091)
  p.art('路名'+label,0,2.927,.154,2.677,.799,c=>{
   plate(c,'#216294','#eff8ff',6)
   type(c,label.split('').join('  '),128,97,115,'#fdfbf2','"Microsoft YaHei"',700,201)
   type(c,roman[label].toUpperCase(),128,202,46,'#f4f3e8','Arial',700,196)
  },0,label)
  p.obs(0,0,.114,3.321)
 }
 function gantry(A,e,sign,pitch,group){
  const s=sign<0?1:-1, t=e.p+sign*(e.w+4.897),W=A.w+A.bike
  if(t<1||t>A.len-1)return
  // Heads face approaching drivers. Stand behind the crossing, in the verge.
  const p=A.at(t,s*(W+.551),-s*H)
  const L=W*.783
  kit.parts?.begin?.('signal',p.x,p.z,p.a,'boulevards')
  p.cyl(0x606762,0,3.296,0,.111,.189,6.536)
  p.cyl(0x797c77,0,.349,0,.217,.261,.661)
  p.box(0x424a49,-L/2,6.314,0,L+.328,.142,.17)
  p.beam(steel,[0,5.679,0],[-2.628,6.314,0],.105,.126)
  p.box(0x686969,0,2.167,0,.386,.751,.433)
  p.obs(0,0,.19,6.681)
  p.ao(0,0,2.408,2.06,.069)
  const n=A.lanes===3?2:1
  for(let i=0;i<n;i++){
   kit.parts?.section?.(i)
   let x=-L*(i===0?.886:.467)
   p.box(0x353b39,x,5.89,0,1.732,.621,.24)
   p.box(0x1e2528,x,5.894,.111,1.702,.571,.075)
   p.box(0x323536,x,6.178,.172,1.711,.059,.342)
   for(let k=0;k<3;k++){
    const a=x+(k-1)*.534
    p.dial(0x080c0f,a,5.893,.179,.243)
    p.dial(phases[+group][k],a,5.893,.194,.173)
    p.box(iron,a,6.131,.243,.466,.035,.178)
   }
  }
  kit.parts?.end?.()
  stats.signals++
  kit.site?.('交通信号架',p.p(0,0),1.17,.196)
  if(roads[A.id]){
   const pos=A.at(t+sign*5.416,s*(W+1.018),s===1?PI:0)
   if(!isStop(pos.x,pos.z,1.54)&&!env.inBlock(pos.x,pos.z,.625)&&env.clear(pos.x,pos.z,.466)&&clearOfGoals(pos.x,pos.z,1.36))nameboard(pos,roads[A.id])
  }
 }
 function crossing(A,e,k){
  const s=k<0?1:-1,along=e.p+k*e.w
  if(along<1.433||along>A.len-1.432)return
  const W=A.w+A.bike,width=A.w>=8.2?4.86:3.44,p=A.at(along)
  stats.crossings++
  const Z=W-.152,n=floor(Z/.829)
  for(let j=-n;j<=n;j++){
   const d=Z*j/(n+.441)
   p.tile(ivory,0,.067,d,width,.411)
  }
  if(A.id==='WY1'&&k>0&&e.p<30){
   // Fill the kerb-return wedges left by the skew T intersection. Keep
   // paving below the stripe, drop crossing and tactile layers.
   p.poly('road',[[-20.5,-13.977],[-5.089,-14.986],[.083,-10.64],[.083,10.69],[-6.144,14.116],[-20.5,10.69]],.0338)
   p.poly('pave',[[-7.858,-10.514],[.083,-10.511],[3.15,-13.621],[.365,-16.053],[-8.682,-14.72]],.0378)
   p.poly('pave',[[-4.91,10.621],[.11,10.605],[3.14,13.586],[.45,15.774],[-6.67,13.481]],.0378)
  }
  const group=mainSignal(A,e)
  const marked=e.k==='junction'
  const strong=A.id==='CHENGNAN'&&abs(e.p-1184)<2
  const stop=k*(width/2+1.359)
  p.tile(white,stop,.065,s*(A.w*.5+.135),.389,A.w-.446)
  if(strong){
   // Yellow central strip and tall black pedestrian signals visible on the
   // 2026 entrance photograph. The poles stand outside the walking axis.
   p.tile(0xdbba6d,0,.079,0,width+.151,.641)
  }
  for(const side of [-1,1]){
   const q=p.sub(-k*(width*.5+.47),side*(W+.373),side>0?PI:0)
   if(strong)pedestrian(q,group)
   else if(marked&&A.w>=7.7&&side===s){
    q.cyl(0x484d4f,0,1.589,0,.058,.073,3.063)
    q.box(0x181b20,0,2.498,0,.416,.874,.177)
    for(let i of [0,2])q.dial(phases[+!group][i],0,2.651-i*.164,.098,.121)
    q.obs(0,0,.097,3.154)
   }
   const forecourt=A.id==='CHENGNAN'&&e.name==='绍兴大学'&&k<0&&side<0
   if(!strong&&!forecourt){
    const a=p.sub(0,side*(W+1.179))
    a.tile('pave',0,.042,0,width+1.821,2.259)
    a.tile(0xc8a566,0,.059,-side*.848,width-.364,.416)
   }
  }
  if(marked&&A.w>4.89)gantry(A,e,k,width,group)
  if(A.lanes===0)return
  const tip=k*(width/2+7.124)
  if(along+tip<1||along+tip>A.len-1)return
  for(let j=0;j<A.lanes;j++){
   let offset=s*(A.half+(j+.5)*A.lane)
   const q=A.at(along+tip,offset,-s*H)
   if(A.id==='WY1'&&e.p<30){
    // The approach ends at Chengnan. Painted turn guidance, no forward arrow.
    const k=j===0?-1:1
    q.poly(ivory,[[-.167,2.14],[.167,2.14],[.167,.1],[.865,-.726],[.865,-.307],[1.49,-1.624],[.286,-1.321],[.654,-.976],[-.167,.014]].map(([x,y])=>[k*x,y]),.07)
    continue
   }
   q.arrow(0,0,.961,4.657,false,.07)
   if((j===0||j===A.lanes-1)&&marked&&A.lanes>=2){
    let side=j===0?-1:1
    if(!e.side||side===s*e.side){
     q.poly(ivory,[[0,1.33],[side*.824,.468],[side*.824,.887],[side*1.236,-.144],[side*.381,.073],[side*.625,.234],[0,.845]],.071)
    }
   }
  }
 }
 function campusSign(u,v,id,s,k=1){
  const axis=axes.get(id)
  const q=axis.at(u,v,s)
  q.cyl(0x737a78,0,2.326,0,.095,.114,4.517)
  q.box(steel,0,3.487,.143,3.421,2.189,.113)
  q.art('南山指引'+k,0,3.488,.217,3.377,2.141,c=>{
   plate(c,'#2163a0')
   type(c,'绍 兴 大 学',128,47,49,'white','KaiTi')
   c.fillStyle='#fff';c.fillRect(27,80,202,3)
   type(c,'SHAOXING UNIVERSITY',128,107,29,'white','Arial',600,209)
   type(c,k<0?'←':'→',42,178,62,'white','Arial',700,51)
   type(c,'南山校区',158,161,45,'white','"Microsoft YaHei"',600,138)
   type(c,'Nanshan Campus',158,211,31,'white','Arial',500,153)
  },0,'绍兴大学  南山校区')
  q.obs(0,0,.142,4.674)
 }
 function viaduct(A){
  // Wenyuan, Shanyin, Changxi and the short canal crossing. Geometry and
  // player ground use the same piecewise-linear profile along the road.
  stats.bridges++
  if(A.id==='WY2')return fengze(kit,map,env,A,axes,stats,{bed,privet,foliage,leafMat})
  const {w,id,len,segments}=A,east=id==='CHENGNAN-B',tiny=w<3
  const high=tiny?.291:.66
  const height=s=>.053+high*sin(PI*bound(s/len,0,1))
  let lane=w-(east?2.919:tiny?.37:id==='SY-B'?1.772:1.375)
  // Use a single mitre plane at every bend. A pair of square ends leaves
  // a wedge to the outside of the turn and a doubled surface on the inside.
  // The road, railings and walkable polygons share the same end sections.
  const curved=segments.length>1
  A.r.railLines=[-1,1].map(k=>A.chain(0,A.len,k*(w-.16)))
  const section=(a,b,v,d)=>[A.joint(a,v-d/2),A.joint(b,v-d/2),A.joint(b,v+d/2),A.joint(a,v+d/2)]
  const plate=(m,points,low,high,h)=>{
   const g=new T.BoxGeometry()
   const v=g.attributes.position
   for(let i=0;i<v.count;i++){
    const end=v.getX(i)>0,side=v.getZ(i)>0
    const [x,z]=points[side?(end?2:3):(end?1:0)]
    v.setXYZ(i,x,(end?high:low)+v.getY(i)*h,z)
   }
   g.computeVertexNormals()
   kit.add(new T.Mesh(g,kit.mat(m)))
  }
  for(let {f:p,L,l} of segments){
   let n=ceil(L/3.243)
   for(let j=0;j<n;j++){
    let a=j*L/n,b=(j+1)*L/n,y=height(a+l),Y=height(b+l)
    const at=t=>y+(Y-y)*(t-a)/(b-a)
    const joint=curved&&(j===0||j===n-1)
    const poly=joint?section(l+a,l+b,0,2*w):[p.p(a,-w),p.p(b,-w),p.p(b,w),p.p(a,w)]
    const yAt=(x,z)=>{
     const u=(x-p.x)*p.c-(z-p.z)*p.s
     const v=(x-p.x)*p.s+(z-p.z)*p.c
     if(!joint)return at(u)
     // The start and end arclengths depend on transverse position.
     const side=bound(.5+v/(2*w),0,1)
     const axisCorner=i=>(poly[i][0]-p.x)*p.c-(poly[i][1]-p.z)*p.s
     const lo=a+(axisCorner(3)-axisCorner(0))*(side-.5)
     const hi=b+(axisCorner(2)-axisCorner(1))*(side-.5)
     return y+(Y-y)*bound((u-lo)/(hi-lo),0,1)
    }
    kit.grounds.push({poly,id:A.r.id,height:yAt})
    function part(m,u,H,W,d,left=a,right=b){
     if(joint)plate(m,section(l+left,l+right,u,W),at(left)+H,at(right)+H,d)
     else p.beam(m,[left,at(left)+H,u],[right,at(right)+H,u],W,d)
    }
    const post=(m,t,h,u,U,V,D)=>{
     if(!joint)p.box(m,t,h,u,U,V,D)
     else{
      // Distribute the balusters evenly on the actual outside edge.
      const v=(t-a)/(b-a),[x,z]=A.joint(l+a,u),[X,Z]=A.joint(l+b,u)
      kit.box(m,x+v*(X-x),h,z+v*(Z-z),U,V,D,p.a)
     }
    }
    part('road',0,-.214,w*2,.425)
    part(0xb4af9f,0,-.592,w*2-.166,.334)
    for(let k of [-1,1]){
     const u=(w-.161)*k
     part('stone',u,.099,.39,.196)
     if(!tiny){
      part('pave',k*(w+lane)/2,.038,w-lane,.078)
      part(white,k*(lane-.107),.016,.127,.018)
      if(east&&j%3===0){
       for(let m of [1,2])part(ivory,k*(.47+(lane-.47)*m/3),.014,.131,.017)
      }else if(j%2===0&&lane>4.69&&!east)part(ivory,k*(lane+.53)*.5,.014,.112,.014)
      part(yellow,k*.144,.014,.11,.014)
     }
     part(0xd2cec1,u,.396,.138,.158)
     part(0xbdbbae,u,1.143,.137,.119)
     part(0xe1dfd3,u,1.229,.17,.071)
     for(let i=1;i<9;i++){
      const t=a+(b-a)*i/9
      post(0xb3b4ab,t,at(t)+.768,u,.083,.653,.09)
     }
     post('stone',a,y+.697,u,.269,1.331,.279)
     post(0xdeddd1,a,y+1.39,u,.353,.117,.351)
     if(j%3===1)post(env.glowMat,a,y+1.063,u,.124,.17,.303)
     part(0xc4bcab,u,-.384,.359,.792)
    }
    if(j%n===0){
     const mid=(a+b)/2
     p.box('stone',mid,at(mid)-.918,0,1.798,.741,w*2-.402)
     for(let k of [-1,1])p.cyl(0xa29686,mid,-1.804,k*w*.553,.81,.703,at(mid)*2+2.263)
    }
   }
  }
 }
 function canal(){
  const A=axes.get('X')
  // The white stone rail follows the west bank of the new sidewalk. The
  // existing canal and branch in the water mask supply the real water edge.
  for(let [a,b]of A.spans(1,1.01)){
   const start=max(106.58,a),end=min(926.41,b)
   if(start>=end-1)continue
   let chain=A.chain(start,end,13.341)
   med(chain,.193,1.23)
   for(let i=1;i<chain.length;i++){
    let [x,z]=chain[i-1],[X,Z]=chain[i],L=hypot(X-x,Z-z),p=new Frame(kit,x,z,atan2(z-Z,X-x),env)
    p.box('stone',L/2,.183,0,L,.287,.353)
    p.box(0xc8c7bf,L/2,.465,0,L,.216,.134)
    p.box(0xd4d2c8,L/2,1.031,0,L,.134,.151)
    const n=ceil(L/2.292)
    for(let j=0;j<=n;j++){
     p.box(0xd8d5ca,j*L/n,.697,0,.226,1.169,.227)
     p.box(white,j*L/n,1.287,0,.262,.093,.262)
     if(j===n)break
     for(let i=1;i<5;i++)p.box(0xc7c7bd,(j+i/5)*L/n,.758,0,.092,.44,.091)
    }
   }
  }
 }
 // Reserve shelters before placing trees. Both the browser and the modelling
 // pass use exactly the same stops, bollards and collision geometry.
 for(const b of st){
  const p=new Frame(kit,b.x,b.z,b.a,env)
  p.tile('pave',0,b.surfaceY-.003,0,b.length+2.052,b.kind==='bus'?3.548:3.521)
  if(b.kind==='bus'){
   p.tile(yellow,0,.061,1.863,b.length+.087,.107)
   for(let k of [-1,1]){
    p.tile(yellow,k*(b.length*.5+1.361),.062,2.864,3.454,.126,-k*.611)
   }
   for(let j=-4;j<=4;j++)p.tile(yellow,1.352*j,.067,3.861,.742,.112)
   p.art('公交停靠区',0,.066,2.927,5.19,1.132,c=>{
    type(c,'公 交 停 靠 区',128,126,197,'#eed281','"Microsoft YaHei"',700,234)
   },PI,'',-H)
  }
 }
 const done=transit(kit,env,st)
 Object.assign(stats,done)
 for(let A of axes.values()){
  stats.streetLength+=A.len
  if(A.r.type==='bridge')viaduct(A)
  else if(A.r.works)works(A)
  else sidewalks(A)
 }
 for(let A of axes.values()){
  for(const e of A.events){
   if(!['junction','cross'].includes(e.k))continue
   for(let k of [-1,1])crossing(A,e,k)
  }
 }
 campusSign(1104.1,15.29,'CHENGNAN',-H)
 campusSign(1261.31,-15.27,'CHENGNAN',H,-1)
 canal()
 shopfronts(kit,map,env)
 beyond(kit,map,env)
 map.walkSurfaces=walkSurfaces(axes)
 env.streets={stats,axes,stops:st,aspect,updateSignals};updateSignals(0)
 detail(false)
 console.info('Streets',JSON.stringify(stats))
}

