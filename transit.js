// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 70ec0785b17f0325
// Shaoxing bus shelters and dockless public bicycles. Coordinates in metres.
// The +v side faces the carriageway. Layouts and route labels do not depend
// on a server. Street detail, especially the two poster paintings, is original.
import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'

const {PI,min,max,cos,sin,ceil,floor,round}=Math
const graphite=0x283937,edge=0x17292b,teal=0x234d54,enamel=0x12635f
const silver=0xa7b4b3,shade=0x546967,mid=0x7c8e8f,putty=0xe7e8da
const boardAreas={routes:[0,0,890,520],water:[0,528,890,496],pole:[898,0,638,922],name:[898,930,638,94]}
const endpoints={
 '9':['原公路客运西站','市公交集团公司'],
 '24':['绍兴职业技术学院','青甸湖小区始发站'],
 '33':['原公路客运西站','城际线迪荡站'],
 '101':['地铁会展中心站','平水公交站'],
 '111':['夏履公交站','客运中心'],
 '118':['安昌公交站','玉山路解放路口'],
 '118A':['柯桥区职教中心','玉山路解放路口'],
 '303':['里木栅','市立医院'],
 '303A':['皇游荡','市立医院首末站'],
 '303B':['栅溪','市立医院北大门'],
 '303C':['紫洪','市立医院北大门'],
 '13':['横河','原公路客运西站'],
 '13A':['储二村南','原公路客运西站'],
 '35':['越秀外国语学院北门','小城北桥北（火车站）'],
 '36':['浪港新村','快阁苑三期'],
 'D0009':['塔山（地铁鲁迅故里站）','环线'],
 '专0105':['绍兴二院兰亭院区','绍兴二院延安路院区'],
 '专0003':['兰亭风景区','鲁迅故里（沈园）']
}

