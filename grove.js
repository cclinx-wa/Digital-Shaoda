// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 3624bd2c84275255
import * as T from './three.module.js'
import {gust} from './meadow.js'
import {tex} from './kit.js'

// Shoot curvature is evaluated with the same world-space wind field as the
// grass. The second pass moves the matching alpha cutout in the shadow map.
export function leafLight(m,kit,form){
 const source=m.onBeforeCompile,key=m.customProgramCacheKey()
 const willow=form==='willow',shrub=form==='shrub',fir=form==='fir'
 function animate(s){
  gust(s,kit)
  if(form==='ginkgo'){
   // In winter, keep bare branches and remove whole leaf sprays in both passes.
   s.uniforms.dormancy=kit.snow
   s.vertexShader='uniform float dormancy;\n'+s.vertexShader
  }
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 worldLeaf=(instanceMatrix*vec4(position,1.)).xyz;
   vec3 baseLeaf=instanceMatrix[3].xyz;
   vec2 air=${willow?'passingGust(worldLeaf,.321*(1.-uv.y))':'campusWind(worldLeaf)'};
   vec2 flutter=sin(vec2(5.88,6.31)*gustTime+worldLeaf.xz*vec2(-3.4,4.1)+worldLeaf.y*3.97);
   vec2 shift=${willow?
    '(1.-uv.y)*((.262*air+.019*flutter)*(.66+.34*(1.-uv.y)))':
    fir?'smoothstep(.197,.889,position.y)*(.066*air+.009*flutter*smoothstep(.008,.988,fract(uv.y*2.)))':
    form==='round'||form==='ginkgo'?'smoothstep(.197,.889,position.y)*(.066*air+.016*flutter*smoothstep(.013,.98,fract(uv.y*2.)))':
    shrub?'(.033*air+.009*flutter)*smoothstep(.0,.68,position.y)':
    'smoothstep(.11,.954,position.y)*(.064*air+.016*flutter)+.013*air'};
   ${willow?'transformed.y+=.105*dot(shift,shift)/max(.25,length(instanceMatrix[1].xyz));':''}
    transformed.x+=dot(shift,instanceMatrix[0].xz)/max(.021,dot(instanceMatrix[0].xz,instanceMatrix[0].xz));
   transformed.z+=dot(shift,instanceMatrix[2].xz)/max(.021,dot(instanceMatrix[2].xz,instanceMatrix[2].xz));
    ${form==='ginkgo'?'if(dormancy>.5)transformed=vec3(0.);':''}
  `)
 }
 m.customProgramCacheKey=()=>key+'-shoot-'+form
 m.onBeforeCompile=(s,r)=>{
  source.call(m,s,r);animate(s)
  s.uniforms.dustSnow=kit.snow;s.uniforms.dustRain=kit.rain;s.uniforms.dustNight=kit.darkness
  s.vertexShader='varying vec2 upperShoot;\n'+s.vertexShader.replace('#include <project_vertex>',`
    upperShoot=vec2(${willow?'uv.y':shrub?'position.y':'position.y'},.72+.21*sin(worldLeaf.x*2.76+worldLeaf.y*1.234+worldLeaf.z));
    #include <project_vertex>`)
  s.fragmentShader='varying vec2 upperShoot; uniform float dustSnow,dustRain,dustNight;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     float upperPart=smoothstep(.14,.93,upperShoot.x);
     diffuseColor.rgb*=${willow?'1.10':form==='fern'?'1.78':fir?'1.125':form==='round'||form==='ginkgo'?'.911':shrub?'1.026':'1.16'}*(.852+.28*upperPart);
     diffuseColor.rgb*=vec3(.93+.153*upperShoot.y,1.,.953+.22*upperShoot.y);
     diffuseColor.rgb*=1.-.184*dustRain;
     float coverWeight=dustSnow*(.098+.721*upperPart)*(.281+.73*upperShoot.y);
     ${shrub||fir||form==='round'?`
      float gaps=smoothstep(.008,.164,dot(diffuseColor.rgb,vec3(.24,.71,.05)));
      coverWeight*=.31+.731*gaps;
     `:''}
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.737,.824,.909),clamp(coverWeight,0.,.941));
    `)
    .replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     normal=normalize(normal*${willow?'.57':'.64'}+mat3(viewMatrix)*vec3(0.,1.,0.));
    `)
    .replace('#include <opaque_fragment>',`
     // Filtered indirect light and warm forward scattering through leaves.
     float translucency=.053+.064*upperShoot.y;
     #if NUM_DIR_LIGHTS > 0
      vec3 nS=normalize(directionalLights[0].direction);
      float back=pow(max(0.,dot(nS,-normalize(vViewPosition))),4.);
      translucency+=back*(.117+.17*upperPart);
     #endif
     outgoingLight+=diffuseColor.rgb*vec3(1.14,1.,.71)*translucency*(1.-.93*dustNight)*(1.-.86*dustSnow);
     #include <opaque_fragment>
    `)
 }
 const depth=new T.MeshDepthMaterial({map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaTest,side:T.DoubleSide,depthPacking:T.RGBADepthPacking})
 depth.customProgramCacheKey=()=>form+'-shadow'
 depth.onBeforeCompile=animate
 m.userData.depth=depth
 return m
}

