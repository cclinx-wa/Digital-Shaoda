// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 2f54f293aea647bc
// 南山高层公寓及三组两层配房。局部 u 轴向右，v 轴朝向庭院。
// 南立面有向山墙拐回的阳台。V15 的两个视线分别由西楼梯窗及院心校对。
import * as T from './three.module.js'
import {glazing,plantPot,tube,chairShell,indoorFinish} from './rooms.js'
const {PI,abs,cos,sin,atan2,round,max,min,hypot,ceil,sqrt}=Math
const H=PI*.5,cream=0xe5e6e4,lintel=0xcacaca,lead=0x626669,seal=0x31383d,steel=0xafb3af,
 bark=0x7d5137,wood=0xb18761,oak=0xbf9671,soft=0xc5b9a6,deep=0x3e484f,blue=0x1a5ca2,night=0x344855

export function residence(map,kit,{Frame,shell,block,finish,seedOf,detail,roof,stone,duct}){
 let stucco,clay,felt,inside,deskMat,masks
 const pane=glazing(kit),safety=glazing(kit,true),lamp=tube(kit)

 function paint(){
  if(stucco)return
  const softly=`
   float h=texture2D(sxPowder,sxP.xz*.343+sxP.y*.162).g;
   diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.073)*(.965+.059*h);
   diffuseColor.rgb*=.898+.102*smoothstep(.12,.926,sxP.y);`
  stucco=finish('concrete','公寓浅灰真石漆',2.893,softly,0xe6e6e3)
  clay=finish('concrete','公寓勒脚',2.16,softly,0xaca79f)
  felt=finish('concrete','公寓水平挑板',2.97,softly,0x767a7f)
 }
 const plate=(f,number,u,y=9.195,front=.293,w=1.511)=>{
  const [X,Z]=f.p(u,front)
  kit.label(String(number),X,y,Z,w,.849*w,f.a,'#eef3fa',null,{
   width:486,height:408,range:1.08,gain:.885,draw(g,w,h){
    g.beginPath();g.ellipse(w*.5,h*.49,w*.482,h*.483,0,0,PI*2);g.clip()
    g.fillStyle='#f4f8fa';g.fillRect(0,0,w,h)
    g.fillStyle='#0656a2';g.fillRect(0,h*.199,w,h)
    g.fillStyle='#274869';g.font='bold 51px "Microsoft YaHei",sans-serif';g.fillText('南 山 校 区',w*.5,h*.127)
    g.fillStyle='#fcfcff';g.font='bold 253px "Arial",sans-serif';g.fillText(String(number),w*.5,h*.542)
    g.font='bold 34px "Microsoft YaHei",sans-serif';g.fillText('学 生 公 寓',w*.5,h*.838)
   }
  })
 }
 function endWall(f,b,top,n,step,seed){
  const east=sin(f.a)>0,sign=east?1:-1,u=-.186*sign,edge=.5*f.w
  const entry=east&&b.endPlate||!east&&b.id==='NS-RISE-B'
  f.box(stucco,0,top*.5+.09,.094,f.w+.157,top-.163,.205)
  f.box(clay,0,3.423,.103,f.w+.185,7.103,.224)
  f.box(lead,0,.211,.123,f.w+.226,.434,.24)
  f.box(0x525455,u,top*.5,.219,1.152,top-.22,.037)
  // The staircase is recessed. Pale cladding runs uninterrupted up to the
  // glazing on each side, with a joint at the level of every floor slab.
  for(let k=0;k<n;k++){
   const y=k*step+1.97
   if(k||!entry){
    f.box(seed(302,k)<.22?'lit':'glass',u,y,.239,1.006,1.984,.044)
    f.box(k<2?clay:0x87898a,u,y+1.686,.234,1.06,1.249,.038)
    f.box(0x202c35,u,y+.394,.277,1.1,.047,.044)
    detail(true)
    f.box(0x394850,u,y-1.01,.272,1.15,.083,.122)
    f.box(0x9e9f99,u,y-1.082,.27,1.206,.059,.202)
    detail(false)
   }
   for(let j of [-1,1]){
    const len=edge-u*j-.61
    f.box(0x747879,u+j*(len*.5+.586),(k+1)*step+.212,.215,len,.024,.035)
   }
  }
  if(east&&b.endPlate)plate(f,b.endPlate,sign*4.445)
  if(entry){
   f.box(0x393938,u,1.556,.273,2.341,3.08,.113)
   f.box(seal,u,1.54,.375,2.193,2.949,.073)
   for(let j of [-1,1]){
    f.box(0x444e53,u+j*.537,1.529,.432,.957,2.92,.068)
    f.box('glass',u+j*.537,1.389,.473,.856,2.463,.044)
    f.box(0xb3b9b7,u+j*.161,1.356,.576,.039,.83,.053)
   }
   f.box(cream,u,3.34,.914,3.616,.171,1.858)
   for(let j of [-1,1])f.box(cream,u+j*1.426,3.539,.927,.176,.389,1.793)
   f.box(blue,u+1.416,1.863,.252,.391,.478,.065)
   f.box(steel,u+1.416,1.899,.294,.214,.082,.021)
   // The live end entry already emits a two-level stone approach.
   // Do not let the old raised tile overlap its bottom tread.
   const served=kit.floorPlans?.buildings?.find(row=>row.id===b.id)?.entrances.some(e=>e.endWall)
   if(!served)f.box(0xc2c1ba,u,.052,.977,2.897,.106,1.949)
   block(b,f,u,.358,2.374,.471,-.15,3.3)
  }
  const turn=-sign,wrap=east?3.19:2.713
  const at=turn*(edge-wrap*.5)
  f.box(felt,at,top*.491,.273,wrap,top*.984,.135)
  f.box(0xbbbdbe,turn*(edge-1.245),top*.493,.35,2.541,top*.974,.075)
  f.box(0x676f73,turn*(edge-wrap+.12),top*.497,.445,.132,top*.995,.119)
  for(let k=1;k<=n;k++){
   const y=k*step+.114
   f.box(felt,at+turn*.669,y,.941,wrap+1.335,.66,1.526)
   f.box(0x9ea4a4,at+turn*.666,y+.336,.915,wrap+1.347,.049,1.641)
  }
 }

 // From the sports roof the two front towers read as seven pairs. The
 // opaque equipment bays sit either side of the *wide* piers, leaving a
 // slim pale return in each pair. Keep thin cover grilles in the close LOD.
 const fabric=new Map()
 function veil(kind){
  if(fabric.has(kind))return fabric.get(kind)
  const tint=kind==='lit'?0xa39e92:0x807f78
  const m=new T.MeshStandardMaterial({color:tint,roughness:.344,metalness:.186,envMapIntensity:.712})
  m.name=kind
  m.userData.campusOpening=kind
  kit.shade(m,0,kind)
  // Render broad folds at the scale of distant openings. At close range
  // the surveyed, furnished rooms replace this layer via the normal depth test.
  const compile=m.onBeforeCompile
  m.customProgramCacheKey=()=>kind+'-fabric'
  m.onBeforeCompile=(shader,r)=>{
   compile.call(m,shader,r)
   shader.fragmentShader=shader.fragmentShader.replace('float glow=(.51+',`
    float curtain=smoothstep(.088+.267*r,.114+.267*r,abs(P.x-.46-.16*d));
    float fold=1.-smoothstep(.043,.23,fwidth(P.x));
    vec3 yarn=mix(vec3(.263,.245,.212),vec3(.384,.373,.347),d);
    vec3 fabric=mix(vec3(.028,.051,.059)*(.76+.802*d),yarn*(.91+fold*.096*cos(39.*P.x)),curtain);
    float outside=smoothstep(32.,96.,dist2eye);
    diffuseColor.rgb=mix(diffuseColor.rgb,fabric,.83*outside);
    float glow=(.51+`)
  }
  fabric.set(kind,m)
  return m
 }
 function paired(f,b,top,n,step,seed){
  const span=f.w,front=1.148,ends=2.436,run=span-2*ends,cell=run/14
  // Dark edge beneath the white perimeter reveal and a narrow recessed
  // chase on the east return. Continue the side's control joints into it.
  f.box(clay,0,.192,.163,span,.407,.381)
  f.box(0x797774,0,top*.497,.008,span-.031,top*.991,.184)
  for(const s of [-1,1]){
   const cap=s*(span-ends)*.5
   f.box(stucco,cap,top*.496,.457,ends+.078,top*.998,1.021)
   f.box(0x696b6a,cap,top*.496,1.009,.661,top*.993,.116)
   f.box(stucco,cap+s*.702,top*.497,.916,1.09,top*.995,.576)
   f.box(stucco,cap-s*.762,top*.497,1.066,.909,top*.995,.413)
   for(let k=1;k<n;k++){
    f.box(0x85827e,cap+s*.702,k*step+.212,1.211,1.089,.027,.029)
    f.box(0x676766,cap,k*step+.212,1.075,.669,.069,.047)
   }
  }
  for(let j=1;j<14;j++){
   const x=(j-7)*cell,thick=j%2===0
   f.box(thick?stucco:0xdddeda,x,top*.491,.518,thick?1.126:.236,top*.99,thick?1.223:1.185)
   if(thick)for(const s of [-1,1]){
    f.box(0x504139,x+.696*s,top*.481,.523,.378,top*.958,1.033)
    f.box(0x7d695b,x+.656*s,top*.483,1.059,.123,top*.959,.087)
   }
  }
  for(let k=1;k<=n;k++){
   const y=k*step+.116
   f.box(0x51504f,0,y-.291,.618,run+.107,.162,1.241)
   f.box(0x9d9996,0,y,.619,run+.129,.653,1.309)
   f.box(0x98948e,0,y+.326,.701,run+.158,.074,1.194)
   if(k<n){
    f.box(0x344042,0,y+1.515,1.045,run+.081,.073,.077)
    f.box(0x596362,0,y+.502,1.073,run+.086,.053,.059)
   }
  }
  for(let i=0;i<14;i++){
   const u=(i-6.5)*cell,d=i%2?1:-1,p=u-d*.437,s=i===0||i===13
   const w=cell-1.312,h=2.384
   for(let k=0;k<n;k++){
    const r=seed(k+713,i+213),y=k*step+1.743
    const gl=r<.348?'lit':r<.88?'glass':'darkglass'
    f.box(0x363738,p,y,.136,w+.197,k?h+.16:2.892,.166)
    f.box(k&&gl!=='darkglass'?veil(gl):gl,p,y,.228,w,k?h:2.694,.086)
    const service=u+d*(cell*.5-(s?.467:.952))
    f.box(0x5b4a41,service,y,.447,s?.913:.607,2.647,.704)
    // Stiles, dark transoms and the opaque sill below each light are
    // large enough to retain when leaving the courtyard.
    f.box(0x393a3b,p,y,.37,.084,h,.201)
    f.box(0x404345,p,y+.568,.36,w,.089,.175)
    if(k){
     f.box(safety,u-d*.185,y-.681,1.023,cell-.775,.979,.049)
     f.box(0x606660,p,y-.582,1.048,.054,1.045,.061)
     f.box(0x8f9892,p,y-.794,.996,w+.33,.054,.073)
     f.box(0x3c3836,service,y,.906,s?.752:.395,2.437,.152)
    }
    const ac=k&&r>.842
    if(ac){
     f.box(0xc6c5bb,service-d*.21,y+.651,.895,.714,.563,.466)
     f.box(0x575953,service-d*.274,y+.637,1.14,.466,.38,.045)
    }
    detail(true)
    if(ac){
     for(let j=-2;j<=2;j++)f.box(0xb4b3ab,service-d*.274,y+.637+j*.074,1.168,.439,.021,.021)
    }else{
     for(let j=-1;j<=1;j++)f.box(0x736252,service+j*.113,y,.979,.043,2.417,.081)
    }
    for(let j of [-1,1])f.box(0x575e5c,p+j*w*.336,y-.638,1.021,.036,.98,.035)
    f.box(0x595855,p,y+1.041,.661,w,.044,.044)
    detail(false)
   }
  }
  f.box(stucco,0,top-.302,.637,span+.116,1.339,1.413)
  f.box(0xb1b0ab,0,top+.371,.717,span+.154,.083,1.313)
  cornerShop(f,b,span*.336)
  block(b,f,0,front/2,span+.125,front+.044,-.111,top)
 }

 // The two existing community wings extend all the way to the tower
 // wall. Return the lower facade at the real walls, keeping each viable
 // piece of the second and third storey balconies and their end guards.
 function setback(f,b,step){
  const ends=b.id==='NS-RISE-A'?[[60.18,67.82]]:
    b.id==='NS-RISE-B'?[[122.18,129.82],[136.68,149.32]]:null
  if(!ends||f.c<.999)return f
  const roof=3*step-.5795
  const keep=[[-Infinity,ends[0][0]-f.x]]
  for(let i=0;i<ends.length;i++){
   const [a,b]=ends[i]
   keep.push([b-f.x,(ends[i+1]?.[0]??Infinity)-f.x])
   for(const side of [-1,1]){
    const u=(side<0?a:b)-f.x+side*.034
    for(let k=1;k<=2;k++){
     const foot=step*k+.174
     f.box(lead,u,foot+.568,.838,.071,1.158,1.583)
     f.box(0x29363a,u,foot+1.128,.838,.096,.074,1.609)
    }
   }
  }
  const g=Object.create(f)
  g.box=(m,x,y,z,w,h,d,a=0)=>{
   const lo=y-h*.5,hi=y+h*.5
   if(lo>=roof||a||z+d*.5<0)return f.box(m,x,y,z,w,h,d,a)
   const L=x-w*.5,R=x+w*.5
   if(keep.some(([l,r])=>l<=L&&r>=R))return f.box(m,x,y,z,w,h,d)
   if(hi>roof)f.box(m,x,(hi+roof)*.5,z,w,hi-roof,d)
   for(const [l,r] of keep){
    const left=max(l,L),right=min(r,R),t=min(hi,roof)
    if(right-left>.006)f.box(m,(left+right)*.5,(lo+t)*.5,z,right-left,t-lo,d)
   }
  }
  return g
 }
 function outside(f,b,top,n,step,seed,num){
  if(f.c<-.69&&(b.id==='NS-RISE-A'||b.id==='NS-RISE-B'))return paired(f,b,top,n,step,seed)
  const south=cos(f.a)>.69,side=south?1:-1,span=f.w
  const cols=max(4,round((span-.71)/4.274)),bay=(span-1.01)/cols
  const projection=south?1.607:1.148
  const decks=south?f.balconyDoors(b,'rise'):null
  if(decks)f=setback(f,b,step)
  const light=stucco,shaded=felt
  const rim=south?shaded:light
  const dark=0x424447,panel=0x707b7e
  // More shadow below the soffits, and no exposed glazed edge where
  // the roof edge meets an end face. A thinner frame on the courtyard side.
  f.box(0xb5b7b6,0,.266,.112,span,.596,.268)
  f.box(clay,0,3.559,.051,span,7.1,.157)
  for(let i=0;i<=cols;i++){
   const u=(i-cols*.5)*bay,end=i===0||i===cols,w=end?.97:i%2?.386:.706
   const shade=i%2!==0&&!end
   const depth=shade?.842:projection
   f.box(south?(shade?0xb7bbba:0x969999):light,u,top*.499,depth*.5,w,top*.991,depth+.041)
   if(!end&&south&&!shade){
    f.box(0x483d38,u,top*.48,depth+.072,w-.072,top*.914,.121)
    f.box(0x857263,u,top*.48,depth+.153,.19,top*.92,.076)
   }
   if(!end&&i%2===1){
    f.box(0x525b60,u-.261,top*.494,projection*.441,.124,top*.978,.351)
    f.box(0x707375,u+.272,top*.494,projection*.412,.173,top*.978,.327)
   }
   f.box(clay,u,3.51,depth*.5,w+.018,7.013,depth+.127)
  }
  for(let k=1;k<=n;k++){
   const deck=decks?.[k]?.find(Boolean)
   // Line up the waterproof cap with this storey's actual door sill.
   const y=deck?deck.y+.004-.3835:k*step+.116
   f.box(lead,0,y-.297,.588,span+.032,.17,1.214)
   f.box(rim,0,y,projection*.5+.062,span+.217,.701,projection+.143)
   f.box(south?0x959a9d:0xb3b6b5,0,y+.359,projection*.5+.112,span+.248,.049,projection+.143)
   if(k===n||!south)continue
   // A narrow charcoal handrail and real glass panels. Rail is broken
   // at the opaque service strips in each pair of rooms.
   f.box(0x29363a,0,y+1.511,projection-.082,span-.391,.063,.072)
   f.box(lead,0,y+.476,projection-.099,span-.363,.061,.079)
  }
  for(let i=0;i<cols;i++){
   const u=(i+.5-cols*.5)*bay,side=i%2===0?1:-1
   const service=bay*.5-.744,trimWidth=bay-.667
   for(let k=0;k<n;k++){
    const door=decks?.[k]?.[i]
    // Swap just the ventilation strip if a room partition has displaced
    // the door. Keep the exterior piers, full glass rail and fan housing.
    const d=door&&(door.u-u)*side>.095?-side:side
    const x=u-d*.227
    const bottom=k*step+.153,y=bottom+1.624
    const rnd=seed(k*101+num,i*241+61)
    const gl=rnd<.368?'lit':rnd<.757?'glass':'darkglass'
    const w=trimWidth-(south?.71:.652),h=k?(south?2.576:2.299):2.672
    if(door){
     f.sidelights(door,x,w,(a,W)=>{
      f.box(0x3f4244,a,y,.115,W+.097,h+.18,.194)
      f.box(gl,a,y,.228,W,h,.092)
      f.box(deep,a,y+h*.224,.314,W,.067,.077)
     })
    }else{
     f.box(0x3f4244,x,y,.115,w+.17,h+.18,.194)
     f.box(gl,x,y,.228,w,h,.092)
    }
    f.box(0x5c514a,u+d*service,y,.358,.72,2.685,.511)
    if(south&&k>0){
     if(door){
      f.box(safety,u,door.y+.604,projection-.113,bay-.206,1.026,.046)
      f.box(lead,u+bay*.5,door.y+.612,projection-.113,.211,1.023,.073)
      const t=u+bay*.5
      if(i<cols-1&&i%2===0)f.box(safety,t,door.y+.62,projection*.722,.056,1.154,projection*.548)
     }else{
      f.box(safety,x,y-.623,projection-.113,w+.174,.963,.046)
      f.box(0xafafa9,x+.396*d,y,projection*.331,.082,2.68,projection*.326)
     }
    }else if(k>0){
     f.box(safety,x,y-.679,projection*.584,w+.103,.901,.055)
     f.box(steel,x,y-.208,projection*.613,w+.213,.067,.153)
    }
    detail(true)
    if(!door){
     f.box(deep,x,y,.312,.065,h,.074)
     f.box(deep,x,y+h*.224,.314,w,.067,.077)
    }
    const line=projection-.086
    if(south&&k>0){
     for(let j of [-1,1])f.box(0x343f41,x+w*.391*j,door?door.y+.609:y-.643,line,.056,1.097,.056)
     f.box(0x626b6b,x,bottom+2.693,.915,w+.054,.047,.046)
    }else if(k>0){
     f.box(0x909392,x,y-.629,projection*.642,w+.047,.052,.041)
     f.box(0xd4d2c6,x+w*.19,y+.235,projection*.546,.029,.887,.032)
    }
    // Staggered louvres, wall-mounted condensers and brackets.
    const t=u+d*service
    f.box(bark,t,y,.628,.61,2.427,.074)
    if(k>0&&rnd>(south?.697:.884)){
     f.box(0xb4b9b7,t,y+.613,.889,.744,.572,.479)
     f.box(0x60696b,t-.082,y+.627,1.142,.478,.39,.033)
     for(let j=0;j<4;j++)f.box(0xb7b7aa,t-.082,y+.49+j*.092,1.172,.482,.027,.038)
    }else{
     for(let j=0;j<5;j++)f.box(0x44413e,t+(j-2)*.119,y,.71,.052,2.38,.135)
    }
    detail(false)
   }
  }
  f.box(light,0,top-.462,.634,span+.358,1.126,1.571)
  if(!south&&span>54&&b.id!=='NS-RISE-C')cornerShop(f,b,span*.336)
  block(b,f,0,projection/2,span+.125,projection+.044,-.111,top)
 }

 function cornerShop(f,b,u){
  // A bright transom is visible at the north-west corner from the terrace.
  const p=f.sub(u,1.361),w=10.944
  p.box(0x424743,0,1.538,.159,w+.215,3.184,.423)
  // Preserve the original projecting fascia and open two real bays
  // into the public rooms. The interiors own glass, lintels and jambs.
  const retail=b.id==='NS-RISE-A'||b.id==='NS-RISE-B'
  p.box(retail?0x536263:'lit',0,1.432,.472,w,2.698,.204)
  p.box(0x353d42,0,3.043,.534,w+.207,.821,1.062)
  const mid=b.id==='NS-RISE-A'?30.3875:118.81
  const split=retail?p.local(mid,955)[0]:1.90,margin=w*.5-.056
  p.box(0xd0ae6e,(split-margin)*.5,3.012,1.083,margin+split-.038,.712,.112)
  p.box(0x325373,(split+margin)*.5,3.012,1.083,margin-split-.038,.711,.113)
  if(retail){
   p.sign('校园便利店',split-1.90,3.012,1.158,3.108,.543,'#283534',null)
   p.sign('文印服务',split+1.90,3.012,1.158,2.475,.511,'#e8f3f4',null)
  }else for(let j=-5;j<=5;j++)p.box(0xdbc292,j*.493-1.814,3.016,1.157,.337,.413,.026)
  for(let i=-3;i<=3;i++)p.box(seal,i*w/7,1.422,.614,.067,2.716,.082)
  p.box(steel,0,2.23,.612,w,.079,.107)
  p.box(0x54595a,0,.213,.566,w,.197,.284)
  block(b,p,0,.266,w+.16,.802,-.18,3.35)
 }

 function tower(b){
  const n=b.floors,step=b.level,top=step*n+1.167,rnd=seedOf(b.id)
  const faces=shell(b,0x9e9e9b,top,-.176,0x747f84)
  b.collision=[b.poly]
  let end=null,ix=0
  for(const f of faces){
   if(f.w<19){
    endWall(f,b,top,n,step,rnd)
    if(sin(f.a)>0)end=f
   }else outside(f,b,top,n,step,rnd,ix++)
   f.box(stucco,0,top+.252,.071,f.w+.213,.507,.417)
   f.box(0xa5a8a8,0,top+.536,.079,f.w+.255,.079,.46)
  }
  // Roof hatches and exhaust strips follow each straight range, including
  // both parts of the last building where the axis changes direction.
  for(let i=0;i<b.axis.length-1;i++){
   const [x,z]=b.axis[i],[X,Z]=b.axis[i+1],L=hypot(X-x,Z-z)
   const a=new Frame({x,z,a:atan2(z-Z,X-x)})
   const u=i?L-9:8.57
   a.box(stucco,u,top+.492,0,9.75,.964,6.49)
   a.box(0xb3b5b2,u,top+.937,0,10.09,.139,6.786)
   a.box(0x7e8789,u,top+.997,0,9.557,.063,6.156)
   for(let j=4;j<L-3;j+=4.182)for(let sign of [-1,1]){
    a.box(0x545957,j,top+.176,5.27*sign,1.389,.29,.731)
    a.box(0xacb1b1,j,top+.339,5.27*sign,1.446,.058,.79)
   }
   for(let p of [u-2.27,u+2.27])for(let s of [-1,1]){
    a.box(0x444848,p,top+.586,s*3.267,2.518,.594,.187)
    for(let t=0;t<4;t++)a.box(0x7d8381,p,top+.372+t*.136,s*3.353,2.58,.049,.103)
   }
   for(let v of [-1.96,1.96])duct(a,L-6.5,top,v)
  }
 }

 const pair=[-1,1],G=.138,Y=4.036,B=7.926,soffit=3.654
 const seat=chairShell()
 const bounce=`
  float floorLine=step(3.921,sxP.y);
  float u=mix(sxP.y-.138,sxP.y-4.036,floorLine);
  float a=.75+.25*clamp(sxN.y,-.21,1.);
  float occl=.667+.333*smoothstep(-.08,.38,u);
  float ceiling=.226+.129*clamp(u/3.8,0.,1.);
  float daylight=.418*smoothstep(.91,5.6,abs(sxP.x-123.5));
  vec3 albedo=diffuseColor.rgb;
  vec3 mixLight=mix(vec3(.92,.96,1.),vec3(1.,.886,.711),sxNight);
  outgoingLight*=.749;
  outgoingLight+=mixLight*albedo*a*occl*(ceiling+.103+daylight*.133+sxNight*.524);
 `
 function communityMaterials(){
  if(inside)return
  inside=indoorFinish(kit,'书院门厅及自习空间',bounce)
  deskMat=indoorFinish(kit,'公寓地面',bounce,finish('granite','nsRoom深灰地砖',2.441,`
   vec2 uv=sxP.xz/.824;
   vec2 x=abs(fract(uv+.5)-.5);
   vec2 w=fwidth(uv);
   vec2 grout=1.-smoothstep(vec2(.0001),vec2(.0024)+w*.69,x);
   diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.34)*(.881+.184*texture2D(sxPowder,sxP.xz*.28).b);
   diffuseColor.rgb*=1.-max(grout.x,grout.y)*.276*(1.-smoothstep(.01,.099,max(w.x,w.y)));
   `,0x68686b))
  if(deskMat?.isMaterial)deskMat.roughness=.272
  // The east and west foyers face one another. Allocate a pair of
  // floor maps per entrance with a common coordinate frame.
  if(deskMat?.isMaterial){
   const W=512,D=224,A=new Uint8Array(W*D*4)
   masks=new T.DataTexture(A,W,D,T.RGBAFormat,T.UnsignedByteType)
   masks.minFilter=T.LinearMipmapLinearFilter
   masks.magFilter=T.LinearFilter
   masks.generateMipmaps=true
   masks.needsUpdate=true
   const prepare=deskMat.onBeforeCompile
   deskMat.onBeforeCompile=(s,r)=>{
    prepare.call(deskMat,s,r)
    s.uniforms.sittingShadow={value:masks}
    s.fragmentShader='uniform sampler2D sittingShadow;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float east=step(94.,sxP.x);
     vec2 pavilion=mix(vec2(994.-sxP.z,sxP.x-72.),vec2(sxP.z-994.,118.-sxP.x),east);
     vec4 field=texture2D(sittingShadow,(pavilion+vec2(16.,13.))/vec2(32.,14.));
     vec2 level=mix(field.xy,field.zw,east);
     float altitude=step(3.93,sxP.y);
     float toe=mix(level.x,level.y,altitude);
     float boundary=min(15.87-abs(pavilion.x),min(11.94+pavilion.y,-pavilion.y));
     float nearWall=.691+.309*smoothstep(.0,.64,boundary);
     outgoingLight*=nearWall*(1.-.903*toe);
     #include <opaque_fragment>`)
   }
  }
 }
 function contact(f,u,v,y,r,d,strength){
  if(!masks)return
  const x=(16+u)*16-.5,z=(13+v)*16-.5,rx=r*16,rz=d*16
  const {data,width,height}=masks.image,k=(f.x>90?2:0)+(y>3?1:0)
  for(let i=max(0,Math.floor(x-rx));i<=min(width-1,x+rx);i++){
   for(let j=max(0,Math.floor(z-rz));j<=min(height-1,z+rz);j++){
    const a=1-((i-x)/rx)**2-((j-z)/rz)**2
    if(a<=0)continue
    const p=4*(i+j*width)+k
    data[p]=round(data[p]+strength*a*a*(255-data[p]))
   }
  }
 }
 function awning(f,w,d,gable=false,y=7.994,peak=1.61){
  const span=w*.5+.361,rise=d*.5+.408
  const top=y+peak
  for(let j of pair){
   f.face(roof,[[-span,y,rise*j],[span,y,rise*j],[span,top,0],[-span,top,0]],[0,1,j])
   f.face(lead,[[-span,y-.096,rise*j],[span,y-.096,rise*j],[span,top-.107,0],[-span,top-.107,0]],[0,-1,-j])
   f.box(0x373c40,0,y-.055,rise*j,w+.771,.21,.171)
   f.box(cream,0,y-.193,(rise-.14)*j,w+.618,.108,.325)
   f.face(stucco,[[j*(span-.169),y-.243,-rise+.135],[j*(span-.169),y-.243,rise-.135],[j*(span-.169),top,0]],[j,0,0])
   for(let s of pair){
    f.beam(0x515555,[j*(span-.047),y,rise*s],[j*(span-.047),top,0],.245,.179)
    f.beam(0x969999,[j*(span-.147),y-.119,rise*s],[j*(span-.147),top-.122,0],.259,.122)
   }
   detail(true)
   const n=ceil(span*2/.162)
   for(let k=1;k<n;k++){
    const u=span*(2*k/n-1)
    f.beam(k%4?0x61646a:0x5b6164,[u,y+.03,rise*j],[u,top+.031,0],gable?.083:.063,.067)
   }
   detail(false)
  }
  f.box(0x52575c,0,top+.03,0,w+.946,.168,.277)
  f.box(0x73787c,0,top+.124,0,w+1.031,.048,.312)
 }

 // A true circular opening in both side walls of the pergola. Each
 // segment carries the inner reveal, front and back annuli up to the frame.
 function portal(b,f,east){
  const L=4.618,r=1.666,mid=L*.5,h=3.801,y=1.821,N=48
  for(let s of pair){
   const x=s*3.821
   for(let k=0;k<N;k++){
    const arc=(i,outer)=>{
     const a=i*2*PI/N,w=sin(a),v=cos(a),rr=outer?r/max(abs(w),abs(v)):r
     return [0,y+w*rr,mid+v*rr]
    }
    const p=(i,j,t=0)=>{const a=arc(i,t);a[0]=x+.211*j;return a}
    f.face(lintel,[p(k,1),p(k+1,1),p(k+1,-1),p(k,-1)],[0,y-p(k,1)[1],mid-p(k,1)[2]])
    for(let j of pair)f.face(stucco,[p(k,j),p(k+1,j),p(k+1,j,1),p(k,j,1)],[j,0,0])
   }
   for(let j of pair)f.box(stucco,x,h/2,mid+j*(mid+r)/2,.422,h,mid-r)
   f.box(stucco,x,(y-r)/2,mid,.422,y-r,2*r)
   f.box(stucco,x,(y+r+h)/2,mid,.422,h-y-r,2*r)
   block(b,f,x,mid,.435,L,-.12,4.33)
   f.box(0x566066,x,3.811,mid,.446,.183,L+.19)
  }
  f.box(0x474a4d,0,3.722,L,7.922,.304,.295)
  f.box(0xafaca4,0,3.854,L+.035,7.977,.1,.309)
  for(let i=-19;i<=19;i++)f.box(0x495054,i*.188,3.808,mid,.081,.179,L-.122)
  for(const v of [1.369,3.06]){
   f.box(0x373d3e,0,3.726,v,7.49,.095,.144)
   f.box(lamp,0,3.668,v,1.93,.036,.047)
  }
  for(let s of pair)f.box(lead,0,4.212+s*.238,L-.221,6.437,.038,.045)
  for(let i=-3;i<=3;i++)f.box(deep,.943*i,4.16,L-.211,.048,.702,.061)
  const name=east?'大学生积极心理体验中心':'学生社区'
  f.sign(name,0,4.241,L-.147,east?6.053:4.233,.741,east?'#193c73':'#c16835',null)
  detail(true)
  for(const s of pair){
   f.box(0x304047,s*1.626,3.114,.083,.815,.256,.199)
   f.box(0x87c794,s*1.626,3.114,-.028,.607,.154,.022)
  }
  detail(false)
 }
 function entrance(b,f){
  // Door leaves shown standing open as in the walk out into the courtyard.
  const width=3.222
  for(let s of pair){
   let u=s*width/2
   f.box(deep,u,1.984,.077,.093,3.832,.152)
   f.box(pane,u*1.514,1.454,.051,1.538,2.596,.053)
   f.box(steel,u*1.512,.214,.05,1.573,.116,.081)
   const leaf=f.sub(u+s*.24,.781,0,0,PI*.41*s)
   leaf.box(pane,0,1.461,0,1.514,2.611,.042)
   for(let k of pair){
    leaf.box(seal,k*.757,1.46,0,.061,2.613,.071)
    leaf.box(seal,0,1.457+k*1.284,0,1.541,.079,.071)
    leaf.box(steel,-.613*s,1.264,k*.133,.031,1.322,.041)
    for(const j of pair)leaf.box(steel,-.613*s,1.264+j*.596,k*.074,.026,.029,.135)
   }
   block(b,leaf,0,0,1.55,.17,.076,2.79)
  }
  f.box(seal,0,2.776,.057,6.522,.089,.154)
  f.box(pane,0,3.263,.082,6.5,.889,.046)
  for(const j of pair)block(b,f,j*2.433,0,1.746,.207,-.03,3.884)
  f.box(0x979a9b,0,.129,.031,3.186,.042,.37)
  f.box(0x364847,0,.148,-.966,3.233,.022,1.465)
  for(let i=-8;i<=8;i++)f.box(0x536466,i*.177,.161,-.968,.021,.007,1.377)
 }
 function gate(b,f,east){
  const U=east?-.263:0,V=east?-4.116:-5.276
  for(let j=-2;j<=2;j++){
   const u=U+j*1.186
   contact(f,u,V,G,.695,1.421,.851)
   block(b,f,u,V,.343,1.464,0,1.682)
   f.box(0x5a6263,u,G+.099,V,.343,.183,1.42)
   f.box(0x9ba0a0,u,G+.544,V,.322,.822,1.372)
   f.box(0x717779,u,G+1,V,.343,.112,1.438)
   f.box(0x29343a,u,G+1.059,V,.296,.019,1.341)
   f.box(0x578b7a,u,G+1.077,V+.48,.17,.012,.202)
   f.cyl(0x6e7678,u,G+1.257,V-.264,.032,.04,.414,10)
   f.box(0x252e31,u,G+1.457,V-.264,.201,.334,.072)
   for(let s of pair){
    f.box(0x496275,u,G+1.444,V-.264+s*.04,.171,.244,.012)
    f.box(0x51ab90,u,G+.739,V+s*.69,.07,.11,.021)
    f.box(0xb5dace,u,G+1.455,V-.264+s*.05,.103,.03,.013)
   }
   if(j<2){
    f.box(safety,u+.357,G+.64,V,.376,.651,.062)
    f.box(safety,u+.834,G+.64,V,.376,.651,.062)
   }
  }
  block(b,f,U,V,5.41,.117,.062,1.311)
  for(let j of pair){
   const len=3.912-2.496-U*j
   f.box(steel,j*(3.912-len*.5),1.159,V,len,.047,.06)
   f.box(safety,j*(3.912-len*.5),.683,V,len,.915,.053)
   block(b,f,j*(3.912-len*.5),V,len,.121,.1,1.298)
  }
 }
 function lobbyDetails(b,f,east){
  // Recessed vending case and the cabinet of the duty station.
  const p=f.sub(3.322,-1.734,0,0,-H)
  p.box(cream,0,1.228,0,1.137,2.142,.694)
  p.box(0xab3537,0,2.161,.361,1.122,.239,.073)
  p.box(0x394744,0,1.198,.364,1.014,1.656,.093)
  p.box(0x833131,0,.301,.364,1.122,.236,.073)
  p.sign('自助服务',0,2.153,.409,.837,.202,'#faf8e2',null)
  const colors=[0x36466c,0xd09649,0xb34939,0x5a9352,0xa6c0ce,0xf0e0ce]
  detail(true)
  for(let i=0;i<5;i++){
   const y=.536+.281*i
   p.box(0xd9cda6,0,y-.106,.436,.971,.038,.099)
   p.box(lamp,0,y+.118,.489,.909,.019,.011)
   for(let j=-4;j<=4;j++){
    const x=j*.101
    p.cyl(colors[(j+4+i*3)%6],x,y,.456,.036,.043,.181,9)
    p.cyl(cream,x,y+.092,.456,.031,.033,.037,8)
   }
  }
  p.box(safety,0,1.177,.538,1.036,1.612,.039)
  detail(false)
  block(b,p,0,.072,1.183,.95,0,2.26)
  for(const side of pair){
   let u=east?-9.751:-3.212,v=-1.941+side*.463
   f.cyl(0x909695,u,.59,v,.246,.232,.91)
   f.cyl(seal,u,1.054,v,.243,.246,.043)
   f.box(side<0?0x3b7b73:0x315379,u-.064,.798,v,.381,.295,.29)
   f.obstacle(u,v,.251,1.103)
  }
  contact(f,-1.478,-7.516,G,3.21,1.756,.629)
  contact(f,3.32,-1.73,G,.983,1.027,.825)
  for(let i=-6;i<=6;i++)contact(f,3.86,i-6,G,.577,1.993,.331)
  const counter=f.sub(-1.478,-7.516,0,0,.007)
  counter.box(0xa2795c,0,.626,0,3.416,.958,.862)
  counter.box(cream,0,1.124,0,3.542,.063,.99)
  counter.box(0x997358,0,.296,.446,3.441,.136,.114)
  for(let i=-21;i<=21;i++)counter.box(wood,i*.078,.738,.443,.032,.682,.032)
  counter.box(deep,-.702,1.312,-.192,.075,.36,.092)
  counter.box(0x384044,-.702,1.617,-.19,.811,.501,.056)
  counter.box(0x1f2526,-.702,1.574,-.149,.269,.04,.039)
  counter.box(blue,.589,1.277,.16,.513,.243,.061)
  // Duty placards and consoles are attached to the live rooms
  // (west 107 and east 111), so their text is cut with the furniture.
  plantPot(kit,counter,1.419,1.15,.137,.514)
  for(const sign of pair){
   const q=f.sub(1.557*sign,-11.704,0,0)
   q.box(bark,0,1.397,.022,1.667,2.556,.067)
   for(let j of pair){
    q.box(wood,.403*j,1.383,.067,.773,2.425,.066)
    q.box(seal,.138*j,1.28,.135,.146,.056,.081)
   }
   q.box(blue,0,2.877,.082,.511,.228,.037)
  }
  for(let j=-6;j<=6;j++)f.box(wood,3.143+j*.072,1.886,-11.546,.047,3.544,.097)
  f.box(0xd6d6c8,0,1.91,-11.857,7.978,3.863,.259)
  for(let s of pair)plantPot(kit,f,2.78*s,G,-6.317,1.537,0x558556,true,s*.389)
 }

 function interior(b,f,east){
  kit.paint?.(inside)
  const stop=(u,v,w,d,lo=-.05,hi=7.88)=>block(b,f,u,v,w,d,lo,hi)
  // The western rooms replace the single upper hall. Registering its old
  // deck as well raises both walking and shoe contacts above the new tile.
  // Keep the original east reading room and the plan-free model intact.
  const upperRooms=b.id==='NS-COMMON-W'&&kit.floorPlans?.buildings?.some(
   plan=>plan.id===b.id&&plan.levels.some(level=>level.n===2&&!level.native&&level.uses?.length))
  const slab=(l,r,back,front)=>{
   const u=(l+r)/2,v=(back+front)/2,w=r-l,d=front-back
   f.box(0xecebe8,u,Y-.209,v,w,.356,d)
   f.box(deskMat,u,Y-.019,v,w,.038,d)
   if(!upperRooms)f.ground(u,v,w+.018,d+.018,Y,true)
   stop(u,v,w-.046,d-.046,Y-.373,Y-.328)
  }
  const sidePanel=(u,v,w,d,y=G,h=3.583)=>{
   f.box(0xe9e9e5,u,y+h/2,v,w,h,d)
   f.box(0x515558,u,y+.086,v,w+.017,.172,d+.026)
   stop(u,v,w,d,y-.121,y+h)
  }
  // Retain the east hall stair and its reading room. The two secondary
  // doorways lead to the short north wing and the adjoining lounge.
  f.box(deskMat,0,G-.09,-6.18,31.8,.18,12.466)
  f.ground(0,-6.18,31.8,12.462,G)
  f.box(0xe2e2df,0,7.708,-6.164,31.8,.288,12.51)
  stop(0,-6.184,31.81,12.5,7.57,9.53)
  if(east){
   slab(-15.9,-7.456,-12.4,0)
   slab(-4.954,15.9,-12.4,0)
   slab(-7.456,-4.954,-4.656,0)
   slab(-7.456,-4.954,-12.4,-10.266)
   sidePanel(-3.86,-7.924,.193,8.952)
   sidePanel(-3.86,-.561,.193,.947)
   sidePanel(-10.179,-6.169,.188,12.164)
   stop(-13.092,-6.212,5.607,12.441,-.11,Y-.45)
   stop(-7.117,.003,6.673,.302)
   for(const u of [-6.88,-5.531]){
    f.sign('自 习 室',u,2.737,-11.854,1.109,.412,'#f3f1eb','#2c5874')
   }
   stair(b,f)
   const routes=[[[109.147,994],[120.082,994],[120.082,987.795],[129.048,987.795]]]
   const group=map.buildings.find(row=>row.id==='NS-RISE-A')
   if(group)group.access={coverage:f.rect(0,-6.2,31.82,12.5),paths:routes,
    entrances:routes.map(r=>r[0]),roof:Y,cell:.215,rampExit:[123.692,985.071],
    label:'二楼自习室',lookAt:[122.938,1001.65],pitch:-.053,
    description:'从东侧圆洞门进门厅，在闸机前左转上楼。窗边能看到对面的公寓和车棚。'}
   // Original north return, interrupted by a passage to the glazed annex.
   const splitStudyWall=(lo,hi,center,w,h,back)=>{
    const span=(a,b)=>{
     if(b-a<.001)return
     if(back)sidePanel((a+b)/2,-12.072,b-a,.295,Y)
     else sidePanel(-15.66,(a+b)/2,.267,b-a,Y)
    }
    span(lo,center-w/2);span(center+w/2,hi)
    const soffit=Y+(3.583+h)*.5
    if(back){
     f.box(0xe9e9e5,center,soffit,-12.072,w,3.583-h,.295)
     stop(center,-12.072,w,.295,Y+h,Y+3.583)
    }else{
     f.box(0xe9e9e5,-15.66,soffit,center,.267,3.583-h,w)
     stop(-15.66,center,.267,w,Y+h,Y+3.583)
    }
   }
   splitStudyWall(-12.2125,.0725,-7.72,1.72,2.24,false)
   splitStudyWall(-15.8545,15.8545,-5.464,1.702,2.4,true)
   sidePanel(15.66,-6.07,.267,12.285,Y)
   sidePanel(0,-12.074,31.709,.286)
   study(b,f)
   stop(0,.001,31.841,.354,Y-.08,8.04)
   for(let i=0;i<3;i++)f.box(lamp,-6.693,3.613,-1.073-i*.876,3.817,.038,.069)
   const notice=f.sub(-3.872,-2.21,0,0,H)
   notice.box(0x346765,0,2.697,0,2.421,.437,.193)
   notice.sign('自习室   2F',0,2.697,.111,1.593,.368,'#f2eee4',null)
   for(const s of pair)plantPot(kit,f,s>0?-8.13:-4.509,G,-.705,1.387,0x457747,true)
  }else{
   slab(-15.9,15.9,-12.4,0)
   stop(0,-6.14,31.84,12.544,Y-.116,8.04)
   stop(-9.931,-6.143,12.114,12.535,G-.166,Y-.143)
   sidePanel(-3.86,-6.074,.187,12.089)
  }
  sidePanel(3.86,-6.074,.187,12.089)
  stop(9.932,-6.183,12.162,12.557,G-.127,Y-.126)
  stop(0,-8.832,7.915,6.951,G-.124,Y-.432)
  for(let j=-1;j<=1;j++)for(let k=0;k<3;k++){
   f.box(0xb8bcbb,j*1.87,3.605,-1.765-k*4.293,.649,.106,.237)
   f.box(lamp,j*1.87,3.542,-1.765-k*4.293,.584,.021,.149)
  }
  entrance(b,f)
  gate(b,f,east)
  lobbyDetails(b,f,east)
  kit.paint?.()
 }
 function stair(b,f){
  const U=-6.205,near=-3.2,far=-10.266,L=near-far,N=23,step=L/N,h=(Y-G)/N
  const p=f.sub(U,near,2.5,L)
  p.ground(0,-L/2,2.444,L+.057,(x,z)=>G+(Y-G)*min(1,max(0,-p.local(x,z)[1]/L)),true)
  for(let i=0;i<N;i++){
   const v=-(i+.5)*step,top=G+h*(i+1)
   p.box(0x8f918e,0,top*.5-.067,v,2.257,top+.03,step+.004)
   p.box(deskMat,0,top-.037,v+.015,2.283,.074,step+.029)
   for(const j of [0,1])p.box(0xc8c7bc,0,top+.003,v+step/2-.018-j*.022,2.246,.009,.012)
   for(let s of pair)if(i%2===0){
    p.box(steel,1.059*s,top+.414,v,.046,.96,.046)
    p.box(lead,1.059*s,top+.031,v,.098,.053,.094)
   }
  }
  for(let s of pair){
   const u=s*1.062
   for(let t of [.183,.452,.72,.962])p.beam(t>.9?bark:steel,[u,G+t+.076,0],[u,Y+t+.076,-L],t>.9?.071:.034,t>.9?.066:.033)
   // Match the sloping rail. Its foot is below the front reading aisle.
   for(let i=0;i<N;i++)block(b,p,u,-(i+.5)*step,.099,step+.007,G-.158,G+(i+1)*h+.966)
   const x=s*1.264,d=L-1.456
   for(let t of [.163,.981])p.box(t>.9?bark:steel,x,Y+t,-L+d*.5,.065,.055,d)
   for(let i=0;i<=24;i++)p.box(steel,x,Y+.498,-L+d*i/24,.036,.981,.034)
   block(b,p,x,-L+d*.5,.085,d,Y-.14,Y+1.14)
  }
  p.box(bark,0,Y+.976,-1.422,2.553,.067,.082)
  p.box(steel,0,Y+.17,-1.422,2.553,.047,.049)
  for(let i=-6;i<=6;i++)p.box(steel,.201*i,Y+.489,-1.422,.033,.963,.035)
  block(b,p,0,-1.422,2.598,.129,Y-.126,Y+1.211)
  // Low wall flanking the flight, with a wood cap. The large opening
  // above it stays visible from the lounge and the glazed gallery.
  f.box(0xb4b3a8,-8.779,1.987,-7.489,2.622,3.883,8.69)
  block(b,f,-8.779,-7.489,2.662,8.71,G-.173,3.648)
 }
 function study(b,f){
  // V15 01:20–01:33. Paired workstations, recessed power modules,
  // a hinged writing pad, curtains and a cantilever chair on a tubular skid.
  const rnd=seedOf('east-study')
  const site=(u,v,w,d,h=1.068)=>block(b,f,u,v,w,d,Y-.088,Y+h)
  function table(u,v,j){
   const p=f.sub(u,v),len=3.177
   site(u,v,len+.041,2.265)
   contact(f,u,v,Y,2.821,1.377,.354)
   for(const a of pair)for(const c of pair)contact(f,u+a*1.455,v+c*.479,Y,.254,.244,.833)
   p.box(0xccac86,0,Y+.762,0,len,.068,1.195)
   p.box(0x97785b,0,Y+.72,0,len-.025,.033,1.156)
   p.box(lead,0,Y+.66,0,len-.208,.107,.083)
   for(let k of pair)for(let s of pair){
    p.box(0x9b7755,k*1.457,Y+.371,s*.479,.073,.742,.077)
    p.box(deep,k*1.457,Y+.016,s*.479,.083,.027,.087)
   }
   for(let k=-1;k<=1;k++){
    const x=k*1.027,rand=rnd(j,k+3)
    p.box(0x776652,x,Y+.802,0,.368,.014,.185)
    p.box(0xb6b3aa,x,Y+.813,0,.341,.013,.146)
    for(let m=0;m<3;m++)p.box(0x474748,x+(m-1)*.067,Y+.827,.054,.044,.017,.019)
    for(const s of pair){
     const z=s*(.904+.087*rnd(j+2,k+9)*s),chair=f.sub(u+x,v+z,1,1,(s<0?PI:0)+(rand-.5)*.118)
     contact(f,u+x,v+z,Y,.564,.62,.511)
     for(let s of pair)contact(f,u+x+s*.227,v+z,Y,.099,.457,.987)
     kit.batch?.(seat,inside,chair.x,Y+.453,chair.z,1.17,1.168,1.193,chair.a,0x65aeb4,'书院 · 弓形椅')
     p.box(0xcbab86,x,Y+.801,s*.352,.783,.009,.394)
     for(let q of pair){
      chair.box(steel,q*.225,Y+.022,.006,.023,.029,.488)
      chair.beam(steel,[q*.225,Y+.03,-.227],[q*.225,Y+.624,-.153],.025,.026)
      chair.box(0x709494,q*.225,Y+.633,.038,.036,.037,.38)
      chair.box(steel,q*.225,Y+.411,.027,.027,.032,.371)
     }
     chair.box(steel,0,Y+.02,.245,.454,.029,.029)
     if((s<0?1-rand:rand)<.184){
      p.box(k<0?0x486576:0x783c2f,x-.119,Y+.819,s*.37,.234,.033,.298,.16)
      p.box(cream,x-.118,Y+.836,s*.368,.226,.014,.275,.161)
      p.box(0xa5b8bc,x+.253,Y+.818,s*.382,.019,.018,.156,.751)
     }
    }
   }
  }
  detail(true)
  let k=0
  for(const u of [-12.698,-1.632,3.31,8.144,12.968]){
   for(const v of [-2.621,-6.007,-9.432])table(u,v,k++)
  }
  detail(false)
  for(let j=0;j<4;j++){
   for(let i=-2;i<=2;i++){
    const u=i*5.946,v=-1.655-2.831*j
    f.box(0xc5cdca,u,7.484,v,4.857,.101,.112)
    f.box(lamp,u,7.421,v,4.842,.037,.066)
   }
  }
  for(const q of [0,1,2]){
   const u=-13.782+q*2.386
   f.box(0xab7956,u,Y+1.218,-11.771,2.253,2.412,.426)
   f.box(0x4a4641,u,Y+1.237,-11.534,2.129,2.216,.049)
   site(u,-11.728,2.4,.502,2.442)
   contact(f,u,-11.63,Y,2.891,.918,.728)
   for(let j=0;j<6;j++){
    const y=Y+.211+j*.364
    f.box(wood,u,y,-11.567,2.215,.04,.499)
    for(let i=0;i<23;i++){
     const h=.146+.136*rnd(j*3+q,2*i+9)
     const c=[0xadb9b4,0xbf9a59,0x748a90,0x87483c,0x45403e,0x9e9c97][Math.floor(rnd(i+j*13,q+2)*6)]
     f.box(c,u+.091*(i-11),y+h*.5+.019,-11.432,.076,h,.202)
    }
   }
  }
  const p=f.sub(0,-11.88)
  // Keep the original oak surround. The opening, leaf, handles and
  // physical contact now belong to the working two-sided door.
  for(const side of pair)p.box(bark,-5.464+side*.901,Y+1.21,-.003,.099,2.42,.128)
  p.box(wood,-5.464,Y+2.479,-.003,1.901,.158,.13)
  p.box(0xa82425,-3.645,Y+1.277,.048,1.077,1.545,.095)
  p.box(0x9c9d95,-3.645,Y+1.277,.111,.989,1.398,.062)
  p.box(0x923738,-3.645,Y+1.277,.163,.851,1.249,.048)
  p.sign('消火栓',-3.645,Y+1.316,.206,.638,.256,'#f0efde',null)
  p.box(0xb3cac0,6.223,Y+1.922,.093,10.731,1.927,.099)
  p.box(0xf3eddf,6.223,Y+1.922,.162,10.496,1.779,.043)
  p.sign('修 德 求 真',6.223,Y+1.967,.214,3.769,.943,'#5a5547',null)
  const end=f.sub(15.476,-6.318,1,1,-H)
  for(let q of [-3,3]){
   end.box(cream,q,Y+2.909,0,1.787,.537,.339)
   end.box(seal,q,Y+2.703,.173,1.667,.063,.061)
  }
  for(const u of [-14.453,-8.396,-.924,11.713,14.626]){
   plantPot(kit,f,u,Y,-.394,.654,0x3a694f,false,u)
   site(u,-.403,.426,.186,.658)
   contact(f,u,-.404,Y,.52,.53,.916)
  }
 }

 function condense(f,u,y,v){
  f.box(0xb8bcb8,u,y,v,.989,.747,.452)
  f.box(0xa0a6a9,u+.379,y+.1,v+.237,.173,.164,.035)
  detail(true)
  const p=f.sub(u-.084,v+.232)
  p.box(0x556063,0,y,0,.548,.522,.025)
  for(let i=0;i<25;i++){
   const a=i*PI*2/25,c=cos(a)*.306,s=sin(a)*.306
   p.face(0x747c7b,[[0,y,.023],[c,y+s,.023],[.306*cos(a+.26),y+.306*sin(a+.26),.023]],[0,0,1])
  }
  for(let k=-5;k<=5;k++)p.box(0xb8bdb9,0,y+k*.046,.034,sqrt(.09-(k*.046)**2)*2,.019,.016)
  for(let j of pair)f.box(lead,u+j*.366,y-.439,v-.03,.056,.067,.597)
  detail(false)
 }
 function windowBay(f,u,w,story,kind,material,curtain=false){
  const y=story?Y:G,high=story?3.29:3.19,h=high-.058,v=.029
  f.box(material,u,y+high*.5+.091,v,w-.121,h,.057)
  for(let j of pair)f.box(seal,u+j*(w*.5-.031),y+high*.5+.096,v,.064,high+.069,.11)
  for(let t of [.113,.84,2.625,high+.09]){
   f.box(t<.2?steel:seal,u,y+t,v+.02,w,t<.2?.112:.069,.114)
  }
  if(kind%3===0)f.box(deep,u+w*.089,y+high*.5+.081,v,.059,high,.091)
  if(curtain){
   if(kind%3!==1)for(let sign of pair){
    const len=.202+.137*sin(2.33*kind+sign)
    for(let k=0;k<6;k++){
     const x=u+sign*(w*.5-k*len/5-.054)
     f.box(k%2?soft:0xb1a393,x,y+1.832,-.169+.025*(k%2),len*.29,3.417,.063,.22*sign)
    }
   }
   f.box(0x36403e,u,y+.912,-.315,w+.173,.047,.052)
   f.box(0x454c4b,u,y+.113,-.316,w+.156,.04,.04)
   for(let j=-5;j<=5;j++)f.box(0x353c40,u+j*w/11,y+.512,-.317,.02,.829,.021)
  }
 }
 function courtFace(b,f,east){
  const n=16,bay=31.342/n
  for(let i=0;i<=n;i++){
   const u=bay*(i-n*.5),e=i===0||i===n
   if(!(i>6&&i<10))f.box(stucco,u,2.031,.033,e?.465:.399,4.112,.47)
   f.box(stucco,u,5.913,.033,e?.465:.399,4.002,.47)
   if(i===n)break
   const x=u+.5*bay,w=bay-.362
   if(i<6||i>=10){
    f.box(i%2?0x7b7c7c:0x666765,x,1.951,-.219,w+.044,3.879,.263)
    if((east?i===11||i===4:i===3||i===11)){
     f.box(0x393f42,x,1.917,0,w,3.616,.119)
     for(let j=0;j<41;j++)f.box(lead,x,.176+j*.086,.066,w,.035,.089)
    }else windowBay(f,x,w,0,i,i%4?'glass':'lit')
   }else if(i===6||i===9){
    const sign=i===6?-1:1
    f.box(stucco,sign*3.582,1.952,0,.654,3.906,.445)
   }
   if(!east)f.box(deep,x,5.866,-.128,w+.022,3.699,.19)
   windowBay(f,x,w,1,i,east?pane:(i%3?'blueglass':'lit'),east)
  }
  f.box(lintel,0,3.813,-.01,31.814,.473,.415)
  f.box(0xc6c9c9,0,7.544,-.046,31.831,.317,.447)
  f.box(stucco,0,7.755,-.017,31.831,.286,.49)
  for(const s of pair){
   f.box(lead,s*9.596,.189,.11,12.61,.378,.364)
   f.box(lintel,s*9.59,3.692,.137,12.548,.242,.221)
  }
  if(!east){
   for(let j of [-2.5,4.5,5.5])condense(f,j*bay,3.806,.459)
  }else{
   for(let j of [-6.5,5.5])condense(f,j*bay,.961,.489)
  }
 }

 // Use the actual union outline for the back walls. Shared seams of
 // connected wings never cross the glass front of another range.
 function wings(b,f,south){
  const xs=b.bars[0][2]/2
  const normalized=b.poly.map(q=>f.local(...q))
  for(let j=0;j<normalized.length;j++){
   let [x,z]=normalized[j],[X,Z]=normalized[(j+1)%normalized.length]
   if(abs(z)<.03&&abs(Z)<.03)continue
   if(south&&x<-20.4&&X<-20.4){
    if(z>-.04)z=-11.3
    if(Z>-.04)Z=-11.3
   }
   const n=hypot(X-x,Z-z)
   const along=f.sub((x+X)/2,(z+Z)/2,n,.22,atan2(Z-z,x-X))
   const link=abs(z-Z)<.001&&z>-6.33&&z<-3.8
   const blank=n<2.441||abs(x)>xs+.25&&abs(X)>xs+.25&&abs(x-X)<.01
   const cap=link?6.931:7.6
   along.box(link?0x5f6d71:stucco,0,cap*.5-.036,-.142,n,cap+.184,.283)
   along.box(0xa3a4a1,0,.168,.014,n+.04,.38,.147)
   for(const k of [0,1]){
    const count=link?3:max(1,round(n/2.616)),width=(n-.537)/count
    if(blank)continue
    for(let i=0;i<count;i++){
     const u=(i-(count-1)*.5)*width,y=k?(link?5.27:5.74):1.947
     const w=width-(link?.047:.428),h=link?2.314:2.483
     along.box(deep,u,y,.058,w+.077,h+.083,.152)
     along.box(k||i%3?'glass':'lit',u,y,.154,w,h,.065)
     along.box(seal,u,y+.331,.206,w,.071,.078)
     if(!link)along.box(seal,u+w*.139,y,.21,.06,h,.077)
    }
   }
   for(const t of [link?3.52:3.916,cap-.04])along.box(link?clay:lintel,0,t,-.016,n+.016,link?.743:.232,.666)
  }
  for(let i=1;i<b.bars.length;i++){
   const [u,v,w,d]=b.bars[i],link=w<8||w<13&&d>10&&!south
   const y=link?6.914:7.59
   f.box(lead,u,y-.015,v,w+.112,.19,d+.183)
   f.box(0x858785,u,y+.067,v,w-.236,.071,d-.184)
   block(b,f,u,v,w,d,-.25,y+.16)
   if(!link){
    f.box(stucco,u,y+.212,v,2.835,.381,1.578)
    f.box(lead,u,y+.42,v,2.944,.105,1.729)
   }
  }
 }
 function south(b,f){
  // The 14 plaque is on the small pitched wing, not on the 16-storey
  // slab. V13 01:06.8 also shows a low, glass-edged terrace to the left.
  const p=f.sub(-3.226,0),height=7.905
  // Only the first storey reaches the glass balustrade. The upper
  // footprint returns at the adjoining gable and rear wing of the patio.
  const upper=b.poly.flatMap(([x,z])=>x>125&&z<1046.5?
   [f.p(-12.227,0),f.p(-12.227,-11.304)]:[[x,z]])
  b.collision=[{poly:b.poly,ymax:4.0725},{poly:upper,ymin:4.1315}]
  f.box(stucco,4.287,3.878,-.112,33.23,7.988,.273)
  f.box(0xa2a5a3,4.287,.185,.015,33.277,.371,.255)
  f.box(stucco,-16.576,1.927,-.176,8.657,4.056,.434)
  f.box(stucco,-16.576,1.927,-11.143,8.657,4.056,.434)
  f.box(stucco,-20.792,1.927,-5.652,.231,4.041,11.296)
  f.box(stucco,-16.606,3.966,-5.652,8.845,.213,11.406)
  f.box(0xa6a9ab,-16.606,4.091,-5.652,8.783,.081,11.248)
  // Measured community terrace, V13 01:06.8. Leave the through line
  // and both glass edges open to the view. Seating locations are inferred.
  f.ground(-16.606,-5.652,8.783,11.248,4.1315,true)
  for(const z of [-2.648,-8.676]){
   const q=f.sub(-18.984,z,0,0,H)
   for(const s of pair){
    q.box(deep,s*.754,4.339,0,.061,.408,.457)
    q.box(lead,s*.754,4.156,0,.188,.049,.535)
    q.box(steel,s*.754,4.513,0,.083,.048,.612)
    q.box(seal,s*.754,4.786,-.265,.058,.545,.054)
   }
   q.box(lead,0,4.428,0,1.584,.068,.064)
   for(let j=0;j<4;j++)q.box(j%2?wood:oak,0,4.576,(j-1.5)*.148,2.092,.074,.135)
   for(let j=0;j<3;j++)q.box(j%2?oak:wood,0,4.739+j*.138,-.219,2.092,.122,.047)
   block(b,q,0,0,2.092,.574,4.129,5.076)
  }
  f.box(stucco,-12.227,6.001,-5.652,.268,3.996,11.304)
  for(const [u,v,L,a]of [[-16.479,-.138,8.646,0],[-20.664,-5.702,11.132,-H]]){
   const q=f.sub(u,v,0,0,a)
   q.box(safety,0,4.666,0,L,1.044,.048)
   q.box(seal,0,5.212,0,L,.071,.084)
   block(b,q,0,0,L,.086,4.117,5.247)
   q.box(lead,0,4.166,0,L,.051,.073)
   const n=ceil(L/1.355)
   for(let i=0;i<=n;i++)q.box(deep,L*(i/n-.5),4.669,0,.037,1.048,.039)
  }
  function secondary(x,z,d){
   const s=f.sub(x,z)
   s.box(0x4a5050,0,1.346,.108,d,2.745,.172)
   for(let i of pair){
    s.box(x<0?0xa5a6a1:'glass',i*d*.244,1.408,.223,d*.477,2.554,.094)
    s.box(steel,i*.148,1.372,.317,.037,.486,.063)
   }
   s.box(stucco,0,2.882,.884,d+.76,.171,1.825)
   block(b,s,0,.143,d+.17,.544,-.18,2.853)
  }
  secondary(-18.071,0,2.276)
  // Narrow two-storey glazing either side of the canopy.
  for(let u of [-7.922,-6.037,-4.234,-2.428,-.661,1.156,2.965,4.772,6.579,8.386,10.191]){
   for(let k of [0,1]){
    if(k===0&&abs(u+3.226)<3.79)continue
    windowBay(f,u,1.477,k,2,k||u>0?'glass':'lit')
   }
  }
  for(const j of pair){
   f.box(cream,-3.226+j*3.797,1.926,1.996,.437,3.799,.384)
   block(b,p,3.797*j,1.996,.455,.467,-.148,3.887)
  }
  f.box(lintel,-.451,3.953,.051,22.462,.293,.195)
  p.box(cream,0,3.727,1.074,8.223,.426,2.486)
  p.box(0x777c7e,0,3.961,1.112,8.319,.093,2.484)
  p.box(deep,0,1.746,.11,7.112,3.525,.214)
  p.box('foyer',0,1.742,.235,6.916,3.212,.126)
  p.box(seal,0,2.661,.328,7.093,.088,.105)
  for(let j=-3;j<=3;j++)p.box(seal,j*1.154,1.777,.372,.072,3.441,.128)
  for(let s of pair)p.box(steel,.174*s,1.386,.467,.051,1.442,.055)
  // Side gable. The project label on the wall appears in the later
  // walkthrough. The first characters of the inscription can be read.
  f.box(stucco,14.797,3.844,.329,12.219,7.847,.699)
  f.box(0xabaaa3,14.822,.211,.571,12.223,.422,.326)
  for(let k=0;k<2;k++)for(let j of [9.513,11.26]){
   const q=f.sub(0,.712)
   windowBay(q,j,1.398,k,1,k?'glass':'lit')
  }
  f.box(stucco,15.092,6.204,.568,11.608,3.837,.32)
  f.box(stucco,20.661,7.864,-5.491,.53,.576,12.345)
  f.box(stucco,5.216,7.826,-5.729,6.965,.289,11.376)
  f.box(lead,5.226,8.012,-5.662,7.118,.178,11.693)
  awning(f.sub(14.797,-5.452,0,0,H),11.814,12.203,true,7.876,1.926)
  awning(f.sub(-5.191,-5.613),14.19,11.39,false,7.914,1.742)
  block(b,f,14.797,.42,12.213,.841,-.11,7.953)
  secondary(14.331,.695,1.887)
  f.box(deep,14.331,5.031,.741,1.622,1.867,.174)
  f.box('glass',14.331,5.067,.851,1.469,1.73,.069)
  f.box(seal,14.331,5.461,.895,1.472,.058,.064)
  plate(f,b.endPlate,14.336,6.924,.764,1.178)
  f.sign('“一站式”',17.813,5.374,.748,3.146,.758,'#212934',null)
  f.sign('学生社区',17.813,4.271,.748,3.406,.967,'#18232f',null)
  f.sign('服务中心',17.813,3.326,.748,2.82,.582,'#272e3b',null)
  b.porch={x:p.x,z:p.z,a:p.a,d:2.286,w:6.916,h:3.821,hall:1,pane:[.235,.063,6.916,1.742,3.212,.142]}
  block(b,p,0,.173,7.24,.462,-.12,3.616)
 }
 function common(b){
  const [x,z]=b.threshold
  const f=new Frame({x,z,a:atan2(...b.front)}),east=b.id.endsWith('E'),last=b.id.endsWith('S')
  b.collision=[]
  if(last)south(b,f)
  else{
   communityMaterials()
   interior(b,f,east)
   const [u,v,w,d]=b.bars[0]
   courtFace(b,f,east)
   portal(b,f,east)
   awning(f.sub(u,v),w,d,false,7.982,2.173)
  }
  wings(b,f,last)
 }
 return b=>{
  paint()
  if(b.threshold)common(b)
  else tower(b)
  detail(false)
 }
}
