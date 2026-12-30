// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f5ed2162392ce4c2
// View looking over the grass incline to the front. x points to the
// lab-side terrace, z points down the stair treads towards the forecourt.
import * as T from './three.module.js'
import {indoorFinish} from './rooms.js'
const {cos,sin,PI,min,max,round,abs,hypot}=Math
const Q=PI/2,sides=[-1,1],ink=0x212930,iron=0x4f595e,slate=0x46515c,
 tin=0x8a969c,alum=0xb0b8ba,white=0xd6dad9,concrete=0xc6c4bc,skirt=0x84888b
const H=4.982,floor=.165,face=34.24,turn=36.79,courtEnd=25.61
const steelBlue=0x446386
// Single mesh across all banks. Profile in section, with the back rolled
// away from the playing floor. Legs are shared by a continuous support rail.
let seatMesh
function seatBank(kit,p,x,y,z,m,tier){
 if(!kit.batch)return
 if(!seatMesh){
  const path=new T.Shape()
  path.moveTo(-.245,.366)
  for(const [u,h] of [[-.224,.422],[.156,.396],[.209,.443],[.254,.761],[.281,.784],[.324,.769],[.263,.386],[.196,.337],[-.222,.353]])path.lineTo(u,h)
  path.closePath()
  seatMesh=new T.ExtrudeGeometry(path,{depth:.469,bevelEnabled:false,curveSegments:2})
  seatMesh.translate(0,0,-.2345)
  seatMesh.userData.distScale=.872
 }
 const [u,v]=p.p(x,z)
 kit.restPlaces?.push?.({type:'河西看台',x:u,z:v,a:p.a+Math.PI/2,y,top:y+.409,width:.47,row:true,tier})
 kit.batch(seatMesh,m,u,y,v,1,1,1,p.a)
}
export function competitionVenue(kit,helpers,{glass,railGlass,light,panel,grill,title}){
 const {Frame,block,detail,finish,stone,court}=helpers
 const seated=kit.floorPlans?.buildings?.find(b=>b.id==='HX-GYM')?.levels[1]?.links?.some(e=>e.code==='HX-GYM-2-202')
 const wall=finish('concrete','体育馆铝板',4.61,`
  vec2 p=sxP.xz-vec2(-220.,-254.);
  vec2 q=vec2(dot(p,vec2(.73574,-.67726)),dot(p,vec2(.67726,.73574)));
  vec2 u=abs(sxN.y)>.78?q:vec2(mix(q.x,q.y,step(.72,abs(dot(sxN.xz,vec2(.73574,-.67726))))),sxP.y);
  vec2 uv=(u+vec2(.012,-.361))/vec2(1.227,.858);
  vec2 d=abs(fract(uv+.5)-.5);
  vec2 w=fwidth(uv);
  vec2 b=(1.-smoothstep(vec2(.003),vec2(.009)+w*.606,d))*(1.-smoothstep(vec2(.081),vec2(.39),w));
  float thin=1.-smoothstep(.026,.03+fwidth(uv.y)*.45,abs(fract(uv.y/7.+.5)-.5));
  float dye=fract(sin(dot(floor(uv),vec2(.973,8.158)))*1394.62);
  vec3 col=mix(vec3(.582,.603,.62),diffuseColor.rgb,.081);
  diffuseColor.rgb=col*(.966+.056*dye-.094*thin-.276*max(b.x,b.y));
 `,0xbdc3c6)
 const screen=finish('generic','体育馆冲孔铝百叶',0,`
  vec2 p=sxP.xz-vec2(-220.,-254.);
  vec2 q=vec2(dot(p,vec2(.73574,-.67726)),dot(p,vec2(.67726,.73574)));
  vec2 uv=vec2(q.y,sxP.y+abs(q.x)*.258);
  float cell=abs(fract(uv.x*.81+.5)-.5);
  vec2 sm=uv/vec2(.092,.086);
  float fw=max(fwidth(sm.x),fwidth(sm.y));
  float hole=1.-smoothstep(.209,.442+.27*fw,length(fract(sm)-.5));
  float fade=smoothstep(.122,.78,fw);
  float mesh=mix(hole,.371,fade);
  float edge=1.-smoothstep(.006,.018+.48*fwidth(uv.x),cell);
  float side=step(.25,abs(sxN.y));
  diffuseColor.rgb=mix(vec3(.254,.296,.329),vec3(.192,.214,.231),side)*(.98-.828*mesh-.246*edge);
 `,0x667381)
 const bronze=indoorFinish(kit,'马宝兴体育馆铜字',`
  vec3 v=normalize(cameraPosition-sxP);
  float spec=pow(max(0.,dot(v,normalize(sxN))),2.);
  outgoingLight=outgoingLight*.72+diffuseColor.rgb*(.106+.311*spec+.063*sxNight)+.029*spec;
 `)
 const lowE=glazingWall()
 function glazingWall(){
  if(!kit.shade)return 0x4e7493
  const m=new T.MeshStandardMaterial({color:0x537c9c,roughness:.114,metalness:.513,
    envMapIntensity:1.183,transparent:true,opacity:.682,depthWrite:false})
  m.name='比赛馆蓝灰幕墙'
  kit.shade(m,0,m.name)
  return indoorFinish(kit,m.name,`
   vec3 viewRay=normalize(cameraPosition-sxP);
   float edge=pow(1.-clamp(dot(viewRay,sxN),0.,1.),2.);
   vec2 p=sxP.xz-vec2(-220.,-254.);
   float x=dot(p,vec2(.73574,-.67726));
   vec2 panes=floor(vec2(x/1.565,(sxP.y-8.524)/1.409));
   float v=fract(sin(dot(panes,vec2(15.146,2.733)))*9656.8);
   float sky=.043+.191*smoothstep(-.021,.149,-viewRay.y+.016*v);
   outgoingLight=mix(outgoingLight*.447+sky*vec3(.249,.491,.699),outgoingLight*.131,sxNight)*(.921+.183*v);
   diffuseColor.a=clamp((.85-.39*sxNight+.136*edge)*(.943+.077*v),.412,.936);
  `,m)
 }
 const inside=indoorFinish(kit,'马宝兴体育馆',`
  vec2 uv=sxP.xz-vec2(-220.,-254.);
  vec2 q=vec2(dot(uv,vec2(.73574,-.67726)),dot(uv,vec2(.67726,.73574)));
  float crown=smoothstep(14.,23.,sxP.y);
  float roofLight=max(0.,1.-.00061*dot(q,q))*(1.-sxNight);
  float shadow=.071*smoothstep(9.,22.,abs(q.x));
  float light=.254+.044*max(0.,sxN.y)+.064*sxNight+.123*roofLight-.082*crown-shadow;
  vec3 warmth=mix(vec3(.922,.952,1.),vec3(1.,.908,.773),.31+.69*sxNight);
  outgoingLight=mix(.331,.102,sxNight)*outgoingLight+light*diffuseColor.rgb*warmth;
 `)
 function rail(b,f,x,z,w,base=H,lock=true){
  if(w<.02)return
  const n=Math.ceil(w/1.271)
  f.box(alum,x,base+1.073,z,w+.036,.058,.085)
  f.box(iron,x,base+.158,z,w,.053,.053)
  f.box(tin,x,base+.957,z,w,.029,.059)
  for(let i=0;i<=n;i++)f.box(alum,x+w*(i/n-.5),base+.534,z,.058,1.095,.058)
  detail(true)
  for(let i=0;i<n;i++)for(let j=1;j<8;j++)
   f.box(0x969ea1,x+w*((i+j/8)/n-.5),base+.561,z,.021,.791,.031)
  detail(false)
  if(lock)block(b,f,x,z,w+.041,.115,base-.147,base+1.112)
 }
 function doors(b,f,x,z,y,n,open){
  const w=n*1.212
  f.box(iron,x,y+2.542,z,w+.131,.223,.213)
  for(let i=0;i<n;i++){
   const u=x+(i+.5-n/2)*1.212
   const sign=i<n/2?-1:1
   const out=open&&(n===4||abs(u-x)<1.19)
   const hinge=n===4?(abs(u-x)>1.19?2.341:2.128):1.154
   const door=out?f.sub(x+sign*hinge,z-.611,0,0,sign*Q):f.sub(u,z)
   if(!out)block(b,f,u,z,1.214,.127,y-.076,y+2.532)
   else block(b,f,x+sign*hinge,z-.61,.142,1.152,y-.073,y+2.523)
   door.box(glass,0,y+1.219,0,1.169,2.312,.036)
   for(const e of sides){
    door.box(ink,e*.574,y+1.243,0,.065,2.498,.134)
    door.box(tin,0,y+1.245+e*1.169,0,1.211,.096,.118)
    door.cyl(alum,-.432*sign,y+1.271,e*.119,.018,.021,.982,9)
    for(const h of [.859,1.68])door.box(alum,-.432*sign,y+h,e*.062,.032,.037,.143)
   }
   door.box(0xa6c0c2,0,y+1.113,.036,1.082,.049,.026)
  }
  for(const e of sides)f.box(iron,x+e*w*.5,y+1.267,z,.122,2.534,.192)
 }
 function flight(b,f,lo,hi,foot,run,rails=false){
  const n=30,t=run/n,dy=(H-.056)/n,span=hi-lo,x=(lo+hi)/2
  for(let i=0;i<n;i++){
   const v=foot-(i+.5)*t,y=.056+dy*(i+1)
   const c=i%5===0?0x909392:0xa5a6a3
   f.box(c,x,y*.5-.123,v,span,y+.229,t+.001)
   f.box(stone,x,y-.024,v+.012,span+.002,.051,t+.024)
   detail(true)
   f.box(0x595d5e,x,y-.061,v+.498*t,span,.021,.024)
   detail(false)
  }
  // Use continuous height for gait, visual steps for nosing and shadow.
  f.ground(x,foot-run/2,span,run+.018,(x,z)=>.097+(H-.097)*max(0,min(1,(foot-f.local(x,z)[1])/run)))
  for(const a of [lo+.103,hi-.103]){
   const h=rails?.952:.197
   f.beam(0x989c9c,[a,.098,foot],[a,H+.027,foot-run],.205,.343)
   if(rails){
    for(let i=0;i<=n;i++){
     const y=.071+dy*i
     f.box(i%5?tin:alum,a,y+.446,foot-i*t,i%5?.026:.063,.984,i%5?.026:.063)
    }
    f.beam(alum,[a,1.098,foot],[a,H+1.037,foot-run],.083,.068)
    f.beam(iron,[a,.351,foot],[a,H+.247,foot-run],.052,.044)
   }
   // Short blocks run under the rakes so both ends, including the upper
   // platform, share continuous collision without a solid wall across them.
   for(let i=0;i<6;i++)
    block(b,f,a,foot-(i+.5)*run/6,.196,run/6+.017,-.13,(i+1)*H/6+h+.173)
  }
 }
 function forecourt(b,f){
  const foot=47.51,run=foot-turn,w=16.111,v=40.703,r=5.246
  const start=.081,end=.086+(H-.081)*(foot-v)/run
  f.box(stone,-.056,.007,54.623,33.434,.108,21.219)
  for(const k of sides){
   flight(b,f,k<0?-w:r,k<0?-r:w,foot,run,false)
   f.box(0x9b9b96,k*16.183,2.467,35.714,.251,4.966,2.225)
   for(let j=0;j<5;j++){
    f.box(0x999c9b,k*8.134,.068,48.258+j*3.373,16.089,.016,.041)
    f.box(0x9e9f9c,k*(.993+j*3.322),.066,56.107,.047,.012,17.05)
   }
   for(const a of [15.693]){
    f.beam(0x8e969a,[k*a,.11,foot],[k*a,H+.028,turn],.069,.054)
    for(let j=0;j<=6;j++)f.cyl(alum,k*a,.562+j*(H-.094)/6,foot-j*run/6,.031,.047,.933,10)
    f.beam(alum,[k*a,1.031,foot],[k*a,H+.981,turn],.061,.069)
    f.beam(alum,[k*a,.562,foot],[k*a,H+.485,turn],.035,.038)
    block(b,f,k*a,foot-run/2,.144,run+.031,-.09,H+1)
   }
  }
  const meadow=finish('grass','比赛馆缓坡草皮',2.498,`
   diffuseColor.rgb=mix(vec3(.263,.318,.124),diffuseColor.rgb,.682);
  `,0x9fb368)
  f.slope(0,foot,start,0,v,end,2*r-.186,meadow,false)
  f.box(concrete,0,(end-.031)*.5,v-.046,2*r,end+.011,.234)
  for(let j=0;j<11;j++){
   const y=H-j*(H-end)/11,d=(v-turn)/11,z=turn+(j+.5)*d
   f.box(0x9f9f98,0,(y-.08)*.5,z,2*r,y+.078,d+.001)
  }
  f.ground(0,(turn+v)/2,2*r,v-turn+.051,(x,z)=>H-(H-end)*max(0,min(1,(f.local(x,z)[1]-turn)/(v-turn))))
  for(const k of sides){
   f.beam(concrete,[k*(r-.136),.133,foot],[k*(r-.136),end+.119,v],.304,.212)
   f.face(skirt,[[k*r,0,foot],[k*r,0,v],[k*r,end,v],[k*r,start,foot]],[k,0,0])
  }
  const W=9.254,base=end+.047
  f.box(0x596578,0,base-.914,v-.171,W,2.183,1.221)
  f.box(0x586477,0,base+.541,v-.229,W,1.317,1.106)
  f.box(0x545f73,0,base+1.161,v-.177,W+.021,.089,1.221)
  detail(true)
  f.box(0x8d6047,0,base+1.218,v-.104,8.042,.034,.208)
  for(let i=-14;i<=14;i++)f.box(0x885237,i*.248,base+1.551,v-.184,.046,.671,.045)
  detail(false)
  // Bronze standing title. Both the glyphs and their supports are geometry.
  kit.paint?.(bronze)
  title(f,0,base+1.803,v-.161,7.994,1.295,.165,0xd77c5d)
  kit.paint?.()
  block(b,f,0,v-.273,2*r,1.432,-.062,H+1.574)
  f.box(stone,0,H-.233,(turn+33.469)/2,32.221,.466,turn-33.469)
  f.ground(0,(turn+33.469)/2,32.221,turn-33.469+.103,H)
  block(b,f,0,(turn+33.369)/2,32.26,turn-33.369,-.144,H-.303)
 }
 function foyer(b,f){
  const x=30.38,q=f.sub(0,face)
  // A shadowed ground-floor arcade continues beneath the outer terrace.
  q.box(wall,0,2.38,-2.312,2*x,5.034,4.629)
  block(b,q,0,-2.126,2*x,4.382,-.37,H-.24)
  for(const k of sides){
   for(let j=0;j<3;j++)panel(q,k*(18.559+j*4.495),2.236,.043,4.254,3.352,4,'darkglass')
   q.box(wall,k*27.494,13.835,-2.326,5.786,17.932,4.676)
   block(b,q,k*27.494,-2.282,5.794,4.746,H-.27,22.83)
   q.box(wall,k*23.283,13.543,-.162,2.757,17.942,.368)
   grill(q,k*23.31,14.639,.068,2.275,12.143,42)
   block(b,q,k*23.283,-.153,2.767,.423,H-.239,22.631)
   // Two long diagonals carry each of the shallow service canopies.
   q.box(iron,k*21.786,H+2.895,.809,4.734,.164,2.111)
   for(const i of sides)q.beam(tin,[k*21.786+i*1.805,10.373,.07],[k*21.786+i*1.805,H+2.946,1.793],.037)
   f.box(wall,k*27.38,H-.358,34.797,22.546,.716,4.018)
   f.ground(k*27.38,34.797,22.581,4.15,H,true)
   rail(b,f,k*27.374,36.704,22.574)
   rail(b,f.sub(k*38.636,34.709,0,0,k*Q),0,0,4.134)
   for(const u of [19.112,27.54,36.671]){
    f.box(wall,k*u,2.258,35.043,.676,4.684,.684)
    block(b,f,k*u,35.043,.676,.687,-.202,H-.131)
   }
  }
  // Triple-height foyer. The return is visible obliquely across the
  // glazed wall. A central open pair leads to the spectator terrace.
  const z=33.927,top=22.631,B=4.853,T=H+3.542,L=21.925
  q.box(lowE,0,(T+top)/2,-.158,2*L,top-T,.052)
  for(const k of sides){
   q.box(lowE,k*(L+B)*.5,(T+H)*.5,-.162,L-B,T-H,.051)
   block(b,q,k*(L+B)*.5,-.13,L-B,.195,H-.184,top)
  }
  for(let i=-14;i<=14;i++){
   const u=i*1.565,lo=abs(u)<B?T:H
   q.box(0x27353f,u,(top+lo)/2,-.084,.064,top-lo,.173)
   detail(true)
   q.box(0x344a56,u,(top+lo)/2,-.266,.091,top-lo,.229)
   detail(false)
  }
  for(let j=0;j<=10;j++){
   let y=T+(top-T)*j/10
   q.box(ink,0,y,-.094,L*2,.059,.143)
  }
  for(const k of sides){
   for(let j=1;j<=2;j++)
    q.box(iron,k*(L+B)*.5,H+(T-H)*j/3,-.123,L-B,.059,.184)
   q.box(0xdedfd9,k*(B-.321),H+1.77,.019,.644,3.551,.526)
   block(b,q,k*(B-.321),0,.647,.533,H-.161,T)
   q.box(iron,k*(B-.064),H+1.747,.286,.065,3.476,.043)
   q.box(tin,k*3.922,H+1.346,-.055,.618,2.682,.238)
   block(b,q,k*3.922,0,.651,.263,H-.106,H+2.792)
  }
  q.box(0xd8d9d3,0,T-.346,.036,2*B,.703,.541)
  q.box(0xafb7bb,0,T+.107,.642,13.521,.208,2.211)
  q.box(0x364149,0,T-.017,1.716,13.536,.063,.114)
  q.box(glass,0,H+2.745,-.074,7.994,.462,.059)
  doors(b,q,0,-.109,H,6,true)
  kit.paint?.(inside)
  const d=z-courtEnd+.553
  f.box(0xb7babc,0,H-.264,courtEnd+.5*d,49.327,.527,d)
  f.ground(0,courtEnd+.5*d,49.327,d+.141,H,true)
  f.box(0x444a52,0,H+.018,32.762,6.341,.037,2.356)
  for(let j=-5;j<=5;j++)f.box(0x818888,j*3.887,H+.004,29.807,.019,.011,8.147)
  for(let j=0;j<4;j++)f.box(0x878c8b,0,H+.004,26.838+j*1.981,49.2,.012,.024)
  f.box(0xd0d2cf,0,11.218,29.65,49.774,.269,8.237)
  f.box(tin,0,11.067,25.576,49.785,.681,.217)
  for(const k of sides){
   f.box(0xbebfbe,k*24.717,13.263,29.853,.319,17.581,8.72)
   block(b,f,k*24.717,29.853,.357,8.72,H-.173,22.561)
   if(seated){
    const width=1.636,door=15.13,head=H+2.367
    for(const [l,r]of [[8.7045,door-width/2],[door+width/2,24.6555]]){
     f.box(0xc3cad0,k*(l+r)*.5,13.722,25.581,r-l,18.454,.351)
     block(b,f,k*(l+r)*.5,25.581,r-l,.437,H-.241,22.82)
    }
    f.box(0xc3cad0,k*door,(head+22.949)*.5,25.581,width,22.949-head,.351)
    block(b,f,k*door,25.581,width,.437,head,22.82)
    f.box(0x355267,k*door,head+.207,25.944,1.286,.32,.051)
    f.sign(k>0?'东区看台':'西区看台',k*door,head+.207,25.977,1.004,.18,'#f1f3e8',null)
   }else{
    f.box(0xc3cad0,k*16.68,13.722,25.581,15.951,18.454,.351)
    block(b,f,k*16.68,25.581,15.961,.437,H-.241,22.82)
   }
   for(let j=0;j<5;j++){
    const u=k*(10.491+j*3.092)
    const adjust=seated&&(j===1||j===2)
    const x=u+(adjust?k*(j===1?-.447:.447):0),w=adjust?2.144:3.043
    f.box(j===3?0x587082:0xabaeb0,x,H+2.983,25.791,w,5.935,.219)
    f.box(white,u,8.851,25.926,1.219,.288,.067)
    for(const z of [27.319,32.149])f.box(light,u,11.017,z,1.459,.134,.417)
    for(const z of [27.04,31.486]){
     const center=adjust&&z<28?x:u,length=adjust&&z<28?2.067:2.347
     f.box(0xd4d6d1,center,H+.453,z,length,.142,.569)
     for(const s of sides)f.box(iron,center+s*.889,H+.231,z,.093,.456,.458)
     block(b,f,center,z,length-.026,.548,H-.138,H+.484)
    }
   }
   for(const u of [8.479,17.029]){
    f.cyl(0xd2d6d2,k*u,(H+21.842)*.5,32.63,.292,.316,21.842-H,16)
    f.cyl(iron,k*u,H+.162,32.63,.327,.354,.324,16)
    block(b,f,k*u,32.63,.645,.645,H-.139,22.393)
   }
   for(const u of [1.183,4.661,7.566])for(const z of [26.628,29.751,32.193])
    f.box(light,k*u,11.042,z,1.627,.151,.413)
  }
  f.box(0xbfc4c9,0,16.727,25.576,17.73,11.914,.423)
  rail(b,f,0,25.739,17.428)
  kit.paint?.()
 }
 function visor(p){
  // Six rounded shrouds in the 2026-10 views. Two sloped faces below
  // each bank of perforated shades return above the second-floor walk.
  const path=[[.075,8.33],[3.034,10.552],[3.388,10.974],[3.569,11.524],[3.523,12.178],[2.466,18.267],
    [2.269,18.797],[1.929,19.159],[1.405,19.325],[.053,19.381]]
  const w=8.734
  for(let j=-3;j<3;j++){
   const x=(j+.5)*w
   for(let i=1;i<path.length;i++){
    const [l,h]=path[i-1],[r,y]=path[i]
    p.face(i<9?screen:wall,[[x-w/2,h,l],[x+w/2,h,l],[x+w/2,y,r],[x-w/2,y,r]],[0,l-r,y-h])
    if(i<8)p.box(iron,x,y,r-.064,w,.074,.158)
    for(const k of sides){
     const u=x+k*(w/2-.091)
     p.beam(white,[u,h,l+.069],[u,y,r+.069],.181,.141)
     p.beam(iron,[u,h,l-.09],[u,y,r-.09],.362,.122)
    }
   }
   for(const k of sides){
    const u=x+k*w/2
    if(abs(u)<25)continue
    const fan=[u,13.942,1.059]
    for(let i=0;i<path.length;i++)
     p.face(wall,[fan,[u,path[i][1],path[i][0]],[u,path[(i+1)%path.length][1],path[(i+1)%path.length][0]]],[k,0,0])
   }
   for(let i=0;i<=3;i++){
    const z=2.438+i*.251,y=18.236-i*1.524
    p.box(iron,x,y,z+.031,w-.094,.099,.158)
   }
   for(let i=-3;i<=3;i++){
    p.beam(tin,[x+i*w/8,12.079,3.554],[x+i*w/8,18.332,2.514],.057,.045)
   }
   for(let i=0;i<3;i++)
    grill(p,x+(i-1)*2.908,20.678,.067,2.559,1.375,6)
  }
 }
 function flank(b,f,k){
  const p=f.sub(k*30.38,0,65.4,0,k*Q),W=2.761
  // The downstand, soffit and supporting columns leave an open space
  // below the upper terrace. No proxy wall spans this arcade.
  p.box(wall,0,13.478,-.219,66.71,17.644,.437)
  block(b,p,0,-.172,66.73,.52,H-.21,22.213)
  p.box(wall,0,H-.293,4.092,65.93,.591,8.543)
  p.box(0x909698,0,H-.577,8.162,65.756,.483,.436)
  p.box(stone,0,H-.022,4.218,65.77,.054,8.231)
  p.ground(0,4.136,65.771,8.564,H,true)
  p.box('pave',-.066,.012,6.212,66.711,.078,12.652)
  if(k>0){
   // Paved apron continues across the side of the stair to the open
   // junction. Leave tree pits on the raised strip beside the landing.
   p.box(stone,-26.389,-.013,14.337,22.931,.116,15.942)
   p.box('pave',-35.04,.014,5.328,6.114,.088,12.529)
   for(const v of [-24.428,-17.336]){
    p.box(iron,v,.062,12.52,2.338,.065,2.305)
    p.box('earth',v,.086,12.52,2.154,.055,2.118)
    for(const s of sides)p.box(skirt,v,.151,12.52+s*1.124,2.32,.133,.124)
   }
  }
  for(const s of sides){
   const u=s*W
   p.box(wall,(16.94+W/2)*s,2.272,-.251,33.88-W,4.832,.491)
   block(b,p,(16.94+W/2)*s,-.254,33.91-W,.496,-.231,5.329)
   p.box(wall,s*29.816,13.218,-.456,6.853,17.348,1.921)
   p.box(0xe1e1d8,s*W,1.751,-.011,.413,3.627,.596)
   p.box(iron,s*2.541,1.324,.06,.276,2.651,.237)
   block(b,p,u,-.092,.652,.63,-.222,3.832)
  }
  // Open centre pair into the lower passage, clear of both outdoor flights.
  doors(b,p,0,0,floor,4,true)
  p.box(wall,0,3.591,-.054,W*2,.393+1.483,.469)
  p.box(iron,0,2.987,.975,6.154,.154,2.523)
  p.box(light,0,2.861,1.117,2.419,.091,.427)
  for(let i=-5;i<=5;i++){
   const u=i*5.857
   if(i){
    panel(p,u,2.012,.048,4.743,2.851,4,i%3?'darkglass':'blueglass')
    p.box(0x737d80,u,.396,.088,5.683,.179,.369)
   }
   // Column centres alternate with the clear entrance axis.
   if(i===0)continue
   p.box(wall,u,2.21,6.646,.619,4.766,.731)
   p.box(iron,u,.283,6.646,.654,.592,.751)
   block(b,p,u,6.646,.652,.752,-.163,H-.292)
   p.box(light,u,4.398,3.263,1.159,.091,.262)
  }
  for(let i=-5;i<=5;i++){
   const u=i*5.684
   panel(p,u,H+1.704,.049,5.179,2.793,4,'darkglass')
   p.box(iron,u,8.302,.151,5.912,.157,.402)
   p.box(light,u,8.116,1.231,1.392,.115,.212)
  }
  visor(p)
  // The stair widths and clear centre band come from the two distinct
  // strips on the lab-facing edge of the site plan.
  if(k>0){
   for(const e of sides){
    flight(b,p,e<0?-12.383:5.264,e<0?-5.264:12.383,19.831,11.568,true)
    rail(b,p,22.621*e,8.193,20.486)
   }
   rail(b,p,0,8.193,10.563)
   p.box('grass',0,-.014,14.537,10.124,.194,10.416)
   for(const e of sides)p.box(concrete,e*5.223,.116,14.427,.161,.244,11.407)
  }else rail(b,p,0,8.193,65.828)
  for(const e of sides){
   if(e===-k)continue
   const g=p.sub(e*32.816,4.214,0,0,e*Q)
   rail(b,g,0,0,8.063)
  }
 }
 function shell(b,f){
  // The far end seen over the new outdoor pitch is a bank of horizontal
  // louvers with five pairs of folded, pale vertical straps. The roof
  // between the end rolls is shallow, with skylights down its centre.
  const A=36.819,R=6.947,B=40.492,y=18.762,Y=y+R
  f.box(0x828f95,0,Y-.326,0,2*B,.59,2*A)
  for(const k of sides){
   f.box(0x6e7a81,k*B,Y-.456,0,.234,1.053,2*A)
   f.box(white,k*B,Y+.036,0,.273,.145,2*A)
   for(let i=1;i<=27;i++)
    f.box(0xa2acae,k*(10.564+i*1.072),Y-.003,0,.083,.098,2*A)
   for(let i=-4;i<=4;i++)f.box(0x65757a,k*25.258,Y-.001,i*8.14,30.093,.084,.105)
   f.box(tin,k*10.674,Y+.097,0,.238,.249,2*A)
   const p=f.sub(0,k*A,2*B,0,k>0?0:PI)
   // Perimeter shadow band rolls out around the front and rear edges.
   const point=(t,r=R,x=0)=>[x,y+r*cos(t),r*sin(t)]
   for(let i=0;i<12;i++){
    const t=i*Q/12,T=(i+1)*Q/12
    for(const e of sides){
     const x=e*(B-1.988)
     p.beam(wall,point(t,R,x),point(T,R,x),4.122,.286)
     p.beam(tin,point(t,R-.601,x),point(T,R-.601,x),4.061,.158)
     p.beam(0x6b787e,point(t,R-.304,e*B),point(T,R-.304,e*B),.162,.815)
    }
    if(k>0&&i<6)p.beam(0x82939a,point(t),point(T),2*B-.102,.41)
    if(k<0){
     for(let j=-2;j<=2;j++)for(const e of sides){
      const x=15.861*j+e*2.872
      p.beam(wall,point(t,R+.037,x),point(T,R+.037,x),3.197,.261)
     }
     p.box(tin,0,point(t,R-.352)[1],point(t,R-.352)[2],76.14,.118,.212)
    }
   }
   if(k>0){
    // Fascia sits above the glass and leaves the sign unobstructed.
    p.box(alum,0,y+.731*R,.71,76.02,.227,2.67)
    p.box(iron,0,y+.697*R,4.845,74.01,.523,.373)
    p.box(0x9aabb2,0,y+.735*R,4.873,74.14,.088,.419)
   }else{
    for(let j=-2;j<=2;j++)for(const e of sides){
     const x=15.861*j+e*2.872
     p.box(wall,x,11.772,R,3.192,14.147,.328)
     for(const a of sides)p.box(iron,x+a*1.542,11.836,R-.191,.087,14.074,.154)
    }
    for(let j=0;j<19;j++)p.box(0x9aa7ad,0,6.032+j*.691,R-.512,76.097,.142,.381)
    for(let j=-2;j<=2;j++){
     const x=15.86*j
     p.box(0x69777d,x,13.109,R-.761,.139,19.709,.126)
     for(const e of sides)p.beam(steelBlue,[x-7.7,13.974+e*5.098,R-.795],[x+7.7,13.974-e*5.098,R-.795],.183)
    }
   }
   for(const e of sides){
    p.box(iron,e*(B-.934),11.704,R-1.127,1.242,17.14,1.263)
    block(b,p,e*(B-.934),R-1.127,1.292,1.327,-.186,21.016)
    p.box(wall,e*(B-.776),10.412,R,1.588,16.957,.322)
    p.box(tin,e*(B-.028),10.362,R-1.742,.165,16.811,3.288)
    p.box(iron,e*(B-.285),1.087,R-.412,.686,2.181,.868)
    block(b,p,e*(B-.433),R-.463,1.033,1.058,-.278,18.733)
    for(let i=0;i<7;i++){
     const h=5.617+i*2.224
     p.box(tin,e*(B-.246),h,R-3.224,.188,.161,6.413)
     p.beam(0x737f86,[e*(B-.312),h,.162],[e*(B-.312),h+2.19,R-.471],.125)
     p.beam(0x737f86,[e*(B-.312),h,R-.471],[e*(B-.312),h+2.19,.162],.125)
    }
   }
  }
  // Skylight housings, channels and centre strips seen in the rear aerial.
  for(let i=-2;i<=2;i++){
   const z=13.202*i
   f.box(0x586570,0,Y+.116,z,19.678,.28,11.87)
   f.box(0xadb8be,0,Y+.184,z,18.968,.251,11.04)
   f.box('blueglass',0,Y+.313,z,9.296,.133,8.901)
   for(let j=-3;j<=3;j++)f.box(0xc0cbd0,j*1.543,Y+.413,z,.12,.111,9.238)
   for(let j=-2;j<=2;j++)f.box(tin,0,Y+.413,z+j*2.239,10.107,.116,.111)
  }
  for(const k of sides){
   // Long cantilevered horizontal canopy, set off the projecting pods.
   f.box(wall,k*35.341,25.032,0,10.312,.848,73.626)
   for(let i=-4;i<=4;i++)
    f.box(0x8a959d,k*35.281,24.588,i*7.718,10.332,.143,.173)
   f.box(wall,k*29.678,23.002,0,1.428,4.503,70.017)
   f.box(0x7f8e94,k*29.737,21.762,0,1.734,.204,69.753)
  }
  // Rear movement joint between the main venue and training hall.
  f.box(wall,0,12.423,-35.265,60.811,25.276,3.831)
  block(b,f,0,-35.265,60.816,3.824,-.284,25.066)
  f.box(wall,0,4.75,-41.766,41.691,9.906,9.835)
  block(b,f,0,-41.766,41.691,9.847,-.135,9.688)
  f.box(wall,0,22.973,33.599,59.299,4.197,1.017)
  for(const k of sides){
   const p=f.sub(k*20.839,-41.513,9.1,0,k*Q)
   panel(p,0,2.311,.072,8.352,3.262,7)
   panel(p,0,6.784,.073,8.367,3.611,7)
  }
 }
 // The existing first-row rail returns on the open side of a continuous
 // viewing gallery. Leave the court and both original ground-floor exits
 // unobstructed. Every real seat bank has an aisle at each of its ends.
 function sideGallery(p){
  const inner=13.538,outer=14.873,high=13.424,x0=15.568,x1=28.212
  p.box(0xbebfbe,(inner+outer)*.5,H-.109,0,outer-inner,.218,51.372)
  p.ground((inner+outer)*.5,0,outer-inner+.037,51.38,H,true)
  const n=50,run=(x1-x0)/n,rise=(high-H)/n
  for(let i=-3;i<=3;i++){
   const z=i*8.136,w=1.465
   p.box(0xbebfbf,(x0+outer)*.5,H-.196,z,x0-outer+.004,.392,w)
   p.ground((x0+outer)*.5,z,x0-outer+.042,w,H,true)
   for(let j=0;j<n;j++){
    const x=x0+(j+.5)*run,y=H+(j+1)*rise
    p.box(j%3===0?0xc4c5c0:0xadb1b1,x,y-.287,z,run+.002,.574,w)
    if(j%3===0)p.box(0x6b7476,x-run*.5+.024,y+.0025,z,.037,.005,w-.064)
   }
   const slope=(x,z)=>H+(high-H)*max(0,min(1,(p.local(x,z)[0]-x0)/(x1-x0)))
   p.ground((x0+x1)*.5,z,x1-x0+.02,w,slope,true)
   p.box(0xbebfbf,28.686,high-.202,z,.952,.404,w)
   p.ground(28.686,z,.963,w,high,true)
   if(abs(i)!==3)continue
   const end=i<0?-25.092:25.092
   // The two terminal aisles pass the foyer or the transverse north
   // landing. A low wall and rail begin after the aperture.
   for(const lift of [.27,1.021])p.beam(iron,[16.113,H+.365+lift,end],[28.218,high+lift,end],.06,.063)
   for(let j=0;j<=11;j++){
    const x=16.113+j*(28.218-16.113)/11,y=slope(...p.p(x,end))
    p.box(tin,x,y+.522,end,.047,1.052,.047)
   }
   p.box(0xbcbebf,14.809,H-.136,Math.sign(i)*25.356,2.498,.272,.712)
   p.ground(14.809,Math.sign(i)*25.356,2.498,.74,H,true)
  }
 }
 function northGallery(b,f){
  // All 144 blue end seats stay at their original heights. The accessible
  // aisle runs in front of them, with two short flights to the last row.
  f.box(0xc8c9c6,0,H-.112,-24.884,27.076,.224,1.311)
  f.ground(0,-24.884,27.094,1.33,H,true)
  rail(b,f,0,-24.254,27.117,H)
  for(const k of sides){
   const x=11.923*k,y=6.017,n=8,t=2.841/n
   for(let j=0;j<n;j++){
    const v=-25.441-t*(j+.5),h=H+(j+1)*(y-H)/n
    f.box(j%2?0xb2b6b4:0xc3c8c7,x,h-.142,v,1.352,.284,t+.006)
   }
   f.ground(x,-26.8615,1.352,2.866,(X,Z)=>H+(y-H)*max(0,min(1,(-f.local(X,Z)[1]-25.441)/2.841)),true)
   f.box(0xc8c9c6,x,y-.19,-28.581,1.352,.38,.606)
   f.ground(x,-28.581,1.352,.622,y,true)
   f.beam(iron,[x+k*.63,H+1.044,-25.46],[x+k*.63,y+1.044,-28.555],.059,.063)
   for(let j=0;j<4;j++)f.box(alum,x+k*.63,H+.52+(y-H)*j/3,-25.545-j*.997,.043,1.041,.043)
   rail(b,f,x,-28.838,1.382,y)
  }
 }
 function tribune(b,f,k){
  const p=f.sub(0,0,0,0,k>0?0:PI)
  const y=4.688,w=2.771
  // Leave a clear ground floor route in from both lateral foyers.
  for(const e of sides){
   const u=e*(w+24.972)*.5
   p.box(0xb2afa9,21.598,2.456,u,14.865,4.677,24.972-w)
   if(seated)p.ground(21.598,u,14.865,24.972-w,4.7945,true)
   p.box(0xd5d0c2,14.157,2.165,u,.278,4.414,24.959-w)
   block(b,p,22.174,u,16.314,24.972-w,-.126,seated?4.739:16.969)
   p.box(0x42607a,13.996,1.095,u,.16,1.876,24.916-w)
   for(let j=0;j<3;j++){
    const z=e*(5.18+j*7.763)
    p.box(iron,13.912,2.229,z,.094,4.097,.153)
    p.box(0x718597,14.222,2.271,z,.119,3.953,1.11)
   }
   p.box(0xacc0c2,22.248,2.113,e*2.794,15.58,4.272,.139)
   p.box(steelBlue,22.241,1.157,e*2.651,15.696,1.913,.143)
   p.box(iron,22.222,2.082,e*2.553,15.621,.084,.182)
   for(let j=0;j<5;j++)p.box(light,15.342+j*3.035,4.186,e*.958,1.282,.109,.44)
  }
  p.box(0xbac3c7,22.21,4.577,0,16.296,.574,w*2)
  if(seated)p.ground(22.21,0,16.296,w*2,4.864,true)
  block(b,p,22.201,0,16.316,w*2,4.207,seated?4.847:21.394)
  p.box(0xedece9,14.034,4.317,0,.157,.812,50.119)
  p.box(0x697782,13.983,4.472,0,.085,.129,49.934)
  if(seated)sideGallery(p)
  const railX=seated?13.562:14.198,h=seated?.371:0
  p.box(railGlass,railX,5.116+h,0,.058,1.194,seated?48.51:50.212)
  p.box(iron,railX-.028,5.698+h,0,.082,.072,seated?48.51:50.316)
  for(let i=-18;i<=18;i++)p.box(tin,railX-.027,5.169+h,i*(seated?1.347:1.392),.055,1.173,.042)
  for(let j=0;j<17;j++){
   const x=15.198+j*.782,Y=y+.492*j+(j>5?.864:0),step=j>5?.841:0
   if(!seated){
    p.box(0xbebfbf,x+step,Y-.284,0,.792,.571,50.054)
    if(j===6)p.box(0xd3d4cf,x-.19,Y-.65,0,1.518,1.323,50.058)
   }
   detail(true)
   for(let sector=0;sector<6;sector++){
    const z=(sector-2.5)*8.136
    if(seated){
     detail(false)
     p.box(0xbebfbf,x+step,Y-.284,z,.792,.571,6.675)
     // The gallery riser belongs behind the last lower bank. The old
     // front edge (x-.949) passed through the entire row of seat backs
     // at x-.782. Start just inside the previous tread, retaining the
     // upper landing height, its back edge and both adjoining aisles.
     if(j===6)p.box(0xd3d4cf,x+.0825,Y-.6775,z,.973,1.378,6.675)
     detail(true)
    }
    p.box(iron,x+step,Y+.311,z,.381,.094,6.33)
    for(let e of sides)p.box(0x758086,x+step+.143,Y+.169,z+e*2.312,.146,.323,.099)
    for(let i=0;i<12;i++){
     const zz=z+(i-5.5)*.546
     const m=(i*7+sector*11+j*13)%27===0?0xaababe:j>5?0xb0b3b0:0xc1ccd3
     seatBank(kit,p,x+step,Y,zz,m,j?'side':null)
    }
    if(!seated){
     p.box(0xbfc0c1,x+step-.235,Y+.109,z-4.103,.366,.227,1.344)
     p.box(0xadaeae,x+step+.158,Y+.353,z-4.103,.389,.272,1.344)
    }
   }
   detail(false)
  }
  p.box(0xabb4be,29.548,13.87,0,.917,19.468,51.548)
  p.box(0x323a44,28.982,15.667,0,.214,1.328,50.824)
  p.box(0xe0e1dd,28.967,14.66,0,.386,.682,51.842)
  p.box(0x6e747a,28.851,19.911,0,.277,1.862,53.796)
  for(let i=-14;i<=14;i++){
   p.box(0x899a9e,28.83,15.673,i*1.743,.144,1.339,.074)
   const nozzle=p.sub(28.617,i*1.731,0,0,-Q)
   nozzle.box(0x41484e,0,19.672,0,1.692,1.001,.421)
   nozzle.box(0xdddcd4,0,19.672,.302,.522,.523,.226)
   nozzle.box(ink,0,19.672,.424,.366,.337,.054)
   // Keep the light boxes above the headroom of the last landing.
   if(i%2===0)nozzle.box(light,0,seated?15.941:14.081,.223,1.52,.233,.428)
  }
 }
 function bowl(b,f){
  const room=finish('generic','比赛馆枫木地板',0,`
   vec2 p=sxP.xz-vec2(-220.,-254.);
   vec2 q=vec2(dot(p,vec2(.73574,-.67726)),dot(p,vec2(.67726,.73574)));
   // One level maple surface. Marks are paint, not overlapping slabs.
   vec2 v=q/vec2(.105,1.744);
   float strip=floor(v.x);
   v.y+=fract(sin(strip*123.329)*597.62);
   vec2 w=fwidth(v);
   float sidegrain=1.-smoothstep(.076,.97,w.x);
   float r=fract(sin(dot(floor(v),vec2(.759,9.351)))*8624.6);
   float variation=(r-.5)*sidegrain;
   vec2 a=abs(fract(v+.5)-.5);
   vec2 seam=(1.-smoothstep(vec2(.002,.0002),vec2(.006,.00069)+w*.69,a))*(1.-smoothstep(vec2(.02,.004),vec2(.31,.081),w));
   float band=sin(q.x*21.063+q.y*.439);
   float growth=1.06*sin(32.47*q.x+q.y*1.541)+.933*sin(12.341*q.x-.53*q.y)+r*2.83;
   float grain=(.057*sin(297.*q.x+growth*3.733)+.033*sin(632.*q.x-growth))*(1.-smoothstep(.0011,.014,fwidth(q.x)));
   vec3 varnish=vec3(.819,.548,.299)*(.947+.176*variation+grain-.152*max(seam.x,seam.y)+.012*band);
   varnish.gb+=variation*vec2(.032,.046);

   // School photographs show a muted red key, white arcs, and thinner
   // navy transverse markings. Dimensions outside the photos are estimates.
   vec2 t=abs(q);
   float keyBox=max(t.x-2.45,abs(t.y-11.1)-2.9);
   float keyEdge=max(.002,fwidth(keyBox)*.618);
   float keyFill=1.-smoothstep(-keyEdge,keyEdge,keyBox);
   varnish=mix(varnish,vec3(.343,.126,.145)*(.963+.047*variation),keyFill*.928);
   float baseline=max(t.x-7.5,t.y-14.);
   float endArc=length(vec2(t.x,t.y-8.2))-1.802;
   float arc=length(vec2(t.x,min(0.,t.y-12.425)))-6.75;
   // Filter the signed distance before taking abs: alternating pixels
   // either side of a very thin line have nearly the same unsigned value.
   vec4 d0=vec4(baseline,keyBox,endArc,length(t)-1.8);
   vec4 h0=max(vec4(.005),.986*fwidth(d0));
   vec4 l0=max(vec4(0.),min(vec4(.027),d0+h0*.5)-max(vec4(-.027),d0-h0*.5))/h0;
   float whiteInk=max(max(l0.x,l0.y),max(l0.z,l0.w));
   vec2 subcourt=vec2(t.x,abs(t.y-6.362));
   float boundary=max(subcourt.x-9.,subcourt.y-4.5);
   vec4 d1=vec4(t.y>11.01?t.x-6.6:arc,q.y,boundary,t.x-3.);
   vec4 h1=max(vec4(.005),.984*fwidth(d1));
   vec4 brush=vec4(.028,.027,.022,.022);
   vec4 l1=max(vec4(0.),min(brush,d1+h1*.5)-max(-brush,d1-h1*.5))/h1;
   float paint=max(whiteInk,max(l1.x*step(t.y,14.),l1.y*step(t.x,7.5)));
   float hx=max(.005,fwidth(q.x)*.984);
   float thin=max(0.,min(.022,q.x+hx*.5)-max(-.022,q.x-hx*.5))/hx;
   float ext=mod(subcourt.y-4.5,.343);
   float dash=(1.-smoothstep(.058,.098,abs(ext-.159)))*step(subcourt.y,6.122)*step(4.524,subcourt.y);
   float blue=max(l1.z,max(l1.w*dash,max(thin,l1.w)*step(subcourt.y,4.5)));
   varnish=mix(varnish,vec3(.034,.063,.169),.947*blue);
   diffuseColor.rgb=mix(varnish,vec3(.987,.96,.891),.977*paint);
  `,0xdca369)
  const maple=indoorFinish(kit,'比赛馆枫木地板',`
   {
   vec3 viewDir=normalize(cameraPosition-sxP);
   float g=1.-clamp(viewDir.y,.0,1.);
   float centre=1.-smoothstep(0.,19.,abs(q.x));
   float pool=.947+.043*sin(q.y*1.016)+.022*cos(.542*q.x);
   float shadeX=smoothstep(.02,3.737,14.19-abs(q.x));
   float shadeZ=smoothstep(.16,3.612,24.847-abs(q.y));
   float skirting=.739+.261*shadeX*shadeZ;

   // Soft, view-dependent reflections of the actual roof bay spacing
   // and side openings. This does not add another render of the hall.
   vec2 sight=vec2(dot(-viewDir.xz,vec2(.73574,-.67726)),dot(-viewDir.xz,vec2(.67726,.73574)));
   sight+=vec2(.00714*growth+.041*variation,.00273*band+.019*variation);
   vec2 canopy=q+sight*(20.87/max(.014,viewDir.y));
   float bay=abs(mod(canopy.y+3.12,6.239)-3.12);
   float ceiling=1.-smoothstep(21.1,28.1,abs(canopy.y));
   float fall=abs(abs(canopy.x)-9.19);
   fall=min(fall,abs(abs(canopy.x)-16.61));
   fall=min(fall,abs(abs(canopy.x)-24.04));
   float glow=exp(-.584*fall*fall-.335*bay*bay)*ceiling;
   float pane=(1.-smoothstep(4.21,9.98,abs(canopy.x)))*ceiling*(.838+.162*cos(bay));
   float sxTurn=(14.155-sign(sight.x)*q.x)/max(.001,abs(sight.x));
   float szTurn=(24.876-sign(sight.y)*q.y)/max(.001,abs(sight.y));
   float ay=min(sxTurn,szTurn)*viewDir.y;
   vec2 wallPoint=q+sight*min(sxTurn,szTurn);
   float entrance=(1.-smoothstep(1.12,4.136,abs(wallPoint.y)))*(1.-smoothstep(2.16,5.743,ay));
   float slot=1.-smoothstep(1.568,4.059,abs(ay-7.38));
   float endGlow=(1.-smoothstep(.818,3.997,abs(abs(wallPoint.x)-9.635)))*smoothstep(21.87,24.57,abs(wallPoint.y))*slot;
   float edge=(.084+.026*band)*g*g*g;
   vec3 floorColour=.179*outgoingLight+diffuseColor.rgb*(.312+.162*centre)*pool;
   float gloss=(.284*glow+.188*pane*(1.-.814*sxNight)+.177*endGlow+.214*entrance*(1.-.803*sxNight))*(.55+.45*g);
   outgoingLight=floorColour*skirting+vec3(.87,.876,.848)*(edge+gloss)*(.881+.173*variation+grain);
   }
  `,room)
  f.box(maple,0,floor-.152,-2.062,29.172,.304,55.838)
  f.ground(0,-2.178,29.032,56.351,floor)
  block(b,f,0,28.926,29.001,7.501,-.133,H-.797)
  kit.paint?.(inside)
  for(const k of sides){
   f.box(0x9a9c9b,k*22.467,.029,0,16.677,.269,5.673)
   f.ground(k*22.467,0,16.685,5.638,floor)
   tribune(b,f,k)
  }
  // HX-GYM opens as a clear multipurpose hall. No fixed court kit or base colliders.
  for(const k of sides){
   const q=f.sub(14.016*k,0,0,0,-k*Q)
   q.box(0x197051,0,3.878,.085,1.174,.396,.169)
   q.sign('安全出口',0,3.901,.189,.842,.226,'#f1f4e7',null)
   for(const j of sides){
    const u=3.739*j
    q.box(0x214667,u,2.422,.136,.761,1.129,.122)
    q.sign((k>0?'A':'B')+(j>0?'2':'1'),u,2.586,.219,.473,.364,'#e5f1fa',null)
    for(let i=0;i<3;i++)q.box(0x91a5b6,u,2.026+i*.093,.218,.534,.024,.014)
   }
  }
  endWalls(b,f)
  if(seated)northGallery(b,f)
  girders(f)
  kit.paint?.()
 }
 function endWalls(b,f){
  for(const k of sides){
   const p=f.sub(0,k*25.217,0,0,k>0?PI:0)
   p.box(0xd1cfc6,0,2.143,0,29.757,4.379,.537)
   p.box(0x999d99,0,3.946,.231,29.832,.718,.442)
   p.box(0x797f82,0,.426,.312,29.801,.598,.331)
   block(b,p,0,0,31.137,.813,-.218,4.458)
   if(k<0){
    p.box(0xc6c6be,0,12.604,-6.481,59.546,24.863,.634)
    p.box(0xd2d6d3,0,4.363,-3.59,57.615,.731,7.381)
    if(seated)p.ground(0,-3.59,57.615,7.381,4.7285,true)
    p.box(0x818d96,0,6.152,-6.065,52.329,3.082,.375)
    for(let j=0;j<4;j++){
     const y=4.688+.443*j,z=-.766-j*.773
     p.box(0xc6cfd3,0,y-.126,z,25.943,.39,.784)
     p.box(0x416982,0,y+.177,z,22.197,.353,.278)
     detail(true)
     const g=p.sub(0,z,0,0,Q)
     for(let a=0;a<40;a++){
      if(a%10===0)continue
      seatBank(kit,g,0,y,(a-19.5)*.553,0x6ba2c4,j?'north':null)
     }
     detail(false)
    }
    // The match display is dark at rest. A soft reflection remains.
    p.box(iron,0,14.978,-5.731,12.142,6.641,.792)
    p.box(0x1d242a,0,14.988,-5.278,11.709,6.193,.139)
    p.box(white,0,10.223,-5.682,38.713,.298,1.374)
    for(const e of sides){
     p.box(0x686d70,17.299*e,15.918,-5.932,7.832,10.659,.437)
     p.box(0x5e819c,12.972*e,15.927,-5.945,1.172,10.675,.581)
     for(let j=0;j<5;j++)p.box(0x938775,e*(13.328+j*2.914),8.676,-5.956,2.847,2.117,.627)
    }
   }else{
    p.box(0x466579,0,15.977,.329,12.648,5.25,.295)
    p.box(0x242a31,0,16.012,.543,12.207,4.879,.186)
   }
   for(const s of sides){
    p.box(0x59636c,s*8.749,1.85,.361,4.131,3.177,.121)
    for(let j=0;j<4;j++){
     const u=s*(7.236+j*.993)
     p.box(0x8d9da0,u,1.661,.441,.913,2.812,.096)
     p.box(0x424c59,u,2.106,.514,.598,.762,.079)
     p.box(alum,u,1.314,.581,.71,.063,.098)
    }
    p.box(light,s*8.69,3.262,.535,.609,.169,.042)
   }
   for(let j=-4;j<=4;j++){
    p.box(0x656968,j*1.167,2.062,.318,1.099,1.641,.107)
    detail(true)
    for(let a=0;a<9;a++)p.box(0x929898,j*1.167,1.382+a*.164,.411,1.089,.047,.089)
    detail(false)
   }
  }
 }
 function girders(f){
  f.box(0x878789,0,24.577,0,59.387,.274,69.449)
  for(let i=-4;i<=4;i++){
   const z=i*6.239
   f.box(0x6e6a63,0,24.097,z,59.307,.318,.282)
   f.box(iron,0,21.643,z,59.217,.272,.264)
   for(let j=-7;j<7;j++){
    const x=j*4.232
    f.beam(tin,[x,21.655,z],[x+2.116,24.154,z],.171)
    f.beam(tin,[x+2.116,24.154,z],[x+4.232,21.655,z],.172)
   }
   for(const k of sides){
    f.box(0xc6ccce,k*3.408,24.374,z,6.717,.153,5.357)
    f.box(light,k*3.411,24.256,z,6.262,.109,4.916)
    for(let j=-1;j<=1;j++)f.box(iron,k*3.413+j*1.541,24.178,z,.088,.107,5.211)
    for(let j=0;j<3;j++){
     const x=k*(9.19+j*7.424)
     f.box(iron,x,21.231,z,1.046,.476,1.232)
     f.box(light,x,20.992,z,.928,.121,1.074)
    }
   }
  }
  f.box(iron,0,21.734,-28.127,58.814,.346,.33)
  f.box(tin,0,21.761,25.062,57.681,.386,.41)
  for(let i=-3;i<=3;i++){
   f.box(iron,i*8.349,21.733,-1.468,.196,.237,53.452)
   f.box(tin,i*8.349,24.003,0,.279,.237,61.027)
   for(let j=-4;j<4;j++){
    const z=j*6.23,x=i*8.349
    f.beam(0x898b8b,[x,21.731,z],[x,24.106,z+3.116],.114)
    f.beam(tin,[x,24.106,z+3.116],[x,21.73,z+6.231],.107)
   }
  }
 }
 // The courts behind these windows are full-size geometry, independent of
 // the stadium interior and its lighting. Keep the five nets as one batch.
 const trainingRoom=indoorFinish(kit,'配楼 · 木地板和灯架',`
 vec2 st=sxP.xz-vec2(-257.,-295.);
 vec2 floorUV=vec2(-.73574*st.x+.67726*st.y,-.67726*st.x-.73574*st.y);
 float lamps=.448+.183*cos(floorUV.x*1.043)+.157*cos(floorUV.y*1.096);
 float reach=1.-smoothstep(.6,2.3,abs(mod(floorUV.x+3.011,6.022)-3.011));
 float upper=smoothstep(6.,9.,sxP.y);
 float level=1.-.23*upper+.192*reach*upper;
 float oa=.796+.204*smoothstep(.0,.76,8.21-abs(floorUV.y));
 float wood=1.-smoothstep(.148,.156,sxP.y);
 vec2 board=vec2(floorUV.x*9.7,floorUV.y*1.016);
 board.y+=.47*floor(board.x);
 float band=fract(dot(floor(board),vec2(.191,.693)));
 vec2 joint=abs(fract(board+.5)-.5);
 vec2 seam=1.-smoothstep(vec2(.003),vec2(.011,.005)+fwidth(board)*.62,joint);
 oa*=1.+wood*((band-.5)*.133-.277*max(seam.x,seam.y));
 vec3 tint=mix(vec3(.919,.954,1.),vec3(1.,.917,.774),sxNight);
 outgoingLight=.289*outgoingLight+diffuseColor.rgb*oa*tint*level*(.326+.185*lamps+.165*sxNight);
 `)
 const courtNet=indoorFinish(kit,'配楼 · 羽毛球网',`
 vec2 netUV=vec2(dot(sxP.xz,vec2(-.73574,.67726)),sxP.y)*53.;
 vec2 netGrid=abs(fract(netUV+.5)-.5),size=fwidth(netUV);
 vec2 thread=1.-smoothstep(vec2(.026),vec2(.044)+size*.53,netGrid);
 float lace=mix(max(thread.x,thread.y),.289,smoothstep(.162,.92,max(size.x,size.y)));
 if(lace<.08)discard;
 outgoingLight=vec3(.042,.059,.057);
 diffuseColor.a=lace*.915;
 `)
 if(courtNet?.isMaterial){
  courtNet.transparent=true;courtNet.depthWrite=false
  trainingRoom.userData.roomType=courtNet.userData.roomType='badminton'
 }
 function training(b){
  const H=b.height,W=b.width,D=b.depth,A=W/2,B=D/2
  const f=new Frame({x:b.x,z:b.z,a:PI-b.angle*PI/180,w:W,d:D})
  b.collision=[{poly:b.poly,ymin:0,ymax:H+.39}]
  f.box('pave',0,.008,B+2.767,W+5.089,.103,5.859)
  for(const k of sides)f.box('pave',k*(A+1.74),-.006,0,3.674,.122,D+3.593)
  for(let j=-6;j<=6;j++){
   f.box(0x959591,4.264*j,.062,B+2.859,.035,.018,5.621)
   if(j%2===0){
    f.box(iron,4.264*j,.283,B+5.538,.149,.421,.15)
    f.box(light,4.264*j,.483,B+5.538,.146,.123,.154)
    f.box(iron,4.264*j,.574,B+5.538,.194,.066,.211)
    f.obstacle(4.264*j,B+5.538,.118,.61)
   }
  }
  f.box(wall,0,9.994,0,W+.429,.583,D+.636)
  f.box(0x818c93,0,10.233,0,W-.111,.213,D-.387)
  f.box(wall,0,4.825,-B+.158,W,10.021,.326)
  for(let i=0;i<6;i++){
   const x=(i-2.5)*8.277
   f.box(0x66737a,x,10.384,-.073,5.162,.309,10.619)
   f.box('blueglass',x,10.576,-.072,4.996,.151,10.152)
   for(let j=-1;j<=1;j++)f.box(alum,x+j*2.429,10.701,-.07,.106,.128,10.411)
  }
  function bay(p,w,n,wide){
   p.box(0xbabdb7,0,.427,-.083,w,1.147,.276)
   p.box(glass,0,5.042,-.158,w-.022,8.39,.049)
   for(const h of [1.023,3.297,5.492,7.439,9.308])
    p.box(alum,0,h,-.023,w,.112,.157)
   for(let i=0;i<=n;i++){
    const u=w*(i/n-.5)
    p.box(tin,u,5.216,-.063,.084,8.626,.137)
    if(i%6===0){
     p.box(wall,u,4.924,.135,.358,9.895,.553)
     if(wide){
      for(const k of sides)p.box(white,u+k*.831,4.904,.13,.198,9.884,.384)
     }
    }
   }
   p.box(0xa3adb1,0,9.66,.119,w+.114,.359,.608)
  }
  bay(f.sub(0,B),W,36,true)
  for(const s of sides){
   const p=f.sub(s*A,0,D,0,s*Q)
   bay(p,D,12,false)
   p.box(iron,0,3.178,.859,4.911,.147,2.021)
   p.box(0x626970,0,1.474,.048,2.934,2.929,.227)
   doors(b,p,0,.213,floor,2,false)
   for(const k of sides)p.beam(steelBlue,[k*2.202,4.349,.147],[k*2.202,3.223,1.783],.046)
  }
  kit.paint?.(trainingRoom)
  f.box(0xce9c68,0,.052,0,W-.043,.192,D-.237)
  for(let j=-4;j<=4;j++){
   const u=6.022*j
   f.box(0xe2e2dd,u,4.827,7.975,.351,9.628,.41)
   f.box(0x878f94,u,9.157,.03,.189,.27,17.687)
   f.box(iron,u,7.979,.037,.144,.148,17.661)
   for(let i=0;i<8;i++){
    const v=(i-4)*2.122
    f.beam(tin,[u,7.98,v],[u,9.117,v+1.052],.091)
    f.beam(tin,[u,9.117,v+1.052],[u,7.98,v+2.125],.091)
   }
   for(let k=-1;k<=1;k++)f.box(light,u,7.811,k*5.735,.653,.155,2.227)
  }
  for(let j=-2;j<=2;j++){
   const x=j*9.727
   const t=f.sub(x,0,7.644,16.164)
   court(t,.157,'badminton',false,0xe8e9df,0x448272)
   t.box(courtNet,0,1.324,0,6.308,.72,.004)
   t.box(0x434d50,0,.963,0,6.31,.016,.018)
   t.box(0x606c75,0,4.116,-8.558,8.709,4.443,.075)
   t.box(steelBlue,0,1.532,-8.127,7.587,2.748,.231)
   t.box(0xc8b191,0,.601,7.613,4.036,.105,.431)
   for(const k of sides)t.box(slate,k*1.724,.357,7.617,.138,.447,.413)
  }
  kit.paint?.()
 }
 function hall(b){
  const f=new Frame({x:b.x,z:b.z,a:Q-b.angle*PI/180,w:b.depth,d:b.width})
  b.collision=[]
  forecourt(b,f)
  foyer(b,f)
  for(const k of sides)flank(b,f,k)
  shell(b,f)
  bowl(b,f)
  // A pair of double folding doors faces the court. Trace both
  // portals and the undercroft at floor height in the campus navigator.
  b.groundLinks=sides.flatMap(k=>[
   [f.p(k*12,0),f.p(k*44.238,0)],
   [f.p(k*33.062,-33.82),f.p(k*33.062,37.31)],
   [f.p(k*11.677,-19.02),f.p(k*11.677,19.02)]])
  const paths=[]
  for(const i of sides)for(let j=0;j<3;j++)
   paths.push([f.p(i*(7.447+j*3.052),48.536),f.p(i*(7.447+j*3.052),35.719)])
  for(const i of sides)for(let j=0;j<2;j++)
   paths.push([f.p(51.446,i*(7.625+j*2.526)),f.p(37.341,i*(7.625+j*2.526))])
  b.access={localFloor:true,coverage:f.rect(6,6,94,92),roof:H,
    entrances:paths.map(p=>p[0]),rampExit:f.p(0,27.953),paths,cell:.361}
 }
 return {training,hall}
}
