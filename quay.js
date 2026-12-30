// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 54c2981d9fa7ef01
// 河西水院 · dimensions in metres, X measured from the axis through the stage.
// The roof, timber brackets, balustrade seats and columns are in Yue.blend.
// The bank profiles, side steps and everything a player touches are here.
import * as T from './three.module.js'
const {abs,hypot,sin,cos,PI,min,max,ceil,floor,round}=Math
export function waterCourt(map,kit,{Frame,stone,detail,block,finish,roof}){
 const f=new Frame({x:108}),nook=map.buildings.find(b=>b.id==='HX-STAGE')
 const pale=0xbfbdb4,fine=0x989790,dark=0x666b6c,edge=0x4d5456,brown=0x503830,laminate=0x261f1b
 const ash=finish('stone','灰麻石岸',2.68,`
   vec2 u=abs(sxN.y)>.65?sxP.xz:vec2(abs(sxN.x)>.68?sxP.z:sxP.x,sxP.y);
   u/=vec2(1.237,.616);
   u.x+=.5*mod(floor(u.y),2.);
   vec2 m=abs(fract(u-.5)-.5),aa=fwidth(u);
   vec2 line=(1.-smoothstep(vec2(.0),vec2(.004,.008)+aa*.54,m))*min(vec2(1.),vec2(.006,.011)/max(aa,vec2(.0001)));
   float chip=fract(sin(dot(floor(u),vec2(12.98,78.23)))*2352.127);
   diffuseColor.rgb=mix(vec3(.36,.37,.38),diffuseColor.rgb,.37)*(.95+chip*.089-.264*max(line.x,line.y));
   diffuseColor.rgb*=mix(vec3(.44,.515,.485),vec3(1.),smoothstep(-.1,.291,sxP.y));
 `,0xb7b8b7)
 const drum=0x898e90,ob=(x,z,w,d,h=1.4,lo=-.21)=>block(nook,f,x,z,w,d,lo,h)
 function slab(x,z,w,d,y,m=ash,base=-.073,walk=true){
  f.box(m,x,(y+base)/2,z,w,y-base,d)
  if(walk)f.ground(x,z,w+.001,d+.001,y)
 }
 function courses(x,z,width,depth,y,pace,along=true){
  const L=along?width:depth,n=max(1,round(L/pace))
  detail(true)
  for(let j=1;j<n;j++){
   const t=L*(j/n-.5)
   f.box(edge,x+(along?t:0),y+.001,z+(along?0:t),along?.013:width,.003,along?depth:.013)
  }
  detail(false)
 }
 function coping(g,y,z,L,grille=false,h=1.021){
  const n=max(1,round(L/1.83)),step=L/n
  g.box(drum,0,y+.067,z,L,.134,.237)
  g.box(fine,0,y+h-.067,z,L,.135,.225)
  g.box(pale,0,y+h,z,L,.031,.218)
  for(let i=0;i<=n;i++){
   const x=L*(i/n-.5)
   g.box(i%2?fine:drum,x,y+h*.5,z,.166,h,.176)
   if(i===n)continue
   g.box(drum,x+step/2,y+.198,z,step-.147,.18,.109)
   if(grille)g.box(drum,x+step/2,y+h*.71,z,step-.141,.081,.121)
   detail(true)
   for(let j=1;j<=3;j++){
    const l=grille?.142:.082
    g.box(fine,x+j*step/4,y+.547,z,.094,.662,l)
   }
   g.box(0x565f60,x+step/2,y+.1,z,step-.17,.019,.244)
   detail(false)
  }
 }
 function rail(x,z,w,d,y,high=1.006,grille=true){
  const L=max(w,d)
  coping(f.sub(x,z,L,.31,w>d?0:PI/2),y,0,L,grille,high)
  ob(x,z,max(.192,w),max(.192,d),y+high+.131)
 }
 function edgeStone(x,z,w,d,y,h=.132){
  f.box(fine,x,y-.096,z,w,.19,d)
  f.box(pale,x,y-.014,z,w+.035,.041,d+.035)
  const a=w>d
  courses(x,z,w,d,y+.008,1.052,a)
 }
 // TC16 and TC29. The stage sits below the parapets on the
 // courtyard bank. Broad lateral stairs reach the covered crossings.
 function upperBank(b,contour,U,Y){
  const H=b.court.heights.upperBank,run=.342,rise=(H-U)/7
  const Z=-321.106,X=27.119
  const x0=X-6*run,z0=Z+6*run
  const rt=contour.slice(0,7)
  // The lower neck steps down in the middle. Do not extend the raised
  // stone fill across the theatre or the two inlets.
  const rim=[...rt,[-1.295,-313.575],[1.295,-313.575],...rt.slice().reverse().map(([x,z])=>[-x,z])]
  const deck=[[-x0,-306],...rim,[x0,-306],[x0,z0],[-x0,z0]]
  f.surface(ash,deck,H)
  kit.grounds.push({poly:deck.map(q=>f.p(...q)),height:H})
  for(let j=0;j<6;j++){
   const w=X-run*j,L=w*2,z=Z+(j+.5)*run,h=U+rise*(j+1)
   slab(0,z,L,run+.002,h,stone,U-.028)
   f.box(pale,0,h-.048,z-run*.5,L,.095,.036)
   f.box(edge,0,h,z-run*.5+.059,L,.009,.017)
   for(const side of [-1,1]){
    const x=side*(w-.5*run),depth=-306-z-.5*run
    slab(x,-306-depth/2,run+.002,depth+.003,h,stone,U-.031)
    f.box(pale,x+side*run/2,h-.043,-306-depth/2,.059,.092,depth)
    f.box(fine,x,h-.362,-306.016,run,.752,.15)
   }
  }
  const face=(x,z,X,Z,h,solid=true)=>{
   const w=Math.max(.176,abs(x-X)+.06),d=Math.max(.176,abs(z-Z)+.06)
   const u=(x+X)/2,v=(z+Z)/2
   f.box(drum,u,h*.5-.127,v,w,h+.261,d)
   f.box(fine,u,h*.52,v,w+.012,.027,d+.012)
   f.box(fine,u,.17,v,w+.051,.288,d+.052)
   f.box(pale,u,h-.041,v,w+.102,.118,d+.102)
   if(!solid)return
   const wid=Math.max(w,.22),dep=Math.max(d,.218)
   rail(u,v,wid,dep,h+.028,1.043,false)
  }
  for(let i=0;i+1<rt.length;i++){
   const [x,z]=rt[i],[xx,zz]=rt[i+1]
   for(let s of [-1,1])face(s*x,z,s*xx,zz,H,true)
  }
  for(const s of [-1,1]){
   face(s*x0,-306.106,s*9.82,-306.106,H)
   // A low cap beside the steps is continuous with the bridge-side rail.
   for(let j=0;j<6;j++){
    const L=x0+j*run,Y=H-j*rise
    f.beam(pale,[s*L,Y+.991,-306.207],[s*(L+run),Y-rise+.991,-306.207],.151,.135)
    f.beam(drum,[s*L,Y+.202,-306.207],[s*(L+run),Y-rise+.202,-306.207],.121,.183)
    f.box(drum,s*(L+run),Y+.291,-306.207,.162,1.044,.159)
   }
   ob(s*(x0+run*3),-306.207,2.129,.189,2.178)
   face(s*1.295,-315.975,s*1.295,-313.591,H,false)
   f.box(pale,s*1.17,H+.086,-314.743,.18,.211,2.378)
   for(let j=0;j<4;j++){
    const y=Y+(j+1)*(H-Y)/4,z=-312.375-(j+.5)*.4
    f.box(drum,s*1.254,y*.5,z,.119,y+.127,.401)
    f.box(fine,s*1.209,y+.042,z,.186,.121,.401)
   }
   const x=s*13.483
   f.box(edge,x,1.529,-305.902,.213,.083,.182)
   f.box(dark,x,1.328,-305.884,.144,.421,.119)
   const ring=t=>[x+.286*cos(t),1.167+.286*sin(t),-305.811]
   for(let k=0;k<32;k++)f.beam(k%8<2?0xeae5d9:0xc24336,ring(k*PI/16),ring((k+1)*PI/16),.119,.105)
   b.groundLinks.push([[108+s*11.5,-310.1],[108+s*30.21,-310.1]],[[108+s*12.12,-323.91],[108+s*12.12,-309.975]])
  }
  for(let j=0;j<3;j++){
   const y=Y+(j+1)*(H-Y)/4,z=-312.375-(j+.5)*.4
   slab(0,z,2.479,.402,y,stone)
   f.box(fine,0,y-.045,z+.186,2.494,.09,.057)
  }
  // The top riser and narrow stone throat touch by construction.
  f.box(0xaaa49c,0,H-.101,-313.577,2.614,.205,.066)
  f.box(fine,0,H-.096,z0,2*x0,.196,.066)
  for(let s of [-1,1]){
   f.box(drum,s*x0,H-.11,(-306+z0)*.5,.044,.224,-306-z0)
   f.box(fine,s*13.792,H+.003,-318.659,21.243,.009,.059)
  }
 }
 function stage(b){
  if(!b.court)throw Error('水岸边界数据缺失')
  b.collision=[]
  b.groundLinks=[[[108,-305.45],[108,-320.178]]]
  for(const s of [-1,1]){
   const x=108+s*26.11
   b.groundLinks.push([[108+s*11.61,-286.052],[x,-286.052]],[[x,-286.052],[x,-278.909]],
    [[108,-283.188],[x,-283.188]],[[108+s*3.336,-287.739],[108+s*3.336,-279.214]])
  }
  const {forecourt:U,stage:Y,upperBank:bankHeight}=b.court.heights
  const contour=b.court.inlets.map(([x,z])=>[x-108,z])
  // Trim paving exactly to the stepped inlets. The islands have no
  // hidden collider out in the water. The upper deck masks its subfloor.
  const court=[[-27.2,-306],...contour,[27.2,-306],[27.2,-343.913],[-27.2,-343.913]]
  f.surface(ash,court,U)
  kit.grounds.push({poly:court.map(([x,z])=>f.p(x,z)),height:U})
  slab(0,-308,8.91,8.75,Y,ash)
  for(const a of [-1,1]){
   f.box(0x8f8b82,a*4.317,.384,-308,.286,.171,8.75)
   f.box(0xaaa89f,0,.384,-308+a*4.241,8.96,.183,.272)
   f.box(pale,a*4.364,.503,-308,.207,.066,8.75)
   f.box(pale,0,.503,-308+a*4.301,8.95,.066,.185)
   f.box(dark,a*3.827,Y+.001,-308,.091,.006,7.71)
   f.box(dark,0,Y+.001,-308+a*3.827,7.62,.006,.091)
   ob(a*3.338,-308,.538,7.171,1.533)
   ob(a*2.235,-311.344,2.683,.539,1.533)
   for(const x of [-3.34,-1.116,1.116,3.34]){
    ob(a*3.34,-308+x,.313,.313,3.641)
    if(abs(x)<1.13)ob(x,-308+a*3.34,.324,.324,3.637)
   }
   for(let j=0;j<=9;j++){
    const v=7.3*(j/9-.5)
    f.box(0x625f57,a*4.176,.155,-308+v,.188,.337,.18)
    f.box(0x625f57,v,.155,-303.878,.178,.337,.187)
   }
  }
  ob(0,-304.622,6.829,.575,1.533)
  ob(0,-308,8.73,8.66,6.712,3.274)
  upperBank(b,contour,U,Y)
  for(const s of [-1,1]){
   // Separate tree beds at the waterline and in the two inner courts.
   for(const [x,z,w,d,y]of [[s*18.169,-307.422,2.51,1.952,bankHeight],[s*16.572,-330.117,5.08,6.58,U],
                               [s*21.978,-331.477,3.53,5.52,U],[s*19.968,-338.651,6.51,1.856,U]]){
    f.box(fine,x,y+.075,z,w,.15,d)
    f.box('earth',x,y+.164,z,w-.337,.089,d-.337)
    for(const j of [-1,1]){
     f.box(pale,x+j*(w-.107)/2,y+.17,z,.178,.146,d+.06)
     f.box(fine,x,y+.17,z+j*(d-.107)/2,w-.113,.146,.177)
    }
    if(d>4||z< -335)f.box('grass',x,y+.253,z,w-.384,.135,d-.403)
    ob(x,z,w,d,y+.764)
   }
   for(let j=0;j<2;j++)bench(s*(7.47+j*11.58),-321.728,U)
   f.box(dark,s*6.625,U+.003,-330.11,.172,.009,26.57)
   f.box(fine,s*6.96,U+.003,-330.11,.297,.009,26.57)
   f.box(drum,s*18.845,U+.003,-317.191,16.22,.01,.221)
   f.box(drum,s*18.845,U+.003,-324.036,16.22,.01,.221)
  }
  south()
  berth()
  lighting()
  kit.quay={stage:[108,Y,-308],causeway:[108,bankHeight,-314.992],stands:[108,1.166,-286],westPier:[90,.236,-286.16],eastPier:[126,.236,-286.16]}
 }
 function bench(x,z,y){
  const span=x===0?2.072:2.648
  const [X,Z]=f.p(x,z)
  kit.restPlaces?.push?.({type:'滨水长椅',x:X,z:Z,y,a:f.a+(z<-300?PI:0),top:y+.4815,width:span,both:true})
  for(let j=0;j<4;j++)f.box(j%2?0x815133:0x925f3e,x,y+.438,z+(j-1.5)*.124,span,.087,.111)
  for(const s of [-1,1]){
   f.box(fine,x+s*span*.362,y+.197,z,.344,.394,.405)
   f.box(edge,x+s*span*.362,y+.367,z,.386,.087,.459)
  }
  ob(x,z,span,.492,y+.532)
 }
 function south(){
  const hi=1.166,lo=.236,B=.076,Z=-284.78
  // Continuous lower walk at the foot of the old Ligong building.
  slab(0,-278.457,54.39,3.847,B,stone)
  for(let j=0;j<6;j++){
   const z=-280.38-.167-.334*j,y=B+(j+1)*(hi-B)/7
   slab(0,z,54.393,.334,y,stone)
   f.box(0x888b8b,0,y-.034,z+.165,54.404,.061,.041)
   courses(0,z,54.38,.31,y,1.28)
  }
  slab(0,(Z-282.384)*.5,54.39,-282.384-Z,hi)
  slab(0,-286.665,19.2,3.77,hi)
  f.box(pale,0,hi-.06,-288.44,19.42,.148,.253)
  rail(0,-288.303,18.944,.24,hi,.99)
  for(const s of [-1,1]){
   slab(s*17.45,-286.055,15.7,2.55,lo,ash)
   // Descend along the bank, parallel to the moored hull.
   for(let j=0;j<5;j++){
    const x=s*(25.3-(j+.5)*.369),y=hi-(j+1)*(hi-lo)/6
    slab(x,-286.043,.369,2.498,y,stone,lo-.018)
    f.box(pale,x-s*.164,y-.036,-286.048,.071,.066,2.498)
   }
   slab(s*26.226,-286.016,1.853,2.472,hi)
   rail(s*27.133,-284.921,.16,4.614,hi)
   rail(s*9.427,-286.429,.222,3.718,hi)
   rail(s*17.3,-284.675,15.771,.238,hi)
   rail(s*26.052,-287.148,1.898,.202,hi)
   for(let j=0;j<5;j++){
    const a=j/5,b=(j+1)/5
    const P=(t,o)=>[s*(25.32-1.863*t),hi-(hi-lo)*t+o,-287.173]
    f.beam(drum,P(a,.965),P(b,.965),.193,.151)
    f.beam(fine,P(a,.283),P(b,.283),.138,.12)
    const [x,y,z]=P(b,.462)
    f.box(fine,x,y,z,.128,1,.148)
   }
   ob(s*24.229,-287.173,2.19,.187,2.249)
   ob(s*9.562,-286.657,.158,3.76,2.27)
   ob(s*26.203,-287.186,1.933,.262,2.212)
   ob(s*27.191,-283.925,.19,6.338,1.854)
   // Short lateral retaining blocks, staggered flanking steps down to the lower landing.
   for(let j=0;j<3;j++){
    let x=s*(9.917+.411*j),h=hi-.058-.214*j
    slab(x,-286.155,.411,2.258,h,ash,lo-.012)
    f.box(pale,x,h,-286.161,.407,.057,2.247)
   }
   ob(s*10.184,-286.055,1.31,2.526,1.041)
   f.box(pale,s*16.978,lo-.036,-287.246,12.022,.082,.172)
   for(const k of [12.417,18.337,22.344]){
    f.cyl(0x343a37,s*k,.349,-287.128,.052,.078,.254,12)
    f.cyl(0x4e5353,s*k,.477,-287.128,.093,.081,.057,12)
   }
   // Recessed ring with four white reflective bands, on the waterside wall.
   const cx=s*15.103
   f.box(dark,cx,.758,-284.823,.121,.181,.069)
   detail(true)
   const q=t=>[cx+.261*cos(t),.715+.261*sin(t),-284.919]
   for(let j=0;j<32;j++)f.beam(j%8<2?0xe2d9bf:0xcb4933,q(j*PI/16),q((j+1)*PI/16),.11,.105)
   detail(false)
   // Terrace planters do not intrude on the east-west through lane.
   for(const [x,z,w]of [[16.728,-284.368,4.439],[6.283,-287.612,3.418]]){
    f.box(ash,s*x,hi+.194,z,w,.392,.438)
    f.box(0x475b34,s*x,hi+.407,z,w-.069,.127,.424)
    ob(s*x,z,w,.44,hi+.585)
   }
   f.box(edge,s*26.31,hi+.003,-283.53,.061,.009,1.602)
   // Two wide landings for the bridge approaches, with flush ends.
   for(let j=0;j<7;j++){
    const x=s*(27.966+j*.825)
    f.box(0xb5b7b7,x,.032,-278.436,.798,.074,2.96)
   }
  }
  for(let x of [-6.72,0,6.72])bench(x,-285.382,hi)
  f.box(dark,0,hi+.006,-286.632,.058,.015,1.093)
  f.box(fine,0,hi+.006,-287.134,3.61,.014,.068)
 }
 function lighting(){
  for(let s of [-1,1]){
   for(let j=0;j<3;j++){
    const x=s*(11.458+5.287*j)
    f.box(edge,x,.764,-284.796,.286,.152,.094)
    f.box('lit',x,.741,-284.844,.23,.071,.043)
    f.box(edge,x,.656,-281.716,.431,.099,.03)
    f.box('lit',x,.676,-281.694,.346,.056,.022)
   }
  }
 }
 function berth(){
  // One open timber skiff alongside the stepped quay, as in ARCH8.
  // Only the moving hull is batched separately. The stone rings and
  // rescue gear above it share the masonry pass.
  const live=kit.scene?.isScene,xyz=[],rgb=[],moorings=[]
  const cx=-17.436,cz=-288.214
  const tint=new T.Color()
  const p=(u,y,v)=>[cx+u,.028+y,cz+v+.022*u]
  function face(c,points){
   if(!live){f.face(c,points);return}
   tint.set(c)
   for(let j=2;j<points.length;j++){
    for(const pt of [points[0],points[j-1],points[j]]){
     xyz.push(...f.xyz(pt));rgb.push(tint.r,tint.g,tint.b)
    }
   }
  }
  const wide=t=>.553*(1-.787*t*t-.104*t**6)
  function sheet(t,s,k){
   const edge=.263+.118*t*t+.196*Math.pow(t,6)
   return p(4.617*t,edge-(1-k)*(.354-.085*t*t),s*wide(t)*(.704+.296*k))
  }
  function timber(a,b,r,c){
   const h=new T.Vector3(...a),u=new T.Vector3(...b).sub(h).normalize()
   const w=new T.Vector3(0,1,0);if(abs(u.y)>.89)w.set(1,0,0)
   w.cross(u).normalize().multiplyScalar(r)
   const z=u.clone().cross(w)
   const point=(A,q)=>new T.Vector3(...A).addScaledVector(w,cos(q)).addScaledVector(z,sin(q)).toArray()
   const first=[],last=[]
   for(let j=0;j<6;j++){
    const k=j*PI/3,d=k+PI/3
    first.push(point(a,k));last.push(point(b,k))
    face(c,[point(a,k),point(b,k),point(b,d),point(a,d)])
   }
   face(c,first);face(c,last)
  }
  for(let j=-14;j<14;j++){
   const t=j/14,T=(j+1)/14
   const u=t*4.617,U=T*4.617
   for(let s of [-1,1]){
    for(let i=0;i<3;i++){
     const k=i/3,K=(i+1)/3
     face([0x171b19,0x272322,0x3d342b][i],[sheet(t,s,k),sheet(T,s,k),sheet(T,s,K),sheet(t,s,K)])
    }
    timber(sheet(t,s,1),sheet(T,s,1),.037,0xb49068)
    if(j%2===0)timber(sheet(t,s,.954),sheet(t,s,.235),.039,0x74553a)
   }
   face(j%2===0?0x7b573a:0x7a5136,[sheet(t,1,.317),sheet(t,-1,.317),sheet(T,-1,.317),sheet(T,1,.317)])
   if(j%3===0){
    const pt=t=>sheet(t,-1,.788)
    const p1=pt(t),p2=pt(t+.037)
    face(0xab8a5f,[p1,p2,sheet(t+.037,1,.788),sheet(t,1,.788)])
    timber(p1,sheet(t,1,.788),.027,0x936d4c)
   }
  }
  for(const s of [-1,1]){
   face(0x765238,[sheet(s,-1,0),sheet(s,-1,1),sheet(s,1,1),sheet(s,1,0)])
   const [u,y,v]=sheet(s*.956,1,1)
   timber([u,y-.049,v],[u,y+.151,v],.039,0x946a42)
   const end=s>0?-12.417:-22.344
   if(live){
    moorings.push([f.xyz([u,y+.112,v]),f.xyz([end,.419,-287.128])])
    continue
   }
   for(let j=0;j<=8;j++){
    const a=j/8
    const point=t=>[u+(end-u)*t,y+.112+(.419-y-.112)*t-.136*sin(PI*t),v+(-287.128-v)*t]
    if(j<8)timber(point(a),point(a+.125),.012,0xb3976b)
   }
  }
  if(!live){
   timber(p(-2.958,.377,.316),p(1.032,.365,.054),.025,0x97734d)
   face(0x61402a,[p(1.02,.365,.102),p(1.878,.371,.039),p(1.883,.365,-.114),p(1.02,.365,.028)])
   return
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.computeVertexNormals()
  const wood=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.617,vertexColors:true})
  wood.name='埠头木舟'
  kit.shade(wood,0,wood.name)
  // Preserve the world-space source vertices and both original moorings.
  // The mobile root owns all heave and roll. Nothing stays in the static bins.
  kit.quayHull={g,wood,moorings,origin:f.xyz(p(0,-.019,0)),bow:f.xyz(p(4.617,-.019,0))}
 }
 function crossing(road,railTop,tileRoof){
  // Lower granite footbridge and timber gallery on the same centre line.
  const x=road.points[0][0],span=road.width,Z=-294.57
  const y=1.166
  const st=(z,h,L)=>{
   f.box(ash,x-108,(h-.293)/2,z,span,h+.293,L)
   f.ground(x-108,z,span+.01,L+.002,h)
   f.box(pale,x-108,h-.026,z,span+.024,.051,L+.007)
  }
  for(let i=0;i<6;i++){
   st(-308.999+.362*(i+.5),.084+(y-.084)*(i+1)/7,.362)
   st(-280.38-.334*(i+.5),.076+(y-.076)*(i+1)/7,.334)
  }
  const north=-306.827,south=-282.384
  const g=new Frame({x,z:Z,a:-PI/2,w:39.67,d:span})
  const deck=[north,...Array.from({length:15},(_,j)=>-306.1+j*1.53),south]
  const h=z=>y+.332*sin(PI*(z-north)/(south-north))
  for(let j=1;j<deck.length;j++){
   const a=deck[j-1],b=deck[j],u=a-Z,v=b-Z
   const Y=h(a),H=h(b)
   g.beam(stone,[u,Y-.192,0],[v,H-.192,0],span+.021,.384)
   g.ground(.5*(u+v),0,b-a+.008,span+.016,(_,t)=>Y+(H-Y)*max(0,min(1,(t-a)/(b-a))))
   g.box(fine,u,Y-.015,0,.025,.035,span-.044)
   for(const s of [-1,1]){
    g.beam(pale,[u,Y-.114,s*span/2],[v,H-.114,s*span/2],.126,.194)
    g.beam(dark,[u,Y-.367,s*(span/2-.026)],[v,H-.367,s*(span/2-.026)],.212,.153)
   }
  }
  for(const side of [-1,1]){
   const ends=road.railLines[side>0?1:0],a=ends[0][1]-Z,d=ends[1][1]-Z
   const v=side*2.59
   for(let j=0;j<=12;j++){
    const u=a+(d-a)*j/12,t=u+(d-a)/12
    const Y=h(u+Z),H=h(t+Z)
    g.box(0xc5c2b9,u,Y+.541,v,.226,1.088,.227)
    g.box(pale,u,Y+1.087,v,.276,.096,.267)
    g.cyl(fine,u,Y+1.189,v,.074,.126,.147,8)
    if(j===12)break
    for(const [o,c,W]of [[.09,drum,.174],[.327,pale,.137],[.905,pale,.136]])
     g.beam(c,[u,Y+o,v],[t,H+o,v],.153,W)
    detail(true)
    for(let k=1;k<=4;k++){
     const l=u+(t-u)*k/5
     g.box(pale,l,h(l+Z)+.619,v,.071,.549,.095)
    }
    detail(false)
   }
   for(let a of [north+.917,south-2.916]){
    const t=a-Z
    g.box(drum,t,.624,side*2.428,.448,1.728,.449)
    g.box('white',t,2.926,side*2.428,.37,5.87,.387)
   }
  }
  for(const u of [-10.976,9.623]){
   g.box(ash,u,.32,0,.738,1.524,span-.51)
   g.box(fine,u,.835,0,1.057,.29,span-.406)
  }
  // In the reference the underside over the water is uninterrupted.
  // The side bays return to open colonnades at both ends.
  g.box('white',0,5.127,0,g.w,.499,g.d)
  g.box(0x2e3032,0,5.408,0,g.w,.14,g.d+.158)
  for(const side of [-1,1]){
   let v=side*2.382
   g.box(0x513e35,0,4.736,v,g.w,.356,.441)
   g.box(0x887261,0,4.553,v,g.w,.026,.346)
   g.box(dark,0,5.03,side*2.729,23.556,.357,.182)
   g.box(edge,0,5.336,side*2.71,23.692,.066,.247)
   g.box(0x997755,0,8.886,v,g.w,.155,.484)
   railTop(g,0x5c4b40,0,5.462,v,g.w,1.045,.872)
   for(let j=-4;j<=4;j++){
    const t=j*4.761
    g.box('white',t,7.166,v,.343,3.537,.337)
    g.box(pale,t,5.632,v,.423,.426,.413)
    g.box(brown,t,8.748,v,.638,.298,.603)
    if(abs(j)===3){
     g.box('white',t,2.528,v,.412,5.211,.42)
     g.obstacle(t,v,.243,5.11)
    }
   }
   g.box(brown,0,8.591,side*2.338,23.078,.246,.492)
  }
  g.box(0x4a4140,0,9.113,0,g.w,.29,5.812)
  for(let j=-8;j<=8;j++){
   const t=j*2.281
   g.box(brown,t,4.805,0,.185,.248,4.769)
   g.box(edge,t,4.656,0,.273,.11,1.403)
   g.box('lit',t,4.59,0,.177,.045,1.312)
   g.box(0x76523e,t,8.892,0,.171,.224,4.974)
  }
  tileRoof(g,9.258,1.332,.48,.679,.232,roof)
  const high=g.sub(-.563,0,22.58,5.63)
  high.box(0x37383a,0,9.412,0,22.516,.427,5.968)
  tileRoof(high,9.61,1.864,0,.473,.216,roof,true)
 }
 return {stage,crossing}
}
