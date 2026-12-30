// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 74249aa95204e166
// Campus walkers. The three meshes for an actor use identical joint names,
// but keep independent inverse binds for their quantized geometry.
import * as T from './three.module.js'
import {GLTFLoader} from './GLTFLoader.js'
import {clone} from './vendor/SkeletonUtils.js'
import {KTX2Loader} from './vendor/KTX2Loader.js'
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js'
import {cityBike} from './cycle.js'
import {umbrella} from './umbrella.js'
const {sin,cos,PI,max,min,abs,hypot,atan2}=Math
const TAU=2*PI,clamp=(v,a,b)=>max(a,min(b,v))
const names=['casual-walker','hiker','dog-walker','cyclist']

// Waxed canvas day pack attached to the upper spine. Bake the whole
// accessory (including cords and brass zipper pulls) into one colour mesh.
// Local eyeglass rims follow the head. Narrow arms run back to the ears.
let frames
function glasses(){
 if(!frames){
  const rings=[]
  function wire(r,pts,closed=false){
   rings.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)),closed),closed?28:8,r,5,closed))
  }
  const sign=x=>Math.sign(x)*abs(x)**.776
  for(const k of [-1,1]){
   wire(.00146,Array.from({length:24},(_,i)=>{
    const a=TAU*i/24,x=.034+.0281*sign(sin(a))
    return [k*x,.047+.0192*sign(cos(a)),.111-2.23*x*x]
   }),true)
   wire(.00175,[[.061*k,.053,.106],[.076*k,.053,.082],[.080*k,.058,.009],[.078*k,.044,-.014]])
  }
  wire(.0017,[[-.008,.051,.111],[0,.054,.116],[.008,.051,.111]])
  frames=new T.Mesh(mergeGeometries(rings),new T.MeshStandardMaterial({color:0x2b3031,metalness:.39,roughness:.37}))
  frames.name='细边镜架';frames.castShadow=false
  for(const g of rings)g.dispose()
 }
 return frames.clone()
}
// Find the support vertices of both soles in the bind pose. Test only those
// vertices during playback. The capsule remains responsible for world contact.
function trainerSupport(data,m){
 if(data.support)return data.support
 const coords=m.geometry.attributes.position
 const lows=new Set()
 const a=p3()
 for(const side of [-1,1]){
  const limits=[]
  for(const along of [-1.01,-.54,-.24,-.085,0,.11,.44,1.22,2.76])for(const tilt of [-.13,.13])
   limits.push({along,tilt,low:20,vertex:null})
  for(let j=0;j<coords.count;j++){
   if(coords.getY(j)>-.74||side*coords.getX(j)<=0)continue
   m.getVertexPosition(j,a)
   for(const lim of limits){
    const v=a.y+lim.along*a.z+lim.tilt*a.x
    if(v<lim.low){lim.low=v;lim.vertex=j}
   }
  }
  for(const q of limits)if(q.vertex!==null)lows.add(q.vertex)
 }
 return data.support=Array.from(lows)
}
function curl(l,strength){
 const axis=at(l.digits[0][0]).sub(at(l.digits[3][0])).normalize().multiplyScalar(-l.side)
 drive(l.hand,turn(axis,.301+.061*strength).multiply(basis(l.hand)))
 for(let i=0;i<4;i++){
  const t=.065*i+strength
  const bends=[.483+.53*t,.457+.52*t,.13+.416*t]
  for(let j=0;j<3;j++){
   const joint=l.digits[i][j]
   drive(joint,turn(axis,bends[j]).multiply(basis(joint)))
  }
 }
}
import {mergeGeometries} from './BufferGeometryUtils.js'
const bags=new Map()
function daypack(variant,lite=false){
 const color=variant===0?0x305957:variant===1?0x805641:0x344665
 const id=color+(lite?0x1000000:0)
 if(bags.has(id))return bags.get(id).clone()
 const edge=variant===0?0x1c3736:variant===1?0x543423:0x20324c,
       cord=0x282c2e,trimming=0xae8354,zip=0xc5ae80
 const elements=[]
 const add=(g,tint)=>{
  const buf=g.index?g.toNonIndexed():g
  if(g!==buf)g.dispose()
  buf.deleteAttribute('uv')
  if(!buf.attributes.normal)buf.computeVertexNormals()
  const len=buf.attributes.position.count,c=new T.Color(tint),rgb=new Float32Array(len*3)
  for(let i=0;i<len;i++)c.toArray(rgb,i*3)
  buf.setAttribute('color',new T.BufferAttribute(rgb,3))
  elements.push(buf)
 }
 const block=(tint,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d).translate(x,y,z),tint)
 function line(tint,r,p){
  const points=p.map(v=>new T.Vector3(...v))
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points),max(4,points.length*3),r,6),tint)
 }
 const sq=a=>Math.sign(a)*abs(a)**.59
 function bagPart(tint,Y,Z,w,d,profile){
  const g=new T.BufferGeometry(),pts=[],idx=[]
  for(let row=0;row<profile.length;row++){
   const [y,sw,sd]=profile[row]
   const count=lite?8:24
   for(let i=0;i<count;i++){
    const t=TAU*i/count,l=row*count+i,n=row*count+(i+1)%count
    pts.push(w*sq(sin(t))*sw,y+Y,Z+d*sq(cos(t))*sd)
    if(row)idx.push(l-count,n-count,n,l-count,n,l)
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setIndex(idx);g.computeVertexNormals();add(g,tint)
 }
 bagPart(color,0,-.175,.168,.094,[[-.224,.01,.01],[-.218,.78,.8],[-.192,.973,1],[-.098,1,1],[.09,.97,.92],[.159,.86,.811],[.194,.59,.662],[.21,.17,.255],[.21,.002,.02]])
 bagPart(edge,-.077,-.263,.129,.048,[[-.121,.01,.01],[-.115,.72,.8],[-.1,.97,1],[.043,.99,.945],[.074,.867,.73],[.08,.02,.11]])
 if(lite){
  for(const sign of [-1,1]){
   block(edge,.119*sign,.167,.171,.039,.214,.017)
   block(edge,.117*sign,.269,.059,.04,.021,.217)
  }
  block(trimming,0,.078,-.267,.064,.043,.009)
 }else{
 line(cord,.006,[[-.161,-.144,-.16],[-.163,.066,-.16],[-.111,.179,-.161],[0,.211,-.162],[.116,.179,-.161],[.163,.066,-.16],[.161,-.144,-.16]])
 line(edge,.011,[[-.063,.184,-.151],[-.06,.225,-.149],[0,.242,-.148],[.057,.226,-.151],[.064,.184,-.154]])
 line(cord,.004,[[-.13,-.11,-.249],[-.121,-.036,-.277],[0,-.019,-.304],[.122,-.036,-.277],[.132,-.11,-.249]])
 line(trimming,.003,[[-.098,-.101,-.313],[0,-.104,-.314],[.096,-.101,-.313]])
 block(trimming,0,.078,-.267,.064,.043,.009)
 for(const x of [-.012,.012])block(0x684831,x,.08,-.274,.006,.031,.006)
 for(const side of [-1,1]){
  // Padded webbing, fitted over the sweater and tapering to a side strap.
  const spine=[[.113,.099,-.156],[.105,.218,-.091],[.106,.272,-.031],
    [.113,.288,.037],[.114,.268,.104],[.116,.19,.157],[.119,.113,.179],
    [.125,.048,.168],[.14,-.012,.153],[.177,-.059,.113],[.185,-.089,.029],
    [.171,-.132,-.065],[.143,-.177,-.14]]
  const path=new T.CatmullRomCurve3(spine.map(([x,y,z])=>new T.Vector3(x*side,y,z)))
  const band=(tint,shift,thick,width,start=0,end=1)=>{
   const g=new T.BufferGeometry(),pts=[],idx=[]
   for(let j=0;j<=32;j++){
    const u=start+(end-start)*j/32,pt=path.getPoint(u),dir=path.getTangent(u)
    const right=new T.Vector3(1,0,0).lerp(new T.Vector3(0,-side,0),ease((u-.56)/.25))
    const up=right.clone().cross(dir).normalize()
    right.copy(dir).cross(up)
    const factor=1-.52*ease((u-.52)/.18)
    for(let k=0;k<8;k++){
     const x=sq(sin(TAU*k/8)),y=sq(cos(TAU*k/8))
     const v=pt.clone().addScaledVector(right,factor*(x*width+shift)).addScaledVector(up,y*thick)
     pts.push(v.x,v.y,v.z)
     const a=j*8+k,b=j*8+(k+1)%8
     if(j)idx.push(a-8,b-8,b,a-8,b,a)
    }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   g.setIndex(idx);g.computeVertexNormals();add(g,tint)
  }
  band(edge,0,.0078,.0215)
  band(color,0,.0086,.0175,0,.594)
  for(const f of [-1,1])band(cord,f*.019,.004,.0028)
  block(0x2c3534,side*.123,.083,.177,.047,.027,.026)
  block(0x737470,side*.123,.082,.191,.031,.008,.002)
  block(0x2e3c3b,side*.153,-.118,-.181,.041,.132,.097)
  block(color,side*.163,-.063,-.179,.034,.021,.102)
  block(zip,side*.057,.194,-.178,.013,.03,.01)
 }
 block(zip,-.091,-.038,-.307,.012,.041,.01)
 }
 const merged=mergeGeometries(elements)
 for(const g of elements)g.dispose()
 const mesh=new T.Mesh(merged,new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide}))
 mesh.name='帆布双肩包';mesh.castShadow=mesh.receiveShadow=true
 // Only the cache owns the template. Fitting the first bag can also move its straps.
 bags.set(id,mesh)
 return mesh.clone()
}