// One texture for both sides of every board at a given stop. Full-resolution
// text is local Chinese type. Use the scene's labels when exporting to Blender.
function atlas(name,lines,night){
 const c=document.createElement('canvas')
 c.width=1536;c.height=1024
 const g=c.getContext('2d'),ink='#134b50',white='#fffef4',blue='#234f71'
 const fill=(k,x,y,w,h)=>{g.fillStyle=k;g.fillRect(x,y,w,h)}
 function text(s,x,y,size,k,w,style='600',family='"Microsoft YaHei UI",sans-serif'){
  g.fillStyle=k;g.textBaseline='middle';g.textAlign='center'
  g.font=style+' '+size+'px '+family;g.fillText(s,x,y,w)
 }
 function panel(area,paint){
  const [x,y,w,h]=boardAreas[area]
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
  paint(w,h);g.restore()
 }
 function circle(k,x,y,r){g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
 function poly(k,...v){
  g.fillStyle=k;g.beginPath()
  for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1])
  g.closePath();g.fill()
 }
 function icon(x,y,s,k,bg){
  g.save();g.translate(x,y);g.scale(s,s)
  fill(k,-25,-23,50,43);fill(bg,-20,-13,40,19)
  fill(k,-19,19,8,6);fill(k,11,19,8,6)
  circle(bg,-15,13,3.2);circle(bg,15,13,3.2);fill(bg,-10,-20,20,3)
  g.restore()
 }
 // Short line guide with the two termini. No fabricated live arrivals or times.
 panel('routes',(w,h)=>{
  fill('#fbf9ed',0,0,w,h);fill(blue,0,0,w,74);fill('#d2a269',0,74,w,4)
  icon(49,38,.92,white,blue)
  text(name,w*.5,38,50,white,w*.74)
  fill('#e8eee8',0,78,w,40)
  text('线路',78,98,22,ink,104);text('起  讫  站',510,98,22,ink,304)
  const rows=lines.length?lines:[''],dh=361/rows.length
  rows.forEach((num,i)=>{
   const y=118+dh*i,t=y+dh/2,fs=min(29,dh*.63)
   fill(i%2?'#e2ecee':'#faf9f0',0,y,w,dh)
   fill(i%2?blue:'#17615a',0,y,155,dh-1)
   text(num?num+' 路':'公交',77,t,fs*1.08,white,140)
   const info=endpoints[num]
   if(!info){text(name,512,t,fs,blue,630);return}
   text(info[0],315,t,fs,'#253c46',292,'500')
   text(info[1],704,t,fs,'#253c46',338,'500')
   fill('#527c80',476,t-1,49,2)
   for(let x of [476,525])circle(blue,x,t,min(4.6,fs*.19))
  })
  fill(blue,0,479,w,41)
  text('绍 兴 公 交     ·     部 分 线 路',445,500,18,white,640)
 })
 panel('name',(w,h)=>{
  fill(ink,0,0,w,h);icon(47,47,1.11,white,ink)
  text(name,354,h/2,61,white,521)
 })
 panel('pole',(w,h)=>{
  fill('#173a38',0,0,w,h);fill('#072d2e',0,0,w,133)
  text(name,w/2,67,60,white,590)
  fill('#101f21',20,141,w-40,390)
  text('途 经 线 路',w/2,185,35,'#97d7ac',545)
  const n=lines.length,cols=n<=6?2:3,rows=max(1,ceil(n/cols))
  const cw=545/cols,ch=290/rows
  lines.forEach((num,i)=>{
   const x=47+(i%cols+.5)*cw,y=223+(floor(i/cols)+.5)*ch
   text(num,x,y,min(59,ch*.7),'#ff9a52',cw-13,'700','Consolas,"Microsoft YaHei",sans-serif')
  })
  g.globalAlpha=.31
  for(let y=223;y<521;y+=4)fill('#10231d',21,y,596,1)
  g.globalAlpha=1
  const grad=g.createLinearGradient(0,530,0,888)
  grad.addColorStop(0,'#f6fbec');grad.addColorStop(1,'#a1cebe')
  fill(grad,21,547,596,353)
  text('绿 色 出 行',320,629,55,ink,552,'600','KaiTi,serif')
  text('绍 兴 公 交',320,693,28,'#275951',496)
  for(let i=0;i<36;i++){
   const z=20+60*(.5+.5*sin(i*8.6))
   fill('#77b9a0',21+i*16.5,877-z,17,z)
   if(i%5===2)circle('#77b9a0',31+i*16.5,877-z,10)
  }
  fill(ink,21,875,596,25);fill('#eff8ef',148,769,348,83)
  fill(ink,148,818,348,30);fill('#1a544f',151,774,342,43)
  for(let i=0;i<7;i++)fill('#eef8ea',188+i*44,772,5,46)
  for(let x of [211,429]){circle('#223e43',x,852,21);circle('#dce5c5',x,852,9)}
 })
 // Two-tone, hand-drawn water town illustration with a stone arch and a black-awning boat.
 panel('water',(w,h)=>{
  const sky=g.createLinearGradient(0,0,0,370)
  sky.addColorStop(0,'#d3e5e0');sky.addColorStop(1,'#fff1d9')
  fill(sky,0,0,w,h);circle('#d87650',600,106,50)
  for(let j=0;j<3;j++){
   g.beginPath();g.moveTo(0,324)
   for(let x=0;x<920;x+=7){
    const y=216+36*j+28*sin(x*.015+j)+13*sin(x*.024-j)+10*sin(x*.065+j)
    g.lineTo(x,y)
   }
   g.lineTo(920,330);g.closePath()
   g.fillStyle=['#bcd0c7','#91b7b0','#74a39f'][j];g.fill()
  }
  fill('#89b7b6',0,325,w,180)
  for(let i=0;i<13;i++){
   const x=i*74-33,y=259+22*sin(i*4.32)
   fill(i%3?'#f8efdc':'#ebe0ce',x,y,71,328-y)
   poly('#334f52',x-11,y+4,x+14,y-22,x+57,y-22,x+81,y+4)
   for(let k=0;k<3;k++)fill('#587379',x+9+20*k,y+14,8,15)
  }
  fill('#497f7c',0,320,w,7)
  g.fillStyle='#3e645f';g.beginPath();g.moveTo(132,342)
  g.bezierCurveTo(304,327,310,225,447,215)
  g.bezierCurveTo(560,209,658,322,801,340)
  g.lineTo(566,341);g.bezierCurveTo(541,218,363,218,336,342);g.closePath();g.fill()
  for(let i=0;i<24;i++){
   const x=200+i*22,y=314-104*Math.exp(-((x-449)**2)/29324)
   fill('#294846',x,y-16,6,29)
   if(i>0)fill('#294846',x-21,y+6,27,6)
  }
  for(let i=0;i<52;i++){
   const y=348+137*(sin(7.18*i)+1)*.5,x=32+801*(sin(i*1.94)+1)*.5
   fill(i%2?'#b8d3c7':'#dce4d6',x,y,24+21*cos(i),2)
  }
  poly('#163536',430,406,505,418,656,412,714,387,675,427,502,431,459,428)
  g.fillStyle='#1c3a3d';g.beginPath();g.moveTo(516,418)
  g.bezierCurveTo(515,356,552,356,655,370);g.lineTo(663,412);g.closePath();g.fill()
  for(let x of [543,558,630])fill('#ac8a58',x,372,5,42)
  for(let i=0;i<33;i++){
   g.strokeStyle=i%2?'#426b5a':'#568570';g.lineWidth=3
   const x=716+i*6
   g.beginPath();g.moveTo(x+33,-9);g.quadraticCurveTo(x-10,102,x+4,102+104*(.5+.5*cos(i*2.95)))
   g.stroke()
  }
  text('水乡绍兴',215,99,84,'#193f41',342,'600','KaiTi,serif')
  fill('#ac5036',401,69,40,41);text('越',421,90,34,white,34,'500','KaiTi,serif')
 })
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const mat=new T.MeshBasicMaterial({map:tex})
 mat.name='绍兴公交 · 站牌'
 mat.onBeforeCompile=s=>{
  s.uniforms.uStopNight=night
  s.fragmentShader='uniform float uStopNight;\n'+s.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n diffuseColor.rgb*=mix(.86,.41,uStopNight);')
 }
 mat.customProgramCacheKey=()=>'sx-stop-board-1'
 return mat
}


