// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c21b88cc8b639067
import {catalogue,rootPath} from './equipmentModels.js'
import {createStudio} from './equipmentStudio.js'
const digit=n=>'0'+(n+1)
const pct=x=>Math.max(0,Math.min(100,Math.round(x*100)))
const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const snow=icon('M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4M20 13l-4 1 1 4M4 13l4 1-1 4M20 11l-4-1 1-4')
const arrow=icon('M4 12h16m-7-7 7 7-7 7')
const reset=icon('M4 10a8.4 8.4 0 1 1 .35 5M4 4v6h6')
const rotate=icon('M9 7a10 4.5 0 1 0 6 0M9 4 12 7 9 10M12 13v6')
const state=(s,selected)=>!s?'待载入':s.error?'模型不可用':s.blocked&&selected?'空间不足':s.filling?'补能中':s.over?'散热中':s.cool>.01?'冷却 '+s.cool.toFixed(1)+' s':s.charge>.01?'凝聚 '+pct(s.charge)+'%':selected?'已装备':'就绪'
export function createEquipmentUI(ctx,api){
 const {controls:c,redraw}=ctx
 const ui=document.createElement('section')
 ui.id='eq-panel';ui.hidden=true
 ui.setAttribute('role','dialog');ui.setAttribute('aria-modal','true');ui.setAttribute('aria-label','冰雪装备')
 ui.innerHTML=`
 <header><div class="eq-emblem">${snow}</div><h2>冰雪装备</h2><small>数字绍大　 /　 校园互动</small>
 <button id="eq-back" aria-label="返回游戏">${icon('M5 5l14 14M19 5 5 19')}<span>返回</span></button></header>
 <nav aria-label="选择装备">${catalogue.map((item,i)=>`<button data-choice="${i}" aria-label="${i+1} ${item.name}">
 <kbd>${i+1}</kbd><img alt=""><span><b>${item.name}</b><small>${item.tag}</small></span><i>●</i></button>`).join('')}</nav>
 <div id="eq-preview" role="img" aria-label="三维模型，拖动旋转，滚轮或双指缩放"></div>
 <div class="eq-over"><div><span id="eq-serial"></span><strong id="eq-name"></strong><span id="eq-finish"></span></div>
 <div id="eq-report" role="status"></div><div class="eq-tools"><span>${rotate} 拖动旋转</span>
 <button id="eq-home" aria-label="重置观察角度">${reset}</button><button id="eq-minus" aria-label="缩小">${icon('M5 12h14')}</button><button id="eq-plus" aria-label="放大">${icon('M5 12h14M12 5v14')}</button></div></div>
 <footer><div class="eq-about"><b id="eq-mode"></b><p id="eq-use"></p><p id="eq-touch"></p><small>左键或 X 释放　 ·　 R 补能　 ·　 0 收起</small></div>
 <div class="eq-levels"><label><span>能量</span><meter id="eq-charge" value="1"></meter><span id="eq-value"></span></label>
 <label><span>热量</span><meter id="eq-heat" value="0"></meter><span id="eq-warm"></span></label></div>
 <div class="eq-action"><span id="eq-state"></span><button id="eq-hold">取用 ${arrow}</button><button id="eq-put">收起当前装备</button></div></footer>`
 document.body.append(ui)
 const layer=document.createElement('div')
 layer.id='eq-hud';layer.hidden=true
 layer.innerHTML=`<div id="eq-dot"><i></i></div><div id="eq-info"><button id="eq-select" aria-label="切换冰雪装备"><kbd>I</kbd><em>切换</em></button><div><b></b><span></span><div class="eq-power"><i></i><em></em></div></div>
 <button id="eq-burst">释放</button><button id="eq-zoom">拉近</button><button id="eq-refill">补能</button><button id="eq-stow">收起</button></div>`
 document.getElementById('sx-controls').append(layer)
 const get=id=>document.getElementById('eq-'+id)
 const studio=createStudio(ctx,get('preview'),text=>{get('report').textContent=text})
 const list=Array.from(ui.querySelectorAll('[data-choice]')),meter=get('charge'),heat=get('heat')
 let index=0,ready=false,ongoing='',last='',showing=false
 const shown=()=>showing
 function levels(){
  const selected=index===api.current,s=api.get(index)
  const k=[selected,api.current,index,state(s,selected),pct(s.energy),pct(s.heat)].join('|')
  if(ongoing===k)return
  ongoing=k
  meter.value=s.energy;heat.value=s.heat
  get('value').textContent=pct(s.energy)+'%';get('warm').textContent=pct(s.heat)+'%'
  get('state').textContent=state(s,selected)
  get('hold').firstChild.nodeValue=selected?'继续使用 ':'取用装备 '
  get('put').hidden=api.current<0
  for(const [i,b]of list.entries()){
   b.setAttribute('aria-pressed',String(i===index))
   b.classList.toggle('eq-using',i===api.current)
  }
 }
 function select(i){
  index=(i+list.length)%list.length
  const item=catalogue[index]
  get('name').textContent=item.name
  get('serial').textContent='SX　 /　'+digit(index)+'　 '+item.id.toUpperCase()
  get('finish').textContent=item.design
  get('mode').textContent=item.tag
  get('use').textContent=item.use
  get('touch').textContent=item.id==='falcon'?'轻点「释放」发出一枚银灰雪晶。按住「拉近」放大。':item.use
  studio.inspect(index)
  levels()
 }
 function close(resume=true){
  if(!showing)return
  showing=false;ui.hidden=true
  studio.clear()
  document.body.classList.remove('sx-selecting')
  if(resume)c.resume(false)
  redraw()
 }
 function open(){
  if(showing)return
  if(!ready){
   for(const [i,b]of list.entries())b.querySelector('img').src=rootPath+catalogue[i].id+'.png'
   ready=true
  }
  if(!c.paused)c.openMenu('pause')
  showing=true;ui.hidden=false;layer.hidden=true
  document.body.classList.add('sx-selecting')
  select(api.current<0?index:api.current)
  get('hold').focus({preventScroll:true})
 }
 function accept(){
  close()
  if(api.current!==index)api.take(index)
 }
 get('hold').onclick=accept
 get('put').onclick=()=>{close();api.put()}
 get('back').onclick=()=>close()
 get('plus').onclick=()=>studio.magnify(1.23)
 get('minus').onclick=()=>studio.magnify(1/1.23)
 get('home').onclick=studio.home
 for(const [i,b]of list.entries())b.onclick=()=>select(i)
 get('select').onclick=api.open;get('stow').onclick=api.put;get('refill').onclick=api.fill
 function hold(el,fn){
  let owner=null
  el.onpointerdown=e=>{
   if(e.button!==0||owner!==null)return
   e.preventDefault();el.setPointerCapture(e.pointerId)
   owner=e.pointerId
   fn(true)
  }
  // A charged burst is released by an intentional lift only. Cancelling
  // a gesture or moving another finger off this button must not fire it.
  el.onpointercancel=el.onlostpointercapture=el.onpointerup=e=>{
   if(e.pointerId!==owner)return
   owner=null
   if(e.type==='pointerup'||fn!==api.press)fn(false)
   else api.clearInput()
  }
 }
 hold(get('burst'),api.press);hold(get('zoom'),api.zoom)
 function key(e){
  if(!showing)return false
  const k=e.code,digit=/^Digit([1-5])$/.exec(k)
  if(e.repeat)return true
  if(k==='Escape'||k==='KeyI')close()
  else if(k==='Tab'){
   const buttons=[...ui.querySelectorAll('button:not([hidden])')]
   const selected=buttons.indexOf(document.activeElement)
   buttons[(selected+buttons.length+(e.shiftKey?-1:1))%buttons.length].focus({preventScroll:true})
  }else if(k==='Space'||k==='Enter'||k==='NumpadEnter'){
   if(ui.contains(document.activeElement)&&document.activeElement.matches('button'))document.activeElement.click()
   else accept()
  }else if(digit){select(+digit[1]-1);get('hold').focus({preventScroll:true})}
  else if(k==='ArrowDown'||k==='ArrowUp')select(index+(k==='ArrowDown'?1:-1))
  else if(k==='ArrowLeft'||k==='ArrowRight')studio.turn((k==='ArrowLeft'?-1:1)*.52)
  else if(k==='Equal'||k==='Minus')studio.magnify(k==='Equal'?1.2:1/1.2)
  else if(k==='Digit0'){close();api.put()}
  return true
 }
 const power=layer.querySelector('.eq-power i'),hot=layer.querySelector('.eq-power em')
 const caption=layer.querySelector('#eq-info span'),label=layer.querySelector('#eq-info b')
 function hud(){
  if(c.hidden||c.paused||api.current<0||showing||c.flying||c.photo||c.screening){
   layer.hidden=true
   return
  }
  layer.hidden=false
  const i=api.current,s=api.get(i),def=catalogue[i]
  const hint=s.loading?'载入中':(s.blocked||s.stepBack>0)?'请退开一步':s.over||s.filling||s.cool>.01||s.charge>.01?state(s,true):def.tag
  const id=[i,hint,pct(s.energy),pct(s.heat),s.zoom>.5].join('|')
  if(id===last)return
  last=id
  layer.style.setProperty('--eq-accent',def.accent)
  layer.classList.toggle('eq-alert',!!(s.blocked||s.stepBack>0||s.over||s.filling||s.error))
  label.textContent=def.name
  caption.textContent='　'+hint+'　'+pct(s.energy)+'%'
  get('zoom').hidden=i!==0
  power.style.transform='scaleX('+s.energy+')';hot.style.transform='scaleX('+s.heat+')'
 }
 return {open,close,key,hud,shown,preview(dt){if(showing){levels();studio.draw(dt)}},
  get data(){return {...studio.data,shown:showing,index}}}
}
