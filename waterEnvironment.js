// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 8140c4060286c63a
// One draw path. main.light() restores the sky and daytime fog before
// each update; the camera, not the swimmer, determines the optical medium.
import * as T from './three.module.js'
import {openBasins,createBed} from './underwaterTerrain.js'
import {createOptics} from './underwaterOptics.js'
import {createWaterWorks} from './underwaterWorks.js'

export function createWaterEnvironment(ctx){
 const {scene,camera,water,renderer,env,world}=ctx
 const cut=openBasins(scene,water)
 const root=new T.Group(),river=new T.Group()
 root.name='水下 · 校园';river.name='水下 · 河湖'
 root.visible=false;root.add(river);scene.add(root)
 const optics=createOptics(ctx,root)
 const works=createWaterWorks(ctx,river,optics.materials.wall)
 const terrain=createBed(river,water,optics.materials,ctx.kit.levels)
 const air=new T.Color(),last=new T.Color()
 let oldFog=null,oldNear=null,oldRain=null,lastFog=null,depth=0,blend=0,basin=null,alive=true
 function clearMedium(){
  if(oldFog!=null&&scene.fog?.density===lastFog&&scene.fog.color.equals(last)){
   scene.fog.color.copy(air);scene.fog.density=oldFog
  }
  if(oldNear!=null&&camera.near===.032){
   camera.near=oldNear;camera.updateProjectionMatrix()
  }
  if(oldRain===true)camera.layers.enable(1)
  oldNear=oldFog=lastFog=oldRain=null
 }
 function reset(){
  clearMedium()
  root.visible=false
  depth=blend=0;basin=null
 }
 function update(dt,clock=12,weather=0,manual=false){
  if(!alive)return
  // clearMedium also handles pause, interrupted dives, or an explicit reset
  // outside of main.draw without retaining any stale weather or zoom state.
  if(oldNear!=null||oldFog!=null||oldRain!=null)clearMedium()
  const p=camera.position
  const a=p.y<.68?water.where(p.x,p.z):null
  depth=blend=0;basin=null
  root.visible=false
  if(!a)return
  basin=a.id
  if(camera.near>.032){
   oldNear=camera.near;camera.near=.032;camera.updateProjectionMatrix()
  }
  // Pre-position a single local patch during entry. A pool uses its
  // original indoor basin, not an outdoor riverbed or submerged weeds.
  if(!a.pool)terrain.move(p.x,p.z,world?.revision??0,ctx.quality?.()??2)
  depth=Math.max(0,a.level-p.y)
  if(depth<=0)return
  blend=T.MathUtils.smoothstep(depth,0,.143)
  const mist=optics.update(p,a,blend,weather,clock,renderer.domElement.height)
  root.visible=true;river.visible=!a.pool
  // Only WeatherFX uses camera layer 1. All scenery, bodies and the pond
  // shader remain intact and can still render on a dry mirror pass.
  oldRain=camera.layers.isEnabled(1)
  if(oldRain)camera.layers.disable(1)
  if(scene.fog?.isFogExp2){
   const fog=scene.fog
   oldFog=fog.density;air.copy(fog.color)
   const turbidity=a.pool?.052:.098+.006*Math.min(4,depth)+(weather===2?.008:0)
   fog.density=lastFog=T.MathUtils.lerp(oldFog,turbidity,blend)
   fog.color.lerp(mist,blend);last.copy(fog.color)
  }
 }
 function dispose(){
  if(!alive)return
  reset();alive=false
  cut?.restore();works.dispose()
  const materials=new Set(),geometries=new Set()
  root.traverse(o=>{
   if(o.isInstancedMesh)o.dispose()
   if(o.material)materials.add(o.material)
   if(o.geometry&&o.geometry!==env.lake.geometry)geometries.add(o.geometry)
  })
  for(const g of geometries)g.dispose()
  for(const m of materials)m.dispose()
  root.removeFromParent()
 }
 return {update,reset,dispose,works,get underwater(){return depth>0},get blend(){return blend},get depth(){return depth},
  get stats(){return {basin,depth,blend,wet:root.visible,openArea:cut?.area??0,
   dryTriangles:cut?.triangles??0,works:works.stats,...water.stats,...terrain.stats}}}
}
