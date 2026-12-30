// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 275e7e2bfe884b7b
// Non-musical game foley, generated locally once. Profile columns are
// nominal centre frequency, lifetime, gain and maximum playback jitter.
// The renderer cues a single cached mono sample and spatializes it.
const profiles={
 sit:[380,.48,.045,.065],leaves:[4100,.42,.068,.14],step:[520,.20,.046,.075],
 splash:[990,.87,.217,.074],swim:[735,.57,.104,.116],paddle:[1240,.65,.138,.09],
 wet:[320,.39,.106,.121],wood:[490,.42,.158,.101],glass:[5400,.72,.116,.068],
 metal:[2040,.56,.104,.066],stone:[450,.58,.143,.141],ice:[3300,.28,.073,.126],
 falcon:[1630,.41,.137,.04],stream:[2430,.15,.092,.08],gale:[970,.57,.175,.065],
 aurora:[3540,.226,.105,.027],halo:[1990,.315,.063,.016]
}
const rate=24000
function samples(name,length,variant=0){
 const x=new Float32Array(Math.ceil(length*rate)),N=x.length
 const {sin,exp,min,max,abs,floor,PI}=Math,turn=2*PI/rate
 let seed=17317+variant*10331
 for(const s of name)seed=Math.imul(31,seed)+s.charCodeAt(0)|0
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 // Short noise envelopes. A pair of one-pole low passes produces a
 // band of grain at the impact, spray or friction frequencies.
 function wash(time,attack,decay,low,high,strength){
  const j=floor(time*rate),end=min(N-j,floor((attack+decay*6.6)*rate))
  const a=1-exp(-low*turn),b=1-exp(-high*turn)
  const step=exp(-1/(decay*rate)),rise=max(1,attack*rate)
  let l=0,h=0,v=strength
  for(let i=0;i<end;i++){
   const f=rand()+rand()-1
   l+=(f-l)*a;h+=(f-h)*b
   x[j+i]+=(h-l)*(i<rise?v*i/rise:v)
   if(i>=rise)v*=step
  }
 }
 // Damped impact modes and pressure chirps, never a tuned melody.
 function ring(time,from,to,decay,amount,attack=.001){
  const j=floor(time*rate),end=min(N-j,floor((attack+decay*7)*rate))
  const damping=exp(-1/(decay*rate)),drift=exp(-1.63/(decay*rate))
  const rise=max(1,attack*rate)
  let phase=0,bend=(from-to)*turn,v=amount
  for(let i=0;i<end;i++){
   phase+=to*turn+bend;bend*=drift
   x[j+i]+=sin(phase)*(i<rise?v*i/rise:v)
   if(i>=rise)v*=damping
  }
 }
 function drops(count,t,span,gain){
  for(let i=0;i<count;i++){
   const q=rand(),f=300+q*q*2640,at=t+span*rand()
   const level=gain*(.24+.76*rand())
   ring(at,f*.89,f*1.085,.005+.007*rand(),level*.68,.0017)
   wash(at,.002,.009,320,4100,level*1.12)
  }
 }
 function chips(count,t,span,frequency,life,strength){
  for(let i=0;i<count;i++){
   const age=rand(),at=t+span*age*age,f=frequency*(.57+rand()*.86)
   const g=strength*(.25+.75*rand())*(1-.63*age)
   wash(at,.0006,life*.28,f*.2,f*1.25,2*g)
   ring(at,f*1.055,f,life,g,.0006)
  }
 }
 function timber(time,s){
  wash(time,.0012,.018,130,5400,s*1.4)
  ring(time,334,277,.036,.39*s)
  ring(time,712,616,.023,.32*s)
  ring(time,143,103,.046,.45*s)
 }

 switch(name){
 case 'sit':
  wash(0,.023,.044,720,4900,.50)
  wash(.06,.042,.067,127,2100,.68)
  timber(.128,.43)
  wash(.24,.037,.063,310,1790,.42)
  break
 case 'step':
  wash(0,.014,.025,143,1420,1.73)
  ring(.009,189,83,.022,.35)
  chips(6,.039,.112,1350,.012,.078)
  break
 case 'leaves':
  for(let i=0;i<27;i++){
   const t=rand()*.286
   wash(t,.004+rand()*.013,.005+rand()*.027,1390,4000+rand()*5300,.142+rand()*.258)
  }
  wash(0,.089,.085,270,1200,.72)
  break
 case 'splash':
  ring(0,180,51,.086,.33,.009)
  wash(0,.014,.121,40,720,2.23)
  wash(.005,.027,.127,420,5730,.84)
  wash(.083,.079,.216,260,2500,1)
  drops(136,.036,.364,.083)
  drops(56,.382,.418,.054)
  break
 case 'swim':
  wash(0,.066,.126,65,920,2.89)
  wash(.044,.099,.089,223,3710,.8)
  drops(76,.083,.366,.14)
  ring(.135,148,214,.043,.081,.019)
  break
 case 'paddle':
  timber(.005,.22)
  wash(0,.056,.101,72,820,1.8)
  wash(.039,.11,.083,340,3370,.69)
  wash(.133,.027,.11,530,3200,.55)
  drops(74,.054,.31,.12)
  drops(21,.382,.209,.078)
  ring(.216,168,212,.042,.112,.014)
  break
 case 'wet':
  ring(0,134,84,.067,.29,.004)
  wash(0,.008,.06,75,1755,1.7)
  wash(.008,.029,.06,380,5780,.7)
  drops(49,.02,.282,.136)
  break
 case 'wood':
  timber(0,1)
  timber(.059,.79)
  timber(.163,.49)
  timber(.271,.217)
  chips(38,.013,.34,994,.017,.219)
  wash(.001,.001,.021,495,3747,1.52)
  wash(.065,.002,.064,130,762,1.39)
  break
 case 'glass':
  wash(0,.002,.047,1720,8100,1.07)
  chips(32,.001,.127,4493,.062,.171)
  chips(22,.114,.47,3322,.048,.126)
  chips(11,.337,.227,5540,.052,.09)
  break
 case 'metal':
  wash(0,.0007,.017,430,4800,1.04)
  ring(0,1805,1754,.159,.189)
  ring(0,587,565,.116,.262)
  ring(.003,259,244,.128,.302)
  ring(.008,3537,3471,.138,.197)
  ring(.009,2484,2470,.117,.139)
  wash(.014,.002,.037,400,4370,.81)
  chips(18,.008,.261,1725,.047,.15)
  ring(.091,224,199,.069,.191)
  break
 case 'stone':
  wash(0,.002,.058,31,538,3.1)
  wash(.005,.002,.051,320,3800,.88)
  ring(0,149,71,.063,.304)
  chips(28,.014,.295,712,.017,.241)
  for(let i=0;i<25;i++)wash(.062+rand()*.34,.002,.018,197,2240,.319+rand()*.38)
  chips(8,.316,.2,1041,.013,.103)
  break
 case 'ice':
  wash(0,.002,.024,580,5400,1.24)
  chips(19,.005,.177,3728,.027,.171)
  ring(.005,1677,1348,.049,.178)
  break

 case 'falcon':
  wash(0,.009,.046,155,2800,1.37)
  ring(0,801,87,.058,.423)
  wash(.013,.007,.083,61,772,2.34)
  chips(9,.068,.112,2468,.027,.077)
  wash(.108,.009,.074,1366,4533,.403)
  break
 case 'stream':
  wash(0,.003,.022,771,6216,.87)
  ring(.002,1094,265,.024,.406)
  wash(.001,.007,.031,101,1025,1.72)
  wash(.05,.004,.017,722,3520,.417)
  ring(.056,587,251,.015,.104)
  break
 case 'gale':
  wash(0,.034,.121,97,1476,1.39)
  wash(.047,.005,.086,527,5632,.53)
  ring(.031,331,52,.093,.423)
  for(let i=0;i<10;i++){
   const r=rand()
   wash(.05+r*.076,.005,.022,1780,5545,.38)
   ring(.051+r*.076,463+r*551,187+r*124,.037,.087)
  }
  chips(19,.09,.327,2834,.024,.066)
  break
 case 'aurora':
  ring(0,2385,327,.047,.298,.003)
  ring(.006,1762,179,.052,.257,.003)
  wash(0,.002,.044,966,4149,.434)
  wash(.005,.008,.041,122,1170,.831)
  break
 case 'halo':
  // Overlap each burst with the next one. Changing phase between
  // bursts prevents a hard gate when the release sound trails off.
  ring(0,464,181,.139,.218,.046)
  ring(.002,673,546,.151,.157,.043)
  wash(0,.051,.082,1093,3443,.61)
  wash(.019,.059,.094,171,1012,1.62)
  break
 }
 let peak=0
 for(let i=0;i<N;i++)peak=max(peak,abs(x[i]))
 const scale=.93/max(.1,peak)
 for(let i=0;i<N;i++)x[i]*=scale*min(1,(N-1-i)/(.021*rate))
 return x
}

