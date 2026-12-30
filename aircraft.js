// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 37c2a2e5cf81c906
// 云雀 SX-01 · original model, campus flight and views.
// Input, pilot ownership, authorisation, pause and rendering stay in the main loop.
import * as T from './three.module.js'
import {GLTFLoader} from './GLTFLoader.js'
import {TourFlight} from './aircraftDynamics.js'
import {displayPanel,engineSound,flightHUD} from './aircraftCockpit.js'
const {PI,sin,cos,abs,min,max,exp}=Math
const V=T.Vector3,clamp=T.MathUtils.clamp,ease=T.MathUtils.smoothstep
const lerp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
const lean=new V(),up=new V(0,1,0),none=new Set()
const xAxis=new V(1,0,0)
const hinge={
 AileronL:new V(1,-.051,-.075).normalize(),
 AileronR:new V(1,.051,.075).normalize(),
 FlapL:new V(1,-.048,-.066).normalize(), FlapR:new V(1,.048,.066).normalize(),
 ElevatorL:new V(1,-.029,-.105).normalize(),ElevatorR:new V(1,.029,.105).normalize(),
 Rudder:new V(0,1,.254).normalize()
}
function texture(paint,n=128){
 const c=document.createElement('canvas');c.width=c.height=n;paint(c.getContext('2d'),n)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
function wheelContact(root){
 // Soft contact occlusion at the tyre patches, even with distant / low quality
 // shadow maps. All three patches share a draw call and stay off while airborne.
 const patch=texture((c,n)=>{
  const g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
  g.addColorStop(0,'#141917d8');g.addColorStop(.19,'#141917ac')
  g.addColorStop(.48,'#14191750');g.addColorStop(1,'#14191700')
  c.fillStyle=g;c.fillRect(0,0,n,n)
 },64)
 const contact=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
   new T.MeshBasicMaterial({map:patch,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),3)
 const m=new T.Matrix4()
 contact.setMatrixAt(0,m.makeScale(.396,1,.547).setPosition(-1.066,0,.312))
 contact.setMatrixAt(1,m.makeScale(.396,1,.547).setPosition(1.066,0,.312))
 contact.setMatrixAt(2,m.makeScale(.345,1,.446).setPosition(0,0,-1.669))
 contact.name='SX-TyreContact';contact.visible=false
 root.add(contact)
 return contact
}
function hardware(root,map){
 const parts={}
 root.traverse(o=>{
  parts[o.name]=o
  if(!o.isMesh)return
  const mat=o.material
  o.receiveShadow=true;o.castShadow=true
  if(mat.name==='SX_Glass'){
   mat.opacity=.34;mat.depthWrite=false;mat.side=T.FrontSide;mat.envMapIntensity=3.05
   mat.metalness=.24;mat.roughness=.127
   o.renderOrder=5;o.castShadow=false;o.receiveShadow=false
  }
  if(mat.name==='SX_Paint')mat.envMapIntensity=1.15
  if(mat.name==='SX_Light'){
   o.material=mat.clone();o.castShadow=false
   o.material.emissive.set(o.name.startsWith('NavPort')||o.name.startsWith('Beacon')?0xff382b:
                           o.name.startsWith('NavStar')?0x2af99b:0xfff7e3)
  }
 })
 const expected=['Hip','Blades_Paint','Rotor','Canopy','Canopy_Glass','Frame_Panel','LegN','LegL','LegR',
                 'WheelL','WheelR','WheelN','Stick','Throttle','Landing_Light','Beacon_Light','Strobe_Light',
                 'NavPort_Light','NavStar_Light',...Object.keys(hinge)]
 for(const key of expected)if(!parts[key])throw new Error('SX-01 缺少 '+key)
 const panel=displayPanel(parts.Frame_Panel,map)
 parts.Frame_Panel.castShadow=false;parts.Frame_Panel.receiveShadow=false
 // A rotating translucent blade fan supplements the real lofted blades at speed.
 const blades=parts.Blades_Paint
 blades.material=blades.material.clone()
 blades.material.transparent=true;blades.material.depthWrite=false;blades.renderOrder=2
 const spinTex=texture((c,n)=>{
  c.translate(n/2,n/2)
  for(let i=0;i<300;i++){
   const a=i*PI/150,v=(1+cos(a*3))*.5
   c.beginPath();c.moveTo(0,0);c.arc(0,0,n*.49,a,a+.022);c.closePath()
   c.fillStyle='rgba(26,37,40,'+(.047+.134*v**3)+')';c.fill()
  }
  c.lineWidth=n*.009;c.strokeStyle='rgba(246,193,94,.32)';c.beginPath()
  c.arc(0,0,n*.457,0,2*PI);c.stroke()
 },256)
 const fan=new T.Mesh(new T.PlaneGeometry(1.855,1.855),new T.MeshBasicMaterial({
  map:spinTex,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}))
 fan.renderOrder=1;parts.Rotor.add(fan)
 const haloMap=texture((c,n)=>{
  const g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
  g.addColorStop(0,'#fff');g.addColorStop(.19,'#fff9');g.addColorStop(.43,'#fff3');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.fillRect(0,0,n,n)
 })
 const lamps=[]
 function lens(x,y,z,color,size){
  const a=new T.Sprite(new T.SpriteMaterial({map:haloMap,color,depthWrite:false,blending:T.AdditiveBlending}))
  a.renderOrder=8;a.scale.set(size,size,1);a.position.set(x,y,z);root.add(a);lamps.push(a);return a
 }
 lens(-4.565,-.042,.111,0xff3030,.56);lens(4.565,-.042,.111,0x2cffa4,.56)
 lens(0,1.529,3.92,0xff3c24,.62)
 lens(-4.659,.126,.821,0xe0ffff,.93);lens(4.659,.126,.821,0xe0ffff,.93)
 for(const s of [-1,1])lens(s*1.023,-.281,-.69,0xfff3d5,.95)
 const open=parts.Canopy,patches=wheelContact(root)
 let rotor=0,power=0
 function animate(f,dt,view,night,instant=false){
  const speed=f.speed
  const k=instant?1:1-exp(-dt*4.9)
  const goal=f.engine?.23+.77*f.throttle:0
  power+=(goal-power)*k
  // Locally integrated angle avoids oscillation when engine power changes.
  rotor=(rotor-power*105*dt)%(PI*2)
  parts.Rotor.rotation.z=rotor
  const blur=ease(power,.074,.37)
  fan.visible=blur>.01;fan.material.opacity=blur
  blades.material.opacity=1-.932*blur
  blades.castShadow=blur<.71
  const cockpit=f.active&&view===1
  const strobe=+(f.engine&&f.t%1.56<.082),glint=+(f.engine&&f.t%1.13<.092)
  const landing=+f.engine*ease(f.gear,.55,1)
  parts.NavPort_Light.material.emissiveIntensity=parts.NavStar_Light.material.emissiveIntensity=f.engine?1.16:.08
  parts.Beacon_Light.material.emissiveIntensity=.09+4.2*glint
  parts.Strobe_Light.material.emissiveIntensity=.087+5.7*strobe
  parts.Landing_Light.material.emissiveIntensity=.064+landing*1.75
  for(let i=0;i<lamps.length;i++){
   const intensity=i<2?+f.engine:i===2?glint:i<5?strobe:landing
   lamps[i].visible=!cockpit&&intensity>.02
   if(lamps[i].visible)lamps[i].material.opacity=(night?.69:.197)*intensity
  }
  parts.Canopy_Glass.material.opacity=cockpit?.092:night?.25:.344
  const swing=f.parked?.627:0
  open.rotation.x+=(swing-open.rotation.x)*k
  parts.WheelL.rotation.x=parts.WheelR.rotation.x=-f.wheelSpin
  parts.WheelN.rotation.x=-f.wheelSpin*(.214/.174)
  const fold=1-ease(f.gear,0,1)
  parts.LegL.rotation.z=fold*1.676;parts.LegR.rotation.z=-fold*1.676
  parts.LegN.rotation.x=-1.607*fold
  parts.LegN.rotation.y=f.onGround&&f.engine?clamp(f.turn,-.49,.49)*.58:0
  const sink=f.touch*.116
  root.position.y-=sink
  parts.LegL.position.y=parts.LegR.position.y=-.264+sink;parts.LegN.position.y=-.357+sink
  patches.visible=f.onGround&&abs(f.pitch)<.011&&abs(f.roll)<.011&&f.gear>.99
  patches.position.y=-1.239+sink
  const aileron=clamp(f.rollRate*.216+f.rollAxis*.12,-.36,.36)
  const elevator=clamp(f.noseRate*.39+f.pitch*.24,-.31,.31)
  const rudder=clamp(f.turn*.21+f.yawAxis*.18,-.33,.33)
  const flaps=landing*(1-ease(speed,16,29))*.242
  for(const s of ['L','R']){
   const a='Aileron'+s,e='Elevator'+s,l='Flap'+s
   parts[a].quaternion.setFromAxisAngle(hinge[a],s==='R'?aileron:-aileron)
   parts[e].quaternion.setFromAxisAngle(hinge[e],-elevator)
   parts[l].quaternion.setFromAxisAngle(hinge[l],flaps)
  }
  parts.Rudder.quaternion.setFromAxisAngle(hinge.Rudder,rudder)
  parts.Stick.rotation.z=aileron*.19;parts.Stick.rotation.x=elevator*.16
  parts.Throttle.rotation.x=.445-.862*f.throttle
  panel.draw(f,cockpit,night)
 }
 return {parts,animate}
}
function contrails(parent){
 // Short wingtip condensation during a fast turn. World-space rings decay
 // immediately after the turn; no per-frame geometry or particle creation.
 const N=17, pair=[]
 for(const s of [-1,1]){
  const pos=new T.BufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry().setAttribute('position',pos)
  const colors=[]
  for(let i=0;i<N;i++)colors.push(.92,.969,1,(1-i/(N-1))**1.45)
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const line=new T.Line(geometry,new T.LineBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}))
  line.frustumCulled=false;line.visible=false;parent.add(line);pair.push({line,pos,s})
 }
 let strength=0
 function update(f,dt){
  const target=ease(f.speed,40,62)*ease(abs(f.roll),.19,.77)
  strength=lerp(strength,target,9,dt)
  for(const {line,pos,s} of pair){
   const visible=f.active&&strength>.012
   if(visible){
    const a=lean.set(s*4.803,.365,.85).applyQuaternion(f.q).add(f.p)
    if(line.visible)pos.array.copyWithin(3,0,-3)
    else for(let i=1;i<N;i++)pos.setXYZ(i,a.x,a.y,a.z)
    pos.setXYZ(0,a.x,a.y,a.z);pos.needsUpdate=true
    line.material.opacity=.46*strength
   }
   line.visible=visible
  }
 }
 return {update,hide(){strength=0;for(const e of pair)e.line.visible=false}}
}
function wireHull(probes){
 const points=[[],[]]
 for(const pr of probes){
  const {x,y,z}=pr.at,a=points[+pr.gear]
  for(let i=0;i<12;i++)for(const j of [i,i+1]){
   const t=j*PI/6
   a.push(x+pr.r*cos(t),y,z+pr.r*sin(t))
  }
  for(let i=0;i<12;i++)for(const j of [i,i+1]){
   const t=j*PI/6
   a.push(x,y+pr.r*cos(t),z+pr.r*sin(t))
  }
 }
 const group=new T.Group()
 for(let i=0;i<2;i++){
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points[i],3))
  const mat=new T.LineBasicMaterial({color:i?0xffc76b:0x45f8df,transparent:true,opacity:.78,depthTest:false,depthWrite:false})
  const lines=new T.LineSegments(g,mat);lines.renderOrder=4010;group.add(lines)
 }
 return group
}


