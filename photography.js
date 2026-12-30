// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 32a56cd8975f0b09
// A multisampled display pass, contact shadows and two small glow buffers.
// Reuse display depth for focus and occlusion. No second scene render.
import * as T from './three.module.js'
export function lens(renderer){
 let buffer=null,low=null,soft=null,contact=null,w=0,h=0
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const unit=new T.PlaneGeometry(2,2)
 const canvas=renderer.domElement
 function material(f,u){
  return new T.ShaderMaterial({
   depthTest:false,depthWrite:false,toneMapped:false,uniforms:u,
   vertexShader:'varying vec2 tex; void main(){tex=uv; gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 tex; uniform sampler2D frame; uniform vec2 stepUV;\n'+f
  })
 }
 const quad=new T.Mesh(unit);quad.frustumCulled=false
 const alone=new T.Scene();alone.add(quad)
 const frame={value:null},glare={value:null},power={value:0},dusk={value:0}
 const texel={value:new T.Vector2()},blurStep={value:new T.Vector2()},source={value:null}
 const bright=material(`
  vec3 sampleLight(vec2 p){
   vec3 c=texture2D(frame,p).rgb;
   float peak=max(max(c.r,c.g),c.b);
   float t=dot(c,vec3(.3,.6,.1));
   return c*smoothstep(.68,.96,mix(t,peak,.38))*smoothstep(.4,.82,t);
  }
  void main(){
   vec2 s=stepUV*1.7;
   vec3 c=sampleLight(tex)+sampleLight(tex+s)+sampleLight(tex-s)+sampleLight(tex+vec2(s.x,-s.y))+sampleLight(tex+vec2(-s.x,s.y));
   gl_FragColor=vec4(c*.2,1.);
  }`,{frame,stepUV:texel})
 const blur=material(`void main(){
   vec3 c=texture2D(frame,tex).rgb*.227027;
   c+=(texture2D(frame,tex+1.384615*stepUV).rgb+texture2D(frame,tex-1.384615*stepUV).rgb)*.316216;
   c+=(texture2D(frame,tex+3.230769*stepUV).rgb+texture2D(frame,tex-3.230769*stepUV).rgb)*.07027;
   gl_FragColor=vec4(c,1.);
  }`,{frame:source,stepUV:blurStep})
 // Half-resolution screen-space contact shadows. The closest horizontal and
 // vertical neighbours avoid exaggerated creases at building silhouettes.
 const depth={value:null},occ={value:null},volume={value:new T.Vector4()},plane={value:new T.Vector2()}
 const common=`
   uniform highp sampler2D zBuffer;
   uniform vec4 frustum;
   float depthAt(vec2 p){
     float d=textureLod(zBuffer,p,0.).x;
     return frustum.x/(1.-min(.999999,d)*frustum.y);
   }
   vec3 pointAt(vec2 p){
     return vec3((p*2.-1.)*frustum.zw,1.)*depthAt(p);
   }
 `
 const edges=material(common+`
   void main(){
     vec2 uv=(floor(tex/stepUV)+.5)*stepUV;
     vec3 pos=pointAt(uv);
     if(pos.z>121.){gl_FragColor=vec4(1.);return;}
     vec2 i=vec2(stepUV.x,0.),j=vec2(0.,stepUV.y);
     vec3 p=pointAt(uv+i)-pos,q=pos-pointAt(uv-i);
     vec3 X=abs(p.z)<abs(q.z)?p:q;
     p=pointAt(uv+j)-pos;q=pos-pointAt(uv-j);
     vec3 Y=abs(p.z)<abs(q.z)?p:q;
     vec3 N=normalize(cross(Y,X));
     float occ=0.;
     float rad=min(82.,.842/(2.*pos.z*stepUV.y*frustum.w));
     float phi=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     vec2 dir=vec2(cos(phi),sin(phi));
     for(int k=0;k<17;k++){
       dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
       float u=(float(k)+.54)/17.;
       vec2 at=uv+stepUV*round(dir*(1.63+rad*u*u));
       vec3 delta=pointAt(at)-pos;
       float d=dot(delta,delta);
       float alignment=max(0.,(dot(N,delta)-.0044)*inversesqrt(max(.000001,d))-.091);
       occ+=alignment*(1.-smoothstep(.025,1.04,d));
     }
     float k=1.-smoothstep(53.,121.,pos.z);
     float a=1.-min(.38,(occ/17.)*1.19*k);
     gl_FragColor=vec4(vec3(a),1.);
   }`,{zBuffer:depth,stepUV:texel,frustum:volume})
 const coat=material(common+`
   uniform sampler2D glow,occluded;
   uniform float intensity,evening;
   uniform vec2 focal;
   void main(){
    vec3 c=texture2D(frame,tex).rgb;
    vec3 light=texture2D(glow,tex).rgb;
    float z=depthAt(tex);
    if(focal.y>.01){
      float dof=clamp(abs(z-focal.x)/max(.12,z)-.145,0.,1.);
      float radius=dof*focal.y;
      if(radius>.32){
        vec3 rgb=c;
        float total=1.;
        vec2 dir=vec2(.571,.820);
        for(int k=0;k<13;k++){
          dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
          vec2 p=tex+stepUV*radius*dir*sqrt((float(k)+.5)/13.);
          float w=smoothstep(.026,.24,abs(depthAt(p)-focal.x)/max(focal.x,.21));
          rgb+=textureLod(frame,p,0.).rgb*w;total+=w;
        }
        c=rgb/total;
      }
    }
    vec2 px=stepUV*1.7;
    float oc=texture2D(occluded,tex).r*.28;
    oc+=.18*(texture2D(occluded,tex+px).x+texture2D(occluded,tex-px).x+
      texture2D(occluded,tex+vec2(px.x,-px.y)).x+texture2D(occluded,tex+vec2(-px.x,px.y)).x);
    c*=mix(vec3(oc),vec3(1.),.15+.37*evening);
    vec2 q=tex*2.-1.;
    float t=dot(c,vec3(.27,.65,.08));
    vec3 shade=vec3(.009,.016,.022)*(1.-smoothstep(.0,.48,t));
    c+=shade+light*(1.-c)*intensity;
    c*=vec3(1.015,1.002,.992)+evening*vec3(.004,.004,.014);
    c*=1.-.064*smoothstep(.24,2.1,dot(q,q));
    gl_FragColor=vec4(c,1.);
   }`,{frame,glow:glare,occluded:occ,zBuffer:depth,frustum:volume,focal:plane,stepUV:texel,intensity:power,evening:dusk})
 function release(){
  buffer?.dispose();low?.dispose();soft?.dispose();contact?.dispose();depth.value=null;occ.value=null;contact=null
  frame.value=null;glare.value=null;source.value=null;w=h=0;buffer=low=soft=null
 }
 function render(scene,camera,quality,light){
  if(quality<2){if(buffer)release();renderer.render(scene,camera);return}
  if(w!==canvas.width||h!==canvas.height){
   release()
   w=canvas.width;h=canvas.height
   // r174 applies display tone mapping to an XR target. Request the same
   // path for our multisampled display buffer, with RGBA8 colour and D24.
   const depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
   buffer=new T.WebGLRenderTarget(w,h,{samples:4,depthTexture,depthBuffer:true})
   buffer.isXRRenderTarget=true
   buffer.texture.colorSpace=T.SRGBColorSpace
   buffer.texture.internalFormat='RGBA8'
   depth.value=depthTexture
   low=new T.WebGLRenderTarget(Math.ceil(w/5),Math.ceil(h/5),{depthBuffer:false})
   soft=low.clone()
   contact=new T.WebGLRenderTarget(Math.ceil(w/2),Math.ceil(h/2),{depthBuffer:false,format:T.RedFormat})
   frame.value=buffer.texture;glare.value=low.texture;occ.value=contact.texture
   texel.value.set(1/w,1/h)
  }
  const proj=camera.projectionMatrix.elements
  volume.value.set(camera.near,1.-camera.near/camera.far,1/proj[0],1/proj[5])
  plane.value.set(camera.userData.focus||0,(camera.userData.aperture||0)*h/1110)
  function pass(m,target){renderer.setRenderTarget(target);quad.material=m;renderer.render(alone,cam)}
  renderer.setRenderTarget(buffer);renderer.render(scene,camera)
  pass(edges,contact)
  pass(bright,low)
  const spread=Math.max(1.,Math.min(2.5,Math.min(h,w)/820))
  source.value=low.texture;blurStep.value.set(spread/low.width,0)
  pass(blur,soft)
  source.value=soft.texture;blurStep.value.set(0,spread/low.height)
  pass(blur,low)
  power.value=.112+light*.228;dusk.value=light
  pass(coat,null)
 }
 return {render,release}
}

