// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | ef91535bb275055a
// Single owner of the active movement mode. Input, camera, time and save
// authority remain in the original controls / main loop.
import {indoorView} from './insideView.js'
import {createInside} from './inside.js'
import {createPhysics} from './campusPhysics.js'
import {createDamage} from './campusDamage.js'
import {createAircraft} from './aircraft.js'
import {createSnow} from './frost.js'
import {createDock,sessionGate,preferences} from './campusDock.js'
import {aircraftPassage} from './playerBoard.js'
import {playerBike} from './campusBike.js'
import {createEquipment} from './equipment.js'
import {createSleeves} from './interactionSleeves.js'
import {createExploration} from './interaction.js'
import {parkedPanels} from './destructionFixtures.js'
export function createUpgrade(ctx){
 const {controls:c,kit,camera,renderer,players,env,redraw,quality,shadows,privateCast}=ctx
 const {p,save}=preferences(),gate=sessionGate(),unlocked=gate.active,notify=c.toast
 const world=createPhysics(ctx)
 const inside=createInside({...ctx,world})
 inside.setVisual(indoorView(ctx,inside))
 world.inside=world.base.inside=inside
 const panels=world.parkedPanels=parkedPanels(world,.096)
 world.ground=world.base.ground=(x,z,y)=>panels.level(x,z,inside.ground(x,z,y))
 const aircraft=createAircraft({...ctx,world,unlocked,notify})
 const bike=playerBike({...ctx,world,notify})
 const passage=aircraftPassage({...ctx,world,aircraft})
 let crowd=null,lastTime=0,explore=null
 const damage=createDamage({...ctx,world,unlocked,notify,onChange(cut){
  explore?.changed(cut);crowd?.invalidate?.();redraw()
 }})
 let inHand=false,equipment=null
 const onFoot=()=>inHand&&unlocked()&&p.snow&&!aircraft.active&&!c.photo&&!c.screening&&!c.flying&&!bike.active
 const snow=createSnow({...ctx,world,aircraft,damage,unlocked,onFoot})
 const body={get height(){return Math.min(1.95,Math.max(1.6,players?.height||1.75))},
  get radius(){return Math.min(.345,Math.max(.27,(players?.radius||.3)+.033))},
  get x(){return c.player.x},get y(){return c.player.y},get z(){return c.player.z}}
 world.pedestrian=body
 const ui=document.getElementById('sx-controls')
 ui.insertAdjacentHTML('beforeend','<button id="ex-ride" hidden></button><button id="ex-action" hidden>F　进入云雀驾驶舱</button><div id="ex-flight-pad" hidden></div>')
 ui.insertAdjacentHTML('beforeend','<div id="ex-reticle" hidden></div><button id="ex-hand" hidden>霜星　<span class="ow-keys">左键 / X 发射　·　J 收起</span><span class="ow-touch">点按发射</span></button><button id="ex-see" hidden></button><div id="ex-here" hidden></div>')
 const get=k=>document.getElementById('ex-'+k)
 const hand=get('hand'),sight=get('reticle'),look=get('see'),here=get('here')
 const rideText=document.getElementById('ex-ride'),prompt=document.getElementById('ex-action'),pad=document.getElementById('ex-flight-pad')
 const input={keys:new Set(),dx:0,dy:0,hud:true,snow:{enabled:false,remaining:0}}
 let pending=null,home=null,airStart=null,updateText=0,oldThird=false
 const mode=()=>aircraft.active?'air':bike.active?'bike':c.flying?'free':'walk'
 explore=createExploration({...ctx,world,inside,body,notify,damage,snow,
  onFootMode:()=>!!players&&mode()==='walk'&&!pending&&!passage.active,
  stow(){inHand=false;equipment?.stow();resetInput();updateHUD()}
 })
 function tune(){
  crowd?.setDensity(p.density);crowd?.setDistance(p.range);crowd?.setQualityBias(p.cast)
  aircraft.setVolume(p.sound/100)
  if(unlocked()&&aircraft.assist!==p.assist)aircraft.setAssist(p.assist)
  if(!p.snow){inHand=false;clearFire();equipment?.stow()}
  snow.enabled=p.snow;snow.setFX(p.fx);snow.setDebris(p.debris);damage.enabled=p.damage
  shadows(p.shadow);redraw()
 }
 // An action may be held by both a physical key and touch controls.
 // Store each source until that key or pointer is released. A second
 // touch ending on the joystick must not release the trigger.
 const actionsDown=new Map(),triggers=new Set()
 function clearFire(){triggers.clear();snow.press(false)}
 function shoot(source,down){
  if(!down){
   if(triggers.delete(source)&&!triggers.size)snow.press(false)
   return
  }
  if(c.paused||!snow.enabled||!(onFoot()||aircraft.active&&unlocked()&&!aircraft.stats.hit))return
  passage.cancel()
  if(triggers.has(source))return
  triggers.add(source)
  if(triggers.size===1)snow.press(true)
 }
 function hold(source,action){
  actionsDown.set(source,action);input.keys.add(action)
 }
 function release(source){
  shoot(source,false)
  const action=actionsDown.get(source)
  if(!action)return
  actionsDown.delete(source)
  for(const other of actionsDown.values())if(other===action)return
  input.keys.delete(action)
 }
 function resetInput(){actionsDown.clear();input.keys.clear();input.dx=input.dy=0;clearFire();equipment?.pause();explore?.resetInput()}
 function updateHUD(){
  ui.classList.toggle('in-air',aircraft.active);ui.classList.toggle('on-bike',bike.active)
  const muted=c.paused||c.hidden||c.photo||c.screening
  pad.hidden=muted||!aircraft.active||!ui.classList.contains('coarse')
  rideText.hidden=muted||!bike.active
  prompt.hidden=muted||explore.active||bike.active||!aircraft.parked||c.flying||!aircraft.canEnter(c.player)
  if(!prompt.hidden){
   const label=dock.boardLabel+(aircraft.damaged?'　修复云雀':'　进入云雀驾驶舱')
   if(prompt.textContent!==label)prompt.textContent=label
  }
  hand.hidden=sight.hidden=muted||!onFoot()
  const level=!muted&&mode()==='walk'?inside.at(c.player.x,c.player.y+.38,c.player.z):null
  const action=level&&inside.action(c.player)
  look.hidden=!action||!prompt.hidden||explore.active||!!explore.target||c.canSit
  if(action)look.textContent='E　'+action.title
  here.hidden=!level||!prompt.hidden
  if(level){
   const info=inside.describe(level,c.player)
   if(here.textContent!==info)here.textContent=info
  }
  if(!rideText.hidden)rideText.textContent='单车　'+Math.round(bike.speed*3.6)+' km/h　 ·　 B 下车'
 }
 // The local model may still be loading when a player changes mode or
 // visits a map destination. The previous request must never claim the
 // camera, overwrite the new save point, or finish a subsequent request.
 function cancelBoarding(){
  if(!pending||aircraft.active)return
  pending=null;home=null
  aircraft.cancelSpawn()
 }
 function pause(b){
  cancelBoarding()
  resetInput();aircraft.setPaused(b);updateHUD();redraw()
 }
 function choose(){
  cancelBoarding();passage.cancel();explore.cancel();equipment?.stow();c.clearFooting()
  if(!players){notify('未能加载本地居民资源，请重新打开游戏后再试。',4.6);return}
  if(players.isOpen)return
  if(!c.paused)c.openMenu('pause')
  players.open(()=>{c.resume(false);redraw()})
 }
 function beforeTeleport(){
  cancelBoarding();explore.cancel();passage.cancel()
  inHand=false;equipment?.stow()
  if(bike.active)bike.dismount(true)
  if(aircraft.active){
   aircraft.forceExit();players?.unseat();c.setThird(oldThird)
  }
  resetInput();home=null;updateHUD()
 }
 function prepare(){
  explore.cancel();inHand=false;equipment?.stow()
  if(c.screening)c.stand()
  if(c.photo)c.leavePhoto()
  if(c.flying)c.toggleFly()
  c.stopRoute();resetInput();c.resetMotion()
 }
 function returnGround(point){
  players?.unseat();resetInput();c.setThird(oldThird)
  if(point)c.teleport(point.x,point.z,{y:point.y,yaw:home?.yaw??c.yaw,pitch:-.04})
  home=null;updateHUD();redraw()
 }
 function exit(){
  if(!aircraft.active)return false
  const returning=passage.cancel()
  const from=passage.capture()
  const at=aircraft.exit(returning?.spot)
  if(!at){notify('请先降落并停稳，或按 '+dock.label('KeyL')+' 自动返场');return false}
  returnGround(at);passage.start(false,c.player,from,returning);return true
 }
 async function change(k){
  if(pending){
   if(k==='air'||k==='airborne')return null
   cancelBoarding()
  }
  if((k==='air'||k==='airborne'||k==='ice')&&!unlocked()){
   dock.requireAccess(()=>change(k));return false
  }
  if(k==='exit'||k==='walk'&&aircraft.active)return exit()
  if(explore.active)explore.cancel()
  const returning=passage.cancel()
  if(k==='ice'){
   if(mode()!=='walk'||c.photo||c.screening){notify('请先切回步行模式');return false}
   equipment?.stow();inHand=!inHand
   if(inHand&&!p.snow){p.snow=true;tune()}
   resetInput();updateHUD();redraw();return true
  }
  if(k==='air'||k==='airborne'){
   if(aircraft.damaged){notify('请在「交通工具」修复云雀后再驾驶');return false}
   if(aircraft.active&&k==='air')return true
   prepare()
   if(bike.active&&!bike.dismount())return false
   if(!aircraft.active){
    home={x:c.player.x,y:c.player.y,z:c.player.z,yaw:c.yaw};oldThird=c.third
   }
   const request=pending={}
   try{
    tune()
    const walkUp=k==='air'&&aircraft.canEnter(c.player)
    const from=walkUp?passage.capture():null
    const current=()=>pending===request&&!c.flying&&!c.photo&&!c.screening&&!players?.isOpen
    const ok=walkUp?aircraft.enter(c.player):await aircraft.spawn(k==='airborne',c.player,current)
    if(pending!==request)return null
    if(!ok){if(!aircraft.active)home=null;return false}
    c.avatar.root.visible=false
    if(k==='air')passage.start(true,walkUp?c.player:null,from,walkUp?returning:null)
    updateHUD();redraw()
    return true
   }finally{if(pending===request)pending=null}
  }
  if(aircraft.active){
   if(k==='free'){
    const pos=aircraft.position.clone(),yaw=aircraft.stats.yaw
    aircraft.forceExit();returnGround(home)
    if(!c.flying)c.toggleFly()
    c.player.copy(pos);c.player.y=Math.max(2,c.player.y)
    c.setView(yaw,-.19);updateHUD();return true
   }
   if(!exit())return false
   passage.cancel()
  }
  if(k==='free'&&c.flying&&!c.photo)return true
  prepare()
  if(k==='bike'){
   const ok=bike.active||bike.mount()
   updateHUD();return ok
  }
  if(bike.active&&!bike.dismount())return false
  if(k==='free')c.toggleFly()
  updateHUD();return true
 }
 // If someone stood in a former gap, move them to the nearest free
 // point along the ground before restoring control. Do not touch saves.
 function clearPlane(){
  if(!aircraft.parked||c.flying)return
  const {x,y,z}=c.player
  if(!aircraft.blocks(x,y,z,.35,body.height)&&!(bike.active&&bike.probes.some(q=>aircraft.blocks(q.x,q.y,q.z,q.r,q.h))))return
  for(let r=.4;r<13;r+=.4)for(let j=0;j<24;j++){
   const t=j*Math.PI/12,u=x+r*Math.cos(t),v=z+r*Math.sin(t),h=world.ground(u,v,y)
   if(Math.abs(h-y)>.38||!world.clear(u,h,v,.36,body.height)||world.dynamic(u,h,v,.36,body.height,c.player))continue
   c.teleport(u,v,{y:h,yaw:c.yaw,pitch:-.04});return
  }
 }
 function repair(){
  if(!unlocked()||!aircraft.damaged||!damage.repairPlane())return false
  clearPlane();notify('云雀已修复，校园其他部分保持原样')
  updateHUD();redraw();return true
 }
 function board(){return aircraft.damaged?repair():change('air')}
 function restore(){
  cancelBoarding();passage.cancel();resetInput()
  equipment?.reset();explore.reset();snow.reset()
  damage.restore();clearPlane()
  if(aircraft.active){
   const a=aircraft.position
   if(!world.clear(a.x,a.y,a.z,.5,.96))aircraft.reset()
  }else checkStandingRoom()
  redraw()
 }
 function checkStandingRoom(){
  c.clearFooting()
  if(c.flying)return
  const {x,y,z}=c.player
  const floor=c.roofWalk?world.floor(x,z,y):world.ground(x,z,y)
  const trapped=!world.clear(x,y,z,.347,body.height)||!Number.isFinite(floor)||floor>y+.44
  const wheelGap=bike.active&&bike.probes.some(q=>Math.abs(q.y-y)>.34||!world.clear(q.x,q.y,q.z,q.r,q.h))
  if(trapped||wheelGap){
   const target=world.base.safe(x,z,y,body.height)
   if(target)c.teleport(target.x,target.z,{y:target.y,yaw:c.yaw})
   else{const a=c.places[0];c.teleport(a.x,a.z,a)}
  }
 }
 const dock=createDock({controls:c,players,aircraft,world,gate,p,save,change,cancelBoarding,choose,restore,repair,tune,mode,privateCast,onFoot,busy:()=>!players||explore.active||passage.active||!!pending,openEquipment:()=>equipment?.open()})
 equipment=createEquipment({...ctx,world,explore,damage,snow,unlocked,notify,prefs:p,sleeves:createSleeves(ctx.scene),
  ordinary:()=>!!players&&mode()==='walk'&&!explore.active&&!passage.active&&!pending&&!players?.isOpen,
  requireAccess:fn=>dock.requireAccess(fn),
  prepareHand(){
   inHand=false;clearFire()
   if(!p.snow){p.snow=true;tune()}
   updateHUD()
  }
 })
 function inspect(){
  if(mode()!=='walk'||c.photo||c.screening||c.paused||c.canSit||explore.active||explore.target)return false
  const a=inside.action(c.player)
  if(!a)return false
  notify(a.description,4.6);return true
 }
 look.onclick=inspect
 hand.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();hand.setPointerCapture(e.pointerId);shoot('hand:'+e.pointerId,true)
 }
 hand.onlostpointercapture=hand.onpointercancel=hand.onpointerup=e=>release('hand:'+e.pointerId)
 rideText.onclick=()=>change('walk')
 prompt.onclick=board
 function command(code,source){
  if(!unlocked()||!aircraft.active||c.paused)return
  if(code==='KeyF'){exit();return}
  passage.cancel()
  if(code==='Space'){shoot(source,true);return}
  aircraft.command(code)
  if(code==='KeyV'){p.assist=aircraft.assist;save()}
 }
 for(const group of [[['W','加'],['S','减'],['A','左滚'],['D','右滚'],['Q','左转'],['E','右转'],['ArrowUp','抬头'],['ArrowDown','低头']],
  [['C','视角'],['G','轮架'],['L','返场'],['ControlLeft','刹车'],['Space','霜星'],['F','离机'],['R','复位'],['Esc','设置']]]){
  const wrap=document.createElement('div')
  for(let [code,label] of group){
   if(code.length===1)code='Key'+code
   const b=document.createElement('button')
   b.textContent=label
   b.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault();b.setPointerCapture(e.pointerId)
    if(code==='Esc'){c.openMenu('pause');return}
    const source='pad:'+e.pointerId
    hold(source,code);command(code,source)
   }
   b.onpointerup=b.onlostpointercapture=b.onpointercancel=e=>release('pad:'+e.pointerId)
   wrap.append(b)
  }
  pad.append(wrap)
 }
 function key(e,menu){
  const code=e.code
  if(players?.isOpen){
   if(code==='Escape'&&!e.repeat)players.close()
   return true
  }
  if(dock.key(e))return true
  if(menu)return equipment.key(e)
  if(code==='Escape')return false
  if(!e.repeat&&code==='KeyU'){dock.open();return true}
  if(!e.repeat&&code==='KeyK'&&!c.screening&&!c.photo){choose();return true}
  if(c.photo||c.screening)return false
  if(aircraft.active){
   if(['KeyH','KeyT','KeyN'].includes(code))return false
   const action=dock.map(code)
   if(action&&!e.repeat){hold(code,action);command(action,code)}
   return true
  }
  if(explore.key(e))return true
  if(explore.active)return false
  // A boarding binding from a previous save may overlap I, R, Z or
  // a digit. It takes precedence only within reach of a parked plane.
  if(mode()==='walk'&&code===dock.boardKey()&&aircraft.canEnter(c.player)){
   if(!e.repeat)board()
   return true
  }
  if(equipment.key(e))return true
  if(!e.repeat&&code==='KeyY'){dock.travel('air');return true}
  if(!bike.active&&!c.flying){
   if(code==='KeyJ'){if(!e.repeat)dock.travel('ice');return true}
   if(code==='KeyX'&&onFoot()){if(!e.repeat)shoot(code,true);return true}
   if(code==='KeyE'&&!e.repeat&&inspect())return true
   if(code==='KeyO'&&!e.repeat){dock.open('rooms');return true}
  }
  if(code==='KeyG'||code==='KeyP'){cancelBoarding();passage.cancel();inHand=false;equipment.stow();resetInput()}
  if(!e.repeat&&code==='KeyB'){change(bike.active?'walk':'bike');return true}
  if(bike.active&&['KeyG','KeyE','KeyP','Space'].includes(code)){
   if(e.repeat)return true
   if(code==='Space')hold(code,'Space')
   else if(code==='KeyG')change('free')
   else if(code==='KeyP'&&bike.dismount())return false
   return true
  }
  return false
 }
 // The mode or binding may have changed while this key was down.
 function keyUp(code){release(code);equipment.keyUp(code)}
 function mouse(dx,dy){
  if(dx||dy)passage.cancel()
  if(aircraft.active){input.dx+=dx;input.dy+=dy;return true}
  if(bike.active){bike.look(dx,dy);return true}
  return false
 }
 function press(down,e){
  if(e?.pointerType==='touch')return
  if(e&&e.button!==0&&(down||e.type!=='pointercancel'&&(e.buttons&1)))return
  if(down)passage.cancel()
  const source=e?'canvas:'+e.pointerId:'canvas'
  if(equipment.active){
   if(e?.type==='pointercancel')equipment.clearInput()
   else equipment.press(down,source)
   if(down)return
  }
  shoot(source,down)
 }
 function walkFrame(dt){
  if(passage.active)passage.tick(dt)
 }
 function drive(dt,context){
  // Touch flight, photo mode and cinema actions can start without a key.
  if(c.flying||c.photo||c.screening){
   inHand=false
   if(pending)cancelBoarding()
   if(triggers.size)clearFire()
  }
  if(passage.active){
   passage.uncover()
   if(input.keys.size||context.keys.size||context.pad.x||context.pad.z)passage.cancel()
  }
  if(!aircraft.active){
   inside.stepDoors(dt,c.player)
   kit.updateDoors?.(c.player,dt)
   if(kit.updateLanes?.(c.player,dt))renderer.shadowMap.needsUpdate=true
  }
  if(aircraft.active){
   input.hud=!context.hidden&&!passage.active;input.snow.enabled=snow.enabled;input.snow.remaining=snow.remaining
   aircraft.update(dt,input);input.dx=input.dy=0
   if(aircraft.stats.hit)clearFire()
   c.player.copy(aircraft.position)
   players?.pilot(aircraft.seat,aircraft.pilotView??aircraft.view,dt)
   if(passage.active)passage.tick(dt)
   updateHUD();return true
  }
  if(aircraft.parked)aircraft.update(dt,{})
  if(bike.active){
   if(input.keys.has('Space'))context.keys.add('Space')
   else context.keys.delete('Space')
   bike.update(dt,context);updateHUD();return true
  }
  if((updateText-=dt)<=0){updateText=.15;updateHUD()}
  if(explore.drive(dt,context))return true
  return false
 }
 function dynamic(x,y,z,r,h,from){
  if(world.mechanical(x,y,z,r,h))return true
  if(aircraft.parked&&aircraft.blocks(x,y,z,r,h))return true
  if(snow.chunks.blocks(x,y,z,r,h))return true
  if(crowd?.clearOf&&!crowd.clearOf(x,y,z,r))return true
  for(const actor of kit.walkers?.pool||[]){
   const q=actor.root.position
   if(actor.root.visible&&y<q.y+1.72&&q.y<y+h&&(q.x-x)**2+(q.z-z)**2<(r+.235)**2&&(!from||q.distanceToSquared(from)>(q.x-x)**2+(q.z-z)**2))return true
  }
  if(!from){
   for(const car of env.motors?.all||[]){
    // Use the same axes and widths as traffic.blocksStep. A radius based
    // on the coach length would cover the entire passenger shelter.
    const dx=x-car.x,dz=z-car.z
    if(y>car.y+(car.bus?3.32:1.61)||y+h<car.y||Math.abs(dx)>car.front+r+1.4||Math.abs(dz)>car.front+r+1.4)continue
    const a=Math.cos(car.a),b=Math.sin(car.a)
    if(Math.abs(dx*a-dz*b)>car.front+r+.043||Math.abs(dx*b+dz*a)>(car.bus?1.24:.942)+r+.043)continue
    if(!car.cutContact||car.cutContact(x,y,z,r,h))return true
   }
   for(const b of kit.rides?.riders||[]){
    if(!b.at||!b.person.root.visible||Math.abs(y-b.person.root.position.y)>=2)continue
    if(!b.stop){if((x-b.at.x)**2+(z-b.at.z)**2<(r+1.1)**2)return true;continue}
    const p=b.person.root.position
    if((x-p.x)**2+(z-p.z)**2<(r+.25)**2||b.vehicle.contact(x,y,z,r,h))return true
   }
  }
  return !!from&&(env.motors?.blocksStep(x,z,y,from)||kit.rides?.blocksStep(x,z,y,from))
 }
 world.setDynamic(dynamic)
 // Students follow the path grid rather than climbing on a wreck.
 // Reject a lower standing or walking position inside a surviving plate.
 // An open section of the same car is still usable at road level.
 world.obstructsNPC=(x,y,z,r,h)=>!!(panels.level(x,z,y)>y+.015||
  aircraft.parked&&aircraft.blocks(x,y,z,r,h)||snow.chunks.blocks(x,y,z,r,h)||
  kit.rides?.riders.some(b=>b.stop&&b.vehicle.contact(x,y,z,r,h)))
 function blocksWalk(x,y,z,from,crouch){
  if(world.mechanical(x,y,z,body.radius,crouch?1.24:body.height))return true
  if(aircraft.parked&&aircraft.blocks(x,y,z,body.radius,body.height))return true
  if(snow.chunks.blocks(x,y,z,body.radius,crouch?1.24:body.height,from))return true
  if(crowd?.clearOf&&!crowd.clearOf(x,y,z,body.radius*.88)&&crowd.clearOf(from.x,from.y,from.z,body.radius*.88))return true
  return false
 }
 function update(dt,clock,weather,manual){
  equipment.update(dt,manual)
  if(!manual&&!c.paused)snow.update(dt)
  inside.update(dt,manual)
  explore.update(dt,clock,weather,manual)
  crowd?.update(dt,camera,quality(),clock,weather,manual||c.flying||aircraft.active?null:c.player,manual)
  lastTime+=dt
  world.drawDebug(camera.position,lastTime,body,crowd,bike.probes)
 }
 const api={world,inside,body,explore,equipment,aircraft,snow,damage,players,bike,mode,restore,dock,change,choose,pause,key,keyUp,mouse,press,drive,update,
  clearInput(){cancelBoarding();resetInput()},beforeTeleport,blocksWalk,walkFrame,get passage(){return passage.status},savePosition:()=>aircraft.active?home:explore.anchor,
  get preparingPlane(){return !!pending},get inHand(){return onFoot()},get unlocked(){return unlocked()},get crowd(){return crowd},get settings(){return {...p,bindings:{...p.bindings}}},
  installCrowd(value){crowd=value;tune()},
  get stats(){return {mode:mode(),unlocked:unlocked(),inside:inside.stats,crowd:crowd?.stats,bike:bike.stats,plane:aircraft.stats,snow:snow.stats,damage:damage.stats,casts:world.casts}}
 }
 c.install(api);tune();updateHUD()
 addEventListener('pagehide',()=>{
  cancelBoarding();passage.cancel();inHand=false;gate.forget();resetInput()
  equipment.reset();explore.reset();aircraft.forceExit();snow.reset()
  // A page restored from history can be painted before a movement tick.
  if(damage.stats.openings||world.edits.size)damage.restore()
  if(home)returnGround(home)
  clearPlane();checkStandingRoom()
  if(dock.asking)dock.cancel()
  updateHUD()
  if(dock.shown)dock.redraw()
 })
 // Browsers may restore form state during a history traversal.
 addEventListener('pageshow',e=>{
  if(e.persisted&&dock.shown)requestAnimationFrame(()=>{if(dock.shown)dock.redraw()})
 })
 return api
}

