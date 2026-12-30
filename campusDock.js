// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | a860c4eda641eb1d
import {roomTitles} from './roomStyle.js'

// A downloadable game is not an authentication service. Each origin has its own
// local preference. Only the salted verifier survives a reload, never the grant.
export function sessionGate(){
 const id='digital-shaoda.public.local-access.v1'
 let generation=0,granted=false
 const active=()=>granted
 const cancel=()=>{generation++}
 function forget(){cancel();granted=false}
 function settingUp(){try{return localStorage.getItem(id)===null}catch{return false}}
 const hex=a=>Array.from(a,v=>v.toString(16).padStart(2,'0')).join('')
 async function check(value,setup){
  const turn=++generation
  if(!value.trim()||value.length>96||!globalThis.crypto?.subtle)return false
  const old=localStorage.getItem(id)
  if(setup!==(old===null))return false
  const saved=setup?null:JSON.parse(old)
  if(!setup&&(!/^[a-f0-9]{32}$/.test(saved?.salt)||!/^[a-f0-9]{64}$/.test(saved?.verifier)))return false
  const salt=setup?crypto.getRandomValues(new Uint8Array(16)):Uint8Array.from(saved.salt.match(/../g),v=>parseInt(v,16))
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(value),'PBKDF2',false,['deriveBits'])
  const verifier=hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,256)))
  if(generation!==turn||old!==localStorage.getItem(id))return false
  if(setup)localStorage.setItem(id,JSON.stringify({salt:hex(salt),verifier}))
  else if(verifier!==saved.verifier)return false
  granted=true
  return true
 }
 return {active,cancel,check,forget,settingUp}
}

