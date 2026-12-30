// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | aa55e0033a287a44
// The physical cockpit and the screen-space HUD consume the same flight state.
// No DOM event handlers, storage or frame callbacks are installed here.
import * as T from './three.module.js'
const {round,PI,abs,max,min,cos,sin}=Math
const d=180/PI,rad=PI/180
function heading(f){
 const h=round(f.heading)%360
 return String(h).padStart(3,'0')+'°'
}
const direction=f=>['北','东北','东','东南','南','西南','西','西北'][round(f.heading/45)%8]
const gearText=f=>f.gear>.99?'已放下':f.gear<.01?'已收起':f.gearDown?'放下中':'收起中'
const arc=(g,x,y,r,a=0,b=2*PI)=>{g.beginPath();g.arc(x,y,r,a,b)}
const mint='#5fe4c9',white='#edf8f6',gold='#ffca72',gray='#9ab9c0',dark='#0a171e'
export function displayPanel(mesh,map){
 const page=document.createElement('canvas');page.width=1024;page.height=420
 const g=page.getContext('2d',{alpha:false})
 const tex=new T.CanvasTexture(page);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.anisotropy=2
 mesh.material.dispose()
 mesh.material=new T.MeshBasicMaterial({map:tex,toneMapped:false})
 const label=(s,x,y,size=21,c=white,align='center',bold=600)=>{
  g.fillStyle=c;g.textAlign=align;g.textBaseline='middle'
  g.font=bold+' '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';g.fillText(s,x,y)
 }
 const box=(x,y,w,h,c=dark)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const line=(x,y,t,u,color=white,w=2)=>{
  g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(t,u);g.stroke()
 }
 function horizon(f){
  g.save();g.beginPath();g.rect(2,48,646,322);g.clip();g.translate(325,205)
  g.save();g.rotate(f.roll)
  g.translate(0,f.pitch*d*4.4)
  const sky=g.createLinearGradient(0,-187,0,0);sky.addColorStop(0,'#164b73');sky.addColorStop(1,'#5095b2')
  const soil=g.createLinearGradient(0,0,0,173);soil.addColorStop(0,'#b88659');soil.addColorStop(1,'#695440')
  box(-660,-810,1320,810,sky);box(-660,0,1320,810,soil)
  line(-590,0,590,0,white,3)
  for(let j=-12;j<=12;j++){
   if(!j)continue
   const w=j%2===0?63:29, y=-j*22
   line(-w,y,w,y,white,1.5)
   if(j%2===0){label(abs(j*5),-w-19,y,16);label(abs(j*5),w+19,y,16)}
  }
  g.restore()
  for(let s of [-1,1]){
   line(s*120,0,s*35,0,dark,12);line(s*35,-5,s*35,24,dark,12)
   line(s*120,0,s*35,0,gold,6);line(s*35,-3,s*35,22,gold,6)
  }
  box(-8,-8,16,16,dark);box(-5,-5,10,10,gold)
  arc(g,0,0,135,-2.53,-.612);g.strokeStyle=white;g.lineWidth=2;g.stroke()
  for(let j=-6;j<=6;j++){
   const a=j*10*rad,r=j%3===0?151:142
   line(sin(a)*135,-cos(a)*135,sin(a)*r,-cos(a)*r,white,j%3===0?4:2)
  }
  g.save();g.rotate(f.roll)
  g.beginPath();g.moveTo(0,-133);g.lineTo(-10,-111);g.lineTo(10,-111);g.closePath();g.fillStyle=gold;g.fill();g.restore()
  g.restore()
 }
 function tape(x,value,step,unit){
  const side=x>300?1:-1
  g.save();g.beginPath();g.rect(x,50,126,318);g.clip()
  box(x,50,126,318,'rgba(6,20,28,.79)')
  for(let j=-6;j<=6;j++){
   const u=round(value/step)+j,v=u*step,y=205-(v-value)/step*33
   if(v<0)continue
   line(x+63-side*63,y,x+63-side*(j%2?44:36),y,gray,2)
   if(u%2===0)label(v,x+63+side*6,y,21,white)
  }
  box(x,174,126,62);label(round(value),x+64,204,40,mint)
  box(x,48,126,34,'#142e3c');label(unit,x+63,66,20,white)
  g.restore()
 }
 // Static, north-up routes are painted once; the moving marker is a single path.
 const nav=document.createElement('canvas');nav.width=339;nav.height=218
 const n=nav.getContext('2d'),[X,Z,U,V]=map.bounds
 const mx=x=>169+(x-(X+U)/2)*.106,mz=z=>109+(z-(Z+V)/2)*.099
 n.fillStyle='#193133';n.fillRect(0,0,339,218)
 const path=(p,c,w=0)=>{
  if(!p?.length)return
  n.beginPath()
  for(const [x,z] of p)n.lineTo(mx(x),mz(z))
  if(w){n.strokeStyle=c;n.lineWidth=w;n.stroke()}else{n.fillStyle=c;n.closePath();n.fill()}
 }
 for(const z of map.zones||[])path(z.poly,'#275247')
 for(const b of map.water||[])path(b.poly,'#296487')
 for(const road of map.roads||[])path(road.points,'#778c77',.83)
 for(const b of map.buildings||[])path(b.poly,'#8aa196')
 function plan(f){
  g.drawImage(nav,668,54)
  label('N',982,76,19,mint)
  line(982,91,982,114,mint,2);line(982,91,975,99,mint,2);line(982,91,989,99,mint,2)
  for(const [name,x,y] of [['河西',710,125],['河东',958,108],['南山',947,234]])label(name,x,y,17,white)
  g.save()
  g.translate(668+mx(f.p.x),54+mz(f.p.z));g.rotate(-f.yaw)
  g.beginPath();g.moveTo(0,-14);g.lineTo(-9,11);g.lineTo(0,5);g.lineTo(9,11);g.closePath()
  g.fillStyle=gold;g.strokeStyle=dark;g.lineWidth=2;g.stroke();g.fill();g.restore()
 }
 function gauge(x,value,title,valueText,color){
  const y=337
  arc(g,x,y,43,-3.64,.49);g.lineWidth=8;g.strokeStyle='#28434d';g.stroke()
  if(value>0){arc(g,x,y,43,-3.64,-3.64+4.13*min(1,value));g.strokeStyle=color;g.stroke()}
  label(valueText,x,y-3,23,color);label(title,x,y+26,15,gray)
 }
 let last=-1,first=true,wasEngine=false
 function draw(f,cockpit,night){
  if(!first&&last<f.t&&f.t-last<(cockpit?.074:.38)&&wasEngine===f.engine)return
  if(!first&&last===f.t&&wasEngine===f.engine)return
  first=false;last=f.t;wasEngine=f.engine
  box(0,0,1024,420)
  mesh.material.color.setScalar(night?.59:1.08)
  horizon(f);tape(0,f.speed*3.6,10,'速度 km/h');tape(524,max(0,f.p.y),10,'高度 m')
  plan(f)
  label('SX–01',17,24,22,mint,'left')
  label('HDG  '+heading(f),324,24,26,gold)
  label(f.status,629,24,20,white,'right')
  label('NAV   /   '+direction(f),671,24,21,white,'left')
  label(f.assist?'辅助':'手动',1005,24,20,mint,'right')
  gauge(720,f.throttle,'油门',round(f.throttle*100)+'%',mint)
  gauge(837,f.engine?.27+.68*f.throttle:0,'转速',f.engine?round(860+2110*f.throttle):0,white)
  gauge(953,min(1,abs(f.vy)/15),'升降 m/s',f.vy.toFixed(1),f.vy< -5?gold:mint)
  line(0,376,1024,376,'#2b464e',2)
  label('AGL   '+round(f.clearance)+' m',17,398,20,mint,'left')
  label('起落架  '+gearText(f),320,398,20,white)
  label('PITCH  '+round(f.pitch*d)+'°    ROLL  '+round(-f.roll*d)+'°',634,398,19,gray)
  label('SHAOXING   /   SX',1006,398,16,mint,'right')
  tex.needsUpdate=true
 }
 return {draw}
}
export function flightHUD(){
 const root=document.createElement('div')
 root.id='sx-flight';root.hidden=true;root.setAttribute('aria-label','飞机驾驶仪表')
 root.innerHTML='<div class="af-route"><span>云雀 · SX-01</span><i></i><strong></strong><b></b></div>'+
 '<div class="af-reticle"></div><div class="af-bottom"><div class="af-alert"></div><div class="af-row">'+
 ['空速 <small>km/h</small>','高度 <small>m</small>','离地 <small>m</small>','油门','起落架','雪球'].map((a,i)=>'<div class="af-meter af-m'+i+'"><span>'+a+'</span><b></b></div>').join('')+
 '</div></div>'
 document.body.append(root)
 const values=root.querySelectorAll('.af-meter b'),route=root.querySelector('.af-route strong'),mode=root.querySelector('.af-route b')
 const warn=root.querySelector('.af-alert'),reticle=root.querySelector('.af-reticle')
 const set=(el,s)=>{if(el.textContent!==String(s))el.textContent=String(s)}
 const point=new T.Vector3()
 let last=-1
 function draw(f,camera,view,visible,snow){
  root.hidden=!f.active||!visible
  if(root.hidden)return
  root.classList.toggle('af-inside',view===1)
  const cool=max(0,snow?.remaining||0),enabled=snow?.enabled!==false
  reticle.hidden=view===2||!enabled||!!f.hit
  if(!reticle.hidden){
   camera.updateMatrixWorld()
   f.markAt(point).project(camera)
   if(point.z>1||point.z<0||abs(point.y)>.98||abs(point.x)>.98)reticle.hidden=true
   reticle.style.left=((1+point.x)*50).toFixed(2)+'%'
   reticle.style.top=((1-point.y)*50).toFixed(2)+'%'
   reticle.classList.toggle('af-cooling',cool>.005)
  }
  if(f.t>last&&f.t-last<.075)return
  last=f.t
  set(route,direction(f)+'  '+heading(f))
  set(mode,f.status+'　'+(f.approach?'自动':f.assist?'辅助':'手动'))
  set(values[0],round(f.speed*3.6));set(values[1],round(f.p.y));set(values[2],round(f.clearance))
  set(values[3],round(f.throttle*100)+'%');set(values[4],gearText(f))
  set(values[5],!enabled?'关闭':cool>.005?cool.toFixed(1)+' s':'就绪')
  let hint=f.hit?f.hit.part+'接触障碍物，需安全复位':f.boundary?'接近边界，正在转回校园':
   f.stall?'空速偏低 · 增加油门':!f.onGround&&!f.gearDown&&f.agl<20?'请放下起落架':
   f.approach?'南山田径场 · '+(f.approach.stage==='final'?'自动进近':f.approach.stage==='braking'?'接地制动':'返场引导'):''
  set(warn,hint);warn.hidden=!hint
 }
 return {draw,hide(){root.hidden=true}}
}


