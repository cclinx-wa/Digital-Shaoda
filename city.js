// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | d5d299251067c3d1
// Shared atlas for the outer districts. Only the blocks close to campus
// get extra roof and street-side geometry, with the same footprint at grade.
import * as T from './three.module.js'
import {limits,tex} from './kit.js'
export function extendCollisions(map,bg){
 const [x0,z0,x1,z1]=map.bounds
 const touches=({poly})=>{
  let [a,b,c,d]=limits(poly)
  return a<=x1+1&&c>=x0-1&&b<=z1+1&&d>=z0-1
 }
 map.context.push(...bg.context.filter(touches))
 map.water.push(...bg.water.filter(touches))
}
export function neighbourhood(kit,bg){
 const live=kit.scene?.isScene
 const walls=live?tex('elevations.webp',true):null
 const lights=live?tex('elevations-em.webp',true):null
 const base=new T.MeshLambertMaterial({color:0xffffff})
 base.onBeforeCompile=s=>{
  s.uniforms.nite=kit.darkness;s.uniforms.snowy=kit.snow
  s.uniforms.walls={value:walls};s.uniforms.skyLight={value:lights}
  s.vertexShader='varying vec3 localP;varying vec3 dims; varying vec3 face; varying float seed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    localP=(position+.5)*dims;
    face=abs(normal);
    seed=fract(dot(instanceMatrix[3].xz,vec2(.7613,.11227)));
  `)
  s.fragmentShader='uniform sampler2D walls,skyLight; uniform float nite,snowy;varying vec3 localP,dims,face;varying float seed;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float lit=0.;
    if(face.y>.5){
     vec2 edge=min(localP.xz,dims.xz-localP.xz);
     float lip=smoothstep(.25,.68,min(edge.x,edge.y));
     diffuseColor.rgb=mix(diffuseColor.rgb*mix(.86,.24+seed*.26,lip),vec3(.93,.94,.94),snowy);
    }else{
     float span=face.x>.6?dims.z:dims.x;
     float len=face.x>.6?localP.z:localP.x;
     float n=max(1.,floor(span/4.185+.5)),tall=dims.y/3.2;
     vec2 win=vec2(len*n/span,localP.y/3.2),st=fract(win);
     vec2 cov=fwidth(win),ix=floor(win);
     float localHash=fract(sin(dot(ix+seed,vec2(18.248,51.729)))*1509.7);
     float kind=floor(seed*7.99);
     float t=localHash<.25?0.:localHash<.57?1.:5.;
     bool side=span<min(11.1,max(dims.x,dims.z)*.62);
     bool bay=mod(ix.x+floor(seed*4.),6.)<1.;
     if(side){t=span<6.5?7.:0.;}
     else if(bay){t=ix.y==0.?4.:2.;}
     else if(tall<4.6&&ix.y==0.)t=seed>.66?3.:1.;
     else if(tall>6.5||seed<.125)t=2.;
     // Independent UV derivatives prevent a wall tile from bleeding into the
     // next when breakpoints switch either the room style or the floor.
     vec2 uv=(vec2(t,7.-kind)+.016+.968*st)*.125;
     vec2 dx=dFdx(win)*.121,dy=dFdy(win)*.121;
     vec3 paint=textureGrad(walls,uv,dx,dy).rgb;
     float lamp=textureGrad(skyLight,uv,dx,dy).r;
     float farFade=smoothstep(.236,1.14,max(cov.x,cov.y));
     vec3 trim=diffuseColor.rgb;
     paint*=.821+trim*.325;
     paint*=.865+.135*smoothstep(.01,.213,1.-st.y);
     paint*=.611+.389*smoothstep(.04,.619,min(len,span-len));
     paint*=.687+.313*smoothstep(.054,.52,dims.y-localP.y);
     diffuseColor.rgb=mix(paint,trim*.675,farFade)*(.617+.383*smoothstep(.12,3.36,localP.y));
     lit=nite*lamp*(.034+.923*smoothstep(.64,.921,localHash))*(1.-.69*farFade);
    }
   `).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lit*vec3(.81,.55,.29);')
 }
 const ob=new T.Object3D(),color=new T.Color(),palette=[0xbdb5a7,0xc8beb2,0xa7a7a1,0xb5ada8,0x969c9c,0xb5a393,0xa6adb2]
 const groups=new Map()
 for(let b of bg.context){
  let key=(Math.floor(b.x/835)*32+Math.floor(b.z/835))
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(b)
 }
 let cube=new T.BoxGeometry()
 for(const blocks of groups.values()){
  let mesh=new T.InstancedMesh(cube,base,blocks.length)
  mesh.name='越城 · 城市轮廓'
  blocks.forEach(({x,z,angle,width,depth,floors,sourceId},i)=>{
   const h=(floors||3)*3.2
   ob.position.set(x,h*.5-.056,z);ob.scale.set(width,h+.048,depth);ob.rotation.y=-angle*Math.PI/180;ob.updateMatrix()
   mesh.setMatrixAt(i,ob.matrix);mesh.setColorAt(i,color.set(palette[sourceId%palette.length]))
   // Roof overhangs and recessed mechanical penthouses. No changes to
   // the walking footprint. The nearby data use the street mesh instead.
   if(x>-814&&x<915&&z>-1110&&z<1246&&width>5&&depth>5){
    const a=ob.rotation.y,c=Math.cos(a),s=Math.sin(a)
    const tint=palette[sourceId%palette.length]
    const top=(u,y,v,w,l,d,t)=>kit.box(t,x+u*c+v*s,y,z-u*s+v*c,w,l,d,a)
    const shade=sourceId%7===3?0x79402d:0x4f5452
    top(0,h+.056,0,width+.495,.28,depth+.533,shade)
    top(0,h+.223,0,width+.27,.076,depth+.29,0x9c9b91)
    top(0,h+.26,0,width-.137,.044,depth-.139,shade)
    if(width>13&&depth>8){
     const d=Math.min(4,depth*.38),w=Math.min(5.61,width*.32)
     const u=width*(sourceId%2===0?.26:-.22)
     top(u,h+.952,0,w,1.548,d,tint)
     top(u,h+1.767,0,w+.47,.214,d+.42,0x585b59)
     if(sourceId%3!==0)for(let k of [-1,1])
      top(width*.121*k,h+.516,depth*.289,1.688,.581,.931,0x9c9c92)
    }
    if(floors>=3&&Math.min(width,depth)>6.5){
     for(let k of [-1,1]){
      top(0,3.183,k*(depth*.5+.123),width+.263,.165,.472,0xbfbcb2)
      top(k*(width*.5+.123),3.183,0,.472,.165,depth+.263,0xbfbcb2)
     }
    }
   }
  })
  mesh.computeBoundingSphere()
  mesh.castShadow=mesh.receiveShadow=true
  kit.scene.add(mesh)
 }
 const links=bg.roads.flatMap(({points,width})=>points.slice(1).map(([u,v],i)=>{
  let [x,z]=points[i];return [(x+u)/2,(z+v)/2,Math.hypot(u-x,v-z),-Math.atan2(v-z,u-x),width||7]
 }))
 const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const ma=kit.mat('road')
 const road=new T.InstancedMesh(g,ma,links.length)
 links.forEach(([x,z,w,r,d],i)=>{
  ob.position.set(x,.023,z);ob.scale.set(w+Math.min(d*.32,2.5),1,d);ob.rotation.y=r;ob.updateMatrix()
  road.setMatrixAt(i,ob.matrix)
 })
 road.receiveShadow=true
 road.name='越城 · 延伸路网'
 kit.scene.add(road)
}

