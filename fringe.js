// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c0268e9c110d3d52
// The detailed road surface should continue past the player's boundary.
// These are approach curves, not extra walkable districts. The two sides of
// a divided road share a centreline here. Coordinates use metres east, south.
import {survey} from './avenues.js'
import {Frame} from './outdoor.js'
import {limits,polygon} from './kit.js'
const {min,max,abs,hypot}=Math
// [campus alignment, end, background feature numbers, intermediate centres,
//  open lengths at junctions, side carrying a parapet]. The first point is
// taken directly from the end of the corresponding playable road.
const links=[
 ['X',-1,[507,508,518],[[-589.4,684.26],[-606,713],[-648.1,782.6],[-744.8,945.7],[-799.8,1029],[-839.8,1077]],[],1],
 ['CHENGNAN',0,[512,225,330],[[-586,-536.2],[-639,-581.8],[-691,-628],[-778,-699],[-807,-720]],[[2,57]]],
 ['CHENGNAN-E',-1,[513,484,485],[[699,783.27],[753.5,819.86],[872.1,877.71],[995.16,932.07]]],
 ['HC',0,[515,6,147],[[476.7,-879.42],[455,-898],[413.2,-940.66],[382,-971.5]]],
 ['HC',-1,[517,399,401],[[692.12,-112.92],[756,-15.15],[806,53.69],[851,101.15],[886,123.12],[945,145.29]],[[0,21]]],
 ['CC',-1,[516,462,481,480],[[710.91,422.94],[722.62,426.27],[845.69,448.14],[867.69,448.26]],[[24.4,52.9]]],
 ['CX3',-1,[514,127],[[-45.3,-893.17],[-22.31,-921.87]],[[9,27]],2],
 ['CX-W',0,[93],[[-586.2,-56.77],[-688.69,64.36]]],
 ['HCT',-1,[106],[[860.86,-346.31],[1068.47,-358.89]],[[96,121]]],
 ['HD-E',-1,[509],[[759.15,-780.49]]],
 ['XJ-S',0,[102],[[686.23,467.77],[705.04,422.61],[700,341.31],[670,270.89]],[[75.9,102.3]]],
 ['XJ-S',-1,[103],[[441,1286],[392,1434.5]]],
 ['HD-RIVER',0,[390],[[-7.95,-873.92],[-22.47,-899.15],[-58.67,-989.06],[-162.13,-1146.61]],[[24.19,59]],-1],
 ['SY',0,[510,9,148],[[-596.17,-521.32],[-622,-489.18],[-725.22,-368.62],[-890.98,-172.35]],[[12,64]]],
 ['SY-N',-1,[392],[[-367.7,-904],[-244,-1180.72]]],
 ['SY-W',-1,[227],[[-598.94,-881.28],[-624.11,-907.88],[-652.53,-930.77]]],
 ['NS-WEN',0,[82],[[-128.9,1215.39],[-146.6,1250.75],[-181.54,1514.89]]]
]
export function beyond(kit,map,env){
 if(!map.background)return
 const all=map.background,frame=new Frame(kit,0,0,0,env)
 const extents=[]
 const areas=[...all.water,...all.context].map(b=>[limits(b.poly),b.poly])
 function clear(x,z){
  if((kit.heightAt?.(x,z)||0)>.08)return false
  for(const [[l,t,r,b],poly] of areas){
   if(x<l-.4||x>r+.4||z<t-.4||z>b+.4)continue
   if(polygon(poly,x,z))return false
  }
  return true
 }
 const scene={trees:0,poles:0,length:0,ends:[]}
 const ids=new Set(all.roads.map(r=>r.id))
 for(let ix=0;ix<links.length;ix++){
  const [id,k,refs,tail,openings=[],rail=0]=links[ix]
  const origin=map.roads.find(q=>q.id==='CITY-'+id)
  if(!origin||refs.some(n=>!ids.has('BG-R'+n)))throw Error('Road reference changed: '+id)
  const begin=origin.points.at(k)
  const points=[begin,...tail]
  const A=survey(kit,{roads:[{...origin,points,type:'street'}]},env).get(id)
  const {w,lane,lanes,half,len,walk,bike,style,at,chain,band}=A
  const [x0,z0,x1,z1]=map.bounds
  if(points.some(([x,z])=>x>x0&&x<x1&&z>z0&&z<z1))throw Error('Approach intersects playable area: '+id)
  const W=w+bike,walkW=min(walk,3.92)
  extents.push({points,width:2*(W+walkW+1)})
  scene.ends.push({id:origin.id,end:k,metres:+len.toFixed(2),from:begin,source:refs.map(n=>'BG-R'+n)})
  scene.length+=len
  // A small tongue in the existing paving seals angled boundary joints.
  const root=A.segments[0].f
  const up=.025+ix*.00043
  root.tile('road',-.295,up,0,1.12,W*1.91)
  band('road',0,len,0,W*2+.09,up)
  const spans=[]
  let a=0
  for(let [l,h] of openings){
   if(l>a+.2)spans.push([a,l])
   a=h
  }
  if(len>a+.2)spans.push([a,len])
  const brushed=0xdadacf,bar=0x343b3e
  for(const [l,h] of spans){
   for(const side of [-1,1]){
    if(lanes){
     band(0xdda843,l,h,side*half,.108,.047+ix*.00027)
     if(w>4.2)band(brushed,l,h,side*(half+lanes*lane),.119,.051+ix*.00031)
     for(let i=1;i<lanes;i++){
      for(let u=l+1.1;u<h-.29;u+=8.92)
       band(brushed,u,min(u+3.88,h),side*(half+lane*i),.133,.058)
     }
    }
    if(!walkW)continue
    band('pave',l,h,side*(W+walkW*.5),walkW+.03,.037+ix*.00039)
    frame.curb(chain(l,h,side*(W+.085)),.21,.159,'granite',.107)
    if(walkW>=2.1)band(0xbc9c62,l,h,side*(W+walkW*.705),.288,.056)
    if(rail===side||rail===2){
     const strip=min(h,328),t=(W+walkW-.28)*side
     if(strip>l+.1){
      const edge=chain(l,strip,t)
      frame.curb(edge,.334,.245,'stone',.16)
      frame.curb(edge,.169,.138,0xd4d4cc,.88)
      frame.curb(edge,.134,.127,0xcacbc2,.544)
      for(let v=l;v<strip;v+=2.05){
       const p=at(v,t)
       p.box(0xd6d5c7,0,.559,0,.199,1.016,.209)
       p.box(0xd3d2c7,0,1.072,0,.234,.109,.254)
       if(v+1.6<strip)for(let j=1;j<=3;j++)p.box(0xd7d7ca,j*.51,.591,0,.072,.618,.079)
      }
     }
    }
    if(walkW>1.8||walkW>1.12&&rail!==side){
     for(let v=l+5.88+side*1.82,j=0;v<min(h-2,319);v+=11.3,j++){
      const p=at(v,side*(W+(walkW<1.81?2.52:1.04)))
      if(v<14&&k===0||!clear(p.x,p.z))continue
      if(j%4===1){
       const height=lanes>1?8.83:6.67
       p.cyl(bar,0,height*.5,0,.067,.124,height,7)
       p.cyl(0x4b5252,0,.372,0,.191,.194,.741,7)
       p.beam(bar,[0,height-.4,0],[0,height,-side*2.1],.09,.08)
       p.box(0x3f4647,0,height,-side*2.221,.372,.187,1.04)
       p.box(env.glowMat,0,height-.098,-side*2.247,.31,.081,.84)
       const [x,z]=p.p(0,-side*2.247)
       kit.lamps.push(x,height-.114,z)
       scene.poles++
      }else{
       const rise=(id==='X'?4.2:6.9)+.961*Math.sin(v*1.31+side*293)
       env.scenicTree(id==='X'||j%3===2?0:1,p.x,p.z,rise,0xb1cba3,v*2.497,.042)
       p.tile(0x584d37,0,.067,0,1.427,1.392)
       p.ao(0,0,5.57,3.48,.074)
       scene.trees++
      }
     }
    }
   }
   if(lanes&&walkW>1.62){
    for(const [left,right] of openings){
     let v=abs(h-left)<.02?h-2.95:abs(l-right)<.02?l+2.95:-1
     if(v<l+2.1||v>h-2.1)continue
     const place=at(v)
     for(let i=-Math.floor((w-.5)/1.076);i<=Math.floor((w-.5)/1.076);i++)
      if(abs(i)*1.076>half+.24)place.tile(brushed,0,.072,i*1.076,3.76,.472)
     for(let k of [-1,1]){
      place.tile(brushed,k*2.819,.073,k*(w+half)/2,.178,w-half-.193)
     }
    }
   }
   if(style==='bar'||style==='beam'){
    const strip=min(h,262)
    if(strip>l+.4){
     const spine=chain(l,strip,0)
     frame.curb(spine,.128,.133,bar,.89)
     frame.curb(spine,.113,.122,bar,.34)
     for(let v=l+.47;v<strip;v+=2.94){
      const p=at(v)
      p.box(bar,0,.497,0,.13,1.021,.126)
      p.box(0xf3d286,0,.887,0,.152,.114,.14)
     }
    }
   }
  }
 }
 // The outer trees use this mask. Navigation and traffic remain on their
 // own alignments inside map.bounds, so there is no change to the walk grid.
 map.approaches=extents
 scene.length=+scene.length.toFixed(2)
 env.approaches=scene
 console.info('Approaches',scene.ends.length,scene.length,scene.trees,scene.poles)
}

