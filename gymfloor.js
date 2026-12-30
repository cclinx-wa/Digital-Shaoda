// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 78fcbb0be58cdef4
// Nanshan sports centre, west section. Local X faces east, Z south.
// All three undercroft paths are independent of the elevated court surfaces.
// References, estimated positions and date limits in spatial/sports_notes.md.
import * as T from './three.module.js'
import {poolCore,poolStrip,poolStripGround} from './underwaterDeck.js'
import {banks} from './sportsRooms.js'
import {chairShell,entranceLeaves,glazing as clearPane,indoorFinish,tube} from './rooms.js'

const {abs,ceil,min,max,PI,cos,sin}=Math
const grey=0xb3b7b4,chalk=0xebebe4,shade=0x87918f,dark=0x353d41,steel=0x596865
const blue=0x1a4361,ink=0x222d31,brass=0xbebba3,sides=[-1,1]
const mix=(a,b,t)=>a+(b-a)*t
const gap=-27.8,port=3.68,west=-45.43,lane=-41.5,curb=-38.205
const seatBands=[[-50.48,-33.12],[-22.59,-9.27],[-5.01,6.01],[9.37,20.88],[24.03,35.84],[39.22,50.08]]
// In IEC3 the short light wells lie north of the court centre. SOUTH1
// shows three closely spaced shafts with one narrow rail on the outer edge.
const openings=[-18.388,-9.194,0]
// Continue the south straight to the zebra crossing at one constant X.
const straight={x:-31.711,first:-88.286,split:19.1765,last:87.6555,width:8.656,pitch:1.192}
const eastPiers=-27.014
const bounceAt=offset=>`
vec2 rel=sxP.xz-vec2(128.5,687.);
float inBay=1.-smoothstep(86.,93.,abs(rel.y));
float poolLine=exp(-pow(abs(rel.x-38.)*.154,2.))*(1.-smoothstep(17.,23.,abs(rel.y-${offset.toFixed(3)})));
float centre=exp(-abs(rel.x)*.132);
float trackLight=exp(-abs(rel.x-11.7)*.106);
float courtLight=exp(-abs(rel.x-25.7)*.078);
vec3 overheadP=vec3(centre,trackLight,courtLight)*vec3(.47+.53*pow(cos(rel.y*.423),4.),
  .75+.25*cos(rel.y*.847),.82+.18*cos(rel.y*.69));
float poolStrength=poolLine*(.866+.134*cos(rel.y*1.74));
float floorBoost=inBay*(1.-smoothstep(6.7,8.61,sxP.y));
float glowCount=dot(overheadP,vec3(.293,.292,.216))+.254*poolStrength;
float direct=.815+.164*sxN.y;
outgoingLight+=vec3(.984,.966,.907)*diffuseColor.rgb*
    (.023+sxNight*glowCount)*floorBoost*direct;
`
export function sportCentre({b,f,H,V,X,Z,kit,slab,stone,planted,steelGray,block,detail,finish,sportFinish,court,glazing,deck}){
  const poolV=b.poolZ-f.z,bounce=bounceAt(poolV)
  const m=indoorFinish(kit,'南山球场天井',bounce)
  const panel=clearPane(kit,true),lamp=tube(kit)
  const guide=0xd3a952
  const white=0xe8e8e3
  const wall=indoorFinish(kit,'看台白色涂料',bounce,finish('concrete','体育中心灰白粉刷',3.98,`
    float d=clamp(sxP.y,0.,1.);
    float v=abs(sxN.x)>.72?sxP.z:sxP.x;
    float g=.064*exp(-8.*abs(sxP.y-.24))+.082*(1.-smoothstep(.18,.69,sxP.y));
    vec2 t=vec2(v/3.618,sxP.y/2.974);
    vec2 joint=abs(fract(t+.5)-.5);
    vec2 trim=1.-smoothstep(vec2(.00018),vec2(.0012)+fwidth(t),joint);
    float edge=.117*max(trim.x,trim.y)*(1.-smoothstep(.011,.07,length(fwidth(t))));
    diffuseColor.rgb=mix(vec3(.726,.724,.703),diffuseColor.rgb,.186)*(.914+.086*d-g-edge);
  `,0xe4e5dc))
  const walk=indoorFinish(kit,'体育中心通道',bounce,finish('road','看台沥青',5.93,`
    float side=abs(sxP.x-128.5);
    float worn=.013*exp(-pow(abs(side-1.319)*2.364,2.));
    float corner=.19*smoothstep(2.88,3.29,side);
    float band=1.-smoothstep(15.,18.,abs(sxP.z-687.));
    float wheel=.976+.031*sin(sxP.x*7.719+cos(sxP.z*.327))+.027*sin(sxP.x*1.428+sxP.z*.97);
    diffuseColor.rgb=(vec3(.041,.043,.045)+diffuseColor.rgb*.531+worn)*wheel*(.93-.055*band-corner);
  `,0xced1d1))
  const apron=indoorFinish(kit,'看台磨石地面',bounce,finish('stone','体育馆门前',3.716,`
    vec2 dir=sxP.xz-vec2(131.91,687.);
    vec2 uv=dir/vec2(1.36,1.822),l=abs(fract(uv+.5)-.5);
    vec2 grid=1.-smoothstep(vec2(.001),vec2(.003)+fwidth(uv),l);
    float edge=smoothstep(.0,.336,abs(dir.x));
    float band=sin(dir.y*.248+dir.x*.438);
    float lid=1.-smoothstep(.084,.36,length(fwidth(sxP.xz)));
    diffuseColor.rgb=(vec3(.251,.253,.243)+diffuseColor.rgb*.284)
       *(.84+edge*.16-.216*lid*max(grid.x,grid.y)+.027*band);
  `,0xd2d7d2))
  const rubber=indoorFinish(kit,'室内跑道',bounce,finish('road','橡胶面层',2.442,`
    diffuseColor.rgb=mix(vec3(.304,.042,.025),diffuseColor.rgb,.184);
    float scuff=cos(sxP.x*4.272+sin(sxP.z*.512))*cos(sxP.z*.89);
    float seal=.972+.037*scuff-.032*cos(sxP.z*1.62);
    diffuseColor.rgb*=seal;
  `,0xe16446))
  const fence=finish('generic','体育中心围网',0,`
    vec2 g=vec2(abs(sxN.x)>.72?sxP.z:sxP.x,sxP.y)*vec2(12.66,13.31);
    vec2 d=abs(fract(g+.5)-.5);
    vec2 f=fwidth(g);
    vec2 mask=1.-smoothstep(vec2(0.),vec2(.037)+f*.646,d);
    diffuseColor.a=mix(max(mask.x,mask.y),.092,smoothstep(.131,1.151,max(f.x,f.y)))*.721;
    if(diffuseColor.a<.009)discard;
  `,0x203c33)
  kit.sportFence=fence
  if(fence?.isMaterial){fence.transparent=true;fence.depthWrite=false;fence.side=T.FrontSide}
  const shell=chairShell(), ball=new T.SphereGeometry(1,20,12)
  const seats=kit.mat('generic')
  const prop=(g,t,color,u,y,v,w,h,d,a=0,mat=m)=>{
    const [x,z]=f.p(u,v)
    kit.batch?.(g,mat,x,y,z,w,h,d,f.a+a,color,t)
  }
  function access(u,v,w,d,Y,y=0){block(b,f,u,v,w,d,y,Y)}
  function support(x,z,y=H-.86,w=.578,d=w){
    f.box(wall,x,y*.5,z,w,y,d)
    f.box(0xc4c6bf,x,.237,z,w+.037,.345,d+.036)
    access(x,z,w,d,y)
    detail(true)
    f.box(0xaaafaa,x,.431,z,w+.022,.024,d+.024)
    detail(false)
  }
  function stairsRail(u0,h0,u1,h1,z){
    const n=ceil((u1-u0)/1.647)
    for(let i=0;i<=n;i++){
      const x=mix(u0,u1,i/n),y=mix(h0,h1,i/n)
      f.box(0x7a8483,x,y+.584,z,.053,1.178,.053)
      if(i===n)continue
      const t=mix(u0,u1,(i+1)/n),h=mix(h0,h1,(i+1)/n)
      f.beam(panel,[x,y+.58,z],[t,h+.58,z],.024,.983)
      block(b,f,(x+t)*.5,z,t-x+.018,.12,y-.061,h+1.213)
    }
    f.beam(steel,[u0,h0+1.171,z],[u1,h1+1.171,z],.064,.062)
    f.beam(steelGray,[u0,h0+.069,z],[u1,h1+.069,z],.082,.056)
  }
  function pendant(x,y,z,top,d=.193){
    f.cyl(ink,x,(y+top)*.5,z,.018,.021,top-y)
    f.cyl(dark,x,y+.111,z,.091,d,.136)
    f.cyl(0x797764,x,y+.039,z,d,d,.031)
    f.cyl(lamp,x,y+.022,z,d-.026,d*.918,.016)
  }
  function endCanopy(side){
    const x0=-X+.227,x1=side<0?-30.79:-25.16,width=37.861,z=side*(Z-width*.5-.095)
    const D=x1-x0,lo=1.656,high=H+.053,span=west-x0
    const y=u=>mix(lo,high,(u-x0)/D)
    f.slope(x0,z,lo,x1,z,high,width,planted,true)
    f.beam(white,[x0,lo-.219,z],[x1,high-.219,z],width-.042,.109)
    f.box(chalk,x0,lo-.155,z,.396,.494,width+.256)
    f.box(wall,x0+.119,(lo-.22)/2,z,.31,lo-.16,width-.035)
    f.box(white,x1,high-.296,z,.518,.871,width+.294)
    f.box(wall,west-.169,y(west)/2-.113,z,.341,y(west)-.163,width)
    access((west+x0)/2,z,span,width,lo-.43)
    for(let sign of sides){
      const v=z+sign*(width*.5-.23)
      f.beam(white,[x0,lo-.264,v],[x1,high-.264,v],.55,.643)
      // The triangular service bay stops at the edge of the passage.
      f.face(wall,[[x0,0,v],[west,0,v],[west,y(west)-.26,v],[x0,lo-.26,v]],[0,0,sign])
      if(sign===side){
        stairsRail(x0,lo,x1,high,v)
        const end=f.sub(west-1.416,v,0,0,sign>0?0:PI)
        end.box(0x6d7774,0,1.291,.01,1.416,2.529,.164)
        end.box(side<0?0xf3ca72:0x596363,0,1.273,.104,1.291,2.43,.054)
        end.box(ink,.528,1.112,.147,.057,.241,.077)
        end.box(steel,.415,1.137,.177,.238,.039,.055)
        end.box(dark,0,.087,.086,1.39,.112,.377)
        if(side<0)for(let j of [-1,0,1])end.box(brass,-.607,1.217+j*.895,.166,.039,.086,.017)
      }else{
        // Seal the change in roof pitch at the transition to the bleachers.
        const xEnd=-41.22
        for(let i=0;i<31;i++){
          const a=mix(x0+.13,xEnd,i/31),c=mix(x0+.13,xEnd,(i+1)/31)
          const t=H*(i+1)/31,d=y((a+c)*.5)
          f.box(chalk,(a+c)*.5,(t+d)*.5-.102,v,(c-a)+.025,abs(t-d)+.185,.39)
        }
      }
    }
    const n=ceil(D/.736)
    for(let i=0;i<n;i++){
      const x=x0+D*(i+.5)/n,h=y(x)
      access(x,z,D/n+.019,width,h-.428,x>west?h-.584:-.05)
    }
    // Pick up the high edge of the north canopy over the outside shoulder.
    // The original south canopy, upper deck and ramps keep their footprints.
    const pier=side<0?eastPiers:x1+.158
    if(side<0)f.box(white,pier,H-.531,z,.538,.87,width-.032)
    for(let j=-6;j<=6;j++){
      const v=z+j*(width-.583)/12
      f.beam(chalk,[west,y(west)-.421,v],[x1,high-.421,v],.251,.439)
      if(j%3===0){
        const x=curb+.686
        support(x,v,y(x)-.217,.669,.684)
        if(j===0&&side>0&&kit.floorPlans?.buildings?.find(row=>row.id===b.id)?.entrances?.some(e=>e.sportGate)){
          for(const k of [-1,1])support(pier,v+k*1.468,H-.132,.577,.418)
          f.box(wall,pier,H-.696,v,.607,1.023,3.382)
          access(pier,v,.607,3.382,H-.184,H-1.208)
        }else support(pier,v,H-.132,.594,.594)
        if(side<0)f.box(chalk,(x1+pier)/2,H-.51,v,pier-x1+.27,.782,.49)
      }
      if(j%2===0){
        pendant(lane,y(lane)-.981,v,y(lane)-.386)
        pendant(-32.81,y(-32.81)-1.189,v,y(-32.81)-.387,.231)
      }
    }
    for(let x of [curb+.681,lane-2.58]){
      f.box(white,x,y(x)-.61,z,.322,.682,width-.36)
      f.box(0x93948b,x-.086,y(x)-.972,z,.146,.083,width-.378)
    }
    for(let j=0;j<31;j++){
      const v=z+side*(j-15)*1.154,end=x0+min(max(5+j*1.238,5.1),D-.28)
      f.beam(0xc3c4b6,[x0,lo+.041,v],[end,y(end)+.041,v],.154,.086)
    }
    for(let j=0;j<3;j++){
      const x=x0+D*(.16+.263*j)
      f.box(0xafb3a4,x,y(x)+.059,z,.153,.083,width-.426)
    }
    if(side<0)return
    // Ground-level glazing on the south return, beside the sprint lanes.
    deck(-15.493,z,19.382,width,planted,H,true)
    for(let k of sides)f.box(white,-15.483,H+.089,z+k*(width*.5-.222),19.321,.214,.322)
    f.box(white,x1+.201,H+.108,z,.516,.255,width)
  }
  // The spectator gallery has one continuous white fascia on the track
  // side. Six stair slots in the rear of the slab let the existing risers
  // reach roof level without losing headroom, including beneath the letters.
  function spectatorRoof(first){
    const u0=-51.796,split=-47.096,u1=-41.492
    const cut=[-32.276,-23.337,-7.041,7.62,22.504,37.47]
    const start=-50.981,end=50.981,width=1.042,top=H+.041
    const finish=sportFinish(0x385833,true)
    function tile(a,c,z,t){
      const w=c-a,d=t-z,x=(a+c)/2,v=(z+t)/2
      if(w<.01||d<.01)return
      f.box(wall,x,H-.241,v,w,.526,d)
      f.box(finish,x,top-.013,v,w,.035,d)
      f.ground(x,v,w+.008,d+.008,top+.009,true)
      access(x,v,w-.002,d-.001,H-.051,H-.503)
    }
    function railing(a,v,c,t){
      const W=abs(c-a),D=abs(t-v),n=ceil((W+D)/1.821)
      const x=(a+c)*.5,z=(v+t)*.5
      f.box(white,x,H+.093,z,max(W,.193),.21,max(D,.193))
      f.box(steel,x,H+1.143,z,max(W,.068),.064,max(D,.068))
      access(x,z,max(W,.119),max(D,.119),H+1.198,H-.044)
      for(let j=0;j<=n;j++)f.box(grey,a+(c-a)*j/n,H+.653,v+(t-v)*j/n,.064,.99,.063)
      detail(true)
      for(let y of [.344,.593,.84])f.box(0x7d858a,x,H+y,z,max(W,.029),.027,max(D,.029))
      detail(false)
    }
    tile(u0,split,start,end)
    let prev=start
    for(let centre of cut){
      tile(split,u1,prev,centre-width)
      railing(split,centre-width,split,centre+width)
      for(const s of sides)railing(split,centre+s*width,u1,centre+s*width)
      prev=centre+width
    }
    tile(split,u1,prev,end)
    for(let z of [start,end])railing(u0,z,u1,z)
    railing(u0,start,u0,end)
    f.box(wall,u0,H-.397,0,.38,1.048,end-start+.348)
    f.box(0x717c7d,u0-.076,H+.135,0,.343,.055,end-start+.23)
    f.box(0xe4e2dd,u0-.128,H-.945,0,.273,.064,end-start+.33)
    const front=f.sub(u0-.214,0,81,0,-PI/2)
    front.sign('南 山 体 育 中 心',0,H-.263,.023,9.93,.744,'#19547a',null)
    front.sign('NANSHAN SPORTS CENTER',0,H-.738,.029,5.847,.209,'#214464',null)
    for(let j=-10;j<=10;j++){
      const z=j*4.89
      f.box(0xe1e4de,(u0+split)/2,H-.612,z,split-u0,.249,.238)
      f.box(0xa7a9a3,u0-.193,H-.404,z,.017,1.01,.014)
      f.box(0x515858,u0+1.996,H-.624,z+.782,1.921,.199,.334)
      f.box(lamp,u0+1.996,H-.737,z+.782,1.793,.038,.226)
    }
    // A low wall in front of each seat row and a recessed back to the gallery.
    // Keep temporary competition banners off the permanent finishes.
    for(const [a,c] of seatBands){
      const z=(a+c)*.5,w=c-a
      f.box(wall,first-.183,.687,z,.346,1.341,w+.086)
      f.box(0xb7bdbd,first-.185,1.399,z,.426,.075,w+.143)
      f.box(0x767d7a,first-.368,.139,z,.111,.241,w+.092)
      access(first-.18,z,.387,w+.102,1.445)
      for(let i=1;i<=3;i++){
        const v=a+i*w/4
        f.box(0x838d8b,first-.359,.67,v,.012,1.28,.013)
      }
      const col=split-.375
      // Glazed timekeeping booth recessed in the back of the seating bank.
      // Leave clear gaps between rooms so the stairs are visible from below.
      const inner=split+.739,outer=split-.616,centre=(inner+outer)*.5
      const exit=z>41?-1:1,threshold=z+exit*(w*.5-.11)
      f.box(0x9b9e97,inner,6.607,z,.163,2.836,w+.02)
      f.box(0x807c6f,centre,5.73,z,1.46,.162,w-.171)
      f.ground(centre,z,1.46,w-.171,5.811,true)
      f.box(wall,outer-.047,5.371,z,.255,1.047,w+.064)
      f.box(0x99aab0,outer,5.927,z,.491,.089,w-.091)
      access(outer,z,.216,w-.026,H-.218,4.741)
      f.box(wall,centre,6.623,z-exit*(w*.5-.11),1.486,2.768,.132)
      // Use the gap between seat bands. The side opening, intermediate
      // tread and the active sliding leaf all share the same landing.
      f.box(wall,outer+.109,6.825,threshold,.369,2.356,.132)
      f.box(wall,centre,7.983,threshold,1.486,.071,.142)
      f.box(steel,-46.89,5.597,threshold+exit*.273,1.055,.149,.477)
      f.ground(-46.89,threshold+exit*.273,1.055,.497,5.672,true)
      kit.site?.('看台室外窗',f.p(outer,z),6.931,.097)
      const bays=max(1,Math.round(w/2.37)),pitch=w/bays
      for(let j=0;j<=bays;j++){
        const v=a+j*pitch
        f.box(0x5d6a70,outer,6.891,v,.084,2.101,.057)
        if(j===bays)continue
        const booth=f.sub(outer,v+pitch*.5,0,0,-PI/2)
        booth.box(panel,0,6.907,.002,pitch-.053,1.946,.029)
        booth.box(0x58666a,0,7.551,.023,pitch,.064,.067)
        booth.box(0x646c6c,0,7.806,-.663,pitch*.573,.076,.292)
        booth.box(lamp,0,7.763,-.663,pitch*.521,.027,.248)
        // Leave the first bay clear, tuck the seats under their desks
        // and keep a continuous aisle along the back wall.
        const judge=abs(z)<21.1
        if((exit>0?j===bays-1:j===0))continue
        detail(true)
        if(judge){
          booth.box(0x78533e,0,6.51,-.253,pitch-.058,.072,.366)
          booth.box(0xa1aba9,.211,6.559,-.301,.644,.026,.184)
          booth.box(0x263135,-.123,6.719,-.151,.064,.36,.07)
          booth.box(0x20282c,-.123,6.907,-.149,.694,.413,.048)
          booth.box(0x464f55,-.127,6.896,-.182,.553,.311,.012)
          booth.cyl(0xe0e1d4,.632,6.647,-.234,.068,.061,.191,9)
          for(const x of [-1,1])booth.box(steel,x*(pitch/2-.087),6.14,-.249,.048,.678,.294)
          booth.box(0x384e5a,-.136,6.255,-.27,.48,.095,.289)
          booth.box(0x384e5a,-.136,6.342,-.391,.453,.258,.047)
          for(const k of sides)booth.box(steel,-.136+.157*k,6.017,-.271,.041,.421,.194)
          kit.site?.('计时室屏幕',booth.p(-.123,-.168),6.907,.081)
        }else{
          booth.box(0x697077,0,6.237,-.227,1.649,.828,.303)
          for(let i of sides){
            booth.box(i>0?0x929d9a:0x8e9590,.396*i,6.245,-.391,.768,.719,.022)
            booth.box(steel,.089*i,6.335,-.415,.068,.177,.023)
          }
          if(j%2)booth.box(0xbebbac,0,7.271,-.123,pitch-.146,.83,.064)
          kit.site?.('器材室柜',booth.p(.412,-.395),6.237,.049)
        }
        detail(false)
      }
      for(let k of sides){
        const v=z+k*(w/2-.192)
        const x=k===exit?outer+.081:col,breadth=k===exit?.242:.51
        f.box(white,x,6.333,v,breadth,3.396,.434)
        f.box(white,(x+u0)*.5,H-.621,v,x-u0,.373,.458)
        access(x,v,breadth+.026,.473,8.11,4.532)
      }
    }
  }
  function grandstand(first){
    // Three genuine voids in the upper walk. Their light reaches the road,
    // the rail at each edge is independent of the ground collision grid.
    const hw=1.893,hd=4.26,x=-34.85
    let prev=-51
    for(const z of openings){
      for(const [a,c]of [[-41.5,x-hw],[x+hw,-29.5]])
        deck((a+c)*.5,z,c-a,hd*2,planted,H,'open')
      deck(-35.5,(prev+z-hd)*.5,12,z-hd-prev,planted,H,'open')
      prev=z+hd
    }
    deck(-35.5,(prev+51)*.5,12,51-prev,planted,H,'open')
    // SOUTH1 shows a fine spine on the grandstand roof. A ground-level
    // view southwards resolves the spine into two spaced rows of slabs.
    // Keep the optical joints flush across both gateways and all light wells.
    const lawnWest=-41.067,lawnEast=-29.965
    // Store just the flat planting bed. The path dimensions and holes
    // are passed to the same wind-animated clumps as the ground lawn.
    const bed=(u,v,U,V)=>[...f.p(u,v),...f.p(U,V)]
    const holes=openings.map(v=>bed(x-hw-.37,v-hd-.342,x+hw+.37,v+hd+.342))
    const strip=bed(-31.871,-51,-29.885,51)
    kit.standLawn={box:bed(lawnWest,-50.481,lawnEast,50.481),holes:[strip,...holes],y:H+.008}
    const firstSlab=-50.352,pitch=.5435,countSlabs=186
    for(let k=0;k<countSlabs;k++){
      const v=firstSlab+k*pitch
      for(let s of sides){
        const x=-30.878+s*.473
        const gray=[0x9fa69c,0xadb0a6,0xb2b4ac,0x9ea59e,0xa7ada4][(k*17+(s<0?3:1))%5]
        f.box(0x454f41,x,H+.018,v,.823,.02,.428)
        f.box(gray,x,H+.033,v,.818,.021,.419)
      }
    }
    // Cross the short strip of grass beside the western tennis gate.
    for(let j=0;j<3;j++){
      const u=-29.225+.549*j
      for(const k of sides)f.box(0xbfc0ba,u,H+.039,poolV+k*.482,.426,.043,.817)
    }
    const stand=f.sub(-35.5,0,12,102)
    // Two stair sections with the opening onto the track (I03, V13).
    // Clear strips between the seat blocks remain climbable from the track.
    const N=31,last=-X+15.36,w=(last-first)/N
    for(const [start,end]of [[-51,gap-port],[gap+port,51]]){
      const v=(start+end)/2,d=end-start
      f.beam(chalk,[first,.042,v],[last,H-.304,v],d,.242)
      for(let j=0;j<ceil(d/4.38);j++){
        const z=start+(j+.5)*d/ceil(d/4.38)
        f.beam(white,[west,5.674,z],[last,H-.536,z],.28,.462)
      }
      for(let i=0;i<N;i++){
        const u=first+w*(i+.5),h=H*(i+1)/N
        f.box(i%2?0xc7cbca:slab,u,h-.283,v,w+.012,.564,d)
        f.ground(u,v,w+.017,d,h+.025,true)
        access(u,v,w+.008,d,h-.389,u<west?-.06:h-.751)
        if(i%2===0||i<4||i>=17)continue
        for(const [a,c]of seatBands){
          if(a<start||c>end)continue
          const len=c-a,mid=(a+c)*.5
          f.box(0x72919b,u+.051,h+.088,mid,.262,.159,len-.097)
          f.box(0x486c81,u+.139,h+.223,mid,.109,.239,len-.081)
          // Separate the low seat pan and backing rail. Each moulded
          // back ends at h+.246+.361*.816, with a gap to its neighbour.
          access(u-.016,mid,.422,len-.035,h+.283,h-.094)
          access(u+.139,mid,.11,len-.048,h+.343,h+.103)
          const count=Math.round(len/.511)
          for(let j=0;j<count;j++){
            const z=a+(j+.5)*len/count
            const tint=[0x578e9b,0x69a5b4,0x568fa6,0x6fa7b7,0x87b1b8,0x73a0ac][(i*31+j*11+(j%5))%6]
            access(u+.160,z,.048,.451,h+.541,h+.325)
            const [X,Z]=f.p(u-.033,z)
            kit.restPlaces?.push?.({type:'南山看台',x:X,z:Z,a:f.a+PI/2,y:h+.025-H/N,top:h+.254,width:.458,row:true,tier:i>5?'pitch':null})
            prop(shell,'看台 · 成型椅',tint,u-.033,h+.246,z,1.116,.816,.934,PI/2,seats)
          }
        }
      }
      f.box(wall,west-.184,2.982,v,.46,5.909,d)
      f.box(slab,west-.011,.31,v,.144,.518,d)
      for(const z of [start+.16,end-.16]){
        stairsRail(first,.22,last,H,z)
        f.face(wall,[[first,.018,z],[west,.018,z],[west,5.85,z]],[0,0,z<v?-1:1])
        f.beam(white,[first,.061,z],[last,H-.153,z],.409,.506)
      }
    }
    spectatorRoof(first)
    return stand
  }
  function lightWells(stand){
    for(const z of openings){
      for(const k of sides){
        for(const [u,v,w,d]of [[-34.85+k*1.993,z,.221,8.891],[-34.85,z+k*4.353,4.166,.223]]){
          f.box(white,u,H+.253,v,w,.54,d)
          f.box(steel,u,H+1.118,v,w+.018,.067,d+.021)
          f.box(panel,u,H+.782,v,w>d?w:.027,.683,w>d?.028:d)
          access(u,v,w,d,H+1.147,H-.53)
          const n=ceil(max(w,d)/1.814)
          for(let i=0;i<=n;i++){
            const t=i/n-.5
            f.box(steelGray,u+(w>d?w*t:0),H+.749,v+(d>w?d*t:0),.07,.796,.07)
          }
        }
      }
    }
    for(let k of sides){
      stand.box(white,0,H+.082,k*50.878,11.19,.221,.279)
      stand.box(white,5.84*k,H+.095,0,.33,.22,101.78)
    }
    // The low green screen at the cliff edge is visible behind the
    // far end of the stepping stones. It joins the solid roof upstand.
    const side=stand.sub(0,50.876)
    side.box(fence,0,H+.724,0,11.427,1.062,.027)
    side.box(0x295249,0,H+1.254,0,11.491,.069,.071)
    for(let k=0;k<=5;k++)side.box(0x2b5447,(k-2.5)*2.28,H+.697,0,.062,1.243,.077)
    block(b,side,0,0,11.396,.182,H-.123,H+1.283)
    const z=gap
    f.box(steel,-41.274,H+1.153,z,.063,.058,2*port+.16)
    f.box(white,-41.28,H+.156,z,.356,.264,2*port+.23)
    f.box(panel,-41.278,H+.663,z,.027,.93,2*port)
    for(let j=-2;j<=2;j++)f.box(steel,-41.278,H+.61,z+j*port/2,.055,1.159,.052)
    access(-41.27,z,.154,2*port,H+1.18,H-.109)
  }
  function grate(u,v,onRoad=false){
    if(onRoad){
      f.cyl(0x4e5659,u,.099,v,.336,.336,.019,24)
      f.cyl(0x333f43,u,.106,v,.305,.305,.017,24)
      detail(true)
      for(let k=-4;k<=4;k++)for(let d of sides)f.box(0x7f8686,u,.115,v+.06*k,.562-.0148*k*k,.007,.017,d>0?.57:-.57)
      detail(false)
    }else{
      f.box(steel,u,.146,v,.448,.018,.685)
      detail(true)
      f.box(ink,u,.159,v,.372,.011,.611)
      for(let j=-5;j<=5;j++)f.box(0x97978d,u,.162,v+.052*j,.398,.012,.016)
      detail(false)
    }
  }
  function service(u,v,end=0,kind=0){
    const t=f.sub(u,v,0,0,end)
    const width=kind===1?1.916:.978
    t.box(0xacaea9,0,1.232,0,width+.151,2.432,.173)
    t.box(ink,0,1.249,.121,width+.048,2.342,.088)
    for(const sign of (kind===1?sides:[0])){
      const x=sign*width*.25,w=width/(sign?2:1)
      t.box(kind===2?0xaa322c:0x637071,x,1.239,.156,w-.027,2.281,.033)
      detail(true)
      t.box(shade,x+sign*(-.356)+(sign?0:.331),1.161,.21,.081,.219,.068)
      t.box(grey,x+sign*(-.283)+(sign?0:.275),1.189,.25,.183,.027,.03)
      if(kind===2){
        t.box(0x962724,x,1.54,.202,w-.133,1.552,.056)
        t.sign('消火栓',x,1.57,.238,.61,.235,'#efe2c6','#a73329')
        t.box(0xb6352b,x,.431,.192,w-.122,.535,.059)
      }else{
        for(let j=0;j<6;j++)t.box(dark,x,.378+.047*j,.184,w*.691,.022,.019)
        t.box(ink,x,1.757,.193,.296,.438,.032)
        t.box(0x89a3a4,x,1.752,.221,.241,.386,.023)
      }
      detail(false)
    }
  }
  function cabinet(v){
    const t=f.sub(west+.063,v,0,0,PI/2)
    t.box(0x7e8485,0,2.748,0,1.879,.683,.161)
    t.box(0x212c30,0,2.756,.094,1.706,.572,.097)
    for(let i of [-1,0,1])t.box('darkglass',i*.566,2.754,.137,.516,.497,.024)
    t.box(chalk,0,2.361,.117,1.977,.069,.272)
  }
  function bench(x,z,w=2.587){
    const e=f.sub(x,z,w,.481,PI/2)
    kit.restPlaces?.push?.({type:'场边长椅',x:e.x,z:e.z,a:e.a,y:.119,top:.5945,width:w,both:true})
    e.box(0x717877,0,.507,0,w,.129,.496)
    e.box(0xc2c3bd,0,.573,0,w,.043,.483)
    for(const k of sides){
      const u=k*(w/2-.104)
      e.box(0x898f8d,u,.325,0,.204,.459,.493)
      e.box(0xb2b8b1,u,.505,0,.214,.147,.499)
      e.box(0x585d59,u,.153,0,.18,.069,.416)
      e.box(0xc5c7c0,0,.496,k*.254,w-.006,.107,.023)
    }
    detail(true)
    for(let i=-3;i<=3;i++)e.box(0x929791,0,.596,i*.063,w-.079,.015,.009)
    detail(false)
    block(b,e,0,0,w-.027,.457,0,.615)
  }
  function barrier(z,flag){
    for(let i of [-1.5,-.5,.5,1.5]){
      const u=lane+i*1.773,y=.411
      const r=.283
      f.cyl(0x939591,u,.162,z,.246,.282,.121,14)
      kit.site?.('运动场石墩',f.p(u,z),y,r)
      prop(ball,'运动场石墩',0xd0cdc2,u,y,z,r,r,r)
      f.cyl(0xe54b37,u,y,z,r+.003,r+.003,.063,20)
      detail(true)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        f.box(chalk,u+(r+.004)*sin(a),y,z+(r+.004)*cos(a),.068,.046,.009,a)
      }
      detail(false)
      f.obstacle(u,z,.289,.722)
    }
    if(flag)for(let i=-4;i<=4;i++)f.box(chalk,lane+i*.722,.098,z-3.681,.361,.014,3.362)
  }
  function mesh(u,v,length,turn=false,height=5.08){
    const e=f.sub(u,v,0,0,turn?PI/2:0)
    const n=ceil(length/3.381)
    e.box(fence,0,.23+height*.5,0,length,height,.022)
    e.box(steel,0,.21,0,length,.139,.139)
    block(b,e,0,0,length+.191,.143,.116,height+.218)
    for(let h of [.352,2.16,height+.21])e.box(ink,0,h,0,length,.046,.048)
    for(let j=0;j<=n;j++){
      const x=length*(j/n-.5)
      e.box(0x344940,x,.187+height*.5,0,.069,height+.181,.071)
      e.box(steel,x,.202,0,.261,.164,.145)
    }
  }
  function courtRoof(x,z,width,depth){
    const n=ceil(depth/6.437)
    for(let i=0;i<=n;i++){
      const v=z+(i/n-.5)*depth
      const e=f.sub(x,v,0,0)
      e.box(0x514f4e,0,H-1.064,0,width,.331,.28)
      e.box(0x6c635e,0,H-1.766,0,width,.104,.141)
      detail(true)
      const K=ceil(width/1.911)
      for(let j=0;j<K;j++){
        const a=width*(j/K-.5),c=width*((j+1)/K-.5)
        e.beam(0x776d69,[a,H-(j%2?1.766:1.153),0],[c,H-(j%2?1.153:1.766),0],.095,.109)
      }
      e.box(0x565451,0,H-1.801,0,width,.039,.22)
      detail(false)
      for(let k of [-1,0,1])pendant(x+k*width*.331,H-2.268,v,H-1.673,.218)
    }
    for(let j=-4;j<=4;j++){
      const u=x+j*width*.125
      f.box(0x595556,u,H-1.097,z,.086,.181,depth)
      f.box(0x7a7873,u,H-1.198,z,.136,.048,depth)
    }
    for(let i=0;i<=3;i++)support(x+width/2,z+(i/3-.5)*(depth-.579),H-.918,.582)
  }
  function sprint(){
    const {x:u,first,split,last,width:w,pitch:d}=straight
    const z=(first+last)/2,length=last-first
    f.box(rubber,u,.096,z,w,.109,length)
    f.ground(u,z,w,length,.153)
    // One solid stripe per boundary. No joined pieces or angled tapers.
    for(let i=-3;i<=3;i++)f.box(chalk,u+i*d,.155,z,.046,.009,length-.053)
    for(const [edge,side] of [[first,-1],[split,-1],[last,1]]){
      const v=edge-side*1.271
      f.box(chalk,u,.164,v,6*d,.009,.054)
      for(let i=-3;i<3;i++)f.box(chalk,u+(i+.5)*d,.162,v-side*(.434+.107*sin(i)),.098,.008,.036)
    }
    return {axis:[f.p(u,first),f.p(u,last)],width:w,pitch:d}
  }
  function passage(){
    kit.paint?.(m)
    // Asphalt stays dry under solid roof. The paving strips line up with
    // the base of the columns rather than running through the play courts.
    poolStrip(f,apron,kit.floorPlans?.buildings?.find(row=>row.id===b.id))
    f.box(walk,lane,.054,0,6.74,.08,206.927)
    f.ground(lane,0,6.77,206.942,.096)
    for(let z of [-94,94]){
      f.box(apron,-36.19,.064,z,4.453,.092,10.96)
      f.box(apron,-48.171,.063,z,6.643,.094,10.95)
      f.box(guide,-36.432,.116,z,.393,.012,10.961)
      for(let j of [-1.5,-.5,.5,1.5])f.box(0xe1bd62,-36.432+.08*j,.129,z,.019,.016,10.934)
      for(let s of sides)f.box(0xdaad54,lane+3.191*s,.099,z,.085,.01,9.698)
    }
    for(let [a,c]of [[-96,gap-port],[gap+port,96]]){
      f.box(apron,-45.037,.128,(a+c)/2,.377,.064,c-a)
      f.box(0xb3b5ad,-44.884,.093,(a+c)/2,.121,.122,c-a)
    }
    f.box(apron,curb+1.637,.101,0,3.214,.068,177.87)
    f.box(0xb6b5aa,curb,.095,0,.161,.097,177.791)
    f.box(steel,curb-.093,.105,0,.063,.023,177.702)
    f.ground(curb+1.631,0,3.351,177.93,.143)
    poolStripGround(f,kit.floorPlans?.buildings?.find(row=>row.id===b.id))
    f.box(apron,-56.932,.053,gap,23.848,.097,2*port-.054)
    f.ground(-56.946,gap,23.83,2*port-.053,.103)
    f.box(0x878886,-45.378,.101,gap,.221,.05,2*port-.022)
    for(let i=0;i<13;i++){
      const v=-83.61+13.942*i
      grate(curb+.393,v)
      if(i%3===0)grate(lane+(i%2?.86:-.87),v+2.188,true)
    }
    for(let i of [-1,1]){
      barrier(i*88.19,i<0)
      for(let j=0;j<5;j++)cabinet(i*(57.28+6.39*j))
      for(let j=0;j<2;j++)service(west+.021,i*(54.11+25.76*j),PI*.5,j)
    }
    for(let j of [-48,-36,-13,5,14,29,46])service(west+.061,j,PI/2,j===5||j===-48||j===46?2:1)
    for(let j of [-43,-39,-18,-7,-2,9,19,25,38,42])cabinet(j)
    const points=[-50.735,-42.407,-33.717,-22.31,-13.122,-4.374,4.374,13.122,22.31,31.853,41.119,50.712]
    for(let i=0;i<points.length;i++){
      const v=points[i]
      support(curb+.682,v,H-.871,.697,.677)
      if(abs(v-gap)>5&&abs(v)>1)
        f.box(white,-39.539,H-1.371,v,11.469,.851,.419)
      if(i===0)continue
      const from=points[i-1],l=v-from
      for(let j=1;j<3;j++){
        const t=from+l*j/3
        f.box(0xc0c0bc,lane,H-1.281,t,7.519,.554,.208)
        if(j===1)pendant(lane,H-1.992,t,H-1.417,.256)
      }
      if(abs(v-gap)<8.553||abs(from-gap)<5.26)continue
      if(abs(v)>23&&v>0)continue
      for(let j=0;j<2;j++)bench(curb+1.29,from+(j+.5)*l/2,3.134)
    }
    for(let j=0;j<10;j++)bench(curb+1.319,-83.428+j*3.232)
    for(let k of [-1,1]){
      const x=lane+2.913*k
      f.box(white,x,H-1.44,0,.411,.913,101.989)
      detail(true)
      f.box(0x585d5d,x+.193,H-1.883,0,.148,.191,101.814)
      for(let i of [0,1,2])f.box(i===0?0x79342f:steelGray,x-.167+.103*i,H-1.938,0,.079,.083,101.726)
      for(let j=-16;j<=16;j++)f.box(shade,x,H-2.01,j*3.117,.511,.053,.059)
      detail(false)
    }
    for(const z of [-42.377,31.853]){
      // The transverse white bridge is conspicuous in the long view along
      // the lane. The opening below remains clear of both support rows.
      f.box(white,-35.868,5.522,z,19.043,1.923,2.161)
      f.box(wall,-35.868,5.522,z,19.052,1.927,2.269)
      f.box(0xa5a7a1,-35.868,4.532,z,19.138,.077,2.331)
      f.box(ink,lane,4.472,z,2.284,.176,.314)
      f.box(lamp,lane,4.38,z,2.131,.026,.216)
      access(-35.868,z,18.93,2.272,6.51,4.55)
    }
    kit.paint?.()
  }
  function furnishing(dx){
    // Direction panels on the mesh and a recessed hydrant cabinet at each
    // end of the track. Chromed stanchions flank a clear opening in the middle.
    const a=0x1d6189
    function pointer(u,v,name,turn,dx=0){
      const p=f.sub(u,v,0,0,turn)
      p.box(steel,0,1.858,0,1.591,.714,.063)
      p.box(a,0,1.858,.033,1.548,.675,.035)
      p.sign('南山体育中心',0,1.998,.059,1.428,.224,'#f2f4e9',null)
      p.sign(name,dx,1.725,.061,1.296,.279,'#eff6ed',null)
    }
    for(let s of sides){
      const x=dx+(s>0?-35.892:-35.943)
      const q=f.sub(x-.041,-49.463+(s+1)*1.77,0,0,-PI/2)
      if(s<0){
        q.box(steel,0,1.041,0,1.177,2.055,.082)
        q.box(0xe9ebeb,0,1.021,.058,1.09,1.928,.037)
        q.box(0x1c5779,0,1.74,.09,1.044,.297,.043)
        q.sign('球 场 须 知',0,1.743,.119,.979,.214,'#e7f1ed',null)
        detail(true)
        for(let j=0;j<17;j++)q.box(j%5?0xa7b1b3:0x5d828b,j%4===2?-.146:0,1.491-.069*j,.091,j%4===2?.587:.892,.016,.023)
        detail(false)
      }
      const e=f.sub(-16.326,poolV-18.388,0,0,PI)
      for(let i=0;i<2;i++){
        const u=(1.769+2.466*i)*s
        e.cyl(0x878781,u,.173,2.154,.157,.199,.063,12)
        e.cyl(0xcfcfc4,u,.644,2.154,.036,.044,.934)
        e.cyl(0x4e5553,u,1.095,2.154,.051,.042,.178)
        e.obstacle(u,2.154,.168,1.167)
      }
      e.box(0xc03729,3.013*s,1.096,2.154,2.457,.069,.032)
      block(b,e,3.013*s,2.15,2.437,.041,0,1.157)
      // Cabinet doors, direction band and tile joints through the lobby.
      for(let j=0;j<9;j++)e.box(0xc7c5bc,(j+.5)*s*.46,.1489,-2.131,.006,.002,4.123)
      e.box(0x923527,s*4.141,.495,.158,.684,.626,.035)
      e.box(0xb54032,s*4.141,.493,.189,.612,.552,.038)
      e.sign('灭火器',s*4.141,.513,.212,.549,.224,'#eadbc7',null)
    }
    pointer(dx-35.906,-44.44,'游泳馆  ↗',-PI/2)
    const q=f.sub(dx-35.912,-54.716,0,0,-PI/2)
    q.box(steel,0,1.968,0,1.832,.603,.122)
    q.sign('游 泳 馆  →',0,1.973,.076,1.791,.559,'#f3f6ee','#246189')
    // Support soffit visible looking west into the track cut.
    for(let v of [gap-port+.518,gap+port-.518]){
      support(-45.247,v,6.249,.617,.736)
      f.beam(chalk,[-45.24,5.947,v],[-41.142,7.311,v],.742,.557)
    }
    f.box(white,-41.194,7.331,gap,.834,.657,port*2)
    f.box(white,-45.289,6.241,gap,.707,.619,port*2)
    // A thin amber curb, a catch basin and low rails beside the hedge.
    const p=f.sub(-34.294,-95.504,0,0,-PI/2)
    p.box(white,0,.312,0,7.877,.073,.073)
    for(let j=-2;j<=2;j++){
      const u=1.916*j
      p.cyl(white,u,.193,0,.043,.047,.398,9)
      p.cyl(0x768786,u,.102,0,.065,.076,.15,9)
      p.obstacle(u,0,.082,.437)
    }
    block(b,p,0,0,7.833,.089,0,.429)
  }
  function badminton(run){
    // Keep the pair of racquet courts and their nets. Use the free apron
    // east of the basketball court so nobody has to cross a net to run.
    const base=f.sub(12.206,-57.94,18.697,18.046)
    base.box(0x713935,0,.096,0,18.697,.105,18.046)
    base.ground(0,0,18.697,18.046,.157)
    const green=indoorFinish(kit,'地面羽毛球场',bounce,finish('road','羽毛球胶垫',2.08,`
      diffuseColor.rgb=mix(vec3(.037,.207,.152),diffuseColor.rgb,.174);
    `,0x478e69))
    for(let k of sides){
      const p=base.sub(k*4.512,0,7.462,15.453)
      p.box(green,0,.151,0,8.721,.018,16.957)
      court(p,.167,'badminton',true,chalk,green)
      for(let s of sides){
        p.obstacle(3.184*s,0,.11,1.722)
        p.box(ink,3.184*s,.217,0,.25,.126,.621)
      }
      p.box(fence,0,1.251,0,6.379,.892,.022)
      block(b,p,0,0,6.399,.064,.755,1.62)
    }
    kit.groundRacquets=sides.map(k=>base.p(k*4.512,0))
    b.groundPlan={court:kit.northCourt,racquets:kit.groundRacquets,run}
  }
  function underCourts(north,centre){
    passage()
    // Looking south from the zebra crossing, +X is the player's left.
    // All court markings and kit use the same offset, including both
    // collision bases. The marked court stays independent of the canopy.
    const dx=9.246,u=-24.396+dx
    furnishing(dx)
    kit.paint?.(m)
    const basket=north.sub(u+16.86,-.2,16.287,31.69)
    const cx=basket.p(0,0)
    kit.northCourt={centre:cx,dx,hoops:sides.map(s=>basket.p(0,14.72*s)),
      edge:[f.p(u-11.405,-85.817),f.p(u+11.405,-44.563)]}
    // Pin the open half of the gate between the two fixed column lines.
    b.groundLinks=[ [f.p(u+7.54,-65.905),f.p(u+15.76,-65.905)] ]
    f.box(rubber,u,.107,-65.23,22.89,.102,41.47)
    f.ground(u,-65.23,22.89,41.47,.162)
    court(basket,.162,'basketball',true,chalk,rubber)
    for(let s of sides){
      support(-13.44,-65.2+s*18.516,H-.949,.527)
      block(b,basket,0,s*14.72,1.253,1.195,0,2.267)
      if(s<0)mesh(u+s*11.405,-65.19,41.201,true)
      else{
        for(const c of [-1,1])mesh(u+11.405,-65.19+c*11.128,18.94,true)
      }
      mesh(u,-65.19+s*20.627,22.784)
    }
    courtRoof(-20.321,-65.056,26.297,41.591)

    const run=sprint()
    badminton(run)
    mesh(-35.991,0,37.274,true,4.941)
    for(let v of [-17.989,-9.031,0,9.031,17.989]){
      f.box(chalk,-31.662,H-1.436,v,11.811,.783,.369)
      f.box(dark,-31.662,H-1.858,v,4.782,.139,.314)
      f.box(lamp,-31.662,H-1.936,v,4.463,.029,.219)
    }
    for(const z of [-46.974,-29.316,25.203,37.406,47.41]){
      support(eastPiers,z,H-.964,.654)
      f.box(white,-29.11,H-1.131,z,5.013,.617,.552)
    }
    for(let z of [-33.37,36.452]){
      const len=z<0?13.843:23.051
      f.box(white,eastPiers,H-.556,z,.529,.974,len)
      f.box(white,-28.288,H-.119,z,2.664,.238,len)
    }
    for(const v of [-41.972,39.39]){
      service(-26.975,v,-PI/2,2)
      f.box(wall,-26.562,1.688,v,.791,3.291,1.63)
      access(-26.562,v,.79,1.63,3.29)
    }
    kit.paint?.()
    // Both the upper court and the roof above the pool use the same
    // southern datum. The covered road and running track are independent.
    const reach=(x,z,...a)=>access(x,z+poolV,...a)
    const pier=(x,z,...a)=>support(x,z+poolV,...a)
    pool(centre,f.sub(0,poolV),reach,pier)
  }
  function pool(t,f,access,support){
    // The lower pool stretches behind the east curtain wall. Window-space
    // clipping and lane proportions are shared with the suite in apertures.js.
    const left=-26.991,right=-3.943,span=right-left,x=(left+right)*.5
    poolCore(f,kit.floorPlans?.buildings?.find(row=>row.id===b.id))
    access(x,2.19,span,31.617,H-.712)
    const east=t.sub(12.913,0,36,0,PI/2)
    glazing(east,H,3.776,true)
    access(right,0,.436,35.998,H-.854)
    for(let k of [-1,1])f.box(wall,right,3.765,k*17.783,.753,7.478,.758)
    glazing(f.sub(x,18,span,0),H,3.761,true)
    glazing(f.sub(left,2.233,31.668,0,-PI/2),H,3.745,false)
    f.box(wall,-7.083,3.824,-15.838,6.25,7.593,4.427)
    access(-7.083,-15.851,6.257,4.491,7.617)
    f.box(wall,-24.766,3.816,-15.834,4.453,7.589,4.564)
    access(-24.766,-15.832,4.453,4.568,7.58)
    for(let i=-3;i<=3;i++){
      const v=i*5.713
      f.box(chalk,right+.288,3.791,v,.459,7.49,.473)
      support(-1.372,v,7.419,.474,.471)
      f.box(white,-2.034,7.228,v,3.608,.732,.456)
    }
    f.box(white,-1.382,7.471,0,.541,.327,34.698)
    f.box(panel,-1.432,7.814,0,4.782,.038,34.648)
    for(let j of [-1,1]){
      const a=f.sub(-3.323,8.716*j,0,0,PI/2)
      a.box(blue,0,1.842,0,1.619,.441,.06)
      a.sign('游 泳 馆',0,1.854,.038,1.179,.318,'#f6f6ee',null)
    }
    // Recessed entrance, attached changing lobby and the waiting bench.
    // The edge of the mat is level with the ground, including at the doors.
    const door=f.sub(-16.326,-18.388,0,0,PI)
    const w=9.013,Y=.146
    kit.paint?.(m)
    door.box(apron,0,.093,-2.409,12.738,.111,4.991)
    door.ground(0,-2.407,12.731,5.012,Y)
    door.box(0xb42921,0,.139,.912,5.466,.038,1.957)
    door.box(0xe1e6e2,0,3.814,-.09,12.866,1.785,.496)
    door.box(white,0,4.838,-2.438,12.843,.328,4.854)
    door.box(0x545e61,0,6.183,-.334,12.638,2.481,.207)
    door.sign('游  泳  馆',0,3.71,.181,3.094,.66,'#1b385a',null)
    for(let i=-4;i<=4;i++){
      const u=i*1.417
      door.box('darkglass',u,6.181,-.199,1.36,2.416,.051)
      door.box(shade,u,6.661,-.127,1.409,.054,.09)
      door.box(dark,u-.704,6.176,-.096,.059,2.533,.108)
    }
    for(let i of sides){
      door.box(wall,i*5.413,1.542,-.386,1.908,3.022,1.049)
      block(b,door,i*5.412,-.391,1.911,1.053,0,3)
      // Two level openings to the changing rooms. Keep both returns
      // and the lintel across the full thickness of the side wall.
      for(const [a,c] of [[-5.1785,-3.285],[-1.469,-.1855]]){
        door.box(wall,i*6.238,2.413,(a+c)*.5,.323,4.599,c-a)
        block(b,door,i*6.238,(a+c)*.5,.343,c-a,0,4.73)
      }
      door.box(wall,i*6.238,3.616,-2.377,.323,2.192,1.816)
      block(b,door,i*6.238,-2.377,.343,1.816,2.52,4.73)
      door.box(wall,i*4.595,2.955,-.214,.241,5.901,.55)
      for(let j of [0,1]){
        const u=i*(2.269+.552+j*1.112)
        door.box(panel,u,1.498,-.019,1.086,2.664,.038)
        door.box(dark,u+(.553*i),1.511,-.024,.078,2.866,.155)
        door.box(blue,u,1.163,.01,1.133,.213,.041)
        door.box(0xc75241,u,.429,.017,1.119,.069,.049)
      }
      door.box(dark,2.259*i,1.521,0,.117,2.822,.172)
      block(b,door,3.376*i,-.04,2.29,.201,0,2.874)
    }
    door.box(dark,0,2.903,0,w+.225,.192,.222)
    door.box(dark,0,.176,0,w+.197,.083,.14)
    entranceLeaves(kit,door,4.412,.197,2.626)
    for(let q of [-3.77,-.06,3.683]){
      door.box(steel,q,4.593,-2.196,2.355,.14,.44)
      door.box(lamp,q,4.505,-2.194,2.198,.042,.351)
      const [x,z]=door.p(q,-1.474)
      kit.lamps?.push(x,4.336,z)
    }
    for(let k of [-1,1]){
      const u=4.082*k
      door.box(dark,u,1.581,-4.611,2.629,2.877,.41)
      door.box(0x668787,u,1.522,-4.269,2.521,2.696,.351)
      door.box(steel,u,1.501,-4.083,.041,2.675,.054)
      door.box(0xc5d0c7,u,1.332,-4.06,2.498,.186,.037)
      for(let i of [-1,1])door.box(steelGray,u+.152*i,1.211,-4.012,.049,.574,.118)
      block(b,door,u,-4.176,2.617,.33,0,3)
    }
    door.box(0xe4e6de,0,2.511,-4.981,12.433,4.832,.411)
    door.box(0x2b6c86,0,1.667,-4.757,5.311,3.018,.113)
    door.box(0x66aab5,0,.481,-4.638,5.261,.619,.064)
    door.sign('N A N S H A N',0,2.326,-4.662,2.736,.329,'#dceff1',null)
    door.box(0xf0ebdc,0,.618,-3.011,4.217,1.048,.911)
    door.box(0x616c6d,0,1.162,-3.017,4.343,.091,.972)
    door.box(steel,0,.243,-3.016,4.134,.196,.927)
    door.sign('服 务 台',0,.741,-2.539,1.591,.28,'#27536b',null)
    block(b,door,0,-2.991,4.291,.997,0,1.287)
    for(let j of [-1,1]){
      const u=1.211*j
      door.box(ink,u,1.481,-3.042,.567,.327,.051)
      door.box(steel,u,1.281,-3.032,.061,.18,.062)
      door.box(ink,u,1.206,-3.052,.211,.032,.131)
      door.box(0x333536,u+.422,1.243,-3.027,.144,.086,.188)
    }
    // These original 8 x 4 locker banks are emitted by swimmingRooms,
    // after the opaque core is hollowed. The east wall keeps its window.
    for(const {x,z,u} of banks){
      kit.site?.('泳馆更衣柜',[x+u[0]*.208-u[1]*.248,z+u[1]*.208+u[0]*.248],1.509,.085)
    }
    kit.paint?.()
    switchback(f,access,support)
  }
  function switchback(f,access,support){
    const n=24,t=.38833,d=(H+.042-.115)/(2*n),z0=-20.916,z1=z0-n*t
    const w=2.072,h=.115+n*d
    f.box(white,-9.889,H-.274,-19.949,w,.598,2.109)
    f.ground(-9.889,-19.945,w,2.11,H+.064,true)
    access(-9.889,-19.949,w,2.09,H-.37,H-.572)
    for(let x of [-10.868,-8.911]){
      f.box(chalk,x,H+.519,-19.947,.141,1.124,2.057)
      f.box(steel,x,H+1.107,-19.947,.083,.069,2.067)
      access(x,-19.947,.148,2.058,H+1.152,H-.241)
    }
    for(const sign of [-1,1]){
      const x=-8.713-1.176*sign
      for(let j=0;j<n;j++){
        const a=sign<0?j:n-1-j,z=z0-t*(a+.5),y=.115+((sign<0?0:n)+j+1)*d
        f.box(chalk,x,y-.21,z,w,.421,t+.014)
        f.box(grey,x,y-.022,z,w+.014,.055,t-.009)
        f.box(shade,x,y+.009,z-t*sign*.404,w-.123,.005,.018)
        f.ground(x,z,w,t+.012,y+.018,true)
        access(x,z,w-.019,t+.013,y-.362,y-.51)
      }
      f.beam(white,[x,h-.291,z1],[x,h+sign*n*d-.291,z0],w,.359)
      for(const k of sides){
        const u=x+k*(w/2-.058)
        f.beam(white,[u,h+.278,z1],[u,h+sign*n*d+.278,z0],.142,1.426)
        f.beam(steel,[u,h+1.057,z1],[u,h+sign*n*d+1.057,z0],.083,.069)
        for(let i=0;i<n;i++){
          const y=h+sign*i*d
          access(u,z1+(i+.5)*t,.146,t+.025,y+1.242,y-.615)
        }
      }
    }
    f.box(white,-8.713,h-.297,z1-1.194,4.421,.587,2.395)
    f.ground(-8.713,z1-1.194,4.427,2.407,h+.029,true)
    access(-8.713,z1-1.194,4.407,2.397,h-.399,h-.605)
    f.box(white,-8.713,h+.53,z1-2.347,4.417,1.16,.163)
    access(-8.713,z1-2.347,4.407,.163,h+1.15,h-.33)
    for(let k of sides){
      const x=-8.713+k*2.144
      f.box(white,x,h+.53,z1-1.197,.154,1.146,2.381)
      access(x,z1-1.197,.153,2.372,h+1.159,h-.33)
      support(x,z1-2.163,h-.281,.416,.391)
    }
  }
  function courtyard(basket){
    // The east side is an open paved court, with pale expansion joints
    // descending from the ramps. Only fill the space beneath the roof.
    kit.paint?.(m)
    for(let i=-1;i<=1;i++){
      const x=i*10.515
      for(let j of [-2,0,2]){
        const z=j*(basket.d-1.32)/6
        const [u,v]=basket.p(x,z)
        kit.lamps?.push(u,6.927,v)
      }
    }
    for(const k of [-2,-1,0,1,2]){
      const p=basket.sub(0,k*13.854,0,0)
      for(let s of sides)for(let j=0;j<2;j++){
        const u=s*(2.94+j*7.783)
        if(s<0&&(k===-1||k===0))continue
        p.box(0xb49d72,u,.084,0,.044,.013,10.527)
        p.box(0xb49d72,u+s*2.717,.083,0,.041,.012,10.527)
        for(let side of sides)p.box(0xb49d72,u+s*1.356,.083,side*5.26,2.718,.012,.045)
      }
    }
    kit.paint?.()
  }
  return {grandstand,lightWells,endCanopy,underCourts,courtyard}
}

