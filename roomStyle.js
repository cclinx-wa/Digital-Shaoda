// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c8a18090859e01c0
// Furnishings for inferred rooms. Positions are in metres, in the same stream
// as the shell, the query shapes and the temporary damage records.
// No scene, textures, timers or random state are owned by this module.
export const roomTitles = Object.freeze({
  classroom:'教室', lab:'实验室', office:'办公室', dorm:'学生宿舍',
  reading:'阅览室', studio:'画室', music:'琴房', gallery:'展厅',
  meeting:'会议室', dining:'餐厅', sport:'活动室', service:'服务室',
  storage:'储藏室', lounge:'休息室', washroom:'洗手间', guest:'客房', computer:'机房'
})
export const roomGlyphs = [...new Set(' 0123456789-ABCDEFGHIJKLMNOPQRSTUVWXYZ'+
  Object.values(roomTitles).join('')+'校园学习交流作品展示资料档案阅览服务保管取餐茶水回收值班室闪亮的时光语言泵供控制文印便利店设备间通风共享工作室书图东借还自助机咨询通高静区馆台侧接待社区阅读西塔检修')].join('')

const ink=0x30393d, steel=0x79858a, silver=0xb1b9b7, chalk=0xedece3, enamel=0xd5dcda
const walnut=0x80553d, brass=0xb79761, oak=0xc69b70, paper=0xf0eddd, glass=0x95b7b7
const sides=[-1,1]
const {min,max,floor,abs}=Math
// Wood, textile, contrasting textile, accent, and identification plate.
const palettes=[
  [0xd1af87,0x6f8c82,0xc3cfc3,0xb3663e,0x255954],
  [0xb98b62,0x49667d,0xb6c9ce,0xc08841,0x244b6c],
  [0xd8b98b,0x88655e,0xd7c6b8,0x4b7e85,0x744331],
  [0xc79e76,0x587878,0xb6cdc6,0xad673d,0x285461],
  [0xc5a787,0x7f8465,0xcdcfb1,0xb77f57,0x475d48],
  [0xb98a69,0x786674,0xd1c0be,0x46858a,0x624958]
]
const covers=[0x405971,0x934c37,0x52716a,0xc8ab75,0xd1d4c9,0x714c50,0x52788a]
function hash(text){
  let h=2166136261
  for(let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),16777619)
  h=Math.imul(h^(h>>>16),0x7feb352d)
  return (h^(h>>>15))>>>0
}
function dotOffset(a,b,u){return (a[0]-b[0])*u[0]+(a[1]-b[1])*u[1]}
// One-sided wings can turn back into the corridor immediately beside a
// doorway. Prefer the other jamb if the plaque would hit its return wall.
// On radial wings, leave a small bracket allowance behind wall fittings.
function mounts(level,room){
  const {u,v,c,door}=room
  const clear={1:true,'-1':true},stand={1:0,'-1':0}
  // A raised entrance shares two joined skins. Their outer face is
  // 135.5 mm off the door centre instead of the usual 70 mm.
  // The original Yangming pump houses have a 189 mm wall instead of
  // 150 mm. Their plaques sit outside the retained wall, clear of its skin.
  const roof=room.label==='水泵房' ? .108 : .089
  const offset=room.stairEntry ? .1495 : room.pump ? roof : .084
  const x=door[0]-offset*v[0],z=door[1]-offset*v[1]
  for(const other of level.rooms||[]){
    if(other.id===room.id||other.native)continue
    const d=dotOffset(other.c,c,u),e=dotOffset(other.c,c,v)
    const rw=other.w*.5+.14,rd=other.d*.5+.14
    if(abs(d)>room.w*.5+rw+rd||abs(e)>room.d*.5+rw+rd+.3)continue
    const a=abs(u[0]*other.u[0]+u[1]*other.u[1]),b=abs(u[0]*other.v[0]+u[1]*other.v[1])
    if(a>.7&&b>.015&&abs(e)<room.d*.5+rd){
      const extra=room.w*.5+a*rw+b*rd-abs(d)
      if(extra>.001)stand[d>=0?1:-1]=.028
    }
    for(const s of sides)if(clear[s]){
      const dx=x+s*1.08*u[0]-other.c[0],dz=z+s*1.08*u[1]-other.c[1]
      if(abs(dx*other.u[0]+dz*other.u[1])<rw+.238*a+.023*b&&
         abs(dx*other.v[0]+dz*other.v[1])<rd+.238*b+.023*a)clear[s]=false
    }
  }
  for(const zone of level.zones||[level]){
    const ring=zone.outline
    if(!ring?.length)continue
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[A,B]=ring[(i+1)%ring.length]
      const dx=A-a,dz=B-b,ll=dx*dx+dz*dz
      for(const s of sides)if(clear[s]){
        const X=x+s*1.08*u[0]-a,Z=z+s*1.08*u[1]-b
        const f=max(0,min(1,(X*dx+Z*dz)/(ll||1)))
        if((X-f*dx)**2+(Z-f*dz)**2<.39**2)clear[s]=false
      }
    }
  }
  const entry=dotOffset(door,c,u)
  // A side-entry room may have less than a plaque's width at the return.
  // Use the long jamb before considering neighbors across the corridor.
  if(abs(entry)+1.317>room.w*.5&&abs(entry)>.021)return {stand,offset,mark:-Math.sign(entry)}
  return {stand,offset,mark:clear[1]||!clear[-1]?1:-1}
}
function fixtureFrames(c,u,v,base,id,plate,out){
  let serial=0,hasAction=false

  // A frame's positive depth runs away from the observer. Its right axis
  // is recomputed so that key order and handed items survive mirrored wings.
  function frame(cx,cz,wall=0,entryWall=false){
    const f=entryWall?[-v[0],-v[1]]:wall?[u[0]*wall,u[1]*wall]:v
    const right=[-f[1],f[0]],normal=[-f[0],-f[1]]
    const ox=c[0]+cx*u[0]+cz*v[0],oz=c[1]+cx*u[1]+cz*v[1]
    function p(x,y,z){return [ox+right[0]*x+f[0]*z,base+y,oz+right[1]*x+f[1]*z]}
    function item(role,parent=''){
      const group=(parent||id)+'/'+role+(++serial)
      return {
        group,
        child(kind='prop'){return item(kind,group)},
        b(color,x,y,z,w,h,d,mat='wood'){out.box(role,p(x,y,z),[w,h,d],right,color,mat,group)},
        c(color,x,y,z,r,h,mat='metal'){out.cylinder(role,p(x,y,z),r,h,color,mat,group)},
        r(color,x,y,z,X,Y,Z,r=.014,mat='metal'){out.bar(role,p(x,y,z),p(X,Y,Z),r,color,mat,group)},
        label(x,y,z,w,h,text,bg=plate,fg=chalk){out.sign(p(x,y,z),normal,w,h,text,bg,fg,group)},
        about(x,y,z,title,description){
          if(hasAction||!out.action)return
          out.action(group,p(x,y,z),title,description)
          hasAction=true
        }
      }
    }
    return {item}
  }
  return frame
}
// Measured side-wall glazing in the campus floor plans. The three fields
// are teaching direction (0 keeps the original seating), notice position
// and indoor unit position. Metres run from the room centre toward its
// outer wall. 'entry' selects the solid return/lintel beside the corridor.
// The audit in review checks these against the emitted panes, not a texture.
const daylightMounts={
  'HD-ART-1-102':[0,null,1.8795],
  'HD-ART-1-105':[0,null,1.8795],
  'HD-ART-1-107':[0,null,1.8785],
  'HD-ART-2-122':[0,null,'entry'],
  'HD-ART-2-218':[0,null,-2.8498],
  'HD-ART-2-422':[0,null,'entry'],
  'HD-ART-3-103':[0,null,3.3105],
  'HD-ART-3-105':[0,null,3.3105],
  'HD-ART-3-201':[0,null,3.3105],
  'HD-ART-3-203':[0,null,3.3105],
  'HD-ART-4-225':[0,null,'entry'],
  'HD-ART-4-306':[0,null,0.7589],
  'HD-ART-4-314':[0,null,-2.8498],
  'HD-ART-4-325':[0,null,'entry'],
  'HD-ART-4-417':[0,null,'entry'],
  'HD-ART-5-219':[0,null,'entry'],
  'HD-ART-5-319':[0,null,'entry'],
  'HD-ART-5-406':[0,null,'entry'],
  'HD-ART-5-410':[0,null,'entry'],
  'HD-ART-5-425':[0,null,'entry'],
  'HD-ART-5-510':[0,null,'entry'],
  'HD-ART-5-519':[0,null,'entry'],
  'HD-ART-5-525':[0,null,'entry'],
  'HD-INT-1-105':[-1,'entry','entry'],
  'HD-INT-1-111':[0,'entry','entry'],
  'HD-INT-1-112':[-1,'entry','entry'],
  'HD-INT-1-118':[0,'entry','entry'],
  'HD-INT-1-127':[0,null,'entry'],
  'HD-INT-1-203':[0,'entry','entry'],
  'HD-INT-1-205':[-1,'entry','entry'],
  'HD-INT-1-211':[0,null,'entry'],
  'HD-INT-1-215':[0,null,'entry'],
  'HD-INT-1-223':[0,null,'entry'],
  'HD-OLD1-101':[0,null,'entry'],
  'HD-OLD1-106':[0,null,'entry'],
  'HD-OLD1-208':[0,'entry','entry'],
  'HD-OLD1-301':[0,null,'entry'],
  'HD-OLD1-306':[0,null,-1.355],
  'HD-OLD1-316':[0,null,-1.515],
  'HD-OLD1-404':[0,null,-1.515],
  'HD-OLD1-405':[0,null,-1.355],
  'HD-OLD2-206':[0,null,-0.8551],
  'HD-OLD2-311':[0,null,-0.6694],
  'HD-OLD2-406':[1,null,-0.8551],
  'HD-OLD2-411':[0,null,-0.6694],
  'HD-OLD3-107':[1,null,null],
  'HD-OLD3-207':[1,null,-0.8564],
  'HD-OLD3-307':[0,null,-0.8564],
  'HD-OLD3-407':[0,null,-0.8564],
  'HD-OLD4-108':[0,null,-1.456],
  'HD-OLD4-310':[0,null,-2.905],
  'HD-OLD5-205':[0,null,-0.5952],
  'HD-OLD5-305':[-1,null,-0.5952],
  'HD-OLD5-405':[0,null,-0.5952],
  'HD-OLD6-111':[-1,0.1781,null],
  'HD-OLD6-206':[1,null,null],
  'HD-OLD6-311':[-1,0.1781,null],
  'HX-FOOD-305':[-1,'entry','entry'],
  'HX-GEO-207':[0,null,-0.0409],
  'HX-GEO-409':[0,null,-0.9033],
  'HX-GEO-508':[0,null,-0.903],
  'HX-INT-1-106':[-1,'entry','entry'],
  'HX-INT-1-114':[0,'entry','entry'],
  'HX-INT-1-206':[-1,'entry','entry'],
  'HX-INT-1-306':[0,'entry','entry'],
  'HX-INT-1-324':[-1,'entry','entry'],
  'HX-INT-1-406':[0,'entry','entry'],
  'HX-INT-1-422':[0,'entry','entry'],
  'HX-INT-1-424':[0,'entry','entry'],
  'HX-INT-1-506':[0,'entry',null],
  'HX-INT-1-522':[0,'entry',null],
  'HX-INT-1-524':[-1,'entry',null],
  'HX-INT-2-110':[1,'entry','entry'],
  'HX-INT-2-115':[0,'entry','entry'],
  'HX-INT-2-119':[1,'entry','entry'],
  'HX-INT-2-202':[1,'entry','entry'],
  'HX-INT-2-207':[-1,'entry','entry'],
  'HX-INT-2-222':[1,'entry','entry'],
  'HX-INT-2-401':[0,null,'entry'],
  'HX-INT-2-424':[0,null,'entry'],
  'HX-INT-2-501':[0,null,'entry'],
  'HX-INT-2-524':[0,null,'entry'],
  'HX-INT-3-108':[0,'entry','entry'],
  'HX-INT-4-106':[-1,'entry','entry'],
  'HX-INT-4-206':[-1,'entry','entry'],
  'HX-INT-4-214':[0,'entry','entry'],
  'HX-INT-4-306':[-1,'entry','entry'],
  'HX-INT-4-406':[-1,'entry','entry'],
  'HX-INT-4-506':[0,'entry','entry'],
  'HX-INT-5-107':[0,null,-0.5631],
  'HX-INT-5-207':[0,null,'entry'],
  'HX-INT-5-215':[0,null,'entry'],
  'HX-KX-101':[1,'entry','entry'],
  'HX-KX-104':[0,null,'entry'],
  'HX-KX-107':[0,null,'entry'],
  'HX-KX-201':[1,'entry','entry'],
  'HX-KX-301':[0,'entry','entry'],
  'HX-KX-304':[0,null,'entry'],
  'HX-LG-1-105':[-1,'entry','entry'],
  'HX-LG-1-106':[0,'entry','entry'],
  'HX-LG-1-111':[-1,'entry','entry'],
  'HX-LG-1-205':[-1,'entry','entry'],
  'HX-LG-1-206':[0,'entry','entry'],
  'HX-LG-1-305':[0,'entry','entry'],
  'HX-LG-1-311':[0,'entry','entry'],
  'HX-LG-1-405':[-1,'entry','entry'],
  'HX-LG-1-406':[1,'entry','entry'],
  'HX-LG-1-411':[0,null,'entry'],
  'HX-LG-2-111':[-1,null,-0.586],
  'HX-LG-2-306':[0,null,'entry'],
  'HX-LG-2-406':[0,'entry','entry'],
  'HX-LG-3-105':[0,'entry','entry'],
  'HX-LG-3-111':[0,'entry','entry'],
  'HX-LG-3-305':[-1,'entry','entry'],
  'HX-LG-3-311':[-1,'entry','entry'],
  'HX-LG-3-405':[-1,'entry','entry'],
  'HX-LG-4-106':[0,null,'entry'],
  'HX-LG-4-111':[0,null,-0.585],
  'HX-LG-4-306':[0,null,'entry'],
  'HX-LG-4-406':[1,'entry','entry'],
  'HX-LG-5-105':[-1,'entry','entry'],
  'HX-LG-5-106':[0,null,-0.585],
  'HX-LG-5-111':[0,'entry','entry'],
  'HX-LG-5-305':[0,'entry','entry'],
  'HX-LG-5-311':[0,'entry','entry'],
  'HX-LG-5-405':[0,'entry','entry'],
  'HX-LG-5-406':[1,null,-0.585],
  'HX-LG-6-101':[-1,'entry','entry'],
  'HX-LG-6-102':[1,'entry','entry'],
  'HX-LG-6-103':[0,null,'entry'],
  'HX-LG-6-202':[1,'entry','entry'],
  'HX-LG-7-101':[1,'entry','entry'],
  'HX-LG-7-102':[1,'entry','entry'],
  'HX-LG-7-103':[0,null,'entry'],
  'HX-LG-7-203':[-1,'entry','entry'],
  'HX-OLD-1-216':[0,'entry','entry'],
  'HX-OLD-1-316':[0,'entry','entry'],
  'HX-OLD-2-119':[0,'entry','entry'],
  'HX-OLD-2-309':[0,'entry','entry'],
  'HX-OLD-2-310':[0,'entry',null],
  'HX-OLD-2-409':[0,'entry','entry'],
  'HX-OLD-2-510':[0,'entry',null],
  'HX-SERVICE-104':[0,-0.3261,null],
  'HX-TC-105':[0,'entry','entry'],
  'HX-TC-111':[-1,'entry','entry'],
  'HX-TC-205':[-1,'entry','entry'],
  'HX-TC-206':[0,'entry','entry'],
  'HX-ZL-2-101':[1,'entry','entry'],
  'HX-ZL-2-201':[0,'entry','entry'],
  'HX-ZL-2-204':[0,null,'entry'],
  'HX-ZL-2-301':[0,'entry','entry'],
  'HX-ZL-2-304':[0,null,'entry'],
  'HX-ZL-2-401':[1,'entry','entry'],
  'HX-ZL-2-404':[0,null,'entry'],
  'HX-ZL-2-501':[1,'entry','entry'],
  'HX-ZL-3-111':[-1,'entry','entry'],
  'HX-ZL-3-205':[0,null,'entry'],
  'HX-ZL-3-211':[0,'entry','entry'],
  'HX-ZL-3-305':[0,null,'entry'],
  'HX-ZL-3-311':[0,'entry','entry'],
  'HX-ZL-3-411':[-1,'entry','entry'],
  'HX-ZL-3-511':[0,'entry','entry'],
  'HX-ZL-4-101':[1,'entry','entry'],
  'HX-ZL-4-305':[0,null,'entry'],
  'HX-ZL-4-306':[0,'entry','entry'],
  'HX-ZL-4-311':[-1,'entry','entry'],
  'HX-ZL-4-405':[0,null,'entry'],
  'HX-ZL-4-406':[1,'entry','entry'],
  'HX-ZL-4-411':[-1,'entry','entry'],
  'HX-ZL-4-506':[0,'entry','entry'],
  'HX-ZL-4-511':[-1,'entry','entry'],
  'HX-ZL-5-104':[0,null,'entry'],
  'HX-ZL-5-204':[0,null,'entry'],
  'HX-ZL-5-301':[1,'entry','entry'],
  'HX-ZL-5-305':[0,null,'entry'],
  'HX-ZL-5-306':[0,'entry','entry'],
  'HX-ZL-5-311':[-1,'entry','entry'],
  'HX-ZL-5-401':[0,'entry','entry'],
  'HX-ZL-5-405':[0,null,'entry'],
  'HX-ZL-5-406':[1,'entry','entry'],
  'HX-ZL-5-411':[0,'entry','entry'],
  'HX-ZL-5-501':[1,'entry','entry'],
  'HX-ZL-5-505':[0,null,'entry'],
  'HX-ZL-5-506':[1,'entry','entry'],
  'HX-ZL-5-511':[-1,'entry','entry'],
  'HX-ZL-6-101':[0,'entry','entry'],
  'HX-ZL-6-201':[0,'entry','entry'],
  'HX-ZL-7-101':[0,'entry','entry'],
  'HX-ZL-7-201':[0,'entry','entry'],
  'HX-ZL-7-401':[1,null,null],
  'HX-ZL-7-501':[1,null,null],
  'NS-A1-105':[-1,null,-0.0905],
  'NS-A1-106':[0,null,-0.0905],
  'NS-A1-111':[-1,-1.0193,null],
  'NS-A1-205':[-1,null,-0.0905],
  'NS-A1-206':[1,null,-0.0905],
  'NS-A1-211':[0,-1.0193,null],
  'NS-A1-305':[-1,null,-0.0905],
  'NS-A1-306':[0,null,-0.0905],
  'NS-A1-311':[0,-1.0193,null],
  'NS-A1-405':[-1,null,-0.0905],
  'NS-A1-406':[0,null,-0.0905],
  'NS-A1-505':[0,null,-0.0905],
  'NS-A1-506':[1,null,-0.0905],
  'NS-A1-511':[-1,-1.0193,null],
  'NS-A2-106':[0,null,-0.1958],
  'NS-A2-111':[0,-0.9463,null],
  'NS-A2-206':[1,null,-0.1953],
  'NS-A2-211':[0,-0.9463,null],
  'NS-A2-306':[0,null,-0.1958],
  'NS-A2-311':[-1,-0.9463,null],
  'NS-A2-406':[0,null,-0.1958],
  'NS-A2-506':[1,null,-0.1958],
  'NS-A2-511':[-1,-0.9463,null],
  'NS-A3-106':[0,null,0.2033],
  'NS-A3-205':[-1,'entry',-0.9102],
  'NS-A3-206':[0,0.4513,0.2033],
  'NS-A3-305':[0,'entry',-0.9102],
  'NS-A3-405':[0,'entry',-0.9102],
  'NS-A3-406':[1,0.4513,0.2033],
  'NS-A3-505':[0,null,-0.9102],
  'NS-A3-506':[0,null,0.2033],
  'NS-A4-104':[0,-0.6084,null],
  'NS-A4-109':[0,-1.6682,-1.4202],
  'NS-A4-209':[-1,-1.668,-1.42],
  'NS-A4-304':[-1,-0.6084,null],
  'NS-A4-409':[0,-1.6682,-1.4202],
  'NS-A4-504':[0,-0.6084,null],
  'NS-A4-509':[0,null,-1.4202],
  'NS-A5-105':[0,'entry',1.887],
  'NS-A5-111':[0,-0.6082,null],
  'NS-A5-205':[0,'entry',1.8865],
  'NS-A5-305':[-1,'entry',1.8865],
  'NS-A5-311':[0,-0.6087,null],
  'NS-A5-405':[0,'entry',1.8865],
  'NS-A5-511':[-1,-0.6082,null],
  'NS-A6-101':[0,'entry','entry'],
  'NS-A6-104':[1,'entry','entry'],
  'NS-A6-105':[0,'entry','entry'],
  'NS-A6-109':[1,'entry','entry'],
  'NS-A6-111':[1,'entry',3.8885],
  'NS-A6-114':[-1,'entry','entry'],
  'NS-A6-115':[0,'entry','entry'],
  'NS-A6-116':[-1,'entry','entry'],
  'NS-COMMON-E-112':[0,null,'entry'],
  'NS-COMMON-E-201':[0,-2.514,null],
  'NS-COMMON-S-107':[0,'entry','entry'],
  'NS-COMMON-S-116':[0,null,'entry'],
  'NS-COMMON-S-207':[0,null,'entry'],
  'NS-COMMON-S-210':[0,null,'entry'],
  'NS-COMMON-W-104':[0,-0.286,null],
  'NS-COMMON-W-201':[0,null,'entry'],
  'NS-GATE-101':[0,2.267,2.019],
  'NS-GATE-102':[1,'entry','entry'],
  'NS-GATE-113':[0,null,'entry'],
  'NS-GATE-114':[0,'entry','entry'],
  'NS-GATE-202':[1,'entry','entry'],
  'NS-GATE-203':[-1,'entry','entry'],
  'NS-GATE-213':[0,'entry','entry'],
  'NS-GATE-214':[-1,'entry','entry'],
  'NS-GATE-301':[0,2.267,2.019],
  'NS-GATE-302':[0,'entry','entry'],
  'NS-GATE-303':[-1,'entry','entry'],
  'NS-GATE-313':[0,null,'entry'],
  'NS-GATE-314':[0,'entry','entry'],
  'NS-GATE-401':[0,2.267,2.019],
  'NS-GATE-402':[1,'entry','entry'],
  'NS-GATE-403':[-1,'entry','entry'],
  'NS-GATE-413':[0,'entry','entry'],
  'NS-GATE-501':[0,2.267,2.019],
  'NS-GATE-503':[0,'entry','entry'],
  'NS-GATE-513':[0,'entry','entry'],
  'NS-GATE-514':[-1,'entry','entry'],
  'NS-HIGH-1008':[0,-1.8985,null],
  'NS-HIGH-1009':[1,-1.8985,null],
  'NS-HIGH-1016':[0,-1.8985,null],
  'NS-HIGH-1108':[0,-1.8985,null],
  'NS-HIGH-1109':[0,-1.8985,null],
  'NS-HIGH-1208':[0,-1.8985,null],
  'NS-HIGH-1209':[1,-1.8985,null],
  'NS-HIGH-1216':[0,-1.8985,null],
  'NS-HIGH-1309':[0,-1.8985,null],
  'NS-HIGH-1316':[0,-1.8985,null],
  'NS-HIGH-209':[0,-1.8985,null],
  'NS-HIGH-308':[0,-1.8985,null],
  'NS-HIGH-309':[1,-1.8985,null],
  'NS-HIGH-408':[0,-1.8985,null],
  'NS-HIGH-409':[1,-1.8985,null],
  'NS-HIGH-509':[0,-1.8985,null],
  'NS-HIGH-516':[0,-1.8985,null],
  'NS-HIGH-609':[0,-1.8985,null],
  'NS-HIGH-616':[0,-1.8985,null],
  'NS-HIGH-709':[0,-1.8985,null],
  'NS-HIGH-808':[0,-1.8985,null],
  'NS-HIGH-809':[0,-1.8985,null],
  'NS-HIGH-909':[1,-1.8985,null],
  'NS-HIGH-916':[0,-1.8985,null],
  'NS-HIGHBASE-1-201':[1,3.2701,-1.6579],
  'NS-HIGHBASE-1-309':[0,null,-2.1331],
  'NS-HIGHBASE-1-319':[0,null,-2.1331],
  'NS-HIGHBASE-1-410':[0,null,-2.1331],
  'NS-HIGHBASE-1-419':[0,null,-2.1331],
  'NS-HIGHBASE-2-105':[0,null,-2.1568],
  'NS-HIGHBASE-2-106':[0,2.3463,-2.1568],
  'NS-HIGHBASE-2-111':[-1,2.3463,-2.1568],
  'NS-HIGHBASE-2-206':[0,2.3463,-2.1568],
  'NS-HIGHBASE-2-211':[-1,2.3463,-2.1568],
  'NS-HIGHBASE-2-305':[0,null,-2.1568],
  'NS-HIGHBASE-2-306':[1,2.3463,-2.1568],
  'NS-HIGHBASE-2-311':[-1,2.3463,-2.1568],
  'NS-HIGHBASE-2-405':[0,null,-2.1568],
  'NS-HIGHBASE-2-406':[0,2.3463,-2.1568],
  'NS-HIGHBASE-2-411':[0,2.3463,-2.1568],
  'NS-HIGHBASE-3-101':[1,2.3435,-2.1564],
  'NS-HIGHBASE-3-106':[0,2.3435,-2.1564],
  'NS-HIGHBASE-3-111':[-1,2.3435,-2.1564],
  'NS-HIGHBASE-3-211':[-1,2.3435,-2.1564],
  'NS-HIGHBASE-3-301':[0,2.3435,-2.1564],
  'NS-HIGHBASE-3-306':[1,2.3435,-2.1564],
  'NS-HIGHBASE-3-311':[-1,2.3435,-2.1564],
  'NS-HIGHBASE-3-401':[1,2.3435,-2.1564],
  'NS-HIGHBASE-3-406':[1,2.3435,-2.1564],
  'NS-HIGHBASE-3-411':[0,2.3435,-2.1564],
  'NS-LABS-M-107':[0,null,3.475],
  'NS-LABS-M-108':[0,'entry',3.475],
  'NS-LABS-M-115':[0,null,3.475],
  'NS-LABS-M-207':[0,null,3.475],
  'NS-LABS-M-408':[0,'entry',3.475],
  'NS-LABS-M-415':[0,null,3.475],
  'NS-LABS-M-507':[0,null,3.475],
  'NS-LABS-M-515':[0,null,3.475],
  'NS-LABS-N-101':[0,3.723,3.475],
  'NS-LABS-N-201':[0,3.723,3.475],
  'NS-LABS-N-301':[1,3.723,3.475],
  'NS-LABS-N-308':[0,'entry',3.475],
  'NS-LABS-N-401':[0,3.723,3.475],
  'NS-LABS-N-408':[0,'entry',3.475],
  'NS-LABS-N-501':[0,3.723,3.475],
  'NS-LABS-N-508':[0,'entry',3.475],
  'NS-LABS-S-107':[0,null,3.474],
  'NS-LABS-S-208':[0,'entry',3.475],
  'NS-LABS-S-215':[0,null,3.475],
  'NS-LABS-S-515':[0,null,3.475],
  'NS-W1-209':[1,2.283,null],
  'NS-W1-308':[-1,2.283,null],
  'NS-W1-309':[0,'entry',null],
  'NS-W1-316':[0,'entry',null],
  'NS-W1-408':[0,2.283,null],
  'NS-W1-409':[1,2.283,null],
  'NS-W1-416':[-1,2.283,null],
  'NS-W1-508':[-1,2.283,null],
  'NS-W10-101':[0,'entry','entry'],
  'NS-W10-102':[1,'entry','entry'],
  'NS-W10-201':[0,null,'entry'],
  'NS-W10-202':[0,'entry','entry'],
  'NS-W10-203':[0,'entry','entry'],
  'NS-W10-301':[-1,'entry','entry'],
  'NS-W10-303':[0,'entry','entry'],
  'NS-W10-401':[0,'entry','entry'],
  'NS-W10-402':[0,'entry','entry'],
  'NS-W10-403':[0,'entry','entry'],
  'NS-W10-501':[0,'entry','entry'],
  'NS-W10-502':[0,null,'entry'],
  'NS-W10-503':[-1,'entry','entry'],
  'NS-W2-206':[1,null,-0.0055],
  'NS-W2-306':[0,null,-0.0055],
  'NS-W2-406':[0,null,-0.0055],
  'NS-W2-506':[0,null,-0.0055],
  'NS-W3-108':[0,null,-0.9785],
  'NS-W3-207':[0,null,-0.9785],
  'NS-W3-420':[0,null,-0.5219],
  'NS-W3-508':[0,null,-0.9785],
  'NS-W4-109':[0,null,-2.7845],
  'NS-W4-126':[0,null,-1.775],
  'NS-W4-127':[0,null,-1.775],
  'NS-W4-216':[1,'entry',-3.7475],
  'NS-W4-226':[0,null,-1.775],
  'NS-W4-327':[0,null,-1.775],
  'NS-W4-421':[0,'entry','entry'],
  'NS-W4-517':[0,null,-0.4653],
  'NS-W4-521':[0,'entry','entry'],
  'NS-W4-525':[0,'entry',-1.775],
  'NS-W5-125':[0,0.902,0.654],
  'NS-W5-219':[0,null,-0.4025],
  'NS-W5-226':[-1,0.902,0.654],
  'NS-W5-321':[0,-0.8125,null],
  'NS-W5-326':[0,0.902,0.654],
  'NS-W5-420':[0,null,-0.4025],
  'NS-W5-421':[1,-0.8125,null],
  'NS-W5-426':[0,null,0.654],
  'NS-W5-520':[0,null,-0.4025],
  'NS-W5-521':[1,-0.8125,null],
  'NS-W6-101':[0,-1.0484,null],
  'NS-W6-103':[0,0.3224,0.0744],
  'NS-W6-201':[0,'entry',-0.8189],
  'NS-W6-301':[0,'entry',-0.8189],
  'NS-W7-111':[-1,null,-0.0815],
  'NS-W7-211':[0,null,-0.0815],
  'NS-W7-311':[0,null,-0.0815]
}
function setup(building,level,room,out){
  const {u,v,c,door,target,w,d,id}=room
  const seed=hash(id)
  const [wood,cloth,lining,accent,plate]=palettes[(hash(building.id)+(seed%3))%palettes.length]
  // An exhibition mezzanine may have a raised landing. A teaching wing
  // under the terrace can also have a lower ceiling than its parent level.
  const base=room.y??level.y
  // The stair wing and the two former teaching blocks receive light on
  // two sides. Keep the board, lectern and desks facing the solid wall.
  const sideWindow=id==='NS-A3-105'||id==='HD-OLD2-111'||id==='HD-OLD5-105'||id==='NS-W1-114'
  // The two east-end teaching rooms face each other. Their windows
  // share the same world normal but occupy opposite local sides.
  const reverseWindow=id==='NS-W1-101'
  const mounting=daylightMounts[id]
  const cross=room.serviceDoor?.side||0
  const h=(room.top??level.top)-base, side=cross?-cross:mounting?.[0]||(sideWindow?-1:reverseWindow?1:seed&1?1:-1)
  const entry=dotOffset(door,c,u), goal=dotOffset(target,c,u)
  // Keep the full longitudinal aisle clear, including off-centre destinations.
  const aisle={1:max(0,entry,goal)+.698,'-1':min(0,entry,goal)-.698}
  const half=w*.5-.06, depth=d-.14
  const bay=s=>max(0,half-s*aisle[s])
  const spare=d*.5-dotOffset(target,c,v)
  const frame=fixtureFrames(c,u,v,base,id,plate,out)
  const atWall=(s,z,offset)=>frame(s*(half-offset),z,s)
  const row=(s,z,width,margin=0,face=0)=>frame(aisle[s]+s*(margin+width*.5),z,face)
  const code=String(room.number??id.slice(id.lastIndexOf('-')+1)).toUpperCase()
  const mount=mounts(level,room)
  // At the two offset upper-wing entries the outer facade turns almost
  // flush with one jamb. Use the lintel, leaving the 2.14 m opening clear.
  const lintel=room.sideDoor&&h>=2.452
  const mark=frame(entry+(lintel?0:1.08*mount.mark),dotOffset(door,c,v)-mount.offset).item('sign')
  const y=lintel?2.339:1.61
  mark.b(plate,0,y,0,.46,.168,.027,'metal')
  mark.b(brass,0,lintel?2.263:1.534,-.014,.46,.012,.005,'metal')
  mark.label(0,lintel?2.344:1.615,-.016,.451,.135,code+' '+(room.label||roomTitles[room.use]),plate)
  if(id==='NS-COMMON-E-111'){
    // The east desk's original blue plaque now hangs on the corridor face.
    // The mount and type stay one removable part, separate from the room ID.
    const sign=frame(entry-1.191,dotOffset(door,c,v)-.089).item('sign')
    sign.b(0x997358,0,1.209,.01,.567,.295,.016)
    sign.b(0x1a5ca2,0,1.209,-.008,.513,.243,.02,'metal')
    sign.label(0,1.209,-.019,.429,.192,'值班室',0x1a5ca2,0xedf2ee)
  }
  // One shared lighting material, without adding active lights or timers.
  const sideTeaching=['meeting','classroom','computer'].includes(room.use)
  const span=sideTeaching?w:depth
  const bands=span>7?3:span>4.4?2:1
  for(let j=0;j<bands;j++){
    const length=sideTeaching?min(1.83,depth*.429):min(w*.58,w>7?2.38:1.22)
    const levelY=h>5.2?min(7.45,3.95+(h-5.2)*.263):h
    const strips=sideTeaching&&depth>6.27||w>13?[-.249,.249]:[0]
    for(const scale of strips){
      const axis=(j+.5)/bands-.5
      const light=(sideTeaching?frame(w*axis,depth*scale,side):frame(w*scale,depth*axis)).item('lamp')
      if(levelY<h)for(const a of sides){
        light.c(steel,a*length*.374,(levelY+h)*.5,0,.017,h-levelY)
      }
      light.b(silver,0,levelY-.026,0,length,.052,.288,'metal')
      light.b(0xfff5df,0,levelY-.061,0,length-.05,.024,.251,'light')
      if(strips.length===1)light.b(enamel,0,levelY-.075,0,length-.04,.01,.019,'metal')
    }
  }
  const doorSide=room.sideDoor?Math.sign(entry):0
  return {id,mounting,entry,cross,w,d,h,depth,half,spare,seed,side,wood,cloth,lining,accent,plate,bay,frame,atWall,row,doorSide,stand:mount.stand,returnGap:room.returnGap}
}

