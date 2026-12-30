// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 59c8e810c54e6aa3
// The main loop owns the camera, input, movement, collision and animation time.
// Player selection changes the skinned body behind one stable controller root.
import * as T from './three.module.js'
import {GLTFLoader} from './GLTFLoader.js'
import {KTX2Loader} from './vendor/KTX2Loader.js'
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js'
import {actor,daypack,at,axes,basis,drive,bend,turn,resetRig} from './people.js'

const {sin,cos,PI,min,max,abs,exp}=Math
const v=(...args)=>new T.Vector3(...args)
const clamp=(a,l=0,h=1)=>max(l,min(a,h))
const ease=a=>(a=clamp(a),a*a*(3-2*a))
const X=v(1,0,0),Y=v(0,1,0)
import {playerSteps} from './playerSteps.js'
import {createTotes} from './playerBags.js'
const storageKey='sx-campus.avatar.v1'
const fashions={crew:'圆领卫衣',jacket:'休闲外套'}
const defaults=sex=>sex==='male'?'jacket':'crew'
function choice(input={}){
 const sex=input?.sex==='male'?'male':'female'
 const outfit=Object.hasOwn(fashions,input?.outfit)?input.outfit:defaults(sex)
 const pack=[0,1,2,3].includes(input?.pack)?input.pack:0
 return {sex,outfit,pack}
}
function previous(){
 try{return choice(JSON.parse(localStorage.getItem(storageKey)))}catch{return choice()}
}

// A single double-sided, depth-writing PBR pass for hair cards and clothes.
// No emissive boost at night. Blink is applied in bind space before skinning.
function material(source,look,portrait){
 const m=source.clone(),blouson=look.outfit==='jacket',woman=look.sex==='female'
 m.transparent=false;m.depthWrite=true;m.alphaTest=.37;m.side=T.DoubleSide
 m.alphaToCoverage=portrait
 m.roughness=.85;m.metalness=0;m.name='校园 · '+fashions[look.outfit]
 const lid=m.userData.lid={value:0}
 const seat=m.userData.saddle={value:0}
 const soaked=m.userData.soaked={value:new T.Vector3()}
 const dye=new T.Color(blouson?(woman?0x3d4952:0x324966):woman?0xfff9ec:0xd4d8da)
 const jeans=new T.Color(blouson?(woman?0x5b626b:0x383e46):(woman?0xc5e3ff:0x505e7b))
 m.customProgramCacheKey=()=> 'campus-players-3-'+Number(portrait)
 m.onBeforeCompile=p=>{
  p.uniforms.sxBlink=lid
  p.uniforms.sxSeat=seat
  p.uniforms.sxSoaked=soaked
  p.uniforms.sxDye={value:dye}
  p.uniforms.sxDenim={value:jeans}
  p.vertexShader=[
   'attribute vec3 _close;',
   'attribute float _style;',
   'uniform float sxBlink;',
   'uniform float sxSeat;',
   'varying float sxPart;',
   'varying vec3 sxCloth;',
   p.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n transformed+=_close*sxBlink; sxPart=_style; sxCloth=position;')
    .replace('#include <skinning_vertex>',[
     '#include <skinning_vertex>',
     // Two elliptical support patches from cycle.js. Correct only trouser
     // fabric close to the saddle after skeletal deformation.
     'if(sxSeat>0.&&abs(_style-10.)<.1&&transformed.y>.68){',
     'vec2 back=(transformed.xz+vec2(0.,.201))/vec2(.085,.092);',
     'vec2 tip=(transformed.xz+vec2(0.,.136))/vec2(.046,.101);',
     'float u=dot(back,back),v=dot(tip,tip);',
     'float h=.806+max(.024*sqrt(max(0.,1.-u)),.025*sqrt(max(0.,1.-v)));',
     'float blend=smoothstep(.68,.741,transformed.y)*(1.-smoothstep(1.,1.64,min(u,v)));',
     'transformed.y+=sxSeat*blend*max(0.,h-transformed.y);',
     '}'
    ].join('\n'))
  ].join('\n')
  p.fragmentShader=[
   'varying float sxPart;',
   'varying vec3 sxCloth;',
   'uniform vec3 sxDye,sxDenim,sxSoaked;',
   p.fragmentShader.replace('#include <map_fragment>',[
    '#include <map_fragment>',
    'float part=floor(sxPart+.5);',
    'bool woven=(part==5.||part==9.||part==10.||part==11.||part==12.||part==13.);',
    'if(part==5.||part==9.||part==11.||part==12.) diffuseColor.rgb*=sxDye;',
    'if(part==10.) diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.77))*sxDenim;',
    'if(part==12.) diffuseColor.rgb*=.73;',
    'if(part==6.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88),.19);',
    'if(part==0.||part==3.) diffuseColor.rgb*=vec3(.94,.92,.91);',
    'if(part==2.) diffuseColor.rgb*=.64;',
    'if(part==4.) diffuseColor.rgb*=.82;',
    'if(part==1.) diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(.0002)),vec3(.845))*vec3(.94,.96,.98);',
    // Original eye atlas has a near-black iris and two separate eye tiles.
    // Reflect a small skylight through the PBR diffuse term, never emissive.
    portrait?[
     'if(part==1.){',
     'vec2 eye=fract(vMapUv*8.)-.5;',
     'float rr=length(eye);',
     'float iris=smoothstep(.036,.065,rr)*(1.-smoothstep(.097,.113,rr));',
     'diffuseColor.rgb+=vec3(.044,.022,.012)*iris*clamp(.71+eye.y*4.,.45,1.1);',
     'float spot=1.-smoothstep(.008,.016,length(eye-vec2(-.036,-.022)));',
     'spot+=.43*(1.-smoothstep(.002,.008,length(eye-vec2(-.011,-.019))));',
     'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.94,1.),spot);',
     '}'
    ].join('\n'):'',
    // Keep the weave below the pixel footprint to avoid distant moire.
    'vec2 fibre=vec2(sxCloth.x+sxCloth.z*.92,sxCloth.y+sxCloth.z*.46)*2280.;',
    'float coverage=1.-smoothstep(.9,3.1,max(fwidth(fibre.x),fwidth(fibre.y)));',
    'float grain=sin(fibre.x)*cos(fibre.y);',
    'if(woven) diffuseColor.rgb*=1.+coverage*grain*.032;',
    // Cloth coordinates are in bind space. Capillary variation follows
    // the garment, never a screen-space mask or the actor's skin.
    'float absorbed=part==4.?sxSoaked.z:part==6.?sxSoaked.x:0.;',
    'if(woven){',
    ' float level=smoothstep(.8,1.08,sxCloth.y+.03*sin(19.*sxCloth.x));',
    ' absorbed=mix(sxSoaked.x,sxSoaked.y,level);',
    ' float patchiness=sin(32.*sxCloth.y+sin(27.*sxCloth.z))*sin(sxCloth.x*33.);',
    ' diffuseColor.rgb*=mix(vec3(1.),vec3(.699,.735,.746)+patchiness*.037,absorbed);',
    '}else if(part==4.||part==6.) diffuseColor.rgb*=1.-.192*absorbed;'
   ].join('\n')).replace('#include <alphatest_fragment>',portrait?[
    'float edge=clamp(fwidth(diffuseColor.a)*.45,.015,.119);',
    'if(part==4.){',
    'diffuseColor.a=smoothstep(.285-edge,.285+edge,diffuseColor.a);',
    'if(diffuseColor.a<.025) discard;',
    '} else if(diffuseColor.a<alphaTest) discard;'
   ].join('\n'):'#include <alphatest_fragment>').replace('#include <roughnessmap_fragment>',[
    '#include <roughnessmap_fragment>',
    'if(part==0.||part==3.) roughnessFactor=.66;',
    'if(part==1.) roughnessFactor=.19;',
    'if(part==4.) roughnessFactor=.56;',
    'if(part==6.) roughnessFactor=.65;',
    'if(part==8.) roughnessFactor=.48;',
    'if(part==11.) roughnessFactor=.72;',
    'if(part==14.) roughnessFactor=.395;',
    'roughnessFactor=max(.194,roughnessFactor-.218*absorbed);'
   ].join('\n')).replace('#include <metalnessmap_fragment>',
    '#include <metalnessmap_fragment>\n if(part==14.) metalnessFactor=.77;')
    .replace('#include <normal_fragment_maps>',[
     '#include <normal_fragment_maps>',
     'vec3 tx=dFdx(vViewPosition),ty=dFdy(vViewPosition);',
     'if(woven) normal=normalize(normal+.028*coverage*(cos(fibre.x)*tx/max(1e-6,length(tx))+sin(fibre.y)*ty/max(1e-6,length(ty))));'
    ].join('\n'))
  ].join('\n')
 }
 return m
}

