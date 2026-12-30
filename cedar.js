// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | a2a032966e7f4c1b
// The specimen in EAST0 has an upright leader, widely spaced horizontal
// boughs and short drooping lateral shoots. This models that growth habit,
// without assigning a species to the photographed trees.
import * as T from './three.module.js'
import {sweep} from './willow.js'
import {tex} from './kit.js'
import {leafLight} from './grove.js'
import {timber,leaves} from './camphor.js'
const {PI,sin,cos,max,min}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z),tau=PI*2
const arm=(a,r,h)=>v(r*cos(a),h,r*sin(a))
function conifer(seed,tilt,slender){
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const pick=(a,b)=>a+(b-a)*rnd()
 const near=sweep(false),far=sweep(true),full=leaves(false,true),small=leaves(true,true)
 function limb(path,res,scale){
  let phase=rnd()*tau
  near.path(path,res,scale,phase)
  if(res>6)far.path(res>13?path:path.filter((f,j)=>j%2===0||j+1===path.length),res,scale,phase)
 }
 function stem(t){return v(tilt*t+.0032*sin(t*11.2),t,.012*sin(t*4.777)+.0049*sin(8.62*t))}
 const leader=[[-.007,.022,.247],[.018,.017,.19],[.067,.0138,.078],[.079,.0132,.09],[.13,.0124,.081],[.193,.0118,.092]]
 for(let k=0;k<15;k++)leader.push([.244+.052*k,.0117*(1-k/16),.112])
 limb(leader.map(([y,r,d])=>[stem(y),r,d]),19,.82)
 for(let i=0;i<6;i++){
  const a=tau*i/6+pick(-.4,.4)
  limb([[stem(.043),.008],[arm(a,.015,.018),.0087],[arm(a+.235,.024,.007),.0062],[arm(a+.163,pick(.032,.057),-.003),.0028]],8,.281)
 }
 let angle=0
 function twig(p,a,up,len,width,roll,fall,body,keep){
  const shape=Math.floor(4*rnd()),dir=arm(a,1,up).normalize()
  full.spray(p,dir,roll,len,width,shape,fall,body)
  if(keep)small.spray(p,dir,roll,len*1.155,width*1.32,shape,fall,body)
 }
 for(let level=0;level<14;level++){
  const t=level/14,y=.247+t*.701+pick(-.009,.009)
  const radius=(.246-.174*t-.043*t*t)*slender
  const count=level<9?6:5
  angle+=pick(.381,.856)
  for(let j=0;j<count;j++){
   const a=angle+j*tau/count+pick(-.276,.242)
   const len=radius*pick(.671,.986)
   const anchor=stem(y+pick(-.012,.014))
   const points=[],reach=pick(.174,.394)+t*.144
   const thick=pick(.0033,.0043)*(1-t*.659)
   const arc=pick(.035,.148),bend=pick(-.136,.202)
   const n=level<8?7:5
   for(let k=0;k<=n;k++){
    const f=k/n
    const A=a+bend*f+.068*sin(f*6.65)
    const start=anchor.clone().add(arm(A,len*f,
      len*(f*reach+arc*sin(f*PI)-f*f*.158)+pick(-.001,.001)))
    points.push([start,thick*(1-.89*f),.053])
   }
   limb(points,9,.429)
   for(let k=2;k<=n;k++){
    const [root]=points[k],f=k/n
    const r=(.071-.038*t)*pick(.821,1.237)
    const base=pick(.702,.94)*(.481+.537*f+.168*t)
    const sag=pick(-.571,-.429)-.052*f+.219*t
    for(let m of [-1,1]){
     const azimuth=a+m*pick(.51,1.19)
     const off=arm(azimuth,r*pick(.11,.454),r*pick(-.133,.102))
     const elbow=root.clone().add(off)
     limb([[root,.00105],[elbow,.00048]],4,.218)
     twig(elbow,azimuth,pick(-.249,.384),r,r*pick(.579,.896),m*pick(-.323,.536),sag,base,k%3!==0)
     if(k>3&&level<10&&k%2===0){
      twig(elbow,azimuth+pick(-.377,.58),pick(-1.571,-.413),.844*r,r*pick(.335,.684),
       m*pick(.09,1.066),sag,base*pick(.797,1.21),false)
     }
    }
    if(k===n||k%2===1)twig(root,a+pick(-.319,.377),pick(.028,.362),r*1.326,.663*r,
     pick(-.606,.929),sag,base*1.149,true)
   }
  }
 }
 for(let j=0;j<13;j++){
  const y=.892+j*.006
  twig(stem(y),j*2.399,1.076+.134*j,.054,.024,.197*j,-.14,pick(.784,1.236),j%2===0)
 }
 const wood=near.geometry(),sprays=full.geometry()
 wood.farShell=far.geometry();sprays.farShell=small.geometry()
 wood.userData.distScale=.584;sprays.userData.distScale=.68
 return {wood,sprays}
}
export function conifers(kit,env){
 const bark=timber(kit,'针叶乔木 · 涂白','fir_tree_01_bark',true)
 const spec=[conifer(190913,.017,1.073),conifer(112811,-.066,.909)]
 const map=typeof document==='undefined'?null:tex('needles.webp',true)
 const mat=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.236,side:T.DoubleSide})
 mat.name='针叶乔木 · 小枝'
 leafLight(mat,kit,'fir')
 return function plant(x,z,h,w,shape,a,tint,y){
  const {wood,sprays}=spec[shape]
  const d=w*h
  kit.batch(wood,bark,x,y,z,d,h,d,a,null,'broad')
  kit.batch(sprays,mat,x,y,z,d,h,d,a,tint,'broad')
  env.ao(x,z,d*.537,d*.534,y+.011)
  env.ao(x,z,d*.122,d*.114,y+.013)
  env.reserve(x,z,d*.19)
  kit.obstacles.push({x,z,r:d*.0138,kind:'evergreen',crown:h})
 }
}
