// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 2d417c88724313fa
// Wenyuan Road · 风则江廊桥. One metre per unit; u increases towards Hedong,
// positive v is the downstream gallery. See spatial/fengze.md for the survey.
import * as T from './three.module.js'
import {Frame} from './outdoor.js'
import {deckLevel} from './avenues.js'
const {sin,cos,abs,min,max,sqrt,PI,atan2,ceil}=Math,H=PI/2
const ochre=0xb59b61,edge=0x343538,tile=0x4a4b4b,coping=0x71716a,
      bracket=0x59312a,rose=0x81352c,lacquer=0x9d4032,slat=0x83382e,
      timber=0x492721,cream=0xd0c6b0,quoin=0xc2b69e,cap=0xe0d7c4,soffit=0x908778,
      iron=0x292d2b,ivory=0xe6e3d4
const globe=new T.SphereGeometry(1,18,10),small=new T.SphereGeometry(1,9,6)
const halo=new T.PlaneGeometry(1,1).rotateX(-H)
const hoop=new T.TorusGeometry(.094,.015,4,12)
// Only the convex end of each barrel tile is visible. A small boss and
// bevel carry the highlight, while the end grain stays inside the fascia.
function antefix(n,lip){
 const g=new T.BufferGeometry(),pos=[],uv=[],index=[]
 for(let j=0;j<(lip?2:1);j++)for(let i=0;i<n;i++){
  const t=i*2*PI/n,a=cos(t),b=sin(t),r=j?.734:1
  pos.push(a*r,b*r,j?.416:0);uv.push(a*.5+.5,b*.5+.5)
  if(j){
   const b=(i+1)%n
   index.push(i,b,b+n,i,b+n,i+n)
  }
 }
 const center=pos.length/3
 pos.push(0,0,.515);uv.push(.5,.5)
 for(let i=0;i<n;i++)index.push(center,center-n+i,center-n+(i+1)%n)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
const terminal=antefix(9,true)
terminal.farShell=antefix(6,false)
terminal.userData.distScale=.321

const both=[-1,1]

// Disjoint stone reveals share a material batch. Winding is specified per
// face so the underside remains visible from a camera on the water.
function builder(kit,f){
 const byMaterial=new Map()
 function quad(m,a,b,c,d,reverse=false){
  if(!byMaterial.has(m))byMaterial.set(m,[])
  const block=byMaterial.get(m)
  for(const [u,y,v] of reverse?[d,c,b,d,b,a]:[a,b,c,a,c,d]){
   const [x,z]=f.p(u,v)
   block.push(x,y,z)
  }
 }
 function finish(){
  for(const [m,raw] of byMaterial){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(raw,3))
   g.computeVertexNormals()
   kit.add(new T.Mesh(g,kit.mat(m)))
  }
  byMaterial.clear()
 }
 return {quad,finish}
}
// Stone pitching below the end spans. Intersect the local deck strip
// with the actual shore on both sides; never pave over the central river.
function toes(map,f,A){
 const river=map.water.find(w=>w.id==='FZJ').poly.map(p=>f.uv(...p))
 const banks=v=>{
  const crossings=[]
  for(let i=0;i<river.length;i++){
   const [a,p]=river[i],[b,q]=river[(i+1)%river.length]
   if((p>v)===(q>v))continue
   const s=a+(b-a)*(v-p)/(q-p)
   if(s>0&&s<A.len)crossings.push(s)
  }
  return crossings.sort((a,b)=>a-b)
 }
 const W=A.w-.041,lo=banks(-W),hi=banks(W)
 if(lo.length!==2||hi.length!==2)throw Error('Wenyuan river profile')
 for(let i of [0,1]){
  const a=lo[i],b=hi[i],end=i*A.len
  f.poly('stone',[[end,-W],[a,-W],[b,W],[end,W]],.0152)
  f.beam(0xa19a8a,[a,.044,-W],[b,.044,W],.535,.182)
  for(let j=-4;j<=4;j++){
   const v=j*3.46,s=a+(b-a)*(.5+v/(W*2)),d=i?1:-1
   f.beam(0x8a8372,[s+d*.27,.037,v],[s+d*4.042,.036,v],.074,.051)
  }
 }
}