function wardrobe(renderer,kit,privateCast){
 const ids={female:'willow',male:'cedar'}
 const catalog=new Map(),models=new Set(),textures=new Set()
 const name=look=>ids[look.sex]+'-'+look.outfit
 let disposed=false
 async function decode(look,shared=false){
  await MeshoptDecoder.ready
  const key=name(look),base=look.outfit===defaults(look.sex)
  const primary=base?null:load({...look,outfit:defaults(look.sex)},shared)
  const manager=new T.LoadingManager()
  const reuse=base&&shared&&kit.hallCodec
  const codec=base?(reuse||new KTX2Loader(manager).setWorkerLimit(1).setTranscoderPath('./vendor/').detectSupport(renderer)):null
  const loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder)
  if(codec)loader.setKTX2Loader(codec)
  try{
   const [file,parent]=await Promise.all([loader.loadAsync('./assets/players/'+key+'.glb'),primary])
   let mesh
   file.scene.traverse(obj=>{if(obj.isSkinnedMesh)mesh=obj})
   const atlas=parent?.skins[0].material.map??mesh?.material.map
   if(!atlas||!mesh.geometry.attributes._style||!mesh.geometry.attributes._close||!file.animations.some(a=>a.name==='walk'))throw Error('Incomplete character '+key)
   if(disposed){mesh.geometry.dispose();mesh.material.dispose();if(base)atlas.dispose();throw Error('Disposed')}
   atlas.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   mesh.material.map=atlas
   models.add(mesh);textures.add(atlas)
   return {name:key,id:key,skins:[mesh],model:file.scene,animations:file.animations}
  }finally{if(codec&&!reuse)codec.dispose()}
 }
 function load(look,shared=false){
  const key=name(look)
  if(!catalog.has(key))catalog.set(key,decode(look,shared).catch(e=>{catalog.delete(key);throw e}))
  return catalog.get(key)
 }
 return {ids,name,load,dispose(){
  disposed=true
  for(const m of models){m.geometry.dispose();m.material.dispose();m.skeleton.dispose()}
  for(const t of textures)t.dispose()
  catalog.clear();models.clear();textures.clear()
 }}
}

