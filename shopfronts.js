// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 5d742e075b8fba09
import * as T from './three.module.js'

// Changcheng Road. The measured front plane is v = 0 and v grows toward
// the carriageway. All store interiors stay within the source footprint.
// Local business categories and generic names, not a current POI directory.
const fronts = {
 'EXT-410758':'家常菜馆|水果店',
 'EXT-731142':'早餐铺|文印店|*理发店|牛肉粉丝',
 'EXT-731135':'次坞打面|副食品店|服装修补',
 'CTX-410740':'家电维修|*五金店|农家小炒',
 'EXT-410561':'缙云烧饼|粥铺|小百货|砂锅米线|*干洗店|鲜果铺|兰州拉面|文具店',
 'EXT-731084':'馄饨铺|日用杂货',
 'EXT-410558':'小超市|嵊州小吃|次坞打面|砂锅店|包子铺|*鞋革修理|文印复印|水果鲜蔬|面馆',
 'EXT-410334':'烘焙坊|*照相馆|家常小炒',
 'CTX-410227':'快递驿站|房产中介|鲜花店|汤包馆|*窗帘布艺|小菜馆|生鲜超市|美发店',
 'EXT-410256':'五金水电|馒头店|快餐店|修车铺',
 'EXT-410139':'老面馆|馄饨饺子|*鞋店|便利店',
 'EXT-410057':'土菜馆|小卖部',
 'CTX-410027':'电脑维修|锁具店|*裁缝店|饭团铺|水果行',
 'EXT-409953':'早点铺|粮油店|家常饭馆',
 'SHOP-731128':'小炒店|图文快印|生鲜果蔬',
 'SHOP-410682':'麻辣烫|小笼包|*杂货铺',
 'SHOP-410422-W':'黄焖鸡米饭|茶叶店|*理发室',
 'SHOP-410422-E':'小吃店|水饺馆|卤味店|针织百货|手机维修',
 'SHOP-410372':'社区小超市',
 'SHOP-410360':'小酒馆',
 'SHOP-731053':'*电器维修|家常菜',
 'SHOP-731026':'面包坊|鲜果店|杂货店'
}
const goods = {
 noodles:'汤面 拌面 炒面 年糕',
 dumplings:'小笼包 蒸饺 鲜肉包 烧卖',
 meals:'家常豆腐 番茄炒蛋 青椒肉丝 梅干菜扣肉',
 morning:'豆浆 饭团 粢饭糕 油条',
 pot:'砂锅米线 砂锅年糕 砂锅面 豆腐粉丝',
 village:'特色豆腐炒面 酒酿包子 榨面汤 豆腐年糕',
 cold:'卤鸭 熟食 卤味拼盘 酱肉',
 bread:'吐司 面包 蛋糕 饼干',
 fruit:'时令鲜果 新鲜到店 苹果 蜜橘',
 food:'蔬菜 水果 鸡蛋 粮油',
 grocery:'日用百货 饮料 冰品 副食品',
 office:'打印复印 照片冲印 装订 扫描',
 estate:'房屋出租 房屋出售 店铺转让 房源信息',
 hair:'洗发 剪发 烫发 护理',
 service:''
}
const typeOf = name => {
 for(const [pattern,type] of [
  [/嵊州/,'village'],[/砂锅|麻辣烫/,'pot'],[/馄饨|包|饺/,'dumplings'],[/早点|早餐|粥|饭团|馒头|烧饼/,'morning'],
  [/面|粉丝/,'noodles'],[/小吃|饭|炒|菜馆|家常菜|快餐|酒馆/,'meals'],[/卤/,'cold'],[/烘焙/,'bread'],
  [/果|鲜蔬/,'fruit'],[/生鲜|粮油/,'food'],[/副食|百货|小卖|便利|超市|杂货/,'grocery'],
  [/文印|图文/,'office'],[/房产/,'estate'],[/理发|美发/,'hair']
 ])if(pattern.test(name))return type
 return 'service'
}
const dishes = {
 次坞打面:'肉丝打面 腰花打面 青菜面 笋干打面',牛肉粉丝:'牛肉粉丝 牛肉汤 牛肉面 牛杂粉',
 缙云烧饼:'梅干菜烧饼 鲜肉烧饼 葱油饼 小馄饨',馄饨饺子:'鲜肉馄饨 荠菜馄饨 鲜肉水饺 韭菜水饺',
 馄饨铺:'鲜肉馄饨 小馄饨 拌馄饨 虾仁馄饨',小笼包:'鲜肉小笼 蒸饺 小馄饨 豆浆',
 面包坊:'吐司 面包 蛋糕 饼干',水饺馆:'白菜水饺 芹菜水饺 韭菜水饺 煎饺',
 粥铺:'白粥 瘦肉粥 南瓜粥 馒头',麻辣烫:'麻辣烫 麻辣拌 米线 粉丝',黄焖鸡米饭:'黄焖鸡 黄焖排骨 鸡公煲 米饭',
 馒头店:'白馒头 花卷 豆沙包 麦馒头',粮油店:'大米 杂粮 食用油 面粉',
 锁具店:'配钥匙 修锁 换锁 锁具',家电维修:'电视机 电风扇 电饭锅 电磁炉',服装修补:'扦裤脚 改衣 换拉链 缝补'
}
const colors = [
 [0xa62922,0xffeac3,0x631911],[0xe9ddc6,0x852b22,0xd0bb8c],[0x883225,0xf3cc83,0x501e16],
 [0x1d5475,0xf9faf0,0x123f5a],[0x286155,0xf8eed1,0x0f3e39],[0x413a31,0xf7e7c1,0x2b251f],
 [0xd9b254,0x753322,0xc28034],[0x6f3024,0xffebc9,0x4e1d15],[0xb94324,0xffecd1,0x77321d],
 [0xf0ecdc,0x282d2b,0x9a3726],[0xf0eddb,0x235b79,0x347298],[0x526f37,0xfff7ce,0x314524],
 [0x55656a,0xf1f1e9,0x354549],[0x2e3839,0xe3dfca,0x171f21]
]
function seed(s){
 let n=23
 for(const c of s)n=Math.imul(n,31)+c.charCodeAt(0)|0
 return n>>>0
}
function describe(s,j,index){
 const code=fronts[s.id]?.split('|')[j]??'小卖部',name=code.replace('*','')
 const h=seed(s.id+'@'+j+'!'),type=name==='面包坊'?'bread':typeOf(name)
 const food=/^(noodles|dumplings|meals|morning|pot|village|cold|bread)$/.test(type)
 const market=/^(fruit|food|grocery)$/.test(type)
 const seq=food?[0,2,8,1,7,9,6,5,0]:market?[11,4,8,6,0,4]:[3,9,12,10,13,5,0]
 const palette=name==='嵊州小吃'?colors[0]:colors[seq[h%seq.length]]
 const items=(dishes[name]||goods[type]).split(' ').filter(Boolean)
 return {index,name,h,type,items,food,market,palette,closed:code.startsWith('*')}
}

