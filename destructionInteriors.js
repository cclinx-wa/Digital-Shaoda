// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | d8a03b8c6851255b
// Loose parts inherit the measured dimensions and axis of their source.
// Do not detach the next assembly (desk1 and desk11 are unrelated).
const {max,min,atan2,ceil}=Math
export function panelOpening(part){
 return !!part&&!part.group&&part.shape==='box'&&part.role==='window'&&part.mat==='glass'
  &&part.w>.642&&part.h>.688&&part.d<.129
}
const smallKinds=new Set(['chair','desk','bed','bench','sofa','table','rail','cabinet',
 'equipment','lamp','door','locker','shelf','prop','sign'])
const surfaces={light:'glass',tile:'ceramic',paper:'fabric',ceramic:'ceramic',
 glass:'glass',metal:'metal',wood:'wood',fabric:'fabric',plastic:'plastic'}
export function furniturePieces(inside,part,cut){
 if(!part?.group||!smallKinds.has(part.role))return
 const sector=inside.byId.get(part.sector)
 if(!sector)return
 const group=part.group,sub=group+'/'
 const source=inside.touch(sector).parts.filter(o=>!o.removed&&
  (o.group===group||o.group?.startsWith(sub))&&o.shape!=='sign')
 const pieces=[]
 // Split a long top at two or three joints. Keep the feet and short
 // struts close to their original pose, with the smallest dimension as
 // thickness. This also keeps a small book out of the large-object pool.
 for(const o of source){
  const dims=[o.w,o.h,o.d].sort((a,b)=>b-a)
  // A thin desk item hit directly still has a physical length. Keep
  // this exception local so drawer handles and tiny child details never
  // consume the fragment budget of a much larger assembly.
  const slim=dims[0]*dims[1]<.003
  const desk=o.role==='prop'&&o.key===part.key&&source.length===1&&dims[0]<.34
  if(dims[0]<.059||slim&&(!desk||dims[0]*dims[1]<.00065))continue
  if(slim)cut.scale=min(cut.scale||1,.05)
  const vertical=dims[0]===o.h,across=!vertical&&dims[0]===o.d
  const x=across?-o.uz:o.ux,z=across?o.ux:o.uz
  const n=slim?2:min(4,ceil(dims[0]/.783))
  const mat=surfaces[o.mat]||'concrete'
  const color=Number.isInteger(o.color)?o.color:undefined
  for(let j=0;j<n;j++){
   const d=((j+.5)/n-.5)*dims[0]
   pieces.push({source:o.key,x:o.x+(vertical?0:x*d),y:o.y+(vertical?d:0),
    z:o.z+(vertical?0:z*d),vertical,yaw:atan2(-z,x),color,material:mat,desk,
    length:min(1.21,dims[0]/n),width:min(.416,dims[1]),thickness:max(.009,min(.177,dims[2]))})
  }
 }
 if(!pieces.length)return
 cut.assembly=group
 // The cap includes drawer pulls and small details, independent of
 // the number of books in the cabinet. Sorted for repeatable priorities.
 const mass=o=>o.length*o.width*o.thickness
 cut.detached=pieces.sort((a,b)=>mass(b)-mass(a)).slice(0,26)
}