// Original, non-musical motor, tyre and airflow noises. One lazy audio graph
// per campus session. No microphone, fetch, intervals or global volume changes.
export function engineSound(){
 let ctx,bus,motor,air,tyre,cutoff,spin,volume=.38,muted=false,enabled=false
 function start(){
  if(!globalThis.AudioContext||!volume)return
  try{
   if(!ctx){
    ctx=new AudioContext()
    bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
    function mix(){
     const m=ctx.createGain()
     m.gain.value=0;m.connect(bus);return m
    }
    motor=mix();air=mix();tyre=mix()
    spin=ctx.createOscillator()
    const harmonics=[0,.81,.45,.25,.27,.19,.081,.095,.05,.039,.032,.042,.028,.017]
    const timbre=ctx.createPeriodicWave(new Float32Array(harmonics.length),Float32Array.from(harmonics))
    spin.setPeriodicWave(timbre);spin.frequency.value=31
    spin.connect(motor);spin.start()
    const buff=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),samples=buff.getChannelData(0)
    let seed=9521
    for(let i=0;i<samples.length;i++){
     seed=(Math.imul(1664525,seed)+1013904223)>>>0;samples[i]=seed/2147483648-1
    }
    function noise(freq,target){
     const source=ctx.createBufferSource();source.loop=true;source.buffer=buff
     const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=freq
     filter.Q.value=-3;source.connect(filter);filter.connect(target);source.start();return filter
    }
    cutoff=noise(490,air);noise(172,tyre)
   }
   enabled=true
   if(!muted)ctx.resume().catch(()=>{})
  }catch{/* The browser can disallow Web Audio before the first gesture. */}
 }
 function ramp(param,value,fade=.073){
  param.setTargetAtTime(value,ctx.currentTime,fade)
 }
 let last=-1,oldActive=false
 function update(f,inside){
  if(!ctx||!enabled||!bus)return
  if(f.t>=last&&f.t-last<.044&&f.active===oldActive&&!muted)return
  last=f.t;oldActive=f.active
  const v=f.speed/70,p=f.throttle
  ramp(bus.gain,muted||!f.active?0:volume*(inside?.76:.96))
  ramp(spin.frequency,29+68*p+12*v+1.2*sin(11*f.t),.14)
  ramp(motor.gain,f.engine?.126+.126*p:0,.16)
  ramp(air.gain,.32*v*v)
  ramp(cutoff.frequency,290+1020*v)
  ramp(tyre.gain,f.onGround?.36*v+f.touch*.84:0,.042)
 }
 function stop(){
  enabled=false
  if(bus)ramp(bus.gain,0,.035)
  // Keep the singleton ready for a new gesture, with no ongoing audio work.
  if(ctx?.state==='running')ctx.suspend().catch(()=>{})
 }
 return {start,stop,update,volume(v){volume=min(1,max(0,Number(v)||0));last=-1;if(!volume&&bus)ramp(bus.gain,0)},
  pause(v){muted=!!v;last=-1;if(muted&&bus)ramp(bus.gain,0,.022);if(!muted&&enabled&&ctx?.state==='suspended')ctx.resume().catch(()=>{})},
  get state(){return ctx?.state??'idle'}}
}