// The UV islands are shared across LODs. A vertex region identifies
// fabric, eyes and exposed skin without testing texture colours.
function student(base,name,variant){
 const m=base.clone()
 const blink=m.userData.lid={value:0}
 const coat=new T.Color([0xd4ded5,0x6e93a4,0xad654a,0x465963][variant%4])
 const pants=new T.Color([0xeceef4,0xc7c5bd,0xd6dbdc][variant%3])
 m.customProgramCacheKey=()=> 'campus-student-3'
 m.onBeforeCompile=p=>{
  p.uniforms.sxBlink=blink
  p.uniforms.sxCoat={value:coat}
  p.uniforms.sxJeans={value:pants}
  p.vertexShader=`attribute vec3 _close;
   attribute float _style;
   uniform float sxBlink;
   varying float sxPart;
  `+p.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed+=_close*sxBlink;
   sxPart=_style;
  `)
  p.fragmentShader=`varying float sxPart;
   uniform vec3 sxCoat,sxJeans;
  `+p.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(sxPart<.5)diffuseColor.rgb*=vec3(.87,.844,.84);
   if(abs(sxPart-5.)<.4)diffuseColor.rgb*=sxCoat;
   if(abs(sxPart-10.)<.4)diffuseColor.rgb*=sxJeans;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   if(sxPart<.5)roughnessFactor=.65;
   else if(sxPart<1.5)roughnessFactor=.36;
   else if(abs(sxPart-4.)<.5)roughnessFactor=.575;
   else if(abs(sxPart-8.)<.5)roughnessFactor=.46;
  `)
 }
 return m
}
// Pose in the rig's own coordinates (+Z forward). IK uses the lengths of
// the two fitted limb segments, allowing the same solver at different heights.
const R=new T.Vector3(1,0,0),U=new T.Vector3(0,1,0),F=new T.Vector3(0,0,1)
const turn=(axis,angle)=>new T.Quaternion().setFromAxisAngle(axis,angle)
const p3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const at=b=>p3().setFromMatrixPosition(b.matrixWorld)
const q4=()=>new T.Quaternion()
const basis=b=>q4().setFromRotationMatrix(b.matrixWorld)
const resetRig=rig=>{rig.matrixWorld.identity();for(const o of rig.children)o.updateMatrixWorld(true)}
function drive(b,q){
 b.quaternion.copy(basis(b.parent)).invert().multiply(q)
 b.updateMatrixWorld(true)
}
function axes(horizontal,along){
 const u=horizontal.normalize(),w=u.clone().cross(along).normalize()
 return q4().setFromRotationMatrix(new T.Matrix4().makeBasis(u,w.clone().cross(u).normalize(),w))
}
function bend(upper,knee,end,target,pole){
 const p=at(upper),d=target.clone().sub(p)
 const a=knee.position.length(),b=end.position.length()
 const L=clamp(d.length(),abs(a-b)+.005,a+b-.0015)
 d.normalize()
 const u=(a*a-b*b+L*L)/(2*L)
 const center=p.clone().addScaledVector(d,u).addScaledVector(pole.addScaledVector(d,-pole.dot(d)).normalize(),Math.sqrt(max(0,a*a-u*u)))
 const before=at(knee).sub(p).normalize()
 drive(upper,q4().setFromUnitVectors(before,center.clone().sub(p).normalize()).multiply(basis(upper)))
 const now=at(end).sub(center).normalize()
 drive(knee,q4().setFromUnitVectors(now,target.clone().sub(center).normalize()).multiply(basis(knee)))
}
// Normalized ground correction sampled from the lowest point on a trainer
// in the native walk cycle. The end of a step rolls forward onto the toe.
const depth=[.0138,.018,.0223,.0167,.0014,.0012,.0009,.0012,.0013,.0019,.0111,.0189,.0231,.0158,.0008,.0008,.0011,.0011,.0012,.0021]
const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t))
function sole(t){
 const u=(t+1-Math.floor(t+1))*depth.length,i=Math.floor(u)
 return depth[i]+(u-i)*(depth[(i+1)%depth.length]-depth[i])
}
function runStep(t,side,scale,match=false){
 let y=.082,z=.344-2.75*t,angle=0
 if(t<.25){
  angle=1.04*ease((t-.152)/.116)
  y+=.155*sin(angle)-.045*(1-cos(angle))+.014*angle
 }else{
  const v=(t-.25)/.75
  z=-.344-.144*sin(PI*ease(v/.47))+.688*ease((v-.24)/.65)
  y=.082+.096*(1-ease(v/.42))+.286*sin(PI*ease((v+.093)/.83))+.038*sin(PI*v)
  angle=.9*(1-ease((v-.16)/.47))+.23*sin(PI*v)-.132*sin(PI*ease((v-.56)/.48))
 }
 // While the toe rolls over its contact point, move the ankle forward
 // by the arc of the sole. Fade the correction after the shoe lifts.
 if(match){
  const roll=t<.25?angle:.977
  z=z/scale+(.065*sin(roll)+.157*(1-cos(roll)))*(1-ease((t-.25)/.183))
 }
 return [p3(side*.079,y,z).multiplyScalar(scale),angle]
}
function skin(graph){
 let found
 graph.traverse(o=>{if(o.isSkinnedMesh)found=o})
 if(!found)throw new Error('Missing pedestrian skin')
 return found
}

