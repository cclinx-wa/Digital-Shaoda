// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 82fd5aa6752d5b47
// 南山一至九幢。南北立面、阳明广场和屋顶的资料与估算见 spatial/yangming.md。
// Reuse the surveyed envelopes, existing shop fit-outs and window-room sockets.
// Offsets belong to the modelling frames, including both sets of stair returns.
import * as T from './three.module.js'
import {glazing,tube} from './rooms.js'
const {PI,sin,cos,min,max,abs,round,ceil}=Math
const both=[-1,1],black=0x283338,iron=0x424c4f,metal=0x777f80
const limestone=0xe3e4df,shade=0xb7bbb7,eaves=0xced1ce,alum=0xb1b6b5
// Shared folded shell. Each row describes the dropped hem, side seam,
// sleeve and neckline. The dark reverse is supplied by the closed back.
function shirtShell(){
 const pos=[],uv=[],index=[],n=14
 const cuts=[[1,.241,.023],[.954,.239,.027],[.636,.208,.039],[.426,.214,.046],[.461,.353,.061],[.229,.367,.058],[.128,.244,.049],[.036,.093,.044],[.059,.084,.037]]
 for(let j=0;j<cuts.length;j++){
  const [v,w,d]=cuts[j]
  for(let q=0;q<n;q++){
   const a=2*PI*q/n,k=cos(a),t=sin(a)
   const ripple=sin(9.27*k+.872*v+.4)*.022*sin(v*1.332)+.009*sin(k*19.1+v)
   const y=-v-.027*cos(k*4.79+v)*v+(j===6?.095*(1-abs(k)):0)
   pos.push(k*w+.021*v*v,y,d*t+ripple+.021*sin(v*4.33))
   uv.push(q/n,1-v)
   if(j){
    const p=j*n+q,r=j*n+(q+1)%n
    index.push(p-n,p,r, p-n,r,r-n)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(index)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 return g
}
export function yangming(map,kit,t){
 const {detail,shell,window,entry,block,laneFlight,seedOf,stone,market,Frame}=t
 const cloth=shirtShell()
 const glass=glazing(kit),glow=tube(kit)
 const seal=0x596260
 // Both faces stop at the same junction. No open balconies occupying
 // the glazed reading room, nor air units in its short roof upstand.
 function connection(b){
  if(!b.id.startsWith('NS-D'))return null
  const k=Number(b.id.slice(4))-1,col=Math.floor(k/3)
  if(k%3===2)return null
  return {x:[85.76,144.34,221.33][col],D:[7.306,6.247,5.227][col],dir:col?-1:1,front:k%3===0}
 }
 const behind=(b,f,u,v,w,d,y0=-.182,y1=23)=>block(b,f,u,v,w,d,y0,y1)
 function rail(e,u,y,v,len,side=false,silver=false,h=1.034){
  const a=side?PI*.5:0
  const m=silver?0x99a5a4:black
  e.box(m,u,y+h,v,len+.037,.054,.056,a)
  e.box(m,u,y+.131,v,len,.036,.042,a)
  detail(true)
  for(let q=1;q<=3;q++)e.box(silver?alum:iron,u,y+.131+q*(h-.131)*.25,v,len,.026,.032,a)
  const n=ceil(len/1.158)
  for(let q=0;q<=n;q++){
   const d=len*(q/n-.5)
   e.box(m,side?u:u+d,y+h*.5,side?v+d:v,.042,h+.018,.046)
  }
  detail(false)
 }
 // The stair is mirrored independently of the equipment shed. Keep the
 // cap and raised seams, but trim them to the surveyed return of the flight.
 function roofAccess(b,f){
  const k=Number(b.id.slice(4)),side=[4,7,8].includes(k)?1:-1,back=k===4||k>=7?1:-1
  const x=side*(f.w*.5-2.837),z=back*3.046
  return {side,back,x0:x-2.335,x1:x+2.335,z0:z-1.691,z1:z+1.691,walk:side*(f.w*.5-6.093)}
 }
 function end(b,e,H,n,unit,wall,seed,well){
  // Tower on the south, open return gallery to the north. The long light
  // slot is on the stair landing. Neither is a second stack of bedrooms.
  const p=e.s>0?1:-1
  const t=H+2.544,v=-p*5.74,slot=-p*6.956,lead=1.977
  const L=-1.328,R=4.151,U=(L+R)*.5*p,W=R-L
  const wing=(a,d,o,h,paint=wall)=>{
   const u=(a+d)*.5*p,span=d-a
   e.box(paint,u,h*.5-.061,o*.5-.031,span,h+.122,o+.062)
   e.box(0x818582,u,.168,o*.5,span+.022,.39,o+.054)
   e.box(0x474f52,u,h+.04,o*.5,span+.081,.105,o+.112)
   e.box(shade,u,h-.055,o*.5,span+.048,.082,o+.06)
   behind(b,e,u,o*.5,span,o,-.24,h+.153)
   for(let j=1;j<=n;j++){
    const y=j*unit
    for(const k of [0,.626])if(y+k<h-.19){
     e.box(0xa5aaa7,u,y+k,o+.006,span,.028,.021)
     for(let r of both)e.box(0xaaafab,u+span*.5*r,y+k,o*.5,.018,.029,o+.011)
    }
   }
  }
  wing(-8.819,-3.018,lead,t)
  wing(-3.018,L,1.343,H+.13)
  wing(R,5.273,2.341,H+1.51,0xb9bbb7)
  wing(5.273,8.764,.916,H+.104)
  if(well.side===p&&well.back>0){
   // Recess only the stair-facing corner. The projecting cap shelters the
   // opening. Its beam clears the landing and keeps the original outline.
   e.box(wall,-p*6.756,H+1.273,-1.396,3.752,2.569,2.841)
   e.box(wall,-p*3.864,H+1.273,-.033,2.032,2.569,.115)
   e.box(wall,-p*3.864,t-.096,-1.428,2.032,.192,2.782)
  }else e.box(wall,v,H+1.273,-1.396,5.784,2.569,2.841)
  e.box(0x41494c,v,t+.037,-1.396,5.856,.112,2.889)
  e.box(0x30383a,v,t+.094,-.463,5.658,.024,4.613)
  for(const s of both){
   e.box(0x6a7273,v+s*2.824,t+.164,-.415,.081,.191,4.699)
   e.box(0x626965,v,t+.175,-.414+s*2.315,5.722,.169,.084)
  }
  const vent=p*(well.side===p&&well.back<0?5.422:4.82)
  e.box(0x41494a,vent,H+.72,-.911,1.061,1.427,2.099)
  e.box(0x60665f,vent,H+1.501,-.911,1.122,.088,2.122)
  for(let j=0;j<=n;j++){
   const y=j*unit+1.465-(j===n?.311:0)
   e.box(0xe4e6e2,slot,y,lead+.028,1.401,2.691,.077)
   e.box(0x444d4f,slot,y,lead+.072,1.237,2.633,.062)
   window(e,slot,y,1.127,2.541,j<n&&seed(j,64)>.47?'lit':'glass',alum,lead+.115,1,false)
   e.box(0x98a098,slot,y+.049,lead+.186,1.185,.049,.072)
   e.box(0xa1a8a6,slot,y-1.286,lead+.165,1.302,.066,.233)
  }
  // The old continuous collision prism filled the gallery. Match the
  // finished floor to the active room slab and leave the moving portal
  // to floorPlans. The return walls, sill, rails and appliances are solids.
  const floor=j=>j===n?H+.19:j?j*unit+.126:.37
  for(let j=0;j<n;j++){
   const deck=floor(j),top=floor(j+1)-.361,height=top-deck,y=deck+height*.5
   e.box(wall,U,deck-.189,1.12,W+.112,.344,2.307)
   e.box(0xa9ada8,U,deck-.009,1.134,W+.019,.028,2.278)
   const center=.196,gap=1.646,head=deck+2.31
   for(const [a,d] of [[L,center-gap*.5],[center+gap*.5,R]]){
    const u=(a+d)*.5*p
    e.box(0xb8bdb7,u,y,.073,d-a,height,.155)
    e.box(0x707b7a,u,deck+.069,.164,d-a,.127,.028)
   }
   e.box(0xb8bdb7,p*center,(top+head)*.5,.073,gap,top-head,.155)
   e.box(0xd6d9cd,U,top-.028,1.068,.81,.052,.207)
   for(const r of both)e.box(wall,U+r*(W*.5-.101),y,2.097,.241,height,.338)
   rail(e,U,deck,2.176,W-.357)
   rail(e,p*(L+.09),deck,1.706,.911,true)
   kit.site?.('栏杆',e.p(U,2.176),deck+1.034,.044)
   if(j>0&&seed(j,178)<.46){
    const x=U+1.51*p
    e.box(0x789092,x,deck+.298,1.008,.577,.574,.391)
    e.box(0xbbc9c2,x,deck+.605,1.004,.619,.068,.427)
    e.box(0x444e4b,x,deck+.492,1.221,.33,.088,.036)
    detail(true)
    e.box(0x535b5b,x,deck+.642,1.004,.451,.017,.303)
    e.box(0x93b7a9,x+p*.08,deck+.492,1.242,.089,.038,.007)
    for(const k of both)e.box(iron,x+k*.19,deck+.022,1.008,.056,.035,.311)
    e.cyl(0xb4bcb6,x+.354*p,deck+.33,.836,.023,.023,.64,8)
    e.box(0xb4bcb6,x+.354*p,deck+.632,.48,.043,.044,.721)
    detail(false)
   }
   if(j%3===1)e.box(0x758b91,U+.972*p,deck+1.036,2.176,.51,.066,.106)
  }
  e.box(wall,U,H+.0095,1.132,W+.189,.361,2.309)
  e.box(0x555a5d,U,H+.2215,1.149,W+.188,.063,2.331)
  const X=7.921*p
  e.cyl(0xebece9,X,H*.494,.956,.069,.07,H-.184,8)
  detail(true)
  for(let k=0;k<2*n;k++)e.cyl(metal,X,(k+.24)*unit*.5,.956,.089,.093,.041,9)
  for(let j=0;j<3;j++)e.box(0x9b9e94,p*4.818,.267+j*.512,2.364,.627,.162,.059)
  detail(false)
 }
 // Small laundry racks, drain trays and louvres remain in the near batches.
 function outdoorUnit(e,x,y,z,dir){
  e.box(0xc9c9be,x,y,z,.791,.624,.454)
  e.box(iron,x-dir*.082,y,z+.235,.474,.459,.029)
  detail(true)
  for(let j=-3;j<=3;j++)e.box(alum,x-dir*.081,y+j*.056,z+.261,.449,.023,.029)
  e.box(0x7b9196,x+dir*.272,y+.114,z+.241,.121,.051,.023)
  e.box(0x969c98,x,y-.334,z-.061,.837,.069,.614)
  e.box(0x788286,x+dir*.428,y-.012,z,.084,.338,.135)
  detail(false)
 }
 function line(e,u,base,pitch,dir,depth,seed,j,k,live=false){
  detail(true)
  const x=u-dir*(live?(pitch-.16)*.25:pitch*.159),z=depth-(live?.123:.334),y=base+1.991
  const coat=seed(j+151,k-64),b=seed(j,k-370)
  const cols=[0x8f9da4,0x647278,0xc4c0af,0xa3918a,0xe5e3d9,0x344859,0x717b85,0xa1aca6]
  e.box(0x8f9592,x,y,z,1.595,.031,.037)
  for(const s of both){
   const h=x+s*.71
   e.box(iron,h,y+.414,z,.026,.851,.03)
   e.box(metal,h,y+.793,z-.046,.129,.138,.157)
   e.box(0x979d9b,h,y+.818,z*.5,.05,.046,z+.125)
  }
  for(let q=0;q<(coat<.38?1:2);q++){
   const side=q===0?1:-1,m=cols[Math.floor(seed(j*9+q,k+46)*cols.length)]
   const h=x+side*.32,c=y-.096
   e.box(iron,h,c+.026,z,.023,.143,.024)
   const L=q?.566+b*.151:.586+b*.176
   const [a,v]=e.p(h,z)
   if(kit.batch)kit.batch(cloth,kit.mat('generic'),a,c,v,.873-.06*q,L,1.,e.a+.17*sin(j*4.69+q+k),m,'noshadow')
   else e.box(m,h,c-L*.5,z,.389,L,.084)
   e.box(0x878b82,h,c-.061,z,.298,.022,.022)
   e.box(0xc5c2b6,h,c-.034,z-.019,.124,.017,.073)

  }
  detail(false)
 }
 // Keep each original bay, including the notched clothes-drying strip.
 // Link only surveyed openings. A fixed sidelight meets the new active
 // leaf at its jamb, so the old glazing and curtains cannot span the door.
 function bayOpening(e,g,u,pitch,dir,Y,soffit,lit,fold){
  const center=e.local(...g.c)[0],h=g.y+g.h,trim=0x424f55,wall=0xc0c2be
  const lo=u-pitch*.5+.098,hi=u+pitch*.5-.098
  const left=center-g.w*.5,right=center+g.w*.5
  const offset=pitch*.5-.60
  // Move the condenser to the wider reveal only when the normal mounting
  // point would overlap the sliding panel. Leave the entire opening clear.
  const side=abs(u+dir*offset-center)<g.w*.5+.476?-dir:dir
  const ac=u+side*offset
  e.box(wall,(lo+hi)*.5,(h+soffit)*.5,.071,hi-lo,soffit-h,.152)
  for(const [a,b,k] of [[lo,left,-1],[right,hi,1]]){
   const w=b-a,x=(a+b)*.5
   if(w<.719){
    e.box(wall,x,(Y+h)*.5,.071,w,h-Y,.152)
    continue
   }
   const sill=Y+(k===side?.875:.547),span=w-.148,y=(sill+h)*.5
   e.box(wall,x,(sill+Y)*.5,.071,w,sill-Y,.152)
   e.box(lit?'lit':'glass',x,y,.164,span,h-sill,.093)
   for(const t of [-1,1])e.box(trim,x+t*(w-.074)*.5,y,.143,.074,h-sill,.142)
   e.box(iron,x,sill,.184,w,.067,.209)
   e.box(trim,x,h-.033,.18,span,.066,.109)
   if(w>1.64)e.box(trim,x,y,.182,.052,h-sill,.132)
   if(fold<.32&&k!==side&&w>.816){
    detail(true)
    const cloth=fold<.12?0x9ba6b5:fold<.22?0xcac8bd:0x87a3a7
    for(let i=0;i<5;i++)e.box(cloth,x+k*(span*.5-.044-i*.067),y,.065+.014*cos(i*2.61),.072,h-sill-.038,.042)
    detail(false)
   }
  }
  return {ac,side,center}
 }
 function elevation(b,e,front,n,unit,H,wall,rnd){
  const half=e.w*.5,open=front&&b.groundUses,access=front&&b.id==='NS-D3'
  const occupied=open?market(b,e,wall):()=>false
  const span=e.w-2.26,count=access?16:2*round(span/7.93),pitch=span/count
  const sign=b.id==='NS-D1'&&front
  const plans=kit.floorPlans?.buildings.find(q=>q.id===b.id),bays=new Map()
  if(plans)for(const l of plans.levels){
   for(const g of l.links||plans.templates?.[l.t]?.links||[]){
    if(g.bay?.face===(front?1:-1))bays.set((l.n-1)*count+g.bay.j,g)
   }
  }
  const thread=(i,k)=>rnd(i+(front?264:0),k-112)
  const deck=1.472,branch=connection(b)
  const join=branch&&branch.front===front?branch:null
  if(!open)e.box(0x858782,0,.315,.16,e.w,.669,.37)
  e.box(wall,0,H-.328,.766,e.w+.206,.963,1.585)
  e.box(0x9d9f9a,0,H-.148,1.568,e.w+.184,.022,.014)
  e.box(0x565c5d,0,H+.172,.792,e.w+.293,.074,1.598)
  e.box(sign?0xa0cbcb:limestone,0,unit-.009,.627,e.w+.019,.246,1.291)
  e.box(sign?0x709a9d:0x989e9a,0,unit-.167,1.211,e.w,.091,.11)
  for(const s of both){
   let u=(half-.479)*s
   e.box(wall,u,(H+unit)*.5,.686,.987,H-unit,1.414)
   for(let j=1;j<n;j++)e.box(0xa6a9a5,u,j*unit+.136,1.398,.984,.023,.012)
   if(sign){
    e.box(0x9ecbce,u,1.607,.304,1.042,3.226,.695)
    for(let j=0;j<4;j++)e.box(0x436368,u,.543+j*.73,.659,1.031,.024,.016)
    behind(b,e,u,.307,1.046,.711,-.134,3.178)
   }
   // A slim metal return between the end wall and the balcony stack.
   e.cyl(0xbcc1bd,u-s*.407,H*.566,1.431,.061,.064,H*.814,9)
  }
  for(let j=0;j<count;j++){
   const u=(j+.5-count*.5)*pitch,dir=(j%2?1:-1)
   const next=join&&abs(e.p(u,0)[0]-join.x)<join.D*.5+pitch*.5-.086
   if(!next&&!occupied(u,pitch*.381)&&(!front||abs(u)>4.172)&&!(access&&j>=count-3)){
    window(e,u,1.842,pitch*.671,1.749,'glass',iron,.123,3)
   }
   const stack=u-pitch*.5
   e.box(wall,stack,(H+unit)*.5,.683,.196,H-unit+.166,1.406)
   if(!next&&j%2&&!(access&&j>=count-3)){
    e.cyl(0xadb3af,stack,(H+unit)*.5,1.421,.054,.054,H-unit-.128,8)
    if(!occupied(stack,.19)&&!(front&&abs(stack)<5.166))e.cyl(0x838a84,stack,unit*.507,.299,.062,.066,unit,8)
    detail(true)
    for(let k=1;k<n;k++)e.cyl(0x757c77,stack,unit*k+.251,1.427,.071,.071,.046,8)
    detail(false)
   }
   for(let k=1;k<n;k++){
    const gate=bays.get(k*count+j)
    const base=k*unit,Y=gate?.y??(base+.261),y=Y+1.287,r=thread(j,k)
    if(next&&k<=2){
     e.box(wall,u,base+unit*.488,.11,pitch-.129,unit+.123,.269)
     if(k===2){
      window(e,u,base+2.18,pitch*.595,1.206,'glass',iron,.265,3)
      e.box(metal,u,base+2.822,.352,pitch*.622,.083,.31)
     }
     continue
    }
    if(access&&k===1&&j===count-3){
     laneFlight(b,e.sub(u,0,pitch,4.3),unit,wall,pitch)
     continue
    }
    const split=k===n-1||access&&k===1&&j>count-3?0:1,depth=deck+split*.673,plate=pitch-.16
    const offset=-dir*plate*.25
    // A notch beside every second condenser. The outer strip returns to
    // the next door on the same floor. Top floor is flush with the parapet.
    const top=gate?Y+.004:Y,soffit=k===n-1?H-.8095:Y+unit-.238
    e.box(wall,u,top-.121,.717,plate,.242,deck+.066)
    if(split)e.box(wall,u+offset,top-.120,deck+.314,plate*.5,.239,.733)
    const W=pitch*.62,wx=u-dir*pitch*.081,fold=thread(j+84,k+15)
    const live=gate&&bayOpening(e,gate,u,pitch,dir,Y,soffit,r<.297,fold)
    if(!live){
     e.box(0xc0c2be,u,y+.08,.054,pitch-.193,2.809,.14)
     e.box(0x343c3c,wx,y,.149,W+.137,2.614,.097)
     e.box(r<.297?'lit':'glass',wx,y,.231,W,2.497,.129)
     e.box(0x5c6665,wx+.138*dir,y,.323,.067,2.531,.066)
     e.box(iron,wx,y+.793,.327,W,.061,.072)
    }
    if(split){
     rail(e,u+offset,Y,depth-.069,plate*.5-.073)
     rail(e,u-offset,Y,deck-.067,plate*.5-.069)
     rail(e,u,Y,deck+.264,.713,true)
     rail(e,u-dir*(plate*.5-.058),Y,deck+.251,.777,true)
    }else rail(e,u,Y,deck-.061,plate-.114)
    const ac=live?.ac??u+dir*(pitch*.5-.668)
    if(r>.11){
     outdoorUnit(e,ac,Y+.433,.817,live?.side??dir)
     if(live)for(const k of both)e.box(metal,ac+k*.277,Y+.036,.772,.072,.069,.535)
    }
    if(thread(j+83,k+15)<.391)line(e,u,Y,pitch,dir,depth,thread,j,k,!!live)
    detail(true)
    if(!live)e.box(0x9e9e93,wx,Y+.044,.317,W+.134,.076,.267)
    if(!live&&fold<.32){
     let cloth=[0xb7b7ad,0x9faeaf,0xae948b,0xd2c8b6][Math.floor(r*4)]
     for(let i=0;i<6;i++)e.box(cloth,wx-dir*(W*.5-.049-i*.072),y,.363+.017*cos(i*2.633),.082,2.378,.057)
    }
    const rackX=u+offset
    if(r>.84){
     let cloth=r>.943?0x798c99:r>.883?0xc5b8a6:0x879793
     e.box(cloth,rackX,Y+1.05,depth-.055,.493,.077,.109)
     for(let q=-2;q<=2;q++){
      const len=.493+cos(q+r*2)*.061
      e.box(cloth,rackX+q*.093,Y+1.068-len*.5,depth+.022*sin(q*2+r),.101,len,.042)
     }
    }else if(r<.252){
     e.box(0x758b95,rackX,Y+1.05,depth-.059,.391,.042,.088)
     // On a flush slab the tub shares the narrow side of the rail.
     // Use the clearer end, allowing the whole foot sweep of a walk.
     let x=rackX
     if(live&&!split){
      const left=u-live.side*(pitch*.5-.363),right=ac-live.side*.746
      x=abs(left-live.center)>abs(right-live.center)?left:right
     }
     e.cyl(0x999e9c,x,Y+.197,depth-.376,.168,.124,.367,8)
     e.cyl(0xb8b4a7,x,Y+.379,depth-.376,.18,.18,.038,8)
    }
    detail(false)
   }
  }
  e.box(wall,span*.5,(unit+H)*.5,.688,.191,H-unit,1.413)
  // The former full-height mass is only for export or an unconverted
  // elevation. In the live model the fitted walls and rails own contact.
  if(bays.size)return
  if(access){
   const x=(count*.5-2.5)*pitch
   behind(b,e,0,.985,e.w,2.261,unit*2-.196,H+.209)
   behind(b,e,(x-pitch*.5-half)*.5,1.004,x-pitch*.5+half,2.219,unit-.236,unit*2)
   behind(b,e,(x+pitch*.5+half)*.5,.655,half-x-pitch*.5,1.596,unit-.236,unit*2)
  }else behind(b,e,0,1.019,e.w,2.232,unit-.236,H+.209)
 }
 function roofLine(b,f,H,rnd,wall,well){
  const W=f.w,D=f.d,h=H+.094,l=W*.5-1.13
  const {x0,x1,z0,z1,walk}=well
  // Cut both the continuous backing slab and each rib at the stairwell.
  // Emit no triangles or invisible skin across the void.
  function course(m,x,y,w,t,d){
   const a=x-w*.5,b=x+w*.5
   if(a>=x1||b<=x0){f.box(m,x,y,0,w,t,d);return}
   if(a<x0)f.box(m,(a+x0)*.5,y,0,x0-a,t,d)
   if(b>x1)f.box(m,(b+x1)*.5,y,0,b-x1,t,d)
   const lo=max(a,x0),hi=min(b,x1)
   for(const [c,e] of [[-d*.5,z0],[z1,d*.5]])f.box(m,(lo+hi)*.5,y,(c+e)*.5,hi-lo,t,e-c)
  }
  course(0x41494f,0,h-.064,W-.082,.127,D-.184)
  const trays=round(W/1.595)
  for(let i=0;i<trays;i++){
   const d=W/trays
   course(i%2?0x505961:0x4c555c,(i-(trays-1)*.5)*d,h+.008,d-.033,.021,D-.362)
  }
  for(const s of both){
   f.box(0x666c6f,0,h+.129,s*(D*.5-.057),W,.302,.176)
   f.box(0x4d5659,0,h+.302,s*(D*.5-.057),W+.064,.059,.221)
   f.box(0x64686a,s*(W*.5-.071),h+.126,0,.141,.276,D-.088)
  }
  // A small pump house next to a pair of ribbed, rolled-steel tanks.
  const side=[1,4,7].includes(b.planNumber)?-1:1
  const setback=[2,7,8,9].includes(Number(b.id.slice(4)))?10.646:7.226
  const x=(W*.5-setback)*side,z=b.planNumber===5?1.162:.349
  const c=f.sub(x,z),deck=h+.013,head=deck+2.25,top=h+2.78
  // Reuse the 4.529 x 3.738 m enclosure. Clear internal dimensions are
  // 4.20 x 3.36 m. The old painted door now has a genuine 1.50 m reveal.
  const pane=(a,b,v,base=deck)=>c.box(wall,(a+b)*.5,(base+top)*.5,v,b-a,top-base,.189)
  for(const j of both)c.box(wall,j*2.18225,(deck+top)*.5,2.784,.1645,top-deck,3.36)
  pane(-2.2645,2.2645,1.0095)
  pane(-2.2645,-1.238,4.5585)
  pane(.262,2.2645,4.5585)
  pane(-1.238,.262,4.5585,head)
  c.box(eaves,0,deck+2.67,2.784,4.20,.16,3.36)
  c.box(0x454c4e,0,h+2.819,2.784,4.793,.156,3.947)
  c.box(0x737b7b,0,h+2.908,2.784,4.453,.066,3.636)
  outdoorUnit(c,1.185,h+.52,5.059,1)
  for(const j of both){
   c.box(iron,1.185+j*.303,h+.144,4.969,.057,.065,.681)
   c.box(iron,1.185+j*.303,h+.313,4.661,.055,.383,.05)
  }
  const tz=-.834
  for(let i=0;i<2;i++){
   const X=2.671*(i-.5),R=1.043+.067*rnd(i,513),a=h+.317
   c.box(0x777e80,X,h+.161,tz,2.079,.306,2.081)
   c.cyl(0xa7aeac,X,a+1.025,tz,R,R,2.079,24)
   c.cyl(0xd7d9d4,X,a+2.116,tz,.574,R,.142,24)
   c.cyl(0x949899,X,a+2.207,tz,.45,.576,.067,24)
   c.cyl(0xcbd0ce,X,a+2.284,tz,.322,.348,.131,20)
   c.cyl(0x697476,X,a+.053,tz,R+.048,R+.056,.123,24)
   for(let j=1;j<=13;j++){
    c.cyl(j%3===0?0xa1a7a6:0xe0e2df,X,a+.137+j*.141,tz,R+.038,R+.052,.043,24)
   }
   detail(true)
   for(let k of both){
    c.cyl(iron,X+.247*k,a+1.149,tz-R-.084,.026,.026,2.264,8)
   }
   for(let k=0;k<8;k++)c.box(iron,X,a+.234+k*.282,tz-R-.088,.466,.027,.033)
   detail(false)
  }
  const t=round((W-3.94)/3.82)
  const p=2*(l-1.161)/t
  for(let j=0;j<t;j++){
   const u=(j+.5-t*.5)*p
   f.box(0xa39d87,u,h+.188,-6.66,.179,.299,.883)
   if(abs(x-u)<3.866||abs(u-walk)<1.14)continue
   for(let k of both){
    const v=k*2.979
    if(u>x0-.61&&u<x1+.61&&v>z0-.6&&v<z1+.6)continue
    f.box(0x343c3f,u,h+.125,v,.712,.211,.738)
    f.box(0x565e5e,u,h+.332,v,.488,.271,.496)
    f.box(0x343a3b,u,h+.536,v,.461,.167,.462)
    f.box(0x98988a,u,h+.677,v,.796,.129,.791)
    const pipe=u+p*.338
    if(pipe>x0-.58&&pipe<x1+.58||abs(pipe-walk)<.81)continue
    detail(true)
    f.cyl(0xd3d7d6,pipe,h+.353,v*.552,.066,.077,.648,9)
    f.cyl(0x5f686e,pipe,h+.678,v*.552,.089,.089,.035,9)
    detail(false)
   }
  }
  for(let q=0;q<3;q++)f.box([0x949088,0x725c4c,0x454d51][q],0,h+.363,-6.77+q*.225,W-.69,.133,.142)
  // Route the return pipe just inside the eaves. The south-hand flights
  // would otherwise rise through the old run along the middle of the cap.
  for(const k of both){
   const u=k*(W*.5-.382)
   f.box(0xe6e5da,u,h+.318,3.797,.091,.077,7.642)
   for(const v of [.14,2.53,4.71])f.box(metal,u,h+.149,v,.103,.272,.112)
  }
  f.box(0xd6d7cc,0,h+.306,7.559,W-.77,.087,.094)
  for(let i=0;i<t;i++)f.box(metal,(i+.5-t*.5)*p,h+.135,7.559,.125,.261,.109)
  // V15 shows the truss fixed to the high stair cap, rising past the
  // tanks. STREET60 and 61 give the silhouette, not an equipment survey.
  if([5,2,1].includes(b.planNumber)){
   const south=b.planNumber===5
   const a=f.sub(side*(W*.5-.254),4.982)
   const base=H+2.665,rise=south?14.17:9.137,k=south?15:10
   const boom=base+rise-.394
   a.box(0x62686b,0,base+.031,0,1.313,.251,1.316)
   const leg=(i,y)=>{const t=2*i*PI/3-.075,r=.452-.15*y/rise;return[r*cos(t),base+y,r*sin(t)]}
   for(let i=0;i<3;i++){
    const az=i*2*PI/3
    a.cyl(0x778181,.407*cos(az),base+.161,.407*sin(az),.102,.124,.297,8)
    a.beam(iron,leg(i,.076),leg(i,rise),.082)
    for(let j=0;j<k;j++){
     const y=rise*j/k,d=rise/k
     a.beam(metal,leg(i,y),leg(i+1,y+d),.042)
     a.beam(0x575e61,leg(i,y),leg(i+1,y),.043)
     if(j<3||j>=k-4)a.beam(iron,leg(i+1,y),leg(i,y+d),.037)
    }
    const r=south?1.065:1.179,q=a.sub(0,0,0,0,az)
    for(let s of both){
     q.box(metal,0,boom-.929+.751*s,.595,.058,.069,1.134)
     if(south)q.box(0x636c6f,0,boom-2.896+.664*s,.583,.061,.066,1.129)
    }
    q.cyl(alum,0,boom-1.122,r,.042,.051,3.776,9)
    q.box(0x9ea4a2,0,boom-.972,r+.063,.583,1.823,.121)
    q.box(0xc2c6c2,0,boom-.972,r+.179,.554,1.785,.129)
    if(south)q.box(0xcbcac5,0,boom-2.986,r+.161,.385,1.51,.244)
    for(let j=0;j<3;j++)q.box(0x454d51,(j-1)*.117,boom-1.934,r+.089,.061,.156,.059)
    detail(true)
    q.beam(metal,[0,boom-1.891,r+.107],[0,boom-2.191,.58],.032)
    q.beam(metal,[0,boom-2.191,.58],[0,base+.114,.198],.026)
    q.box(iron,0,base+.198,.752,.116,.102,.909)
    detail(false)
   }
   a.cyl(alum,0,boom+1.406,0,.044,.063,south?5.869:4.054,8)
   a.cyl(iron,0,base+rise*.52,0,.05,.082,rise,8)
   for(let j=0;j<k*3;j++)a.box(0x727c80,.382-j*.158/(3*k),base+.254+j*rise/(3*k),0,.228,.023,.413)
  }
 }
 function windowTable(f,X,y,z,len,j){
  const oak=0x9c7451,top=0xc6a479
  f.box(oak,X,y+.674,z,len,.174,.733)
  f.box(top,X,y+.777,z,len+.079,.073,.809)
  for(const s of both)f.box(iron,X+s*(len*.5-.133),y+.368,z,.071,.749,.678)
  const n=max(1,round(len/1.136))
  for(let k=0;k<n;k++){
   const u=X+len*((k+.5)/n-.5),v=z-.52+(k%2?.044:-.104)
   for(const s of both){
    f.box(iron,u+s*.19,y+.251,v,.039,.044,.365)
    for(const t of both)f.box(iron,u+s*.19,y+.219,v+t*.16,.034,.438,.035)
    f.box(iron,u+s*.19,y+.51,v-.169,.034,.31,.036)
   }
   f.box(top,u,y+.437,v,.453,.069,.462)
   f.box(oak,u,y+.737,v-.189,.448,.275,.054)
   const laptop=(j+k)%3===1
   for(let q=0;q<2+(k+j)%4;q++){
    const bx=u+(laptop?.166:0)+.031*cos(q),by=y+.836+.045*q
    f.box([0x795140,0xb8a681,0x527575,0xc09e6b][(j+q)%4],bx,by,z,.27,.045,.189)
    detail(true)
    f.box(0xece4cd,bx-.004,by,z-.017,.25,.031,.159)
    detail(false)
   }
   if(laptop){
    f.box(black,u-.237,y+.984,z,.432,.273,.037)
    f.box(0x506570,u-.237,y+.988,z-.021,.393,.237,.011)
    f.box(iron,u-.237,y+.831,z-.098,.425,.036,.22)
    detail(true)
    f.box(black,u-.237,y+.851,z-.087,.384,.005,.113)
    f.box(0x899194,u-.237,y+.851,z-.175,.143,.005,.047)
    f.box(0x9cb8b2,u-.237,y+.893,z-.028,.375,.014,.003)
    detail(false)
   }
  }
 }
 function gridded(e,at,y,w,h,n=4,m=limestone){
  e.box(glass,at,y,0,w,h,.047)
  for(let k=0;k<=n;k++){
   const v=at+w*(k/n-.5)
   e.box(m,v,y,0,k===0||k===n?.117:.068,h+.112,.126)
  }
  for(let k=0;k<=3;k++)e.box(m,at,y+h*(k/3-.5),.014,w+.153,k===3||!k?.11:.062,.152)
  e.box(0x949b99,at,y-h*.5-.087,.056,w+.209,.091,.314)
 }
 function flight(b,f){
  const h=1.133,d=1.847,N=7,D=.32,E=d+N*D,span=4.776,L=span/2
  f.box(0x959a94,0,h*.5-.07,d*.5,span+.076,h+.14,d)
  f.box(stone,0,h-.037,d*.5,span+.077,.074,d)
  f.box('pave',0,-.077,E+2.052,span+.677,.281,4.144)
  f.ground(0,d*.5,span,d+.031,h)
  const rise=(h-.064)/N
  f.ground(0,d+N*D*.5,span,N*D+.023,(x,z)=>h-(h-.064)*max(0,min(1,(f.local(x,z)[1]-d)/(E-d))))
  for(let j=0;j<N;j++){
   const y=h-j*rise,z=d+D*(j+.5)
   f.box(0x92988f,0,y*.5-.115,z,span,y+.065,D+.004)
   f.box(0xadaea6,0,y-.043,z+.014,span+.014,.087,D+.028)
   for(let q of [0,1])f.box(0x626862,0,y+.003,z+.136-q*.026,span-.087,.012,.012)
  }
  for(const s of both){
   const u=s*L
   for(let j=0;j<=N;j++){
    const a=h-j*rise
    f.box(0x6b736a,u,a*.5+.086,d+D*j,.279,a+.382,D+.013)
    if(j%2===0)f.box(iron,u,a+.617,d+j*D,.044,.84,.044)
   }
   f.box(stone,u,h*.5+.122,d*.5-.03,.286,h+.449,d)
   f.box(metal,u,h+.339,d*.5,.318,.088,d)
   f.beam(metal,[u,h+.358,d],[u,.422,E],.342,.106)
   for(let v of [.69,1.026]){
    f.box(0x8b6e4a,u,h+v,d*.5,.069,.061,d)
    f.beam(0x8b6e4a,[u,h+v,d],[u,v+.064,E],.069)
   }
   for(let v of [.089,.911])f.box(iron,u,h+.65,v,.047,.776,.045)
   behind(b,f,u,E*.5,.296,E+.426,-.174,h+1.102)
  }
  return h
 }
 function court(b,wall){
  const other=map.buildings.find(o=>o.id==='NS-D'+(1+Number(b.id.at(-1))))
  if(!other)return
  const {x,D,dir}=connection(b),plaza=dir>0,v=D*.5
  const q=[(844-b.z-b.depth*.5)*dir,(844-other.z+other.depth*.5)*dir]
  const A=min(...q)-.082,B=max(...q)+.082,L=B-A,U=(A+B)*.5
  const floor=3.996,top=7.094,tunnel=3.676
  const f=new Frame({x,z:844,w:L,d:D,a:dir*PI*.5})
  // The two school plans outline a narrow link. A clear opening on R120
  // is kept across the residential court at the same ground level.
  // Leave the room volumes clear. The perimeter, sill, furniture and
  // mullion solids are registered by the same kit as the main buildings.
  // The 600 mm stair returns at the ends come from the indoor plans.
  f.ground(U,0,L,D-.162,floor,true)
  f.box(0x777f79,U,floor-.283,0,L,.496,D+.062)
  f.box(0xc0c0b4,U,floor-.034,0,L,.068,D+.061)
  f.box(0x3d4548,U,top+.156,0,L,.288,D+.029)
  f.box(0xc3c6bb,U,top-.022,0,L,.106,D+.025)
  f.box(0x939690,U,top+.312,0,L-.413,.061,D-.326)
  for(const s of both){
   const a=s<0?A:tunnel,bx=s<0?-tunnel:B
   const z=(a+bx)*.5,w=bx-a
   const apron=plaza&&s>0?flight(b,f.sub(z,v)):.102
   f.box(0x8e8d83,z,apron*.5-.094,0,w,apron+.188,D)
   f.box(stone,z,apron-.038,0,w,.075,D)
   for(const u of [a+.124,bx-.124]){
    f.box(wall,u,(floor+apron)*.5,0,.273,floor-apron,D+.13)
    f.box(0x878a83,u,.382,0,.306,.717,D+.156)
   }
   f.ground(z,0,w-.265,D,apron,true)
   const number=z*dir>0?161:163
   const gap=1.75,doorH=2.19,head=3.459
   // A gap is cut through *all* the layers of the wall. The glazing and
   // moving leaves in these openings belong to floorPlans.doorFrame.
   function web(g,m,y,h,d,depth,length){
    const width=(length-gap)*.5
    for(const k of both)g.box(m,k*(width+gap)*.5,y,d,width,h,depth)
   }
   function plaque(g,n,caption,v){
    g.box(0x244b4b,1.465,apron+1.578,v,1.017,.26,.042)
    g.box(0xcba86e,.989,apron+1.578,v+.022,.046,.26,.012)
    g.sign(n+' '+caption,1.487,apron+1.578,v+.024,.911,.207,'#f6f1df','#244b4b')
   }
   for(let r of both){
    const frame=f.sub(z,r*(v-.052),w,1,r>0?0:PI)
    const stair=apron>1&&r>0,opening=r>0?gap:.217,span=(w-.475-opening)*.5
    const bottom=apron+.872,glassTop=3.218
    if(r>0){
     const lintel=apron+doorH
     frame.box(wall,0,(head+lintel)/2,0,gap,head-lintel,.248)
     frame.box(0x929a95,-1.09,apron+1.126,.18,.148,.232,.103)
     frame.box(0x2e3c3d,-1.09,apron+1.151,.25,.114,.122,.055)
     frame.box(0x9edfc0,-1.09,apron+1.07,.277,.07,.012,.004)
     frame.box(0x929998,0,apron+.003,.06,gap,.006,.298)
     if(stair){
      frame.box(stone,0,floor-.47,.638,5.652,.159,1.473)
      frame.box(0x616965,0,floor-.393,1.379,5.742,.084,.122)
      frame.box(glow,0,3.39,1.058,.999,.067,.153)
     }
     plaque(frame,number,'自习室',.172)
    }else frame.box(wall,0,head*.5,0,opening,head,.217)
    for(const side of both){
     const at=side*(span+opening)/2
     frame.box(wall,at,bottom*.5,0,span,bottom,.224)
     frame.box(wall,at,(head+glassTop)/2,0,span,head-glassTop,.245)
     frame.box(wall,side*(opening+.17)/2,(bottom+glassTop)/2,0,.18,glassTop-bottom,.235)
     frame.box(wall,side*(w*.5-.277),(bottom+glassTop)/2,0,.103,glassTop-bottom,.218)
     gridded(frame,at+side*.057,(bottom+glassTop)*.5,span-.355,glassTop-bottom,4)
     // Turn the rear row towards its own window. At each door the table
     // splits into two desk banks, including the original laptop seats.
     const inner=max(1.053,v>3.5&&r>0?1.267:1.096),edge=w*.5-.448
     if(!stair||side<0)windowTable(frame,side*(inner+edge)/2,apron,-min(1.073,v*.4),edge-inner,side+1)
     else frame.box(0xb5a78b,at,apron+.392,-.454,span-.626,.783,.537)
    }
   }
   const middle=f.sub(z,0,w,D),lintel=apron+doorH
   web(middle,0xb7b3a6,(head+apron)*.5,head-apron,0,.132,w-.356)
   web(middle,0x75624d,apron+.112,.224,0,.159,w-.409)
   middle.box(0xb7b3a6,0,(head+lintel)/2,0,gap,head-lintel,.132)
   plaque(middle,number+1,'阅览间',.092)
   if(apron>1){
    middle.box(0x5d6d61,-2.639,apron+1.339,.104,2.623,.904,.068)
    for(let k=0;k<4;k++)middle.box(0xebe9de,-3.38+k*.496,apron+1.336,.142,.37,.591,.012)
   }
   for(const j of both)for(const r of both){
    const h=z+w*j*.251
    f.box(iron,h,3.417,r*v*.492,1.336,.088,.276)
    f.box(glow,h,3.368,r*v*.492,1.211,.022,.21)
   }
  }
  f.box('pave',0,.018,0,2*tunnel,.071,D+.283)
  for(let k of [-1,0,1]){
   const a=k*(v-.689)
   f.box(0xe1e0d9,0,floor-.654,a,2*tunnel+.169,.363,.498)
   f.box(iron,0,floor-.839,a,1.35,.09,.36)
   f.box(glow,0,floor-.895,a,1.214,.058,.308)
   const [x,z]=f.p(0,a)
   kit.lamps?.push(x,floor-1.021,z)
  }
  for(let k of both){
   const frame=f.sub(U,k*v,L,D,k<0?PI:0)
   frame.box(limestone,0,floor-.197,0,L,.584,.336)
   frame.box(wall,0,floor+.311,0,L,.715,.249)
   frame.box(0xa5a89f,0,floor+.666,.073,L,.056,.227)
   frame.box(wall,0,top+.054,0,L,1.101,.249)
   frame.box(0x626968,0,top+.609,0,L+.043,.082,.322)
   const n=round(L/4.483),step=L/n
   for(let i=0;i<=n;i++){
    const u=step*(i-n*.5)
    frame.box(wall,u,floor+1.523,0,.293,2.439,.277)
    if(i===n)continue
    gridded(frame,u+step*.5,5.631,step-.321,1.816)
    if(i%2===(k>0?0:1))windowTable(frame,u+step*.5,floor,-min(1.157,v-1.654),step-.981,i)
    else{
     const x=u+step*.5
     frame.box(0xad9b86,x,floor+.42,-.68,step-.714,.853,.496)
     frame.box(0x807263,x,floor+.867,-.684,step-.673,.047,.52)
     for(let j=0;j<12;j++){
      let d=x-.591+j*.098
      frame.box([0x785c4c,0x60666e,0xa69575,0xbbc1af][(i+j)%4],d,floor+1.089,-.689,.079,.382+.076*cos(j*1.48),.277)
     }
    }
   }
  }
  for(let k of both){
   const u=k<0?A+.217:B-.217,doorW=1.82,lintel=floor+2.225
   const width=(D-.166-doorW)*.5
   for(const d of both){
    const a=d*(width+doorW)*.5
    f.box(eaves,u,(floor+top)*.5,a,.193,top-floor,width)
    f.box(seal,u-k*.103,floor+.094,a,.033,.183,width)
   }
   f.box(eaves,u,(top+lintel)*.5,0,.193,top-lintel,doorW)
   f.box(0x244b4b,u-k*.116,lintel+.237,0,.051,.28,1.503)
   f.sign('261  连廊阅览室',u-k*.143,lintel+.237,0,1.405,.219,'#f4f2e6','#244b4b',-k*PI*.5)
  }
  for(let j=-2;j<=2;j++){
   const u=U+j*L/6
   f.box(glow,u,6.941,0,1.747,.085,.304)
   f.box(0xa4a696,u,6.99,0,1.814,.071,.336)
   f.box(0xafa898,u,floor+.001,0,.031,.003,D-.144)
  }
 }
 return function house(b,f,H,n,unit,wall){
  b.collision=[b.poly]
  const rnd=seedOf('阳明'+b.planNumber)
  const ed=shell(b,wall,H,-.12,null),well=roofAccess(b,f)
  for(let e of ed){
   if(abs(e.c)<.5){end(b,e,H,n,unit,wall,rnd,well);continue}
   elevation(b,e,e.c>0,n,unit,H,wall,rnd)
   if(e.c>0){
    entry(e,b,4.8,unit-.32,2.35,false)
    const n=b.planNumber
    e.box(0x203938,-2.712,1.928,.639,.511,.575,.086)
    e.box(0xdbdccd,-2.712,1.928,.679,.455,.518,.017)
    e.box(0x203938,-2.712,1.928,.694,.434,.497,.014)
    e.sign(String(n),-2.712,1.928,.711,.36,.378,'#efefdf',null)
   }
  }
  roofLine(b,f,H,rnd,wall,well)
  if(/^NS-D[147]$/.test(b.id))court(b,wall)
 }
}
