// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 7d62cddf2025eb7f
// Reuse the surveyed water-court skiff. Nodes remain in their own hull
// coordinates and frameQuery tests their transformed, current triangles.
import * as T from './three.module.js'
import {GLTFLoader} from './GLTFLoader.js'
const {sin,cos,atan2,max,min,abs,hypot,PI}=Math
const V=T.Vector3
export const beam=x=>.553*(1-.787*(x/4.617)**2-.104*(x/4.617)**6)
export const cutWidth=x=>max(.046,beam(x))
const materialWood=(kit,m)=>{
 const before=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-plank-v1'
 m.onBeforeCompile=function(s,r){
  before.call(this,s,r)
  s.vertexShader='varying vec3 sxHull;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n sxHull=position;')
  s.fragmentShader='varying vec3 sxHull;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float u=sxHull.x,v=sxHull.z+.768*sxHull.y;
   if(sxHull.y>.18&&abs(u-.087)<.213){u=sxHull.z;v=sxHull.x;}
   float sy=v+.0035*sin(u*5.+v*7.)+.001*sin(u*19.+.41*cos(u*7.));
   float grain=cos(sy*401.+sin(u*4.3+v*161.)*.97);
   float grain2=sin(923.*sy+u*9.+sin(v*173.));
   float fall=1.-smoothstep(.008,.064,fwidth(v));
   diffuseColor.rgb*=.963+.049*cos(sy*126.)+fall*(.095*grain+.042*grain2);
   diffuseColor.rgb*=mix(vec3(.56,.649,.727),vec3(1.),smoothstep(-.024,.082,sxHull.y));`)
 }
 return m
}
function innerDeck(origin){
 // Seal the underside of the deck, bevel the seats and give the planking
 // an inner skin. The gunwale, ribs, board spacing and original outer shell
 // remain untouched. All extra details are one triangle list with colours.
 const positions=[],colors=[],c=new T.Color()
 const quad=(a,b,d,e,tint)=>{
  c.set(tint)
  for(const pt of [a,b,d,a,d,e]){positions.push(...pt);colors.push(c.r,c.g,c.b)}
 }
 function board(x,y,z,w,h,d,tint){
  const X=w/2,Y=h/2,Z=d/2
  const p=(a,b,t)=>[x+a*X,y+b*Y,z+t*Z]
  for(const s of [-1,1]){
   quad(p(-1,s,-1),p(-1,s,1),p(1,s,1),p(1,s,-1),tint)
   quad(p(s,-1,-1),p(s,-1,1),p(s,1,1),p(s,1,-1),0x755136)
   quad(p(-1,-1,s),p(-1,1,s),p(1,1,s),p(1,-1,s),0x866348)
  }
 }
 const shell=(t,k,s,o=0)=>[4.6181*t,.282+.118*t*t+.196*t**6-(1-k)*(.354-.085*t*t),
   s*(beam(4.617*t)*(.704+.296*k)-o)]
 for(let i=-14;i<14;i++){
  const t=i/14,u=t+1/14
  quad(shell(t,0,-1),shell(u,0,-1),shell(u,0,1),shell(t,0,1),0x3b352b)
  for(const sign of [-1,1]){
   for(let j=0;j<3;j++){
    const k=j/3+.009,K=(j+1)/3-.002
    const p=(v,h)=>shell(v,h,sign,.022)
    quad(p(t,k),p(t,K),p(u,K),p(u,k),[0x564431,0x73513a,0x947154][j])
   }
  }
  if(i%3===0){
   const [,y,z]=shell(t,.788,1)
   board(t*4.6181+.084,y-.019,0,.173,.037,z*1.953,0xab8155)
  }
 }
 // A broad central thwart, two short floor battens, brass fasteners.
 for(let j=-1;j<=1;j++)board(.081+.116*j,.271,0,.113,.047,.968,j?0xa67446:0xb78857)
 for(const s of [-1,1]){
  board(.081,.231,s*.371,.362,.053,.066,0x5a402a)
  for(let j=-1;j<=1;j++)board(.081+.116*j,.295,s*.428,.016,.003,.016,0x4c4335)
  board(.629,.063,s*.127,.468,.019,.192,0x986b42)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 return g
}
function line(craft,pair,scene){
 const hook=pair[0].clone(),peg=pair[1],inner=new V()
 const g=new T.BufferGeometry(),length=12,count=6
 const position=new T.Float32BufferAttribute(new Float32Array((length+1)*count*3),3).setUsage(T.DynamicDrawUsage)
 const normal=position.clone(),indices=[]
 for(let i=0;i<length;i++)for(let j=0;j<count;j++){
  const r=i*count+j,s=i*count+(j+1)%count;indices.push(r,r+count,s,s,r+count,s+count)
 }
 g.setAttribute('position',position);g.setAttribute('normal',normal);g.setIndex(indices)
 const rope=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb3976b,side:T.DoubleSide,roughness:.89}))
 rope.name='岸环 · 棉绳';rope.frustumCulled=false;scene.add(rope)
 return ()=>{
  rope.visible=craft.frame.visible&&craft.moored&&craft.condition==='intact'
  if(!rope.visible)return
  inner.copy(hook).applyMatrix4(craft.frame.matrixWorld)
  for(let i=0;i<=length;i++){
   const t=i/length
   for(let j=0;j<count;j++){
    const a=j*PI*2/count,u=cos(a),v=sin(a),index=i*count+j
    const x=inner.x+(peg.x-inner.x)*t,y=inner.y+(peg.y-inner.y)*t-.132*sin(PI*t)
    const z=inner.z+(peg.z-inner.z)*t
    position.setXYZ(index,x+.013*u,y+.013*v,z)
    normal.setXYZ(index,u,v,0)
   }
  }
  position.needsUpdate=normal.needsUpdate=true
 }
}
function form(craft){
 // Damage follows the original geometry, even away from the dock. A broken
 // strip no longer blocks swimmers or the camera through the entire AABB.
 const bins=55,bounds=Array.from({length:bins},()=>({z:Infinity,Z:-Infinity,y:Infinity,Y:-Infinity}))
 const {nodes}=craft
 for(const m of nodes.slice(0,2)){
  if(!m.visible)continue
  const g=m.geometry,p=g.attributes.position,index=g.index
  for(let j=0;j<(index?.count||p.count);j+=3){
   const a=index?index.getX(j):j,b=index?index.getX(j+1):j+1,c=index?index.getX(j+2):j+2
   const lo=min(p.getX(a),p.getX(b),p.getX(c)),hi=max(p.getX(a),p.getX(b),p.getX(c))
   const start=Math.floor((lo+4.681)/9.362*bins),end=Math.floor((hi+4.681)/9.362*bins)
   for(let n=max(start,0);n<=min(end,bins-1);n++){
    const box=bounds[n]
    box.z=min(box.z,p.getZ(a),p.getZ(b),p.getZ(c));box.Z=max(box.Z,p.getZ(a),p.getZ(b),p.getZ(c))
    box.y=min(box.y,p.getY(a),p.getY(b),p.getY(c));box.Y=max(box.Y,p.getY(a),p.getY(b),p.getY(c))
   }
  }
 }
 craft.bounds=bounds
}
const local=new V()
export function intersects(b,x,y,z,r,h){
 if(abs(x-b.center.x)>5.06+r||abs(z-b.center.z)>5.06+r||y>b.center.y+1.012||y+h<b.center.y-.319)return false
 const dx=x-b.center.x,dz=z-b.center.z,s=sin(b.yaw),c=cos(b.yaw)
 const u=dx*c-dz*s,v=dx*s+dz*c
 if(abs(u)>4.674+r||abs(v)>cutWidth(max(0,abs(u)-r))+.072+r)return false
 if(b.condition==='intact')return y<b.center.y+(abs(u)>4.18?.781:.437)&&y+h>b.center.y-.146
 const arr=b.bounds,n=arr.length,k=(u+4.681)*n/9.362,pad=r*n/9.362
 for(let i=max(0,Math.floor(k-pad));i<=min(n-1,Math.floor(k+pad));i++){
  const q=arr[i]
  if(v+r>=q.z&&v-r<=q.Z&&y+h>b.center.y+q.y&&y<b.center.y+q.Y)return true
 }
 return false
}
export function createHullFleet(ctx){
 const {kit,scene}=ctx,src=kit.quayHull
 if(!src)return []
 const {g,wood,moorings}=src
 const origin=new V(...src.origin),dir=new V(...src.bow).sub(origin),yaw=-atan2(dir.z,dir.x)
 const matrix=new T.Matrix4().makeRotationY(yaw);matrix.setPosition(origin);matrix.invert()
 g.applyMatrix4(matrix)
 const inner=innerDeck(origin)
 const base=materialWood(kit,wood),hulls=[]
 function add(id,name,position,angle,original=false){
  const frame=new T.Group(),nodes=[]
  frame.name=name;scene.add(frame)
  for(const [geometry,label] of [[g,'曲舷与肋材'],[inner,'船底与横座']]){
   const mesh=new T.Mesh(geometry,base)
   mesh.name=label;mesh.castShadow=mesh.receiveShadow=true;nodes.push(mesh);frame.add(mesh)
  }
  const asset={skiff:true,id,name,frame,nodes,center:frame.position,span:4.96,
   position,angle,original,lines:[],seat:new V(.081,.295,0),heading:angle-PI/2,
   active:()=>true,prepare:()=>frame.updateMatrixWorld(true),
   assess(cut,changes){
    const hit=frame.worldToLocal(cut.center.clone())
    asset.holes++;form(asset)
    const hull=changes.some(change=>change.i<2)
    const hole=hull&&abs(hit.x)<4.14&&(hit.y<.342||abs(hit.x)<.86)
    if(hole||asset.holes>=3||!hull)asset.condition='unfit'
    else if(asset.condition==='intact')asset.condition='chipped'
    asset.moored=false
    cut.scale=.49;cut.skiff=asset.id
   },
   resume(){
    frame.position.copy(position);frame.rotation.set(0,angle,0,'YXZ')
    frame.updateMatrixWorld(true)
    Object.assign(asset,{yaw:angle,heading:angle-PI/2,fold:0,clearance:Infinity,roll:0,pitch:0,vx:0,vz:0,omega:0,vy:0,
     vr:0,vp:0,condition:'intact',holes:0,bounds:null,moored:true})
    if(asset.paddle)parkPaddle(asset)
    asset.lines.forEach(f=>f())
   }}
  if(original)asset.lines=moorings.map(([a,b])=>line(asset,[new V(...a).applyMatrix4(matrix),new V(...b)],scene))
  asset.resume();hulls.push(asset)
 }
 add('FZJ','水院木舟',origin,yaw,true)
 add('HX-LAKE','树人湖木舟',new V(-5.9816,.009,-54.7228),-.6107)
 add('NS-LAKE','阳明湖木舟',new V(-80.16164,.009,532.21511),-2.5655)
 const loading=new GLTFLoader().loadAsync('./assets/equipment/oar.glb').then(({scene:source})=>{
  for(const b of hulls){
   const stick=b.paddle=source.clone(true)
   stick.name='手桨 · 桐木';b.frame.add(stick)
   stick.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;b.nodes.push(m)}})
   parkPaddle(b)
  }
  return true
 }).catch(()=>false)
 for(const b of hulls)b.ready=loading
 kit.skiffs=hulls
 kit.boatOverlap=(x,y,z,r,h,ignore=null)=>hulls.some(b=>b!==ignore&&intersects(b,x,y,z,r,h))
 return hulls
}
export function parkPaddle(b){
 const stick=b.paddle
 if(!stick)return
 stick.position.set(-.443,.289,.284)
 stick.rotation.set(0,PI/2,-PI/2,'ZXY')
 stick.updateMatrixWorld(true)
}
