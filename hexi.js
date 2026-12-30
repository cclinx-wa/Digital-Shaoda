// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c96a030e81609561
// 河西东侧入口与西侧出口。局部第二轴朝校外，和牌坊共用原点。
// Fixed objects are in Landmarks.blend, mobile wings are a single instanced set.
import * as T from './three.module.js'
import {angle,gatePoint,rect} from './kit.js'
import {Frame} from './outdoor.js'

export function hexi(kit,map,env){
 const {lamps,grounds,detail}=kit
 const frame=new Frame(kit,-49,23,angle,env)
 const b=map.buildings.find(b=>b.id==='HX-GATE')
 const solid=(u,v,w,d,ymax=3.5,ymin=0)=>b.collision.push({poly:rect(u,-v,w,d,gatePoint),ymax,ymin})
 const slab=(x,z,w,d,height)=>grounds.push({poly:rect(x,-z,w,d,gatePoint),height})
 const gates=[]
 const mid=.831
 b.groundLinks=[]
 for(const s of [-1,1]){
  const box=(x,z,w,d,h,y)=>solid(x*s,z,w,d,h,y)
  const foot=(x,z,w,d,y)=>slab(x*s,z,w,d,y)
  const tile=(m,x,z,w,d,h)=>frame.tile(m,x*s,h,-z,w,d)
  // The asphalt joins the motor lane again beyond the white rail.
  tile('pave',30.667,15.621,5.726,98.267,.026)
  tile('stone',31.726,18.229,3.359,56.921,.031)
  tile('road',28.732,5.48,2.784,63.956,.046)
  tile('road',28.141,38.817,1.608,30.812,.041)
  tile('stone',28.13,16.183,2.143,35.676,.021)
  foot(28.732,5.48,2.784,63.956,.047)
  frame.box('granite',31.375*s,.092,-1.381,2.596,.138,18.982)
  foot(31.375,1.381,2.596,18.982,.163)
  for(let k=0;k<18;k++){
   const f=-7.773+k*1.055
   frame.box(0x85817a,31.374*s,.16,-f,2.592,.007,.013)
  }
  frame.box('stone',30.062*s,.097,-1.381,.133,.157,19.08)
  frame.box(0xeeeeeb,27.466*s,.052,-.311,.126,.009,47.13)
  frame.box(0xede8df,30.033*s,.055,14.61,.103,.005,22.09)
  for(let f of [-8.081,10.87])frame.box('stone',31.376*s,.08,-f,2.596,.058,.246)
  // Reset stripe height at the widened bike crossing. A clear junction
  // on either side leaves the short east footbridge accessible.
  for(let i=0;i<3;i++)frame.box(0xeee9de,s*(27.72+.744*i),.063,13,.39,.008,3.64)
  for(let i of [-1,1]){
   // Raised motor gates stand at the outer edges, including their pedestals.
   const u=24.008*s+3.118*i
   solid(u,8.124,.485,1.037,2.547)
   solid(u-.258*i,8.114,.097,.058,4.551,1.107)
   frame.ao(u,-8.114,1.378,1.723,.06)
  }
  box(27.482,1.636,.153,23.741,1.093)
  for(let j=0;j<=6;j++){
   const z=-7.796+j*18.419/6
   box(27.728,z,.228,.224)
   if(!j||j===6)box(32.736,z,.228,.224)
   if(j<6){
    const [x,t]=frame.p(30.241*s,-z-1.541)
    lamps.push(x,3.07,t)
   }
  }
  // Service window and the stone counter extend half a metre past the wall.
  box(35.0185,1.652,4.983,17.142,4.976)
  box(32.252,.827,.419,2.36,1.278)
  box(30.227,1.417,5.187,18.643,3.63,2.889)
  for(const [i,u]of [28.071,29.924,30.369,32.357].entries()){
   box(u,mid,i<2?.422:.312,1.816,1.265)
   if(i===1||i===2)box(u,mid-.212*s,.292,.125,1.877)
   frame.ao(s*u,-mid,1.292,2.76,i<2?.064:.171)
  }
  for(let [lo,hi,raise]of [[28.233,29.762,.026],[30.535,32.191,.142]]){
   const x=(lo+hi)*.5*s
   gates.push({x,lo:s<0?-hi:lo,hi:s<0?-lo:hi,lift:raise,v:-mid,turn:0,direction:0})
   b.groundLinks.push([frame.p(x,-mid-3.54),frame.p(x,-mid+3.54)])
  }
  box(33.389,19.167,.375,18.371,1.18)
  for(const z of [10.12,28.262])box(33.389,z,.71,1.806,5.66)
  box(33.389,19.191,.804,18.315,5.66,3.557)
  box(33.382,34.947,.432,13.85,3.63)
  box(33.142,41.447,1.29,.57,5.299)
  box(30.446,13.129,.289,.432,5.526)
  box(31.542,34.947,5.396,14.823,4.931,3.28)
  for(let k=0;k<5;k++){
   const z=34.947+(k-2)*13.41*.25
   for(const u of [29.786,33.229]){
    box(u,z,.421,.421,3.696)
    frame.ao(u*s,-z,1.546,1.33,.054)
   }
   if(k<4){
    const [x,t]=frame.p(31.54*s,-z-1.676)
    lamps.push(x,2.996,t)
   }
  }
  for(let d=0;d<3;d++){
   detail(true)
   for(let j=0;j<6;j++){
    const u=s*(30.34+1.041*d),z=-7.53+1.42*j
    frame.box(0x807d75,u,.165,-z,.016,.005,1.411)
   }
   detail(false)
  }
 }
 kit.hexiGates=gates
 if(!kit.scene?.isScene)return
 wings(kit,gates)
}