function abutments(A,k,f,h){
 const {quad,finish}=builder(k,f),w=A.w-.128,L=A.len,piers=[61,L-61]
 const stone=0xc8bfaa
 function face(a,y,b,Y,c,C,v,m=stone){
  quad(m,[a,y,v],[b,Y,v],[b,C,v],[a,c,v],v<0)
 }
 function under(a,y,b,Y,m=soffit){
  quad(m,[a,y,-w],[b,Y,-w],[b,Y,w],[a,y,w])
 }
 const crown=u=>h(u)-.336
 function block(a,b,y,Y){
  under(a,y,b,Y)
  for(const k of both)face(a,y,b,Y,crown(a),crown(b),k*w)
 }
 function reveal(x,r,base,rise,n,wide){
  // Elliptical intrados, pale voussoirs and darker soffit between ribs.
  const curve=t=>wide?[x+r*t,base+rise*(1-t*t)]:[x+r*sin(H*t),base+rise*cos(H*t)]
  for(let j=0;j<n;j++){
   const [a,y]=curve(2*j/n-1),[b,Y]=curve(2*(j+1)/n-1)
   under(a,y,b,Y)
   for(const k of both){
    const v=k*w,t=wide?.284:.147
    face(a,y,b,Y,crown(a),crown(b),v)
    const q=k*(w+.013)
    face(a,y,b,Y,y+t,Y+t,q,j%3===0?0xd1c8b6:0xdad1bf)
    if(wide){
     f.beam(0xaeaa99,[a,y+t,q],[b,Y+t,q],.063,.055)
     f.beam(0xc8c1b2,[a,y+.052,k*(w-.912)],[b,Y+.052,k*(w-.912)],1.828,.156)
    }
   }
   if(wide)for(const v of [-10,-5,0,5,10])f.beam(0x837d71,[a,y-.078,v],[b,Y-.078,v],.34,.208)
  }
 }
 const spans=[[5,54.6,.293,1.527,36],[67.4,L-67.4,.293,3.127,52],[L-54.6,L-5,.293,1.527,36]]
 for(const [a,b,base,rise,n] of spans){
  // Side arches spring from the abutment; never rise through the ramp.
  if(a===5||b===L-5){
   const low=t=>min(h(t)-.787,base+rise*(1-((2*t-a-b)/(b-a))**2))
   for(let j=0;j<n;j++){
    const l=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n,y=low(l),Y=low(r)
    block(l,r,y,Y)
    for(const k of both)f.beam(quoin,[l,y+.068,k*(w-.06)],[r,Y+.068,k*(w-.06)],.236,.17)
   }
   const q=a===5?a:b
   for(const k of both)face(min(a===5?0:L,q),-2.5,max(a===5?0:L,q),-2.5,crown(a===5?0:q),crown(a===5?q:L),k*w)
   f.box(stone,q,-1.057,0,.67,2.387,2*w)
  }else reveal((a+b)/2,(b-a)/2,base,rise,n,true)
 }
 for(const s of piers){
  const B=6.4,step=3.13,r=1.263
  const floor=t=>-.24+.533*abs(t-s)/B
  const rim=t=>floor(t)+.574
  // Projecting cutwater below each group of four through openings.
  for(const k of both){
   const a=s-B,b=s+B
   for(const [u,v] of [[a,s],[s,b]]){
    face(u,floor(u),v,floor(v),rim(u),rim(v),k*w,quoin)
    f.beam(cream,[u,rim(u)-.071,k*w],[v,rim(v)-.071,k*w],.182,.14)
   }
   f.box(0x938b79,s,-1.055,k*(w-.108),1.32,2.98,1.559,PI/4)
   f.box(0xb2a893,s,.436,k*(w-.108),1.421,.17,1.631,PI/4)
   f.box(0xbeb49e,s,1.631,k*(w+.321),.39,2.37,.321)
   f.box(iron,s,.939,k*(w+.539),.513,.738,.106)
   f.geo(small,0x256b5d,s,.975,k*(w+.583),.238,.248,.095)
   f.geo(small,envGlow(),s,.975,k*(w+.644),.131,.133,.051)
   f.box(cream,s,h(s)-.327,k*(w+.344),6.938,.276,.899)
   for(const a of [-3.1,0,3.1]){
    f.beam(quoin,[s+a,h(s+a)-1.361,k*(w-.044)],[s+a,h(s)-.405,k*(w+.673)],.241,.27)
   }
  }
  for(const [u,v] of [[s-B,s],[s,s+B]]){
   quad(soffit,[u,rim(u),-w],[v,rim(v),-w],[v,rim(v),w],[u,rim(u),w],true)
   under(u,floor(u),v,floor(v))
  }
  f.box(soffit,s,-1.283,0,4.804,2.699,w*2-.93)
  let last=s-B
  for(let j=0;j<4;j++){
   const t=s+(j-1.5)*step,l=t-r,R=t+r,base=1.418
   const span=(a,b)=>{for(const k of both)face(a,rim(a),b,rim(b),crown(a),crown(b),k*w)}
   span(last,l);last=R
   for(const u of [l,R])quad(soffit,[u,rim(u),-w],[u,base,-w],[u,base,w],[u,rim(u),w],u===R)
   reveal(t,r,base,1.087,14,false)
   if(j===3)span(last,s+B)
  }
  for(const k of both){
   const u=s+(s<L/2?10.323:-10.323)
   f.box(0xece6d4,u,crown(u)-.798,k*(w+.026),3.328,1.046,.065)
   for(let i=-1;i<=1;i++){
    const d=k*.564,l=u+i*.99
    f.beam(0xb83a2d,[l-d*.5,crown(u)-1.253,k*(w+.08)],[l+d*.5,crown(u)-.344,k*(w+.08)],.032,.363)
   }
  }
 }
 for(const k of both){
  f.box(0xe2dcca,L/2,crown(L/2)-.407,k*(w+.06),9.04,.716,.144)
  f.mark('风  则  江  廊  桥',L/2,crown(L/2)-.406,k*(w+.14),7.422,.625,'#31302c',null,k<0?PI:0)
  for(let i=1;i<=3;i++){
   const v=k*(w+.011)
   for(const [lo,hi] of [[9,53],[L-53,L-9]]){
    const pitch=1.674
    for(let x=lo+pitch*(i%2)*.5;x<hi-pitch;x+=pitch){
     const l=x+pitch,b=crown(x)-i*.379,B=crown(l)-i*.379
     if(b<.024||B<.024)continue
     f.beam(0xaba392,[x,b,v],[l,B,v],.022,.017)
     f.box(0xafa694,x,b+.189,v,.018,.376,.021)
    }
   }
  }
 }
 finish()
 function envGlow(){return f.env?.glowMat||0x77b581}
}

