// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 2c70df5ec005b392
// Understorey and gap trees on the two wooded SRTM patches at Nanshan.
// The field guide is the long view from Yangming. Individual stems, species
// and heights are inferred. The street-tree placement stream is independent.
import * as T from './three.module.js'
import {leaves,timber} from './camphor.js'
import {sweep} from './willow.js'
import {leafLight} from './grove.js'
import {gust} from './meadow.js'
import {tex} from './kit.js'
const {min,max,hypot,sqrt,cos,sin,floor,PI}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
const polar=(a,d,y)=>v(d*cos(a),y,d*sin(a))
const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
const tau=2*PI
export const span=1.12, centre=.477

// A swept bole forks into irregular fans, each ending in several leafy
// tufts. Bake and near model share the same bends, colour and UVs.
export function evergreen(){
 const roll=rng(600571),pick=(a,b)=>a+(b-a)*roll()
 const limbs=sweep(false),tips=leaves(false)
 const root=v(0,0,0),trunk=[v(0,-.073,0),root,v(.004,.09,.005),v(.007,.264,-.009),
  v(-.009,.367,-.011),v(.005,.45,-.004),v(-.002,.527,.014),v(.018,.609,.009),
  v(.025,.688,.008),v(.019,.738,-.015),v(.04,.795,-.005)]
 limbs.path(trunk.map((p,k)=>[p,[.021,.027,.018,.0146,.013,.011,.009,.008,.006,.004,.003][k],k===1?.17:.069]),13,.843)
 for(let j=0;j<7;j++){
  const a=j*2.397
  limbs.path([[polar(a,.014,.116),.0034],[polar(a,.019,.032),.0082],[polar(a,.043,.012),.0057],[polar(a,.099,-.053),.002]],6,.293,a)
 }
 for(let i=0;i<17;i++){
  const a=i*2.399963+pick(-.31,.31),t=i/16,R=pick(.231,.321)*sqrt(1.-t)
  const C=trunk[3+floor(t*7)],y=.454+t*.397+pick(-.034,.035)
  const mid=C.clone().lerp(polar(a+.25,R,y),.39).add(polar(a-1.1,.018,pick(.008,.043)))
  const elbow=polar(a-.103,R*.78,y-pick(.022,.061)),end=polar(a,R,y)
  const size=.0096-t*.0045
  limbs.path([[C,size],[mid,size*.856],[elbow,size*.573],[end,.0031]],7,.35,i+.077)
  for(let j=0;j<9;j++){
   const b=a+2.427*j+pick(-.447,.447),d=pick(.016,.086)
   const from=[mid,elbow,end,end,end][min(j,4)]
   const nest=from.clone().add(polar(b,d,pick(-.026,.063)))
   const fork=from.clone().lerp(nest,.52).add(polar(b+.64,.012,.012))
   limbs.path([[from,.00334],[fork,.00217],[nest,.00093]],5,.199,b)
   const out=nest.clone().sub(v(0,.533,0)).normalize()
   const exposed=Math.min(1.,Math.max(.33,nest.distanceTo(v(0,.524,0))*2.7+.096))
   for(let k=0;k<3;k++){
    const q=b+2.295*k
    const start=k===0?fork:nest
    const sec=start.clone().add(polar(q,pick(.021,.048),pick(-.017,.031)))
    limbs.path([[start,.00124],[sec,.00049]],4,.124,q)
    for(let m=0;m<4;m++){
     const A=q+2.38*m+pick(-.515,.515)
     const dir=polar(A,1,pick(-1.43,1.56)).normalize().lerp(out,.29).normalize()
     const L=pick(.089,.143),side=pick(.73,1.19)
     tips.spray(sec,dir,pick(-1.557,1.557),L,L*side,floor(roll()*4),pick(-.349,.061),pick(.639,1.281)*exposed)
    }
   }
  }
 }
 const stem=limbs.geometry(),leaf=tips.geometry()
 for(const g of [stem,leaf]){
  // Tuck the highest and widest shoots inside the atlas gutter.
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j),r=hypot(x,z)
   if(r>.456){const s=(.456+.076*Math.tanh((r-.456)/.076))/r;p.setX(j,x*s);p.setZ(j,z*s)}
   let y=p.getY(j)
   if(y>.953)p.setY(j,.953+.062*Math.tanh((y-.953)/.062))
  }
  g.computeBoundingBox();g.computeBoundingSphere()
 }
 return {stem,leaf}
}

