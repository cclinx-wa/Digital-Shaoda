// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | e7fe8541329b6288
import {surfaceCells} from './equipmentTiles.js'
import {createInventory} from './destructionInventory.js'
import {libraryWalkway} from './library.js'
import {auditorium,drawAuditorium} from './auditorium.js'
import {nursery} from './nursery.js'
import {packedSurface} from './surfaces.js'
import * as T from './three.module.js'
import {openGatePost} from './gatePost.js'

// A cached mirror remains exact for a rotation within its overscan.
// For a small translation, a reflected object's displacement at the
// surface is proportional to the object's distance behind that surface.
export const projectedUV=`
uniform sampler2D sxMirrorDepth;
uniform vec4 sxMirrorInv,sxMirrorShift;
vec2 projectReflection(vec4 clip) {
  vec2 uv=clip.xy/clip.w;
  if(any(notEqual(sxMirrorShift,vec4(0.)))) {
    float z=texture2D(sxMirrorDepth,uv).r;
    float reciprocalW=dot(sxMirrorInv,vec4(vec3(uv,z)*2.-1.,1.));
    float parallax=z>.999999?1.:clamp(1.-clip.w*reciprocalW,0.,1.);
    vec4 displaced=clip+parallax*sxMirrorShift;
    uv=displaced.xy/max(.001,displaced.w);
  }
  return uv;
}
`
import {mergeGeometries} from './BufferGeometryUtils.js'
import {GLTFLoader} from './GLTFLoader.js'

// Two staggered sets of short-lived capillary waves, anchored to world XY
// (the application's XZ plane). Each impulse changes slope, not albedo.
export const raindrops=`
 vec3 dropData(vec2 i){
  vec3 p=fract(i.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.xxy+p.yzz)*p.zyx);
 }
 vec2 rainRing(vec2 uv,float t){
  vec2 tile=floor(uv);
  vec3 rng=dropData(tile);
  float lap=t*(.722+.482*rng.y)+rng.x;
  vec2 root=.254+.492*dropData(tile+floor(lap)*vec2(.621,-1.341)).xz;
  vec2 loc=fract(uv)-root;
  float age=fract(lap);
  float r=length(loc);
  float dx=r-.235*sqrt(age);
  float attack=smoothstep(0.,.057,age)*(1.-smoothstep(.243,.822,age));
  float peak=sin(dx*144.)*exp(-abs(dx)*39.);
  return loc/max(.0002,r)*peak*attack*(.41+.61*rng.z);
 }
 vec2 surfaceRain(vec2 p,float t){
  return rainRing(p*2.22,t*1.34)+rainRing(p*2.65+vec2(73.35,144.8),t*1.57);
 }
`

