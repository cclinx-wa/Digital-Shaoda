// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 6c6c8a5eb0e748f3
// Metres, absolute campus X/Y/Z. One part definition is consumed by the
// near-field renderer, the capsule controller, swept traces and local edits.
import * as T from './three.module.js'
import {polygon,limits} from './kit.js'
const {abs,min,max,hypot,floor}=Math
const V=T.Vector3,up=new V(0,1,0),a=new V(),b=new V(),q=new V(),rot=new T.Quaternion(),scale=new V()
const axis=[1,0]
export const fine=(x,z)=>floor(x/3.5)+2048*floor(z/3.5)
export function inSlab(o,x,z){
 if(x<o.x0||x>o.x1||z<o.z0||z>o.z1||!polygon(o.outline,x,z))return false
 for(const ring of o.holes)if(polygon(ring,x,z))return false
 return true
}
export function partsOf(s){
 const parts=[],doors=[],ramps=[],actions=[],grid=new Map()
 const {b:building,l,room,id}=s
 function add(shape,role,x,y,z,w,h,d,u,color,mat,group,extra){
  if(!Number.isFinite(x+y+z+w+h+d)||w<=0||h<=0||d<=0)throw Error(id+' 里的构件尺寸无效 '+role+' '+[x,y,z,w,h,d])
  const ux=u?.[0]??1,uz=u?.[1]??0
  const X=(abs(ux)*w+abs(uz)*d)*.5,Z=(abs(uz)*w+abs(ux)*d)*.5
  const i=parts.length
  const o={id:i,key:id+':'+i,bid:building.id,n:l.n,room:room?.id||null,sector:id,shape,role,x,y,z,w,h,d,ux,uz,
   x0:x-X,x1:x+X,y0:y-h*.5,y1:y+h*.5,z0:z-Z,z1:z+Z,color,mat,group,...extra}
  parts.push(o)
  return o
 }
 function bar(role,a,b,r,color,mat,group){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z,len=hypot(dx,dy,dz)
  if(len<.0001)return
  const u=abs(dx)+abs(dz)<.00001?axis:[dx/hypot(dx,dz),dz/hypot(dx,dz)]
  add('bar',role,x+dx*.5,y+dy*.5,z+dz*.5,hypot(dx,dz)+2*r,abs(dy)+2*r,2*r,u,color,mat,group,{a,b,r,len})
 }
 function door([x,y,z],u,w,h,color,mat){
  const index=doors.length
  const group=id+'/door'+index
  const o={key:group,x,y,z,u,w,h,bid:building.id,n:l.n,open:0,broken:false,parts:[]}
  doors.push(o)
  // Both leaves slide into the adjoining wall. Every rail and the glass
  // move together, and their swept test uses the same fraction as the GPU.
  for(const sign of [-1,1]){
   function leaf(dx,dy,width,height,depth,tone,m,role='door'){
    const t=sign*dx
    const p=add('box',role,x+t*u[0],y+dy,z+t*u[1],width,height,depth,u,tone,m,group,
      {door:index,sign,origin:t})
    o.parts.push(p)
   }
   const inset=.042
   if(mat==='woodPane'){
    // Retain the original glazing sizes of the tall southern hall and
    // the lower double doors onto the geography display gallery.
    const low=h<2.68,W=w*.5,paneW=low?.44:.579,paneH=low?.989:1.226
    const centre=low?1.65:2.035,bottom=centre-paneH*.5,top=centre+paneH*.5
    const trim=(W-paneW)*.5
    leaf(W*.5,bottom*.5,W,bottom,.079,color,'wood')
    leaf(W*.5,(h+top)*.5,W,h-top,.079,color,'wood')
    for(const x of [trim*.5,W-trim*.5])leaf(x,centre,trim,paneH,.079,color,'wood')
    leaf(W*.5,centre,paneW,paneH,.031,0x99b1ae,'glass')
    for(const x of [.016,W-.016])leaf(x,h*.5,.032,h,.089,0x614331,'wood')
    for(const y of [.126,h-.023])leaf(W*.5,y,W-.064,.042,.087,0x674638,'wood')
    leaf(.146,1.225,.043,.526,.147,0xb2aca2,'metal')
    continue
   }
   leaf(w*.25,h*.5,w*.5-2*inset,h-.09,.043,color,mat)
   for(const off of [inset*.5,w*.5-inset*.5])leaf(off,h*.5,inset,h,.072,0x465657,'metal')
   for(const high of [.032,h-.032])leaf(w*.25,high,w*.5-.072,.064,.071,0x465657,'metal')
   if(mat==='glass')leaf(w*.25,h*.526,w*.5-.087,.043,.048,0xe2e5d9,'ceramic')
   leaf(.098,1.037,.02,.348,.115,0xaf9d76,'metal')
  }
 }
 const writer={
  box(role,[x,y,z],[w,h,d],u,color,mat,group){add('box',role,x,y,z,w,h,d,u,color,mat,group)},
  cylinder(role,[x,y,z],r,h,color,mat,group){add('cylinder',role,x,y,z,2*r,h,2*r,axis,color,mat,group)},
  bar,door,
  slab(role,outline,holes,y,t,color,mat){
   const [x,z,X,Z]=limits(outline)
   add('slab',role,(x+X)*.5,y-t*.5,(z+Z)*.5,X-x,t,Z-z,axis,color,mat,null,{outline,holes:holes||[]})
  },
  ramp(a,b,w){
   const dx=b[0]-a[0],dz=b[2]-a[2],d=hypot(dx,dz)
   if(d>.0001)ramps.push({a,b,w,d,ux:dx/d,uz:dz/d})
  },
  sign([x,y,z],n,w,h,text,bg,fg,group){
   add('sign','sign',x,y,z,w,h,.004,[n[1],-n[0]],bg,'plastic',group,{text,fg})
  },
  action(group,point,title,description){actions.push({group,point,title,description})}
 }
 function index(){
  for(const p of parts){
   const pad=p.door!=null?1.4+doors[p.door].w*.5:.86
   for(let i=floor((p.x0-pad)/3.5);i<=floor((p.x1+pad)/3.5);i++)
   for(let j=floor((p.z0-pad)/3.5);j<=floor((p.z1+pad)/3.5);j++){
    const key=i+2048*j
    let list=grid.get(key)
    if(!list)grid.set(key,list=[])
    list.push(p)
   }
  }
 }
 return {writer,parts,doors,ramps,grid,actions,index}
}
export function moveDoor(o,frac){
 o.open=frac
 const [ux,uz]=o.u
 for(const p of o.parts){
  const offset=p.origin+p.sign*frac*(o.w*.5+.028)
  const x=o.x+offset*ux,z=o.z+offset*uz
  p.x0+=x-p.x;p.x1+=x-p.x;p.z0+=z-p.z;p.z1+=z-p.z
  p.x=x;p.z=z
 }
}
export function matrixOf(o,m){
 const {x,y,z,w,h,d,ux,uz}=o
 if(o.shape==='slab')return m.identity()
 if(o.shape==='bar'){
  a.fromArray(o.b).sub(b.fromArray(o.a)).normalize()
  return m.compose(q.set(x,y,z),rot.setFromUnitVectors(up,a),scale.set(o.d,o.len,o.d))
 }
 return m.set(ux*w,0,-uz*d,x, 0,h,0,y, uz*w,0,ux*d,z, 0,0,0,1)
}
export function slabGeometry(o){
 const ring=list=>list.map(([x,z])=>new T.Vector2(x,-z)),shape=new T.Shape(ring(o.outline))
 for(const hole of o.holes)shape.holes.push(new T.Path(ring(hole)))
 return new T.ExtrudeGeometry(shape,{depth:o.h,bevelEnabled:false,steps:1})
   .rotateX(-Math.PI*.5).translate(0,o.y0,0)
}
function trimmed(o,x,y,z,r,h){
 const low=max(y,o.y0)+.012,top=min(o.y1,y+h)-.012
 return o.cuts?.some(c=>c.inside(x,low,z,r,.005)&&c.inside(x,top,z,r,.005))
}
export function touches(o,x,y,z,r,h,walking=false){
 if(o.removed||o.y1<y+.007||o.y0>y+h-.006||x+r<o.x0||x-r>o.x1||z+r<o.z0||z-r>o.z1)return false
 if(walking){
  if(o.y1<=y+.14||o.y0>=y+h-.025)return false
  if(o.role==='floor'||o.role==='ceiling'||o.role==='step'||o.role==='landing')return false
  if(o.role==='trim'&&o.h<.05&&o.y1<=y+.462)return false
 }
 const X=x-o.x,Z=z-o.z,ax=X*o.ux+Z*o.uz,az=Z*o.ux-X*o.uz
 if(o.shape==='slab'){if(!inSlab(o,x,z))return false}
 else if(o.shape==='cylinder'){if(X*X+Z*Z>=(r+o.w*.5)**2)return false}
 else if(o.shape==='bar'){
  const dx=o.b[0]-o.a[0],dz=o.b[2]-o.a[2],len2=dx*dx+dz*dz
  const t=min(1,max(0,((x-o.a[0])*dx+(z-o.a[2])*dz)/(len2||1)))
  const at=o.a[1]+t*(o.b[1]-o.a[1])
  if((x-o.a[0]-dx*t)**2+(z-o.a[2]-dz*t)**2>(r+o.r)**2||
    len2>.0001&&(at-o.r>y+h||at+o.r<y+.026))return false
 }else{
  const dx=max(0,abs(ax)-o.w*.5),dz=max(0,abs(az)-o.d*.5)
  if(dx*dx+dz*dz>=max(1e-10,r*r))return false
 }
 return !trimmed(o,x,y,z,r,h)
}
// A slab is an extruded polygon, possibly concave, with real stair wells.
// The bounding box only brackets time. Clip the horizontal sweep against
// offset segments and round endpoints, including the rims of the wells.
// Vertical support queries still require solid material below the centre.
function slabSweep(o,p,v,r,lo,hi,n){
 const x=p.x+v.x*lo,z=p.z+v.z*lo
 if(inSlab(o,x,z))return lo
 const speed=v.x*v.x+v.z*v.z
 let best=Infinity,bx=0,bz=0,overlap=Infinity
 function ring(list){
  let [ax,az]=list[list.length-1]
  for(const [ex,ez] of list){
   const dx=ex-ax,dz=ez-az,L=dx*dx+dz*dz,px=x-ax,pz=z-az
   ax=ex;az=ez
   if(L<1e-16)continue
   const along=px*dx+pz*dz,t=min(1,max(0,along/L))
   const wx=px-dx*t,wz=pz-dz*t,d2=wx*wx+wz*wz
   if(d2<=r*r+1e-12&&d2<overlap){
    overlap=d2;best=0;bx=wx;bz=wz
   }
   if(!best||speed<1e-16)continue
   const length=Math.sqrt(L),side=(pz*dx-px*dz)/length,dot=(v.z*dx-v.x*dz)/length
   if(abs(dot)>1e-12){
    const sign=dot>0?-1:1,dt=(sign*r-side)/dot
    if(dt>=0&&dt<best&&lo+dt<=hi){
     const at=along+dt*(v.x*dx+v.z*dz)
     if(at>=0&&at<=L){best=dt;bx=-sign*dz;bz=sign*dx}
    }
   }
   const b=px*v.x+pz*v.z,c=px*px+pz*pz-r*r
   if(b>=0||c<0)continue
   const disc=b*b-speed*c
   if(disc<0)continue
   const dt=c/(-b+Math.sqrt(disc))
   if(dt>=0&&dt<best&&lo+dt<=hi){
    best=dt;bx=px+v.x*dt;bz=pz+v.z*dt
   }
  }
 }
 ring(o.outline)
 for(const hole of o.holes)ring(hole)
 if(!Number.isFinite(best))return null
 if((best>0||!n.y)&&bx*bx+bz*bz>1e-18)n.set(bx,0,bz).normalize()
 return lo+best
}
// Expanded slab intersection for a small swept ball. For an already cut
// surface, use the actual remaining half spaces and keep the edge solid.
export function sweep(o,p,v,r,limit,mask,n){
 if(o.removed)return null
 const {ux,uz}=o,X=p.x-o.x,Y=p.y-o.y,Z=p.z-o.z
 let lo=-Infinity,hi=limit,j0=-1,s0=0
 if(o.shape==='bar'){
  const a=o.a,b=o.b,dx=(b[0]-a[0])/o.len,dy=(b[1]-a[1])/o.len,dz=(b[2]-a[2])/o.len
  const u=X*dx+Y*dy+Z*dz,t=v.x*dx+v.y*dy+v.z*dz
  const A=1-t*t,B=X*v.x+Y*v.y+Z*v.z-t*u,C=X*X+Y*Y+Z*Z-u*u-(o.r+r)**2
  if(A<1e-10){if(C>0)return null}
  else{
   const det=B*B-A*C
   if(det<0)return null
   const root=Math.sqrt(det);lo=(-B-root)/A;hi=min(hi,(-B+root)/A)
  }
  if(abs(t)<1e-9){if(abs(u)>o.len*.5+r)return null}
  else{
   const m=(-o.len*.5-r-u)/t,M=(o.len*.5+r-u)/t
   if(min(m,M)>lo){lo=min(m,M);j0=0}
   hi=min(hi,max(m,M))
  }
  if(hi<0||lo>hi)return null
  if(j0===0)n.set(dx,dy,dz).multiplyScalar(t>0?-1:1)
  else{const f=u+lo*t;n.set(X+lo*v.x-f*dx,Y+lo*v.y-f*dy,Z+lo*v.z-f*dz).normalize()}
 }else{
  for(let j=0;j<3;j++){
   const pos=j===0?X*ux+Z*uz:j===1?Y:Z*ux-X*uz
   const dir=j===0?v.x*ux+v.z*uz:j===1?v.y:v.z*ux-v.x*uz
   const e=.5*(j===0?o.w:j===1?o.h:o.d)+r
   if(abs(dir)<1e-10){if(abs(pos)>e)return null;continue}
   const m=(-e-pos)/dir,M=(e-pos)/dir,L=min(m,M)
   if(L>lo){lo=L;j0=j;s0=dir>0?-1:1}
   hi=min(hi,max(m,M))
   if(lo>hi)return null
  }
  if(hi<0)return null
  if(j0===0)n.set(ux*s0,0,uz*s0)
  else if(j0===1)n.set(0,s0,0)
  else n.set(-uz*s0,0,ux*s0)
 }
 if(mask==='roof'&&(lo<-.0001||n.y<.68)||mask==='head'&&n.y>-.62)return null
 lo=max(0,lo)
 const slab=o.shape==='slab'
 if(slab){
  if(mask==='roof'||mask==='head'){
   if(!inSlab(o,p.x+lo*v.x,p.z+lo*v.z))return null
  }else{
   lo=slabSweep(o,p,v,r,lo,hi,n)
   if(lo==null)return null
  }
 }
 if(!o.cuts?.length)return lo
 for(let k=0;k<=o.cuts.length;k++){
  const cut=o.cuts.find(c=>c.inside(p.x+v.x*lo,p.y+v.y*lo,p.z+v.z*lo,r))
  if(!cut)return lo
  let end=Infinity,face
  for(let i=0;i<cut.planes.length;i++){
   const plane=cut.planes[i],speed=plane.normal.dot(v)
   if(speed<1e-8)continue
   const t=-(plane.distanceToPoint(p)+(i<cut.rim.length?r:0))/speed
   if(t<end){end=t;face=plane}
  }
  if(!face||end>=hi-.0001)return null
  n.copy(face.normal).negate();lo=end+.0002
  if(slab){
   lo=slabSweep(o,p,v,r,lo,hi,n)
   if(lo==null)return null
  }
 }
 return null
}
