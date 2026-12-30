// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 5dfb81afb4ef54f4
import * as T from './three.module.js'
import {shoots} from './grove.js'
import {tex} from './kit.js'
import {GLTFLoader} from './GLTFLoader.js'
import {streetCrown} from './landscape.js'

// Keep the basal flare, the swept trunk and compound leaves on a single
// connected height profile. This preprocessing runs once per shared mesh.
export function raiseBoughs(g,name,wood=false){
 const pos=g.attributes.position,small=name==='tree_small_02'
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i),x=pos.getX(i),z=pos.getZ(i)
  const r=Math.hypot(x,z)
  if(wood&&y>0&&!small&&r<.135){
   const w=T.MathUtils.smoothstep(y,.01,.041)*(1-T.MathUtils.smoothstep(y,.06,.129))*
    (1-T.MathUtils.smoothstep(r,.06,.10))
   pos.setX(i,x*(1-.32*w)-.005*w)
   pos.setZ(i,z*(1-.32*w)+.012*w)
  }
  pos.setY(i,streetCrown(name,y,r))
 }
 pos.needsUpdate=true
 if(wood)g.computeVertexNormals()
 g.computeBoundingSphere();g.computeBoundingBox()
 return g
}

// A fixed screen-space stipple gives mutually exclusive coverage on
// coincident regions. Share the split and same eye in the shadow pass.
// Nothing is alpha-blended, so the crowns continue to write depth.
function transition(material,focus,near,stem,small){
 const original=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-treegrade'+Number(near)+Number(small)
 material.onBeforeCompile=function(s,r){
  original.call(this,s,r)
  s.uniforms.treeFocus=focus
  s.uniforms.treeStem=stem
  s.vertexShader='uniform vec4 treeFocus; uniform float treeStem; varying float crownMix; varying float barkCut;\n'+s.vertexShader.replace(
   '#include <project_vertex>',`
    #include <project_vertex>
    vec3 baseCrown=instanceMatrix[3].xyz+vec3(0.,.4*instanceMatrix[1].y,0.);
    float eyeRange=length(baseCrown-treeFocus.xyz);
    barkCut=eyeRange<treeStem?position.y:2.;
    crownMix=smoothstep(treeFocus.w-3.35,treeFocus.w,eyeRange);
   `)
  s.fragmentShader='varying float crownMix; varying float barkCut;\n'+s.fragmentShader.replace(
   '#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    ${near?'':small?'if(barkCut<.459)discard;':'if(barkCut<.348)discard;'}
    if(crownMix${near?'>0.':'<1.'}){
     float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
     if(threshold${near?'<':'>='}crownMix)discard;
    }
   `)
 }
}
// The lower section of the UV atlas was intended for a much shorter stem.
// Add bark in metres on the lengthened section, with a different offset per
// root. Blend both projections rather than putting a seam on a tree's side.
function barkDetail(skin){
 const diffuse=tex('bark_brown_02_diff_1k.jpg',true)
 const detail=tex('bark_brown_02_nor_gl_1k.jpg')
 skin.customProgramCacheKey=()=> 'trunk-projection-2'
 skin.onBeforeCompile=s=>{
  s.uniforms.rind={value:diffuse}
  s.uniforms.ridges={value:detail}
  s.vertexShader='varying vec3 vCross,vSurface; varying float vCortex;\n'+s.vertexShader.replace(
   '#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 scale=vec3(length(instanceMatrix[0].xyz),instanceMatrix[1].y,length(instanceMatrix[2].xyz));
    vec3 point=instanceMatrix[3].xyz;
    vCross=position*scale*.829+point.zxy*.053;
    vCortex=1.-smoothstep(.276,.486,position.y);
    vSurface=normal;
   `)
  s.fragmentShader=`
   varying vec3 vCross,vSurface;
   varying float vCortex;
   uniform sampler2D rind,ridges;
   vec3 sampleBark(sampler2D t,float k){
    return mix(texture2D(t,vCross.xy).rgb,texture2D(t,vCross.zy).rgb,k);
   }
   `+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float crossWeight=smoothstep(-.483,.483,abs(vSurface.x)-abs(vSurface.z));
     vec3 relief=sampleBark(rind,crossWeight);
     vec3 stain=mix(vec3(.565,.475,.384),vec3(.919,.783,.708),smoothstep(.09,.57,sin(vCross.z*17.22+vCross.x*13.57)+1.));
     diffuseColor.rgb=mix(diffuseColor.rgb,relief*stain,.874*vCortex);
   `).replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec2 bump=sampleBark(ridges,crossWeight).rg*2.-1.;
     vec3 along=normalize(cross(normal,mat3(viewMatrix)*vec3(.012,1.,.033))+vec3(1.e-6));
     normal=normalize(normal+.39*vCortex*(along*bump.x+cross(along,normal)*bump.y));
   `)
 }
}