// Supporting surfaces own the life cycle of the smaller objects placed on
// them. A hit on a book removes just that stack. A hit on the desk also
// removes its children. The independent chair remains usable as an obstacle.
function books(o,q,x,y,z,n=1){
  const k=o.child()
  for(let i=0;i<n;i++){
    const a=(i%2)*.015
    k.b(covers[(q.seed+i*2)%covers.length],x+a,y+.016+i*.032,z,.212,.032,.156,'fabric')
    k.b(paper,x+a+.004,y+.016+i*.032,z-.002,.204,.022,.157,'plastic')
  }
  return k
}
function bottle(o,q,x,y,z){
  const b=o.child()
  b.c(q.accent,x,y+.104,z,.039,.208,'metal')
  b.c(ink,x,y+.22,z,.041,.024,'plastic')
  b.c(chalk,x,y+.176,z,.04,.012,'plastic')
}
function taskLight(o,q,x,y,z){
  const k=o.child('lamp')
  k.c(q.cloth,x,y+.014,z,.087,.028)
  k.r(brass,x,y+.02,z,x,y+.36,z,.013)
  k.r(brass,x,y+.36,z,x+.135,y+.416,z,.013)
  k.b(q.cloth,x+.143,y+.397,z,.214,.046,.086,'metal')
  k.b(0xffeecb,x+.143,y+.37,z,.18,.012,.075,'light')
  return k
}
function monitor(o,q,x,y,z,lit=true){
  const m=o.child('equipment')
  m.b(ink,x,y+.014,z,.219,.028,.156,'metal')
  m.b(steel,x,y+.112,z,.067,.2,.044,'metal')
  m.b(0x262c31,x,y+.277,z,.516,.321,.044,'plastic')
  m.b(lit?0x39607b:0x1a2428,x,y+.281,z-.024,.482,.275,.008,'glass')
  if(lit){
    m.b(0x94b1bc,x,y+.31,z-.03,.324,.117,.005,'plastic')
    m.b(0x375264,x-.121,y+.31,z-.034,.077,.115,.004,'plastic')
    m.b(0x74bbc7,x,y+.151,z-.03,.478,.012,.005,'light')
  }
  const keys=o.child()
  keys.b(ink,x,y+.013,z-.258,.337,.026,.133,'plastic')
  keys.b(steel,x,y+.026,z-.255,.312,.006,.103,'plastic')
  keys.b(ink,x+.228,y+.017,z-.259,.057,.034,.092,'plastic')
  return m
}
function chair(f,q,x,z,dir=1,soft=false){
  const k=f.item('chair'), finish=soft?'fabric':'wood'
  const tone=soft?q.cloth:q.wood
  for(const s of sides){
    k.b(steel,x+s*.166,.214,z+dir*.148,.033,.428,.033,'metal')
    k.b(steel,x+s*.166,.393,z-dir*.176,.033,.786,.033,'metal')
  }
  k.b(tone,x,.445,z,.414,soft?.076:.046,.404,finish)
  k.b(tone,x,.738,z-dir*.184,.414,soft?.237:.149,.054,finish)
  return k
}
function stool(f,q,x,z,y=.461){
  const k=f.item('chair')
  k.c(q.wood,x,y-.024,z,.176,.048,'wood')
  for(const [dx,dz] of [[0,.169],[.146,-.085],[-.146,-.085]]){
    k.r(steel,x+dx,.018,z+dz,x+dx*.72,y-.04,z+dz*.72,.022)
  }
  return k
}
function desk(f,q,x,z,w,d=.554,y=.755,finish=q.wood){
  const k=f.item('desk')
  k.b(finish,x,y-.024,z,w,.048,d)
  k.b(steel,x,y-.151,z+d*.377,w-.087,.207,.031,'metal')
  for(const s of sides){
    k.b(steel,x+s*(w*.5-.061),(y-.048)*.5,z,.059,y-.048,d*.68,'metal')
  }
  return k
}

