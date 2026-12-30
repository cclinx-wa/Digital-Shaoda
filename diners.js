// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | fa6fd49faf9a7808
// Students at the two dining halls. The position is supplied by the chair
// generator. Both halls reuse a bounded pool since they cannot share a view.
const {abs,hypot}=Math
const clothes=[
 [0,0],[1,1],[2,0],[1,2],[2,1],[0,3],[0,1],[1,0],[2,3],[1,5],[0,2],
 [1,4],[0,2],[2,0],[2,3],[0,1],[1,5],[0,0],[2,1],[1,2]
]
import {mealHours} from './tableware.js'
function warm(m,night){
 const make=m.onBeforeCompile
 m.customProgramCacheKey=()=>'student-in-dining-hall'
 m.onBeforeCompile=p=>{
  make(p)
  p.uniforms.tableNight=night
  p.fragmentShader='uniform float tableNight;\n'+p.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(1.0,.942,.852)*(.142+.339*tableNight)*(.875+.125*dot(normal,vec3(.2,.8,.48)));
   #include <opaque_fragment>`)
 }
}
export function diners(kit){
 const cache=[],halls=[[],[]]
 const trays=kit.levels.filter(o=>o.tag?.startsWith('餐厅 · 餐盘')).map(({m,tag})=>({m,group:+tag.slice(-1),total:m.count}))
 for(const seat of kit.diningSeats||[])halls[+seat.west].push(seat)
 function enter(hall,seat){
  const {slot,x,y,z,yaw}=seat
  const sitter=cache[slot]??=kit.residents.spawn(kit.scene,...clothes[slot])
  if(!sitter.warmed){
   for(const m of sitter.figures){
    warm(m.material,kit.darkness)
    m.castShadow=false
   }
   sitter.root.name='餐厅 · 就餐'
   sitter.warmed=true
  }
  sitter.root.position.set(x,y,z)
  sitter.root.rotation.y=yaw
  sitter.hall=hall
  sitter.seat=seat
  sitter.last=-1
  return sitter
 }
 function tick(time,camera,quality,clock,manual){
  const {x,y,z}=camera.position
  const west=abs(z+517)<112&&abs(x-38)<116
  const south=abs(z-924)<116&&abs(x+41)<117
  const hall=west?1:0
  if(!west&&!south||y>17||y< -3){
   if(!active)return
   for(const a of cache)if(a)a.root.visible=false
   active=false
   return
  }
  const dinner=clock>16.8&&clock<19.6||clock>6.45&&clock<8.86||clock>10.69&&clock<13.75
  const after=clock<6.14||clock>20.25
  if(!active||current!==hall||manual){
   // Set the occupancy at approach, so a time-lapse never removes a
   // diner who is still in front of a player.
   hours=after?4:dinner?1:2
   for(const {m,group,total} of trays)m.count=(group&hours)?total:0
   if(current!==hall)for(const a of cache)if(a)a.root.visible=false
   current=hall
  }
  active=true
  const range=[28,36,46,58][quality]
  for(const s of halls[hall]){
   const {slot,depth,read}=s
   let a=cache[slot]
   const dist=hypot(x-s.x,y-s.y-1,z-s.z)
   if(!(hours&mealHours(slot))||kit.crowdSeatOpen?.(s)===false||dist>range||abs(y-s.y-1)>8.7){
    if(a)a.root.visible=false
    continue
   }
   if(!a||a.seat!==s)a=enter(hall,s)
   const close=dist<[5.4,7.4,11,15][quality]
   const interval=close?1/35:dist<17?1/10:1/3
   const rebuild=!a.root.visible||a.close!==close||a.quality!==quality
   a.root.visible=true
   a.lod(close?0:Math.max(dist*1.7,25),quality)
   if(!manual&&!rebuild&&time>=a.last&&time-a.last<interval)continue
   a.close=close;a.last=time;a.quality=quality
   a.seated(time,slot*5.641+hall*1.25,west?.798:.787,west?.451:.447,depth,read,slot===1||slot===5||slot===8||slot===12||slot===16)
  }
 }
 let active=false,current=-1,hours
 // Register one hidden diner before the two startup compile passes.
 // The display and water-reflection shaders then share the loading window.
 // This is a normal pool slot, reused by both halls on first approach.
 const seed=halls[0][0]||halls[1][0]
 if(seed)enter(+seed.west,seed).root.visible=false
 return {tick,cache,halls,trays}
}
