// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 8e9516b6c2002182
// Special furniture for the east library entrance and the high reading room.
// The original shell, timber roof, name, east stairs and glazing stay in place.
// The library was baked into a GLB, not emitted through kit.box. Match the
// actual glass rectangles in landmarks.py; exclude the name band, spandrels
// and transoms from all the masks so the original lettering is never cut.
export function libraryPanes(){
 const b={id:'HX-LIB-4'},parts=[]
 for(let i=0;i<16;i++)parts.push({pos:166-15.33+(i+.5)*30.66/16,w:1.824})
 // The six side leaves flanking the new central slider in landmarks.py
 // become glazed sidelights. Cut through the old fixed brass pulls as
 // well as the opaque backing, never through the original stone piers.
 const sides=[-3.5,-2.5,-1.5,1.5,2.5,3.5].map(i=>({pos:166+1.52*i,w:1.427}))
 const doorLights={b,s:1,c:0,edge:18.302,parts:sides,y:5.84,h:2.948}
 const upper=[[9.303,9.886],[10.139,13.395],[13.596,14.087]].map(([lo,hi])=>
  ({b,s:1,c:0,edge:30.4825,parts,y:(lo+hi)/2,h:hi-lo}))
 return [doorLights,...upper]
}

export function libraryRoom(s,w){
 if(s.b.id!=='HX-LIB-4'||s.room)return
 const room=s.l.rooms.find(r=>r.library)
 if(!room)return
 if(room.library==='lending')lending(w,room)
 if(room.library==='reading')reading(w,room)
}

// World X and local Z relative to the centreline of the original building.
// Every table, machine, case and sign has an independent repair group.
const axis=[1,0],teal=0x285154,ink=0x303d43,brass=0xb59664,oak=0xc9a073,
 walnut=0x875839,paper=0xf1eee3,ash=0xd1d8d3,light=0xfff4d8
const spines=[0x87504a,0x375367,0xc2b398,0x4c6c65,0xc3a16b,0xe7e2d2,0x525455,0x849aac]

function fittings(w,room){
 const floor=room.y??room.doorY
 const p=(x,y,z)=>[x,y+floor,z-166]
 const box=(g,x,y,z,a,b,d,c,m='wood',role='cabinet')=>w.box(role,p(x,y,z),[a,b,d],axis,c,m,g)
 const sign=(g,x,y,z,n,width,h,label,bg=teal,fg=paper)=>{
  const [dx,dz]=n
  w.box('sign',p(x,y,z),[width,h,.043],[dz,-dx],bg,'metal',g)
  w.sign(p(x+dx*.025,y,z+dz*.025),n,width-.038,h-.028,label,bg,fg,g)
 }
 const lamp=(g,x,z,width,drop,top)=>{
  const y=top-floor-drop
  if(drop>.1)for(const d of [-1,1])
   w.bar('lamp',p(x+d*width*.357,y,z),p(x+d*width*.357,top-floor,z),.011,ink,'metal',g)
  box(g,x,y,z,width,.086,.166,ink,'metal','lamp')
  box(g,x,y-.049,z,width-.046,.022,.128,light,'light','lamp')
 }
 const line=(g,label,x,y,z,a,b,d,c,m)=>box(g,x,y,z,a,b,d,c,m,label)
 function deskSeat(g,x,z,side){
  const seat=(a,b,c,d,e,h,t,m)=>line(g,'chair',x+a,b,z+side*c,d,e,h,t,m)
  for(const k of [-.192,.192]){
   seat(k,.212,.019,.035,.424,.372,ink,'metal')
   seat(k,.604,.197,.026,.401,.026,ink,'metal')
  }
  seat(0,.453,0,.471,.079,.464,teal,'fabric')
  seat(0,.766,.204,.471,.271,.048,oak,'wood')
 }
 const about=(g,x,y,z,title,description)=>w.action(g,p(x,y,z),title,description)
 return {box,sign,lamp,deskSeat,about}
}

