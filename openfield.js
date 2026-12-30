// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | e4c6dd15e3a94f75
// The undeveloped strip south of Chengnan Avenue. The 10 m signals are
// observations. Variations below that scale and the seedheads are scenery.
import * as T from './three.module.js'
import {polygon,raindrops,projectedUV} from './kit.js'
import {gust} from './meadow.js'
import {survey,outline} from './field_data.js'
const {max,min,abs,cos,sin,hypot,floor,PI}=Math
const smooth=(a,b,v)=>{const s=min(1,max(0,(v-a)/(b-a)));return s*s*(3-2*s)}
function source(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

// Keep the two seasons separate. Green cover persisting in November is
// relatively dark. The more seasonal strips take a warmer straw tint.
function surfaces(kit,idx){
 const field=new T.DataTexture(idx,72,80,T.RGFormat)
 field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true
 const soil=kit.mat('earth'),sod=kit.mat('grass')
 function parcel(tag,bank=false){
  const mat=soil.clone()
  mat.name=tag;mat.normalScale.setScalar(.68)
  kit.shade(mat,6.07,'earth')
  const base=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'changxi-soil'
  mat.onBeforeCompile=(s,r)=>{
   base(s,r)
   s.uniforms.changxi={value:field};s.uniforms.sodMap={value:sod.map}
   s.vertexShader='varying vec2 bedUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bedUV=uv;')
   s.fragmentShader='varying vec2 bedUV;uniform sampler2D changxi,sodMap;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 q=sxP.xz;
    vec2 index=texture2D(changxi,(q+vec2(560.,360.))/vec2(720.,800.)).rg;
    float vigor=dot(index,vec2(.65,.35));
    vec2 lane=vec2(dot(q,vec2(.949,.314)),dot(q,vec2(-.314,.949)));
    float patchWave=sin(q.x*.33+sin(q.y*.263)*.8)*cos(q.y*.181+.73*sin(q.x*.51));
    vec3 clod=texture2D(map,vMapUv).rgb;
    vec3 mote=texture2D(map,lane*.048).rgb;
    vec3 green=texture2D(sodMap,q*.239).rgb;
    float fleck=clamp((mote.g-.107)*1.48+(clod.g-.118)*.553,-.21,.235);
    float corridor=smoothstep(.085,.09,sxP.y);
    float furrow=step(.079,sxP.y)-step(.085,sxP.y);
    float crown=step(.07,sxP.y)-step(.079,sxP.y);
    float moisture=clamp(.64+patchWave*.22+fleck,.21,.95);
    float rim=${bank?'1.':'1.-smoothstep(-.027,.003,sxP.y)'};
    float cover=smoothstep(.296,.751,vigor+.087*patchWave+fleck+.017*crown-.086*furrow+.085*rim);
    float wear=abs(bedUV.y-.5)*2.;
    float margin=smoothstep(.716,1.04,wear+.086*patchWave+.214*fleck);
    float centerLine=1.-smoothstep(.083,.347,wear+.093*patchWave+.427*fleck);
    float tread=abs(wear-.401+.021*patchWave+.026*(green.g-.20)+.126*fleck);
    float tire=corridor*(1.-smoothstep(.018,.121,tread));
    float drift=max(.77*centerLine,margin)*(1.-tire);
    cover=mix(cover,clamp(cover*(.21+drift)+.37*drift-.27*tire,.0,1.),corridor);
    float year=smoothstep(.051,.31,index.x-index.y);
    vec3 brush=green*mix(vec3(.36,.572,.222),vec3(.715,.675,.272),year);
    vec3 earth=clod*vec3(.512,.483,.416);
    earth*=.98+.44*corridor-.496*tire-.251*drift*corridor-.126*furrow;
    vec3 coat=mix(earth,brush,cover);
    coat=mix(coat,green*vec3(.274,.502,.185),.251*rim);
    coat*=.87+.29*moisture+.066*patchWave+.087*crown;
    diffuseColor.rgb=coat;
   `).replace('#include <opaque_fragment>',`
    outgoingLight=max(vec3(.0002),outgoingLight-reflectedLight.directSpecular*(.87-.31*sxRain)-.59*reflectedLight.indirectSpecular);
    #include <opaque_fragment>`)
  }
  return mat
 }
 return {soil:parcel('earth'),green:parcel('grass'),wet:pool(parcel('常禧路 · 浅滩',true))}
}