// Field equipment, south of Jingyue Road. Coordinates are metres relative
// to the centre of the oval. Photographs establish type and side, not the
// exact number of fixtures or a certified competition layout.
export function athletics({kit,f,finish,detail,arc,sportFinish,red,y,half,R,lane}){
  const kitWhite=0xe2e1cb,iron=0x5a6260,pale=0xa6afaf,amber=0xd8a146
  const surface=y-.014,mark=y+.024
  const localStop=(p,x1,z1,x2,z2,r,H)=>{
    const n=ceil(Math.hypot(x2-x1,z2-z1)/.414)
    for(let i=0;i<=n;i++)p.obstacle(mix(x1,x2,i/n),mix(z1,z2,i/n),r,H)
  }
  // The track rubber extends to the southern kerbs and the upper end of
  // both 100 m straights. Only the final southern arc projects beyond it.
  f.box(red,2.056,surface-.05,-6.865,105.314,.10,170.06)
  f.ground(2.056,-6.865,105.314,170.06,surface+.018)
  for(const side of sides){
    const rx=side*(R+8*lane)
    f.box(0x837f76,rx+side*.291,mark-.032,0,.47,.042,126.38)
    f.box(0x636762,rx+side*.249,mark-.006,0,.318,.034,126.384)
    f.box(0xc0b8a9,rx+side*.361,mark+.009,0,.044,.018,126.376)
    for(let i=-26;i<=26;i++)f.box(iron,rx+side*.249,mark+.017,i*2.376,.318,.019,.034)
    f.box(0xedeedd,side*(R-.114),mark+.021,0,.157,.092,2*half)
    for(let i=0;i<=8;i++){
      const x=side*(R+i*lane)
      f.box(kitWhite,x,mark,-half-10.009,.067,.012,20.036)
      f.box(kitWhite,x,mark,half+11.913,.067,.012,23.852)
      if(i===8)continue
      f.box(kitWhite,x+side*lane*.5,mark+.003,-half-15.64,lane,.023,.076)
      f.box(kitWhite,x+side*lane*.5,mark+.003,half+15.64,lane,.023,.076)
      for(let k=-3;k<=3;k++){
        const v=-7.72+14.63*k,d=i%2 ? .066 : -.059
        f.box(0xdca341,x+side*.105,mark+.006,v,.21,.021,.048)
        f.box(0x5184a5,x+side*.132,mark+.005,v+1.552,.259,.019,.056,d)
      }
      // Physical start stagger on the semi-circles and short takeover ticks.
      const rad=R+(i+.5)*lane
      const offset=i?2*PI*(lane*i-.1)/rad:0
      for(let [angle,col,len] of [[offset,kitWhite,lane],[offset/2,0xedc45f,.38],[1.563,0x62989a,.294]]){
        const a=side>0?angle:angle+PI
        const cx=rad*cos(a),cz=side*half+rad*sin(a)
        f.box(col,cx,mark+.009,cz,len,.013,.069,-a)
      }
    }
    for(let j=-4;j<=4;j++){
      const z=j*13.71
      detail(true)
      f.box(0x393f41,rx+side*.229,mark+.016,z,.387,.02,.971)
      for(let k=-5;k<=5;k++)f.box(0x8b8f8d,rx+side*.229,mark+.031,z+k*.081,.319,.025,.034)
      detail(false)
    }
  }
  // Narrow painted numerals in the direction of the home straight.
  const glyphs=[
    [[-.13,-.26],[.034,-.52],[.034,.52]],
    [[-.176,-.303],[-.114,-.459],[.006,-.52],[.135,-.466],[.19,-.332],[.175,-.192],[-.19,.511],[.192,.511]],
    [[-.184,-.405],[-.079,-.5],[.082,-.489],[.183,-.354],[.126,-.083],[.014,0],[.125,.069],[.188,.301],[.093,.49],[-.08,.499],[-.178,.396]],
    [[.103,.511],[.103,-.521],[-.216,.194],[.217,.194]],
    [[.173,-.493],[-.16,-.493],[-.168,-.036],[.081,-.057],[.183,.102],[.172,.347],[.081,.486],[-.096,.486],[-.183,.39]],
    [[.16,-.412],[.05,-.506],[-.11,-.433],[-.196,-.189],[-.176,.324],[-.08,.493],[.092,.493],[.19,.291],[.141,.064],[.038,-.034],[-.18,.061]],
    [[-.197,-.5],[.197,-.5],[-.104,.524]],
    [[-.15,-.101],[-.19,-.31],[-.073,-.514],[.081,-.51],[.18,-.308],[.117,-.093],[-.147,.106],[-.197,.312],[-.087,.511],[.087,.511],[.191,.314],[.134,.111],[-.15,-.101]]
  ]
  detail(true)
  glyphs.forEach((path,j)=>{
    for(const s of sides){
      const p=f.sub(s*(R+lane*(j+.5)),s*(half+1.65),0,0,s<0?PI:0)
      for(let k=1;k<path.length;k++){
        const [a,b]=path[k-1],[c,d]=path[k]
        p.beam(kitWhite,[a,mark+.012,b],[c,mark+.012,d],.078,.012)
      }
    }
  })
  detail(false)
  // The two wedge-shaped grass patches are set into the north sector.
  const lawn=sportFinish(0x748352,true)
  const sand=finish('concrete','跳远砂面',.884,`
     float fleck=texture2D(sxPowder,sxP.xz*2.482).r;
     diffuseColor.rgb=diffuse*(.742+.286*fleck)+diffuseColor.rgb*.172;
  `,0xb9a885)
  for(let s of sides){
    const patch=[[3.67,-53.97],[3.742,-64.37],[4.786,-66.62],[6.11,-67.36],[26.42,-54.97],[26.63,-54.16]]
    f.surface(lawn,patch.map(([u,v])=>[s*u,v]),y+.018)
    for(let i=1;i<patch.length;i++){
      const [a,b]=patch[i-1],[c,d]=patch[i]
      f.beam(0xb1b29f,[s*a,y+.023,b],[s*c,y+.023,d],.08,.014)
    }
    for(let t of [-1,1])f.box(kitWhite,s*13.949,mark,-86.299+t*.636,27.91,.014,.047)
    const x=s*33.441
    f.box(0xcfc3a9,x,mark-.022,-86.301,10.811,.074,5.552)
    f.box(sand,x,mark+.009,-86.301,10.441,.071,5.224)
    for(let t of [-1,1]){
      f.box(0x8f9282,x,mark+.014,-86.301+t*2.696,10.85,.049,.113)
      f.box(0xd6d5c5,x+t*5.291,mark+.012,-86.301,.189,.059,5.561)
    }
    f.box(kitWhite,s*26.26,mark+.006,-86.27,.236,.027,1.338)
    f.box(0x673c34,s*26.43,mark+.004,-86.27,.103,.027,1.338)
  }
  // The south end retains the blue landing pit, a smaller covered bed and
  // a caged throwing circle. The sector opens toward the field, never a lane.
  for(const [u,v,w,d,h,col] of [[-8.4,57.026,6.784,4.729,.763,0x254887],[7.803,57.386,5.123,3.27,.691,0x602c39]]){
    const t=f.sub(u,v)
    t.box(0x3c4243,0,y+.131,0,w-.191,.24,d-.192)
    t.box(col,0,y+h*.57,0,w,h*.81,d)
    t.box(0x242f49,0,y+h-.031,0,w+.052,.103,d+.054)
    for(let j=-2;j<=2;j++)t.box(col,j*w/5,y+h+.021,0,w/5-.021,.102,d-.031)
    for(let s of sides){
      localStop(t,-w/2+.114,s*(d/2-.111),w/2-.114,s*(d/2-.111),.157,h+.154)
      localStop(t,s*(w/2-.111),-d/2+.12,s*(w/2-.111),d/2-.12,.161,h+.154)
      t.box(0xcbcbbe,0,y+h-.117,s*(d/2+.012),w-.021,.039,.031)
      if(u<0){
        const j=t.sub(2.391*s,-d*.5-.502)
        j.box(0x506276,0,.217,0,.648,.171,.437)
        j.box(0x86949e,0,1.448,0,.086,2.634,.086)
        j.box(0x27598a,0,.789,0,.178,1.115,.181)
        j.obstacle(0,0,.135,2.85)
        detail(true)
        for(let k=0;k<11;k++)j.box(k%5?kitWhite:amber,0,1.571+.10*k,0,.097,.026,.097)
        detail(false)
      }
      for(let j=-2;j<=2;j++)t.box(0x1c2432,j*w*.187,y+h*.617,s*(d*.5+.023),.251,.081,.054)
    }
  }
  const cage=f.sub(20.414,59.713,0,0,.422)
  cage.cyl(0x737971,0,y+.007,0,1.49,1.49,.046,40)
  cage.cyl(0xa7a5a0,0,y+.025,0,1.223,1.223,.029,40)
  arc(cage,0,0,1.295,y+.046,kitWhite,.094,0,2*PI,42)
  const net=kit.sportFence
  const points=[[-2.548,-4.822],[-4.266,-1.024],[-3.961,2.141],[-2.028,3.771],[1.68,3.852],[3.861,2.141],[4.266,-1.024],[2.553,-4.822]]
  let p0
  for(let i=0;i<points.length;i++){
    const [u,v]=points[i],t=cage.sub(u,v),H=(i===0||i===7)?8.202:6.816
    t.cyl(0x3a6153,0,H*.5,0,.066,.115,H,9)
    t.box(0x345146,0,.311,0,.407,.447,.407)
    t.cyl(pale,0,H,0,.078,.092,.117,9)
    t.obstacle(0,0,.189,H+.151)
    if(p0){
      const [x,z,h]=p0,M=min(h,H),theta=Math.atan2(z-v,u-x),l=Math.hypot(u-x,z-v),panel=cage.sub((u+x)/2,(z+v)/2,0,0,theta)
      cage.beam(0x435653,[x,h-.13,z],[u,H-.13,v],.063)
      panel.box(net,0,M*.5+.026,0,l,M-.337,.021)
      panel.box(0x334740,0,.412,0,l,.097,.048)
      for(const sign of sides)panel.box(0x54635b,sign*(l*.5-.151),M*.5,0,.023,M-.28,.021)
      if(abs(h-H)>.5){
        const end=h>H?-1:1
        for(let j=0;j<6;j++)panel.box(net,end*((j+.5)/6-.5)*l,M-.154+.115*(j+.5),0,l/6+.004,.23*(j+.55),.022)
      }
      localStop(cage,x,z,u,v,.105,M)
    }
    p0=[u,v,H]
  }
  // Proper posts, base gussets and three banks of floodlights per head.
  // Illumination is evaluated on the playing surface in sportFinish.
  const lit=tube(kit)
  for(let sx of sides)for(let sz of sides){
    const u=44.735*sx,v=74.046*sz
    const mast=f.sub(u,v,0,0,Math.atan2(-u,-v))
    mast.cyl(0xc1c4bf,0,9.51,0,.139,.274,18.978,11)
    mast.box(0xb2b3ae,0,.552,0,.852,.979,.807)
    mast.box(iron,0,1.101,0,.663,.127,.662)
    mast.cyl(0x969d9b,0,1.833,0,.314,.327,1.465,11)
    mast.box(0x859191,0,18.483,0,3.481,2.173,.084)
    mast.box(0x747c7b,0,17.313,-.271,3.538,.127,.678)
    mast.obstacle(0,0,.465,19.91)
    for(let k of sides){
      mast.beam(iron,[0,16.181,0],[1.368*k,17.399,0],.096)
      mast.box(0x687475,k*1.618,18.514,0,.087,2.261,.246)
    }
    for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
      const x=i*.638,z=.227-j*.051,Y=17.783+j*.662
      mast.box(0x485355,x,Y,z,.563,.488,.496)
      mast.box(lit,x,Y-.094,z+.256,.512,.287,.049)
      mast.box(lit,x,Y-.251,z+.137,.513,.049,.234)
      detail(true)
      for(let k=-1;k<=1;k++)mast.box(iron,x+.128*k,Y-.081,z+.286,.014,.316,.015)
      detail(false)
    }
    kit.lamps?.push(mast.x,17.63,mast.z)
  }
  // Physical goal supports remain solid. The opening stays clear from infield.
  for(let s of sides){
    const q=f.sub(0,s*52.5,0,0,s>0?0:PI)
    for(let t of sides)localStop(q,3.66*t,0,3.66*t,1.8,.11,2.577)
    localStop(q,-3.66,1.8,3.66,1.8,.102,2.581)
  }
}