// Both wheelsets, frame, pedals and baskets are modelled once per colour.
// The kit swaps the shared geometry, rather than creating a new object per spoke.
function publicBike(paint,near){
 const rubber=0x22272a,hub=0xb8beb9,parts=[]
 function component(g,tint,x,y,z){
  if(g.index)g=g.toNonIndexed()
  g.translate(x,y,z)
  const n=g.attributes.position.count,rgb=new Float32Array(n*3),k=new T.Color(tint)
  for(let i=0;i<n;i++)k.toArray(rgb,i*3)
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g)
 }
 const box=(c,x,y,z,w,h,d,angle=0)=>component(new T.BoxGeometry(w,h,d).rotateZ(angle),c,x,y,z)
 function pipe(c,p,q,r,n=5){
  const a=new T.Vector3(...p),b=new T.Vector3(...q),d=b.clone().sub(a)
  const g=new T.CylinderGeometry(r,r,d.length(),near?n:3,1,true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
  component(g,c,...a.lerp(b,.5).toArray())
 }
 const R=.308
 for(let side of [-1,1]){
  const u=.532*side
  component(new T.TorusGeometry(R-.023,.023,near?6:4,near?26:12),rubber,u,R,0)
  pipe(silver,[u,R,0],[side>0?.413:-.151,side>0?.708:.318,0],.022)
  pipe(paint,[u,R,0],[side>0?.391:-.221,side>0?.795:.695,0],.017)
  if(!near)continue
  component(new T.TorusGeometry(.258,.014,4,25),hub,u,R,0)
  pipe(rubber,[u,R,-.056],[u,R,.056],.048,8)
  for(let j=0;j<10;j++){
   const a=j*PI/10,du=cos(a)*.258,dy=sin(a)*.258
   pipe(hub,[u-du,R-dy,0],[u+du,R+dy,0],.00335,3)
  }
  // Mudguard clipped above the hub. The broad rear guard carries the lock.
  const a=side<0?.42:.81,b=side<0?2.85:2.42
  for(let i=0;i<9;i++){
   const phi=a+(b-a)*(i+.5)/9
   box(side<0?paint:shade,u+.336*cos(phi),R+.336*sin(phi),0,.337*(b-a)/9+.003,.021,.077,phi-PI/2)
  }
 }
 // Low, curved step-through rather than a diamond racing frame.
 pipe(paint,[-.123,.297,0],[.073,.314,0],.039)
 pipe(paint,[.073,.314,0],[.404,.687,0],.038)
 pipe(paint,[-.128,.275,0],[-.238,.784,0],.032)
 pipe(hub,[-.233,.756,0],[-.25,.872,0],.02)
 pipe(hub,[.46,.492,0],[.354,1.011,0],.024)
 pipe(rubber,[.351,1.009,-.276],[.351,1.009,.276],.026)
 box(rubber,-.233,.871,0,.249,.069,.167,.029)
 box(graphite,.579,.801,0,.307,.029,.327)
 box(edge,.587,.928,0,.315,.028,.331)
 if(near){
  box(paint,.406,.71,0,.081,.204,.074,.182)
  for(let s of [-1,1]){
   pipe(rubber,[.353,1.01,s*.23],[.259,1.05,s*.302],.028)
   pipe(paint,[.453,.79,s*.155],[.427,.963,s*.174],.016)
   for(let k=0;k<6;k++){
    const x=.439+.057*k
    pipe(graphite,[x,.81,.151*s],[x,.966,.177*s],.006,4)
   }
   for(let k=0;k<7;k++){
    const z=(k-3)*.051
    pipe(graphite,[.575+.14*s,.801,z],[.575+.155*s,.966,z],.006,4)
   }
   box(graphite,.573,.967,s*.172,.338,.015,.019)
   box(graphite,.575+s*.162,.967,0,.017,.015,.35)
   box(paint,.562,.887,s*.166,.151,.052,.012)
   pipe(hub,[-.125,.301,s*.079],[-.233,.296+.123*s,s*.09],.015)
   box(rubber,-.233,.296+.123*s,s*.134,.09,.026,.109)
  }
  box(silver,-.316,.314,.063,.487,.082,.036)
  pipe(paint,[-.126,.297,.056],[-.126,.297,.091],.096,10)
  pipe(hub,[-.123,.297,-.075],[-.123,.297,.109],.04,10)
  pipe(graphite,[-.29,.305,0],[-.401,.009,-.22],.015)
  box(rubber,-.398,.015,-.221,.074,.025,.036)
  box(teal,-.429,.657,0,.15,.089,.145,-.14)
  box(silver,-.429,.706,0,.114,.013,.112,-.14)
  box(rubber,-.421,.714,0,.055,.006,.058,-.14)
  box(putty,.744,.879,0,.016,.056,.099)
  box(0xd45330,-.803,.529,0,.037,.047,.075,-.5)
 }else{
  box(graphite,.573,.859,0,.305,.115,.323)
  box(paint,-.531,.559,0,.435,.108,.074)
 }
 const g=mergeGeometries(parts)
 if(near){g.farShell=publicBike(paint,false);g.userData.parkedFrame=true}
 return g
}
function bikeAssets(kit){
 const m=kit.shade(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.22,roughness:.5}))
 m.name='绍兴公共自行车'
 return {m,frames:[0xcb3d2c,0x218aaf,0x40a56f].map(t=>publicBike(t,true))}
}