const pref='sx-campus.activities.v1'
const defaults={density:0,range:82,cast:0,fx:2,debris:2,assist:true,sound:37,snow:true,damage:true,shadow:0,bindings:{}}
const actions={
 KeyW:'增加油门',KeyS:'收油门',KeyA:'左滚',KeyD:'右滚',KeyQ:'左偏航',KeyE:'右偏航',ArrowUp:'抬头',ArrowDown:'低头',
 ShiftLeft:'加速',ControlLeft:'制动',KeyI:'启停',KeyG:'起落架',KeyC:'视角',KeyV:'辅助',KeyL:'返场',KeyR:'复位',KeyF:'登机 / 离机',Space:'特殊雪球'
}
const keyName=key=>({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Shift',ControlLeft:'Ctrl',Space:'空格'}[key]||key.replace(/^Key|^Digit/,''))
// Only keys that are free near a parked plane can double as boarding
// controls. Flying and walking otherwise use separate input contexts.
const bindable=key=>/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|ControlLeft|ShiftLeft)$/.test(key)&&
 !['KeyH','KeyT','KeyN','KeyU','KeyK','KeyY','KeyB'].includes(key)
const onGroundKey=key=>/^(Key[FILRZ]|Digit[0-9])$/.test(key)
export function preferences(){
 let p={...defaults,bindings:{}}
 try{
  const v=JSON.parse(localStorage.getItem(pref))
  if(v&&typeof v==='object'){
   for(const key in defaults)if(typeof defaults[key]===typeof v[key]&&key!=='bindings')p[key]=v[key]
   for(const key in actions)if(typeof v.bindings?.[key]==='string'&&bindable(v.bindings[key]))p.bindings[key]=v.bindings[key]
  }
 }catch{}
 return {p,save(){try{localStorage.setItem(pref,JSON.stringify(p))}catch{}}}
}
const icon=path=>'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+path+'</svg>'
const icons={
 walk:icon('<circle cx="18" cy="5" r="2.6"/><path d="M9 17l2-6 5-2 4 6 5 1M17 10l-3 9 6 4 1 6M14 19l-2 5-5 5"/>'),
 bike:icon('<circle cx="7.5" cy="21" r="5.5"/><circle cx="24.5" cy="21" r="5.5"/><path d="M7.5 21l5-9 4 9H7.5M12.5 12l8-1-4 10M10 8h5M12.5 12l-1-4M25 21L19 6h5"/>'),
 air:icon('<path d="M14.4 5.6Q16-1 17.6 5.6l.6 6L29 18v2.5l-11-3 .1 7.2 4 3v1.7l-6-1.3-6 1.3v-1.7l4-3 .1-7.2-11 3V18l10.6-6.4Z"/>'),
 free:icon('<path d="M3 10l26-7-7 26-6-13-13-6Zm13 6L29 3"/>'),
 person:icon('<circle cx="16" cy="10" r="6"/><path d="M5 28c0-14 22-14 22 0"/>'),
 ice:icon('<path d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 3 4-3M12 27l4-3 4 3M5 14l5-1-1-5M23 24l-1-5 5-1M9 24l1-5-5-1M27 14l-5-1 1-5"/>')
}
const defaultsUI=(k,title,rows)=>'<label class="ex-choice"><span>'+title+'</span><select id="ex-'+k+'">'+rows.map(([v,label])=>'<option value="'+v+'">'+label+'</option>').join('')+'</select></label>'
const toggle=(k,t)=>'<label class="ex-choice"><span>'+t+'</span><input type="checkbox" id="ex-'+k+'"></label>'
const levels=[[0,'低'],[1,'中'],[2,'高']]
const tabs=[['travel','交通工具'],['rooms','室内导览'],['flight','飞机设置'],['campus','校园互动'],['quality','画质设置'],['credits','制作与授权']]
const probes=[['player','玩家'],['bike','单车'],['trees','树木与设施'],['buildings','建筑构件'],['roads','路网'],['nav','人群与导航'],['modules','可破坏模块'],['damage','破损边缘'],['aircraft','飞机'],['missing','待核区域']]
export function createDock(ctx){
 const {controls:c,players,aircraft,world,gate,p,save,change,choose,restore,repair,tune,mode,privateCast,onFoot}=ctx
 const el=id=>document.getElementById('ex-'+id)
 const ui=document.getElementById('sx-controls'),host=document.createElement('div')
 const toolbar=document.createElement('div');toolbar.id='ex-bar'
 toolbar.innerHTML='<button id="ex-player">'+icons.person+'角色选择</button><button id="ex-go">'+icons.bike+'交通工具</button><button id="ex-settings">'+icons.ice+'校园互动</button>'
 document.querySelector('#sx-pause .sx-setting header').after(toolbar)
 host.id='ex-host';host.hidden=true;host.role='dialog';host.setAttribute('aria-label','探索选项')
 const card=(id,title,desc)=>'<button data-go="'+id+'" class="ex-card">'+icons[id]+'<span><b>'+title+'</b><small>'+desc+'</small></span><i>↗</i></button>'
 host.innerHTML=`
 <div class="ex-box">
 <header><div><small>数字绍大　 /　 校园漫游</small><h2 id="ex-title">交通工具</h2></div>
 <button id="ex-close" aria-label="返回">×</button></header>
 <nav>${tabs.map(([k,t])=>'<button data-tab="'+k+'">'+t+'</button>').join('')}</nav>
 <main>
 <section data-panel="travel">
 <div class="ex-cards">${card('walk','步行','回到安全落脚点')}${card('bike','自行车','在附近路面骑行')}${card('free','自由飞行','升降、环顾与航拍')}${card('air','云雀 SX-01','从南山草坪起飞')}</div>
 <div class="ex-flightrow"><button id="ex-airborne">从空中出发 ↗</button><button id="ex-leave">离开飞机</button><button id="ex-repair" hidden>修复云雀</button><button id="ex-person">选择角色</button></div>
 <p id="ex-travel-help"></p>
 </section>
 <section data-panel="rooms" hidden>
 <label class="ex-choice"><span>楼栋</span><select id="ex-building"></select></label>
 <div class="ex-pair">
 <label class="ex-choice"><span>楼层</span><select id="ex-level"></select></label>
 <label class="ex-choice"><span>房间</span><select id="ex-room"></select></label>
 </div>
 <div class="ex-flightrow"><button id="ex-guide">步行前往 →</button><button id="ex-out">前往室外</button></div>
 <p id="ex-room-name"></p>
 <p>沿地面箭头前行，靠近门扇会自动打开。O 打开导览，E 查看附近的陈设。缺少实景资料的房间依楼栋用途设计，房号供游戏定位。</p>
 </section>
 <section data-panel="flight" hidden>
 <div class="ex-pair">${toggle('assist','驾驶辅助')}${defaultsUI('view','飞行视角',[[0,'尾随'],[1,'驾驶舱'],[2,'环绕']])}
 <label class="ex-choice"><span>引擎与气流</span><input type="range" id="ex-sound" min="0" max="100"></label>
 <button id="ex-reset-plane" class="ex-link">安全复位飞机</button></div>
 <p id="ex-flight-help"></p>
 <div class="ex-keys" id="ex-keys"></div><div class="ex-flightrow"><button id="ex-default">恢复默认按键</button><span>鼠标左键　连续释放特殊雪球</span></div>
 </section>
 <section data-panel="campus" hidden>
 <div class="ex-pair">${toggle('snow','特殊雪球')}${toggle('damage','建筑临时破坏')}</div>
 <div class="ex-flightrow"><button id="ex-equipment">冰雪装备</button><span class="ow-keys">I 查看　·　1–5 切换　·　0 收起　·　R 补能</span><span class="ow-touch">点选装备，拖动模型，双指缩放</span></div>
 <div class="ex-flightrow"><button id="ex-ice">步行取用霜星</button><span class="ow-keys">J 取用或收起　·　左键或 X 发射</span><span class="ow-touch">步行时点按下方霜星按钮释放</span></div>
 <details id="ow-guide"><summary>漫游指南　·　坐下、划船、潜水与攀树</summary>
 <dl>
  <dt>坐下</dt><dd>面向空位。<span class="ow-keys">按 E 坐下或起身，按 R 翻开或收起书本。看台从排头入座，按 A 或 D 换座。</span><span class="ow-touch">点「坐下」，再点「看书」或「起身」。看台从排头入座，左右推摇杆换座。</span></dd>
  <dt>划船</dt><dd>从岸边或水面靠近木舟。<span class="ow-keys">E 登船，W / S 划桨，A / D 转向，C 刹停。停稳后按 E 上岸或离船，空格跳水。</span><span class="ow-touch">点「登船」，摇杆前后划桨、左右转向。停稳后选择上岸或游泳。</span></dd>
  <dt>下水</dt><dd>面向没有护栏的低岸。<span class="ow-keys">E 下水，空格跳水。游至深处后按 C 下潜，空格上浮。回到低岸按 E 上岸。</span><span class="ow-touch">点「下水」，摇杆游动，进入深水后点「下潜」。上浮后游向低岸再点「上岸」。</span></dd>
  <dt>攀树</dt><dd>靠近结实的树干。<span class="ow-keys">E 抱树，W / S 上下，A / D 绕树。在合适的分叉按 E 转上主枝，再按 E 返回树干。用 S 下树。</span><span class="ow-touch">点按攀爬提示，前后推摇杆上下，左右绕树。按提示转上主枝或返回，下拉摇杆下树。</span></dd>
  <dt>冰雪</dt><dd><span class="ow-keys">按 I 选装备，左键或 X 释放。霜隼按住 Z 拉近。雪岚按住蓄力、松开释放。</span><span class="ow-touch">先点「冰雪装备」，选好后点「取用」。按住「释放」蓄力或连发，雪岚在松手时释放。</span>靠墙受阻时稍退一步。</dd>
 </dl>
 </details>
 <div class="ex-restore">${icons.ice}<div><b>只保留本次游玩中的变化</b><p>恢复后，建筑与通行边界复原，碎块和雪球清空。你的角色、地点与偏好继续保留。</p></div><button id="ex-restore">恢复校园</button></div>
 <details><summary>开发者 · 碰撞可视化</summary><div class="ex-probes">${probes.map(([k,v])=>toggle('show-'+k,v)).join('')}</div></details>
 </section>
 <section data-panel="quality" hidden><div class="ex-pair">
 ${defaultsUI('cast','人物精度',[[-1,'节能'],[0,'随画质'],[1,'精细']])}
 ${defaultsUI('density','附近人流',[[0,'随画质'],[12,'舒缓 · 12'],[20,'日常 · 20'],[40,'课间 · 40'],[60,'高峰 · 60']])}
 ${defaultsUI('range','人物距离',[[49,'49 米'],[82,'82 米'],[120,'120 米'],[158,'158 米']])}
 ${defaultsUI('debris','建筑碎块',levels)}${defaultsUI('fx','互动特效',levels)}
 ${defaultsUI('shadow','阴影质量',[[0,'随画质'],[1024,'1024'],[2048,'2048'],[3072,'3072'],[4096,'4096']])}</div>
 <p>人流设置控制新增的活动人数上限。实际数量随地点、时段、天气、视野与可通行空间变化。</p></section>
 <section data-panel="credits" hidden><h3>数字绍大 · caoln</h3><p>cln001x@163.com</p><h3>制作与来源</h3>
 <p>三维校园、云雀 SX-01、霜星与场景互动。Three.js r174，Blender 4.3.2。地图含 © OpenStreetMap contributors，ODbL 1.0。</p>
 <p>开源预览版　·　<a href="./credits.html" target="_blank" rel="noreferrer">完整素材与程序许可</a>　·　<a href="https://github.com/cclinx-wa/Digital-Shaoda" target="_blank" rel="noreferrer">GitHub</a></p>
 <p>校园人物资源来自 MakeHuman / MPFB、Tevy 与 Mint，采用 CC0 基础资产，已作服饰造型、骨骼及动作适配。详细来源见项目授权清单。</p></section>
 </main>
 <footer><span id="ex-status" role="status"></span><button id="ex-done">继续漫游</button></footer>
 </div>`
 ui.append(host)
 const box=document.createElement('div')
 box.id='ex-access';box.hidden=true;box.role='dialog';box.setAttribute('aria-labelledby','ex-access-title')
 box.innerHTML=`<section>${icons.air}<small>数字绍大　 /　 云雀 SX-01</small>
 <h2 id="ex-access-title">解锁飞机与冰雪装备</h2>
 <p id="ex-access-copy"></p>
 <label>本地口令<input id="ex-code" type="password" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="96" placeholder="请输入本地口令"></label>
 <label id="ex-repeat-label" hidden>确认口令<input id="ex-repeat-code" type="password" autocomplete="new-password" spellcheck="false" autocapitalize="off" maxlength="96" placeholder="请再输入一次"></label>
 <div id="ex-error" role="status"></div>
 <footer><button id="ex-cancel">取消</button><button id="ex-confirm">解锁并继续</button></footer></section>`
 ui.append(box)
 let tab='travel',bind=null,pending=null,home='',lockReturn=false
 const bound=k=>p.bindings[k]||k
 const label=k=>keyName(bound(k))
 // Earlier saves could remap the in-flight exit to an occupied walk
 // key. Keep that binding in the cockpit and the original F outside.
 const boardKey=()=>onGroundKey(bound('KeyF'))?bound('KeyF'):'KeyF'
 function status(s){el('status').textContent=s}
 const inside=world.inside,bld=el('building'),storey=el('level'),unit=el('room')
 const entries=inside.buildings.filter(b=>b.entrances.length&&b.levels.some(l=>l.rooms.length||l.passage))
 let roomList=[],roomLevel=null,roomBuilding=null
 const nameOf=r=>r.label||roomTitles[r.use]||''
 const levelName=l=>l.roof?(l.plant?'屋面设备层':'屋顶运动场'):l.n+' 层'
 function preview(){
  const r=roomList[+unit.value]
  el('room-name').textContent=r?(roomBuilding.title||roomBuilding.name)+'　'+levelName(roomLevel)+' · '+r.number+'　'+nameOf(r)+'　'+
   (r.source?.startsWith('retained-')?'保留原有结构 · 含推定布置':'推定布置'):roomLevel?.passage?'原有开放通道 · 可步行穿过校门':'本层为开放空间'
  el('guide').disabled=!r&&!roomLevel?.passage
 }
 function fillRooms(){
  roomLevel=roomBuilding?.levels.find(l=>l.n===+storey.value)
  roomList=roomLevel?.rooms||[]
  unit.replaceChildren(...roomList.map((r,i)=>new Option(r.number+' '+nameOf(r),i)))
  if(!roomList.length&&roomLevel?.passage)unit.add(new Option('通行门廊',0))
  preview()
 }
 function fillFloors(n){
  roomBuilding=entries.find(b=>b.id===bld.value)
  const levels=(roomBuilding?.levels||[]).filter(l=>l.rooms.length||l.passage)
  storey.replaceChildren(...levels.map(l=>new Option(levelName(l),l.n)))
  if(levels.some(l=>l.n===n))storey.value=n
  fillRooms()
 }
 function initRooms(){
  const pos=c.player,here=inside.at(pos.x,pos.y+.3,pos.z)
  const distance=b=>Math.min(...b.entrances.map(e=>Math.hypot(e.c[0]-pos.x,e.c[1]-pos.z)))
  const list=entries.slice().sort((a,b)=>distance(a)-distance(b))
  bld.replaceChildren(...list.map(b=>new Option((b.title||b.name)+' · '+b.id+'　'+Math.round(distance(b))+' m',b.id)))
  if(here&&entries.includes(here.b))bld.value=here.b.id
  fillFloors(here?.l.n)
 }
 function guide(out){
  if(mode()!=='walk'||c.photo||c.screening)return status('切回步行模式后，可开启室内导览')
  const building=out?inside.at(c.player.x,c.player.y+.27,c.player.z)?.b:roomBuilding
  if(!building)return status('请在楼内使用前往室外')
  const g=inside.routesFor(building),room=roomList[+unit.value]
  const passage=!room&&roomLevel?.passage
  const i=out?g.start:passage?g.entrances[0]?.[2]:g.rooms[room?.id]
  if(!g.nodes[i])return status('这里是开放通道')
  const [x,y,z]=g.nodes[i]
  const target={x,y,z,bid:building.id,room:true,name:(building.title||building.name)+' · '+(out?'室外':passage?'通行门廊':room.number+' '+nameOf(room))}
  status('正在检查通道和楼梯…')
  setTimeout(()=>{
   if(host.hidden||tab!=='rooms')return
   const path=c.route(c.player.clone(),target)
   if(!path)return status('没有找到连续步行路线，请检查沿途楼板或恢复校园')
   close(true);c.installRoute(path,target)
  },22)
 }
 bld.onchange=()=>fillFloors();storey.onchange=fillRooms;unit.onchange=preview
 el('guide').onclick=()=>guide(false);el('out').onclick=()=>guide(true)
 el('equipment').onclick=()=>requireAccess(()=>{close(true);ctx.openEquipment()})
 el('ice').onclick=()=>travel('ice')
 function redraw(){
  el('title').textContent=tabs.find(x=>x[0]===tab)[1]
  for(const t of host.querySelectorAll('[data-tab]'))t.classList.toggle('selected',t.dataset.tab===tab)
  for(const row of host.querySelectorAll('[data-panel]'))row.hidden=row.dataset.panel!==tab
  const m=mode()
  el('equipment').disabled=m!=='walk'||c.photo||c.screening||!!ctx.busy?.()
  el('ice').textContent=onFoot()?'收起霜星':'步行取用霜星'
  if(tab==='rooms'&&!bld.childElementCount)initRooms()
  for(const card of host.querySelectorAll('[data-go]'))card.classList.toggle('current',card.dataset.go===m)
  el('leave').hidden=!aircraft.active
  el('repair').hidden=!aircraft.damaged
  const board=keyName(boardKey()),leave=label('KeyF')
  el('flight-help').textContent='靠近飞机按 '+board+' 登机。按 '+label('KeyW')+' 加油门，辅助模式下达到起飞速度会自动抬头。用鼠标控制俯仰与转弯。按 '+label('KeyL')+' 返场，停稳后按 '+leave+' 离开。点下方按键可重新绑定。'
  el('travel-help').textContent=aircraft.active?'按 '+label('KeyC')+' 切换视角，'+label('KeyL')+' 自动返场，'+leave+' 安全离机。':m==='bike'?'W 踩踏，A / D 转向，S 制动。B 下车，V 切换视角。':'B 切换自行车，G 自由飞行，Y 使用飞机。O 室内导览，J 取用霜星，I 冰雪装备。'
  el('reset-plane').disabled=!aircraft.active
  el('view').value=aircraft.view??0
  for(const k of Object.keys(defaults)){
   if(k==='bindings')continue
   if(typeof p[k]==='boolean')el(k).checked=k==='snow'?!gate.active()?false:p[k]:p[k]
   else el(k).value=p[k]
  }
  for(const [k] of probes)el('show-'+k).checked=world.display.has(k)
  status(gate.active()?'本次游玩的飞机和冰雪装备已解锁':'飞机、霜星和冰雪装备需要解锁')
  el('keys').innerHTML=Object.entries(actions).map(([k,v])=>'<button data-bind="'+k+'"><span>'+v+'</span><kbd>'+(bind===k?'按键':keyName(p.bindings[k]||k))+'</kbd></button>').join('')
 }
 function open(k='travel'){
  ctx.cancelBoarding?.()
  if(k==='rooms')initRooms()
  if(!host.hidden){tab=k;bind=null;redraw();return}
  home=c.menu
  if(!home)c.openMenu('pause')
  tab=k;host.hidden=false;bind=null;redraw();el('close').focus({preventScroll:true})
 }
 function close(resume=false){
  ctx.cancelBoarding?.()
  bind=null;host.hidden=true
  if(resume||!home)c.resume(false)
 }
 let setup=false
 function clearFields(){el('code').value='';el('repeat-code').value=''}
 function cancel(){
  clearFields();gate.cancel();pending=null;box.hidden=true;el('code').value='';el('confirm').disabled=false
  if(lockReturn&&host.hidden)c.resume(false)
  lockReturn=false
 }
 function requireAccess(fn){
  if(gate.active())return fn()
  if(!box.hidden)return
  lockReturn=!c.paused
  if(lockReturn)c.openMenu('pause')
  pending=fn;setup=gate.settingUp();clearFields();box.hidden=false;el('error').textContent=''
  el('access-title').textContent=setup?'设置本地口令':'解锁飞机与冰雪装备'
  el('access-copy').textContent=setup?'首次使用请设置一个仅用于游戏的口令，至少 6 位。只在当前浏览器保存校验信息，勿使用其他账号的密码。':'请输入你在此浏览器设置的游戏口令。飞机、霜星和五款装备共用一次验证，刷新或重新打开后需再验证。'
  el('code').autocomplete=setup?'new-password':'off'
  el('repeat-label').hidden=!setup
  el('confirm').textContent=setup?'设置并继续':'解锁并继续'
  el('code').focus({preventScroll:true})
 }
 async function confirm(){
  if(!pending||el('confirm').disabled)return
  if(!globalThis.crypto?.subtle){
   el('error').textContent='请从本机启动器或 HTTPS 地址进入游戏。';return
  }
  const request=pending,value=el('code').value
  if(setup&&(value.trim().length<6||value!==el('repeat-code').value)){
   el('error').textContent=value.trim().length<6?'口令至少需要 6 位。':'两次口令不一致，请重新输入。'
   clearFields();el('code').focus();return
  }
  el('confirm').disabled=true;el('error').textContent='';clearFields()
  let ok=false
  try{ok=await gate.check(value,setup)}
  catch{
   if(request===pending)el('error').textContent='请允许本地存储，并从本机或 HTTPS 地址打开。'
   return
  }finally{if(request===pending)el('confirm').disabled=false}
  if(request!==pending)return
  if(!ok){
   el('error').textContent=setup?'本地设置已变化，请取消后重新进入。':'口令不正确，请重试。'
   el('code').focus();return
  }
  pending=null;box.hidden=true
  if(lockReturn&&host.hidden)c.resume(false)
  lockReturn=false;redraw()
  await request()
 }
 async function travel(id){
  if(id==='air'||id==='airborne'||id==='ice'){
   if(!gate.active())return requireAccess(()=>travel(id))
  }
  if((id==='air'||id==='airborne')&&aircraft.damaged)return status('请先修复云雀，校园的其他变化会保留。')
  const changed=await change(id)
  if(changed)close(true)
  else if(changed!==null){redraw();status('当前状态或附近空间不支持此操作')}
 }
 el('confirm').onclick=confirm;el('cancel').onclick=cancel
 el('player').onclick=choose;el('person').onclick=()=>{host.hidden=true;choose()}
 el('go').onclick=()=>open();el('settings').onclick=()=>open('campus')
 el('close').onclick=()=>close();el('done').onclick=()=>close(true)
 el('airborne').onclick=()=>travel('airborne');el('leave').onclick=()=>travel('exit')
 el('reset-plane').onclick=()=>requireAccess(()=>{aircraft.reset();close(true)})
 el('repair').onclick=()=>{if(repair()){redraw();status('云雀已修复，校园其他部分保持原样。')}}
 el('restore').onclick=()=>{restore();redraw();status('已恢复校园，原有设置已保留')}
 el('default').onclick=()=>{bind=null;p.bindings={};save();redraw()}
 el('view').onchange=()=>{const i=+el('view').value;redraw();requireAccess(()=>{aircraft.setView(i);redraw()})}
 host.addEventListener('click',e=>{
  const t=e.target.closest('button')?.dataset
  if(t?.tab)open(t.tab)
  if(t?.go)travel(t.go)
  if(t?.bind){bind=t.bind;redraw();status('请按一个新按键，Esc 取消。冲突键自动互换。')}
 })
 for(const k of Object.keys(defaults))if(k!=='bindings'){
  const input=el(k)
  input.onchange=()=>{
   const value=typeof p[k]==='boolean'?input.checked:+input.value
   const apply=()=>{p[k]=value;tune();save();redraw()}
   if(k==='snow'&&!gate.active()){input.checked=false;requireAccess(apply)}
   else apply()
  }
 }
 for(const [k] of probes)el('show-'+k).onchange=e=>{
  world.toggle(k,e.target.checked)
  if(k==='aircraft')aircraft.setDebug(e.target.checked)
 }
 function key(e){
  if(!box.hidden){
   if(e.code==='Escape'&&!e.repeat)cancel()
   else if(['Enter','NumpadEnter'].includes(e.code)&&!e.repeat){
    if(setup&&document.activeElement===el('code'))el('repeat-code').focus()
    else confirm()
   }
   // The input needs its normal editing keys, but they must not reach
   // movement, shortcuts or the old pause handler.
   return true
  }
  if(host.hidden)return false
  if(bind){
   if(e.code==='Escape'){bind=null;redraw();return true}
   if(!bindable(e.code)){
    status('请选择其他字母、数字或方向键');return true
   }
   const conflict=Object.keys(actions).find(k=>bound(k)===e.code)
   if((bind==='KeyF'&&!onGroundKey(e.code))||(conflict==='KeyF'&&!onGroundKey(bound(bind)))){
    status('登机键需避开地面操作，请选 F、I、L、R、Z 或数字键。');return true
   }
   if(conflict)p.bindings[conflict]=bound(bind)
   p.bindings[bind]=e.code;save();bind=null;redraw();return true
  }
  if(e.code==='Escape'&&!e.repeat){close();return true}
  return false
 }
 return {open,close,key,redraw,requireAccess,travel,cancel,label,boardKey,get boardLabel(){return keyName(boardKey())},get shown(){return !host.hidden},get asking(){return !box.hidden},
  map(code){
   if(code==='ShiftRight')code='ShiftLeft'
   if(code==='ControlRight')code='ControlLeft'
   return Object.keys(actions).find(k=>bound(k)===code)||null
  }}
}
