// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 921aeb742be3dbcc
import * as T from './three.module.js'
// Equirectangular radiance skies. Smooth blending lets the clock traverse sunrise and evening without a hard cut.
export function atmosphere(scene,sky){
 const values={clear:{value:sky[0]},overcast:{value:sky[2]},evening:{value:sky[1]},sunAxis:{value:new T.Vector3()},time:{value:0},night:{value:0},dusk:{value:0},cloud:{value:0},mist:{value:new T.Color()}}
 const dome=new T.Mesh(new T.SphereGeometry(1,56,24),new T.ShaderMaterial({
  uniforms:values,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 vRay;
   void main(){vRay=position;
   vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   gl_Position=p.xyww;}`,
  fragmentShader:`varying vec3 vRay;
   uniform sampler2D clear,overcast,evening;
   uniform float time,night,dusk,cloud;
   uniform vec3 mist,sunAxis;
   void main(){
    vec3 d=normalize(vRay);
    vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5+time*.00029,asin(clamp(d.y,-1.,1.))*.31830989+.5);
    uv.y=clamp(uv.y,.511,.999);
    float horizon=exp(-max(.0,d.y)*4.2);
    float s=max(0.,dot(d,sunAxis));
    vec3 sky=texture2D(clear,vec2(fract(uv.x+.147),uv.y)).rgb*.72;
    vec3 amber=texture2D(evening,vec2(fract(uv.x+.395),uv.y)).rgb*.24;
    amber=amber*vec3(1.56,.812,.548)+vec3(.77,.157,.019)*horizon;
    amber=mix(amber,amber*vec3(.62,.73,1.41),smoothstep(.08,.43,d.y));
    sky=mix(sky,amber,dusk);
    sky+=mix(vec3(1.5,1.34,1.07),vec3(3.7,1.08,.29),dusk)*(.28*pow(s,14.)+.9*pow(s,420.)+7.*smoothstep(.99991,.99999,s));
    vec3 grey=texture2D(overcast,vec2(fract(uv.x+.283),uv.y)).rgb;
    sky=mix(sky,grey*.81,cloud);
    vec3 eveningSky=mix(amber,grey,cloud)*vec3(.008,.021,.055)+horizon*vec3(.015,.022,.041);
    sky=mix(sky,eveningSky,night);

    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    gl_FragColor.rgb=mix(mist,gl_FragColor.rgb,smoothstep(.016,.181,d.y));
    #include <colorspace_fragment>
   }`
 }))
 dome.name='绍兴 · 云天';dome.frustumCulled=false;dome.renderOrder=500
 scene.add(dome)
 return (t,dark,dusk,cloud,dir)=>{
  values.time.value=t;values.night.value=dark;values.dusk.value=dusk;values.cloud.value=cloud
  values.sunAxis.value.copy(dir);values.mist.value.copy(scene.fog.color)
 }
}
export function lighting(scene,kit){
 const points=Array.from({length:3},()=>{let p=new T.PointLight(0xffc481,0,14,1.85);scene.add(p);return p})
 const lamps=kit.lamps
 let tick=0,connected=-1,active=false,last=new T.Vector3(-1e6,-1e6,-1e6)
 return (camera,f,dt)=>{
  tick+=dt
  if(last.distanceToSquared(camera.position)>2||tick>.65||active!==(f>.01)||connected!==kit.parts?.powerRevision){
   connected=kit.parts?.powerRevision
   active=f>.01
   tick=0;last.copy(camera.position)
   let near=[]
   if(f>.01&&last.y<25){
    for(let i=0;i<lamps.length;i+=3){
     if(kit.parts?.unlit.has(i/3))continue
     let d=(lamps[i]-last.x)**2+(lamps[i+2]-last.z)**2
     if(d<34**2)near.push({i,d})
    }
    near.sort((a,b)=>a.d-b.d)
   }
   for(let j=0;j<points.length;j++){
    let p=points[j]
    if(!near[j]){p.userData.power=0;continue}
    let i=near[j].i
    // A recessed luminaire needs less output than a five-metre street lamp.
    const h=lamps[i+1]
    p.position.set(lamps[i],h-Math.min(.25,h*.076),lamps[i+2])
    p.userData.power=41*Math.min(1,(h/3.75)**2)
   }
  }
  for(const p of points)p.intensity=f*(p.userData.power||0)
 }
}
