// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | dd1ceb7127ac3694
// Near-field dissolved light and suspended sediment. The sky is sampled
// from the same local HDR map as the campus. No copy of the scene, mirror
// target or second camera pass is required.
import * as T from './three.module.js'

const light=`
 uniform float now,weather,energy,directSun,submerged,waterHeight,pool;
 uniform vec3 sunDir,mist;
 uniform sampler2D ripples;
 vec2 wave(vec2 p){
  vec2 a=texture2D(ripples,p*.033+now*vec2(.014,.017)).rg;
  vec2 b=texture2D(ripples,p.yx*.047+now*vec2(-.008,.013)).gr;
  return a+b-1.;
 }
 // The light travels to the object and then through a second length of
 // water to the viewer. Red is absorbed first in this turbid green water.
 vec3 throughWater(vec3 source,vec3 p){
  vec3 ray=p-cameraPosition;
  float d=length(ray),h=max(.0,waterHeight-p.y);
  vec3 absorption=mix(vec3(.191,.117,.134),vec3(.087,.048,.043),pool);
  vec3 lightTint=exp(-max(.0,h-.34)*absorption*.91);
  vec3 attenuation=exp(-d*(absorption*.58+.021));
  float forward=pow(max(.0,dot(normalize(ray),sunDir)),6.);
  vec3 haze=mist*(.83+.28*smoothstep(-.68,.52,ray.y/max(.03,d))+.28*forward*directSun);
  return mix(haze,source*lightTint,attenuation*(1.-smoothstep(13.,21.,d)));
 }
`
const finalColour=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`
const vertex=`
 uniform float now;
 varying vec3 point;
 varying vec2 tex;
 varying float lightAccess,tint;
 #if TYPE == 0
 attribute float openness;
 #elif TYPE == 1
 attribute float scar;
 #endif
 void main(){
  tex=uv;lightAccess=1.;tint=.5;
  vec4 p=vec4(position,1.);
  #if TYPE == 0
   lightAccess=openness;
  #elif TYPE == 1
   tint=scar;
  #endif
  #ifdef USE_INSTANCING
   p=instanceMatrix*p;
   vec3 anchor=instanceMatrix[3].xyz;
   tint=fract(dot(anchor.xz,vec2(19.139,31.151)));
   #if TYPE == 2
    tex.y=abs(uv.y);
    float weight=uv.y<0.?1.29*tex.y*(1.-tex.y):uv.y*uv.y;
    p.x+=weight*(.084*sin(anchor.z*.82+anchor.x*.63+now*1.52-uv.y*2.6)+.075);
    p.z+=weight*(.055*cos(anchor.x*.94-anchor.z*.71-now*1.12+uv.y*2.85));
   #endif
  #endif
  point=(modelMatrix*p).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`

const floorFragment=light+`
 uniform sampler2D soil,grit,masonry;
 varying vec3 point;
 varying vec2 tex;
 varying float lightAccess,tint;
 void main(){
  float depth=max(.0,waterHeight-point.y);
  vec2 xz=point.xz;
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  float lime=.5+.5*cos(.81*xz.x+sin(.91*xz.y)+cos(xz.y*1.24));
  vec3 base;
  #if TYPE == 0
   vec2 uvA=xz*.34+vec2(.18,.67);
   vec3 mud=texture2D(soil,uvA).rgb;
   vec3 grains=texture2D(grit,uvA*1.83).rgb-.5;
   n=normalize(n+.66*vec3(grains.x,0.,grains.y));
   float deposit=texture2D(soil,xz*.084).g;
   float algae=smoothstep(.125,.274,deposit*.93+.072*lime-.034*abs(n.x)+.032*sin(xz.x*.74+xz.y));
   vec3 loam=mix(vec3(.451,.341,.234),vec3(.208,.275,.117),algae);
   base=mix(loam,vec3(.36,.329,.216),.51*smoothstep(.16,.54,abs(n.z)));
   base*=clamp(dot(mud,vec3(.967,1.063,.459))+.433,.45,1.29);
   float furrow=sin(dot(xz,vec2(4.43,-14.12))+3.6*sin(xz.x*.92)+grains.x*4.42);
   base*=.91+.082*furrow;
  #elif TYPE == 1
   vec2 course=tex*vec2(.86,2.17);
   course.x+=.5*mod(floor(course.y),2.);
   vec2 cap=abs(fract(course)-.5);
   vec2 line=smoothstep(.47-fwidth(course)*.4,.5+fwidth(course)*.86,cap);
   float mortar=max(line.x,line.y);
   vec3 rock=texture2D(masonry,tex*.47).rgb;
   float stain=texture2D(soil,tex*.156).g;
   float moss=smoothstep(.03,.23,stain+.085*lime+.042*sin(tex.x*11.1)-.073*depth);
   base=(.094+rock*.72)*mix(vec3(.843,.813,.685),vec3(.313,.499,.244),moss);
   base*=1.-.375*mortar;
   if(tint>.5){
    float chip=texture2D(grit,tex*2.47).g;
    vec3 aggregate=mix(vec3(.198,.166,.111),vec3(.53,.465,.37),smoothstep(.367,.664,chip));
    base=aggregate*(.42+rock.g*.81);
   }
  #elif TYPE == 2
   float vein=1.-smoothstep(.025,.127,abs(tex.x));
   float line=sin(tex.x*25.+tint*5.)*.049;
   base=mix(vec3(.089,.157,.048),vec3(.31,.405,.089),tint);
   base*=(.33+.72*tex.y+.072*vein+line)*(1.-.133*abs(tex.x));
  #else
   vec3 rock=texture2D(masonry,xz*.58+point.y*.34).rgb;
   base=(.082+.57*rock)*mix(vec3(.512,.649,.561),vec3(.881,.765,.581),tint);
  #endif
  vec2 hit=xz+sunDir.xz*(depth/(.66+.34*sunDir.y));
  vec2 field=wave(hit*1.371);
  vec2 strand=wave(hit*1.063+field*.223);
  float focus=1.-smoothstep(.013,.103,abs(field.x+strand.y*.72));
  float glint=1.-smoothstep(.019,.151,abs(field.y-strand.x*.78));
  float d=length(cameraPosition-point);
  float caustic=(.591*focus+.34*glint+.66*focus*glint)*(1.-smoothstep(3.5,14.,d));
  float incidence=dot(n,sunDir);
  #if TYPE == 2
   incidence=abs(incidence);
  #endif
  float ambient=.341+.166*max(.0,n.y)+.182*lightAccess;
  float direct=max(.0,incidence)*directSun*lightAccess;
  vec3 rgb=base*energy*(ambient+direct*(.43+caustic*1.18));
  gl_FragColor=vec4(throughWater(rgb,point),1.);
`+finalColour+'}'

const reverseVertex=`
 varying vec3 point;
 void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  #ifdef WATER_SHEET
   // Keep a grazing sheet just ahead of the near plane. Clamping clip.z
   // breaks the perspective of triangles straddling the eye plane.
   point.y=max(point.y,cameraPosition.y+.035);
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`

const reverseFragment=light+`
 uniform sampler2D horizon,soil;
 uniform vec4 basinRect;
 uniform float localBed,opening,skyPhase;
 varying vec3 point;
 // A mirror ray inside the six-lane pool reaches either the actual wall
 // plane or the tiled bottom. Match the pool dimensions and lane pitch.
 vec3 poolReturn(vec3 reflected){
  vec2 p=point.xz-basinRect.xy,d=reflected.xz;
  vec2 edge=(basinRect.zw-sign(d)*p)/max(abs(d),vec2(.0001));
  float wall=min(edge.x,edge.y);
  float floorT=1.356/max(.037,-reflected.y);
  float t=min(floorT,wall);
  vec2 q=p+d*t;
  float lane=abs(fract(q.x/2.5)-.5)*2.5;
  float width=abs(abs(q.y)-10.95)<.094?.619:.124;
  float stripe=(1.-smoothstep(width-.017,width+.017,lane))*(1.-smoothstep(11.,11.12,abs(q.y)));
  float tile=min(abs(fract(q.x*4.)-.5),abs(fract(q.y*4.)-.5));
  vec3 bottom=mix(vec3(.172,.417,.47),vec3(.026,.073,.143),stripe);
  bottom*=.78+.22*smoothstep(.0,.041,tile);
  vec3 shade=mix(bottom,vec3(.153,.334,.376),smoothstep(-.031,.031,floorT-wall));
  return mix(shade*energy,mist,.86*(1.-exp(-.083*t)));
 }
 void main(){
  vec3 toSurface=point-cameraPosition,ray=normalize(toSurface);
  vec2 broad=wave(point.xz*1.73),detail=wave(point.xz*4.38+.33*broad);
  vec2 ripple=(broad+.44*detail)*(.205+.16*weather)*(1.-pool*.37);
  ripple+=.036*vec2(sin(.859*point.x+1.507*point.z+now*.94),cos(2.167*point.x-1.328*point.z-now*.82));
  vec3 normal=normalize(vec3(ripple.x,-1.,ripple.y));
  // Snell's window closes into internal reflection outside the critical
  // angle. The transparent centre preserves the real bridges and boats.
  float cosA=clamp(dot(-ray,normal),.0,1.);
  float transmission=smoothstep(.638,.702,cosA);
  vec3 skyRay=refract(ray,normal,1.333);
  vec2 uv=vec2(fract(atan(skyRay.z,skyRay.x+.00001)*.15915494+.5+skyPhase),
   .5+.316*asin(clamp(skyRay.y,.029,1.)));
  vec3 sky=min(vec3(1.74),texture2D(horizon,uv).rgb)*vec3(.361,.607,.576)*energy;
  sky=mix(mist*.75,sky,.16+.84*opening);
  float solar=max(.0,dot(skyRay,sunDir));
  sky+=vec3(.957,1.19,.96)*directSun*(.201*pow(solar,16.)+2.23*pow(solar,190.));
  sky=mix(sky,energy*vec3(.206,.449,.496),pool);
  vec3 bounce=reflect(ray,normal);
  float run=localBed/max(.11,-bounce.y);
  vec2 bed=point.xz+bounce.xz*run;
  vec3 silt=vec3(.334,.266,.134)*energy*(.32+texture2D(soil,bed*.264).g*1.36);
  float sharp=clamp(.63+broad.x*.47+broad.y*.51+detail.y*.21,.18,1.);
  vec3 reflected=mix(mist*(.74+.58*sharp),silt,exp(-.132*run)*.78);
  if(pool>.5)reflected=poolReturn(bounce);
  float line=1.-smoothstep(.014,.123,abs(broad.x+detail.y*.53));
  float rim=1.-smoothstep(.02,.093,abs(cosA-.66));
  reflected*=.81+sharp*.26+line*.17;
  reflected+=energy*vec3(.128,.219,.161)*(.48*rim+.132*line);
  vec3 glow=throughWater(mix(reflected,sky,transmission),point);
  float path=length(toSurface);
  float alpha=mix(1.,mix(.353+.363*opening,.324,pool),transmission);
  alpha+=min(1.-alpha,path*.051+weather*.073);
  gl_FragColor=vec4(glow,alpha*smoothstep(.0,.037,waterHeight-cameraPosition.y));
`+finalColour+'}'

const skyFragment=light+`
 varying vec3 point;
 void main(){
  if(point.y>waterHeight)discard;
  float t=normalize(point-cameraPosition).y;
  gl_FragColor=vec4(mist*(.83+.28*smoothstep(-.68,.52,t)),1.);
`+finalColour+'}'

const moteVertex=`
 uniform float now,waterHeight,viewScale;
 varying float alpha;
 void main(){
  float jitter=fract(dot(position,vec3(8.76,5.10,3.16)));
  vec3 drift=vec3(.071+.021*jitter,.026+.019*jitter,.057*jitter);
  vec3 a=position+drift*mod(now,8192.)+sin(position.zxy*3.08+now*.85)*.076;
  vec3 r=mod(a-cameraPosition+7.,14.)-7.;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*r,1.);
  float d=length(r);
  alpha=(.086+.31*jitter)*smoothstep(.318,1.17,d)*(1.-smoothstep(3.,6.9,d));
  alpha*=1.-smoothstep(waterHeight-.18,waterHeight,cameraPosition.y+r.y);
  gl_PointSize=clamp((.003+.006*jitter)*viewScale/max(.1,clip.w),1.,5.5);
  gl_Position=clip;
 }`
const moteFragment=`
 uniform float energy,submerged;
 varying float alpha;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float t=1.-smoothstep(.014,.246,dot(p,p));
  gl_FragColor=vec4(vec3(.71,.776,.592)*energy,t*alpha*submerged);
 }`
const shaftVertex=`
 uniform float waterHeight;
 uniform vec3 sunDir;
 varying vec2 tex;
 varying vec3 point;
 void main(){
  tex=uv;
  const vec3 up=vec3(0.,1.,0.);
  vec3 side=normalize(cross(sunDir,up));
  vec3 down=vec3(sunDir.x,.65+.35*sunDir.y,sunDir.z);
  point=position+vec3(.0,waterHeight,.0)+side*uv.x*(1.37-uv.y*.39)-down*uv.y*5.8;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`
const shaftFragment=`
 uniform float now,submerged,directSun;
 varying vec2 tex;
 varying vec3 point;
 void main(){
  float u=tex.x;
  float edge=1.-smoothstep(.06,1.,abs(u));
  float line=.31+.36*sin(22.*u+sin(now*.72))+sin(9.*u-now*.35)*.27;
  float d=length(point-cameraPosition);
  float t=edge*edge*(1.-tex.y)*smoothstep(.0,.11,tex.y);
  t*=smoothstep(.58,2.3,d)*(1.-smoothstep(8.,18.,d));
  gl_FragColor=vec4(vec3(.643,.831,.671),max(.0,.078*t*line)*submerged*directSun);
 }`

function streaks(){
 const geometry=new T.BufferGeometry(),n=121,uv=[],ix=[]
 const positions=new T.BufferAttribute(new Float32Array(n*12),3).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<n;i++){
  const k=i*4
  uv.push(-1,0,1,0,-1,1,1,1)
  ix.push(k,k+1,k+3,k,k+3,k+2)
 }
 geometry.setAttribute('position',positions)
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(ix)
 let X=Infinity,Z=Infinity
 function place(x,z,water){
  const u=Math.floor(x/5),v=Math.floor(z/5)
  if(u===X&&v===Z)return
  X=u;Z=v
  let n=0
  // Even the longest diagonal beam fades before its source leaves this grid.
  for(let j=v-5;j<=v+5;j++)for(let i=u-5;i<=u+5;i++){
   const a=5*i+1.78*Math.sin(i*27+j*120),b=5*j+1.62*Math.cos(i*19+j*2)
   if(water.openness(a,b)<.99||!water.where(a,b))continue
   for(let k=0;k<4;k++)positions.setXYZ(n++,a,0,b)
  }
  geometry.setDrawRange(0,n*1.5)
  positions.needsUpdate=true
 }
 return {geometry,place}
}

export function createOptics({kit,env,scene,water,quality},group){
 const lake=env.lake,wave=lake.material.uniforms
 const earth=kit.mat('earth')
 const uniforms={now:kit.clock,weather:{value:0},energy:{value:1},directSun:{value:1},submerged:{value:0},
  pool:{value:0},waterHeight:{value:.009},mist:{value:new T.Color()},sunDir:wave.sunDirection,ripples:wave.normalSampler,
  basinRect:{value:new T.Vector4()},opening:{value:1},localBed:{value:3},skyPhase:{value:0},
  horizon:{value:scene.environment},soil:{value:earth.map},grit:{value:earth.normalMap},masonry:{value:kit.mat('stone').map},viewScale:{value:900}}
 const mat=(name,vertexShader,fragmentShader,opts={})=>new T.ShaderMaterial({name,uniforms,vertexShader,fragmentShader,...opts})
 const floor=(name,kind)=>mat(name,vertex,floorFragment,{defines:{TYPE:kind},side:T.DoubleSide})
 const materials={earth:floor('湖泥与水草根床',0),wall:floor('湿砌岸脚',1),leaf:floor('随流摆动的水生叶片',2),rock:floor('水磨砾石',3)}
 const reverse=mat('水下 · 折射与反射',reverseVertex,reverseFragment,{defines:{WATER_SHEET:1},side:T.BackSide,transparent:true,depthWrite:true})
 const window=new T.Mesh(lake.geometry,reverse)
 window.name='水下 · 仰望湖面';window.rotation.copy(lake.rotation);window.position.copy(lake.position);window.renderOrder=-30
 const pool=water.areas.find(a=>a.pool)
 const sheet=new T.Mesh(new T.PlaneGeometry(1,1),reverse)
 sheet.name='水下 · 游泳馆水光';sheet.rotation.x=-Math.PI/2;sheet.renderOrder=-30
 if(pool){
  const [[x,z],,[X,Z]]=pool.poly
  sheet.scale.set(X-x,Z-z,1)
  sheet.position.set((x+X)*.5,pool.level-.0135,(z+Z)*.5)
  uniforms.basinRect.value.set((x+X)*.5,(z+Z)*.5,(X-x)*.5,(Z-z)*.5)
 }
 const veil=new T.Mesh(new T.SphereGeometry(21.45,28,18),mat('水下 · 消光边界',reverseVertex,skyFragment,{side:T.BackSide}))
 veil.name='水下 · 远处雾幕';veil.renderOrder=1
 const tiny=new T.BufferGeometry(),points=[]
 let seed=98235
 for(let j=0;j<3700*3;j++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  points.push(seed/4294967296*14)
 }
 tiny.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const additive={transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}
 const dust=new T.Points(tiny,mat('水下 · 浮游微粒',moteVertex,moteFragment,additive))
 dust.name='水下 · 颗粒';dust.frustumCulled=false;dust.renderOrder=15
 const beams=streaks()
 const rays=new T.Mesh(beams.geometry,mat('水下 · 光柱',shaftVertex,shaftFragment,{...additive,side:T.DoubleSide}))
 rays.name='水下 · 透光';rays.frustumCulled=false;rays.renderOrder=12
 group.add(window,sheet,veil,dust,rays)
 function update(position,area,blend,weather,clock,height){
  const inside=area.pool
  const overcast=weather===2||weather===3||weather===4
  const dark=1-T.MathUtils.smoothstep(Math.sin((clock-6)*Math.PI/12),-.28,.12)
  const depth=Math.max(.0,area.level-position.y)
  const daylight=(1-dark)*(overcast?.72:1),energy=inside?.89-.21*dark:.151+.849*daylight
  const opening=water.openness(position.x,position.z)
  const direct=(inside?.15:daylight*(overcast?.29:1))*opening
  const u=uniforms
  u.horizon.value=scene.environment;u.viewScale.value=height*.8
  u.weather.value=inside?0:weather===2?1:weather===3?.25:0
  u.directSun.value=direct;u.energy.value=energy;u.submerged.value=blend
  u.waterHeight.value=area.level;u.pool.value=+inside
  u.opening.value=opening;u.localBed.value=Math.max(.29,area.level-water.bed(position.x,position.z))
  u.skyPhase.value=(scene.environmentRotation?.y??0)/(2*Math.PI)
  const color=u.mist.value
  if(inside)color.setRGB(.061,.291,.354)
  else color.setRGB(.062,.127,.112).multiplyScalar(Math.exp(-depth*.106))
  color.multiplyScalar(energy)
  const q=quality?.()??2
  tiny.setDrawRange(0,[890,1760,3050,3700][q])
  dust.visible=!inside
  rays.visible=!inside&&direct>.24&&q>0
  if(rays.visible)beams.place(position.x,position.z,water)
  veil.position.copy(position);veil.visible=!inside
  window.visible=!inside;sheet.visible=inside
  return color
 }
 return {materials,update}
}