// Stand patches vary in hue and regenerative density across the terrain,
// never by the state of the random stream used by street planting.
export function standLayout(ground,old){
 const roll=rng(10163813),samples=[],cells=new Map()
 const key=(x,z)=>floor(x/13)*1024+floor(z/13)
 function mark(x,z,r){
  const k=key(x,z)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push([x,z,r])
 }
 function open(x,z,r){
  const c=key(x,z)
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const list=cells.get(c+i*1024+j)
   if(list)for(const [a,b,d]of list)if((x-a)**2+(z-b)**2<(r+d)**2)return false
  }
  return true
 }
 for(const [x,z,w] of old)mark(x,z,min(5.34,w*.215))
 const palette=[0xcde3d5,0xeaeed5,0xf4fbdd,0xe8f8d2,0xfffbce,0xecdeb7,0xf9f9d9,0xd2e8db,0xe7fbd2]
 for(let n=0;n<73864;n++){
  const west=n%5!==0
  const x=west?-863+roll()*806:209+roll()*415,z=west?456+roll()*879:523+roll()*358
  const y=ground(x,z)
  if(y<1.41)continue
  const damp=.5+.25*cos(x*.067+sin(z*.131))+.25*sin(z*.081+x*.049)
  const h=7.82+roll()*4.38+1.563*damp+min(1.7,y/27)
  const w=h*(1.269+roll()*.367),d=w*(.832+.283*roll())
  const r=.148*max(w,d)+damp*.258
  if(!open(x,z,r))continue
  const b=max(w,d)*.496
  let safe=true
  for(let j=0;j<12;j++){
   const a=j*tau/12
   if(ground(x+cos(a)*b,z+sin(a)*b)<.19){safe=false;break}
  }
  if(!safe)continue
  mark(x,z,r)
  const pick=floor(damp*3+roll()*6)
  samples.push({x,y,z,w,h,d,a:roll()*tau,tint:palette[pick]})
 }
 // Overhead blockage from the nearest crowns is strongest in the lower tier.
 // Estimate this once. Wind and the sun are still evaluated every frame.
 for(let p of samples){
  const c=key(p.x,p.z),top=p.y+p.h
  let occ=0
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const list=cells.get(c+i*1024+j)
   if(!list)continue
   for(let [x,z,r] of list){
    let d=(x-p.x)**2+(z-p.z)**2
    if(d>171||d<1.)continue
    const edge=ground(x,z)+r*3.37-top
    occ+=max(0,min(1.,(edge+5.)*.13))*(1.-d/171)
   }
  }
  const tone=new T.Color(p.tint).multiplyScalar(1.06-.559*min(1,occ*.329))
  p.tint=tone.getHex()
 }
 return samples
}