// One texture for the entire street. Atlas cells contain the fascia,
// an indoor menu, a notice and two upright decals for the sliding doors.
const CW=384, CH=176, COLS=8
const rects=[[4,4,376,70],[4,80,202,92],[211,80,76,92],[292,80,40,92],[338,80,40,92],[6,6,371,40],[6,54,371,40]]
const hex=c=>'#'+c.toString(16).padStart(6,'0')
function makePrint(kit,shops){
 const canvas=document.createElement('canvas')
 const W=canvas.width=CW*COLS,H=canvas.height=CH*Math.ceil((shops.length+1)/COLS)
 const ctx=canvas.getContext('2d')
 if(!ctx?.fillText)return
 const face='"Microsoft YaHei",sans-serif',song='"SimSun","Songti SC",serif',kai='"KaiTi","STKaiti",'+song
 ctx.textAlign='center'
 ctx.textBaseline='middle'
 const bar=(c,...a)=>{ctx.fillStyle=c;ctx.fillRect(...a)}
 function text(c,txt,x,y,size,f=face,max=size*txt.length,stroke,weight=700){
  ctx.font=weight+' '+size+'px '+f
  if(stroke){
   ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(2,size*.114);ctx.lineJoin='round'
   ctx.strokeText(txt,x,y,max)
  }
  ctx.fillStyle=c;ctx.fillText(txt,x,y,max)
 }
 for(const {index,name,h,type,palette,food,market,items} of shops){
  ctx.save();ctx.translate(index%COLS*CW,Math.floor(index/COLS)*CH)
  const [bg,fg,edge]=palette.map(hex)
  const font=food?[kai,face,kai,song][(h>>4)&3]:market?face:(h&2?song:face)
  const off=(h>>>7)%8
  bar(bg,1,1,382,77)
  const fade=ctx.createLinearGradient?.(0,0,0,76)
  if(fade){
   fade.addColorStop(0,'rgba(55,38,22,.22)')
   fade.addColorStop(.22,'rgba(231,224,211,.08)')
   fade.addColorStop(1,'rgba(27,16,5,.12)')
   bar(fade,1,1,382,77)
  }
  if(off<=2){bar(edge,3,68,378,6);bar(fg,3,66,378,1)}
  if(off===4)for(const y of [8,69])bar(fg,8,y,368,1)
  if(off===5)for(const u of [12,343]){
   bar(fg,u,35,29,3);bar(fg,u,42,29,1)
  }
  const size=off===4?50:(off<3?53:58)
  const dx=Math.min(off===5?290:335,(off<=2?69:76)*name.length)/name.length
  const y=off<3?37:40
  for(let i=0;i<name.length;i++){
   const x=192+(i-(name.length-1)/2)*dx
   if(off===3||off===6)text(edge,name[i],x+2,y+2,size,font,dx*.94)
   text(fg,name[i],x,y,size,font,dx*.94)
  }
  // Faded menu cards, rendered at readable scale through the glazing.
  const ink=food?'#9f2115':market?'#296345':'#214569'
  bar('#f7ead0',3,79,204,94);bar(ink,4,80,202,25)
  text('#fff1d6',name,105,93,18,song,180)
  items.forEach((item,i)=>{
   const x=56+i%2*98,y=123+Math.floor(i/2)*30
   text('#43291c',item,x,y,16,song,90)
  })
  bar('#c9b892',11,136,187,1)
  bar('#fff8e0',210,79,78,94);bar(ink,211,80,76,24)
  text('#fffbdb',type==='estate'?'出租':food?'本店特色':market?'新到':'服务',249,93,15,face,72)
  if(items.length){
   text(ink,items[0],249,122,15,face,71)
   text(ink,items[1],249,149,15,face,71)
  }
  for(let i=0;i<2;i++){
   if(type==='estate'){
    const x=292+i*46
    bar('#efe6d1',x,80,40,92)
    bar(i?'#93412a':'#305578',x,80,40,24)
    text('#fffbdb',i?'出售':'出租',x+20,92,14,face,36)
    text('#31271e',i?'住房':'商铺',x+20,121,14,face,36)
    for(let j=0;j<3;j++)bar('#8d836d',x+5,138+j*7,(j+2)%3*3+24,1)
    continue
   }
   const str=items[i]||''
   const l=Math.min(24,86/str.length)
   for(let j=0;j<str.length;j++)text(ink,str[j],312+i*46,126+(j-(str.length-1)/2)*l,l,face,35,'#fff7ed')
  }
  ctx.restore()
 }
 // A shared pair of traditional red doorpost strips occupies one spare
 // atlas cell. Only a few snack shops have these narrow gold characters.
 ctx.save()
 ctx.translate(shops.length%COLS*CW,Math.floor(shops.length/COLS)*CH)
 for(const [i,phrase] of ['财源广进达三江','生意兴隆通四海'].entries()){
  for(let j=0;j<phrase.length;j++){
   ctx.save();ctx.translate(32+j*53,26+i*48);ctx.rotate(-Math.PI/2)
   text('#f5c36c',phrase[j],0,0,36,kai,38)
   ctx.restore()
  }
 }
 ctx.restore()
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 const mat=new T.MeshBasicMaterial({map:t,alphaTest:.44})
 mat.name='长城路沿街招牌'
 mat.customProgramCacheKey=()=>'cc.print'
 mat.onBeforeCompile=s=>{
  s.uniforms.ccNight=kit.darkness
  s.vertexShader='attribute float ccLamp;varying float ccLight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nccLight=ccLamp;')
  s.fragmentShader='uniform float ccNight;varying float ccLight;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.706,ccLight,ccNight);')
 }
 return (index,r,x,y,z,w,h,a,glow)=>{
  const geo=new T.PlaneGeometry(w,h),[u,v,du,dv]=rects[r]
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++){
   const a=uv.getX(i),b=1-uv.getY(i)
   const left=r>=5?b:a,top=r>=5?1-a:b
   uv.setXY(i,(index%COLS*CW+u+du*left)/W,1-(Math.floor(index/COLS)*CH+v+dv*top)/H)
  }
  geo.setAttribute('ccLamp',new T.Float32BufferAttribute([glow,glow,glow,glow],1))
  geo.rotateY(a).translate(x,y,z)
  kit.add(new T.Mesh(geo,mat))
 }
}

