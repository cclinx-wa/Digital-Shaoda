// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | cb2dd08de7643f33
// Resolve the usable strip of desktop once, when reserving a chair.
// Coordinates here are right, forward and up in metres from its worktop.
const {sin,cos,abs,min,max}=Math
export function accessories(parts,q){
 const boxes=[],s=sin(q.a),c=cos(q.a),top=q.work.top
 for(const part of parts){
  if(part.y0>top+.332||part.y1<top+.002||part.y0<top-.106||part.removed)continue
  const x=(part.x-q.x)*c-(part.z-q.z)*s,f=-(part.z-q.z)*c-(part.x-q.x)*s
  if(f<-.19||f>.98)continue
  const u=abs(part.ux*c-part.uz*s),v=abs(part.ux*s+part.uz*c)
  const w=(u*part.w+v*part.d)*.5,d=(v*part.w+u*part.d)*.5
  if(abs(x)-w>.431||f-d>.595||f+d<0)continue
  boxes.push([x-w,x+w,f-d,f+d,part.y0-top,part.y1-top])
 }
 return boxes
}
export function workHands(gap,shift,objects){
 const edge=gap-shift
 const boxes=objects.filter(b=>b[2]<shift+.585&&b[0]<.387&&b[1]>-.387)
 if(!boxes.length)return null
 // Each candidate has a wrist envelope and a narrower landing strip
 // under the fingertips. Prefer bare wood or a low, supported key row.
 // A bottle or a screen costs much more than drawing the elbow in.
 function palm(side){
  let best=null,cost=1e6
  for(const span of [.159,.178,.201,.131,.121,.237,.266]){
   for(const reach of [.27,.247,.226,.205,.184,.172,.163,.151,.142,.121,.105,.085]){
    const x=-side*span,z=shift+reach
    let lift=0,support=0
    for(const [l,r,near,far,lo,hi] of boxes){
     if(x-(x>0 ? .109 : .068)>=r||x+(x<0 ? .109 : .068)<=l||z+.214<=near||z-.041>=far||lo>.141)continue
     lift=max(lift,hi)
     if(x-.062<r&&x+.062>l&&z+.105<far&&z+.144>near)support=max(support,hi)
    }
    const margin=max(0,edge+.013-reach-.139)
    const score=abs(span-.159)*1.08+abs(reach-.27)+margin*13+lift*4.51+(lift-support)*32+max(0,lift-.058)*24
    if(score<cost){cost=score;best={span,reach,lift:min(lift,.114)}}
   }
  }
  return best
 }
 // The open book needs the whole middle span. Keep it close to the
 // reader near upright parts, and raise it over flat books or a keyboard.
 let limit=.357,rise=0,raised=0
 for(const [l,r,near,far,lo,hi] of boxes){
  if(l>.213||r<-.213||near-shift>.507)continue
  if(hi>.088&&lo<.263){
   // Lift above drinking cups and lamps on a crowded table, preserving
   // elbow room. Taller screens and microscope arms still cap reach.
   if(near-shift>=.46||hi>.272)limit=min(limit,max(.269,near-shift-.133))
   else raised=max(raised,hi)
  }
  if(near-shift<.471&&hi<=.088)rise=max(rise,hi)
 }
 return {left:palm(1),right:palm(-1),reach:limit,rise:max(rise,raised*.79),raised}
}
