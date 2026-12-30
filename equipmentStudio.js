// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f7a01773cee8eb4a
// A scissored inspection stage in the campus renderer, drawn only while the
// game is paused. It owns no RAF, second canvas or equipment textures.
import * as T from './three.module.js'
import {catalogue,equipmentAsset,instantiate} from './equipmentModels.js'
const {min,max,exp,tan,PI}=Math
const limit=(x,a,b)=>min(b,max(a,x))
export function createStudio({renderer,scene},port,report){
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.018,14)
 const holder=new T.Group(),vp=new T.Vector4(),sc=new T.Vector4(),size=new T.Vector2()
 const background=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`varying vec2 p;
   void main(){p=uv-.5;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 p;
   void main(){
    vec2 t=vec2(p.x,p.y*.8);
    float r=length(t*vec2(1.12,1.54));
    vec3 ice=mix(vec3(.958,.982,.973),vec3(.652,.777,.815),smoothstep(.045,.8,r));
    ice+=.038*(p.y-.54*p.x);
    vec2 v=abs(fract(p*vec2(60.,42.))-.5);
    float grid=1.-smoothstep(.025,.065,length(v));
    ice+=.095*grid*smoothstep(.12,.5,r);
    vec2 foot=vec2(t.x*3.5,(p.y+.31)*24.);
    ice*=1.-.14*exp(-dot(foot,foot));
    gl_FragColor=vec4(ice,1.);
   }`
 }))
 background.frustumCulled=false;background.renderOrder=-99
 stage.add(holder,background,new T.HemisphereLight(0xe6f7ff,0xa7bcc1,1.56))
 for(const [color,energy,x,y,z]of [[0xfff8ea,2.74,2,4,2],[0xd8f7ff,2.86,-2.6,2,-3],[0xd7e3ff,.86,1,-2,1.7]]){
  const lamp=new T.DirectionalLight(color,energy)
  lamp.position.set(x,y,z);stage.add(lamp)
 }
 let view=null,serial=0,yaw,pitch,zoom,to,rate,last=0,time=0,radius=1,auto=0,frame=0
 const touches=new Map()
 function home(){yaw=-1.924;pitch=.196;zoom=to=1;rate=0;auto=1;last=time}
 function clear(){
  serial++;touches.clear();view?.dispose();view=null
 }
 async function inspect(index){
  clear();home()
  const request=serial
  report('载入三维模型…')
  try{
   const source=await equipmentAsset(index)
   if(request!==serial)return
   view=instantiate(source,catalogue[index])
   const bounds=new T.Box3().setFromObject(view.group)
   bounds.getCenter(view.group.position).negate()
   radius=bounds.getSize(new T.Vector3()).length()*.5
   holder.add(view.group)
   report('')
  }catch(error){
   if(request===serial){report('模型未载入，请重新选择');console.error('三维预览',error)}
  }
 }
 const span=()=>{
  const [a,b]=touches.values()
  return a&&b?Math.hypot(b.x-a.x,b.y-a.y):0
 }
 function magnify(ratio){to=limit(to*ratio,.64,2.49);auto=0;last=time}
 port.onwheel=e=>{e.preventDefault();magnify(exp(-.00137*e.deltaY))}
 port.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();port.setPointerCapture(e.pointerId)
  auto=rate=0
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp})
 }
 port.onpointermove=e=>{
  const p=touches.get(e.pointerId)
  if(!p)return
  const d=span(),dx=e.clientX-p.x,dy=e.clientY-p.y,dt=e.timeStamp-p.t
  p.x=e.clientX;p.y=e.clientY;p.t=e.timeStamp;last=time
  if(touches.size>1){
   if(d>1)magnify(span()/d)
  }else{
   yaw+=dx*.009;pitch=limit(pitch+dy*.008,-1.42,1.42)
   rate=limit(dx*4.81/max(9,dt),-2.1,2.1)
  }
 }
 port.onlostpointercapture=port.onpointercancel=port.onpointerup=e=>touches.delete(e.pointerId)
 port.ondblclick=home
 function draw(dt){
  time+=min(.07,dt)
  if(!touches.size){
   rate*=exp(-dt*5.4)
   yaw+=dt*(rate+(auto&&time-last>1.22?.157:0))
  }
  zoom+=(to-zoom)*(1-exp(-dt*18))
  const b=port.getBoundingClientRect(),r=renderer.domElement.getBoundingClientRect()
  if(b.width<1||b.height<1||!r.width||!r.height)return
  const aspect=b.width/b.height
  camera.aspect=aspect;camera.updateProjectionMatrix()
  const half=max(.718,1.333/aspect)
  camera.position.z=radius*half/(zoom*tan(camera.fov*PI/360))+.109
  holder.rotation.set(pitch,yaw,.039,'XYZ')
  if(view){
   const beat=time%2.9
   view.motion({time,charge:Math.pow(.5-.5*Math.cos(beat*PI*2/2.9),2),kick:exp(-beat*6),
    flow:.77,count:1+Math.floor(time/2.9),phase:(time*.76)%1,spin:time*1.49})
  }
  stage.environment=scene.environment
  stage.environmentIntensity=.82
  renderer.getSize(size)
  const x=Math.floor((b.left-r.left)*size.x/r.width),y=Math.floor((r.bottom-b.bottom)*size.y/r.height)
  const w=Math.ceil(b.width*size.x/r.width)+1,h=Math.ceil(b.height*size.y/r.height)+1
  const target=renderer.getRenderTarget(),clip=renderer.getScissorTest(),exposure=renderer.toneMappingExposure
  const clear=renderer.autoClear,need=renderer.shadowMap.needsUpdate
  renderer.getViewport(vp);renderer.getScissor(sc)
  try{
   renderer.setRenderTarget(null)
   renderer.setScissorTest(true)
   renderer.setScissor(x,y,w,h);renderer.setViewport(x,y,w,h)
   renderer.toneMappingExposure=1.047;renderer.autoClear=true
   renderer.shadowMap.needsUpdate=false
   renderer.render(stage,camera)
   frame++
  }finally{
   renderer.setRenderTarget(target)
   renderer.setScissor(sc);renderer.setScissorTest(clip);renderer.setViewport(vp)
   renderer.toneMappingExposure=exposure;renderer.autoClear=clear;renderer.shadowMap.needsUpdate=need
  }
 }
 return {draw,home,magnify,inspect,clear,turn(d){auto=rate=0;yaw+=d},
  get data(){return {frame,yaw,pitch,zoom,asset:view?.def.id}}}
}
