// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 0f20db0ca430c999
// One cutaway pass for all nearby windows. Geometry is in metres in each
// room's own coordinate frame. A view ray crosses its front plane before
// reaching a desk, shelf or back wall. Clip to that opening, then check its
// distance against the real glazing of the main scene. Frames, trees and
// pedestrians still occlude the windows in the ordinary depth buffer.
import * as T from './three.module.js'
import {KTX2Loader} from './vendor/KTX2Loader.js'
import {layout} from './apertures.js'

const {abs,min,max,floor,hypot}=Math
const range=[17,26,39,52],tile=37
const far=96
const vertexShader=`
 attribute float finish;
 uniform float width,curtainSpan;
 flat varying float cloth;
 attribute vec4 observer;
 attribute vec2 reveal;
 varying vec3 at;
 varying vec2 st;
 varying vec3 ray;
 flat varying vec4 eye;
 flat varying vec2 bounds;
 void main(){
  at=position;
  cloth=finish;
  if(finish==1.){
   float amount=fract(reveal.y*32.671+sign(at.x)*5.298);
   float anchor=.499*width;
   float extent=mix(.55,curtainSpan,amount*amount);
   float pull=clamp((anchor-abs(at.x))*extent,.035,anchor*.984);
   at.x=sign(at.x)*(anchor-pull);
  }
  st=vec2(uv.x,1.-uv.y);
  vec4 point=instanceMatrix*vec4(at,1.);
  ray=point.xyz-cameraPosition;
  eye=observer;
  bounds=reveal;
  gl_Position=projectionMatrix*viewMatrix*point;
 }`
const fragmentShader=`
 uniform sampler2D morning,lamp;
 uniform float roomHeight,night,rain,snow,seconds;
 flat varying float cloth;
 varying vec3 at;
 varying vec2 st;
 varying vec3 ray;
 flat varying vec4 eye;
 flat varying vec2 bounds;
 void main(){
  vec2 texels=st*vec2(textureSize(morning,0));
  vec2 dx=dFdx(texels),dy=dFdy(texels);
  // Keep neighbouring charts apart even for an oblique view.
  float mip=clamp(.5*log2(max(1.,max(dot(dx,dx),dot(dy,dy)))),0.,1.48);
  float span=eye.z-at.z;
  vec2 entrance=at.xy*eye.z-at.z*eye.xy;
  if(at.z>.037||span<=.0||abs(entrance.x)>span*bounds.x||entrance.y<0.||entrance.y>span*roomHeight)discard;
  float travel=length(ray);
  float distanceToPlane=travel*eye.z/span;
  // Select the near facade first. In the remaining few centimetres
  // resolve the actual order of furnishings behind that facade.
  gl_FragDepth=(distanceToPlane+.0041*travel)/100.;
  vec3 a=textureLod(morning,st,mip).rgb;
  vec3 b=textureLod(lamp,st,mip).rgb;
  float k=bounds.y;
  vec3 tint=mix(vec3(.89,.968,1.03),vec3(1.07,1.,.92),fract(k*3.978));
  float skylight=mix(.264,.564,k)*(1.-.146*rain+.069*snow);
  vec3 day=a*tint*skylight;
  float strength=eye.w;
  vec3 shade=mix(vec3(.203,.305,.409),vec3(1.,.81,.633),smoothstep(.08,.674,strength));
  vec3 evening=shade*(b*.734+.103*a)*strength+vec3(.004,.009,.014);
  vec3 value=mix(day,evening,night);
  float pigment=fract(k*91.78);
  if(cloth==1.||cloth==2.){
   vec3 tone=mix(vec3(.577,.637,.853),vec3(1.03,.966,.812),pigment);
   if(pigment<.29)tone=vec3(.468,.646,.56);
   if(pigment>.81)tone=vec3(.915,.586,.533);
   value*=tone*(cloth==1.?mix(.62,1.27,fract(k*19.77)):1.);
  }else if(cloth==3.)value=mix(value,value.bgr,.78*fract(k*2.801));
  else if(cloth==4.)value*=mix(vec3(.67,.613,.574),vec3(1.122,1.116,1.131),pigment);
  else if(cloth==5.){
   // Low ripples break the reflection of the linear roof fixtures.
   float phase=sin(at.x*5.+at.z*19.+seconds*1.912);
   float a=sin(43.*at.z+1.291*phase+seconds*1.316);
   float b=cos(9.1*at.x+12.35*at.z-2.991*phase-seconds*1.26);
   float ripple=.091*a+.049*b;
   float strip=pow(max(0.,cos(3.1*at.z+.328*ripple+.121*phase)),14.);
   value*=vec3(.724,.944,1.037)*(1.+ripple);
   value+=(.031+.175*strip)*(.661+ripple+phase*.313)*mix(1.,strength,night);
  }
  gl_FragColor=vec4(value,clamp(distanceToPlane/${far}.,.001,.999));
 }`

