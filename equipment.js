// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 0c522cc691208083
// The existing session gate and mode owner are the sole entry points.
// This module owns a bounded equipment inventory, not a new input loop.
import {Vector3} from './three.module.js'
import {catalogue,equipmentAsset,instantiate} from './equipmentModels.js'
import {createEquipmentUI} from './equipmentUI.js'
import {equipmentPose} from './equipmentPose.js'
import {createSnowEquipment} from './snowEquipment.js'
const {min,max,exp,PI,sin}=Math
const motion=(v,to,speed,dt)=>v+(to-v)*(1-exp(-speed*dt))
function fresh(){return {energy:1,heat:0,cool:0,flow:0,kick:0,count:0,over:false,charge:0,
 filling:0,refill:0,time:0,phase:0,spin:0,weight:0,blocked:false,stepBack:0,loading:false,error:false,zoom:0}}
export function createEquipment(ctx){
 const {controls:c,camera,scene,ordinary,unlocked,requireAccess,prepareHand,redraw,notify,sleeves,explore}=ctx
 const slots=catalogue.map(fresh)
 const pose=equipmentPose(ctx),get=i=>slots[i],fov=camera.fov
 let fx=null,model=null,next=null,request=null,index=-1,target=-1,revision=0
 let held=false,tap=false,zooming=false,releasing=false,clock=0,focus=0,frame=null
 let updates=0,ms=0,maximum=0,loads=0,stale=0
 // A key, a canvas press and a HUD button can be held together.
 // Only the final deliberate lift releases a charge. Cancellation disarms it.
 const triggers=new Set(),aims=new Set()
 const ui=createEquipmentUI(ctx,{get,open,put,take,press:b=>press(b,'button'),fill,
  zoom:b=>zoom(b,'button'),clearInput,get current(){return target}})
 const allowed=()=>unlocked()&&ordinary()&&!c.photo&&!c.screening
 const inPlay=()=>target>=0&&target===index&&!!model&&allowed()&&!c.paused&&get(index).weight>.76
 function open(){
  if(!ordinary()||c.photo||c.screening||c.paused){
   notify('请先回到步行状态');return
  }
  if(!unlocked()){requireAccess(open);return}
  clearInput();ui.open()
 }
 function clearZoom(){
  if(focus>.0001){camera.fov=fov;camera.updateProjectionMatrix()}
  if(aims.size)aims.clear()
  focus=0;zooming=false
  for(const s of slots)s.zoom=0
 }
 function clearInput(){
  triggers.clear();held=tap=releasing=false;clearZoom()
  if(index>=0){const s=get(index);s.charge=s.stepBack=0}
  fx?.stop(true)
 }
 function obsolete(){
  revision++
  if(request)get(request.i).loading=false
  request=null;next?.dispose();next=null
 }
 function release(){
  if(index>=0)Object.assign(get(index),{weight:0,blocked:false,stepBack:0,charge:0,zoom:0})
  model?.dispose();model=null;frame=null;index=-1;sleeves.hide()
  pose.reset()
 }
 function put(){
  clearInput();obsolete();target=-1
  fx?.cancel();ui.hud()
 }
 function stow(){
  if(target>=0||model||next||request){put();release();redraw()}
 }
 async function load(i,low){
  if(request?.i===i&&request.low===low||next?.index===i&&next.low===low)return
  obsolete()
  const serial=revision,s=get(i)
  s.loading=true;s.error=false
  request={i,low};loads++
  try{
   const source=await equipmentAsset(i,low)
   if(serial!==revision||i!==target||!allowed()){
    stale++
    if(serial===revision)stow()
    return
   }
   next={...instantiate(source,catalogue[i]),index:i,low}
   redraw()
  }catch(error){
   if(serial!==revision)return
   s.error=true
   console.error('装备载入',error)
   stow();notify('本地模型载入失败，请检查装备文件')
  }finally{
   if(serial===revision){request=null;s.loading=false}
  }
 }
 function take(i){
  if(!catalogue[i]||!ordinary()||c.photo||c.screening||c.paused||i===target)return
  if(!unlocked()){requireAccess(()=>take(i));return}
  prepareHand()
  fx??=createSnowEquipment(ctx)
  clearInput();fx.cancel();obsolete()
  target=i
  if(index!==target)load(i,c.third)
  ui.hud();redraw()
 }
 function fill(){
  if(!inPlay())return
  const s=get(index)
  if(s.refill>0||s.energy>.996&&s.heat<.022)return
  clearInput();s.refill=1.18
  explore.sound('ice',c.player,.91)
 }
 function zoom(down,source){
  if(!down)aims.delete(source)
  else if(inPlay()&&index===0)aims.add(source)
  zooming=aims.size>0
 }
 function press(down,source='canvas'){
  if(!down){
   if(!triggers.delete(source)||triggers.size)return
   if(index===2&&held)releasing=true
   held=false
   if(index===4){tap=false;fx?.stop()}
   return
  }
  if(!inPlay()||releasing)return
  if(held){triggers.add(source);return}
  const s=get(index)
  if(s.refill||s.over||s.blocked||s.cool>.001&&index!==1&&index!==3)return
  triggers.add(source);tap=held=true
 }
 function key(e){
  if(ui.key(e))return true
  if(c.paused||c.photo||c.screening||!ordinary())return false
  const k=e.code
  if(k==='KeyI'){if(!e.repeat)open();return true}
  if(/^Digit[1-5]$/.test(k)){if(!e.repeat)take(+k[5]-1);return true}
  if(target<0)return false
  if(k==='Digit0'){if(!e.repeat)put();return true}
  if(k==='KeyZ'){if(!e.repeat)zoom(true,'key');return true}
  if(k==='KeyR'){if(!e.repeat)fill();return true}
  if(k==='KeyX'){if(!e.repeat)press(true,'key');return true}
  return false
 }
 function cool(s,i,dt){
  const def=catalogue[i],working=i===index&&(held||tap||s.charge>0)
  s.time=clock;s.cool=max(0,s.cool-dt);s.stepBack=max(0,s.stepBack-dt)
  s.kick=motion(s.kick,0,[7.34,14.4,8.7,12,15][i],dt)
  s.flow=motion(s.flow,working?1:0,working?15:6.5,dt)
  s.heat=max(0,s.heat-dt*(s.over?.417:working?.048:.208))
  if(s.refill>0){
   s.refill=max(0,s.refill-dt)
   s.filling=sin(PI*s.refill/1.18)
   if(!s.refill){s.energy=1;s.heat=0;s.over=false;explore.sound('ice',c.player,.69)}
  }else if(!working&&s.cool<.035)s.energy=min(1,s.energy+dt*def.recover)
  if(s.over&&s.heat<.28&&s.energy>.23)s.over=false
  s.phase=(s.phase+dt*(working?4.74:.381))%1
  s.spin=(s.spin+dt*(.735+7.4*s.flow+5.6*s.filling))%(100*PI)
 }
 function aimZoom(s,dt){
  if(index!==0||target!==0){clearZoom();return}
  const v=motion(focus,zooming&&!s.blocked?1:0,13.72,dt)
  if(!focus&&v<.001)return
  focus=v<.001?0:v;s.zoom=focus
  camera.fov=fov-(fov-29)*focus;camera.updateProjectionMatrix()
  if(focus>.002&&!c.third&&frame&&!frame.blocked){
   const aim=model.nodes.Sight.position.clone().add(new Vector3(0,.009,.254))
   aim.applyQuaternion(frame.q).add(frame.p)
   if(!ctx.world.cast(camera.position,aim,.052,'camera'))camera.position.lerp(aim,focus)
  }
 }
 function operate(s,dt){
  if(!inPlay()||s.over||s.refill||s.blocked){
   if(held||tap||releasing||s.charge||fx.lighting){
    triggers.clear();held=tap=releasing=false;s.charge=0;fx.stop(true)
   }
   return
  }
  const def=model.def
  if(index===2&&held)s.charge=min(1,s.charge+dt*1.29)
  if(index===4){
   if(held&&fx.illuminate(frame,dt)){
    s.heat=min(1,s.heat+dt*def.heat)
    s.energy=max(0,s.energy-dt*def.cost)
   }
  }else if(s.cool<=0){
   const trigger=index===2?releasing:index===0?tap:tap||held
   if(trigger&&s.energy>=def.cost&&fx.launch(frame,s.charge)){
    s.cool=def.rate;s.energy=max(0,s.energy-def.cost);s.heat=min(1,s.heat+def.heat)
    s.kick=1;s.count++;s.flow=1
   }
   if(index===2&&releasing){releasing=false;s.charge=0}
  }
  tap=false
  if(s.heat>=1||s.energy<max(.013,def.cost*(index===4?.08:1))){
   s.over=true;clearInput()
  }
 }
 function bind(low,dt){
  if(index!==target&&index>=0){
   const s=get(index)
   s.weight=max(0,s.weight-dt*5.56)
   if(!s.weight)release()
  }
  if(next&&next.index===target&&(index<0||index===target)){
   model?.dispose();model=next;index=model.index;next=null
   scene.add(model.group)
  }
  if(target>=0&&(!model||index!==target||model.low!==low)&&!next)load(target,low)
  if(index>=0&&index===target)get(index).weight=min(1,get(index).weight+dt*4.8)
 }
 function update(dt,manual){
  if(manual||c.paused){ui.hud();return}
  if((index>=0||target>=0)&&(!allowed()||!ctx.prefs.snow))stow()
  const first=!c.avatar.root.visible
  const row=first&&explore.state==='boating'
  const pages=first&&!c.third&&explore.rest.pages
  if(!fx&&!row&&!pages){if(sleeves.visible)sleeves.hide();return}
  clock+=dt
  if(fx){
   for(let i=0;i<slots.length;i++)cool(get(i),i,dt)
   bind(!first,dt)
  }
  if(model){
   const begin=performance.now(),s=get(index)
   frame=pose.draw(model,s,dt)
   if(frame){
    s.blocked=frame.blocked||frame.clips
    aimZoom(s,dt);operate(s,dt)
    if(frame.tooNear!==undefined)s.stepBack=frame.tooNear?1:0
    model.motion(s)
   }else stow()
   const elapsed=performance.now()-begin
   updates++;ms+=elapsed;maximum=max(maximum,elapsed)
  }
  if(first&&frame&&!frame.clips||row||pages){
   camera.near=.028;camera.updateProjectionMatrix()
   sleeves.show(c.avatar,camera,pages||(row?null:model.group),!!pages)
  }else if(sleeves.visible)sleeves.hide()
  fx?.update(dt)
  ui.hud()
 }
 function reset(){
  clearInput();obsolete();fx?.reset();release();target=-1
  for(const s of slots)Object.assign(s,fresh())
  ui.close(false);ui.hud()
 }
 const stats=()=>({active:index>=0||target>=0,current:target,name:index>=0?catalogue[index].id:null,
  low:model?.low??null,loading:!!request,pending:next?.index??null,visible:!!model?.group.visible,sleeves:sleeves.visible,
  input:held,focus,revision,loads,stale,updates,ms,maximum,grip:pose.grip,
  muzzle:frame?.muzzle.toArray(),cameraGap:frame?.cameraGap,inventory:index>=0?{...get(index)}:null,
  effect:fx?.data,studio:ui.data})
 return {open,take,put,press,key,keyUp(code){if(code==='KeyX')press(false,'key');if(code==='KeyZ')zoom(false,'key')},
  stow,reset,clearInput,update,pause(){clearInput();fx?.cancel();ui.hud()},
  preview:ui.preview,get active(){return index>=0||target>=0},get current(){return target},
  get stats(){return stats()},get flight(){return fx?.flight||[]},get history(){return fx?.history||[]}}
}
