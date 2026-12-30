// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 52bbaefcf76e57b9
// Procedural street façades. A single UV atlas describes painted brick,
// shutters and windows. Real eaves, window reveals, balconies and utilities
// form the silhouette. Source footprints are kept in the spatial model.
import * as T from './three.module.js'
import {Frame,plate,type} from './outdoor.js'
import {tex} from './kit.js'
import {glazing,tube} from './rooms.js'
const {PI,sin,cos,abs,hypot,atan2,round,floor,max,min}=Math,H=PI*.5
const body=[0xcac5b7,0xbab6a9,0xc1b098,0x9d654e,0xd8d3c8,0xbcbcbb,0xada79c,0xd4c6ae]
const plum=0x803531,grey=0x758080,coal=0x434949,steel=0x828682,beige=0xd1cdbf,white=0xe5e2d8
function elevations(kit){
 const live=!!kit.scene?.isScene
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.763,
  map:live?tex('elevations.webp',true):null,emissiveMap:live?tex('elevations-em.webp',true):null,emissive:0xffd7b1})
 m.name='越城街巷立面'
 if(live){
  m.map.anisotropy=8;m.emissiveMap.anisotropy=4
  m.onBeforeCompile=s=>{
   s.uniforms.night=kit.darkness;s.uniforms.wet=kit.rain
   s.vertexShader='varying float sxOpening;varying vec3 worldPoint;\n'+s.vertexShader.replace('#include <project_vertex>',[
    '#include <project_vertex>','sxOpening=(color.r-.5)*2.;vColor.rgb=vec3(1.);worldPoint=(modelMatrix*vec4(transformed,1.)).xyz;'].join('\n'))
   s.fragmentShader='uniform float night,wet;varying float sxOpening;varying vec3 worldPoint;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',[
    '#include <emissivemap_fragment>',
    'float randomLight=smoothstep(.62,.93,sxOpening);',
    'float perFloor=fract(vMapUv.y*8.);',
    'float shadow=.84+.16*smoothstep(.015,.26,1.-perFloor);',
    'diffuseColor.rgb*=shadow*(.94+.125*sxOpening)*(.87+.13*smoothstep(.04,2.21,worldPoint.y))*(1.-.13*wet);',
    'totalEmissiveRadiance*=.011+night*(.014+randomLight*.99);',
    'roughnessFactor=mix(roughnessFactor,.445,(1.-smoothstep(.0,.23,diffuseColor.r)));'
   ].join('\n'))
  }
  m.vertexColors=true
 }
 return m
}
// Southern façades facing Changcheng Road. Two alternating slab outlines
// derive their curved parapets and guard glass from the very same edge.
function terraces(kit){
 const types=[-1,1].map(s=>{
  const edge=[]
  for(let i=0;i<=4;i++){
   const a=PI*i/8
   edge.push([-8.844-.595*cos(a),1.762-.69*s+.595*sin(a)])
  }
  edge.push([-.851,2.357-.69*s],[-.62,2.357-.591*s],[.62,2.357+.591*s],[.851,2.357+.69*s])
  for(let i=4;i>=0;i--){
   const a=PI*i/8
   edge.push([8.844+.595*cos(a),1.762+.69*s+.595*sin(a)])
  }
  function slab(points){
   const path=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
   const g=new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false}).rotateX(-PI/2)
   g.deleteAttribute('uv');return g
  }
  const outline=[[-9.439,-.038],...edge,[9.439,-.038]]
  const lip=outline.map(([x,z])=>[x*.996,z-.049])
  return {plate:slab(outline),guard:slab(lip.concat(lip.slice().reverse().map(([x,z])=>[x*.994,z-.056])))}
 })
 return (p,W,D,F,h,index)=>{
  const q=p.sub(0,D*.5),dark=0x303b49,cream=0xe3ded0
  for(let j=1;j<=F;j++){
   const y=j*h
   for(let k of [-1,1]){
    const u=k*W*.25,t=types[(index+j+(k+1)*.5)%2]
    q.geo(t.plate,cream,u,y-.253,0,1,.341,1)
    q.geo(t.plate,dark,u,y-.326,0,.996,.084,.981)
    if(j<F){
     q.geo(t.guard,'blueglass',u,y+.073,0,1,1.023,1)
     q.geo(t.guard,0x7e8e9e,u,y+1.097,0,1,.033,1)
     kit.detail(true)
     for(const a of [-1,1]){
      const x=u+a*8.976
      q.box(dark,x,y+h*.49,.767,.146,h-.269,1.579)
      q.box(0x926b51,x+.071*a,y+h*.49,.797,.041,h-.357,1.477)
     }
     kit.detail(false)
    }
   }
   p.box(cream,0,y-.118,-D/2-.17,W+.529,.341,.479)
   for(const k of [-1,1])p.box(cream,k*(W/2+.13),y-.118,0,.267,.341,D+.127)
  }
  for(let i of [-1,1]){
   p.box(dark,i*(W*.5-.13),h*F*.5,D/2+.089,.369,F*h,.249)
   p.box(0xa58b68,i*W*.25,2.739,D/2+1.131,3.932,.238,2.323)
  }
 }
}
export function district(kit,map,env){
 const balcony=terraces(kit)
 const {detail}=kit,mat=elevations(kit)
 const runtime=!!kit.scene?.isScene
 const tiles=new Map()
 function drawWall(p,length,style,k,floors,tall,half,seed,front,short,B){
  const n=max(1,round(length/(style==='public'?4.681:4.322)))
  const d=length/n
  let x=p.x,z=p.z
  const key=floor(x/189)+','+floor(z/189)
  if(!tiles.has(key))tiles.set(key,{pos:[],uv:[],colors:[],indices:[]})
  const {pos,uv,colors,indices}=tiles.get(key),v=p.c,w=p.s
  const fire=short&&(style==='corner'||style==='lane'||length<11.8),commercial=style==='corner'&&front
  const entry=seed%n
  const shutters=[1,0,2,1,5,0,3,5]
  function bay(x1,x2,y,Y,row,t,q){
   const i=pos.length/3
   pos.push(x+x1*v,y,z-x1*w,x+x2*v,y,z-x2*w,x+x2*v,Y,z-x2*w,x+x1*v,Y,z-x1*w)
   const a=(t+.006)*.125,b=(t+.994)*.125,lo=(7-row+.006)*.125,hi=(7-row+.994)*.125
   uv.push(a,lo,b,lo,b,hi,a,hi)
   for(let j=0;j<4;j++)colors.push(q,1,1)
   indices.push(i,i+1,i+2,i+2,i+3,i)
  }
  for(let i=0;i<n;i++){
   const l=-length/2+i*d,x=l+d/2,N=(i*97+seed*101)%173
   const row=style==='lane'&&i%3===0?[0,1,2,3,5,7][N%6]:k
   const stair=!short&&(i===entry||(i-entry)%6===0)
   const glazed=style==='terrace'&&front||style==='public'||!stair&&style==='housing'&&front&&(i%3===0||i%4===1)
   for(let j=0;j<floors;j++){
    const y=j*tall,r=((N*31457+j*95139+11)%233)/233
    const ground=j===0
    const t=fire?7:ground&&commercial?6:ground&&stair?4:ground&&style==='lane'?3:glazed?2:
     stair&&style==='housing'?0:shutters[(N+j*3)%8]
    const a=t===6?(i+seed)%8:row
    bay(l,l+d,y,y+tall,a,t,t===6?.987:.51+r*.487)
    if(fire||short&&j>0)continue
    // Lintels and railings are actual projected parts, so shadows move with time.
    if(ground&&commercial){
     const tint=[0x903f30,0x436749,0x204265,0x8b7957,0x76372e,0x293a51,0xbb8751,0x3a6862][a]
     p.box(tint,x,tall*.625,.24,d-.086,.102,.512)
     p.box(0x514b42,l,1.773,.063,.106,3.539,.161)
     p.box(beige,x,.138,.177,d-.054,.18,.428)
     detail(true)
     for(let s of [-1,1])p.box(0xb0a998,x+s*d*.153,1.31,.067,.039,1.59,.118)
     p.box(0xe0ded2,x,tall*.627,.497,d-.076,.061,.066)
     detail(false)
    }else if(j===0&&stair){
     p.box(0x706c63,x,3.014,.576,2.78,.147,1.306)
     p.box(0xb6ae9e,x,.196,.241,2.517,.221,.537)
     p.box(0xa0998c,x,.107,.696,2.739,.137,.452)
     p.box(env.glowMat,x,2.913,.368,.523,.048,.147)
    }else if(j>0&&glazed&&front&&style==='housing'){
     p.box(beige,x,y+.427,.274,d-.279,.163,.64)
     detail(true)
     for(let k of [-1,1])p.box(white,x+k*(d*.5-.167),y+1.013,.282,.091,1.304,.613)
     for(let s=0;s<=8;s++)p.box(steel,x+(d-.422)*(s/8-.5),y+1.038,.579,.038,1.079,.033)
     p.box(coal,x,y+1.572,.576,d-.328,.056,.062)
     detail(false)
    }else if(j>0&&!stair&&style!=='terrace'&&style!=='public'&&N%3===(j%2+1)%3){
     detail(true)
     const u=x+.311*d
     p.box(0xb4b4a6,u,y+.586,.263,.83,.481,.416)
     p.box(0x64696b,u,y+.301,.276,.922,.069,.571)
     for(let c=-2;c<=2;c++)p.box(0x727673,u,y+.6+c*.079,.484,.719,.028,.024)
     detail(false)
    }
   }
   if(!short&&i%4===0&&style!=='terrace'){
    p.box(0x96958b,l+.184,floors*tall*.5,.086,.088,floors*tall,.091)
    detail(true)
    for(let j=0;j<floors;j++)p.box(0x616668,l+.184,.679+j*tall,.094,.116,.058,.118)
    detail(false)
   }
  }
  if(style==='public'){
   for(let i=-length/2;i<length/2;i+=d*2)p.box(beige,i,tall*floors*.5,.196,.27,tall*floors,.477)
   for(let j=1;j<floors;j++)p.box(0xbcb9ac,0,tall*j+.117,.118,length,.226,.367)
  }
  if(front&&B.setback<32){
   let D=min(max(1.1,B.setback-half-.54),4.583)
   p.tile('pave',0,.017,D*.5,length+.815,D)
  }
 }
 const cold=[0x474844,0x525356,0x60615f,0x60554a,0x555756,0x534f4e]
 const warm=[0x844d39,0x995944,0x874835,0x695043]
 for(let b of map.context){
  if(b.type==='gas'){petrol(kit,b,env);continue}
  if(b.type!=='city')continue
  const k=b.designIndex??b.sourceId,p=new Frame(kit,b.x,b.z,-b.angle*PI/180,env)
  const style=b.fabric,W=b.width,D=b.depth,F=b.floors,tall=style==='public'?3.755:style==='corner'?3.47:3.164
  const [u,v]=p.uv(...b.facing)
  const front=Math.abs(v/D)>Math.abs(u/W)?(v>0?0:2):(u>0?1:3)
  const half=(map.roads.find(r=>r.id===b.frontStreet)?.width||8)/2
  const palette=style==='housing'?[0,1,2,4,5,6,7]:style==='public'?[0,1,4,5,6]:[3,0,7,2,4,5,3,6]
  const row=style==='terrace'?4:palette[k%palette.length],h=F*tall
  if(style==='terrace')balcony(p,W,D,F,tall,k)
  for(let i=0;i<4;i++){
   const side=i%2===1,x=side?W/2*(i===1?1:-1):0,z=side?0:D/2*(i===0?1:-1)
   drawWall(p.sub(x,z,H*i),side?D:W,style,row,F,tall,half,k+i*11,front===i,side,b)
  }
  p.box(body[row],0,h-.047,0,W+.139,.243,D+.127)
  p.box(0x817e75,0,.146,0,W+.065,.279,D+.065)
  // Grey and red pitched roofs dominate the housing lanes. Other blocks have
  // a recessed service roof, lift room, rain parapet and condenser banks.
  const slope=b.oldQuarter&&D<30&&W>11||(style==='corner'||style==='lane'||style==='housing'&&k%5!==2)&&D<23&&W>10
  if(slope){
   const z=D/2+.29,rise=min(3.497,D*.153),tone=b.oldQuarter?(k%3?0x786c5e:0x786e66):k%7>4?warm[k%4]:cold[k%6]
   for(let s of [-1,1]){
    p.beam(tone,[0,h+.148,z*s],[0,h+rise,0],W+.714,.179)
    p.box(coal,0,h+.099,z*s,W+.753,.181,.162)
    for(let k of [-1,1]){
     const q=p.sub(k*W*.5,0)
     const coords=[[0,h+.08,0],[0,h+rise,0],[0,h+.08,z*s]]
     const g=new T.BufferGeometry()
     const vs=coords.map(([x,y,w])=>{let [u,v]=q.p(x,w);return [u,y,v]})
     if(k*s<0)vs.reverse()
     g.setAttribute('position',new T.Float32BufferAttribute(vs.flat(),3))
     kit.add(new T.Mesh(g,kit.mat(body[row])))
    }
    detail(true)
    for(let u=-W/2;u<W/2;u+=1.493)p.beam(0x4b4c48,[u,h+.243,z*s],[u,h+rise+.091,0],.037,.038)
    detail(false)
   }
   p.box(0x464642,0,h+rise+.104,0,W+.849,.197,.233)
   if(k%4===1)p.box(beige,W*.289,h+rise-.044,.093,1.823,1.347,1.831)
  }else{
   p.box(0x595b58,0,h+.161,0,W-.149,.217,D-.149)
   for(let s of [-1,1]){
    p.box(body[row],0,h+.323,s*D*.5,W+.112,.687,.183)
    p.box(body[row],s*W*.5,h+.323,0,.183,.687,D+.14)
   }
   const w=min(6.164,W*.316),d=min(4.657,D*.428)
   p.box(0xc7c3ba,W*.168,h+1.381,0,w,2.358,d)
   p.box(0x7f807b,W*.168,h+2.603,0,w+.297,.124,d+.271)
   if(style==='public')for(let i=-1;i<=1;i++){
    p.box(0xa6aaa6,-W*.217,h+.711,i*1.67,1.58,.91,1.446)
    p.cyl(coal,-W*.217,h+1.214,i*1.67,.581,.581,.107,10)
   }
  }
 }
 for(const a of tiles.values()){
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(a.pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2))
  if(runtime)g.setAttribute('color',new T.Float32BufferAttribute(a.colors,3))
  g.setIndex(a.indices);g.computeVertexNormals()
  kit.add(new T.Mesh(g,mat))
 }
}

