// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 9845e7696ea31445
import * as T from './three.module.js'
const {cos,sin,PI,abs,min,round,floor}=Math

// Cut the isolated, runtime-only turf sheet around the real water footprint.
// Never edit source assets, shared materials or the reflection geometry.
// The turf shader projects texture coordinates from world space (kit.shade).
export function openBasins(scene,water){
 const turf=scene.children.find(m=>m.isMesh&&m.material?.name==='grass'&&m.geometry?.type==='PlaneGeometry'&&m.scale.x>8000&&m.scale.z>8000&&m.position.y<0)
 if(!turf||!water.loops.length)return null
 const source=turf.geometry,X=turf.scale.x*.5,Z=turf.scale.z*.5
 const ring=path=>path.map(([x,z])=>new T.Vector2(x,z))
 const bounds=ring([[-X,-Z],[-X,Z],[X,Z],[X,-Z]])
 const loops=water.loops.map(ring),holes=[],islands=[]
 for(const path of loops)(T.ShapeUtils.area(path)>0?holes:islands).push(path)
 const pos=[],norm=[],uv=[],index=[]
 let area=0
 function piece(boundary,holes){
  const start=pos.length/3,ids=T.ShapeUtils.triangulateShape(boundary,holes)
  const points=[...boundary,...holes.flat()]
  for(const p of points){
   const x=p.x/(2*X),z=p.y/(2*Z)
   pos.push(x,0,z);norm.push(0,1,0);uv.push(.5+x,.5-z)
  }
  for(const [a,b,c] of ids){
   area+=T.ShapeUtils.area([points[a],points[b],points[c]])
   index.push(start+c,start+b,start+a)
  }
 }
 piece(bounds,holes)
 for(const path of islands)piece(path,[])
 const wet=water.areas.reduce((sum,a)=>sum+a.area,0)
 // A later map revision with overlapping or malformed holes must not
 // accidentally tear open the ground around a building or road.
 if(abs(area+wet-4*X*Z)>.05){
  console.warn('水域轮廓与地面三角网面积不符，已保留原草地')
  return null
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index)
 turf.geometry=g
 return {area:wet,triangles:index.length/3,restore(){
  if(turf.geometry===g)turf.geometry=source
  g.dispose()
 }}
}

// World-aligned half-metre triangulation. Only a local patch is resident.
// Surface, bottom collision and every regenerated tile use the same heights.
function terrain(water){
 const g=new T.BufferGeometry(),N=round(52/water.step),stride=N+1
 const p=new T.BufferAttribute(new Float32Array(stride*stride*3),3).setUsage(T.DynamicDrawUsage)
 const sky=new T.BufferAttribute(new Float32Array(stride*stride),1).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',p);g.setAttribute('openness',sky)
 const ix=[]
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const a=i+j*stride
  ix.push(a,a+stride+1,a+1,a,a+stride,a+stride+1)
 }
 g.setIndex(ix)
 const period=round(8/water.step)
 g.boundingSphere=new T.Sphere(new T.Vector3(),38)
 let ix0=Infinity,iz0=Infinity,revision=-1
 function shift(x,z,rev){
  // Keep the 21.45 m attenuation sphere inside the 26 m patch. A 42 cm
  // dead band stops surface bob or a turn on a seam rebuilding both tiles.
  if(rev===revision&&abs(x-(ix0+N/2)*water.step)<4.42&&abs(z-(iz0+N/2)*water.step)<4.42)return false
  const I=round(x/8)*period-N/2,J=round(z/8)*period-N/2
  if(I===ix0&&J===iz0&&rev===revision)return false
  ix0=I;iz0=J;revision=rev
  g.boundingSphere.center.set((I+N/2)*water.step,-3,(J+N/2)*water.step)
  if(g.boundingBox)g.boundingBox=null
  for(let j=J,n=0;j<=J+N;j++)for(let i=I;i<=I+N;i++,n++){
   const X=i*water.step,Z=j*water.step
   p.setXYZ(n,X,water.node(i,j),Z)
   sky.setX(n,water.openness(X,Z))
  }
  p.needsUpdate=sky.needsUpdate=true
  return true
 }
 return {g,shift}
}