// Solve only the residual between the collision surface below the capsule
// and each shoe. Large height discontinuities belong to the movement system.
// Measured outsole profile for each of the two rigs, heel to toe.
// Each row gives forward distance from the ankle, clearance on a flat
// surface and one or two lateral sample positions, all in metres.
const soleSmall=[
 [-.036,.023,-.018,.032],[-.004,.016,.015],[.023,.013,-.022,.048],
 [.073,.004,-.023,.048],[.093,.013,.061],[.119,0,-.037,.050],
 [.154,.002,-.029,.042],[.168,.008,-.022,.021],[.181,.008,0]
]
const soleLarge=[
 [-.056,.012,-.022,.032],[-.021,.008,.008],[.012,.006,-.028,.045],
 [.059,.003,-.032,.045],[.090,.009,.056],[.109,0,-.046,.046],
 [.155,.004,-.046,.045],[.176,.010,-.038,.033],[.200,.014,0]
]
export function footholds(a,kit,env,player,yaw,lift,time,airborne){
 if(!kit.ground||airborne)return
 const sn=sin(yaw),cs=cos(yaw)
 const centre=player.y+lift
 let baseY=player.y
 const sample=(x,z)=>{
  const px=player.x-x*cs-z*sn,pz=player.z+x*sn-z*cs
  const y=kit.ground(px,pz,player.y)
  baseY=y
  const h=y+(env?.shoeLevel?.(px,pz,y)??0)-centre
  return abs(h)<.244?h:0
 }
 resetRig(a.rig)
 let lower=0
 for(const l of a.limbs){
  const p=at(l.foot),z=p.z+.044
  const heel=sample(p.x,z-.089),toe=sample(p.x,z+.089),mid=sample(p.x,z)
  const step=abs(toe-heel)>.078
  let level=step?max(heel,toe,mid):mid
  let pitch=step?0:clamp(Math.atan2(heel-toe,.178),-.38,.38)
  // Resolve the finish only on level ground. The sole spans about
  // 10 cm across, so a line along its centre can miss a mat.
  if(kit.finish&&max(heel,toe,mid)-min(heel,toe,mid)<.007&&
     (!kit.finishAt||kit.finishAt(player.x-p.x*cs-z*sn,baseY,player.z+p.x*sn-z*cs))){
   const profile=a.scale<.977?soleSmall:soleLarge
   const mark=(x,z)=>{
    const q=p.x+x*l.side,t=p.z+z
    return kit.finish(player.x-q*cs-t*sn,player.z+q*sn-t*cs,player.y,baseY)-baseY
   }
   const tread=new Float64Array(profile.length)
   let flat=true
   for(let i=0;i<profile.length;i++){
    const [d,,x,w]=profile[i],height=mark(x,d)
    tread[i]=w===undefined?height:max(height,mark(w,d))
    if(i&&abs(tread[i]-tread[0])>1e-6)flat=false
   }
   if(flat)level+=tread[5]
   else{
    // Account for rotation around the ankle. The tread can span
    // several finishes. Do not tilt on an edge parallel to the shoe.
    const rear=max(tread[0],tread[2]),front=max(tread[5],tread[6],tread[7],tread[8])
    pitch=clamp(Math.atan2(rear-front,.178)*.31,-.18,.18)
    const tilt=sin(pitch)
    let rise=-Infinity
    for(let i=0;i<profile.length;i++)rise=max(rise,tread[i]-profile[i][1]+profile[i][0]*tilt)
    level+=rise-.08*(1-cos(pitch))
   }
  }
  const dt=time-(l.groundTime??-1)
  const f=dt>0&&dt<.12?1-exp(-dt*30):1
  l.groundTime=time
  l.footRise=(l.footRise??0)*(1-f)+clamp(level,-.17,.19)*f
  l.footSlope=(l.footSlope??0)*(1-f)+pitch*f
  lower=min(lower,l.footRise)
 }
 if(a.limbs.every(l=>abs(l.footRise)+abs(l.footSlope)<.0003))return
 // Lower the pelvis when one leg has to extend down to the previous step.
 lower*=.91
 a.bones.hips.position.y+=lower
 resetRig(a.rig)
 for(const l of a.limbs){
  const p=at(l.foot),flat=basis(l.foot)
  p.y+=l.footRise-lower
  bend(l.thigh,l.calf,l.foot,p,v(l.side*.085,0,1))
  drive(l.foot,turn(X,l.footSlope).multiply(flat))
  if(l.mark){l.mark.position.y+=l.footRise;l.mark.rotation.x=l.footSlope}
 }
}

// Shoe thickness and the seated fabric contour differ with the two bind rigs.
export function rideFit(a){
 return a.scale<.977?{hip:.028,sole:.0085,wrist:.008}:{hip:.024,sole:.0125,wrist:.007}
}

