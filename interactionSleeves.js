// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 3b07657a943f2743
// The visible hands are the character's actual clothing and skin. The full
// actor keeps animating off camera. Only an alternate index buffer is added.
import {BufferGeometry,SkinnedMesh} from './three.module.js'
export function sleeveGeometry(body,torso=true){
 const g=body.geometry,out=new BufferGeometry()
 for(const name in g.attributes)out.setAttribute(name,g.attributes[name])
 const {skinIndex:joint,skinWeight:w}=g.attributes
 const arm=body.skeleton.bones.map(b=>/^(upperarm|forearm|hand|thumb|pinky|index|middle|ring)_/.test(b.name))
 const mask=new Uint8Array(w.count)
 for(let i=0;i<w.count;i++){
  let score=0
  for(let j=0;j<4;j++)if(arm[joint.getComponent(i,j)])score+=w.getComponent(i,j)
  // Retain the continuous coat, torso, trousers and shoes for a downward
  // look. Two older skins share part 0 between face and fingers, so use
  // joint weights for exposed skin rather than hiding the entire atlas.
  const part=g.attributes._style?.getX(i)
  const garment=part===5||part===6||part>=9&&part<=14
  mask[i]=+(score>.82||torso&&(garment||part===3||part===0&&score>.34))
 }
 const tri=[],index=g.index.array
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  if(mask[a]+mask[b]+mask[c]===3)tri.push(a,b,c)
 }
 out.setIndex(tri)
 return out
}
export function createSleeves(scene){
 const cache=new WeakMap()
 // Only the eye camera sees this geometry. Mirror cameras must not
 // render a partial body or the held copy of a first-person item.
 const layer=29
 let current=null,lens=null,item=null,hadLayer=false,placed=false
 function hide(){
  current?.removeFromParent();current=null
  if(item)item.traverse(o=>o.layers.set(0))
  if(placed)item?.removeFromParent()
  placed=false
  if(lens&&!hadLayer)lens.layers.disable(layer)
  lens=item=null
 }
 function show(a,camera,held,place=false){
  const src=a.figures[0],mode='full'
  if(!cache.has(src))cache.set(src,{})
  const copies=cache.get(src)
  if(!copies[mode]){
   const m=new SkinnedMesh(sleeveGeometry(src),src.material)
   m.name='第一视角 · 随身衣袖'
   m.bind(src.skeleton,src.bindMatrix)
   m.frustumCulled=false;m.matrixAutoUpdate=false
   m.castShadow=false;m.receiveShadow=true
   m.layers.set(layer);copies[mode]=m
  }
  const mesh=copies[mode]
  if(current!==mesh||item!==held||lens!==camera){
   hide();item=held;lens=camera;hadLayer=lens.layers.isEnabled(layer)
   lens.layers.enable(layer)
   if(item)item.traverse(o=>o.layers.set(layer))
   if(place&&item){scene.add(item);placed=true}
   scene.add(mesh);current=mesh
  }
  a.root.updateMatrixWorld(true)
  mesh.matrix.copy(src.matrixWorld)
  mesh.matrixWorldNeedsUpdate=true
 }
 return {show,hide,get visible(){return !!current}}
}