function locker(f,q,x,z,w,h=1.846,d=.422,metal=false){
  const k=f.item('cabinet'),t=metal?enamel:q.wood,m=metal?'metal':'wood'
  k.b(ink,x,.045,z,w-.049,.09,d-.048,'metal')
  k.b(metal?steel:walnut,x,h*.5+.045,z+.019,w,h-.09,d-.038,m)
  for(const s of sides){
    k.b(t,x+s*w*.248,h*.5+.049,z-d*.5+.017,w*.483,h-.128,.036,m)
    k.b(ink,x+s*.048,h*.529,z-d*.5-.019,.019,.186,.038,'metal')
    if(metal)k.b(0x89999e,x+s*w*.248,h-.203,z-d*.5-.004,w*.276,.051,.01,'metal')
  }
  return k
}
function stack(f,q,x,z,w,boxes=false){
  const k=f.item('cabinet'),h=1.917,d=boxes?.456:.344
  const tint=boxes?steel:q.wood,m=boxes?'metal':'wood'
  if(!boxes)k.b(walnut,x,h*.5,z+d*.5-.019,w,h,.038)
  for(const s of sides)k.b(tint,x+s*(w*.5-.022),h*.5,z,.044,h,d,m)
  const rows=boxes?3:4, gap=(h-.164)/rows
  for(let i=0;i<=rows;i++){
    const y=.143+gap*i
    k.b(tint,x,y-.019,z,w-.086,.038,d,m)
    if(i===rows)continue
    const row=k.child()
    if(boxes){
      const n=w>1.05?2:1
      for(let j=0;j<n;j++){
        const X=x+((j+.5)/n-.5)*(w-.11),b=min(.613,(w-.16)/n-.025)
        const H=.25+((q.seed+i+j*3)%5)*.041
        row.b(0xb6895c,X,y+H*.5,z,b,H,.38,'fabric')
        row.b(0xc9ac84,X,y+H*.5+.002,z-.002,.054,H+.006,.386,'plastic')
        row.b(paper,X-b*.21,y+H*.57,z-.194,b*.217,.092,.008,'plastic')
      }
    }else{
      // Several differently bound runs of volumes per shelf, with gaps.
      const n=6+(q.seed+i)%2,b=(w-.142)/n
      for(let j=0;j<n;j++){
        const h=.226+((i*7+j*3+q.seed)%6)*.026
        row.b(covers[(q.seed+i*2+j)%covers.length],x+(j-(n-1)*.5)*b,y+h*.5,z-.016,b-.009,h,.218,'fabric')
      }
    }
  }
  return k
}

// Use the solid party wall for teaching. The outward-facing end of the room
// is reserved for the actual campus window band and its daylight.
function board(q,screen=false){
  // The four narrow computer rooms have daylight on both sides. Keep a
  // view past a floor-standing screen, with its feet clear of the aisle.
  const portable=/^HX-ZL-[67]-[12]01$/.test(q.id)
  const drop=/^NS-W10-(108|109|111)$/.test(q.id)?.106:0
  const w=portable?1.736:min(q.depth-.472,screen?3.678:4.532)
  const f=q.atWall(q.side,q.id==='HX-GEO-306'?-.652:0,portable?.534:-.022+q.stand[q.side])
  const k=f.item('equipment'),h=min(1.177,q.h-1.18),y=.936+h*.5-drop
  k.b(ink,0,y,0,w,h,.072,'metal')
  if(portable)for(const s of sides){
    const x=s*w*.289
    k.b(ink,x,.028,0,.106,.056,.566,'metal')
    k.b(steel,x,.496,0,.058,.88,.065,'metal')
    k.b(ink,x,.914,0,.162,.044,.083,'metal')
  }
  // The diagonal language-wing bay continues behind the display. Suspend
  // it from the soffit, preserving the existing path into both side bays.
  const suspended=q.returnGap?.[q.side<0?0:1]
  if(suspended)for(const side of sides){
    const a=side*w*.313,lo=y+h*.5,hi=q.h
    k.b(steel,a,.5*(lo+hi),0,.044,hi-lo,.046,'metal')
    k.b(ink,a,lo+.044,0,.124,.088,.054,'metal')
    k.b(steel,a,hi-.023,-.029,.181,.046,.129,'metal')
  }
  const light=k.child('lamp')
  // Top-mounted channel and its recessed light touch the upper rail.
  light.b(silver,0,y+h*.5+.0225,-.052,w*.84,.045,.161,'metal')
  light.b(0xfff9e5,0,y+h*.5-.006,-.086,w*.809,.015,.071,'light')
  k.b(screen?0xe6e9e7:0x205147,0,y,-.04,w-.07,h-.072,.015,screen?'fabric':'plastic')
  if(screen){
    k.b(q.plate,0,y+.24,-.052,w*.65,.036,.009,'plastic')
    k.label(0,y,-.054,min(1.22,w*.68),.19,'学习交流',0xe6e9e7,q.plate)
    k.about(0,1.41,-.11,'展示屏',portable?'双立柱支起展示屏，屏幕后面留出采光带，两侧的窗都能透光。':suspended?'展示屏用双吊杆固定在天花板上，沿后排过道能走到两边的转角窗。':'展示屏装在与窗户垂直的侧墙上，前方的席位留出通向门口的过道。')
  }else{
    for(const a of sides)k.b(silver,a*w*.273,y,-.054,.022,h,.024,'metal')
    k.b(silver,0,.942-drop,-.082,w,.03,.125,'metal')
    if(q.seed%3!==0&&w>1.919){
      const lines=k.child()
      const left=-w*.185,base=y-.178,span=min(w*.277,1.017),rise=.282+(q.seed%4)*.054
      const tone=0xc9d5c7
      lines.r(tone,left,base,-.057,left,base+rise,-.057,.006,'ceramic')
      lines.r(tone,left,base,-.057,left+span,base,-.057,.006,'ceramic')
      lines.r(tone,left,base+rise,-.057,left+span,base,-.057,.006,'ceramic')
      lines.r(tone,left+.067,base,-.057,left+.067,base+.067,-.057,.005,'ceramic')
      lines.r(tone,left,base+.067,-.057,left+.067,base+.067,-.057,.005,'ceramic')
    }
    const eraser=k.child()
    eraser.b(oak,w*.271,.982-drop,-.094,.124,.05,.068)
    eraser.b(chalk,-w*.22,.968-drop,-.112,.103,.021,.022,'ceramic')
    k.about(0,1.42,-.094,'教学绿板','侧边的铝框分出两块副板，粉笔和板擦收在下方的通长托槽里。')
  }
}

function conference(q){
  for(const s of sides){
    const length=min(3.014,q.bay(s)-(s===q.side?.751:.186))
    const count=min(3,max(1,floor(length/.874)))
    const f=q.row(s,0,length,.03)
    const t=desk(f,q,0,0,length,1.241,.754,walnut)
    t.b(q.wood,0,.759,0,length-.119,.014,1.067)
    for(let i=0;i<count;i++){
      const x=((i+.5)/count-.5)*length
      for(const sign of sides){
        chair(f,q,x,sign*.939,-sign,true)
        const mic=t.child('equipment')
        mic.b(ink,x,.781,sign*.176,.116,.031,.11,'metal')
        mic.r(ink,x,.788,sign*.176,x,.944,sign*.342,.009)
        mic.r(ink,x,.944,sign*.342,x,.955,sign*.397,.014)
        if((i+q.seed)%2)books(t,q,x+.131,.766,sign*.391)
        else bottle(t,q,x+.264,.766,sign*.381)
      }
    }
  }
}

function classRoom(q,use){
  const computer=use==='computer',meeting=use==='meeting'
  board(q,meeting||computer)
  if(meeting&&q.depth>4.14&&min(q.bay(1),q.bay(-1))>1.586){
    conference(q)
    return
  }
  const lectern=q.depth>4.055&&q.bay(q.side)>2.627&&!computer&&!meeting
  const n=q.depth>=3.71?2:1
  const width=min(computer?1.456:2.191,q.depth/n-(n>1?.975:.506))
  for(const s of sides){
    const front=s===q.side
    const avail=q.bay(s)-(front?(lectern?1.437:.454):.043)
    const compact=avail<1.165
    if((compact||n===1)&&front)continue
    const rows=compact?1:front?1:min(2,max(1,floor(avail/1.419)))
    const pitch=compact?.367:avail/rows
    for(let i=0;i<rows;i++)for(let k=0;k<n;k++){
      const turn=q.id==='HX-KX-111'&&k===n-1?-.762:q.cross&&s===q.cross&&k===0?-.993:0
      const z=(k-(n-1)*.5)*q.depth/n+turn
      const offset=compact?.052:i*pitch+(front?.233:-.233)
      const f=q.row(s,z,pitch,offset,q.side)
      const t=desk(f,q,0,0,width,compact?.359:.586)
      const seats=width>1.21&&!computer?2:1
      for(let j=0;j<seats;j++){
        const x=(j-(seats-1)*.5)*width/seats
        if(compact)stool(f,q,x,-.362)
        else chair(f,q,x,-.563,1,meeting||computer)
        if(computer)monitor(t,q,x,.755,compact?.144:.119,(i+k+q.seed+s)%3!==0)
        else if((i+j+k+q.seed+(front?1:0))%3===0)books(t,q,x,.755,-.037)
      }
      if((meeting||computer)&&k===0)bottle(t,q,-width*.36,.755,.113)
    }
  }
  if(lectern){
    const f=q.atWall(q.side,max(1.169,q.depth*.166),.923),k=f.item('desk')
    k.b(walnut,0,.923,0,1.01,.054,.438)
    k.b(q.wood,0,.474,0,.897,.848,.337)
    k.b(walnut,0,.045,0,.96,.09,.39)
    k.r(ink,.386,.95,0,.391,1.212,-.041,.014)
    k.r(ink,.391,1.212,-.041,.341,1.26,.063,.019)
  }
}