export async function loadResidents(renderer,sharedCodec=null){
 const manager=new T.LoadingManager()
 const codec=sharedCodec??new KTX2Loader(manager).setWorkerLimit(2).setTranscoderPath('./vendor/').detectSupport(renderer)
 const loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(codec)
 const cache={}
 let timer
 const decode=async()=>{
  await MeshoptDecoder.ready
  const ids=['sx-studio','sx-linen','sx-denim','sx-rider','sx-tour']
  await Promise.all(ids.map(async (id,index)=>{
   const name=names[index===4?3:index]
   const files=await Promise.all([0,1,2].map(i=>loader.loadAsync('./assets/'+id+'-'+i+'.glb')))
   const skins=files.map(f=>skin(f.scene))
   const labels=skins[0].skeleton.bones.map(b=>b.name)
   const map=skins[0].material.map
   if(!map)throw new Error('Missing fabric '+id)
   map.anisotropy=4
   for(const part of skins){
    if(!part.geometry.attributes._style||part.skeleton.bones.some((b,i)=>b.name!==labels[i]))throw new Error('Incomplete student '+id)
    part.material.map=map
   }
   cache[index===4?'cross':name]={name,id,skins,model:files[0].scene,animations:files[0].animations}
  }))
 }
 try{
  await Promise.race([decode(),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(new Error('Pedestrian texture timeout')),20000)
  })])
 }finally{clearTimeout(timer);if(!sharedCodec)codec.dispose()}
 return {names,cache,spawn:(scene,n=0,v=0)=>actor(scene,n===3&&v%2?cache.cross:cache[names[n]],v)}
}