// Wrist offsets relative to the yoke pivot, measured on the four fitted hands.
const palms={willow:[.168,-.096],cedar:[.174,-.104]}
export function flightGrip(a,side){
 const [x,z]=palms[a.data.id.split('-')[0]]??[.161,-.101]
 return v(x*side,.594,z)
}
function reachStick(l,target){
 // The far grip moves away from the pilot under combined pitch and roll.
 // Let the clavicle follow before solving the elbow, without scaling bones.
 const {shoulder,arm,hand,forearm}=l
 const origin=at(shoulder),armOffset=at(arm).sub(origin),toward=target.clone().sub(origin)
 const r=hand.position.length()+forearm.position.length()-.006
 const length=armOffset.length(),d=toward.length()
 if(!length||!d)return
 const limit=clamp((d*d+length*length-r*r)/(2*d*length),-1,1)
 armOffset.normalize();toward.normalize()
 const cos=armOffset.dot(toward)
 if(cos>=limit)return
 const dir=armOffset.clone().addScaledVector(toward,-cos).normalize()
 dir.multiplyScalar(Math.sqrt(1-limit*limit)).addScaledVector(toward,limit)
 drive(shoulder,new T.Quaternion().setFromUnitVectors(armOffset,dir).multiply(basis(shoulder)))
}
function graspStick(a,l,shift,pivot){
 const {side,hand,digits}=l
 const frame=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
 const aim=axes(v(0,1,0),v(-.225*side,0,1)).premultiply(shift)
 drive(hand,aim.multiply(frame.invert()).multiply(basis(hand)))
 const grip=v(side*.112,.61,-.019).applyQuaternion(shift).add(pivot)
 const target=(x,y,z)=>v(x*side,y,z).applyQuaternion(shift).add(grip)
 const axis=Y.clone().applyQuaternion(shift)
 function pointJoint(joint,next,p){
  const origin=at(joint)
  const dir=at(next).sub(origin).normalize()
  const turn=new T.Quaternion().setFromUnitVectors(dir,p.sub(origin).normalize())
  drive(joint,turn.multiply(basis(joint)))
 }
 // The index and little finger wrap around different portions of the
 // cylindrical grip. The thumb opposes them on the pilot's side.
 const broad=/^(willow|cedar)-/.test(a.data.id)
 const short=false
 for(const [j,[base,middle,end]] of digits.entries()){
  const y=at(base).sub(grip).dot(axis)
  const pad=broad?.006:short&&j===0?.003:0
  pointJoint(base,middle,target(.004+pad,y,.033+pad))
  pointJoint(middle,end,target(-.017,y,.025+pad))
  drive(end,turn(axis,-side*.845).multiply(basis(end)))
 }
 const [base,middle,end]=l.thumb
 if(base&&middle&&end){
  pointJoint(base,middle,target(.005,.039,-.055))
  pointJoint(middle,end,target(-.018,.038,broad?-.032:-.028))
  drive(end,turn(axis,side*.12).multiply(basis(end)))
 }
}
export function flightPose(a,clock,seat=null,stick=null){
 a.restore();a.pose(0,0,0,0);a.memo();a.glance(clock)
 const {hips,spine,chest,head}=a.bones
 hips.position.set(0,.009,0)
 hips.rotateX(-.105)
 spine.rotateX(.071+.009*cos(clock*2.11))
 chest.rotateY(.023*sin(clock*1.19))
 head.rotateX(.063+.018*sin(clock*1.21))
 head.rotateY(.094*sin(clock*.67)+.035*sin(clock*.48))
 resetRig(a.rig)
 // Convert the yoke from the aircraft (-Z forward) to the pose rig (+Z).
 // The stick and seat are siblings and inherit the same rigid aircraft frame.
 const shift=stick&&seat?new T.Quaternion(-stick.quaternion.x,stick.quaternion.y,-stick.quaternion.z,stick.quaternion.w):new T.Quaternion()
 const pivot=stick&&seat?stick.position.clone().sub(seat.position).multiply(v(-1,1,-1)):v(0,-.41,.409)
 for(const l of a.limbs){
  const {side,thigh,calf,foot,shoulder,arm,forearm,hand}=l
  // The rigid trainer projects beyond the ankle. At this pitch its toe
  // contacts the ridged, inclined pedal 186 mm in front of the ankle.
  bend(thigh,calf,foot,v(side*.125,-.36,.577),v(.08*side,1,.4))
  drive(foot,turn(X,-.78).multiply(l.flat))
  drive(shoulder,turn(Y,-side*.153).multiply(basis(shoulder)))
  // Aim at the wheel grips from the palm rather than pinning the wrist
  // onto the control column. Pilot space is mirrored by rig.rotation.y.
  const target=flightGrip(a,side).applyQuaternion(shift).add(pivot)
  reachStick(l,target)
  bend(arm,forearm,hand,target,v(.63*side,-.45,-.46))
  graspStick(a,l,shift,pivot)
 }
}

