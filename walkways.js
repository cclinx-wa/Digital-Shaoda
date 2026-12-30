// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 10458508f31edf3c
// World positions of the existing Hexi galleries. Every segment starts
// and ends at the outside sample of a matching l.links[].code. The two
// at-grade entrance routes stay part of their respective buildings.
export const walkways=[]
export const galleryDecks=[]
for(const s of [-1,1]){
 const side=s<0?'west':'east',i=s<0?0:1
 const link=(group,n,y,type)=>'HX-'+group+'-'+(n+i)+'-'+y+'-'+type
 const lg=(n,level,type)=>link('LG',n,level,type)
 const x=s<0?22.85:193.15,branch=s<0?22.54:193.46
 const outer=[lg(2,2,'outer'),lg(6,2,'outer'),lg(4,2,'outer')]
 const elbow=[x,4.356,-255],access=[branch,4.356,-255]
 const low={id:'LG-'+side+'-outer',ends:outer,segments:[
  [outer[0],outer[1],[[x,4.356,-261.46],elbow,access]],
  [outer[1],outer[2],[access,elbow,[x,4.356,-247.54]]]
 ]}
 walkways.push(low)
 galleryDecks.push({s,kind:'outer',rows:[low],x:s<0?22.65:193.35,z0:-262.81,z1:-246.19,width:3.71})
 const mainX=108+s*33,wallX=s<0?73.54:142.46
 const rows=[2,3].map((level,j)=>{
  const y=j?8.596:4.356,a=lg(2,level,'centre'),b=lg(4,level,'centre')
  const deck={id:'LG-'+side+'-centre-'+level,ends:[a,b],segments:[
   [a,b,[[wallX,y,-269],[mainX,y,-269],[mainX,y,-240],[wallX,y,-240]]]
  ]}
  walkways.push(deck)
  return deck
 })
 // Finish just clear of the existing HX-LINK roof and fascia at -274.056.
 galleryDecks.push({s,kind:'centre',rows,x:mainX,z0:-273.748,z1:-233.984,width:5.021})
 const courtX=s<0?35.146:180.854,a=link('ZL',2,2,'court'),b=link('ZL',4,2,'court')
 const wet={id:'ZL-'+side,ends:[a,b],segments:[
  [a,b,[[courtX,4.334,-343.96],[courtX,4.52,-327.54]]]
 ]}
 walkways.push(wet)
 galleryDecks.push({s,kind:'court',rows:[wet],x:courtX,z0:-345.181,z1:-326.28,width:3.756})
}