function vanity(f,q,x,z,w,mirror=false){
  const k=f.item('cabinet')
  k.b(steel,x,.068,z,w-.101,.136,.392,'metal')
  k.b(q.lining,x,.442,z,w-.032,.612,.452,'plastic')
  k.b(chalk,x,.788,z,w,.08,.513,'ceramic')
  k.b(0xa6b8b8,x,.831,z-.025,.438,.012,.296,'ceramic')
  k.c(silver,x,.843,z-.025,.03,.014)
  k.r(steel,x,.824,z+.175,x,1.061,z+.175,.022)
  k.r(steel,x,1.045,z+.175,x,1.045,z+.032,.022)
  k.c(steel,x,1.013,z+.032,.023,.067)
  if(mirror){
    k.b(silver,x,1.357,z+.235,w-.06,1.094,.043,'metal')
    k.b(glass,x,1.414,z+.202,w-.103,.866,.026,'glass')
    k.b(0xffefcb,x,1.919,z+.164,w-.097,.052,.097,'light')
  }
  return k
}
function microscope(o,q,x,y,z){
  const k=o.child('equipment')
  k.b(ink,x,y+.022,z,.201,.044,.298,'metal')
  k.r(enamel,x,y+.03,z+.117,x,y+.304,z+.119,.043)
  k.r(enamel,x,y+.304,z+.119,x,y+.346,z-.026,.037)
  k.b(ink,x,y+.159,z-.02,.183,.022,.146,'metal')
  k.c(steel,x,y+.261,z-.016,.028,.118)
  k.r(ink,x,y+.31,z-.011,x,y+.438,z-.089,.025)
  k.r(steel,x-.072,y+.241,z+.101,x+.072,y+.241,z+.101,.027)
  return k
}
function laboratory(q){
  const len=min(2.45,q.depth*.576)
  for(const s of [q.side,-q.side]){
    const gap=q.bay(s),z0=-q.depth*.5+len*.5+.083
    const island=gap>len+.091&&q.depth>5.52
    const f=island?q.row(s,-q.depth*.274,len,(gap-len)*.46):q.atWall(s,z0,.352)
    const k=desk(f,q,0,0,len,.672,.843,0x465453)
    k.b(enamel,0,.44,.051,len-.221,.691,.477,'metal')
    for(const t of sides){
      k.b(silver,t*len*.183,.639,-.197,.182,.026,.028,'metal')
      k.b(steel,t*len*.42,1.085,.245,.038,.484,.038,'metal')
    }
    k.b(enamel,0,1.309,.191,len-.124,.036,.231,'metal')
    const tray=k.child()
    for(let j=0;j<4;j++){
      const x=((j+q.seed%3)-2.5)*.144,h=.121+(j%3)*.029
      tray.c(j%2?q.cloth:0xa06b37,x,1.327+h*.5,.185,.048,h,'ceramic')
      tray.c(enamel,x,1.341+h,.185,.039,.029,'plastic')
    }
    const scope=microscope(k,q,-len*.195,.843,-.091)
    scope.about(-len*.195,1.08,-.244,'实验台上的显微镜','光学镜筒下方可以看到载物台和调焦旋钮，后侧的分层置物架留出了操作空间。')
    if(gap>1.127)stool(f,q,.134,-.571,.562)
    if(len>1.95&&gap>1.297)stool(f,q,-.573,-.601,.562)
    if(island){
      const w=min(2.099,len-.193)
      const g=q.row(s,q.depth*.097,w,(gap-w)*.574)
      const t=desk(g,q,0,0,w,.798,.843,0x465453)
      t.b(silver,0,.897,.187,w-.085,.108,.149,'metal')
      for(const a of sides){
        stool(g,q,a*w*.259,-.654,.562)
        if(a===s)bottle(t,q,.17*a,.843,-.016)
        else books(t,q,.592*a,.843,-.081)
      }
    }
    const end=min(1.526,q.depth-len-.241)
    if(end>.69){
      if(gap<=1.127&&q.depth-len-end>.539){
        // Park a stool off the narrow cabinet front without squeezing
        // the door axis between opposing laboratory benches.
        stool(q.atWall(s,z0+len*.5+.234,.352),q,0,0,.562)
      }
      const g=q.atWall(s,q.depth*.5-end*.5-.04,.279)
      if(s===q.side)vanity(g,q,0,0,end)
      else locker(g,q,0,0,end,1.848,.481,true)
    }
  }
}
// The two public end rooms connect the student-service corridor to the
// street. Store books and files beside the inner doorway. Desks, reading
// chairs and the consultation bench face the walls so the middle stays
// open and visitors can turn across the offset exterior door at the rear.
function communityOffice(q,reading){
  for(const s of [q.side,-q.side]){
    const files=q.atWall(s,-3.59,s===q.side?.192:.252)
    if(s===q.side){
      const shelf=stack(files,q,0,0,1.361)
      shelf.about(0,1.207,-.211,reading?'共享书架':'社区资料架',reading?
        '书架靠近内廊，取书后可在两侧阅览桌阅读或交流。':
        '资料架和自助查询电脑分列过道两侧，沿中间通道可出入学生社区。')
    }else locker(files,q,0,0,1.361,1.871,.46,!reading)
    for(const z of [-1.55,1.01]){
      const station=q.atWall(s,z,.357)
      if(!reading&&s===q.side&&z>0){
        sofa(station,q,1.85)
        continue
      }
      const top=desk(station,q,0,0,2.078,.647)
      if(reading){
        for(const x of [-.508,.508]){
          chair(station,q,x,-.586)
          taskLight(top,q,x-.14,.755,.194)
          books(top,q,x+.083,.755,-.029,x>0?1:2)
        }
      }else{
        monitor(top,q,0,.755,.124,z<0)
        books(top,q,.644,.755,.059,2)
        taskLight(top,q,-.767,.755,.198)
        chair(station,q,0,-.602,1,true)
        if(z>0)stool(station,q,.736,-.566)
      }
    }
  }
}
function office(q,reading=false){
  if(q.id==='NS-COMMON-S-101'||q.id==='NS-COMMON-S-106')return communityOffice(q,reading)
  const reach=q.depth*.5
  for(const s of [q.side,-q.side]){
    const gap=q.bay(s), stores=s===q.side
    const width=min(1.343,q.depth*(stores?.462:.393))
    // One opening spans the washroom return and the adjacent office.
    // Move the open shelf along the wall, leaving the cubicle intact.
    // Keep the reading room's outer shelf against the solid return.
    const shift=stores&&q.id==='NS-A6-414'?1.088:q.id==='NS-W1-110'&&s===1?.864:0
    const z=reach-width*.5-.058-shift
    const cabinet=q.atWall(s,z,stores?.189:.256)
    if(stores){
      const shelf=stack(cabinet,q,0,0,width)
      shelf.about(0,1.282,-.212,reading?'开放书架':'资料架',reading?
        '不同开本的书籍分层排放，边上的阅读桌另配有独立台灯。':
        '开放层板供常用资料取阅，封闭柜体留给整盒存放的材料。')
    }else locker(cabinet,q,0,0,width,1.877,.469,!reading)
    // In an offset doorway, start this bank behind the turning space.
    const approach=s===q.doorSide?max(0,q.d-q.spare+.673):0
    const span=q.depth-width-.265-approach
    // Keep the entry-side cabinet only when the turn leaves too little
    // room for a desk. The opposite wall carries the full workstation.
    if(span<.752)continue
    const island=gap>1.36&&q.depth>4.708
    const w=min(reading?2.22:1.764,span,island?gap-.112:Infinity)
    const t=island?q.row(s,q.cross===s?-2.655:-reach*(stores?.516:.431),w,(gap-w)*.53):
      q.atWall(s,-reach+w*.5+.074+approach,.351)
    const desk1=desk(t,q,0,0,w,.658)
    if(island&&q.depth>5.62){
      if(reading||!stores){
        const g=q.row(s,q.cross===s?1.064:q.depth*.087,w,(gap-w)*.415)
        const t=desk(g,q,0,0,w,.703)
        const n=reading&&w>1.641?2:1
        for(let i=0;i<n;i++){
          const x=(i+.5-n*.5)*w/n
          if(i===0)books(t,q,x,.755,-.09,2)
          else bottle(t,q,x,.755,.08)
          chair(g,q,x,-.614,1,!reading)
        }
        if(!reading)chair(g,q,0,.629,-1,true)
      }else{
        const z=q.id==='NS-W10-309'?1.49:q.depth*.092
        const f=q.atWall(s,z,.367)
        const w2=min(1.732,q.depth*.771-2.877)
        if(w2>1.06)sofa(f,q,w2)
      }
    }
    if(reading){
      const n=w>1.712?2:1
      for(let i=0;i<n;i++){
        const x=(i-(n-1)*.5)*w/n
        taskLight(desk1,q,x-.135,.755,.167)
        books(desk1,q,x,.755,-.053,i+1)
        if(gap>1.171)chair(t,q,x,-.611)
        else if(gap>1.044)stool(t,q,x,-.516)
        else if(gap>.724&&w>.697)stool(t,q,x,-min(.438,gap-.548))
      }
    }else{
      monitor(desk1,q,.01,.755,.153,s===q.side||q.seed%2===0)
      if(w>.927)books(desk1,q,w*.337,.755,.053,2)
      if(w>1.16)taskLight(desk1,q,-w*.413,.755,.238)
      if(gap>1.172)chair(t,q,0,-.612,1,true)
      else if(gap>1.047)stool(t,q,0,-.516)
      else if(gap>.724&&w>.697)stool(t,q,0,-min(.438,gap-.548))
    }
  }
}

function sleepSet(o,q,x,y,z,len,w,flip){
  const k=o.child()
  k.b(chalk,x,y+.056,z,len,.112,w,'fabric')
  k.b(q.lining,x-flip*len*.39,y+.167,z,.302,.11,w*.692,'fabric')
  k.b(flip>0?q.cloth:q.accent,x+flip*len*.141,y+.169,z,len*.718,.11,w+.008,'fabric')
  k.b(q.lining,x-flip*len*.172,y+.232,z,len*.089,.033,w+.013,'fabric')
}
// Signed room numbers mark just the obstructed side (+u or -u) of a
// whole surveyed window. Each pane was hit at the centre and four offsets.
// Mirror the loft on that side, retaining the desk accessories by variant.
// review/roomStyleGlazing.mjs records the original aperture/room pairs.
const studySide=Object.create(null)
for(const [building,units] of Object.entries({
  'HX-D1':[213,215,-216,-217,-220,-312,313,-316,317,-320,322,-411,-413,416,-417,420,513,516,-517,520,521,522,-611,613,-616,-617,-618,-620,621,622],
  'HX-D2':[-203,-204,205,206,-207,-208,209,210,303,304,-305,-306,-308,309,310,403,404,-405,-406,409,410,503,-504,-505,506,-508,509,602,603,604,605,-606,-608,610],
  'HX-D5':[219,-310,319,410,-411,419,519,-610,619],
  'HX-D6':[204,-302,-303,-402,404,407,-503,504,508,-603],
  'HX-D7':[207,303,306,-307,404,-405,407,503,603,607],
  'HX-D8':[215,308,-309,408,-409,410,-411,-508,512,-513,515,612,-613,615],
  'HX-D9':[205,206,405,505,606],
  'NS-SERVICE':[102,-103,104,-105],
  'NS-WEN-1':[107,-113,114,118,-119,-120,123,-127],
  'NS-WEN-2':[107,109,114,-118,121,-122],
  'NS-WEN-3':[107,-108,109,-113,114,119,-120,-122,123,-127],
  'NS-WEN-4':[-108,109,-113,-118,119,-120,121,-122,123,-127],
  'NS-WEN-5':[101,107,-114]
}))for(const n of units)studySide[building+'-'+abs(n)]=Math.sign(n)
function loft(f,q,len,w,flip,index,variant){
  const frame=f.item('bed'),deck=min(1.657,q.h-.745)
  const varnish=index%2?q.wood:walnut,rail=0xd7dad3
  const front=-w*.5
  for(const a of sides)for(const b of sides){
    frame.b(rail,a*(len*.5-.039),deck*.5,b*(w*.5-.039),.052,deck,.052,'metal')
  }
  frame.b(rail,0,deck-.047,0,len,.094,w,'metal')
  sleepSet(frame,q,0,deck,.009,len-.089,w-.092,flip)
  const fence=frame.child('rail')
  for(const a of [-.442,.189]){
    fence.r(rail,a*len*flip,deck,front+.018,a*len*flip,deck+.407,front+.018,.018)
  }
  fence.r(rail,-.442*len*flip,deck+.393,front+.018,.189*len*flip,deck+.393,front+.018,.021)
  fence.b(varnish,-.126*len*flip,deck+.182,front+.018,len*.613,.274,.034)
  const ladder=frame.child('rail')
  for(const a of [.249,.424]){
    ladder.r(rail,a*len*flip,.021,front-.014,a*len*flip,deck,front+.016,.021)
  }
  for(let i=1;i<=4;i++){
    const y=i*deck/5,z=front-.014+.03*i/5
    ladder.r(rail,.249*len*flip,y,z,.424*len*flip,y,z,.017)
  }
  const cabinet=frame.child('cabinet')
  cabinet.b(enamel,-.333*len*flip,(deck-.091)*.5,.012,.263*len,deck-.091,w-.119,'plastic')
  cabinet.b(varnish,-.333*len*flip,(deck-.09)*.5,front+.041,.251*len,deck-.152,.045)
  cabinet.b(rail,-.251*len*flip,.74,front+.01,.021,.239,.033,'metal')
  const t=frame.child('desk')
  // The worktop and shelf span from the wardrobe to the inner edge of
  // the bedpost. A drop bracket ties both to the deck independently.
  const inner=-.2015*len,outer=.5*len-.065,mid=(outer+inner)*.5*flip
  t.b(q.wood,mid,.730,.154,outer-inner,.048,w-.347)
  t.b(enamel,mid,1.224,w*.5-.157,outer-inner,.033,.219,'metal')
  t.b(rail,(inner+.019)*flip,(deck+.636)*.5,w*.5-.059,.036,deck-.739,.031,'metal')
  const accessory=(q.seed+index*7+(variant>0?2:0))%6
  if(accessory===2&&w>.844)monitor(t,q,.116*flip,.754,.231,false)
  else if(accessory===3)bottle(t,q,.351*flip,.754,.103)
  else books(t,q,.066*flip,.754,.141,accessory===1?2:1)
  const seat=f.item('chair')
  seat.c(q.wood,.106*len*flip,.437,front+.167,.147,.053,'wood')
  seat.c(steel,.106*len*flip,.223,front+.167,.029,.438)
  seat.c(steel,.106*len*flip,.023,front+.167,.142,.046)
  frame.about(0,1.32,front-.041,'上床下桌','床下的写字台和衣柜共用一套支架，踏梯一侧留出上下床的开口。')
}
function sleeping(q,room){
  const guest=room.use==='guest'
  const n=!guest&&q.depth>4.276?2:1
  const len=min(2.013,(q.depth-.107)/n-.058)
  // Keep all loft beds, ladders and study desks. In balcony rooms
  // move each complete pair toward the entry; the front cupboards use
  // the remaining space. This leaves a cross aisle to either rear leaf.
  const spare=q.depth-n*(len+.074),end=q.depth*.5-.087
  let shift=0
  for(const bay of room.bays||[]){
    const approach=dotOffset(bay.c,room.c,room.v)-(bay.approachDist??1.56)
    // In shallow dormitories a 504 mm counter still fits the same 438 mm
    // basin. Keep the original beds and the dressing facilities in place.
    const minimum=(bay.approachDist<.65&&spare>.783) ? .644 : .796
    shift=max(shift,min(spare-minimum,end-approach+.509))
  }
  for(const s of [q.side,-q.side]){
    const gap=q.bay(s),w=min(guest?1.25:.937,gap-.047)
    if(guest&&s!==q.side){
      const width=min(1.417,q.depth*.464)
      const f=q.atWall(s,-q.depth*.5+width*.5+.087,.32)
      const t=desk(f,q,0,0,width,.578)
      taskLight(t,q,-width*.351,.755,.117)
      books(t,q,.116,.755,-.025)
      if(gap>1.111)chair(f,q,0,-.557,1,true)
      const w2=min(1.34,q.depth-width-.281)
      locker(q.atWall(s,(q.depth-w2)*.5-.081,.251),q,0,0,w2,1.912,.465)
      continue
    }
    for(let i=0;i<n;i++){
      const x=(i===0?-1:1)*(q.seed&4?1:-1)
      const z=(q.depth-len)*.5-.087-(n-1-i)*(len+.074)-shift
      const f=q.atWall(s,z,w*.5+.012)
      if(!guest&&q.h>2.47){
        const inward=s*Math.sign(room.u[0]*room.v[1]-room.u[1]*room.v[0])
        const open=i===n-1&&studySide[room.id]===s
        loft(f,q,len,w,open?inward:x,i+(s>0?1:0),x)
      }
      else{
        const k=f.item('bed')
        k.b(walnut,0,.087,0,len-.136,.174,w-.117)
        k.b(q.wood,0,.264,0,len,.18,w)
        k.b(q.cloth,-len*.5,.605,0,.072,.98,w,'fabric')
        sleepSet(k,q,0,.354,0,len-.058,w-.021,1)
        k.about(0,.559,-w*.5,'床头与卧具','低矮木质床架配软包靠背，床尾采用同色滚边的折叠被。')
      }
    }
    const free=spare-shift
    if(spare>.783){
      const width=min(1.07,free-.14)
      const z=guest?q.depth*.5-len-width*.5-.161:-q.depth*.5+width*.5+.057
      // Two narrow return windows in the east wing look across the
      // original cabinet fronts. Turn both fittings onto the entrance
      // wall. The wider shoe cupboard fits the same stock in less depth.
      if(s<0&&(room.id==='HD-INT-5-345'||room.id==='HD-INT-5-445')){
        const wash=room.id==='HD-INT-5-345'
        const f=q.frame(-1.267,-1.6+(wash?.274:.193),0,true)
        if(wash)vanity(f,q,0,0,width,true)
        else locker(f,q,0,0,.892,1.879,.359,q.seed%3===1)
        continue
      }
      const f=q.atWall(s,z,.263)
      if(guest){
        const t=locker(f,q,0,0,width,.582,.49)
        taskLight(t,q,-.14,.582,.089)
      }else if(s===q.side&&q.seed%3!==2&&spare-.14>.768){
        // Keep the original basin and mirror even on a narrower counter.
        vanity(f,q,0,0,width,true)
      }else if(s!==q.side&&q.seed%3===0){
        const rack=f.item('cabinet')
        for(const a of sides)rack.b(steel,a*(width*.5-.024),.403,0,.041,.806,.367,'metal')
        for(const y of [.11,.342,.576,.797])rack.b(q.wood,0,y,0,width,.031,.364)
        bottle(rack,q,0,.813,0)
      }else locker(f,q,0,0,width,q.seed%5===0?1.32:1.879,.487,q.seed%3===1)
    }
  }
}

