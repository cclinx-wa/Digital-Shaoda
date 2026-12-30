// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 7822acc09f687010
import * as T from './three.module.js'
import {flat} from './kit.js'
export function draft(map,scene,renderer){
 let basic=color=>new T.MeshStandardMaterial({color}),ground=basic(0xc5c7c2),white=basic(0xf8f6f2),blue=basic(0x86b4c4),paved=basic(0x969e9e),field=basic(0xa9b9a5)
 scene.background=new T.Color(0xedeee8)
 scene.add(new T.HemisphereLight(0xfffdfa,0xc7d8de,1.82))
 let sun=new T.DirectionalLight(0xfff7e7,2.2);sun.position.set(-600,800,380);scene.add(sun)
 sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{near:.1,far:2800,left:-1250,right:1250,top:1250,bottom:-1250});sun.shadow.normalBias=.42
 renderer.shadowMap.enabled=true
 function add(g,m,cast=false){let obj=new T.Mesh(g,m);obj.receiveShadow=true;obj.castShadow=cast;scene.add(obj)}
 add(new T.PlaneGeometry(4200,4400,128,128).rotateX(-Math.PI/2).translate(0,-.24,0),ground)
 for(let z of map.zones)add(flat(z.poly,-.12),basic(0xd8d9d1))
 for(let z of map.water)add(flat(z.poly,-.06),blue)
 for(let z of map.fields)add(flat(z.poly,.09),field)
 for(let b of map.buildings){
  const g=new T.ExtrudeGeometry(new T.Shape(b.poly.map(([x,z])=>new T.Vector2(x,-z))),{depth:b.id==='HX-GATE'?14:b.id==='HX-HALL'?16:b.floors*3.84,bevelEnabled:false}).rotateX(-Math.PI/2)
  add(g,white,true)
 }
 for(let r of map.roads)for(let i=1;i<r.points.length;i++){
  let [a,b]=r.points[i-1],[x,z]=r.points[i]
  add(new T.BoxGeometry(Math.hypot(x-a,z-b)+.7,.075,r.width).rotateY(Math.atan2(b-z,x-a)).translate((x+a)/2,0,(z+b)/2),paved)
 }
 let camera
 window.view=(n)=>{
  let ortho=n!=='walk',w=n==='side'?2200:n==='top'?1470:1940,h=w*innerHeight/innerWidth
  camera=ortho?new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,7000):new T.PerspectiveCamera(68,innerWidth/innerHeight,.38,2600)
  let pts={top:[35,2800,85.01],side:[2650,248,85],front:[35,248,2650],iso:[1300,1680,1650],walk:[48,1.7,-115]}
  camera.position.set(...pts[n]);camera.lookAt(...(ortho?[35,0,85]:[38,6,-179]))
  renderer.setSize(innerWidth,innerHeight);renderer.render(scene,camera)
 }
 document.querySelector('#load').remove()
 window.view('top')
}