// Folded steel bench and arched cantilever. Real rounded sections in silhouette
// avoid a pile of little boxes for corners when the camera sits at eye level.
function furniture(kit,runtime){
 const arm=new T.Shape()
 arm.moveTo(-.087,0);arm.lineTo(.087,0);arm.lineTo(.087,2.332)
 arm.quadraticCurveTo(.087,2.591,.426,2.637);arm.lineTo(2.204,2.741)
 arm.lineTo(2.204,2.894);arm.lineTo(-.246,2.748)
 arm.lineTo(-.246,2.613);arm.lineTo(-.085,2.62);arm.closePath()
 const leg=new T.Shape()
 leg.moveTo(-.851,0);leg.lineTo(-.851,.331);leg.quadraticCurveTo(-.851,.47,-.707,.47)
 leg.lineTo(.707,.47);leg.quadraticCurveTo(.851,.47,.851,.331)
 leg.lineTo(.851,0);leg.lineTo(.801,0);leg.lineTo(.801,.331)
 leg.quadraticCurveTo(.801,.422,.707,.422);leg.lineTo(-.707,.422)
 leg.quadraticCurveTo(-.801,.422,-.801,.331);leg.lineTo(-.801,0);leg.closePath()
 const solid=(s,d)=>new T.ExtrudeGeometry(s,{depth:d,curveSegments:6,bevelEnabled:false}).translate(0,0,-d/2)
 const window=(tint,opacity)=>{
  const finish=kit.shade(new T.MeshStandardMaterial({
   color:tint,roughness:.21,metalness:.17,side:T.DoubleSide,envMapIntensity:1.14,
   transparent:runtime,opacity:runtime?opacity:1,depthWrite:!runtime
  }))
  finish.name='站亭玻璃'
  return finish
 }
 const sheet=new T.PlaneGeometry(1,2.47).rotateX(-PI/2-.0594)
 return {
  arm:solid(arm,.174).rotateY(-PI/2),bench:solid(leg,.423),
  brushed:kit.shade(new T.MeshStandardMaterial({color:0xbcc4c3,roughness:.34,metalness:.67})),
  window:window(0x85aaae,.245),cover:window(0x5d808c,.67),sheet,
  thin:new T.BoxGeometry(.083,.063,2.452).rotateX(-.0594),
  panel:new T.PlaneGeometry(1,1),spill:new T.PlaneGeometry(1,1).rotateX(-PI/2)
 }
}
function stationView(kit,env,s){
 const a=Number.isFinite(s.a)?s.a:0,c=cos(a),d=sin(a)
 const ground=Number.isFinite(s.surfaceY)?s.surfaceY:.046
 const p=(u,v)=>[s.x+u*c+v*d,s.z-u*d+v*c]
 function box(m,u,y,v,w,h,t,b=0){
  const [x,z]=p(u,v);kit.box(m,x,ground+y,z,w,h,t,a+b)
 }
 function batch(geo,m,u,y,v,w=1,h=1,t=1,b=0,tag=''){
  const [x,z]=p(u,v);kit.batch(geo,m,x,ground+y,z,w,h,t,a+b,null,tag)
 }
 function ao(u,v,w,t,b=0){
  const [x,z]=p(u,v);env.ao?.(x,z,w,t,ground+.007,a+b)
 }
 function solid(u,v,r,h,parkedAt){
  const [x,z]=p(u,v)
  kit.obstacles.push({x,z,r,ymax:h+ground,parkedAt})
  env.reserve?.(x,z,r)
 }
 // Capsules along the actual panel and seat centre lines. Keep entrances
 // and empty bicycle bays passable and allow free flight above them.
 function panel(u,v,w,t,h){
  const vertical=t>w,r=min(w,t)*.5,l=max(w,t)-2*r,n=max(1,ceil(l/(r>.15?.25:.176)))
  for(let i=0;i<=n;i++){
   const offset=l*(i/n-.5)
   solid(u+(vertical?0:offset),v+(vertical?offset:0),r+.012,h)
  }
 }
 function label(text,u,y,v,w,h,b,color,bg){
  const [x,z]=p(u,v)
  kit.label(text,x,ground+y,z,w,h,a+b,color,bg)
 }
 return {a,p,box,batch,ao,solid,panel,label,ground}
}

