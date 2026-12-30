// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 2f01b34df8265293
// Static instancing normally occurs directly in campus space. The lecture
// hall instead owns local instance buffers shared by its two detail levels.
import * as T from './three.module.js'
const identity=new T.Matrix4()
export function placeInstances(m){
 m.updateWorldMatrix(true,false)
 const local=m.instanceMatrix.array
 if(m.matrixWorld.equals(identity))return {array:local}
 const array=new Float64Array(local.length),matrix=new T.Matrix4()
 for(let k=0;k<local.length;k+=16)matrix.fromArray(local,k).premultiply(m.matrixWorld).toArray(array,k)
 return {array,originalLocal:local.slice()}
}

export function createHallDisplay(chairs,rows,bloom,signs,plan){
 // The Blender master is not the first seat in plan order. Resolve by
 // coordinates before any instance can be masked. Keep unmatched positions
 // out of the viewing pool if the model and schedule ever diverge.
 const index=new Map(),unavailable=new Set(),a=chairs.instanceMatrix.array
 const cell=(x,y,z)=>Math.round(10*x)+','+Math.round(10*y)+','+Math.round(10*z)
 const grid=new Map()
 for(let i=0;i<chairs.count;i++){
  const k=16*i+12
  grid.set(cell(a[k],a[k+1],a[k+2]),i)
 }
 for(const row of plan){
  const [x,n,h]=row
  const aligned=i=>{
   const k=16*i+12
   return (a[k]-x)**2+(a[k+1]-h)**2+(a[k+2]+n)**2<.002**2
  }
  let i=grid.get(cell(x,h,-n))
  if(i===undefined||!aligned(i)){
   i=0
   while(i<chairs.count&&!aligned(i))i++
  }
  if(i<chairs.count)index.set(row,i)
 }
 let revision=0
 const patches={seat:new T.Group(),sign:new T.Group()}
 function sync(){
  patches.seat.visible=chairs.visible||rows.visible
  patches.sign.visible=signs.visible
 }
 function parent(type,group){
  const target=patches[type]
  if(!target.parent){group.add(target);sync()}
  return target
 }
 function commit(edit){
  if(edit.source.m!==chairs||unavailable.has(edit.n))return
  unavailable.add(edit.n);revision++
 }
 function reset(){
  if(unavailable.size){unavailable.clear();revision++}
  patches.seat.removeFromParent();patches.sign.removeFromParent()
 }
 return {chairs,rows,bloom,signs,sync,parent,commit,reset,
  get revision(){return revision},
  available:row=>index.has(row)&&!unavailable.has(index.get(row))}
}
