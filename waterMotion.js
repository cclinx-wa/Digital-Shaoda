// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 0efed323bb368547
// Add just the local impact field to the original reflective lake. All of the
// swan positions, the time uniform and their normal perturbation remain intact.
import * as T from './three.module.js'
const {sin,cos,min,max,PI,random,hypot}=Math
const limit=192
const wave=`
 if(sxWake.z>.001){
  vec2 shift=worldPosition.xz-sxWake.xy;
  if(dot(shift,shift)<225.){
   vec2 w=vec2(0.);
   for(int j=0;j<8;j++){
    vec4 tap=sxRings[j];
    vec2 r=worldPosition.xz-tap.xy;
    float distanceToEdge=length(r)-tap.z;
    float db=distanceToEdge*distanceToEdge;
    if(tap.w>.001 && db<.325){
     float envelope=1.-smoothstep(.002,.325,db);
     float arc=sin(distanceToEdge*28.);
     w+=tap.w*envelope*arc*r/max(.035,length(r));
     foamSwan+=.337*tap.w*envelope*max(.0,arc);
    }
   }
   if(sxTrack.w>.018){
    vec2 v=sxTrack.xy,u=vec2(v.y,-v.x);
    float x=-dot(shift,v),y=dot(shift,u);
    float behind=smoothstep(-2.7,1.7,x)*(1.-smoothstep(5.1,13.,x));
    // Intersecting capillary waves shed from the shoulders. Break the
    // bright crests into patches rather than drawing two solid stripes.
    float t=sxTrack.z;
    vec2 patchUV=worldPosition.xz;
    vec2 eddy=texture2D(normalSampler,patchUV*.138+vec2(.017,-.021)*t).xy-.5;
    vec2 froth=texture2D(normalSampler,patchUV*.471+eddy*.091-vec2(.051,.044)*t).xy-.5;
    float grain=clamp(5.7*froth.x+3.3*eddy.y,-1.45,1.45);
    float wobble=clamp(5.31*eddy.x+3.6*froth.y,-1.35,1.35);
    float df=abs(y)-.541-(x+1.78)*.272+.076*wobble;
    float strip=1.-smoothstep(.073,1.143,abs(df));
    float energy=smoothstep(.03,.869,sxTrack.w);
    float crest=cos(df*12.7+t*3.58+.54*grain)*strip;
    // Closest point of the recent stern track, including in turns.
    float trail=0.;
    for(int j=1;j<8;j++){
     vec4 p=sxStern[j-1],q=sxStern[j];
     vec2 line=q.xy-p.xy,r=patchUV-p.xy;
     float f=clamp(dot(r,line)/max(.0001,dot(line,line)),0.,1.);
     vec2 d=r-f*line;
     float width=.43+.113*(float(j-1)+f)+.085*wobble;
     float strength=mix(p.w,q.w,f);
     trail=max(trail,strength*(1.-smoothstep(.013,width*width,dot(d,d))));
    }
    float churn=clamp(.732*wobble+.5*grain,-1.,1.)*trail;
    w+=energy*(behind*(u*sign(y)+v*.272)*crest*1.09+v*churn*.74+u*trail*grain*.43);
    float curl=max(0.,crest)*smoothstep(-.421,.81,grain+.16*wobble);
    float foam=trail*smoothstep(-.315,1.18,wobble+.746*grain);
    foamSwan+=energy*(behind*.423*curl+.483*foam+.132*max(0.,churn));
   }
   surfaceNormal=normalize(surfaceNormal+vec3(w.x,0.,w.y)*.268);
  }
 }
 vec3 diffuseLight = vec3(0.0);`

