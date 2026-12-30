// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f78ac9ce52943c83
// Use the placement and row heights that also generate the seats in Blender.
// A screening never changes the physics origin or the saved walking location.
import * as T from './three.module.js'
import plan from './hallplan.js'
const [cx,cz]=plan.origin
const stage=plan.stage,screen=stage.screen
// Front surface of the new inward-curved LED array. Leave enough space
// for its mesh chords, while keeping the image within the physical bezel.
const radius=screen.r-.022,screenH=screen.height-.046,arc=screenH*16/9/radius
const centre=screen.base+screen.height*.5,origin=cz-screen.offset
const moviePoint=(u,y)=>new T.Vector3(cx-radius*Math.sin(arc*(u-.5)),y,origin+radius*Math.cos(arc*(u-.5)))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function projection(scene,lighting,display){
 let session=null,revision=-1
 const central=plan.seats.filter(([x,,h])=>h>=2.32&&Math.abs(x)<=5.83)
 let seats=central
 function candidates(){
  if(display&&revision!==display.revision){
   seats=central.filter(display.available)
   revision=display.revision
  }
  return seats
 }
 function nearby(p){
  const x=p.x-cx,z=p.z-cz
  const [rx,ry]=stage.axes
  const edge=stage.nose+ry*(1-Math.sqrt(Math.max(0,1-(x/rx)**2)))
  if(z>=edge-.05&&Math.abs(x)<=stage.half+.031+stage.stair[0]*stage.stair[1])return false
  return p.y<7.03&&x*x+z*z<14.976**2&&z<9.161&&candidates().length>0
 }
 // Choose the nearest free viewing position in a middle block. Avoid the
 // first few rows where the entire screen is outside the playable lens.
 function reserve(p){
  let best=Infinity,seat=null
  for(const [x,n,h,a] of candidates()){
   const score=(p.x-cx-x)**2+(p.z-cz+n)**2+1.9*(p.y-h)**2+x*x*.086
   if(score<best){best=score;seat=[x,n,h,a]}
  }
  if(!seat)return null
  const [x,n,h,a]=seat,eye=new T.Vector3(cx+x-.061*Math.sin(a*Math.PI/180),h+1.246,cz-n+.061*Math.cos(a*Math.PI/180))
  const middle=origin+radius*(.5+.5*Math.cos(arc*.5))
  const dx=eye.x-cx,dz=eye.z-middle,length=Math.hypot(dx,dz)
  const yaw=Math.atan2(dx,dz),pitch=Math.atan2(centre-eye.y,length)
  const inv=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')).invert()
  let halfX=0,halfY=0
  for(let j=0;j<=24;j++)for(const h of [-.5,.5]){
   const d=moviePoint(j/24,centre+h*screenH).sub(eye).applyQuaternion(inv)
   halfX=Math.max(halfX,Math.abs(d.x/d.z))
   halfY=Math.max(halfY,Math.abs(d.y/d.z))
  }
  return {eye,yaw,pitch,length,halfX,halfY}
 }
 function stop(){
  if(!session)return
  const {video,map,panel}=session
  session=null
  video.onended=video.onerror=video.onloadeddata=null
  video.pause()
  scene.remove(panel)
  panel.material.dispose()
  panel.geometry.dispose()
  map.dispose()
  video.removeAttribute('src');video.load()
 }
 function watch(p,volume,finish){
  const chair=reserve(p)
  if(!chair||!nearby(p))return
  stop()
  const video=document.createElement('video')
  video.playsInline=true;video.disablePictureInPicture=true
  video.preload='none';video.volume=volume*.01
  const map=new T.VideoTexture(video)
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,fog:false,toneMapped:false})
  // Looking south, increasing U points towards negative world X. Reverse
  // the cylinder winding so lettering stays readable from the audience.
  const surface=new T.CylinderGeometry(radius,radius,screenH,80,1,true,-arc*.5,arc)
  surface.scale(-1,1,1)
  const panel=new T.Mesh(surface,material)
  panel.position.set(cx,centre,origin)
  panel.name='大讲堂 · 银幕'
  panel.visible=false
  scene.add(panel)
  const showing=session={video,map,panel,chair,held:false}
  video.onloadeddata=()=>{if(session===showing)panel.visible=true}
  video.onended=()=>{if(session===showing)finish(false)}
  video.onerror=()=>{if(session===showing)finish(true)}
  const play=()=>{
   if(session!==showing||showing.held||document.hidden)return
   video.play().catch(e=>{if(session===showing&&e.name!=='AbortError')finish(true)})
  }
  showing.play=play
  video.src='assets/hall-film.mp4'
  play()
  return chair
 }
 function toggle(){
  if(!session)return false
  session.held=!session.held
  if(session.held)session.video.pause()
  else session.play()
  return session.held
 }
 function suspend(frozen){
  if(!session)return
  if(frozen||session.held||document.hidden)session.video.pause()
  else session.play()
 }
 // Sample the actual film at low frequency, then interpolate the wall wash.
 // No compositor, remote light maps or punctual lights per video frame.
 const tint=new T.Color(.26,.34,.42)
 let sampleIn=0
 function light(dt){
  if(!lighting)return
  const l=lighting.value,screen=session?.panel.visible?1:0
  if(!screen&&l.w<.001){l.set(0,0,0,0);return}
  if(screen&&(sampleIn-=dt)<=0){
   sampleIn=.166
   const v=session.video
   if(v.readyState>=2){
    if(!session.patch){
     const c=document.createElement('canvas');c.width=8;c.height=6
     session.patch=c.getContext('2d',{willReadFrequently:true})
    }
    const g=session.patch
    g.drawImage(v,0,0,8,6)
    const pixels=g.getImageData(0,0,8,6).data
    let r=0,t=0,b=0
    for(let j=0;j<pixels.length;j+=4){
     r+=pixels[j];t+=pixels[j+1];b+=pixels[j+2]
    }
    const norm=1/(255*48)
    tint.setRGB(r*norm,t*norm,b*norm,T.SRGBColorSpace)
   }
  }
  const f=1-Math.exp(-dt*5.2)
  l.x+=f*(tint.r-l.x);l.y+=f*(tint.g-l.y);l.z+=f*(tint.b-l.z)
  l.w+=(screen-l.w)*(1-Math.exp(-dt*(screen?3.6:5.1)))
 }
 function sit(camera,yaw,pitch){
  const v=session.chair
  camera.position.copy(v.eye)
  const fit=Math.max(v.halfY/.786,v.halfX/(.863*camera.aspect))
  const fov=T.MathUtils.clamp(2*Math.atan(fit)*180/Math.PI,22,104)
  if(Math.abs(camera.fov-fov)>.001){camera.fov=fov;camera.updateProjectionMatrix()}
  // There is a seat-back directly behind the eye.
  return [v.yaw+T.MathUtils.clamp(wrap(yaw-v.yaw),-1.49,1.49),T.MathUtils.clamp(pitch,-1.16,1.33)]
 }
 function volume(value){if(session)session.video.volume=value*.01}
 return {watch,nearby,sit,light,stop,toggle,suspend,volume,get showing(){return session!==null}}
}
