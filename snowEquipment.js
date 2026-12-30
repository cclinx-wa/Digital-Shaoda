// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 3de9c99130c2e434
import * as T from './three.module.js'
import {createDamageScheduler,damageable,surfaceKey} from './damageScheduler.js'
import {beamTube,createBeam} from './beamEffects.js'
import {crystalMaker,createChips} from './snowEquipmentShape.js'
const {max,min,PI,sin,cos,random,ceil}=Math
const V=T.Vector3,Y=new V(0,1,0),Z=new V(0,0,1)
function frostMarks(parent){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  polygonOffsetUnits:-2,uniforms:{life:{value:0}},
  vertexShader:`varying vec2 p;
  void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p; uniform float life;
  void main(){
   float r=length(p),a=atan(p.y,p.x);
   float branch=pow(.5+.5*cos(6.*a),7.);
   float edge=.52+.12*sin(12.*a)+.23*branch+.067*cos(17.*a);
   float fleck=fract(sin(dot(floor(p*92.),vec2(27.181,82.321)))*19388.71);
   float t=1.-smoothstep(.26,edge+.238*fleck,r);
   gl_FragColor=vec4(.74,.94,1.,life*t*(.27+.45*branch+.17*fleck));
  }`})
 const geo=new T.PlaneGeometry(1,1)
 const list=Array.from({length:30},()=>{
  const mesh=new T.Mesh(geo,mat.clone())
  mesh.visible=false;mesh.renderOrder=143;parent.add(mesh)
  return {mesh,time:0}
 })
 let cursor=0
 function add(hit){
  if(!damageable(hit)||hit.meta?.vehicle||hit.door)return
  const mark=list[cursor++%list.length]
  const m=mark.mesh
  m.visible=true;mark.time=1.68
  m.position.copy(hit.point).addScaledVector(hit.normal,.004)
  m.quaternion.setFromUnitVectors(Z,hit.normal);m.rotateZ(random()*PI)
  m.scale.setScalar(.18)
 }
 function update(dt){
  if(!cursor)return
  let alive=false
  for(const s of list)if(s.time>0){
   s.time=max(0,s.time-dt);alive||=s.time>0
   s.mesh.visible=s.time>0;s.mesh.material.uniforms.life.value=min(1,s.time*1.4)
   s.mesh.scale.setScalar(.197+min(.181,1.68-s.time))
  }
  if(!alive)cursor=0
 }
 return {add,update,remove(cut){
  for(const s of list)if(s.time&&s.mesh.position.distanceToSquared(cut.center)<3.8){
   s.time=0;s.mesh.visible=false
  }
 },reset(){for(const s of list){s.time=0;s.mesh.visible=false}cursor=0}}
}
export function createSnowEquipment(ctx){
 const {scene,camera,world,kit,explore,snow,unlocked,prefs}=ctx
 const fx=new T.Group(),clock={value:0},core=crystalMaker(clock),sound=explore.sound
 fx.name='冰雪装备 · 释放与接触';scene.add(fx)
 const chips=createChips(fx),marks=frostMarks(fx),beam=createBeam(fx,clock)
 const stats={active:0,bursts:0,shots:0,hits:0,beamSec:0,protected:0,lost:0,last:null,maxActive:0,history:[]}
 const scheduler=createDamageScheduler(ctx,(hit,cut)=>{
  marks.remove(cut)
  const name=hit.material
  sound(['metal','glass','wood'].includes(name)?name:'stone',hit.point,1.27)
 })
 const stock=[]
 for(const pulse of [false,true]){
  for(let i=0;i<(pulse?19:35);i++){
   const q={pulse,active:false,front:new V(),tail:new V(),dir:new V(),age:0,walked:0,serial:0}
   if(pulse)q.tube=beamTube(fx,clock,false)
   else{Object.assign(q,core());fx.add(q.group)}
   stock.push(q)
  }
 }
 const a=new V(),b=new V(),sample=new V(),speed=new V(),cam=new V(),right=new V(),up=new V()
 let beat=0,audio=0,lastBeamKey='',glint=0
 const counts=(n)=>Math.max(1,Math.round(n*[.41,.73,1][prefs.fx]))
 function specks(at,n,amount,heat=false){
  for(let i=0;i<amount;i++){
   const t=random()*PI*2,fall=random()+.34
   speed.set(cos(t)*fall,random()*1.84,sin(t)*fall).addScaledVector(n,.41+random()*2.2)
   snow.spray(at,speed.x,speed.y,speed.z,heat&&i%3===0?0xffb057:i%4?0xdbfbff:0x5ad6ff,.018+random()*.053,.094+random()*.34,4.15,0)
  }
 }
 function impact(h,start,r,def,continuous=false){
  const wet=h.type==='water',tree=h.type==='tree'
  const protectedHit=tree||['swan','person','animal'].includes(h.type)
  if(continuous)scheduler.observe(h,start,r)
  else scheduler.hit(h,start,r)
  const key=continuous?surfaceKey(h):null
  if(continuous&&beat>0&&key===lastBeamKey)return
  if(continuous){lastBeamKey=key;beat=.061}
  stats.hits++;if(protectedHit)stats.protected++
  stats.last={name:def.id,position:h.point.toArray(),type:h.type,id:h.meta?.id,material:h.material,protected:protectedHit,clock:clock.value}
  stats.history.push(stats.last)
  if(stats.history.length>36)stats.history.shift()
  if(tree){
   const s=kit.airspeed
   s.snowTouch.value.set(h.point.x,h.point.z,s.phase.value,1)
   sound('leaves',h.point,.86)
  }
  if(wet){
   explore.motion.splash(h.point,continuous?.37:.74,counts(continuous?6:13))
   sound('splash',h.point,.69)
  }else sound('ice',h.point,.78)
  const place=h.point.clone().addScaledVector(h.normal,.042)
  specks(place,h.normal,counts(continuous?9:28))
  if(!protectedHit)chips.spray(place,h.normal,counts(continuous?3:8))
  snow.spray(place,0,.19,0,0xddfcff,continuous?.35:.63,.146,0,2,.89)
  snow.spray(place,0,.26,0,0xb9edff,continuous?.34:.69,.56,-.18,2,.66)
  marks.add(h)
 }
 function aim(frame){
  const {model,muzzle}=frame,range=model.def.range
  camera.getWorldDirection(cam)
  const target=b.copy(camera.position).addScaledVector(cam,range)
  // Camera intention excludes living actors. The real emitter performs
  // its own physical sweep including the protected character hit layer.
  const h=world.cast(camera.position,target,.007,'all')
  const dir=(h?h.point:target).clone().sub(muzzle)
  frame.tooNear=dir.dot(cam)<.017
  if(frame.tooNear)return null
  return dir.normalize()
 }
 function launch(frame,charge){
  if(!unlocked()||frame.blocked||frame.clips)return false
  const def=frame.model.def,mid=aim(frame)
  if(!mid)return false
  const spread=def.id==='gale',pulse=def.id==='aurora'
  const p=frame.muzzle,n=spread?7:1
  right.set(1,0,0).applyQuaternion(camera.quaternion)
  up.copy(Y).applyQuaternion(camera.quaternion)
  let count=0
  for(let i=0;i<n;i++){
   const obj=stock.find(o=>!o.active&&o.pulse===pulse)
   if(!obj){stats.lost++;break}
   obj.dir.copy(mid)
   if(i){
    const angle=(i-1)*PI/3+.193+stats.bursts*.29,k=.079+.083*charge
    obj.dir.addScaledVector(right,cos(angle)*k).addScaledVector(up,sin(angle)*k*.83).normalize()
   }
   obj.front.copy(p);obj.tail.copy(p)
   obj.walked=obj.age=0
   obj.active=true;obj.serial=++stats.shots;obj.def=def
   obj.speed=def.speed*(i?1-.033*(i%3):1)
   obj.radius=pulse?.036:spread?.023:.022
   obj.scale=spread?.814+.16*charge:def.id==='stream'?.816:1.086
   if(!pulse){
    obj.group.quaternion.setFromUnitVectors(Y,obj.dir)
    obj.group.scale.setScalar(obj.scale);obj.group.visible=false
   }
   count++
  }
  if(!count)return false
  stats.bursts++
  specks(p,mid,counts(spread?19:9),!pulse)
  snow.spray(p,0,0,0,pulse?0x83e8ff:0xffe1ad,.248,.092,0,2,.74)
  sound(def.id,p,.96)
  return true
 }
 function illuminate(frame,dt){
  if(!unlocked()||frame.blocked||frame.clips)return stop()
  const def=frame.model.def,origin=frame.muzzle,dir=aim(frame)
  if(!dir)return stop()
  if(!beam.active)stats.bursts++
  const end=b.copy(origin).addScaledVector(dir,def.range)
  const hit=world.cast(origin,end,.023,'snow')
  beam.hold(origin,hit?.point||end,hit)
  stats.beamSec+=dt
  if(hit)impact(hit,origin,.023,def,true)
  else scheduler.observe(null,origin,.023)
  if(glint<=0){snow.spray(origin,0,0,0,0x88ffff,.156,.07,0,2,.53);glint=.032}
  if(audio<=0){sound('halo',origin,.65);audio=.107}
  return true
 }
 function stop(immediate=false){
  beam.stop(immediate);scheduler.stopBeam();beat=audio=glint=0;lastBeamKey=''
  return false
 }
 function deactivate(q){
  q.active=false
  if(q.pulse)q.tube.hide()
  else q.group.visible=false
 }
 function trace(q,dt){
  const {dir,front,tail,def}=q
  const distance=min(dt*q.speed,def.range-q.walked)
  if(distance<=0)return deactivate(q)
  a.copy(front)
  b.copy(front).addScaledVector(dir,distance)
  const hit=world.cast(a,b,q.radius,'snow')
  if(hit){
   impact(hit,a,q.radius,def)
   return deactivate(q)
  }
  front.copy(b);q.walked+=distance;q.age+=dt
  if(q.pulse){
   tail.copy(front).addScaledVector(dir,-min(1.58,q.walked))
   q.tube.set(tail,front,min(1,(def.range-q.walked)/4+.09))
  }else{
   const g=q.group
   const offset=min(q.walked,.07*q.scale)
   g.position.copy(front).addScaledVector(dir,-offset)
   g.visible=true
   const trail=def.id==='stream'?.76:1.31
   q.plume.scale.y=min(trail,max(0,(q.walked-.118)/.41))
   tail.copy(front).addScaledVector(dir,-min(.1*q.scale,q.walked))
   const n=min(11,ceil(distance/[.327,.239,.175][prefs.fx]))
   for(let i=0;i<n;i++){
    sample.copy(tail).addScaledVector(dir,-min(q.walked,distance*(i+.4)/n))
    snow.spray(sample,random()-.5,random()-.5,random()-.5,i%3?0xffaf4a:0xd1faff,.024+random()*.027,.073+random()*.124,1)
    if(i%2===0)snow.spray(sample,0,.19,0,0x94dcff,.127+random()*.08,.183+random()*.098,.15,2,.44)
   }
  }
 }
 function update(dt){
  clock.value+=dt;beat-=dt;glint-=dt;audio-=dt
  stats.active=0
  for(const q of stock)if(q.active){
   trace(q,dt)
   if(q.active)stats.active++
  }
  stats.maxActive=max(stats.maxActive,stats.active)
  beam.fade(dt);marks.update(dt);chips.update(dt)
  scheduler.update(dt)
 }
 function cancel(){
  stop(true);scheduler.cancel()
  for(const q of stock)if(q.active)deactivate(q)
  stats.active=0
 }
 function reset(){
  cancel();scheduler.reset();marks.reset();chips.reset()
  stats.history.length=0;stats.last=null
 }
 return {launch,illuminate,update,stop,cancel,reset,get lighting(){return beam.active},
  get data(){return {...stats,history:undefined,beam:beam.data,chips:chips.count,jobs:scheduler.stats}},
  get history(){return stats.history.slice()},
  get flight(){return stock.filter(q=>q.active).map(q=>({id:q.serial,kind:q.def.id,
   head:q.front.toArray(),tail:q.tail.toArray(),velocity:q.dir.toArray(),age:q.age}))}}
}
