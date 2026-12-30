// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 2d0b7b770c1adb27
import * as T from './three.module.js'
// Destructive contact is resolved on the referenced source instance. The
// LOD pack, a neighbouring installation and the slab below remain separate.
const {abs,cos,sin,min,max}=Math
const hidden=new T.Matrix4().makeTranslation(0,-4000,0)
const form={
 bench:[.326,.442,.435,.316,.33],lamp:[.202,.187,.242,.154,.244],
 signal:[.231,.234,.281,.197,.267],bin:[.288,.357,.551,.19,.339],cycle:[.312,.359,.52,.31,.29],car:[.53,.58,.642,.328,.489]
}
export function fixtureForm(hit){
 return form[hit.member?.group.type]
}
function omit(item,cut){
 const {meta,matrix,n,key,old}=item
 const patch=new T.BufferGeometry()
 patch.setAttribute('position',new T.Float32BufferAttribute([],3))
 return {key,n,meta:{...meta,array:new Float32Array(matrix.elements)},matrix,holes:[...(old?.holes||[]),cut],
  rows:new Set(),mesh:null,patch,indexed:null,faces:0,surface:{geo:patch,matrix,identity:false},source:meta}
}
function partChip(drops,item,part,bottom=-Infinity){
 const {matrix,meta}=item
 const bounds=item.old?.faces?new T.Box3().setFromBufferAttribute(item.old.patch.attributes.position):meta.box
 const d=bounds.getSize(new T.Vector3()).multiply(new T.Vector3().setFromMatrixScale(matrix))
 const p=bounds.getCenter(new T.Vector3()).applyMatrix4(matrix)
 const height=Math.max(0,Math.min(d.y,p.y+d.y*.5-bottom))
 const base=p.y+.5*d.y-height
 if(height<.002)return
 // A sheared column breaks into bent lengths as it falls. Retain each
 // section's own centre of mass, rather than emitting it at the impact.
 const count=max(1,Math.ceil(height/.83))
 for(let j=0;j<count;j++){
  drops.push({x:p.x,y:base+(j+.5)*height/count,z:p.z,material:part.kind,
   length:min(1.36,max(.066,d.x,d.z,height/count)),width:min(.24,max(.037,min(d.x,d.z))),
   yaw:part.group.yaw,vertical:height/count>max(d.x,d.z)})
 }
}
function deactivateLight(group,scene,restore,arm,parts){
 if(group.light<0)return
 const p=scene.getObjectByName('lamps')?.geometry?.attributes.position
 for(let j=0;j<group.lights;j++){
  if(arm!=null&&j!==arm)continue
  const i=group.light+j
  if(parts?.unlit.has(i))continue
  parts?.light(i,false)
  const point=p&&i<p.count?p:null
  restore.push({p:point,i,y:point?.getY(i)})
  if(point){point.setY(i,-4000);point.needsUpdate=true}
 }
}
function hideShade(part,restore){
 if(!part.m)return
 const matrix=new T.Matrix4()
 part.m.getMatrixAt(part.n,matrix)
 restore.push({part,matrix})
 part.m.setMatrixAt(part.n,hidden);part.m.instanceMatrix.needsUpdate=true
}
// Vehicle outlines have significant empty space at the corners.
// Cache local bounds in the source geometry. Intact instances may have
// different transforms. After the first impact the ordinary clipped
// triangle path and step-height tests take over.
const silhouettes=new WeakMap()
const groupSize=12
function silhouette(geo){
 let info=silhouettes.get(geo)
 if(info)return info
 const p=geo.attributes.position,index=geo.index
 const faces=(index||p).count/3
 const bounds=new Float64Array(6*Math.ceil(faces/groupSize))
 const vertex=new T.Vector3(),box=new T.Box3()
 for(let i=0,k=0;i<faces;i+=groupSize,k+=6){
  box.makeEmpty()
  for(let j=i*3,end=3*min(i+groupSize,faces);j<end;j++){
   box.expandByPoint(vertex.fromBufferAttribute(p,index?index.getX(j):j))
  }
  box.min.toArray(bounds,k);box.max.toArray(bounds,k+3)
 }
 silhouettes.set(geo,info={faces,bounds})
 return info
}
const localInverse=new T.Matrix4()
export function intactVehicleContact(surface,x,y,z,r,h,test){
 const {faces,bounds}=silhouette(surface.geo)
 const e=localInverse.copy(surface.matrix).invert().elements
 const lo=y+.025,hi=y+h-.024
 const mid=.5*(hi+lo),half=.5*(hi-lo)
 if(hi<lo)return false
 const X=e[0]*x+e[4]*mid+e[8]*z+e[12]
 const Y=e[1]*x+e[5]*mid+e[9]*z+e[13]
 const Z=e[2]*x+e[6]*mid+e[10]*z+e[14]
 const dx=.0001+Math.hypot(e[0],e[8])*r+abs(e[4])*half
 const dy=.0001+Math.hypot(e[1],e[9])*r+abs(e[5])*half
 const dz=.0001+Math.hypot(e[2],e[10])*r+abs(e[6])*half
 for(let j=0,k=0;j<faces;j+=groupSize,k+=6){
  if(X+dx<bounds[k]||Y+dy<bounds[k+1]||Z+dz<bounds[k+2]||
     X-dx>bounds[k+3]||Y-dy>bounds[k+4]||Z-dz>bounds[k+5])continue
  for(let i=j,end=min(j+groupSize,faces);i<end;i++)if(test(surface,i,x,y,z,r,h,.025))return true
 }
 return false
}
// The body may cross a remaining piece below the normal step height.
// Supporting the feet needs the top of that piece, not the original body
// box. Only committed changes to parked car meshes populate this index.
export function parkedPanels(world=null,reach=.083){
 // The player uses a 96 mm shoe disc to bridge the sill/bumper seam.
 // All callers use the same clipped faces in the same 2 m cells.
 const foot=new T.Vector3(),nearest=new T.Vector3()
 const cells=new Map(),registered=new Map(),projected=new WeakMap()
 let revision=world?.revision
 const cell=v=>Math.floor(v*.5),id=(x,z)=>x+4096*z
 function project(edit){
  const cached=projected.get(edit)
  if(cached)return cached
  const faces=[],slots=[],g=edit.patch.attributes.position
  const upper=edit.matrix.elements[13]+.49
  const box=new T.Box3(),normal=new T.Vector3(),tri=new T.Triangle()
  for(let i=0;i<g.count;i+=3){
   const {a,b,c}=tri.setFromAttributeAndIndices(g,i,i+1,i+2)
   a.applyMatrix4(edit.matrix);b.applyMatrix4(edit.matrix);c.applyMatrix4(edit.matrix)
   // Up-facing planes with slope <= 0.6, matching the original
   // walking limit. Steep tyre edges and lower faces never support feet.
   if(min(a.y,b.y,c.y)>upper||tri.getNormal(normal).y<1/Math.sqrt(1.36))continue
   box.expandByPoint(a);box.expandByPoint(b);box.expandByPoint(c)
   const plan=tri.clone()
   plan.a.y=plan.b.y=plan.c.y=0
   faces.push({plan,y:a.y,dx:-normal.x/normal.y,dz:-normal.z/normal.y})
  }
  if(faces.length)for(let x=cell(box.min.x-reach);x<=cell(box.max.x+reach);x++){
   for(let z=cell(box.min.z-reach);z<=cell(box.max.z+reach);z++)slots.push(id(x,z))
  }
  const row={key:edit.key,edit,faces,slots}
  projected.set(edit,row)
  return row
 }
 function replace(row){
  const prev=registered.get(row.key)
  if(prev){
   for(const k of prev.slots){
    const bin=cells.get(k)
    bin.delete(prev)
    if(!bin.size)cells.delete(k)
   }
   registered.delete(row.key)
  }
  if(!row.faces.length)return
  registered.set(row.key,row)
  for(const k of row.slots){
   if(!cells.has(k))cells.set(k,new Set())
   cells.get(k).add(row)
  }
 }
 function prepare(edits){
  const rows=edits.map(project)
  return ()=>{for(const row of rows)replace(row)}
 }
 // A registered body installs its prepared row in commitFixture. Older
 // car generators may emit an unlabelled instance of the same painted
 // shell. Reconcile those edits on revision only, never add a second
 // ground layer or reproject the rows already installed on this commit.
 function sync(){
  if(!world||world.revision===revision)return
  revision=world.revision
  for(const [key,row] of registered)if(world.edits.get(key)!==row.edit)replace({key,faces:[]})
  for(const edit of world.edits.values()){
   if(!edit.faces||!edit.source.inst||registered.has(edit.key))continue
   if(edit.source.name==='车漆与玻璃'||edit.source.parked?.get(edit.n)?.type==='car')replace(project(edit))
  }
 }
 function level(x,z,base){
  sync()
  if(!cells.size||!Number.isFinite(base))return base
  const bin=cells.get(id(cell(x),cell(z)))
  if(!bin)return base
  foot.set(x,0,z)
  let ground=base
  for(const row of bin)for(const p of row.faces){
   p.plan.closestPointToPoint(foot,nearest)
   if(nearest.distanceToSquared(foot)>reach*reach)continue
   const y=p.y+p.dx*(nearest.x-p.plan.a.x)+p.dz*(nearest.z-p.plan.a.z)
   if(y>ground&&y<=base+.441)ground=y
  }
  return ground
 }
 return {level,prepare,reset(){registered.clear();cells.clear();revision=world?.revision},get count(){sync();return registered.size}}
}
// Source transforms stay unchanged through preparation. Only after all
// replacement buffers exist do we switch the lights, seats and proxies.
export function fixtureChanges(world,scene,parts){
 const changed=new Set(),restore=[]
 function prepare(hit,cut,prepared,replace){
  const group=hit.member?.group
  if(!group)return false
  const {type,x,z,yaw}=group
  const along=(hit.point.x-x)*cos(yaw)-(hit.point.z-z)*sin(yaw)
  const collapse=type==='bench'&&(abs(along)>.302||group.damaged||hit.member.num<4)
  const mast=type==='lamp'||type==='signal',chips=[],arm=hit.member.branch
  // A blow to a helmet releases only the carried pieces. Hitting its
  // support first knocks the luggage off. Keep the neighbouring bike intact.
  const cargoOnly=!!hit.member.carried
  const whole=(type==='cycle'||type==='bin')&&group.damaged
  const threshold=mast?max(.065,min(type==='signal'?5.53:Infinity,cut.center.y-.121)):.19
  for(const part of group.members){
   if(part.visual||!part.meta||arm!=null&&arm!==part.branch)continue
   if(cargoOnly&&!part.carried||part.carried&&!cargoOnly&&!prepared.length)continue
   const item=world.fixturePart(part)
   if(item.old&&!item.old.faces)continue
   let e
   const post=mast||collapse&&[0,2].includes(part.num)
   if(arm!=null){
    e=omit(item,cut);partChip(chips,item,part)
   }else if(post){
    const size=part.meta.box.clone().applyMatrix4(item.matrix)
    if(size.max.y<=threshold)continue
    if(size.min.y>=threshold)e=omit(item,cut)
    else{
     const plane=new T.Plane(new T.Vector3(0,-1,0),threshold)
     const slice={...cut,planes:[plane],boundary:[]}
     e=replace(item,slice)
    }
    if(e){e.trimmed=true;partChip(chips,item,part,threshold)}
   }else if(collapse||whole||part.carried){
    e=omit(item,cut)
    partChip(chips,item,part)
   }else e=replace(item,cut)
   if(e)prepared.push(e)
  }
  if(!prepared.length)return true
  cut.fixture=group.id;cut.fixtureType=type;cut.passable=false
  cut.detached=chips;cut.scale=form[type][4]
  const commitPanel=type==='car'?world.parkedPanels?.prepare(prepared):null
  cut.commitFixture=()=>{
   commitPanel?.()
   changed.add(group)
   if(!cargoOnly)group.damaged=true
   if(group.bench)group.bench.broken=true
   if(mast||collapse||whole){
    for(const m of group.members)if(m.visual&&(arm==null||m.branch===arm))hideShade(m,restore)
    deactivateLight(group,scene,restore,arm,parts)
   }
  }
  return true
 }
 function reset(){
  for(const item of restore.reverse()){
   if(item.part){
    item.part.m.setMatrixAt(item.part.n,item.matrix);item.part.m.instanceMatrix.needsUpdate=true
   }else{
    parts?.light(item.i,true)
    if(item.p){item.p.setY(item.i,item.y);item.p.needsUpdate=true}
   }
  }
  for(const g of changed){
   g.damaged=false
   if(g.bench)delete g.bench.broken
  }
  world.parkedPanels?.reset()
  restore.length=0;changed.clear()
 }
 return {prepare,reset,get count(){return changed.size}}
}
