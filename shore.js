// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | e47deb0b7754e02c
// Yangming Lake. The long waterside deck appears in the university's
// spring photograph. Woodwork, lighting and dimensions are indicative.
import * as T from './three.module.js'
const {cos,sin,atan2,hypot,min,max,round,PI}=Math
const timber=new Map()
// Mitres catch a moving line of sun on each edge. Three local grain
// directions are sufficient for the transverse boards, rails and posts.
function profile(kind){
 if(timber.has(kind))return timber.get(kind)
 const plank=kind==='plank',upright=kind==='post'
 const pos=[],uv=[],ix=[]
 const k=plank?.034:.068,h=plank?.084:.061
 const corners=[[-.5,-.5+h],[-.5+k,-.5],[.5-k,-.5],[.5,-.5+h],[.5,.5-h],[.5-k,.5],[-.5+k,.5],[-.5,.5-h]]
 function vert([x,y],z,u,v){
  if(plank)pos.push(x,y,z)
  else if(upright)pos.push(y,z,x)
  else pos.push(z,x,y)
  uv.push(u,v)
 }
 let run=0
 for(let i=0;i<8;i++){
  const a=corners[i],b=corners[(i+1)%8],j=pos.length/3
  const stride=hypot((b[0]-a[0])*(plank?.189:.104),(b[1]-a[1])*(plank?.067:.101))
  for(const d of [-.5,.5]){
   vert(a,d,run,d*(plank?2.45:upright?.77:1.23))
   vert(b,d,run+stride,d*(plank?2.45:upright?.77:1.23))
  }
  ix.push(j,j+1,j+2,j+2,j+1,j+3)
  run+=stride
 }
 for(const z of [-.5,.5]){
  const j=pos.length/3
  for(let i=0;i<8;i++){
   const p=corners[z<0?7-i:i];vert(p,z,.16*p[0],.12*p[1])
   if(i>=2)ix.push(j,j+i-1,j+i)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 g.farShell=new T.BoxGeometry();g.userData.distScale=.517
 timber.set(kind,g)
 return g
}
const tones=[0xf1decc,0xfff2e8,0xd4bda7,0xebd4c6,0xffedde,0xffe8d8,0xe7cdc0,0xe6d7ce]
const brace=new T.BoxGeometry(),bolt=new T.CylinderGeometry(.5,.5,1,6)
export function timberDeck(l,w,road,kit,glow){
 const {grounds,batch,detail}=kit,L=l.L
 const main=road.id==='NS-YM-DECK',north=road.id==='NS-YM-N'
 const radius=w*.5-.16
 const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
 function height(t){
  const d=max(0,min(L,t))
  return .077+(main?.68*smooth(min(d,L-d)/6.7):(.91+(north?.11:0))*sin(PI*d/L))
 }
 grounds.push({poly:[l.at(0,-w/2),l.at(L,-w/2),l.at(L,w/2),l.at(0,w/2)],
   height:(x,z)=>height((x-l.x)*l.u+(z-l.z)*l.v),kind:'pier',id:road.id})
 const post=profile('post'),rail=profile('rail'),board=profile('plank')
 function piece(g,m,t,v,y,x,h,z,tint=null,tilt=0,tag=''){
  const [a,b]=l.at(t,v)
  batch(g,m,a,y,b,x,h,z,l.a,tint,tag,tilt)
 }
 function beam(g,m,a,b,v,dy,h,z,tint=null,gap=.008,tag=''){
  const A=height(a),B=height(b),pitch=atan2(B-A,b-a),len=hypot(b-a,B-A)
  piece(g,m,(a+b)*.5,v,(A+B)*.5+dy,len+gap,h,z,tint,pitch,tag)
 }
 const n=round(L/.172)
 for(let i=0;i<n;i++){
  const a=L*i/n,b=L*(i+1)/n
  beam(board,'teak',a,b,0,-.034,.068,w-.035,tones[(i+Math.floor(81.9*sin(5.96*i))+88)%8],-.0046)
  if(i%2===0){
   detail(true)
   for(const side of [-1,1])piece(bolt,'metal',(a+b)/2,side*(radius-.165),height((a+b)/2)+.0005,.022,.003,.022,null,0,'noshadow')
   detail(false)
  }
 }
 const count=main?44:14
 for(let i=0;i<count;i++){
  const a=L*i/count,b=L*(i+1)/count
  beam(brace,0x493930,a,b,0,-.121,.125,w-.18)
  for(let side of [-1,1]){
   const v=side*radius
   beam(rail,'teak',a,b,side*(w*.5-.055),-.134,.137,.119,0xae9383)
   beam(brace,'basalt',a,b,v,-.218,.115,.152)
   beam(rail,'teak',a,b,v,1.058,.091,.158,0xffecd4)
   beam(rail,'teak',a,b,v,.895,.078,.093,0xe8cbb4)
   beam(rail,'teak',a,b,v,.203,.081,.106,0xe3c9ae)
   const spokes=main?11:9
   for(let j=1;j<spokes;j++){
    const t=a+(b-a)*j/spokes
    piece(brace,'teak',t,v,height(t)+.543,.052,.686,.049,j%2?0xefdbc4:0xe2c4a9)
   }
   for(const t of i===count-1?[a,b]:[a]){
    const base=height(t),end=t===0||t===L
    piece(post,'teak',t,v,base+.595,.147,1.19,.147,end?0xe6c6a5:0xf6dfc3)
    piece(brace,0x493a33,t,v,base+.108,.169,.218,.174)
    piece(brace,0x784f36,t,v,base+1.172,.203,.054,.204)
    piece(brace,'teak',t,v,base+1.21,.172,.035,.174,0xffecd7)
    if(end||main&&i%6===4){
     piece(brace,0x473c35,t,v,base+1.242,.154,.037,.158)
     piece(brace,glow,t,v,base+1.317,.123,.116,.123)
     piece(brace,0x35312a,t,v,base+1.392,.184,.045,.183)
     piece(brace,0x514437,t,v,base+1.426,.141,.035,.146)
    }
   }
   // Piles, steel shoes and a stone crosshead. Extend to just below the waterline.
   if(i%2===1){
    const ht=height(a)
    if(side===1)piece(brace,'stone',a,0,ht-.325,.374,.236,w-.05)
    const v0=v*.88
    piece(brace,'granite',a,v0,(ht-.73)*.5,.307,ht+.15,.31)
    piece(brace,0x4d4540,a,v0,ht-.454,.346,.096,.346)
   }
  }
 }
}

