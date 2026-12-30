// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 09216b9917f745c0
import * as T from './three.module.js'
import {tex} from './kit.js'
const {PI,sin,cos}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
// Swept cross-sections with a transported reference axis avoid abrupt texture
// rotation where the large limbs bend. Texture V follows distance along wood.
export function sweep(low){
 const coord=[],uv=[],ix=[],rings=[]
 // Only the full detail wood carries cross-section offsets. Re-sampling
 // the finished rings also accounts for pruning after a sweep was built.
 function path(rows,count,tile,phase=0){
  const sides=low?Math.max(4,Math.ceil(count*.44)):count,begin=coord.length/3
  if(!low&&sides>=7&&rows.length>=3&&(!begin||rows[0][0].y>.14&&rows[0][1]>.0031))
   rings.push([begin,sides,rows.length])
  const n=v(0,0,0),X=v(1,0,0),Z=v(0,0,0)
  let dist=0
  for(let j=0;j<rows.length;j++){
   const [p,r,rough=.059]=rows[j]
   n.subVectors(rows[Math.min(j+1,rows.length-1)][0],rows[Math.max(0,j-1)][0]).normalize()
   if(Math.abs(X.dot(n))>.966)X.set(0,0,1)
   X.addScaledVector(n,-X.dot(n)).normalize();Z.crossVectors(X,n).normalize()
   if(j)dist+=p.distanceTo(rows[j-1][0])
   const angle=phase+dist*6.5
   for(let k=0;k<=sides;k++){
    const t=k/sides,A=PI*2*t
    const offset=rough*(.74*sin(A*5+angle*.54)+.42*cos(A*8-angle)+.27*sin(A*11-.7*angle))
    const R=r*(1+offset)
    const q=p.clone().addScaledVector(X,cos(A)*R).addScaledVector(Z,sin(A)*R)
    coord.push(q.x,q.y,q.z);uv.push(t*tile+.017*phase,dist*6.74+phase*.152)
    if(j&&k){
     const i=begin+j*(sides+1)+k
     ix.push(i-sides-2,i-1,i, i-sides-2,i,i-sides-1)
    }
   }
  }
  const k=coord.length/3-sides-1
  for(let j=1;j+1<sides;j++)ix.push(k,k+j+1,k+j)
 }
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coord,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  if(rings.length)Object.defineProperty(g,'woodRings',{value:rings})
  return g
 }
 return {path,geometry}
}

export function willowFrame(){
 const high=sweep(false),mid=sweep(true)
 function limb(points,sides,scale,phase){
  high.path(points,sides,scale,phase)
  if(sides>7)mid.path(points.filter((r,i)=>i%2===0||i===points.length-1),sides,scale,phase)
 }
 const main=[
   [v(0,-.008,0),.053,.272],[v(.0004,.008,-.002),.048,.21],
   [v(.0006,.021,-.002),.041,.177],[v(.003,.052,-.002),.035,.144],
   [v(.002,.106,.003),.032,.108],[v(-.001,.174,.006),.029,.094],
   [v(-.012,.217,.009),.03,.089],[v(-.027,.254,.008),.032,.12],
   [v(-.031,.283,.009),.029,.123],[v(-.025,.307,.011),.025,.096],
   [v(-.014,.338,.014),.024,.089],[v(.002,.386,.019),.017,.076],
   [v(-.017,.418,.024),.011,.065],[v(-.043,.463,.018),.0045,.053]
 ]
 limb(main,30,1,1)
 // Unequal buttresses taper into the ground instead of ending in a cylinder.
 for(let k=0;k<7;k++){
  const a=k*2.39,d=.091+.032*sin(k*35)
  const root=(s,y,b)=>v(cos(a+b)*s,y,sin(a+b)*s)
  high.path([[root(.015,.086,.19),.009],[root(.023,.038,.123),.015],
      [root(.047,.0114,-.043),.012],[root(d*.76,.004,-.126),.0075],
      [root(d,-.006,-.021),.003]],9,.46,a)
 }
 const forks=[]
 for(let i=0;i<6;i++){
  const a=i*PI/3+.049*sin(7.34*i),k=[6,9,8,11,7,10][i]
  const base=main[k][0]
  const height=.386+.097*(.5+.5*sin(i*7.642)),reach=.108+.058*(.5+.5*cos(i*4.85))
  const f=(s,y,t)=>v(base.x+cos(a+t)*s,y,base.z+sin(a+t)*s)
  const points=[[base,.019],[f(.022,base.y+.021,.17),.0176],
      [f(reach*.34,base.y+.049,.23),.0153],[f(reach*.59,base.y+(height-base.y)*.53,.064),.0136],
      [f(reach*.81,base.y+(height-base.y)*.76,-.091),.0115],[f(reach,height,.013),.009]]
  limb(points,12,.623,a);forks.push(points)
 }
 // Keep original surveyed crown height, outer twig positions and placement.
 function arm(i,a,midpoint,tip){
  const fork=forks[Math.round(a*3/PI)%6],start=fork[3+i%3][0]
  const a1=start.clone().lerp(midpoint,.47).add(v(.015*sin(i),.012,-.027*cos(i)))
  const a2=midpoint.clone().lerp(tip,.42).add(v(.019*cos(i),.041,.022*sin(i)))
  const a3=midpoint.clone().lerp(tip,.79).add(v(.021*sin(i),.042,.014*cos(i)))
  limb([[start,.01],[a1,.0082],[midpoint,.0068],[a2,.0058],[a3,.0043],[tip,.0026]],8,.37,a)
 }
 function twig(tip,end){
  const elbow=tip.clone().lerp(end,.5)
  elbow.y+=.018
  high.path([[tip,.0029],[elbow,.0022],[end.clone(),.0011]],4,.195,tip.z)
 }
 function finish(){
  const g=high.geometry()
  g.farShell=mid.geometry();g.userData.distScale=.47
  const image=typeof document==='undefined'?()=>null:tex
  const bark=new T.MeshStandardMaterial({map:image('bark_willow_02_diff_1k.jpg',true),
   normalMap:image('bark_willow_02_nor_gl_1k.jpg'),roughnessMap:image('bark_willow_02_arm_1k.jpg'),
   color:0xcbbeb2,roughness:.97,side:T.DoubleSide})
  bark.normalScale.setScalar(.834)
  bark.name='湖岸柳干'
  return {trunks:g,bark}
 }
 return {finish,arm,twig}
}