// Build folded leaves from each cluster of real Poly Haven foliage samples.
// The small-tree map is a UV atlas. Its unpainted margins are NOT a silhouette.
// Each lamina samples the central oval of one clean leaf. Jacaranda has a
// different texture, with a complete compound leaf in the upper portion.
export function shoots(name,samples,kit){
 const fern=name==='jacaranda_tree',vs=[],uv=[],ns=[],ix=[],colors=[]
 let seq=40159
 const rand=()=>((seq=(Math.imul(1664525,seq)+1013904223)>>>0)/4294967296)
 const V=new T.Vector3(),N=new T.Vector3(),edge=new T.Vector3(),P=new T.Vector3()
 const up=new T.Vector3(0,1,0)
 function vtx(p,n,u,v,b,c=1){
  vs.push(p.x,p.y,p.z);ns.push(n.x,n.y,n.z);uv.push(u,v)
  colors.push(b*c,b,b*(2.-c));return vs.length/3-1
 }
 const {cos,sin}=Math
 function broad(p,a,e,L,W,b){
  const X=cos(a),Z=sin(a),dx=L*X*cos(e),dy=L*sin(e),dz=L*Z*cos(e)
  N.set(-X*sin(e),cos(e),-Z*sin(e)).lerp(V,.43).normalize()
  const c=.82+rand()*.41
  const point=(t,w,h,tint)=>{
   P.set(p.x+t*dx-Z*W*w,p.y+t*dy+h*W,p.z+t*dz+X*W*w)
   return vtx(P,N,.333+(t-.5)*.124,.422+(t-.5)*.022+w*.028,b*tint,c)
  }
  const i=point(0,0,0,.57)
  point(.445,1.,.12,.85);point(.452,0,.59,1.12)
  point(.445,-1.,.12,.92);point(.82,.56,.029,.99)
  point(.82,-.56,.029,.97);point(1.01,0,-.156,1.26)
  ix.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+5,i+3,i+2,i+4,i+6,i+2,i+6,i+5)
 }
 function twig(p,q,a,w,b){
  for(const e of [p,q])for(let s of [-1,1]){
   P.set(e.x-w*s*sin(a),e.y,e.z+w*s*cos(a))
   vtx(P,V,.332,.413,b,1.21)
  }
  let i=vs.length/3-4
  ix.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 for(let [x,y,z,r] of samples){
  const center=new T.Vector3(x,y,z)
  V.set(x,y-(fern?.396:.545),z).normalize().lerp(up,.31).normalize()
  const bearing=Math.atan2(z,x)+.9*(rand()-.5)
  const orbit=fern?3:2
  const light=.69+.55*y+.187*rand()
  for(let i=0;i<orbit;i++){
   const a=bearing+i*2.729+rand()*.94,e=rand()*(fern?1.18:1.31)-.46
   const L=(fern?.115:.087)*(.51+.57*r)*(.79+.44*rand())
   const axis=new T.Vector3(cos(a)*cos(e),sin(e),sin(a)*cos(e))
   const start=center.clone().addScaledVector(axis,-L*.45)
   const end=center.clone().addScaledVector(axis,L*.55)
   if(fern){
    const k=vs.length/3
    const tilt=(rand()-.5)*1.71
    edge.set(-sin(a),0,cos(a)).applyAxisAngle(axis,tilt)
    N.crossVectors(edge,axis).lerp(V,.63).normalize()
    for(let j=0;j<=3;j++){
     const u=j/3
     for(let sign of [-1,1]){
      P.copy(start).addScaledVector(axis,u*L).addScaledVector(edge,sign*L*.29)
      P.y+=L*(.13*sin(u*Math.PI)-.068*u)
      vtx(P,N,.164+.833*u,.749+.224*sign,light*(.74+.42*u),.88+.13*r)
     }
     if(j){const n=k+j*2;ix.push(n-2,n-1,n,n,n-1,n+1)}
    }
   }else{
    twig(start,end,a,.00053,.273)
    const basis=start.clone()
    for(let j=0;j<7;j++){
     const t=.088+.128*j
     basis.lerpVectors(start,end,t)
     const length=L*(.217+rand()*.13),angle=j===6?a:a+(j%2?1:-1)*(.74+rand()*.72)
     broad(basis,angle,e*.53+rand()*1.178-.468,length,length*(.281+rand()*.095),light*(.77+.28*rand()))
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 for(let [k,v,s] of [['position',vs,3],['normal',ns,3],['uv',uv,2],['color',colors,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,s))
 g.setIndex(ix);g.computeBoundingSphere()
 const mat=new T.MeshLambertMaterial({map:tex(name+'_leaves_diff_1k.jpg',true),alphaMap:fern?tex(name+'_leaves_alpha_1k.jpg'):null,alphaTest:fern?.41:0,side:T.DoubleSide,vertexColors:true})
 mat.name=fern?'复叶 · 小叶片':'阔叶 · 折面与细枝'
 return [g,leafLight(mat,kit,fern?'fern':'oval')]
}
