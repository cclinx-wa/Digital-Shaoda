// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 21db20db7e378f77
// Open only the lower service bays of the existing Fengze model. The GLB
// itself, its baked textures, upper lecture hall and projection stay intact.
const rad=Math.PI/180
const lower=kit=>kit.floorPlans?.buildings.find(b=>b.id==='HX-HALL')?.levels[0]
const doors=kit=>lower(kit)?.links?.filter(e=>e.sector!=null)

// tools/fengze.py:workspaces registered full-depth occupancy proxies even
// for rooms with a complete interior. Keep every actual riser and balustrade,
// and the closed-off underside of the upper entrance. On the released side
// wings campusPhysics registers the cut model itself triangle by triangle.
export function hallWalls(kit,plan){
 if(doors(kit)?.length!==11)return plan.walls
 return plan.walls.filter(([y,h,...pairs])=>{
  if(y===-1&&h===5.179)return false
  if(y!==-6||h!==5.19)return true
  const radii=[]
  for(let j=0;j<pairs.length;j+=2)radii.push(Math.hypot(pairs[j],pairs[j+1]))
  return Math.min(...radii)<22.3||Math.abs(Math.max(...radii)-28)>.001
 })
}
const yaw=(attr,i,rot)=>{
 const x=attr.getX(i),z=attr.getZ(i),a=Math.cos(rot),b=Math.sin(rot)
 attr.setX(i,a*x-b*z)
 attr.setZ(i,b*x+a*z)
}

// Reserve a middle aisle between the existing chairs. Each item moves
// rigidly on its original row, retaining its back, legs, desk and material.
// There are 56 seats, twenty desks, eight round tables and sixteen side
// chairs in this mesh. The separate auditorium seats are never traversed.
const groups=[
 [142,[138.2,143.8]],
 [154,[149.87,151.66,157.34]],
 [180,[170.17,171.94,173.71,175.48,177.25,182.75,184.52,186.29,188.06]]
]
const tea=[[248,249.44],[256,257.1],[262,264.3],[268,269.77],[274,275.24],[281,280.71]]
function furnish(g){
 const {position:p,normal:n}=g.attributes
 let total=0
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i),r=Math.hypot(x,z)
  if(y<.28||y>1.37||r<22.58||r>26.61)continue
  const t=(Math.atan2(x,-z)/rad+360)%360
  let delta=0
  if(t>245&&t<284&&r>=25.09&&r<=26.46){
   for(const [a,b] of tea)if(Math.abs(t-a)<2.75){delta=b-a;break}
  }else for(const [a,cols] of groups){
   const span=(cols.length-1)*.787
   if(Math.abs(t-a)>span+.85)continue
   const first=a-span
   let j=Math.min(cols.length-1,Math.max(0,Math.round((t-first)/1.574)))
   if(a!==180&&Math.abs(Math.abs(y-1.047)-.027)<.001){
    // The two innermost desk corners touch in projection. Use the source
    // desk width in its own basis to avoid assigning a corner to its neighbour.
    let best=Infinity
    for(let k=0;k<cols.length;k++){
     const u=Math.abs(r*Math.sin((t-first-k*1.574)*rad))
     if(Math.abs(u-.316)<best){best=Math.abs(u-.316);j=k}
    }
   }
   delta=cols[j]-(first+j*1.574)
   break
  }
  if(delta){yaw(p,i,delta*rad);yaw(n,i,delta*rad);total++}
 }
 p.needsUpdate=n.needsUpdate=true
 g.computeBoundingBox();g.computeBoundingSphere()
 return total
}

