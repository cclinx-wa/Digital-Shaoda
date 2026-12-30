// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 5490f18c2cabdd59
// Campus cohorts use the main renderer, clock, navigation and material cache.
// No worker simulation, independent RAF, extra camera or exported entry point.
import * as T from './three.module.js'
import {outfits,members,loadWardrobe,makeStudent,contactShadow,fitPleats,followGround,gesture,benchPose} from './crowdStyle.js'
import {crowdFlow} from './crowdFlow.js'
import {at,bend,basis,drive} from './people.js'

const {min,max,PI}=Math
const rate=(value,goal,step)=>value+max(-step,min(step,goal-value))
function counts(agents,name){
 const result={}
 for(const a of agents){
  const k=typeof name==='function'?name(a):a[name]
  if(k!=null&&k!=='')result[k]=(result[k]||0)+1
 }
 return result
}
// The visual rig has an independent root transform. Between animation
// samples all bones and the attached mesh receive the same root motion.
// Pair the uploaded bone palette with the inverse bind transform sampled
// at that instant. The common transform cancels in skinning for both
// colour and depth passes. CPU queries still use the current world pose.
export function studentPoseCache(student){
 const {root,person}=student
 const updateWorld=root.updateMatrixWorld
 let pose=0
 root.updateMatrixWorld=function(force){
  // A pooled, hidden student never submits a mesh or a shadow. The crowd
  // always resamples the pose on re-entry, before the next scene draw.
  if(this.visible)updateWorld.call(this,force)
 }
 for(const mesh of person.figures){
  const rig=mesh.skeleton,sample=rig.update
  const saved=new T.Matrix4(),live=mesh.bindMatrixInverse
  let uploaded=-1
  rig.update=function(){
   if(uploaded===pose&&this.boneTexture)return
   sample.call(this)
   saved.copy(live)
   uploaded=pose
  }
  const before=()=>{if(uploaded===pose)mesh.bindMatrixInverse=saved}
  const after=()=>{mesh.bindMatrixInverse=live}
  mesh.onBeforeRender=mesh.onBeforeShadow=before
  mesh.onAfterRender=mesh.onAfterShadow=after
 }
 return ()=>{pose++}
}
// Root capsules can be clear while two shoes meet at full extension.
// Both rigs have already sampled their gait. Compare the actual heel and
// toe outlines before settling the student's soles onto the pavement.
function passing(pos,walkers){
 if(!walkers)return false
 for(const w of walkers){
  if(!w.root.visible||!w.data?.treads)continue
  const p=w.root.position
  if(Math.abs(pos.y-p.y)<.42&&(pos.x-p.x)**2+(pos.z-p.z)**2<1.29**2)return true
 }
 return false
}
const outlinePoint=new T.Vector3()
export function yieldStep(person,walkers){
 const root=person.root,yaw=root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw)
 const {x:sx,z:sz}=root.scale,base=root.position
 const sample=person.data.treads
 if(!sample)return
 for(const w of walkers){
  if(!w.root.visible||!w.data?.treads)continue
  const p=w.root.position,dx=p.x-base.x,dz=p.z-base.z
  if(Math.abs(p.y-base.y)>=.42||dx*dx+dz*dz>=1.29**2)continue
  // Sample the other rig in scene space, even on a camera turn when its
  // last draw was skipped. Our own rig is still in solveFeet, +Z forward.
  w.root.updateMatrixWorld(true)
  const other=w.figures[0],own=person.figures[0]
  const dir=Math.atan2(dz,dx),axes=[]
  for(let j=-4;j<=4;j++){
   const x=Math.cos(dir+j*.18),z=Math.sin(dir+j*.18)
   axes.push({x,z,u:-(c*x-s*z)*sx,v:-(s*x+c*z)*sz,near:Infinity,left:-Infinity,right:-Infinity})
  }
  const pt=outlinePoint
  for(const {i}of w.data.treads){
   other.getVertexPosition(i,pt).applyMatrix4(other.matrixWorld)
   const x=pt.x-base.x,z=pt.z-base.z
   for(const a of axes)a.near=min(a.near,x*a.x+z*a.z)
  }
  for(const {i,left}of sample){
   own.getVertexPosition(i,pt).applyMatrix4(own.matrixWorld)
   for(const a of axes){
    const d=pt.x*a.u+pt.z*a.v
    if(left)a.left=max(a.left,d)
    else a.right=max(a.right,d)
   }
  }
  for(const leg of person.limbs){
   let best=-Infinity,normal
   for(const a of axes){
    const gap=a.near-(leg.side>0?a.left:a.right)
    if(gap>best){best=gap;normal=a}
   }
   if(best>=.038)continue
   // Ease into a short step. Keep the other foot, root transform, clip
   // phase, path progress, head tracking and ankle orientation intact.
   const amount=min(.175,best<0?.019-best:(.038-best)**2/.076)
   const {foot,thigh,calf,side}=leg,old=basis(foot),end=at(foot)
   end.x-=normal.u*amount/(sx*sx)
   end.z-=normal.v*amount/(sz*sz)
   bend(thigh,calf,foot,end,new T.Vector3(.095*side,.04,1))
   drive(foot,old)
  }
 }
}