// The two shallow hollows use the campus reflection buffer. The shoreline is
// a union of ellipses in metres. Water, wet mud and rush roots use the same
// zero contour. Detail below the source resolution is interpretive.
const dips=[
 [-244.5,201.53,13.1,5.48,.252],[-239.3,205.7,8.52,4.38,1.227],[-250,203.3,5.62,3.48,-.32],
 [-209.8,200.18,7.62,5.02,-.115],[-210.15,204.02,5.24,3.06,1.46]
].map(([x,z,a,b,t])=>[x,z,cos(t),sin(t),1/a,1/b,b])
function shore(x,z){
 let edge=-40
 for(const [u,v,c,s,k,t,d]of dips){
  const dx=x-u,dz=z-v
  edge=max(edge,(1-hypot(k*(dx*c+dz*s),t*(dz*c-dx*s)))*d)
 }
 return edge
}
function pool(m){
 const base=m.onBeforeCompile
 m.customProgramCacheKey=()=>'changxi-pool'
 m.onBeforeCompile=(s,r)=>{
  base(s,r)
  let contour=''
  for(const e of dips){
   const [x,z,c,d,a,b,h]=e.map(x=>x.toFixed(7))
   contour+=`delta=vec2(${x},${z})-sxP.xz;
    delta=mat2(${c},-(${d}),${d},${c})*delta;
    dist=max(dist,(1.-length(delta*vec2(${a},${b})))*${h});
   `
  }
  s.fragmentShader=raindrops+projectedUV+'uniform sampler2D sxMirror;uniform mat4 sxProject;uniform float sxReflecting;\n'+s.fragmentShader.replace('diffuseColor.rgb=coat;',`
   vec2 delta;
   float dist=-40.;
   ${contour}
   vec3 mud=texture2D(map,vMapUv).rgb;
   vec2 bank=sxP.xz;
   float shoreWave=.533*cos(bank.y*1.226+sin(bank.x*1.01))+.298*sin(bank.x*2.75+cos(bank.y*3.11));
   float rough=texture2D(map,bank*.51).r;
   dist+=shoreWave+.69*(rough-.18)+.37*sin(2.91*bank.y+.41*bank.x);
   float depth=smoothstep(-.16,.6,dist);
   float damp=smoothstep(-2.,.12,dist);
   float rush=clamp(.52-.73*damp+2.62*(mud.g-.123)+.261*shoreWave,.0,1.);
   diffuseColor.rgb=mix(mud*vec3(.36,.29,.226),mud*vec3(.186,.425,.107),rush);
   diffuseColor.rgb=mix(coat,diffuseColor.rgb*(1.-.54*damp),smoothstep(-3.72,-.21,dist));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.052,.034),depth);
  `).replace('#include <opaque_fragment>',`
   float skim=depth*(1.-.872*sxSnow);
   if(sxReflecting<.5&&skim>.001){
    vec3 eye=normalize(cameraPosition-sxP);
    float reach=1.-smoothstep(13.,51.,distance(cameraPosition,sxP));
    vec2 wave=(texture2D(normalMap,bank*.228+vec2(-.024,.062)*sxTime).rg-.5);
    wave+=(texture2D(normalMap,bank*.465+vec2(.033,.017)*sxTime).gr-.5)*.47;
    vec2 rain=vec2(.0);
    if(sxRain>.01&&reach>0.)rain=surfaceRain(bank,sxTime)*sxRain*reach;
    vec4 reflected=sxProject*vec4(sxP,1.);
    vec2 uv=projectReflection(reflected);
    uv+=wave*vec2(.012,.026)*(.63+reach)+rain*vec2(.009,.021);
    vec3 reflection=texture2D(sxMirror,clamp(uv,.0,1.)).rgb;
    float fresnel=pow(1.-clamp(eye.y,.0,1.),3.);
    vec3 tint=mix(vec3(.051,.076,.037),vec3(.016,.048,.036),smoothstep(.02,2.36,dist));
    float day=1.-.95*sxNight;
    vec3 surface=mix(tint*day,reflection,.156+.565*fresnel+.034*sxRain);
    surface+=length(rain)*vec3(.072,.134,.181);
    float film=1.-smoothstep(.04,.071,rough);
    surface=mix(surface,day*vec3(.107,.131,.032),film*.23);
    outgoingLight=mix(outgoingLight,surface,skim);
   }
   #include <opaque_fragment>`)
 }
 return m
}

