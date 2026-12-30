// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | b61597b89a8e050b
// Glazed openings use an air gap and real, occluding furnishings behind
// them. A weak cool tint and an edge reflection leave oblique views readable.
import * as T from './three.module.js'
// Formed side shells. Profile in depth and height, narrowed near the lip,
// with the outer rails and lower back support modelled separately.
export function chairShell(){
 const curve=[
  [-.207,-.044,.175],[-.205,-.014,.193],[-.182,.011,.201],[-.134,.018,.205],
  [.083,.004,.205],[.141,.018,.205],[.163,.044,.201],[.182,.114,.197],
  [.191,.274,.186],[.204,.329,.183],[.208,.352,.166],[.213,.361,.141],
  [.228,.358,.14],[.232,.346,.169],[.224,.249,.187],[.207,.072,.202],
  [.192,.016,.208],[.164,-.014,.208],[.101,-.026,.208],[-.181,-.017,.202],
  [-.192,-.046,.179]
 ]
 const xyz=[],uv=[],indices=[],end=[]
 let n=curve.length
 for(let i=0;i<n;i++){
  const [z,h,w]=curve[i]
  end.push(new T.Vector2(z,h))
  for(const sign of [-1,1]){xyz.push(sign*w,h,z);uv.push((sign+1)/2,i/n)}
  const a=2*i,b=2*((i+1)%n)
  indices.push(a,b,b+1,a,b+1,a+1)
 }
 // Side plates use their own normals to keep the rollover highlights.
 const tris=T.ShapeUtils.triangulateShape(end,[])
 for(const sign of [-1,1]){
  const base=xyz.length/3
  for(const [z,h,w] of curve){xyz.push(sign*w,h,z);uv.push(z,h)}
  for(const [a,b,c]of tris)indices.push(base+a,base+(sign<0?b:c),base+(sign<0?c:b))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 g.userData.distScale=.61
 return g
}

const layers=new WeakMap()
export function glazing(kit,rail=false){
 const defs=layers.get(kit)??{}
 layers.set(kit,defs)
 const key=rail?'rail':'sash'
 if(defs[key])return defs[key]
 if(!kit.shade)return 0x7395a1
 const m=new T.MeshStandardMaterial({color:rail?0x6c919d:0x627f8a,roughness:.128,metalness:.32,
   envMapIntensity:.79,transparent:true,opacity:rail?.521:.491,depthWrite:false})
 m.name=rail?'夹胶护栏':'门窗清玻璃'
 kit.shade(m,0,m.name)
 const old=m.onBeforeCompile
 m.onBeforeCompile=(s,r)=>{
  old.call(m,s,r)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
vec3 windowRay=normalize(cameraPosition-sxP);
float edge=pow(1.-clamp(dot(normalize(sxN),windowRay),0.,1.),3.);
float horizon=smoothstep(.01,.21,-windowRay.y);
float lightSky=(.019+.043*horizon)*(1.-sxNight);
diffuseColor.a=clamp(diffuseColor.a*(1.-.36*sxNight)+edge*.49,0.,.83);
outgoingLight=outgoingLight*(.32+.12*edge)+lightSky*vec3(.45,.65,.72);
#include <opaque_fragment>`)
 }
 return defs[key]=m
}

// One instanced colour batch per section. The ceiling bounce follows the
// downlights without attaching a shadow-casting point light to each fitting.
export function indoorFinish(kit,name,code,source=null){
 if(!kit.shade)return source||'generic'
 const m=source??new T.MeshStandardMaterial({color:0xffffff,roughness:.697,metalness:.023})
 if(!m.isMaterial)return m
 m.name=name
 if(!source)kit.shade(m,0,'nsRoom'+name)
 const shade=m.onBeforeCompile
 m.onBeforeCompile=(s,r)=>{
  shade.call(m,s,r)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>')
 }
 return m
}
export function tube(kit){
 const defs=layers.get(kit)??{}
 layers.set(kit,defs)
 return defs.light??=indoorFinish(kit,'室内灯带',`
outgoingLight=vec3(1.,.924,.78)*(1.64+.429*sxNight);
`)
}

const entries=new WeakMap()
// Keep moving door hardware outside the static batches. Hardware for the
// whole entrance bank shares one instanced draw, with a second for glass.
export function entranceLeaves(kit,p,width,y,h){
 const step=width/4
 if(kit.object||!kit.scene?.isScene){
  // Editable static open state for the Blender assembly.
  for(const d of [-1,1]){
   p.box(glazing(kit),d*step*1.49,y+h*.5,.193,step-.043,h-.088,.032)
   p.box(0x455050,d*step*1.04,y+h*.49,.192,.059,h-.07,.087)
  }
  return
 }
 let list=entries.get(kit)
 if(!list){list=[];entries.set(kit,list)}
 const q={p,y,step,open:0,broken:new Set(),hardware:[],panes:[]}
 for(const d of [-1,1]){
  const x=d*step*.5,mid=y+h*.5
  const box=(t,u,Y,v,w,height,depth)=>q.hardware.push({d,t,u,Y,v,w,height,depth})
  const ink=0x384045,steel=0xc8c9bf
  q.panes.push({d,u:x,Y:mid,v:.198,w:step-.044,height:h-.109,depth:.031})
  for(const s of [-1,1]){
   box(ink,x+s*(step/2-.022),mid,.196,.043,h-.082,.064)
   box(ink,x,mid+s*(h/2-.083),.196,step,.104,.068)
   box(steel,x-d*step*.383,y+1.2,.198+s*.101,.033,1.416,.037)
   for(const j of [-1,1])box(0xb8bebd,x-d*step*.383,y+1.2+j*.639,.198+s*.043,.027,.028,.087)
  }
  box(0x5184a5,x,y+1.033,.195,step-.054,.106,.047)
  for(let i=-2;i<=2;i++)box(0xcfdfe4,x+i*step*.166,y+1.034,.222,.035,.037,.006)
 }
 list.push(q)
}
export function assembleDoors(kit){
 const list=entries.get(kit)
 if(!list?.length)return
 const cube=new T.BoxGeometry(),tmp=new T.Object3D(),color=new T.Color()
 function create(name,m){
  const g=new T.InstancedMesh(cube,m,list.reduce((n,q)=>n+q[name].length,0))
  g.name=name==='panes'?'感应门玻璃':'感应门五金'
  g.instanceMatrix.setUsage(T.DynamicDrawUsage)
  g.receiveShadow=true
  let start=0
  for(const q of list)for(const s of q[name]){
   s.index=start++
   if(s.t)g.setColorAt(s.index,color.setHex(s.t))
  }
  kit.scene.add(g)
  return g
 }
 const panes=create('panes',glazing(kit))
 const trim=create('hardware',kit.mat('generic'))
 function pose(q){
  for(const kind of ['panes','hardware']){
   const g=kind==='panes'?panes:trim
   for(const s of q[kind]){
    const [x,z]=q.p.p(s.u+q.open*s.d*q.step*.996,s.v)
    tmp.position.set(x,q.broken.has(s.d)?-4000:s.Y,z)
    tmp.rotation.y=q.p.a
    tmp.scale.set(s.w,s.height,s.depth)
    tmp.updateMatrix()
    g.setMatrixAt(s.index,tmp.matrix)
   }
   g.instanceMatrix.needsUpdate=true
  }
 }
 for(const q of list)pose(q)
 for(const g of [panes,trim]){g.computeBoundingSphere();g.boundingSphere.radius+=2}
 kit.entrances=list
 kit.doorSystem={panes,trim,pose}
 kit.updateDoors=(eye,dt,snap=false)=>{
  let close=false
  for(const q of list){
   const [u,v]=q.p.local(eye.x,eye.z)
   const inBand=Math.abs(eye.y-q.y-1.12)<1.854
   const range=Math.max(Math.abs(v),Math.abs(u)*1.33)
   if(Math.abs(u)+Math.abs(v)<105)close=true
   const active=inBand&&(range<3.91||q.open>.09&&range<4.668)||!!kit.crowdDoor?.(q)
   if(snap){
    const t=kit.crowdDoor?.(q)?1:inBand?T.MathUtils.smoothstep(4.31-range,0,2.41):0
    if(q.open!==t){q.open=t;pose(q)}
    continue
   }
   if(+active===q.open)continue
   q.open=active?Math.min(1,q.open+dt*2.79):Math.max(0,q.open-dt*1.269)
   // Do not leave a closed leaf across a newly teleported player.
   if(active&&range<1.434)q.open=1
   pose(q)
  }
  panes.visible=trim.visible=close
 }
}
// Potted plants under glass. Slender arching feather palms and smaller
// split-leaf rosettes share instanced meshes with the study rooms.
const {sin}=Math
const plants=new WeakMap()
function buildLeafMesh(palm,far=false){
 const xyz=[],faces=[],uv=[],colors=[]
 function ribbon(n,point){
  const base=xyz.length/3
  for(let j=0;j<=n;j++){
   const t=j/n
   for(let i=-1;i<=1;i++){
    xyz.push(...point(t,i))
    const s=(.64+.49*t)*(i===0?1.22:1)
    colors.push(s,s,s*.87);uv.push((i+1)/2,t)
    if(i>-1&&j){
     let k=base+j*3+i+1
     faces.push(k-4,k-3,k,k-4,k,k-1)
    }
   }
  }
 }
 for(let j=0;j<(palm?13:19);j++){
  const k=(j+.5)/(palm?13:19)
  const a=j*2.4+.21*sin(j*16.1),c=Math.cos(a),s=Math.sin(a)
  const r=(palm?.607:.671)*(1-.72*k)*(.901+.13*Math.cos(j*7.11))
  const h=palm?.79+k*.61:.31+k*.56
  function root(t){
   const reach=r*(.045+.229*t+.726*t*t)
   return [c*reach,h*(1.31*t-.331*t*t)-(.81-.614*k)*t**4,s*reach]
  }
  ribbon(far?(palm?5:3):palm?12:9,(t,i)=>{
   const [x,y,z]=root(t)
   const w=palm?.008*(1.-.73*t):.115*(.042+Math.sin(Math.PI*t)**.84)
   return [x-s*i*w,y-.24*w*Math.abs(i),z+c*i*w]
  })
  const leaves=far?6:14
  if(palm)for(let l=0;l<leaves;l++)for(const sign of [-1,1]){
   const w=.36+.614*(l+(sign<0?.27:0))/leaves
   const [x,y,z]=root(w)
   const span=.067+.179*sin((w-.35)*4.83)**.65
   ribbon(far?1:3,(t,i)=>{
    const breadth=sign*t*span
    const radial=span*t*(.48+.516*w)+i*(far?.043:.0181)*(.716+.41*sin(Math.PI*t)-.61*t*t)
    const height=.0163*(1-Math.abs(i))+.126*span*t-.561*span*t*t+(1-w)*.201*t
    return [x+c*radial-s*breadth,y+height,z+s*radial+c*breadth]
   })
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,array,size] of [['position',xyz,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(array,size))
 g.setIndex(faces);g.computeVertexNormals()
 // Preserve the same frond axes, bend, colour and canopy size at distance.
 if(!far)g.farShell=buildLeafMesh(palm,true)
 g.userData.distScale=palm?.384:.485
 return g
}
export function plantPot(kit,frame,u,y,v,height,tone=0x589048,palm=false,angle=0){
 if(!kit.batch)return
 let q=plants.get(kit)
 if(!q){
  const foliage=indoorFinish(kit,'室内观叶植物',`
outgoingLight+=diffuseColor.rgb*(.069+.248*sxNight);
`)
  if(foliage.isMaterial){
   foliage.side=T.DoubleSide;foliage.vertexColors=true;foliage.roughness=.572
  }
  q={foliage,low:buildLeafMesh(false),high:buildLeafMesh(true)}
  plants.set(kit,q)
 }
 const [x,z]=frame.p(u,v)
 kit.batch(palm?q.high:q.low,q.foliage,x,y,z,height,height,height,angle,tone,'室内盆栽')
}