function busStop(kit,env,s,L,f,mat){
 const {a,p,box,batch,ao,solid,panel,label,ground}=stationView(kit,env,s)
 const {name,lines}=s
 const half=L*.5,plinth=-half+.273
 const left=-half+1.19,right=half,width=right-left,mid=(left+right)*.5
 const posts=width-.622,n=max(2,round(posts/3.18)),step=posts/n
 const rear=-.973,topGlow=env.glowMat||putty
 // The display surfaces carry the same text on both sides, with the back
 // rotated to read from the sidewalk. Fallback signs are native Blender text.
 function poster(area,u,y,v,w,h,ang){
  const [x,z]=p(u,v)
  if(!mat){
   const s=area==='water'?'水乡绍兴':name
   const hh=area==='name'?h:area==='pole'?h*.118:h*.187
   label(s,u,y+(area==='name'?0:h*.26),v,w*.965,hh,ang,'#fff7e1',area==='water'?0x336764:0x164f53)
   if(lines.length&&(area==='routes'||area==='pole')){
    const rows=area==='pole'?lines.reduce((res,item,i)=>{
     if(i%3===0)res.push([]);res.at(-1).push(item);return res
    },[]):[lines]
    rows.forEach((items,i)=>label(items.join('  '),u,y-h*(.04+.14*i),v,w*.93,hh,ang,'#263d40',0xf2f3e7))
   }
   return
  }
  const [X,Y,W,H]=boardAreas[area],plane=new T.PlaneGeometry(w,h)
  const uv=plane.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,
   (X+2+(W-4)*uv.getX(i))/1536,1-(Y+H-2-(H-4)*uv.getY(i))/1024)
  plane.rotateY(a+ang).translate(x,y+ground,z)
  kit.add(new T.Mesh(plane,mat))
 }
 // Freestanding line display, perpendicular to the waiting benches.
 kit.site?.('公交站牌',p(plinth,-.024),1.097+ground,.31)
 kit.site?.('候车棚',p(mid,1.211),2.874+ground,.125)
 box(enamel,plinth,1.097,-.024,.225,2.194,1.278)
 box(graphite,plinth,.083,-.024,.303,.166,1.311)
 box(teal,plinth,2.212,-.024,.254,.046,1.31)
 box(edge,plinth,2.111,-.024,.234,.032,1.293)
 panel(plinth,-.024,.267,1.31,2.24)
 ao(plinth,-.024,.981,2.04)
 for(let sign of [-1,1]){
  box(edge,plinth+.124*sign,1.205,-.024,.036,1.895,1.209)
  poster('pole',plinth+.145*sign,1.206,-.024,1.153,1.841,sign*PI/2)
  box(silver,plinth,1.233,-.024+sign*.642,.027,1.834,.01)
  kit.detail(true)
  for(let k=0;k<9;k++)box(graphite,plinth,.47+.023*k,-.024+sign*.643,.141,.009,.012)
  kit.detail(false)
 }
 // Slightly pitched glazed canopy, cap flashing, front light strip and gutter.
 box(teal,mid,2.874,1.211,width,.188,.168)
 box(silver,mid,2.973,1.211,width+.002,.028,.177)
 box(edge,mid,2.851,1.299,width,.022,.014)
 box(teal,mid,2.73,-1.222,width,.176,.155)
 box(silver,mid,2.821,-1.222,width,.024,.163)
 box(shade,mid,2.713,-.968,width,.139,.183)
 const signWidth=min(3.68,width*.5)
 box(teal,mid,2.643,1.144,signWidth,.437,.134)
 box(silver,mid,2.418,1.144,signWidth+.014,.023,.14)
 for(let sign of [-1,1])poster('name',mid,2.643,1.144+sign*.071,signWidth-.063,.408,sign===1?0:PI)
 for(let sign of [-1,1])batch(f.thin,teal,mid+sign*(width/2-.051),2.8,0,1.18,2.58)
 const panes=n*3
 for(let i=0;i<panes;i++){
  const u=left+width*(i+.5)/panes
  batch(f.sheet,f.cover,u,2.843,0,width/panes-.011,1,1,0,'noshadow')
  if(i)batch(f.thin,0x637b80,u-width*.5/panes,2.809,0)
 }
 for(let i=0;i<=n;i++){
  const u=left+.311+step*i
  batch(f.arm,0x637b80,u,0,rear)
  box(graphite,u,.101,rear,.26,.202,.266)
  box(silver,u,.219,rear,.233,.033,.243)
  box(putty,u+.075,1.455,rear+.089,.021,2.34,.009)
  ao(u,rear,.949,.943);solid(u,rear,.144,2.83)
  if(i===n)break
  const cx=u+step*.5,bw=step-.235
  const area=i===0?'routes':i===n-1?'water':null
  for(let level of [.555,2.327])box(teal,cx,level,rear,bw+.076,.078,.125)
  for(let side of [-1,1])box(teal,cx+side*(bw/2-.025),1.445,rear,.063,1.778,.126)
  panel(cx,rear,bw,.13,2.41)
  if(area){
   box(area==='routes'?putty:0x93b5ac,cx,1.445,rear,bw-.069,1.734,.104)
   for(let sign of [-1,1]){
    poster(area,cx,1.444,rear+sign*.056,bw-.103,1.673,sign===1?0:PI)
    box(0x3e7575,cx,2.305,rear+sign*.068,bw-.058,.031,.012)
   }
  }else{
   batch(f.panel,f.window,cx,1.441,rear,bw-.083,1.735,1,0,'noshadow')
   for(let level of [.93,.997])box(0xd1dbdb,cx,level,rear,bw-.078,.019,.006)
   box(0x7f9da0,cx,.969,rear,bw-.078,.026,.007)
  }
  // Seats just in front of the board. No invisible collider crosses the waiting strip.
  const seatWidth=min(1.86,bw-.448)
  const [seatX,seatZ]=p(cx,-.394)
  kit.restPlaces?.push?.({type:'候车长椅',x:seatX,z:seatZ,a:a+PI,y:ground,top:ground+.4915,width:seatWidth*.884})
  batch(f.bench,f.brushed,cx,.001,-.394,seatWidth/1.702)
  panel(cx,-.394,seatWidth,.424,.486)
  ao(cx,-.394,seatWidth+.79,1.256)
  kit.detail(true)
  for(let j=-2;j<=2;j++)box(j%2?0x936649:0xae7e59,cx,.481,-.394+.079*j,seatWidth*.8,.021,.07)
  for(let k of [-1,1]){
   box(shade,cx+k*(seatWidth*.5-.028),.01,-.394,.078,.02,.445)
   box(edge,cx+k*(seatWidth*.5-.028),.029,-.394,.067,.014,.414)
  }
  kit.detail(false)
  box(shade,cx,2.747,.51,step*.65,.082,.167)
  box(topGlow,cx,2.699,.51,step*.612,.026,.141)
  if(env.spill)batch(f.spill,env.spill,cx,.012,.096,step*1.77,1,4.73,0,'noshadow')
 }
}