export function createWaterMotion({scene,env,water,quality,renderer,kit}){
 const material=env.lake.material
 const wake=new T.Vector3(),track=new T.Vector4(0,0,0,0)
 const rings=Array.from({length:8},()=>new T.Vector4(0,0,0,0))
 const stern=Array.from({length:8},()=>new T.Vector4(0,0,0,0))
 const marker='vec3 diffuseLight = vec3(0.0);'
 if(material.fragmentShader.includes(marker)&&material.fragmentShader.includes('foamSwan')){
  const globals='uniform vec3 sxWake;uniform vec4 sxTrack;uniform vec4 sxRings[8];uniform vec4 sxStern[8];\n'
  Object.assign(material.uniforms,{sxWake:{value:wake},sxTrack:{value:track},sxRings:{value:rings},sxStern:{value:stern}})
  let source=globals+material.fragmentShader.replace(marker,wave)
  // The landscape rain patch runs before blackSwans and can consume
  // the outgoingLight placeholder. Include the existing foam sum once
  // in either shader variant, without removing the raindrop highlight.
  if(!/outgoingLight[^;]*foamSwan/.test(source)){
   source=source.replace(/gl_FragColor\s*=\s*vec4\(\s*outgoingLight\s*,/,`
    outgoingLight+=vec3(.86,.92,.94)*foamSwan*min(1.,sunColor.r);
    gl_FragColor=vec4(outgoingLight,`)
  }
  material.fragmentShader=source
  material.needsUpdate=true
 }
 const foam=/outgoingLight[^;]*foamSwan/.test(material.fragmentShader)
 const g=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage)
 const details=new T.BufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',xyz);g.setAttribute('details',details);g.setDrawRange(0,0)
 const points=new T.ShaderMaterial({
  uniforms:{px:{value:1},dark:kit.darkness},
  vertexShader:`
   uniform float px;
   attribute vec3 details;
   varying vec2 look;
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(px*details.x*projectionMatrix[1][1]/max(.14,-v.z),1.,52.);
    look=details.yz;
   }`,
  fragmentShader:`
   uniform float dark;
   varying vec2 look;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float k=dot(q,q);
    if(k>1.)discard;
    float spec=1.-smoothstep(.08,.42,distance(q,vec2(-.31,-.49)));
    float film=smoothstep(.09,.69,k)*(1.-smoothstep(.68,1.,k));
    vec3 c=mix(vec3(.45,.69,.64),vec3(.94,.99,1.),spec+.47*film);
    float a=mix((1.-k)*.74,.053+.62*film,look.y);
    gl_FragColor=vec4((c+spec*.51)*(1.-.71*dark),look.x*(a+spec*.41));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  depthWrite:false,transparent:true
 })
 const drops=new T.Points(g,points)
 drops.name='划水 · 水滴与气泡';drops.visible=false;drops.frustumCulled=false;drops.renderOrder=5
 scene.add(drops)
 const pool=new T.Group()
 pool.name='短池 · 入水纹';pool.visible=false;scene.add(pool)
 const rim=new T.RingGeometry(.939,1,56).rotateX(-PI/2)
 const marks=rings.map(()=>{
  const mesh=new T.Mesh(rim,new T.MeshBasicMaterial({color:0xc5faff,transparent:true,depthWrite:false,side:T.DoubleSide}))
  mesh.visible=false;mesh.renderOrder=3;pool.add(mesh)
  return mesh
 })
 const particles=Array.from({length:limit},()=>({time:0}))
 let cursor=0,at=0,n=0,last=0,peak=0
 function touch(x,z,amp=.45){
  const idx=at++%rings.length
  rings[idx].set(x,z,.071,amp)
  const area=water.where(x,z),m=marks[idx]
  m.visible=!!area?.pool
  if(m.visible)m.position.set(x,area.level+.012,z)
  if(track.w<.014)wake.set(x,z,1)
  else wake.z=1
 }
 function emit(p,count,strength=1,bubble=false,vx=0,vz=0){
  const total=Math.ceil(count*[.38,.65,1,1][quality()])
  for(let i=0;i<total;i++){
   const k=particles[cursor++%limit],a=2*PI*random(),r=random()*.134
   const speed=bubble?.16:(.353+random()*1.41)*strength
   k.x=p.x+r*sin(a);k.y=p.y+.012+random()*.038;k.z=p.z+r*cos(a)
   k.vx=vx+sin(a)*speed;k.vz=vz+cos(a)*speed
   k.vy=bubble?.33+.278*random():(.735+random()*2.99)*strength
   k.life=k.time=bubble?2.67:.46+random()*.488
   k.size=bubble?.005+random()**2*.019:(.007+.018*random())*min(1.4,strength+.14)
   k.bubble=bubble;k.floor=null
  }
  last=3
 }
 function drip(p,ground){
  const k=particles[cursor++%limit]
  k.x=p.x+(random()-.5)*.072;k.y=p.y;k.z=p.z+(random()-.5)*.085
  k.vx=(random()-.5)*.19;k.vy=-.12;k.vz=(random()-.5)*.19
  k.bubble=false;k.floor=ground+.036;k.life=k.time=.67;k.size=.004+random()*.0043
  last=max(last,1)
 }
 function splash(p,strength=1,count=32,vx=0,vz=0){
  touch(p.x,p.z,strength)
  emit(p,count,strength,false,vx,vz)
 }
 function trail(x,z,ux,uz,speed){
  wake.set(x,z,1)
  const X=x-4.12*ux,Z=z-4.12*uz,d=hypot(stern[1].x-X,stern[1].y-Z)
  if(track.w<.016||d>3.5){
   for(const a of stern)a.set(X,Z,0,0)
  }else if(d>1.034){
   for(let j=stern.length-1;j>0;j--)stern[j].copy(stern[j-1])
  }
  track.set(ux,uz,kit.clock.value,min(1,Math.abs(speed)/3.3))
  stern[0].set(X,Z,0,track.w)
 }
 function update(dt){
  if(!wake.z&&!last)return
  wake.z=max(0,wake.z-dt*.571)
  track.w=max(0,track.w-dt*.55)
  for(const s of stern)s.w=max(0,s.w-dt*.421)
  pool.visible=false
  for(let i=0;i<rings.length;i++){
   const tap=rings[i]
   if(tap.w<=.001)continue
   tap.z+=dt*(1.62-.24*tap.z);tap.w*=Math.exp(-dt*1.97)
   const m=marks[i]
   if(m.visible){
    const a=water.shore(tap.x,tap.y,tap.z)
    m.visible=tap.w>.012&&!a
    m.scale.setScalar(tap.z);m.material.opacity=.61*tap.w;pool.visible||=m.visible
   }
  }
  last=max(0,last-dt)
  let i=0
  for(const k of particles){
   if(k.time<=0||(k.time-=dt)<=0)continue
   const surface=k.floor??water.surface(k.x,k.z,kit.clock.value)
   k.vy+=dt*(k.bubble?.24:-9.81)
   k.x+=k.vx*dt;k.y+=k.vy*dt;k.z+=k.vz*dt
   if(k.bubble?k.y>surface-.01:k.y<surface-.034){k.time=0;continue}
   xyz.setXYZ(i,k.x,k.y,k.z)
   details.setXYZ(i,k.size,min(1,k.time*6),+k.bubble)
   i++
  }
  n=i;peak=max(n,peak)
  g.setDrawRange(0,n);drops.visible=n>0
  if(n){xyz.needsUpdate=details.needsUpdate=true;points.uniforms.px.value=renderer.domElement.height}
 }
 function reset(){
  for(const p of particles)p.time=0
  for(const t of rings)t.w=0
  for(const p of stern)p.w=0
  for(const m of marks)m.visible=false
  drops.visible=pool.visible=false;track.w=wake.z=last=n=0
 }
 return {splash,touch,trail,drip,update,reset,bubbles:(p,n,vx=0,vz=0)=>emit(p,n,1,true,vx,vz),
  get stats(){return {n,peak,wakes:at,capacity:limit,swans:!!material.uniforms.flows,wake:!!material.uniforms.sxWake,foam:!!foam,trail:track.w}}}
}