function wings(kit,gates){
 const p=(x,y)=>new T.Vector3(x,y,0)
 const path=new T.CurvePath()
 path.add(new T.LineCurve3(p(-.014,.86),p(.645,.86)))
 path.add(new T.QuadraticBezierCurve3(p(.645,.86),p(.747,.86),p(.747,.756)))
 path.add(new T.LineCurve3(p(.747,.756),p(.747,.454)))
 path.add(new T.QuadraticBezierCurve3(p(.747,.454),p(.747,.352),p(.645,.352)))
 path.add(new T.LineCurve3(p(.645,.352),p(-.014,.352)))
 const material=new T.MeshStandardMaterial({metalness:.568,roughness:.255,color:0xcfd3d1,envMapIntensity:1.95})
 const strip=new T.PlaneGeometry(.315,.492).translate(.366,.605,0)
 const film=new T.MeshStandardMaterial({color:0xbff2f6,transparent:true,opacity:.403,roughness:.135,metalness:.196,side:T.DoubleSide,depthWrite:false})
 // V09 shows the blue pass arrow on a round white sticker. Draw it
 // within the original eight translucent panels, with no extra draw call.
 film.defines={USE_UV:''}
 film.customProgramCacheKey=()=> 'hxWingArrow'
 film.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 tag=(vUv-.5)*vec2(.315,.492);
    float a=max(.0006,fwidth(tag.x)*.7+fwidth(tag.y)*.38);
    float disk=1.-smoothstep(.057-a,.058+a,length(tag));
    float y=.036-tag.y;
    float head=max(max(-y,y-.033),abs(tag.x)-.729*y);
    float base=max(abs(tag.x)-.011,abs(tag.y+.0125)-.021);
    float arrow=1.-smoothstep(-a,a,min(head,base));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.962,.974,.965),vec3(.012,.114,.452),arrow),disk);
    diffuseColor.a=mix(diffuseColor.a,.973,disk);
  `)
 }
 const group=new T.Group()
 group.position.set(-49,0,23)
 group.rotation.y=angle
 const tubes=new T.InstancedMesh(new T.TubeGeometry(path,37,.022,9,false),material,8)
 const panes=new T.InstancedMesh(strip,film,8)
 group.name='河西正门 · 车行闸与人行闸'
 tubes.name='不锈钢摆扇';panes.name='半透明导向板'
 tubes.castShadow=tubes.receiveShadow=true
 for(let m of [tubes,panes]){
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.boundingSphere=new T.Sphere(new T.Vector3(0,.757,-.922),33.65)
  group.add(m)
 }
 const rot=new T.Matrix4(),matrix=new T.Matrix4()
 function apply(q,i){
  const t=q.turn*q.turn*(3-2*q.turn)*q.direction*Math.PI*.5
  const scale=(q.hi-q.lo-.047)/1.494
  for(let k=0;k<2;k++){
   matrix.makeScale(scale,1,1)
   matrix.premultiply(rot.makeRotationY(k?Math.PI-t:t))
   matrix.setPosition(k?q.hi:q.lo,q.broken?.has(k)?-4000:q.lift,q.v)
   tubes.setMatrixAt(i*2+k,matrix)
   panes.setMatrixAt(i*2+k,matrix)
  }
 }
 ;(kit.swingSets??=[]).push({parts:[tubes,panes],states:gates,pose:apply})
 gates.forEach(apply)
 kit.scene.add(group)
 const other=kit.updateLanes
 const c=Math.cos(angle),s=Math.sin(angle)
 kit.updateLanes=(actor,dt,instant=false)=>{
  const south=other?.(actor,dt,instant)
  const x=actor.x+49,z=actor.z-23,u=x*c-z*s,v=x*s+z*c
  const far=Math.abs(u)>103||Math.abs(v)>88||actor.y>79
  if(far&&!group.visible)return south
  group.visible=!far
  let dirty=false
  for(let [i,g] of gates.entries()){
   const dz=v-g.v
   const open=actor.y<2.78&&actor.y>-.91&&Math.abs(u-g.x)<(g.hi-g.lo)*.5+(g.turn>.1?.264:.093)&&
      Math.abs(dz)<(g.turn>0?3.63:3.017)
   if(open&&!g.direction)g.direction=dz<0?-1:1
   const prev=g.turn
   g.turn=instant||far||open&&Math.abs(dz)<1.177?Number(open):
       open?Math.min(1,g.turn+dt*3.551):Math.max(0,g.turn-dt*1.94)
   if(!g.turn)g.direction=0
   if(prev!==g.turn){apply(g,i);dirty=true}
  }
  if(dirty)tubes.instanceMatrix.needsUpdate=panes.instanceMatrix.needsUpdate=true
  return dirty||south
 }
}
