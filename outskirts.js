// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 2ff0d0ee832f7a08
// Vegetation beyond the player bounds. Fit canopy density to the satellite colour field,
// excluding water, roofs and street surfaces on a raster footprint index.
import * as T from './three.module.js'
import {tex} from './kit.js'
export async function outskirts(map,kit){
 const bg=map.background,mat=kit.mat('grass')
 let sat=tex('sentinel_far.png',true)
 if(!sat.image)await new Promise(r=>{const end=performance.now()+5500;const id=setInterval(()=>{if(sat.image||performance.now()>end){clearInterval(id);r()}},65)})
 if(!sat.image)return
 const canvas=document.createElement('canvas'),W=canvas.width=1640,H=canvas.height=1688,ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(sat.image,0,0,W,H)
 let pixel=ctx.getImageData(0,0,W,H).data
 ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H)
 ctx.setTransform(.4,0,0,.4,820,844)
 function area(points){
  ctx.beginPath()
  for(let [x,z] of points)ctx.lineTo(x,z)
 }
 ctx.strokeStyle='#000';ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=6
 ctx.fillStyle='#000'
 for(let b of [...bg.water,...bg.context,...map.context]){
  area(b.poly);ctx.closePath();ctx.fill();ctx.stroke()
 }
 for(let r of [...map.roads,...bg.roads,...map.approaches||[]]){
  area(r.points);ctx.lineWidth=r.width+5;ctx.stroke()
 }
 const mask=ctx.getImageData(0,0,W,H).data
 // Low frequency contact for the blocks surrounding campus.
 ctx.fillStyle='#fff';ctx.fillRect(-2050,-2110,4100,4220);ctx.strokeStyle='#a2a2a2'
 ctx.lineWidth=7.2
 for(let b of bg.context){area(b.poly);ctx.closePath();ctx.stroke()}
 const cell=new Map(),[x0,z0,x1,z1]=map.bounds
 let seed=37642,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 let count=0
 const dot=document.createElement('canvas');dot.width=dot.height=32
 const d=dot.getContext('2d'),grad=d.createRadialGradient(16,16,.1,16,16,16)
 grad.addColorStop(0,'rgba(0,0,0,.63)');grad.addColorStop(.56,'rgba(0,0,0,.28)');grad.addColorStop(1,'rgba(0,0,0,0)')
 d.fillStyle=grad;d.fillRect(0,0,32,32)
 for(let j=0;j<126000;j++){
  let x=rand()*4070-2035,z=rand()*4190-2095
  if(x>x0-16&&x<x1+16&&z>z0-16&&z<z1+16)continue
  let i=(Math.floor(x*.4+820)+Math.floor(z*.4+844)*W)*4
  if(mask[i]<220)continue
  let v=pixel[i+1]-Math.max(pixel[i],pixel[i+2])
  let chance=.066+(v>3?.285:0)+(v>10?.51:0)+(pixel[i+1]<82&&v>0?.16:0)
  let knot=Math.sin(x*.052)+Math.cos(z*.047+Math.sin(x*.02))
  if(rand()>chance*(.71+.31*knot))continue
  let h=(5.8+rand()*7.6)*(v>8?1.36:1),angle=rand()*6.283
  let key=Math.floor(x/660)*20+Math.floor(z/660)
  if(!cell.has(key))cell.set(key,[])
  cell.get(key).push([x,kit.heightAt(x,z)-.02,z,h,angle,rand()])
  ctx.drawImage(dot,x-h*.65,z-h*.69,h*1.31,h*1.24)
  count++
 }
 let base=kit.levels.find(({m,tag})=>tag==='treefar'&&m.material.name==='tree_small_02').m
 const ob=new T.Object3D(),col=new T.Color()
 for(const bunch of cell.values()){
  let m=new T.InstancedMesh(base.geometry,base.material,bunch.length)
  for(let j=0;j<bunch.length;j++){
   let [x,y,z,h,a,t]=bunch[j]
   ob.position.set(x,y,z);ob.rotation.y=a;ob.scale.set(h*.98,h,h*.98);ob.updateMatrix()
   m.setMatrixAt(j,ob.matrix)
   m.setColorAt(j,col.set(t>.92?0xabb784:t>.65?0x88936c:t>.28?0x7d9671:0x91b17f))
  }
  m.computeBoundingSphere();m.name='越城 · 远景林带';kit.scene.add(m)
  kit.levels.push({m,tag:'fringe',s:m.boundingSphere,d:false})
 }
 const field=new T.CanvasTexture(canvas);field.flipY=false
 kit.outsideGround=field
 console.log('Outer canopy',count)
}