export function createFlightCamera(camera,world){
 const focal=new V(),eye=new V(),goal=new V(),look=new V(),offset=new V(),from=new V(),horizon=new V()
 const relative=new T.Quaternion(),eyeRot=new T.Quaternion(),down=new T.Quaternion().setFromAxisAngle(xAxis,-.273)
 const external=new V(),inside=new V(),first=new T.Spherical(),end=new T.Spherical()
 const e=new T.Euler(0,0,0,'YXZ')
 let blend=0,pilotView=0,exterior=0,outerFov=53
 let orbit=1.07,tilt=.267,radius=9.15,oldFov=camera.fov,oldNear=camera.near,snap=true,previous=0
 function start(){oldFov=camera.fov;oldNear=camera.near;snap=true}
 function restore(){
  camera.fov=oldFov;camera.near=oldNear;camera.up.copy(up);camera.updateProjectionMatrix();snap=true
 }
 function update(f,dt,selected,input){
  const p=f.p,q=f.q
  const cut=snap||dt===0,wasInside=blend>=1
  if(selected!==1)exterior=selected
  const view=exterior
  const target=selected===1?1:0
  blend=cut?target:clamp(blend+dt*(target?3.45:-3.25),0,1)
  const mix=ease(blend,0,1)
  const cockpitFov=2*Math.atan(Math.tan(74*PI/360)*clamp(.721/camera.aspect,1,1.54))*180/PI
  inside.set(0,.676,.071).applyQuaternion(q).add(p)
  eyeRot.copy(q).multiply(down)
  let fov
  if(mix>=1){
   camera.position.copy(inside);camera.quaternion.copy(eyeRot)
  }else{
   if(view===2){
    if(wasInside)tilt=max(tilt,.194)
    orbit-=.0048*(input.dx||0);tilt=clamp(tilt+(input.dy||0)*.0039,mix>0?.146:-1.05,1.41)
    radius=clamp(radius+(input.wheel||0)*.005,4.8,18)
    relative.setFromEuler(e.set(0,f.yaw,0,'YXZ'))
    offset.set(sin(orbit)*cos(tilt),sin(tilt),cos(orbit)*cos(tilt)).multiplyScalar(radius).applyQuaternion(relative)
    look.set(0,.11,.305).applyQuaternion(q).add(p);fov=49
   }else{
    const fast=ease(f.speed,8,69)
    relative.setFromEuler(e.set(f.pitch*.79,f.yaw,f.roll*.105,'YXZ'))
    offset.set(0,4.23+fast*1.68,9.25+fast*2.18).applyQuaternion(relative)
    look.copy(p).addScaledVector(f.direction,3.35+fast*2.27);look.y+=.183+fast*.139
    fov=53.7+fast*8.1
   }
   // Portrait screens otherwise cut away both wingtips. Share the correction
   // between lens and distance to keep vertical distortion modest.
   const fit=clamp((view===2?1.41:1.222)/camera.aspect,1,3.65)
   if(fit>1){
    const lens=Math.tan(fov*PI/360),spread=min(Math.sqrt(fit),Math.tan(84*PI/360)/lens)
    offset.multiplyScalar(fit/spread)
    fov=2*Math.atan(lens*spread)*180/PI
   }
   eye.copy(p).add(offset)
   const base=world.ground||world.floor
   eye.y=max(base(eye.x,eye.z,eye.y)+.43,eye.y)
   from.copy(p);from.y+=.37
   if(cut||wasInside||external.distanceToSquared(p)>2400){
    external.copy(eye);focal.copy(look);outerFov=fov
   }else{
    // Carry part of the aircraft's translation through the smoothing filter.
    // This keeps tail framing and the forward sightline stable at higher speed.
    if(previous===view){
     const travel=min(dt,.077)
     external.addScaledVector(f.v,travel*(view===2?.87:.47))
     focal.addScaledVector(f.v,travel*(view===2?.93:.64))
    }
    const k=1-exp(-(view===2?12:9.2)*dt)
    goal.subVectors(external,p);offset.subVectors(eye,p)
    if(goal.dot(offset)<.81*goal.length()*offset.length()){
     // A direct chord between opposite orbit views would cross the airframe.
     first.setFromVector3(goal);end.setFromVector3(offset)
     const yaw=end.theta-first.theta
     first.theta+=Math.atan2(sin(yaw),cos(yaw))*k
     first.phi+=(end.phi-first.phi)*k;first.radius+=(end.radius-first.radius)*k
     external.setFromSpherical(first).add(p)
    }else external.lerp(eye,k)
    focal.lerp(look,1-exp(-12.4*dt))
    outerFov=lerp(outerFov,fov,9,dt)
   }
   camera.position.copy(external)
   if(mix>0){
    // Approach the cockpit from above the canopy and seat. Keep the
    // external filter independent of the moving eye, even on a rapid C tap.
    camera.position.lerp(inside,mix)
    camera.position.addScaledVector(horizon.set(0,1,0).applyQuaternion(q),7.8*mix*(1-mix))
   }
   goal.subVectors(camera.position,from)
   const dist=goal.length()
   const allow=world.cameraEnd?world.cameraEnd(from,camera.position,.164):world.cast(from,camera.position,.164,'camera')?.distance??dist
   if(allow<dist&&dist>.001)camera.position.copy(from).addScaledVector(goal,max(.03,allow-.017)/dist)
   camera.up.copy(horizon.set(0,1,0).applyQuaternion(relative))
   camera.lookAt(focal)
   if(mix>0)camera.quaternion.slerp(eyeRot,mix)
   camera.up.copy(up)
  }
  pilotView=camera.position.distanceToSquared(inside)<.24?1:view
  camera.near=.045
  camera.fov=outerFov+(cockpitFov-outerFov)*mix
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  previous=view;snap=false
 }
 return {start,restore,update,get pilotView(){return pilotView},snap(){snap=true}}
}

