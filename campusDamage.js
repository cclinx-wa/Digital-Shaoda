// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | ed532777277adea5
// Copy-on-write clipping for individual instances, vehicles and triangle soup.
// A local convex opening is subtracted one half-space at a time. Original
// buffers are never edited in place except hidden per-instance transforms.
import * as T from './three.module.js'
import {closedPart,capParts} from './destructionSections.js'
import {panelOpening,furniturePieces} from './destructionInteriors.js'
import {sectionUV} from './destructionDebris.js'
import {outsideCut,hideCoveredFaces} from './destructionBounds.js'
import {fixtureForm,fixtureChanges} from './destructionFixtures.js'
import {matrixOf,inSlab} from './insideParts.js'
const V=T.Vector3,{sin,cos,PI,abs,min,max}=Math
const mask=new T.Matrix4().makeTranslation(0,-4000,0)
const tint=new T.Color(),axis=new V(),tmp=new V()
const area=(p,q,r)=>tmp.subVectors(q,p).cross(axis.subVectors(r,p)).lengthSq()
function slice(vertices,plane,keep){
 const out=[]
 let a=vertices.at(-1),u=plane.distanceToPoint(a)*keep
 for(const b of vertices){
  const v=plane.distanceToPoint(b)*keep
  if((u<0)!==(v<0))out.push(a.clone().lerp(b,u/(u-v)))
  if(v>=0)out.push(b)
  a=b;u=v
 }
 return out
}
function separated(poly,hole,eps){
 const planes=hole.planes
 next:for(let k=0;k<planes.length;k++){
  const plane=planes[k]
  for(let j=0;j<poly.length;j++)if(!(plane.distanceToPoint(poly[j])>eps))continue next
  return true
 }
 return false
}
function remove(poly,hole){
 if(separated(poly,hole,-.000001))return [poly]
 const pieces=[]
 for(const plane of hole.planes){
  const exterior=slice(poly,plane,1)
  if(exterior.length>=3)pieces.push(exterior)
  poly=slice(poly,plane,-1)
  if(poly.length<3)break
 }
 return pieces
}
function vertex(g,i,world){return new V().fromBufferAttribute(g.attributes.position,i).applyMatrix4(world)}
// Parked cycles are one coloured, non-indexed mesh per instance. The
// saddle and the basket aren't welded to the pipes. Sample the remaining
// surfaces on a small, fixed grid *in the original frame*, never in a
// rotating world AABB. Only the connected islands touching the wheel or
// stand contact plane retain a stationary mesh and a collision surface.
function frameSupport(output,channels,box,matrix,previous){
 const p=output.position,n=p.length/9
 if(!n)return {loose:null,points:[],released:0}
 const size=.050,scale=1/size,lo=box.min,hi=box.max
 const width=Math.ceil((hi.x-lo.x)*scale)+5,height=Math.ceil((hi.y-lo.y)*scale)+5
 const plane=width*height,length=plane*(Math.ceil((hi.z-lo.z)*scale)+5)
 const state=new Uint8Array(length),queue=new Uint32Array(length),start=new Uint32Array(n)
 const cell=(x,y,z)=>Math.floor((x-lo.x)*scale+2.15)+width*Math.floor((y-lo.y)*scale+2.15)+
   plane*Math.floor((z-lo.z)*scale+2.15)
 let end=0
 // Include the inside of each face. Checking just the three vertices
 // would disconnect a long spoke or a cropped part of the bodywork.
 for(let i=0,t=0;i<p.length;i+=9,t++){
  const x=p[i],y=p[i+1],z=p[i+2],u=p[i+3]-x,v=p[i+4]-y,w=p[i+5]-z
  const a=p[i+6]-x,b=p[i+7]-y,c=p[i+8]-z
  const steps=max(1,Math.ceil(max(abs(u),abs(v),abs(w),abs(a),abs(b),abs(c))*scale*1.12))
  start[t]=cell(x,y,z)
  for(let j=0;j<=steps;j++)for(let k=0;k<=steps-j;k++){
   const Y=y+(v*j+b*k)/steps
   const m=cell(x+(u*j+a*k)/steps,Y,z+(w*j+c*k)/steps)
   if(previous?.[m])continue
   if(Y<=lo.y+.046){
    if(state[m]!==2){state[m]=2;queue[end++]=m}
   }else if(!state[m])state[m]=1
  }
 }
 const offsets=[]
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)if(x||y||z)offsets.push(x+y*width+z*plane)
 function spread(first,label){
  for(let j=first;j<end;j++){
   const cell=queue[j]
   for(const d of offsets)if(state[cell+d]===1){
    state[cell+d]=label;queue[end++]=cell+d
   }
  }
 }
 spread(0,2)
 const points=[]
 let loose=previous||null
 for(let i=0;i<length;i++)if(state[i]===1){
  const slot=end;state[i]=3;queue[end++]=i;spread(slot,3)
  if(loose===previous||!loose)loose=previous?.slice()||new Uint8Array(length)
  let X=0,Y=0,Z=0
  for(let j=slot;j<end;j++){
   const m=queue[j];loose[m]=1
   X+=m%width-1.65;Y+=Math.floor(m%plane/width)-1.65;Z+=Math.floor(m/plane)-1.65
  }
  const count=end-slot
  if(count>1)points.push({count,p:new V(X,Y,Z).multiplyScalar(size/count).add(lo).applyMatrix4(matrix)})
 }
 let kept=0
 for(let t=0;t<n;t++)if(state[start[t]]===2){
  if(kept!==t)for(const [k,attr]of channels){
   const data=output[k],len=attr.itemSize*3
   for(let j=0;j<len;j++)data[kept*len+j]=data[t*len+j]
  }
  kept++
 }
 for(const [k,attr]of channels)output[k].length=kept*attr.itemSize*3
 points.sort((a,b)=>b.count-a.count)
 return {loose,points:points.slice(0,5).map(q=>q.p),released:n-kept}
}
// A helmet is a small loose assembly. Keep it only while the actual
// remaining saddle or basket still meets its contact footprint.
function rackSupported(edit,gear){
 const a=edit.patch.attributes.position,m=edit.matrix,v=new V()
 for(let j=0;j<a.count;j++){
  v.fromBufferAttribute(a,j).applyMatrix4(m)
  if(v.y>gear.y-.076&&v.y<gear.y+.086&&
     (v.x-gear.x)**2+(v.z-gear.z)**2<.199**2)return true
 }
 return false
}
// A downward chip can end *inside* a thick concrete member. In that
// case expose the actual cut faces in the instanced box, not the top
// of its coarse walking proxy. Thin slabs and hollow assets keep their
// through holes. Recut these faces as ordinary geometry on later hits.
function stockFaces(item,hole){
 const {meta,matrix,old}=item
 const pending=old?.stock
 if(!pending&&(!hole.roof||hole.n.y<.99999||hole.small||hole.localItem||hole.center.y<1.5||
   !meta.box||!meta.inst||meta.custom||meta.section||meta.geo.type!=='BoxGeometry'||
   meta.kind!=='concrete'&&meta.kind!=='brick'))return
 const b=meta.box,a=matrix.elements,step=new V().subVectors(b.max,b.min)
 if(!pending){
  if(abs(a[1])+abs(a[9])+abs(a[4])+abs(a[6])>1e-5||a[5]<=0||matrix.determinant()<=0)return
  const breadth=min(step.x*Math.hypot(a[0],a[2]),step.z*Math.hypot(a[8],a[10]))
  // A downward chip may stop inside a broad slab. Expose the
  // remaining masonry even on a partial hit from a higher railing.
  // Thin sheet profiles are closed separately by profileOf().
  if(breadth<1.45||step.y*a[5]<=.128)return
  const bottom=hole.center.y-hole.depth,lo=a[13]+b.min.y*a[5],hi=a[13]+b.max.y*a[5]
  if(lo>=bottom-.003||hi<=bottom+.003||hi>hole.center.y+hole.front+.0001)return
 }
 const faces=[],boundary=[]
 let cutInside=false
 if(pending)for(const surface of pending){
  const parts=remove(surface.poly,hole)
  if(parts.length!==1||parts[0]!==surface.poly)cutInside=true
  for(const p of parts)if(p.length>=3)faces.push({...surface,poly:p})
 }
 const corner=[b.min.clone().applyMatrix4(matrix),b.max.clone().applyMatrix4(matrix)]
 for(let k=0;k<3;k++){
  const axis=new V().setFromMatrixColumn(matrix,k).normalize()
  boundary.push(new T.Plane().setFromNormalAndCoplanarPoint(axis,corner[1]),
                new T.Plane().setFromNormalAndCoplanarPoint(axis.clone().negate(),corner[0]))
 }
 const below=hole.rim.map(q=>q.clone().addScaledVector(hole.n,-hole.depth))
 const above=hole.rim.map(q=>q.clone().addScaledVector(hole.n,hole.front))
 const inset=(polygon,n)=>{
  let poly=polygon
  for(const p of boundary){
   if(poly.every(q=>p.distanceToPoint(q)>-1e-6))return
   poly=slice(poly,p,-1)
   if(poly.length<3)return
  }
  let pieces=[poly]
  for(const other of old?.holes||[])pieces=pieces.flatMap(t=>remove(t,other))
  for(const p of pieces)if(p.length>=3)faces.push({poly:p,normal:n,cut:hole})
 }
 inset(below,hole.n)
 inset(above,hole.n.clone().negate())
 for(let i=0;i<below.length;i++){
  const j=(i+1)%below.length
  inset([below[i],below[j],above[j],above[i]],hole.planes[i].normal.clone().negate())
 }
 return {faces,cutInside}
}
function appendStock(stock,matrix,local,channels,output){
 const normalMatrix=new T.Matrix3().setFromMatrix4(matrix).transpose()
 for(const {poly,normal}of stock){
  const dir=normal.clone().applyMatrix3(normalMatrix).normalize()
  const label=abs(normal.y)>.7?'y':abs(normal.z)>abs(normal.x)?'z':'x'
  const push=p=>{
   const pos=tmp.copy(p).applyMatrix4(local)
   for(const [k,a]of channels){
    if(k==='position')output[k].push(pos.x,pos.y,pos.z)
    else if(k==='normal')output[k].push(dir.x,dir.y,dir.z)
    else if(k==='uv')output[k].push(label==='x'?p.z:p.x,label==='y'?p.z:p.y)
    else for(let j=0;j<a.itemSize;j++)output[k].push(a.getComponent(0,j))
   }
  }
  for(let j=2;j<poly.length;j++){
   const a=poly[0],b=poly[j-1],c=poly[j]
   if(area(a,b,c)<1e-14)continue
   const ccw=T.Triangle.getNormal(a,b,c,tmp).dot(normal)>0
   push(a);push(ccw?b:c);push(ccw?c:b)
  }
 }
}
// Keep the exact surviving polygons of recently reopened surfaces.
// Two generations bound both key count (16) and total vertices (49152).
// Releasing a mesh also drops its polygons, including discarded edits.
let recent=new WeakMap(),earlier=new WeakMap(),entries=0,vertices=0
function keepClip(patch,rows,count){
 if(entries>=8||vertices+count>24576){
  earlier=recent;recent=new WeakMap();entries=vertices=0
 }
 recent.set(patch,rows);entries++;vertices+=count
}
function replacement(item,hole,loose=false){
 const {key,meta,n,matrix,old,indices}=item,{m,geo,inst}=meta
 const frame=!!(inst&&geo.userData?.parkedFrame)
 // Detached parts no longer have to intersect the original impact.
 if(!loose&&inst&&outsideCut(geo,matrix,hole.planes))return null
 const closed=!loose&&!frame&&closedPart(meta)
 const source=geo.index,rows=old?new Set(old.rows):new Set(),attrs=geo.attributes
 // The merged entrance asset contains hollow beams and folded metal
 // plates. Its geometry groups have no individual box transforms.
 const metalSkin=!inst&&/^(oxidised|satin|alu|nsAlloy|nsTrim|nsEnamel)$/.test(meta.name)
 const oldCuts=old?.holes||[],holes=oldCuts.concat(hole)
 if(inst)for(let i=0;i<(source?.count||attrs.position.count)/3;i++)indices.add(i)
 const originals=new Map()
 function triangle(i){
  if(originals.has(i))return originals.get(i)
  const ids=[0,1,2].map(k=>source?source.getX(3*i+k):3*i+k)
  const v=ids.map(j=>vertex(geo,j,matrix))
  const t={ids,v}
  originals.set(i,t);return t
 }
 const cavity=!loose&&stockFaces(item,hole),stock=cavity?.faces
 let touched=loose||cavity?.cutInside
 if(!loose)for(const i of indices){
  const {v}=triangle(i)
  if(separated(v,hole,-.00001))continue
  let r=v
  for(const plane of hole.planes){
   r=slice(r,plane,-1)
   if(r.length<3)break
  }
  if(r.length>=3&&r.slice(2).some((a,j)=>area(r[0],r[j+1],a)>1e-15)){
   rows.add(i);touched=true
   if(frame)continue
   const dir=T.Triangle.getNormal(...v,new V())
   if(!closed&&!stock&&(metalSkin||abs(dir.dot(hole.n))>.44)){
    for(let j=0;j<r.length;j++){
     const a=r[j],b=r[(j+1)%r.length]
     if(a.distanceToSquared(b)<1e-7)continue
     const plane=hole.planes.find(o=>abs(o.distanceToPoint(a))<1e-5&&abs(o.distanceToPoint(b))<1e-5)
     if(plane&&metalSkin){
      // Return the raw steel edge into this face. Leave the tube hollow.
      const offset=dir.clone().addScaledVector(plane.normal,-dir.dot(plane.normal))
      if(offset.lengthSq()<.005)continue
      offset.normalize().multiplyScalar(meta.name==='oxidised'?-.008:-.005)
      let poly=[a,b,b.clone().add(offset),a.clone().add(offset)]
      for(const other of hole.planes){
       if(plane===other)continue
       poly=slice(poly,other,-1)
       if(poly.length<3)break
      }
      if(poly.length>=3)(hole.profiles??=[]).push({poly,pigment:new T.Color(0x929b9c)})
     }else if(plane&&abs(plane.normal.dot(hole.n))<.16&&a.clone().sub(hole.center).dot(hole.n)>-.65){
      const block=meta.section
      let span=null
      if(block&&abs(dir.dot(hole.n))>.999){
       const size=abs(dir.y)>.999?block.h:abs(dir.x*block.ux+dir.z*block.uz)>.999?block.w:block.d
       if(size>0&&size<=.62)span=size
      }
      const stone=meta.kind==='brick'||meta.kind==='concrete'||meta.kind==='paving'
      // An outdoor pavement is a thin paving skin over the real ground.
      // A second return from its underside would rise *above* the slab.
      // End the exposed outer skin at grade and leave the kerb intact.
      if(stone&&!span&&!inst&&hole.roof&&abs(dir.y)>.93&&
         max(a.y,b.y)<.235&&min(a.y,b.y)>-.18){
       if(dir.y<0||max(a.y,b.y)<.006)continue
       span=2*min(.212,max(.005,min(a.y,b.y)))
      }
      if(stone&&!span&&!inst&&hole.roof&&max(a.y,b.y)<.235&&min(a.y,b.y)>-.18)span=.067
      hole.boundary.push({a,b,side:plane.normal,kind:meta.kind,span,wall:block?.role==='wall'?block.key:null,
        faceNormal:span||stone?dir:null,triangle:stone?v:null})
     }
    }
   }
  }
 }
 if(!touched)return null
 // A hidden instance loses every face. Retain its untouched triangles, too.
 if(inst)for(const i of indices)rows.add(i)
 // Preserve all interpolants in the original space. In particular, the
 // window renderer supplies a per-instance reflection location (sxSite).
 const local=new T.Matrix4().copy(matrix).invert(),patch=new T.BufferGeometry()
 const channels=Object.entries(attrs).filter(([,a])=>!a.isInstancedBufferAttribute)
 const output=Object.fromEntries(channels.map(([k])=>[k,[]]))
 const weights=new V()
 const add=(p,ids,v)=>{
  T.Triangle.getBarycoord(p,...v,weights)
  for(const [k,a] of channels){
   if(k==='position'){const q=tmp.copy(p).applyMatrix4(local);output.position.push(q.x,q.y,q.z);continue}
   for(let j=0;j<a.itemSize;j++)output[k].push(
    a.getComponent(ids[0],j)*weights.x+a.getComponent(ids[1],j)*weights.y+a.getComponent(ids[2],j)*weights.z)
  }
 }
 // Fold the cut pipe wall back by at most 2.5 mm. Include these
 // small returns in the same patch, so a later impact or loss of
 // support removes the cut edge as well. Do not extrude a concrete
 // section from each spoke, or cap a wheel with a solid disk.
 function rolledEdge(a,b,dir,ids,v){
  if(a.distanceToSquared(b)<1e-9)return
  for(const h of holes){
   const face=h.planes.find(plane=>abs(plane.distanceToPoint(a))<1e-6&&abs(plane.distanceToPoint(b))<1e-6)
   if(!face)continue
   let low=0,high=1
   for(const plane of h.planes){
    if(plane===face)continue
    const x=plane.distanceToPoint(a),y=plane.distanceToPoint(b)
    if(x>1e-6&&y>1e-6){high=0;break}
    if(x>1e-6)low=max(low,x/(x-y))
    if(y>1e-6)high=min(high,x/(x-y))
   }
   if(high<=low)continue
   const offset=dir.clone().addScaledVector(face.normal,-dir.dot(face.normal))
   if(offset.lengthSq()<.005)continue
   const u=a.clone().lerp(b,low),w=a.clone().lerp(b,high),L=u.distanceTo(w)
   if(L<.0001)continue
   offset.normalize().multiplyScalar(-min(.0025,L*.24))
   const outward=face.normal.clone().negate().transformDirection(local)
   for(const [p,back]of [[u,false],[w,false],[u,true],[w,false],[w,true],[u,true]]){
    add(p,ids,v)
    if(back)tmp.copy(p).add(offset).applyMatrix4(local).toArray(output.position,output.position.length-3)
    if(output.normal)outward.toArray(output.normal,output.normal.length-3)
    if(output.color)for(let j=output.color.length-3;j<output.color.length;j++)output.color[j]=.133+.45*output.color[j]
   }
   return
  }
 }
 // Fragments for this exact source triangle. Keep the grid immutable while
 // its narrow phase follows the same triangles as the replacement mesh.
 const fragments=inst?null:new Map()
 function keepVertices(begin,end){
  for(const [k,a] of channels){
   const data=old.patch.attributes[k].array,target=output[k],stride=3*a.itemSize
   for(let j=stride*begin,stop=stride*end;j<stop;j++)target.push(data[j])
  }
 }
 // Welding, folded edges and support filtering reorder frame triangles.
 // Their retained polygons cannot reuse ranges of the previous draw.
 const simple=old&&inst&&!loose&&!frame&&!closed&&!stock&&rows.size<=48&&meta===old.source&&matrix.equals(old.matrix)
 const prior=simple&&(recent.get(old.patch)||earlier.get(old.patch))
 let memo=simple?[]:null,points=0
 if(!loose)for(const i of rows){
  const {ids,v}=triangle(i),start=output.position.length/9
  // A remote opening cannot touch the retained subset of a triangle
  // entirely outside its prism. Copy the final Float32 channels in order.
  // This also preserves empty rows and the narrow-phase face ranges.
  const saved=fragments&&old?.fragments?.get(i)
  if(saved&&separated(v,hole,.00001)){
   const size=saved[1]-saved[0]
   keepVertices(...saved)
   fragments.set(i,[start,start+size])
   continue
  }
  const history=prior?.[i],record=memo?[]:null
  if(record)memo[i]=record
  function write(part,same){
   const first=output.position.length/9
   if(same)keepVertices(same.first,same.last)
   else for(let j=2;j<part.length;j++){
    const a=part[0],b=part[j-1],c=part[j]
    if(area(a,b,c)<1e-14)continue
    add(a,ids,v);add(b,ids,v);add(c,ids,v)
   }
   if(memo){
    if((points+=part.length)>16384)memo=null
    else record.push({part,first,last:output.position.length/9})
   }
  }
  if(history){
   // Append the new cut to the retained polygons in world space. Use
   // double precision for further cuts and reuse only final draw data.
   for(const old of history){
    if(separated(old.part,hole,-.000001))write(old.part,old)
    else for(const part of remove(old.part,hole))write(part)
   }
  }else{
   let parts=[v]
   for(const h of holes){
    if(!parts.length)break
    if(parts.length===1){parts=remove(parts[0],h);continue}
    if(separated(v,h,.00001))continue
    const clipped=[]
    for(const p of parts)for(const q of remove(p,h))clipped.push(q)
    parts=clipped
   }
   for(const part of parts)write(part)
   if(frame&&parts.length&&!(parts.length===1&&parts[0]===v)){
    const dir=T.Triangle.getNormal(...v,new V())
    for(const part of parts)for(let j=0;j<part.length;j++)rolledEdge(part[j],part[(j+1)%part.length],dir,ids,v)
   }
  }
  if(fragments)fragments.set(i,[start,output.position.length/9])
 }
 if(stock)appendStock(stock,matrix,local,channels,output)
 const support=frame?frameSupport(output,channels,meta.box,matrix,old?.support?.loose):null
 if(memo)keepClip(patch,memo,points)
 const caps=closed?capParts(Array.from(indices,i=>triangle(i).v),local,holes,output,slice,remove):0
 for(const [k,a] of channels)patch.setAttribute(k,new T.Float32BufferAttribute(output[k],a.itemSize))
 for(const [k,a] of Object.entries(attrs))if(a.isInstancedBufferAttribute){
  const from=n*a.itemSize
  patch.setAttribute(k,new T.InstancedBufferAttribute(a.array.slice(from,from+a.itemSize),a.itemSize,a.normalized))
 }
 const faces=output.position.length/9
 let mesh=null,indexed=null
 if(faces){
  patch.computeBoundingSphere()
  // Interior slabs use ordinary panels in insideView. Keep the same
  // rendering path after a cut to reuse their display and linear programs.
  // Only the draw object changes. Registration and masking stay per part.
  const batch=inst&&meta.section?.shape!=='slab'
  mesh=batch?new T.InstancedMesh(patch,m.material,1):new T.Mesh(patch,m.material)
  if(batch){
   mesh.setMatrixAt(0,matrix)
   if(m.instanceColor){m.getColorAt(n,tint);mesh.setColorAt(0,tint)}
   mesh.computeBoundingSphere()
  }else{mesh.matrix.copy(matrix);mesh.matrixAutoUpdate=false;mesh.matrixWorldNeedsUpdate=true;mesh.updateMatrixWorld(true)}
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='保留截面 · '+key
  mesh.renderOrder=m.renderOrder
 }
 if(!inst){
  // Only the changed mesh receives an index copy. Its attributes, UVs,
  // normals and world pose remain shared with the original render mesh.
  indexed=old?.indexed||new T.BufferGeometry()
  if(!old){
   for(const [k,a] of Object.entries(attrs))indexed.setAttribute(k,a)
   indexed.setIndex(source?new T.BufferAttribute(source.array.slice(),1):new T.BufferAttribute(Uint32Array.from({length:attrs.position.count},(_,i)=>i),1))
   indexed.boundingBox=geo.boundingBox;indexed.boundingSphere=geo.boundingSphere
   indexed.groups=geo.groups.map(x=>({...x}))
  }
 }
 const matrixData=meta.originalLocal?new Float64Array(matrix.elements):new Float32Array(matrix.elements)
 const surface={geo:patch,matrix,identity:false}
 return {key,n,support,stock,caps,meta:{...meta,array:matrixData},matrix,holes,rows,mesh,patch,indexed,faces,surface,fragments,source:meta}
}
// Each strike leaves many short static sections. Submit the common
// opaque materials together on multi-draw hardware. Collision still
// uses each cut's own unmerged triangles and original transform.
function patchDisplay(renderer,group,kit,inside){
 const ready=!!renderer?.extensions?.has('WEBGL_multi_draw')
 const supported=new Set(ready?[kit.mat('generic'),inside.visual.material({mat:'solid'}),inside.visual.material({mat:'metal'})]:[])
 const pages=new Set(),tint=new T.Color()
 // Include these three BatchedMesh shader variants in the two normal
 // compileAsync passes. Never leave sample geometry in the live scene.
 function prime(){
  const samples=[]
  if(ready){
   const g=new T.PlaneGeometry()
   for(const mat of supported){
    const b=new T.BatchedMesh(1,4,6,mat)
    b.setColorAt(b.addInstance(b.addGeometry(g)),tint)
    b.visible=false;group.add(b);samples.push(b)
   }
   g.dispose()
  }
  return ()=>{for(const b of samples){b.removeFromParent();b.dispose()}}
 }
 function display(edit,parent){
  const {mesh:m,matrix,patch:g}=edit
  if(!m)return
  const {material:mat}=m,a=g.attributes,n=a.position.count
  if(!ready||edit.source.hallPart||!m.isInstancedMesh||!m.instanceColor||m.renderOrder!==0||
    mat.transparent||!supported.has(mat)||!mat.isMeshStandardMaterial||
    g.index||Object.keys(a).length!==3||a.normal?.itemSize!==3||a.uv?.itemSize!==2||
    matrix.determinant()<=0||n>16384){
   parent.add(m);return
  }
  let page
  for(const b of pages)if(b.material===mat&&b.unusedVertexCount>=n&&b.instanceCount<b.maxInstanceCount){page=b;break}
  if(!page){
   page=new T.BatchedMesh(96,16384,0,mat)
   page.name='保留截面合批 · '+mat.name
   page.userData.patchBatch=true
   // A page grows in place. Recheck each member against the current
   // frustum, never a cached bounding sphere from a previous impact.
   page.frustumCulled=false
   page.castShadow=true;page.receiveShadow=true
   pages.add(page);group.add(page)
  }
  const id=page.addGeometry(g),slot=page.addInstance(id)
  m.getColorAt(0,tint)
  page.setMatrixAt(slot,matrix);page.setColorAt(slot,tint)
  edit.drop=()=>{
   page.deleteGeometry(id)
   if(!page.instanceCount){pages.delete(page);page.removeFromParent();page.dispose()}
   edit.drop=null
  }
 }
 return {display,prime}
}
function release(edit){
 edit.drop?.()
 recent.delete(edit.patch);earlier.delete(edit.patch)
 if(edit.mesh){
  edit.mesh.removeFromParent()
  if(edit.mesh.isInstancedMesh)edit.mesh.dispose()
 }
 edit.patch.dispose()
}
function apply(edit){
 const {source:{m,inst},n,indexed,rows}=edit
 if(inst){m.setMatrixAt(n,mask);m.instanceMatrix.needsUpdate=true}
 else{
  for(const i of rows)indexed.index.array.fill(0,3*i,3*i+3)
  indexed.index.needsUpdate=true
  m.geometry=indexed
 }
}
function revert(edit){
 const {source:{m,geo,inst},matrix,n,indexed}=edit
 if(inst){
  const local=edit.source.originalLocal
  if(local)m.instanceMatrix.array.set(local.subarray(16*n,16*n+16),16*n)
  else m.setMatrixAt(n,matrix)
  m.instanceMatrix.needsUpdate=true
 }
 else{
  m.geometry=geo
  for(const k of Object.keys(indexed.attributes))indexed.deleteAttribute(k)
  indexed.dispose()
 }
 release(edit)
}
function kitDoorway(world,p,floor){
 for(const q of world.portals){
  if(Math.abs(q.y-floor)>.64)continue
  const [u,v]=q.p.local(p.x,p.z)
  if(Math.abs(v)<2.3&&Math.abs(u)<q.step*2+4)return true
 }
 return false
}
// The outdoor bench has two posts at local +/- .76 m. A hit in
// the middle should keep both posts, rather than leaving suspended ends.
// Impacts near a post cut through that end up to its free edge.
function seatImpact(hit,benches){
 if(!benches||!hit.meta.inst||!['dark','wood'].includes(hit.meta.name))return
 const p=hit.point
 for(const b of benches){
  if(abs(p.x-b.x)>1.39||abs(p.z-b.z)>1.39||abs(p.y-(b.y||0)-.51)>.61)continue
  const ux=Math.cos(b.a),uz=-Math.sin(b.a),x=p.x-b.x,z=p.z-b.z
  const along=x*ux+z*uz
  if(abs(along)>1.19||abs(z*ux-x*uz)>.421)continue
  const middle=abs(along)<=.25,target=middle?0:Math.sign(along)*min(.785,max(.529,abs(along)))
  return {r:middle?.554:.667,dx:ux*(target-along),dz:uz*(target-along)}
 }
}
function aperture(hit,order,world,benches=null){
 const n=hit.normal.clone().normalize(),roof=abs(n.y)>.68
 const u=new V().crossVectors(roof?new V(0,0,1):new V(0,1,0),n).normalize(),v=new V().crossVectors(n,u)
 const center=hit.point.clone(),owner=hit.owner?.b||{id:'site/'+Math.floor(center.x/20)+'/'+Math.floor(center.z/20),type:'site'}
 const hallPart=hit.meta.hallPart
 const part=hit.part,small=!!hallPart||!!part&&(!!part.group||part.role==='window'||['sign','lamp'].includes(part.role))
 const vessel=hit.meta.tag==='vessel'||hit.meta.tag==='terracotta'
 const parked=!!(hit.meta.geo?.userData?.parkedFrame||hit.meta.helmet?.has(hit.n)||
  hit.member?.group.type==='cycle'||hit.member?.group.type==='car')
 const localItem=parked||vessel||small||!hit.owner&&hit.meta.tag!=='context'||hit.type==='fixture'&&hit.meta.tag!=='context'||hit.type==='lamp'
 const t=part&&world.inside?.byId?.get(part.sector)?.l.y!=null?world.inside.byId.get(part.sector).l.y:world.ground(center.x,center.z,center.y)
 const seat=localItem&&!hit.member&&!hallPart&&!part&&!vessel&&!parked&&seatImpact(hit,benches)
 if(seat){center.x+=seat.dx;center.z+=seat.dz}
 // A static bike used to inherit a pedestrian-sized opening. Its
 // seat, wheel and basket are parts of one thin welded assembly.
 const cycle=!!hit.meta.vehicle?.cycle
 const fixture=hallPart==='seat'?[.195,.218,.23,.14]:hallPart==='sign'?[.116,.08,.104,.036]:fixtureForm(hit),pane=panelOpening(part)
 const glass=hit.material==='glass'
 const rx=pane?min(.576,.405*part.w):fixture?fixture[0]:seat?seat.r:vessel?.282:parked?.455:cycle?.303:
  small?min(.81,max(.113,max(part.w,part.d)*.57)):localItem?.83:glass?1.28:1.62
 const ry=pane?min(.715,.46*part.h):fixture?fixture[1]:vessel?.266:parked?.448:cycle?.326:
  roof?rx:small?min(.86,max(.12,part.h*.52)):localItem?1.22:1.54
 // A high window head may sit within stepping distance of the next
 // floor. Never lift the cut away from the face that actually stopped it.
 if(!roof&&!small&&!localItem&&center.y>=t-.14)center.y+=max(0,min(ry*.53,t+1.15-center.y))
 // Distinguish a real room or an outdoor fixture from the remaining
 // volume of a deep structural element.
 const rear=center.clone().addScaledVector(n,-1.14)
 const insideFloor=world.ground(rear.x,rear.z,center.y)
 const openRoom=!world.base.enclosed(rear.x,center.y,rear.z)
 const overFloor=center.y-insideFloor
 const nearDoor=kitDoorway(world,center,insideFloor)
 const space=world.inside
 // The freestanding east gate has two measured stone skins around a
 // 2.517 m collision prism, without a room record. Release the proxy
 // locally for a lateral strike. The opposing skin stays a real obstacle
 // until it too is cut. Its retained faces still go through fixture().
 const gateSkin=owner.id==='HD-GATE'&&!roof&&!localItem&&!part&&hit.type==='wall'
 const mapped=!!(gateSkin||part||space?.zoneAt(rear.x,center.y,rear.z)||space?.at(rear.x,center.y,rear.z)||space?.at(center.x,center.y,center.z))
 const knownRoom=nearDoor||owner.access||owner.id==='HX-GATE'||owner.id.includes('TRACK')
 const passable=!parked&&!vessel&&!small&&!roof&&(mapped||localItem||openRoom&&overFloor<2.85&&overFloor>-.07&&
   (!!knownRoom||!world.base.blocked(rear.x,rear.z,insideFloor,.11,false,1.62)))
 // The original high dining decks include a dropped ceiling and fins.
 // Include the underside of a walkable storey in the same local prism.
 // Thin roofs, props and impacts from below keep their own shallow cuts.
 const deck=n.y>.92&&!part&&mapped&&center.y>2&&abs(t-center.y)<.12
 const roofDepth=deck?1.228:.89
 const rim=[],planes=[]
 const depth=fixture?fixture[2]:vessel?.267:parked?.464:cycle?.346:small?.17:roof?roofDepth:localItem?.98:passable?1.94:1.21
 const front=fixture?fixture[3]:vessel?.146:parked?.351:cycle?.225:small?.17:roof?.42:.78
 const start=order*.726+center.x*.093
 const local=(a,b,d)=>center.clone().addScaledVector(u,a).addScaledVector(v,b).addScaledVector(n,d)
 // Ordered convex hull of an irregular chip pattern. Flat panes tend to
 // shear toward a corner. Masonry loses larger, more asymmetric pieces.
 const seed=i=>{const r=sin(start*17.913+i*2.913+order*7.811)*5712.34;return r-Math.floor(r)}
 const profile=[],N=glass?17:19,exponent=glass?.57:.85
 const skew=d=>Math.sign(d)*Math.pow(abs(d),exponent)
 for(let i=0;i<N;i++){
  const angle=start+2*PI*(i+.41*seed(i))/N
  const f=.87+.23*seed(i+36)+.09*sin(angle*3+start)
  profile.push([skew(cos(angle))*rx*f,skew(sin(angle))*ry*f])
 }
 profile.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const half=points=>{
  const result=[]
  for(const q of points){
   while(result.length>=2){
    const a=result.at(-2),b=result.at(-1)
    if((b[0]-a[0])*(q[1]-b[1])>(q[0]-b[0])*(b[1]-a[1]))break
    result.pop()
   }
   result.push(q)
  }
  return result.slice(0,-1)
 }
 for(const [x,y] of half(profile).concat(half(profile.reverse())))rim.push(local(x,y,0))
 for(let i=0;i<rim.length;i++){
  const a=rim[i],b=rim[(i+1)%rim.length]
  const outward=new V().subVectors(b,a).cross(n).normalize()
  planes.push(new T.Plane().setFromNormalAndCoplanarPoint(outward,a))
 }
 const back=n.clone().negate()
 planes.push(new T.Plane().setFromNormalAndCoplanarPoint(n,local(0,0,front)),new T.Plane().setFromNormalAndCoplanarPoint(back,local(0,0,-depth)))
 // A lateral cut into a post or wall must not eat the horizontal
 // walking surface under the player. Those original deck slabs share
 // materials with the rails. Cutting down through the deck remains a
 // separate roof hit and releases its support in the usual way.
 // Check the contact point before the door-height correction. Otherwise
 // a hit on a low kerb or a slab edge gets clipped above its own target.
 const sill=!roof&&!small&&!hit.meta.vehicle&&!parked&&t>.01&&hit.point.y>t+.067&&center.y<t+ry*1.32?t:null
 if(sill!==null)planes.push(new T.Plane(new V(0,-1,0),sill+.008))
 // The prism lies within the envelope of its front and back rims.
 // The raised sill can only shrink this volume.
 const q=new V(),bounds=new T.Box3()
 for(const p of rim){
  bounds.expandByPoint(q.copy(p).addScaledVector(n,front))
  bounds.expandByPoint(q.copy(p).addScaledVector(n,-depth))
 }
 bounds.expandByScalar(.003)
 const {min:lo,max:hi}=bounds
 function inside(x,y,z,pad=0,vertical=pad){
  if(!pad&&!vertical){
   if(x<lo.x||y<lo.y||z<lo.z||x>hi.x||y>hi.y||z>hi.z)return false
   for(let i=0;i<planes.length;i++){
    const p=planes[i],a=p.normal
    if(a.x*x+a.y*y+a.z*z+p.constant>1e-4)return false
   }
   return true
  }
  q.set(x,y,z)
  for(let i=0;i<planes.length;i++){
   const p=planes[i],d=p.distanceToPoint(q)
   // Use radial clearance at the rim, but keep both wall skins open.
   const extra=i>=rim.length||pad===0&&vertical===0?0:(pad<0?-1:1)*Math.hypot(pad*p.normal.x,vertical*p.normal.y,pad*p.normal.z)
   if(d+extra>1e-4)return false
  }
  return true
 }
 return {center,n,u,v,depth,front,rim,planes,bounds,inside,owner,roof,sill,passable,order,glass,boundary:[],material:hit.material,
  small:small||vessel||parked,parked,pane,vessel,hallPart,mapped,localItem,scale:pane?.473:vessel?.221:cycle?.247:small?min(.58,max(.09,rx,.68*ry)):localItem?.67:1}
}
// A mesh fence is a transparent weave, not a concrete panel. A rail
// can be narrower than a single chip in a masonry reveal. For these
// members cap only the section of the original box or cylinder.
function profileOf(edit,hole,first){
 const {source:s,matrix,n}=edit
 const flat=s.flat||s.tag==='sign'||s.geo.type==='PlaneGeometry'
 const fence=/体育中心围网|场边围网/.test(s.name)
 let solid=false,coarse=false
 const tube=s.geo.type==='CylinderGeometry'
 if(!flat&&!fence&&s.inst&&s.box&&(s.geo.type==='BoxGeometry'||tube)){
  const a=matrix.elements,b=s.box
  const size=[0,1,2].map(i=>(b.max.getComponent(i)-b.min.getComponent(i))*
    Math.hypot(a[4*i],a[4*i+1],a[4*i+2])).sort((x,y)=>x-y)
  solid=tube?size[1]<.27&&!s.geo.parameters.openEnded&&s.geo.parameters.thetaLength>=Math.PI*2-1e-6:
    size[0]<=.128||size[0]<=1.08&&size[1]<=1.22
  coarse=solid&&size[0]>.18&&(s.kind==='brick'||/粉刷|混凝土|石柱|水泥/.test(s.name))
 }
 if(!solid&&!flat&&!fence&&edit.faces)return
 for(let j=first;j<hole.boundary.length;j++){
  const e=hole.boundary[j]
  e.profile=true
  if(fence&&edit.faces&&s.name.includes('体育中心')&&e.faceNormal?.dot(hole.n)>.76)e.net=true
 }
 if(!solid||!edit.faces)return
 const corners=[],edges=[],b=s.box
 if(tube){
  const segments=Math.floor(s.geo.parameters.radialSegments)
  const bottom=(segments+1)*Math.floor(s.geo.parameters.heightSegments)
  for(const offset of [0,bottom])for(let i=0;i<segments;i++)corners.push(vertex(s.geo,offset+i,matrix))
  for(let i=0;i<segments;i++){
   const j=(i+1)%segments
   edges.push([i,j],[i+segments,j+segments],[i,i+segments])
  }
 }else{
  for(let i=0;i<8;i++){
   corners.push(new V(i&1?b.min.x:b.max.x,i&2?b.min.y:b.max.y,i&4?b.min.z:b.max.z).applyMatrix4(matrix))
   for(const k of [1,2,4])if(!(i&k))edges.push([i,i+k])
  }
 }
 const pigment=new T.Color(0x8b9798)
 if(s.kind==='glass')pigment.setHex(0x9ccbd6)
 else if(s.kind==='wood')pigment.setHex(0xc49770)
 else if(s.kind==='brick')pigment.setHex(0xc0805b)
 else if(s.m.instanceColor)s.m.getColorAt(n,pigment)
 else if(s.m.material.color)pigment.copy(s.m.material.color)
 if(coarse&&s.kind!=='brick')pigment.setHex(0xc1b8ab)
 else pigment.lerp(tint.setHex(0x9da5a4),.18)
 for(const plane of hole.planes){
  const d=corners.map(p=>plane.distanceToPoint(p))
  if(min(...d)>-.00001||max(...d)<.00001)continue
  let poly=[]
  for(const [i,j] of edges){
   if((d[i]<0)===(d[j]<0))continue
   const pt=corners[i].clone().lerp(corners[j],d[i]/(d[i]-d[j]))
   if(!poly.some(p=>p.distanceToSquared(pt)<1e-14))poly.push(pt)
  }
  if(poly.length<3)continue
  const middle=new V()
  for(const p of poly)middle.add(p)
  middle.multiplyScalar(1/poly.length)
  const u=poly[0].clone().sub(middle).normalize()
  const v=new V().crossVectors(plane.normal,u)
  const angle=p=>{
   tmp.subVectors(p,middle)
   return Math.atan2(tmp.dot(v),tmp.dot(u))
  }
  poly.sort((a,b)=>angle(a)-angle(b))
  for(const other of hole.planes){
   if(plane===other)continue
   poly=slice(poly,other,-1)
   if(poly.length<3)break
  }
  if(poly.length>=3)(hole.profiles??=[]).push({poly,pigment,coarse,normal:plane.normal})
 }
}
function sharesSurface(a,b){
 if(a.door||b.door)return false
 if(a.fixture||b.fixture)return a.fixture===b.fixture
 if(a.small||b.small)return a.ref===b.ref
 return true
}
// A chipped reveal with dark aggregate and lighter outer chips. Backstop
// only enclosed massing; a surveyed room keeps its existing interior.
function reveal(cut,others,group,mat){
 const {center:p,n,rim,order,glass,passable}=cut
 let seed=(order*9337+237)>>>0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const positions=[],colors=[]
 const base=new T.Color(glass?0x85a8ac:cut.material==='brick'?0xa37258:cut.material==='wood'?0x90663b:0x8f887d)
 // Cuts on other fixtures cannot remove a neighbouring return. The
 // precomputed box covers the complete prism, including its back plane.
 const other=others.filter(o=>o!==cut&&sharesSurface(cut,o))
 const region=cut.bounds.clone().expandByScalar(.55)
 const near=other.filter(o=>o.bounds.intersectsBox(region)),pt=new V()
 const face=(a,b,c,k)=>{
  if(other.length){
   pt.copy(a).add(b).add(c).multiplyScalar(1/3)
   const tests=region.containsPoint(pt)?near:other
   for(const h of tests)if(h.inside(pt.x,pt.y,pt.z))return
  }
  const scale=k*(.83+rand()*.32),r=base.r*scale,g=base.g*scale,blue=base.b*scale
  positions.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
  colors.push(r,g,blue,r,g,blue,r,g,blue)
 }
 // Surviving faces provide the boundary. Meet halfway through each
 // measured panel instead of extending one full dark return off both skins.
 // Frayed plaster and the tapered fissures stay on the same source triangle.
 // The original court shader places horizontal and vertical wire centres
 // on this world-space grid (gymfloor.js). Bend only their severed ends.
 function wireEnds(a,b,side,normal){
  const cross=abs(normal.x)>.72?'z':'x'
  const outside=normal.clone().multiplyScalar(.0014)
  for(const [coord,density,along] of [[cross,12.66,'y'],['y',13.31,cross]]){
   const start=a[coord]*density,end=b[coord]*density
   if(abs(end-start)<.0001||abs(side[along])<.15)continue
   for(let k=Math.ceil(min(start,end));k<max(start,end);k++){
    const point=a.clone().lerp(b,(k-start)/(end-start)).add(outside)
    const bend=.023+.026*rand(),amount=(rand()-.42)*.041
    const tangent=new V(),left=new V()
    tangent[along]=-Math.sign(side[along])
    left[coord]=.0028
    const arm=point.clone().addScaledVector(tangent,bend*.61).addScaledVector(normal,amount*.23)
    const tip=point.clone().addScaledVector(tangent,bend).addScaledVector(normal,amount)
    tip[coord]+=(rand()-.5)*.018
    for(const [p,q]of [[point,arm],[arm,tip]]){
     base.setHex(0x344d45)
     face(p,q,p.clone().add(left),.97)
     face(q,p.clone().add(left),q.clone().add(left),.79)
     base.setHex(0x789289)
     face(p,q,p.clone().addScaledVector(normal,.0028),.75)
    }
   }
  }
 }
 const skin=new T.Triangle(),heel=new V()
 for(const {a,b,side,kind,faceNormal,triangle,span,profile,net} of cut.boundary){
  if(profile){
   if(net)wireEnds(a,b,side,faceNormal)
   continue
  }
  const thin=kind==='glass',sheet=kind==='metal'||kind==='wood'||kind==='plastic'
  const stone=!thin&&!sheet,front=faceNormal||n,edge=side.clone().addScaledVector(front,-side.dot(front))
  const L=a.distanceTo(b),tangent=b.clone().sub(a).normalize()
  if(edge.lengthSq()<.05)continue
  edge.normalize()
  const depth=span?span*.5:thin?.026:sheet?.062:cut.mapped?.147:passable?.232:.38
  const cap=stone&&depth>.027,lip=thin?.008:sheet?.018:min(.058,depth*.59)
  const N=Math.max(1,Math.ceil(L/(cap?.059:.137)))
  if(triangle)skin.set(...triangle)
  const inside=(p,d)=>triangle&&skin.containsPoint(heel.copy(p).addScaledVector(edge,d))
  const pigment=thin?0xb3dbe1:kind==='wood'?0xc49361:kind==='brick'?0xc0805b:sheet?0x879094:0xc5b8a4
  let prev
  for(let i=0;i<=N;i++){
   const pt=a.clone().lerp(b,i/N)
   const q=(f,d)=>pt.clone().addScaledVector(edge,f).addScaledVector(front,d)
   const tooth=i>0&&i<N?rand()**2:.16
   const h=cap?(.004+.055*tooth):0
   const width=h&&inside(pt,h)?h:0
   const row=[q(width,.0018),q(.0001,.0038),q(-lip*(.14+tooth),-depth*(.14+rand()*.19)),
              q(-lip*(.07+rand()*.49),-depth*(.55+rand()*.3)),q(0,-depth)]
   if(prev)for(let j=cap?0:1;j<4;j++){
    if(j===0&&!width&&!prev.width)continue
    base.setHex(j===0?0xe3d8c6:j===1&&stone?0xd5c6b1:pigment)
    const bright=j===0?1.04:j===1?.89:j===2?.7:.59
    face(prev[j],row[j],row[j+1],bright)
    if(cap&&j>1&&rand()<.34)base.setHex(rand()<.42?0x8d7863:0xe1d4ba)
    face(prev[j],row[j+1],prev[j+1],bright*(.78+.25*rand()))
   }
   // A fine, broken line on the remaining skin. No new material, texture
   // or extra render pass. Skip tiny returns, free edges and open air.
   if(width&&rand()<.073&&L>.165){
    const size=.101+rand()*.196,drift=(rand()-.5)*.94
    let l=q(width*.88,.0028),r=l.clone().addScaledVector(tangent,.0076)
    base.setHex(0x958577)
    for(let j=1;j<=4;j++){
     const d=width+size*j*.25
     const c=q(d,.0024).addScaledVector(tangent,(rand()-.5)*.05+d*drift)
     if(!skin.containsPoint(c))break
     const e=c.clone().addScaledVector(tangent,.0072-j*.0017)
     face(l,r,e,.74);face(l,e,c,.72)
     if(j===2&&rand()<.41){
      const twig=c.clone().addScaledVector(edge,.026).addScaledVector(tangent,(rand()-.5)*.143)
      if(skin.containsPoint(twig))face(c,e,twig,.89)
     }
     l=c;r=e
    }
   }
   row.width=width;prev=row
  }
 }
 // Some facades have a structural wall and a second parallel lining
 // over a shallow cavity. Close the return only where their cut edges
 // actually overlap on the same cutter plane. Do not span doorways or
 // bridge a void between neighboring posts.
 const masonry=cut.boundary.filter(e=>e.wall&&e.span&&e.span>.076&&e.triangle)
 if(masonry.length>2&&!cut.roof)for(const a of masonry){
  if(a.faceNormal.dot(n)>-.999)continue
  const tangent=a.b.clone().sub(a.a),length=tangent.length()
  tangent.normalize()
  const proj=v=>(v.x-a.a.x)*tangent.x+(v.y-a.a.y)*tangent.y+(v.z-a.a.z)*tangent.z
  for(const b of masonry){
   if(b.side!==a.side||b.faceNormal.dot(n)<.999||a.wall===b.wall)continue
   const gap=a.a.clone().sub(b.a).dot(n)
   if(gap<.012||gap>.32)continue
   const c=proj(b.a),d=proj(b.b),lo=max(0,min(c,d)),hi=min(length,max(c,d))
   if(hi-lo<.001||abs(c-d)<1e-5)continue
   const count=Math.ceil((hi-lo)/.087)
   let prev
   for(let j=0;j<=count;j++){
    const pos=lo+(hi-lo)*j/count,v=a.a.clone().lerp(a.b,pos/length),w=b.a.clone().lerp(b.b,(pos-c)/(d-c))
    const row=[v,v.clone().lerp(w,.35+.29*rand()).addScaledVector(a.side,-.007-.024*rand()),w]
    if(prev)for(let i=0;i<2;i++){
     base.setHex(rand()<.24?0xab9277:0xc4b6a0)
     face(prev[i],row[i],row[i+1],.7)
     face(prev[i],row[i+1],prev[i+1],.62)
    }
    prev=row
   }
  }
 }
 // Re-clip closed profiles if a later impact takes out a shared edge.
 for(const {poly,pigment,coarse,normal}of cut.profiles||[]){
  let pieces=[poly]
  const box=other.length?new T.Box3().setFromPoints(poly):null
  for(const h of other){
   if(!h.bounds.intersectsBox(box))continue
   pieces=pieces.flatMap(p=>remove(p,h))
   if(!pieces.length)break
  }
  base.copy(pigment)
  for(const ring of pieces)for(let i=2;i<ring.length;i++){
   const a=ring[0],b=ring[i],c=ring[i-1]
   if(area(a,b,c)<=1e-16)continue
   if(!coarse){face(a,b,c,.95);continue}
   // Preserve each edge, including shared diagonals. Recess the grain
   // between them into the masonry, never into the walkable opening.
   const count=min(16,Math.ceil(max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/.067))
   let prev
   for(let j=0;j<=count;j++){
    const row=[]
    for(let k=0;k<=count-j;k++){
     const d=a.clone().multiplyScalar((count-j-k)/count).addScaledVector(b,j/count).addScaledVector(c,k/count)
     if(k&&j&&k+j<count)d.addScaledVector(normal,.003+.017*rand())
     row.push(d)
     if(prev){
      face(prev[k],d,prev[k+1],.79+.17*rand())
      if(k)face(prev[k],row[k-1],d,.79+.17*rand())
     }
    }
    prev=row
   }
  }
 }
 if(cut.backed){
  base.setHex(glass?0x626566:0x766a5c)
  const inset=rim.map(q=>q.clone().addScaledVector(n,-cut.depth))
  for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length
   const a=rim[i].clone().addScaledVector(n,-.23),b=rim[j].clone().addScaledVector(n,-.23)
   face(a,b,inset[j],.58);face(a,inset[j],inset[i],.61)
   const middle=p.clone().addScaledVector(n,-cut.depth-.06)
   const back=q=>q.clone().lerp(middle,.385).addScaledVector(n,.064*sin(q.x*1.57+q.z*.79+q.y*.3))
   const inner=back(inset[i]),next=back(inset[j])
   face(inset[i],inset[j],inner,.54)
   face(inset[j],next,inner,.42)
   face(inner,next,middle,.51)
  }
 }
 if(!positions.length){cut.reveal=null;return}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 sectionUV(g);g.computeBoundingBox()
 const m=new T.Mesh(g,mat);m.name='断面 · '+cut.owner.id;m.receiveShadow=true;m.castShadow=true
 group?.add(m);cut.reveal=m
}
// The renderer may drop a room to keep GPU memory bounded. Cut meshes and
// group identifiers are independent of that cache. Recreating a room thus
// never creates a pristine chair over a broken one.
// Interior fittings are ordinary detachable objects. A direct hit still
// removes just its own group. When a supporting face is cut, release the
// group only if every mount is in a real opening. Never infer support from
// proximity alone. In particular, a desk against a wall rests on its legs.
function unseated(inside,visit,cut,pieces,removed,groups,changed){
 const struck=new Set(pieces.map(e=>e.key))
 const anchors=visit.filter(p=>!p.room&&!p.group&&(cut.roof?
  p.role==='floor'||p.role==='landing'||p.role==='ceiling':p.role==='wall'))
 if(!anchors.some(p=>struck.has(p.key)||removed.has(p.key)))return
 const rooms=new Set()
 for(const p of visit)if(p.room&&p.group)rooms.add(p.sector)
 if(!rooms.size)return
 const lost=(p,x,y,z)=>{
  if(p.cuts?.some(q=>q.inside(x,y,z,.006)))return 1
  if(removed.has(p.key)||struck.has(p.key)&&cut.inside(x,y,z,.006))return 2
  return 0
 }
 const tags=[]
 function mount(plate,floor,ceil){
  const vertical=!!(floor||ceil)
  if(vertical!==cut.roof)return false
  let removedHere=false,points=0
  for(const o of plate){
   const wall=!vertical
   const along=o.w>.12?[-.36,.36]:[0],across=vertical&&o.d>.12?[-.36,.36]:[0]
   for(const a of along)for(const b of across){
    const x=o.x+a*o.w*o.ux-b*o.d*o.uz,z=o.z+a*o.w*o.uz+b*o.d*o.ux
    let fixed=false
    for(const p of anchors){
     if(x<p.x0-.29||x>p.x1+.29||z<p.z0-.29||z>p.z1+.29)continue
     const X=x-p.x,Z=z-p.z,U=X*p.ux+Z*p.uz,V=Z*p.ux-X*p.uz
     let gone
     if(wall){
      if(o.y<p.y0||o.y>p.y1||abs(U)>p.w*.5+.001||abs(V)>(o.d+p.d)*.5+.138||
       abs(p.ux*o.ux+p.uz*o.uz)<.96)continue
      gone=lost(p,x+p.uz*V,o.y,z-p.ux*V)
     }else{
      if(floor?p.role==='ceiling'||abs(p.y1-o.y0)>.091:
               p.role!=='ceiling'||abs(p.y0-o.y1)>.22)continue
      if(p.shape==='slab'?!inSlab(p,x,z):abs(U)>p.w*.5||abs(V)>p.d*.5)continue
      gone=lost(p,x,p.y,z)
     }
     if(!gone)return false
     fixed=true
     removedHere||=gone===2
    }
    if(!fixed)return false
    points++
   }
  }
  return removedHere?points:0
 }
 for(const id of rooms){
  const sector=inside.byId.get(id),base=sector.room.y??sector.l.y,top=sector.room.top??sector.l.top
  const local=new Map()
  for(const p of inside.touch(sector).parts){
   if(!p.group||p.removed)continue
   // Child tags, books, handles and labels follow the root as usual.
   if(p.group.indexOf('/')!==p.group.lastIndexOf('/'))continue
   if(!local.has(p.group))local.set(p.group,[])
   local.get(p.group).push(p)
  }
  for(const [group,items]of local){
   let low=Infinity,high=-Infinity,area=0,main=null
   for(const p of items){
    low=min(low,p.y0);high=max(high,p.y1)
    if(p.w*p.h>area){area=p.w*p.h;main=p}
   }
   const floor=low<=base+.108,ceil=!floor&&high>top-.265&&(main.role==='lamp'||high-low>1.6)
   if((floor||ceil)!==cut.roof)continue
   if(!cut.roof&&(main.shape!=='box'||main.d>.385||!['equipment','cabinet','sign','shelf','lamp'].includes(main.role)))continue
   const plate=floor?items.filter(p=>p.y0<low+.038):ceil?items.filter(p=>p.y1>high-.04):[main]
   const points=mount(plate,floor,ceil)
   if(!points)continue
   groups.add(group);changed.add(id)
   tags.push({group,points,seat:floor?'floor':ceil?'ceiling':'wall',material:main.mat,x:main.x,y:main.y,z:main.z})
  }
 }
 if(tags.length)(cut.detached??=[]).push(...tags)
}
function insideChanges(world,group,display){
 const records=new Map()
 function prepare(hit,cut){
  const inside=world.inside
  if(!inside||hit.door||cut.hallPart)return null
  const {part}=hit,groups=new Set(),pieces=[],removed=new Set(),changed=new Set()
  const visit=cut.small?[part]:inside.nearby(cut.center,3.12)
  try{
  for(const p of visit){
   if(p.removed||p.role==='water')continue
   if(cut.small&&!cut.pane){
    if(p.group)groups.add(p.group)
    else removed.add(p.key)
    changed.add(p.sector);continue
   }
   if(p.group){
    if(!p.room&&cut.inside(p.x,p.y,p.z)&&p.door!=null){groups.add(p.group);changed.add(p.sector)}
    continue
   }
   // Leave a floor intact under a hole in a wall, and leave unrelated
   // partition walls intact when a ceiling panel breaks.
   const horizontal=p.role==='floor'||p.role==='ceiling'
   if(horizontal&&!cut.roof)continue
   if(cut.roof&&!horizontal&&p.role==='wall'&&part?.role!=='wall')continue
   if(p.role==='step'&&cut.inside(p.x,p.y,p.z))cut.steps=true
   const tiny=max(p.w,p.h,p.d)<.74
   if(tiny&&cut.inside(p.x,p.y,p.z)){removed.add(p.key);changed.add(p.sector);continue}
   const first=records.get(p.key)
   const g=first?.source.geo||inside.visual.geometry(p)
   const m={material:inside.visual.material(p),renderOrder:0,
    instanceColor:p.shape!=='slab',getColorAt:(i,c)=>c.setHex(p.color)}
   const meta={id:p.key,m,geo:g,kind:p.mat,inst:true,section:p.shape==='box'||p.shape==='slab'?p:null}
   const edit=replacement({key:p.key,n:0,meta,matrix:matrixOf(p,new T.Matrix4()),old:first,indices:new Set()},cut)
   if(!edit){
    if(!first&&p.shape==='slab')g.dispose()
    continue
   }
   if(p.role==='step')cut.steps=true
   edit.slab=p.shape==='slab';edit.sector=p.sector
   pieces.push(edit);changed.add(p.sector)
  }
  if(!changed.size)return null
  if(cut.small&&groups.size)furniturePieces(inside,part,cut)
  if(!cut.small)unseated(inside,visit,cut,pieces,removed,groups,changed)
  }catch(e){discard();throw e}
  function discard(){
   for(const edit of pieces){
    if(edit.slab&&!records.has(edit.key))edit.source.geo.dispose()
    release(edit)
   }
  }
  const parts=[...groups,...removed,...pieces.map(e=>e.key)]
  function apply(){
   for(const id of groups)inside.gone.add(id)
   for(const key of removed)inside.removed.add(key)
   for(const e of pieces){
    const prev=records.get(e.key)
    if(prev)release(prev)
    records.set(e.key,e)
    inside.holes.set(e.key,e.holes)
    if(!e.faces)inside.removed.add(e.key)
   }
   inside.invalidate(changed)
  }
  function stage(){for(const e of pieces)display(e,group)}
  return {parts,stage,apply,discard}
 }
 function restore(){
  for(const e of records.values()){
   release(e)
   if(e.slab)e.source.geo.dispose()
  }
  records.clear();world.inside?.restore()
 }
 return {prepare,restore}
}
// Unlike the pooled traffic meshes, a parked plane is the single real
// model. Keep its node transforms, material and animation channels intact.
// An outcode skips triangles entirely outside one of the cutting planes;
// only crossed faces need interpolated texture coordinates and normals.
function trimPanel(m,hole){
 const g=m.geometry,attr=g.attributes,coords=attr.position,ix=g.index
 const count=(ix||coords).count
 if(!count)return null
 const codes=new Uint32Array(coords.count),point=new V()
 for(let i=0;i<coords.count;i++){
  point.fromBufferAttribute(coords,i)
  let code=0
  for(let j=0;j<hole.planes.length;j++)if(hole.planes[j].distanceToPoint(point)>-.000001)code|=1<<j
  codes[i]=code
 }
 const tris=[],keep=[],weights=new V()
 let touched=false
 for(let k=0;k<count;k+=3){
  const a=ix?ix.getX(k):k,b=ix?ix.getX(k+1):k+1,c=ix?ix.getX(k+2):k+2
  if(codes[a]&codes[b]&codes[c]){keep.push(a,b,c);continue}
  if(!(codes[a]|codes[b]|codes[c])){touched=true;continue}
  const ids=[a,b,c],poly=ids.map(i=>new V().fromBufferAttribute(coords,i))
  let contact=poly
  for(const plane of hole.planes){
   contact=slice(contact,plane,-1)
   if(contact.length<3)break
  }
  if(contact.length<3||!contact.slice(2).some((p,j)=>area(contact[0],contact[j+1],p)>1e-15)){
   keep.push(a,b,c);continue
  }
  touched=true
  for(const part of remove(poly,hole))for(let i=2;i<part.length;i++){
   if(area(part[0],part[i-1],part[i])<1e-14)continue
   for(const q of [part[0],part[i-1],part[i]]){
    T.Triangle.getBarycoord(q,...poly,weights)
    tris.push({q,ids,w:weights.clone()})
   }
  }
 }
 if(!touched)return null
 // Compact on every hit. No old edge vertices, shader buffers or hole
 // histories accumulate on already chipped panels.
 const remap=new Int32Array(coords.count).fill(-1),old=[]
 for(let i=0;i<keep.length;i++){
  const id=keep[i]
  if(remap[id]===-1){remap[id]=old.length;old.push(id)}
  keep[i]=remap[id]
 }
 const patch=new T.BufferGeometry()
 for(const [key,channel] of Object.entries(attr)){
  const width=channel.itemSize,data=new Float32Array((old.length+tris.length)*width)
  let k=0
  for(const i of old)for(let j=0;j<width;j++)data[k++]=channel.getComponent(i,j)
  for(const {q,ids,w} of tris){
   if(key==='position'){q.toArray(data,k);k+=3;continue}
   for(let j=0;j<width;j++)data[k++]=channel.getComponent(ids[0],j)*w.x+channel.getComponent(ids[1],j)*w.y+channel.getComponent(ids[2],j)*w.z
  }
  patch.setAttribute(key,new T.BufferAttribute(data,width))
 }
 for(let i=0;i<tris.length;i++)keep.push(old.length+i)
 patch.setIndex(keep)
 if(keep.length){patch.computeBoundingBox();patch.computeBoundingSphere()}
 return patch
}
// A cross-section of the outer spar can disappear completely. Only
// release the end if there is a real gap across *all* the painted
// triangles, not just a chip on the leading edge. Work in span coordinates.
function detachedEnd(craft,changes,point){
 const root=craft.frame.matrixWorld,inv=root.clone().invert()
 const hit=point.clone().applyMatrix4(inv),side=Math.sign(hit.x)
 if(abs(hit.x)<3.43||abs(hit.z)>1.4)return
 const body=changes.find(q=>q.m.name==='Frame_Paint')
 if(!body)return
 const base=3.04,bins=208,density=100,used=new Uint8Array(bins)
 const g=body.patch,matrix=inv.clone().multiply(body.m.matrixWorld)
 const pos=g.attributes.position,ix=g.index,x=new Float32Array(pos.count)
 for(let i=0;i<x.length;i++)x[i]=side*tmp.fromBufferAttribute(pos,i).applyMatrix4(matrix).x
 for(let i=0;i<ix.count;i+=3){
  const a=x[ix.getX(i)],b=x[ix.getX(i+1)],c=x[ix.getX(i+2)]
  if(max(a,b,c)<base)continue
  const from=max(0,Math.floor((min(a,b,c)-base)*density))
  used.fill(1,from,Math.ceil((max(a,b,c)-base)*density)+1)
 }
 let first=-1
 for(let i=0;i<bins-3;i++)if(!used[i]&&!used[i+1]&&!used[i+2]){first=i;break}
 if(first<0||first>184)return
 const station=base+(first+1)/density
 const plane=new T.Plane(new V(-side,0,0),station).applyMatrix4(root)
 for(const [i,m] of craft.nodes.entries()){
  const prev=changes.find(q=>q.i===i),geometry=prev?.patch||m.geometry
  if(!m.visible||!geometry.attributes.position.count)continue
  const p=plane.clone().applyMatrix4(m.matrixWorld.clone().invert())
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const box=geometry.boundingBox
  if(!box.intersectsPlane(p)&&p.distanceToPoint(box.min)>0)continue
  const patch=trimPanel({geometry},{planes:[p]})
  if(!patch)continue
  if(prev){prev.patch.dispose();prev.patch=patch}
  else changes.push({m,i,patch})
 }
 return station
}
// The fleet is drawn in changing instance slots, so a slot is never a
// vehicle identity. Keep cut planes in each affected moving part's own
// space and insert the remaining triangles at its current live pose.
function mobileChanges(world,group){
 const cars=new Set()
 let shots=0,parts=0
 function strikeModel(hit,cut,serial){
  const craft=hit.meta.vehicle
  if(!craft.active())return null
  const changes=[]
  for(const [i,m] of craft.nodes.entries()){
   if(!m.visible||!m.geometry.attributes.position.count)continue
   const inv=m.matrixWorld.clone().invert(),g=m.geometry
   if(!g.boundingBox)g.computeBoundingBox()
   const center=cut.center.clone().applyMatrix4(inv)
   if(g.boundingBox.distanceToPoint(center)>2.23*inv.getMaxScaleOnAxis())continue
   const patch=trimPanel(m,{planes:cut.planes.map(p=>p.clone().applyMatrix4(inv))})
   if(patch)changes.push({m,i,patch})
  }
  if(!changes.length)return null
  if(craft.cycle)craft.dismount(world)
  const station=!craft.cycle&&!craft.skiff&&detachedEnd(craft,changes,cut.center)
  if(station){cut.tip=station;cut.scale=.78}
  cars.add(craft);craft.panels??=new Map()
  for(const {m,i,patch} of changes){
   const old=craft.panels.get(i)
   if(old)m.geometry.dispose()
   else{
    parts++
    craft.panels.set(i,{m,geo:m.geometry,visible:m.visible})
   }
   m.geometry=patch;m.visible=!!patch.index.count
  }
  shots++;craft.shots=(craft.shots||0)+1
  craft.edits=(craft.edits||0)+changes.length
  if(craft.skiff)craft.assess(cut,changes)
  cut.id=hit.meta.id+'/'+serial
  cut.parts=changes.map(q=>hit.meta.id+'/'+q.i+'/'+q.m.name)
  cut.module={buildingId:hit.meta.id,moduleId:cut.parts[0],type:hit.meta.name,material:hit.material,state:'open'}
  return cut
 }
 function repairModel(c){
  if(!c?.panels)return 0
  for(const {m,geo,visible} of c.panels.values()){
   m.geometry.dispose();m.geometry=geo;m.visible=visible
  }
  c.resume?.()
  const edited=c.edits
  shots-=c.shots;parts-=c.panels.size
  cars.delete(c);delete c.panels;delete c.shots;delete c.edits
  return edited
 }
 function repairPlane(){return repairModel(world.hangar)}
 function strike(hit,cut,serial){
  if(hit.meta.vehicle===world.hangar||hit.meta.vehicle?.cycle||hit.meta.vehicle?.skiff)return strikeModel(hit,cut,serial)
  const c=hit.meta.vehicle,changes=[]
  if(!world.fleet?.pieces)return null
  world.fleet.pieces(c,(m,frame,i)=>{
   const key='car/'+c.id+'/'+i,geo=m.geometry
   if(!geo.boundingBox)geo.computeBoundingBox()
   const matrix=frame.clone(),inv=frame.clone().invert(),center=cut.center.clone().applyMatrix4(inv)
   if(geo.boundingBox.distanceToPoint(center)>2.22)return
   const local={...cut,center,planes:cut.planes.map(p=>p.clone().applyMatrix4(inv)),
    n:cut.n.clone().transformDirection(inv),boundary:[]}
   const meta={id:key,m,geo,kind:m.material.name==='车窗玻璃'?'glass':'metal',inst:true}
   const old=c.panels?.get(i)
   const edit=replacement({key,n:0,meta,matrix:new T.Matrix4(),old,indices:new Set()},local)
   if(edit)changes.push({i,edit,matrix})
  })
  if(!changes.length)return null
  cars.add(c);c.panels??=new Map()
  c.cutContact??=(...a)=>world.vehicleContact(c,...a)
  for(const {i,edit,matrix} of changes){
   const old=c.panels.get(i)
   if(old)release(old)
   else parts++
   c.panels.set(i,edit)
   if(edit.mesh){
    edit.mesh.setMatrixAt(0,matrix)
    edit.mesh.frustumCulled=false
    group.add(edit.mesh)
   }
  }
  shots++
  cut.id=hit.meta.id+'/'+serial
  cut.parts=changes.map(a=>a.edit.key)
  cut.module={buildingId:hit.meta.id,moduleId:cut.parts[0],type:hit.meta.name,material:hit.material,state:'open'}
  return cut
 }
 function restore(){
  repairPlane()
  for(const c of cars){
   if(c.cycle||c.skiff){repairModel(c);continue}
   for(const e of c.panels.values())release(e)
   delete c.panels;delete c.cutContact
  }
  cars.clear();shots=parts=0
 }
 return {strike,restore,repairPlane,get count(){return shots},get parts(){return parts},get cars(){return cars.size}}
}
export function createDamage({scene,world,kit,renderer,controls,unlocked,notify,onChange}){
 const group=new T.Group();group.name='此局 · 临时断面';scene.add(group)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide})
 const {display,prime}=patchDisplay(renderer,group,kit,world.inside)
 const {cuts,edits}=world,indoors=insideChanges(world,group,display),mobile=mobileChanges(world,group)
 const fixtures=fixtureChanges(world,scene,kit.parts)
 let enabled=true,version=0,components=0
 function breakAt(hit){
  if(!unlocked()||!enabled||!hit?.meta||hit.meta.natural||hit.part?.removed||
    ['tree','rock','ground','water','person','animal','swan','lining'].includes(hit.type))return null
  if(hit.meta.pillars&&hit.meta.pillars[hit.n].natural)return null
  const cut=aperture(hit,version+1,world,kit.campusBenches)
  const ref=hit.part?.group||hit.part?.key||(hit.meta.id+':'+hit.n)
  if(!hit.door&&cuts.some(c=>!c.door&&c.ref===ref&&c.center.distanceToSquared(cut.center)<(cut.small?.0001:.052)))return null
  cut.ref=ref
  if(cuts.length+mobile.count>=144||edits.size>=9600){notify('本次互动已达上限，可在设置中恢复校园');return null}
  if(hit.meta.vehicle){
   const result=mobile.strike(hit,cut,version)
   if(result){
    version++;components+=cut.parts.length
    world.refresh();onChange?.(cut)
   }
   return result
  }
  const door=hit.door
  if(door){
   const {q,s}=door
   if(q.broken.has(s.d))return null
   cut.door=door;cut.passable=false
  }
  // Registered vehicles own their cargo and proxy edits. Reach for the
  // older rack anchors only on unregistered source meshes.
  const direct=!hit.member&&hit.meta.helmet?.get(hit.n),dropped=new Set(direct?[direct]:[])
  const isolated=hit.member||direct||door||cut.small&&!cut.vessel&&!cut.parked
  const nearby=isolated?new Map():world.nearby(cut.center,cut.vessel?.81:3.15)
  const prepared=[],trims=[],returns=[]
  let inside=null,hydro=null,hall=null,target=null
  function discard(){
   cut.reveal?.geometry.dispose()
   for(const row of returns)row.next?.geometry.dispose()
   inside?.discard();hydro?.discard?.()
   for(const row of prepared){
    release(row)
    if(row.indexed&&!edits.has(row.key)){
     for(const k of Object.keys(row.indexed.attributes))row.indexed.deleteAttribute(k)
     row.indexed.dispose()
    }
   }
  }
  try{
   if(cut.hallPart){
    const item=world.feature(hit.meta,hit.n)
    item.indices=new Set()
    nearby.set(item.key,item)
    cut.fixture='hall/'+item.key
    cut.fixtureType=cut.hallPart==='seat'?'讲堂曲排座':'讲堂出口灯箱'
   }
   if(hit.member)fixtures.prepare(hit,cut,prepared,replacement)
   for(const item of nearby.values()){
    if(cut.parked&&(item.meta!==hit.meta||item.n!==hit.n))continue
    if(kit.parts?.at(item.meta,item.n))continue
    if(cut.vessel&&item.meta.tag!==hit.meta.tag)continue
    const gear=item.meta.helmet?.get(item.n)
    if(gear){
     if(!item.old&&cut.inside(gear.x,gear.y+.096,gear.z,-.102))dropped.add(gear)
     continue
    }
    if(item.meta.natural||item.meta.ground&&!cut.roof&&item.meta!==hit.meta&&item.meta.name!=='granite')continue
    const first=cut.boundary.length
    const e=replacement(item,cut)
    if(e){
     prepared.push(e)
     if(!e.stock&&!e.caps)profileOf(e,cut,first)
     const cargo=item.meta.carried?.get(item.n)
     if(cargo&&!rackSupported(e,cargo))dropped.add(cargo)
    }
   }
   for(const gear of dropped){
    let touched=false
    for(const {meta,n} of gear.links){
     const item=world.feature(meta,n)
     if(item.old||kit.parts?.at(meta,n))continue
     prepared.push(replacement({...item,indices:new Set()},cut,true))
     touched=true
    }
    if(touched)(cut.detached??=[]).push({x:gear.x,y:gear.y+.12,z:gear.z,material:'metal'})
   }
   // Enforce the total even when the last hit would cross the cap in
   // the middle of a multi-part edit.
   if(edits.size+prepared.reduce((n,e)=>n+Number(!edits.has(e.key)),0)>9600){
    discard();notify('本次互动已达上限，可在设置中恢复校园');return null
   }
   if(cut.parked){
    cut.material='metal'
    if(direct||hit.member?.carried)cut.scale=.214
    else if(!hit.member)cut.scale=.44
   }
   if(!door&&!hit.member&&!cut.hallPart&&!cut.parked)hydro=kit.waterWorks?.prepare(hit,cut)
   if(!cut.vessel&&!hit.member&&!cut.parked)inside=indoors.prepare(hit,cut)
   if(!prepared.length&&!door&&!inside&&!hydro)return null
   if(cut.roof&&!cut.small&&!door&&!hit.member){
    const {x,y,z}=cut.center
    const level=kit.ground?.(x,z,y)
    cut.level=level
    cut.support=Number.isFinite(level)&&cut.inside(x,level,z,.01)&&prepared.length>0
    cut.bridge=cut.support&&!!world.base.onBridge?.(x,z,.01)
   }
   // Avoid bridging air between separate posts with a freestanding disk.
   const directions=new Set(cut.boundary.map(o=>o.side))
   // Under a roof, a player can see and reach the actual ceiling,
   // gallery or occupied level underneath. Only off-campus massing
   // without an interior needs the old protective backstop.
   const campus=world.inside?.buildings?.some(b=>b.id===cut.owner.id)
   cut.backed=!campus&&!door&&!cut.roof&&!cut.mapped&&!cut.localItem&&!cut.passable&&directions.size>=Math.min(5,Math.ceil(cut.rim.length*.4))
   // Allocation and clipping can fail here. Keep the prior geometry,
   // occupied furniture and support data live until all panels are ready.
   if(!door){
    if(cut.boundary.length||cut.profiles?.length)reveal(cut,cuts,null,mat)
    for(const h of cuts){
     if(!sharesSurface(h,cut)||!h.reveal?.visible||!cut.bounds.intersectsBox(h.reveal.geometry.boundingBox))continue
     if(h.profiles?.length){
      // A second strike may cross a narrow rail cap. Re-clip its exact
      // polygons; a centre-only test could leave a floating strip.
      const draft={...h,reveal:null}
      reveal(draft,cuts.filter(o=>o!==h).concat(cut),null,mat)
      returns.push({h,next:draft.reveal})
     }else{
      const trim=hideCoveredFaces(h.reveal,cut,true)
      if(trim)trims.push(trim)
     }
    }
    // Reserve display buffers while all previous matrices, surfaces and
    // reservations are still live. discard() releases these on failure.
    hall=cut.hallPart&&kit.hallDisplay
    target=hall?hall.parent(cut.hallPart,group):null
    for(const e of prepared)display(e,target||scene)
    inside?.stage()
   }
  }catch(e){discard();throw e}
  if(door){
   const {q,s}=door,pose=door.pose||kit.doorSystem.pose
   q.broken.add(s.d)
   try{pose(q)}catch(e){q.broken.delete(s.d);pose(q);throw e}
  }
  inside?.apply();hydro?.apply();cut.commitFixture?.();delete cut.commitFixture
  for(const edit of prepared){
   // Hand the detached islands to the existing bounded debris pool.
   for(const p of edit.support?.points||[])
    (cut.detached??=[]).push({x:p.x,y:p.y,z:p.z,material:'metal'})
   const prev=edits.get(edit.key)
   if(prev)release(prev)
   apply(edit);edits.set(edit.key,edit)
   if(hall)hall.commit(edit)
  }
  cut.parts=door?['door:'+hit.n]:[...(inside?.parts||[]),...(hydro?.parts||[]),...prepared.map(r=>r.key)]
  cut.indoor=inside?.parts||[]
  cut.module={buildingId:cut.owner.id,moduleId:cut.parts[0],
   type:cut.fixtureType||hit.part?.role||(cut.vessel?'花盆':door?'自动门':direct?'头盔':cut.parked?'停放两轮车':cut.localItem?'室外设施':cut.roof?'屋面':cut.glass?'窗玻璃':hit.material==='metal'?'栏杆与装饰':'墙柱'),
   material:cut.material,name:hit.meta.name,depth:cut.depth,state:'open'}
  cut.id=cut.owner.id+'/'+version;cuts.push(cut);components+=cut.parts.length
  for(const trim of trims)trim()
  for(const {h,next} of returns){
   const previous=h.reveal
   if(next)(previous.parent||group).add(next)
   previous.removeFromParent();previous.geometry.dispose()
   h.reveal=next
  }
  if(cut.reveal)(target||group).add(cut.reveal)
  version++;world.refresh();onChange?.(cut)
  return cut
 }
 function restore(){
  mobile.restore();indoors.restore();fixtures.reset();kit.waterWorks?.restore()
  for(const e of edits.values())revert(e)
  for(const c of cuts){
   c.reveal?.geometry.dispose();c.reveal?.removeFromParent()
   if(c.door){const {q,s}=c.door;q.broken.delete(s.d);(c.door.pose||kit.doorSystem.pose)(q)}
  }
  kit.hallDisplay?.reset()
  edits.clear();cuts.length=0;components=0;world.refresh();onChange?.(null)
 }
 function repairPlane(){
  const count=mobile.repairPlane()
  if(!count)return false
  components-=count;version++
  world.refresh();onChange?.(null)
  return true
 }
 return {breakAt,restore,repairPlane,group,prime,get version(){return version},get enabled(){return enabled},set enabled(b){enabled=!!b},
  get stats(){return {openings:cuts.length+mobile.count,fixtures:fixtures.count,vehicles:mobile.cars,parts:mobile.parts+edits.size+cuts.filter(c=>c.door).length+new Set(cuts.flatMap(c=>c.indoor||[])).size+new Set(cuts.flatMap(c=>c.waterworks||[])).size,buildings:new Set(cuts.filter(c=>c.owner.type!=='site').map(c=>c.owner.id)).size,components,version}}}
}

