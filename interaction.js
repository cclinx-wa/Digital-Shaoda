// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | ac5b0b0e591d0e09
// A single owner of movement, pose, camera and interaction prompts.
// Scan spatial candidates at 10 Hz. Recheck availability on the input edge.
import {Vector3} from './three.module.js'
import {createWatercraft} from './watercraft.js'
import {createSwimming} from './swimming.js'
import {createDampness} from './waterClothes.js'
import {createWaterMotion} from './waterMotion.js'
import {createRest} from './seatInteraction.js'
import {createClimbing} from './climbing.js'
import {createWaterVolume} from './waterVolume.js'
import {createWaterEnvironment} from './waterEnvironment.js'
import {interactionAudio} from './interactionAudio.js'
const {hypot,max,min}=Math
const title={approach:'走向座位',sit:'落座',rest:'休息',rise:'起身',climbing:'攀树',branchResting:'枝头',boarding:'登船',boating:'划船',wading:'涉水',swimming:'游泳',diving:'下潜',underwater:'潜游',surfacing:'上浮',landing:'着地'}
function promptView(ctx,act,extra,rest,climbing){
 const c=ctx.controls,ui=document.getElementById('sx-controls')
 const bar=document.createElement('div');bar.id='ow-bar';bar.hidden=true
 bar.innerHTML='<div id="ow-buttons"><button id="ow-act"><kbd>E</kbd><span></span></button><button id="ow-extra"><kbd>R</kbd><span></span></button></div><div id="ow-caption"></div>'
 ui.append(bar)
 const btn=bar.querySelector('#ow-act'),more=bar.querySelector('#ow-extra'),hint=bar.querySelector('#ow-caption')
 const text=btn.querySelector('span'),other=more.querySelector('span')
 // A stop prompt can become a disembark prompt while a finger is down.
 // A click must never accept an action different from the one pressed.
 function bind(button,run){
  let start=null
  button.onpointerdown=()=>{start=button.textContent}
  button.onpointercancel=()=>{start=null}
  button.onclick=event=>{
   const same=start===null||start===button.textContent
   start=null
   if(same||event.detail===0)run()
  }
 }
 bind(btn,act);bind(more,extra)
 let signature=''
 function show(target,owner){
  const mute=c.paused||c.hidden||c.photo||c.screening
  const primary=owner?owner.hint:target?.label
  const secondary=owner?.extraHint
  const mobile=owner&&ui.classList.contains('coarse')
  const caption=(owner?mobile&&owner.touchHelp||owner.help||title[owner.state]:target?.detail)||''
  const pages=owner===rest&&rest.reading&&!c.third
  const key=[mute,owner?.state,primary,secondary,caption,pages].join('|')
  if(key===signature)return
  signature=key
  bar.hidden=mute||!primary&&!secondary&&!caption
  ui.classList.toggle('ow-busy',!!owner)
  ui.classList.toggle('ow-focus',!bar.hidden)
  ui.classList.toggle('ow-seated',owner===rest&&!rest.tier)
  ui.classList.toggle('ow-tree',owner===climbing)
  ui.classList.toggle('ow-pages',pages)
  btn.hidden=!primary;more.hidden=!secondary
  text.textContent=primary||'';other.textContent=secondary||''
  hint.textContent=caption;hint.hidden=!caption
 }
 return {show}
}
export function createExploration(ctx){
 const {controls:c,camera,world,players,notify}=ctx
 const delta=new Vector3(),goal=new Vector3()
 let arm=1,active=null,near=null,until=0,rev=-1,lastGround=null
 let jump=false,wasLift=false,queryCount=0,queryMs=0,solveMs=0,steps=0
 function follow(eye,dt,{distance=3.05,offset=.329,height=.241,clip=null}={}){
  camera.position.copy(eye)
  if(!c.third){arm=.0;return false}
  delta.set(offset,height,distance).applyQuaternion(camera.quaternion)
  goal.copy(eye).add(delta)
  const len=delta.length()
  const end=clip?clip(eye,goal,len):world.cameraEnd(eye,goal,.118)
  const limit=max(0,min(1,(end-.024)/len))
  arm=dt?min(limit,arm+(limit-arm)*(1-Math.exp(-10*dt))):limit
  if(arm*len<.68)return false
  camera.position.addScaledVector(delta,arm)
  return true
 }
 const sound=interactionAudio(ctx)
 const water=createWaterVolume(ctx)
 const shared={...ctx,follow,sound,water}
 const wet=createWaterEnvironment(shared)
 const motion=shared.motion=createWaterMotion(shared)
 const swimming=createSwimming(shared)
 const clothing=createDampness(shared,swimming)
 const boat=createWatercraft(shared,swimming)
 shared.enterWater=q=>request(swimming,q)
 shared.boatSeat=boat.boatSeat
 function transfer(previous,next,start){
  if(active!==previous||!start())return false
  active=next;near=null;until=0;wasLift=jump=false
  c.resetMotion();ctx.redraw()
  return true
 }
 shared.board=(item,pilot)=>transfer(swimming,boat,()=>boat.enter(item,pilot))
 shared.intoWater=data=>transfer(boat,swimming,()=>swimming.fromBoat(data))
 const climbing=createClimbing(shared)
 const rest=createRest(shared)
 const activities=[rest,climbing,swimming,boat]
 const ui=promptView(ctx,interact,extra,rest,climbing)
 const ordinary=()=>ctx.onFootMode()&&!c.paused&&!c.photo&&!c.screening&&!players?.isOpen
 function scan(force=false){
  if(active||!ordinary()||c.canSit){near=null;return null}
  if(!force&&until>0&&rev===world.revision)return near
  rev=world.revision;until=.099
  const start=performance.now()
  let best=null
  for(const owner of activities){
   const item=owner.candidate(near?.id)
   if(!item)continue
   const score=item.score-(near?.id===item.id ? .115 : 0)
   if(!best||score<best.score)best={...item,score,owner}
  }
  queryMs+=performance.now()-start;queryCount++
  near=best;return best
 }
 function finish(){
  if(!active)return
  active=null;until=0;near=null;jump=wasLift=false
  c.resetMotion();players?.unseat()
  ctx.redraw();ui.show(null,null)
 }
 function cancel(){
  active?.cancel()
  finish();near=null;until=0;ui.show(null,null)
 }
 function request(owner,item){
  if(active||!ordinary())return false
  const start=c.player.clone()
  if(!owner.enter(item))return false
  lastGround=start
  ctx.stow?.();c.stopRoute();c.resetMotion()
  arm=1;active=owner;near=null
  ui.show(null,active);ctx.redraw()
  return true
 }
 function interact(){
  if(!ordinary())return false
  if(active){
   active.action()
   if(!active.active)finish()
   ui.show(null,active);return true
  }
  const prev=near,target=scan(true)
  if(!target){ui.show(null,null);return !!prev}
  if(prev&&prev.id!==target.id&&prev.owner!==target.owner){ui.show(target,null);return true}
  if(!request(target.owner,target))notify('这里暂时无法使用')
  return true
 }
 function extra(){if(ordinary()&&active){active.extra?.();ui.show(null,active)}}
 function key(e){
  if(!ordinary())return false
  const k=e.code
  if(k==='KeyE'&&(!c.canSit||active))return e.repeat?!!(near||active):interact()
  if(!active){
   if(k==='Space'&&!e.repeat&&swimming.jump())return true
   return false
  }
  if(k==='KeyR'){if(!e.repeat)extra();return true}
  if(k==='Space'&&!e.repeat)jump=true
  if(['KeyG','KeyP','KeyB','KeyY','KeyJ','KeyK','KeyO'].includes(k)){
   if(!e.repeat)cancel()
   return !!e.repeat
  }
  if(['KeyF','KeyX'].includes(k))return true
  return false
 }
 function drive(dt,{keys,pad}){
  until-=dt
  if(!active){
   scan();ui.show(near,null)
   return false
  }
  if(!active.active||!ordinary()){cancel();return false}
  const t=performance.now(),has=key=>keys.has(key)
  const forward=pad.z+(+has('KeyW')-has('KeyS')),side=pad.x+(+has('KeyD')-has('KeyA'))
  const k=max(1,hypot(forward,side))
  const turn=+has('ArrowLeft')-has('ArrowRight'),tilt=+has('ArrowUp')-has('ArrowDown')
  c.setView(c.yaw+dt*turn*1.65,c.pitch+dt*tilt)
  const lift=pad.lift!=null||has('Space'),low=pad.low!=null||has('KeyC')||has('ControlLeft')||has('ControlRight')
  const fast=pad.fast||has('ShiftLeft')||has('ShiftRight')
  active.drive(min(.08,dt),{forward:forward/k,side:side/k,jump:jump||lift&&!wasLift,lift,low,fast,keys})
  wasLift=lift;jump=false
  if(!active?.active){finish();return false}
  ui.show(null,active)
  steps++;solveMs+=performance.now()-t
  return true
 }
 function resetInput(){jump=wasLift=false;active?.clearInput?.();sound.stop();ui.show(near,active)}
 function changed(cut){
  near=null;until=0
  for(const a of activities)a.changed?.(cut)
  if(active&&!active.active)finish()
  ui.show(null,active)
 }
 function reset(){cancel();motion.reset();wet.reset();clothing.reset();for(const a of activities)a.reset?.();resetInput()}
 function update(dt,clock,weather,manual){
  climbing.approachSight(dt,!active&&near?.owner===climbing&&c.third&&ordinary())
  boat.update(dt)
  if(!manual&&!c.paused)clothing.update(dt,!active)
  motion.update(dt)
  wet.update(dt,clock,weather,manual)
  if(!c.paused&&!manual)sound.water(wet.blend)
 }
 return {rest,climbing,water,boat,swimming,motion,wet,clothing,update,drive,
  jumpWater:()=>!active&&ordinary()&&swimming.jump(),interact,key,cancel,resetInput,changed,reset,sound,
  get active(){return !!active},get state(){return active?.state||'walk'},
  get target(){return near&&{id:near.id,label:near.label,detail:near.detail,x:near.x,y:near.y,z:near.z}},
  get anchor(){return active?(active.anchor||lastGround):null},
  get stats(){return {state:active?.state||'walk',target:near?.id,queryCount,queryMs,steps,solveMs,rest:rest.stats,swimming:swimming.stats,motion:motion.stats,boating:boat.state}}
 }
}