async function decodeRoom(root,entry){
 const response=await fetch(root+'.z')
 if(!response.ok)throw Error('缺少室内网格 '+root)
 const data=await new Response(response.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 const [n,len,size]=new Uint32Array(data,0,3),offset=12+n*10
 if(n!==entry.vertices||len!==entry.faces*3||![2,4].includes(size)||offset+len*size+n!==data.byteLength)throw Error('室内网格损坏 '+root)
 const g=new T.BufferGeometry()
 const source=new Uint16Array(data,12,n*5),position=new Float32Array(n*3),uv=new Uint16Array(n*2)
 for(let i=0;i<n;i++){
  for(let j=0;j<3;j++)position[i*3+j]=(source[i*5+j]<<16>>16)/2048
  uv[i*2]=source[i*5+3];uv[i*2+1]=source[i*5+4]
 }
 g.setAttribute('position',new T.BufferAttribute(position,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 const index=size===2?new Uint16Array(data,offset,len):new Uint32Array(data.slice(offset,offset+len*size))
 g.setIndex(new T.BufferAttribute(index,1))
 g.setAttribute('finish',new T.BufferAttribute(new Uint8Array(data,offset+len*size,n),1))
 return g
}
async function roomType(codec,kit,group,key,entry){
 const root='assets/room-'+key
 const [geometry,day,night]=await Promise.all([decodeRoom(root,entry),codec.loadAsync(root+'-day.ktx2'),codec.loadAsync(root+'-night.ktx2')])
 for(const texture of [day,night]){
  if(texture.image.width!==entry.res)throw Error('室内光照尺寸错误 '+key)
  texture.colorSpace=T.SRGBColorSpace
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
 }
 const limit=['loft','cedar','lesson'].includes(key)?88:key==='pool'?1:48
 const eyes=new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage)
 const reveal=new T.InstancedBufferAttribute(new Float32Array(limit*2),2).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('observer',eyes)
 geometry.setAttribute('reveal',reveal)
 const mat=new T.ShaderMaterial({
  uniforms:{morning:{value:day},lamp:{value:night},night:kit.darkness,rain:kit.rain,snow:kit.snow,roomHeight:{value:entry.height},
    width:{value:entry.width},curtainSpan:{value:['loft','cedar'].includes(key)?2.286:3.51},seconds:kit.clock},
  vertexShader,fragmentShader,side:T.DoubleSide,fog:false,toneMapped:false
 })
 const mesh=new T.InstancedMesh(geometry,mat,limit)
 mesh.name=entry.collection
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 mesh.count=0
 group.add(mesh)
 return {key,mesh,eyes,reveal,entry,limit,day,night}
}

function bind(q,set){
 const sx=q.flip*q.w/set.entry.width,sy=q.h/set.entry.height,sz=q.d
 q.set=set
 q.wx=1/sx;q.wy=1/sy;q.wz=1/sz
 q.half=q.clip*.5
 q.clipX=q.half/abs(sx)
 q.mid=q.y+.5*q.h
 // Per-instance reflections are harmless in a double-sided baked room.
 q.model=new T.Matrix4().set(
   q.c*sx,0,q.s*sz,q.x,
   0,sy,0,q.y,
   -q.s*sx,0,q.c*sz,q.z,
   0,0,0,1)
}
function seen(room,planes){
 for(let k=0;k<6;k++){
  const p=planes[k],n=p.normal
  const d=n.x*room.x+n.y*room.mid+n.z*room.z+p.constant
  if(d<-.087-room.h*.5*abs(n.y)-room.half*abs(n.x*room.c-n.z*room.s))return false
 }
 return true
}
function refresh(attribute,amount){
 attribute.clearUpdateRanges()
 attribute.addUpdateRange(0,amount*attribute.itemSize)
 attribute.needsUpdate=true
}

// Reject an opening only when all four of its corners are behind one
// nearer opening. The projection is convex and the foreground window has
// a closed floor, ceiling, jambs and a rear wall. This remains conservative
// at roof lines and when only part of the far window is hidden.
function concealed(q,prior){
 const count=min(21,prior.length)
 for(let i=0;i<count;i++){
  const p=prior[i],dx=q.x-p.x,dz=q.z-p.z
  const back=-dx*p.s-dz*p.c
  if(back<.217)continue
  let twist=q.half*(q.c*p.s-q.s*p.c)
  if(back<abs(twist)+.217)continue
  const side=dx*p.c-dz*p.s,span=q.half*(q.c*p.c+q.s*p.s)
  const a=p.forward/(p.forward+back-twist)
  const left=p.across+(side+span-p.across)*a
  if(abs(left)>p.half-.027)continue
  const b=p.forward/(p.forward+back+twist)
  const right=p.across+(side-span-p.across)*b
  if(abs(right)>p.half-.027)continue
  const delta=q.y-p.y-p.eye
  if(p.eye+min(a*delta,b*delta)<.018)continue
  if(p.eye+max(a*(delta+q.h),b*(delta+q.h))>p.h-.018)continue
  return true
 }
 return false
}

// Closest lit bays on either side of an observer. This selection is
// independent of view direction, so looking away does not extinguish a
// window's light on the treads. Blend out where two bays exchange rank.
function projectedLight(kit,sources){
 const u=kit.leak
 u.sxSources.value=min(5,sources.length)
 if(!u.sxSources.value)return
 sources.sort((a,b)=>a.local-b.local)
 const last=sources[5]?.local??192
 for(let i=0;i<u.sxSources.value;i++){
  const q=sources[i]
  const softness=1.-T.MathUtils.smoothstep(q.local,max(0,last-49),last+.001)
  const near=1.-T.MathUtils.smoothstep(q.local,68,192)
  const mul=q.priority>1?1.74:1
  u.sxSill.value[i].set(q.x,q.y,q.z,q.night*near*softness*mul)
  u.sxReveal.value[i].set(q.s,q.c,min(9,q.half),q.h)
 }
}

export const campusTextures=renderer=>new KTX2Loader(new T.LoadingManager())
 .setWorkerLimit(2).setTranscoderPath('./vendor/').detectSupport(renderer)

export async function suites(kit,renderer,map,openings,codec,modeled=new Set()){
 const group=new T.Scene(),cameraVolume=new T.Frustum(),clip=new T.Matrix4()
 // Skip the archived prototype for any room that now has full-sized geometry.
 const faces=openings.faces.filter(f=>!modeled.has(f.b.id))
 const rooms=layout(faces,map).filter(q=>!modeled.has(q.id)),cells=new Map()
 if(!rooms.length)return null
 const specs=await fetch('assets/rooms.json').then(r=>r.json())
 const sets=new Map(),all=Array.from(new Set(rooms.map(q=>q.key)))
 // Bound the concurrent decodes. Each pair has a private diffuse atlas.
 async function worker(){
  while(all.length){
   const key=all.shift()
   sets.set(key,await roomType(codec,kit,group,key,specs[key]))
  }
 }
 await Promise.all([worker(),worker()])
 let padding=0
 const active=[],nearby=[],sources=[],list=[...sets.values()]
 for(const q of rooms){
  const set=sets.get(q.key)
  if(!set)throw Error('没有匹配的房间 '+q.key)
  bind(q,set)
  const id=floor(q.x/tile)*1e4+floor(q.z/tile)
  if(!cells.has(id))cells.set(id,[])
  cells.get(id).push(q)
  padding=max(padding,q.half)
 }
 const color=new T.Color(),size=new T.Vector2(),lastView=new T.Matrix4()
 const metric={types:sets.size,glazing:openings.total,rooms:rooms.length,calls:0,triangles:0,active,updates:0}
 const texture={value:null},reach={value:0}
 const half=!!renderer.extensions.has('EXT_color_buffer_float')
 const gl=renderer.getContext(),samples=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,half?gl.RGBA16F:gl.RGBA8,gl.SAMPLES))
 const maxCount=[26,51,94,146]
 let rt=null,config='',enabled=true
 kit.cutaway={sxWindowView:texture,sxReach:reach,sxProbePass:kit.reflecting}
 function draw(camera,quality){
  camera.updateMatrixWorld(true)
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  renderer.getDrawingBufferSize(size)
  const N=size.x*size.y
  const cost=[.21,.65,2.56,9.21][quality]*1e6
  const scale=min(quality<2?.789:1,Math.sqrt(cost/N))
  const width=max(1,Math.round(size.x*scale)),height=max(1,Math.round(size.y*scale))
  const key=quality+' '+width+' '+height+' '+Math.round(kit.darkness.value*384)+' '+kit.rain.value+' '+kit.snow.value+' '+enabled
  if(key===config&&lastView.equals(clip)&&!sets.get('pool')?.mesh?.count)return
  config=key;lastView.copy(clip)
  reach.value=metric.calls=metric.triangles=active.length=nearby.length=0
  sources.length=kit.leak.sxSources.value=0
  if(!enabled)return
  const farRange=range[quality],pad=farRange+padding+1
  const pos=camera.position
  cameraVolume.setFromProjectionMatrix(clip)
  for(let a=floor((pos.x-pad)/tile);a<=floor((pos.x+pad)/tile);a++){
   for(let b=floor((pos.z-pad)/tile);b<=floor((pos.z+pad)/tile);b++){
    const group=cells.get(a*1e4+b)
    if(!group)continue
    for(const q of group){
     const dx=pos.x-q.x,dz=pos.z-q.z,y=pos.y-q.y
     const forward=dx*q.s+dz*q.c
     if(forward<.026||forward>=farRange)continue
     const across=dx*q.c-dz*q.s
     const dist=forward**2+max(0,abs(across)-q.half)**2+max(0,-y,y-q.h)**2
     if(kit.darkness.value>.01&&dist<192&&q.night>.3&&(q.y<.63||q.priority>1||q.id==='NS-GYM'&&q.key==='dance')){
      q.local=dist/q.priority
      sources.push(q)
     }
     if(dist>=farRange*farRange||!seen(q,cameraVolume.planes))continue
     q.forward=forward;q.across=across;q.eye=y
     q.order=dist/q.priority
     q.ax=across*q.wx;q.ay=y*q.wy;q.az=forward*q.wz
     nearby.push(q)
    }
   }
  }
  projectedLight(kit,sources)
  if(!nearby.length)return
  nearby.sort((a,b)=>a.order-b.order)
  for(const set of list)set.mesh.count=0
  for(const q of nearby){
   const {mesh,eyes,reveal,limit}=q.set
   if(mesh.count>=limit||concealed(q,active))continue
   const n=mesh.count++
   mesh.setMatrixAt(n,q.model)
   eyes.setXYZW(n,q.ax,q.ay,q.az,q.night)
   reveal.setXY(n,q.clipX,q.seed)
   active.push(q)
   if(active.length>=maxCount[quality])break
  }
  for(const {mesh,eyes,reveal,entry} of list){
   mesh.visible=!!mesh.count
   if(!mesh.visible)continue
   refresh(mesh.instanceMatrix,mesh.count)
   refresh(eyes,mesh.count)
   refresh(reveal,mesh.count)
   metric.calls++
   metric.triangles+=mesh.count*entry.faces
  }
  const aa=quality<2?0:quality===3&&samples.includes(4)?4:samples.includes(2)?2:0
  if(!rt||rt.width!==width||rt.height!==height||rt.samples!==aa){
   rt?.dispose()
   rt=new T.WebGLRenderTarget(width,height,{
    minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,
    depthBuffer:true,samples:aa,type:half?T.HalfFloatType:T.UnsignedByteType
   })
   texture.value=rt.texture
  }
  const saved=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled
  const alpha=renderer.getClearAlpha(),clear=renderer.autoClear
  renderer.getClearColor(color)
  renderer.setClearColor(0,0)
  try{
   renderer.autoClear=true
   renderer.shadowMap.enabled=false
   renderer.setRenderTarget(rt)
   renderer.render(group,camera)
   metric.updates++
   reach.value=farRange
  }finally{
   renderer.setRenderTarget(saved)
   renderer.setClearColor(color,alpha)
   renderer.shadowMap.enabled=shadows
   renderer.autoClear=clear
  }
 }
 async function prime(){
  const ready=renderer.compileAsync(group,new T.PerspectiveCamera())
  for(const set of list){
   renderer.initTexture(set.day);renderer.initTexture(set.night)
  }
  await ready
 }
 return {update:draw,prime,metrics:metric,rooms,sets,get enabled(){return enabled},set enabled(v){enabled=!!v},
  get target(){return rt}}
}

