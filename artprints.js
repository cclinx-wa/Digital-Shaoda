// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 85b0481506df2f94
import * as T from './three.module.js'
import {tex} from './kit.js'
import {indoorFinish} from './rooms.js'

// Each work uses a separate rectangle of the same atlas and draw. See tools/ink.js.
export function wallPrints(kit){
 const live=!kit.object&&kit.scene?.isScene&&typeof document!=='undefined'
 const xyz=[],uv=[]
 let n=0
 function show(p,i,w,h,y,z){
  const slot=n++
  if(!live&&!kit.printBatch){
   p.box(0xeadbbf,0,y,z,w,h,.009)
   return
  }
  const x=(slot%8)/8,v=1-Math.floor(slot/8)/7
  for(const [a,c]of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
   xyz.push(...p.xyz([(a-.5)*w,y+(c-.5)*h,z]))
   uv.push(x+(.015+.97*a)/8,v-(.985-.97*c)/7)
  }
 }
 show.flush=()=>{
  if(kit.printBatch)return kit.printBatch(xyz,uv)
  if(!live)return
  const paper=new T.MeshStandardMaterial({map:tex('ink.webp',true),roughness:.875,metalness:0})
  kit.shade(paper,0,'riverInk')
  const mat=indoorFinish(kit,'越地纸本',`
  outgoingLight=outgoingLight*.64+diffuseColor.rgb*vec3(.79,.746,.653)*(.66+.21*sxNight);
  `,paper)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const panel=new T.Mesh(g,mat)
  panel.name='水巷四时'
  kit.add(panel)
 }
 return show
}