// Make a trapezoid between the two actual alignments, instead of stretching
// the straight bridge to the nearby bend. The Hedong side street stays open.
function aprons(A,axes,kit,env){
 const root=new Frame(kit,0,0,0,env),border=A.w-A.r.walk
 for(const end of [0,A.len]){
  const B=axes.get(end?'WY3':'WY1'),start=end?13:B.len-13
  for(const k of both){
   const a=B.at(start),b=A.at(end),v0=B.w+B.bike,v1=v0+B.walk
   const line=(v,V)=>[a.p(0,v*k),b.p(0,V*k)]
   const zone=(a,b)=>[a[0],a[1],b[1],b[0]]
   function taper(m,v,r,V,R,y){root.poly(m,zone(line(v,V),line(r,R)),y)}
   function kerb(m,t,T,d,y,r){
    const [[x,z],[X,Z]]=line(t,T)
    root.beam(m,[x,y,z],[X,y,Z],d,r)
   }
   taper('road',B.w-.32,v0+.174,B.w-.32,border+.087,.037)
   if(!(end&&k<0))kerb('granite',v0+.074,border+.066,.201,.091,.124)
   taper('pave',v0,v1+.12,border,A.w,.048)
   const tact=v0+B.walk*.69,T=border+A.r.walk/2
   for(const i of [-1,0,1]){
    const l=tact+.093*i,q=T+.093*i
    taper(0xdbc478,l-.017,l+.017,q-.017,q+.017,.067)
   }
   taper(0xb6a16b,tact-.167,tact+.167,T-.167,T+.167,.062)
   taper(ivory,B.w-.265,B.w-.137,B.w-.265,B.w-.137,.057)
   if(!(end&&k<0))kerb(cream,v1-.041,A.w-.099,.195,.063,.064)
   else root.poly('pave',[a.p(0,-v1),b.p(0,-A.w),b.p(1,-A.w-1.45),a.p(0,-v1-2.58)],.041)
   // The offset at the bend leaves a small uncovered wedge in the road.
   taper('road',0,B.w-.262,0,B.w-.262,.036)
  }
 }
}

function lanternPole(kit,env,f,s,y,stats){
 stats.lightPoles++
 f.cyl(iron,s,y+3.168,0,.073,.133,6.314)
 f.cyl(iron,s,y+.736,0,.167,.241,1.386,8)
 f.cyl(ochre,s,y+1.525,0,.139,.159,.057)
 f.cyl(iron,s,y+6.568,0,.044,.104,.698)
 f.geo(small,ochre,s,y+6.969,0,.092,.156,.092)
 for(const a of both){
  const line=(l,b,r,t,w=.068)=>f.beam(iron,[s,y+b,l*a],[s,y+t,r*a],w)
  line(0,6.403,.393,6.184);line(.393,6.184,1.337,6.154)
  line(1.337,6.154,1.805,6.312);line(1.805,6.312,2.056,6.61,.057)
  line(0,5.502,.58,6.174,.053)
  const u=a*1.411
  f.cyl(iron,s,y+5.914,u,.047,.042,.61)
  f.cyl(iron,s,y+5.674,u,.143,.411,.262,6)
  f.cyl(env.glowMat,s,y+5.224,u,.289,.241,.651,6)
  f.cyl(iron,s,y+4.871,u,.329,.225,.089,6)
  for(let j=0;j<6;j++)f.cyl(iron,s+.266*sin(j*PI/3),y+5.226,u+.266*cos(j*PI/3),.026,.027,.716,6)
  f.geo(small,ochre,s,y+4.762,u,.065,.087,.065)
  const [x,z]=f.p(s,u)
  kit.lamps.push(x,y+5.23,z)
 }
}
function wash(kit,f,s,v,y,run,width,slope){
 if(!kit.batch.pitch||!f.env.spill)return
 const [x,z]=f.p(s,v)
 kit.batch(halo,f.env.spill,x,y,z,run,1,width,f.a,null,'noshadow',slope)
}
function carriageway(A,kit,f,h,env,stats,{bed,privet,foliage,leafMat}){
 const {w,len:L}=A,border=w-A.r.walk,N=104
 for(let i=0;i<N;i++){
  const a=L*i/N,b=L*(i+1)/N,c=(a+b)/2
  const part=(m,v,y,d,t)=>f.beam(m,[a,h(a)+y,v],[b,h(b)+y,v],d,t)
  part('road',0,-.104,w*2,.208)
  part(0xb4a991,0,-.272,w*2-.194,.148)
  part(0x545e39,0,.203,1.98,.409)
  for(const k of both){
   part('wyStone',k*(border+A.r.walk/2),.046,A.r.walk,.093)
   for(let j=0;j<3;j++){
    const s=a+(b-a)*j/3
    f.box(0xa09888,s,h(s)+.094,k*(border+A.r.walk/2),.014,.006,4.019)
    for(const q of [-1,0,1]){
     const m=s+(b-a)/3,t=k*(border+A.r.walk/2)+q*1.226+(j+i)%2*.424
     f.beam(0xa1998b,[s,h(s)+.094,t],[m,h(m)+.094,t],.017,.006)
    }
   }
   part(quoin,k*(border+.058),.06,.133,.121)
   part(0x927c5a,k*(border+.196),.099,.096,.009)
   part(cream,k*(w-.12),.121,.274,.225)
   part(0x92836c,k*(w-.047),-.218,.224,.162)
   part(cap,k*(w-.035),-.054,.288,.128)
   part(0xb4a791,k*1.064,.156,.186,.302)
   part(0xd6a04b,k*1.311,.009,.106,.012)
   if(i%5<2)part(ivory,k*4.7575,.009,.135,.012)
   part(ivory,k*8.299,.009,.13,.012)
   part(0xd7d1c2,k*(border-.182),.009,.104,.012)
   const high=i%14===8,green=i%24<21,j=i*2+(k+1)/2
   const tint=green?(i%2?0x50612e:0x475b2b):0x782f22
   f.geo(bed,privet,c,h(c)+.484,k*.448,1.315,.438,.681,j*.007,tint)
   if(high)f.geo(bed,privet,c,h(c)+.782,0,1.132,.889,.893,i*.431,0x41502a)
   kit.detail(true)
   f.geo(foliage,leafMat,c,h(c)+.531,k*.473,1.287,.445,.67,j*.007,green?0x68803f:0x8f4232)
   if(high)f.geo(foliage,leafMat,c,h(c)+.759,0,1.16,.92,.981,i*.431,0x60733a)
   kit.detail(false)
  }
 }
 for(let j=0;j<9;j++){
  const s=6.12+(L-12.24)*j/8
  lanternPole(kit,env,f,s,h(s),stats)
  for(const k of both)wash(kit,f,s,k*4.4,h(s)+.076,11,9.4,atan2(h(s+.5)-h(s-.5),1))
 }
}