export function createAircraft({scene,kit,renderer,camera,map,world,controls,notify=()=>{},unlocked=()=>false}){
 const f=new TourFlight(world,map,notify),views=createFlightCamera(camera,world),sound=engineSound()
 const seat=new T.Object3D();seat.name='SX_PilotAnchor';seat.position.set(0,-.024,.04)
 const mouth=new V(),aim=new V(),viewLabels=['尾随','驾驶舱','环绕']
 let rig=null,frame=null,model=null,trails=null,hud=null,wire=null,lastShadow=-1,paused=false
 const parked=world.hangar||{nodes:[]}
 parked.active=()=>f.parked&&allowed()
 parked.center=f.p
 const damaged=()=>!!parked.panels?.size
 let serial=0,debug=false,view=0,volume=.38,flightTime=0
 function allowed(){return unlocked()===true}
 async function prepareDisplay(){
  // Defer the model and both render variants until the user first asks
  // for it. Never keep the main view redirected across an await.
  if(!renderer.compileAsync||!renderer.getRenderTarget||!renderer.setRenderTarget)return
  const target=new T.WebGLRenderTarget(1,1),old=renderer.getRenderTarget()
  const start=renderer.info.programs?.length??0
  let pending
  try{
   renderer.setRenderTarget(target)
   pending=renderer.compileAsync(frame,camera,scene)
  }finally{
   renderer.setRenderTarget(old);target.dispose()
  }
  await pending
  await renderer.compileAsync(frame,camera,scene)
  for(const p of (renderer.info.programs||[]).slice(start)){p.getUniforms?.();p.getAttributes?.()}
 }
 function load(){
  if(!allowed())return null
  if(model)return model
  model=(async()=>{
   const {MeshoptDecoder}=await import('./vendor/meshopt_decoder.module.js')
   if(!allowed()){model=null;return null}
   const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
   const gltf=await loader.loadAsync('assets/aircraft/yun.glb')
   if(!allowed()){model=null;return null}
   frame=gltf.scene;frame.name='SX-Yunque';frame.visible=false
   // Record only the authored parts, before adding the pilot, blur,
   // lights, tyre contact decals, trails or debug helpers.
   parked.frame=frame;parked.nodes=[]
   frame.traverse(m=>{if(m.isMesh)parked.nodes.push(m)})
   rig=hardware(frame,map)
   seat.position.copy(rig.parts.Hip.position)
   frame.add(seat);scene.add(frame)
   hud=flightHUD();trails=contrails(scene)
   frame.updateMatrixWorld(true)
   await prepareDisplay()
   return frame
  })().catch(error=>{model=null;throw error})
  return model
 }
 function pose(dt,instant=false){
  if(!frame)return
  frame.visible=f.active||f.parked
  if(!frame.visible)return
  frame.position.copy(f.p);frame.quaternion.copy(f.q)
  rig.animate(f,dt,view,(kit?.darkness?.value??0)>.42,instant)
  if(debug&&!wire){wire=wireHull(f.probes);frame.add(wire)}
  if(wire){wire.visible=debug;wire.children[1].visible=f.gear>.82}
  frame.updateWorldMatrix(true,true)
  const hz=f.p.y<28?22:f.p.y<72?14:10
  if(instant||flightTime-lastShadow>1/hz&&f.active){
   renderer.shadowMap.needsUpdate=true;lastShadow=flightTime
  }
 }
 function wake(first){
  if(first)views.start()
  else views.snap()
  sound.volume(volume);sound.start();sound.pause(paused)
  rig.parts.Canopy.rotation.x=f.airStart?0:.62
  frame.position.copy(f.p);frame.visible=true
  pose(0,f.airStart);views.update(f,0,view,{})
  renderer.shadowMap.needsUpdate=true
 }
 function cancelSpawn(){
  if(f.active)return
  ++serial
  sound.stop()
 }
 async function spawn(airborne=false,player=controls.player,current=null){
  if(!allowed())return false
  if(damaged()){notify('请在「交通工具」修复云雀后再驾驶');return false}
  const ticket=++serial
  // Resolve browser audio permission in the gesture that selected the aircraft.
  sound.volume(volume);sound.start()
  try{
   if(!model)notify('正在准备云雀与驾驶舱…')
   const loaded=await load()
   if(!loaded||ticket!==serial||!allowed()||(current&&!current())){if(ticket===serial&&!f.active)sound.stop();return false}
   const first=!f.active
   if(!f.spawn(!!airborne,player)){if(first)sound.stop();return false}
   trails.hide();wake(first)
   notify(airborne?'云雀 · 空中出发':'云雀 · 南山田径场')
   return true
  }catch(error){
   if(ticket===serial){
    if(!f.active)sound.stop()
    console.error('云雀载入失败',error)
    notify('飞机资源未能载入，请重试')
   }
   return false
  }
 }
 function enter(player=controls.player){
  if(!allowed()||!frame||damaged()||!f.enter(player))return false
  wake(true);notify('已进入云雀驾驶舱');return true
 }
 function exit(previous){
  if(!allowed()||!f.active)return null
  const pos=f.exit(previous)
  if(!pos)return null
  ++serial;views.restore();sound.stop();hud.hide();trails.hide()
  renderer.shadowMap.needsUpdate=true
  return pos
 }
 function forceExit(){
  ++serial
  const wasActive=f.active,shown=f.active||f.parked
  f.drop()
  if(wasActive)views.restore()
  hud?.hide();sound.stop();trails?.hide()
  if(frame)frame.visible=false
  if(shown)renderer.shadowMap.needsUpdate=true
  return shown
 }
 function reset(){
  if(!allowed()||!frame||!f.active)return false
  if(!f.spawn(f.airStart,f.home))return false
  trails.hide();wake(false)
  notify('已安全复位 · '+(f.airStart?'空中':'南山田径场'))
  return true
 }
 function setView(i){
  if(!allowed())return false
  view=clamp(Number(i)|0,0,2)
  if(f.active)notify('飞机视角 · '+viewLabels[view])
  return true
 }
 function setAssist(v){
  if(!allowed())return false
  f.assist=!!v;f.pitchTrim=f.pitch
  if(f.active)notify(f.assist?'驾驶辅助已开启':'手动驾驶')
  return true
 }
 function command(code){
  if(!allowed()||!f.active||paused)return false
  if(code==='KeyC')return setView((view+1)%3)
  if(code==='KeyV')return setAssist(!f.assist)
  if(code==='KeyR')return reset()
  if(code==='KeyI')sound.start()
  return f.command(code)
 }
 function setVolume(v){
  volume=clamp(Number(v)||0,0,1);sound.volume(volume)
  if(f.active&&volume>0&&allowed())sound.start()
 }
 function setPaused(v){
  if(paused===!!v)return
  paused=!!v;sound.pause(paused)
  if(paused)hud?.hide()
 }
 function update(dt,input={}){
  if(!f.active&&!f.parked)return false
  if(!allowed()){forceExit();return false}
  if(paused)return f.active
  flightTime+=dt
  if(f.parked){pose(dt);return false}
  f.advance(dt,view===2?{keys:input.keys??none}:input)
  pose(dt);trails.update(f,dt)
  views.update(f,dt,view,input)
  hud.draw(f,camera,view,input.hud!==false,input.snow)
  sound.update(f,view===1)
  return true
 }
 return {
  spawn,cancelSpawn,enter,exit,forceExit,reset,command,update,setView,setAssist,setVolume,setPaused,
  setDebug(v){debug=!!v;if(wire)wire.visible=debug},
  canEnter(p=controls.player){return allowed()&&f.canEnter(p)},
  blocks(x,y,z,r,h){return allowed()&&(world.parkedContact?world.parkedContact(x,y,z,r,h):f.blocks(x,y,z,r,h))},
  get damaged(){return damaged()},
  get active(){return f.active&&allowed()},get parked(){return f.parked&&allowed()},
  get speed(){return f.speed},get view(){return view},get pilotView(){return views.pilotView},get assist(){return f.assist},
  get position(){return f.p},get seat(){return seat},get frame(){return frame},
  get muzzle(){return f.muzzleAt(mouth)},
  get direction(){return aim.copy(f.direction)},get probes(){return f.probes},
  get stats(){return {...f.stats,view,loaded:!!frame,audio:sound.state,volume,paused}}
 }
}