// Signed painted bays, slightly irregular parking and no obsolete rental docks.
function bikeBay(kit,env,s,L,bikes){
 const {box,batch,ao,solid,label,p,ground}=stationView(kit,env,s)
 const half=L*.5,N=max(1,floor((L-1.43)/.65))
 const count=min(N,Number.isFinite(s.count)?max(0,floor(s.count)):round(N*.82))
 const sign=-half+.57
 const white=0xe9eee1,blue=0x28689d
 for(let k of [-1,1]){
  box(white,0,.006,k*1.074,L-.082,.008,.069)
  box(white,k*(half-.069),.006,0,.057,.008,2.086)
 }
 box(white,sign+.565,.006,0,.056,.008,2.081)
 box(shade,sign,.932,-.638,.08,1.86,.082)
 kit.site?.('自行车停放点',p(sign,-.638),ground+.82,.04)
 box(graphite,sign,.109,-.638,.169,.218,.166)
 box(silver,sign,.203,-.638,.182,.022,.177)
 box(white,sign,1.628,-.638,.756,.733,.065)
 for(let side of [-1,1]){
  const ang=side===1?0:PI,v=-.638+side*.047
  box(blue,sign,1.628,v,.708,.688,.031)
  label('P',sign,1.707,v+.019*side,.51,.545,ang,'#ffffff',null)
  label('公共自行车',sign,1.394,v+.019*side,.668,.165,ang,'#ffffff',null)
 }
 ao(sign,-.638,.847,.853);solid(sign,-.638,.101,1.322)
 // A bicycle parking symbol in the empty end space.
 kit.detail(true)
 const mark=(u,v,w,d,b=0)=>box(white,sign+u,.007,v,w,.008,d,b)
 for(let dx of [-.26,.26]){
  for(let j=0;j<16;j++){
   const t=j*PI/8
   mark(dx+.142*cos(t),.332+.142*sin(t),.059,.02,PI/2-t)
  }
 }
 mark(-.124,.332,.25,.021)
 mark(.115,.2,.371,.021,.822);mark(-.149,.22,.3,.021,.818)
 mark(-.047,.187,.285,.021,-1.26);mark(.211,.178,.323,.023,-1.24)
 mark(.159,.017,.093,.021);mark(-.071,.042,.131,.021)
 kit.detail(false)
 const pitch=(L-1.43)/N
 const phase=sin(s.x*.17+s.z*.78)*8
 for(let i=0;i<count;i++){
  const slot=floor((i+.49)*N/count),u=-half+1.26+pitch*(slot+.5)
  const v=.072*sin(phase+i*4.279),k=.955+.045*cos(i*1.79+phase)
  const heading=PI/2+sin(i*3.7+phase)*.042
  const tint=[0,1,2,1,0,2,0,1][i%8]
  if(bikes)kit.parts?.begin?.('cycle',...p(u,v),(s.a||0)+heading,'transit')
  if(bikes)kit.site?.('公共自行车',p(u,v),ground+.53,.45)
  if(bikes)batch(bikes.frames[tint],bikes.m,u,0,v,k,k,k,heading,'city-bike')
  ao(u,v,2.195,1.027,heading)
  // Offset front/back colliders follow the actual heading of each bicycle.
  for(let x of [-.571,-.183,.197,.565]){
   solid(u+k*cos(heading)*x,v-k*sin(heading)*x,x>.15?.226:.188,1.093,p(u,v))
  }
  if(bikes)kit.parts?.end?.()
 }
 return count
}