// Traditional pavilion roofs, parametrised from the ridge to the four
// lifted corners. The deck is graded but both ridge beams stay level.
function roof(kit,f,s,y,v,upper){
 const U=upper?3.835:4.623,W=upper?3.233:3.633,D=upper?1.873:1.864
 const lift=upper?.878:.721,peak=upper?1.788:1.168,{quad,finish}=builder(kit,f)
 const point=(side,sign,q,t,dh=0)=>{
  const u=side?sign*(D*(1-t)+U*t):q*(D*(1-t)+U*t)
  const z=side?q*W*t:sign*W*t
  const high=peak*((1-t)*.37+.63*(1-t)**2)+lift*abs(q)**3.35*t**2.47
  return [s+u,y+high+dh,v+z]
 }
 for(const side of [false,true])for(const k of both){
  const n=side?26:36,b=6,rev=side?k<0:k>0
  const p=(i,j,h=0)=>point(side,k,i*2/n-1,j/b,h)
  for(let i=0;i<n;i++){
   for(let j=0;j<b;j++){
    quad(i%5===0?0x464647:tile,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),rev)
    quad(timber,p(i,j,-.154),p(i+1,j,-.154),p(i+1,j+1,-.154),p(i,j+1,-.154),!rev)
    if(!side||j>0){
     kit.detail(true)
     f.beam(coping,p(i,j,.012),p(i,j+1,.012),.061,.049)
     if(i%2===0)f.beam(bracket,p(i,j,-.166),p(i,j+1,-.166),.11,.097)
     kit.detail(false)
    }
   }
   const a=p(i,b),c=p(i+1,b)
   f.beam(edge,a,c,.187,.181)
   f.beam(0xa3987e,p(i,b,.09),p(i+1,b,.09),.184,.043)
   f.beam(bracket,p(i,b,-.164),p(i+1,b,-.164),.22,.123)
   f.geo(small,coping,...a,.081,.102,.086)
  }
  if(side)for(const i of [0,n]){
   for(let j=0;j<b;j++)f.beam(edge,p(i,j,.11),p(i,j+1,.11),.226,.257)
   let old=p(i,b,.094)
   for(let j=1;j<=4;j++){
    const t=j*.25
    const a=[s+k*(U+.44*t),y+lift+.1+.628*t**1.68,v+(i===0?-1:1)*(W+.35*t)]
    f.beam(edge,old,a,.231-.041*j,.27-.051*j);old=a
   }
   for(let j=0;j<3;j++)f.geo(small,edge,...point(side,k,i===0?-1:1,.71+.079*j,.276),.085,.149,.087)
  }
 }
 finish()
 const top=y+peak
 f.box(edge,s,top,v,D*2,.36,.353)
 f.box(coping,s,top+.194,v,D*2+.171,.088,.367)
 for(const k of both){
  f.beam(edge,[s+k*(D-.163),top+.144,v],[s+k*(D+.218),top+.467,v],.341,.172)
  f.beam(edge,[s+k*(D+.218),top+.467,v],[s+k*(D+.273),top+.789,v],.221,.125)
  f.geo(small,edge,s+k*(D-.052),top+.351,v,.173,.166,.172)
  f.box(0xbdb39c,s+k*(D-.416),top+.061,v,.053,.273,.372)
 }
}