// A full upright with 52 separate white keys and 36 raised black keys.
// The keyboard is a silent visual prop. No score, recording or playback.
function practice(q){
  const s=q.bay(q.side)>1.236?q.side:-q.side
  const f=q.atWall(s,0,.377)
  const b=0x1c2022,lacquer=q.seed%3?0x2a2420:0x573728
  const k=f.item('equipment')
  k.b(lacquer,0,.594,.168,1.497,1.188,.319)
  k.b(b,0,1.188,.121,1.556,.063,.429)
  k.b(b,0,.683,-.057,1.519,.126,.537)
  k.b(brass,0,.883,.001,.136,.015,.017,'metal')
  for(const t of sides){
    k.b(lacquer,t*.708,.379,-.266,.074,.732,.082)
    k.b(b,t*.705,.791,-.173,.077,.136,.328)
    k.b(brass,t*.708,.036,-.137,.094,.072,.428,'metal')
  }
  const keys=k.child('equipment'),step=1.334/52
  for(let j=0;j<52;j++){
    const x=(j-25.5)*step
    keys.b(paper,x,.764,-.157,step-.0015,.036,.267,'plastic')
    if(j!==51&&j%7!==1&&j%7!==4)keys.b(b,x+step*.5,.797,-.107,.0147,.03,.156,'plastic')
  }
  for(const x of [-.07,0,.07])k.b(brass,x,.083,-.081,.034,.027,.19,'metal')
  const folio=k.child()
  folio.b(lacquer,0,.898,-.048,.694,.039,.122)
  for(const t of sides)folio.b(paper,t*.123,1.061,-.049,.236,.289,.019,'fabric')
  k.about(0,.846,-.354,'立式钢琴','从低音到高音共 88 个琴键，黑键按两枚、三枚成组。谱架下方可见三枚踏板。')
  if(q.bay(s)>.739){
    const tucked=q.bay(s)<=1.056
    const seat=f.item('chair'),z=tucked?-.207:-min(.721,q.bay(s)-.572)
    seat.b(b,0,.459,z,.58,.069,tucked?.294:.35,'fabric')
    for(const t of sides)seat.b(walnut,.234*t,.212,z,.057,.424,.269)
  }
  const g=q.atWall(-s,0,.221)
  locker(g,q,0,0,min(q.depth*.6,1.18),1.122,.385)
}
function stillLife(o,q,x,y,z){
  const k=o.child()
  const color=q.seed%2?0x709b97:0xceb486
  for(const [dy,h,r] of [[.032,.064,.083],[.105,.084,.119],[.19,.086,.13],[.26,.058,.098],[.341,.108,.058],[.405,.023,.073]]){
    k.c(color,x,y+dy,z,r,h,'ceramic')
  }
  k.c(0x3d5355,x,y+.417,z,.051,.004,'ceramic')
  k.c(brass,x,y+.187,z,.132,.014)
  return k
}
function landscape(o,q,x,y,z,w,slot){
  const k=o.child()
  k.b(walnut,x,y,z,w,w*.822,.052)
  k.b(0xe5dec7,x,y,z-.029,w*.931,w*.751,.013,'fabric')
  // Low relief panels. Mountain ridges, a bamboo study and tiled eaves
  // are built from the same destructible primitives as the easel.
  const variant=(q.seed+slot)%3
  const line=(a,b,c,d,color=q.plate,r=.009)=>{
    k.r(color,x+w*a,y+w*b,z-.045,x+w*c,y+w*d,z-.045,r,'wood')
  }
  if(variant===1){
    line(-.189,-.29,-.052,.312,q.plate,.016)
    line(-.096,-.29,.157,.25,0x678475,.012)
    line(-.161,-.151,-.292,.019)
    line(-.095,.125,.089,.222)
    line(.119,.17,.318,.212,0x57846f)
    for(const [a,b,dx,dy] of [[-.277,.013,-.083,.122],[-.291,.041,.019,.119],
       [.054,.207,.074,-.13],[.025,.199,.019,-.155],[.266,.199,.069,-.178],
       [.238,.194,-.016,-.129],[-.083,.271,-.12,.042]]){
      line(a,b,a+dx,b+dy,0x416953,.012)
    }
  }else if(variant===2){
    for(const [a,b,width] of [[-.185,.017,.361],[.133,-.064,.29]]){
      k.b(0xf3f0df,x+w*a,y+w*(b-.026),z-.04,w*width,w*.219,.014,'ceramic')
      k.b(q.plate,x+w*(a-.038),y+w*(b-.068),z-.05,w*.062,w*.129,.013)
      line(a-width*.585,b+.08,a,b+.182,ink,.017)
      line(a,b+.182,a+width*.585,b+.08,ink,.017)
      line(a-width*.51,b+.08,a+width*.51,b+.08,ink,.013)
    }
    line(-.382,-.15,.12,-.15,q.cloth,.007)
    line(-.275,-.21,.171,-.21,q.cloth,.007)
  }else for(const [i,color] of [0x83a59e,q.plate].entries()){
    const path=i?[[-.39,-.093],[-.271,.017],[-.112,-.055],[.032,.138],[.119,.022],[.224,.112],[.387,-.09]]:
      [[-.4,-.04],[-.21,.193],[-.122,.109],[.029,.236],[.234,.009],[.318,.078],[.391,.011]]
    const Z=z-.04-.013*i
    for(let j=1;j<path.length;j++){
      const [a,b]=path[j-1],[c,d]=path[j]
      k.r(color,x+w*a,y+w*b,Z,x+w*c,y+w*d,Z,.009,'wood')
    }
  }
  if(!variant)k.b(q.cloth,x,y-w*.139,z-.045,w*.742,.012,.012)
  k.b(0xa33c30,x+w*.32,y-w*.248,z-.045,w*.054,w*.062,.015)
  return k
}
function art(q,gallery=false){
  const gap=q.bay(q.side)
  const n=q.depth>4.331?2:1
  for(let i=0;i<n;i++){
    const z=(i-(n-1)*.5)*min(q.depth*.435,2.37)
    const shift=max(0,min(.812,(gap-1.349)*.462))
    const f=q.atWall(q.side,z,.323+shift),t=f.item('equipment')
    const wood=gallery?walnut:q.wood
    for(const s of sides)t.r(wood,s*.343,.018,-.209,s*.041,1.812,.051,.028,'wood')
    t.r(wood,0,.019,.261,0,1.812,.051,.028,'wood')
    t.b(wood,0,.795,-.151,.913,.055,.152)
    const sheet=landscape(t,q,0,1.167,-.155,.852,i)
    sheet.about(0,1.25,-.206,gallery?'江南小品':'写生画架','用细木线条和薄片拼出浅浮雕，右下角留出一枚朱色方印。')
    if(!gallery&&gap>1.316)stool(f,q,.035,-.736)
    else if(!gallery&&gap>.961)stool(f,q,.035,-min(.72,gap-.512))
    else if(!gallery&&q.depth>2.36)stool(q.atWall(q.side,z+.834,.321),q,0,0)
    const g=q.atWall(-q.side,z,.303+min(1.013,max(0,(q.bay(-q.side)-.697)*.612)))
    if(gallery){
      const plinth=g.item('cabinet')
      plinth.b(ink,0,.045,0,.558,.09,.505)
      plinth.b(q.lining,0,.551,0,.539,.922,.476,'plastic')
      plinth.b(walnut,0,1.039,0,.573,.054,.511)
      stillLife(plinth,q,0,1.066,0)
      plinth.b(brass,0,.861,-.244,.259,.081,.018,'metal')
    }else{
      const t=desk(g,q,0,0,min(1.31,q.depth/n-.23),.547)
      stillLife(t,q,-.214,.755,.041)
      const color=t.child()
      for(let j=0;j<3;j++){
        color.c(covers[(j+q.seed)%covers.length],.109+j*.119,.825,-.046,.045,.14,'ceramic')
        color.r(oak,.109+j*.119,.867,-.046,.076+j*.164,1.09,-.067,.009,'wood')
      }
    }
  }
}