export function createCrowd({scene,kit,env,map,world}){
 const group=new T.Group()
 group.name='校园人群 · 同学与日常'
 scene.add(group)
 const contact=contactShadow(env.contact)
 const pool=outfits.map(()=>[]),inUse=new Set()
 const cameraSpace=new T.Matrix4(),view=new T.Frustum(),bounds=new T.Sphere(new T.Vector3(),1.18)
 const totals={visible:0,near:0,middle:0,far:0,umbrellas:0,posed:0,allocations:0}
 let catalog=null,error='',qualityBias=0
 const flow=crowdFlow({map,kit,env,world,outfits,available:i=>catalog?.registry.has(members[outfits[i][0]])})
 const ready=loadWardrobe(kit).then(data=>{
  catalog=data
  if(!data.registry.size)error='人群模型未加载'
  return {missing:data.missing,loaded:members.filter(id=>data.registry.has(id))}
 }).catch(e=>{
  error=String(e?.message??e)
  console.warn('校园人群资源加载失败',e)
  return {missing:members,loaded:[]}
 })
 function acquire(a){
  const items=pool[a.style]
  let student=items.find(s=>!inUse.has(s))
  if(!student){
   student=makeStudent(group,catalog.registry,a.style,contact)
   if(!student)return null
   student.changed=studentPoseCache(student)
   student.root.visible=false
   items.push(student)
   totals.allocations++
  }
  student.choose(null)
  a.student=student
  a.sole=0;a.gesture=a.action;a.mix=1;a.ready=false
  inUse.add(student)
  return student
 }
 function pose(a,s,lod,distance,rain,near){
  const {person,root}=s
  const seat=a.chair
  const t=flow.time*(.926+.126*a.session)+a.base
  const ground=a.pos
  if(seat){
   benchPose(s,a,t)
  }else{
   const run=(a.role==='run'||a.role==='jog')?a.blend:0
   const lift=env.shoeLevel?.(ground.x,ground.z,ground.y)||0
   person.update(ground,a.yaw,0,a.phase,a.blend,0,0,run>0,lift,t,
    {rain,run,look:a.role==='chat'?.14:.073+.063*a.session,
     solveFeet:near?()=>yieldStep(person,kit.walkers.pool):undefined})
   if(lod===0||a.tag==='stair')followGround(person,ground,a.yaw,flow.ground)
  }
  fitPleats(person,t,seat?1-a.standing:0,!seat&&(lod===0||a.tag==='stair')?flow.ground:null)
  if(lod<2&&!rain)gesture(s,a.gesture,t,a.mix*(seat?1-a.standing:1),!!seat)
  else s.choose(null)
  s.changed()
  a.sole=root.position.y-ground.y
  a.lod=lod;a.rain=rain;a.ready=true
  totals.posed++
  // Interleave the lower rates, including when the whole campus is loaded
  // at a new spawn. The stride itself stays locked to distance travelled.
  const hz=distance<9?48:lod===0?35:lod===1?19:distance<54?10:6
  a.refresh=flow.time+(1/hz)*(.94+.077*a.session)
 }
 function update(dt,camera,quality,clock,mode,player,manual=false){
  if(!catalog?.registry.size)return
  dt=min(.145,max(0,dt))
  const q=max(0,min(3,quality|0))
  flow.update(dt,camera,q,clock,mode,player)
  camera.updateMatrixWorld()
  cameraSpace.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  view.setFromProjectionMatrix(cameraSpace)
  totals.visible=totals.near=totals.middle=totals.far=totals.umbrellas=totals.posed=0
  inUse.clear()
  for(const a of flow.agents)if(a.student)inUse.add(a.student)
  const bias=qualityBias>0?.78:qualityBias<0?1.33:1
  for(const a of flow.agents){
   const p=a.pos,sit=!!a.chair
   const d=p.distanceTo(camera.position)
   const sprint=a.role==='run'||a.role==='jog'
   const vertical=a.student?.person.scale||.966
   // Shorter steps cover less ground per cycle. Follow the measured
   // advance, cap the cadence on the first step out of a pause, and
   // leave running and the zero-distance pose at their original rates.
   const travel=sprint?a.frame:min(a.frame/max(.31,a.blend),max(a.frame,dt*1.58))
   a.phase+=travel*2*PI/((sprint?2.75:1.342)*vertical*outfits[a.style][1])
   bounds.center.set(p.x,p.y+(sit?.632:.92),p.z)
   const rain=flow.times.wet&&!a.inside&&!sit&&a.session>.22&&!(a.route?.door&&a.d>6.83)
   bounds.radius=rain?1.58:1.173
   if(d>flow.range+.61||!view.intersectsSphere(bounds)){
    if(a.student)a.student.root.visible=false
    a.ready=false
    continue
   }
   const s=a.student||acquire(a)
   if(!s)continue
   const {root}=s
   root.visible=true
   const lod=s.visual(d,q,a.inside,sit,rain,bias)
   const changing=a.gesture!==a.action
   a.mix=rate(a.mix,changing?0:1,dt*3.48)
   if(changing&&a.mix<.016){a.gesture=a.action;a.mix=0}
   const near=!sit&&passing(p,kit.walkers?.pool)
   if(near||a.shortStep||!a.ready||a.lod!==lod||a.rain!==rain||flow.time>=a.refresh){
    pose(a,s,lod,d,rain,near)
    a.shortStep=near
   }else{
    root.position.copy(p);root.position.y+=a.sole
    root.rotation.y=a.yaw
   }
   totals.visible++
   if(rain)totals.umbrellas++
   if(!lod)totals.near++
   else if(lod===1)totals.middle++
   else totals.far++
  }
 }
 return {ready,update,group,clearOf:flow.clearOf,invalidate:flow.invalidate,
  setDensity:flow.setDensity,setDistance:flow.setDistance,
  setQualityBias(value){qualityBias=max(-1,min(1,+value||0))},
  get agents(){return flow.agents},
  get visible(){return totals.visible},
  get stats(){
   const agents=flow.agents
   return {...totals,active:agents.length,target:flow.target,range:flow.range,
    indoor:flow.indoor,styles:new Set(agents.map(a=>a.style)).size,
    role:counts(agents,'role'),action:counts(agents,'action'),tags:counts(agents,'tag'),
    models:counts(agents,a=>members[outfits[a.style][0]]),qualityBias,
    routes:flow.paths.lines.length,doors:flow.doors,
    loaded:!!catalog,missing:catalog?.missing??[],error,...flow.profile}
  }}
}