function tower(kit,f,s,v,h,k,name){
 const y=h(s)
 // White road-facing screen behind the internal sitting ledge.
 const base=y+.093
 f.box(0xdedbd0,s,base+1.611,v-k*1.877,5.68,3.29,.31)
 f.box(bracket,s,base+3.213,v-k*1.885,5.95,.214,.425)
 f.box(0x817664,s,base+.247,v-k*1.866,5.65,.636,.419)
 for(const j of both){
  const r=j<0?PI:0,b=v-k*1.877+j*.179
  f.box(timber,s,base+1.833,b,3.526,1.923,.083)
  f.box(ochre,s,base+1.833,b+j*.048,3.311,1.713,.019)
  f.box(0x503a2e,s,base+1.833,b+j*.059,3.244,1.671,.024)
  // Latticework stays visible from the road and seats on either side.
  for(let i=-6;i<=6;i++)f.box(0x8e6344,s+i*.238,base+1.837,b+j*.092,.042,1.682,.043)
  for(const i of [-3,-2,1,2])f.box(0x91704f,s,base+1.94+i*.203,b+j*.112,3.238,.043,.043)
  f.mark(name,s,base+1.975,b+j*.142,1.254,.628,'#dcc288','#453329',r)
 }
 f.box(bracket,s,base+.44,v-k*1.284,4.851,.193,.672)
 for(let i=-2;i<=2;i++)f.box(timber,s+i*1.063,base+.18,v-k*1.281,.177,.703,.457)
 const R=2.883
 for(const a of both){
  for(const b of both){
   const u=s+a*R,z=v+b*1.934
   f.cyl(lacquer,u,y+1.886,z,.19,.204,3.794,16)
   f.cyl(0xbeb6a9,u,h(u)+.243,z,.261,.302,.359,12)
   f.cyl(cream,u,h(u)+.458,z,.212,.264,.099,12)
   f.box(bracket,u,y+3.422,z,.545,.416,.59)
   f.box(ochre,u,y+3.322,z,.336,.049,.42)
   for(let i=0;i<3;i++){
    f.box(rose,u,y+3.499+i*.201,z,1.045+i*.339,.142,.32)
    f.box(timber,u,y+3.578+i*.21,z,.274,.153,.959+i*.298)
   }
   f.beam(rose,[u,y+2.537,z],[u-a*.885,y+3.349,z],.158,.193)
   f.beam(bracket,[u,y+2.73,z],[u,y+3.371,z-b*.689],.172,.173)
   f.cyl(lacquer,s+a*2.334,y+5.235,v+b*1.681,.147,.153,2.147)
   f.box(bracket,s+a*2.334,y+5.955,v+b*1.681,.688,.315,.729)
   f.box(rose,s+a*2.334,y+6.113,v+b*1.681,1.191,.218,.456)
  }
  f.box(timber,s+a*R,y+3.53,v,.322,.373,4.887)
  f.box(bracket,s,y+3.489,v+a*1.927,6.934,.348,.33)
  f.box(0x5c3126,s,y+6.21,v+a*1.681,5.477,.354,.268)
  f.box(timber,s+a*2.334,y+6.184,v,.271,.354,3.969)
  f.box(0x835434,s,y+5.547,v+a*1.7,2.363,.826,.19)
  f.box(ochre,s,y+5.547,v+a*1.813,2.248,.693,.04)
  f.mark(name,s,y+5.547,v+a*1.849,2.169,.614,'#493425','#e4d8be',a<0?PI:0)
 }
 f.box(0x412925,s,y+5.061,v,3.291,1.413,2.481)
 for(const b of both){
  for(let i=-4;i<=4;i++)f.box(rose,s+i*.341,y+5.381,v+b*1.248,.064,1.135,.08)
  f.box(0x52372d,s,y+5.934,v+b*1.286,3.427,.178,.149)
 }
 roof(kit,f,s,y+3.791,v,false)
 roof(kit,f,s,y+6.277,v,true)
}

