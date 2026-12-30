// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 541b66435c8796e1
import * as T from './three.module.js'
import {packedSurface} from './surfaces.js'
import {shadeCutaway} from './suites.js'

// Local parallax-corrected reflections for glass surfaces. Each 3.05 m probe has
// four 91.1° images. Static glass samples once. Vehicles use the active
// instance transforms after each repack of the near and far batches.
export async function windowReflections(scene,kit){
 const [atlas,sites]=await Promise.all([
   packedSurface('probes.webp')||new T.TextureLoader().loadAsync('assets/probes.webp'),
   fetch('assets/probes.json').then(r=>r.json())
 ])
 if(sites.length!==64||atlas.image.width!==3072)throw Error('反射贴图和采样点数量不匹配')
 atlas.colorSpace=T.SRGBColorSpace;atlas.flipY=false
 const station=name=>{
  const id=sites.findIndex(p=>p.owner===name)
  if(id<0)throw Error('缺少反射采样点 '+name)
  const p=sites[id]
  return 'vec4('+[p.x,p.y,p.z,id].map(v=>v.toFixed(3)).join(',')+')'
 }
 const hall=station('HX-HALL'),library=station('HX-LIB')
 const post=station('NS-POST'),forecourt=station('NS-GATE'),dining=station('NS-FOOD')
 const traffic=[]
 kit.refreshVehicleGlass=camera=>{
  for(const {m,extra} of traffic){
   if(!m.count)continue
   const a=m.instanceMatrix.array,buf=extra.array
   for(let i=0;i<m.count;i++){
    const offset=i*16,x=a[offset+12],z=a[offset+14]
    if((camera.x-x)**2+(camera.z-z)**2>190*190)continue
    let best=Infinity,id=0
    for(let k=0;k<sites.length;k++){
     const site=sites[k],d=(x-site.x)**2+(z-site.z)**2
     if(d<best){id=k;best=d}
    }
    const site=sites[id],j=i*4
    buf[j]=site.x;buf[j+1]=site.y;buf[j+2]=site.z;buf[j+3]=id
   }
   extra.clearUpdateRanges()
   extra.addUpdateRange(0,m.count*4)
   extra.needsUpdate=true
  }
 }
 const bound=new Set(),levels=new Map(kit.levels.map(v=>[v.m,v]))
 function patchGeometry(m,isCar){
   const rolling=m.name==='街道车辆'
   const data=new Float32Array(m.instanceMatrix.count*4),mat=m.instanceMatrix.array
   if(!rolling)for(let j=0;j<m.count;j++){
    const k=j*16,x=mat[k+12],z=mat[k+14]
    // Prefer a viewpoint on the outward-facing side of each window.
    const xa=mat[k+8],za=mat[k+10],len=Math.max(.001,Math.hypot(xa,za))
    let best=Infinity,t=0
    for(let i=0;i<sites.length;i++){
     const p=sites[i],u=p.x-x,v=p.z-z
     const d=u*u+v*v+(isCar?0:Math.max(0,-(u*xa+v*za)/len)*36)
     if(d<best){best=d;t=i}
    }
    const r=sites[t]
    data.set([r.x,r.y,r.z,t],4*j)
   }
   const extra=new T.InstancedBufferAttribute(data,4)
   if(rolling){extra.setUsage(T.DynamicDrawUsage);traffic.push({m,extra})}
   function clone(g){
    // Share all surface attributes and add a single short row per instance.
    const q=new T.BufferGeometry()
    q.index=g.index;q.attributes={...g.attributes};q.userData.proxyType=g.type;q.setAttribute('sxSite',extra)
    q.boundingSphere=g.boundingSphere;q.boundingBox=g.boundingBox
    if(g.farShell)q.farShell=clone(g.farShell)
    return q
   }
   m.geometry=clone(m.geometry)
   const q=levels.get(m)
   if(q?.origin)q.origin=m.geometry
 }
 scene.traverse(m=>{
  const mat=m.material
  if(!m.isMesh||!mat||!['glass','lit','lightglass','blueglass','darkglass','patrolglass','fzCurtain','fzBalustrade','fzSlide','门窗清玻璃','夹胶护栏','foyer','车漆与玻璃','车窗玻璃'].includes(mat.name))return
  const busWindow=mat.name==='车窗玻璃',isCar=mat.name==='车漆与玻璃'||busWindow,isBooth=mat.name==='patrolglass',isLobby=mat.name.startsWith('foyer'),through=mat.name.startsWith('fz')||mat.name==='门窗清玻璃'||mat.name==='夹胶护栏'
  if(m.isInstancedMesh)patchGeometry(m,isCar)
  if(bound.has(mat))return
  bound.add(mat)
  const paint=mat.onBeforeCompile,seed=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>seed+'-reflected'
  mat.onBeforeCompile=(s,r)=>{
   paint.call(mat,s,r)
   shadeCutaway(s,kit,mat)
   const layered=!!s.uniforms.sxWindowView
   s.uniforms.sxAtlas={value:atlas}
   s.vertexShader=`varying vec4 sxStation;
    #ifdef USE_INSTANCING
     attribute vec4 sxSite;
    #endif
    `+s.vertexShader.replace('#include <project_vertex>',`
     #ifdef USE_INSTANCING
      sxStation=sxSite;
     #else
      // The glass at the entrance must reflect the local street and planting.
      sxStation=sxP.z>806.&&sxP.x<0.?${dining}:sxP.z>302.?(sxP.x>195.?${forecourt}:${post}):(sxP.x>64.?${hall}:${library});
     #endif
     #include <project_vertex>`)
   s.fragmentShader=`uniform sampler2D sxAtlas;
    varying vec4 sxStation;
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
    {
     vec3 n=normalize(sxN);
     float viewRange=length(cameraPosition-sxP);
     float influence=(1.-smoothstep(75.,179.,viewRange))*(1.-.966*sxNight);
     ${isCar?'influence*=1.-smoothstep(.26,.55,roughnessFactor);':''}
     if(influence>.018&&abs(n.y)<.956){
       vec3 toEye=normalize(cameraPosition-sxP),ray=reflect(-toEye,n);
       // Approximate the surroundings by a local sphere. Bisecting probes
       // within a single pane would produce a very visible reflection seam.
       ${isBooth?`
       if(sxRain>.1&&viewRange<13.){
        vec2 uv=vec2((sxP.x+sign(sxN.z*sxN.x)*(-sxP.z))*.7071068,sxP.y);
        float shift=sin(floor(uv.x*9.)*72.14);
        vec2 streams=uv*vec2(14.,1.85)+vec2(0.,sxTime*(.183+.063*shift)+shift*7.41);
        vec2 drop=fract(streams)-.5;
        float rainTrail=.019*(.39+.61*shift)*(1.-smoothstep(.02,.19,abs(drop.x)));
        float speck=1.-smoothstep(.046,.102,length(drop*vec2(.76,3.7)));
        ray.xz+=(rainTrail+.016*speck)*sign(drop.x)*sxRain;
        outgoingLight+=.048*speck;
       }
       `:''}
       vec3 rel=sxP-sxStation.xyz;
       vec3 sampleDir=ray+vec3(rel.x,rel.y*1.2,rel.z)/max(36.,length(rel)*1.86);
       vec2 span=abs(sampleDir.xz);
       float k=max(.001,max(span.x,span.y)),nearHorizon=sampleDir.y/k;
       bool ew=span.x>span.y;
       float face=ew?(sampleDir.x>0.?1.:3.):(sampleDir.z>0.?2.:0.);
       float u=ew?sampleDir.z*sign(sampleDir.x):-sampleDir.x*sign(sampleDir.z);
       float id=floor(sxStation.w+.5);
       vec2 tile=vec2(4.*mod(id,4.)+face,floor(id*.25));
       float mip=.53+1.09*smoothstep(48.,125.,viewRange)+.24*sxRain;
       vec2 coord=clamp(.5+.4905*vec2(u/k,-nearHorizon),vec2(.013),vec2(.987));
       vec3 imageColor=textureLod(sxAtlas,(tile+coord)/16.,mip).rgb;
       float envelope=1.-smoothstep(.77,1.09,abs(nearHorizon));
       float angle=1.-abs(dot(n,toEye));
       float power=(${busWindow?'.273':isCar?'.119':isBooth?'.238':through?'.344':isLobby?'.143':'.225'}+.316*angle*angle)*envelope*influence;
       ${layered?'power*=1.-.444*roomMix;':''}
       imageColor=mix(imageColor,vec3(dot(imageColor,vec3(.299,.587,.114))),.64*max(sxSnow,sxRain));
       imageColor*=mix(vec3(.88,.99,1.09),vec3(1.17,.85,.61),sxNight);
       outgoingLight=mix(outgoingLight,imageColor,power);
     }
    }
    #include <opaque_fragment>`)
  }
 })
}