// Re-use the campus weather and lighting uniforms. Mortar is evaluated in
// local metres so tile size stays fixed as the facade angle and width vary.
function materials(kit){
 const tiles=kit.shade(new T.MeshStandardMaterial({roughness:.72}))
 tiles.name='旧面砖'
 const tileWeather=tiles.onBeforeCompile
 tiles.customProgramCacheKey=()=>'cc.tile'
 tiles.onBeforeCompile=s=>{
  tileWeather(s)
  const varying='varying vec2 ccWall;\n'
  s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',[
   '#include <begin_vertex>','ccWall=uv;','#ifdef USE_INSTANCING',
   'ccWall*=vec2(length(instanceMatrix[abs(normal.z)>.5?0:2].xyz),length(instanceMatrix[1].xyz));',
   '#endif'
  ].join('\n'))
  s.fragmentShader=varying+s.fragmentShader.replace('#include <emissivemap_fragment>',[
   '#include <emissivemap_fragment>',
   'vec2 tile=ccWall/vec2(.225,.111);',
   'vec2 aa=min(fwidth(tile),vec2(.22));',
   'vec2 mortar=smoothstep(vec2(.009,.022)-aa*.52,vec2(.029,.054)+aa*.52,abs(fract(tile+.5)-.5));',
   'float dust=.5+.5*sin(ccWall.x*19.+sin(ccWall.x*9.3)+sxP.y*.57);',
   'float close=1.-smoothstep(26.,73.,length(cameraPosition-sxP));',
   'float spot=fract(sin(dot(floor(tile),vec2(43.5,16.8)))*471.173);',
   'diffuseColor.rgb*=mix(1.,.68+.32*mortar.x*mortar.y-.042*spot,close);',
   'diffuseColor.rgb*=1.-.09*dust-.14*pow(dust,3.)*(1.-smoothstep(.2,2.8,ccWall.y));'
  ].join('\n'))
 }
 const room=new T.MeshStandardMaterial({roughness:.82})
 room.name='店内'
 room.customProgramCacheKey=()=>'cc.room'
 room.onBeforeCompile=s=>{
  s.uniforms.ccNight=kit.darkness
  const varying='varying vec3 ccLocal;varying vec3 ccSize;varying float ccY;\n'
  s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',[
   '#include <begin_vertex>',
   'ccLocal=position+.5;ccSize=vec3(1.);ccY=position.y;',
   '#ifdef USE_INSTANCING',
   'ccSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));',
   'ccY=(instanceMatrix*vec4(position,1.)).y;',
   '#endif'
  ].join('\n'))
  s.fragmentShader=varying+'uniform float ccNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',[
   '#include <emissivemap_fragment>',
   'float floorShade=.54+.46*smoothstep(.11,.82,ccY);',
   'float u=ccLocal.x;float v=ccLocal.y;',
   'float side=1.-step(.22,ccSize.z);',
   'float wide=smoothstep(1.3,3.7,ccSize.x);',
   'float dirt=1.-.13*exp(-28.*min(u,1.-u))-.135*exp(-23.*v);',
   'float glow=.51+.41*exp(-8.*(u-.49)*(u-.49));',
   'float light=mix(.94,glow,wide*side);',
   'if(ccSize.y<.03&&wide>.5){',
   ' vec2 tile=ccLocal.xz*ccSize.xz/.49;',
   ' vec2 a=smoothstep(vec2(.003),vec2(.021),abs(fract(tile)-.5));',
   ' floorShade=.68+.15*a.x*a.y-.315*ccLocal.z;',
   ' floorShade*=.72+.28*smoothstep(.0,.19,min(u,1.-u));',
   '}',
   'diffuseColor.rgb*=floorShade*dirt*light;',
   'totalEmissiveRadiance+=diffuseColor.rgb*(.077+ccNight*vec3(.68,.51,.33))*(.72+.49*smoothstep(.1,2.51,ccY));'
  ].join('\n'))
 }
 const slats=kit.shade(new T.MeshStandardMaterial({roughness:.49,metalness:.16}))
 slats.name='卷帘门'
 const shutterWeather=slats.onBeforeCompile
 slats.customProgramCacheKey=()=>'cc.shutter'
 slats.onBeforeCompile=s=>{
  shutterWeather(s)
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',[
   '#include <emissivemap_fragment>',
   'float rib=sxP.y*13.2;',
   'float line=smoothstep(.016,.13,abs(fract(rib)-.5));',
   'float fade=1.-smoothstep(.18,.63,fwidth(rib));',
   'diffuseColor.rgb*=mix(.91,.49+.51*line+.128*sin(rib*6.283),fade);'
  ].join('\n'))
 }
 const glass=new T.MeshStandardMaterial({color:0x809ca4,roughness:.13,metalness:.28,transparent:true,opacity:.24,depthWrite:false})
 glass.name='沿街橱窗'
 glass.customProgramCacheKey=()=>'cc.glass'
 glass.onBeforeCompile=s=>{
  s.uniforms.ccNight=kit.darkness
  const varying='varying vec2 ccPane;varying float ccSlope;\n'
  s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',[
   '#include <begin_vertex>','ccPane=uv;ccSlope=0.;',
   '#ifdef USE_INSTANCING',
   'vec3 ccP=(instanceMatrix*vec4(position,1.)).xyz;',
   'ccSlope=normalize(ccP-cameraPosition).y;',
   '#endif'
  ].join('\n'))
  s.fragmentShader=varying+'uniform float ccNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',[
   '#include <emissivemap_fragment>',
   'vec3 ccEye=normalize(vViewPosition);',
   'float ccAngle=1.-clamp(dot(normal,ccEye),0.,1.);',
   'float high=smoothstep(.804,.94,ccPane.y);',
   'float horizon=smoothstep(.014,.176,ccSlope);',
   'float edge=1.-smoothstep(0.,.089,min(ccPane.x,1.-ccPane.x));',
   'diffuseColor.a+=.34*pow(ccAngle,3.)+.095*high+.066*edge;',
   'totalEmissiveRadiance+=vec3(.081,.138,.158)*(.39+horizon+high*.33)*(1.-ccNight);'
  ].join('\n'))
 }
 return {tiles,room,slats,glass}
}

// A shallow bent canopy and its triangular supports share a profile across
// all the bays. +z is the loose edge of the canopy, away from the wall.
function awningProfile(){
 const geo=new T.BoxGeometry(1,.102,1,1,1,5)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const t=p.getZ(i)+.5
  p.setY(i,p.getY(i)-t*(.09+.91*t))
 }
 geo.computeVertexNormals()
 return geo
}
function braceProfile(){
 const geo=new T.BoxGeometry(1,.081,1)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+p.getZ(i))
 geo.computeVertexNormals()
 return geo
}
function project(points,x,z){
 let d=Infinity,sx=x,sz=z
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],dx=points[i][0]-a,dz=points[i][1]-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  const u=a+dx*t,v=b+dz*t,r=Math.hypot(x-u,z-v)
  if(r<d){sx=u;sz=v;d=r}
 }
 return {d,sx,sz}
}

