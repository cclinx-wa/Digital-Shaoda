// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c85c99ed44038859
// 小亭山 · 永和塔. The hilltop is outside the playable boundary. Its
// silhouette is visible from the western approach to Nanshan and from the air.
// The mesh, including flying eaves, is shared with the Blender export.
import * as T from './three.module.js'
import {hill} from './tinghill.js'
export function skyline(kit){
 const {PI,cos,sin,min,floor}=Math
 const {x:X,z:Z,peak:H,samples,step}=hill
 const dim=samples.length-1
 function grade(x,z){
  const u=(x-X)/step+dim*.5,v=(z-Z)/step+dim*.5
  const i=floor(u),j=floor(v),s=u-i,t=v-j
  if(i<0||i>=dim||j<0||j>=dim)return 0
  return (1-t)*((1-s)*samples[j][i]+s*samples[j][i+1])+t*((1-s)*samples[j+1][i]+s*samples[j+1][i+1])
 }
 const other=kit.heightAt
 kit.heightAt=(x,z)=>x<X+181&&z>Z-181?grade(x,z):other(x,z)
 function add(g,name,terrain=false){
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const m=new T.MeshLambertMaterial({vertexColors:true,side:terrain?T.FrontSide:T.DoubleSide})
  m.name=name
  // Aerial perspective. Preserve the pale distant silhouette on clear days,
  // while retaining the stronger absorption in rain and snow.
  m.customProgramCacheKey=()=>'sx-yonghe-v2'
  m.onBeforeCompile=s=>{
   s.uniforms.sxNight=kit.darkness;s.uniforms.sxSnow=kit.snow;s.uniforms.sxRain=kit.rain
   s.vertexShader='uniform float sxSnow,sxRain; attribute float trim;varying float eave,cap;\n'+s.vertexShader
    .replace('#include <fog_vertex>','#include <fog_vertex>\n#ifdef USE_FOG\n vFogDepth*=.613+.194*max(sxRain,sxSnow);\n#endif\n eave=trim; cap=max(0.,normal.y);')
   s.fragmentShader='uniform float sxNight,sxSnow;varying float eave,cap;\n'+s.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.9,.93),smoothstep(.32,.87,cap)*sxSnow);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=eave*sxNight*vec3(1.,.518,.142);')
  }
  const o=new T.Mesh(g,m)
  o.name=name;o.position.set(X,terrain?0:H,Z);o.updateMatrix();o.matrixAutoUpdate=false
  o.userData.yonghe=true
  kit.scene.add(o)
 }
 const arr=(g,n,data,size)=>g.setAttribute(n,new T.Float32BufferAttribute(data,size))
 {
  const p=[],indices=[],colors=[],trim=[],g=new T.BufferGeometry(),rgb=new T.Color()
  const paints=[0x374531,0x475038,0x3c4a33,0x455439,0x394b37,0x404d33]
  for(let j=0;j<=dim;j++)for(let i=0;i<=dim;i++){
   const h=samples[j][i],k=j*(dim+1)+i
   p.push((i-dim*.5)*step,h>.02?h-.15:-.26,(j-dim*.5)*step)
   rgb.set(paints[(i*17+j*11+(i*j)%11)%paints.length]).toArray(colors,k*3)
   trim.push(0)
   if(j<dim&&i<dim){
    const l=k+dim+1
    if(h+samples[j][i+1]+samples[j+1][i]+samples[j+1][i+1]>.01)indices.push(k,l,l+1,k,l+1,k+1)
   }
  }
  arr(g,'position',p,3);arr(g,'color',colors,3);arr(g,'trim',trim,1);g.setIndex(indices)
  add(g,'小亭山 · 林冠地形',true)
 }
 {
  const p=[],rgb=[],trim=[],indices=[],tone=new T.Color()
  const roof=0x323938,edge=0x242b2d,glass=0x303837,rails=0x583925,wood=0x863925,wall=0xd5c4a0,light=0xdb9651,stone=0x9a9686,bronze=0x967143
  function quad(a,b,c,d,color,glow=0){
   const n=p.length/3
   p.push(...a,...b,...c,...d)
   tone.set(color)
   for(let i=0;i<4;i++){rgb.push(tone.r,tone.g,tone.b);trim.push(glow)}
   indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  const n=8,angle=2*PI/n,turn=PI/8-.174
  function pt(i,t,r,y,lift=0){
   const a=i*angle+turn,b=a+angle
   return [r*(cos(a)*(1-t)+cos(b)*t),y+lift*(2*t-1)**4,-r*(sin(a)*(1-t)+sin(b)*t)]
  }
  // Sweep a stepped section around the eight sides. Each edge bows
  // towards the ridges, so the corners rise above the middle of the eave.
  function sweep(section,split=1){
   for(let j=1;j<section.length;j++){
    const [u,a,l=0]=section[j-1],[v,b,m=0,color=roof,glow=0]=section[j]
    for(let i=0;i<n;i++)for(let k=0;k<split;k++){
     const t=k/split,s=(k+1)/split
     quad(pt(i,t,u,a,l),pt(i,s,u,a,l),pt(i,s,v,b,m),pt(i,t,v,b,m),color,glow)
    }
   }
  }
  function band(r,y,h,color,glow=0){sweep([[r,y],[r,y+h,0,color,glow]])}
  function panel(i,a,b,r,y,h,color,glow=0){
   quad(pt(i,a,r,y),pt(i,b,r,y),pt(i,b,r,y+h),pt(i,a,r,y+h),color,glow)
  }
  sweep([[20,-2],[20,.14,0,stone],[17,.14,0,stone],[17,.54,0,stone],[11,.54,0,stone]])
  let base=.54
  for(let i=0;i<7;i++){
   const e=[8.3,17.55,23.72,29.86,36.01,42.09,48.14][i]
   const r=[16.8,12.85,12.35,12.05,11.86,11.74,11.6][i]
   const core=i===0?11.1:r*.634,deck=i===0?13.4:r*.797
   const rise=i===0?1.68:1.095
   band(core,base,e-base+.09,wall,.075)
   band(core+.02,base+.07,.39,rails)
   for(let k=0;k<8;k++){
    for(let j of [.177,.5,.823]){
     panel(k,j-.086,j+.086,core+.056,base+.575,e-base-1.246,glass,j===.5?.568:.26)
     panel(k,j-.013,j+.013,core+.087,base+.59,e-base-1.246,wood)
    }
    for(let j of [0,.338,.662,.959]){
     panel(k,j,min(1,j+.041),deck-.19,base+.13,e-base+.06,wood,.03)
    }
    if(i)for(let j=0;j<8;j++)panel(k,j/8,j/8+.019,deck+.014,base+.16,.95,rails)
   }
   sweep([[core,base-.24],[deck+.185,base-.24,0,wood,.326],[deck+.185,base+.09,0,edge],[core,base+.09,0,stone]])
   if(i){band(deck,base+.18,.16,wood);band(deck+.015,base+.922,.124,rails,.22)}
   sweep([[core,e-.7],[deck,e-.4,.12,wood,.14],[r,e-.07,rise,wood,.37],
    [r+.09,e+.093,rise,light,.95],[r,e+.284,rise,edge,.073],[.88*r,e+.574,rise*.615,roof],
    [.7*r,e+1.184,rise*.21,roof],[core*.93,e+1.89,0,roof]],6)
   base=e+(i===0?3.32:2.11)
   if(i<6){
    const w=i===0?8.09:core*.911
    sweep([[core*.93,e+1.89],[w,e+(i===0?3.11:2.03),0,roof],[w,base+.15,0,wood,.08]],2)
   }else{
    sweep([[core*.93,e+1.89],[4.71,53.08,.315,roof],[2.61,57.99,.16,roof],[1.41,61.02,0,roof],
     [1.55,61.26,0,bronze,.256],[1.42,61.54,0,edge],[.64,61.91,0,bronze,.2]],4)
   }
  }
  sweep([[.69,61.7],[.25,70.35,0,bronze,.064],[.091,73,0,bronze,.249]])
  for(let i=0;i<9;i++){
   const y=62+i*.922,r=1.568-i*.124
   sweep([[.263,y],[r,y+.102,0,edge],[r,y+.259,0,bronze,.366],[.263,y+.382,0,roof]])
  }
  const g=new T.BufferGeometry()
  arr(g,'position',p,3);arr(g,'color',rgb,3);arr(g,'trim',trim,1);g.setIndex(indices)
  add(g,'永和塔 · 七重檐')
 }
}

