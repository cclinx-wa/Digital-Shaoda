// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 4caadcb0f38538b6
// Render-on-demand geometry for ordinary rooms, circulation and furnishings.
// Kept in the existing renderer, with the same lighting, exposure and weather.
import * as T from './three.module.js'
import {roomGlyphs} from './roomStyle.js'
import {matrixOf,slabGeometry} from './insideParts.js'
import {shellMask} from './envelope.js'
const V=T.Vector3,M=T.Matrix4,{min,max,abs,hypot,floor,ceil}=Math
const span=(x,a,b)=>x<a?a-x:x>b?x-b:0
const tint=new T.Color(),matrix=new M()
function glyphs(group,buildings){
 const C=document.createElement('canvas'),columns=16,pitch=64
 const text=[...new Set(roomGlyphs+'楼层出口入口楼梯号门办公室卫生间阅览室上行下行走廊资料推定一二三四五六七八九十-·更衣柜西区–东安全'+buildings.map(b=>b.title).join(''))]
 // WebGL 2 accepts rectangular atlases. Reserve a few cells for new
 // signs and expand in single rows rather than doubling the texture.
 C.width=columns*pitch;C.height=max(9,ceil((text.length+8)/columns))*pitch
 const g=C.getContext('2d')
 g.font='600 51px "Microsoft YaHei", sans-serif';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff'
 text.forEach((ch,i)=>g.fillText(ch,(i%columns+.5)*pitch,(floor(i/columns)+.52)*pitch,pitch-6))
 const texture=new T.CanvasTexture(C)
 texture.anisotropy=4;texture.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map:texture,vertexColors:true,transparent:true,depthWrite:false,alphaTest:.05,polygonOffset:true,polygonOffsetFactor:-2})
 const mesh=new T.Mesh(new T.BufferGeometry(),mat)
 mesh.name='室内导视 · 字模';mesh.renderOrder=3;mesh.frustumCulled=false;group.add(mesh)
 function rebuild(signs){
  const coords=[],uv=[],colors=[]
  for(const o of signs){
   const symbols=[...o.text],n=symbols.length
   const width=min(o.h*.91,o.w/max(1,n)*.948),height=min(o.h,width*1.47)
   tint.setHex(o.fg??0xffffff)
   let i=0
   for(const c of symbols){
    const j=text.indexOf(c)
    const left=width*(i++-n/2)
    if(j<=0)continue
    for(const k of [0,1,3,0,3,2]){
     const u=k&1,v=k>>1,t=left+u*width
     coords.push(o.x+t*o.ux-o.uz*.003,o.y+(v-.5)*height,o.z+t*o.uz+o.ux*.003)
     uv.push((j%columns+u)/columns,1-(floor(j/columns)+1-v)*pitch/C.height)
     colors.push(tint.r,tint.g,tint.b)
    }
   }
  }
  mesh.visible=!!coords.length
  mesh.geometry.dispose()
  const b=mesh.geometry=new T.BufferGeometry()
  b.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  b.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  b.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 }
 return {rebuild}
}
// A small, camera-local footprint atlas. It is rebuilt only on a sector
// change, so chairs and cabinets stay grounded without per-item shadow maps.
function contactMap(){
 const C=document.createElement('canvas')
 C.width=C.height=768
 const g=C.getContext('2d',{alpha:false}),step=C.width/64,t=new T.CanvasTexture(C)
 t.generateMipmaps=false;t.minFilter=T.LinearFilter
 const anchor={value:new V(0,-200,0)}
 function rebuild(at,items){
  const x=floor(at.x)-32,z=floor(at.z)-32
  anchor.value.set(x,at.y,z)
  g.setTransform(1,0,0,1,0,0)
  g.fillStyle='#fff';g.fillRect(0,0,768,768)
  for(const o of items){
   if(o.y0>at.y+.92||o.y1<at.y+.02||o.y0<at.y-.35||
    abs(o.x-at.x)>32+o.w*.5||abs(o.z-at.z)>32+o.d*.5||
    o.role==='step'||o.role==='trim'||o.role==='sign'||o.role==='door')continue
   g.setTransform(step*o.ux,step*o.uz,-step*o.uz,step*o.ux,step*(o.x-x),step*(o.z-z))
   const bottom=o.y0-at.y
   g.fillStyle=bottom<.11?'rgba(0,0,0,.085)':'rgba(0,0,0,.044)'
   for(const b of [.064,.11,.19,.31]){
    g.fillRect(-o.w*.5-b,-o.d*.5-b,o.w+2*b,o.d+2*b)
   }
  }
  t.needsUpdate=true
 }
 return {t,anchor,rebuild}
}
function paint(kit,ao,type){
 const pool=type==='poolWater',metal=type==='metal',light=type==='light',frost=type==='frosted',glass=type==='glass'||pool||frost
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:frost?.68:glass?.115:metal?.38:type==='floor'?.46:.78,
  metalness:glass?.13:metal?.48:.015,transparent:glass,opacity:pool?.38:glass?.238:1,
  depthWrite:!glass,envMapIntensity:glass?.96:.42,side:T.FrontSide})
 m.name='室内 · '+type
 m.customProgramCacheKey=()=>'campus-room-surface-'+type
 m.onBeforeCompile=s=>{
  s.uniforms.indoorDark=kit.darkness;s.uniforms.poolSeconds=kit.clock
  s.uniforms.floorAO={value:ao.t};s.uniforms.floorRef=ao.anchor
  s.vertexShader='varying vec3 roomP; varying vec3 roomL;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 posRoom=vec4(transformed,1.);
   roomL=transformed;
   #ifdef USE_INSTANCING
    posRoom=instanceMatrix*posRoom;
   #elif defined(USE_BATCHING)
    posRoom=batchingMatrix*posRoom;
   #endif
   roomP=(modelMatrix*posRoom).xyz;
   #include <project_vertex>`)
  s.fragmentShader=`
   varying vec3 roomP; varying vec3 roomL;
   uniform float indoorDark;uniform float poolSeconds;
   uniform sampler2D floorAO;
   uniform vec3 floorRef;
   float roomHash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.3);return fract((p3.x+p3.y)*p3.z);}
   float roomGrain(vec2 p){vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);return mix(mix(roomHash(i),roomHash(i+vec2(1.,0.)),t.x),mix(roomHash(i+vec2(0.,1.)),roomHash(i+1.),t.x),t.y);}`
    +'\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    ${type==='poolLining'?`
      vec2 tile=roomP.xz*4.;
      vec2 seam=smoothstep(vec2(.47)-fwidth(tile)*.3,vec2(.495)+fwidth(tile)*.7,abs(fract(tile)-.5));
      float atten=1.-smoothstep(6.,18.,length(roomP-cameraPosition));
      float gloss=sin(5.*roomP.x+poolSeconds*.31)+sin(roomP.z*7.-poolSeconds*.56)+sin(4.3*(roomP.z+roomP.x)+poolSeconds*.49);
      float caustic=1.-smoothstep(0.,.48,abs(gloss));
      diffuseColor.rgb*=.97+roomHash(floor(tile))*.115+(caustic*.24-.264*max(seam.x,seam.y))*atten;
    `:type==='wood'?`
      vec2 w=vec2(roomL.x+roomL.y*.37,roomL.z+roomL.y*.56);
      float figure=roomGrain(w*vec2(6.,137.)+vec2(.1,sin(w.x*5.)*1.2));
      diffuseColor.rgb*=.89+.21*figure;
    `:type==='floor'||type==='ceiling'?`
      vec2 tile=roomP.xz/${type==='floor'?'.825':'.61'};
      vec2 cell=abs(fract(tile)-.5);
      vec2 edge=1.-smoothstep(vec2(.494)-fwidth(tile)*.47,vec2(.502)+fwidth(tile)*.47,cell);
      float scatter=roomHash(floor(tile));
      float grain=roomHash(floor(roomP.xz*228.));
      float nearTile=1.-smoothstep(8.,24.,length(cameraPosition-roomP));
      diffuseColor.rgb*=.963+.047*scatter+grain*.038-nearTile*(1.-edge.x*edge.y)*.265;
    `:type==='solid'?`
      float grass=roomHash(floor((roomP.xz+roomP.y*vec2(.3,1.))*184.));
      diffuseColor.rgb*=.976+.036*grass;
      diffuseColor.rgb*=.88+.12*smoothstep(-.51,-.27,roomL.y);
    `:''}
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    ${pool?`
     vec2 basin=roomP.xz;
     float waveTime=poolSeconds*.73;
     vec2 waves=vec2(sin(7.*basin.x+waveTime)+.7*sin(13.*basin.y-waveTime),
        cos(9.*basin.y+waveTime)+.62*cos(6.*(basin.x+basin.y)-waveTime));
     normal=normalize(normal+mat3(viewMatrix)*vec3(waves.x,0.,waves.y)*.074);
    `:''}
   `).replace('#include <opaque_fragment>',`
    ${light?`outgoingLight=diffuseColor.rgb*(2.15+indoorDark*.73);`:pool?` 
      float edge=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
      outgoingLight+=mix(diffuseColor.rgb*vec3(.07,.19,.25),vec3(.47,.66,.72),edge*.65);
      diffuseColor.a=.325+edge*.38;
    `:frost?`
      float fine=roomHash(floor(vec2(roomP.x+roomP.z,roomP.y)*177.));
      float stripe=1.-smoothstep(.006,.013,abs(mod(roomP.y-.855,.091)-.045));
      float high=roomP.y<3.8&&roomP.z>682.8&&roomP.z<687.4&&roomP.x>142.89&&roomP.x<166.21
         ?smoothstep(2.3,2.36,roomP.y):smoothstep(.31,.36,roomL.y);
      outgoingLight+=vec3(.30,.35,.36)*(.978+.045*fine-.067*stripe)*(.95-.56*indoorDark);
      diffuseColor.a=mix(.997,.29,high);
    `:glass?'':`
      float rig=.84+.16*max(0.,sin(roomP.x*1.33)*cos(roomP.z*1.33));
      vec3 bounce=mix(vec3(.215,.192,.169),vec3(.47,.383,.286),indoorDark);
      outgoingLight+=diffuseColor.rgb*bounce*rig;
      ${type==='floor'?`
       vec3 u=roomP-floorRef;
       if(max(abs(u.x-32.),abs(u.z-32.))<31.95 && abs(u.y)<.205)outgoingLight*=.18+.82*texture2D(floorAO,vec2(u.x,64.-u.z)/64.).r;
      `:''}
    `}
    #include <opaque_fragment>`)
 }
 return m
}
export function indoorView(ctx,inside){
 const {camera,scene,kit,quality,renderer}=ctx
 const group=new T.Group();group.name='校舍 · 室内实景及推定布置';scene.add(group)
 const mask=shellMask(ctx),text=glyphs(group,inside.buildings),ao=contactMap()
 // A low rooftop utility room retains the original, thin roof and outer
 // walls. Casting with the inner faces lets filtered sunlight through their
 // junctions. Use the sun-facing depth of opaque shell boxes for this view
 // only. Keep the original cutout depth shader and all exterior settings.
 const housings=new Set()
 for(const {m,tag,d} of kit.levels){
  const a=m.material
  if(!tag&&!d&&m.isInstancedMesh&&m.geometry.type==='BoxGeometry'&&a?.side===T.FrontSide&&
     !a.transparent&&a.shadowSide===null)housings.add(a)
 }
 let enclosed=false
 function roofShadows(active){
  const insidePlant=!!active?.l.plant
  if(enclosed===insidePlant)return
  enclosed=insidePlant
  for(const m of housings)m.shadowSide=enclosed?T.FrontSide:null
  renderer.shadowMap.needsUpdate=true
 }
 const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(.5,.5,1,10)
 const mats=new Map(),bins=new Map(),panels=new Map()
 const look=new V(1e6,1e6,1e6)
 let shown=new Set(),invalid=true,q=-1,frames=0,rev=0,pieces=0,signs=0,stamp=''
 function paintKey(p){
  if(p.frost)return 'frosted'
  if(p.shape==='slab')return p.role==='ceiling'?'ceiling':'floor'
  return ['glass','wood','light','metal','poolLining','poolWater'].includes(p.mat)?p.mat:'solid'
 }
 function material(p){
  const key=paintKey(p)
  if(!mats.has(key)){
   const m=paint(kit,ao,key)
   if(p.shape==='slab')m.color.setHex(p.color)
   mats.set(key,m)
  }
  return mats.get(key)
 }
 function geometry(p){return p.shape==='slab'?slabGeometry(p):p.shape==='box'?cube:rod}
 function batch(p){
  const circular=p.shape!=='box'
  const k=paintKey(p)+(circular?'-round':'')
  let row=bins.get(k)
  if(!row)bins.set(k,row={k,items:[],mat:material(p),geo:circular?rod:cube})
  row.items.push(p)
 }
 function pack(row){
  const {items,mat,geo}=row,n=items.length
  let m=row.mesh
  if(!n){if(m)m.visible=false;return}
  if(!m||m.instanceMatrix.count<n){
   if(m){m.removeFromParent();m.dispose()}
   const size=max(128,2**ceil(Math.log2(n*1.05)))
   m=row.mesh=new T.InstancedMesh(geo,mat,size)
   m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(size*3),3)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage)
   m.name='室内 · '+row.k;m.castShadow=!mat.transparent
   m.receiveShadow=!mat.transparent;m.frustumCulled=false
   m.matrixAutoUpdate=false;group.add(m)
  }
  m.visible=true;m.count=n
  for(let j=0;j<n;j++){
   const o=items[j]
   m.setMatrixAt(j,matrixOf(o,matrix));m.setColorAt(j,tint.setHex(o.color))
   if(o.door!=null){o.slot=j;o.batch=row.k;o.batchVersion=rev}
  }
  for(const a of [m.instanceMatrix,m.instanceColor]){
   a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
  }
 }
 function move(door){
  for(const p of door.parts){
   if(p.batchVersion!==rev||p.removed)continue
   const row=bins.get(p.batch),m=row?.mesh
   if(!m?.visible||row.items[p.slot]!==p)continue
   m.setMatrixAt(p.slot,matrixOf(p,matrix))
   m.instanceMatrix.addUpdateRange(p.slot*16,16)
   m.instanceMatrix.needsUpdate=true
  }
 }
 function panel(p){
  if(panels.has(p.key))return
  const mesh=new T.Mesh(geometry(p),material(p))
  mesh.name=p.sector+' · '+p.role;mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
  group.add(mesh);panels.set(p.key,mesh)
 }
 function refresh(next){
  const labels=[],items=[],want=new Set()
  pieces=0;rev++
  for(const s of shown)if(!next.has(s))s.visible=false
  shown=next
  for(const row of bins.values())row.items.length=0
  for(const s of shown){
   s.visible=true
   for(const p of inside.touch(s).parts){
    if(p.removed||p.cuts?.length)continue
    if(p.shape==='sign'){labels.push(p);continue}
    if(p.shape==='slab'){want.add(p.key);panel(p)}
    else batch(p)
    if(!s.distant)items.push(p)
    pieces++
   }
  }
  for(const [k,o] of panels)if(!want.has(k)){
   o.removeFromParent();o.geometry.dispose();panels.delete(k)
  }
  for(const row of bins.values())pack(row)
  text.rebuild(labels);signs=labels.length
  const here=inside.at(look.x,look.y,look.z)
  ao.rebuild({x:look.x,z:look.z,y:here?.l.y??0},items)
  mask.update(shown,look)
  renderer.shadowMap.needsUpdate=true
 }
 function update(dt,manual){
  const pos=camera.position
  frames++
  const fq=quality()
  if(!invalid&&q===fq&&abs(look.y-pos.y)<.61&&look.distanceToSquared(pos)<(manual?.04:2.42))return
  look.copy(pos);q=fq
  const reach=[17,22,27,34][q],vertical=[5.5,7.1,8.4,10.7][q]
  const {x,y,z}=pos,next=new Set(),candidates=[]
  const active=inside.at(x,y,z),inRoom=active&&!active.l.native
  roofShadows(active)
  inside.scan(x-reach,y-vertical,z-reach,x+reach,y+vertical,z+reach,s=>{
   const a=span(x,s.x0,s.x1),b=span(z,s.z0,s.z1),h=span(y,s.l.y,s.top??s.l.top)
   const D=a*a+b*b+h*h*2.4
   if(s.room){
    if(inRoom&&s.b===active.b&&s.l!==active.l&&h>1.2)return
    const dist=[9.6,13,16.8,22.5][q]
    if(D<dist**2&&h<(inRoom?2.1:4.3))candidates.push([D,s])
   }else if(D<reach**2&&(!s.l.native||s.entries.length||s.boxes.length)){
    s.distant=D>20*20;next.add(s)
   }
  })
  candidates.sort((a,b)=>a[0]-b[0])
  for(let j=0;j<min(candidates.length,[10,18,26,42][q]);j++)next.add(candidates[j][1])
  const newStamp=floor(x/12)+'/'+floor(z/12)+'/'+floor(y/5)
  if(!invalid&&next.size===shown.size&&[...next].every(s=>shown.has(s))){
   if(stamp!==newStamp&&shown.size)mask.update(shown,look)
   stamp=newStamp;return
  }
  invalid=false;stamp=newStamp;refresh(next)
 }
 return {update,move,material,geometry,group,rebuild(){invalid=true},
  get stats(){return {sectors:shown.size,rooms:[...shown].filter(s=>!!s.room).length,pieces,panels:panels.size,rev,signs,mask:mask.stats}}}
}