export function shopfronts(kit,map,env){
 const list=map.avenues?.shops
 if(!list?.length)return
 const context=new Map((map.context||[]).map(b=>[b.id,b]))
 const road=map.roads?.find(r=>r.id==='CITY-CC')?.points||[]
 // The navigation harness needs only obstacles. Blender has a kit, but no
 // browser canvas, so its bridge receives editable text and solid colours.
 const geometry=Array.isArray(kit.levels)
 const live=geometry&&kit.scene?.isScene&&globalThis.document?.createElement
 const shops=[]
 for(const s of list)for(let j=0;j<s.n;j++)shops.push(describe(s,j,shops.length))
 const print=live&&makePrint(kit,shops)
 const mats=geometry&&materials(kit)
 const cube=new T.BoxGeometry(),pane=new T.PlaneGeometry(),flat=new T.PlaneGeometry().rotateX(-Math.PI/2)
 const fruitMesh=new T.IcosahedronGeometry(.5,0),basket=new T.CylinderGeometry(.5,.49,1,12)
 const canopy=awningProfile(),support=braceProfile()
 const ridge=new T.BoxGeometry(1,1,1,1,1,2)
 const pos=ridge.attributes.position
 for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setY(i,.5-Math.abs(pos.getZ(i))*1.84)
 ridge.computeVertexNormals()
 const led=env.glowMat||0xf5efd5
 const dark=0x4c4b44,cement=0xb7afa1,trim=0xe2ded0,metal=0x9c9d97
 const detail=kit.detail
 let row=0
 for(const s of list){
  const b=context.get(s.id)
  if(!b){row+=s.n;continue}
  const A=s.a,C=Math.cos(A),S=Math.sin(A),B=b.width,D=b.depth,levels=b.floors||1
  const step=s.w/s.n,tag=seed(s.id)
  const base=levels===1?3.58+tag%5*.094:3.83+tag%4*.085
  const upper=3.02+tag%3*.07,high=base+upper*(levels-1),deep=Math.min(3.57,D-.28)
  const plaster=[0xd4c8ab,0xd1d1c5,0xe3dccb,0xbfbeb1,0xcbb399,0xd7cebb][tag%6]
  const brick=[0x9e7562,0x8b7262,0x8d887c,0x9e9587,0x765844][(tag>>4)&3]
  const point=(u,v)=>[s.x+u*C+v*S,s.z-u*S+v*C]
  const setback=u=>project(road,...point(u,0)).d
  function box(m,u,y,v,w,h,d,a=0){
   const [x,z]=point(u,v)
   kit.box(m,x,y,z,w,h,d,A+a)
  }
  function put(g,m,u,y,v,w,h,d,tint=null,a=0,kind=''){
   const [x,z]=point(u,v)
   kit.batch(g,m,x,y,z,w,h,d,A+a,tint,kind)
  }
  // Collapse tiny differences between spun parts into three reusable
  // profiles so stock pots, downpipes and lamp shades share draw calls.
  function cyl(m,u,y,v,t,r,h){
   const R=Math.max(t,r)
   if(m===led){put(fruitMesh,m,u,y,v,R*2,h*1.24,R*2);return}
   const [x,z]=point(u,v)
   kit.cyl(m,x,y,z,t/r<.79?R*.44:R,t/r>1.24?R*.69:R,h,10)
  }
  const tile=(m,u,y,v,w,h,d)=>put(cube,mats.tiles,u,y,v,w,h,d,m)
  const room=(m,u,y,v,w,h,d)=>put(cube,mats.room,u,y,v,w,h,d,m)
  const shadow=(u,v,w,d,y=.051)=>env.ao?.(...point(u,v),w,d,y,A)
  function apron(){
   if(!road.length)return
   // Lower than the footway. Adjacent ends project independently to keep
   // slanted shop rows from leaving triangular strips of grass.
   const steps=Math.ceil(B/4),verts=[],indices=[]
   let prev=false
   for(let j=0;j<=steps;j++){
    const [x,z]=point((j/steps-.5)*B,0)
    const {d,sx,sz}=project(road,x,z)
    const t=Math.min(1,8.24/(d||1)),i=j*2
    verts.push(x,.034,z,sx+(x-sx)*t,.034,sz+(z-sz)*t)
    if(j>0&&prev)indices.push(i-2,i-1,i+1)
    if(j>0&&t<1)indices.push(i-2,i+1,i)
    prev=t<1
   }
   if(!indices.length)return
   const shape=new T.BufferGeometry()
   shape.setAttribute('position',new T.Float32BufferAttribute(verts,3))
   shape.setIndex(indices)
   shape.computeVertexNormals()
   kit.add(new T.Mesh(shape,kit.mat('pave')))
  }
  function endWalls(){
   // The front is cut back for the display windows. Return the shop wall
   // down both sides so an approach through an alley also has a facade.
   detail(true)
   for(const k of [-1,1]){
    const x=B*.5*k
    box(0x958c78,x,base-.108,-D*.5,.117,.183,D+.054)
    box(0x716b60,x,.294,-D*.5,.087,.472,D+.049)
    if(D<4.9)continue
    const z=-D*.508
    const n=Math.max(1,Math.floor(D/5.2))
    for(let j=0;j<n;j++){
     const d=z+(j-(n-1)*.5)*3.7
     box(0x665e50,x+k*.039,2.087,d,.116,1.247,1.768)
     box('glass',x+k*.11,2.087,d,1.607,1.075,.059,Math.PI/2)
     box(0xb7b2a6,x+k*.133,2.087,d,.09,1.077,.057)
     box(0x9c988d,x+k*.161,1.413,d,.354,.126,1.91)
    }
    const v=-D+1.118
    cyl(0x7c7362,x+k*.071,base*.5,v,.071,.071,base)
    box(0x6c6a5d,x+k*.099,1.423,v+.431,.244,.594,.441)
    box(0x484842,x+k*.211,1.562,v+.431,.041,.154,.272)
   }
   box(0x7e786b,0,.263,-D,B+.056,.426,.113)
   const count=Math.max(1,Math.round(B/7))
   for(let j=0;j<count;j++){
    const u=((j+.5)/count-.5)*B
    box(0x625b50,u,1.169,-D-.035,1.254,2.256,.083)
    box(j%2?0x79817b:0x8d887b,u,1.179,-D-.086,1.093,2.149,.046)
    box(0x5b6058,u,1.796,-D-.112,.756,.613,.045)
    box(0x9c9586,u,2.404,-D-.332,1.715,.107,.85)
   }
   detail(false)
  }
  function shell(){
   detail(false)
   apron()
   tile(brick,0,base*.5-.015,-(deep+D)*.5,B,base+.03,D-deep)
   tile(plaster,0,(base+2.71)*.5,-deep*.5,B,base-2.71,deep)
   box(0x898376,0,.057,-deep*.5,B,.128,deep)
   const lip=(B-s.w)*.5+.122
   for(let j=0;j<=s.n;j++){
    const end=j===0||j===s.n
    const u=-s.w*.5+j*step+(end?(j===0?-1:1)*(lip-.244)*.5:0)
    tile(tag%3?plaster:brick,u,1.394,-deep*.5,end?lip:.244,2.66,deep)
    box(0x706657,u,.223,.016,end?lip:.244,.29,.054)
   }
   shadow(0,.04,B*1.18,2.68)
   endWalls()
   if(levels>1)apartments()
   roof()
  }

  function roof(){
   detail(false)
   const grey=[0x565458,0x695e55,0x566066,0x796955,0x605750][tag%5]
   box(0x918c7e,0,high+.077,-D/2,B+.27,.172,D+.28)
   if(levels>1&&tag%4!==0){
    const rise=Math.min(D*.208,2.42)
    put(ridge,grey,0,high+.15+rise*.5,-D/2,B+.48,rise,D+.56)
    box(0x716860,0,high+.19+rise,-D/2,B+.64,.16,.29)
    detail(true)
    for(let n=1;n<9;n++){
     const t=n/9
     for(const k of [-1,1]){
      const v=-D*.5+k*t*(D*.5+.28)
      box(0x504f4b,0,high+.152+rise*(1.-.92*t),v,B+.459,.041,.055)
     }
    }
    detail(false)
    for(const k of [-1,1]){
     box(0x635d53,0,high+.235,-D/2+k*(D/2+.302),B+.56,.156,.086)
     if(tag%2===0)box(brick,k*(B*.5-1.1),high+rise,-D/2-.83,.69,.89,.64)
    }
    return
   }
   const lip=levels>1?.43:.29
   for(const k of [-1,1]){
    box(cement,0,high+.15+lip/2,-D/2+k*(D-.092)/2,B,lip,.112)
    box(cement,k*(B-.11)/2,high+.15+lip/2,-D/2,.11,lip,D-.18)
   }
   if(levels>1){
    tile(plaster,-B*.242,high+1.25,-D*.63,3.12,2.28,3.08)
    box(metal,-B*.242,high+2.45,-D*.63,3.46,.2,3.32)
    box(dark,-B*.242,high+1.16,-D*.63+1.55,.89,2.01,.064)
    detail(true)
    for(let j=1;j<Math.floor(B/4);j++)box(0x787569,-B*.5+j*4.01,high+.171,-D*.5,.067,.05,D-.164)
    for(let j=1;j<Math.floor(D/4);j++)box(0x787569,0,high+.174,-j*4.01,B-.133,.045,.064)
    detail(false)
    for(const u of [B*.14,B*.14+1.45]){
     cyl(0x7c817b,u,high+.35,-D*.5,.17,.17,.43)
     cyl(0xa4a9a7,u,high+1.043,-D*.5,.51,.51,1.06)
     cyl(0x7e827c,u,high+1.62,-D*.5,.16,.532,.113)
    }
   }else{
    for(let i=0;i<s.n;i+=2){
     const u=-s.w*.5+step*(i+.5)
     box(0x747673,u,high+.288,-D*.54,.92,.295,.78)
     box(0x97998d,u,high+.51,-D*.54,1.06,.161,.91)
     detail(true)
     for(const sign of [-1,1])box(0x615c55,u,high+.292,-D*.54+sign*.402,.824,.041,.036)
     box(0x726b60,u,high+.184,-D*.762,.122,.087,D*.392)
     detail(false)
    }
   }
  }
  function apartments(){
   tile(plaster,0,(high+base)*.5,-D*.5,B,high-base,D)
   const frames=tag%2?0x726a5d:0x837d74
   const edge=tag%2?brick:cement
   for(let i=1;i<levels;i++){
    const floor=base+(i-1)*upper
    for(const k of [-1,1]){
     const face=k>0?0:-D
     box(edge,0,floor+.066,face,B+.07,.18,.24)
     for(let j=0;j<s.n;j++){
      const u=-s.w*.5+step*(j+.5),r=seed(s.id+'-flat-'+i+'-'+j+k)
      const balcony=k>0&&levels>=3&&(tag+j*3)%5<2
      const wide=balcony||r%5===0
      const w=(wide?.736:.51)*step,y=floor+(balcony?1.34:1.64)
      const h=balcony?2.21:1.63
      detail(false)
      box(frames,u,y,face+k*.039,w+.192,h+.18,.112)
      box('glass',u,y,face+k*.11,w,h,.052)
      box(trim,u,y-h/2-.09,face+k*.118,w+.3,.13,.292)
      detail(true)
      for(const f of [-1,1])box(trim,u+f*w*.162,y,face+k*.152,.055,h,.066)
      box(trim,u,y+h*.234,face+k*.151,w,.05,.063)
      if(k>0){
       if(balcony){
        detail(false)
        box(edge,u,floor+.062,.566,w+.56,.182,1.18)
        tile(r%4?plaster:brick,u,floor+.446,1.087,w+.52,.68,.128)
        box(frames,u,floor+1.12,1.097,w+.58,.062,.074)
        detail(true)
        for(const side of [-1,1]){
         box(plaster,u+side*(w+.4)*.5,floor+.44,.58,.117,.66,.98)
         box(frames,u+side*(w+.4)*.5,floor+1.12,.58,.062,.062,1.08)
        }
        for(let q=0;q<=9;q++)box(frames,u+(q/9-.5)*(w+.4),floor+.94,1.09,.041,.36,.051)
        if(r%6<=1){
         box(metal,u,floor+2.3,.88,w*.89,.04,.036)
         for(let q=0;q<3;q++)box([0x55758a,0xd6c7af,0x8b6557][q],u+(q-1)*.63,floor+2.04-q*.024,.87,.491,.532+.048*q,.038)
        }
       }else if(r%8<3){
        box(0x6d726d,u,y-h/2,.31,w+.066,.058,.397)
        for(const t of [-1,1])box(0x767a72,u,y+t*h*.42,.466,w+.094,.039,.048)
        for(let q=0;q<=10;q++)box(0x6a706d,u+w*(q/10-.5),y,.473,.024,h+.11,.024)
       }
       if(!wide&&r%4!==0){
        const x=u+step*.376,cy=floor+.915
        box(0x5d5950,x,cy-.343,.234,.82,.09,.463)
        box(r%3?0xcecabd:0xb9b4a2,x,cy,.278,.895,.593,.39)
        box(0x626760,x-.077,cy,.479,.501,.454,.039)
        for(let n=0;n<5;n++)box(0xb9baad,x-.077,cy+(n-2)*.082,.514,.511,.021,.029)
        box(0x675548,x+.302,cy+.125,.478,.138,.069,.027)
       }
       if(i===1&&r%5<=1&&!balcony){
        put(canopy,0x668584,u,y+h/2+.241,.37,w+.473,.164,.742)
       }
      }
      detail(false)
     }
    }
    const n=Math.max(1,Math.floor(D/4.1))
    for(let j=0;j<n;j++)for(const k of [-1,1]){
     const v=-D*(j+.5)/n,x=k*B*.5
     box(frames,x+k*.037,floor+1.61,v,.11,1.72,1.78)
     box('glass',x+k*.111,floor+1.61,v,1.59,1.54,.052,Math.PI/2)
     box(trim,x+k*.168,floor+.75,v,.343,.106,1.88)
     detail(true)
     box(trim,x+k*.141,floor+1.61,v,.047,1.53,.055)
     detail(false)
    }
   }
   for(let j=0;j<=s.n;j++)if(j%3===0||j===s.n){
    const x=-s.w*.5+step*j
    cyl(0x928e81,x,(high+base)*.5,.164,.068,.068,high-base+.11)
    detail(true)
    for(let i=1;i<levels;i++)cyl(0x575450,x,base+.422+(i-1)*upper,.164,.081,.081,.073)
    detail(false)
   }
  }
  function fascia(shop,u,gap){
   const {h,palette,closed,food,name}=shop,[bg,,edge]=palette
   const tall=(h>>>6)%3!==0
   const H=tall?.833:.703,W=step-(tall?.096:.246)
   const f=(h>>>8)%3*.066+.204,y=2.773+H/2+(tall?0:.031)
   detail(false)
   box(edge,u,y,f*.5,W,H+.029,f)
   box(bg,u,y,f+.012,W-.053,H-.04,.037)
   if(print)print(shop.index,0,...at(u,y,f+.039),W-.079,H-.06,A,closed?.061:.45+(h%5)*.101)
   else if(!live)kit.label(name,...at(u,y,f+.044),W*.94,H*.97,A,palette[1],bg)
   const arcade=s.id==='EXT-410558'
   const upperCover=arcade||tag%3===0
   const hasCover=upperCover||(!closed&&(h>>>6)%4<2)
   if(hasCover){
    const color=arcade?0x387776:upperCover?[0x576e6b,0x47716f,0x57766a][tag%3]:[0x6b543f,0x2d6352,0x99392f,0x687669,0xa95c38][(h>>>6)%5]
    const w=upperCover?step-.016:W-.047
    const v=Math.min(gap-6.55,upperCover?1.68:1.16+(h%4)*.145)
    const crown=upperCover?base-.005:2.79,fall=upperCover?.184:.242
    put(canopy,color,u,crown,v*.5,w,fall,v)
    box(upperCover?0x576969:color,u,crown-fall-.034,v-.036,w,.106,.077)
    detail(true)
    const rust=upperCover?0x594837:0x777265
    const y0=crown-fall-.024
    for(const sign of [-1,1]){
     if(upperCover&&sign===1&&u+step<s.w*.5)continue
     const x=u+sign*(upperCover?step*.5:w*.5-.166)
     const offset=upperCover?.386:.251
     box(rust,x,y0,v*.49,.056,.048,v*.98)
     box(rust,x,y0-offset*.5,.036,.053,offset+.086,.061)
     put(support,rust,x,y0-offset*.5,v*.4,.047,offset,v*.8)
     box(rust,x,crown-fall*.662,v*.394,.05,fall*.971,.04)
    }
    if(upperCover){
     box(rust,u,y0,v*.52,w,.044,.043)
     box(rust,u,y0,v*.49,.046,.043,v*.97)
     box(0xb2b6a6,u,crown-fall*.256,v*.513,w,.039,.053)
    }
   }
   detail(true)
   for(const sign of [-1,1])box(edge,u,y+sign*(H/2-.009),f+.021,W+.025,.029,.071)
   if(!closed){
    box(led,u,2.755,f*.49,food?1.11:.782,.049,.121)
    if(h%5===0){
     const x=u+W*.43
     cyl(0x4c4130,x,2.64,f*.65,.034,.034,.224)
     cyl(0x81847b,x,2.525,f*.65,.048,.134,.092)
     cyl(led,x,2.448,f*.65,.074,.048,.084)
    }
    if(env.spill)put(flat,env.spill,u,.058,.231,step*1.115,1,4.94,null,0,'noshadow')
   }
   detail(false)
  }
  const at=(u,y,v)=>{const [x,z]=point(u,v);return [x,y,z]}
  function glazing(shop,u,w,gap){
   const {closed,h,food,market,items,type}=shop
   const side=food&&h%3!==1||type==='village'
   const alum=[0xe8e5dc,0xcdcdc3,0x545451,0xc6c4bb,0xeae9e4][side?0:(h>>>3)%5]
   const hasRed=side&&h%4!==3||type==='village'
   const z=-.136-(h%4)*.044
   // Entry sill and sliding door pockets are flush with the measured wall.
   const lip=Math.max(0,Math.min(gap-8.61,.344+(h%4)*.094,s.maxThreshold??1.8))
   if(lip>.036){
    box(0xa29b8e,u,.071,lip/2,w+.038,.097,lip)
    if(lip>.34)box(0xccbeaa,u,.125,lip*.5,w-.047,.023,lip-.02)
   }
   for(const k of [-1,1]){
    box(0x6f6c64,u+k*(w*.5-.037),1.394,.011,.078,2.624,.081)
    if(hasRed){
     const x=u+k*(w*.5-.05),lettered=type==='village'||(h>>>4)%6===1
     box(lettered?0x9d2718:shop.palette[0],x,1.42,.056,.17,2.59,.057)
     if(print&&lettered)print(shops.length,k<0?5:6,...at(x,1.431,.091),.149,1.706,A,.177)
    }
   }
   if(closed){
    const c=[0x7f919a,0x527382,0x9a9b92,0x756963][h%4]
    put(cube,mats.slats,u,1.431,-.047,w-.121,2.656,.106,c)
    detail(true)
    box(0x585650,u,.174,.025,w-.136,.107,.063)
    box(dark,u,.37,.044,.289,.084,.057)
    box(metal,u,.36,.091,.168,.036,.035)
    detail(false)
    return
   }
   const frame=w-.161,panels=frame>4.71?6:4,dx=frame/panels
   box(alum,u,2.65,z,frame,.091,.114)
   box(alum,u,2.297,z,frame,.078,.108)
   box(alum,u,.183,z,frame,.121,.135)
   put(pane,mats.glass,u,1.416,z-.014,frame,2.481,1)
   for(let i=0;i<=panels;i++)box(alum,u-frame/2+i*dx,1.398,z,i===panels/2?.093:.055,2.52,.076)
   detail(true)
   for(const k of [-1,1]){
    const p=u+k*.135
    box(0x887d68,p,1.292,z+.111,.037,.619,.045)
    for(const sign of [-1,1])box(metal,p,1.292+sign*.276,z+.065,.044,.042,.108)
   }
   box(0x575750,u,.132,z+.113,w-.119,.025,.061)
   if(h%7===2)put(cube,mats.slats,u,2.55,.051,w-.12,.376,.076,0x768486)
   const skirting=market||!food&&h%3===0||type==='bread'
   const band=shop.palette[0]
   for(const k of [-1,1]){
    const span=dx*(panels/2-1)
    const x=u+k*(dx+span*.5)
    if(skirting||h%3===1&&k===1){
     box(h%3?band:trim,x,.447,z+.009,span-.02,.487,.053)
     box(alum,x,.706,z+.047,span+.019,.063,.066)
    }
    if(type==='grocery'||type==='office'||type==='hair'){
     box(band,x,1.165,z+.017,span-.01,.113,.022)
     box(alum,x,1.084,z+.017,span-.01,.027,.021)
    }
    if(type==='bread'||type==='morning'||type==='dumplings'){
     box(0xb8a680,x,2.335,z-.066,span-.011,.493,.034)
     box(0x765b42,x,2.073,z-.065,span-.015,.041,.047)
    }
   }
   if(print&&items.length){
    if(type==='village'||food&&h%5!==0||market&&h%3===0){
     const centre=type==='village'||h%3!==0
     for(let i=0;i<2;i++)print(shop.index,3+i,...at(u+(i?1:-1)*dx*(centre?.5:1.5),1.45,z+.024),.382,.924,A,.32)
    }
    if((!food&&h%3===0||food&&h%5===0)&&type!=='estate')print(shop.index,2,...at(u+dx*1.48,1.51,z+.025),.353,.458,A,.224)
   }
   if(type==='estate'){
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
     const x=u-dx*(1.795-i*.195)
     const page=[2,4,3,3,4,2,2,4,3,4,2,3][i+4*j]
     if(print)print(shop.index,page,...at(x,1.08+j*.296,z+.023),dx*.168,.241,A,.31)
    }
   }
   detail(false)
  }
  function interior(shop,u,w){
   const {food,market,h,type,items}=shop
   const k=h%2===0?1:-1,wood=[0x8e5b37,0x9b714a,0x6d4b35,0xaf8452][(h>>>6)%4]
   const counter=food?wood:0x758176
   const x=u+k*(w*.5-.69)
   const wall=food?[0xd9c4a5,0xe5d9c1,0xc2b7a1][h%3]:0xbec1b6
   const v=-deep+.068
   // Keep the back wall when the chairs, shelf goods and small items cull.
   room(wall,u,1.415,v,w-.023,2.599,.139)
   detail(true)
   room(0xb5a895,u,.129,-deep*.489,w-.048,.018,deep*.961)
   room(counter,u,.526,v+.082,w-.025,.804,.052)
   room(0x574d3c,u,.994,v+.088,w-.021,.066,.066)
   box(led,u,2.602,-1.372,w*.483,.066,.127)
   if(print&&items.length){
    const mid=food?u-k*(w*.222):u
    const width=food?1.648:1.292
    room(0x705946,mid,1.909,v+.091,width+.066,width*.458+.066,.051)
    print(shop.index,1,...at(mid,1.91,v+.128),width,width*.458,A,.425)
   }
   if(food){
    const hatch=u+k*w*.232
    room(0x4d4237,hatch,1.62,v+.086,1.657,1.457,.064)
    room(0x776e61,hatch,1.584,v+.125,1.453,1.29,.026)
    room(0x3a3630,hatch,1.431,v+.146,1.426,.995,.023)
    room(metal,hatch,1.047,v+.234,1.855,.115,.438)
    room(0xa69d87,hatch,1.509,v+.213,1.465,.052,.194)
    for(let n=0;n<5;n++){
     const a=hatch+.259*(n-2),H=.17+.04*((n+h)%4)
     room([0x88623a,0xa74c25,0xdbd5c4,0xc69869,0xdbd6bd][n],a,1.536+H/2,v+.221,.131,H,.103)
    }
    room(0xbdb4a0,hatch+k*.354,1.212,v+.244,.376,.209,.193)
    room(0x6a655c,hatch+k*.354,1.351,v+.241,.422,.064,.231)
    room(wood,x,.552,-1.199,.914,.842,1.115)
    room(0xd2cbb5,x,.997,-1.199,1.018,.079,1.204)
    room(0x503e2e,x,.201,-1.199,.955,.124,1.143)
    room(0x5b4330,x,.736,-.632,.722,.217,.047)
    for(let n=0;n<3;n++)room(0x9f7b57,x+.214*(n-1),.761,-.607,.143,.059,.018)
    if(type==='dumplings'||type==='morning'||type==='village'){
     for(let i=0;i<3;i++){
      put(basket,mats.room,x,1.12+i*.156,-1.016,.556,.141,.556,0xb6864e)
      room(0x7f5942,x,1.104+i*.156,-.741,.063,.029,.023)
     }
     cyl(0xe2bd81,x,1.525,-1.016,.17,.294,.066)
     box(wood,x,1.582,-1.016,.136,.062,.039)
     room(0x856841,x,1.378,-1.016,.061,.056,.562)
     room(0xaf3121,x-k*.354,1.14,-.812,.114,.205,.095)
    }else if(h%3===0||type==='bread'||type==='cold'){
     room(0x605749,x,1.54,-.852,.953,.077,.469)
     for(const side of [-1,1]){
      room(metal,x+side*.439,1.264,-.667,.04,.499,.034)
      room(0xd6b97a,x+side*.192,1.126,-.864,.327,.142,.265)
     }
    }else{
     room(0x48433b,x,1.18,-1.097,.396,.285,.267)
     room(0x252422,x,1.18,-.951,.32,.171,.031)
     cyl(0x9d3b22,x+.32,1.13,-1.147,.075,.076,.21)
    }
    const fx=u-k*(w*.5-.896),fz=deep>3?-1.738:-1.49
    room(wood,fx,.91,fz,1.108,.08,.687)
    room(0x65584c,fx,.506,fz,.126,.749,.127)
    room(0x4d4843,fx,.192,fz,.623,.084,.424)
    for(const side of [-1,1]){
     for(const leg of [-1,1])room(0x5a4939,fx+leg*.305,.346,fz+side*.589,.069,.409,.251)
     room((h%3)?0x904630:0x4f6660,fx,.552,fz+side*.589,.816,.089,.336)
     if(h%2===1){
      room(wood,fx,.804,fz+side*.724,.752,.49,.058)
      room(0x4c392c,fx,1.074,fz+side*.724,.786,.061,.087)
     }
    }
    room(0xa83725,fx+.26,1.064,fz,.137,.223,.129)
    room(0x674839,fx+.26,1.192,fz,.101,.051,.103)
    room(0xd8cdbd,fx-.247,1.07,fz,.101,.226,.106)
    room(0x947348,fx-.247,1.233,fz,.067,.137,.066)
    room(0xe3d9c9,fx+.042,1.009,fz,.18,.124,.134)
    if(h%3===1){
     cyl(0x623b2a,fx,2.365,fz,.027,.027,.553)
     cyl(0xa04628,fx,2.05,fz,.092,.259,.135)
     cyl(led,fx,1.976,fz,.116,.084,.061)
    }
   }else if(market){
    const tones=[0xe9bb42,0x9d3322,0x467458,0x9b6b48,0xd7c9aa,0x6c999d,0xb87549]
    for(const side of [-1,1]){
     const y=u+side*(w*.5-.711),dist=side===1?-1.269:v+.484
     room(wood,y,1.077,dist-.266,1.165,1.867,.077)
     for(let i=0;i<4;i++){
      room(i?metal:wood,y,.331+i*.444,dist,1.165,.069,.549)
      for(let j=0;j<4;j++){
       const H=.159+((h+(i*5+j)*17)%6)*.033
       room(tones[(i*2+j+h+(side+1))%tones.length],y+.261*(j-1.5),.366+i*.444+H*.5,dist+.037,.232,H,.335)
      }
     }
    }
    if(type==='fruit'||type==='food'){
     const centre=u-(w*.5-1.021)
     room(0x73563b,centre,.522,-1.11,1.449,.775,.803)
     room(0x423c2d,centre,.852,-1.115,1.487,.118,.836)
     for(let j=0;j<4;j++)for(let n=0;n<6;n++){
      put(fruitMesh,[0x76923d,0xc78e35,0x963a22,0xadbd52][j],centre+.342*(j-1.5)+.147*(n%2-.5),.956+.045*(n%3),-1.11+.205*(Math.floor(n/2)-1),.181,.183,.206)
     }
    }
    if(type==='grocery'){
     const fx=u-w*.5+.66
     room(0x913728,fx,1.127,-1.23,.826,1.913,.801)
     room(0xf0e6cd,fx,1.916,-.818,.798,.207,.043)
     room(0x566565,fx,1.056,-.813,.689,1.439,.041)
     for(let j=0;j<4;j++){
      room(0xd4e0e4,fx,.57+j*.335,-.776,.66,.019,.061)
      for(let n=0;n<4;n++)room(tones[(n+j+h)%7],fx+(n-1.5)*.14,.707+j*.335,-.774,.113,.246,.093)
     }
    }
   }else{
    room(counter,x,.592,-1.273,1.106,.9,.714)
    room(0xd4c6aa,x,1.076,-1.273,1.187,.103,.808)
    if(type==='office'){
     const y=u-k*(w*.5-.839)
     room(0xadafa8,y,.697,-1.255,.847,1.129,.866)
     room(0x585958,y,1.198,-1.255,.929,.161,.919)
     room(0xd5d5cc,y,1.353,-1.255,.994,.154,.92)
     for(let n=0;n<3;n++)room(0x666661,y,.378+n*.234,-.812,.433,.038,.036)
    }else if(type==='hair'){
     const y=u-k*(w*.5-.921)
     room(0x786149,y,1.542,v+.18,1.041,1.84,.137)
     room(0xb3c3c7,y,1.557,v+.259,.909,1.621,.072)
     cyl(0x585750,y,.425,v+1.234,.16,.237,.522)
     room(0x373937,y,.768,v+1.234,.764,.182,.708)
     room(0x373937,y,1.116,v+1.534,.707,.761,.137)
    }else if(shop.name==='鲜花店'){
     const y=u-k*(w*.5-.942)
     room(wood,y,.475,-1.226,1.586,.642,.71)
     for(let i=0;i<3;i++){
      const a=y+(i-1)*.465
      room([0x6a675a,0x7b4d31,0xaaa68e][i],a,.995,-1.256,.34,.448,.34)
      for(let q=0;q<8;q++){
       const angle=q*2.411,r=.247-.019*q
       put(fruitMesh,q<4?0x4c713c:[0xa73b29,0xe3af98,0xdda335][i],a+Math.cos(angle)*r,1.29+.058*q,-1.256+Math.sin(angle)*r,.196,.215,.186)
      }
     }
    }else{
     const y=u-k*(w*.5-.833)
     room(0x5e5449,y,1.013,v+.227,1.224,1.714,.291)
     for(let n=0;n<4;n++)room([0xaa9063,0x676b71,0x9f573a,0x8c8d81][n],y,.423+n*.404,v+.467,.998,.296,.183)
    }
    room(0x353b38,x,1.404,-1.22,.551,.348,.065)
    room(0x595c5e,x,1.194,-1.22,.087,.161,.089)
    room(0xf0eadf,x+.401,1.193,-1.051,.216,.134,.246)
   }
   detail(false)
  }
  function outside(shop,u,w,gap){
   if(shop.closed||gap<10.14)return
   const {type,h,food,items}=shop,side=h%2===0?1:-1
   const fruit=type==='fruit'||type==='food'
   const board=!fruit&&food&&items.length&&(h>>>4)%4===0
   const pot=!board&&!fruit&&(h>>>4)%5===0
   if(!fruit&&!board&&!pot)return
   const q=u+side*(w/2-(fruit?.994:.557)),v=fruit?1.101:.935
   const r=fruit?.384:pot?.256:.293,H=board?1.223:fruit?.98:1.249
   if(v+r>(s.maxThreshold??1.8))return
   const pieces=(fruit?[-.411,0,.411]:[0]).map(dx=>point(q+dx,v))
   if(pieces.some(([x,z])=>project(road,x,z).d-r<8.72||env.clear?.(x,z,r+.116)===false||
    env.inRoad?.(x,z,r+.6)||env.keepOpen?.(x,z,r)))return
   for(const [x,z] of pieces){
    env.reserve(x,z,r+.04)
    kit.obstacles.push({x,z,r,ymax:H})
   }
   if(!geometry)return
   shadow(q,v,fruit?2.64:1.342,1.334)
   detail(true)
   if(fruit){
    box(0x765940,q,.354,v,1.277,.625,.651)
    box(0x957245,q,.671,v,1.445,.116,.748)
    for(let j=0;j<3;j++){
     const a=q+(j-1)*.461
     box(0x526642,a,.73,v,.446,.147,.679)
     for(let n=0;n<6;n++){
      const x=a+.172*((n%2)-.5),z=v+(Math.floor(n/2)-1)*.194
      put(fruitMesh,[0xb83920,0xe19327,0x9ca647][j],x,.837+(n+j)%3*.017,z,.195,.187,.201)
     }
    }
   }else if(board){
    box(0x6e4930,q,.794,v,.578,.779,.06)
    if(print)print(shop.index,2,...at(q,.798,v+.038),.527,.693,A,.145)
    for(const k of [-1,1]){
     box(0x785638,q,.257,v+k*.15,.469,.432,.044)
     box(0x8e6b49,q,.482,v+k*.101,.485,.096,.195)
    }
   }else if(pot){
    cyl(0x965d45,q,.261,v,.236,.161,.451)
    cyl(0x774434,q,.438,v,.255,.245,.089)
    cyl(0x4f4632,q,.482,v,.223,.226,.019)
    cyl(0x59442c,q,.71,v,.034,.046,.437)
    for(let n=0;n<5;n++)put(fruitMesh,[0x446336,0x58773a,0x668448][n%3],q+Math.cos(n*2.4)*.13,.682+n*.098,v+Math.sin(n*2.4)*.13,.424,.343,.357)
   }
   detail(false)
  }
  if(geometry)shell()
  for(let j=0;j<s.n;j++){
   const shop=shops[row++],u=-s.w/2+step*(j+.5),w=step-.243
   const gap=Math.min(setback(u-step/2),setback(u+step/2),setback(u))
   if(geometry){
    fascia(shop,u,gap)
    glazing(shop,u,w,gap)
    if(!shop.closed)interior(shop,u,w)
   }
   outside(shop,u,w,gap)
  }
 }
 if(geometry)detail(false)
}

