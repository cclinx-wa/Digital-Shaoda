// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 6dfb3e376274cc95
// The swimming hall's original blue locker fronts are sized in gymfloor.js.
// Generate each as a physical steel compartment inside its occupied zone;
// the solid shell cut must not remove the locker backs. Absolute metres.
export const banks=[
 {id:'181',x:143.51,z:685.124,u:[0,-1],label:'西区',bench:[145.325,686.735]},
 {id:'182',x:163.283,z:683.366,u:[1,0],label:'东区',bench:[163.168,686.62]}
]
export function swimmingRooms(s,w){
 for(const bank of banks){
  if(!s.l.rooms.some(r=>r.number===bank.id))continue
  const {x,z,u,bench}=bank,g='NS-GYM-'+bank.id+'/lockers',v=[-u[1],u[0]]
  const pt=(a,y,b)=>[x+u[0]*a+v[0]*b,y,z+u[1]*a+v[1]*b]
  const box=(group,a,y,b,l,h,d,c,mat='metal')=>w.box('locker',pt(a,y,b),[l,h,d],u,c,mat,group)
  const iron=0x566574
  // Independent leaves and bays. A hit never removes both walls of lockers.
  for(let i=0;i<8;i++){
   const a=(i-3.5)*.417,key=g+'/'+i
   box(key,a,1.241,-.174,.418,2.142,.038,iron)
   box(key,a-.202,1.241,.016,.017,2.142,.357,iron)
   if(i===7)box(key,a+.202,1.241,.016,.017,2.142,.357,iron)
   box(key,a,.181,.021,.417,.063,.401,iron)
   box(key,a,2.302,.024,.417,.03,.412,0x8495a0)
   for(let j=0;j<4;j++){
    const y=.467+j*.521,leaf=key+'/'+j
    if(j>0)box(key,a,y-.261,.013,.406,.022,.348,iron)
    box(leaf,a,y,.218,.394,.499,.061,(i+j)%3?0x71929f:0x9cbdc6)
    box(leaf,a+.131,y+.04,.266,.034,.121,.058,0x293236)
    box(leaf,a-.111,y+.182,.266,.094,.035,.036,0xbca675)
    for(let k=0;k<3;k++)box(leaf,a,y-.169+k*.029,.251,.18,.011,.008,0x415869)
   }
  }
  const number=g+'/board'
  box(number,0,2.58,.132,1.427,.31,.053,0x234966)
  w.sign(pt(0,2.58,.164),v,1.398,.292,'更衣柜   '+bank.label+'  01–32',0x234966,0xeaf2f4,number)
  // Free-standing cedar seat clear of the centre aisle and sliding door.
  const [a,b]=bench,U=[1,0],seat='NS-GYM-'+bank.id+'/bench'
  for(let j=-1;j<=1;j++)w.box('bench',[a,.604,b+j*.148],[2.031,.061,.136],U,0xb0845c,'wood',seat)
  for(const k of [-1,1]){
   w.box('bench',[a+k*.731,.349,b],[.067,.438,.38],U,0x526471,'metal',seat)
   w.box('bench',[a+k*.731,.168,b],[.139,.035,.424],U,0x434f58,'metal',seat)
  }
  const cx=bank.id==='181'?145.23:162.98
  for(const dz of [-.968,.968]){
   const key=g+'/light'+dz
   w.box('lamp',[cx,4.055,685.11+dz],[1.523,.101,.31],U,0xced4d5,'metal',key)
   w.box('lamp',[cx,4.001,685.11+dz],[1.483,.018,.277],U,0xf4f9ff,'light',key)
  }
 }
}


// Four inferred access lanes begin at surveyed door handles under the
// stands and roof courts. Mount trim on the actual clear faces of the
// returns. Hang the directional signs from the slab above the door swing.
export function sportsDoors(s,w){
 // Two pairs of real glazed doors share a short, sheltered crossing.
 // The retained zone supplies its own tiled floor in emitLevel.
 if(s.entries.some(e=>e.covered&&e.sportGate)){
  const x=218.985,z=731.3675,y=s.l.y,A=[1,0]
  w.box('ceiling',[x,y+2.705,z],[2.608,.156,1.515],A,0x586365,'metal')
  for(const sign of [-1,1]){
   const a=x+sign*1.193
   w.box('wall',[a,y+.248,z],[.139,.496,1.345],A,0x9ba4a4,'concrete')
   w.box('window',[a,y+1.553,z],[1.306,2.114,.044],[0,1],0x93acb1,'glass')
   for(const h of [.51,1.163,2.58])w.box('rail',[a,y+h,z],[.096,.064,1.326],A,0x374447,'metal')
   for(const k of [-1,1])w.box('rail',[a,y+1.55,z+k*.613],[.113,2.169,.085],A,0x374447,'metal')
  }
 }
 const y=s.l.y,ceiling=s.l.top-y
 for(const e of s.entries){
  const along=e.v[0]
  if(!e.sportGate||!along||e.c[1]<752)continue
  const [x,z]=e.c,west=along>0,short=x<170
  const name=short?'训练区':'球类馆',exit=west?'西门':'东门'
  const id=s.id+'/lane/'+x,navy=short?0x135665:0x19456e,ink=0xf9faf8
  const base=(t,h,v=0)=>[x+t*along,y+h,z+v]
  const axis=[1,0],across=[0,1],length=short?6.57:7.85
  for(const sign of [-1,1]){
   const group=id+'-rail'+sign
   const strip=(h,dh,c)=>w.box('rail',base(.436+length*.5,h,1.104*sign),[length,dh,.031],axis,c,'metal',group)
   strip(.913,.164,navy)
   strip(1.037,.038,0xbda568)
   for(let k=0;k<3;k++)w.box('rail',base(1.02+k*.218,.912,1.085*sign),[.104,.107,.012],axis,0xf6f5ec,'metal',group)
  }
  for(const t of [1.26,length-.611]){
   const key=id+'-light'+t
   w.box('lamp',base(t,ceiling-.043),[.397,.087,1.653],axis,0x6e7a80,'metal',key)
   w.box('lamp',base(t,ceiling-.102),[.355,.032,1.576],axis,0xfff8e7,'light',key)
  }
  const key=id+'-sign',t=2.488
  for(const v of [-.647,.647])w.box('sign',base(t,(ceiling+3.086)*.5,v),[.027,ceiling-3.086,.029],axis,0x454b4e,'metal',key)
  w.box('sign',base(t,2.865),[1.84,.442,.086],across,navy,'metal',key)
  w.box('sign',base(t,2.654),[1.84,.023,.088],across,0xc8b067,'metal',key)
  w.sign(base(t-.045,2.872),[-along,0],1.58,.237,name+' · 1F',navy,ink,key)
  w.sign(base(t+.045,2.872),[along,0],1.595,.224,exit+'  出口 EXIT',navy,ink,key)
 }
}
