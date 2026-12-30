// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 03d99a74d06953ff
import * as T from './three.module.js'
import {campusWalkways} from './floorPlans.js'
import {gust} from './meadow.js'
import {rainTrees} from './camphor.js'
import {timberDeck} from './shore.js'
import {Water} from './Water.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
import {angle,gatePoint,rect,polygon,limits,flat,tex,projectedUV,raindrops} from './kit.js'
const {PI,sin,cos,atan2,hypot,max,min,abs,round,floor,ceil,sqrt}=Math,TAU=PI*2
function seeded(v){return ()=>{v=Math.imul(1664525,v)+1013904223|0;return (v>>>0)/4294967296}}
let random=seeded(40622)
function seg([x,z],[X,Z]){
 let L=hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L
 return {x,z,L,u,v,a:-atan2(v,u),at:(d,t=0)=>[x+u*d-v*t,z+v*d+u*t],distance:(p,q)=>{
 let dx=p-x,dz=q-z,t=max(0,min(L,dx*u+dz*v));return hypot(dx-t*u,dz-t*v)
 }}
}
function each(p,fn,closed=false){
 for(let i=0;i<p.length-(closed?0:1);i++){
  const l=seg(p[i],p[(i+1)%p.length]);if(l.L>.08)fn(l,i)
 }
}
function index(){
 const table=new Map()
 function at(x,z){return floor(x/32)*10000+floor(z/32)}
 return {add:(p,d,o)=>{
 let [x,z,X,Z]=limits(p)
 for(let i=floor((x-d)/32);i<=floor((X+d)/32);i++)
 for(let j=floor((z-d)/32);j<=floor((Z+d)/32);j++){
  let k=i*10000+j
  if(!table.has(k))table.set(k,[])
  table.get(k).push(o)
 }},near:(x,z)=>table.get(at(x,z))||[]}
}
// V13 at 100–102 s. Flush expansion joints, warm concrete, raised
// side walks, carved granite panels and a shallow deck crossing the lake.
function yangmingBridge(l,w,kit){
 const {box,batch,cyl,grounds,detail}=kit
 const span=l.L,W=w*.5,edge=3.348,n=12,dx=span/n
 const level=t=>.061+.135*sin(PI*max(0,min(1,t/span)))
 const ramp=t=>min(1,max(0,t/1.94),max(0,(span-t)/1.94))
 const y=(t,v)=>level(t)+(abs(v)>edge?.133*ramp(t):0)
 const stone=0x77756e,cast=0x89887f,seal=0x575752
 grounds.push({poly:[l.at(0,-W),l.at(span,-W),l.at(span,W),l.at(0,W)],height:(x,z)=>{
  const u=x-l.x,v=z-l.z
  return y(u*l.u+v*l.v,v*l.u-u*l.v)
 }})
 const bar=(m,t,v,h,L,H,d)=>{
  const [x,z]=l.at(t,v)
  box(m,x,h,z,L,H,d,l.a)
 }
 const blank=new T.BoxGeometry()
 const run=(m,v,lo,hi,L,H,d,mid)=>{
  const [x,z]=l.at(mid,v)
  batch(blank,m,x,(lo+hi)*.5,z,hypot(L,hi-lo),H,d,l.a,null,'',atan2(hi-lo,L))
 }
 for(let j=0;j<n;j++){
  const a=j*dx,b=a+dx,t=(a+b)*.5,lo=level(a),hi=level(b),L=dx+.004
  run('stone',0,lo-.283,hi-.283,L,.566,w-.047,t)
  run(0xe3b84d,0,lo+.008,hi+.008,L,.007,.128,t)
  for(const s of [-1,1]){
   const v=s*(W-.161),z=(edge+W)*s*.5
   const A=lo+.133*ramp(a),B=hi+.133*ramp(b)
   run('stone',z,A-.105,B-.105,L,.21,W-edge,t)
   run(0xaaa69c,s*(edge+.044),A-.085,B-.085,L-.011,.179,.089,t)
   run(0xe5b949,s*(edge-.188),lo+.008,hi+.008,L,.008,.114,t)
   for(const [k,h,d]of [[.214,.299,.195],[.075,.107,.263],[.392,.079,.219],[.848,.097,.179],[.907,.038,.153]]){
    run(k===.214?stone:cast,v,A+k,B+k,L,h,d,t)
   }
   for(const u of j===0?[a+.112,b-.112]:[b-.112]){
    const h=y(u,v)
    bar(stone,u,v,h+.531,.257,1.067,.263)
    for(const [k,l,q] of [[.06,.344,.122],[.148,.308,.066],[.887,.288,.074],[.992,.333,.086],[1.067,.29,.066],[1.117,.254,.042]])bar(cast,u,v,h+k,l,q,l)
    for(const side of [-1,1]){
     const x=u+.186*side
     if(x<.06||x>span-.06)continue
     bar(stone,x,v,h+.552,.116,.27,.174)
     bar(cast,x,v,h+.474,.172,.101,.199)
    }
   }
   const top=y(t,v)
   bar(stone,t,v,top+.622,.183,.41,.181)
   for(const dir of [-1,1]){
    detail(true)
    const U=t+dir*.138
    bar(cast,U,v,top+.465,.169,.102,.183)
    bar(cast,U,v,top+.762,.143,.109,.185)
    bar(seal,t+dir*.101,v,top+.598,.045,.092,.192)
    for(let i=0;i<6;i++){
     const x=U+dir*.081*cos(i*.44-.48),h=top+.643+.078*sin(i*.44-.48)
     bar(stone,x,v,h,.05,.046,.167)
    }
    const fac=v+s*.098
    bar(0x63625e,t+dir*.516,fac,top+.215,.644,.154,.016)
    bar(cast,t+dir*.516,fac+.009*s,top+.215,.597,.117,.011)
    detail(false)
   }
   if(j%2===0){
    const [x,z]=l.at(t,s*(edge+.024))
    cyl(0x464944,x,level(t)+.052,z,.031,.031,.058,7)
   }
  }
 }
 for(const t of [.038,span-.038]){
  bar(0x454545,t,0,level(t)+.009,.087,.012,w-.344)
 }
 // Near-water reflection of short granite-faced spans.
 for(const t of [3.942,span-3.942]){
  const [x,z]=l.at(t,0)
  box('stone',x,-.599,z,.74,1.129,w+.09,l.a)
 }
}
// Riverfront profiles seen from the southeast in SCHOOL4. Both endpoints are
// kept on the mapped centrelines. Elevations approximate the photographed rise.
function featureCrossing(l,w,road,kit,beacon){
 const tall=road.id==='HX-BRIDGE-E',modern=road.id==='HD-CHUANXIN'
 if(!tall&&!modern)return false
 const {add,mat,box,grounds,detail,cyl}=kit,L=l.L
 const height=t=>{
  const k=max(0,min(1,t/L)),s=sin(PI*k),r=min(1,min(k,1-k)/.366)
  return .085+(tall?3.91*s:2.94*r*r*(3-2*r)+.233*s)
 }
 const shell=(list,centre,width,m)=>{
  let face=new T.Shape(list.map(([x,y])=>new T.Vector2(x,y)))
  let g=new T.ExtrudeGeometry(face,{depth:width,steps:1,bevelEnabled:false})
  g.translate(0,0,centre-width*.5).rotateY(l.a).translate(l.x,0,l.z)
  add(new T.Mesh(g,mat(m)))
 }
 function beam(m,t,u,y,h,side,thick,wide){
  const [x,z]=l.at((t+u)*.5,side)
  let g=new T.BoxGeometry(hypot(u-t,h-y)+.008,thick,wide)
  g.rotateZ(atan2(h-y,u-t)).rotateY(l.a).translate(x,.5*(h+y),z)
  add(new T.Mesh(g,mat(m)))
 }
 function pier(m,t,y,s,a,h,b){
  const [x,z]=l.at(t,s)
  box(m,x,y,z,a,h,b,l.a)
 }
 const poly=[l.at(0,-w/2),l.at(L,-w/2),l.at(L,w/2),l.at(0,w/2)]
 grounds.push({poly,height:(x,z)=>height((x-l.x)*l.u+(z-l.z)*l.v),id:road.id,kind:'river'})
 const n=ceil(L/(tall?2.01:2.61)),pitch=L/n
 const ix=Array.from({length:n+1},(_,i)=>i*pitch)
 if(tall){
  // Masonry wall, central segmental vault and two smaller lateral arches.
  const opening=[[.267,.076,1.878],[.5,.115,3.082],[.733,.076,1.878]]
  let outline=[[0,-.32]]
  for(let [p,r,h] of opening){
   const arc=(theta,rim=0)=>[p*L-(r*L+rim)*cos(theta),-.32+(h+.32+rim)*sin(theta)]
   for(let i=0;i<=38;i++)outline.push(arc(i*PI/38))
   for(let k=0;k<23;k++){
    const a=(k+.013)*PI/23,b=(k+.987)*PI/23
    for(let s of [-1,1]){
     shell([arc(a),arc(b),arc(b,.425),arc(a,.425)],s*(w/2-.143),.175,k%4===2?'granite':'stone')
    }
   }
  }
  outline.push([L,-.32],...ix.map(t=>[t,height(t)-.226]).reverse())
  shell(outline,0,w-.38,'granite')
  for(let j=0;j<n;j++){
   const a=ix[j],b=ix[j+1],h=height(a),k=height(b)
   beam('pave',a,b,h-.121,k-.121,0,.253,w)
   for(let s of [-1,1]){
    const z=s*(w/2-.16)
    beam('stone',a,b,h-.204,k-.204,z,.154,.49)
    beam(0x65625d,a,b,h-.343,k-.343,z,.091,.425)
    beam('stone',a,b,h+.37,k+.37,z,.72,.225)
    beam('granite',a,b,h+.11,k+.11,z,.192,.321)
    beam('stone',a,b,h+.793,k+.793,z,.135,.292)
    if(j===n-1){
     pier('stone',b,k+.528,z,.326,1.095,.338)
     pier('granite',b,k+1.093,z,.355,.105,.365)
    }
    pier('stone',a,h+.518,z,.326,1.086,.337)
    pier('granite',a,h+1.09,z,.357,.104,.365)
    pier(0xc1c1ba,a,h+1.161,z,.274,.066,.288)
    detail(true)
    for(let v of [-.118,.118])beam(0x898b87,a+.219,b-.219,h+.421+(k-h)*.11,k+.421-(k-h)*.11,z+v,.332,.025)
    for(let v of [-.138,.138])beam('granite',a+.279,b-.279,h+.433+(k-h)*.138,k+.433-(k-h)*.138,z+v,.255,.029)
    detail(false)
   }
   if(j%2===0)pier(0x77796f,a,h+.01,0,.018,.012,w-.56)
  }
 }else{
  // Shallow plate girders, twin hammerhead piers and a diagonal metal railing.
  const amber=new T.MeshStandardMaterial({color:0xa89e89,roughness:.72,metalness:.11})
  amber.name='传信桥腹板'
  amber.onBeforeCompile=s=>{
   s.uniforms.sunset=kit.darkness
   s.fragmentShader='uniform float sunset;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=vec3(1.,.435,.037)*sunset*1.17;`)
  }
  const nav=new T.MeshStandardMaterial({color:0x4d8461,emissive:0x24e069,emissiveIntensity:1.36})
  nav.name='桥墩绿灯'
  for(let u of [.275,.725]){
   const t=u*L,h=height(t)
   pier('granite',t,.19,0,2.03,.69,w*.886)
   pier('concrete',t,.65,0,1.71,1.43,w*.814)
   pier('stone',t,1.15,0,2.293,.36,w*.894)
   for(let s of [-1,1]){
    const v=s*(w/2-.095)
    pier(0x343731,t,h-1.01,v,.442,.835,.131)
    for(let y of [-.817,-1.174])pier(nav,t,h+y,v+s*.077,.194,.207,.066)
   }
  }
  const dep=t=>.687+.682*max(0,1-min(abs(t-L*.275),abs(t-L*.725))/10)**2
  for(let i=0;i<n;i++){
   const a=ix[i],b=ix[i+1],h=height(a),k=height(b)
   beam('pave',a,b,h-.134,k-.134,0,.268,w+.06)
   beam('concrete',a,b,h-.453,k-.453,0,.468,w*.84)
   for(let s of [-1,1]){
    const z=s*(w*.5-.163)
    shell([[a,h-.269],[b,k-.269],[b,k-.18-dep(b)],[a,h-.18-dep(a)]],z,.228,amber)
    beam('metal',a,b,h-.16-dep(a),k-.16-dep(b),z,.066,.297)
    beam(beacon,a,b,h-.316,k-.316,z+s*.137,.066,.032)
    beam(0x424544,a,b,h+.197,k+.197,z,.071,.083)
    beam(0x3f4443,a,b,h+1.058,k+1.058,z,.079,.093)
    beam(0x82755b,a,b,h+.966,k+.966,z,.031,.048)
    beam(0x6d6a60,a,b,h+.058,k+.058,z,.133,.358)
    const node=(t,y)=>{
     pier(0x4a4742,t,y+.575,z,.109,1.11,.112)
     pier('metal',t,y+.147,z,.192,.236,.215)
     pier(0x9c937c,t,y+1.137,z,.142,.046,.139)
    }
    node(a,h);if(i===n-1)node(b,k)
    detail(true)
    for(let j=0;j<4;j++){
     let left=a+j*pitch*.25,right=left+pitch*.25,d=height(left),e=height(right)
     beam(0x555754,left,right,d+.207,e+.949,z-.018,.034,.033)
     beam(0x555754,left,right,d+.949,e+.207,z+.018,.034,.033)
     if(j)pier(0x484c47,left,d+.585,z,.027,.793,.039)
    }
    detail(false)
   }
   if(i%4===0)pier(0x6f726f,a,h+.006,0,.025,.009,w-.36)
  }
  for(let s of [-1,1]){
   const h=height(L*.5)-.683
   pier(amber,L*.5,h,s*(w/2-.023),15.4,1.031,.192)
   let [x,z]=l.at(L*.5,s*(w/2+.09))
   kit.label('绍 兴 大 学',x,h,z,8.8,.823,l.a+(s<0?PI:0),'#451e17')
  }
 }
 return true
}
function normalMap(){
 const n=256,b=new Uint8Array(n*n*4),rng=seeded(343)
 const waves=Array.from({length:50},()=>[round(rng()*50-25),round(rng()*60-30),rng()*TAU])
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let a=0,c=0
  for(let [u,v,t] of waves){const s=sin((i*u+j*v)*TAU/n+t);a+=s*u*.004;c+=s*v*.004}
  let l=hypot(a,c,1),k=(i+j*n)*4;b[k]=128+126*a/l;b[k+1]=128+126*c/l;b[k+2]=128+126/l;b[k+3]=255
 }
 const m=new T.DataTexture(b,n,n);m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true;m.minFilter=T.LinearMipMapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true;return m
}
function surface(areas,kit){
 let shapes=areas.map(({poly})=>new T.ShapeGeometry(new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z)))))
 let lake=new Water(mergeGeometries(shapes),{textureWidth:768,textureHeight:768,waterNormals:normalMap(),waterColor:0x345f5e,sunColor:0xfff4e2,distortionScale:.76,fog:true,clipBias:.0005})
 lake.rotation.x=-PI/2;lake.position.y=.009;lake.material.uniforms.size.value=1.57
 lake.material.fragmentShader=lake.material.fragmentShader.replace('vec3( 0.1 ) + reflectionSample','vec3( 0.008 ) + reflectionSample').replace('float rf0 = 0.3;', 'float rf0 = 0.44;')
 lake.name='湖河 · 共享一次反射';kit.scene.add(lake)
 lake.renderOrder=-20
 const uni=lake.material.uniforms
 kit.surfaceMatrix.value=uni.textureMatrix.value
 kit.projection.sxMirrorInv.value=lake.mirrorDepthRow
 lake.shift=kit.projection.sxMirrorShift.value
 Object.assign(uni,kit.projection)
 uni.sxRain=kit.rain
 lake.material.fragmentShader='uniform float sxRain;\n'+raindrops+projectedUV+lake.material.fragmentShader.replace('mirrorCoord.xy / mirrorCoord.w + distortion','projectReflection(mirrorCoord) + distortion')
 lake.material.fragmentShader=lake.material.fragmentShader.replace('vec3 diffuseLight = vec3(0.0);',`
    // The two sheltered banks receive a much shorter fetch than the lake.
    vec2 court=abs(worldPosition.xz-vec2(108.,-295.));
    float lee=(1.-smoothstep(27.,83.,court.x))*(1.-smoothstep(15.,25.,court.y));
    surfaceNormal=normalize(mix(surfaceNormal,vec3(0.,1.,0.),lee*(.778-.147*sxRain)));
    vec2 drops=vec2(0.);
    float reach=1.-smoothstep(8.,23.,distance(eye,worldPosition.xyz));
    if(sxRain>.5&&reach>.0){
      drops=surfaceRain(worldPosition.xz,time*.787)*reach;
      surfaceNormal=normalize(surfaceNormal+vec3(drops.x,0.,drops.y)*.152);
    }
    vec3 diffuseLight = vec3(0.0);`)
  .replace('1.0 / distance','1.0 / max(2.1,distance)')
  .replace('vec3 outgoingLight = albedo;','vec3 outgoingLight = albedo+vec3(.042,.069,.091)*length(drops);')
 const draw=lake.onBeforeRender
 lake.onBeforeRender=function(...args){
  if(this.refresh){
   kit.reflection.value=null;kit.projection.sxMirrorDepth.value=null;kit.reflecting.value=1
   const skip=[]
   if(!this.full)for(let {m,d,tag} of kit.levels){
    if(m.visible&&((d&&tag!=='bloom.tulip')||tag==='fringe')){m.visible=false;skip.push(m)}
   }
   try{lake.shift.set(0,0,0,0);draw.apply(this,args);this.refresh=false}
   finally{
    for(let m of skip)m.visible=true
    kit.reflection.value=uni.mirrorSampler.value;kit.projection.sxMirrorDepth.value=lake.mirrorDepth;kit.reflecting.value=0
   }
  }
 }
 return lake
}
function treeGeometry(near,ratio,dx,dz){
 let p=[],uv=[],indices=[]
 const name=ratio===.971?'tree_small_02':ratio===.774?'jacaranda_tree':''
 function slice(i,j,h){
  // Keep all four texture directions aligned at the trunk and canopy.
  // Distant shrubs and horizontal slices remain single quads.
  const cuts=[0]
  if(j!==2&&name){
   for(let [v]of pruning[name]){
    if(!near&&v!==0&&v!==.09&&v!==.318)continue
    const t=v-ratio/2+.511
    if(t>.002&&t<.998)cuts.push(t)
   }
  }
  cuts.push(1)
  for(let n=0;n<cuts.length;n++){
   const b=cuts[n],v=b-.5
   let k=p.length/3
   for(let a of [0,1]){
    let u=a-.5
    let [x,y,z]=[[u,v,h],[h,v,-u],[u,h,-v]][j]
    p.push(x+dx,streetCrown(name,y+ratio/2-.011),z+dz)
    uv.push(((i%4)+.004+.992*a)/4,(floor(i/4)+.004+.992*b)/4)
   }
   if(n)indices.push(k-2,k-1,k+1,k-2,k+1,k)
  }
 }
 if(near)for(let i=0;i<12;i++)slice(i,floor(i/4),.375-(i%4)*.25)
 else for(let j=0;j<3;j++)slice(12+j,j,0)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 return g
}
// Preserve the measured top of the crown and its branch junctions while
// lengthening the lower trunk in the two street-tree families. The low
// and close meshes must agree at every cut in the vertical profile.
const pruning={
 tree_small_02:[[0,0],[.16,.256],[.318,.467],[.69,.738],[.971,.971]],
 jacaranda_tree:[[0,0],[.012,.021],[.044,.206],[.09,.337],[.28,.443],[.774,.774]]
}
export function streetCrown(name,y,radialDistance=0){
 const profile=pruning[name]
 if(!profile||y<=0)return y
 if(name==='jacaranda_tree'&&y<.28&&radialDistance>.08){
  // Low lateral shoots should rise with the bough, not stretch like bark.
  const x=Math.min(1,(radialDistance-.08)/.046),mix=x*x*(3-2*x)
  return streetCrown(name,y,0)*(1.-mix)+(.329+.114*y/.28)*mix
 }
 for(let i=1;i<profile.length;i++){
  const [p,w]=profile[i-1],[q,v]=profile[i]
  if(y<=q)return w+(y-p)*(v-w)/(q-p)
 }
 return y
}
function foliage(kit){
 kit.forestPoints=[]
 const spine=rainTrees(kit)
 const types=[['tree_small_02',.971,.032,.163],['jacaranda_tree',.774,-.028,-.015],['shrub_02',.611,0,0],['grass_medium_02',.504,0,0]].map(([id,h,x,z])=>{
  const m=new T.MeshLambertMaterial({map:tex(id+'.webp',true),side:T.DoubleSide,alphaTest:.31,color:0xffffff})
  m.name=id
  // Both camera and depth programs use the same displacement, including
  // when near meshes are replaced by their sectional foliage slices.
  const small=id==='shrub_02'||id==='grass_medium_02'
  function move(s){
   gust(s,kit)
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 root=instanceMatrix[3].xyz;
    vec3 tip=(instanceMatrix*vec4(position,1.)).xyz;
    float elev=smoothstep(${small?'.012,.545':'.124,.856'},position.y);
    float sway=clamp(length(instanceMatrix[1].xyz)*${small?'.041':'.007'},.016,.093);
    vec2 shift=campusWind(tip)*elev*sway;
    transformed.x+=dot(shift,instanceMatrix[0].xz)/max(.012,dot(instanceMatrix[0].xz,instanceMatrix[0].xz));
    transformed.z+=dot(shift,instanceMatrix[2].xz)/max(.012,dot(instanceMatrix[2].xz,instanceMatrix[2].xz));
   `)
  }
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest,side:T.DoubleSide})
  depth.onBeforeCompile=move;depth.customProgramCacheKey=()=>'sliced-depth-'+small
  m.userData.depth=depth
  m.customProgramCacheKey=()=>'sliced-foliage-'+small
  m.onBeforeCompile=s=>{
   move(s)
   s.uniforms.snowfall=kit.snow
   s.vertexShader='varying float canopy,alignment,highSlope;\n'+s.vertexShader.replace('#include <project_vertex>',`
    canopy=smoothstep(.14,.85,position.y);
    vec3 nd=mat3(instanceMatrix)*normal;
    vec3 viewRay=cameraPosition-root-vec3(0.,.57*length(instanceMatrix[1].xyz),0.);
    float viewDot=abs(dot(normalize(nd),normalize(viewRay)));
  alignment=abs(normal.y)>.5?smoothstep(.312,.618,viewDot):smoothstep(.185,.413,viewDot);
  highSlope=step(.412,root.y)*step(420.,root.z);
    #include <project_vertex>`)
   s.fragmentShader='uniform float snowfall; varying float canopy,alignment,highSlope;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.a*=alignment;
    diffuseColor.rgb *= 1.76*mix(vec3(1.),vec3(.897,1.108,1.817),highSlope);
    float leaves=smoothstep(.05,.25,diffuseColor.g)*.69+canopy*.33;
  leaves*=1.-highSlope*.207;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.93,.95),snowfall*leaves);`).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal=normalize(normal*.27+mat3(viewMatrix)*vec3(0.,1.,0.));`)
  }
  return {m,a:treeGeometry(true,h,x,z),b:treeGeometry(false,h,x,z),h}
 })
 const place=(i,x,z,height,tint,a=random()*TAU,y=0)=>{
  let {m,h,a:g,b:f}=types[i],d=height/h,w=d*(.88+random()*.29)
  if(i<2&&x>=-61&&x<219&&Math.abs(z+222)<11.26&&Math.abs(z+222)>6.1){
   spine(x,z,height,a,y)
   return
  }
  // Minimum branch clearance in the walkable street grid. Keep the same
  // horizontal extent and the same planting stream for shrubs and trees.
  if(i<2&&x>=-570&&x<=670&&z>=-866&&z<=1200)d=Math.max(d,i===0?4.714:6.151)
  if(i===3)w*=.594
  if(i===2){
   w*=.767
   tint=new T.Color(tint).multiply(new T.Color(.63,.931,.64)).getHex()
  }
  if(i<2&&y>.412&&z>420&&(x< -50||x>204)){
   // Preserve street clearance and the original branch sampling elsewhere.
   // Temper the amber accent on these evergreen slopes.
   w*=1.129
   const mask=sin(x*.291+z*.133)+cos(z*.14-x*.108)
   tint=mask<-.68?0xdef7ef:mask<.07?0xeaffec:mask<.76?0xfffed9:0xf3fff5
   kit.forestPoints.push([x,z,w/1.129])
  }
  // Prune only across the south teaching arc. Preserve height and the
  // spread along the facade. Both LODs, the detailed bark and the shadow
  // inherit this one planting matrix. No global wind or shader changes.
  let depth=w
  if(i<2&&z>353&&z<359&&x> -233&&x< -201){
   if(abs(x+231.75)<.02&&abs(z-357.875)<.02){a=3.578;depth*=.685}
   if(abs(x+222.41)<.02&&abs(z-354.54)<.02){a=3.403;depth*=.635}
   if(abs(x+201.878)<.02&&abs(z-353.753)<.02)a=0
  }
  // East bridge to the adjacent teaching wing, same treatment.
  if(i===1&&abs(x+175.148)<.02&&abs(z-404.456)<.02){a=PI/2;depth*=.73}
  kit.batch(g,m,x,y,z,w,d,depth,a,tint,'treenear')
  kit.batch(f,m,x,y,z,w,d,depth,a,tint,'treefar')
 }
 place.bank=types[3];place.spine=spine;return place
}
function glow(){
 let c=document.createElement('canvas');c.width=c.height=128
 let cx=c.getContext('2d'),g=cx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.48)');g.addColorStop(1,'rgba(255,255,255,0)')
 cx.fillStyle=g;cx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