// Called by windowReflections, before the exterior image is mixed in.
// Only glass at a matching ray distance can show the cutaway. In particular
// the reflection camera in the lake must never see a stale player view.
export function shadeCutaway(s,kit,material){
 const kind=material.name
 if(!kit.cutaway||!['foyer','glass','lit','lightglass','blueglass','darkglass'].includes(kind))return
 Object.assign(s.uniforms,kit.cutaway)
 s.vertexShader='varying vec4 sxSight;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n sxSight=gl_Position;')
 s.fragmentShader='uniform sampler2D sxWindowView; uniform float sxReach,sxProbePass; varying vec4 sxSight;\n'+
  s.fragmentShader.replace('#include <opaque_fragment>',`
   float roomMix=0.;
   if(sxReach>.1&&sxProbePass<.5&&abs(sxN.y)<.39){
    vec3 delta=cameraPosition-sxP;
    float distanceToGlass=length(delta);
    if(distanceToGlass<sxReach){
     vec2 screen=sxSight.xy/sxSight.w*.5+.5;
     vec4 room=texture2D(sxWindowView,screen);
     float diff=abs(room.a*${far}.-distanceToGlass);
     float g=clamp(abs(dot(normalize(sxN),delta))/distanceToGlass,.0,1.);
     float tolerance=.258+.148*(1.-g);
     if(room.a>.0001&&diff<tolerance){
      float f=pow(1.-g,2.);
      float visible=1.-smoothstep(.618*sxReach,sxReach,distanceToGlass);
      roomMix=visible*(1.-.51*f);
      vec3 interior=room.rgb*vec3(.956,1.,1.021);
      vec3 scatter=outgoingLight*mix(.153,.021,sxNight);
      outgoingLight=mix(outgoingLight,interior+scatter,roomMix);
     }
    }
   }
   #include <opaque_fragment>`)
}