// Shaped silk lantern with a fluted envelope. Reuse one mesh and its
// emissive material in every bay. No point light per lantern.
function shade(){
 const profile=[[.047,-.229],[.159,-.211],[.246,-.172],[.289,-.111],[.313,0],[.285,.121],[.225,.184],[.146,.213],[.04,.223]]
 const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++)if(Math.floor(i/profile.length)%2){
  p.setXYZ(i,p.getX(i)*.934,p.getY(i),p.getZ(i)*.934)
 }
 g.computeVertexNormals()
 g.farShell=new T.LatheGeometry(profile.filter((_,i)=>i%2===0).map(p=>new T.Vector2(...p)),12)
 g.userData.distScale=.432
 return g
}
const lantern=shade()
function lanterns(f,s,v,y){
 f.cyl(iron,s,y+.434,v,.014,.015,.54,6)
 for(const a of both)f.cyl(ochre,s,y+a*.239,v,.127,.118,.073)
 f.geo(lantern,f.env.wyLamp,s,y,v,1,1,1)
 f.cyl(0xb25426,s,y-.34,v,.064,.02,.173,6)
 f.cyl(ochre,s,y-.421,v,.028,.059,.151,6)
 f.kit.detail(true)
 for(let i=0;i<8;i++){
  const t=i*PI/4,a=sin(t),b=cos(t)
  for(const k of both){
   const at=(r,h)=>[s+a*r,y+k*h,v+b*r]
   f.beam(0xcc8740,at(.322,0),at(.26,.171),.009)
   f.beam(0xb2762f,at(.26,.171),at(.139,.222),.009)
  }
 }
 f.kit.detail(false)
}
function posts(f,s,v,h,end=false){
 const y=h(s)
 for(const a of both){
  const t=v+a*1.959
  f.cyl(quoin,s,y+.222,t,.237,.286,.314)
  f.cyl(cap,s,y+.417,t,.191,.237,.116,16)
  f.cyl(rose,s,y+1.786,t,.143,.157,2.83,16)
  f.cyl(0x5b352c,s,y+.498,t,.169,.171,.092)
  f.cyl(bracket,s,y+3.047,t,.183,.182,.249)
  f.box(bracket,s,y+3.244,t,.363,.262,.529)
  for(const k of both){
   f.beam(bracket,[s,y+2.634,t],[s+k*.546,y+3.095,t],.115,.123)
   f.beam(timber,[s,y+3.159,t],[s+k*.461,y+3.453,t+a*.399],.181,.131)
  }
  f.box(rose,s,y+3.386,t,1.141,.118,.287)
  f.box(ochre,s,y+3.149,t,.449,.032,.312)
  f.beam(bracket,[s,y+2.81,t],[s,y+3.199,t-a*.432],.158,.136)
 }
 f.box(timber,s,y+3.261,v,.233,.25,4.379)
 f.box(rose,s,y+3.687,v,.184,.198,2.881)
 f.box(bracket,s,y+3.881,v,.183,.469,.163)
 for(const k of both){
  f.box(bracket,s,y+3.547,v+k*1.25,.273,.338,.211)
  f.beam(bracket,[s,y+4.127,v],[s,y+3.756,v+k*1.27],.179,.171)
  f.beam(bracket,[s,y+3.756,v+k*1.27],[s,y+3.411,v+k*2.651],.181,.197)
  if(end){
   f.beam(0x6e6154,[s,y+4.36,v],[s,y+3.54,v+k*2.83],.213,.226)
   f.beam(coping,[s,y+4.558,v],[s,y+3.707,v+k*2.81],.238,.089)
  }
 }
}
function bay(f,a,b,v,h,open=false){
 const mid=(a+b)/2,y=h(mid),L=b-a,kit=f.kit
 const part=(m,t,g,w,d)=>f.beam(m,[a,h(a)+g,v+t],[b,h(b)+g,v+t],w,d)
 for(const k of both){
  const t=k*2.002
  part(quoin,t,.206,.256,.247)
  part(bracket,t,.354,.117,.063)
  part(slat,t,1.038,.103,.083)
  part(lacquer,t,1.286,.138,.088)
  const n=Math.round(L/.179)
  for(let i=1;i<n;i++){
   const s=a+i*L/n
   f.box(slat,s,h(s)+.693,v+t,.06,.681,.071)
   if(i===Math.round(n/2)){
    f.geo(hoop,rose,s,h(s)+1.166,v+t,1,1,1)
    for(const q of both)f.beam(rose,[s-.066,h(s)+1.166+q*.066,v+t],[s+.066,h(s)+1.166-q*.066,v+t],.022,.023)
   }else if(i===Math.round(n*.25)||i===Math.round(n*.75))f.box(slat,s,h(s)+1.166,v+t,.055,.201,.057)
  }
 }
 // The taller pavilion closes the roof only over the matching bays.
 if(open)return
 part(timber,0,4.111,.212,.237)
 part(edge,0,4.432,.268,.284)
 part(coping,0,4.593,.337,.076)
 for(const k of both){
  part(bracket,k*1.955,3.197,.248,.218)
  part(0x74382b,k*1.936,3.34,.201,.079)
  part(timber,k*1.19,3.761,.163,.167)
  part(timber,k*2.621,3.437,.212,.146)
  part(edge,k*2.676,3.617,.214,.193)
  part(0x958266,k*2.676,3.699,.21,.043)
  // A single nonplanar ribbon follows both eaves without cracks.
  const u=(r,dr=0)=>r===0?4.337+dr:r===1?3.895+dr:3.651+dr
  const t=[0,1.277,2.746]
  const pt=(s,r,d=0)=>[s,h(s)+u(r,d),v+k*t[r]]
  const {quad,finish}=builder(kit,f)
  for(let j=0;j<2;j++){
   quad(tile,pt(a,j),pt(b,j),pt(b,j+1),pt(a,j+1),k>0)
   quad(0x4e3229,pt(a,j,-.116),pt(b,j,-.116),pt(b,j+1,-.116),pt(a,j+1,-.116),k<0)
  }
  finish()
  kit.detail(true)
  const count=ceil(L/.203)
  for(let i=0;i<count;i++){
   const s=a+L*(i+.5)/count
   const r=i%5?0x5e605f:0x656766
   for(let q=0;q<2;q++){
    f.beam(r,pt(s,q,.013),pt(s,q+1,.013),.073,.051)
    f.beam(i%3?0x6e4031:0x663a2e,pt(s,q,-.143),pt(s,q+1,-.143),.069,.074)
   }
   f.geo(terminal,coping,s,h(s)+u(2),v+k*2.789,.069,.08,.074,k>0?0:PI)
  }
  kit.detail(false)
  lanterns(f,mid,v+k*1.789,y+2.762)
 }
 wash(kit,f,mid,v,y+.117,L*1.42,5.42,atan2(h(b)-h(a),L))
}