// The player origin moves from the ground to the hips on the steps and
// in the cockpit. A standing pedestrian's sphere can clip the entire
// skin while the shoes are still in view. Keep the crowd's tighter bounds.
export function playerBounds(actor){
 for(const m of actor.figures){
  m.boundingSphere=new T.Sphere(new T.Vector3(0,.4125,0),1.625)
 }
 return actor
}
export function createPlayers({scene,kit,renderer,camera,env,privateCast=false}){
 const looks=wardrobe(renderer,kit,privateCast),root=new T.Group()
 root.name='漫游者 · 玩家';root.visible=false
 scene.add(root)
 const cache=new Map(),fallback=playerBounds(kit.residents.spawn(root,0,0))
 const foyer=makeFoyer(renderer),totes=createTotes(),steps=playerSteps()
 let interiors=null
 let current=fallback,selection=previous(),elapsed=0,closed=true,disposed=false
 let surface=null,session=0,request=0,preview=null,menu=null,draft=null,onClose=null,notice=null
 let mode='walk',blending=null,error=null
 const stats={loaded:0,switches:0,previewFrames:0}
 const lookName=o=>looks.name(o)
 const attired=(a,o,seat=false)=>{
  if(!a.satchels)return
  if(o.pack===3&&!seat&&!a.satchels[2]){
   const bag=totes.fit(o)
   a.satchels.push(bag)
   a.bones.chest.add(bag)
  }
  a.satchels.forEach((pack,i)=>{pack.visible=!seat&&o.pack===i+1})
 }
 function attachShadows(a){
  if(surface&&!a.limbs[0].mark)a.contact(surface)
 }
 function acquire(data,look,showroom=false){
  const key=data.name+(showroom?'/sample':'')
  if(!cache.has(key)){
   const parent=new T.Group()
   const a=actor(parent,data,look.sex==='male'?1:0,{material:m=>material(m,look,false)})
   playerBounds(a)
   a.root.removeFromParent()
   a.root.visible=true
   a.root.name=data.name+(showroom?'  试穿':'  校园')
   a.satchels=[0,2].map(type=>totes.tailor(daypack(type),look))
   for(const bag of a.satchels){
    bag.visible=false
    // Leave room for the quilted outer layer over the back.
    bag.position.z-=look.outfit==='jacket'?.016:.006
    a.bones.chest.add(bag)
   }
   if(!showroom)attachShadows(a)
   cache.set(key,a)
   stats.loaded=cache.size
  }
  const a=cache.get(key)
  attired(a,look)
  return a
 }
 function install(data,o){
  if(disposed)return
  const a=acquire(data,o)
  if(current!==a){
   current.root.removeFromParent()
   current=a
   a.root.position.set(0,0,0);a.root.quaternion.identity()
   root.add(a.root)
   mode='walk';blending=null
   renderer.shadowMap.needsUpdate=true
  }
  selection=choice(o)
  error=null
  notice?.remove();notice=null
 }
 // Cache a transition only when changing between walking and a vehicle.
 // The next sample is always solved from the undisturbed motion first.
 function change(next){
  const saddle=current.figures[0].material.userData.saddle
  if(next!=='bike'&&saddle)saddle.value=0
  if(mode===next)return
  steps.reset()
  // A cockpit pose uses the seat as its origin. Walking and cycling
  // both use the ground. Boarding is solved on the frame in playerBoard.
  if(next==='pilot'||mode==='pilot'){blending=null;mode=next;return}
  blending={elapsed:0,duration:.27,
   // The swimmer is already positioned by the pelvis. Its local hip
   // offset is zero and must never blend into a ground-relative stride.
   hips:next==='swim'||mode==='swim'?null:current.bones.hips.position.clone(),
   joints:Object.values(current.bones).map(b=>[b,b.quaternion.clone()])}
  mode=next
 }
 function smooth(dt){
  if(!blending)return
  blending.elapsed+=clamp(dt,0,.08)
  const w=ease(blending.elapsed/blending.duration)
  if(w>=1){blending=null;return}
  for(const [b,q] of blending.joints)b.quaternion.slerp(q,1-w)
  if(blending.hips)current.bones.hips.position.lerp(blending.hips,1-w)
 }
 function pull(){
  root.position.copy(current.root.position)
  root.quaternion.copy(current.root.quaternion)
  current.root.position.set(0,0,0);current.root.quaternion.identity()
 }
 function walk(player,yaw,pitch,phase,weight,crouch,airborne,running,lift=0,time=0,extra={}){
  change('walk')
  attired(current,selection)
  yaw=steps.prepare(current,yaw,phase,weight,crouch,time,extra)
  crouch=extra.poseCrouch??crouch
  weight=extra.poseWeight??weight
  current.update(player,yaw,pitch,phase,weight,crouch,airborne,running,lift,time,extra)
  // Both retained halls and generated rooms can sit above the original
  // terrain. Use the walking surface at each shoe. The interior resolver
  // falls back to the outdoor terrain and respects missing floor sections.
  footholds(current,interiors||kit,env,player,yaw,lift,time,airborne)
  const dt=time-(current.walkAt??time-.016)
  current.walkAt=time
  smooth(dt>0?dt:.016)
  pull()
 }
 function seated(next,visible){
  change(next)
  for(const l of current.limbs)if(l.mark)l.mark.visible=false
  attired(current,selection,next==='pilot')
  root.visible=visible
 }
 // Special activities share the same actor and palette as walking.
 // The callback authors one local pose, independent of camera visibility.
 function action(name,visible,dt,solve){
  seated(name,visible)
  const a=current
  attired(a,selection,true)
  a.root.position.set(0,0,0);a.root.quaternion.identity()
  solve(a,root)
  a.root.position.set(0,0,0);a.root.quaternion.identity()
  if(blending)blending.duration=.18
  smooth(dt)
 }
 function ride(pos,yaw,distance,crank,steer,bank,halt,dt,bikeRoot,first){
  const bike=bikeRoot?.userData.bike
  if(!bike)return
  seated('bike',!first)
  if(current.cycleTarget!==bike){
   current.rider=current.cycling(0,bike,rideFit(current))
   current.cycleTarget=bike
  }
  current.rider.sample(pos,yaw,distance,crank,steer,bank,false,halt,elapsed)
  const saddle=current.figures[0].material.userData.saddle
  if(saddle)saddle.value=1-halt
  current.root.rotation.x=bikeRoot.rotation.x
  smooth(dt);pull()
 }
 let seatNode=null,stickNode=null
 function pilot(seat,view,dt){
  seated('pilot',view!==1)
  if(seat!==seatNode){
   seatNode=seat
   stickNode=seat.parent?.getObjectByName('Stick')
  }
  flightPose(current,elapsed,seat,stickNode)
  smooth(dt)
  seat.getWorldPosition(root.position)
  seat.getWorldQuaternion(root.quaternion)
 }
 function leave(){
  if(mode==='walk')return
  change('walk')
  attired(current,selection)
  root.visible=false
 }
 const character=new Proxy({
  root,update:walk,
  contact(m){surface=m;attachShadows(current)},
  lod(){current.lod(0,2)}
 },{get(obj,key){return key in obj?obj[key]:current[key]}})
 const ready=looks.load(selection,true).then(data=>{
  if(disposed||current!==fallback)return
  install(data,selection)
 }).catch(e=>{
  if(disposed||current!==fallback)return
  error=String(e)
  // spawn() hides its own root. The stable outer root is what the camera
  // toggles, so both must be enabled before the legacy body can be seen.
  fallback.root.visible=true
  notice=document.createElement('div')
  notice.id='sx-player-notice';notice.setAttribute('role','status')
  notice.textContent='新角色载入失败，已启用原校园角色。请按 K 或在菜单中重新选择角色。'
  document.body.append(notice)
  console.warn('角色模型暂不可用，已启用原校园角色。',e)
 })
 async function choose(next){
  draft=choice(next)
  const id=++request,query=lookName(draft)
  menu.sync(draft,looks.ids[draft.sex])
  if(preview?.data.id===query){
   if(preview.root.parent!==foyer.stage)foyer.stage.add(preview.root)
   attired(preview,draft)
   menu.message('')
   return
  }
  menu.message('正在整理衣装…')
  try{
   const data=await looks.load(draft)
   if(id!==request||closed||disposed)return
   preview?.root.removeFromParent()
   preview=acquire(data,draft,true)
   foyer.stage.add(preview.root)
   menu.message('')
  }catch(e){
   if(id!==request||closed||disposed)return
   error=String(e)
   menu.message('未能载入，请重选或返回校园。')
   console.warn('未能载入角色',query,e)
  }
 }
 function open(done){
  if(!closed||disposed)return
  closed=false
  onClose=done
  if(!menu)menu=makeMenu(foyer,{
   cancel:()=>close(),confirm:()=>close(true),
   sex:sex=>choose({...draft,sex,outfit:defaults(sex)}),
   outfit:outfit=>choose({...draft,outfit}),
   pack:n=>choose({...draft,pack:Number(n)})
  })
  session++
  foyer.reset()
  menu.show()
  choose(selection)
 }
 function close(apply=false){
  if(closed)return
  if(apply){
   if(!preview||preview.data.id!==lookName(draft))return
   install(preview.data,draft)
   try{localStorage.setItem(storageKey,JSON.stringify(selection))}catch{}
   stats.switches++
  }
  request++;closed=true
  preview?.root.removeFromParent()
  menu.hide()
  renderer.shadowMap.needsUpdate=true
  const done=onClose;onClose=null
  done?.(!!apply)
 }
 function update(dt=0){
  elapsed+=clamp(dt,0,.1)
  if(closed||disposed)return
  foyer.draw(menu.stage,preview,dt)
  stats.previewFrames++
 }
 function dispose(){
  if(disposed)return
  if(!closed)close()
  disposed=true
  root.removeFromParent();menu?.dispose();foyer.dispose();notice?.remove()
  for(const a of [...cache.values(),fallback]){
   a.mixer.stopAllAction();a.mixer.uncacheRoot(a.rig)
   for(const f of a.figures){f.skeleton.dispose();f.material.dispose()}
   for(const {mark} of a.limbs)if(mark){mark.geometry.dispose();mark.material.dispose()}
  }
  cache.clear()
  totes.dispose()
  looks.dispose()
 }
 return {character,ready,open,close,update,dispose,action,ride,unride:leave,pilot,unseat:leave,
  setIndoorGround(api){interiors=api},
  get height(){return current===fallback?1.79:privateCast?(selection.sex==='male'?1.79:1.75):(selection.sex==='male'?1.78:1.69)},
  get radius(){return current===fallback||selection.sex==='male'?.275:.255},
  get selection(){return {...selection,id:current.data.id}},
  get isOpen(){return !closed},
  get status(){return {...stats,mode,error,fallback:current===fallback&&!!error,privateCast,session,model:current.data.id,preview:preview?.data.id,
   previewMode:foyer.motion,loading:current===fallback&&!error}}
 }
}