function random(i,j){
 let s=(Math.imul(i,39762193)^Math.imul(j,88511917)^0x71d29611)>>>0
 return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}

// A cluster of ribbon leaves with a central crease, taper and a flexible
// terminal. Tilt, span, height, leaf angle and current vary independently.
function rosette(broad){
 const g=new T.BufferGeometry(),pos=[],uv=[],ix=[]
 const rng=random(broad?174:191,42),length=broad?7:10
 for(let j=0;j<length;j++){
  const a=j*2.39996+rng()*.3,r=.025+.06*rng(),w=broad?.046+rng()*.028:.016+rng()*.025
  const reach=.116+rng()*(broad?.42:.28),h=.94-reach*.74+.1*rng(),n=broad?5:6
  const base=pos.length/3
  for(let i=0;i<=n;i++){
   const k=i/n,b=a+.18*sin(5*k+j*.4),t=r+reach*(k**1.49)+.048*sin(5*k)*k
   const H=h*(k+.081*sin(k*PI))-.286*k**4*reach
   const W=w*(broad?.15+.85*sin(PI*k*.98)**.87:1-.48*k)*(i===n?.022:1)
   for(const side of [-1,0,1]){
    const d=t+(side===0?W*.256:0),f=W*side
    pos.push(d*cos(b)-f*sin(b),H,d*sin(b)+f*cos(b))
    uv.push(side,k)
   }
   if(i===0)continue
   const p=base+(i-1)*3
   ix.push(p,p+1,p+3,p+3,p+1,p+4,p+1,p+2,p+4,p+4,p+2,p+5)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix)
 return g
}

function pebble(){
 const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const d=1+.136*sin(x*3+z*4-y*7)+.078*sin(z*3-x*7+y*6)
  p.setXYZ(i,x*d+y*.087,y*d,z*d-x*.046)
 }
 return g
}

