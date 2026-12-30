// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | a8391790e02ad96a
// Runtime bindings to the original metre-scaled equipment set.
// Display models share immutable meshes and textures. Only animated
// materials, transform nodes and glow intensities are instance local.
import {GLTFLoader} from './GLTFLoader.js'
const {max,min,abs,sin}=Math
export const catalogue=[
 {id:'falcon',name:'霜隼',tag:'单枚凝晶',use:'轻按释放一枚银灰雪晶。按住 Z 拉近视野。',design:'陶瓷长脊 · 雾蓝冷凝窗',accent:'#8eceff',
  lean:[.23,-.12],hold:[.111,.349,.238,-.018],tail:.19,rate:.79,cost:.165,heat:.184,recover:.154,speed:44,range:115},
 {id:'stream',name:'流雪',tag:'双槽连发',use:'按住连续释放。松开让双侧鳍片冷却。',design:'偏置双通道 · 薄荷绿',accent:'#65e8c5',
  lean:[.28,-.24],hold:[.146,.321,.257,.098],tail:.106,rate:.128,cost:.043,heat:.055,recover:.221,speed:34,range:78},
 {id:'gale',name:'雪岚',tag:'蓄力扩散',use:'按住收拢晶片，松开发出七枚散开的冰雪球。',design:'八瓣凝晶环 · 暮紫',accent:'#c4aeff',
  lean:[.12,-.16],hold:[.148,.308,.294,-.141],tail:.133,rate:.92,cost:.241,heat:.266,recover:.143,speed:27,range:42},
 {id:'aurora',name:'极光',tag:'分段光脉冲',use:'按住依次点亮导光槽，每一束脉冲独立前进。',design:'五节导光槽 · 冰蓝',accent:'#82e3ff',
  lean:[.20,.11],hold:[.099,.337,.253,.028],tail:.145,rate:.162,cost:.053,heat:.058,recover:.191,speed:39,range:97},
 {id:'halo',name:'寒光',tag:'持续光束',use:'按住连接光束，移动视角划过物体。松开立即停止作用。',design:'悬浮双冷环 · 青金',accent:'#6de7f7',
  lean:[.19,.26],hold:[.152,.320,.288,-.086],tail:.128,rate:0,cost:.215,heat:.297,recover:.203,speed:0,range:83}
]
export const rootPath='./assets/equipment/'
const cache=new Map(),records=new WeakMap()
// A one second grace period lets the deck hand its asset to the player.
// Stale requests may populate this private cache, never the scene graph.
function collect(entry){
 clearTimeout(entry.expiry)
 entry.expiry=setTimeout(()=>{
  if(entry.live||!entry.source||cache.get(entry.file)!==entry)return
  cache.delete(entry.file)
  const owned=new Set()
  entry.source.traverse(m=>{
   if(!m.isMesh)return
   owned.add(m.geometry);owned.add(m.material)
   for(const v of Object.values(m.material))if(v?.isTexture)owned.add(v)
  })
  for(const item of owned){
   item.dispose()
   if(item.isTexture&&item.image?.close)item.image.close()
  }
 },1060)
}
const names=['RightGrip','LeftGrip','Sight','Muzzle']
export function equipmentAsset(index,low=false){
 const def=catalogue[index],file=def.id+(low?'-low':'')+'.glb'
 if(!cache.has(file)){
  const record={file,live:0,expiry:0}
  const load=new GLTFLoader().loadAsync(rootPath+file).then(({scene})=>{
   for(const name of names)if(!scene.getObjectByName(name))throw Error(file+' / missing '+name)
   scene.traverse(m=>{
    if(!m.isMesh)return
    m.castShadow=m.material.name!=='Optic';m.receiveShadow=true
   })
   records.set(scene,record);record.source=scene;collect(record)
   return scene
  }).catch(error=>{cache.delete(file);throw error})
  record.promise=load;cache.set(file,record)
 }
 return cache.get(file).promise
}
export function instantiate(source,def){
 const record=records.get(source)
 if(record){record.live++;clearTimeout(record.expiry)}
 let freed=false
 const group=source.clone(true),parts=new Map(),glow=new Map()
 const nodes=Object.fromEntries(names.map(n=>[n,group.getObjectByName(n)]))
 const anim=/^(CoolingPlate|FinLeft|FinRight|Petal\d|RingOuter|RingInner)$/
 group.traverse(o=>{
  if(anim.test(o.name))parts.set(o.name,{o,origin:o.position.clone(),angle:o.rotation.z})
  const m=o.material
  if(!m||!(/^(Glow|PulseLight\d)$/.test(m.name)))return
  if(!glow.has(m.name))glow.set(m.name,{m:m.clone(),base:m.emissiveIntensity})
  o.material=glow.get(m.name).m
 })
 group.name=def.name+' · '+def.tag
 function motion({time=0,kick=0,heat=0,charge=0,energy=1,count=0,flow=0,phase=0,spin=0}){
  for(const [name,{o,origin,angle}]of parts){
   if(name==='CoolingPlate')o.position.y=origin.y+.009*max(kick,heat*.24)
   if(name==='FinLeft'||name==='FinRight'){
    const lead=(count%2===1)===(name==='FinLeft')
    o.position.z=origin.z+.012*(lead?kick:heat*.21)
   }
   if(name.startsWith('Petal')){
    const i=+name.slice(-1),t=min(1,max(0,charge*1.55-i*.077))
    const k=1-.15*t*t*(3-2*t)
    o.position.set(origin.x*k,.114+(origin.y-.114)*k,origin.z)
   }
   if(name.startsWith('Ring'))o.rotation.z=angle+spin*(name==='RingInner'?-1.42:1)
  }
  for(const [name,{m,base}]of glow){
   const i=+name.slice(-1)
   if(name==='Glow')m.emissiveIntensity=base*(.36+.58*energy+.13*sin(time*2.25)+.75*charge+1.1*kick+1.61*flow)
   else{
    const x=abs(i-phase*5)
    m.emissiveIntensity=base*(.38+.07*sin(time*4-i)+energy*.33+max(0,1-min(x,5-x)*.87)*(.46+2.5*flow))
   }
  }
 }
 return {group,nodes,motion,def,dispose(){
  if(freed)return
  freed=true
  group.removeFromParent()
  if(record&&!--record.live)collect(record)
  for(const {m}of glow.values())m.dispose()
 }}
}