function gallery(kit,A,k,f,h,wall){
 const L=A.len,pier=[61,L-61],v=k*(A.w-A.r.walk*.5)
 // Sills and raised footways occupy different strips. Both approaches
 // stay open across the full usable width, including the uphill portals.
 for(const end of [0,1])wall(end?L-2.53:0,end?L:2.53,v+k*2.006,.297)
 wall(2.53,L-2.53,v-k*2.002,.303)
 wall(2.53,L-2.53,v+k*2.002,.303)
 for(const [i,s] of pier.entries()){
  const name=(k>0?['揽月','正则']:['步云','淳风'])[i]
  tower(kit,f,s,v,h,k,name)
  wall(s-2.842,s+2.842,v-k*1.476,1.139)
  bay(f,s-2.883,s+2.883,v,h,true)
  wash(kit,f,s,v,h(s)+.114,5.972,5.32,atan2(h(s+.5)-h(s-.5),1))
 }
 for(const [l,r,n] of [[2.53,pier[0]-2.883,13],[pier[0]+2.883,pier[1]-2.883,13],[pier[1]+2.883,L-2.53,13]]){
  for(let j=0;j<=n;j++){
   const a=l+(r-l)*j/n,b=l+(r-l)*(j+1)/n
   const end=j===0&&l===2.53||j===n&&r===L-2.53
   if(end||j>0&&j<n)posts(f,a,v,h,end)
   if(end)for(const k of both)f.obs(a,v+k*1.959,.249,h(a)+3.423)
   if(j===n)break
   bay(f,a,b,v,h)
  }
 }
 // Stone approach rails stop before the crossing fan.
 for(const end of [0,L-2.53]){
  const t=v+k*2.002,l=end,r=l+2.53
  for(const q of [.28,1.104])f.beam(quoin,[l,h(l)+q,t],[r,h(r)+q,t],.19,.151)
  for(let j=0;j<=9;j++){
   const s=l+2.53*j/9,full=j===0||j===9
   f.box(cream,s,h(s)+.639,t,full?.259:.082,full?1.227:.733,full?.27:.104)
  }
 }
}


// The crescent opposite the Hexi spine surrounds a circular landing.
// The low rim follows the shoreline used by walking and water reflections.
function landing(kit,map,env){
 const p=map.plazas.find(q=>q.id==='HX-LANDING')
 if(!p)return
 const f=new Frame(kit,...p.origin,0,env),r=p.radius
 f.cyl(0x8d8b83,0,-.347,0,r-.043,r-.071,.824,64)
 f.cyl(0xc3bba9,0,.07,0,r+.026,r+.026,.111,64)
 f.disc('wyStone',0,.132,0,r-.32)
 f.disc(0x86877b,0,.138,0,2.857)
 f.disc(0xddd6bd,0,.142,0,2.681)
 f.disc(0x94866c,0,.156,0,2.477)
 f.disc(0xcdc6b4,0,.163,0,2.417)
 for(let i=0;i<32;i++){
  const a=i*PI/16,q=f.sub(0,0,a)
  q.box(0x999485,4.19,.133,0,2.642,.012,.023)
  q.box(0xafa27d,2.82,.145,0,.128,.016,.062)
  if(i%2===0){
   q.poly(i%4?0x8e8a7c:0x928573,[[.69,0],[1.124,-.141],[i%4?1.814:2.306,0],[1.124,.141]],.171)
  }
 }
 f.disc(0xb9ac8a,0,.179,0,.815)
 f.disc('stone',0,.185,0,.71)
 f.box(0x857f72,-9.91,-.253,0,8.98,.719,3.719)
 for(const k of both){
  f.box('wyStone',-10.94,.107,k*.925,10.28,.082,1.765)
  f.box(0xa1988a,-10.59,.122,k*1.861,9.91,.153,.158)
 }
 f.box(0x898575,-10.79,.13,0,9.894,.063,.098)
 f.poly('pave',[[-15.59,-1.881],[-15.59,1.904],[-20.1,6.342],[-20.1,-2.714]],.054)
 kit.grounds.push({id:p.id,poly:p.poly,height:(x,z)=>Math.hypot(x-f.x,z-f.z)<2.8?.163:.139})
 kit.grounds.push({poly:[f.p(-20,-2.44),f.p(-15.28,-1.91),f.p(-15.28,1.911),f.p(-20,6.177)],height:.055})
 const {quad,finish}=builder(kit,f)
 for(const arc of p.arcs){
  const edge=arc.map(([x,z])=>[x-f.x,z-f.z]),step=.639
  const point=(i,j,y)=>{
   const [u,v]=edge[i],r=1+step*j/11.68
   return [u*r,y,v*r]
  }
  for(let j=0;j<4;j++){
   const y=.035+.079*j,shade=j===0?0xb6b1a4:cream
   const poly=edge
   const at=(i,l)=>{const [u,,v]=point(i,l,y);return f.p(u,v)}
   kit.grounds.push({poly:poly.map((_,i)=>at(i,j)).concat(poly.map((_,i)=>at(i,j+1)).reverse()),height:y})
   for(let i=0;i<edge.length-1;i++){
    const a=point(i,j,y),b=point(i+1,j,y)
    const c=point(i+1,j+1,y),d=point(i,j+1,y)
    quad(0x988e79,a,point(i,j,-.415),point(i+1,j,-.415),b)
    quad(i%5?shade:quoin,a,b,c,d)
    f.beam(0xa39885,a,d,.016,.018)
    if(j===3)quad(0x948771,c,point(i+1,j+1,-.347),point(i,j+1,-.347),d)
    if(!i)quad(quoin,a,d,point(i,j+1,-.4),point(i,j,-.4))
    if(i===edge.length-2)quad(quoin,b,point(i+1,j,-.4),point(i+1,j+1,-.4),c)
   }
  }
 }
 finish()
}

