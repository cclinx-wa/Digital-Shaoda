// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | a5c4e9385f8bc1df
// Follow the northbound camera from the bridge, past the gallery, and west.
// Dimensions are local metres. +u north and +v east for the planted screens.
import * as T from './three.module.js'
import {Frame,type,speed,plate} from './outdoor.js'
import {sweep} from './willow.js'
import {timber,leaves,roundTrees} from './camphor.js'
import {leafLight} from './grove.js'
import {tex} from './kit.js'
const {sin,cos,PI,hypot,sqrt,atan2,min,max,abs,round,floor}=Math,H=PI*.5,TAU=PI*2
const pair=[-1,1],white=0xe3e1ce,grey=0xb1afa5,steel=0x444746,iron=0x343933,yellow=0xe1b439
const v=(x,y,z)=>new T.Vector3(x,y,z)
const radial=(a,r,h)=>v(cos(a)*r,h,sin(a)*r)
function seeded(k){return ()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/4294967296)}
function trimmedPine(index){
 const r=seeded(index?394621:18643),bark=sweep(false),coarse=sweep(true)
 const full=leaves(false,true),far=leaves(true,true)
 const start=t=>v((.019+(index?.042:.017))*sin(t*7.826)*sin(t*4.81),t,.013*sin(t*9.5))
 const trunk=Array.from({length:25},(_,j)=>{
  let t=(j-1)/24.1
  return [start(t),.003+.0179*(1-t)+(t<.07?.012*(1-t*14.1):0),.161]
 })
 bark.path(trunk,15,.621);coarse.path(trunk.filter((_,i)=>i%2===0),13,.621)
 for(let j=0;j<7;j++){
  const a=j*TAU/7+r()*.21
  bark.path([[start(.064),.015],[radial(a,.029,.026),.013],[radial(a+r()*.245,.067,.011),.0089],[radial(a,.092,-.007),.004]],7,.346)
 }
 function pad(o,a,len,deep){
  // Older branches sweep upward, with flat, tiered pads on their outer thirds.
  for(let j=0;j<7;j++){
   const t=a+j*2.399+r()*.45,b=o.clone().add(radial(t,len*.621,.017+r()*.011))
   bark.path([[o,.0036],[b,.00124]],5,.257)
   for(let i=0;i<17;i++){
    const f=i/17,ang=i*2.399+.037+j+t
    const root=o.clone().add(radial(t,len*.517,.016)).add(radial(ang,.387*len*sqrt(f),(.9-f)*len*.184))
    const dir=radial(ang,1,(.239-f*.562)+r()*.594).normalize()
    let l=len*(.65+r()*.414),w=l*(.88+r()*.413),tone=(deep?.891:1.069)*(.582+r()*.549)*(1-.21*f)
    const kind=floor(r()*4),roll=(r()-.482)*1.793
    full.spray(root,dir,roll,l,w,kind,-.316,tone)
    if(i%4===0)far.spray(root,dir,roll,l*1.117,w*1.366,kind,-.301,tone)
   }
  }
 }
 let levels=index?5:7
 for(let j=0;j<levels;j++){
  const y=.214+j*.628/levels
  for(let i=0;i<2;i++){
   const t=y+r()*.043,a=j*2.736+i*3.391+r()*.54
   const radius=(.228-t*.143)*(1.146+r()*.613)
   const base=start(t),first=base.clone().add(radial(a-.113,.038,.046))
   const middle=base.clone().add(radial(a,radius*.639,.047+r()*.027))
   const end=base.clone().add(radial(a+.156,radius,.09+r()*.014))
   const limb=[[base,.012],[first,.0091],[middle,.0065],[end,.0036]]
   bark.path(limb,8,.312);coarse.path(limb,7,.312)
   pad(end,a,.096-t*.019,j<2)
   if((i+j)%3===1)pad(middle,a,.073,j<3)
  }
 }
 pad(start(.918),0,.108,false)
 const wood=bark.geometry(),frond=full.geometry()
 wood.farShell=coarse.geometry();frond.farShell=far.geometry()
 wood.userData.distScale=.371;frond.userData.distScale=.353
 return {wood,frond}
}
function bamboo(){
 const r=seeded(384122),bark=sweep(false),coarse=sweep(true)
 const full=[],far=[]
 function leaf(a,c,size,bright,both){
  const u=radial(c,size,size*(r()*.93-.34)),side=radial(c+H,size*.085,0)
  const mid=a.clone().addScaledVector(u,.503)
  mid.y+=size*.088
  const end=a.clone().add(u)
  end.y-=size*(.277+r()*.61)
  const shape=[a,mid.clone().sub(side),end,mid.clone().add(side)]
  full.push([shape,bright])
  if(both)far.push([shape,bright])
 }
 for(let i=0;i<9;i++){
  let t=i*2.399+r()*.21,rad=sqrt(i)*.043
  let h=.657+.341*r(),reach=rad+.122*r()
  const stem=a=>radial(t,rad+(reach-rad)*a*a,h*a)
  const n=round(h*21),path=[],farpath=[]
  for(let j=0;j<=n;j++){
   const q=j/n,radius=.00481*(1-q*.79),node=stem(q)
   path.push([node,radius*1.319,.021],[stem(q+.0036),radius*1.23,.021],[stem(q+.0054),radius,.013],[stem(q+.042),radius*.937,.017])
   farpath.push([node,radius*1.115,.014])
   if(j<5||j%3===0&&j<n-3)continue
   const az=j*2.4+i+r()*.76,u=(.139-.051*q)*(.683+r()*.484)
   const corner=node.clone().add(radial(az,u*.345,.039))
   const tip=node.clone().add(radial(az,u,.083))
   bark.path([[node,.0017],[corner,.0012],[tip,.00041]],4,.49)
   for(let k=0;k<4;k++){
    const side=(k%2?1:-1),a=az+side*(.277+r()*.772)
    const base=corner.clone().lerp(tip,k/4)
    const end=base.clone().add(radial(a,.033,.019))
    bark.path([[base,.00089],[end,.00033]],4,.37)
    for(let m=0;m<8;m++){
     const X=base.clone().lerp(end,m/7)
     leaf(X,a+(m%2?1:-1)*(.333+r()*.842),.027+r()*.029,.607+r()*.65,m%3===0)
    }
   }
  }
  bark.path(path,8,.357);coarse.path(farpath.filter((q,k)=>k%3===0||k===n),7,.357)
 }
 function mesh(sets){
  const pos=[],n=[],uv=[],colors=[],indices=[]
  for(const [a,b]of sets){
   const k=pos.length/3
   a.forEach((p,i)=>{
    pos.push(...p.toArray());n.push(.271*(i-1),.925,.36)
    uv.push(.17*(i%2),i*.156)
    colors.push(b*(.118+.011*i),b*(.248+.014*i),b*(.048+.008*i))
   })
   indices.push(k,k+1,k+2,k+2,k+3,k)
  }
  const g=new T.BufferGeometry()
  for(const [name,arr,q]of [['position',pos,3],['normal',n,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,q))
  g.setIndex(indices);g.computeBoundingSphere()
  return g
 }
 const wood=bark.geometry(),frond=mesh(full)
 wood.farShell=coarse.geometry();frond.farShell=mesh(far)
 wood.userData.distScale=.297;frond.userData.distScale=.357
 return {wood,frond}
}
// Musa basjoo in front of the west tower, visible from the bicycle lane.
// Blade ribs curl back toward the ground; separate strips leave ragged slits.
function musa(){
 const seed=seeded(73738),shaft=sweep(false)
 const height=.517
 const trunk=Array.from({length:13},(_,i)=>{
  const f=i/12
  return [v(.041*f*f,.527*f-.013,.006*cos(4*f)),.029-.012*f+.002*sin(18*f),.061]
 })
 shaft.path(trunk,10,.651)
 const plants=[]
 for(let i=0;i<13;i++){
  let f=(i+.35)/13,angle=i*2.4+.361*seed(),L=.409+.072*seed()+.155*sin(PI*f)
  let reach=.308+.711*(1-f),y=height-.157+.16*f,h=.444+.452*f
  const origin=v(.036*f,y,.004)
  function center(t){
   const bend=.084*sin(t*3.49)
   return origin.clone().add(radial(angle+bend,t*L*reach,L*(h*t-(.878-.671*f)*t*t*t-.207*(1-f)*t*t)))
  }
  let line=Array.from({length:16},(_,n)=>[center(n/15),.0006+.0073*(1-n/15)**1.39,.703])
  shaft.path(line,6,.277)
  plants.push({center,angle,light:.641+seed()*.425,width:L*(.147+.072*seed()),f})
 }
 function mesh(far){
  const pos=[],uv=[],col=[],ix=[]
  const n=far?9:28
  const r=seeded(58291)
  for(let {angle,center,width,f,light}of plants){
   for(let s of pair){
    const hue=light*(.847+r()*.169)
    for(let i=0;i<n;i++){
     const split=!far&&i>3&&i<n-2&&r()<.276
     const fade=.371*r()+.914
     const base=pos.length/3,count=far?2:5
     for(let j=0;j<=1;j++){
      let t=.157+.837*(i+j)/n
      for(let l=0;l<count;l++){
       let u=l/(count-1)
       const d=max(.000001,sin((t-.157)*PI/.839))
       const w=width*d**.613*(1-.085*t)
       const cut=split&&j===0?.024*u**1.27:0
       const v0=t+(.062*u*d+cut)
       const side=radial(angle+H,s*w*u,w*(.237*sin(PI*u)-.297*u**2+.135*cos(t*7.01)*u))
       const b=center(min(.999,v0)).add(side)
       const rib=l===0||l===count-1
       const m=hue*(j?.898:1.034)*(l===0?1.36:l===1?.904:1)*(rib?fade:1)
       pos.push(...b.toArray());uv.push(.5+s*u*.5,t)
       col.push(m*(.099+.046*(1-f)+.051*(1-u)),m*(.226+.051*f),m*(.025+.033*f))
      }
     }
     for(let m=0;m<count-1;m++){
      const a=base+m
      ix.push(a,a+count,a+1,a+count,a+count+1,a+1)
     }
    }
   }
  }
  const g=new T.BufferGeometry()
  for(let [k,j,d] of [['position',pos,3],['uv',uv,2],['color',col,3]])g.setAttribute(k,new T.Float32BufferAttribute(j,d))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  return g
 }
 const leaf=mesh(false),cane=shaft.geometry()
 leaf.farShell=mesh(true);leaf.userData.distScale=.366
 return {leaf,cane}
}
function specimens(kit){
 const pines=[trimmedPine(0),trimmedPine(1)],stalk=bamboo()
 const bark=timber(kit,'造型松树皮','fir_tree_01_bark')
 const cane=timber(kit,'竹节','bark_brown_02')
 cane.color.setHex(0xb6ce66);cane.normalScale.setScalar(.094)
 const img=typeof document==='undefined'?()=>null:tex
 const leaf=(name,map)=>{
  const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:map?.25:0})
  m.name=name;leafLight(m,kit,'fir')
  return m
 }
 const spruce=leaf('园松小枝',img('needles.webp',true)),blade=leaf('竹叶',null)
 function pine(p,u,v,h,w,k,a,y=.129){
  const {wood,frond}=pines[k]
  p.geo(wood,bark,u,y,v,w*h,h,w*h,a,null,'broad')
  p.geo(frond,spruce,u,y,v,w*h,h,w*h,a,k?0xc9db9b:0xc9dc93,'broad')
  p.ao(u,v,w*h*.68,w*h*.694,y+.006)
  p.obs(u,v,.143,h,0,'pine')
 }
 function grove(p,u,v,h,a,y=.769){
  const w=h*.832
  p.geo(stalk.wood,cane,u,y,v,w,h,w,a,null,'broad')
  p.geo(stalk.frond,blade,u,y,v,w,h,w,a,null,'broad')
  p.ao(u,v,w*.344,w*.27,y+.003)
  p.obs(u,v,.148,y+h,y,'bamboo')
 }
 const mus=musa()
 function banana(p,x,z,h,a,y){
  const w=h*.874
  p.geo(mus.cane,cane,x,y,z,w,h,w,a,0xd4ca69,'broad')
  p.geo(mus.leaf,blade,x,y,z,w,h,w,a,null,'broad')
  p.ao(x,z,h*.61,h*.533,y+.009)
  p.obs(x,z,.117,y+h*.718,y,'banana')
 }
 return {pine,grove,banana}
}
export function eastGarden(kit,map,env,plants,props){
 const r=seeded(572387),root=new Frame(kit,0,0,0,env)
 const art=map.buildings.find(b=>b.id==='HD-ART-1')
 if(!art?.surveyFrame)return
 const X=374.23,N=-678.9,S=-638.60,Z=art.surveyFrame[1],p=root.sub(0,Z,H)
 const group=specimens(kit),large=roundTrees(kit,env)
 const stone=new T.DodecahedronGeometry(1,1),mound=new T.SphereGeometry(1,16,9)
 {
  const pos=stone.attributes.position
  for(let j=0;j<pos.count;j++){
   const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
   const f=1+.134*sin(x*2.743+z*4.58)+.088*cos(y*4.111-x*3.13)
   pos.setXYZ(j,x*f,y*f+(x-z)*.074,z*f)
  }
  stone.computeVertexNormals()
 }
 function shrub(q,x,y,z,w,h,tint,d=w){
  const {base,accent,body,leaves}=plants
  const a=TAU*r()
  q.geo(base,body,x,y,z,w,h,d,a,tint)
  kit.detail(true);q.geo(accent,leaves,x,y,z,w,h,d,a,tint);kit.detail(false)
 }
 function gardenBays(s){
  const a=10.584,b=34.083,wide=b-a
  p.tile('grass',s*(a+b)/2,.085,366.754,wide,8.01)
  p.curb([[s*a,370.846],[s*b,370.846]],.148,.141,'stone',.087)
  p.curb([[s*a,368.619],[s*a,370.87]],.139,.168,'stone',.082)
  p.box('stone',s*b,.318,366.691,.277,.638,7.931)
  p.box('concrete',s*b,.684,366.691,.331,.113,8.001)
  p.stop(s*b,362.8,s*b,370.641,.128,.77)
  const trace=(u,z)=>366.435+1.173*sin(u*.76)+.746*cos(u*.408+1.39)+.413*sin(1.07*u+z)
  const lineA=[],lineB=[]
  for(let j=0;j<=65;j++){
   const u=a+j*(wide-.122)/65,z=trace(u,s)
   lineA.push([s*u,z-1.134-.352*cos(u*1.164)])
   lineB.push([s*u,min(370.71,z+1.419+.321*cos(u))])
  }
  p.poly('basalt',[...lineA,...lineB.slice().reverse()],.094)
  // Isolated gravel and stone edges around the low planted islands.
  const speck=new T.DodecahedronGeometry(.858)
  const dark=[0x646764,0x555750,0x474642,0x737871,0x9e9e97]
  kit.detail(true)
  for(let i=0;i<571;i++){
   let j=1+floor(r()*63)
   let [u,z]=(i%2?lineA:lineB)[j]
   const w=.044+r()*.052
   p.geo(speck,dark[i%5],u+(r()-.5)*.356,.101,z+(r()-.511)*.254,w,w*.36,w*.594,r()*TAU)
  }
  kit.detail(false)
  for(const [u,z,h,w]of [[12.18,364.41,.191,1.813],[17.3,364.8,.243,2.06],[21.594,368.155,.138,1.384],[30.118,364.993,.292,2.147],[32.631,369.509,.144,1.102]]){
   p.geo(mound,'grass',u*s,.069,z,w,h,w*.783,.392*s)
  }
  // V14 shows three different crown heights north of the opening.
  for(const [i,[u,z,h]]of [[17.587,365.309,4.348],[22.388,368.834,2.382],[30.37,365.06,3.628]].entries()){
   const x=u+(s<0&&i===1?-1.894:0)
   group.pine(p,x*s,z,h*(s<0?1.096:1),i===0?.784:.936,i%2,s*1.732+i,.124)
  }
  for(let [u,z,w,h] of [[12.4,364.52,.362,.43],[14.97,369.14,.598,.41],[16.37,366.63,.436,.416],[19.191,363.89,.362,.301],[27.872,365.521,.466,.507],[29.32,369.26,.533,.449],[31.731,365.64,.498,.679]]){
   const a=1.13*r()
   p.geo(stone,'stone',s*u,.146,z,w,h,w*.729,a,null,'gardenRock')
   p.ao(s*u,z,3.18*w,2.341*w,.119,a)
   if(h>.381)p.obs(s*u,z,w*.78,h+.212,0,'rock')
  }
  for(let [u,z,c]of [[11.608,367.337,0x547235],[14.627,363.481,0x909544],[15.813,365.434,0xdad166],[20.266,367.486,0x9c6624],[21.196,366.98,0x6a8032],[28.786,364.413,0x976448],[29.88,367.79,0x9f9947],[33.13,364.37,0x537136]]){
   const h=.396+.273*r()
   shrub(p,s*u,.257,z,h,h*.826,c)
   p.ao(s*u,z,2*h,2*h,.119)
  }
  for(let j=0;j<12;j++){
   const u=s*(11.517+j*1.764)
   p.tile('stone',u,.099,trace(abs(u),s),.573,.501)
  }
  for(let j=0;j<5;j++){
   const u=s*(7.711+(j%2)*1.43+.144*r()),z=347.886+j*1.611
   group.grove(p,u,z,4.88+2.291*r(),r()*TAU)
   for(let k=0;k<4;k++)shrub(p,u+cos(k*H)*.457,.851,z+sin(k*H)*.501,.511,.316,k%2?0x5a8531:0x779140)
  }
  // Brick screen wraps into the side walk to the two glazed studios.
  p.tile('pave',s*36.86,.049,344.016,5.338,53.994)
  p.tile('granite',s*24.024,.038,341.73,24.071,10.188)
  p.tile('stone',s*13.923,.047,313.768,5.903,74.821)
  p.tile('pave',s*37.719,.049,294.367,4.794,36.731)
  p.tile('pave',s*32.794,.031,332.018,12.606,14.888)
  for(let j=0;j<31;j++){
   const x=319.15+j*1.669
   p.box(0x9d9b91,36.891*s,.052,x,5.299,.006,.013)
  }
  p.tile('concrete',s*36.846,.051,316.766,5.401,4.877)
  p.tile('pave',s*10.43,.073,309.793,5.693,13.702)
  for(let j=0;j<=6;j++){
   const t=277.68+j*4.733
   shrub(p,s*16.086,.198,t,.486,.567,j%2?0x6d823d:0x4f6a2f)
  }
 }
 for(const s of pair)gardenBays(s)
 function tree(x,z,h,i=0,wide=.835,turn=0){
  if(env.inBlock(x,z,.649)||env.inRoad(x,z,.132))return
  large(x,z,h,wide,i,turn||r()*TAU,x===380.426?0xffe678:r()>.6?0xf3eac7:0xe7e4ca,.045)
 }
 function cobble(x,z){
  root.geo(mound,'stone',x,.217,z,.223,.219,.224)
  root.cyl(0xbaa891,x,.073,z,.149,.183,.096,15)
  root.obs(x,z,.219,.462)
  root.ao(x,z,.834,.779,.053)
 }
 function roadEdge(ps,paint=true,curb=true){
  if(curb)root.curb(ps,.126,.169,'stone',.083)
  for(let i=0;paint&&i<ps.length-1;i++){
   const [x,z]=ps[i],[u,v]=ps[i+1],q=root.sub(x,z,atan2(z-v,u-x))
   q.tile(yellow,hypot(x-u,z-v)/2,.042,paint===true?.217:-.217,hypot(x-u,z-v)+.038,.122)
  }
 }
 function dash(x,z,X,Z,period=4.911,width=.126,ratio=.42){
  const q=root.sub(x,z,atan2(z-Z,X-x)),L=hypot(X-x,Z-z),n=round(L/period)
  for(let j=0;j<n;j++)q.tile(yellow,(j+.5)*L/n,.044,0,L*ratio/n,width)
 }
 function arrow(x,z,angle=H,size=1,turn=0){
  // Vehicle direction is local +x.
  const q=root.sub(x,z,angle)
  const shape=[[-2,-.081],[.724,-.081],[.591,-.336],[1.774,0],[.591,.336],[.724,.081],[-2,.081]]
  q.poly(white,shape.map(([u,v])=>[size*u,size*v]),.048)
  if(turn){
   for(let s of turn===2?pair:[turn]){
    q.poly(white,[[-1.03,0],[-.646,.477],[-.791,.477],[-.344,1.03],[.071,.477],[-.156,.477],[-.746,0]].map(([u,v])=>[size*u,size*v*s]),.051)
   }
  }
 }
 function stripe(x,z,a,w){
  const p=root.sub(x,z,a)
  let n=round((w-.537)/.334)
  for(let j=0;j<n;j++){
   const t=(j-(n-1)/2)*.334
   p.box(j%2?0x292a24:0xd8a334,0,.053,t,.424,.069,.334)
   for(let s of pair){
    p.tile(j%2?0x171b16:0xcd9737,.234*s,.075,t,.054,.331)
    p.cyl(0x2a2821,.142*s,.082,t,.022,.022,.019,6)
   }
  }
 }
 function fire(x,z,angle){
  const q=root.sub(x,z,angle)
  for(let s of pair){
   q.tile(yellow,1.829*s,.052,0,.087,3.442)
   q.tile(yellow,0,.052,1.684*s,3.734,.087)
  }
  q.art('河东消防黄字',0,.055,0,2.891,2.965,g=>{
   for(const [j,t]of ['消防车道','严禁占用'].entries()){
    for(let i=0;i<4;i++)type(g,t[i],32+64*i,j*125+61,49,'#ecba37')
   }
  },-H,'消防车道  严禁占用',-H)
 }
 function lamp(x,z,a){
  const f=root.sub(x,z,a)
  const height=6.17
  f.cyl(0x51504b,0,height*.5,0,.058,.093,height,9)
  f.cyl(0x3d3e39,0,.32,0,.124,.154,.602)
  f.beam(0x616460,[0,height-.067,0],[.196,height+.439,0],.104)
  f.beam(0x616460,[.196,height+.439,0],[.696,height+.631,0],.093)
  f.box(steel,1.033,height+.646,0,.951,.106,.291)
  f.box(env.glowMat,1.022,height+.586,0,.818,.066,.231)
  f.obs(0,0,.126,height)
  kit.lamps?.push(...[f.p(1.022,0)[0],height+.534,f.p(1.022,0)[1]])
  if(env.spill)f.tile(env.spill,2.877,.112,0,11.136,9.524)
 }
 function forecourt(){
  // IEC5. Camera inferred using the parallel parking lines and the east axis.
  root.tile('grass',401.546,.0389,-658.71,48.164,33.896)
  root.tile('road',401.678,.0386,N,54.882,6.442)
  root.tile('granite',403.238,.041,S,51.679,6.118)
  root.tile('road',374.23,.0399,-665.12,6.361,29.499)
  root.tile('road',397.71,.0403,-684.721,32.902,5.432)
  root.tile('granite',398.929,.043,-644.684,27.311,5.858)
  const north=-675.71,south=-641.68
  // The thin granite lip at the head of the lawn leaves gaps for two steps.
  root.tile('pave',378.843,.041,-662.241,2.866,21.453)
  for(const sign of pair){
   root.box('stone',378.735,.156,Z+sign*10.687,2.61,.346,.221)
   root.box('stone',380.101,.127,Z+sign*9.177,.456,.283,3.121)
   root.box('stone',380.102,.125,Z+sign*3.967,.471,.267,4.563)
   root.box(0xb4ab99,380.102,.198,Z+sign*6.932,.512,.071,1.453)
  }
  root.box('stone',380.102,.128,Z,.454,.278,3.465)
  const bend=(x,z,a,b,t=1.851)=>Array.from({length:9},(_,j)=>[x+t*cos(a+(b-a)*j/8),z+t*sin(a+(b-a)*j/8)])
  const curve=bend(379.242,-673.879,PI,1.5*PI)
  root.poly('road',[...curve,[376.113,north-.553],[376.113,-673.562]],.0406)
  roadEdge([[377.394,-672.952],...curve,[418.53,north]],-1)
  roadEdge([[377.461,-651.522],[377.444,-643.553],...bend(379.299,-643.543,PI,H),[385.38,south]],false)
  roadEdge([[414.169,-687.524],[381.311,-687.524],[381.311,-682.043],[379.13,-682.041],...bend(379.134,-683.755,H,PI,1.697),[377.437,-690.362]],-1)
  roadEdge([[377.437,-695.416],[377.437,-721.362]],-1)
  roadEdge([[377.411,-601.942],[377.411,-608.114]],true)
  roadEdge([[377.411,-611.323],[377.411,-633.726],...bend(379.117,-633.726,PI,PI*1.5,1.71),[423.814,-635.438]],true)
  root.tile('pave',401.41,.042,-689.794,48.812,.917)
  for(let j=0;j<=13;j++){
   const x=381.4+j*2.5
   root.tile(white,x,.054,-684.744,.102,5.36)
   if(j<13){
    const q=root.sub(x+1.25,-683.461,PI)
    q.tile(white,0,.052,0,.684,.079)
    for(let s of pair)q.box(white,-.316,.052,s*.077,.23,.01,.066,s*.581)
   }
  }
  root.tile(white,397.64,.052,-687.367,32.602,.092)
  root.tile(white,397.64,.056,-682.093,32.605,.092)
  root.tile(white,398.99,.054,-647.511,27.534,.086)
  for(let j=0;j<=11;j++){
   const x=385.31+j*2.493
   root.tile(white,x,.053,-644.655,.093,5.707)
   if(j%2===0&&j<10){
    const p=root.sub(x+.201,-642.058)
    p.box(steel,0,.086,0,.329,.075,.329)
    p.cyl(0x96352a,0,.382,0,.057,.153,.577,8)
    p.cyl(white,0,.337,0,.096,.115,.099,8)
    p.cyl(white,0,.524,0,.071,.091,.093,8)
    p.obs(0,0,.123,.68)
   }
  }
  roadEdge([[385.35,-641.741],[385.34,-647.626],[412.67,-647.626],[412.658,-641.677],[422.111,-641.664]],false)
  // V14 approaches from the south. The scooter canopy follows the east
  // return. Do not put it across the northern door to the music lobby.
  root.tile('wyStone',401.323,.047,-631.421,41.753,7.794)
  root.tile('wyStone',423.652,.043,-616.798,5.767,36.799)
  for(let j=-5;j<=5;j++)root.tile(0xa09990,402.67+3.447*j,.052,-631.311,.018,7.434)
  for(let j=0;j<7;j++)root.tile(0xa99e8f,401.229,.051,-634.512+j*1.019,41.552,.016)
  const shelter=root.sub(423.171,-613.424,H),span=23.616
  shelter.tile('granite',0,.056,-.018,span+.386,3.758)
  const arch=i=>[i*.59-1.77,2.56+.247*(1-((i-3)/3)**2)]
  for(let i=0;i<6;i++){
   const [a,y]=arch(i),[b,h]=arch(i+1)
   const t=shelter.sub(0,0,H)
   const color=i===0||i===5?0xb0b1aa:0xd5d3c8
   // Thin longitudinal laps hide the seams between bent polycarbonate sheets.
   for(let j=-8;j<=8;j++)t.beam(color,[-a,y,j*1.423],[-b,h,j*1.423],1.429,.044)
   if(i===0||i===5)shelter.box(0xcacbc1,0,2.471,i===0?a:b,24.233,.182,.094)
  }
  for(let j=-4;j<=4;j++){
   const s=shelter.sub(j*span/8,0)
   s.box(steel,0,1.293,-1.577,.124,2.586,.139)
   s.box(0xadaea9,0,.186,-1.577,.246,.354,.236)
   s.obs(0,-1.577,.116,2.61)
   s.beam(steel,[0,1.714,-1.577],[0,2.675,.456],.086,.089)
   for(let i=0;i<6;i++){
    const [u,a]=arch(i),[v,b]=arch(i+1)
    s.beam(0x979e9b,[0,a-.078,u],[0,b-.078,v],.108,.102)
   }
  }
  for(let j=0;j<32;j++){
   if(j%7===2||j===16)continue
   const q=shelter.sub((j-15.5)*.732,.012+r()*.397,H-.103+r()*.327)
   kit.parts?.parked?.(q,'eastgarden')
   q.geo(props.scooters[(j+1)%7],props.material,0,.067,0,1,1,1)
   q.cycleStop(-.427,.231,1.084);q.cycleStop(.434,.225,1.12)
   q.ao(0,0,2.324,1.271,.064)
   kit.parts?.end?.()
  }
  for(const x of [417.651,419.611,421.652,423.691])cobble(x,-634.317)
  for(let j=0;j<3;j++)root.ao(402.67+4.19*j,-630.79,7.13,4.18,.061)
  for(const a of [-629.612,-613.072,-597.089,-590.137]){
   const x=a<-625?424.948:425.558
   tree(x,a,9.726,1,.981)
   if(a> -599)continue
   const q=root.sub(x,a)
   q.tile('earth',0,.054,0,1.204,2.115)
   for(let k of pair){
    q.box(0xaaa799,.616*k,.088,0,.092,.101,2.248)
    q.box(0xaaa799,0,.088,1.076*k,1.211,.101,.097)
    for(let j=0;j<9;j++)q.box(0x414947,0,.073,k*(.403+.068*j),1.124,.022,.037)
   }
  }
  root.tile('grass',377.983,.047,-685.43,.741,3.139)
  const f=root.sub(379.379,-683.322,H)
  f.cyl(0xbec0b7,0,1.021,0,.042,.052,2.052)
  f.box(0x216593,0,2.041,0,.446,.779,.078)
  f.mark('P',0,2.047,.044,.417,.589)
  f.obs(0,0,.107,2.263)
  tree(380.426,-643.338,12.957,1,1.059,-.233)
  tree(380.38,-634.69,8.71,0,.815,.34)
  for(let j=0;j<5;j++){
   const a=[395.181,411.956,417.763,422.063,424.872][j]
   tree(a,-689.054,8.664+2.42*r(),j%2,j? .771:.543)
   for(let k=0;k<3;k++)shrub(root,a+.521*k,.256,-689.667,.543,.574,0x6a7929)
  }
  for(const k of [0,1,2,3])tree(418.331+k*1.877,k<3?-682.451-k*2.844:-648.498,9.796-.41*k,k%2,.876)
  lamp(393.034,-689.124,-H);lamp(415.971,-688.677,-H)
  arrow(389.73,-677.77,PI,1,-1)
  arrow(417.23,-677.64,PI,.831)
 }
 function lanes(){
  dash(X,-600.41,X,-678.9,4.593,.125,.469)
  dash(X,N,X,-722.38,4.71)
  roadEdge([[371.041,-719.81],[371.052,-607.22]],-1,false)
  for(let [a,b]of [[-720.144,-701.94],[-696.531,-672.84],[-651.699,-628.081],[-622.29,-605.69]]){
   root.curb([[371.021,a],[371.021,b]],.159,.162,'stone',.075)
  }
  arrow(375.725,-645.852,H,1.038,1)
  arrow(375.592,-690.54,H,.962)
  arrow(372.773,-610.487,-H,.938)
  arrow(375.71,-717.74,H,.987,-1)
  fire(374.246,-623.448,H);fire(374.237,-698.857,H)
  stripe(X,-631.383,H,6.15)
  stripe(X,-712.628,H,6.16)
  // Garden fingers between each tall stair core and the west curb.
  for(const s of pair){
   const base=s*48.129
   p.tile('pave',base,.037,367.882,16.715,5.933)
   p.tile('grass',base+s*1.94,.062,369.673,11.792,2.493)
   for(let i=0;i<3;i++){
    const u=base+s*(.49+3.472*i)
    tree(369.806,Z-u,7.148+1.51*r(),i%2,.662)
    for(let k=0;k<4;k++)shrub(p,u-.767+k*.488,.27,370.246,.581,.343,0x516e30)
   }
   lamp(370.45,Z-s*41.761,0)
   lamp(370.268,Z-s*14.483,0)
   for(let i of [35.136,36.042,38.037,38.938])cobble(368.284,Z-s*i)
   // V14: thin fanned rails protect one side of the old open threshold.
   if(s<0){
    const f=p.sub(-33.976,366.716)
    for(let i=-4;i<=4;i++)f.cyl(steel,0,.802,i*.729,.021,.028,.532)
    f.box(steel,0,1.061,0,.054,.053,5.877)
   }
  }
  for(let j=0;j<5;j++){
   const z=[-596.981,-605.963,-614.09,-620.862,-627.221][j]
   tree(379.295,z,7.167+r()*2,j%2,.613)
  }
  lamp(378.043,-619.146,PI)
  for(let j=0;j<4;j++)tree(379.151,-709.621-j*5.731,8.051+r()*2,j%2,.816)
  // Smaller steel bollards outside the glazed connecting passage.
  root.tile('pave',311.916,.046,-601.138,97.081,8.014)
  root.tile('pave',344.211,.034,-553.977,33.477,4.134)
  for(let j=0;j<11;j++)tree(276.483+8.251*j,-603.769,5.821+r()*1.777,j%2,.562)
  for(let j=0;j<7;j++)cobble(331.184+j*1.646,-554.74)
  for(let j=0;j<4;j++)cobble(342.147+j*2.177,-552.766)
  const edge=[[261.928,-545.924],[270.081,-549.011],[325.722,-552.11],[358.56,-552.11]]
  roadEdge(edge);roadEdge([[366.417,-552.026],[428.867,-552.041]])
  roadEdge([[276.437,-541.167],[326.016,-543.981],[429.013,-543.982]],-1)
  dash(272.928,-545.119,326,-548)
  dash(326,-548,429,-548)
  dash(362,-548,366.48,-584.59)
  dash(366.48,-584.59,374.23,-603.74,4.965)
  roadEdge([[358.681,-551.891],[363.551,-584.816],[370.973,-604.219]],true)
  roadEdge([[365.424,-551.985],[369.181,-583.991],[377.41,-602.096]],-1)
  arrow(345.758,-546.471,0,1.063)
  arrow(383.926,-546.411,0,.962,-1)
  stripe(352.82,-548,0,7.94)
  for(let j=0;j<4;j++){
   const x=287.349+j*9.809
   tree(x,-551.891-(x<322?(x-291)*.057:2.148),7.415+r(),j%2,.699)
  }
  for(let j=0;j<6;j++)tree(365.47+j*.755,-555.712-j*5.232,5.931+r(),j%2,.657)
  for(let j=0;j<7;j++)tree(377.371+j*7.427,-555.403,8.17+r()*1.647,j%2,.819)
  for(let j=0;j<5;j++)lamp(j===2?346.82:282.41+j*34.113,j<2?-541.506:-543.268,H)
  for(let j=0;j<6;j++)tree(372.691+j*9.331,-570.209,8.839+r()*2.827,j%2,.957)
  for(let j=0;j<5;j++)tree(414.717,-589.764-7.59*j,9.223+r(),j%2,.813)
 }
 function rear(){
  // At the northern bend the bicycle turns west, past the kiln and the
  // rough-textured wall of the neighbouring compound.
  root.tile('pave',321.082,.021,-735.421,83.31,3.869)
  roadEdge([[371.121,-718.767],[371.121,-719.544],[370.237,-721.626],[368.381,-722.533],[275.686,-722.533],[273.639,-721.48],[272.808,-719.913],[272.808,-689.695]],-1)
  roadEdge([[266.615,-719.871],[268.123,-724.473],[270.186,-726.582],[273.816,-728.827],[365.883,-728.827]],true)
  dash(273.488,-725.7,370.222,-725.7)
  arrow(350.83,-727.136,PI,.981)
  arrow(298.351,-724.112,0,.933)
  fire(351.74,-725.7,PI)
  root.tile('stone',320.863,.029,-731.139,83.88,4.68)
  for(let j=0;j<32;j++){
   const x=280.901+j*2.516
   root.tile(0x647e67,x,.032,-730.419,2.349,3.217)
   for(let i=-5;i<=5;i++)root.tile(0x849282,x+i*.216,.034,-730.419,.035,3.214)
   root.tile(white,x-1.199,.037,-730.453,.087,3.282)
   if(j%4===0)tree(x,-732.408,5.421+r()*1.333,1,.559)
   for(let i=0;i<5;i++)shrub(root,x-1.08+i*.557,.217,-732.823,.561,.481,0x516834)
  }
  for(let i=0;i<6;i++){
   const q=root.sub(371.346+i*.794,-729.573)
   const color=i===0?0x3e7954:i===1?0x315c80:0x525c61
   q.box(color,0,.624,0,.713,.978,.662)
   q.box(0x1e2422,0,1.041,.333,.509,.177,.038)
   q.box(color,0,1.18,0,.762,.106,.761)
   q.box(0xbabeb9,0,.709,.336,.312,.268,.018)
   q.box(color,0,.702,.349,.184,.146,.019)
   q.obs(0,0,.427,1.251)
   q.ao(0,0,1.742,1.361,.057)
  }
  for(let j=0;j<3;j++)lamp(281+36.947*j,-721.554,H)
  for(let j=0;j<7;j++)tree(295.62+8.46*j,-720.365,6.667+1.47*r(),j%2,.813)
  // V14, west side. Heading south, the glass faces the dormitory lawns.
  root.tile('granite',275.373,.038,-719.861,7.915,5.206)
  for(const [x,z]of [[275.597,-720.2],[277.161,-720.2],[278.761,-720.2]])cobble(x,z)
  root.tile('stone',269.668,.034,-662.07,13.439,52.143)
  root.tile('stone',266.49,.045,-660.5,19.278,18.457)
  root.tile('road',269.649,.04,-699.138,6.04,23.276)
  root.tile('pave',274.647,.046,-664.328,3.098,100.524)
  for(let j=0;j<38;j++){
   root.tile(0xa4a59e,269.668,.063,-687.388+j*1.371,13.177,.019)
  }
  root.curb([[266.623,-717.23],[266.623,-688.176],[262.525,-688.172],[262.525,-669.802]],.171,.158,'granite')
  root.curb([[262.824,-651.21],[262.824,-636.13],[266.642,-635.824],[266.642,-592.837]],.171,.152,'granite')
  root.curb([[272.847,-636.14],[272.847,-593.067],[273.851,-549.514]],.174,.161,'granite')
  for(let s of pair){
   const f=root.sub(274.803,Z+8.231*s)
   f.box(0x714c35,0,.246,0,1.434,.493,6.571)
   f.tile('earth',0,.499,0,1.278,6.381)
   for(let i=0;i<7;i++)shrub(f,0,.552,-2.738+i*.895,.638,.303,0x588549)
   f.stop(0,2.693,0,-2.693,.691,.667)
  }
  for(let j=0;j<20;j++){
   const z=-713.228+j*7.387
   if(z>-689&&z<-636)continue
   tree(273.839+1.14*r()+(z> -599?1.144:0),z,6.48+2.344*r(),j%2,.772)
  }
  for(let j=0;j<13;j++){
   const z=-713.04+j*11.981
   if(abs(z+661)<6.601)continue
   tree(259.736,z,7.166+r()*2.867,j%2,.784)
  }
  for(let z of [-714.87,-681.526,-639.146,-599.827,-570.276])lamp(z<-710?265.206:z<-635?262.037:266.083,z,0)
  for(let i=0;i<4;i++){
   const z=-600.468+i*10.348
   tree(262.174,z,9.619+r()*3.188,i%2,.917)
   tree(249.476,z-4.87,7.69+r()*4.258,i%2,.866)
  }
  root.tile('pave',315.019,.032,-578.618,37,5.858)
  root.tile('pave',315.019,.031,-568.821,7.472,20.384)
  for(let s of pair){
   const f=root.sub(315.001+s*9.842,-565.967)
   f.tile('grass',0,.043,0,11.431,15.217)
   f.curb([[-5.71,-7.602],[5.71,-7.602],[5.71,7.605],[-5.71,7.605]],.137,.112,'stone',.07,true)
   for(let j=0;j<3;j++)tree(f.x-.87*j,f.z-5.78+j*5.699,7.789+r()*1.22,j%2,.757)
  }
 }
 function international(){
  // Slotted boundary and planted verge on the south side of the bridge drive.
  const q=root.sub(353.105,-541.78)
  function brace(x,z,h,species,rad,az){
   if(env.inBlock(x,z,.649)||env.inRoad(x,z,.132))return
   tree(x,z,h,species,rad,az)
   for(let j=0;j<3;j++){
    const p=root.sub(x,z,j*TAU/3+.469)
    p.beam(0x655848,[0,2.226,0],[1.221,.046,0],.062)
    p.obs(1.066,0,.083,.591)
   }
  }
  for(const [x,z]of [[343.86,-538.43],[340.76,-538.042],[332.2,-538.281],[323.11,-538.285],
                     [313.194,-538.539],[303.482,-539.038],[361.254,-537.594],[370.154,-537.385],
                     [383.639,-538.01],[395.562,-537.598],[409.266,-538.734],[420.929,-538.549],
                     [427.125,-538.84],[433.152,-538.98],[452.14,-538.74],[465.07,-538.998]]){
   brace(x,z,7.841+r()*1.884,2,.655,PI)
  }
  for(let s of pair){
   const max=s<0?57.89:71.113
   const f=q.sub(0,0)
   const n=round(max/.934)-4
   for(let i=0;i<n;i++){
    const x=(5.349+i*.917)*s
    if(abs(x)<9.593||x>10&&x<12||x>34&&x<56){
     shrub(f,x,.19,-1.148,.706,.341,i%2?0x5f712a:0x59792a)
    }
   }
   for(let j=0;j<13;j++)f.tile(0x9a9484,s*j*.394,.054,-.19,.017,4.009)
   f.tile('stone',s*7.408,.047,2.827,5.238,5.322)
   f.curb([[s*4.864,-.91],[s*4.864,-1.771],[s*5.284,-2.182],[s*9.881,-2.182]])
  }
  for(let j=0;j<5;j++){
   cobble(354.72+.914*j,-534.582)
   cobble(349.037-.914*j,-534.582)
  }
  for(const [x,z,w,d]of [[364.041,-526.642,6.431,12.992],[346.831,-521.116,2.711,5.754],
                         [357.886,-516.693,9.773,4.77],[346.893,-531.132,2.86,5.631]]){
   root.tile('grass',x,.142,z,w,d)
   const a=x-w/2,b=x+w/2,c=z-d/2,t=z+d/2
   root.curb([[a,c],[b,c],[b,t],[a,t],[a,c]],.176,.16,'stone',.152)
   for(let j=0;j<7;j++)shrub(root,x+(j-3)*w*.142,.324,t-.431,w*.19,.377,j%2?0x536b29:0x415922,.655)
  }
  for(let j=0;j<5;j++){
   const x=355.114+j*1.324
   root.geo(stone,'stone',x,.117,-516.126,1.516,.479+.611*r(),.91,.663*r(),null,'gardenRock')
   root.obs(x,-516.126,1.044,1.081,0,'rock')
  }
  brace(364.27,-529.631,7.424,1,.733,-.696)
  brace(361.977,-524.782,6.263,0,.727)
  brace(346.718,-521.282,6.175,2,.58)
  tree(346.887,-531.846,5.398,0,.593)
  for(const [x,z,h]of [[315.134,-512.147,7.119],[286.16,-496.21,6.222],
     [370.167,-488.272,5.724],[373.127,-483.51,6.114],[368.265,-476.22,5.381],
     [383.773,-461.713,6.22],[385.849,-461.487,6.614],[381.896,-461.76,7.01],
     [395.635,-474.481,6.295],[398.196,-475.461,6.114],[417.633,-473.6,6.28],
     [418.727,-475.32,5.363],[425.229,-461.576,7.543],[435.749,-473.536,6.223],
     [401.033,-460.783,6.342],[414.751,-434.19,5.921],[398.53,-422.249,6.699],
     [366.235,-433.43,7.641],[405.77,-435.089,6.664],[422.116,-421.114,6.574],
     [340.626,-463.01,5.057],[325.751,-462.641,6.452],[343.552,-473.025,5.111],
     [397.84,-513.663,5.611],[419.248,-513.014,6.684],[431.379,-499.532,6.657],
     [441.843,-514.42,7.222],[451.454,-500.104,7.448],[464.762,-474.82,8.246]]){
    brace(x,z,h,r()>.51?2:1,.544+r()*.128)
  }
  for(const [x,z]of [[289.575,-532.467],[288.672,-477.722],[294.921,-477.591],
    [311.46,-479.17],[316.106,-479.173],[373.187,-394.171],[386.566,-393.422],
    [399.446,-393.666],[422.266,-394.417],[456.114,-476.624],[459.381,-474.162],
    [377.812,-381.674],[376.046,-376.337],[374.521,-370.293],[378.165,-364.892],
    [378.442,-355.992],[388.888,-347.995],[398.829,-347.311],[407.991,-346.882],
    [420.344,-357.272],[420.565,-363.492],[420.472,-375.165],[420.762,-381.978]]){
   tree(x,z,8.765+3.838*r(),r()>.47?1:0,.624+.288*r())
  }
  for(let j=0;j<2;j++){
   const p=root.sub(364.187+j*.618,-543.084)
   p.cyl(0x262623,0,.137,0,.127,.128,.252,9)
   p.cyl(0xaa4234,0,.58,0,.079,.09,.746)
   p.cyl(0xb35744,0,.942,0,.038,.129,.09,9)
   p.box(0x9b3526,0,.821,0,.277,.071,.138)
   p.obs(0,0,.141,1.023)
  }
 }
 function museum(){
  const [x,z]=map.buildings.find(b=>b.id==='HD-OLD1').forecourt
  const q=root.sub(x,z,0)
  // The short lane between parking and the stairs is open at the west end.
  root.tile('road',401.992,.059,-692.858,54.134,4.912)
  root.tile('road',376.662,.05,-692.859,4.871,5.032)
  roadEdge([[378.232,-690.402],[424.862,-690.402]],false)
  // Match the approach slab built by emitApron. Keep this bed intact
  // in standalone exports that omit the new west door.
  const entry=kit.floorPlans?.buildings?.find(b=>b.id==='HD-OLD1')?.entrances?.find(e=>
   !e.existing&&abs(e.c[0]-383.95)<.06&&abs(e.c[1]+697.69)<.06)
  const left=entry&&entry.c[0]-(entry.w+.055)*.5,right=entry&&entry.c[0]+(entry.w+.055)*.5
  roadEdge([[378.166,-695.393],[entry?left-.07:389.701,-695.393]],false)
  if(entry)roadEdge([[right+.07,-695.393],[389.701,-695.393]],false)
  root.tile('pave',405.018,.063,-695.642,30.578,.715)
  for(let j=0;j<15;j++){
   root.tile(0xb9b5ae,390.81+j*2.048,.068,-695.685,.013,.678)
  }
  const drain=(x,z)=>{
   const q=root.sub(x,z,0)
   q.tile(0x595955,0,.064,0,.871,.372)
   for(let i=0;i<17;i++)q.tile(0x282b2b,(i-8)*.049,.073,0,.029,.303)
  }
  for(let x of [386.719,395.911,409.118,418.542])drain(x,-690.769)
  if(entry){
   for(const [a,b] of [[381.3065,left],[right,389.9255]])root.tile('grass',(a+b)*.5,.121,-696.521,b-a,2.264)
  }else root.tile('grass',385.616,.121,-696.521,8.619,2.264)
  const bananas=entry?
   [[381.778,.673,.139],[386.89,1.267,-.911],[386.188,.705,1.947],[387.927,1.091,-.681],[389.018,.793,2.961]]:
   [[382.751,.905,.139],[384.799,1.267,-.911],[385.948,.754,1.947],[387.337,1.091,-.681],[388.722,.793,2.961]]
  for(const [u,w,a]of bananas)group.banana(root,u,-696.506+.173*cos(u),w*3.439,a,.116)
  // Retain all eight specimens and consume identical random samples.
  // The hedge core is a real obstacle, including beyond the apron edge.
  for(let i=0;i<8;i++){
   const u=!entry?382.119+i*1.001:i<2?381.632+i*.614:385.76+(i-2)*.728
   const width=!entry?.594:i<2?.325:.403
   shrub(root,u,.262,-696.138+.14*sin(i*39),width,.343,i%2?0x6e7d48:0x5a7336)
  }
  // Two full crowns in the open courtyard. Centres and radii allow daylight
  // through the opening above and keep the blade tips out of the cornice.
  large(x-5.434,z-16.431,8.476,.892,0,-1.863,0xf1e6b5,.511)
  large(x+4.752,z-16.991,8.247,.923,1,.799,0xf1ebcc,.511)
  for(let s of pair){
   group.banana(q,5.552*s,-19.244,2.63,.757*s,.517)
   group.banana(q,2.112*s,-17.91,2.377,s*1.98,.517)
   for(let j=0;j<7;j++){
    const u=(3.514+j*.654)*s
    shrub(q,u,.931,-17.011+sin(j)*.677,.904+r()*.279,.714+r()*.249,j%2?0x4f7531:0x5d7129)
   }
  }
  for(let i=0;i<114;i++){
   const a=(i%23-11)*.755+.257*r(),b=-12.788-1.527*Math.floor(i/23)-.419*r()
   if(b> -14.31&&b< -13.096&&a> -2.791&&a<2.551)continue
   shrub(q,a,.587,b,.812+r()*.131,.142+r()*.153,[0x889740,0x647729,0x728d32,0x708737][i%4],1.14)
  }
  for(let i=0;i<11;i++){
   const u=(i-5)*1.597
   q.ao(u,-13.129,1.862,1.52,.525)
   q.ao(u,-20.011,1.91,1.828,.528)
  }
  for(let s of pair){
   for(let j=0;j<=2;j++)q.ao(s*(2.32+4.632*j),-8.626,1.637,1.677,.394)
   for(let j=0;j<2;j++)q.ao(s*(3.929+j*3.736),-5.871,2.975,1.724,.394)
   q.ao(10.867*s,-5.466,2.117,6.317,.395)
   q.ao(8.867*s,-16.1,1.921,8.03,.526)
  }
  for(let j=-3;j<=4;j++)q.ao((j-.5)*4.22,.125,1.514,1.652,.39)
  q.ao(0,-13.627,5.969,2.714,.628)
 }
 function residenceLane(){
  // The grey pedestrian strips intentionally stop where the square paving
  // of the gallery begins. Narrow tree beds follow the slot-drain line.
  const X=269.71
  for(let [a,b] of [[-715.83,-688.02],[-636.16,-603.52]]){
   const z=(a+b)/2,d=b-a
   root.tile('granite',X,.069,z,5.216,d)
   for(const dir of pair){
    const u=X+2.887*dir
    root.tile('wyStone',u,.073,z,.641,d)
    root.tile(0x838581,X+2.608*dir,.081,z,.069,d)
   }
   for(let j=0;j<=round(d/3.365);j++){
    const t=a+.097+(d-.195)*j/round(d/3.365)
    root.tile(0x949693,X,.076,t,5.219,.015)
   }
  }
  root.tile('wyStone',269.751,.067,-718.743,12.141,5.888)
  root.tile('wyStone',269.749,.067,-601.683,10.386,3.733)
  for(let z of [-715.986,-603.767])for(let s of pair){
   const x=X+s*2.033
   root.geo(mound,'wyStone',x,.311,z,.259,.259,.259)
   root.cyl(0xa9a393,x,.123,z,.158,.22,.136,14)
   root.cyl(0xa73936,x,.306,z,.263,.264,.066,16)
   root.obs(x,z,.267,.606)
   root.ao(x,z,1.184,1.117,.092)
  }
  for(let [x,z,L] of [[264.657,-703.677,19.149],[264.655,-622.944,18.466],
           [275.184,-707.03,10.939],[275.181,-691.883,8.059],[275.212,-633.524,9.213],[275.207,-613.061,14.11]]){
   const dir=x<X?-1:1
   const q=root.sub(x,z,H)
   const far=dir<0?2.052:1.284
   q.box(0x373d3c,0,.238,0,L,.409,.459)
   q.box(0x4e5451,0,.449,0,L+.121,.083,.577)
   q.stop(-L*.5+.123,0,L*.5-.123,0,.244,.508)
   q.tile('earth',0,.079,-dir*.922,L,1.552)
   q.tile('granite',0,.092,dir*(far*.5+.154),L,far)
   for(let i=0;i<L/.513;i++){
    const u=(i+.5)*.513-L*.5
    for(let k of [1,2])shrub(q,u,.138,-dir*(.469+.41*k),.598+r()*.243,.217+r()*.157,k===1?0x638043:0x405531,.649)
   }
   for(let j=-1;j<=1;j++)q.box(0x242a29,j*L/4,.492,0,.028,.014,.551)
  }
  // A fire plug and a rainwater inspection lid just outside the glass apron.
  const q=root.sub(262.077,-651.391)
  q.cyl(0x84291e,0,.432,0,.107,.139,.813)
  q.cyl(0xb94436,0,.879,0,.052,.151,.172)
  q.cyl(0x7e332a,0,.79,0,.155,.164,.067)
  q.box(0xb94b32,0,.558,0,.421,.113,.114)
  q.obs(0,0,.134,.941)
  root.tile(0x7d7b71,269.451,.069,-669.473,.711,.671)
  root.tile('stone',269.451,.074,-669.473,.656,.624)
  // Set the apron under both flights and bridge the gap to each garden path.
  for(const b of map.buildings.filter(t=>/^HD-D[123]$/.test(t.id))){
   const d=b.depth*.5
   for(let s of pair){
    const x=b.x,z=b.z+s*(d+.495)
    root.tile('wyStone',x,.041,z,9.135,3.366)
    root.tile('stone',x,.046,z,6.641,3.392)
    for(let a of pair){
     root.tile(0x8e8574,x+3.418*a,.051,z,.113,3.184)
     const u=x+4.241*a
     root.cyl(0x515a56,u,.545,z,.072,.081,1.043,10)
     root.cyl(0xdfddd0,u,.984,z,.083,.083,.204,10)
     root.cyl(0x343833,u,1.109,z,.099,.099,.066,10)
     root.obs(u,z,.084,1.183)
    }
    let target
    if(b.id==='HD-D1')target=s<0?z-4.167:-685.14
    if(b.id==='HD-D2')target=s<0?-685.14:-647.65
    if(b.id==='HD-D3')target=s<0?-647.65:z+4.237
    root.tile('wyStone',x,.038,(z+target)*.5,3.774,abs(target-z)+.135)
    if(b.entrySide===s){
     for(let j=0;j<5;j++){
      const c=z+(target-z)*(j+.5)/5
      root.tile(0xb2aca1,x,.039,c,3.756,.023)
     }
    }
   }
  }
 }
 function eastReturn(){
  // V14 454–468 s. The two opposite turns are continuous with the driveway.
  // The existing fork and the screen further east are built in yards.js.
  const road='road'
  root.poly(road,[[419.622,-586.299],[426.26,-586.22],[426.283,-594.007],[425.66,-589.137],[424.92,-588.031],[423.681,-587.012]],.035)
  root.poly(road,[[426.296,-580.71],[419.814,-580.622],[423.732,-579.886],[425.485,-578.592],[426.581,-576.537]],.036)
  root.poly(road,[[431.712,-656.312],[431.623,-668.741],[436.03,-666.287],[436.014,-659.456],[433.672,-658.69],[432.676,-657.826]],.037)
  roadEdge([[372.92,-586.626],[391,-586.553],[421.307,-586.396],[423.681,-587.012],
    [424.92,-588.031],[425.66,-589.137],[426.13,-591.949],[426.119,-625.083]],false)
  roadEdge([[426.161,-625.083],[426.181,-635.612]],false)
  roadEdge([[426.16,-641.706],[426.16,-675.693]],-1)
  roadEdge([[371.581,-580.974],[400,-580.626],[420.289,-580.57],[423.732,-579.886],[425.485,-578.592],[426.581,-576.537]],false)
  for(let [a,b]of [[-622.558,-583.119],[-656.298,-627.46]])roadEdge([[431.83,a],[431.83,b]],false)
  for(let i=0;i<6;i++){
   const x=373.547+i*8.864
   tree(x,-578.41,10.734+1.53*r(),i%2,.89)
   if(i>=2)continue
   tree(x+3.73,-588.744,7.31+1.401*r(),(i+1)%2,.817)
  }
  for(let j=0;j<7;j++)shrub(root,377.12+.577*j,.131,-587.734,.746,.48+.386*r(),0x577335)
  const front=root.sub(375.039,-586.939,-H)
  front.cyl(steel,0,1.517,0,.042,.056,3.133)
  front.cyl(0x95978e,0,.317,0,.122,.151,.484)
  front.art('东区限速',0,2.781,.075,.714,.714,g=>speed(g,5),0,'5')
  front.art('东区禁鸣',0,2.043,.075,.671,.671,g=>{
   g.fillStyle='#b93927';g.beginPath();g.arc(128,128,122,0,TAU);g.fill()
   g.fillStyle='#f4f5e9';g.beginPath();g.arc(128,128,101,0,TAU);g.fill()
   g.fillStyle='#161c1d';g.beginPath()
   g.moveTo(61,118);g.lineTo(107,118);g.lineTo(162,71);g.lineTo(162,187);g.lineTo(107,140);g.lineTo(61,140);g.fill()
   g.strokeStyle='#171d1e';g.lineWidth=8
   for(let k of [-1,0,1]){
    g.beginPath();g.moveTo(173,128+k*17);g.lineTo(198,128+k*29);g.stroke()
   }
   g.strokeStyle='#b93927';g.lineWidth=18
   g.beginPath();g.moveTo(46,46);g.lineTo(212,212);g.stroke()
  },0,'禁鸣')
  front.obs(0,0,.106,3.186)
  for(let i=0;i<2;i++)front.box(0x858881,0,2.043+i*.735,.026,.28,.118,.066)
  arrow(384.337,-584.753,PI,1.023)
  arrow(409.714,-582.083,0,.971,2)
  arrow(427.698,-590.476,-H,.983,1)
  const turn=root.sub(430.176,-633.628,H)
  turn.poly(white,[[-2.213,-.118],[.491,-.118],[.491,.669],[.799,.657],[.351,1.344],[-.123,.659],[.218,.667],[.218,.123],[-2.213,.123]],.047)
  // Blue directional mounted on the grass verge. The back has two clamps.
  const q=root.sub(432.521,-639.158,.078)
  q.cyl(0x343d40,0,1.674,0,.048,.064,3.396)
  q.cyl(0x4b4a43,0,.223,0,.089,.119,.436)
  q.box(0x777d79,0,2.867,.067,.764,1.119,.087)
  q.art('东门右转',0,2.867,.12,.741,1.097,g=>{
   plate(g,'#16477e','#ebede7',6)
   g.save();g.scale(1,.84);type(g,'出口',128,57,78);g.restore()
   g.fillStyle='#eeefdf';g.beginPath()
   g.moveTo(67,124);g.lineTo(85,94);g.lineTo(171,94);g.lineTo(189,124);g.lineTo(201,131)
   g.lineTo(201,159);g.lineTo(55,159);g.lineTo(55,131);g.fill()
   g.fillRect(61,155,22,11);g.fillRect(173,155,22,11)
   g.fillStyle='#16477e';g.beginPath()
   g.moveTo(82,122);g.lineTo(94,103);g.lineTo(161,103);g.lineTo(172,122);g.fill()
   g.fillRect(67,136,23,8);g.fillRect(166,136,23,8)
   g.strokeStyle='#eef0dc';g.lineWidth=13;g.beginPath()
   g.moveTo(90,234);g.lineTo(90,205);g.lineTo(161,205);g.stroke()
   g.beginPath();g.moveTo(134,186);g.lineTo(180,205);g.lineTo(134,224);g.stroke()
  },0,'出口 →')
  for(let s of pair)q.box(0xa7aaa5,0,2.866+s*.337,-.013,.569,.049,.064)
  q.obs(0,0,.097,3.45)
  // Yellow blooms on the two grass verges seen around the turn. Reuse the
  // existing wind, night and snow shading and reduce petals in the distance.
  function border(x,z,w,d,a){
   const f=root.sub(x,z,a)
   f.tile('earth',0,.039,0,w,d)
   for(let i=0;i<w/.386;i++){
    const u=-w/2+(i+.33)*.386
    for(let j of pair){
     const v=j*(d*.268+r()*.131-.071)
     const h=.186+r()*.154
     shrub(f,u,.05,v,.453+r()*.133,h,0x517036,.662)
     const [X,Z]=f.p(u+.235*r(),v)
     const t=r()
     kit.flowers?.flower?.(X,.093,Z,TAU*r(),.931+.774*t,1.865+1.535*r(),false,t<.5?0x58763d:0x546b34,t<.3?0xe6a824:0xffcd32)
    }
   }
   for(let sign of pair)f.box(0x827865,0,.054,sign*d*.5,w,.066,.058)
  }
  border(462.794,-678.388,9.669,1.327,.047)
  border(470.711,-678.814,4.155,1.151,.047)
  border(448.549,-630.674,8.629,1.441,.047)
  border(446.617,-644.979,6.722,1.232,-.035)
  for(let j=0;j<9;j++){
   const x=449.442+j*3.782
   if(j!==5)shrub(root,x,.135,-682.07-j*.143,.967,.82+.368*r(),0x466433)
   if(j%2===1)tree(x+.792,-681.008,.677*r()+6.604,j%3?1:0,.657)
  }
  for(let j=0;j<4;j++)shrub(root,438.463+j*.571,.141,-632.091,.64,.312+.199*r(),0x697744)
 }
 // The east-side residential rows continue past the two green courts.
 // Foreground uses real parking spaces and two textures for lane and apron.
 function neighbours(){
  const old=map.context.filter(b=>b.oldQuarter)
  if(!old.length)return
  for(const b of old)root.sub(b.x,b.z,-b.angle*PI/180).tile('pave',0,.028,0,b.width+3.49,b.depth+4.113)
  for(const [x,z,w,d]of [[489.517,-409.212,74.814,12.476],[492.248,-436.554,80.411,10.943],
    [514.868,-464.876,33.663,7.75],[512.831,-490.921,36.784,9.32],[512.868,-519.671,38.676,12.219],
    [495.194,-511.241,5.793,74.58],[532.808,-468.716,4.875,121.557],[506.853,-411.185,6.72,50.257],
    [455.832,-381.74,65.196,4.706],[493.356,-364.334,4.783,39.987]]){
    root.tile('road',x,.029+(w<10?.004:0),z,w,d)
  }
  for(const [x,z,w]of [[530.167,-408.887,39.62],[512.763,-435.762,14.26],[513.866,-516.621,34.611]]){
    root.tile('pave',x,.038,z,w,5.233)
  }
  for(const [x,z,n]of [[457.984,-412.791,16],[457.063,-439.249,16],[499.874,-522.625,11],
                         [500.636,-492.713,9],[438.111,-381.895,12]]){
   const q=root.sub(x,z)
   for(let j=0;j<n;j++){
    const u=j*2.571
    q.tile(0xcec7ae,u,.057,0,.082,4.714)
    if(j===n-1)continue
    q.tile(0xcec7ae,u+1.285,.057,-2.316,2.56,.079)
    q.box(0x696960,u+1.272,.107,-1.95,1.56,.155,.129)
    if((j+round(x))%5<3)props.vehicle?.(q.sub(u+1.28,.159,H),j%3?-1:1)
    else if(j%3===1)props.moped?.(q,u+.974,-.25,H-.043)
   }
  }
  for(const [x,z]of [[491.131,-483.17],[491.483,-468.904],[487.155,-473.84],[479.435,-474.755],
   [471.4,-474.664],[463.148,-473.813],[455.437,-465.385],[488.035,-509.393],[488.766,-524.023],
   [486.691,-533.81],[498.46,-387.561],[507.84,-386.818],[519.51,-376.085],[521.317,-370.589],
   [529.882,-369.365],[523.084,-361.41],[536.616,-359.404],[530.225,-347.15],[526.692,-359.955],
   [539.533,-379.407],[538.974,-388.783],[541.555,-408.836],[538.927,-455.133]]){
    if(env.clear(x,z,1.85))tree(x,z,9.212+r()*3.271,r()>.574?1:0,.839+r()*.112)
  }
  // Dense sloping river verge, with gaps between the groups of camphors.
  for(const [j,x] of [255.31,258.128,258.062,259.338,260.169,263.538,264.7,269.92,277.892,285.311,
     297.51,302.46,312.98,319.43,327.283,336.136,340.057,350.36,352.698,356.92,363.528,368.683].entries()){
    const z=-538+j*8
    if(env.clear(x,z,1.416))tree(x,z,8.478+r()*4.293,j%3,.807+r()*.177)
    for(let k=0;k<4;k++){
      const u=x+1.517+r()*1.274,v=z-2.185+k*1.728
      if(env.inRoad(u,v,1.871)||!env.clear(u,v,.46))continue
      shrub(root,u,.356+r()*.524,v,1.37+r()*1.726,.981+r()*.734,k%3===1?0x587537:0x425e29)
    }
  }
 }
 function musicGarden(){
  // The site envelope is solid on the 2-D footprint layer. Place two
  // sheltered trees separately inside the opening in the collision plan.
  const atrium=map.buildings.find(b=>b.id==='HD-OLD4')?.patio
  if(!atrium)return
  const [x,z,X,Z]=atrium.bounds,centre=(x+X)/2,mid=(z+Z)/2
  const row=root.sub(centre,mid)
  large(centre+2.143,mid-2.527,8.553,.735,1,-1.121,0xe6edc9,.131)
  large(centre-2.416,mid+2.134,7.391,.713,0,.741,0xffeac9,.131)
  for(const [u,v]of [[2.213,-3.712],[2.821,-2.32],[2.595,-1.11],[-2.882,2.451],
    [-2.146,3.824],[-2.186,4.914],[2.466,4.82],[1.551,4.823]]){
   shrub(row,u,.568,v,1.259,1.077,r()>.48?0x577434:0x637d42)
  }
  row.ao(2.143,-2.527,4.827,4.295,.141)
  row.ao(-2.416,2.134,4.523,4.153,.141)
  for(const s of pair)row.ao(0,3.519*s,4.393,1.611,.144)
 }
 forecourt();lanes();rear();international();museum();residenceLane();eastReturn();neighbours();musicGarden()
}