// The water is a single mesh shared by the campus, rivers and background.
// A river hidden behind the gate should not require a second scene render.
// Rasterise each water triangle into a small conservative grid once, then
// use asynchronous depth queries on the existing water draw while walking.
export function reflectionView(lake,renderer){
 const g=lake.geometry,p=g.attributes.position,ix=g.index
 const cells=new Map(),width=12
 const tri=new T.Triangle(),box=new T.Box3()
 for(let i=0;i<ix.count;i+=3){
  const pts=[tri.a,tri.b,tri.c]
  for(let j=0;j<3;j++){
   const k=ix.getX(i+j)
   pts[j].set(p.getX(k),.009,-p.getY(k))
  }
  box.setFromPoints(pts)
  const x0=Math.floor(box.min.x/width),x1=Math.floor(box.max.x/width)
  const z0=Math.floor(box.min.z/width),z1=Math.floor(box.max.z/width)
  for(let u=x0;u<=x1;u++)for(let v=z0;v<=z1;v++){
   const k=65536*u+v
   if(cells.has(k))continue
   box.min.set(u*width-.01,-.01,v*width-.01)
   box.max.set(u*width+width+.01,.03,v*width+width+.01)
   if(box.intersectsTriangle(tri))cells.set(k,box.clone())
  }
 }
 const frustum=new T.Frustum(),cross=new T.Matrix4(),boxes=[...cells.values()]
 const previous=new T.Vector3(1e5,1e5,1e5),rotation=new T.Quaternion()
 const gl=renderer.getContext()
 let sampled=-Infinity,projectionX=0,projectionY=0,wasMoving=false,activeThrough=-Infinity
 let query=null,pending=false,active=false,seen=true,probe=false,age=0,again=false
 const before=lake.onBeforeRender,after=lake.onAfterRender
 lake.onBeforeRender=function(...args){
  before.apply(this,args)
  if(probe&&!pending&&!active&&!gl.isContextLost()){
   query??=gl.createQuery()
   if(query){gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);active=true}
  }
 }
 lake.onAfterRender=function(...args){
  if(active){
   gl.endQuery(gl.ANY_SAMPLES_PASSED)
   active=false;pending=true
  }
  after?.apply(this,args)
 }
 function release(){
  if(query)gl.deleteQuery(query)
  query=null;pending=false;seen=true;age=0
 }
 renderer.domElement.addEventListener('webglcontextrestored',()=>{query=null;pending=false;active=false;seen=true;again=true})
 addEventListener('pagehide',e=>{if(!e.persisted)release()})
 return (camera,quality,wet,manual,dirty,moving,nearBirds,elapsed,plane=false)=>{
  const full=manual||quality===3
  const pos=camera.position
  const far=Math.max(900,480+pos.y*4)
  let nearest=wet?0:Infinity
  // Rain uses the mirror in the paving shader, even away from the lake.
  // In dry weather depth-test the water after other opaque objects.
  probe=!wet&&!full&&pos.y<42
  lake.renderOrder=probe?8:-20
  if(!wet){
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(cross.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(const b of boxes){
    const u=Math.max(0,Math.abs(pos.x-b.min.x-width*.5)-width*.5-.02)
    const v=Math.max(0,Math.abs(pos.z-b.min.z-width*.5)-width*.5-.02)
    const dd=u*u+v*v
    if(dd>=nearest*nearest||dd>=far*far||!frustum.intersectsBox(b))continue
    nearest=Math.sqrt(dd)
    if(nearest<.01)break
   }
  }
  if(pending&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
   const visible=!!gl.getQueryParameter(query,gl.QUERY_RESULT)
   again=visible&&!seen
   seen=visible;pending=false
  }
  const visible=nearest<Infinity
  const distance2=pos.distanceToSquared(previous)
  const turn=1-Math.abs(camera.quaternion.dot(rotation))
  const projection=camera.projectionMatrix.elements
  const farWater=probe&&nearest>Math.max(20,pos.y*12)
  const hidden=probe&&!seen
  // At airspeeds of tens of metres per second the moving eye can
  // reproject a plane of distant water for several views. Use the
  // closest visible water cell, also allowing for a change in zoom.
  const air=plane&&!full&&quality===2
  const range=air?Math.max(1,Math.hypot(pos.y,nearest)):0
  const slack=air?Math.min(9,range*.039):.11
  const zoom=air?Math.abs(projection[0]-projectionX)>.009*projection[0]||
                 Math.abs(projection[5]-projectionY)>.009*projection[5]:
                 projectionX!==projection[0]||projectionY!==projection[5]
  const force=dirty||manual||again||!lake.visible||distance2>(air?slack**2:6.25)||turn>(air?.00042:.0018)||zoom
  // At a pan reversal the eye velocity crosses zero for several frames.
  // Keep the active cadence until the view has actually come to rest.
  if(moving)activeThrough=elapsed+.28
  moving=moving||elapsed<activeThrough
  const petals=pos.y<21&&pos.x>-149&&pos.x<3&&pos.z>489&&pos.z<648
  const cadence=!moving?(nearBirds||petals?3:16):farWater?(nearest>128?6:3):[3,2,1,1][quality]
  age++
  let due=age>=(hidden?18:cadence)
  // The mirror matrix is in world space. Small pans can project the same
  // sample until the camera leaves its border. Normals and the Fresnel
  // term still use the live time and eye position on every frame.
  lake.material.uniforms.eye.value.copy(pos)
  lake.overscan=air?1.104:quality===2&&!full?1.065:0
  if(air&&!hidden&&moving){
   // Let shadows and planar reflection take turns on long approaches.
   const interval=range>140?.077:range>55?.059:.034
   due=elapsed-sampled>=interval+Number(renderer.shadowMap.needsUpdate)*.016||
       age>=6||turn>.000285||Math.abs(previous.y-pos.y)>slack*.67
  }else if(lake.overscan&&!hidden&&!farWater){
   if(moving||petals){
    due=elapsed-sampled>=.029||age>=3||distance2>.109**2||
        Math.abs(previous.y-pos.y)>.018||turn>.000085
   }else if(wasMoving)due=true
  }
  wasMoving=moving
  // When parked, shift an optional distant reflection at most one
  // frame to avoid resubmitting the campus during a shadow refresh.
  // Never delay close water, still photographs or a moving camera.
  if(!full&&!moving&&renderer.shadowMap.needsUpdate&&(hidden||nearest>20||wet)&&age===(hidden?18:cadence))due=false
  lake.refresh=visible&&(force||due)
  lake.visible=visible;lake.full=full
  // Reflect the eye's displacement in the water plane. Translation is a
  // direction (w=0), so the camera translation column does not enter it.
  if(lake.shift){
   if(lake.overscan&&!lake.refresh&&visible&&!hidden&&distance2>1e-10&&distance2<=slack**2){
    lake.shift.set(previous.x-pos.x,pos.y-previous.y,previous.z-pos.z,0)
       .applyMatrix4(lake.material.uniforms.textureMatrix.value)
   }else lake.shift.set(0,0,0,0)
  }
  if(lake.refresh){
   sampled=elapsed;projectionX=projection[0];projectionY=projection[5]
   age=0;again=false
   previous.copy(pos);rotation.copy(camera.quaternion)
  }
 }
}