export function transit(kit,env,stops=[]){
 const stats={shelters:0,bays:0,bikes:0}
 if(!stops.length)return stats
 // Both production and the Blender bridge have real geometry batches.
 // The navigation verifier has neither a real document nor textures.
 const runtime=!!(kit.scene?.isScene&&globalThis.document?.createElement)
 const atlasByStop=new Map()
 let f,bikes
 for(const s of stops){
  if(!Number.isFinite(s.x+s.z)||!['bus','bike'].includes(s.kind))continue
  const bus=s.kind==='bus'
  const L=Number.isFinite(s.length)?max(bus?6.5:3.1,s.length):bus?12:14
  const ang=Number.isFinite(s.a)?s.a:0
  // Reserve just the fixture footprints before optional landscape infill.
  for(let x=-L*.5+.52;x<L*.5;x+=.944){
   env.reserve?.(s.x+x*cos(ang),s.z-x*sin(ang),1.18)
  }
  if(bus){
   const name=s.name||'绍兴公交'
   const lines=Array.from(new Set((s.lines||[]).map(n=>String(n).trim().replace(/路$/,'')).filter(Boolean)))
   const key=JSON.stringify([name,...lines])
   if(runtime&&!atlasByStop.has(key))atlasByStop.set(key,atlas(name,lines,kit.darkness))
   f??=furniture(kit,runtime)
   busStop(kit,env,{...s,name,lines},L,f,atlasByStop.get(key))
   stats.shelters++
  }else{
   if(!bikes&&(runtime||Array.isArray(kit.levels)))bikes=bikeAssets(kit)
   stats.bikes+=bikeBay(kit,env,s,L,bikes)
   stats.bays++
  }
 }
 return stats
}

