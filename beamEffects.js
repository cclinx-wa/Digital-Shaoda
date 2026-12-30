// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | d1dafc4fca566d27
// All pulse bodies and the sustained beam are world-space geometry. Local
// Y is the segment axis. A shared shader shades the core and flowing rim.
import * as T from './three.module.js'
const Y=new T.Vector3(0,1,0)
const round=new T.CylinderGeometry(1,1,1,18,1,false)
const vertexShader=`
 varying vec2 f;
 varying vec3 v,n,axis;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  n=normalize(normalMatrix*normal);
  axis=normalize(modelViewMatrix[1].xyz);
  v=-p.xyz;
  f=uv;
  gl_Position=projectionMatrix*p;
 }`
const fragmentShader=`
 varying vec2 f;
 varying vec3 v,n,axis;
 uniform float seconds,life,span,halo,mode;
 void main(){
  vec3 dir=normalize(v);
  vec3 crossView=dir-dot(dir,axis)*axis;
  float cylindrical=dot(normalize(n),crossView/max(.00001,length(crossView)));
  // The caps use planar UVs. A uniform end face reads as a solid blue
  // disc when the camera lies just behind the in-flight pulse.
  bool face=abs(dot(normalize(n),axis))>.7;
  float radius=length(f-.5)*2.;
  float light=face?1.-smoothstep(.05,1.,radius):clamp(cylindrical,0.,1.);
  float z=f.y*span;
  float flow=sin(16.*z+6.2832*f.x-seconds*37.);
  float wave=sin(26.*z-12.5664*f.x-seconds*51.);
  float signal=.53+.21*flow+.108*wave+.15*sin(5.12*z-seconds*21.);
  float coverage=.28+.72*light;
  vec3 edge=mix(vec3(.096,.492,1.),vec3(.034,.859,.928),mode);
  if(halo>.5){
   float endFade=face?.71:mix(.19,1.,smoothstep(.0,.134,min(f.y,1.-f.y)*span));
   float w=pow(light,1.95)*(.26+.48*signal)*endFade;
   gl_FragColor=vec4(edge,life*w);
  }else{
   vec3 core=mix(edge,vec3(.943,1.,1.),smoothstep(.17,.87,light)+.15*signal);
   float tip=face?1.-smoothstep(.69,1.,radius):1.;
   gl_FragColor=vec4(core*1.39,life*(.74+.26*coverage)*tip);
  }
 }`
export function beamTube(group,clock,continuous){
 const span={value:0},life={value:1}
 const frame=new T.Group()
 const y=new T.Vector3()
 for(let i=0;i<2;i++){
  const m=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,
   vertexShader,fragmentShader,toneMapped:false,
   blending:i?T.AdditiveBlending:T.NormalBlending,uniforms:{
    span,life,seconds:clock,halo:{value:i},mode:{value:+continuous}}})
  const shell=new T.Mesh(round,m)
  shell.renderOrder=i?148:149
  shell.scale.set(i?3.83:1,1,i?3.83:1)
  frame.add(shell)
 }
 frame.visible=false
 group.add(frame)
 function set(a,b,opacity=1){
  const d=y.subVectors(b,a).length()
  if(d<.003){frame.visible=false;return}
  const r=continuous?.027:.047
  frame.position.lerpVectors(a,b,.5)
  frame.quaternion.setFromUnitVectors(Y,y.multiplyScalar(1/d))
  frame.scale.set(r,d,r)
  life.value=opacity;span.value=d
  frame.visible=true
 }
 return {set,fade(s){life.value=s;if(s<=.005)frame.visible=false},
  hide(){frame.visible=false},get visible(){return frame.visible}}
}
export function createBeam(group,clock){
 const tube=beamTube(group,clock,true)
 const cap=new T.Mesh(new T.IcosahedronGeometry(.081,1),
  new T.MeshBasicMaterial({color:0xdeffff,transparent:true,depthWrite:false,toneMapped:false}))
 cap.visible=false;cap.renderOrder=154;group.add(cap)
 const tip=new T.Vector3(),start=new T.Vector3()
 let physical=false,after=0,hitType=null
 function hold(a,b,hit){
  physical=true;after=.12;tip.copy(b);start.copy(a)
  tube.set(a,b)
  cap.visible=!!hit
  hitType=hit?.type
  if(hit){
   cap.position.copy(b).addScaledVector(hit.normal,.022)
   cap.scale.setScalar(.91+.12*Math.sin(clock.value*39.12))
   cap.material.opacity=1
  }
 }
 function stop(immediate=false){
  physical=false
  if(immediate){after=0;cap.visible=false;tube.hide();hitType=null}
 }
 function fade(dt){
  if(physical||after<=0)return
  after=Math.max(0,after-dt)
  const f=(after/.12)**2
  tube.fade(f);cap.material.opacity=f
  if(!after)cap.visible=false
 }
 return {hold,stop,fade,get active(){return physical},get data(){
  return {physical,visible:tube.visible,from:start.toArray(),end:tip.toArray(),hitType,after}
 }}
}