function apertures(g,kind,series){
 const attrs=Object.entries(g.attributes),src=g.index.array,idx=[]
 const added=attrs.map(()=>[]),p=g.attributes.position,n=g.attributes.normal
 const P=attrs.findIndex(([name])=>name==='position')
 const coord=(i,k)=>i<p.count?p.array[i*3+k]:added[P][(i-p.count)*3+k]
 // Keep the original indexed triangles outside the doorway. For triangles
 // crossing a jamb or lintel interpolate all UVs, normals and vertex paints.
 const split=(i,j,t)=>{
  const id=p.count+added[P].length/3
  for(let q=0;q<attrs.length;q++){
   const {array:a,itemSize:s}=attrs[q][1],out=added[q]
   for(let k=0;k<s;k++){
    const v=i<p.count?a[i*s+k]:out[(i-p.count)*s+k]
    const w=j<p.count?a[j*s+k]:out[(j-p.count)*s+k]
    out.push(v+(w-v)*t)
   }
  }
  return id
 }
 function trim(poly,f){
  if(!poly.length)return poly
  const outside=[],inside=[]
  let j=poly[poly.length-1],v=f(j)
  for(const i of poly){
   const w=f(i)
   if((w>=0)!==(v>=0)){
    const o=split(j,i,v/(v-w))
    outside.push(o);inside.push(o)
   }
   ;(w>=0?inside:outside).push(i)
   j=i;v=w
  }
  for(let j=2;j<outside.length;j++)idx.push(outside[0],outside[j-1],outside[j])
  return inside
 }
 let changes=0
 for(const {a,b,r,turn} of series){
  if(kind!=='fzFrame'&&kind!=='fzGuide')break
  // Place the old brass signs against the actual wall. The end two doors
  // move to adjacent bays outside the lower staircase retaining walls.
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)
   if(y<1.867||y>2.144)continue
   const x=p.getX(i),z=p.getZ(i)
   if(Math.abs(x*a+z*b-1.146)>.184||Math.abs(x*b-z*a-r+.355)>.037)continue
   p.setX(i,x+b*.313);p.setZ(i,z-a*.313)
   if(turn){yaw(p,i,turn);yaw(n,i,turn)}
   changes++
  }
 }
 if(kind!=='fzGuide')for(let j=0;j<src.length;j+=3){
  const i=src[j],k=src[j+1],m=src[j+2]
  const low=Math.min(p.getY(i),p.getY(k),p.getY(m))
  const high=Math.max(p.getY(i),p.getY(k),p.getY(m))
  if(low>3.13||high<.24){idx.push(i,k,m);continue}
  const x=p.getX(i),z=p.getZ(i),rr=Math.hypot(x,z)
  if(rr<22||rr>24.83){idx.push(i,k,m);continue}
  let touched=false
  for(const {a,b,r,turn,u,v,half,top} of series){
   if(Math.abs(rr-r)>.39)continue
   // The original handle, leaf and wood surround at the two old locations
   // are independent boxes. Remove just these boxes, not the wall behind.
   if(turn&&high<3.13&&Math.abs(x*a+z*b)<.82&&x*b-z*a-r<-.036&&
      [i,k,m].every(o=>{
       const h=p.getX(o)*b-p.getZ(o)*a-r
       return h<-.036&&h>-.286&&Math.abs(p.getX(o)*a+p.getZ(o)*b)<.82
      })){touched=true;break}
   if(x*v[0]+z*v[1]<r-.38||Math.abs(x*u[0]+z*u[1])>2.4)continue
   const axes=o=>coord(o,0)*u[0]+coord(o,2)*u[1]
   const l=axes(i),d=axes(k),h=axes(m)
   if(Math.max(l,d,h)<=-half||Math.min(l,d,h)>=half||low>=top)continue
   let poly=trim([i,k,m],o=>half-axes(o))
   poly=trim(poly,o=>axes(o)+half)
   trim(poly,o=>top-coord(o,1))
   touched=true
   break
  }
  if(touched)changes++
  else idx.push(i,k,m)
 }
 if(!changes)return 0
 for(let q=0;q<attrs.length;q++){
  const [name,old]=attrs[q],extension=added[q]
  if(!extension.length){old.needsUpdate=true;continue}
  const a=new old.array.constructor(old.array.length+extension.length)
  a.set(old.array);a.set(extension,old.array.length)
  g.setAttribute(name,new old.constructor(a,old.itemSize,old.normalized))
 }
 if(idx.length)g.setIndex(idx)
 g.computeBoundingBox();g.computeBoundingSphere()
 return changes
}
export function openHallRooms(model,kit){
 const gates=doors(kit)
 if(gates?.length!==11||model.userData.fengze)return
 const rooms=lower(kit).rooms
 const series=gates.map(e=>{
  const room=rooms.find(r=>r.fengze===e.sector)
  const t=(room.arc[0]+room.arc[1])*.5*rad
  const r=Math.hypot(e.c[0]-108,e.c[1]+110)
  const turn=e.sector===0||e.sector===10?Math.atan2(e.u[1],e.u[0])-t:0
  return {a:Math.cos(t),b:Math.sin(t),r,turn,u:e.u,v:e.v,half:e.w*.5,top:e.y+e.h+.003}
 })
 const changed={}
 model.traverse(o=>{
  if(!o.isMesh)return
  const name=o.material.name
  if(name==='fzJoinery')changed[name]=furnish(o.geometry)
  if(['fzBoards','fzFrame','fzSlide','fzTrim','fzGuide'].includes(name)){
   changed[name]=apertures(o.geometry,name,series)
  }
 })
 model.userData.fengze=changed
}
