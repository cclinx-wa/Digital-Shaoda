// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 468ad77d3772893e
// Transient dampness, per active player. No skin texture is copied or
// modified. Water drips share the splash pool. A shoe mark is placed only
// after a real, near-horizontal support is found under both ends of the shoe.
import * as T from './three.module.js'
const {abs,atan2,max,min,hypot,random}=Math
const V=T.Vector3,clamp=x=>min(1,max(0,x))
const slots=16
function tread(scene){
 const g=new T.PlaneGeometry(.128,.292).rotateX(-Math.PI/2)
 const alpha=new T.InstancedBufferAttribute(new Float32Array(slots),1)
 g.setAttribute('imprint',alpha.setUsage(T.DynamicDrawUsage))
 const m=new T.ShaderMaterial({
  vertexShader:`
   attribute float imprint;
   varying float strength;
   varying vec2 tile;
   void main(){
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    tile=uv*2.-1.;
    strength=imprint;
   }`,
  fragmentShader:`
   varying float strength;
   varying vec2 tile;
   void main(){
    vec2 s=tile;
    if(strength<0.)s.x=-s.x;
    // Rounded toe, separated heel, shallow channels in the rubber.
    float rim=length((s-vec2(.038,.42))/vec2(.862,.531));
    float heel=length((s-vec2(.019,-.601))/vec2(.686,.336));
    float arch=length((s-vec2(.529,-.142))/vec2(.212,.421));
    float t=min(rim,min(heel,arch));
    float a=max(.012,fwidth(t));
    float edge=1.-smoothstep(.884-a,1.+a,t);
    float stepLine=sin((s.y-.084*abs(s.x))*51.);
    float stamp=(.866+.134*stepLine*(1.-smoothstep(.018,.087,fwidth(s.y))))*edge;
    if(stamp<.01)discard;
    gl_FragColor=vec4(.038,.065,.076,.54*stamp*abs(strength));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 })
 const mesh=new T.InstancedMesh(g,m,slots)
 mesh.name='出水 · 湿鞋印';mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=1
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
 const rows=Array.from({length:slots},()=>({mat:new T.Matrix4(),life:0}))
 let cursor=0
 function plant(x,y,z,yaw,scale,side,moisture){
  const r=rows[cursor++%slots]
  r.mat.makeRotationY(yaw).scale(new V(scale,1,scale)).setPosition(x,y,z)
  r.life=r.total=7.8+random()*3.1;r.amount=moisture*side
 }
 function animate(dt){
  let n=0
  for(const row of rows){
   if(row.life<=0||(row.life-=dt)<=0)continue
   mesh.setMatrixAt(n,row.mat)
   alpha.setX(n++,row.amount*clamp(row.life/(row.total*.67)))
  }
  if(n){mesh.instanceMatrix.needsUpdate=true;alpha.needsUpdate=true}
  mesh.visible=!!n;mesh.count=n
  return n
 }
 return {plant,animate}
}
export function createDampness(ctx,swim){
 const {scene,world,controls:c,players,motion}=ctx
 const upper=new V(),lower=new V(),left=new V(),right=new V(),a=new V(),b=new V(),emitter=new V()
 let fabric,marks,prints=0,drops=0,total=0,sole=0,period=0,foot=-1,dist=0
 let revision=world.revision,waterTime=0
 const last=new V(),soles=[left,right]
 function reset(){
  fabric?.value.set(0,0,0)
  fabric=null;sole=period=dist=prints=waterTime=0
  foot=-1;marks?.animate(12)
 }
 function pad(x,y,z){
  upper.set(x,y+.154,z);lower.set(x,y-.103,z)
  const h=world.cast(upper,lower,.001,'roof')
  if(h&&h.normal.y>.984&&!h.meta?.vehicle&&h.type!=='water')return h.point.y
  // Terrain under the grass is a height function, not an instanced slab.
  const level=world.ground(x,z,y)
  if(!ctx.water.where(x,z)&&abs(y-level)<.04&&!world.lost(x,z,level))return level+.003
  return NaN
 }
 function walk(actor,dt){
  const p=c.player
  const step=hypot(p.x-last.x,p.z-last.z)
  last.copy(p)
  if(step>.7||!c.grounded||c.photo||!ctx.onFootMode()||actor.root.visible===false){dist=0;return}
  dist+=step
  if(dist<.231||step<.0003)return
  const limbs=actor.limbs
  for(let j=0;j<2;j++)limbs[j].toe.getWorldPosition(soles[j])
  let i=left.y<right.y?0:1
  if(foot===i){
   if(dist<.55)return
   i=1-i
  }
  const f=limbs[i],tip=soles[i]
  if(tip.y-p.y>.117||tip.y-p.y<-.093)return
  f.foot.getWorldPosition(a)
  const u=tip.x-a.x,v=tip.z-a.z,d=hypot(u,v)
  if(d<.071)return
  b.copy(a).lerp(tip,.442)
  const x=b.x,z=b.z
  const y1=pad(x+.118*u/d,p.y,z+.118*v/d),y2=pad(x-.114*u/d,p.y,z-.114*v/d)
  dist=0
  if(!Number.isFinite(y1+y2)||abs(y1-y2)>.016||max(y1,y2)>tip.y+.056)return
  marks??=tread(scene)
  marks.plant(x,max(y1,y2)+.0034,z,atan2(-u,-v),actor.scale,f.side,sole)
  total++;foot=i
  if(sole>.56)ctx.sound('wet',p,.44*sole)
 }
 function update(dt,free){
  if(!swim.active&&!fabric&&!prints)return
  if(revision!==world.revision){revision=world.revision;marks?.animate(12);prints=0}
  if(marks&&prints)prints=marks.animate(dt)
  const actor=players?.character,material=actor?.figures?.[0]?.material.userData.soaked
  if(fabric!==material){
   fabric?.value.set(0,0,0)
   sole=waterTime=0;last.copy(c.player);fabric=swim.active?material:null
  }
  if(!fabric)return
  const value=fabric.value
  if(swim.active){
   const depth=swim.immersion,approach=min(1,dt*6.1)
   const wet=(a,b)=>max(a,a+(clamp(b)-a)*approach)
   value.x=wet(value.x,(depth+.88)*1.333)
   value.y=wet(value.y,(depth+.14)*1.83)
   value.z=wet(value.z,(depth-.325)*2.61)
   waterTime=min(4,waterTime+dt*value.x)
   sole=value.x;last.copy(c.player);foot=-1;dist=0
   return
  }
  value.x=max(0,value.x-dt/43);value.y=max(0,value.y-dt/32);value.z=max(0,value.z-dt/23)
  sole=max(0,sole-dt/8.2)
  if(waterTime>0){
   waterTime-=dt
   if((period-=dt)<=0){
    period=.047+random()*.087
    if(free&&actor.root.visible){
     const f=actor.limbs[drops%2]
     const source=random()<.51||value.y<.25?f.calf:f.hand
     source.getWorldPosition(emitter)
     if(emitter.y>c.player.y+.103){motion.drip(emitter,c.player.y);drops++}
    }
   }
  }
  if(sole>.082&&free)walk(actor,dt)
  else{last.copy(c.player);dist=0}
  if(marks&&prints===0)prints=marks.animate(0)
  if(!value.x&&!value.y&&!value.z)fabric=null
 }
 return {reset,update,get stats(){return {damp:fabric?.value.toArray()||[0,0,0],sole,drops,prints,total}}}
}
