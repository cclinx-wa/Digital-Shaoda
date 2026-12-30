// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | b6213a673aff7a98
// Authoring identity travels with the stored transform through the LOD
// permutation. It never depends on the current distance or visible prefix.
// Only compound street fixtures need this sparse secondary relationship.
export function createInventory(obstacles,lamps){
 const records=[],layers=new WeakMap(),proxies=new WeakMap(),kinds={},lotCounts={}
 let active=null,powerRevision=0
 const unlit=new Set()
 function light(i,on){
  if(on)unlit.delete(i)
  else unlit.add(i)
  powerRevision++
 }
 function begin(type,x,z,yaw=0,source='landscape',lot=false){
  if(active)throw Error('Overlapping fixture '+type)
  kinds[type]=(kinds[type]||0)+1
  // Keep the existing street, bus-stop and courtyard keys stable. Further
  // parking rows have a separate key space but contribute to the same totals.
  const prev=lotCounts[type]||0
  const key=lot?'lot-'+(lotCounts[type]=prev+1):kinds[type]-prev
  active={id:source+'/'+type+'/'+key,source,type,x,z,yaw,lot,members:[],
   first:obstacles.length,light:type==='lamp'?lamps.length/3:-1,damaged:false,section:null}
 }
 function parked(frame,source,type='cycle',u=0,v=0,angle=0){
  begin(type,...frame.p(u,v),frame.a+angle,source,true)
 }
 function cargo(){
  if(active?.lot&&active.type==='cycle')active.cargo=true
 }
 function stage(page,i,q){
  if(!active)return
  const {members,type}=active
  const visual=q.tag==='noshadow'&&q.surface.transparent&&q.surface.depthWrite===false
  // Bicycle parking slabs and bay lines belong to the ground.
  const carried=!!active.cargo&&!visual
  if(type==='cycle'&&members.length&&!visual&&!carried)return
  const num=members.length
  const kind=visual?'shade':type==='bench'&&num>=4?'wood':
   (type==='lamp'||type==='signal')&&q.surface.emissive?.getHex()?'glass':'metal'
  const item={id:active.id+'/'+num,group:active,num,kind,visual,branch:active.section}
  if(carried)item.carried=true
  members.push(item);(page.labels??=[])[i]=item
 }
 function assign(page,j,m,n){
  const item=page.labels?.[j]
  if(!item)return
  let layer=layers.get(m)
  if(!layer){layer=new Map();layers.set(m,layer)}
  item.m=m;item.n=n;layer.set(n,item)
 }
 function end(bench=null){
  if(!active)return
  const group=active
  for(let i=group.first;i<obstacles.length;i++)proxies.set(obstacles[i],group)
  group.discs=obstacles.length-group.first
  group.lights=group.light<0?0:lamps.length/3-group.light
  group.bench=bench
  records.push(group);active=null
 }
 function attach(meta){
  const refs=layers.get(meta.m)
  if(!refs)return
  for(const item of refs.values()){
   item.meta=meta
   if(!item.visual&&!item.carried&&(item.group.type==='car'||item.group.type==='cycle'))
    (meta.parked??=new Map()).set(item.n,item.group)
  }
 }
 function section(index){if(active)active.section=index}
 return {begin,end,parked,cargo,section,stage,assign,attach,records,kinds,light,unlit,get powerRevision(){return powerRevision},get capturing(){return !!active},
  at:(meta,n)=>layers.get(meta.m)?.get(n),proxy:o=>proxies.get(o)}
}