// A small, shared handset in rig space. The broad side at -Z faces the reader.
let handset
function phoneMesh(){
 if(!handset){
  const parts=[]
  function pad(color,x,y,z,w,h,d,r){
   const s=new T.Shape(),a=w/2,b=h/2
   s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
   s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b)
   s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r)
   s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
   const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:3}).translate(x,y,z-d/2)
   const c=new T.Color(color),v=new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
   for(let j=0;j<v.count;j++)v.setXYZ(j,c.r,c.g,c.b)
   g.setAttribute('color',v);parts.push(g)
  }
  pad(0x263536,0,0,0,.078,.157,.0105,.011)
  pad(0x8fa5aa,0,0,-.0051,.071,.15,.00091,.009)
  pad(0x19494b,0,.0604,-.00592,.064,.019,.00067,.003)
  for(let j=0;j<5;j++)pad(j%2===0?0xe2dac1:0xa4c2ab,j%2===0?.009:-.007,.031-j*.019,-.0059,j%2===0?.036:.045,.013,.00073,.003)
  pad(0x526167,.018,.054,.006,.032,.041,.0027,.007)
  for(let i of [-1,1])pad(0x141e21,.018,.054+i*.009,.008,.014,.014,.0028,.007)
  handset=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.115}))
  handset.name='手机'
  for(const g of parts)g.dispose()
 }
 return handset.clone()
}
function actor(scene,data,variant,options={}){
 const root=new T.Group(),rig=clone(data.model),body=skin(rig)
 root.name='漫游者';root.add(rig);scene.add(root)
 rig.rotation.y=PI
 const bones=Object.fromEntries(body.skeleton.bones.map(b=>[b.name,b]))
 const figures=data.skins.map((s,i)=>{
  const m=i?s.clone(false):body
  if(i){
   m.bind(new T.Skeleton(body.skeleton.bones,s.skeleton.boneInverses),s.bindMatrix)
   body.parent.add(m)
  }
  m.material=options.material?.(s.material,i)??student(s.material,data.name,variant)
  m.name='着装 · '+data.name+' · '+i
  m.boundingSphere=new T.Sphere(new T.Vector3(0,.899,0),1.158)
  m.castShadow=m.receiveShadow=true
  m.visible=!i
  return m
 })
 const mixer=new T.AnimationMixer(rig)
 const actions={}
 for(const clip of data.animations){
  if(!['idle','walk','look_around','wave'].includes(clip.name))continue
  const action=mixer.clipAction(clip)
  action.play();action.paused=true;action.weight=0
  actions[clip.name]=action
 }
 function lod(distance,quality=2){
  let i=distance<[7,11,16,23][quality]?0:distance<[23,34,47,54][quality]?1:2
  for(const [j,m]of figures.entries())m.visible=i===j
  if(pack){pack.visible=i===0;farPack.visible=i!==0}
  if(specs)specs.visible=i===0
 }
 function play(clip,t,k=1){
  const action=actions[clip]
  action.time=(t-Math.floor(t))*action.getClip().duration
  action.weight=k
 }
 const walkClip=actions.walk.getClip()
 const walkIn=walkClip.tracks[0].times[0]/walkClip.duration
 function pose(t,amount=1,rest=0,turn=0){
  play('walk',t,amount)
  play('idle',rest,(1-amount)*(1-turn))
  play('look_around',rest,(1-amount)*turn)
  mixer.update(0)
 }
 const principal=data.name==='casual-walker',covered=principal||(data.name==='dog-walker'&&variant===2)
 const pack=covered?daypack(variant):null
 const farPack=covered?daypack(variant,true):null
 if(pack){bones.chest.add(pack,farPack);farPack.visible=false}
 const specs=(principal&&variant===0||data.name==='hiker'&&variant===1)?glasses():null
 if(specs){
  specs.position.set(0,principal?.0063:-.0041,-.0025)
  specs.scale.set(principal?.973:.912,principal?.944:1,.963)
  bones.head.add(specs)
 }
 const limbs=[1,-1].map(side=>{
  const key=side>0?'L':'R',part=n=>bones[n+'_'+key]
  const digits=['index','middle','ring','pinky'].map(n=>[1,2,3].map(j=>part(n+'_0'+j)))
  const thumb=[1,2,3].map(j=>part('thumb_0'+j))
  return {side,digits,thumb,thigh:part('thigh'),calf:part('calf'),foot:part('foot'),shoulder:part('shoulder'),arm:part('upperarm'),forearm:part('forearm'),hand:part('hand'),toe:part('toe')}
 })
 // A soft residual contact under each shoe supplements the direct
 // shadow map when the walker enters shade or the sun has set.
 function contact(surface){
  for(const l of limbs){
   const mesh=new T.Mesh(new T.PlaneGeometry(.39,.57).rotateX(-PI/2),surface.clone())
   mesh.name='鞋底接触阴影';mesh.renderOrder=2
   l.mark=mesh
   root.add(mesh)
  }
 }
 let cover
 function equip(i){
  cover=umbrella(i)
  cover.visible=false
  cover.scale.setScalar(scale)
  rig.add(cover)
  return cover
 }
 const standing=bones.hips.position.y,scale=standing/.9381
 // AnimationMixer skips writes while the property has not changed.
 // Restore the unmodified pose before sampling a held frame again.
 // Include the opposing thumb so a held pilot pose cannot add the same
 // distal joint correction every frame or carry that pose back to walking.
 const edited=[bones.hips,bones.spine,bones.chest,bones.head,...limbs.flatMap(l=>[l.thigh,l.calf,l.foot,l.shoulder,l.arm,l.forearm,l.hand,l.toe,...l.digits.flat(),...l.thumb.filter(Boolean)])]
 const resets=edited.map(b=>({b,q:b.quaternion.clone(),p:b.position.clone()}))
 pose(0,0,0,0);resetRig(rig)
 const shoe=trainerSupport(data,body),footVertex=p3()
 for(const l of limbs){
  l.flat=basis(l.foot)
  l.toeNeutral=l.toe.quaternion.clone()
 }
 const memo=()=>{
  for(const {b,q,p}of resets){q.copy(b.quaternion);p.copy(b.position)}
 }
 const restore=()=>{
  for(const {b,q,p}of resets){b.quaternion.copy(q);b.position.copy(p)}
 }
 memo()
 // A nonuniform rhythm and staggered phase keep nearby students from
 // blinking in sync. Only the near mesh needs a moving eyelid.
 function glance(time){
  const lid=figures[0].material.userData.lid
  if(!lid||!figures[0].visible)return
  const a=time+variant*3.41+data.name.length*.696
  const t=a-14.84*Math.floor(a/14.84)
  const dt=t<4.19?t-1.01:t<8.7?t-5.49:t<12.49?t-8.98:t-13.61
  lid.value=.965*ease(dt/.078)*ease((.183-dt)/.099)
 }
 function update(player,yaw,pitch,phase,weight,crouch,airborne,running=false,lift=0,time=0,options={}){
  glance(time)
  const {jump=+airborne,run=+running*weight,look=.24,rain=false}=options
  phase=options.stridePhase??phase
  const u=phase/TAU,t=u-Math.floor(u)
  const stride=clamp(weight,0,1),fast=run*(1-.91*crouch),ik=clamp(fast+crouch+jump,0,1)
  root.position.copy(player);root.rotation.y=yaw
  root.position.y+=lift
  restore()
  // The fitted walk clip is keyed at 1/30 ... 31/30 with duplicate ends.
  // Exclude the blank lead-in so the trailing shoe never pauses mid-step.
  pose(options.stridePhase==null?t:walkIn+t*(1-walkIn),stride*(options.walkShare??1),(time+variant)*.185,look)
  memo()
  const {hips,head,spine,chest}=bones
  if(ik>0){
   const level=.835-.055*sin(phase*2)
   hips.position.y+=(level*scale-hips.position.y)*fast-.296*crouch*scale+.052*jump
   hips.position.z-=.108*crouch
  }
  spine.rotateX(.083+.147*fast+.292*crouch+.08*jump)
  head.rotateX(-.061-pitch*.43-.119*fast-.146*crouch)
  chest.rotateY(.05*fast*sin(phase))
  if(cover){
   cover.visible=rain
   if(rain){
    cover.position.set((-.159+.017*sin(phase)) * scale,(1.105+.016*sin(2*phase+.87)*stride)*scale,.239*scale)
    cover.rotation.set(-.102+.021*sin(phase),.19*variant+.055*cos(time*.92),-.147+.036*sin(phase+.48))
   }
  }
  resetRig(rig)
  for(const l of limbs){
   const side=l.side,step=(t+(side<0?.5:0))%1
   const {arm,shoulder,hand,forearm,thigh,calf,foot}=l
   if(ik>.0001){
    const [target,flex]=runStep(step,side,scale,options.stridePhase!=null)
    const end=at(foot).lerp(target,fast)
    const a=cos(phase)*side
    end.lerp(p3(side*.121,.084+.118*max(0,-sin(TAU*step))*stride,stride*.238*a).multiplyScalar(scale),crouch)
    end.lerp(p3(side*.099,side>0?.263:.317,side>0?.247:-.323).multiplyScalar(scale),jump)
    const twist=basis(foot).slerp(turn(R,flex).multiply(l.flat),fast)
    twist.slerp(l.flat,crouch).slerp(turn(R,side>0?.26:.83).multiply(l.flat),jump)
    l.toe.quaternion.slerp(l.toeNeutral,ik)
    bend(thigh,calf,foot,end,p3(side*.092,0,1))
    drive(foot,twist)
   }
   if(cover?.visible&&side<0){
    const target=cover.position.clone().add(p3(-.044,-.007,-.067).multiplyScalar(scale))
    bend(arm,forearm,hand,target,p3(-.45,-.49,-1))
    if(figures[0].visible){
     const current=axes(at(l.digits[0][0]).sub(at(l.digits[3][0])),at(l.digits[1][0]).sub(at(hand)))
     const hold=axes(U.clone().applyQuaternion(cover.quaternion),p3(-.28,0,1))
     drive(hand,hold.multiply(current.invert()).multiply(basis(hand)))
     curl(l,1.14)
    }
    continue
   }
   const swing=side*cos(phase)*(options.armGain??1)
   // Relax the shoulder, keep the palm close to the trouser seam
   // and couple running arm swing to the opposite planted leg.
   const old=basis(arm)
   drive(shoulder,turn(F,-side*(.167+.018*stride)).multiply(basis(shoulder)))
   const motion= .114+.1*stride+.083*swing*stride-.075*crouch+
     fast*(.317+.572*swing)-jump*(side>0?.53:-.46)
   drive(arm,turn(R,motion).multiply(turn(F,side*.053)).multiply(old))
   drive(forearm,turn(R,-(1.14*fast+.373*crouch+.38*jump)).multiply(basis(forearm)))
   drive(hand,turn(U,side*.12).multiply(basis(hand)))
   if(figures[0].visible)curl(l,fast*.769+jump*.37)
   else{
    const axis=at(l.digits[0][0]).sub(at(l.digits[3][0])).normalize().multiplyScalar(-l.side)
    drive(hand,turn(axis,.55).multiply(basis(hand)))
   }
  }
  options.solveFeet?.()
  if(figures[0].visible||figures[1].visible){
   let y=1
   for(const i of shoe)y=min(y,body.getVertexPosition(i,footVertex).y)
   const delta=.0004-y
   root.position.y+=clamp(delta,-.124,.125)*root.scale.y*(1-(delta<0?max(jump,fast):0))
  }else root.position.y+=sole(t)*stride*scale*root.scale.y
  for(const {mark,foot}of limbs)if(mark){
   const drop=(root.position.y-player.y-lift)/root.scale.y
   const where=at(foot),y=where.y+drop-.076*scale
   mark.position.set(-where.x,.012-drop,-where.z-.038)
   mark.material.opacity=.63*clamp(1.17-y*7,0,1)
   mark.visible=!airborne&&mark.material.opacity>.025&&figures[0].visible
  }
 }
 // The rider is seated over the crank, with two-bone targets attached to
 // the moving pedals and the handlebar. Distance controls the wheel spin.
 let phone
 // Pose in the same local space as the bicycle, with the chair height and
 // tabletop taken from their actual geometry. The pack is off while seated.
 function seated(time=0,phase=0,table=.798,seat=.451,depth=.68,read=true,lead=false){
  glance(time)
  restore()
  pose(0,0,0,0)
  memo()
  if(pack)pack.visible=farPack.visible=false
  const {hips,spine,chest,head}=bones
  const a=time+phase
  const down=.5+.5*cos(.868*a+.39*sin(.88*a))
  const beat=lead?ease((cos(a*.814+.52*cos(a*.969))-.25)*1.38):0
  hips.position.set(0,seat+.131,-.017)
  hips.rotateX(.112+.037*down+(read?.076:lead?.048:-.028))
  spine.rotateX(.033+.009*cos(2.19*a))
  chest.rotateY(.029*cos(.644*a)+.106*beat)
  chest.rotateZ(.032*sin(a*.87)-.021*beat)
  head.rotateX(read?.405+.054*down:-.133+.258*down+(lead?-.079-.086*beat:.019+.039*cos(3.417*a)))
  head.rotateY(read?-.146+.037*sin(.719*a):.083*sin(.737*a))
  if(read){
   if(!phone){phone=phoneMesh();rig.add(phone)}
   phone.position.set(-.057+.009*cos(a*.92),table+.191+.008*cos(1.244*a),depth-.328+.013*sin(.91*a))
   phone.rotation.set(.467+.022*cos(1.167*a),-.177,.097+.034*cos(.923*a),'YXZ')
  }
  if(phone)phone.visible=read&&figures[0].visible
  resetRig(rig)
  for(const l of limbs){
   const {thigh,calf,foot,shoulder,arm,forearm,hand,side,digits}=l
   const ankle=principal?.082-.0014*side:data.name==='hiker'?.0771-.001*side:.079-.0025*side
   bend(thigh,calf,foot,p3(side*.144,ankle,.354+side*.043),p3(.082*side,.22,1))
   drive(foot,turn(U,.116*side).multiply(l.flat))
   drive(shoulder,turn(U,-side*.052).multiply(basis(shoulder)))
   const busy=read&&side<0,tell=lead&&side<0
   const point=busy?p3(.106*side,-.042,principal?-.064:data.name==='hiker'?-.0578:-.0616).applyQuaternion(phone.quaternion).add(phone.position)
    :tell?p3(-.189+.058*beat,table+.117+.094*beat+.018*cos(2.367*a),.19+.036*beat)
    :p3(.146*side,seat+.201+(scale-1)*.51,.126)
   bend(arm,forearm,hand,point,tell?p3(.862*side,-.45,-1.22):busy?p3(.59*side,-.996,-.556):p3(.38*side,.22,-1))
   const current=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
   const aim=busy?phone.quaternion.clone().multiply(axes(p3(.072*side,1,.079),p3(-.499*side,.28,.869)))
    :tell?axes(p3(-.33,.93,.14),p3(.553,.132+.29*beat,.81))
    :axes(p3(side,-.21,.218),p3(-side*.229,.081,.977))
   drive(hand,aim.multiply(current.invert()).multiply(basis(hand)))
   if(busy){
    const axis=p3(0,-1,0).applyQuaternion(phone.quaternion)
    for(const [i,row]of digits.entries())for(const [j,b]of row.entries())
     drive(b,turn(axis,side*(j===0?[1.018,1.234,1.251,1.159][i]:j===1?.214:.095)).multiply(basis(b)))
    const thumb=bones.thumb_01_R,tip=bones.thumb_03_R
    const goal=p3(side*.019,.013+.007*cos(3.7*a),-.027).applyQuaternion(phone.quaternion).add(phone.position)
    drive(thumb,q4().setFromUnitVectors(at(tip).sub(at(thumb)).normalize(),goal.sub(at(thumb)).normalize()).multiply(basis(thumb)))
   }
  }
 }
 function cycling(style=0,existing=null,fit=null){
  const bike=existing??cityBike(root,style)
  function sample(pos,yaw,distance,crank,steer=0,bank=0,far=false,halt=0,clock=distance*.31){
   glance(clock)
   restore()
   pose(0,0,0,0)
   memo()
   root.position.copy(pos);root.rotation.set(0,yaw,bank,'YXZ')
   bike.roll(distance,crank,steer,far)
   const {hips,head,chest,spine}=bones
   hips.position.set(.009*cos(crank)-.059*halt,.949+.005*sin(crank*2)-.091*halt,-.142+.089*halt)
   if(fit)hips.position.y+=fit.hip*(1-halt)
   hips.rotateX(.561)
   spine.rotateX(.168)
   chest.rotateY(.041*cos(crank)+.239*steer)
   head.rotateX(-.642);head.rotateY(.642*steer)
   resetRig(rig)
   for(const [i,l]of limbs.entries()){
    const {thigh,calf,foot,shoulder,arm,forearm,hand,side,digits}=l
    const footDown=side<0?halt:0
    const flex=(.099+.157*side*sin(crank-.3))*(1-footDown)
    const ankle=p3(-side*.01,.085+(fit?.sole??0),-.084).applyAxisAngle(R,flex).add(bike.pedals[i].position)
    ankle.lerp(p3(-.253,.081,-.028),footDown)
    bend(thigh,calf,foot,ankle,p3(.096*side,0,1))
    drive(foot,turn(R,flex).multiply(l.flat))
    drive(shoulder,turn(U,-side*.132).multiply(basis(shoulder)))
    const grip=bike.wrist(side)
    if(fit)grip.y+=fit.wrist
    bend(arm,forearm,hand,grip,p3(.51*side,-.41,-1))
    const current=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
    const aim=bike.bar.quaternion.clone().multiply(axes(p3(-side,0,0),p3(0,.189,1)))
    drive(hand,aim.multiply(current.invert()).multiply(basis(hand)))
    if(!far)curl(l,.924)
   }
  }
  return {...bike,sample}
 }
 root.visible=false
 return {root,rig,bones,figures,pose,lod,update,contact,equip,cycling,seated,mixer,actions,memo,restore,limbs,scale,data,variant,glance}
}

// The campus player and the regional crowd share a single animation rig.
export {actor,glasses,daypack,phoneMesh,bend,axes,curl,turn,drive,resetRig,basis,at}
