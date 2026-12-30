// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 247248195d455104
// Stitched eight-gore umbrella. Folds, edge tape, struts, ferrules and
// crook are one coloured geometry per walker, sharing the same buffers.
import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const {sin,cos,PI}=Math,sector=PI/4,shade=new T.Color(),V=(x,y,z)=>new T.Vector3(x,y,z)
const colours=[[0xf2b151,0xe5a450],[0xcc6d57,0xbb5b45],[0x365f74,0x395365],[0x8a9fa9,0x8eabb8],[0xcac0a6,0xd4cdb5]]
const cache=[]
function build(i){
 const parts=[],tints=colours[i],metal=0x596466,tip=0xd8c39a
 function include(base,color,light=1){
  const g=base.index?base.toNonIndexed():base
  g.deleteAttribute('uv')
  const n=g.attributes.position.count,colors=new Float32Array(n*3)
  shade.set(color).multiplyScalar(light)
  for(let j=0;j<n;j++)shade.toArray(colors,3*j)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  parts.push(g)
  if(g!==base)base.dispose()
 }
 const ribs=(color,width,p,steps=11)=>include(new T.TubeGeometry(new T.CatmullRomCurve3(p),steps,width,5,false),color)
 function skin(k,t,r){
  const angle=(k+t)*sector,seam=sin(PI*t)
  const d=(.627-.033*seam*r*r)*r
  return V(d*sin(angle),1.037-.226*r*r-.023*r**6+.013*seam*r,d*cos(angle))
 }
 for(let k=0;k<8;k++){
  const points=[],edge=[]
  const face=(a,b,c,hem)=>{const q=hem?edge:points;q.push(...a.toArray(),...b.toArray(),...c.toArray())}
  const radial=[.024,.12,.24,.38,.52,.66,.8,.88,.95,.974,1]
  for(let j=0;j<radial.length-1;j++){
   for(let s=0;s<7;s++){
    const a=skin(k,s/7,radial[j]),b=skin(k,s/7,radial[j+1])
    const c=skin(k,(s+1)/7,radial[j+1]),d=skin(k,(s+1)/7,radial[j])
    face(a,b,c,j===8);face(a,c,d,j===8)
   }
  }
  for(const [p,color]of [[points,tints[k%2]],[edge,0xe8e5ce]]){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.computeVertexNormals()
   include(g,color)
  }
  ribs(metal,.0037,[0,.25,.5,.72,.9,1.016].map(r=>{const p=skin(k,0,r);p.y-=.005;return p}))
  const sl=skin(k,0,.55);sl.y-=.006
  ribs(metal,.003,[V(0,.765,0),sl],2)
  const at=skin(k,0,1.011)
  include(new T.SphereGeometry(.0068,6,5).translate(at.x,at.y-.009,at.z),tip)
 }
 include(new T.CylinderGeometry(.006,.008,1.161,8).translate(0,.49,0),metal)
 include(new T.CylinderGeometry(.017,.017,.187,9),0x322f2b)
 include(new T.CylinderGeometry(.015,.017,.045,9).translate(0,.768,0),0x333337)
 include(new T.CylinderGeometry(.01,.025,.042,9).translate(0,1.051,0),0x302e29)
 include(new T.CylinderGeometry(.018,.018,.013,9).translate(0,.088,0),tip)
 ribs(0x45392d,.014,[V(0,-.07,0),V(0,-.133,0),V(0,-.164,.02),V(0,-.162,.059),V(0,-.104,.083)])
 const g=mergeGeometries(parts)
 for(const p of parts)p.dispose()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.39,side:T.DoubleSide}))
 m.name='八骨长柄伞';m.castShadow=m.receiveShadow=true
 return m
}
export function umbrella(i){
 if(!cache[i])cache[i]=build(i)
 return cache[i].clone()
}