function counter(f,q,w,food,store=''){
  const k=f.item('desk'),z=0
  k.b(ink,0,.084,z,w-.124,.168,.476,'metal')
  k.b(food?enamel:q.wood,0,.529,z,w-.069,.731,.51,food?'metal':'wood')
  k.b(food?steel:walnut,0,.933,z,w,.078,.582,food?'metal':'wood')
  k.b(q.plate,0,.584,z-.261,w-.069,.205,.02,'metal')
  k.label(0,.589,z-.274,min(w-.129,.783),.162,food?'取餐':store||'校园服务',q.plate)
  if(food){
    for(const s of sides)k.b(steel,s*(w*.5-.061),1.261,-.126,.05,.637,.051,'metal')
    k.b(silver,0,1.584,-.047,w,.042,.433,'metal')
    k.b(glass,0,1.375,-.173,w-.116,.364,.022,'glass')
    const tray=k.child()
    for(let j=0;j<3;j++){
      const x=(j-1)*w*.297
      tray.c(silver,x,1.005,.046,.134,.066)
      tray.c([0xb86540,0x7b9052,0xe1bc75][j],x,1.041,.046,.117,.016,'ceramic')
    }
    k.about(0,1.014,-.32,'取餐台','不锈钢台面上分开放置餐盘，玻璃挡板下方留有递盘空间。')
  }else{
    monitor(k,q,-w*.156,.972,.152)
    books(k,q,w*.312,.972,.041,2)
    if(store==='文印服务')k.about(0,1.093,-.325,store,'文印服务台对面有两台复印机，靠窗一侧留有电脑工位和纸张储物架。')
    else if(store==='值班室')k.about(0,1.093,-.325,store,'中间通道从宿舍走廊通向室外楼梯。值班台与钥匙板靠两侧实墙布置，长椅旁留出通行空间。')
    else if(store)k.about(0,1.093,-.325,store,'收银台旁的货架分层摆放饮料和日用品，备用货箱放在靠窗一侧。')
    else k.about(0,1.093,-.325,'校园服务台','服务台上有查询终端和资料册，侧边的柜子分格存放物品。')
  }
  return k
}
function dining(q){
  const s=q.side,w=min(2.447,q.depth*.466)
  counter(q.atWall(s,(q.depth-w)*.5-.061,min(1.159,q.bay(s)-.352)),q,w,true)
  for(const t of [s,-s]){
    const span=q.depth-(s===t?w+.301:0),gap=q.bay(t)
    const l=min(gap-.074,1.542)
    if(span<1.89||l<.555)continue
    const n=min(2,floor(span/1.89))
    for(let i=0;i<n;i++){
      const g=q.row(t,-q.depth*.5+(i+.5)*span/n,l,min(.292,(gap-l)*.5))
      const table=desk(g,q,0,0,l,.754,.742,q.lining)
      for(const a of sides){
        if(l>1.273&&n<2)for(const b of sides)chair(g,q,b*l*.217,-a*.647,a)
        else chair(g,q,0,-a*.648,a)
      }
      const tray=table.child()
      tray.b(0x9da9a7,0,.757,-.122,.425,.03,.294,'metal')
      tray.c(chalk,-.08,.799,-.122,.104,.057,'ceramic')
      tray.c(0xc0995d,-.08,.832,-.122,.088,.018,'ceramic')
      tray.c(q.accent,.117,.823,-.111,.047,.102,'ceramic')
    }
  }
}
// Roof service rooms are paired with the two existing steel tanks outside.
// These accessible paired vertical boosters and the switchgear are inferred.
// Give each pump its own isolated floor penetrations, so removing one pump
// never suspends the other pump's pipes in mid-air.
function pumpRoom(q,room){
  const wide=dotOffset(room.door,room.c,room.u)<0?1:-1
  const blue=[0x286892,0x236b79,0x2b689e][q.seed%3],navy=0x26495a
  const iron=0x475d61,red=0xba4134,turquoise=0x367f80
  const bay=q.atWall(-wide,.29,.288).item('cabinet')
  bay.b(iron,0,.048,0,.848,.096,.51,'metal')
  bay.b(silver,0,.968,0,.819,1.744,.492,'metal')
  bay.b(0xd4dad4,0,.968,-.259,.791,1.701,.027,'metal')
  bay.b(ink,.307,1.05,-.301,.032,.266,.052,'metal')
  for(let i=0;i<6;i++)bay.b(steel,0,.261+i*.041,-.275,.419,.013,.012,'metal')
  const display=bay.child()
  display.b(navy,0,1.344,-.289,.474,.262,.034,'metal')
  display.b(0x315650,0,1.352,-.307,.405,.191,.012,'plastic')
  for(const a of sides){
    for(let i=0;i<3;i++){
      const k=i+(a>0?3:0)
      display.r([red,0x399865,brass][i],a*.145+(i-1)*.071,1.043,-.275,a*.145+(i-1)*.071,1.043,-.309,.024)
      display.b(0x9bdca7,-.163+k*.054,1.35,-.314,.029,.036+.016*((q.seed+k)%5),.004,'plastic')
    }
  }
  const label=bay.child('sign')
  label.b(navy,0,1.648,-.277,.496,.131,.014,'metal')
  const air=room.label==='设备间'
  label.label(0,1.648,-.286,.48,.116,air?'通风控制':'供水控制',navy)
  if(air)return airHandling(q,wide)
  for(const s of sides){
    const k=q.atWall(wide,s*.671,.704).item('equipment')
    k.b(0x778384,0,.074,0,1.079,.148,.694,'concrete')
    k.b(ink,0,.164,0,.586,.032,.474,'metal')
    k.b(blue,0,.224,0,.513,.094,.39,'metal')
    k.c(blue,0,.36,0,.189,.206)
    k.c(navy,0,.472,0,.201,.039)
    k.c(silver,0,.72,0,.138,.459)
    k.c(iron,0,.721,0,.164,.034)
    for(const y of [.519,.925])k.c(iron,0,y,0,.172,.039)
    for(const a of sides){
      for(const b of sides)k.c(steel,a*.108,.721,b*.112,.014,.415)
      const X=a*.439
      k.r(turquoise,0,.367,0,X,.367,0,.066)
      k.r(iron,a*.252,.367,0,a*.297,.367,0,.108)
      k.r(turquoise,X,.367,0,X,.367,.473,.068)
      k.c(turquoise,X,a>0?.582:.184,.473,.069,a>0?1.164:.368)
      k.c(iron,X,.058,.473,.123,.116)
      if(a>0){
        k.r(turquoise,X,1.154,.473,X,1.154,.637,.068)
        k.r(iron,X,1.154,.623,X,1.154,.703,.106)
        for(const y of [.718,.889])k.c(brass,X,y,.473,.088,.037)
      }
    }
    const motor=k.child('equipment')
    motor.c(navy,0,1.027,0,.181,.169)
    motor.c(blue,0,1.259,0,.154,.319)
    motor.c(navy,0,1.433,0,.173,.047)
    motor.c(blue,0,1.491,0,.148,.073)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      motor.c(0x427e94,.153*Math.cos(a),1.255,.153*Math.sin(a),.013,.282)
    }
    const valve=k.child()
    valve.r(brass,.439,.797,.463,.439,.797,.195,.028)
    for(let i=0;i<10;i++){
      const a=i*Math.PI*.2,b=a+Math.PI*.2
      const x=.439+.129*Math.cos(a),y=.797+.129*Math.sin(a)
      valve.r(red,x,y,.195,.439+.129*Math.cos(b),.797+.129*Math.sin(b),.195,.014)
      if(i%2===0)valve.r(red,x,y,.195,.439,.797,.195,.009)
    }
    // The pressure gauge has its own rim, face, calibrated arc and pointer.
    const gauge=k.child()
    gauge.c(brass,-.439,.691,.179,.018,.649)
    gauge.r(iron,-.439,1.093,.199,-.439,1.093,.132,.108)
    gauge.r(chalk,-.439,1.093,.132,-.439,1.093,.123,.093)
    for(let i=0;i<7;i++){
      const a=i*Math.PI*.209-.4,x=Math.cos(a),y=Math.sin(a)
      gauge.r(ink,-.439+.068*x,1.093+.068*y,.12,-.439+.081*x,1.093+.081*y,.12,.004)
    }
    gauge.r(red,-.439,1.093,.114,-.439+s*.036,1.147,.114,.006)
    if(s===1)k.about(0,.771,-.18,'屋顶水泵房','屋顶原有两只钢制水箱。按用途补充的双泵机组旁设有手轮阀、压力表和供水控制柜。')
  }
}
// No evidence of storage tanks on the NS-A3 roofs. Use air handling and
// filtered supply units as inferred equipment in its existing service pods.
function airHandling(q,wide){
  const pitch=min(2.238,q.depth*.44)
  for(const s of sides){
    const k=q.atWall(wide,s*pitch*.5,.511).item('equipment')
    const slate=0x476671,trim=0x788982,duct=0xa6afae,body=0xc4cdca
    const w=min(1.762,pitch-.187)
    k.b(0x747e7e,0,.069,0,w+.034,.138,.862,'concrete')
    for(const a of sides)k.b(slate,a*w*.377,.201,0,.091,.126,.758,'metal')
    k.b(trim,0,.811,0,w,1.102,.787,'metal')
    k.b(body,0,.81,-.399,w-.058,1.042,.034,'metal')
    const filter=k.child()
    filter.b(slate,-.129*w,.871,-.423,.612*w,.763,.022,'metal')
    for(let i=0;i<10;i++)filter.b(duct,-.129*w,.554+i*.07,-.443,.567*w,.036,.043,'metal')
    k.b(steel,w*.314,.822,-.421,.287*w,.991,.029,'metal')
    k.b(body,w*.314,.822,-.439,.265*w,.961,.016,'metal')
    k.b(ink,w*.244,.841,-.468,.024,.225,.048,'metal')
    for(let i=0;i<3;i++)k.b([slate,brass,0x598668][i],w*.291+i*.057,1.11,-.461,.037,.04,.024,'plastic')
    const chimney=k.child('equipment')
    const vent=w*.61,y=q.h-.021
    chimney.b(duct,0,(1.36+y)*.5,0,vent,y-1.36,.576,'metal')
    for(const z of [1.393,1.62,y-.369,y-.028])chimney.b(trim,0,z,0,vent+.051,.041,.614,'metal')
    for(const a of sides)chimney.b(0xbbc1bf,vent*.477*a,(1.36+y)*.5,-.296,.038,y-1.36,.023,'metal')
    if(s===1)k.about(0,1.064,-.483,'屋面设备间','按屋面设备间的用途布置了两台通风机组。进风格栅和检修面板朝向过道，顶部接入风管。')
  }
}
// Matching the two signs on each NS-RISE front. Adapt arcade.js's copy
// machine to a wall bay and retain a clear view through the shop windows.
function photocopier(f){
  const k=f.item('equipment')
  k.b(ink,0,.045,0,.761,.09,.649,'metal')
  k.b(0xc3c5bd,0,.49,0,.819,.806,.71,'plastic')
  k.b(steel,0,.947,.048,.797,.126,.597,'metal')
  k.b(0xd8d8d3,0,1.076,0,.884,.133,.769,'plastic')
  k.b(ink,0,1.184,.126,.642,.084,.339,'plastic')
  k.b(enamel,.367,1.166,.111,.188,.143,.438,'plastic')
  for(let j=0;j<3;j++){
    k.b(enamel,0,.221+j*.221,-.367,.724,.206,.041,'metal')
    k.b(steel,0,.26+j*.221,-.395,.213,.037,.019,'metal')
  }
  const control=k.child()
  control.b(ink,-.265,1.112,-.398,.247,.205,.109,'plastic')
  control.b(0x668c8e,-.265,1.112,-.458,.203,.159,.021,'glass')
  control.b(0xcedade,-.301,1.131,-.471,.098,.072,.005,'plastic')
  const stock=k.child()
  stock.b(paper,-.065,1.238,.144,.441,.024,.294,'plastic')
  stock.b(paper,.061,.897,-.299,.419,.009,.274,'plastic')
  return k
}
function shopStock(f,q,drinks){
  const k=f.item('cabinet'),w=1.382
  k.b(enamel,0,.861,.201,w,1.722,.037,'metal')
  for(const a of sides)k.b(steel,a*(w*.5-.018),.861,0,.036,1.722,.422,'metal')
  for(let j=0;j<4;j++){
    const y=.155+j*.414
    k.b(silver,0,y-.015,0,w-.067,.03,.411,'metal')
    k.b(q.plate,0,y-.013,-.212,w-.067,.036,.013,'plastic')
    for(let i=0;i<5;i++){
      const unit=k.child(),x=(i-2)*.249,h=.182+.019*((i+j+q.seed)%5)
      const tone=covers[(q.seed+i+3*j)%covers.length]
      if(drinks&&j!==0){
        unit.c(tone,x,y+h*.5,-.057,.073,h,'plastic')
        unit.c(paper,x,y+h*.55,-.057,.074,h*.316,'plastic')
        unit.c(ink,x,y+h+.017,-.057,.058,.034,'plastic')
      }else{
        unit.b(tone,x,y+h*.5,-.031,.191,h,.271,'plastic')
        unit.b(paper,x,y+h*.667,-.168,.152,.055,.006,'plastic')
      }
    }
  }
}
function riseStore(q,title){
  const print=title==='文印服务',s=q.side
  const f=q.atWall(s,-.982,.754)
  counter(f,q,1.876,false,title)
  stool(f,q,.471,.527,.589)
  // Fixtures end before the street glazing. The low display and work
  // table face the aisle, leaving the full width of the rear window clear.
  if(print){
    for(const z of [-1.801,-.387])photocopier(q.atWall(-s,z,.447))
    stack(q.atWall(s,1.114,.267),q,0,0,1.54,true)
    const station=q.atWall(-s,1.386,.324)
    const t=desk(station,q,0,0,1.478)
    monitor(t,q,-.204,.755,.152)
    books(t,q,.477,.755,-.061,2)
    chair(station,q,-.173,-.526,1,true)
  }else{
    shopStock(q.atWall(-s,-1.738,.236),q,false)
    shopStock(q.atWall(-s,-.079,.236),q,true)
    stack(q.atWall(-s,1.563,.269),q,0,0,1.508,true)
    shopStock(q.atWall(s,1.049,.236),q,true)
  }
}
// A secondary staircase now meets the far door of this former dorm bay.
// Leave both centerlines clear. Numbering is an inferred game location.
function landingOffice(q){
  const desk=q.atWall(-1,-.625,.711)
  counter(desk,q,1.946,false,'值班室')
  stool(desk,q,.384,.498,.562)
  locker(q.atWall(-1,1.727,.251),q,0,0,1.332,1.872,.456,true)
  sofa(q.atWall(1,1.521,.357),q,1.543)
  standingLight(q.atWall(1,.431,.287),q,0,0)
  // Small wall-mounted key board. Keep the hooks and tags attached to it.
  const board=q.atWall(1,-.756,-.028).item('cabinet')
  board.b(walnut,0,1.471,0,1.37,.756,.061)
  board.b(q.wood,0,1.471,-.034,1.283,.68,.022)
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.193
    for(let j=0;j<2;j++){
      const y=1.667-j*.289
      board.r(brass,x,y,-.041,x,y,-.082,.012)
      if((i+2*j)%5===1)continue
      const tag=board.child()
      tag.r(steel,x,y,-.072,x,y-.104,-.072,.008)
      tag.b(j?q.cloth:q.accent,x,y-.126,-.072,.071,.104,.022,'plastic')
      tag.b(chalk,x,y-.112,-.084,.051,.027,.004,'plastic')
    }
  }
}
// The two crowns above the south gate are unglazed. Place the lighting
// controls beside the landing, with tools and a folded ladder opposite.
function gateWorkshop(q){
  const s=q.id==='NS-GATE-601'?1:-1
  const panel=q.atWall(s,-.845,.339).item('cabinet')
  panel.b(ink,0,.063,0,1.27,.126,.601,'metal')
  panel.b(steel,0,1.051,0,1.242,1.85,.589,'metal')
  for(const a of sides){
    const x=a*.302
    panel.b(enamel,x,1.052,-.305,.587,1.796,.028,'metal')
    panel.b(ink,x,1.529,-.332,.306,.191,.037,'plastic')
    panel.b(0x476a75,x,1.529,-.354,.268,.148,.012,'glass')
    panel.b(0xa3eace,x,1.512,-.363,.213,.015,.009,'light')
    panel.b(ink,a*.052,.921,-.349,.026,.161,.062,'metal')
    for(let j=0;j<3;j++){
      const p=x+.125*(j-1)
      panel.b(ink,p,1.202,-.337,.071,.071,.039,'metal')
      panel.b([0x77d589,0xffcf68,0x964131][j],p,1.202,-.362,.046,.046,.015,j===2?'plastic':'light')
      panel.b(0x5c6e75,x,.342+j*.048,-.323,.318,.015,.012,'metal')
    }
  }
  panel.about(0,1.34,-.413,'塔楼照明柜','这里按检修用途布置了照明控制柜、仪表和折叠梯。两侧柜门上的指示灯标记不同照明回路。')
  const seat=q.atWall(-s,-.976,.414)
  const table=desk(seat,q,0,0,1.876,.746,.83)
  monitor(table,q,-.139,.83,.139)
  taskLight(table,q,-.73,.83,.183)
  stool(seat,q,-.092,-.623,.515)
  const spare=table.child()
  spare.b(0xc27c35,.574,.934,0,.466,.208,.303,'plastic')
  spare.b(ink,.574,1.047,0,.47,.022,.309,'plastic')
  spare.r(ink,.464,1.074,0,.684,1.074,0,.022)
  for(const a of sides)spare.b(brass,.574+a*.155,.999,-.156,.032,.081,.018,'metal')
  stack(q.atWall(s,1.184,.276),q,0,0,1.421,true)
  const ladder=q.atWall(-s,.989,.348).item('equipment')
  for(const a of sides){
    const x=a*.265
    for(const t of sides){
      ladder.b(ink,x,.044,t*.254,.081,.088,.098,'plastic')
      ladder.r(silver,x,.073,t*.254,x,2.317,t*.039,.031)
    }
    ladder.b(q.accent,x,2.312,0,.094,.111,.182,'metal')
  }
  for(let j=1;j<=8;j++){
    const y=.247*j
    ladder.b(steel,0,y,-.261+.096*y,.526,.047,.103,'metal')
  }
  ladder.b(q.accent,0,2.36,0,.596,.049,.179,'plastic')
}
function service(q,storage=false){
  const s=q.side
  for(const a of [s,-s]){
    const n=q.depth>6.6?3:q.depth>3.45?2:1
    if(storage&&q.bay(a)>1.824&&q.depth>4.3){
      const f=q.row(a,(a===s?-.21:.22)*q.depth,.688,.078)
      const cart=f.item('equipment')
      cart.b(0x496676,0,.178,0,.686,.089,.913,'metal')
      for(const b of sides){
        for(const e of sides)cart.b(ink,b*.258,.072,e*.346,.079,.144,.134,'plastic')
        cart.c(steel,b*.269,.586,.396,.017,.796)
      }
      cart.b(steel,0,.985,.396,.572,.038,.041,'metal')
      const box=cart.child()
      box.b(0xb99167,0,.433,-.087,.546,.421,.581,'fabric')
      box.b(0xcfb799,0,.437,-.088,.063,.431,.587,'plastic')
    }
    for(let i=0;i<n;i++){
      const span=q.depth/n,w=min(storage?1.564:1.964,span-.25)
      const z=((i+.5)/n-.5)*q.depth
      if(storage){
        if(a===q.doorSide&&q.bay(a)<.585){
          // Shallow lockers clear the narrow return beside the rear stairs.
          const k=locker(q.atWall(a,z,.156),q,0,0,w,1.911,.281,true)
          k.about(0,1.281,-.188,'薄型储物柜','门侧的浅柜存放小件用品，柜门朝向过道。')
        }else if(i===n-1&&a!==s){
          // Four outer stores look through a bank of three side lights.
          // Move only their end locker next to the inner door. A shallower
          // case keeps its original two doors clear of the adjacent rack.
          const jamb=q.id==='NS-HILLSIDE-107'||q.id==='NS-HILLSIDE-207'||
            q.id==='NS-HILLSIDE-304'||q.id==='NS-HILLSIDE-307'
          if(jamb)locker(q.frame(a*1.61,-q.depth*.5+.208,0,true),q,0,0,w,1.911,.39,true)
          else locker(q.atWall(a,z,.273),q,0,0,w,1.911,.49,true)
        }else{
          const k=stack(q.atWall(a,z,.265),q,0,0,w,true)
          k.about(0,1.305,-.293,'分层物资架','三层钢制层架保留底部离地间隙，纸箱封条和标签均朝向过道。')
        }
      }else if(a===s&&i===floor(n*.5)){
        const offset=min(1.142,q.bay(a)-.349)
        const f=q.atWall(a,z,offset)
        counter(f,q,w,false)
        if(offset>.791)stool(f,q,.167,.582,.578)
      }
      else if(a!==s&&i===0)stack(q.atWall(a,z,.193),q,0,0,w)
      else locker(q.atWall(a,z,.265),q,0,0,w,1.879,.476,true)
    }
  }
}
function sofa(f,q,w){
  const k=f.item('chair'),n=w>1.61?3:2
  k.b(walnut,0,.121,0,w-.067,.242,.541)
  k.b(q.cloth,0,.287,0,w,.134,.615,'fabric')
  for(const s of sides)k.b(q.cloth,s*(w*.5-.066),.473,0,.133,.429,.628,'fabric')
  const sw=(w-.27)/n
  for(let i=0;i<n;i++){
    const x=(i+.5-n*.5)*sw
    k.b(q.lining,x,.421,-.071,sw-.012,.142,.488,'fabric')
    k.b(q.cloth,x,.627,.216,sw-.012,.554,.199,'fabric')
  }
  return k
}
function standingLight(f,q,x,z){
  const k=f.item('lamp')
  k.c(ink,x,.036,z,.164,.072)
  k.c(brass,x,.801,z,.018,1.487)
  k.c(q.lining,x,1.513,z,.211,.266,'fabric')
  k.c(0xffeac0,x,1.379,z,.186,.014,'light')
}
function lounge(q,through=false){
  for(const s of [q.side,-q.side]){
    const n=q.depth>6.323?2:1
    const span=q.depth/n,width=min(2.133,span-.98)
    for(let i=0;i<n;i++){
      // The side entrance opens onto a shallow stone landing. Keep its
      // whole width behind the last sofa, including the inset sill strips.
      const landing=q.id==='HX-INT-4-112'&&s===1&&i===1
      const z=((i+.5)/n-.5)*q.depth-(landing?.568:0)
      const f=q.atWall(s,z,.344)
      const k=sofa(f,q,width)
      k.about(0,.702,-.358,'休息区','分体软垫和靠背沿墙布置，旁边的落地灯为阅读留出一角。')
      if(q.bay(s)>1.721){
        // A through lounge may have its two door centres offset.
        // A shallower coffee table keeps the full rear doorway usable.
        const at=through?-.887:-1.059
        const t=desk(f,q,0,at,1.139,through?.434:.518,.434)
        books(t,q,-.133,.434,through?-.908:-1.08,2)
        bottle(t,q,.302,.434,through?-.951:-1.123)
      }
      standingLight(f,q,width*.5+.246,0)
    }
  }
}
function tableTennis(f,q){
  const k=f.item('equipment')
  const surface=q.seed%2?0x367567:0x365e82
  k.b(surface,0,.736,0,2.74,.048,1.525,'plastic')
  for(const a of sides){
    k.b(chalk,0,.762,a*.742,2.718,.005,.019,'plastic')
    k.b(chalk,a*1.352,.762,0,.02,.005,1.499,'plastic')
    k.b(steel,0,.802,a*.826,.032,.243,.032,'metal')
    k.b(steel,0,.727,a*.771,.051,.041,.128,'metal')
    for(const b of sides)k.b(ink,a*1.048,.356,b*.519,.069,.712,.069,'metal')
  }
  k.b(chalk,0,.762,0,2.696,.005,.011,'plastic')
  const net=k.child('equipment')
  net.b(0x414d51,0,.839,0,.019,.156,1.648,'fabric')
  net.b(chalk,0,.917,0,.026,.021,1.65,'fabric')
  const paddle=k.child()
  paddle.c(0x943630,-.968,.774,-.389,.087,.024,'plastic')
  paddle.b(oak,-1.087,.774,-.389,.15,.021,.033)
  k.about(-.743,.792,-.774,'乒乓球台','球网从台面两侧伸出，白色边线和中线分别标记台面边缘和双打区域。')
}
function treadmill(f,q){
  const k=f.item('equipment')
  k.b(ink,0,.108,0,1.867,.216,.609,'metal')
  k.b(0x4b5053,0,.223,0,1.457,.017,.489,'plastic')
  for(const a of sides){
    k.b(silver,0,.229,a*.274,1.623,.028,.039,'metal')
    k.r(ink,.705,.116,a*.26,.522,1.279,a*.26,.039)
    k.r(ink,.572,1.042,a*.26,.121,1.078,a*.26,.034)
  }
  k.b(steel,.549,1.237,0,.221,.143,.583,'metal')
  k.b(q.plate,.43,1.248,0,.022,.112,.281,'plastic')
  k.b(0x9d3b32,.412,1.24,.215,.054,.047,.049,'plastic')
  k.about(.259,1.017,-.302,'跑步机','跑带两侧设有防滑边条，前方立架与控制台相连。')
}
function weightStation(f,q){
  const shelf=f.item('equipment')
  for(const s of sides){
    shelf.b(steel,s*.714,.497,0,.06,.994,.382,'metal')
    shelf.b(ink,s*.714,.031,0,.076,.062,.517,'plastic')
  }
  for(let j=0;j<2;j++){
    const top=.386+j*.444
    shelf.b(ink,0,top-.032,0,1.493,.064,.398,'metal')
    for(let i=-1;i<=1;i++){
      const x=i*.434,r=.094+.023*(1-j)+i*.013
      const weight=shelf.child()
      weight.r(silver,x-.153,top+r,0,x+.153,top+r,0,.019)
      for(const t of sides){
        weight.r(j?q.plate:ink,x+t*.094,top+r,0,x+t*.166,top+r,0,r,'plastic')
      }
    }
  }
  const bench=f.item('chair')
  bench.b(q.cloth,0,.45,-.872,1.438,.095,.397,'fabric')
  bench.b(steel,0,.365,-.872,1.302,.076,.108,'metal')
  for(const s of sides){
    bench.b(steel,.525*s,.172,-.872,.073,.344,.083,'metal')
    bench.b(ink,.525*s,.036,-.872,.108,.072,.431,'plastic')
  }
}
function wallBars(f,q){
  const k=f.item('equipment')
  const h=min(q.h-.281,2.379)
  for(const t of sides){
    k.b(q.wood,t*.43,h*.5,0,.067,h,.121)
    for(const y of [.192,h-.14])k.b(steel,t*.43,y,.107,.088,.046,.19,'metal')
  }
  for(let i=1;i<=10;i++)k.r(q.wood,-.406,i*h/11,0,.406,i*h/11,0,.024,'wood')
  k.r(steel,-.455,h-.053,-.157,.455,h-.053,-.157,.026)
  for(const t of sides)k.b(steel,t*.43,h-.053,-.077,.056,.055,.187,'metal')
  k.about(0,1.377,-.09,'训练肋木','两根立柱之间有十根圆木横档，顶端另装向外伸出的金属横杆。')
}
// The south wing is shared floor space. All existing doors remain on
// the perimeter. Two pairs of tables flank the north/south entrance line,
// each with a bench looking towards the table and a separate ceiling strip.
export function southSportsHall(s,out){
  const {l}=s
  if(s.b.id!=='NS-GYM'||l.n>2)return
  const h=l.top-l.y
  for(const side of sides)for(const row of sides){
    const x=215.504+side*(l.n===1?16.6:14.1)
    const z=753.263+row*4.281
    const id=s.id+'/sport'+side+'_'+row
    const frame=fixtureFrames([x,z],[1,0],[0,-1],l.y,id,0x244b6c,out)
    tableTennis(frame(0,0),{seed:l.n})
    const light=frame(0,0).item('lamp')
    light.b(silver,0,h-.026,0,2.38,.052,.288,'metal')
    light.b(0xfff5df,0,h-.061,0,2.33,.024,.251,'light')
    const bench=frame(-side*6.37,0,-side).item('chair')
    for(const j of [-1,0,1])bench.b(oak,0,.452,j*.148,2.031,.061,.136)
    for(const j of sides){
      bench.b(steel,j*.731,.222,0,.067,.4,.38,'metal')
      bench.b(ink,j*.731,.018,0,.139,.036,.424,'plastic')
    }
  }
}
function sports(q){
  for(const s of [q.side,-q.side]){
    const gap=q.bay(s)
    if(s===q.side&&q.depth>3.81&&gap>1.793){
      if(q.seed%4===3){
        const n=q.depth>5.78?3:2
        for(let i=0;i<n;i++)wallBars(q.atWall(s,((i+.5)/n-.5)*q.depth,.143),q)
      }else tableTennis(q.atWall(s,0,.877+(gap-1.793)*.54),q)
    }else if(s!==q.side&&gap>1.644&&q.depth>4.078){
      const span=q.depth>6.451?.321:.244
      const swap=q.seed%3===1?-1:1
      weightStation(q.atWall(s,-swap*q.depth*span,.291),q)
      treadmill(q.atWall(s,swap*q.depth*span,max(.343,gap*.371)),q)
      if(span>.3)treadmill(q.atWall(s,0,max(.343,gap*.371)),q)
    }else{
      const n=q.depth>5.13?2:1
      for(let i=0;i<n;i++)treadmill(q.atWall(s,(i-(n-1)*.5)*q.depth*.5,max(.343,gap*.371)),q)
    }
  }
}
function washroom(q){
  const s=q.side,n=min(3,max(1,floor(q.depth/1.156)))
  for(let i=0;i<n;i++){
    const inset=q.id==='HD-ART-4-413'?.611:/^NS-A6-[45]13$/.test(q.id)?.427:0
    const z=((i+.5)/n-.5)*q.depth-(i===n-1?inset:0),w=min(1.256,q.depth/n-.14)
    const f=q.atWall(s,z,.274)
    const k=vanity(f,q,0,0,w,true)
    k.about(0,.961,-.291,'盥洗台','台盆上方是一体式立镜和灯带，给水管线收在下柜里。')
    const g=q.atWall(-s,z,.353),a=g.item('equipment')
    a.b(chalk,0,.548,.193,.389,.786,.192,'ceramic')
    a.c(chalk,0,.217,-.096,.159,.434,'ceramic')
    a.c(chalk,0,.435,-.096,.207,.144,'ceramic')
    a.c(0x9eafaf,0,.508,-.096,.151,.013,'ceramic')
    a.c(steel,0,.952,.19,.033,.022)
    const d=min(q.bay(-s)-.118,1.278)
    for(const t of sides){
      const partition=g.item('cabinet')
      partition.b(steel,t*w*.5,.114,-d*.5+.319,.04,.228,.166,'metal')
      partition.b(q.lining,t*w*.5,1.038,-d*.5+.319,.036,1.624,d,'plastic')
    }
  }
}