// The forecourt sits beside the small eastern access, on a retained SinoBF
// roof footprint. The rear kiosk and actual pump islands are the only solids
// at walking level. The canopy remains passable in flight above the pumps.
function petrol(kit,b,env){
 const p=new Frame(kit,b.x,b.z,(90-b.angle)*PI/180+PI,env)
 const c=0xb13a2f,shade=0x333b3d
 b.collision=[]
 function cover(x,z,w,d,ymin,ymax){b.collision.push({poly:[[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]].map(v=>p.p(...v)),ymin,ymax})}
 p.tile('granite',0,.021,6.33,30.32,46.63)
 p.tile('pave',0,.042,-11.418,28.08,13.611)
 // Store at the edge of the city map. Keep the documented footprint,
 // fascia and canopy. The shop fitting and open sliding door are inferred.
 // All panels have backs. Cutting a window cannot erase the opposite wall.
 const pane=glazing(kit),light=tube(kit)
 function panel(x,z,w,d,y,h,paint){
  p.box(paint,x,y+h*.5,z,w,h,d)
 }
 panel(0,-10.923,19.86,8.726,.028,.056,0xbeb8a9)
 kit.grounds.push({poly:[[-9.93,-15.286],[-9.93,-6.56],[9.93,-6.56],[9.93,-15.286]].map(a=>p.p(...a)),height:.084})
 panel(0,-10.923,19.86,8.726,3.747,.216,white)
 panel(0,-15.166,19.85,.24,.079,3.668,0xe2ded1)
 for(const s of [-1,1]){
  panel(s*9.809,-10.887,.23,8.437,.079,3.668,0xbeb8a9)
  panel(s*8.905,-6.665,1.99,.226,.079,3.668,0xbeb8a9)
 }
 panel(0,-6.613,15.932,.242,3.191,.582,0x30454a)
 for(let i=-6;i<6;i++){
  const x=(i+.5)*1.314
  if(i===2||i===3)continue
  panel(x,-6.596,1.317,.19,.076,.55,0xbeb8a9)
  panel(x,-6.492,1.307,.053,.61,2.596,pane)
  panel(x,-6.464,1.316,.14,.594,.045,beige)
  panel(x,-6.449,1.318,.045,1.244,.053,0xddd6c2)
 }
 for(let i=-6;i<=6;i++)if(i!==3)
  panel(i*1.314,-6.315,.108,.179,.082,3.172,beige)
 for(const s of [-1,1]){
  const x=3.942+s*1.952
  panel(x,-6.782,1.243,.047,.109,2.412,pane)
  for(const j of [-1,1])panel(x+.599*j,-6.785,.061,.073,.085,2.462,0x566463)
  for(const y of [.091,1.216,2.485])panel(x,-6.784,1.247,.082,y,.066,0x405459)
  panel(x-.459*s,-6.725,.038,.052,.902,.63,0xc2bcb2)
 }
 panel(3.942,-6.512,2.578,.203,2.509,.148,0x33403e)
 panel(3.942,-6.502,2.566,.046,2.633,.567,pane)
 panel(3.942,-6.271,2.394,.228,2.635,.041,light)
 panel(3.942,-7.513,2.332,1.262,.084,.015,0x485557)
 // Low, double-sided shelving with alternating boxes and labelled packs. Small
 // goods are grouped into packs and the same materials are shared.
 const packs=[0x2d6262,0xddab4e,0xc8543e,0xe3dfbd,0x80a5a3,0xb7c36e]
 function shelf(x,z,span,rows){
  panel(x,z,span,.764,.084,.183,0x465457)
  for(const s of [-1,1])panel(x+s*(span*.5-.041),z,.071,.775,.138,rows*.364+.112,0xb7aa92)
  for(let j=0;j<rows;j++){
   const y=.264+j*.364
   panel(x,z,span,.761,y,.051,0xe6e3d7)
   const count=6,step=(span-.17)/count
   for(let i=0;i<count;i++){
    const t=i+j+Math.round(z+24)
    const px=x+(i-2.5)*step,h=.192+.032*(t%4)
    panel(px,z,step-.031,.618,y+.051,h,packs[t%packs.length])
    if(t%3!==0)for(const side of [-1,1])
     panel(px,z+side*.311,step*(t%2?.61:.87),.012,y+.055+h*.54,.056,t%3===1?0xf2e6c7:0x293641)
    if(t%2===0)
     panel(px,z,step-.019,.625,y+.051+h,.021,0xe4d9c3)
   }
  }
 }
 shelf(-5.617,-10.21,4.18,4)
 shelf(-.203,-10.21,3.17,3)
 shelf(-4.07,-13.531,4.42,5)
 shelf(1.418,-13.531,3.946,5)
 // Cash desk and terminal, with a gap to walk behind it.
 panel(6.879,-10.546,1.13,3.228,.084,.938,0x9f7959)
 panel(6.864,-10.546,1.282,3.31,1.017,.089,0xf1e7cc)
 panel(6.799,-10.035,.219,.196,1.106,.205,0x333b3d)
 panel(6.796,-10.035,.067,.516,1.262,.311,0x293136)
 panel(6.761,-10.035,.014,.462,1.291,.262,0x6fa79d)
 panel(6.492,-10.037,.331,.494,1.106,.057,0x2b3231)
 for(let i=0;i<4;i++)panel(6.392+i*.064,-10.045,.041,.403,1.163,.012,0x657373)
 panel(6.924,-11.512,.267,.28,1.106,.227,0x323b39)
 panel(6.918,-11.512,.113,.212,1.333,.027,0xd4d8c8)
 for(const x of [-6.1,-1.24,3.72,7.431])for(const z of [-8.7,-12.394])
  panel(x,z,1.592,.172,3.693,.058,light)
 p.box(0x464b4a,0,4.018,-10.923,20.08,.153,9.029)
 p.box(white,0,4.162,-10.923,20.17,.155,9.099)
 p.box(0x30454a,0,3.528,-6.077,15.87,.652,.244)
 p.mark('便利店',0,3.519,-5.918,3.466,.548,'#fffded')
 cover(0,-10.95,19.84,8.86,0,4.213)
 ;(kit.meshFootprints??=new WeakSet()).add(b.collision.at(-1).poly)
 p.box(0xa1a09c,0,6.72,4.191,20.089,.204,22.796)
 p.box(white,0,6.151,4.191,20.201,.986,22.849)
 p.box(c,0,6.32,4.191,20.225,.665,22.896)
 p.box(0x9a2927,0,6.069,4.197,20.241,.078,22.958)
 p.box(0xecbb49,0,5.943,4.197,20.292,.06,23.031)
 p.box(0x676868,0,6.879,4.192,19.829,.139,22.52)
 cover(0,4.19,20.24,22.88,5.62,6.96)
 for(let i of [-1,0,1])p.box(0x909592,5.184*i,6.974,4.18,.071,.12,22.482)
 p.mark('加 油 站',-5.214,6.334,15.689,4.991,.54,'#fff8df')
 p.mark('加 油 站',10.142,6.334,8.21,4.991,.54,'#fff8df',null,H)
 for(let x of [-4.924,4.924]){
  for(let v of [-1.682,8.259]){
   p.box(beige,x,2.931,v,.782,5.621,.798)
   p.box(coal,x,.638,v,.811,.996,.827)
   p.box(c,x,3.517,v,.797,.467,.819)
   p.box(0xe4ca54,x,3.041,v,.796,.075,.819)
   p.box(0xa6a398,x,.148,v,1.633,.256,5.885)
   cover(x,v,.851,.863,0,6.097)
   for(let j of [-1,1]){
    const z=v+j*1.677
    p.box(white,x,1.047,z,1.111,1.566,.627)
    p.box(c,x,1.831,z,1.184,.201,.697)
    p.box(0x465253,x,1.405,z,1.136,.647,.642)
    p.box(0xd6e7d4,x,1.497,z,.79,.192,.669)
    p.box(0x355642,x,1.497,z,.582,.094,.681)
    p.box(0xd2c7a7,x,.366,z,1.144,.124,.677)
    cover(x,z,1.164,.729,0,1.938)
    for(let k of [-1,1]){
     p.box(k>0?0x418073:0xbd973f,x+.628*k,1.353,z,.111,.551,.143)
     p.beam(shade,[x+k*.602,1.083,z],[x+k*.698,.433,z],.046,.048)
     p.cyl(0xc1a44a,x+.647*k,.696,z+j*.905,.053,.064,.937)
     p.cyl(0x383c3c,x+.647*k,.83,z+j*.905,.063,.069,.242)
    }
   }
   p.ao(x,v,5.496,8.639,.064)
  }
 }
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  p.box(env.glowMat,i*7.916,5.623,4.1+j*7.73,1.48,.081,.474)
  const [x,z]=p.p(i*7.916,4.1+j*7.73);kit.lamps.push(x,5.418,z)
 }
 for(let i=-1;i<=1;i++)p.arrow(i*8.293,18.243,.916,4.283,true,.063)
 p.box(0x666e6e,-11.464,2.966,19.431,.399,5.847,.376)
 p.box(0xdadbd5,-11.46,4.899,19.431,2.121,3.16,.38)
 p.box(c,-11.46,5.964,19.431,2.129,1.035,.433)
 p.mark('加油站',-11.446,5.973,19.666,1.91,.653,'#fffbe8')
 p.mark('92   95',-11.444,4.785,19.662,1.812,.702,'#7f231a')
 p.mark('出口  →',-11.444,3.885,19.662,1.842,.56,'#303c3b')
 p.obs(-11.46,19.431,.246,6.53)
}

