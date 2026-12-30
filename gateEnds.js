// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 07534fcf789ac2b4
// Occupied end bays at either side of the Nanshan entrance. Keep the
// original plan axes, fins, radial fascia, glazing and return terrace.
// gate_ends.py supplies the actual interior doors and walkable slabs.
import {glazing,tube,plantPot} from './rooms.js'

const {PI,sin,cos,atan2,hypot}=Math
const both=[-1,1],ink=0x343d3b,sage=0x6c7775,trim=0xbec1b8,wood=0xad8364
export function occupiedGate(f,plan,side,{kit,chalk,slab,base,white,detail,display,lobby}){
  const glass=glazing(kit),light=tube(kit)
  const by=plan.levels.map(q=>({...plan.templates[q.t],...q}))
  const ring=i=>by[i].zones.find(q=>q.gateEnd===side).outline.map(p=>f.local(...p))
  const connections=by.slice(0,4).map(l=>l.links.find(e=>e.gateEnd===side))
  const outer=plan.entrances.find(e=>e.gateLeaf===side)
  const porch=by[1].links.find(e=>e.gateLeaf===side)
  const y0=by[0].y,y1=by[1].y,y2=by[2].y,y3=by[3].y
  const back=ring(0).slice(0,2)
  const backZ=x=>back[0][1]+(x-back[0][0])*(back[1][1]-back[0][1])/(back[1][0]-back[0][0])
  const sideZ=-4.747,front=-3.344
  const blank=(m,x,z,u,v,l,h,d)=>{
    if(h-l>.001)f.beam(m,[x,(l+h)*.5,z],[u,(l+h)*.5,v],d,h-l)
  }
  function wall(p,W,h,H,Z,D,features){
    const rows=features.slice().sort((a,b)=>a[0]-b[0])
    let a=-W/2
    for(const [x,w,low,high] of [...rows,[W/2,0,h,H]]){
      const left=x-w/2,right=x+w/2
      if(left>a+.001)p.box(chalk,(a+left)/2,(h+H)/2,Z,left-a,H-h,D)
      if(low-h>.001)p.box(chalk,x,(low+h)/2,Z,w,low-h,D)
      if(H-high>.001)p.box(chalk,x,(high+H)/2,Z,w,H-high,D)
      a=right
    }
  }
  function window(p,x,z,w,lo,hi,n,bar){
    const h=hi-lo,mid=(hi+lo)*.5
    for(const s of both)p.box(ink,x,mid+s*(h-.061)*.5,z,w,.061,.109)
    for(let i=0;i<=n;i++){
      const q=x+w*(i/n-.5)
      p.box(sage,q,mid,z,.063,h,.113)
      if(i<n)p.box(glass,q+w/(2*n),mid,z,w/n-.061,h-.095,.035)
    }
    if(bar)p.box(ink,x,bar,z+.022,w,.057,.102)
    p.box(trim,x,lo-.012,z+.043,w+.112,.074,.221)
  }
  // The original tower is angled relative to the annex. The inner leaf
  // crosses that face exactly. Keep a real return on either side of it.
  for(let j=0;j<4;j++){
    const e=connections[j],z=j===0?sideZ:j<3?front:-2.685
    const top=j===3?14.783:by[j+1].y-.159
    for(const s of both){
      const x=5.774*s
      blank(chalk,x,backZ(x)-.036,x,z+.071,e.y-.034,top,.168)
    }
    if(j===0){
      for(const s of both){
        blank(chalk,3.006*s,sideZ,5.774*s,sideZ,-.025,y1-.159,.146)
      }
    }
    // Finish on the exterior side of the old end wall. Without this
    // return the front skin of the original tower is single-sided.
    const [x,zc]=f.local(...e.c),A=atan2(back[0][1]-back[1][1],back[1][0]-back[0][0])
    const h=f.sub(x,zc,0,0,A)
    for(const s of both){
      const b=back[s===1?1:0],span=hypot(b[0]-x,b[1]-zc)-e.w*.5
      h.box(0xe0ddd2,s*(e.w+span)*.5,(top+e.y)*.5,.018,span,top-e.y,.128)
    }
    h.box(0xe0ddd2,0,(top+e.y+e.h)*.5,.018,e.w,top-e.y-e.h,.128)
  }
  // Recessed doorways in both sides of the lower bay. The active
  // sliding panels in the atlas replace the painted handle and solid box.
  for(const s of both){
    const r=f.sub(3.006*s,-2.374,0,0,s*PI*.5)
    const door=.592*s,centre=-1.051*s
    wall(r,4.748,-.055,y1-.159,0,.142,[[door,outer.w,y0,outer.h+y0],[centre,1.282,.379,2.905]])
    window(r,centre,.032,1.282,.379,2.905,1,2.43)
    r.box(ink,door,2.793,.016,outer.w,.512,.135)
    r.box(sage,door,2.558,.085,outer.w,.045,.064)
  }
  // Sixteen actual laminated panes and stone sills follow the bow.
  // Each is individually collidable on both sides.
  for(let i=0;i<16;i++){
    const a=(i-7.5)*PI/16,q=f.sub(0,0,0,0,a)
    const span=6.03*sin(PI/32),mid=3.006*cos(PI/32)
    q.box(0xb7b2a6,0,.508,mid,span+.022,1.013,.189)
    q.box(0x8c877d,0,.166,mid+.036,span+.032,.205,.213)
    q.box(0xc4bfb4,0,1.028,mid+.01,span+.048,.092,.269)
    q.box(glass,0,2.239,mid,span-.029,2.365,.039)
    q.box(ink,0,2.856,mid+.016,span+.01,.058,.061)
    q.box(0xb6b2a7,0,3.482,mid,span+.033,.197,.184)
    q.box(0x898780,0,3.749,mid,span+.033,.431,.193)
    // Pleated curtains flank the workstation. A narrow opening preserves
    // a view from inside, including the face with the red fascia.
    if(i<3||i>12||side===1&&(i<5||i>10)){
      detail(true)
      for(let k=0;k<6;k++){
        const p=f.sub(0,0,0,0,a+(k-2.5)*PI/96)
        p.box(k%2?0xd3d1c6:0xaba99e,0,2.273,2.786+(k%2)*.036,.113,2.284,.051,.554*(k%2?1:-1))
      }
      detail(false)
    }
  }
  for(let i=0;i<=16;i++){
    const a=(i-8)*PI/16
    f.box(0x454544,3.011*sin(a),2.236,3.011*cos(a),.048,2.36,.119,a)
  }
  for(let j=0;j<24;j++){
    const a=(j-11.5)*PI/24,h=f.sub(3.096*sin(a),3.096*cos(a),0,0,a)
    h.box(base,0,4.054,0,.421,1.176,.124)
    h.box(side===1?0xa6575a:white,0,4.648,0,.431,.068,.168)
    h.box(ink,0,4.707,0,.419,.049,.088)
    h.box(0x6c6059,0,4.057,.063,.013,1.053,.017)
    h.box(side===1?0xb35f5e:0xc3beb2,0,3.512,.036,.426,.078,.119)
    h.box(0xbfb6a6,0,3.444,.019,.422,.071,.136)
  }
  // Straight returns under the original terrace. The inward opening is
  // connected to the existing broad stair, not to the traffic lanes.
  for(const s of both){
    f.box(slab,4.428*s,y1-.166,-2.207,2.862,.073,5.32)
    f.box(0xcec9bd,4.451*s,4.137,.365,2.963,1.087,.213)
    f.box(trim,4.451*s,4.706,.365,2.99,.057,.233)
    f.box(0xcec9bd,5.763*s,4.136,-1.517,.215,1.088,3.652)
    f.box(trim,5.763*s,4.706,-1.517,.243,.057,3.685)
    f.box(0xbcb6a9,4.421*s,.216,-4.583,2.736,.282,.409)
  }
  // Keep original sill, recessed transom and panes at the two intermediate
  // levels. Build the wall in sections and give each window a true reveal.
  wall(f,11.56,y1-.16,y2-.159,front,.176,[[0,3.221,5.435,7.067],
    [3.56,porch.w,y1,porch.h+y1]])
  window(f,0,-3.2,3.221,5.435,7.065,3,6.868)
  f.box(sage,0,7.112,-3.267,3.224,.116,.251)
  f.box(trim,0,5.393,-3.068,3.521,.132,.471)
  wall(f,11.56,y2-.16,y3-.159,front,.176,[[.137,4.967,7.953,10.279]])
  window(f,.137,-3.235,4.967,7.953,10.279,2,9.916)
  f.box(0xaaa698,.137,7.953,-3.078,5.084,.152,.934)
  f.box(0xcac8be,0,12.562,-2.685,11.56,4.53,.187)
  f.box(0xcac8be,0,10.431,-3.015,11.56,.234,.662)
  const top=ring(3)
  f.surface(slab,top,14.817)
  // Retained floors provide the physical ceiling above every lower room.
  // A shallow top cap closes the blank upper service storey.
  const cap=top.map(([x,z])=>[x,14.709,z])
  f.face(0xe2e0d6,cap,[0,-1,0])
  display(true)
  const desk=(x,y,z)=>{
    f.box(wood,x,y+.753,z,1.694,.069,.704)
    for(const s of both)f.box(sage,x+s*.759,y+.361,z,.073,.721,.605)
    f.box(0x88735a,x,y+.451,z-.249,1.454,.412,.041)
    f.box(ink,x,y+.812,z-.041,.284,.036,.173)
    f.box(ink,x,y+.917,z-.058,.071,.209,.063)
    f.box(ink,x,y+1.156,z-.045,.591,.365,.051)
    f.box(0x638385,x,y+1.156,z-.011,.549,.32,.023)
    f.box(ink,x,y+.818,z+.199,.432,.027,.116)
    f.box(0x4b625f,x,y+.443,z+.624,.481,.081,.471)
    f.box(0x38514c,x,y+.691,z+.835,.463,.501,.072)
    for(const a of both)for(const b of both)f.box(ink,x+a*.192,y+.208,z+.624+b*.192,.04,.416,.04)
  }
  const shelf=(x,y,z,k)=>{
    f.box(0x958061,x,y+1.064,z,.435,2.128,1.362)
    for(let row=0;row<5;row++){
      f.box(wood,x-k*.091,y+.176+row*.379,z,.421,.047,1.328)
      for(let j=0;j<10;j++){
        if((j+3*row)%7===0)continue
        const h=.234+.028*((j+row)%4)
        f.box([0x547675,0xbca473,0xb8b3a2,0x775145][(j+row)%4],x-k*.248,
              y+.201+row*.379+h/2,z+(j-4.5)*.118,.149,h,.095)
      }
    }
  }
  // Original desk, indoor plants, slat wall and posters. The perforated
  // screen is narrower than the aisle to leave two clear approaches.
  lobby(f,true)
  display(true)
  // The counter faces both the semicircular window and the tower hall.
  // Give the former rear of the screen a working side and grounded legs.
  const reception=f.sub(0,.072,0,0,PI)
  reception.box(0x614e40,0,.491,0,2.092,.712,.176)
  reception.box(wood,0,.792,.043,2.125,.082,.198)
  for(let i=-6;i<=6;i++)reception.box(0x88684b,i*.154,1.987,.003,.086,2.677,.058)
  reception.box(0x28504c,0,2.351,.035,1.965,.517,.071)
  reception.box(0xceaf7f,0,2.111,.078,1.916,.026,.012)
  reception.sign('南 山 校 区',0,2.384,.079,1.369,.278,'#fcf1d7',null)
  reception.box(0x485959,0,1.707,.073,1.546,.632,.084)
  for(let i=0;i<3;i++){
    const x=(i-1)*.47
    reception.box(0xf6efe0,x,1.714,.121,.377,.503,.012)
    reception.box(0x497173,x,1.892,.13,.301,.047,.009)
    for(let j=0;j<5;j++)reception.box(0xb0a99d,x,1.792-j*.05,.132,j===4?.157:.296,.011,.008)
  }
  reception.box(0x725441,0,1.126,.382,2.221,.109,.627)
  reception.box(0xe0dac8,0,1.192,.384,2.242,.032,.647)
  reception.box(0x284949,-.518,1.255,.362,.311,.092,.344)
  reception.box(0xeae3d3,-.518,1.306,.362,.276,.018,.319)
  reception.box(0x1c4449,.503,1.34,.38,.552,.259,.067)
  reception.sign('值 班 室',.503,1.348,.422,.452,.129,'#f5e9ce',null)
  for(const s of both){
    reception.box(0x866447,s*.992,.616,.349,.085,.969,.599)
    f.cyl(0x584636,s*1.38,1.157,.924,.272,.279,.037,16)
    plantPot(kit,f,s*1.38,1.164,.924,.903,0x56764b,s===1,s*.826)
    f.cyl(0x777873,s*.781,3.516,1.109,.163,.169,.209,14)
    f.box(0xb7ae97,s*1.38,.396,.924,.519,.521,.538)
    f.box(ink,s*.722,.399,1.041,.108,.523,.693)
    f.box(sage,s*.946,.399,.153,.067,.523,.172)
    f.box(0xccbea7,s*4.192,1.079,-5.201,1.982,1.888,.603)
    f.box(0xbdb6a6,s*4.192,1.049,-4.887,1.918,1.731,.036)
    for(let i=0;i<3;i++){
      f.box(0x545553,s*4.192,.56+i*.518,-4.846,.211,.034,.052)
    }
  }
  // Independent items on each storey. Keep the central path from the
  // stair to the reading room and its outside door clear.
  for(let i=1;i<4;i++){
    const y=by[i].y
    for(const s of both){
      const x=s*5.399
      const z=(backZ(x)+front)*.5
      if(i<3)shelf(x,y,z,s)
      else {
        f.box(0x868d84,x,y+1.042,z,.517,2.067,1.541)
        for(const k of both){
          f.box(0xb4b9b1,x-s*.268,y+1.078,z+.381*k,.037,1.918,.735)
          f.box(ink,x-s*.304,y+1.074,z+.122*k,.046,.201,.042)
          for(let j=0;j<5;j++)f.box(0x535959,x-s*.292,y+1.547+j*.072,z+.381*k,.021,.036,.555)
        }
      }
      f.box(0xa7a89d,2.768*s,(i===3?14.709:by[i+1].y-.159)-.038,-4.501,1.372,.073,.356)
      f.box(light,2.768*s,(i===3?14.709:by[i+1].y-.159)-.082,-4.501,1.248,.026,.288)
    }
    if(i<3)desk(-3.23,y,backZ(-3.23)+.773)
    if(i===2)desk(3.21,y,backZ(3.21)+.783)
    if(i===3)desk(2.748,y,backZ(2.748)+.813)
  }
  // Small floor identifiers are visible from the interior connection.
  for(let i=0;i<connections.length;i++){
    const e=connections[i],s=f.sub(...f.local(...e.c),0,0,atan2(e.v[0],e.v[1])-f.a)
    const t=['值班室','阅览室','资料室','器材室'][i]
    s.box(0x315650,1.336,e.y+1.626,.103,.742,.233,.04)
    s.sign(t,1.336,e.y+1.627,.127,.552,.147,'#fff7e2',null)
  }
  display(false)
}

