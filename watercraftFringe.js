// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 0aa6262d84091c25
// Move only flexible aquatic foliage as a boat presses through it. The
// planting transforms and the shore/pier collision geometry stay in place.
// The waterline and wave colours are still authored by the original lake.
import {Vector3,Vector4} from './three.module.js'
const {cos,sin}=Math
const local=`
 uniform vec4 sxSkiffs[3];
 // The same longitudinal taper as quay.js. X is measured along the keel.
 vec2 sxBoatSection(vec2 pt,vec4 pose){
  vec2 p=pt-pose.xy;
  float t=dot(p,pose.zw)/4.6181;
  float t2=min(1.,t*t);
  float h=.553*(1.-.787*t2-.104*t2*t2*t2);
  float d=abs(dot(p,vec2(-pose.w,pose.z)));
  return vec2(abs(t)*4.6181,d-h);
 }
`
const lower=`
 #ifdef USE_INSTANCING
  vec3 sxFoot=instanceMatrix[3].xyz;
  if(sxFoot.y>-.083&&sxFoot.y<.016){
   vec3 sxTip=(instanceMatrix*vec4(transformed,1.)).xyz;
   // Cards cross at the root. Fold the entire clump when a blade on
   // either quad reaches the hull, including the interpolated interior.
   float scaleY=max(.003,length(instanceMatrix[1].xyz));
   float reach=min(1.1,.635*scaleY);
   float sxLoad=0.;
   for(int sk=0;sk<3;sk++){
    vec4 hull=sxSkiffs[sk];
    vec2 delta=sxFoot.xz-hull.xy;
    if(dot(delta,delta)>45.)continue;
    vec2 s=sxBoatSection(sxFoot.xz,hull);
    float overlap=max(s.x-4.63,s.y)-reach;
    sxLoad=max(sxLoad,1.-smoothstep(.03,.44,overlap));
   }
   if(sxLoad>0.){
    // Fold the crown below the keel. The same deformation runs in the
    // shadow pass, with free sway returning as each side clears.
    float sink=max(0.,sxTip.y+.158);
    transformed.y-=sxLoad*sink/scaleY;
   }
  }
 #endif
`
const dry=`
 // Suppress just the water inside the solid part of the gunwale. Waves
 // are deliberately visible through a holed, low or sinking hull.
 for(int boat=0;boat<3;boat++){
  vec4 p=sxSkiffs[boat];
  vec2 b=worldPosition.xz-p.xy;
  if(dot(b,b)>7.84||sxDryHull[boat]<.5)continue;
  vec2 s=sxBoatSection(worldPosition.xz,p);
  if(s.y<-.112)discard;
 }
`
export function skiffContact(kit,env,hulls){
 if(!hulls.length||!kit?.levels||!env?.lake?.material)return ()=>{}
 const skiffs=Array.from({length:3},()=>new Vector4(9999,9999,1,0))
 const intact=new Vector3()
 const treated=new Set()
 function coat(m){
  if(!m||treated.has(m))return
  treated.add(m)
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer)
   shader.uniforms.sxSkiffs={value:skiffs}
   const marker='#include <project_vertex>'
   shader.vertexShader=local+shader.vertexShader.replace(marker,lower+marker)
  }
  m.customProgramCacheKey=()=>key+'-skiff-reeds-1'
  m.needsUpdate=true
 }
 for(const {m,tag} of kit.levels){
  const mat=m.material
  if(!m.isInstancedMesh||!mat)continue
  if((tag==='herb'||tag==='treenear')&&mat.name==='grass_medium_02'||
     tag==='pool'&&(mat.name==='睡莲叶'||mat.name==='睡莲花')){
   coat(mat);coat(mat.userData.depth);coat(m.customDepthMaterial)
  }
 }
 const lake=env.lake.material
 const marker='vec3 diffuseLight = vec3(0.0);'
 if(lake.fragmentShader?.includes(marker)){
  lake.uniforms.sxSkiffs={value:skiffs}
  lake.uniforms.sxDryHull={value:intact}
  lake.fragmentShader=local+'uniform vec3 sxDryHull;\n'+lake.fragmentShader.replace(marker,dry+marker)
  lake.needsUpdate=true
 }
 function sync(){
  for(let i=0;i<skiffs.length;i++){
   const b=hulls[i]
   if(!b)continue
   skiffs[i].set(b.center.x,b.center.z,cos(b.yaw),-sin(b.yaw))
   intact.setComponent(i,b.frame.visible&&b.condition==='intact'?1:0)
  }
 }
 sync()
 return sync
}