export function landscape(map,kit,plans){
 random=seeded(40622)
 let {box,batch,cyl,scene,add,mat,grounds,obstacles,lamps,detail}=kit
 const quad=new T.PlaneGeometry(1,1).rotateX(-PI/2),grass=new T.Mesh(new T.PlaneGeometry(1,1,180,180).rotateX(-PI/2),mat('grass'))
 grass.scale.set(9000,1,9000);grass.position.y=-.048;grass.receiveShadow=true;scene.add(grass)
 const dot=glow(),shade=new T.MeshBasicMaterial({map:dot,color:0x211f18,transparent:true,depthWrite:false,opacity:.57})
 const spill=new T.MeshBasicMaterial({map:dot,color:0xffb668,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})
 const glowMat=new T.MeshStandardMaterial({color:0xf1eeda,emissive:0xffb35d,emissiveIntensity:0})
 function ao(x,z,w,d,y=.048,a=0){batch(quad,shade,x,y,z,w,1,d,a,null,'noshadow')}
 const blocks=index(),network=index(),used=index()
 for(let b of [...map.buildings,...map.fields,...map.water,...(map.context||[])]){
  let p=b.grove||b.poly; if(!p?.length)continue
  let edges=[];each(p,l=>edges.push(l),true);blocks.add(p,8,{p,edges})
 }
 const inBlock=(x,z,r=0)=>blocks.near(x,z).some(({p,edges})=>polygon(p,x,z)||r&&edges.some(l=>l.distance(x,z)<r))
 const inRoad=(x,z,r=0,ignore=null)=>network.near(x,z).some(({l,w})=>l!==ignore&&l.distance(x,z)<w/2+r)
 const reserve=(x,z,r)=>used.add([[x,z]],r+9,{x,z,r})
 const clear=(x,z,r)=>!used.near(x,z).some(o=>hypot(o.x-x,o.z-z)<o.r+r)
 // Allow fixed planting at the base of the hall; no trees, parking or loose
 // furnishings on the inclined lawn or its principal sightlines.
 const lecture=(x,z,r=0)=>hypot(x-108,z+110)<39.8+r ||
    (z<-125&&z>-204&&abs(x-108)<(z<-169?26.4:35.1)+r) || (z>-101&&z<-65&&abs(x-108)<39.5)
 // Elevated galleries remain walkable below. Keep vegetation and poles
 // clear of the soffit, without classifying the passage as a building.
 for(const b of map.buildings)if(Array.isArray(b.collision))for(const q of b.collision){
  if(!q.link)continue
  const [a,t,,u]=q.poly,w=hypot(t[0]-a[0],t[1]-a[1]),d=hypot(u[0]-a[0],u[1]-a[1])
  const n=Math.max(1,Math.ceil(w/1.3))
  for(let k=0;k<=n;k++)reserve((u[0]+a[0])*.5+(t[0]-a[0])*k/n,(u[1]+a[1])*.5+(t[1]-a[1])*k/n,d*.5+.3)
 }
 const lines=[]
 for(let road of map.roads)each(road.points,l=>{
  let w=road.width||4,obj={l,w,road}
  network.add([l.at(0),l.at(l.L)],w/2+9,obj);lines.push(obj)
 })
 let pools=map.water.slice()
 const cut=(l)=>Math.abs(l.x-670)<.05&&Math.abs(l.u)<.001||Math.abs(l.z+866)<.05&&Math.abs(l.v)<.001||Math.abs(l.x+l.u*l.L*.5+427.07)<.1&&Math.abs(l.z+l.v*l.L*.5+811.91)<.1
 const onDeck=(x,z)=>network.near(x,z).some(({l,w,road})=>(road.bridge||road.type==='bridge')&&l.distance(x,z)<w*.5+.94)
 // Quay edges, moorings and bridge stairs share the ARCH11 outline.
 const inCourt=(x,z,r=0)=>abs(x-108)<33+r&&z< -266.23+r&&z> -343.17-r
 const courtBank=(x,z)=>x>72.66&&x<143.34&&z< -282.4&&z> -318.24
 for(let water of pools){
  each(water.poly,l=>{
   if(cut(l))return
   if(water.id==='FZJ'&&hypot(l.x-340.1,l.z+224.17)<12.04&&hypot(l.x+l.L*l.u-340.1,l.z+l.L*l.v+224.17)<12.04)return
   const n=ceil(l.L/.62),d=l.L/n
   let from=0
   for(let i=0;i<=n;i++){
    if(i<n&&!onDeck(...l.at((i+.5)*d))&&!courtBank(...l.at((i+.5)*d)))continue
    if(i>from){
     const [x,z]=l.at((from+i)*d*.5),w=(i-from)*d+.075
     box('stone',x,.068,z,w,.34,.63,l.a)
     box(0xaea99c,x,.275,z,w,.097,.71,l.a)
     if(water.id==='FZJ'&&x>157&&x<322&&z>-589&&z<-264&&w>.54){
      // Amber trim, stone bollards and draped chains visible in the dusk panorama.
      box(glowMat,x,.165,z,w,.061,.653,l.a)
      const parts=max(1,round(w/3.12)),stride=w/parts
      for(let j=0;j<parts;j++){
       const a=from*d+j*stride,b=a+stride
       const [X,Z]=l.at(a+.12)
       box(0x645e53,X,.615,Z,.201,.73,.198,l.a)
       box(0x7a7668,X,1.001,Z,.231,.067,.225,l.a)
       if(j%3===0)box(glowMat,X,.703,Z,.096,.428,.211,l.a)
       if(j===parts-1)continue
       detail(true)
       for(let m=0;m<5;m++){
        const left=m/5,right=(m+1)/5
        const start=.839-.297*sin(PI*left),end=.839-.297*sin(PI*right)
        const [u,v]=l.at(a+.12+(left+right)*.5*stride)
        const g=new T.BoxGeometry(hypot(stride/5,end-start)+.007,.027,.025)
        g.rotateZ(atan2(end-start,stride/5)).rotateY(l.a).translate(u,(start+end)*.5,v)
        add(new T.Mesh(g,mat(0x363635)))
       }
       detail(false)
      }
     }
    }
    from=i+1
   }
  },true)
 }
 for(let [x,y,z,h] of kit.hillTrees||[])reserve(x,z,h*.3)
 const tree=foliage(kit)
 const bankDeck=lines.find(o=>o.road.id==='NS-YM-DECK')?.l
 kit.bankWillows=[]
 if(bankDeck){
  // Reserve a planted strip along the inland side of the rail. The willow
  // crowns overhang the deck, with trunk centres clear of the walkway.
  const rng=seeded(37845)
  for(let t=4;t<bankDeck.L-2;t+=6.2+rng()*2.66){
   const [x,z]=bankDeck.at(t,-(4.1+rng()*1.08))
   if(!inBlock(x,z,1.05)&&!inRoad(x,z,.82)&&clear(x,z,1.46)){
    reserve(x,z,3.23);kit.bankWillows.push([x,z])
   }
  }
 }
 if(map.buildings.some(b=>b.id==='HX-STAGE')){
  const restore=random
  random=seeded(2405410)
  for(let s of [-1,1]){
   // UAD south elevation and 2025 aerial: two raised, planted islands.
   // Recessed stone tubs and the low waterline planting on the north side.
   // Keep this distribution isolated from the tall court trees.
   const gen=random
   random=seeded(499347+s)
   for(const [x,z,y] of [[7.181,-242.113,.467],[7.181,-370.387,.467],[7.21,-270.298,.418]]){
    for(let j=-1;j<=1;j++)for(let k=-2;k<=2;k++){
     tree(2,108+x*s+j*.381,z+k*.408,.653+random()*.202,random()>.5?0xbdd3a1:0xc9dfab,undefined,y)
    }
   }
   for(let j=0;j<19;j++){
    const x=108+s*(6.419+j*.433),z=(j<8?-308.67:-305.5)+random()*.391
    tree(3,x,z,.612+random()*.643,random()>.54?0xdad487:0xb4c68c,undefined,-.095)
   }
   random=gen
   const planter=108+s*15.348
   tree(s<0?0:1,planter,-236.345,s<0?12.486:11.258,0xc2d6ae,undefined,.514)
   for(let k=-5;k<=5;k++)for(const row of [-1,0,1]){
    tree(2,planter+k*.478,-236.345+row*.791,.772+random()*.26,k%3?0xb3ce84:0xd7d8ab,random()*TAU,.545)
   }
   for(const [dx,dz,length,y] of [[16.728,-284.368,4.14,1.604],[6.283,-287.612,3.12,1.604],
    [16.572,-330.117,4.534,.515],[21.978,-331.477,3.133,.52],[19.968,-338.651,6.041,.522]]){
    const n=ceil(length/.433)
    for(let j=0;j<n;j++){
     const x=108+s*(dx+length*((j+.5)/n-.5)),t=y>.754?.744:.878
     tree(2,x,dz,t+random()*.214,j%2?0xb9d386:0xe1e8b4,random()*TAU,y-.164)
    }
   }
   for(const [x,z,h,t]of [[16.58,-330.435,8.513,1],[21.839,-331.633,7.928,0],[19.367,-338.577,5.95,1]]){
    const v=108+s*x
    tree(t,v,z,h,0xcde9bd,undefined,.199)
   }
  }
  random=restore
 }
 const sight=map.places.map(p=>{let s=seg([p.x,p.z],[p.tx,p.tz]);return seg([p.x,p.z],s.at(min(s.L,29)))})
 // Reserve sightlines and align short entrance paths with the rendered façades.
 sight.push(seg([78,-268],[78,-306]),seg([106,-175],[108,-138]))
 const apron=[],sidewalks=[],entries=[],wallRuns=[],curbs=[]
 for(let wall of map.walls||[])each(wall.points,l=>wallRuns.push(l))
 const linkClear=(line,r=1.24)=>{
  for(let t=0;t<=line.L+.42;t+=.64){
   const [x,z]=line.at(min(line.L,t))
   if(inBlock(x,z,r)||kit.heightAt?.(x,z)>.039||wallRuns.some(w=>w.distance(x,z)<r+.15))return false
  }
  return true
 }
 // Keep the southern service approach to the teaching block clear too.
 // It links the rear canopy with the path outside the original administration building.
 sight.push(seg([256,-165.8],[256,-144]))
 for(let b of map.buildings){
  const f=b.approach||b.porch
  if(!f||b.id.startsWith('HX-LIB-'))continue
  const a=sin(f.a),v=cos(f.a),w=min(5.2,max(2.5,f.w*.78))
  const pt=t=>[f.x+a*t,f.z+v*t]
  let d=2
  while(d<24&&!inRoad(...pt(d),.04)&&!inBlock(...pt(d+.53)))d+=.47
  sight.push(seg(pt(.2),pt(22)))
  const row={id:'porch-'+b.id,width:min(2.54,w),points:[pt(.72)],name:'',type:'path',source:'estimated',approach:true}
  if(d<23&&d>2.5&&inRoad(...pt(d),.39)){
   apron.push({f,w,d,pt});row.points.push(pt(d));entries.push(row)
  }else if(d>2.45){
   const dist=min(d-.26,4.96),A=pt(dist)
   apron.push({f,w,d:dist+w*.35,pt})
   let best=99,walk
   // Try the normal, then go around a corner of the intervening wing.
   const tryTurn=(turn,axis=0)=>{
    const p=axis?[A[0]+a*turn,A[1]+v*turn]:[A[0]+v*turn,A[1]-a*turn]
    const cross=turn?seg(A,p):null
    if(cross&&(!linkClear(cross)||cross.L>best))return
    for(let {l,road} of lines){
     if(road.bridge||road.type==='bridge'||l.distance(...p)>min(73,best-abs(turn)))continue
     let run=min(l.L,max(0,(p[0]-l.x)*l.u+(p[1]-l.z)*l.v))
     for(let delta of [0,7,-7,16,-16]){
      const at=run+delta
      if(at<0||at>l.L)continue
      const q=seg(p,l.at(at))
      if(q.L<.08)continue
      let score=q.L+(turn?abs(turn)+3.1:0)+4*(1-abs(q.u*a+q.v*v))+(road.type==='street'?15:0)
      if(score>=best||!linkClear(q))continue
      best=score;walk=cross?[cross,q]:[q]
     }
    }
   }
   tryTurn(0)
   if(!walk||best>29)for(let t of [6,11,16,21,26,31,36,42]){
    if(t>best-4)break
    tryTurn(t);tryTurn(-t);if(t<16)tryTurn(t,1)
   }
   if(walk){
    row.points.push(A)
    for(let l of walk){
     row.points.push(l.at(l.L));sidewalks.push({l,w:row.width,road:row})
    }
    entries.push(row)
   }else console.info('Short forecourt only',b.id)
  }
 }
 // The estimated approaches are available to the atlas and route costing;
 // the source polylines are left as supplied in the map file.
 map.roads.push(...entries)
 console.info('Porch connections',entries.length)

 for(const obj of sidewalks){
  const {l,w}=obj
  network.add([l.at(0),l.at(l.L)],w/2+4,obj)
 }
 const shopLane=(x,z,r)=>x>18-r&&x<253+r&&z>871-r&&z<898+r||x>28-r&&x<70+r&&(z>916-r&&z<928+r||z>828-r&&z<844+r)||x>130-r&&x<166+r&&z>914-r&&z<929+r
 const entryKeep=(x,z,r)=>{
  if(abs(x+49)>88||abs(z-23)>88)return false
  let u=abs((x+49)*cos(angle)-(z-23)*sin(angle)),q=-(x+49)*sin(angle)-(z-23)*cos(angle)
  return u>=26.5-r&&u<=38.3+r&&q>-11.4-r&&q<50.5+r
 }
 const exchangeKeep=(x,z,r)=>{
  if(abs(x+122)>132+r||abs(z+88)>127+r)return false
  const u=(x+122)*cos(angle)-(z+88)*sin(angle),v=(x+122)*sin(angle)+(z+88)*cos(angle)
  // I38. The vehicle bays and door approaches are furnished in centreGarden.
  return u>-78-r&&u<96+r&&v>-39-r&&v<47+r
 }
 // The galleries, court and two drives have surveyed planting in eastgarden.js.
 const artKeep=(x,z,r)=>x>263-r&&x<426.1+r&&z>-731-r&&z<-536.4+r||x>278-r&&x<468+r&&z>-541-r&&z<-466+r||x>336-r&&x<448.4+r&&z>-466-r&&z<-393+r||x>379.6-r&&x<417.4+r&&z>-394-r&&z<-350+r
 const forecourt=(x,z,r)=>artKeep(x,z,r)||entryKeep(x,z,r)||exchangeKeep(x,z,r)||shopLane(x,z,r)||x>73-r&&x<105+r&&z>914-r&&z<934+r||x>68-r&&x<133+r&&z>932-r&&z<1048+r||x>-34-r&&x<4+r&&z>843-r&&z<958+r||x>430-r&&x<522+r&&abs(z+663)<18.6+r||abs(x+z-581)<91+r&&264+x-z>-103-r&&264+x-z<74+r
 const keepOpen=(x,z,r)=>forecourt(x,z,r)||network.near(x,z).some(({l,w,road})=>road.type==='street'&&l.distance(x,z)<w/2+(road.id==='CITY-CHENGNAN'?7.74:road.avenue?5.12:2.81)+r)||sight.some(l=>l.distance(x,z)<r)||x>98&&x<116&&z>-244&&z<-144||x>-129&&x<-55&&z>596&&z<668||x>339&&x<419&&z>-681&&z<-645||x>498&&x<537&&z>-677&&z<-653||x>44&&x<71&&z>-179&&z<-155||x>-3&&x<28&&z>-46&&z<-16
 // The planted strips, fence and gates beside the track have their own
 // survey in yuanpei.js. Preserve all unrelated road and plot streams.
 const yuanpeiBed=(x,z,r=0)=>x>-18.98-r&&x<5.74+r&&z>459.4-r&&z<797.19+r||
  x>-263.61-r&&x<-15.638+r&&z>442.773-r&&z<460.997+r||
  x>-296.481-r&&x< -205.289+r&&z>434.227-r&&z<478.088+r||
  x>-249.681-r&&x< -208.126+r&&z>382.672-r&&z<442.26+r||
  x>-263.46-r&&x< -252.289+r&&z>412.482-r&&z<478.088+r||
  x>1-r&&x<97.33+r&&(z>590.18-r&&z<595.728+r||z>779.872-r&&z<783.681+r)
 const rockLab=map.buildings.find(b=>b.id==='HX-GEO'),recHall=map.buildings.find(b=>b.id==='HX-GYM')
 function atRock(b,x,z,r,box){
  if(!b)return false
  const [p,q]=b.frontAnchor||[b.x,b.z]
  const a=b.angle*PI/180,c=cos(a),s=sin(a)
  const u=(x-p)*c+(z-q)*s,v=(z-q)*c-(x-p)*s
  return u>box[0]-r&&u<box[1]+r&&v>box[2]-r&&v<box[3]+r
 }
 const rockReserve=(x,z,r=0)=>x< -112&&x> -304&&z< -181&&z> -394&&(
  atRock(rockLab,x,z,r,[-24.33,58.51,-52.38,23.55])||
  atRock(rockLab,x,z,r,[56.58,77.13,-31.19,3.31])||
  atRock(recHall,x,z,r,[-44.21,44.33,-43.516,40.8])||
  atRock(recHall,x,z,r,[-22.34,37.94,-56.47,-38.7])||
  atRock(recHall,x,z,r,[32.84,67.074,-19.77,19.777])||
  atRock(recHall,x,z,r,[-76.5,-43.69,-28.44,27.48]))
 // Keep sampling separated from planting. Original lawn slots remain
 // reserved, even for the few trees removed from the gabled wings.
 const studioTrees=[
  [42.585,17.561,42.985,21.025],[43.329,39.526,43.38,42.613],
  [54.69,83.423,53.337,80.961],[63.602,87.491,58.411,92.579],
  [18.978,34.787,23.235,35.173],[69.41,.415,76.532,-1.762],
  [102.757,52.716,103.735,53.167],[98.246,2.994,104.663,1.868],
  [101.561,24.526,97.712,25.671],[105.726,40.696,107.251,42.935],
  [65.127,70.692,57.612,70.372],[73.613,22.98,78.536,24.54],
  [101.135,11.075,99.443,16.136],[105.737,17.022,118.198,9.148],
  [100.96,32.58,97.514,31.252],[70.352,88.23,77.541,89.009]
 ]
 // Place displaced crowns in the nearest open lawn without reseeding
 // the following plots. Facade centres come from the live door records.
 const spans=index(),ports=new Map(),moved=[]
 for(const b of plans?.buildings||[])for(const l of b.levels)
  for(const e of l.links||b.templates?.[l.t]?.links||[])if(e.junction)ports.set(e.code,e.c)
 for(const {segments} of campusWalkways)for(const [a,b,via] of segments){
  if(!ports.has(a)||!ports.has(b))continue
  each([ports.get(a),...via.map(p=>[p[0],p[2]]),ports.get(b)],l=>{
   spans.add([[l.x,l.z],l.at(l.L)],10,l)
  })
 }
 kit.bridgePlanting=moved
 const nearSpan=(x,z,h)=>spans.near(x,z).some(l=>l.distance(x,z)<min(9.7,max(z>820&&z<864?8.15:6.1,3.21+h*.387)))
 function openLawn(x,z,h){
  for(let step=1;step<41;step++)for(let k=0;k<48;k++){
   const a=k*TAU/48,u=x+step*.72*cos(a),v=z+step*.72*sin(a)
   if(nearSpan(u,v,h)||!clear(u,v,1.44)||inRoad(u,v,1.45)||inBlock(u,v,2.613))continue
   if(kit.canRoot&&!kit.canRoot(u,v,1)||moved.some(q=>hypot(u-q.X,v-q.Z)<4.1))continue
   if(map.plazas?.some(f=>polygon(f.poly,u,v))||map.places.some(p=>hypot(u-p.x,v-p.z)<3.1))continue
   return [u,v]
  }
 }
 function plant(i,x,z,h,force=false,reserveOnly=false){
  let r=i===2?.4:h*.31
  if(!force&&(keepOpen(x,z,i===2?.6:4.7)||map.places.some(p=>hypot(p.x-x,p.z-z)<r+2)||map.plazas?.some(f=>polygon(f.poly,x,z))||!clear(x,z,r)||inRoad(x,z,i===2?.43:1.03)||inBlock(x,z,r+.67)))return false
  if(!force&&i!==2&&(x>224&&x<249&&z>666&&z<696||Math.abs(x+46)<12&&z>864&&z<893))h*=.58
  // One old lawn point fell on the raised guidance strip. Step back into
  // the verge while preserving the generation order of all other trees.
  // These two surveyed sites are placed explicitly below. Changing
  // footprints upstream of the teaching strip must not move their trunks.
  const fixedSpine=!force&&i<2&&z> -216&&z< -210&&(x>171&&x<179||x>197&&x<206.86)
  // Keep the steps at the west end of Yangming Square free, without
  // reseeding the canopy across the rest of the student quarter.
  if(i<2&&abs(x-96)<.31&&abs(z-835.31)<.35){x=93.475;z=840.366}
  let a=random(),tint=a<.086?0xf2b461:a<.19?0xe6e796:a<.45?0xc6e4b4:a<.78?0xffffff:0xabcfb1
  // The two glazed cut-throughs and the outer steps of Caizhen must stay clear.
  // Consume the same samples as before for the surrounding vegetation.
  if(i!==2&&abs(x-66.425)<.19&&abs(z-469.967)<.19){x=59.838;z=467.991}
  const caizhenPlot=!force&&(x>62.6&&x<69.7&&z>458.9&&z<517.3||x>54.69&&x<119.81&&abs(z-510.25)<2.21||x>95.93&&x<122.3&&z>457&&z<483.8||x>27.9&&x<49.4&&z>532.4&&z<551.3)
  if(reserveOnly||inCourt(x,z,.496)||fixedSpine||lecture(x,z,.68)||caizhenPlot||!force&&rockReserve(x,z,.474)||!force&&yuanpeiBed(x,z,.461)||i===2&&x>88.41&&x<98.25&&z>832.71&&z<838.38){
   // Consume the same rotation and canopy width samples as other plots.
   random();random();reserve(x,z,r);return true
  }
  // A tree on the west access road was in front of the window ledge.
  // Preserve the planting order in the other districts and move the trunk,
  // contact shadow and collider together into the grass beyond the paving.
  const laneTree=!force&&i<2&&abs(x+431.406)<.19&&abs(z-344.41)<.19
  reserve(x,z,r)
  // Move the four former island trees and their understory into the
  // surrounding grass, after reserving the original RNG positions.
  if(abs(x-107)<19&&hypot(x-107,z+397)<19.18){
   const sites=[[116.721,-406.825,129.981,-416.284],[90.852,-398.269,77.456,-391.791],
    [103.367,-404.562,112.209,-426.544],[121.411,-391.918,136.544,-402.209]]
   let near=sites[0],d=Infinity
   for(const q of sites){
    const e=hypot(q[0]-x,q[1]-z)
    if(e<d){near=q;d=e}
   }
   x+=near[2]-near[0];z+=near[3]-near[1]
  }
  if(abs(x-132.862)<.092&&abs(z+390.136)<.095){x=134.229;z=-393.62}
  if(x>14&&x<114&&z> -3.4&&z<95){
   let near,range=i<2?.15:4.3
   for(const t of studioTrees){
    const d=hypot(x-t[0],z-t[1])
    if(d<range){near=t;range=d}
   }
   if(near){
    x+=near[2]-near[0];z+=near[3]-near[1]
    if(i!==2)h=min(h,near[0]===69.41?5.143:7.532)
   }
  }
  if(laneTree){x=-434.162;z=357.724}
  // Keep every planted tree and its original random draw. Six older
  // planting points reached into the elevated teaching galleries.
  if(i<2&&x>19&&x<197&&z< -239&&z> -347){
   for(const [u,v,X,Z] of [[35.087,-334.243,28.51,-334.22],[39.846,-339.948,41.773,-339.82],
    [179.6,-329.327,187.428,-331.06],[178.88,-340.319,173.836,-340.318],
    [145.077,-249.424,147.419,-250.114],[70.622,-258.287,68.639,-257.78]]){
    if(abs(x-u)<.059&&abs(z-v)<.059){x=X;z=Z;break}
   }
  }
  if(i<2&&abs(x-157.94)<.07&&abs(z+168.997)<.28){x=153.824;z=-154.375}
  if(i<2&&abs(x-150.904)<.113&&abs(z+170.249)<.18){x=154.326;z=-192.773}
  // Preserve the spacing of both rows while keeping tree crowns clear
  // of the renovated administration entrance and side stair canopies.
  if(i<2&&x>174.54&&x<176.12&&z>-180.1&&z< -147.89){
   if(z< -169){x=174.59;z=-187.05}
   else if(z< -157.31){x=174.661;z=-150.863}
   else {x=175.235;z=-143.464}
  }
  if(i<2&&nearSpan(x,z,h)){
   const [X,Z]=openLawn(x,z,h)||[x,z]
   moved.push({x,z,X,Z,h})
   x=X;z=Z
  }
  // The west jacaranda was too close to the inside of the bend even
  // with a trimmed crown. The next grass bed keeps its trunk out of
  // paths and out of the bridge. Move the collider and AO with it.
  if(i===1&&abs(x+241.986)<.02&&abs(z-359.905)<.02){
   const shift=moved.find(q=>q.X===x&&q.Z===z)
   x=-231.75;z=357.875
   if(shift){shift.X=x;shift.Z=z}
  }
  tree(i,x,z,h,tint,random()*TAU,kit.heightAt?.(x,z)||0)
  if(i!==2){
   ao(x,z,h*.96,h*.78,-.023)
   obstacles.push({x,z,kind:'tree',crown:h,r:x>=-61&&x<219&&abs(z+222)<11.26?.274:i===0?.175:.27})
  }
  return true
 }
 function lamp(x,z,a,h=4.8){
  if(forecourt(x,z,.62)||!clear(x,z,.42)||inBlock(x,z,.32)||sight.some(l=>l.distance(x,z)<2.41))return
  reserve(x,z,.44)
  if(inCourt(x,z,.7)||abs(z+277.41)<.039&&(abs(x-41)<.3||abs(x-162)<.3)||abs(z+246)<.012&&abs(x-108)<36.63||lecture(x,z,.4)||yuanpeiBed(x,z,.32)||rockReserve(x,z,.412))return
  if(abs(x-64.9)<.17&&abs(z-457.8)<.19){x=62.441;z=458.63}
  kit.parts?.begin?.('lamp',x,z,a)
  kit.site?.('路灯',[x,z],1.15,.085)
  obstacles.push({x,z,r:.138,kind:'lamp',pole:h})
  cyl(0x374347,x,h*.5,z,.056,.1,h,8)
  cyl(0x4e5655,x,.29,z,.14,.198,.62,8)
  box(0x364044,x,h-.07,z,.77,.087,.33,a)
  box(glowMat,x,h-.164,z,.63,.116,.247,a)
  lamps.push(x,h-.23,z)
  batch(quad,spill,x,.061,z,11,1,10,a,null,'noshadow')
  ao(x,z,1.3,1.2)
  kit.parts?.end?.()
 }
 function bench(x,z,a){
  if(keepOpen(x,z,2)||map.places.some(p=>hypot(p.x-x,p.z-z)<4)||!clear(x,z,1.3)||inBlock(x,z,1.36)||inRoad(x,z,.44))return
  reserve(x,z,1.28)
  if(inCourt(x,z,1.36)||abs(x-165.05)<.132&&abs(z+277)<.05||lecture(x,z,1.29)||yuanpeiBed(x,z,1.29)||rockReserve(x,z,1.29))return
  if(abs(x-40.402)<.28&&abs(z-494.65)<.34){x=42.263;z=494.992}
  kit.parts?.begin?.('bench',x,z,a)
  const pos=(u,v)=>[x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v]
  for(let j of [-1,1]){
   let [u,v]=pos(.76*j,0)
   box('dark',u,.225,v,.116,.46,.62,a);obstacles.push({x:u,z:v,r:.29,ymin:0,ymax:.93})
   ;[u,v]=pos(.76*j,.236);box('dark',u,.64,v,.07,.58,.09,a)
  }
  for(let i=0;i<5;i++){
   let [u,v]=pos(0,-.22+i*.11);box('wood',u,.47,v,2,.071,.091,a)
   if(i<3){[u,v]=pos(0,.18);box('wood',u,.62+i*.121,v,2,.094,.063,a)}
  }
  obstacles.push({x,z,r:.29,ymin:0,ymax:.91});ao(x,z,3,1.5,.045,a)
  if(!Array.isArray(kit.campusBenches))kit.campusBenches=[]
  kit.campusBenches.push({x,z,a,seat:.5055})
  kit.site?.('长椅',[x,z],.47,.105)
  kit.parts?.end?.(kit.campusBenches.at(-1))
 }
 // Six traffic calming strips on vehicle approaches. Their positions
 // are offsets along named road edges, not surveyed fixtures. At sidewalk height
 // they remain passable, with the same shallow crown used by the foot solver.
 const cushions={'HX-WGATE':[-214,-142,21.3],'NS-W-ENTRY':[101,274,22.5],
                 'HD-ENTRY-S':[271,-545,14.2],'HX-LIB-W':[-72,-183,17.1],'NS-AXIS':[-9,518,25.22],'R104':[-152,451,16.246]}
 const ramps=[]
 function speedTable(l,w,id){
  const spec=cushions[id]
  if(!spec||l.x!==spec[0]||l.z!==spec[1])return
  const t=spec[2],count=2*floor((w-.86)/.82)+1,step=(w-1.05)/count,half=step*count/2
  if(t>l.L-.5)return
  const centre=l.at(t)
  const h=x=>.046*Math.max(0,1-x*x/.0529)
  grounds.push({poly:rect(t,0,.46,half*2,l.at),height:(x,z)=>h((x-centre[0])*l.u+(z-centre[1])*l.v),kind:'traffic',id})
  ramps.push({id,centre,side:[l.u,l.v],half})
  detail(true)
  for(let j=0;j<count;j++){
   let b=(j+.5)*step-half,Tint=j%2?0xd19b3b:0x282d2c
   for(let i=-4;i<=4;i++){
    const height=h(i*.05),[x,z]=l.at(t+i*.05,b)
    box(Tint,x,.031+height*.5,z,.05,height+.002,step-.006,l.a)
   }
   for(let side of [-1,1]){
    let [x,z]=l.at(t+side*.103,b)
    if(j%2)box(0x473f33,x,.071,z,.026,.005,.031,l.a)
    else box(0xdcd3a4,x,.071,z,.028,.006,.087,l.a)
   }
  }
  detail(false)
 }
 function bridge(l,w,road){
  if(road.id?.startsWith('HX-LINK-'))return
  if(road.id==='NS-BRIDGE')return yangmingBridge(l,w,kit)
  if(road.id?.startsWith('NS-YM-'))return timberDeck(l,w,road,kit,glowMat)
  // Local access to the studios. Narrow, nearly flat walkways in the gate aerial.
  if(road.id?.startsWith('HX-CHANNEL-')){
   const north=road.id.endsWith('-N'),length=l.L,n=north?12:10
   const h=t=>.081+(north?.327:.254)*sin(PI*min(1,max(0,t/length)))
   grounds.push({poly:[l.at(0,-w/2),l.at(length,-w/2),l.at(length,w/2),l.at(0,w/2)],
    height:(x,z)=>h((x-l.x)*l.u+(z-l.z)*l.v)})
   const post=(t,side,m,y,u,v,d)=>{
    const [x,z]=l.at(t,side)
    box(m,x,h(t)+y,z,u,v,d,l.a)
   }
   const rail=north?0x85857f:0xa6a19a
   for(let j=0;j<n;j++){
    let a=length*j/n,b=length*(j+1)/n,t=(a+b)/2,slope=atan2(h(b)-h(a),b-a)
    const piece=(m,y,z,d,wid)=>{
     let [X,Z]=l.at(t,z),g=new T.BoxGeometry(hypot(b-a,h(b)-h(a))+.006,d,wid)
     g.rotateZ(slope).rotateY(l.a).translate(X,(h(a)+h(b))/2+y,Z)
     add(new T.Mesh(g,mat(m)))
    }
    piece(north?'pave':'stone',-.087,0,.174,w)
    post(a,0,0x525754,.001,.016,.003,w-.44)
    for(const sign of [-1,1]){
     const v=sign*(w/2-.16)
     piece('granite',-.166,v,.361,.326)
     piece(rail,.54,v,.102,.095)
     piece(rail,.92,v,.119,.128)
     piece(0xbebcb4,1.006,v,.066,.159)
     for(let f of [.31,.69])post(a+f*(b-a),v,rail,.295,.129,.47,.121)
     if(j%2===0||j===n-1){
      let q=j===n-1?b-.11:a+.11
      post(q,v,'stone',.566,.207,1.119,.218)
      post(q,v,'wall',1.155,.259,.078,.25)
      post(q,v,'granite',.16,.281,.32,.26)
      if(j===0||j===n-1)post(q,v,glowMat,1.225,.145,.102,.145)
     }
     if(j%2===1&&j!==n-1)post(a,v,rail,.516,.104,1.03,.118)
    }
   }
   for(const t of [length*.33,length*.79]){
    for(let side of [-1,1])post(t,(w/2-.47)*side,'basalt',-.46,.47,1.028,.515)
    post(t,0,'stone',-.277,.735,.25,w-.04)
   }
   return
  }
  if(featureCrossing(l,w,road,kit,glowMat))return
  const cover=road.covered,span=l.L,H=cover?.18:min(span*.047,road.name?.includes('桥')?1.52:1.18)
  const height=t=>.085+H*sin(PI*max(0,min(1,t/span)))
  let poly=[l.at(0,-w/2),l.at(span,-w/2),l.at(span,w/2),l.at(0,w/2)]
  grounds.push({poly,height:(x,z)=>height((x-l.x)*l.u+(z-l.z)*l.v)})
  let n=ceil(span/1.75)
  for(let j=0;j<n;j++){
   let t0=j*span/n,t1=(j+1)*span/n,mid=(t0+t1)*.5,h=height(mid)
   let [x,z]=l.at(mid)
   const slab=(side,y,width,depth,k)=>{
    let [X,Z]=l.at(mid,side),g=new T.BoxGeometry(t1-t0+.009,depth,width)
    g.rotateZ(atan2(height(t1)-height(t0),t1-t0)).rotateY(l.a).translate(X,h+y,Z)
    add(new T.Mesh(g,mat(k)))
   }
   slab(0,-.15,w,.3,cover?'stone':'pave')
   for(let s of [-1,1]){
    let [u,v]=l.at(t0,s*(w/2-.16))
    box('stone',u,height(t0)+.53,v,.26,1.07,.26,l.a)
    box('wall',u,height(t0)+1.099,v,.34,.112,.34,l.a)
    slab(s*(w/2-.16),.91,.14,.15,'wall')
    slab(s*(w/2-.16),.38,.13,.41,'stone')
    for(let i of [.22,.5,.78]){
     let [p,q]=l.at(t0+(t1-t0)*i,s*(w/2-.16))
     box('stone',p,height(t0+(t1-t0)*i)+.72,q,.106,.39,.11,l.a)
    }
   }
   if(j%n===0||abs((j+.5)/n-.25)<.55/n||abs((j+.5)/n-.75)<.55/n)box('stone',x,h*.5-.2,z,1.23,h+.3,w-.35,l.a)
  }
 }
 for(let {l,w,road} of lines){
  if(road.entry||road.id==='HX-RING'||road.type==='bridge'&&road.id?.startsWith('CITY-'))continue
  if(road.type==='bridge'||road.bridge){bridge(l,w,road);continue}
  let paved=road.type==='path'||w<4.6,city=road.type==='street',k=paved?'pave':'road',y=paved?.018:.032
  let [x,z]=l.at(l.L/2)
  batch(quad,k,x,y,z,l.L+.05,1,w,l.a,null,'noshadow')
  for(let [X,Z] of [l.at(0),l.at(l.L)])cyl(k,X,y-.06,Z,w/2,w/2,.12,16)
  if(city)continue
  if(w>=6&&!paved){
   // Open entrance courts are pedestrian spaces without through-road markings.
   if(road.id==='NS-JINGYUE'&&l.z>=506||road.id==='R121'||road.id==='NS-D-COURT'&&l.x<133||road.id==='NS-ENTRY'&&l.x>=129||(road.id==='HD-AXIS'||road.id==='HD-SOUTH'||road.id==='R088'||road.id==='HD-ENTRY-S'))continue
   speedTable(l,w,road.id)
   if(road.id==='NS-AXIS'||road.id==='R102'||road.id==='R104'&&l.x>-205)continue
   for(let s of [-1,1]){
    const narrow=road.id==='HX-SPORT-RING'&&s===-1&&(l.x===-254||l.x===-190)
    let [a,b]=l.at(l.L/2,s*(w/2+(narrow?.4:1.14)))
    batch(quad,'pave',a,.007,b,l.L+.17,1,narrow?.8:2.34,l.a,null,'noshadow')
    for(let j=0;j<l.L;j+=2.8){
     let len=min(l.L-j,2.8),[u,v]=l.at(j+len/2,s*(w/2+.09))
     if(!inRoad(u,v,1.28,l)&&!inBlock(u,v)){
      // The two new parking rows share one level with the approach in V13.
      const entryApron=(u>126.2&&u<163.76&&v>476.31&&v<508.753||u>117&&u<=126.2&&v>470.2&&v<481.831||
        u>62.15&&u<69.832&&v>455.96&&v<460.42||u>94.8&&u<104.52&&v>457.25&&v<460.833)
      curbs.push({x:u,z:v,l,len,flush:entryApron||road.id==='R068'&&atRock(rockLab,u,v,0,[-25,30,9,11])||road.id==='NS-D-NORTH'&&u>20.58&&u<26.4&&v>934&&v<935})
      if((city||w>8.5)&&len>.06){
         let [X,Z]=l.at(j+len/2,s*(w/2+1.31))
         box(0xc6a05e,X,.013,Z,len-.042,.018,.323,l.a)
         // Raised guide ribs use the existing per-block instance batches.
         detail(true)
         if(len>.19)for(let r=-1.5;r<=1.5;r++){
          let [px,pz]=l.at(j+len/2,s*(w/2+1.31)+r*.071)
          box(0xe1bc74,px,.025,pz,len-.113,.009,.027,l.a)
         }
         detail(false)
        }
     }
    }
    if(w>7){let [u,v]=l.at(l.L/2,s*(w/2-.32));box((road.id==='NS-TO-DORMS'||road.id==='CITY-NS-TAIL')?0xe4b859:0xece9da,u,.039,v,l.L,.01,.105,l.a)}
   }
   if(w>=7&&road.id!=='NS-TO-DORMS'&&road.id!=='CITY-NS-TAIL')for(let t=3.1;t<l.L-2;t+=7){
    let [u,v]=l.at(t)
    if(!inRoad(u,v,.35,l))box(city?0xf3c86b:0xeceade,u,.045,v,3.25,.011,.14,l.a)
   }
   if(l.L>30&&w>7.5){
    for(let i=-floor(w*.54);i<=floor(w*.54);i++){
     let [u,v]=l.at(6.1,i*.79);box(0xe9e5d8,u,.053,v,3.52,.009,.4,l.a)
    }
    let [u,v]=l.at(l.L*.57,w*.29)
    cyl(0x545655,u,.045,v,.34,.34,.015,20)
    detail(true);for(let j=-2;j<=2;j++){let [a,b]=l.at(l.L*.57+j*.08,w*.29);box(0x343538,a,.059,b,.028,.011,.41,l.a)}detail(false)
   }
  }
 }

 // Break each curb where a path or front apron actually crosses its edge.
 // Coalesce surviving runs to avoid turning samples into extra geometry.
 const courts=apron.map(({pt,d,w})=>({l:seg(pt(.3),pt(d)),w}))
 const clipEdge=(line,side,w,ignore)=>{
  const n=ceil(line.L/.14),step=line.L/n
  let head=-1
  for(let j=0;j<=n;j++){
   let [x,z]=line.at((j+.5)*step,side*w*.5)
   let solid=j<n&&!inRoad(x,z,.12,line)&&!courts.some(o=>{
    if(o===ignore)return false
    const {l}=o,rx=x-l.x,rz=z-l.z,v=rx*l.u+rz*l.v
    return v>-.15&&v<l.L+.14&&abs(rx*l.v-rz*l.u)<o.w*.5+.11
   })
   if(solid&&head<0)head=j
   if(head>=0&&(!solid||j-head>=11)){
    const L=(j-head)*step,[cx,cz]=line.at((head+j)*step*.5,side*w*.5)
    if(L>.16)box(0xa39e90,cx,.013,cz,L-.009,.063,.115,line.a)
    head=solid?j:-1
   }
  }
 }
 for(let [j,{l,w}] of sidewalks.entries()){
  const [x,z]=l.at(l.L/2)
  batch(quad,'pave',x,.0106+(j%4)*.0016,z,l.L+.12,1,w,l.a,null,'noshadow')
  if(l.L>1)cyl('pave',l.x,-.023,l.z,w*.51,w*.51,.072,12)
  for(let side of [-1,1])clipEdge(l,side,w)
 }
 for(let [idx,{f,w,d,pt}] of apron.entries()){
  let [x,z]=pt((.3+d)*.5)
  batch(quad,'pave',x,.009,z,w,1,d-.29,f.a,null,'noshadow')
  for(let s of [-1,1])clipEdge(courts[idx].l,s,w,courts[idx])
 }
 // Contact lines follow the physical slabs under the gate, stone seats
 // and lintels. None of the former seats are on R094 any longer.
 for(const [x,z,len]of [[383.898,-471.041,4.998],[399.274,-470.948,5.312],
   [420.341,-464.03,6.511],[395.126,-431.64,6.193],[418.495,-504.104,4.846]]){
  for(let j=-3;j<=3;j++)ao(x+len*j*.123,z,2.21,1.233,.133)
 }
 for(const [x,z]of [[388.613,-467.57],[406.049,-467.57],[432.126,-467.57],
   [373.946,-428.28],[410.557,-428.28],[404.154,-507.38]]){
   for(const i of [-1,1])ao(x,z+6.162*i,7.724,3.869,.092)
 }
 // Ceremonial axis. Positive local z points out of the south-west entrance.
 for(let area of map.plazas||[]){
  if(area.type==='landing'||area.id==='HX-GATE-SQUARE'||area.id==='NS-ENTRY-PLAZA'||area.id==='HD-ENTRY-PLAZA')continue
  add(new T.Mesh(flat(area.poly,.001),mat('pave')))
 }
 const gateway=(k,x,y,z,w,h,d)=>{const [X,Z]=gatePoint(x,z);box(k,X,y,Z,w,h,d,angle)}
 const paving=index(),hardscape=new Set(['road','pave','stone','granite','grass','concrete','brick','basalt','tactile','walk'])
 function addPaving(m,y,points){
  if(y<=0||y>.14||!hardscape.has(m))return
  const poly=points()
  paving.add(poly,.1,{poly,y})
 }
 const gatePlane=(k,x,y,z,w,d)=>{
  let [X,Z]=gatePoint(x,z);batch(quad,k,X,y,Z,w,1,d,angle,null,'noshadow')
  addPaving(k,y,()=>rect(x,z,w,d,gatePoint))
 }
 // Decorative surfaces sit a few centimetres above the walk mesh. Match
 // the visual soles to those surfaces without changing the physics step.
 function shoeLevel(x,z,ground){
  if(ground>.055||ground<-.02)return 0
  let h=0
  for(const slab of paving.near(x,z))if(slab.y>h&&polygon(slab.poly,x,z))h=slab.y
  for(const {l,w,road} of network.near(x,z)){
   if(road.entry||road.bridge||road.type==='bridge')continue
   const d=l.distance(x,z)-w*.5
   if(d<=0)h=max(h,(road.type==='path'||w<4.6) ? .018 : .032)
   else if(w>=6&&d<2.3)h=max(h,.007)
  }
  return h+.001
 }
 gatePlane('stone',0,-.014,-15,60,104)
 // SCHOOL0, oblique from the street: two radiused corners open on a
 // continuous asphalt apron. The crossing centreline is only for routing.
 gatePlane('road',0,.024,36.3,44.26,29.7)
 gatePlane('stone',0,.037,-5.14,38,24.72)
 {
  const curb=[],radius=5.46,mid=19-radius,lip=36.5-radius
  curb.push(gatePoint(19,7.22))
  for(const side of [1,-1])for(let i=0;i<=14;i++){
   const a=PI*(i/28+(side===1?0:.5))
   curb.push(gatePoint(side*mid+radius*cos(a),lip+radius*sin(a)))
  }
  curb.push(gatePoint(-19,7.22))
  addPaving('stone',.037,()=>curb)
  const pavingMat=mat('stone')?.clone?.()
  if(pavingMat){
   pavingMat.name='河西正门石材广场'
   pavingMat.color.setHex(0xffffff);pavingMat.normalScale?.setScalar(.147)
   kit.shade(pavingMat,4.2,pavingMat.name)
   const stone=pavingMat.onBeforeCompile
   pavingMat.onBeforeCompile=(s,r)=>{
    stone.call(pavingMat,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 court=sxP.xz-vec2(-49.,23.);
     court=vec2(dot(court,vec2(.646378,.763017)),dot(court,vec2(-.763017,.646378)));
     vec2 p=court-vec2(0.,20.48);
     vec2 slabs=p/vec2(.97,.78);
     vec2 fw=max(fwidth(slabs),vec2(.001));
     vec2 gap=.5-abs(fract(slabs)-.5);
     vec2 lines=(1.-smoothstep(vec2(.003),.005+fw*.77,gap))*(1.-smoothstep(vec2(.052),vec2(.72),fw));
     float grain=fract(sin(dot(floor(slabs),vec2(13.261,54.173)))*1541.137);
     vec2 edge=abs(p/vec2(.97,.78));
     float ring=max(edge.x,edge.y+3.);
     float border=1.-smoothstep(.46,.533,min(abs(ring-11.5),abs(ring-14.5)));
     vec2 roundEnd=vec2(abs(court.x)-13.54,court.y-31.04);
     float trim=5.46-length(max(roundEnd,vec2(0.)))-min(max(roundEnd.x,roundEnd.y),0.);
     float curb=1.-smoothstep(.39,.46,trim);
     float joint=1.-smoothstep(.004,.009+fwidth(trim),abs(trim-.416));
     vec3 chip=mix(vec3(.604,.602,.577),diffuseColor.rgb,.245);
     diffuseColor.rgb=chip*(.964+.068*grain)*mix(vec3(1.),vec3(.775,.737,.687),border);
     diffuseColor.rgb=mix(diffuseColor.rgb,chip*vec3(.902,.891,.848),curb);
     diffuseColor.rgb*=1.-.285*max(max(lines.x,lines.y),joint);
    `)
   }
   const slab=new T.Mesh(flat(curb,.037),pavingMat)
   add(slab)
   // Face the 13 mm edge to the road without adding a collision step.
   for(let i=1;i<curb.length;i++){
    let [x,z]=curb[i-1],[u,v]=curb[i]
    box(0x9a9791,(x+u)*.5,-.003,(z+v)*.5,hypot(x-u,z-v)+.001,.079,.008,Math.atan2(z-v,u-x))
   }
  }
 }
 gatePlane('pave',0,.029,-58.928,24.36,17.143)
 gatePlane('stone',0,.032,-52.832,10.645,4.95)
 for(let j=-5;j<=5;j++)gateway(0x8c8a82,j*1.007,.033,-53.256,.012,.003,4.03)
 for(let j=0;j<5;j++)gateway(0x888782,0,.0334,-51.802-j*.725,10.61,.003,.012)
 for(let side of [-1,1]){
  for(let j=0;j<3;j++){
   gatePlane('grass',side*15.84,.021,-19-j*16.4,6.45,14.3)
   gatePlane('grass',side*5.49,.025,-22-j*14,3.5,12.96)
   for(let s of [-1,1])gateway('stone',side*15.84+s*3.25,.049,-19-j*16.4,.11,.112,14.3)
  }
  for(let j=-1;j<5;j++){
   let [x,z]=gatePoint(side*19.72,-j*14-5)
   lamp(x,z,angle,4.15)
  }
  for(let j=0;j<8;j++){
   let [x,z]=gatePoint(side*29.38,26-j*12.5)
   const h=6.6+random()*2.3
   if(j<2)plant(0,x,z,h)
  }
  // The metal rails are on the outside of the carriageway. Keep both
  // bridge axes clear of all posts and street furniture.
  for(let v=-8;v<58;v+=2)reserve(...gatePoint(side*30.17,-v),3.53)
 }
 for(let side of [-1,1]){
  gateway(0x424747,side*2.43,.14,-34,.31,.32,32.5)
  for(let i=0;i<4;i++)gateway(0x7e8078,side*2.97,.138,-21-i*8,.81,.3,5.5)
 }
 pools.push({poly:rect(0,-34,4.76,32,gatePoint)})
 for(let j=0;j<6;j++){
  let x=[-.248,.868,-1.288,.186,1.389,-.783][j],z=-19.326-3.771*j
  // Broad, low blocks in the reflecting pool. Preserve a clear final reach
  // so the new inscription is visible all the way down to the waterline.
  gateway(0x434747,x,.278,z,1.79,.58,.652)
  gateway(0x555b5c,x,.592,z,1.812,.063,.669)
  for(let i of [-1,1]){
   gateway(0x30363a,x+(i*.489),.284,z+.329,.012,.558,.008)
   let [X,Z]=gatePoint(1.89*i,z+1.68)
   cyl('metal',X,.005,Z,.096,.105,.05,12)
   cyl(glowMat,X,.031,Z,.065,.065,.018,12)
   batch(quad,spill,X,.048,Z,1.26,1,1.26,angle,null,'noshadow')
  }
  gateway(0x353939,x,.311,z+.33,1.781,.009,.008)
 }
 for(let i of [-1,1]){
  let [X,Z]=gatePoint(1.579*i,-48.347)
  cyl('metal',X,.006,Z,.073,.089,.043,16)
  cyl(glowMat,X,.033,Z,.056,.053,.018,12)
  gateway(0xa5a5a0,2.081*i,.116,-50.931,.62,.259,.171)
 }
 // Keep collision in front of the donor stone at the far end of the pool.
 const stoneBorder=rect(0,-49.66,5.305,2.569,gatePoint)
 const portico=map.buildings.find(b=>b.id==='HX-GATE')
 if(portico?.collision)portico.collision.push({poly:stoneBorder,ymax:1.844})
 map.walls??=[]
 map.walls.push({id:'pool',points:[...pools.at(-1).poly,pools.at(-1).poly[0]],width:.23,low:true})
 for(let j=0;j<26;j++){let [x,z]=gatePoint(0,-19-j*1.2);obstacles.push({x,z,r:1.72})}
  // The entrance aerial shows two striped crossings, a speed limit and no
 // stopping on the inbound side. Keep sign faces as mesh for offline export.
 for(let side of [-1,1]){
  const u=24*side
  for(let j=-4;j<=4;j++)gateway(0xeeeae0,u+j*.744,.056,13,.39,.008,3.64)
  for(let j=-4;j<=4;j++)gateway(0xece9de,u+j*.744,.056,-64.5,.39,.008,3.36)
  gateway(0xe8e6dd,u,.054,15.47,6.24,.007,.247)
  gateway(0xe8e6dd,u,.054,-62.16,6.24,.007,.219)
  // Keep the entrance paths free of floor signs and poles.
  for(let j of [-1,1]){
   let x=u+j*1.56,v=-.93*side
   gateway(0xf2efe5,x,.049,-58.6,.185,.007,2.87)
   for(let dir of [-1,1]){
    let [a,b]=gatePoint(x+dir*.325,-58.6+v*.91)
    box(0xf2efe5,a,.05,b,.175,.008,1.16,angle-v*dir*.64)
   }
  }
 }
 {
  const U=30.84,Z=17.52,[x,z]=gatePoint(U,Z)
  reserve(x,z,.29);obstacles.push({x,z,r:.12})
  cyl('metal',x,1.69,z,.047,.067,3.36,12)
  cyl(0x475359,x,.15,z,.117,.149,.28,12)
  ao(x,z,1.24,1.24)
  const frame=(g,m,d,y)=>{
   let [X,Y]=gatePoint(U,Z+d)
   g.rotateY(angle).translate(X,y,Y)
   add(new T.Mesh(g,mat(m)))
  }
  for(let y of [2.61,3.362]){
   frame(new T.CylinderGeometry(.358,.358,.062,48).rotateX(PI/2),'metal',.064,y)
   frame(new T.CircleGeometry(.345,48),0xc22729,.099,y)
   frame(new T.CircleGeometry(.266,48),y>3?0xfaf8f2:0x1b5089,.103,y)
   if(y<3)for(let sign of [-1,1])frame(new T.BoxGeometry(.059,.546,.013).rotateZ(sign*PI/4),0xc8252e,.111,y)
  }
  // Numerals follow centre lines, so the sign doesn't require a web font.
  const trace=points=>{
   let g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([a,b])=>new T.Vector3(a,b,0))),38,.018,6,false)
   frame(g,0x282829,.12,3.362)
  }
  trace([[-.164,.067],[-.144,.113],[-.09,.131],[-.042,.115],[-.017,.058],[-.043,.004],[-.151,-.09],[-.159,-.115],[-.016,-.115]])
  trace(Array.from({length:17},(_,i)=>[.096+.073*cos(i*PI/8),.125*sin(i*PI/8)]))
 }
 // The bank turns out just behind the stone guard room. Keep both bridge abutments.
 // Its low walls, rail and small open gallery are landscape approximations.
 if(map.roads.some(r=>r.id==='HX-CHANNEL-N')){
  const pt=(u,f)=>gatePoint(u,-f)
  const b=(m,u,y,f,w,h,d)=>gateway(m,u,y,-f,w,h,d)
  const pad=(m,u,y,f,w,d)=>gatePlane(m,u,y,-f,w,d)
  const block=(u,f,r)=>{const [x,z]=pt(u,f);obstacles.push({x,z,r});reserve(x,z,r)}
  const shadow=(u,f,w,d)=>ao(...pt(u,f),w,d,.055,angle)
  const ink=0x373534,dark=0x42372e,ivory=0xe7e4dc
  // A walk on each bank, with small recessed masonry lights.
  pad('pave',31.73,.0175,15.5,3.5,99)
  pad('stone',45,.017,-.4,3.71,49.6)
  pad('granite',46.03,.016,39,4.8,30.2)
  for(let j=0;j<23;j++){
   let f=-30+j*4.32
   if(abs(f+13)<4||abs(f-69)<4.6)continue
   for(let side of [-1,1]){
    if(side<0&&f>-10&&f<43.68)continue
    const u=side===1?(f>47?43.74:43.06):(f>47?33.04:33.58)
    b('basalt',u,.404,f,.225,.823,.242)
    b(ink,u,.867,f,.321,.086,.34)
    b(j%2===0?glowMat:0xbcb6a0,u,.623,f,.231,.28,.25)
    b(ink,u,.767,f,.258,.043,.26)
    if(j%2===0)batch(quad,spill,pt(u,f)[0],.063,pt(u,f)[1],2.84,1,3.07,angle,null,'noshadow')
    block(u,f,.148)
   }
  }
  for(let f of [16.24,28.94,42.17,57.719]){
   const [x,z]=pt(27.4,f)
   lamp(x,z,angle,3.81)
  }
  // Covered passage at the edge of the artists' courtyard.
  const C=55.37,F=11.3,L=24.6
  pad('pave',C,.025,F,7.18,L+2.47)
  pad('granite',51.12,.0258,F,1.81,L+1.91)
  for(let f=F-L*.5;f<=F+L*.5+.04;f+=2.05)reserve(...pt(C,f),3.74)
  for(let s of [-1,1]){
   const U=C+s*2
   b(dark,U,3.018,F,.163,.308,L+.54)
   b(0x714e3c,U,3.213,F,.245,.097,L+.56)
   for(let i=0;i<=6;i++){
    const f=F+L*(i/6-.5)
    block(U,f,.164)
    b('granite',U,.199,f,.356,.386,.356)
    b(ink,U,.42,f,.263,.104,.25)
    b(dark,U,1.785,f,.196,2.698,.202)
    b(ink,U,2.794,f,.296,.165,.352)
    b(0x604533,U,2.889,f,.216,.149,.782)
    shadow(U,f,1.2,1.5)
    if(s===1&&i>0&&i<6&&i!==3){
     b('granite',U,.195,f-2.05,.331,.38,3.91)
     b('wall',U,1.71,f-2.05,.252,2.68,3.917)
     b(dark,U-.134,1.811,f-2.05,.073,1.41,2.266)
     b('glass',U-.176,1.808,f-2.05,.041,1.265,2.106)
     detail(true)
     for(let k=-5;k<=5;k++)b(dark,U-.215,1.809,f-2.05+k*.192,.044,1.28,.036)
     for(let k of [-1,1])b(dark,U-.222,1.809+.39*k,f-2.05,.047,.045,2.163)
     detail(false)
     for(let i=0;i<8;i++)block(U,f-3.846+i*.494,.275)
    }
    if(s===-1&&[1,5].includes(i)){
     b('stone',U+.192,.235,f-2.06,.32,.435,3.58)
     b(0x744c35,U+.186,.494,f-2.06,.51,.116,3.79)
     for(let k=0;k<7;k++)block(U+.18,f-3.49+k*.49,.249)
    }
    if(s===-1)b(dark,C,3.212,f,4.934,.153,.197)
   }
   // Stepped tile courses catch light on the slope. Repeated battens share geometry.
   for(let j=0;j<18;j++){
    const q=j/18
    b(j%3===0?0x454747:0x3d4141,C+s*(.093+q*3.02),4.03-.955*q-.181*q*(1-q),F,.198,.171,L+1.38)
   }
   b(0x242829,C+s*3.023,3.038,F,.17,.196,L+1.47)
   detail(true)
   for(let j=-64;j<=64;j++){
    const [x,z]=pt(C+s*1.54,F+j*.201)
    let rib=new T.BoxGeometry(3.16,.089,.061)
    rib.rotateZ(-s*.306).rotateY(angle).translate(x,3.628,z)
    add(new T.Mesh(rib,mat(0x505354)))
   }
   detail(false)
   for(let i=0;i<16;i++){
    b(ivory,C,3.24+i*.05,F+s*(L*.5+.22),4.87-.31*i,.077,.146)
   }
  }
  b(ink,C,4.205,F,.27,.224,L+1.78)
  b(0x5c6162,C,4.34,F,.213,.118,L+1.89)
  for(let j=0;j<6;j++){
   const f=F-L*.5+(j+.5)*4.1
   b(ink,C,3.013,f,.127,.328,.127)
   b(dark,C,2.865,f,.479,.077,.479)
   b(glowMat,C,2.683,f,.324,.327,.324)
   b(ink,C,2.503,f,.379,.039,.379)
   batch(quad,spill,pt(C,f)[0],.058,pt(C,f)[1],5.6,1,5.7,angle,null,'noshadow')
   shadow(C,f,6.84,8.5)
  }
 }
 // One red and pink circular bed on the gate axis. The player approaches on a tangent.
 {
  const [x,z]=gatePoint(0,13.37)
  kit.site?.('门区花坛',gatePoint(3.005,13.37),.082,.045)
  obstacles.push({x,z,r:3.02});reserve(x,z,3.02)
  cyl(0x6c4732,x,.082,z,3.04,3.05,.118,64)
  cyl(0x304726,x,.148,z,2.98,2.98,.097,64)
  ao(x,z,8.1,8.1,.051,angle)
  // IEC10 shows a ring of terracotta pots, scarlet spikes and a
  // round inner band of pink blooms. Preserve the independent tree seed.
  for(let j=0;j<109;j++){
   const a=TAU*j/109,X=x+2.992*cos(a),Z=z+2.992*sin(a)
   cyl(j%3?0x8a4025:0x793d29,X,.109,Z,.082,.062,.144,10)
   cyl(0xa65535,X,.182,Z,.087,.085,.028,10)
   kit.flowers?.flower?.(X,.177,Z,a,.904,.62+.329*(.5+.5*cos(4.13*j)),true,0x4f7738,j%3?0xbe1425:0xd71c18)
  }
  for(let j=0;j<940;j++){
   let a=random()*TAU,r=2.94*sqrt(random()),X=x+r*cos(a),Z=z+r*sin(a),h=random()*.095+.054+.239*max(0,1-r*1.7)
   const k=random()>.5?0x426524:0x65833a,red=r>1.941
   const tint=red?random()>.32?0xc40c23:0xe31a19:random()>.41?0xcc1e65:0xff78a9
   kit.flowers?.flower?.(X,.13,Z,a,.998+.189*cos(a+j),.76+h*1.73+.211*sin(j*.754),red,k,tint)
  }
  cyl(0x795038,x,.298,z,.359,.222,.327,20)
  cyl(0xb9795a,x,.466,z,.372,.368,.048,20)
  for(let j=0;j<19;j++){
   const a=2.4*j,r=.079*sqrt(j)
   kit.flowers?.flower?.(x+cos(a)*r,.448,z+sin(a)*r,a,1.143,1.59-.89*r,false,0x496f34,j%3?0xc62a83:0xe83d92)
  }
  for(let s of [-1,1]){
   gateway('metal',s*4.09,.124,11.2,.27,.15,.19)
   gateway(0x353938,s*4.09,.229,11.2,.256,.17,.185)
   gateway(glowMat,s*4.09,.319,11.2,.212,.018,.156)
  }
 }
 // Gate shadow, tower plinths and stone garden around the auditorium.
 for(let x of [-13,-5,5,13])for(let z of [-2.83,2.83])ao(...gatePoint(x,z),4.6,4.6,.487,angle)
 for(let j=0;j<36;j++){
  let a=TAU*j/36,x=108+36.52*cos(a),z=-110+36.52*sin(a)
  if(!inRoad(x,z,.8)&&j%2===0)lamp(x,z,-a,3.64)
 }
 // The broad north lawn and sloped stone pavement come from hall.glb.
 for(const d of [137,151,165,180,195,209,223]){
  const a=d*PI/180,x=108+36.467*sin(a),z=-110-36.467*cos(a)
  kit.parts?.begin?.('lamp',x,z,a)
  cyl(0x646865,x,1.989,z,.034,.059,3.534,9)
  cyl(0x555352,x,.368,z,.097,.134,.334,10)
  cyl(glowMat,x,3.746,z,.104,.071,.441,10)
  cyl(0x828487,x,3.995,z,.123,.128,.077,10)
  kit.site?.('路灯',[x,z],1.02,.095);obstacles.push({x,z,r:.136,kind:'lamp',pole:3.72});lamps.push(x,3.722,z)
  batch(quad,spill,x,.252,z,9.8,1,8.4,a,null,'noshadow')
  ao(x,z,1.016,.637,.234)
  kit.parts?.end?.()
 }
 // Two bands of low groundcover follow the conical facade, leaving both
 // lower entrances and the stone threshold unobstructed.
 {
  const {m,h,a:g}=tree.bank,roll=seeded(198728)
  detail(true)
  for(let t=58;t<302;t+=.574){
   if(abs(abs(t-180)-55)<6.7)continue
   for(let j=0;j<5;j++){
    const a=(t+roll()*.66)*PI/180,r=28.73+j*.538+roll()*.212
    const scale=(.176+roll()*.221)/h
    batch(g,m,108+r*sin(a),.212,-110-r*cos(a),scale*1.3,scale,scale*1.3,roll()*TAU,roll()>.57?0x9fc26d:0x7bba74,'herb')
   }
  }
  detail(false)
 }
 const lake=surface(pools.concat(map.background?.water||[]),kit)
 for(let wall of map.walls||[]){
  if(wall.low)continue
  each(wall.points,l=>{
   let n=ceil(l.L/4),[x,z]=l.at(l.L/2)
   box('stone',x,.256,z,l.L,.53,.39,l.a)
   box(0x404440,x,1.46,z,l.L,.071,.12,l.a)
   for(let j=0;j<n;j++){
    let [u,v]=l.at(j*l.L/n)
    box('wall',u,.872,v,.51,1.794,.525,l.a)
    box('roof',u,1.83,v,.6,.138,.61,l.a)
   }
   detail(true)
   for(let t=0;t<l.L;t+=.2){
    let [u,v]=l.at(t);box(0x3b4141,u,.994,v,.035,.963,.046,l.a)
   }detail(false)
  })
 }
 // Each district has its own reproducible stream. Preserve the existing
 // surveyed tree placements when road lengths change upstream in another zone.
 const rowSeeds={'HX-SPINE':3621103205,'HX-ROAD-W':106260548,'HX-NORTH':4097271520,'R077':2513371457,
   'HD-CHUANXIN':3585257553,'NS-W-ENTRY':3373795031,'HX-CHANNEL-N-W':1952074216}
 let previousRoad
 for(let {l,w,road} of lines){
  if(previousRoad!==road&&rowSeeds[road.id])random=seeded(rowSeeds[road.id])
  previousRoad=road
  if(road.entry||road.type==='street'||road.type==='bridge'||road.bridge||road.id?.startsWith('HX-CAR')||road.id?.startsWith('HX-PLAZA')||road.id==='HX-ENTRY')continue
  let city=road.type==='street',pitch=city?10:9.5
  for(let s of [-1,1]){
   let offset=w/2+(w>=6?2.96:1.82)
   for(let t=4+random()*3;t<l.L-2;t+=pitch+random()*1.43){
    let [x,z]=l.at(t,s*(offset+.76*random()))
    if(hypot(x+49,z-23)<32||hypot(x-108,z+110)<39||abs(x-1)<45&&abs(z+166)<39)continue
    if(random()<.89)plant(random()>.51?1:0,x,z,6.15+random()*4.72)
   }
   for(let t=6+(s+1)*9;t<l.L-2;t+=37){
    let [x,z]=l.at(t,s*(w/2+.59))
    if(inRoad(x,z,.44,l)||hypot(x+49,z-23)<33||(road.id==='HD-AXIS'||road.id==='HD-SOUTH'||road.id==='R088'||road.id==='HD-ENTRY-S'))continue
    if(s===1||w>=5)lamp(x,z,l.a,city?7:4.34)
    if(!city&&random()<.49){
     let [u,v]=l.at(t+3.05,s*(w/2+1))
     bench(u,v,l.a+(s===1?0:PI))
    }
   }
  }
 }
 for(let zone of map.zones||[]){
  const seed=({'河西':715286224,'河东':4027380959,'南山':184413389})[zone.name]
  if(seed)random=seeded(seed)
  let [a,b,c,d]=limits(zone.poly)
  for(let j=0;j<(c-a)*(d-b)/138;j++){
   let x=a+random()*(c-a),z=b+random()*(d-b)
   if(!polygon(zone.poly,x,z)||hypot(x+49,z-23)<68||hypot(x-108,z+110)<44||abs(x)<45&&abs(z+166)<50)continue
   let h=5.12+random()*8.47
   if(plant(random()>.54?0:1,x,z,h)&&random()>.49){
    for(let k=0;k<6;k++){
     let t=random()*TAU,r=2.2+random()*2.3
     plant(2,x+r*cos(t),z+r*sin(t),.75+.84*random())
    }
   }
  }
 }
 random=seeded(825482)
 plant(0,175.421,-213.841,7.531,true)
 plant(0,201.7653,-212.8483,8.956,true)
 if(rockLab?.frontAnchor){
  // Landscape east of the track. Keep the short line of sight from the
  // stairs of the gym to both signs open, including in the wet season.
  random=seeded(85531603)
  const [p,q]=rockLab.frontAnchor,a=rockLab.angle*PI/180,c=cos(a),s=sin(a)
  const loc=(u,v)=>[p+c*u-s*v,q+c*v+s*u]
  for(const [i,u,v,h] of [[0,17.328,4.639,4.84],[0,-20.022,4.362,5.45],[1,-25.716,2.67,6.46],[0,54.177,10.518,5.83],[0,39.174,10.922,4.86]]){
   plant(i,...loc(u,v),h,true)
  }
  for(const [x,z,w,d,h,tint] of [[19.54,2.711,6.16,2.87,1.327,0xd59872],
    [-20.035,2.124,5.72,2.71,1.044,0x9eb868],[33.834,.412,7.216,1.128,.598,0xe37279],
    [47.529,.412,7.12,1.104,.587,0xde7275]]){
   const nx=ceil(w/(h*.746)),nz=ceil(d/(h*.738))
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const [u,v]=loc(x+w*((i+.5)/nx-.5)+random()*.091,z+d*((j+.5)/nz-.5))
    tree(2,u,v,h*(.93+random()*.164),tint,random()*TAU,.112)
   }
  }
 }
 if(recHall){
  random=seeded(144037)
  const a=recHall.angle*PI/180,c=cos(a),s=sin(a)
  const pt=(x,z)=>[recHall.x+x*s+z*c,recHall.z-x*c+z*s]
  for(const [x,z,h] of [[43.771,-18.317,6.924],[42.897,17.336,6.372],[42.115,24.428,7.113],
   [-19.562,52.41,5.841],[19.89,51.762,6.257],[-23.372,61.24,5.362],[27.624,49.212,5.9],
   [-22.327,-72.182,5.89],[22.411,-71.622,5.566]]){
   plant(0,...pt(x,z),h,true)
  }
  for(let j=0;j<16;j++){
   for(const x of [40.841,43.091]){
    const z=(j<8?-1:1)*(14.495+(j%8)*.813)
    tree(2,...pt(x,z),.891+random()*.211,0x94aa66,random()*TAU,.07)
   }
   for(const s of [-1,1])tree(2,...pt(s*18.122,45.573+j*.575),.873+random()*.183,0x90ac61,random()*TAU,.049)
  }
 }
 random=seeded(2074260373)
 for(let [x,y,z,h] of kit.hillTrees||[])tree(random()<.5?0:1,x,z,h,random()>.42?0x86ad82:0xc1d69e,random()*TAU,y)
 // Reed clumps trace changing shorelines.
 for(let water of map.water)each(water.poly,l=>{
  if(l.L<3||cut(l)||water.id==='FZJ'&&hypot(l.x-340.1,l.z+224.17)<12.81&&hypot(l.x+l.u*l.L-340.1,l.z+l.v*l.L+224.17)<12.81)return
  for(let t=1;t<l.L-1;t+=2.86){
   let [p,q]=l.at(t);if(random()>.39||inRoad(p,q,.93)||courtBank(p,q))continue
   for(let j=0;j<4;j++){
    const side=polygon(water.poly,...l.at(l.L*.5,.28))?1:-1
    let [x,z]=l.at(Math.min(l.L-.21,t+j*.46),side*(1.02+random()*.513))
    tree(3,x,z,.768+.565*random(),0xaee199,undefined,-.076)
   }
  }
 },true)
 // Independent sampling keeps tree, lamp and collision positions stable.
 random=seeded(4014429717)
 const edgeRandom=seeded(7603)
 let rushes=0,tufts=0
 const bunch=(x,z,h,y)=>{
   const {m,h:r,a:leaf}=tree.bank
   const w=h/r
   const color=edgeRandom()>.37?0x88cd74:0xcbea94
   const orientation=edgeRandom()*TAU
   if(y<-.06&&hypot(x-340.1,z+224.17)<14.448)return false
   if(y>-.06&&(kit.canRoot&&!kit.canRoot(x,z,1)||hypot(x-107,z+397)<25.59))return false
   batch(leaf,m,x,y,z,w,w,w,orientation,color,'herb')
   return true
 }
 detail(true)
 for(const water of map.water)each(water.poly,l=>{
   if(cut(l))return
   let side=polygon(water.poly,...l.at(l.L*.5,.69))?1:-1
   for(let t=.8;t<l.L-.2;t+=1.23){
    const [x,z]=l.at(t,.54*side)
    const patch=Math.sin(x*.164+z*.284)+Math.sin(z*.39-x*.18)
    if(patch<.62||courtBank(x,z)||inRoad(x,z,1.4)||onDeck(x,z)||hypot(x-108,z+110)<37)continue
    for(let j=0;j<4;j++){
      const [u,v]=l.at(t+edgeRandom()*1.13,(.963+edgeRandom()*.68)*side)
      if(bunch(u,v,.363+edgeRandom()*.483,-.064))rushes++
    }
   }
 },true)
 for(const {l,w,road} of lines){
   if(road.entry||road.bridge||road.type==='bridge'||road.type==='street'||road.covered||w>7.8)continue
   for(let t=1.4;t<l.L-2;t+=3.38+edgeRandom()*2.65){
    const s=edgeRandom()>.5?1:-1
    const [x,z]=l.at(t,s*(w*.5+1.37+edgeRandom()))
    if(!clear(x,z,.47)||inBlock(x,z,.68)||inRoad(x,z,.54)||keepOpen(x,z,.46)||kit.heightAt?.(x,z)>.03)continue
    if(!map.zones.some(o=>polygon(o.poly,x,z))||map.plazas?.some(o=>polygon(o.poly,x,z)))continue
    for(let i=0;i<3;i++)if(bunch(x+edgeRandom()*.44,z+edgeRandom()*.51,.096+edgeRandom()*.149,-.052))tufts++
   }
 }
 detail(false)
 console.info('Riparian and verge grasses',rushes,tufts)
 // Surrounding building masses use only the separate neighbourhood footprints.
 // The surrounding residential streets, retail and service station are built by district.js.
  // Preserve the tightly spaced avenue on the plaza, where random
 // vegetation is intentionally excluded. Grates sit in the pavement.
 for(let side of [-1,1]){
  let j=0
  for(let f of [-31.23,-22.89,-16.7,57.35]){
   j++
   const u=side*(side>0?31.95:31.08),[x,z]=gatePoint(u,-f)
   const h=5.81+.437*(j%4)+.32*side
   if(!clear(x,z,1.36)||inRoad(x,z,.61)||inBlock(x,z,2.1))continue
   // The approach trees have supports, like those in the aerial.
   plant(0,x,z,h,true)
   gatePlane(0x4d4940,u,.028,-f,1.45,1.45)
   detail(true)
   for(let s of [-1,1]){
    gateway(0xb5b5aa,u+s*.724,.034,-f,.061,.05,1.49)
    gateway(0xb5b5aa,u,.034,-f+s*.724,1.49,.05,.061)
    for(let k=-3;k<=3;k++)gateway(0x4a5452,u+s*.416,.045,k*.202-f,.563,.022,.082)
    let [a,b]=gatePoint(u+s*.304,-f)
    let g=new T.CylinderGeometry(.036,.04,1.902,6).rotateZ(s*.225).rotateY(angle).translate(a,.958,b)
    add(new T.Mesh(g,mat(0x328280)))
   }
   cyl(0x295958,x,1.87,z,.16,.16,.118,8)
   detail(false)
   ao(x,z,5.8,4.68,.056,angle)
  }
 }
 // Fill individual gaps by the classroom wings. Leave entrances, the
 // bicycle rails, pedestrian crossings and the central sightline open.
 const rowRand=seeded(4173)
 for(const [z,slots] of [[-229.525,[-6.84,4.24,26.19,40.88,48,65.68,88.62,118,133.86,150.31,172.23,181.63]],
                      [-214.18,[-56.209,26.03,61.055,66.88,82.44,90.17,116.29,138.31,149.65,173.96,211.87]],[-231.15,[-50.84]]]){
  for(let x of slots){
   if(!clear(x,z,1.35)||inBlock(x,z,3.604)||inRoad(x,z,.611)||keepOpen(x,z,1.21))continue
   let h=tree.spine(x,z,7.19+rowRand()*2.393,rowRand()*TAU,.031)
   reserve(x,z,2.16);obstacles.push({x,z,r:.284,kind:'tree',crown:h})
   ao(x,z,h*.94,h*.88,.041);ao(x,z,1.4,1.43,.047)
  }
 }
 // Small, separate pockets rather than a single scatter rate. In the two
 // overhead views the sports precinct and north road are much more shaded
 // than the ceremonial axis. Protect the long view across the front lawn.
 const woodland=kit.woodland=[]
 const west=map.zones.find(p=>p.id==='河西')||map.zones[0]
 for(const [id,X,Z,U,V,N]of [
  ['gym',-215,-202,88,46,178],['corner',-149,-182,68,35,107],
  ['field',-224,-353,54,103,145],['running',-328,-400,91,121,115],
  ['axis',-33,-313,31,122,112],['chamber',-24,-413,106,40,117],
  ['west',64,-427,51,45,99],['east',157,-427,49,45,106],
  ['hedge',196,-379,42,74,137],['shore',221,-289,31,69,73],
  ['lanes',-120,-544,107,80,106],['garden',53,93,41,48,65]
 ]){
  const rng=seeded(43891+X*11-Z*51)
  for(let i=0;i<N;i++){
   const a=TAU*rng(),r=sqrt(rng()),x=X+r*U*cos(a),z=Z+r*V*sin(a)
   const h=6.27+3.94*rng(),type=rng()>.539?0:1
   if(!polygon(west.poly,x,z)||abs(z+222)<13&&x>-61&&x<219||
      x>195.35&&x<208.2&&z>-387.6&&z<-378||hypot(x-108,z+391)<23||hypot(x+49,z-23)<80||hypot(x-108,z+110)<46||
      abs(x)<57&&abs(z+166)<47||abs(x-108)<31&&z<-375&&z>-462)continue
   if(!clear(x,z,h*.348)||inRoad(x,z,1.842)||inBlock(x,z,h*.523+.478)||shoeLevel(x,z,0)>.004||
      wallRuns.some(w=>w.distance(x,z)<2.32)||kit.heightAt?.(x,z)>.07||lecture(x,z,4.3))continue
   if(plant(type,x,z,h))woodland.push({x,z,h,type,id})
  }
 }
 random=seeded(306281094)
 // East flights of the library. The original plaza is paved. Reopen
 // only the two strips of lawn visible beside the flight in TC24.
 {
  const rng=seeded(8117191)
  for(const s of [-1,1]){
   const z=-166+s*12.849
   box('grass',40.525,.043,z,2.08,.091,11.326)
   grounds.push({poly:rect(40.525,z,2.155,11.417),height:.089})
   for(let j=0;j<122;j++){
    const x=39.64+rng()*1.801,y=z+10.959*(rng()-.5)
    tree(3,x,y,.115+rng()*.114,j%4===0?0xa8b669:0xacbe76,rng()*TAU,.074)
   }
  }
  for(const [x,z,h,i,col] of [
   [56.866,-172.492,11.772,1,0xc5d5a7],[60.253,-179.003,14.737,0,0xceceb6],
   [58.492,-188.142,12.438,1,0xeec28a],[65.18,-190.556,12.959,1,0xd5c580],
   [59.379,-156.042,12.121,1,0xc3dca8],[59.411,-147.527,13.352,0,0xb9cf83],
   [63.09,-131.958,11.451,1,0xc8d995],[58.337,-138.127,12.32,1,0xc9ad7d]
  ]){
   tree(i,x,z,h,col,rng()*TAU,-.024)
   obstacles.push({x,z,r:i?.27:.175,kind:'tree',crown:h})
   ao(x,z,h*.973,h*.867,-.02)
  }
 }
 random=seeded(902193502)
 console.info('West groves',woodland.length)
 return {lines,curbs,inCourt,keepOpen:(x,z,r)=>keepOpen(x,z,r)||yuanpeiBed(x,z,r)||rockReserve(x,z,r),ao,lake,spill,glowMat,stamp:quad,plant,scenicTree:tree,lamp,bench,inBlock,inRoad,clear,reserve,ramps,addPaving,shoeLevel,contact:shade}
}