function noticeboard(q,use){
  // Clear the worktop, the monitor and the upper air-conditioner grille.
  const gap=q.returnGap?.[q.side>0?0:1]
  const pier=q.id==='NS-A3-105'
  const labEnd=q.id==='NS-W1-101'||q.id==='NS-W1-114'
  const along=labEnd?-2.129:q.cross?.991:pier?-.705:gap?-gap*.5:q.depth*.041
  const request=q.mounting?.[1],front=request==='entry'
  const side=q.entry>0?-1:1,space=q.w*.5-.782-side*q.entry
  const f=front?q.frame(q.entry+side*(.782+space*.5),-q.d*.5+.022,0,true):
    q.atWall(-q.side,request??along,-.038+q.stand[-q.side])
  const k=f.item('equipment')
  const width=min(pier?1.166:1.419,q.depth*.367,front?space-.2:Infinity),h=.705
  k.b(walnut,0,1.675,0,width,h,.041)
  k.b(0xbba17f,0,1.675,-.025,width-.056,h-.059,.016,'fabric')
  k.b(q.plate,0,1.931,-.041,width-.056,.134,.016,'metal')
  const title=use==='office'?'资料':use==='dining'?'取餐':'学习交流'
  k.label(0,1.931,-.051,.563,.112,title)
  const n=width>1.19?4:width>.86?3:2
  for(let i=0;i<n;i++){
    const page=k.child()
    const x=((i+.5)/n-.5)*(width-.12),y=1.796-((i+q.seed)%3)*.036
    page.b(i%3===0?q.lining:paper,x,y-.15,-.039,.212,.312,.011,'plastic')
    page.b(i%2?q.plate:q.accent,x,y-.061,-.048,.157,.027,.007,'plastic')
  }
}
function highWallUnit(q){
  const gap=q.returnGap?.[q.side>0?0:1]
  const request=q.mounting?.[2]
  const along=q.cross?.991:q.id==='NS-A3-105'?-.705:gap?-gap*.5:-q.depth*.244
  const f=request==='entry'?q.frame(q.entry,-q.d*.5+.104,0,true):
    q.atWall(-q.side,request??along,.044+q.stand[-q.side])
  const k=f.item('equipment')
  const y=min(2.628,q.h-.387)
  k.b(enamel,0,y,0,.923,.277,.207,'plastic')
  k.b(0x515c60,0,y-.096,-.114,.821,.056,.023,'metal')
  k.b(chalk,0,y+.035,-.109,.908,.148,.021,'plastic')
  k.b(0x86d4c7,.361,y+.02,-.122,.042,.018,.009,'light')
}

// The original display bays were built in facade coordinates. Recreate
// their fittings in the shared room writer so each one keeps its visible
// surface, collision volume, local damage group and circulation clearance.
// The study palette and placement seed match architecture.js / qingteng.js.
const studySeed=(()=>{
  let a=196613
  for(const c of 'study')a=Math.imul(16777619,a^c.charCodeAt(0))
  return (i,j)=>{
    let x=a^Math.imul(i+1,116429)^Math.imul(j+3,47901)
    x=Math.imul(x^(x>>>15),2246822519)
    x=Math.imul(x^(x>>>13),3266489917)
    return ((x^(x>>>16))>>>0)/4294967296
  }
})()
function salonVase(k,x,y,z,h,tint=0x527a45){
  k.c(0x83786b,x,y+h*.136,z,h*.137,h*.273,'ceramic')
  k.c(0xc8bda7,x,y+h*.267,z,h*.168,h*.046,'ceramic')
  k.c(0x53412e,x,y+h*.291,z,h*.146,h*.013,'ceramic')
  const top=y+h*.297
  for(let j=0;j<9;j++){
    const u=Math.cos(j*2.4),v=Math.sin(j*2.4),scale=(j+.5)/9
    const X=x+u*h*.115,Z=z+v*h*.115,Y=top+h*(.49-.247*scale)
    k.r(0x426442,x,top,z,X,Y,Z,h*.011,'wood')
    k.r(j%2?tint:0x698844,X,Y,Z,X+u*h*(.06+.107*scale),
      Y+h*(.257-.205*scale),Z+v*h*(.06+.107*scale),h*.035,'fabric')
  }
}
// residence.js, ground floors of the two common rooms. Keep the 43
// battens, pale worktop, monitor, independent desk plaque and plant.
function dutyOffice(q,east=false){
  const f=q.atWall(1,east?-1.607:-.449,1.714),k=f.item('desk')
  const sx=min(1,(q.depth-1.003)/3.542),X=n=>n*sx
  k.b(0xa2795c,0,.479,0,X(3.416),.958,.862)
  k.b(0xe5e6e4,0,.9895,0,X(3.542),.063,.99)
  k.b(0x997358,0,.149,-.446,X(3.441),.136,.114)
  for(let i=-21;i<=21;i++)k.b(0xb18761,X(i*.078),.591,-.443,X(.032),.682,.032)
  const pc=k.child('equipment'),x=X(-.702)
  pc.b(0x3e484f,x,1.192,.192,.075,.342,.092,'metal')
  pc.b(0x384044,x,1.47,.19,.76,.501,.056,'plastic')
  pc.b(0x1f2526,x,1.427,.149,.269,.04,.039,'metal')
  pc.b(0x3e484f,x,1.037,.192,.344,.032,.212,'metal')
  if(east){
    books(k,q,.589,1.021,-.16,2)
    k.about(.08,1.057,-.425,'值班室','南山东侧公共用房的值班台。门旁挂着原来的蓝色值班室牌，浅色台面下有 43 条木格栅。')
  }else{
    const sign=k.child('sign'),u=X(.589)
    sign.b(0x1a5ca2,u,1.1425,-.16,.513,.243,.061,'metal')
    sign.label(u,1.1425,-.193,.429,.192,'值班室',0x1a5ca2,0xedf2ee)
    sign.about(u,1.143,-.213,'值班室','南山西侧公共用房的值班台。浅色台面下有 43 条木格栅，蓝色桌牌旁摆放电脑和盆栽。')
  }
  salonVase(k.child(),X(1.419),1.021,-.137,.514)
  // A clear route beside the shortened counter leads to the staff seat.
  chair(f,q,x,.942,-1,true)
  locker(q.atWall(1,.251,.217),q,0,0,1.405,1.628,.358,true)
  sofa(q.atWall(-1,-.151,.356),q,1.677)
  salonVase(q.atWall(-1,1.119,.391).item('prop'),0,0,0,1.091,0x558556)
  if(east){
    // Leave a free loop behind the desk to the records and parcel shelves.
    const left={...q,side:1}
    noticeboard(left,'office')
    highWallUnit(left)
    stack(q.atWall(1,2.736,.274),q,0,0,2.34,true)
    locker(q.atWall(-1,3.118,.274),q,0,0,1.673,1.934,.407)
    sofa(q.atWall(-1,-2.84,.356),q,2.11)
    salonVase(q.atWall(1,-3.896,.413).item('prop'),0,0,0,1.537,0x558556)
  }
}
// qingteng.js, first-floor salon. Keep all 12 by 4 original framed
// compositions. Each one has a separate mount, inset and brass accent.
function timeGallery(q){
  const f=q.atWall(1,0,.092),wall=f.item('equipment')
  const w=min(7.591,q.depth-.174),h=min(4.171,q.h-.09)
  wall.b(0xefdacc,0,h*.5,0,w,h,.205,'plastic')
  wall.b(0x524338,0,1.956,-.144,5.28,1.507,.083)
  const title=wall.child('sign')
  title.b(0xefdacc,0,2.967,-.115,2.389,.435,.025)
  title.label(0,2.967,-.13,2.147,.396,'闪亮的时光',0xefdacc,0x2e3538)
  for(let j=0;j<12;j++)for(let i=0;i<4;i++){
    const x=(j-5.5)*.429,y=1.452+i*.342,v=studySeed(i,j)
    const frame=wall.child()
    frame.b(0xeee2d3,x,y,-.196,.387,.289,.021)
    frame.b([0x945146,0xbb7679,0x525456,0xb79563][floor(v*4)],x,y,-.21,.356,.253,.008,'fabric')
    frame.b(0xdec69f,x+.031,y-.024,-.217,.117+v*.134,.049,.005,'metal')
  }
  wall.about(0,1.95,-.237,'闪亮的时光','国际教育组团的接待展墙。四排相框沿深色边框排列，台面后方留有近看展品的通道。')
  for(let j=0;j<4;j++){
    const lamp=f.item('lamp'),x=(j-1.5)*1.596
    lamp.c(0x242c33,x,q.h-.099,-1.37,.061,.198,'metal')
    lamp.c(0xffefd0,x,q.h-.2,-1.37,.054,.015,'light')
  }
  const deskFrame=q.atWall(1,-.095,1.552),k=deskFrame.item('desk'),scale=.764
  k.b(0xb08863,0,.497,0,4.973*scale,.994,.839*scale)
  k.b(0xefe0c9,0,1.043,-.026,5.131*scale,.098,.957*scale)
  k.b(0x795b41,0,.301,-.327,4.814*scale,.076,.018)
  const pc=k.child('equipment'),x=1.224*scale
  pc.b(0x2e353a,x,1.406,.083,.876,.472,.071,'plastic')
  pc.b(0x363738,x,1.171,.132,.081,.196,.055,'metal')
  pc.b(0x50534f,x,1.1065,.132,.413,.029,.217,'metal')
  const waiting=q.atWall(-1,.21,.48)
  sofa(waiting,q,2.415)
  salonVase(q.atWall(-1,-1.836,.566).item('prop'),0,0,0,1.816)
  salonVase(q.atWall(-1,1.994,.552).item('prop'),0,0,0,1.342,0x487a42)
}
// Keep the 6 bays x 3 shelves x 7 books, and the twelve places of the
// original study table. Shorten its length so a visitor can walk round it.
function salonReading(q){
  const brown=0xa77551,rim=0x524338
  const k=q.atWall(1,0,.269).item('cabinet')
  const sx=min(1,(q.depth-.232)/7.233)
  k.b(0xa08d71,0,1.248,0,7.233*sx,2.496,.539)
  k.b(rim,0,1.532,-.269,6.716*sx,1.707,.035)
  const colors=[0x9c4a38,0x927354,0xb4a783,0x71563b,0x344053]
  for(let j=0;j<6;j++){
    const x=-5.941+j*1.106+3.17
    k.b(brown,(x+.531)*sx,1.532,-.368,.053*sx,1.704,.323)
    for(let row=0;row<3;row++){
      const y=.674+row*.571
      k.b(brown,x*sx,y,-.353,1.107*sx,.048,.475)
      for(let i=0;i<7;i++){
        const v=studySeed(i+7*j,row),h=.311+.092*v
        k.child().b(colors[floor(v*5)],(x-.414+i*.103)*sx,y+.024+h*.5,-.42,.088*sx,h,.251,'fabric')
      }
    }
  }
  k.about(0,1.38,-.616,'阅览室的书墙','六格木书柜里摆着 126 本书。对面的长桌有十二个座位，每个座位都备有纸、笔和杯子。')
  const f=q.frame(-2.37,0),table=f.item('desk')
  table.b(brown,0,.765,0,1.634,.073,4.106)
  table.b(rim,0,.6895,0,1.536,.078,3.985)
  for(const s of sides){
    for(const z of [-1.859,0,1.859])table.b(rim,s*.644,.32525,z,.081,.6505,.136)
    for(let i=0;i<6;i++){
      const x=s*(1.147+.046*Math.sin(i*2)),z=(i-2.5)*.695+s*.046
      const p=f.item('chair')
      p.b(0x43372e,x,.427,z,.499,.091,.553)
      p.b(0x38332f,x+s*.233,.644,z,.108,.528,.553)
      p.b(0x645447,x+s*.24,.908,z,.097,.069,.554)
      for(const t of sides){
        p.b(0x676361,x+.012,.482,z+t*.282,.422,.036,.032,'metal')
        for(const a of sides)p.b(0x55565a,x+a*.184,.191,z+t*.216,.032,.382,.037,'metal')
      }
      table.child().b(0xf7eedc,s*.574,.807,z,.307,.011,.216,'fabric')
      table.child().b(0x6d7074,s*.593,.806,z+.152,.136,.009,.013,'metal')
      table.child().c(0xf2ece0,s*.341,.8575,z-.19,.043,.112,'ceramic')
    }
    f.item('lamp').b(0xfff5df,s*.71,q.h-.024,0,.061,.048,3.918,'light')
  }
}
// The two cabinet-and-bench bays above the original reading salon. Leave a
// cross-aisle at both ends of each row to reach the lower shelves.
function salonUpper(q,s){
  const width=min(5.886,q.depth-.242)
  const k=q.atWall(s,0,.39).item('cabinet')
  k.b(0xd4c6b6,0,1.141,0,width,2.282,.785)
  const row=q.atWall(s,0,2.396)
  for(let j=0;j<4;j++){
    k.b(0x60564a,0,.343+j*.481,-.45,width-.005,.054,.38)
    const seat=row.item('chair'),x=(j-1.5)*1.033
    seat.b(0x524338,x,.187,0,.831,.374,.566)
    seat.b(0xa77551,x,.418,0,.958,.088,.731)
  }
  k.about(0,1.386,-.65,'国际教育组团 · 二楼','上层休息区沿用原有的浅色壁柜和深木色座凳。绕过座凳两端，可以走近壁柜。')
  q.atWall(s,0,1.614).item('lamp').b(0xfff5df,0,q.h-.022,0,5.184,.044,.073,'light')
  if(s===1){
    sofa(q.atWall(-s,.164,.432),q,2.814)
    standingLight(q.atWall(-s,-1.688,.449),q,0,0)
    const table=desk(q.atWall(-s,.129,1.586),q,0,0,1.68,.632,.424,0xa77551)
    books(table,q,-.484,.424,0,2)
    salonVase(table.child(),.51,.424,0,.471)
    salonVase(q.atWall(-s,2.229,.418).item('prop'),0,0,0,1.291,0x487a42)
  }else{
    const f=q.atWall(-s,0,.426)
    const table=desk(f,q,0,0,4.165,.759,.789,0xa77551)
    for(let i=-1;i<=1;i++){
      const x=i*1.312
      chair(f,q,x,-.785,1,true)
      books(table,q,x-.291,.789,.048,2+i)
      taskLight(table,q,x+.361,.789,.144)
    }
  }
}