// Near LOD uses real decimated trunks, branch meshes and fern/leaf sprays at measured centroids.
export async function closeTrees(kit){
 const pool=[],loader=new GLTFLoader()
 for(const name of ['tree_small_02','jacaranda_tree']){
  let small=name==='tree_small_02',gl=await loader.loadAsync('assets/'+name+'.glb'),leaves=await (await fetch('assets/'+name+'.json')).json()
  const bins=kit.levels.filter(o=>o.tag==='treenear'&&o.m.material.name===name)
  const stock=bins.reduce((n,b)=>n+b.m.count,0)
  const stem={value:0}
  let trunk,list=[],color=new T.Color(),matrix=new T.Matrix4()
  function add(g,m){
   let mesh=new T.InstancedMesh(g,m,72)
   mesh.name='近景 '+name;mesh.castShadow=true;mesh.receiveShadow=true
   if(m.userData.depth)mesh.customDepthMaterial=m.userData.depth
   mesh.frustumCulled=false;mesh.count=0;kit.scene.add(mesh);list.push(mesh)
  }
  gl.scene.traverse(o=>{
   if(!o.isMesh)return
   if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals()
   const isTwig=/branch/i.test(o.name)
   const part=isTwig?(small?'_branch':'_branches'):small?'':'_trunk'
   const bark=tex(name+(isTwig?part+'_diff_1k.jpg':'_bark.jpg'),true)
   bark.flipY=false
   const normal=tex(name+part+'_nor_gl_1k.jpg')
   normal.flipY=false
   const skin=new T.MeshStandardMaterial({map:bark,normalMap:normal,color:isTwig?0xad9f96:0xc3b8ac,side:T.DoubleSide,roughness:.89})
   skin.normalScale.setScalar(isTwig?.57:.79)
   skin.name=isTwig?'枝条 · 表皮':'主干 · 树皮'
   const g=raiseBoughs(o.geometry,name,true)
   if(isTwig)add(g,skin)
   else{
    barkDetail(skin)
    // Keep the trunk solid across the whole leaf transition. It costs one
    // draw call per species. Suppress the baked lower portion of the slices.
    trunk=new T.InstancedMesh(g,skin,Math.max(1,stock))
    trunk.name='行道树干 '+name
    trunk.count=0;trunk.castShadow=trunk.receiveShadow=true
    trunk.frustumCulled=false
    trunk.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
    kit.scene.add(trunk)
   }
  })
  const [sprays,leaf]=shoots(name,leaves,kit)
  add(raiseBoughs(sprays,name),leaf)
  const focus={value:new T.Vector4(0,0,0,0)},ready=new Set()
  const wire=(m,near)=>{
   const mat=m.material
   if(!m.customDepthMaterial)m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
   for(const surf of [mat,m.customDepthMaterial]){
    if(ready.has(surf))continue
    ready.add(surf);transition(surf,focus,near,stem,small)
   }
  }
  for(const mesh of list){mesh.visible=false;wire(mesh,true)}
  for(let b of bins){
   wire(b.m,false)
   b.raw=b.m.instanceMatrix.array.slice();b.shown=new Set()
   b.range=new Float32Array(b.m.count)
  }
  const nearby=[],order=[]
  const cache={x:Infinity,y:Infinity,z:Infinity,q:-1}
  pool.push((p,q)=>{
   if(q===cache.q&&p.x===cache.x&&p.y===cache.y&&p.z===cache.z)return
   cache.x=p.x;cache.y=p.y;cache.z=p.z;cache.q=q
   let radius=(small?[8.3,13.42,19.47,24.8]:[8.25,16.3,25.65,32.7])[q],count=0
   let stems=0
   stem.value=[30,49,74,97][q]
   nearby.length=0;order.length=0
   for(const b of bins){
    if(!b.m.visible&&!b.shown.size)continue
    const {m,raw,shown,range}=b
    nearby.push(b)
    for(let j=0;j<m.count;j++){
     const i=j*16,X=p.x-raw[i+12],Z=p.z-raw[i+14],Y=p.y-raw[i+13]-raw[i+5]*.4
     const d=range[j]=m.visible?Math.sqrt(X*X+Y*Y+Z*Z):Infinity
     if(d<stem.value){
      matrix.fromArray(raw,i)
      trunk.setMatrixAt(stems++,matrix)
     }
     if(d<radius)order.push(range[j])
    }
   }
   trunk.visible=stems>0;trunk.count=stems
   if(stems){
    trunk.instanceMatrix.clearUpdateRanges()
    trunk.instanceMatrix.addUpdateRange(0,stems*16)
    trunk.instanceMatrix.needsUpdate=true
   }
   if(order.length>72){
    order.sort((a,b)=>a-b)
    radius=Math.min(radius,order[72])
   }
   focus.value.set(p.x,p.y,p.z,radius)
   for(const {m,raw,range,shown} of nearby){
    for(let j=0;j<m.count;j++){
     const i=j*16,d=range[j],replace=d<radius-3.35
     if(d<radius&&count<72){
      matrix.fromArray(raw,i);m.getColorAt(j,color)
      for(const mesh of list){
       mesh.setMatrixAt(count,matrix)
       if(mesh.material.isMeshLambertMaterial)mesh.setColorAt(count,color)
      }
      count++
     }
     if(replace!==shown.has(j)){
      if(replace){shown.add(j);m.instanceMatrix.array.fill(0,i,i+12)}
      else {shown.delete(j);m.instanceMatrix.array.set(raw.subarray(i,i+16),i)}
      m.instanceMatrix.needsUpdate=true
     }
    }
   }
   for(let mesh of list){
    mesh.visible=count>0;mesh.count=count
    if(count){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
   }
  })
 }
 return (p,q)=>{for(let f of pool)f(p,q);kit.updateWoodland?.(p,q)}
}
