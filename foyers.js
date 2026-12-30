// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 7f28c8415529ab21
import * as T from './three.module.js'
import {packedSurface} from './surfaces.js'

// Real 3-D set dressing beyond a closed entrance. Each seat, handrail and
// counter has depth. A baked diffuse atlas keeps a room to one draw call.
async function interior(i){
 const url='foyer'+i
 const [file,img]=await Promise.all([
  fetch('assets/'+url+'.z'),
  packedSurface(url+'.webp')||new T.TextureLoader().loadAsync('assets/'+url+'.webp')
 ])
 if(!file.ok)throw Error('Missing entrance '+i)
 const data=await new Response(file.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 const [n,count]=new Uint32Array(data,0,2)
 if(n>65534||!count||count%3||8+n*10+count*2!==data.byteLength)throw Error('Invalid entrance '+i)
 const geom=new T.BufferGeometry(),src=new Int16Array(data,8,n*5),xyz=new Float32Array(3*n),uv=new Uint16Array(2*n)
 for(let j=0;j<n;j++){
  for(let k=0;k<3;k++)xyz[3*j+k]=src[j*5+k]/4096
  uv[2*j]=src[j*5+3];uv[2*j+1]=src[j*5+4]
 }
 geom.setAttribute('position',new T.BufferAttribute(xyz,3))
 geom.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 geom.setIndex(new T.BufferAttribute(new Uint16Array(data,8+n*10,count),1))
 img.colorSpace=T.SRGBColorSpace;img.anisotropy=4
 img.wrapS=img.wrapT=T.ClampToEdgeWrapping
 const mat=new T.MeshBasicMaterial({map:img,side:T.DoubleSide,fog:false,toneMapped:false})
 mat.onBeforeCompile=s=>{
  // Independent charts have padding for the first two mip levels.
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec2 size=vec2(textureSize(map,0));
   vec2 dx=dFdx(vMapUv)*size,dy=dFdy(vMapUv)*size;
   float lod=clamp(.5*log2(max(1.,max(dot(dx,dx),dot(dy,dy)))),0.,1.37);
   diffuseColor*=textureLod(map,vMapUv,lod);
  `)
 }
 const room=new T.Scene()
 room.background=new T.Color(0x353b39)
 room.add(new T.Mesh(geom,mat))
 return room
}
export async function foyers(kit,renderer,map){
 const rooms=await Promise.all([0,1,2,3].map(interior))
 const {frontA,frontB,doorA,doorB}=kit.lobbies
 const doors=[]
 for(const b of map.buildings){
  const p=b.porch
  if(!p||p.hall===undefined)continue
  const e=p.h-.34,s=Math.sin(p.a),c=Math.cos(p.a)
  const [offset,skin,w,mid,height,base]=p.pane||[.44,.065,p.w-.045,e*.47,e*.891,.371]
  const x=p.x+offset*s,z=p.z+offset*c
  const half=w*.5,scale=Math.min(1,3.461/(mid+height*.5-base))
  doors.push({id:b.id,i:p.hall,x,z,s,c,skin,base,scale,width:Math.min(w,7.133),sx:Math.min(1,7.133/w),
   bottom:(mid-height*.5-base)*scale,top:(mid+height*.5-base)*scale,
   aperture:new T.Sphere(new T.Vector3(x,mid,z),Math.hypot(half,height*.5)+.157)})
 }
 const eye=new T.PerspectiveCamera()
 const frustum=new T.Frustum(),view=new T.Matrix4()
 const windows=[{uniform:frontA,target:doorA},{uniform:frontB,target:doorB}]
 const metrics={count:doors.length,active:[],updates:0}
 function update(player,q){
  const candidates=[],point=player.position,range=[21,28,39,48][q]
  player.updateMatrixWorld(true)
  frustum.setFromProjectionMatrix(view.multiplyMatrices(player.projectionMatrix,player.matrixWorldInverse))
  for(const d of doors){
   const X=point.x-d.x,Z=point.z-d.z
   if(Math.abs(X)>range||Math.abs(Z)>range||point.y>range)continue
   const depth=X*d.s+Z*d.c-d.skin
   if(depth<.095)continue
   const dist=Math.hypot(X,point.y-d.aperture.center.y,Z)
   if(dist>=range||!frustum.intersectsSphere(d.aperture))continue
   d.depth=depth;d.dist=dist
   candidates.push(d)
  }
  candidates.sort((a,b)=>a.dist-b.dist)
  metrics.active.length=0
  const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.enabled
  for(let j=0;j<windows.length;j++){
   const slot=windows[j],uniform=slot.target.value,d=candidates[j]
   uniform.z=0
   if(!d)continue
   metrics.active.push(d.id)
   const alpha=1-T.MathUtils.smoothstep(d.dist,range*.548,range)
   uniform.set(d.x,d.z,alpha,0)
   if(d===slot.d&&q===slot.q&&point.distanceToSquared(slot.position)<.000001)continue
   if(slot.q!==q){
    slot.q=q;slot.rt?.dispose()
    const w=[418,628,952,1436][q]
    slot.rt=new T.WebGLRenderTarget(w,Math.floor(w*.5),{samples:q>1?2:0})
    slot.uniform.value=slot.rt.texture
   }
   const h=d.width*.5,depth=d.depth,near=depth+.0014,k=near/depth
   const x=((point.x-d.x)*d.c-(point.z-d.z)*d.s)*d.sx,y=(point.y-d.base)*d.scale
   eye.position.set(x,y,depth)
   eye.near=near;eye.far=depth+11
   eye.projectionMatrix.makePerspective((-h-x)*k,(h-x)*k,(d.top-y)*k,(d.bottom-y)*k,near,eye.far)
   eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
   renderer.shadowMap.enabled=false
   try{
    renderer.setRenderTarget(slot.rt)
    renderer.render(rooms[d.i],eye)
    slot.position??=new T.Vector3()
    slot.position.copy(point);slot.d=d;metrics.updates++
   }finally{
    renderer.setRenderTarget(old)
    renderer.shadowMap.enabled=shadow
   }
  }
 }
 // Interior atlases are 2048² and belong to four private scenes.
 // Compile against the linear offscreen target while the cover is still
 // visible, before walking up to the first door of each type.
 async function prime(){
  const ready=renderer.compileAsync(rooms[0],eye)
  for(const room of rooms)renderer.initTexture(room.children[0].material.map)
  await ready
 }
 return {metrics,update,prime}
}