function lending(w,room){
 const {box,sign,lamp,deskSeat,about}=fittings(w,room)
 const root=room.id+'/',desk=root+'desk'
 // A stone counter, timber reveals, brass kick and two return cupboards.
 box(desk,11.731,.462,1.723,3.624,.924,.655,walnut)
 box(desk,11.731,.945,1.723,3.764,.065,.781,paper,'ceramic')
 box(desk,11.731,.105,1.378,3.635,.088,.042,brass,'metal')
 for(let i=0;i<=30;i++)box(desk,9.991+i*.116,.531,1.372,.046,.751,.05,oak)
 for(const x of [9.997,13.465])box(desk,x,.463,2.406,.155,.926,.714,walnut)
 sign(desk,11.731,.59,1.313,[0,-1],1.49,.321,'图书馆服务台')
 about(desk,11.731,1.122,1.286,'查看图书馆服务台',
  '自助借还机就在对面。沿走廊向西可以找到楼梯，三楼的东侧阅览室面向校园。')
 for(const dx of [-.994,.994]){
  const x=11.731+dx,k=desk+'/screen'+dx
  box(k,x,.996,1.612,.259,.033,.166,ink,'metal')
  box(k,x,1.13,1.612,.055,.258,.043,ink,'metal')
  box(k,x,1.304,1.612,.578,.345,.04,ink,'plastic')
  box(k,x,1.304,1.635,.529,.297,.012,0x698d91,'plastic')
  box(k,x,.997,1.918,.426,.024,.152,ink,'plastic')
  deskSeat(root+'chair'+dx,x,2.42,1)
 }
 const sky=root+'guide'
 for(const x of [10.487,12.975])w.bar('sign',[x,6.94,-164.19],[x,8.137,-164.19],.012,ink,'metal',sky)
 sign(sky,11.731,2.725,1.81,[0,-1],2.69,.427,'图书馆服务厅')
 for(const x of [10.946,12.516]){
  const k=root+'reader'+x
  box(k,x,.763,-2.33,.796,1.526,.61,ash,'metal')
  box(k,x,.099,-2.295,.842,.194,.702,ink,'metal')
  box(k,x,1.563,-2.331,.826,.125,.638,teal,'metal')
  box(k,x,1.322,-2.016,.615,.372,.047,ink,'plastic')
  box(k,x,1.322,-1.987,.565,.327,.014,0x8bbabe,'light')
  sign(k,x,1.326,-1.97,[0,1],.491,.172,'自助借还',0x457377)
  box(k,x,1.015,-1.998,.154,.046,.077,ink,'plastic')
  box(k,x,1.015,-1.956,.093,.012,.012,0x95c58e,'light')
  box(k,x,.917,-1.929,.856,.046,.439,oak)
  box(k,x,.769,-2.006,.566,.085,.052,ink,'plastic')
  for(let j=0;j<4;j++)box(k,x,.338+j*.042,-2.015,.379,.013,.033,0x738077,'metal')
  about(k,x,1.322,-1.866,'查看自助借还机',
   '屏幕下方是读卡口，木托板用来放书。借还设备仅作场景展示。')
 }
 for(const x of [9.644,12.667,15.69])lamp(root+'lamp'+x,x,0,1.29,.08,8.138)
}

function reading(w,room){
 const {box,sign,lamp,deskSeat,about}=fittings(w,room),root=room.id+'/'
 const H=room.top-room.y
 // Clear sight lines along the central cross and towards the east curtain
 // wall. Pendants sit below the deep cornice, suspended from its beams.
 for(const side of [-1,1]){
  const spine=root+'beam'+side
  const x=24.27+side*3.14
  box(spine,x,H-.1,0,.21,.198,30.62,walnut)
  for(let j=0;j<6;j++)lamp(root+'pendant'+side+'/'+j,x,(j-2.5)*4.8,3.181,2.816,room.top-.199)
  const z=side*15.17,g=root+'return'+side
  box(g,23.91,1.3,z,11.992,2.6,.137,oak)
  box(g,23.91,2.641,z,12.028,.08,.194,walnut)
  for(let j=0;j<7;j++)box(g,18.21+1.9*j,1.3,z-side*.085,.063,2.6,.054,walnut)
  sign(g,23.91,1.81,z-side*.132,[0,-side],2.278,.39,'静阅区  '+(side>0?'B':'A'))
 }
 const door=root+'sign'
 sign(door,17.344,1.593,-1.73,[-1,0],1.111,.263,'310 阅览室')
 sign(door,17.656,2.92,0,[1,0],2.526,.429,'东侧阅览室  310')
 // Eight oak reading tables with fabric chairs and a frosted centre strip.
 for(const side of [-1,1])for(const dx of [-1,1])for(const row of [0,1]){
  const k=root+'table'+side+'/'+dx+'/'+row,x=24.27+dx*3.14,z=side*(4.42+row*5.33)
  const table=(u,y,v,a,b,d,c,m)=>box(k,x+u,y,z+v,a,b,d,c,m,'desk')
  table(0,.746,0,2.616,.056,1.346,oak)
  for(const u of [-1.186,1.186])table(u,.359,0,.07,.718,1.205,walnut)
  table(0,.932,0,2.266,.315,.028,0x8faeaa,'plastic')
  table(0,1.104,0,2.301,.036,.04,brass,'metal')
  for(const s of [-1,1]){
   for(const u of [-.636,.636])deskSeat(k+'/seat'+u+'/'+s,x+u,z+s*.929,s)
   const u=s*dx*.72
   table(u,.793,s*.355,.447,.033,.286,spines[row+(side+1)*2])
   table(u,.812,s*.355,.427,.015,.272,paper,'plastic')
   table(u,.821,s*.355,.017,.007,.271,0x927c65)
   table(u+.319,.783,s*.35,.017,.016,.156,ink,'plastic')
  }
  about(k,x-dx*1.256,.779,z,'查看阅览桌','四人阅览桌的两侧各有两个座位，中间的隔板挡住对面的视线。')
 }
 // Four wall cases, each with four rows of individually coloured spines.
 for(const end of [-1,1])for(const j of [0,1]){
  const z=end*(4.116+6.114*j),g=root+'case'+end+'/'+j
  const shelf=(x,y,v,d,h,a,c)=>box(g,x,y,z+v,d,h,a,c,'wood','shelf')
  shelf(17.811,.913,0,.042,1.826,1.674,walnut)
  for(const t of [-.817,.817])shelf(18.018,.917,t,.403,1.834,.04,oak)
  shelf(18.018,.094,0,.393,.188,1.604,walnut)
  for(let h=0;h<=4;h++){
   const y=.203+.409*h
   shelf(18.029,y,0,.449,.031,1.674,oak)
   if(h===4)continue
   for(let i=0;i<15;i++){
    const height=.221+((i*19+h*7+j*9)%13)*.009
    shelf(18.051,y+.016+height*.5,(i-7)*.096,.245,height,.091,spines[(i*3+2*h+j)%8])
   }
  }
  about(g,18.257,1.054,z,'查看开放书架','书架有四层，旁边是通往楼梯的出口。')
 }
}
