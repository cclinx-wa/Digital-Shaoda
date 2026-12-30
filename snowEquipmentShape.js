// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | a438da18d6595bda
// Local +Y follows travel. The pearl is a pinched ellipsoid with a
// translucent frost seam and a moving, tapered volume of cold flame.
import * as T from './three.module.js'
const {sin,cos,PI,pow}=Math
function profile(){
 const points=[new T.Vector2(0,-.05)]
 for(let i=0;i<=24;i++){
  const t=i/24
  const y=-.049+.119*t
  const r=.0237*pow(sin(PI*(.034+t*.966)),.67)*(1.14-.63*t)
  points.push(new T.Vector2(r,y))
 }
 const g=new T.LatheGeometry(points,22)
 g.computeVertexNormals()
 return g
}
const bodyGeo=profile()
const enamel=new T.MeshStandardMaterial({color:0xb5c7ce,roughness:.29,metalness:.72,emissive:0x1b333a})
enamel.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 frostLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfrostLocal=position;')
 s.fragmentShader='varying vec3 frostLocal;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 vec3 grain=floor(frostLocal*1100.);
 float rime=fract(sin(dot(grain,vec3(31.54,75.74,503.12)))*5732.2);
 float cap=smoothstep(.019,.067,frostLocal.y+rime*.013);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,1.,1.),.39*cap+.27*smoothstep(.90,1.,rime));
 roughnessFactor+=.23*rime;`)
}
const seam=new T.MeshBasicMaterial({color:0x91f9ff,toneMapped:false})
const equator=new T.TorusGeometry(.021,.0016,6,28).rotateX(PI/2)
const flameBase=new T.CylinderGeometry(.019,.0002,.36,15,18,true).translate(0,-.18,0)
const vs=`
 uniform float seconds;
 varying float t,side;
 varying vec2 uv0;
 void main(){
  vec3 p=position;
  uv0=uv;t=1.-uv.y;
  float v=seconds*27.-t*18.;
  p.xz*=1.03+.19*sin(v+uv.x*12.566)+.16*sin(2.45*v+uv.x*6.283);
  p.xz+=.015*t*vec2(sin(v*.67),cos(v*.53));
  p.y*=1.+.116*sin(v*.83);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  side=max(.0,dot(normalize(-eye.xyz),normalize(normalMatrix*normal)));
  gl_Position=projectionMatrix*eye;
 }`
const fs=`
 uniform float seconds,halo;
 varying vec2 uv0;
 varying float t,side;
 void main(){
  float w=uv0.x*6.283;
  float v=t*35.-seconds*63.;
  float n=sin(3.*w+v)*.19+.16*sin(7.*w+.441*v)+.15*sin(w+v*1.167);
  float bright=smoothstep(.15,.98,side+.18*n-.14*t);
  float fade=(1.-smoothstep(.48+.32*n,1.,t))*(.94-.16*t);
  vec3 fire=mix(vec3(1.,.32,.037),vec3(1.,.864,.252),smoothstep(.05,.88,side+n*.71));
  vec3 blue=mix(vec3(.208,.794,1.),vec3(1.),smoothstep(.19,1.0,side));
  vec3 color=mix(fire,blue,bright);
  if(halo>.5)gl_FragColor=vec4(fire,.31*fade*side);
  else gl_FragColor=vec4(color,fade*(.79+.21*side));
 }`
export function crystalMaker(clock){
 const materials=[0,1].map(i=>new T.ShaderMaterial({
  uniforms:{seconds:clock,halo:{value:i}},vertexShader:vs,fragmentShader:fs,toneMapped:false,
  transparent:true,depthTest:true,depthWrite:false,blending:i?T.AdditiveBlending:T.NormalBlending
 }))
 return ()=>{
  const group=new T.Group(),pearl=new T.Mesh(bodyGeo,enamel),rim=new T.Mesh(equator,seam)
  rim.position.y=-.018
  group.add(pearl,rim)
  const plume=new T.Group()
  plume.position.y=-.041
  for(let i=0;i<2;i++){
   const layer=new T.Mesh(flameBase,materials[i])
   layer.renderOrder=i?151:152
   layer.scale.setScalar(i?2.06:1.18);layer.scale.y=i?1.08:1
   layer.frustumCulled=false
   plume.add(layer)
  }
  group.add(plume);group.visible=false
  return {group,plume}
 }
}
const seed=new T.OctahedronGeometry(1)
const scatter=new T.MeshStandardMaterial({vertexColors:false,color:0xd5f7ff,emissive:0x316b79,roughness:.147,metalness:.23})
export function createChips(group){
 const count=192,particles=Array.from({length:count},()=>({v:new T.Vector3(),p:new T.Vector3(),life:0,r:0})),node=new T.Object3D()
 const bank=new T.InstancedMesh(seed,scatter,count)
 bank.instanceMatrix.setUsage(T.DynamicDrawUsage)
 bank.visible=false;bank.frustumCulled=false;group.add(bank)
 let cursor=0
 function spray(p,n,size){
  for(let i=0;i<size;i++){
   const q=particles[cursor++%count],angle=Math.random()*PI*2
   q.life=.21+Math.random()*.63;q.r=.012+Math.random()*.023
   q.p.copy(p).addScaledVector(n,.017)
   q.v.set(sin(angle),Math.random()*1.95,cos(angle)).addScaledVector(n,.807+Math.random()*2.57)
  }
 }
 function update(dt){
  let i=0
  if(!cursor)return
  for(const part of particles){
   if(part.life<=0)continue
   part.life-=dt
   if(part.life<=0)continue
   part.v.y-=7.57*dt;part.p.addScaledVector(part.v,dt)
   node.position.copy(part.p)
   node.rotation.set(part.life*15.14,part.v.x+part.life*11.2,part.p.x)
   const k=part.r*Math.min(1,part.life*4.17)
   node.scale.set(k,.57*k,2.1*k);node.updateMatrix()
   bank.setMatrixAt(i++,node.matrix)
  }
  bank.count=i;bank.visible=i>0
  if(i)bank.instanceMatrix.needsUpdate=true
  else cursor=0
 }
 return {spray,update,reset(){bank.count=cursor=0;bank.visible=false;for(const p of particles)p.life=0},get count(){return bank.visible?bank.count:0}}
}