export const polygon=(poly,x,z)=>{
 let hit=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[u,v]=poly[j]
  if((b>z)!=(v>z)&&x<(u-a)*(z-b)/(v-b)+a) hit=!hit
 }return hit
}
export function limits(p){
 let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
 for(let [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
 return [a,b,c,d]
}
export function flat(poly,y=0){
 let g=new T.ShapeGeometry(new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z))))
 return g.rotateX(-Math.PI/2).translate(0,y,0)
}
const loader=new T.TextureLoader(),maps={}
export function tex(n,srgb=false){
 if(!maps[n]){
 let t=packedSurface(n)||loader.load('assets/'+n);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;maps[n]=t
 }return maps[n]
}
export function makeKit(scene){
 const obstacles=[],grounds=[],materials={},batches=new Map(),far=[],near=[],extra=new Map(),lamps=[],levels=[],signs=[]
 // Stable survey points on assembled fixtures; one per installation,
 // independent of the number of batches or surfaces used to draw it.
 const sites=[],parts=createInventory(obstacles,lamps)
 function site(kind,point,y,r=.12){
  const [x,z]=point
  sites.push({id:sites.length,kind,x,y,z,r})
 }
 const rain={value:0},snow={value:0},darkness={value:0},clock={value:0}
 const lobbies={doorA:{value:new T.Vector4()},doorB:{value:new T.Vector4()},frontA:{value:null},frontB:{value:null}}
 const airspeed={phase:{value:0},strength:{value:1},snowTouch:{value:new T.Vector4(0,0,-100,0)}}
 function advanceAir(dt){
  const s=airspeed.strength,g=1+.882*rain.value-.167*snow.value,diff=s.value-g
  // Integrate the exponential response analytically. Switching weather
  // hours into a walk never changes the phase of a branch retroactively.
  const decay=Math.exp(-2.936*dt)
  airspeed.phase.value+=dt*(1+.418*(g-1))+.418*diff*(1-decay)/2.936
  s.value=g+diff*decay
 }
 const projection={sxMirrorDepth:{value:null},sxMirrorInv:{value:new T.Vector4()},sxMirrorShift:{value:new T.Vector4(0,0,0,0)}}
 const reflection={value:null},surfaceMatrix={value:new T.Matrix4()},reflecting={value:0}
 const shelter={value:null},rainRoof={value:null}
 const leak={sxSources:{value:0},sxSill:{value:Array.from({length:5},()=>new T.Vector4())},
   sxReveal:{value:Array.from({length:5},()=>new T.Vector4())}}
 const snowMap={value:tex('snow_02_diff_1k.jpg',true)}
 // World-space mapping keeps asphalt grains and mortar size independent of block scaling.
 const isolated=new Set(['grass','pave','road','stone','wyStone','glass','lit','lightglass','darkglass','blueglass','brass','ink','teak','paving','granite','traffic','patrolglass'])
 const programFamily=new Map()
 for(const row of [
  ['ash','slate','frost','sand','jade'],
  ['alu','satin','oxidised','nsAlloy','nsEnamel','nsTrim'],
  ['white','wall'],
  ['hxTransom','hxSky'],
  ['nsTerrazzo','nsPlaster','nsDesk','nsIvory','nsCloth','nsLCD','nsExtinguisher'],
  ['nsRubber','nsMarking','nsStripe'],
  ['base','nslight','nsSmoke','nsDisplay','nsSignal'],
  ['hdSeam','hdRed','hdCream','hdMotto','hdAlloy','hdGraphite','hdLens'],
  ['hdBasalt','hdQuartz','hdPearl','hdLimestone'],
  ['hdBronze','hdWeathered']
 ])for(const name of row)programFamily.set(name,row[0])
 function shade(m,scale=0,kind=''){
  // Different albedos, roughness and metalness are uniforms. Only split
  // the program when a material inserts a different block of GLSL.
  const hardscape=kind==='pave'||kind==='road'||kind==='stone'||kind.endsWith('广场')
  const variant=programFamily.get(kind)??(
   kind.startsWith('hx')?(kind==='hxAlloy'||kind==='hxGrit'?kind:'hxBuilding'):
   kind.startsWith('foyer')||kind.startsWith('ns')||kind.startsWith('hd')||
   /[\u4e00-\u9fff]/.test(kind)||isolated.has(kind)?kind:'base')
  m.customProgramCacheKey=()=>variant+'sx'+scale
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,projection,{sxSnow:snow,sxTime:clock,sxRain:rain,sxNight:darkness,sxPowder:snowMap,sxCover:shelter,sxTop:rainRoof,sxMirror:reflection,sxProject:surfaceMatrix,sxReflecting:reflecting})
   const decl='varying vec3 sxP; varying vec3 sxN; uniform float sxSnow,sxRain,sxTime,sxNight;\n'
   s.vertexShader=decl+s.vertexShader.replace('#include <project_vertex>',`
    vec4 sxVertex=vec4(transformed,1.);
    vec3 localNorm=normal;
    #ifdef USE_INSTANCING
      sxVertex=instanceMatrix*sxVertex;
      localNorm=mat3(instanceMatrix)*normal;
    #elif defined(USE_BATCHING)
      sxVertex=batchingMatrix*sxVertex;
      localNorm=mat3(batchingMatrix)*normal;
    #endif
    ${kind==='teak'?`
     #if defined(USE_INSTANCING) && defined(USE_MAP)
      vec2 grainShift=fract(instanceMatrix[3].xz*vec2(5.17,7.664));
      vMapUv+=grainShift;
      vNormalMapUv+=grainShift;
      vRoughnessMapUv+=grainShift;
     #endif
    `:''}
    sxP=(modelMatrix*sxVertex).xyz;sxN=normalize(mat3(modelMatrix)*localNorm);
    #include <project_vertex>
    ${scale?`vec2 sxUV=abs(sxN.y)>.65?sxP.xz:(abs(sxN.x)>.68?sxP.zy:sxP.xy);
    ${kind==='nsBoulder'?`sxUV=vec2((581.-sxP.x-sxP.z)*.70710678,sxP.y)+vec2(.213,.359)*(sxP.x-sxP.z+204.3)*.70710678;`:''}
    ${kind==='hxGrit'?`sxUV=vec2(dot(sxP.xz,vec2(.646378,.763017)),sxP.y)+vec2(.248,.398)*dot(sxP.xz,vec2(.763017,-.646378));`:''}
    sxUV /= ${scale.toFixed(2)};
    #ifdef USE_MAP
      vMapUv=sxUV;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv=sxUV;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv=sxUV;
    #endif`:''}`)
   s.fragmentShader=decl+'uniform sampler2D sxPowder,sxCover,sxTop;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    ${['ash','slate','frost','paving','jade','sand','wyStone'].includes(kind)?`
    vec3 matte=diffuseColor.rgb;
    float vein=sin(sxP.y*6.+sin(sxP.x*.63)+cos(sxP.z*1.17))*.013;
    vec3 slab=mix(diffuse,matte*1.75,.29);
    diffuseColor.rgb=slab*(1.+vein)*1.06;
    `:''}
    ${kind==='hdGranite'?`
     float chips=dot(diffuseColor.rgb,vec3(.24,.6,.16));
     vec3 mineral=texture2D(map,vMapUv*1.906+vec2(.703,.177)).rgb;
     float grit=dot(mineral,vec3(.29,.54,.17));
     diffuseColor.rgb=diffuse*(.488+1.046*grit+chips*.705);
    `:''}
    ${kind==='hxGrit'?`
    vec3 hxMineral=texture2D(map,vMapUv*2.743+vec2(.772,.436)).rgb;
    float fleck=dot(hxMineral,vec3(.2126,.7152,.0722));
    float tone=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    float salt=mix(fleck,tone,.59);
    vec2 grainUV=vMapUv*85.;
    float footprint=max(fwidth(grainUV).x,fwidth(grainUV).y);
    vec3 g=fract(floor(grainUV).xyx*vec3(.1179,.18648,.11733));
    g+=dot(g,g.yzx+33.03);
    float spots=fract((g.x+g.y)*g.z)-.5;
    float flecks=spots*(1.-smoothstep(.58,2.64,footprint));
    vec3 aggregate=vec3(1.057,1.01,.96)*(.196+salt*.734+.335*flecks);
    diffuseColor.rgb=clamp(aggregate*(.893+.107*smoothstep(.111,.32,sxP.y)),vec3(.11),vec3(.821));
    `:''}
    ${kind==='nsBoulder'?`
    vec2 nsA=vec2(581.-sxP.x-sxP.z,264.+sxP.x-sxP.z)*.70710678;
    vec3 fine=texture2D(map, vMapUv*2.261+vec2(.283,.343)).rgb;
    float grit=dot(fine,vec3(.2126,.7152,.0722));
    float stratum=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    float dressing=1.-.21*smoothstep(.331,.498,abs(fract((sxP.y-.195)/.407)-.5));
    float course=floor((sxP.y-.195)/.407+.09);
    float grain=.946+.089*sin(23.83*floor(nsA.x+.481*mod(course,2.))+course*34.4);
    vec3 mineral=mix(vec3(stratum)*vec3(1.06,1.038,1.),diffuseColor.rgb,.236);
    diffuseColor.rgb=clamp((.092+.641*mineral+.19*grit)*dressing*grain,vec3(.063),vec3(.685));
    `:''}
    ${['white','wall'].includes(kind)?`
    float patina=.952+.013*cos(sxP.z*.27+sxP.y*.23)+.011*sin(sxP.x*1.2+sxP.z*.72+sin(.3*sxP.y));
    diffuseColor.rgb*=patina;
    `:''}
    ${['hxAlloy','nsAlloy','nsTrim','nsEnamel','satin','alu','oxidised'].includes(kind)?`
    // Vary reflectance across the grain. Fade the finest lines before they alias.
    float finishCoord=(abs(sxN.y)>.56?dot(sxP.xz,vec2(.7071)):sxP.y);
    float detailWeight=1.-smoothstep(.001,.019,fwidth(finishCoord));
    float fine=sin(finishCoord*942.)*.5+.5*cos(finishCoord*1391.+sin(finishCoord*137.));
    float brush=.5+.25*sin(finishCoord*85.2)+.25*cos(finishCoord*141.6);
    diffuseColor.rgb*=.981+.034*brush+.047*fine*detailWeight;
    `:''}
    ${['nsRubber','nsMarking','nsStripe','traffic'].includes(kind)?`
    float patinaField=texture2D(sxPowder,sxP.xz*1.8+sxP.y).g;
    float scruff=texture2D(sxPowder,sxP.zx*.47+sxP.yx).b;
    diffuseColor.rgb*=clamp(.78+.25*patinaField+.26*scruff,.66,1.21);
    `:''}
    ${['hdQuartz','hdPearl','hdLimestone','hdBasalt'].includes(kind)?`
    // Honed stone with small mineral inclusions. The material keeps the
    // native ivory colour even under a cool sky.
    float speck=dot(diffuseColor.rgb,vec3(.239,.695,.066));
    diffuseColor.rgb=mix(diffuse*.943,diffuseColor.rgb*1.63,.146);
    diffuseColor.rgb*=.976+.041*sin(speck*6.8+sxP.x*.44+sxP.y*2.7);
    `:''}
    ${['hdBronze','hdWeathered'].includes(kind)?`
    vec2 metalUV=vec2(sxP.x+sxP.z*.667,sxP.y-.139*sxP.x);
    float mottling=.488*texture2D(sxPowder,metalUV*.669).r+.512*texture2D(sxPowder,metalUV*4.124).g;
    float pits=texture2D(roughnessMap,metalUV*.692).g;
    float patina=.42*mottling+.51*pits+.092;
    float exposed=dot(normalize(sxN),vec3(.81,.51,-.294));
    vec3 oxidation=mix(vec3(.981,.711,.51),vec3(1.207,1.431,1.33),smoothstep(.321,.662,patina));
    diffuseColor.rgb*=oxidation*(.891+.311*max(0.,exposed));
    diffuseColor.rgb+=vec3(.015,.012,.009)*max(0.,exposed);
    `:''}
    float facing=smoothstep(.32,.93,sxN.y);
    float puddle=clamp(.46+.22*sin(sxP.x*.8+cos(sxP.z*1.4))+.2*sin(sxP.z*2.+sin(sxP.x*.67))+.13*cos(dot(sxP.xz,vec2(3.1,.92))),0.,1.);
    float skyAccess=1.;
    if((sxSnow+sxRain)>.5&&facing>.1&&sxP.y<62.){
      vec2 groundUV=(sxP.xz+vec2(590.,880.))/vec2(1280.,2112.);
      if(all(greaterThan(groundUV,vec2(0.)))&&all(lessThan(groundUV,vec2(1.)))){
        // On bridges and upper galleries the deck itself can be the highest
        // surface. Require a separate obstruction well above the receiving face.
        float shelterWeight=textureLod(sxCover,groundUV,0.).r;
        if(sxP.y>1.38){
         float headroom=textureLod(sxTop,groundUV,0.).r*63.75-sxP.y;
         shelterWeight*=smoothstep(.81,1.615,headroom);
        }
        skyAccess=1.-shelterWeight;
      }
    }
    ${kind.startsWith('nsRoom')?`skyAccess=0.;`:''}
    float wet=${kind.startsWith('nsRoom')?'0.':'facing*sxRain*mix(.183,1.,skyAccess)'};
    diffuseColor.rgb*=mix(1.,.46,wet);
    diffuseColor.rgb*=.74+.26*smoothstep(.0,1.7,sxP.y+.12+facing*1.7);
    if(sxSnow>0. && facing>0.)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(sxPowder,sxP.xz/3.6).rgb*1.28+.18,clamp(sxSnow*facing*skyAccess*(.76+.3*puddle),0.,1.));
    ${kind==='grass'?'diffuseColor.rgb*=.87+.11*sin(sxP.x*.083+sin(sxP.z*.081))+.1*cos(sxP.z*.053+sin(sxP.x*.14));':''}
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     ${['hxAlloy','nsAlloy','nsTrim','nsEnamel','satin','alu','oxidised'].includes(kind)?`roughnessFactor=clamp(roughnessFactor+.12*(brush-.5)+.08*fine*detailWeight,.156,.94);`:''}
     ${hardscape||kind==='granite'?'roughnessFactor=clamp(.48+.58*roughnessFactor,.59,.93);':''}
     roughnessFactor=mix(roughnessFactor,.225-.16*puddle,wet);
     roughnessFactor=mix(roughnessFactor,.87,sxSnow*facing);`)
   if(kind==='grass'){
    // Broad crowns screen the direct sun. Preserve the diffuse sky bounce
    // on the turf, fading it into the direct lighting on brighter patches.
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float canopyShade=(1.-smoothstep(.012,.174,outgoingLight.g))*(1.-sxNight)*(1.-sxSnow);
     vec3 grassScatter=.206*diffuseColor.rgb+vec3(.014,.013,.006);
     outgoingLight+=grassScatter*canopyShade;
     #include <opaque_fragment>`)
   }
   if(kind.startsWith('hd')){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     if(sxP.x>505.&&sxNight>.001){
      float u=-663.-sxP.z;
      float side=clamp(sxN.x,0.,1.);
      float d=u-2.02*clamp(floor((u+1.01)/2.02),-2.,2.);
      float wash=side*exp(-pow(abs(d)/(.38+.591*sxP.y),2.))*(1.-smoothstep(1.78,3.03,sxP.y));
      outgoingLight+=sxNight*vec3(1.27,.968,.716)*(.011+.348*wash)*diffuseColor.rgb;
     }
     if(sxP.x<463.&&sxNight>.001){
      outgoingLight+=vec3(.93,.71,.404)*sxNight*diffuseColor.rgb*(.067+.311*max(0.,sxN.x-.326*sxN.y));
     }
     #include <opaque_fragment>`)
   }
   // A small analytic pool per ground-mounted floodlight. These lights, and
   // the portico downlighting, cost no extra shadow maps or point-light loops.
   if(['nsDesk','nsPlaster','nsCloth','nsIvory','nsTerrazzo','nsExtinguisher','nsLCD'].includes(kind)){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 counterSpace=vec2(abs((581.-sxP.x-sxP.z)*.70710678)-33.6,(264.+sxP.x-sxP.z)*.70710678-37.32);
     float deskEdge=smoothstep(.22,1.34,sxP.y)*.26+.64;
     float run=dot(counterSpace,vec2(.0,.91));
     float cone=1.-smoothstep(.38,3.98,length(vec2(abs(counterSpace.x)-1.53,run)));
     float key=deskEdge*(.364+cone*.58)*(.56+.44*smoothstep(-.91,.49,sxN.y));
     outgoingLight+=vec3(1.09,.865,.668)*key*(diffuseColor.rgb+.027)*(.347+sxNight*.75);
     #include <opaque_fragment>`)
   }
   if(kind.startsWith('hx')){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 hxOffset=sxP.xz+vec2(49.,-23.);
     vec2 hx=vec2(abs(dot(hxOffset,vec2(.646378,.763017))),dot(hxOffset,vec2(.763017,-.646378)));
     float booth=(smoothstep(32.05,33.21,hx.x)*(.72+.21*cos(hx.y*1.26))+
          .273*(1.-smoothstep(1.4,3.8,abs(hx.x-30.))))*(1.-smoothstep(7.31,10.31,abs(hx.y-1.31)));
     vec3 glow=vec3(1.,.813,.626)*(.303+.697*sxNight);
     outgoingLight+=glow*(.035+diffuseColor.rgb)*booth*(.626+.297*sxN.y);
     float uplight=(1.-smoothstep(1.21,4.24,abs(hx.y-49.61)))*(1.-smoothstep(2.1,2.76,hx.x));
     float wash=.63+.26*cos(4.36*hx.x)*(1.-.31*sxP.y);
     outgoingLight+=vec3(1.,.874,.731)*uplight*(diffuseColor.rgb+.012)*(.121+.481*sxNight*wash);
     #include <opaque_fragment>`)
   }
   if(['ash','slate','frost','jade','sand','nsBoulder','ink','南山浅米色外墙'].includes(kind)){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 ns=vec2(581.-sxP.x-sxP.z,264.+sxP.x-sxP.z)*.70710678;
     ${kind==='南山浅米色外墙'?`
      float nsArch=smoothstep(11.,16.7,sxP.y)*(1.-smoothstep(18.,26.,abs(ns.x)));
      float nsPool=1.-smoothstep(6.,17.,abs(ns.y+40.8));
      outgoingLight+=sxNight*vec3(.94,.818,.694)*nsArch*nsPool*(.101+.024*cos(ns.x*.871));
      float collar=1.-smoothstep(.15,.39,abs(sxP.y-13.618));
      outgoingLight+=vec3(.746,.857,.84)*collar*nsArch*nsPool*sxNight;
     `:kind==='ink'?`
      outgoingLight+=sxNight*vec3(.379,.193,.063)*smoothstep(13.8,15.,sxP.y);
     `:`
      float nsStone=(1.-smoothstep(6.1,6.5,abs(ns.x)))*(1.-smoothstep(.65,.85,abs(ns.y-41.3)))*(1.-smoothstep(1.89,2.,sxP.y));
      float nsDist=ns.x-2.02*clamp(floor(ns.x/2.02+.5),-2.,2.);
      float fan=exp(-pow(abs(nsDist)/(.43+.48*sxP.y),2.))*(1.-smoothstep(1.64,2.2,sxP.y));
      outgoingLight+=nsStone*vec3(1.,.775,.484)*(.037+sxNight*(.021+.118*fan));
     `}
     #include <opaque_fragment>`)
   }
   if(hardscape){
    s.fragmentShader=raindrops+projectedUV+'uniform sampler2D sxMirror; uniform mat4 sxProject; uniform float sxReflecting;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     if(sxRain>.0&&sxReflecting<.5&&facing>.1&&sxP.y<.36){
      vec4 mirrorUV=sxProject*vec4(sxP,1.);
      vec2 uv2=projectReflection(mirrorUV);
      vec2 wave=vec2(sin(sxP.z*77.+sxTime*3.+sin(sxP.x*19.)),cos(sxP.x*32.+sin(sxP.z*17.+sxTime)));
      float localReach=1.-smoothstep(6.,17.,distance(cameraPosition,sxP));
      vec2 ring=vec2(0.);
      if(localReach>.0&&skyAccess>.3)ring=surfaceRain(sxP.xz,sxTime)*localReach;
      uv2+=wave*vec2(.00135,.0046)*(1.-.58*puddle)+ring*vec2(.006,.023);
      outgoingLight+=vec3(.056,.088,.121)*length(ring)*puddle;
      vec3 spec=texture2D(sxMirror,clamp(uv2,.0,1.)).rgb;
      float grazing=1.-max(.0,dot(normalize(cameraPosition-sxP),vec3(.0,1.,.0)));
      outgoingLight=mix(outgoingLight,spec,.56*wet*grazing*(.24+.76*smoothstep(.23,.74,puddle)));
     }
     #include <opaque_fragment>`)
   }
   // Diffuse light reaching the exterior through nearby glazing. Model
   // the opening as a short strip. Back walls and floors above are cut off.
   if(!['glass','lit','lightglass','darkglass','blueglass','foyer','patrolglass','hxTransom','hxSky','nsPanel','brass','traffic'].includes(kind)){
    Object.assign(s.uniforms,leak)
    s.fragmentShader='uniform vec4 sxSill[5],sxReveal[5]; uniform int sxSources;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     if(sxSources>0&&sxNight>.01&&distance(sxP,cameraPosition)<22.){
       float fill=0.;
       for(int j=0;j<5;j++){
        if(j>=sxSources)break;
        vec4 center=sxSill[j],shape=sxReveal[j];
        vec3 rel=sxP-center.xyz;
        float forward=dot(rel.xz,shape.xy);
        if(forward<-.21||forward>4.8||rel.y<-.51||rel.y>shape.w+.44)continue;
        vec2 tangent=vec2(shape.y,-shape.x);
        float x=dot(rel.xz,tangent),end=max(0.,abs(x)-shape.z);
        vec2 delta=rel.xz-clamp(x,-shape.z,shape.z)*tangent;
        vec3 fromLamp=vec3(delta.x,rel.y-shape.w*.67,delta.y);
        float incidence=clamp(.31-.87*dot(normalize(sxN),normalize(fromLamp)),.045,1.);
        float edge=1.-smoothstep(.41,1.837,end);
        float throwLight=.117/(.691+forward*forward*.82+end*end);
        float reach=1.-smoothstep(2.28,4.74,forward);
        float gap=1.-smoothstep(shape.w,shape.w+.418,rel.y);
        float structure=.886+.114*cos(5.294*x);
        fill+=incidence*edge*reach*gap*structure*throwLight*center.w;
       }
       outgoingLight+=fill*sxNight*(diffuseColor.rgb+.058)*vec3(1.61,1.08,.601);
     }
     #include <opaque_fragment>`)
   }
   if(kind==='foyer'){
    // Dynamic, off-axis portal views. One surface across all the individual
    // panes preserves the sight line across every mullion and safety band.
    Object.assign(s.uniforms,lobbies)
    s.vertexShader='uniform vec4 doorA,doorB; varying vec4 hallFrame;\n'+s.vertexShader.replace('#include <project_vertex>',`
     hallFrame=vec4(uv,0.,0.);
     #ifdef USE_INSTANCING
      vec2 c=instanceMatrix[3].xz;
      if(normal.z>.98){
       hallFrame.z=(1.-step(.14,distance(doorA.xy,c)))*doorA.z;
       hallFrame.w=(1.-step(.14,distance(doorB.xy,c)))*doorB.z;
      }
     #endif
     #include <project_vertex>`)
    s.fragmentShader='uniform float sxReflecting; uniform sampler2D frontA,frontB; varying vec4 hallFrame;\n'+s.fragmentShader
     .replace('#include <opaque_fragment>',`
      float activeHall=max(hallFrame.z,hallFrame.w)*(1.-sxReflecting);
      if(activeHall>.0001){
       vec2 p=clamp(hallFrame.xy,.001,.999);
       vec3 inside=hallFrame.z>hallFrame.w?texture2D(frontA,p).rgb:texture2D(frontB,p).rgb;
       float hotspot=smoothstep(.774,.956,max(inside.r,inside.g));
       vec3 exposure=mix(vec3(.224,.239,.25),vec3(.658,.476,.304),sxNight);
       float f=1.-clamp(dot(normalize(cameraPosition-sxP),sxN),0.,1.);
       vec3 trans=inside*exposure+hotspot*(.193+.983*sxNight)*vec3(.97,.866,.617);
       vec3 pane=trans*(1.-.519*f*f)+outgoingLight*.139;
       outgoingLight=mix(outgoingLight,pane,activeHall);
      }
      #include <opaque_fragment>`)
   }
   if(kind==='glass'||kind==='lit'){
    const glassVars='varying vec2 sxPane; varying vec2 sxSeed; varying vec2 sxDir;\n'
    s.vertexShader=glassVars+s.vertexShader.replace('#include <project_vertex>',`
     sxPane=uv;sxSeed=vec2(.277,.045);sxDir=vec2(0.);
     #ifdef USE_INSTANCING
      vec3 centre=instanceMatrix[3].xyz;
      vec2 jitter=vec2(dot(centre,vec3(.53,.25,.319)),dot(centre,vec3(-.53,.8,.43)));
      sxSeed=fract(1718.541*sin(jitter));
      vec3 vToEye=cameraPosition-sxP;
      vec3 t=normalize(mat3(instanceMatrix)*vec3(1.,0.,0.));
      vec3 b=normalize(mat3(instanceMatrix)*vec3(0.,1.,0.));
      sxDir=vec2(dot(t,vToEye),dot(b,vToEye))/max(abs(dot(vToEye,sxN)),.04);
     #endif
     #include <project_vertex>
    `)
    s.fragmentShader=glassVars+s.fragmentShader
   }
   if(['glass','lit','lightglass','darkglass','blueglass','brass'].includes(kind)){
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     ${['glass','lit'].includes(kind)?'':'float r=fract(sin(dot(floor(sxP/vec3(3.6,3.9,3.6)),vec3(15.21,72.5,41.4)))*717.88);'}
     ${['glass','lit'].includes(kind)?`
     float r=sxSeed.x,d=sxSeed.y;
     vec2 P=sxPane;
     float dist2eye=length(cameraPosition-sxP);
     float closeup=(1.-smoothstep(56.,148.,dist2eye))*step(abs(sxN.y),.15);
     float venetian=(1.-smoothstep(.006,.019,fwidth(P.y)));
     vec2 back=P-.24*clamp(sxDir,vec2(-3.),vec2(3.));
     float upper=smoothstep(.96,1.,back.y),lower=1.-smoothstep(.01,.04,back.y);
     float side=smoothstep(.48,.51,abs(back.x-.5));
     vec3 room=mix(vec3(.037,.049,.055),vec3(.122,.133,.127),r);
     room*=1.+.085*d+.24*side-.31*upper-.27*lower;
     float shutters=smoothstep(.69-.37*r,.713-.37*r,P.y-.034*sxDir.y)*step(.48,d);
     float slats=.72+.19*venetian*cos((P.y-.034*sxDir.y)*214.);
     float drape=step(.58,r)*smoothstep(.238+.19*d,.255+.19*d,abs(P.x-.5-.028*sxDir.x));
     float pleat=.82+.17*venetian*cos((P.x-.028*sxDir.x)*129.);
     room=mix(room,vec3(.245,.236,.213)*slats,shutters);
     room=mix(room,mix(vec3(.172,.158,.135),vec3(.178,.202,.215),d)*pleat,drape);
     float edge=min(min(P.x,P.y),min(1.-P.x,1.-P.y));
     float rim=smoothstep(.0,.031,edge);
     vec3 eye=normalize(cameraPosition-sxP);
     float skylight=smoothstep(-.08,.37,-eye.y);
     vec3 paneMix=mix(diffuseColor.rgb*(.68+.48*r),room,.65*closeup);
     float lightMix=(.25+.59*skylight)*(.86+.28*d);
     diffuseColor.rgb=(paneMix+vec3(.036,.063,.089)*lightMix)*(.76+.24*rim);
     float glow=(.51+.62*d)*(1.-.35*shutters-.27*drape)*(.62+.38*rim);
     totalEmissiveRadiance+=vec3(.074,.115,.157)*lightMix*rim*(1.-sxNight)*.64;
     `:kind.includes('glass')?`
     float pane=fract(sxP.y*.252);
     float blinds=step(pane,.51+.23*r)*step(.71,r);
     float louvre=1.-smoothstep(.024,.11,fwidth(sxP.y));
     float shine=.74+.19*abs(dot(sxN,normalize(cameraPosition-sxP)))+.21*r;
     float slats=.067+.016*cos(sxP.y*90.)*louvre;
     diffuseColor.rgb=diffuseColor.rgb*shine+blinds*slats+vec3(.017,.023,.027)*(.12+1.29*r);
     diffuseColor.rgb*=.88+.12*smoothstep(.0,.16,pane);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.36,1.11,.86),.66*smoothstep(.58,.76,r));
     float glow=mix(.57,1.24,smoothstep(.04,.83,pane))*(1.-.47*blinds);
     `:'float glow=1.;'}
     
     totalEmissiveRadiance+=vec3(1.,.64,.32)*sxNight*glow*${kind==='lit'?'1.29':kind==='brass'?'mix(.53,.181,(1.-smoothstep(2.,4.,sxP.y))*step(290.,sxP.z)*step(sxP.x,201.))':kind==='darkglass'?'(.09+.29*r)':kind==='lightglass'?'.69':'(.032+step(.64,r)*.9*r)'};`)
   }
  }
  return m
 }
 const palette={wyStone:[0xb7b09e,'concrete_floor_02',3.52],basalt:[0x616c75,'concrete_wall_003',1.6],granite:[0xa1acb7,'concrete_floor_02',1.45],wall:[0xe6e2d7],brick:[0xe7ded0, 'brick_wall_001',3.2],stone:[0xc4cbd7,'concrete_floor_02',4.2],concrete:[0xfaf9f1,'concrete_wall_003',4],glass:[0x426071,null,0,.21,.37],darkglass:[0x233643,null,0,.185,.261],blueglass:[0x466f8e,null,0,.176,.425],roof:[0x474a4e],metal:[0x737974,null,0,.46,.51],wood:[0x8f6444],teak:[0xfff6e9,'fine_grained_wood',0,.758],white:[0xeceae3],dark:[0x2d3638],red:[0x994339],lit:[0x5f737a,null,0,.21,.37],road:[0xdfdfdf,'asphalt_02',5],pave:[0xc8d5dd,'concrete_pavers_02',3.3],grass:[0x97c77d,'grass_ground',4.3],earth:[0xb5b3a1,'brown_mud_leaves_01',6.07],generic:[0xffffff]}
 function mat(k){
  if(k?.isMaterial)return k
  if(materials[k])return materials[k]
  if(typeof k==='string'&&k.startsWith('foyer')){
   const m=new T.MeshStandardMaterial({color:0x263942,roughness:.216,metalness:.22,envMapIntensity:.417})
   m.name=k
   return materials[k]=shade(m,0,k)
  }
  const [color,name,scale=0,roughness=.84,metalness=.01]=palette[k]||[k]
  const m=new T.MeshStandardMaterial({color,roughness,metalness})
  if(name){
   let arm=['grass','pave','earth'].includes(k)
   m.map=tex(name+(k==='brick'?'_diffuse':k==='teak'?'_col':'_diff')+'_1k.jpg',true)
   m.normalMap=tex(name+'_nor_gl_1k.jpg')
   m.roughnessMap=tex(name+(arm?'_arm':'_rough')+'_1k.jpg')
   if(k==='teak')m.color.multiplyScalar(4.45)
   m.normalScale.setScalar(k==='grass'?.61:k==='teak'?.381:.46)
  }
  m.name=String(k);return materials[k]=shade(m,scale,String(k))
 }
 const cube=new T.BoxGeometry(),cyls={},o=new T.Object3D()
 let detailed=false,paint='generic'
 function batch(geo,m,x,y,z,w,h,d,a=0,color=null,tag='',pitch=0){
  if(Math.min(w,h,d)<=0)return
  if(typeof m==='number'||typeof m==='string'&&m.startsWith('#')){color=m;m=paint}
  const surface=mat(m)
  const cell=geo.userData.blades?48:tag.startsWith("tree")||geo.farShell?106:detailed?119:236
  const key=[geo.id,surface.id,Math.floor(x/cell),Math.floor(z/cell),+detailed,tag].join(':')
  let q=batches.get(key)
  if(!q){q=groupFor(geo,surface,tag);batches.set(key,q)}
  o.position.set(x,y,z);o.rotation.set(0,a,pitch,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
  stage(q,o.matrix.elements,color)
 }
 batch.pitch=true
 function box(m,x,y,z,w,h,d,a){batch(cube,m,x,y,z,w,h,d,a)}
 function cyl(m,x,y,z,t,b,h,n=12){
  let R=Math.max(t,b),rt=+(t/R).toFixed(2),rb=+(b/R).toFixed(2),key=[rt,rb,n].join()
  batch(cyls[key]??=new T.CylinderGeometry(rt,rb,1,n),m,x,y,z,R,h,R)
 }
 let tinted
 function add(mesh){
  if(!mesh.isMesh||mesh.isInstancedMesh||Array.isArray(mesh.material)){scene.add(mesh);return}
  let g=mesh.geometry
  mesh.updateMatrix()
  if(!mesh.matrix.equals(new T.Matrix4()))g=g.clone().applyMatrix4(mesh.matrix)
  if(!g.attributes.normal)g.computeVertexNormals()
  if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
  if(!g.boundingSphere)g.computeBoundingSphere()
  // Bake plain solid colours per vertex. A stone course and a painted trim
  // can then share one static draw in the same tile without sharing a tint.
  let surface=mesh.material
  if(/^\d+$/.test(surface.name)&&!surface.map&&!g.attributes.color&&!surface.transparent){
   if(!tinted){
    tinted=shade(new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:.01}),0,'generic')
    tinted.name='城市定色'
   }
   if(mesh.geometry===g)g=g.clone()
   const colors=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<colors.length;i+=3)surface.color.toArray(colors,i)
   g.setAttribute('color',new T.BufferAttribute(colors,3))
   surface=tinted
  }
  let p=g.boundingSphere.center,k=[surface.id,Math.floor(p.x/320),Math.floor(p.z/320),+detailed,!!g.index,Object.keys(g.attributes).sort()].join()
  if(!extra.has(k))extra.set(k,{m:surface,gs:[],detail:detailed})
  extra.get(k).gs.push(g)
 }
 // Repeated door labels can share a canvas and a mip chain. Keep the
 // material and visibility independent, and never cache an artwork callback.
 const letters=new Map()
 function lettering(text,width,color,bg,art){
  const key=art?.draw?null:JSON.stringify([text,width,color,bg])
  if(key&&letters.has(key))return letters.get(key)
  let c=document.createElement('canvas');c.width=width;c.height=160
  if(art?.draw){c.width=art.width||768;c.height=art.height||544}
  let g=c.getContext('2d'),css=k=>typeof k==='number'?'#'+new T.Color(k).getHexString():k
  if(bg){g.fillStyle=css(bg);g.fillRect(0,0,c.width,160)}
  g.textAlign='center';g.textBaseline='middle';g.font='bold 110px "KaiTi","Microsoft YaHei"';g.fillStyle=css(color)
  if(art?.draw)art.draw(g,c.width,c.height)
  else g.fillText(text,c.width/2,84,c.width*.94)
  let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  if(key)letters.set(key,t)
  return t
 }
 function label(text,x,y,z,w,h,a=0,color='#fff',bg,art=null){
  const t=lettering(text,Math.min(2048,Math.max(256,Math.round(w/h*160))),color,bg,art)
  let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
  if(art?.gain)m.material.color.multiplyScalar(art.gain)
  m.userData.range=art?.range??1
  m.name=text;m.position.set(x,y,z);m.rotation.y=a;scene.add(m);signs.push(m)
 }
 function track(m,d,tag=''){
  m.castShadow=!d&&!(m.material.transparent||tag==='noshadow'||tag==='treefar')
  m.receiveShadow=true;m.updateMatrix();m.matrixAutoUpdate=false
  scene.add(m)
  if(m.isInstancedMesh)m.computeBoundingSphere()
  else if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
  let s=(m.boundingSphere||m.geometry.boundingSphere).clone().applyMatrix4(m.matrix)
  levels.push({m,s,d,tag,origin:m.geometry.farShell?m.geometry:null})
 }
 // Stage only the twelve variable elements of each affine transform.
 // Pages grow gradually so sparsely populated edge cells stay small.
 // Classify before narrowing to float, preserving ties at the LOD cut-offs.
 const cut=[2.25,1.16,.642,.332,.157,.078,0]
 const primitives=new Set(['BoxGeometry','CylinderGeometry','PlaneGeometry','SphereGeometry'])
 function groupFor(geo,surface,tag){
  const sorted=(!tag||tag==='noshadow')&&primitives.has(geo.type)
  return {geo,surface,tag,detail:detailed,pages:[],total:0,tints:0,bins:sorted?new Uint32Array(7):null}
 }
 function stage(q,M,color){
  let page=q.pages.at(-1)
  if(!page||page.n===page.limit){
   const limit=page?Math.min(1024,page.limit*4):4
   page={n:0,limit,affine:new Float32Array(12*limit),rgb:[],order:q.bins?new Uint8Array(limit):null}
   q.pages.push(page)
  }
  const j=page.n++,k=12*j,a=page.affine
  if(parts.capturing)parts.stage(page,j,q)
  q.total++
  if(color!==null){page.rgb[j]=color;q.tints++}
  if(q.bins){
   const w=Math.hypot(M[0],M[1],M[2]),h=Math.hypot(M[4],M[5],M[6])
   const d=q.geo.type==='PlaneGeometry'?0:Math.hypot(M[8],M[9],M[10])
   const l=Math.max(w,h,d),b=w+h+d-l-Math.min(w,h,d),score=.074*l+b
   let rank=0
   while(rank<6&&score<cut[rank])rank++
   page.order[j]=rank
   q.bins[rank]++
  }
  a[k]=M[0];a[k+1]=M[1];a[k+2]=M[2]
  a[k+3]=M[4];a[k+4]=M[5];a[k+5]=M[6]
  a[k+6]=M[8];a[k+7]=M[9];a[k+8]=M[10]
  a[k+9]=M[12];a[k+10]=M[13];a[k+11]=M[14]
 }
 // The InstancedMesh constructor has filled the homogeneous row with
 // 0,0,0,1. Write the other values directly into the final, stable LOD
 // prefixes. Aerial tree batches share the pages until both draws exist.
 function transfer(q,m){
  const matrix=m.instanceMatrix.array,rgb=new T.Color()
  const ranked=q.bins&&(!q.tints||q.tints===q.total)
  const pos=ranked?new Uint32Array(7):null
  if(ranked)for(let j=1;j<7;j++)pos[j]=pos[j-1]+q.bins[j-1]
  let offset=0
  for(const page of q.pages){
   const a=page.affine
   for(let j=0;j<page.n;j++){
    const n=ranked?pos[page.order[j]]++:offset++,k=12*j,i=16*n
    matrix[i]=a[k];matrix[i+1]=a[k+1];matrix[i+2]=a[k+2]
    matrix[i+4]=a[k+3];matrix[i+5]=a[k+4];matrix[i+6]=a[k+5]
    matrix[i+8]=a[k+6];matrix[i+9]=a[k+7];matrix[i+10]=a[k+8]
    matrix[i+12]=a[k+9];matrix[i+13]=a[k+10];matrix[i+14]=a[k+11]
    if(page.labels)parts.assign(page,j,m,n)
    if(q.tints)m.setColorAt(n,rgb.set(page.rgb[j]??0xffffff))
   }
  }
  return pos
 }
 // Pool repeated, opaque scenery across tiles while walking. The original
 // tiles still choose their own LOD, near detail and shadow membership.
 // Never combine geometry with per-instance attributes such as local
 // reflection probes, translucent sorting, or animated instance matrices.
 const packed=[]
 function prepareBatches(){
  const stands=new Map(),groups=new Map()
  for(const b of levels){
   const {m,tag}=b
   if(tag==='treeview'){stands.set(m.geometry,m);continue}
   if(!m.isInstancedMesh||m.parent!==scene||b.d||b.local||b.foliage||
      tag==='treenear'||tag==='fringe'||m.material.transparent||!m.material.depthWrite)continue
   const g=b.origin?.farShell||m.geometry
   if(Object.values(g.attributes).some(a=>a.isInstancedBufferAttribute))continue
   const key=[g.id,m.material.id,+!!m.instanceColor,tag].join(':')
   let row=groups.get(key)
   if(!row)groups.set(key,row={g,bins:[],size:0})
   row.bins.push(b)
   row.size+=m.instanceMatrix.count
  }
  for(const {g,bins,size} of groups.values()){
   const {m:first,tag}=bins[0],stand=tag==='treefar'
   if(!stand&&(bins.length<9||size>5600||size*g.attributes.position.count>355000))continue
   const m=stand?stands.get(g):new T.InstancedMesh(g,first.material,size)
   if(!m||m.instanceMatrix.count!==size)continue
   if(!stand){
    m.name=first.name
    m.receiveShadow=first.receiveShadow
    if(first.instanceColor)m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(size*3),3)
    m.boundingSphere=new T.Sphere()
    for(const b of bins)m.boundingSphere.union(b.s)
    scene.add(m)
   }
   m.visible=false
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.instanceColor?.setUsage(T.DynamicDrawUsage)
   m.userData.lodBatch=true
   packed.push({m,bins,stand,previous:new Int32Array(bins.length).fill(-1)})
  }
 }
 function invalidateBatches(){
  for(const row of packed)row.previous.fill(-1)
 }
 function packDistant(overview){
  for(const {m,bins,stand,previous} of packed){
   // The tree overview already owns a full buffer for each species.
   // Reconstruct the full stand on ascent. Below that height, leave
   // individual shadow-casting tiles under the usual frustum tests.
   const all=overview&&stand
   let changed=false
   for(let j=0;j<bins.length;j++){
    const b=bins[j].m
    const n=all||b.visible&&!b.castShadow&&b.geometry===m.geometry?b.count:0
    if(n)b.visible=false
    if(n!==previous[j]){changed=true;previous[j]=n}
   }
   if(changed){
    let count=0
    for(let j=0;j<bins.length;j++){
     const n=previous[j]
     if(!n)continue
     const src=bins[j].m
     const mat=src.instanceMatrix.array
     m.instanceMatrix.array.set(n*16===mat.length?mat:mat.subarray(0,16*n),count*16)
     if(m.instanceColor){
      const rgb=src.instanceColor.array
      m.instanceColor.array.set(n*3===rgb.length?rgb:rgb.subarray(0,3*n),count*3)
     }
     count+=n
    }
    m.count=count
    if(count)for(const a of [m.instanceMatrix,m.instanceColor])if(a){
     a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize)
     a.needsUpdate=true
    }
   }
   m.visible=m.count>0
   m.castShadow=all
  }
 }
 function flush(){
  // Aerial views include the entire active tree grid. Coalesce it into one
  // draw per species. The original neighbourhood tiles are kept for walking.
  const crowns=new Map(),simpleShrub=new T.IcosahedronGeometry(1,0)
  for(const b of batches.values())if(b.tag==='treefar'){
   let row=crowns.get(b.geo.id)
   if(!row){
    row=groupFor(b.geo,b.surface,'treeview')
    row.detail=b.detail
    crowns.set(b.geo.id,row)
   }
   row.total+=b.total
   row.tints+=b.tints
   for(const page of b.pages)row.pages.push(page)
  }
  for(const q of [...batches.values(),...crowns.values()]){
   const {geo,surface,detail,tag}=q
   const m=new T.InstancedMesh(geo,surface,q.total)
   const limits=transfer(q,m)
   q.pages.length=0
   if(surface.userData.depth)m.customDepthMaterial=surface.userData.depth
   m.name=tag||surface.name;track(m,detail,tag)
   const entry=levels[levels.length-1]
   entry.thresholds=limits
   if(geo.type==='IcosahedronGeometry'&&geo.attributes.position.count===240)entry.foliage={near:geo,far:simpleShrub}
   entry.local=geo.userData.blades
   entry.radius=geo.userData.distScale||1
   if(geo.userData.limit)entry.reachLimit=geo.userData.limit
  }
  batches.clear()
  for(let {m,gs,detail} of extra.values()){
   let g=gs.length===1?gs[0]:mergeGeometries(gs)
   if(g)track(new T.Mesh(g,m),detail);else for(let a of gs)track(new T.Mesh(a,m),detail)
  }extra.clear()
 }
 function cull(p,q){
  let aerial=Math.max(0,p.y-18)*2.9
  const cutoff=[53,86,136,196][q],overview=p.y>Math.max(284,cutoff+142)
  const pixel=[.00342,.00249,.00183,.00104][q]
  for(let {m,s,d,tag,origin,thresholds,local,foliage,radius=1,reachLimit=Infinity} of levels){
   let dist=p.distanceTo(s.center)-s.radius
   if(tag==='treeview'||tag==='treefar'||tag==='treenear'){
    m.visible=overview?tag==='treeview':tag==='treenear'?dist<cutoff:tag==='treefar'&&dist>=cutoff&&dist<aerial+[385,575,775,1040][q]
   }else{
    const reach=local?cutoff*.426:d?cutoff:aerial+[410,630,875,1200][q]
    m.visible=dist<reach&&dist<reachLimit
   }
   if(origin)m.geometry=dist<cutoff*radius?origin:origin.farShell
   if(foliage&&m.visible)m.geometry=dist<cutoff*.57?foliage.near:foliage.far
   if(tag==='pool')m.visible=dist<[46,73,116,187][q]
   if(tag==='frond'||tag.startsWith('bloom.'))m.visible=dist<[119,174,259,375][q]+Math.min(586,aerial)
   if(tag==='broad')m.visible=dist<[133,236,357,536][q]+Math.min(110,aerial)
   if(tag==='postservice')m.visible=dist<[67,112,162,233][q]
   if(tag==='glyph')m.visible=dist<aerial+[108,155,240,336][q]
   if(m.visible&&thresholds){
    const screen=pixel*Math.max(0,dist,p.y-57)
    const k=screen>1.16?0:screen>.642?1:screen>.332?2:screen>.157?3:screen>.078?4:screen>.034?5:6
    m.count=thresholds[k]
    m.visible=m.count>0
   }
   if(tag==='bloom.tulip')m.castShadow=m.visible&&q>0&&dist<[0,21,34,46][q]
   if(local&&d&&m.customDepthMaterial)m.castShadow=m.visible&&q>0&&dist<[0,12,24,32][q]
   if(!d&&tag!=='noshadow'&&tag!=='fringe')m.castShadow=m.visible&&dist<Math.max(116,Math.min(1950,p.y*4.5))&&!m.material.transparent&&(tag!=='treefar'||p.y>27)
  }
  packDistant(overview)
  for(let m of signs)m.visible=m.position.distanceTo(p)<[65,110,155,220][q]*m.userData.range
 }
 const flowers=nursery({batch,rain,snow,clock,darkness,airspeed})
 const surfaces=surfaceCells(grounds,limits)
 function ground(x,z,y=Infinity,skip){
  let h=0
  // The original offline route tool extracts just this function and
  // grounds. It has no index, so visit the very same list in order.
  for(let f of typeof surfaces==='function'?surfaces(x,z):grounds){
   const [a,b,c,d]=f.bounds??=limits(f.poly)
   if(x<a||z<b||x>c||z>d||!polygon(f.poly,x,z))continue
   let v=f.layerQuery?f.height(x,z,y):typeof f.height==='function'?f.height(x,z):f.height
   if((!f.multi||y>=v-.5)&&v>h&&(!skip||f.natural||!skip(v)))h=v
  }return h
 }
 return {parts,restPlaces:[],paint:m=>{paint=m??'generic'},signs,sites,site,lobbies,shelter,rainRoof,leak,flowers,airspeed,advanceAir,projection,reflection,reflecting,surfaceMatrix,obstacles,grounds,lamps,box,cyl,label,add,mat,detail:t=>detailed=t,ground,batch,flush,cull,prepareBatches,invalidateBatches,rain,snow,darkness,clock,scene,shade,levels}
}
export const angle=-Math.atan2(157,133),R=Math.cos(angle),F=-Math.sin(angle)
export const gatePoint=(x,z)=>[-49+x*R-z*F,23+x*F+z*R]
export const rect=(x,z,w,d,fn=(x,z)=>[x,z])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>fn(x+i*w/2,z+j*d/2))
export async function landmarks(map,kit){
 const {scene,obstacles,grounds,shade}=kit
 const loader=new GLTFLoader()
 let ids=[]
 if(loader.setMeshoptDecoder){
  const {MeshoptDecoder}=await import('./vendor/meshopt_decoder.module.js')
  loader.setMeshoptDecoder(MeshoptDecoder)
 }
 await Promise.all([['gate',-49,23,angle],['hall',108,-110,0],['library',0,-166,0],['nanshan',158.5,422.5,Math.PI*.75],['hedong',509,-663,Math.PI*.5],['eastsquare',509,-663,Math.PI*.5],['yue',108,-308,0]].map(async([key,x,z,a])=>{
  const gltf=await loader.loadAsync('assets/'+key+'-runtime.glb')
  let model=gltf.scene;model.name=key;model.position.set(x,key==='hall'||key==='yue'?0:.02,z);model.rotation.y=a
  if(key==='nanshan')openGatePost(model)
  if(key==='hall'){
   if(model.children.length&&kit.scene?.isScene)await drawAuditorium(model,kit,tex,kit.hallCodec)
   scene.add(model)
   return
  }
  model.traverse(o=>{
   if(!o.isMesh)return
   let m=o.material;m.side=T.DoubleSide
   o.castShadow=!['patrolglass','hxTransom','hxSky','nsPanel'].includes(m.name);o.receiveShadow=true
   if(!m.userData.ready){
    let masonry=['ash','frost','slate','yueBase','paving','jade','sand','hdQuartz','hdPearl','hdLimestone','hdBasalt'].includes(m.name)
    if(masonry){
     const src=m.name==='paving'?'concrete_floor_02':'concrete_wall_003'
     m.map=tex(src+'_diff_1k.jpg',true);m.normalMap=tex(src+'_nor_gl_1k.jpg');m.roughnessMap=tex(src+'_rough_1k.jpg')
     m.normalScale.setScalar(.25);m.roughness=.85
    }
    if(m.name==='nsBoulder'||m.name==='hxGrit'||m.name==='hdGranite'){
     m.map=tex('rock_boulder_dry_diff_1k.jpg',true)
     m.normalMap=tex('rock_boulder_dry_nor_gl_1k.jpg')
     m.roughnessMap=tex('rock_boulder_dry_rough_1k.jpg')
     m.normalScale.setScalar(1.13);m.roughness=.918
    }
    const copper=m.name==='hdWeathered'||m.name==='hdBronze'
    if(copper){
     m.normalMap=tex('rusty_iron_02_nor_gl_1k.jpg');m.normalScale.setScalar(.297)
     m.roughnessMap=tex('rusty_iron_02_rough_1k.jpg')
     m.roughness=.956
    }
    shade(m,masonry?3.4:copper?1.47:m.name==='nsBoulder'?1.22:m.name==='hxGrit'?.584:m.name==='hdGranite'?.368:0,m.name);m.userData.ready=true
    if(m.name==='hdRed'){m.envMapIntensity=1.225;m.emissive.setHex(0x250104);m.emissiveIntensity=.37}
    if(key==='nanshan'&&masonry){m.normalScale.setScalar(.67);m.roughness=.76}
    if(m.name==='hxGrit'){m.normalScale.setScalar(.58);m.roughness=.772}
    if(m.name==='hdGranite'){m.normalScale.setScalar(.24);m.roughness=.78}
    if(m.name==='hdMotto'){m.envMapIntensity=1.372;m.emissive.setHex(0x301d09)}
    if(m.name==='hxAlloy')m.envMapIntensity=1.925
    if(['hxTransom','hxSky'].includes(m.name)){
     m.transparent=true;m.depthWrite=false;m.side=T.FrontSide
     m.envMapIntensity=m.name==='hxSky'?1.577:1.943;m.opacity=m.name==='hxSky'?.446:.276
    }
    if(m.name==='hxVermilion'){m.emissive.setHex(0x470605);m.emissiveIntensity=.551}
    if(m.name==='liBulb'){m.emissive.setHex(0xfff3dc);m.emissiveIntensity=1.256}
    if(m.name==='liTrim'){m.emissive.setHex(0x292f39);m.emissiveIntensity=.684;m.metalness=.226;m.roughness=.41;m.envMapIntensity=1.739}
    if(m.name==='liTile'){m.envMapIntensity=1.35;m.roughness=.572;m.metalness=.167}
    if(m.name==='hxWhiteLight'){m.emissive.setHex(0xdfedea);m.emissiveIntensity=.683}
    if(m.name==='hxLine'){m.emissive.setHex(0xffdea3);m.emissiveIntensity=1.34}
    if(m.name==='hxSignal'){m.emissive.setHex(0x35cd8d);m.emissiveIntensity=.899}
    if(m.name==='hxLCD'){m.emissive.setHex(0x365978);m.emissiveIntensity=.727}
    if(m.name==='nsSignal'){m.emissive.setHex(0x30ca81);m.emissiveIntensity=.998}
    if(m.name==='nsDisplay'){m.emissive.setHex(0x102a33);m.emissiveIntensity=.619}
    if(['nsAlloy','nsEnamel','alu','satin'].includes(m.name))m.envMapIntensity=1.47
    if(m.name==='nslight'){m.emissive.setHex(0xffdea8);m.emissiveIntensity=.53}
    if(m.name==='patrolglass'){
     m.color.setHex(0x61818c);m.opacity=.467;m.metalness=.258;m.roughness=.116;m.envMapIntensity=1.746
     m.transparent=true;m.depthWrite=false;m.side=T.FrontSide
    }
    if(m.name==='nsPanel'){
     m.color.setHex(0x96a4b4);m.opacity=.426;m.metalness=.226;m.roughness=.127;m.envMapIntensity=2.22
     m.transparent=true;m.depthWrite=false;m.side=T.FrontSide
    }
    if(m.name==='nsLCD'){m.emissive.setHex(0x467889);m.emissiveIntensity=.962}
    if(m.name==='patroloak'){m.emissive.setHex(0x502f16);m.emissiveIntensity=.617}
    if(m.name==='brass'){m.color.setHex(0xc08333);m.metalness=.54;m.emissive.setHex(0x301805)}
    if(key==='nanshan'&&m.name==='brass'){
     m.roughness=.323;m.envMapIntensity=2.32;m.color.setHex(0xf1c79b);m.metalness=.436
     m.emissive.setHex(0x9c6844);m.emissiveIntensity=.766
    }
    if(m.name==='darkglass'){m.color.setHex(0x75695f);m.metalness=.185;m.roughness=.33;m.envMapIntensity=1.87}
   }
  });scene.add(model)
  if(['gate','nanshan','hedong','eastsquare','yue'].includes(key)&&kit.levels?.push&&model.updateMatrixWorld){
   model.updateMatrixWorld(true)
   model.traverse(o=>{
    if(!o.isMesh)return
    o.geometry.computeBoundingSphere()
    kit.levels.push({m:o,s:o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld),d:false,tag:key==='yue'?(['yueBat','yueCap','yueEdge','yueIron'].includes(o.material.name)?'postservice':'gatepost'):key==='gate'?(['hxLCD','hxVermilion','hxPlank','hxSignal','hxIvory','hxMat','hxJoint','hxBlue'].includes(o.material.name)?'postservice':'gatepost'):['ink','brass'].includes(o.material.name)?'glyph':o.material.name.startsWith('hd')||o.material.name.startsWith('ns')&&!['nslight','nsBoulder','nsPanel'].includes(o.material.name)?'postservice':'gatepost'})
   })
  }
 }))
 map.blenderGate=true
 for(let b of map.buildings){
  let [a,c,e,d]=limits(b.poly),x=(a+e)/2,z=(c+d)/2
  if(b.id==='HD-GATE'){
   ids.push(b.id);b.collision=[{poly:rect(0,0,10.93,2.517,(u,v)=>[509+v,-663-u]),ymin:0,ymax:3.39}]
  }else if(b.id==='HX-HALL'||Math.hypot(x-108,z+110)<20&&/讲堂|hall/i.test(b.name+b.type)){
   ids.push(b.id);auditorium(b,kit)
  }else if(b.id.startsWith('HX-LIB')||Math.abs(x)<50&&Math.abs(z+166)<42&&/图书馆|library/i.test(b.name+b.type)){
   b.collision=[];ids.push(b.id)
  }else if(b.id==='HX-GATE'||Math.hypot(x+49,z-23)<8&&/门|gate/i.test(b.name+b.type)){ids.push(b.id);b.collision=[]}
 }
 map.blenderIds=ids
 const addPoly=(p,name='')=>map.buildings.push({id:'collision'+map.buildings.length,name,poly:p,collision:[p],invisible:true,type:'collider'})
 for(let [x,z,w,d] of [[4,-193,59,23],[4,-139,59,23],[-35,-166,30,27],[-10,-166,21,29],[9,-166,17,23]])addPoly(rect(x,z,w,d))
 for(let x of [20,30])for(let z of [-13,-8,8,13])obstacles.push({x,z:z-166,r:.58})
 libraryWalkway(map.buildings.find(b=>b.id==='HX-LIB-1'),kit,rect)
 for(let x of [-13,-5,5,13])for(let z of [-2.83,2.83])addPoly(rect(x,z,1.92,2.26,gatePoint))
 for(let i=0;i<3;i++)grounds.push({poly:rect(0,0,33.6-.68*i,14.6-.72*i,gatePoint),height:.17+.15*i})
 return ids
}
