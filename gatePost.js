// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | e3b9ff7be8c78933
// Adapt the compact sheet-metal duty booth of nanshan.py after loading.
// Work in the GLB's own metre coordinates, before the site's north rotation.
// Neither the GLB nor its encoded source attributes are written back.
import * as T from './three.module.js'
const {min,max,abs}=Math
const cx=16.21,cz=37.77
export function openGatePost(model){
 if(!model?.isObject3D)return
 const materials=new Map(),stats={cut:0,seat:0,faces:0}
 // Local geometry in the authored material groups is already consolidated.
 // Keep the aluminium screw heads, rain hood, blinds, rails and workstation.
 model.traverse(o=>{
  if(!o.isMesh)return
  const n=o.material.name,g=o.geometry,P=g.attributes.position,I=g.index
  materials.set(n,o.material)
  if(!['alu','satin','nsAlloy','nsTrim','nsRubber','ink','patrolglass'].includes(n))return
  const count=I?.count??P.count,keep=[],moved=new Set()
  const point=i=>I?I.getX(i):i
  for(let j=0;j<count;j+=3){
   const a=point(j),b=point(j+1),c=point(j+2)
   const ax=P.getX(a)-cx,ay=P.getY(a),az=P.getZ(a)-cz
   if(abs(ax)<.84&&abs(az)<1.06&&ay>=.296&&ay<=2.754){
    const bx=P.getX(b)-cx,by=P.getY(b),bz=P.getZ(b)-cz
    const ex=P.getX(c)-cx,ey=P.getY(c),ez=P.getZ(c)-cz
    const x=(ax+bx+ex)/3,y=(ay+by+ey)/3,z=(az+bz+ez)/3
    // The waist, fascia and tinted glazing used to be solid boxes. Take
    // away the cross-sections that span the working space and the door side.
    const cap=min(ay,by,ey)>1.077&&max(ay,by,ey)<1.209&&
       max(ax,bx,ex)-min(ax,bx,ex)>.98&&max(az,bz,ez)-min(az,bz,ez)>1.36
    const leaf=min(ax,bx,ex)>.584&&abs(z)<.841&&y>.39&&y<2.651
    if(cap||leaf){stats.cut++;continue}
    if(abs(x)<.212&&z>=-.446&&z<.116&&y>1.083&&y<2.011&&
       (n==='ink'||n==='satin'||n==='nsTrim')){
     moved.add(a);moved.add(b);moved.add(c)
    }
   }
   keep.push(a,b,c)
  }
  if(moved.size||keep.length!==count){
   const h=new T.BufferGeometry()
   for(const [k,attr] of Object.entries(g.attributes))h.setAttribute(k,k==='position'&&moved.size?attr.clone():attr)
   h.setIndex(keep)
   for(const i of moved)h.attributes.position.setXYZ(i,P.getX(i)-.312,P.getY(i)-.354,P.getZ(i)+.546)
   stats.seat+=moved.size
   o.geometry=h
  }
 })
 // Thin inner returns, a narrow weather strip, the remaining fixed window
 // and the five-spoke base fit around the functional moving door.
 const fills=new Map()
 function box(key,x,y,z,w,h,d,angle=0){
  let batch=fills.get(key)
  if(!batch)fills.set(key,batch={points:[],normals:[]})
  const g=new T.BoxGeometry(w,h,d)
  if(angle)g.rotateY(angle)
  g.translate(cx+x,y,cz+z)
  const a=g.attributes
  for(const i of g.index.array){
   batch.points.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i))
   batch.normals.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i))
  }
  g.dispose()
 }
 for(const s of [-1,1]){
  box('alu',0,.757,s*.858,1.318,.762,.042)
  box('satin',0,1.15,s*.856,1.342,.079,.092)
  box('satin',s*.641,1.15,.548,.071,.079,.651)
 }
 box('alu',-.646,.757,0,.039,.762,1.676)
 box('satin',-.651,1.151,0,.058,.077,1.763)
 box('alu',.643,.751,.545,.042,.775,.655)
 box('patrolglass',.637,1.907,.539,.024,1.451,.602)
 for(let k=-4;k<=4;k++)box('satin',.667,.745+k*.074,.548,.025,.038,.635)
 for(const z of [.242,.835,-.861])box('alu',.643,1.501,z,.078,2.281,.055)
 for(const y of [1.16,2.428,2.603])box('satin',.642,y,.535,.083,.054,.642)
 box('alu',.641,2.6,-.309,.079,.125,1.078)
 box('satin',-.312,.579,.394,.069,.429,.069)
 for(let i=0;i<5;i++){
  const a=i*2*Math.PI/5
  box('ink',-.312+Math.sin(a)*.098,.416,.394+Math.cos(a)*.098,.033,.052,.216,a)
 }
 for(const [name,{points,normals}] of fills){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  const m=new T.Mesh(g,materials.get(name)||materials.get('alu'))
  m.name='南山执勤岗 · '+name
  model.add(m);stats.faces+=points.length/9
 }
 model.userData.dutyBooth=stats
}