// The existing above-water reeds and lilies were placed just below the
// original surface. Join their exact planting matrices to the local bed.
// Negative V distinguishes a tethered stem from a free blade in the shader.
function stems(lily){
 const g=new T.BufferGeometry(),pos=[],uv=[],ix=[]
 const rng=random(471,lily?2:1),sides=lily?5:3,steps=lily?8:4
 for(let j=0;j<(lily?1:7);j++){
  const base=pos.length/3,t=j*2.39996+.32*rng(),r=lily?0:.025+.137*rng()
  const sway=lily?.165:.024+.036*rng(),radius=lily?.0055:.004+.007*rng()
  for(let k=0;k<=steps;k++){
   const u=k/steps,spread=r*(.41+.59*u)+sway*sin(PI*u)
   const x=cos(t)*spread,z=sin(t)*spread+.42*sway*sin(2*PI*u)
   const w=radius*(1.18-.28*u)
   for(let i=0;i<sides;i++){
    const a=i*2*PI/sides
    pos.push(x+w*cos(a),u,z+w*sin(a))
    uv.push(sin(a),-u)
    if(!k)continue
    const A=base+(k-1)*sides+i,B=base+(k-1)*sides+(i+1)%sides
    ix.push(A,A+sides,B,B,A+sides,B+sides)
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix)
 return g
}

function school(group,name,g,m,limit){
 const o=new T.InstancedMesh(g,m,limit)
 o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.name=name;o.count=0
 o.boundingSphere=new T.Sphere(new T.Vector3(),31)
 group.add(o)
 return o
}

export function createBed(group,water,materials,levels=[]){
 const block=terrain(water),bed=new T.Mesh(block.g,materials.earth)
 bed.name='推定河床 · 沉积与浅坡';bed.frustumCulled=false
 group.add(bed)
 const grass=school(group,'苦草状叶丛',rosette(false),materials.leaf,740)
 const lilies=school(group,'沉水宽叶草',rosette(true),materials.leaf,480)
 const stones=school(group,'细砾与卵石',pebble(),materials.rock,1800)
 const rush=school(group,'沿岸芦苇 · 水下茎',stems(false),materials.leaf,672)
 const lily=school(group,'睡莲 · 水下叶柄',stems(true),materials.leaf,576)
 const fringe=levels.filter(({m,tag})=>m.isInstancedMesh&&(
  ((tag==='treenear'||tag==='herb')&&m.material.name==='grass_medium_02')||
  (tag==='pool'&&m.material.name==='睡莲叶')))
 const m=new T.Matrix4(),unit=2.5
 function place(object,x,y,z,s,b,d,a){
  if(object.count>=object.instanceMatrix.count)return
  const u=cos(a),v=sin(a)
  m.set(s*u,0,-d*v,x,0,b,0,y,s*v,0,d*u,z,0,0,0,1)
  object.setMatrixAt(object.count++,m)
 }
 // Sedimentary gravel and low stones are less than a normal walking step.
 // Neither the rocks nor the leaf cards can occlude a traversable channel.
 function fill(x,z,quality){
  rush.count=lily.count=stones.count=lilies.count=grass.count=0
  for(const {m,s,tag} of fringe){
   if(s&&(s.center.x-x)**2+(s.center.z-z)**2>(s.radius+27)**2)continue
   const a=m.instanceMatrix.array,pad=tag==='pool'
   for(let k=0;k<a.length;k+=16){
    const u=a[k+12],top=a[k+13],v=a[k+14]
    if((u-x)**2+(v-z)**2>27**2||a[k+5]<.01||(!pad&&(top>-.06||top<-.08)))continue
    const y=water.bed(u,v)-.025
    if(y>-.233||!water.where(u,v))continue
    const span=pad?min(1.25,.64+.315*a[k+5]):min(1.31,.38+.43*a[k+5])
    place(pad?lily:rush,u,y,v,span,(pad?.012:top+.046)-y,span,u*9.4-v*3.1)
   }
  }
  const I=floor(x/unit),J=floor(z/unit)
  for(let j=J-11;j<=J+11;j++)for(let i=I-11;i<=I+11;i++){
   const rnd=random(i,j),u=(i+rnd())*unit,v=(j+rnd())*unit
   if((u-x)**2+(v-z)**2>27**2)continue
   const y=water.bed(u,v)
   if(y>-.37)continue
   const patch=sin(.37*u+.82*cos(v*.311))*cos(.44*v-.168*u)
   const light=water.openness(u,v)
   const cover=(.366+.395*patch)*light*(y<-4?.54:1)
   const bush=rnd()<cover
   const obj=patch>.283||rnd()>.74?lilies:grass
   if(!bush&&rnd()>.597)continue
   // Thin each patch from the ends on economical settings. Roots, the
   // first leaves and the bed remain in place when changing quality.
   const count=min(quality===0?2:quality===1?4:7,bush?2+floor(rnd()*4):2+floor(rnd()*6))
   for(let n=0;n<count;n++){
    const U=u+(rnd()-.5)*1.61,V=v+(rnd()-.5)*1.56,Y=water.bed(U,V)
    if(Y>-.302)continue
    if(bush){
     const scale=.278+.55*rnd(),h=min(-Y*.82,scale*(.87+.35*rnd()))
     place(obj,U,Y-.027,V,scale,h,scale,rnd()*6.283)
    }else{
     const d=.048+.255*rnd()**2
     place(stones,U,Y-.013,V,d,d*(.26+.32*rnd()),d*(.52+.45*rnd()),rnd()*6.283)
    }
   }
  }
  for(const o of [stones,lilies,grass,rush,lily]){
   o.visible=o.count>0
   o.boundingSphere.center.set(x,-3,z)
   if(o.boundingBox)o.boundingBox=null
   o.instanceMatrix.clearUpdateRanges()
   if(o.count)o.instanceMatrix.addUpdateRange(0,o.count*16)
   o.instanceMatrix.needsUpdate=true
  }
 }
 let shifts=0,quality=-1,X=0,Z=0
 return {
  move(x,z,revision,q){
   if(block.shift(x,z,revision)){
    X=round(x/8)*8;Z=round(z/8)*8;shifts++
   }else if(quality===q)return
   quality=q
   fill(X,Z,quality)
  },
  get stats(){return {shifts,grass:grass.count,lilies:lilies.count,stones:stones.count,reedRoots:rush.count,
   lilyStalks:lily.count,bedTriangles:block.g.index.count/3,quality,
   detailTriangles:[grass,lilies,stones,rush,lily].reduce((n,o)=>
    n+o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)}}
 }
}