// Two curved profiles with leaf bases, drooping blades and tapered heads.
// The group origin is at root height. The plant bends about that point.
function clump(type,simple){
 const rand=source(4431+279*type)
 const xyz=[],rgb=[],tri=[],col=new T.Color()
 function v(x,y,z,k,tint=0xffffff){
  const j=xyz.length/3
  xyz.push(x,y,z);col.setHex(tint).multiplyScalar(k)
  rgb.push(col.r,col.g,col.b)
  return j
 }
 const rush=type===1
 for(let j=0;j<(rush?11:14);j++){
  const a=j*2.39997+rand()*.62,C=cos(a),S=sin(a)
  const base=.157*rand(),height=(rush?.65:.54)*(.57+rand()*.87)
  const reach=.108+rand()*(rush?.196:.359),curl=rand()*.52
  const w=(rush?.011:.024)*(.61+rand()*.893),shade=.73+.46*rand()
  if(simple&&j%2)continue
  let last=-1
  const steps=simple?2:4
  for(let i=0;i<=steps;i++){
   const t=i/steps
   const d=base+t*reach*(.37+.63*t),h=height*(t+.3*t*t-(.33+curl)*t*t*t)
   const width=w*(1.-t*t)*(simple?1.61:1)
   const bright=shade*(.36+.64*t+.3*t*t)
   const o=v(C*d-S*width,h-.019,S*d+C*width,bright)
   if(i<steps)v(C*d+S*width,h-.019,S*d-C*width,bright*.89)
   if(i){tri.push(last,last+1,o);if(i<steps)tri.push(o,last+1,o+1)}
   last=o
  }
 }
 if(rush)for(let j=0;j<3;j++){
  const a=j*2.39997+.61,C=cos(a),S=sin(a),d=.102+.123*rand(),h=.662+.276*rand()
  if(simple&&j===2)continue
  for(let r=0;r<(simple?1:2);r++){
   const X=cos(a+r*1.571),Z=sin(a+r*1.571)
   let o=v(.04*C-X*.004,-.018,.04*S-Z*.004,.44)
   v(.04*C+X*.004,-.018,.04*S+Z*.004,.37)
   v(C*d-X*.002,h,S*d-Z*.002,1.21)
   v(C*d+X*.002,h,S*d+Z*.002,1.18)
   tri.push(o,o+1,o+2,o+1,o+3,o+2)
  }
  const teeth=simple?3:9
  for(let u=0;u<teeth;u++){
   const t=u/teeth,theta=a+u*2.381,X=cos(theta),Z=sin(theta)
   const y=h-.051+.142*t,base=d+t*.052
   const w=simple?.021:.012,l=.019+sin(PI*t)*.015
   let o=v(base*C,y,base*S,1.35,0xffe6ac)
   v(base*C+X*l-Z*w,y+.029,base*S+Z*l+X*w,1.66,0xffefc1)
   v(base*C+X*l+Z*w,y+.029,base*S+Z*l-X*w,1.53,0xffe2a7)
   v(base*C+X*l*1.56,y+.055,base*S+Z*l*1.56,1.85,0xfff3df)
   tri.push(o,o+1,o+2,o+1,o+3,o+2)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(tri);g.computeVertexNormals();g.computeBoundingSphere()
 if(!simple)g.farShell=clump(type,true)
 return g
}

function wildGrasses(kit,idx,patches,rows,tracks,bank){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.name='常禧路 · 野草和穗'
 mat.customProgramCacheKey=()=>'verge-grass'
 mat.onBeforeCompile=s=>{
  gust(s,kit)
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 center=instanceMatrix[3].xyz;
   float t=max(0.,position.y);
   vec2 draft=passingGust(center,.12*t)*(.206*t*t+.011*t);
   float s=length(instanceMatrix[0].xz);
   transformed.x+=dot(instanceMatrix[0].xz,draft)/s;
   transformed.z+=dot(instanceMatrix[2].xz,draft)/s;
   transformed.y-=.46*t*length(draft);
   float closeRange=1.-smoothstep(38.,52.,distance(center,cameraPosition));
   transformed*=closeRange;
   transformed.y*=1.-.32*gustSnow;
   vColor.rgb=mix(vColor.rgb,vec3(.51,.57,.61),gustSnow*smoothstep(.08,.84,t));
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(.4*normal+mat3(viewMatrix)*vec3(0.,1.,0.));`)
 }
 // Bilinear interpolation matches the field lookup in the soil shader.
 const values=new Float32Array(72*80)
 for(let i=0;i<values.length;i++)values[i]=(.65*idx[2*i]+.35*idx[2*i+1])/255
 function cover(x,z){
  const u=(x+555)*.1,v=(z+355)*.1
  const i=floor(u),j=floor(v),a=u-i,b=v-j,k=i+j*72
  return (1-b)*((1-a)*values[k]+a*values[k+1])+b*((1-a)*values[k+72]+a*values[k+73])
 }
 function touches(x,z,segments){
  for(const [p,w,d]of segments){
   const a=x-p.x,b=z-p.z
   if(abs(a*p.s+b*p.c)<d&&abs(a*p.c-b*p.s-w*.5)<w*.5)return true
  }
  return false
 }
 const shade=[0x758144,0x75823b,0x657d39,0x748e3b,0x6f8336,0x586d34]
 const grain=[0x95904c,0x9a984b,0x86813b,0x95a355,0xa09854,0x9aab64]
 let rand=source(261791)
 const bins=new Map(),geos=[clump(0,false),clump(1,false)]
 // Sample clusters in open ground only. Clear paths, road verges and
 // the two low pools. No walk surfaces or obstacles are added here.
 let total=0
 for(let j=0;j<37620;j++){
  const ox=rand()*432-454,oz=rand()*605-276
  if(!polygon(outline,ox,oz))continue
  const k=cover(ox,oz)
  const patch=sin(ox*.274+sin(oz*.36))*cos(oz*.232+.31*sin(ox*.873))
  const fill=smooth(.292,.751,k+.113*patch)
  if(rand()>.075+.912*fill)continue
  const count=1+floor(rand()*6.8),freq=.63+.29*rand()
  const tall=rand()<.167+.11*patch
  for(let i=0;i<count;i++){
   const x=ox+rand()*3.6-1.8,z=oz+rand()*3.6-1.8
   if(!polygon(outline,x,z)||polygon(bank,x,z)||touches(x,z,tracks))continue
   let height=-.024
   if(touches(x,z,rows))height=.064
   else{
    for(const [poly,h] of patches)if(polygon(poly,x,z))height=max(height,h)
    if(height<0&&(!kit.canRoot?.(x,z)||kit.heightAt?.(x,z)>.015))continue
   }
   const t=+(tall&&i%2===0),s=(.37+.43*rand())*freq,h=(.34+rand()*.41)*(.61+.59*fill)
   const color=(t?grain:shade)[floor(rand()*6)]
   const key=(floor(x/38)*1024+floor(z/38))*2+t
   if(!bins.has(key))bins.set(key,{t,plants:[]})
   bins.get(key).plants.push([x,height,z,s,h,rand()*PI*2,color])
   total++
  }
 }
 // Low grasses in the middle of the path leave both wheel tracks clear.
 let verge=0
 for(const [p,len,d] of tracks){
  const n=floor(len*3.73)
  for(let j=0;j<n;j++){
   const center=j%2===0,u=rand()*(len-5.6)+2.8
   const v=center?(rand()-.5)*.63:(j%4===1?1:-1)*(d-.74+rand()*.42)
   if(rand()>.37+.315*cos(u*.64+p.x))continue
   const [x,z]=p.p(u,v)
   const key=(floor(x/38)*1024+floor(z/38))*2
   if(!bins.has(key))bins.set(key,{t:0,plants:[]})
   const h=.113+.295*rand(),s=.175+.28*rand()
   bins.get(key).plants.push([x,.091,z,s,h,rand()*PI*2,shade[floor(rand()*6)]])
   verge++
  }
 }
 // Wetland fringes grow in lobes along the receding waterline.
 rand=source(6701)
 let reeds=0
 for(let j=0;j<6980;j++){
  const x=-261+rand()*66,z=193+rand()*24
  if(!polygon(bank,x,z)||touches(x,z,tracks))continue
  const edge=shore(x,z)
  const band=sin(x*1.46+cos(z*.957))+.56*sin(z*1.71+.67*cos(x*2.638))
  if(edge>1.06||edge< -4.3||rand()>.196+.366*band-.048*abs(edge))continue
  const key=(floor(x/38)*1024+floor(z/38))*2+1
  if(!bins.has(key))bins.set(key,{t:1,plants:[]})
  const color=rand()<.382?0x889050:rand()<.652?0x7b8535:0x6b813f
  const h=.67+.395*rand()+.365*band
  for(let i=0;i<3;i++){
   const a=x+rand()*.51-.255,b=z+rand()*.51-.255
   bins.get(key).plants.push([a,.025,b,.794+.396*rand(),h*(.576+.43*rand()),rand()*PI*2,color])
   reeds++
  }
 }
 const f=new T.Object3D(),c=new T.Color()
 for(const {t,plants}of bins.values()){
  const geo=geos[t],m=new T.InstancedMesh(geo,mat,plants.length)
  for(let j=0;j<plants.length;j++){
   const [x,y,z,s,h,a,color]=plants[j]
   f.position.set(x,y,z);f.rotation.y=a;f.scale.set(s,h,s);f.updateMatrix()
   m.setMatrixAt(j,f.matrix);m.setColorAt(j,c.setHex(color))
  }
  m.computeBoundingSphere();m.boundingSphere.radius+=.43
  m.name=mat.name;m.receiveShadow=true;m.matrixAutoUpdate=false
  kit.scene.add(m)
  kit.levels.push({m,s:m.boundingSphere,d:true,tag:'herb',origin:geo,radius:.097,reachLimit:54})
 }
 return {total,verge,reeds}
}

export function openField(kit){
 if(typeof document==='undefined'||!kit.scene||!kit.airspeed)return null
 const index=Uint8Array.from(atob(survey),v=>v.charCodeAt(0))
 const patches=[],rows=[],tracks=[]
 const {soil,green,wet}=surfaces(kit,index)
 return {soil,green,outline,wet,patches,rows,tracks,
  plant(bank){return wildGrasses(kit,index,patches,rows,tracks,bank)}}
}