// Same axes and clipping planes used by tools/foliage/woodland.js.
// Horizontal sections matter for the lecture-hall overview and the free camera.
function shell(sliced){
 const P=[],U=[],I=[]
 for(let j=0;j<3;j++)for(let k=0;k<(sliced?4:1);k++){
  const slot=sliced?j*4+k:12+j,b=sliced?.375-.25*k:0
  // The scanned horizontal cross sections wrap the top surface. Lower
  // sections in the crown touch it at the edges in oblique views.
  const steps=j===2?(!sliced?4:k<2?5:1):1
  for(let t=0;t<=steps;t++)for(let l=0;l<=steps;l++){
   const u=l/steps,v=t/steps,x=u-.5,y=v-.5
   const lift=sliced?(k===0?.068:k===1?.046:0):.369
   const dome=steps>1?lift-min(.277,1.652*(x*x+y*y))+.028*sin(9*x+13*y)+.032*cos(11*y-9*x):0
   const [a,h,z]=[[x,y,b],[b,y,-x],[x,b,-y]][j]
   const i=P.length/3
   P.push(a*span,h*span+centre+dome,z*span)
   U.push(((slot%4)+.003+u*.994)/4,(floor(slot/4)+.003+v*.994)/4)
   if(t&&l)I.push(i-steps-2,i-steps-1,i,i-steps-2,i,i-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(P,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(U,2))
 g.setIndex(I);g.computeVertexNormals()
 g.boundingSphere=new T.Sphere(v(0,centre,0),.936)
 return g
}
function slicedMaterial(kit){
 const map=typeof document==='undefined'?null:tex('woodland.webp',true)
 const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.312})
 m.name='woodland'
 const depth=new T.MeshDepthMaterial({map,side:T.DoubleSide,alphaTest:m.alphaTest,depthPacking:T.RGBADepthPacking})
 m.userData.depth=depth
 for(let mat of [m,depth]){
  mat.customProgramCacheKey=()=>'wood-slice-'+(mat===m)
  mat.onBeforeCompile=s=>{
   gust(s,kit)
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 leafPoint=(instanceMatrix*vec4(position,1.)).xyz;
    vec2 shift=campusWind(leafPoint)*(.066*smoothstep(.197,.889,position.y));
    transformed.x+=dot(shift,instanceMatrix[0].xz)/dot(instanceMatrix[0].xz,instanceMatrix[0].xz);
    transformed.z+=dot(shift,instanceMatrix[2].xz)/dot(instanceMatrix[2].xz,instanceMatrix[2].xz);
   `)
   if(mat===depth)return
   s.uniforms.bedSnow=kit.snow;s.uniforms.bedRain=kit.rain;s.uniforms.bedNight=kit.darkness
   s.vertexShader='varying vec3 fringe,envelope;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vec3 eye=cameraPosition-instanceMatrix[3].xyz-vec3(0.,.602*instanceMatrix[1].y,0.);
    envelope=mat3(instanceMatrix)*(position-vec3(0.,.567,0.))/instanceMatrix[1].y;
    bool top=abs(normal.y)>.08;
    float align=top?abs(normalize(eye).y):abs(dot(normalize(mat3(instanceMatrix)*normal),normalize(eye)));
    fringe=vec3(position.y,top?smoothstep(.218,.667,align):smoothstep(.295,.735,align),smoothstep(45.,330.,length(eye)));
    #include <project_vertex>
   `)
   s.fragmentShader='uniform float bedSnow,bedRain,bedNight;varying vec3 fringe,envelope;\n'+s.fragmentShader
    .replace('#include <map_fragment>','diffuseColor *= texture2D(map,vMapUv,-.69);')
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     diffuseColor.a*=fringe.y;
     float green=smoothstep(-.009,.025,diffuseColor.g-diffuseColor.r);
     float bright=smoothstep(.317,.984,fringe.x);
     float veil=smoothstep(.027,.219,diffuseColor.g);
     float topLift=clamp(normalize(envelope+vec3(0.,.021,0.)).y,.0,1.);
     float ash=clamp(bedSnow*green*(.167+.554*bright+.239*topLift)*(.136+.902*veil),0.,.925);
     diffuseColor.rgb*=vec3(.94,.967,1.269)*(.729+.466*bright-.031*fringe.z)*(.821+.608*veil)*(1.-bedRain*.19);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.782,.843,.92),ash);
    `)
    .replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     normal=normalize(mat3(viewMatrix)*(normalize(envelope+vec3(0.,.021,0.))*.568+vec3(0.,1.,0.)));
    `)
    .replace('#include <opaque_fragment>',`
     outgoingLight+=diffuseColor.rgb*vec3(.97,1.,1.056)*green*(.07+.033*fringe.z)*(1.-.94*bedNight)*(1.-.75*bedSnow);
     #include <opaque_fragment>
    `)
  }
 }
 return m
}