// artLink in architecture.js. Restore the two original three-vessel
// displays and the two-sided mountain screens in the accessible gallery.
// A shared cylinder mesh is used for both collision and the glazed profiles.
function celadonGallery(q){
  for(const s of sides){
    const stand=q.atWall(s,-1.826,1.544).item('cabinet')
    stand.b(0xe2d7bf,0,.5335,0,1.783,1.067,.811)
    stand.b(0x905842,0,1.031,0,1.816,.111,.843)
    stand.b(0x42392c,0,.1175,0,1.798,.235,.826)
    for(let i=-1;i<=1;i++){
      const pot=stand.child(),x=.531*i,z=.013+.097*i
      const r=[.184,.237,.158][i+1],h=[.449,.652,.514][i+1]
      const glaze=[0x496c65,0xb8bf9b,0x7c8274][i+1]
      const band=(a,b,radius,color=glaze)=>pot.c(color,x,1.0865+(a+b)*.5*h,z,r*radius,(b-a)*h,'ceramic')
      for(let j=0;j<5;j++)band(j*.1048,(j+1)*.1048,.53+.47*(j+.5)/5)
      for(let j=0;j<5;j++)band(.524+j*.0668,.524+(j+1)*.0668,1-.62*(j+.5)/5)
      band(.858,.98,.378)
      band(.98,1.007,.413)
      band(1.007,1.018,.327,0x373527)
    }
    stand.b(0xb79761,0,.846,-.411,.337,.096,.012,'metal')
    stand.about(0,.85,-.42,'青瓷小展','左右两座展台各有三件青釉器。口沿、颈部和器腹各有变化，双面画屏背后也能看到山影和朱印。')
    const screen=q.frame(s*1.914,1.865).item('equipment')
    screen.b(0x79533d,0,1.454,0,1.305,2.908,.152)
    for(const t of sides){
      const frame=screen.child()
      frame.b(0xe1d4b0,0,1.554,t*.101,1.168,2.365,.051)
      frame.b(0x576358,0,1.604,t*.139,.89,1.704,.021)
      for(let j=0;j<13;j++){
        const h=.13+.267*(1+Math.sin(j*.426+s))+.18*Math.cos(j*.897-s)
        frame.b(0xbbbea5,(j-6)*.064,.787+h*.5,t*.156,.066,h,.017)
      }
      frame.b(0xb45032,.226*s,2.147,t*.174,.197,.197,.024)
      screen.b(0x504b44,t*.456,.043,0,.114,.086,.646,'metal')
    }
    const slats=q.atWall(s,0,.079).item('equipment')
    for(let i=-6;i<=6;i++)slats.b(0x625448,i*.596,1.752,0,.061,3.504,.137)
    slats.b(0x655145,0,1.431,0,7.744,.076,.185)
    slats.b(0x795341,0,3.434,0,7.744,.14,.179)
    for(const z of [-2.015,1.816]){
      const beam=q.frame(s*1.864,z).item('lamp')
      for(const t of sides)beam.c(steel,t*1.619,(q.h+3.297)*.5,0,.012,q.h-3.297)
      beam.b(0x504b44,0,3.2475,0,3.648,.099,.126,'metal')
      beam.b(0xfff5df,0,3.1685,0,3.598,.059,.09,'light')
    }
  }
  const bench=q.atWall(-1,.11,1.268).item('chair')
  for(const s of sides)bench.b(0x6f5941,s*.772,.211,0,.14,.422,.64)
  bench.b(0xbf8a61,0,.46,0,1.957,.114,.614)
  bench.b(0x86876b,0,.547,0,1.892,.093,.516,'fabric')
}

// pedagogy.js lab: keep all four double workstations and their blue seats.
// The centres of the two banks flank the aisle. Only the pitch along the
// short upper room is compressed, keeping desk and seat heights unchanged.
function languageLab(q){
  const sx=min(1,(q.depth-.074)/3.666),pitch=min(1.056,(q.depth-.07-1.813*sx)*.5)
  const board=q.atWall(1,0,.024).item('equipment')
  board.b(ink,0,1.653,0,2.747,1.591,.162,'metal')
  board.b(0x28403e,0,1.653,-.089,2.617,1.461,.04,'plastic')
  board.b(silver,0,.921,-.128,2.623,.032,.089,'metal')
  const title=board.child('sign')
  title.b(0x28403e,0,2.216,-.113,1.421,.278,.01,'plastic')
  title.label(0,2.216,-.12,1.351,.253,'语言实验室',0x28403e,0xedf2ee)
  for(let i=0;i<5;i++){
    const x=-1.134+.475*i
    board.b(0xdddcc7,x,1.341,-.113,.003,.406,.006,'plastic')
    for(let j=0;j<5;j++){
      const h=.034+.331*Math.abs(Math.sin(i*1.629+j*.67))
      board.b(0xb9d3c0,x+.068*(j+1),1.342,-.113,.043,h,.006,'plastic')
    }
  }
  // In the compact upper room, put both banks within reach from
  // the middle, since there is no space to walk behind the last row.
  const compact=sx<1
  for(const cx of [2.068,compact?-2.068:-1.347])for(const s of sides){
    const facing=cx<0&&compact?-1:1
    const f=q.frame(cx,s*pitch*facing,facing),desk=f.item('desk')
    desk.b(0xb39770,0,.811,0,1.738*sx,.081,.667)
    desk.b(0xe4e0d1,0,.592,.29,1.813*sx,1.184,.068,'plastic')
    desk.b(0xb3926a,s*.841*sx,.59,-.34,.073*sx,1.18,.78)
    for(const j of sides){
      const x=j*.424*sx
      desk.b(0x6e6b64,x,.38525,-.088,.057,.7705,.473,'metal')
      const pc=desk.child('equipment')
      pc.b(ink,x,1.142,-.066,.624*sx,.459,.089,'plastic')
      pc.b(0x54707c,x,1.168,-.118,.552*sx,.367,.029,'plastic')
      pc.b(ink,x,.897,-.044,.116,.091,.088,'metal')
      pc.b(ink,x,.866,-.213,.354*sx,.029,.122,'plastic')
      for(let k=0;k<3;k++)pc.b(steel,x,.881,-.178-k*.031,.318*sx,.003,.017,'plastic')
      pc.b(ink,x+.255*sx,.872,-.206,.059,.041,.106,'plastic')
      pc.about(x,1.172,-.134,'语言实验室','四张双人机台分成两排。每个座位都有显示器、键盘和鼠标，中央留出过道。')
      const seat=f.item('chair')
      seat.b(ink,x,.526,-.608,.387,.084,.384,'fabric')
      seat.b(0x365979,x,.825,-.876,.437,.448,.082,'fabric')
      for(const t of sides){
        for(const a of sides)seat.b(steel,x+t*.152,.242,-.608+a*.149,.031,.484,.031,'metal')
        seat.b(steel,x+t*.152,.594,-.779,.027,.363,.027,'metal')
        seat.b(steel,x+t*.152,.715,-.817,.027,.033,.106,'metal')
      }
    }
  }
}

// chronicle.js, second-floor ribbon. All thirteen lit frames retain their
// 1.749 x 2.005 m casing and original alternating colours. The new cross
// walls leave five galleries, in west-to-east order. Each mount owns one
// shallow relief and a light; no historic photo or certificate is added.
function chronicleRoom(q,first,count){
  // The newly resolved south-facing windows in 205 cross the original
  // display wall. Mirror the gallery, keeping every lit relief, model
  // and seat and the continuous visitor aisle on the display side.
  const side=q.id==='HD-OLD1-205'?-1:1
  const spacing=count===2?2.163:2.194
  for(let i=0;i<count;i++){
    const j=first+i,z=(i-(count-1)*.5)*spacing
    const mount=q.atWall(side,z,.014).item('equipment')
    mount.b(j%2?0xdbc9b2:0xbd9e62,0,1.526,0,1.749,2.005,.147)
    const panel=mount.child()
    panel.b(j%3?0x8d9789:0x80726a,0,1.505,-.097,1.251,1.433,.084,'fabric')
    const tone=j%2?0xbcb79d:0xc9c09c
    panel.b(0xe0cfab,.343,1.778,-.152,.152,.152,.026)
    // Abstract skyline echoing the original simple rectangular insets.
    for(let k=-5;k<=5;k++){
      const h=.128+.098*(1+Math.sin(k*.85+j))+.051*((k+j+15)%4)
      panel.b(tone,k*.097,1.162+h*.5,-.146,.097,h,.014)
      panel.b(0x687466,k*.097,1.117-h*.217,-.146,.057,h*.427,.014)
    }
    panel.b(0xd7bd80,0,1.14,-.151,1.1,.013,.018,'metal')
    panel.b(0x9e5038,.485,1.983,-.153,.107,.107,.027)
    const bar=mount.child('lamp')
    // Brackets run from the frame cap to the light bar above the image.
    for(const k of sides)bar.r(steel,k*.624,2.515,-.036,k*.624,2.632,-.616,.015)
    bar.b(0xffefce,0,2.632,-.648,1.616,.065,.088,'light')
    panel.about(0,1.613,-.164,'校史馆 · 二层展廊','二楼五间展厅共保留十三幅灯照展板。这幅是第 '+(j+7)+' 幅，木框内用浅浮雕勾勒校园水岸。')
  }
  const wide=q.w>5
  const w=wide?2.015:1.774
  for(const z of q.depth>6?[-2.251,2.251]:[0]){
    const c=q.atWall(-side,z,.283).item('cabinet')
    c.b(0xc69e77,0,.422,0,w-.042,.844,.506)
    c.b(0xe1ded3,0,.879,0,w,.07,.53)
    c.b(walnut,0,.104,0,w-.028,.132,.528)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*w*.233
      const model=c.child()
      const h=.123+.066*((first+i+7)%4)
      model.b(0x9a6939,x,.947,0,.323,.066,.357)
      model.b(i%2?0xafa58a:0xd8c6a1,x,.98+.5*h,0,.283,h,.252)
      model.b(0x695549,x,.997+h,0,.314,.034,.309)
      for(const j of sides)model.b(0x716755,x+.068*j,.971+h,-.128,.065,.059,.014)
    }
    if(wide){
      const bench=q.atWall(-side,z,1.794).item('chair')
      for(const j of sides)bench.b(0x55443a,j*.653,.201,0,.093,.402,.436)
      bench.b(0x936548,0,.415,0,1.736,.081,.456)
      bench.b(0x59665e,0,.479,0,1.641,.047,.418,'fabric')
    }
  }
}

export function emitRoom(building,level,room,writer){
  if(room.native)return
  if(!Object.hasOwn(roomTitles,room.use))throw new RangeError('未知室内用途 '+room.id+' '+room.use)
  const q=setup(building,level,room,writer)
  if(room.pump)return pumpRoom(q,room)
  if(room.backLink&&room.label==='值班室')return landingOffice(q)
  if(room.use==='service'&&(room.label==='文印服务'||room.label==='校园便利店'))return riseStore(q,room.label)
  switch(room.id){
    case 'NS-GATE-601':case 'NS-GATE-602':return gateWorkshop(q)
    case 'HD-ART-3-209':return celadonGallery(q)
    case 'NS-W1-116':case 'NS-W1-117':case 'NS-W1-218':return languageLab(q)
    case 'HD-OLD1-205':return chronicleRoom(q,-6,4)
    case 'HD-OLD1-212':return chronicleRoom(q,-2,2)
    case 'HD-OLD1-213':return chronicleRoom(q,0,2)
    case 'HD-OLD1-214':return chronicleRoom(q,2,2)
    case 'HD-OLD1-206':return chronicleRoom(q,4,3)
    case 'NS-COMMON-W-107':return dutyOffice(q)
    case 'NS-COMMON-E-111':return dutyOffice(q,true)
    case 'HD-INT-1-113':return timeGallery(q)
    case 'HD-INT-1-108':return salonReading(q)
    case 'HD-INT-1-218':return salonUpper(q,1)
    case 'HD-INT-1-222':return salonUpper(q,-1)
  }
  const academic=['classroom','computer','meeting'].includes(room.use)
  if(q.h>2.846&&q.depth>3.257&&
    (academic||['guest','office','lounge','studio','music','lab','reading','dining','gallery'].includes(room.use)))highWallUnit(q)
  if((academic&&q.depth>3.2)||(['office','dining'].includes(room.use)&&q.depth>5.723))noticeboard(q,room.use)
  switch(room.use){
    case 'classroom':case 'computer':case 'meeting':classRoom(q,room.use);break
    case 'lab':laboratory(q);break
    case 'reading':case 'office':office(q,room.use==='reading');break
    case 'guest':case 'dorm':sleeping(q,room);break
    case 'music':practice(q);break
    case 'studio':case 'gallery':art(q,room.use==='gallery');break
    case 'dining':dining(q);break
    case 'storage':case 'service':service(q,room.use==='storage');break
    case 'lounge':lounge(q,room.backLink);break
    case 'sport':sports(q);break
    case 'washroom':washroom(q);break
  }
}