function makeFoyer(renderer){
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.028,18)
 stage.background=new T.Color(0xe1e9e4)
 const key=new T.DirectionalLight(0xfff0db,2.21)
 key.position.set(-2.3,3.3,2.72)
 const rim=new T.DirectionalLight(0xe6f6ff,1.68);rim.position.set(3,2.4,-2)
 const face=new T.DirectionalLight(0xfff4e9,.59);face.position.set(1,1.47,3.4)
 stage.add(key,rim,face,new T.HemisphereLight(0xfffdfa,0xc8c3b7,1.48))
 // Matte cyclorama with a feathered, soft floor contact. This view never
 // adds a renderer or shadow pass, and leaves the campus shadow atlas alone.
 const backdrop=new T.Mesh(new T.PlaneGeometry(20,20),new T.ShaderMaterial({
  vertexShader:'varying vec2 uvPos; void main(){uvPos=uv;gl_Position=vec4(position.xy*.1,1.,1.);}',
  fragmentShader:[
   'varying vec2 uvPos; void main(){',
   'vec2 p=uvPos-.5;',
   'vec3 tone=mix(vec3(.582,.692,.644),vec3(.874,.904,.854),.92-1.34*dot(p,p)+.3*p.y);',
   'gl_FragColor=vec4(tone,1.);',
   '#include <colorspace_fragment>',
   '}'
  ].join('\n'),depthTest:false,depthWrite:false,toneMapped:false
 }))
 backdrop.frustumCulled=false;backdrop.renderOrder=-100
 const contact=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.ShaderMaterial({
  vertexShader:'varying vec2 uvPos; void main(){uvPos=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 uvPos; void main(){vec2 f=uvPos-.5;float d=dot(f,f);gl_FragColor=vec4(.177,.25,.23,.27*exp(-24.*d)+.24*exp(-77.*d));}',
  transparent:true,depthWrite:false,toneMapped:false
 }))
 contact.scale.set(2.05,1,1.54);contact.position.y=-.009
 stage.add(backdrop,contact)
 const sc=new T.Vector4(),vp=new T.Vector4(),p=v()
 let phase=0,time=0,bounce=0,stride=0,run=0,spin=0,zoom=0,aim=.905,target=.905,angle=.09,distance=1
 let motion='idle'
 function reset(){
  spin=0;zoom=0;angle=.09;aim=target=.905;distance=1
  phase=0;stride=0;run=0;time=0;motion='idle';bounce=0
 }
 function frame(id){
  zoom=id==='head'?.89:id==='garment'?.57:0
  target=id==='head'?1.61:id==='garment'?1.218:.905
  if(id==='whole')angle=.09
 }
 function wheel(delta){
  zoom=clamp(zoom+delta,0,1)
  target=.905+.708*ease(zoom/.92)
 }
 function draw(dom,a,delta){
  const bounds=dom.getBoundingClientRect(),r=renderer.domElement.getBoundingClientRect()
  if(!bounds.width||!bounds.height||!r.width||!r.height)return
  const dt=clamp(delta,0,.085)
  const f=1-exp(-dt*13.6)
  const h=a?.data.id.startsWith('standing')||a?.data.id.startsWith('cedar')?1.79:1.74
  time+=dt
  stride+=((motion==='idle'?0:1)-stride)*f
  run+=((motion==='run'?1:0)-run)*f
  phase+=dt*(5.17+run*3.86)*stride
  angle+=spin*dt;spin*=exp(-dt*6.2)
  if(a){
   a.update(p,PI+angle,0,phase,stride,0,false,run>0,0,time,{run,look:.095,jump:0})
   a.root.visible=true
   // Portrait zoom follows the moving brow without suppressing gait bounce.
   resetRig(a.rig)
   const head=at(a.bones.head)
   const gaze=head.y+a.root.position.y+.062
   bounce+=((gaze-1.609)*ease((zoom-.57)/.28)-bounce)*f
  }
  camera.aspect=bounds.width/bounds.height
  const framing=1-.854*zoom
  distance+=(framing-distance)*f
  aim+=(target-aim)*f
  const d=distance*(h*1.175)/(2*Math.tan(PI*camera.fov/360))*max(1,.51/camera.aspect)
  camera.position.set(0,aim+bounce+.238*distance,d)
  camera.lookAt(0,aim+bounce,0)
  camera.updateProjectionMatrix()
  const size=renderer.getSize(new T.Vector2())
  const x=Math.floor((bounds.left-r.left)*size.x/r.width),y=Math.floor((r.bottom-bounds.bottom)*size.y/r.height)
  const w=Math.ceil(bounds.width*size.x/r.width)+1,t=Math.ceil(bounds.height*size.y/r.height)+1
  const old=renderer.getRenderTarget(),clipped=renderer.getScissorTest(),exposure=renderer.toneMappingExposure
  const clear=renderer.autoClear,shadow=renderer.shadowMap.needsUpdate
  renderer.getViewport(vp);renderer.getScissor(sc)
  try{
   renderer.setRenderTarget(null)
   renderer.setScissorTest(true)
   renderer.setScissor(x,y,w,t);renderer.setViewport(x,y,w,t)
   renderer.toneMappingExposure=1.04;renderer.autoClear=true
   renderer.shadowMap.needsUpdate=false
   renderer.render(stage,camera)
  }finally{
   renderer.setRenderTarget(old)
   renderer.setScissor(sc);renderer.setScissorTest(clipped);renderer.setViewport(vp)
   renderer.toneMappingExposure=exposure;renderer.autoClear=clear;renderer.shadowMap.needsUpdate=shadow
  }
 }
 return {stage,reset,frame,draw,wheel,
  rotate(delta,velocity=0,rise=0){angle+=delta;spin=velocity;target=clamp(target+rise,.175,1.735)},
  get motion(){return motion},set motion(val){motion=val},
  dispose(){for(const m of [contact,backdrop]){m.material.dispose();m.geometry.dispose()}}
 }
}

