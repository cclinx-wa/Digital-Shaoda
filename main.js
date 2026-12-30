// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | b9ad7ee7d1995773
import * as T from './three.module.js'
import {projection} from './hallfilm.js'
import {createUpgrade} from './upgrade.js'
import {createCrowd} from './crowd.js'
import {createPlayers} from './players.js'
import {prepareSurfaces,surfaceStats} from './surfaces.js'
import {RGBELoader} from './RGBELoader.js'
import {foyers} from './foyers.js'
import {survey} from './apertures.js'
import {suites,campusTextures} from './suites.js'
import {makeKit,landmarks,gatePoint,angle} from './kit.js'
import {soundField} from './soundfield.js'
import {street,pedestrians} from './street.js'
import {traffic} from './traffic.js'
import {atmosphere,lighting} from './atmosphere.js'
import {outskirts} from './outskirts.js'
import {surfaceDetail,ridges} from './ground.js'
import {skyline} from './skyline.js'
import {extendCollisions,neighbourhood} from './city.js'
import {terrain} from './terrain.js'
import {landscape} from './landscape.js'
import {createControls} from './controls.js'
import {lens,reflectionView} from './photography.js'
import {blackSwans} from './swans.js'
import {windowReflections} from './reflections.js'
import {WeatherFX} from './weather.js'
import {bicycles} from './cycle.js'
import {diners} from './diners.js'
import {fields,meadow,canRoot} from './meadow.js'
import {closeTrees} from './canopy.js'
import {Lamps} from './lamps.js'
const params=new URLSearchParams(location.search)
const load=document.querySelector('#load'), frame=()=>new Promise(r=>requestAnimationFrame(r))
async function progress(n,s){load.querySelector('b').style.width=n+'%';load.querySelector('span').textContent=s;await frame();await frame()}
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:params.has('capture')})
renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.12,5200)
camera.rotation.order='YXZ'
const map=await (await fetch('map.json')).json()
if(params.has('white'))(await import('./massing.js')).draft(map,scene,renderer)
else await start()
async function start(){
 // The scene root is fixed. Let children mark their own transforms dirty.
 scene.updateMatrix();scene.matrixAutoUpdate=false
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.info.autoReset=false
 if(!params.has('bake')&&!params.has('sourceImages')){
  await progress(8,'加载校园材质')
  await prepareSurfaces(renderer)
 }
 const planData=params.has('bake')?null:fetch('assets/floors.json').then(r=>r.json())
 const kit=makeKit(scene)
 const codec=params.has('bake')?null:campusTextures(renderer)
 kit.hallCodec=codec
 const residentsReady=params.has('bake')?null:import('./people.js')
  .then(m=>m.loadResidents(renderer,codec))
  .catch(err=>{console.warn('使用简化人物',err);return null})
 const ecology=params.has('soil')?null:fields()
 const district=fetch('background.json').then(r=>r.json())
 let assetsReady=false
 const assets=new Promise(r=>T.DefaultLoadingManager.onLoad=()=>{assetsReady=true;r()})
 const skyLoader=new RGBELoader()
 const skies=Promise.all(['kloofendal_48d_partly_cloudy','industrial_sunset','overcast_soil'].map(async n=>{
  let s=await skyLoader.loadAsync('assets/'+n+'_puresky.hdr');s.mapping=T.EquirectangularReflectionMapping;return s
 }))
 await progress(23,'河西 · 主校门与风则江大讲堂')
 // Share the door survey with retained architecture before batching.
 // No second plan copy or request. Geometry export may omit the plan.
 kit.floorPlans=await planData
 const ids=await landmarks(map,kit)
 console.log('Landmarks',ids.join())
 await progress(41,'河东 · 教学与生活区')
 const {buildArchitecture}=await import('./architecture.js')
 const geoMap={...map,buildings:map.buildings.filter(b=>!b.invisible)}
 const surveyed=params.has('bake')||params.has('soil')?null:survey(kit)
 buildArchitecture(geoMap,kit)
 const panes=surveyed?.()
 const liveBuildings=new Set((await planData)?.buildings.map(b=>b.id)||[])
 const suiteReady=panes?suites(kit,renderer,map,panes,codec,liveBuildings):null
 const roomReady=foyers(kit,renderer,{...map,buildings:map.buildings.filter(b=>!liveBuildings.has(b.id))})
 kit.detail(false)
 await progress(57,'南山 · 球场与阳明湖')
 const bg=await district
 terrain({...map,context:[...map.context,...bg.context],water:[...map.water,...bg.water],roads:[...map.roads,...bg.roads]},kit)
 map.background=bg
 neighbourhood(kit,bg)
 skyline(kit)
 ridges(scene)
 const groundData=await ecology
 if(groundData){kit.canRoot=canRoot(groundData.sward.image.data);kit.shelter.value=groundData.drip;kit.rainRoof.value=groundData.shelter}
 const env=landscape(map,kit,await planData)
 street(kit,map,env)
 extendCollisions(map,bg)
 await progress(76,'林荫道与行道树')
 kit.flush()
 await outskirts(map,kit)
 surfaceDetail(map,kit)
 const detailTrees=await closeTrees(kit)
 const tufts=groundData?meadow(kit,groundData):()=>{}
 const sky=await skies
 const horizon=atmosphere(scene,sky),localLights=lighting(scene,kit)
 const sun=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xfffcf3,0xbcbebe,1)
 scene.add(sun,sun.target,ambient)
 sun.shadow.bias=-.00014;sun.shadow.normalBias=.04;sun.shadow.radius=2.1
 scene.fog=new T.FogExp2(0xc8dbef,.00128)
 const fx=new WeatherFX(ambient,groundData?.shelter),lamps=new Lamps(kit.lamps)
 fx.rain.layers.set(1);camera.layers.enable(1)
 scene.add(fx.group,lamps.points)
 let shadeRange=58,customShadow=0
 let upgrade=null,manual=false
 const privateCast=false
 let quality=1,mode=0,cycling=false,clock=13.9,nightOverride=null,previous=-1
 let elapsed=0,frames=0,lastShadow=new T.Vector3(Infinity,0,Infinity),dirty=true
 const swans=blackSwans(scene,env.lake)
 const u=env.lake.material.uniforms
 const photo=lens(renderer),updateWater=reflectionView(env.lake,renderer)
 renderer.drawCampus=()=>photo.render(scene,camera,quality,kit.darkness.value)
 addEventListener('pagehide',e=>{if(!e.persisted)photo.release()})
 function resize(){
  camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix();dirty=true
  renderer.setPixelRatio(Math.min(devicePixelRatio,[.78,1,1.35,2][quality]))
  renderer.setSize(innerWidth,innerHeight)
 }
 addEventListener('resize',resize)
 function setQuality(i){
  quality=Math.max(0,Math.min(3,i|0));resize()
  sun.castShadow=true;let s=customShadow||[1024,2048,3072,4096][quality],r=[42,58,74,90][quality]
  shadeRange=r
  if(sun.shadow.map&&sun.shadow.map.width!==s){sun.shadow.map.dispose();sun.shadow.map=null}
  sun.shadow.mapSize.set(s,s)
  Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:640})
  sun.shadow.camera.updateProjectionMatrix();dirty=true
  fx.setWeather({rainCount:mode===2?[3600,7400,10200,14400][quality]:mode===3?[2800,4700,7200,9500][quality]:0,snow:mode===3})
 }
 function setWeather(i){
  mode=i;nightOverride=null;clock=[15.06,17.85,21,11.6,13.2][mode]
  kit.snow.value=+(i===3);kit.rain.value=+(i===2)
  setQuality(quality);dirty=true;light()
 }
 function night(){return nightOverride??(clock>=18.65||clock<5.8)}
 function toggleNight(){nightOverride=!night();cycling=false;clock=nightOverride?21:12.4;dirty=true;light()}
 function setCycle(b){cycling=!!b;nightOverride=null;dirty=true}
 function light(){
  const angle=(clock-6)*Math.PI/12,alt=Math.sin(angle),dusk=1-T.MathUtils.smoothstep(Math.abs(alt),.02,.28)
  const dark=1-T.MathUtils.smoothstep(alt,-.28,.12),wet=mode===2,snow=mode===3,cloud=mode===4
  const on=Math.max(dark,dusk*.79)
  let ix=wet||snow||cloud?2:dusk>.4||dark>.55?1:0
  scene.environment=sky[ix]
  scene.backgroundIntensity=(cloud?.735:wet?.58:snow?.96:ix===1?.23:.76)*(1-.903*dark)
  scene.environmentIntensity=(cloud?.451:wet?.52:snow?.61:ix===1?.335:.207)*(1-.68*dark)
  scene.environmentRotation.y=elapsed*.0019+(ix===1?3.92:.9)
  renderer.toneMappingExposure=(1.055+dusk*.017+dark*.243)
  scene.fog.color.set(snow?0xd4dee2:cloud?0xbcc7ce:wet?0x9bb6c2:0xbfd6e0).lerp(new T.Color(0xe49a66),dusk*.83).lerp(new T.Color(0x1c2d43),dark)
  scene.fog.density=(cloud?.00154:wet?.00228:snow?.00235:.00113)*(1-.735*T.MathUtils.smoothstep(camera.position.y,50,740))
  ambient.color.set(snow?0xf5f8ff:0xddeeff).lerp(new T.Color(0x92b7e1),dark)
  ambient.groundColor.set(0xcbbfa7).lerp(new T.Color(0x6d8fba),dark)
  ambient.intensity=(cloud?1.63:wet||snow?1.86:.84-.16*dusk)*(1-.76*dark)
  sun.color.set(0xfff1db).lerp(new T.Color(0xff953f),dusk).lerp(new T.Color(0x94bcff),dark)
  sun.intensity=(cloud?1.01:(wet||snow)?.72:4.14-dusk*1.41)*(1-dark)+dark*.49
  kit.darkness.value=on;lamps.setNight(on);env.spill.opacity=on*.41;env.glowMat.emissiveIntensity=on*4.1
  if(env.wyLamp)env.wyLamp.emissiveIntensity=.039+on*1.118
  u.sunColor.value.copy(sun.color).multiplyScalar((cloud?.42:.74)-.5*dark*(cloud?.51:1));u.waterColor.value.set(0x375d56).multiplyScalar(.85-.64*dark)
  u.distortionScale.value=wet?.96:.325
  let dir=new T.Vector3(Math.cos(angle)*1.21-.22,Math.max(.19,Math.abs(alt)),.63+.17*Math.cos(angle)).normalize()
  u.sunDirection.value.copy(dir);horizon(elapsed,dark,dusk,cloud?.781:Math.min(1,kit.rain.value+kit.snow.value),dir)
  // Refresh the moving sun volume by world displacement, not by
  // alternating unrelated timer / frame / camera tests during flight.
  const air=!manual&&upgrade&&!controls.photo&&camera.position.y>27&&(upgrade.aircraft.active||controls.flying)
  const range=air?Math.min(14,3+.075*camera.position.y):3
  if(dirty||lastShadow.distanceToSquared(camera.position)>range*range||
     (air?renderer.shadowMap.needsUpdate||elapsed-actorShadowAt>(cycling ? .12 : .24):cycling&&frames%5===0||camera.position.y>25&&frames%4===0)){
   let c=camera.position,v=camera.getWorldDirection(new T.Vector3())
   const r=Math.max(shadeRange,Math.min(1050,Math.round((c.y-10)*.47)*5))
   const dist=r*1.55+157,sc=sun.shadow.camera
   if(sc.right!==r){
    Object.assign(sc,{left:-r,right:r,top:r,bottom:-r,near:1,far:dist*2})
    sc.updateProjectionMatrix()
   }
   let at=Math.min(r*.94,Math.max(0,(c.y-8)/Math.max(.25,-v.y)))
   sun.target.position.set(Math.round(c.x+v.x*at),Math.min(10,c.y),Math.round(c.z+v.z*at))
   sun.position.copy(sun.target.position).addScaledVector(dir,dist)
   sun.shadow.normalBias=.026+.00049*r
   sun.shadow.bias=-.000055
   lastShadow.copy(c);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true
  }
 }
 setWeather(0)
 const [x,z]=gatePoint(7.12,30.4)
 const motors=traffic(kit,env);env.motors=motors
 kit.residents=await residentsReady
 const eaters=kit.diners=kit.residents?diners(kit):null
 const players=kit.residents&&!params.has('bake')?createPlayers({scene,kit,renderer,camera,env,privateCast}):null
 const character=players?.character??kit.residents?.spawn(scene,0,0)
 const riders=kit.rides=kit.residents?bicycles(map,kit,env):null
 const blocksStep=(...args)=>motors.blocksStep(...args)||!!riders?.blocksStep(...args)
 character?.contact(env.contact)
 const theatre=projection(scene,kit.hallProjection,kit.hallDisplay)
 let controls=createControls({scene,camera,renderer,map,projection:theatre,character,shoeLevel:env.shoeLevel,ambience:soundField(kit,groundData),blocksStep,obstacles:kit.obstacles,spawn:{x,z,yaw:angle+Math.atan2(5.97,30.4),pitch:.169},weather:()=>mode,setWeather,setQuality,ground:kit.ground,cycle:()=>cycling,setCycle,night,toggleNight})
 if(!params.has('capture'))controls.prepareSound()
 const walkers=pedestrians(kit,env,controls)
 let actorShadowAt=-1,prevThird=false,lastCam=new T.Vector3(10000,10000,10000),lastQ=new T.Quaternion()
 await progress(91,'调整光影')
 function onFactor(){return kit.darkness.value}
 function draw(dt=0){
  elapsed+=dt;frames++;camera.near=upgrade?.aircraft.active&&!manual?.045:upgrade?.inside.at(camera.position.x,camera.position.y,camera.position.z)?.068:manual||controls.flying?Math.max(.19,Math.min(18,(camera.position.y-kit.ground(camera.position.x,camera.position.z,camera.position.y))*.047)):.19;camera.updateProjectionMatrix();kit.clock.value=elapsed;kit.advanceAir(dt)
  if(manual||!upgrade||controls.paused||upgrade.aircraft.active){
   kit.updateDoors?.(manual?camera.position:controls.player,dt,manual)
   if(kit.updateLanes?.(manual?camera.position:controls.player,dt,manual))renderer.shadowMap.needsUpdate=true
  }
  if(cycling)clock=(clock+dt*.095)%24
  light()
  if(dirty||frames%4===0||lastCam.distanceToSquared(camera.position)>4)kit.cull(camera.position,quality)
  theatre.light(dt)
  kit.updateHall?.(camera.position,quality)
  detailTrees(camera.position,quality)
  tufts(camera.position,quality,camera)
  // Retain the wave phase through a weather change, including a gradual
  // dissolve into rain in the recorded lake shot. Only the rate changes.
  u.time.value+=dt*(.65+.62*kit.rain.value)
  let changed=lastCam.distanceToSquared(camera.position)>.00001||1-Math.abs(lastQ.dot(camera.quaternion))>.0000001
  const nearBirds=swans.update(elapsed,camera.position)
  lastQ.copy(camera.quaternion);lastCam.copy(camera.position)
  localLights(camera,onFactor(),dirty?1:dt)
  env.streets.updateSignals(elapsed)
  eaters?.tick(elapsed,camera,quality,clock,manual)
  const moving=walkers(dt,camera,quality,manual||controls.flying?null:controls.player)
  upgrade?.update(dt,clock,mode,manual)
  const bike=riders?.tick(dt,camera,quality,manual?null:controls.player,mode)
  const drive=motors.render(dt,elapsed,camera,quality,manual?null:controls.player)
  const third=controls.third&&!controls.flying&&!controls.photo&&!controls.screening&&!manual
  // Refresh nearby moving shadows even when the sun and viewpoint stand still.
  // Clear a departing silhouette once. Keep the lower frequency for distant scenery.
  const actorsDue=elapsed-actorShadowAt>=1/[10,15,24,30][quality]
  const leavesDue=camera.position.y<24&&sun.intensity>.6&&elapsed-actorShadowAt>=1/[6,10,16,20][quality]
  if((actorsDue&&((upgrade?.crowd?.visible||0)>0||upgrade?.bike.active))||leavesDue||bike?.clear||drive.clear||moving.clear||third!==prevThird||actorsDue&&(moving.close||bike?.close||drive.close||third))renderer.shadowMap.needsUpdate=true
  if(renderer.shadowMap.needsUpdate)actorShadowAt=elapsed
  // Select the optional reflection after actors have requested shadows.
  // Forced water updates (new view, weather or visibility) remain immediate.
  updateWater(camera,quality,mode===2,manual||controls.photo,dirty,changed,nearBirds,elapsed,
    !!upgrade?.aircraft.active||controls.flying&&camera.position.y>27)
  prevThird=third
  fx.update(dt,camera);renderer.info.reset()
  lobby.update(camera,quality)
  windows?.update(camera,quality)
  renderer.drawCampus();dirty=false
 }
 function shot(pos,target,fov=55,dt=0){
  manual=true;camera.position.fromArray(pos);camera.lookAt(...target);camera.fov=fov;camera.updateProjectionMatrix();dirty=true;draw(dt)
 }
 function run(t){
  let dt=previous<0?.016:Math.min(.08,(t-previous)/1000);previous=t
  if(!manual){
   controls.update(dt)
   if(!controls.paused||dirty)draw(controls.paused?0:dt)
   players?.update(dt)
   upgrade?.equipment.preview(dt)
  }
  requestAnimationFrame(run)
 }
 const [lobby,windows]=await Promise.all([roomReady,suiteReady])
 await players?.ready
 window.app={get upgrade(){return upgrade},players,get surfaces(){return surfaceStats()},suites:windows,lobby,groundData,renderer,camera,scene,kit,swans,map,env,controls,fx,setTime:h=>{clock=h;nightOverride=null;dirty=true},setWeather,setQuality,night,toggleNight,setCycle,weather:()=>mode,quality:()=>quality,draw,shot,sky,light,sun,ambient,lamps,
  get manual(){return manual},set manual(v){manual=v;dirty=true},
  get frames(){return frames},get time(){return elapsed}}
 controls.update(0);renderer.shadowMap.autoUpdate=false
 if(!params.has('bake')){
  await windowReflections(scene,kit)
  kit.prepareBatches()
  const ctx={scene,camera,renderer,map,kit,env,swans,controls,players,privateCast,plans:await planData,panes,redraw:()=>dirty=true,quality:()=>quality,
   shadows(size){
    const z=[0,1024,2048,3072,4096].includes(size)?size:0
    if(z===customShadow)return
    customShadow=z;setQuality(quality)
   }}
  upgrade=createUpgrade(ctx)
  if(kit.residents){
   const crowd=createCrowd({...ctx,world:upgrade.world})
   upgrade.installCrowd(crowd)
   await crowd.ready
  }
 }
 codec?.dispose()
 await Promise.race([assets,new Promise(r=>setTimeout(r,4500))])
 await progress(94,'渲染草木与湖面')
 kit.cull(camera.position,quality);detailTrees(camera.position,quality)
 // A previously unseen 2D sign can otherwise force the browser to
 // synchronously rasterize its canvas on the first frame of a turn.
 // Submit each finished canvas once, while shader compilation is pending.
 async function preflightSigns(){
  const pages=new Set()
  scene.traverse(obj=>{
   const t=obj.material?.map
   if(t?.isCanvasTexture)pages.add(t)
  })
  let start=performance.now()
  for(const page of pages){
   renderer.initTexture(page)
   if(performance.now()-start>14){
    await frame();start=performance.now()
   }
  }
 }
 // Custom shadow materials are normally compiled only when their first
 // tree or pond enters the sun's view. Compile one representative per
 // material with the linear pass. These proxies never enter the scene.
 function preflightShadows(){
  // Shadow maps use the scene's light counts but no atmospheric fog.
  const group=new T.Scene(),seen=new Set()
  scene.traverseVisible(o=>{if(o.isLight)group.add(o.clone(false))})
  scene.traverse(o=>{
   const d=o.customDepthMaterial,m=o.material
   if(!o.isInstancedMesh||!d?.isMeshDepthMaterial||!m?.isMaterial||seen.has(d))return
   seen.add(d)
   d.side=m.shadowSide??(m.side===T.DoubleSide?T.DoubleSide:m.side===T.FrontSide?T.BackSide:T.FrontSide)
   d.map=m.map;d.alphaMap=m.alphaMap;d.alphaTest=m.alphaTest
   const sample=new T.InstancedMesh(o.geometry,d,0)
   sample.instanceColor=o.instanceColor
   group.add(sample)
  })
  return renderer.compileAsync(group,camera)
 }
 // Water renders the campus into a linear colour buffer. Prepare that
 // shader variant as well as the display variant, otherwise the first
 // reflection compiles every visible material synchronously at draw time.
 const removePatchSamples=upgrade?.damage.prime()
 const stageTarget=new T.WebGLRenderTarget(1,1)
 const previousTarget=renderer.getRenderTarget()
 try{
  renderer.setRenderTarget(stageTarget)
  await Promise.all([renderer.compileAsync(scene,camera),lobby.prime(),windows?.prime(),preflightShadows(),preflightSigns()])
 }finally{
  renderer.setRenderTarget(previousTarget)
  stageTarget.dispose()
 }
 await progress(96,'水面与倒影')
 await renderer.compileAsync(scene,camera)
 removePatchSamples?.()
 // Even once linked, programs lazily query all uniforms and attributes
 // at first draw. Spread those queries across the last few loading frames.
 let warmedAt=performance.now()
 for(const program of renderer.info.programs||[]){
  program.getUniforms?.()
  program.getAttributes?.()
  if(performance.now()-warmedAt>18){
   await frame();warmedAt=performance.now()
  }
 }
 // Prime materials and textures outside the gate while the cover still hides the WebGL surface.
 const startV=camera.position.clone(),startR=camera.quaternion.clone()
 // Seed the shared routing grid once while the loading cover is visible. A
 // first camera turn south from the hall also needs the south facade program.
 controls.route(controls.player,controls.places[2])
 for(let [x,y,z,tx,ty,tz] of [
   [48,2,-117,55,6,-192],[-53,3,35,-78,2,50],[112,3,-212,195,5,-231],
   [106,1.7,-163.56,111,7,-70],[-28.8,1.7,-43.87,-38,4.4,-93],[192,3.16,-511,281,5,-549]
 ]){
  camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);dirty=true;draw(.001);await frame()
 }
 camera.position.copy(startV);camera.quaternion.copy(startR);dirty=true;await progress(98,'准备进入校园')
 draw(.01);await frame();load.querySelector('b').style.width='100%';load.style.opacity=0;load.style.pointerEvents='none';setTimeout(()=>load.remove(),555)
 window.ready=true;requestAnimationFrame(run)
 console.log('Ready',kit.levels.length,kit.obstacles.length,renderer.info.render.calls,renderer.info.render.triangles)
}