// A continuous body of water. Wrap the head and tail over one
// second with equal-power crossfade so the low-pass has no seam.
function current(){
 const n=4*rate
 const p=new Float32Array(n+rate)
 let state=0x0591ff,l=0,h=0
 for(let i=0;i<p.length;i++){
  state=Math.imul(1664525,state)+1013904223|0
  const d=state/2147483648
  l+=.008*(d-l);h+=.09*(d-h)
  const wobble=.83+.17*Math.cos(.000164*i+2.4)+.09*Math.sin(.00057*i)
  p[i]=1.6*(h-l)*wobble
 }
 for(let i=0;i<rate;i++){
  const phase=Math.PI*.5*i/rate
  p[i]=p[i]*Math.sin(phase)+p[i+n]*Math.cos(phase)
 }
 return p.subarray(0,n)
}
export function interactionAudio({controls:c,camera}){
 const records=new Map(),recent=new Map(),voices=new Set()
 let previous=null,under=null
 function graph(){
  const out=c.audioBus?.()
  if(!out||out.context.state!=='running'||!c.volume)return null
  if(previous!==out.context){
   sound.stop()
   previous=out.context
   records.clear()
  }
  return out
 }
 function record(ctx,name,time,variant=0){
  const key=name+variant
  let data=records.get(key)
  if(!data){
   const pcm=name==='water'?current():samples(name,time,variant)
   data=ctx.createBuffer(1,pcm.length,rate)
   data.copyToChannel(pcm,0)
   records.set(key,data)
  }
  return data
 }
 function sound(name,position,level=1){
  if(c.paused)return
  const bus=graph()
  if(!bus||voices.size>=13)return
  const ctx=bus.context,t=ctx.currentTime
  if(t-(recent.get(name)??-1)<.046)return
  const {x,y,z}=position||c.player
  const dx=x-camera.position.x,dy=y-camera.position.y,dz=z-camera.position.z
  const [freq,duration,gain,jitter]=profiles[name]||profiles.ice
  const d=Math.hypot(dx,dy,dz),amp=level*gain/(1+.024*d*d)
  if(!Number.isFinite(amp)||amp<.00013)return
  const source=ctx.createBufferSource(),vol=ctx.createGain(),pan=ctx.createStereoPanner()
  const speed=1+jitter*(2*Math.random()-1),f=freq*speed,life=duration/speed
  source.buffer=record(ctx,profiles[name]?name:'ice',duration,Math.random()<.5?0:1)
  source.playbackRate.value=speed
  pan.pan.value=Math.max(-1,Math.min(1,(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))/Math.max(d,1)))
  vol.gain.value=amp
  source.connect(vol).connect(pan).connect(bus)
  source.onended=()=>{voices.delete(source);source.disconnect();vol.disconnect();pan.disconnect()}
  source.start(t)
  voices.add(source);recent.set(name,t)
 }
 function drain(){
  if(!under)return
  under.source.stop()
  under.source.disconnect();under.level.disconnect();under.filter.disconnect()
  under=null
 }
 sound.water=amount=>{
  if(!amount&&!under)return
  const bus=graph()
  if(!bus){drain();return}
  const ctx=bus.context
  if(!under){
   if(!amount)return
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
   source.buffer=record(ctx,'water')
   source.loop=true;filter.type='lowpass';filter.frequency.value=230;level.gain.value=0
   source.connect(filter).connect(level).connect(bus);source.start()
   under={level,source,filter,value:-1,changed:0}
  }
  if(Math.abs(under.value-amount)>.025||!amount&&under.value||amount>0&&!under.value){
   under.level.gain.setTargetAtTime(amount*.39,ctx.currentTime,.138)
   under.value=amount
   under.changed=ctx.currentTime
  }else if(!amount&&ctx.currentTime-under.changed>1.12)drain()
 }
 sound.stop=()=>{
  for(const item of voices)item.stop()
  voices.clear();recent.clear()
  drain()
 }
 return sound
}