const icons={
 back:'M21 12H3m7-7-7 7 7 7',
 turn:'M4 11c0-3 4-5 8-5s8 2 8 5-4 5-8 5H6m4-4-4 4 4 4',
 next:'M3 12h18m-7-7 7 7-7 7',
 fit:'M5 8V4h4m6 0h4v4M5 16v4h4m6 0h4v-4',
 portrait:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21c0-4 3-7 8-7s8 3 8 7',
 top:'M3 5l5-2a4 4 0 0 0 8 0l5 2 2 6-4 2-2-3v11H7V10l-2 3-4-2z',
 tick:'m5 12 4 4L19 6',
}
function icon(id){
 return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[id]+'"/></svg>'
}
function makeMenu(foyer,act){
 const ui=document.createElement('section')
 ui.id='sx-players';ui.hidden=true
 ui.setAttribute('role','dialog');ui.setAttribute('aria-modal','true');ui.setAttribute('aria-labelledby','sx-p-title')
 const btn=(type,key,title,html)=>'<button type="button" data-pick="'+type+'" data-item="'+key+'" aria-label="'+title+'" title="'+title+'">'+(html||title)+'</button>'
 const row=(type,info)=>info.map(([key,title,html])=>btn(type,key,title,html)).join('')
 ui.innerHTML=[
  '<div class="pl-view"><div class="pl-scene" tabindex="0" aria-label="三维角色预览。左右拖动旋转，上下拖动调整视线，滚轮缩放"></div>',
  '<button type="button" class="pl-return" aria-label="返回校园">'+icon('back')+'返回</button>',
  '<div class="pl-camera">'+row('frame',[['whole','全身',icon('fit')],['garment','衣装',icon('top')],['head','面部',icon('portrait')]])+'</div>',
  '<span class="pl-tip">'+icon('turn')+'<span>拖动旋转 · 滚轮缩放</span></span>',
  '<div class="pl-message" role="status" aria-live="polite" hidden></div></div>',
  '<div class="pl-panel"><div class="pl-options">',
  '<div class="pl-brand">数字绍大</div><h1 id="sx-p-title">选择角色</h1>',
  '<div class="pl-select">'+row('sex',[['female','女同学'],['male','男同学']])+'</div>',
  '<div class="pl-label"><h2>校园穿搭</h2><span class="pl-name"></span></div>',
  '<div class="pl-looks">'+row('outfit',Object.entries(fashions).map(([id,title])=>[id,title,
   '<span class="pl-fabric"><i></i><i></i></span><span><b>'+title+'</b><small></small></span><span class="pl-check">'+icon('tick')+'</span>']))+'</div>',
  '<h2>随身包</h2><div class="pl-select pl-bag">'+row('pack',[[0,'不携带'],[1,'松石绿'],[2,'藏青蓝'],[3,'帆布包']])+'</div>',
  '<h2>动作预览</h2><div class="pl-select">'+row('motion',[['idle','站立'],['walk','行走'],['run','跑步']])+'</div>',
  '</div><div class="pl-actions"><button type="button" class="pl-enter">确认并进入校园'+icon('next')+'</button></div></div>'
 ].join('')
 document.body.append(ui)
 const get=s=>ui.querySelector('.pl-'+s),stage=get('scene'),ok=get('enter'),alert=get('message')
 const mark=(type,val)=>{
  for(const b of ui.querySelectorAll('[data-pick="'+type+'"]'))b.setAttribute('aria-pressed',String(b.dataset.item===String(val)))
 }
 const setFrame=id=>{foyer.frame(id);mark('frame',id)}
 function sync(draft,id){
  ui.dataset.sex=draft.sex
  get('name').textContent=({willow:'柳青',cedar:'林杉'})[id]
  for(const k of ['sex','outfit','pack'])mark(k,draft[k])
  const girl=draft.sex==='female'
  ui.querySelector('[data-item="crew"] small').textContent=girl?'米白针织 · 浅蓝牛仔裤':'轻灰针织 · 深蓝牛仔裤'
  ui.querySelector('[data-item="jacket"] small').textContent=girl?'石墨灰 · 直筒休闲裤':'海军蓝 · 黑色休闲裤'
 }
 ui.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b===ok){act.confirm();return}
  if(b===get('return')){act.cancel();return}
  const {pick,item}=b.dataset
  if(pick==='motion'){foyer.motion=item;mark(pick,item)}
  else if(pick==='frame')setFrame(item)
  else act[pick]?.(item)
 })
 const touches=new Map()
 let span=0,previousFocus
 function gap(){
  const [a,b]=touches.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
 }
 stage.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  e.preventDefault()
  stage.focus({preventScroll:true})
  stage.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp})
  foyer.rotate(0)
  if(touches.size===2)span=gap()
 })
 stage.addEventListener('pointermove',e=>{
  const a=touches.get(e.pointerId)
  if(!a)return
  const dx=e.clientX-a.x,dy=e.clientY-a.y,dt=max(e.timeStamp-a.t,8)
  Object.assign(a,{x:e.clientX,y:e.clientY,t:e.timeStamp})
  if(touches.size===1)foyer.rotate(dx*.011,clamp(dx/dt*7,-5,5),dy*.00213)
  if(touches.size===2){
   const d=gap()
   foyer.wheel((d-span)*.0042);span=d;mark('frame',null)
  }
 })
 const release=e=>touches.delete(e.pointerId)
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,release)
 stage.addEventListener('wheel',e=>{
  e.preventDefault();e.stopPropagation()
  foyer.wheel(-clamp(e.deltaY*(e.deltaMode?14:1),-200,200)*.00117)
  mark('frame',null)
 },{passive:false})
 ui.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();act.cancel();return}
  if(e.key==='Tab'){
   const items=[...ui.querySelectorAll('[tabindex="0"],button:not(:disabled)')],i=items.indexOf(document.activeElement)
   if(e.shiftKey&&i===0){e.preventDefault();items.at(-1).focus()}
   else if(!e.shiftKey&&i===items.length-1){e.preventDefault();items[0].focus()}
  }
  if(e.target!==stage)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')foyer.rotate(e.key==='ArrowLeft'?-.24:.24)
  if(e.key==='ArrowUp'||e.key==='ArrowDown')foyer.wheel(e.key==='ArrowUp'?.1:-.1)
 })
 return {stage,sync,
  show(){
   previousFocus=document.activeElement;ui.hidden=false
   document.body.classList.add('sx-selecting')
   mark('motion','idle');mark('frame','whole')
   get('return').focus({preventScroll:true})
  },
  hide(){
   touches.clear();ui.hidden=true;document.body.classList.remove('sx-selecting')
   previousFocus?.focus?.({preventScroll:true})
  },
  message(text){alert.textContent=text;alert.hidden=!text;ok.disabled=!!text},
  dispose(){ui.remove();document.body.classList.remove('sx-selecting')}
 }
}