function bankGrove(kit,map,env,A,stats){
 let state=634346
 const rand=()=>((state=(1664525*state+1013904223)>>>0)/4294967296)
 const f=A.segments[0].f
 const trunk=(s,v)=>{
  const [x,z]=f.p(s,v),r=Math.hypot(x-340.1,z+224.17),size=7.31+rand()*5.3
  if(r<16.016||x>305&&x<329&&Math.abs(z+223)<8.433||abs(v)<22.4)return
  if(kit.heightAt?.(x,z)>.083||env.inBlock(x,z,2.14)||env.inRoad(x,z,3.75)||!env.clear(x,z,2.25))return
  if(env.shoeLevel?.(x,z,0)>.001)return
  if(map.places.some(p=>Math.hypot(p.x-x,p.z-z)<4.57))return
  env.plant(rand()>.61?0:1,x,z,size,true)
  stats.bankTrees++
 }
 stats.bankTrees=0
 // Break the regular spacing near the open lawn and leave views through
 // the arch and from the far end of the promenade.
 for(const [u,U,v,V,n] of [
  [-38,47,-39,-20,74],[-23,48,-111,-72,51],[-40,36,20,42,67],[4,37,32,66,31],
  [33,72,58,132,124],[-114,-16,-49,-14,54],[-130,-95,17,72,81],[71,105,116,183,61],[78,140,131,211,77],
  [154,199,21,52,56],[170,251,43,149,147],[150,233,-117,-26,83],
  [-132,-28,8,123,157]
 ])for(let i=0;i<n;i++)trunk(u+rand()*(U-u),v+rand()*(V-v))
}

export function fengze(kit,map,env,A,axes,stats,hedges){
 const {len:L,w,r}=A,f=A.segments[0].f,h=s=>deckLevel(A,s)
 const section=name=>kit.object?.({id:'风则江廊桥 · '+name,name,source:'文渊路实景与桥梁资料',confidence:'形态参考，尺寸近似',width:2*w,depth:L})
 const wall=(a,b,v,width)=>map.walls.push({id:'WY2-'+map.walls.length,type:'median',low:true,points:[f.p(a,v),f.p(b,v)],width,ymax:r.crest+2.31})
 const poly=[f.p(-.003,-w),f.p(L+.003,-w),f.p(L+.003,w),f.p(-.003,w)]
 const height=(x,z)=>{
  const [s,v]=f.uv(x,z)
  return h(s)+(abs(v)>w-r.walk?.093:0)
 }
 kit.grounds.push({poly,id:r.id,height})
 env.addPaving?.('road',.055,()=>poly)
 r.railLines=both.map(k=>A.chain(0,L,k*(w-.16)))
 wall(0,L,0,2.349)
 kit.detail(false)
 env.wyLamp=kit.shade(new T.MeshStandardMaterial({name:'红绢灯',color:0xc83c2a,emissive:0xf21003,emissiveIntensity:0,roughness:.74}))
 section('拱券与桥墩')
 toes(map,f,A)
 abutments(A,kit,f,h)
 section('桥面引道')
 aprons(A,axes,kit,env)
 carriageway(A,kit,f,h,env,stats,hedges)
 for(const k of both){
  section(k>0?'东南廊':'西北廊')
  gallery(kit,A,k,f,h,wall)
 }
 section('河西岸亲水台')
 landing(kit,map,env)
 kit.object?.(null)
 bankGrove(kit,map,env,A,stats)
 kit.detail(false)
}
