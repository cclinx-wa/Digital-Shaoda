// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 115c245c21eb5b4b
// Ambient stems are public-domain recordings. Sources, cuts and credits
// are under tools/ambience.json. This module does not open any input device.
const {floor,sin,cos,min,max,hypot}=Math
const loops=['park','rustle','shoreline','rainfall']
export function soundField(kit,groundData){
 // Index actual woody specimens before the close-range LOD hides slices.
 const layer=new Map(),cell=(x,z)=>floor(x/22)*2048+floor(z/22)
 let sites=0
 for(const {m,tag}of kit.levels){
  const name=m.material.name||''
  if(!(m.isInstancedMesh&&(tag==='treenear'&&['jacaranda_tree','tree_small_02'].includes(name)||
     tag==='broad'&&/(树皮|涂白)$/.test(name)||name==='湖岸柳干')))continue
  const a=m.instanceMatrix.array
  for(let j=0;j<a.length;j+=16){
   const x=a[j+12],z=a[j+14],y=a[j+13]+max(2.55,.529*a[j+5])
   const id=cell(x,z)
   if(!layer.has(id))layer.set(id,[])
   layer.get(id).push([x,y,z]);sites++
  }
 }
 const roof=groundData?.shelter.image.data
 const covered=(x,z,y)=>{
  const i=floor((x+590)*2),j=floor((z+880)*2)
  return +(i>=0&&i<2560&&j>=0&&j<4224&&roof&&roof[i+j*2560]*.25>y+1.84)||0
 }
 function surroundings({x,y,z}){
  let count=0
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const batch=layer.get(cell(x,z)+i*2048+j)
   if(batch)for(const [u,v,w] of batch){
    const r=(u-x)**2+(v-y)**2+(w-z)**2
    count+=max(0,1-r/400)**2/(1+.03*r)
   }
  }
  const trees=1-Math.exp(-.89*count)
  let shelter=0
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)shelter+=covered(x+.79*i,z+.79*j,y)
  return {trees,shelter:shelter/9}
 }
 return function bind(world){
  const sounds=new Map(),playing=new Map(),errors=[]
  let pending,ctx,destination,last=null
  function read(p,wx,night,phase=kit.airspeed.phase.value,strength=kit.airspeed.strength.value){
   const {x,y,z}=p,{trees,shelter}=surroundings(p)
   const distance=world.waterDistance(x,z)
   const water=max(0,1-hypot(distance,max(0,y-2.3))/28)**2
   // Track the large pressure waves in meadow.js. Low-pass smoothing in
   // Web Audio filters smaller eddies that the player would hear as clicks.
   const pulse=sin(x*.099+z*.062-phase*.622+.42*sin(z*.116-.414*phase))
   const gust=sin(x*.243+z*.121-phase*1.41+sin(z*.078-phase*.64))
   const breeze=(.81+.235*pulse+.15*gust)*strength
   const level=1/(1+max(0,y-12)*.026)
   const open=(1-.45*shelter)*level
   return {trees,shelter,water,breeze,distance,
    park:(.106+.024*breeze)*(night?.41:1)*open,
    rustle:trees*(.042+.259*breeze)*open*(wx===3?.58:1),
    shoreline:(wx===3?.091:.192)*water*open,
    rainfall:wx===2?.526*(1-.728*shelter)*max(.48,level):0,
    birdsong:night||wx===2||wx===3?0:(.05+.178*trees)*open}
  }
  function connect(key){
   // Starting a source with gain zero lets playback enter the loop at an
   // arbitrary phase, with no click after a long suspended browser tab.
   if(!destination||!sounds.has(key)||playing.has(key)||!loops.includes(key))return
   const src=ctx.createBufferSource(),node=ctx.createGain()
   src.buffer=sounds.get(key);src.loop=true
   node.gain.value=0
   src.connect(node);node.connect(destination)
   src.start(0,Math.random()*src.buffer.duration)
   playing.set(key,node)
  }
  function prepare(c){
   if(pending)return
   ctx=c
   pending=Promise.all([...loops,'birdsong','footfalls'].map(async key=>{
    try{
     const res=await fetch('./assets/'+key+'.ogg')
     if(!res.ok)throw Error('No local audio '+res.status)
     const buf=await ctx.decodeAudioData(await res.arrayBuffer())
     sounds.set(key,buf);connect(key)
    }catch(e){errors.push(key+': '+String(e))}
   }))
  }
  function activate(bus){
   destination=bus
   for(const k of loops)connect(k)
  }
  function mix(p,wx,night){
   last=read(p,wx,night)
   for(const [k,g] of playing)g.gain.setTargetAtTime(last[k],ctx.currentTime,k==='rustle'?.18:.387)
  }
  const feet={total:0,landing:0,left:0,right:0,stone:0,grass:0,wet:0,snow:0}
  const side=[-1,-1],kinds=['stone','grass','wet','snow']
  function step(p,wx,foot,speed,landed,crouch,road){
   const buf=sounds.get('footfalls')
   if(!destination||!buf)return
   const x=p.x,z=p.z,y=p.y
   const inside=covered(x,z,y)
   const grass=!road&&!!kit.canRoot?.(x,z,0)&&y<.17
   const kind=!inside&&wx===3?3:!inside&&wx===2?2:grass?1:0
   // Alternate feet and do not replay the same cut twice on the same side.
   const j=(side[foot]+1+floor(Math.random()*2))%3
   side[foot]=j
   const index=6*kind+2*j+foot
   const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
   src.buffer=buf
   const rate=(1+min(.135,.04*(speed-2)))*(.96+Math.random()*.082)
   src.playbackRate.value=landed?.922:rate
   pan.pan.value=landed?0:foot?-.125:.125
   const level=[.234,.163,.179,.128][kind]*(landed?1.31:1-.48*crouch)*(speed>3?1.12:1)
   const t=ctx.currentTime
   gain.gain.setValueAtTime(0,t)
   gain.gain.linearRampToValueAtTime(level,t+.008)
   gain.gain.setTargetAtTime(0,t+.225,.054)
   src.connect(gain);gain.connect(pan);pan.connect(destination)
   src.start(t,index*.5,.456)
   feet.total++;feet[kinds[kind]]++;feet[foot?'left':'right']++
   if(landed)feet.landing++
  }
  function sing(){
   const buf=sounds.get('birdsong')
   if(!destination||!buf||!last)return false
   if(last.birdsong<=.044)return true
   const src=ctx.createBufferSource(),node=ctx.createGain(),pan=ctx.createStereoPanner()
   src.buffer=buf
   const t=ctx.currentTime,d=1.786+Math.random()*2.511
   src.playbackRate.value=.859+Math.random()*.199
   pan.pan.value=Math.random()*1.66-.83
   node.gain.setValueAtTime(0,t)
   node.gain.linearRampToValueAtTime(last.birdsong,t+.266)
   node.gain.setValueAtTime(last.birdsong,t+d-.628)
   node.gain.linearRampToValueAtTime(0,t+d)
   src.connect(node);node.connect(pan);pan.connect(destination)
   src.start(t,Math.random()*(buf.duration-5));src.stop(t+d+.01)
   return true
  }
  return {read,prepare,activate,mix,sing,step,has:key=>playing.has(key),
   status:()=>({sites,feet:{...feet},errors,ready:[...sounds.keys()].sort(),seconds:Object.fromEntries([...sounds].map(([k,b])=>[k,b.duration])),
    playing:playing.size,gains:Object.fromEntries([...playing].map(([k,g])=>[k,g.gain.value])),ctx:ctx?.state,last})}
 }
}
