// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 147cdd3fdc135372
// Local relief from Mapzen / USGS SRTM, see spatial/heights.js and map_notes.md.
import * as T from './three.module.js'
import {polygon,limits} from './kit.js'
import {heights} from './spatial/heights.js'
const {sin,cos,abs,min,max,floor,ceil,hypot}=Math
const clamp=t=>min(1,max(0,t))
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
function randomSource(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
// Preserve all mapped surfaces at grade, including a margin for stairs, eaves
// and roadside planting. Compute masks per segment, without a per-frame GIS query.
function clearFeatures(map,p,grid,n,m){
 const {x0,z0,step}=p
 function visit(bounds,pad,test){
  const [a,b,c,d]=bounds
  const i0=max(0,ceil((a-pad-x0)/step)),i1=min(n-1,floor((c+pad-x0)/step))
  const j0=max(0,ceil((b-pad-z0)/step)),j1=min(m-1,floor((d+pad-z0)/step))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const k=j*n+i
   if(grid[k]>0&&test(x0+i*step,z0+j*step))grid[k]=0
  }
 }
 function edge(a,b,r){
  const [u,v]=a,dx=b[0]-u,dz=b[1]-v,den=dx*dx+dz*dz||1
  visit(limits([a,b]),r,(x,z)=>{
   const s=clamp(((x-u)*dx+(z-v)*dz)/den)
   return (x-u-s*dx)**2+(z-v-s*dz)**2<r*r
  })
 }
 for(const f of [...map.buildings,...map.context,...map.plazas,...map.fields,...map.water]){
  let a=f.poly
  if(!a?.length)continue
  visit(limits(a),0,(x,z)=>polygon(a,x,z))
  for(let i=0;i<a.length;i++)edge(a[i],a[(i+1)%a.length],step*1.5+4)
 }
 for(const f of [...map.roads,...map.walls]){
  for(let i=1;i<f.points.length;i++)edge(f.points[i-1],f.points[i],(f.width||.5)*.5+step*1.5+4)
 }
}
function relief(map,kit,p,rng){
 const {x0,z0,x1,z1,step,pitch,values:v,base}=p
 const n=(x1-x0)/step+1,m=(z1-z0)/step+1
 const h=new Float32Array(n*m)
 for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
  const a=i*step/pitch,b=j*step/pitch,u=floor(a),w=floor(b),s=a-u,t=b-w
  const q=(1-t)*((1-s)*v[w][u]+s*v[w][u+1])+t*((1-s)*v[w+1][u]+s*v[w+1][u+1])
  const x=x0+i*step,z=z0+j*step
  const halo=smooth((min(i,n-i-1,j,m-j-1)*step-8)/85)
  const detail=.72*sin(x*.046+cos(z*.09))+.44*cos(z*.17+sin(x*.12))+.18*sin((z+x)*.29)
  h[j*n+i]=halo*smooth((q-base)/6)*max(0,q-base+detail)
 }
 clearFeatures(map,p,h,n,m)
 // Bound grade at the edges of flattened, inhabited plots. Blend crests to
 // avoid copying radar spikes and roofs into the ground surface.
 const slope=step*.53,diag=slope*Math.SQRT2
 for(const d of [1,-1]){
  for(let z=1;z<m-1;z++)for(let x=1;x<n-1;x++){
   let i=d===1?x:n-1-x,j=d===1?z:m-1-z,k=i+j*n
   h[k]=min(h[k],h[k-d]+slope,h[k-n*d]+slope,h[k-n*d+1]+diag,h[k-n*d-1]+diag)
  }
 }
 const temp=h.slice()
 for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
  const k=i+j*n
  if(temp[k]>0)h[k]=(4*temp[k]+temp[k-1]+temp[k+1]+temp[k-n]+temp[k+n])*.125
 }
 const pos=new Float32Array(n*m*3),uv=new Float32Array(n*m*2),idx=[]
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const k=i+j*n,x=x0+i*step,z=z0+j*step
  h[k]-=.17
  pos[3*k]=x;pos[3*k+1]=h[k];pos[3*k+2]=z
  uv[2*k]=x/6;uv[2*k+1]=z/6
 }
 for(let j=0;j<m-1;j++)for(let i=0;i<n-1;i++){
  const k=i+j*n
  if(max(h[k],h[k+1],h[k+n],h[k+n+1])<-.048)continue
  idx.push(k,k+n,k+1,k+1,k+n,k+n+1)
 }
 if(!idx.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
 const mesh=new T.Mesh(g,kit.mat('grass'))
 mesh.name=p.name+' · SRTM';mesh.receiveShadow=true
 kit.scene.add(mesh)
 // Match the two rendered triangles exactly. Bilinear interpolation would
 // make feet float where the two triangles meet on steeper slopes.
 function at(x,z){
  if(x<=x0||z<=z0||x>=x1||z>=z1)return 0
  const a=(x-x0)/step,b=(z-z0)/step,i=floor(a),j=floor(b),s=a-i,t=b-j,k=i+j*n
  if(i>=n-1||j>=m-1)return 0
  return max(0,s+t<=1?h[k]*(1-s-t)+h[k+1]*s+h[k+n]*t:
    h[k+n+1]*(s+t-1)+h[k+1]*(1-t)+h[k+n]*(1-s))
 }
 kit.grounds.push({poly:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],height:at,natural:true})
 const trees=[],low=p.base===11
 for(let i=0;i<p.trees*90&&trees.length<p.trees;i++){
  const x=x0+rng()*(x1-x0),z=z0+rng()*(z1-z0),y=at(x,z)
  if(y<(low?.48:1.25))continue
  const t=low?4.8+rng()*3:6.8+5.5*rng()+2.7*smooth(y/25)
  const r=t*.50
  if(min(at(x-r,z),at(x+r,z),at(x,z-r),at(x,z+r))<.05)continue
  if(trees.some(([a,,b,m])=>(x-a)**2+(z-b)**2<((m+t)*.315)**2))continue
  trees.push([x,y,z,t])
  kit.obstacles.push({x,z,r:.23,ymin:y-.5,ymax:y+t,kind:'tree',crown:t})
 }
 kit.hillTrees.push(...trees)
 return at
}
export function terrain(map,kit){
 const seed=randomSource(188042)
 kit.hillTrees=[]
 const patches=heights.map(p=>relief(map,kit,p,seed)).filter(Boolean)
 kit.heightAt=(x,z)=>{
  let y=0
  for(const at of patches)y=max(y,at(x,z))
  return y
 }
}