// Screen-door transition in the shared visible and sun passes. The real camera
// is used in both passes even when the virtual camera renders a reflection.
function crossFade(m,focus,detailed){
 for(const mat of [m,m.userData.depth]){
  const modify=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+'-forest-'+Number(detailed)
  mat.onBeforeCompile=function(shader,renderer){
   modify.call(mat,shader,renderer)
   shader.uniforms.standEye=focus
   shader.vertexShader='uniform vec4 standEye;varying float standWeight;\n'+shader.vertexShader
    .replace('#include <project_vertex>',`
     vec3 pointInTree=instanceMatrix[3].xyz+vec3(0.,.463*instanceMatrix[1].y,0.);
     standWeight=smoothstep(standEye.w-4.06,standEye.w,length(standEye.xyz-pointInTree));
     ${detailed?'':'if(standWeight<=0.)transformed=vec3(0.);'}
     #include <project_vertex>
    `)
   shader.fragmentShader='varying float standWeight;\n'+shader.fragmentShader
    .replace('#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     float mask=fract(52.982*.99997*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(mask${detailed?'<':'>='}standWeight)discard;
    `)
  }
 }
 return m
}

// The detailed components are packed into two draws. No buffer copies are
// necessary once the viewer leaves both hills.
function localTrees(kit,samples,material){
 const cap=32,eye={value:new T.Vector4(0,0,0,0)}
 crossFade(material,eye,false)
 const bark=crossFade(timber(kit,'山林 · 常绿树皮','bark_brown_02'),eye,true)
 const sprig=new T.MeshLambertMaterial({map:tex('camphor.webp',true),alphaTest:.283,side:T.DoubleSide,vertexColors:true})
 sprig.name='山林 · 樟叶'
 const leaf=crossFade(leafLight(sprig,kit,'round'),eye,true)
 const model=evergreen(),dummy=new T.Object3D(),C=new T.Color()
 const make=(g,m)=>{
  const o=new T.InstancedMesh(g,m,cap)
  o.customDepthMaterial=m.userData.depth;o.castShadow=o.receiveShadow=true
  o.name=m.name;o.count=0;o.visible=false;o.frustumCulled=false
  kit.scene.add(o);return o
 }
 const a=make(model.stem,bark),b=make(model.leaf,leaf),near=[]
 b.setColorAt(0,C)
 let last='',active=false
 for(const s of samples)s.color=new T.Color(s.tint)
 return (p,q)=>{
  const reach=[11.63,15.46,19.84,24.14][q]
  near.length=0
  if(p.y<112&&p.z>410&&(p.x< -26||p.x>178)){
   for(const o of samples){
    let dx=o.x-p.x
    if(Math.abs(dx)>reach)continue
    let dz=o.z-p.z,dy=o.y+.463*o.h-p.y
    const len2=dx*dx+dy*dy+dz*dz
    if(len2<reach*reach){o.range=len2;near.push(o)}
   }
  }
  near.sort((u,v)=>u.range-v.range)
  let limit=near.length>cap?sqrt(near[cap].range):reach
  eye.value.set(p.x,p.y,p.z,limit)
  near.length=min(cap,near.length)
  if(!near.length&&!active)return
  active=!!near.length
  const key=near.map(o=>o.id).join('.')
  if(last===key)return
  let i=0
  for(let o of near){
   dummy.position.set(o.x,o.y,o.z);dummy.rotation.y=o.a;dummy.scale.set(o.w,o.h,o.d)
   dummy.updateMatrix();a.setMatrixAt(i,dummy.matrix);b.setMatrixAt(i,dummy.matrix);b.setColorAt(i,o.color);i++
  }
  a.visible=b.visible=i!==0;a.count=b.count=i
  if(i)a.instanceMatrix.needsUpdate=b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true
  last=key
 }
}

// A rosette of compound fronds, from the same CC0 lamina as the fern trees.
// Each blade unfurls along an arch, with darker, smaller leaflets at the base.
function brake(){
 const P=[],U=[],N=[],I=[],C=[],roll=rng(70221)
 for(let i=0;i<12;i++){
  const a=i*2.39996+roll()*.241,k=i/12,l=.61+roll()*.341
  const incline=.32+1.066*k,rad=l*cos(incline),height=l*sin(incline)
  const curve=(.23+.18*roll())*(1.-k*.707)*l
  const width=l*(.141+.105*roll()),arc=(roll()-.5)*.831
  for(let j=0;j<=5;j++){
   const t=j/5,u=t*t,b=a+arc*t,h=-.079+height*t+sin(PI*t)*curve
   const r=.029+rad*t+.062*u
   const axis=polar(b,rad+.124*t,height+curve*PI*cos(t*PI)).normalize()
   const side=polar(b+PI*.5,1,0).applyAxisAngle(axis,.54*sin(i*13+t))
   const n=side.clone().cross(axis).normalize()
   const shade=.347+.794*t+.134*k
   for(const q of [-1,1]){
    const pos=polar(b,r,h).addScaledVector(side,q*width*(.362+.638*(1.-(t-.46)**2)))
    P.push(pos.x,pos.y,pos.z);N.push(n.x,n.y,n.z)
    C.push(shade*(.963+.248*k),shade*1.32,shade*.948)
    U.push(.164+.833*t,.749+.224*q)
   }
   if(j){
    const d=P.length/3-2
    I.push(d-2,d-1,d,d,d-1,d+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,v,s]of [['position',P,3],['normal',N,3],['color',C,3],['uv',U,2]])
  g.setAttribute(name,new T.Float32BufferAttribute(v,s))
 g.setIndex(I);return g
}
function brush(){
 const tips=leaves(true),roll=rng(20117)
 for(let j=0;j<19;j++){
  const a=j*2.399+roll()*.871
  const dir=polar(a,.91-j*.031,.49+roll()*.64).normalize()
  const l=.526+.44*roll()
  tips.spray(polar(a,.064,-.087),dir,roll()*2.744-1.412,l,l*.666,j%4,-.133+.126*roll(),.733+.571*roll())
 }
 return tips.geometry()
}
function understorey(kit){
 const cap=3320,view={value:new T.Vector4(0,0,0,0)}
 const frame=new T.Object3D(),shade=new T.Color()
 function create(broad){
  const map=broad?tex('camphor.webp',true):tex('jacaranda_tree_leaves_diff_1k.jpg',true)
  const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,
   alphaMap:broad?null:tex('jacaranda_tree_leaves_alpha_1k.jpg'),alphaTest:broad?.276:.385})
  leafLight(m,kit,broad?'shrub':'fern')
  for(const material of [m,m.userData.depth]){
   const modify=material.onBeforeCompile,key=material.customProgramCacheKey()
   material.customProgramCacheKey=()=>key+'-wood-ground'
   material.onBeforeCompile=function(s,r){
    modify.call(this,s,r)
    s.uniforms.clumpFocus=view
    s.vertexShader='uniform vec4 clumpFocus;\n'+s.vertexShader.replace('#include <project_vertex>',`
     float nestDistance=length(clumpFocus.xyz-instanceMatrix[3].xyz);
     float removed=smoothstep(.601*clumpFocus.w,clumpFocus.w,nestDistance);
     transformed*=1.-removed;
     transformed.y-=removed*.086;
     #include <project_vertex>
    `)
   }
  }
  const m3=new T.InstancedMesh(broad?brush():brake(),m,cap)
  m3.customDepthMaterial=m.userData.depth;m3.frustumCulled=false;m3.count=0
  m3.name=m.name=broad?'山林 · 林下灌丛':'山林 · 林下蕨丛'
  m3.visible=false;m3.receiveShadow=true;m3.setColorAt(0,shade);kit.scene.add(m3)
  return m3
 }
 const groups=[create(false),create(true)]
 const last=new T.Vector3(Infinity,Infinity,Infinity)
 let quality=-1
 return (p,q)=>{
  const r=[15,21,27,34][q]
  view.value.set(p.x,p.y,p.z,r)
  if(q===quality&&last.distanceToSquared(p)<6.47)return
  last.copy(p);quality=q
  const R=(r+3.5)**2
  for(let m of groups){m.count=0;m.visible=false}
  if(p.y>101||p.z<454||p.x> -26&&p.x<175||p.z>1380||p.y>r+5+kit.heightAt(p.x,p.z))return
  const step=2.72,l=floor((p.x-r-5)/step),e=floor((p.x+r+5)/step),t=floor((p.z-r-5)/step),b=floor((p.z+r+5)/step)
  for(let i=l;i<=e;i++)for(let j=t;j<=b;j++){
   const roll=rng(Math.imul(i+10389,10147951)^Math.imul(j+795,14556139))
   const x=(i+roll())*step,z=(j+roll())*step
   if((x-p.x)**2+(z-p.z)**2>R+124)continue
   const pocket=cos(x*.391+sin(z*.227))+.74*sin(x*.275-z*.592)+.376*cos(z*.22)
   if(pocket< -1.41||roll()<.29-.19*pocket)continue
   const big=roll()>.74
   const n=big?1+floor(3*roll()):3+floor(roll()*6)
   const trunk=.649+.323*roll()+.09*pocket
   const tone=roll()
   for(let m=0;m<n;m++){
    const a=roll()*tau,d=m===0?0:roll()*1.28
    const X=x+d*cos(a),Z=z+d*sin(a),Y=kit.heightAt(X,Z)
    const size=trunk*(.51+.634*roll())*(big?1.124:.836),yaw=roll()*tau
    const w=size*(.847+.485*roll()),h=size*(.906+.366*roll())
    const hue=roll()*.268+tone*.732
    if(Y<1.06||(X-p.x)**2+(Z-p.z)**2+(Y-p.y)**2>R)continue
    const group=groups[+big]
    if(group.count>=cap)continue
    frame.position.set(X,Y-.009,Z);frame.rotation.set(0,yaw,0)
    frame.scale.set(w,h,size);frame.updateMatrix()
    shade.set(hue<.21?0xa4c394:hue<.65?0xd7f999:hue<.914?0xf9f4bd:0xfad791)
    group.setMatrixAt(group.count,frame.matrix);group.setColorAt(group.count++,shade)
   }
  }
  for(let m of groups)if(m.count){
   m.visible=true;m.castShadow=q>0
   for(const a of [m.instanceMatrix,m.instanceColor]){
    a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
   }
  }
 }
}

// On the forest floor each tuft follows the true local grade. Only the grass
// tips sway. Folded dead leaves and the basal contact fan remain stationary.
function dryFloor(kit){
 const P=[],C=[],N=[],I=[],roll=rng(516352)
 function put(x,y,z,rgb,light,dx,dz){
  const shade=new T.Color(rgb).multiplyScalar(light)
  const n=v(dx,1,dz).normalize()
  P.push(x,y,z);N.push(n.x,n.y,n.z)
  C.push(shade.r,shade.g,shade.b)
 }
 for(let i=0;i<17;i++){
  const angle=i*2.399+roll()*.488,L=.067+.191*roll(),drop=roll()*.56
  const R=.12*sqrt(roll()),S=sin(angle),X=cos(angle),k=P.length/3
  const col=roll()<.18?0xa8a251:roll()<.36?0x819451:0x869f44
  const width=.0041+roll()*.011
  for(let j=0;j<=3;j++){
   const t=j/3,r=R+L*t*t*(.28+drop*1.575)
   const h=L*t*(.984+.162*t-drop*t*t)-.034
   const s=width*(1.-t*t)
   put(r*X-s*S,h,r*S+s*X,col,.25+1.17*t,X,S)
   if(j<3)put(r*X+s*S,h,r*S-s*X,col,.294+1.347*t,X*.53,S*.53)
   if(j){
    const c=k+j*2;I.push(c-2,c-1,c)
    if(j<3)I.push(c,c-1,c+1)
   }
  }
 }
 for(let i=0;i<9;i++){
  const a=tau*roll(),d=roll()*.21,u=d*cos(a),w=d*sin(a)
  const b=tau*roll(),X=cos(b),Z=sin(b),k=P.length/3
  const col=[0x9f723f,0x634e2a,0x986c36,0xc2a161,0x7c6741][floor(roll()*5)]
  const l=.043+roll()*.049,s=l*(.24+.295*roll())
  put(u-l*X,.0031,w-l*Z,col,.69,-Z,X)
  put(u-s*Z,.0191,w+s*X,col,.741,Z*.41,.52*X)
  put(u,.0097,w,col,.927,-Z*.29,-X*.51)
  put(u+s*Z,.0119,w-s*X,col,1.242,-Z*.36,-X*.77)
  put(u+l*X,.0051,w+l*Z,col,.786,-Z,X)
  I.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
 }
 const g=new T.BufferGeometry()
 for(const [name,a]of [['position',P],['normal',N],['color',C]])
  g.setAttribute(name,new T.Float32BufferAttribute(a,3))
 g.setIndex(I)
 const view={value:new T.Vector4()},mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.name='山林 · 落叶与细草'
 mat.customProgramCacheKey=()=>'slope-grass-2'
 mat.onBeforeCompile=s=>{
  gust(s,kit)
  s.uniforms.foothill=view;s.uniforms.darkTime=kit.darkness
  s.vertexShader='uniform vec4 foothill;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float d=smoothstep(foothill.w*.638,foothill.w,length(foothill.xyz-base));
   float tip=smoothstep(.022,.236,position.y);
   vec2 sw=campusWind(base)*(.045*tip);
   transformed.xz+=sw;
   transformed.y*=1.-.739*gustSnow;
   transformed=transformed*(1.-d)-vec3(0.,d*.066+gustSnow*.032,0.);
  `)
  s.fragmentShader='uniform float darkTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*.104*(1.-darkTime);
   #include <opaque_fragment>
  `)
 }
 const limit=5320,obj=new T.InstancedMesh(g,mat,limit),last=v(Infinity,Infinity,Infinity)
 obj.receiveShadow=true;obj.frustumCulled=false;obj.visible=false;obj.name=mat.name
 obj.setColorAt(0,new T.Color());obj.count=0;kit.scene.add(obj)
 const Y=v(0,1,0),grade=v(0,0,0),dummy=new T.Object3D(),tone=new T.Color(),h=kit.heightAt
 let quality=-1
 return (p,q)=>{
  const r=[6.69,9,11.99,14.37][q]
  view.value.set(p.x,p.y,p.z,r)
  if(quality===q&&last.distanceToSquared(p)<.734)return
  quality=q;last.copy(p);obj.count=0;obj.visible=false
  if(p.y>92||p.z<465||p.x> -34&&p.x<185||p.z>1362||p.y>r+2+h(p.x,p.z))return
  const step=.371,R=r+1.06
  const xmin=floor((p.x-R)/step),xend=floor((p.x+R)/step)
  const zmin=floor((p.z-R)/step),zend=floor((p.z+R)/step)
  for(let j=zmin;j<=zend;j++)for(let i=xmin;i<=xend;i++){
   const rand=rng(Math.imul(i,31374783)^Math.imul(j,31173331))
   const x=(i+rand())*step,z=(j+rand())*step
   const r2=(x-p.x)**2+(z-p.z)**2
   if(r2>R*R)continue
   const patch=.5+.23*sin(x*2.08+cos(z*1.11))+.196*cos(x*1.682-z*1.4)+.132*sin(z*7.26+x*2)
   if(rand()>patch+.113)continue
   const y=h(x,z)
   if(y<1.25||r2+(y-p.y)**2>R*R||obj.count>=limit)continue
   grade.set(h(x-.12,z)-h(x+.12,z),.24,h(x,z-.12)-h(x,z+.12)).normalize()
   dummy.position.set(x,y+.006,z)
   dummy.quaternion.setFromUnitVectors(Y,grade)
   dummy.rotateY(rand()*tau)
   let height=.27+.62*patch+.462*rand(),w=.727+.724*rand()
   dummy.scale.set(w,height,w);dummy.updateMatrix()
   const t=rand()
   tone.set(t<.14?0xd5c7b3:t<.52?0xd3f8d8:0xffffef)
   obj.setMatrixAt(obj.count,dummy.matrix);obj.setColorAt(obj.count++,tone)
  }
  obj.visible=obj.count!==0
  if(obj.count)for(const a of [obj.instanceMatrix,obj.instanceColor]){
   a.clearUpdateRanges();a.addUpdateRange(0,obj.count*a.itemSize);a.needsUpdate=true
  }
 }
}

export function woodland(kit){
 const source=kit.forestPoints
 if(!Array.isArray(source)||!source.length)return
 const trees=standLayout(kit.heightAt,source)
 const fine=shell(true),coarse=shell(false),material=slicedMaterial(kit)
 let n=0
 for(const o of trees){
  o.id=++n
  const {x,y,z,w,h,d,a,tint}=o
  kit.batch(fine,material,x,y,z,w,h,d,a,tint,'treenear')
  kit.batch(coarse,material,x,y,z,w,h,d,a,tint,'treefar')
  kit.obstacles.push({x,z,r:.0159*max(w,d),ymin:y-.528,ymax:y+h*.788,kind:'evergreen'})
 }
 if(typeof window!=='undefined'){
  const canopy=localTrees(kit,trees,material),floorLife=understorey(kit),earth=dryFloor(kit)
  kit.updateWoodland=(p,q)=>{canopy(p,q);floorLife(p,q);earth(p,q)}
 }
 console.log('Forest gaps',trees.length)
}
