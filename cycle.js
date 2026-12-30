// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | cf342bf85258ede9
// Campus cycle. Metres, with +Z pointing to the stem. Frame, fork, crank
// and wheel assemblies are batched separately so the mechanical axes survive.
import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const {sin,cos,PI,hypot}=Math,TAU=2*PI
const V=(...v)=>new T.Vector3(...v)
const up=V(0,1,0)
const black=0x202527,graphite=0x384042,tyre=0x161a1a,alloy=0xbfc9c7,white=0xe6e8da,amber=0xf99c39
const alloyFinish=new T.MeshStandardMaterial({vertexColors:true,metalness:.23,roughness:.57})
function tubes(){
 const parts=[]
 function include(g,tint){
  const part=g.index?g.toNonIndexed():g
  part.deleteAttribute('uv')
  const n=part.attributes.position.count,rgb=new Float32Array(n*3),color=new T.Color(tint)
  for(let k=0;k<n;k++)color.toArray(rgb,3*k)
  part.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(part)
  if(g!==part)g.dispose()
 }
 function pipe(c,r,a,b,segments=9,r2=r){
  const v=V(...b).sub(V(...a)),length=v.length()
  include(new T.CylinderGeometry(r2,r,length,segments).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
   .translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),c)
 }
 function arc(c,r,x,y,z,rad,n=48,s=7,a=0,angle=TAU){
  include(new T.TorusGeometry(rad,r,s,n,angle).rotateY(PI/2).rotateX(a).translate(x,y,z),c)
 }
 function bar(c,x,y,z,w,h,d){
  include(new T.BoxGeometry(w,h,d).translate(x,y,z),c)
 }
 function skin(c,x,y,z,w,h,d,n=14){
  include(new T.SphereGeometry(1,n,7).scale(w,h,d).translate(x,y,z),c)
 }
 function cable(c,r,p){
  include(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>V(...a))),12,r,5,false),c)
 }
 function take(name){
  const mesh=new T.Mesh(mergeGeometries(parts),alloyFinish)
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
  for(const g of parts)g.dispose()
  parts.length=0
  return mesh
 }
 return {pipe,arc,bar,skin,cable,take}
}
const wheelRadius=.337,crankRadius=.163,rear=-.448,front=.597,wheelbase=front-rear
const bottom=.306,handle=.462,handleY=1.012,grip=.249
function wheel(detail){
 const {arc,pipe,bar,take}=tubes()
 const n=detail?60:22
 arc(tyre,.0195,0,0,0,wheelRadius-.0195,n,detail?9:5)
 arc(black,.012,0,0,0,.302,n,5)
 if(detail){
  arc(0xac9a78,.005,0,0,0,.317,n,6)
  arc(alloy,.004,.008,0,0,.3,n,5)
  arc(alloy,.004,-.008,0,0,.3,n,5)
  for(let i=0;i<26;i++){
   const angle=i*TAU/26
   pipe(0x8f9392,.00153,[i%2?.023:-.023,.026*sin(angle-.58),.026*cos(angle-.58)],[0,.301*sin(angle),.301*cos(angle)],4)
  }
  pipe(black,.054,[-.031,0,0],[-.027,0,0],18)
  pipe(alloy,.046,[-.032,0,0],[-.027,0,0],18)
  arc(graphite,.006,-.032,0,0,.041,22,4)
  for(let i of [-1,1])bar(amber,0,i*.242,0,.018,.02,.077)
 }
 pipe(graphite,.022,[-.063,0,0],[.063,0,0],10)
 return take(detail?'铝圈 · 编织辐条':'车轮')
}
function frame(detail,color){
 const {pipe,arc,skin,cable,bar,take}=tubes()
 const post=[0,.763,-.162],low=[0,bottom,0],crown=[0,.74,.432],base=[0,.623,.46]
 pipe(color,.019,post,low)
 pipe(color,.025,low,base,10,.022)
 pipe(color,.016,[0,.688,-.136],crown,10,.018)
 pipe(color,.026,[0,.615,.462],[0,.769,.425])
 pipe(black,.014,[0,.738,-.153],[0,.833,-.181])
 skin(black,0,.807,-.201,.085,.024,.092)
 skin(0x343a39,0,.807,-.136,.046,.025,.101)
 for(const k of [-1,1]){
  pipe(color,.012,[k*.011,bottom,0],[k*.065,wheelRadius,rear],7,.009)
  pipe(color,.009,[k*.009,.688,-.136],[k*.065,wheelRadius,rear],7,.008)
 }
 pipe(black,.028,[-.085,bottom,0],[.085,bottom,0],10)
 pipe(graphite,.082,[-.074,bottom,0],[-.06,bottom,0],20)
 arc(alloy,.004,-.075,bottom,0,.079,32,5)
 for(const i of [-1,1])pipe(graphite,.007,[-.069,bottom+i*.083,0],[-.069,wheelRadius+i*.046,rear],5)
 if(detail){
  for(let j=0;j<4;j++)pipe(j%2?graphite:alloy,.051-j*.006,[-.042-j*.005,wheelRadius,rear],[-.047-j*.005,wheelRadius,rear],17)
  for(let j=0;j<3;j++)pipe(j===0?amber:white,.0247-j*.0004,[0,.507+j*.024,.291+j*.0348],[0,.516+j*.024,.304+j*.0348])
  pipe(black,.023,[0,.742,-.155],[0,.761,-.161])
  bar(0xb93c29,0,.747,-.193,.045,.026,.018)
  bar(0xe14936,0,.749,-.204,.035,.016,.006)
  cable(graphite,.0037,[[-.019,.678,.409],[-.023,.645,.094],[-.026,.624,-.15],[-.065,.365,-.434]])
  // Bottle in the triangle with a black cage.
  pipe(0xe6e4d5,.032,[0,.422,.006],[0,.594,-.059],12)
  pipe(graphite,.026,[0,.594,-.059],[0,.613,-.066])
  pipe(amber,.013,[0,.607,-.065],[0,.624,-.07])
  for(const k of [-1,1])cable(graphite,.004,[[k*.008,.493,-.062],[k*.034,.473,-.02],[k*.017,.51,.008],[k*.024,.546,-.009]])
 }
 return take('菱形车架')
}
function fork(detail,color){
 const {pipe,skin,bar,cable,take}=tubes()
 const h=handleY-wheelRadius,s=handle-front
 for(const k of [-1,1]){
  pipe(color,.011,[k*.052,0,0],[k*.021,.295,-.139],8,.017)
  pipe(black,.021,[k*.18,h,s],[k*.308,h,s],10,.018)
  if(detail){
   pipe(alloy,.012,[k*.307,h,s],[k*.316,h,s])
   pipe(graphite,.036,[k*.158,h,s],[k*.172,h,s],6)
   pipe(graphite,.009,[k*.165,h-.01,s],[k*.243,h-.043,s+.049],6)
   cable(black,.0031,[[k*.166,h,s+.011],[k*.114,h-.136,s+.097],[-k*.034,h-.221,s+.043],[-k*.02,.337,-.151]])
  }
 }
 pipe(graphite,.019,[0,.287,-.138],[0,h-.016,-.211])
 pipe(black,.019,[0,h-.027,-.211],[0,h,s],10)
 pipe(black,.014,[-.273,h,s],[.273,h,s])
 bar(black,0,h-.048,s+.011,.046,.036,.062)
 bar(white,0,h-.048,s+.043,.04,.027,.005)
 if(detail)skin(alloy,.129,h+.025,s,.027,.018,.027)
 return take('前叉 · 平把')
}
function crank(){
 const {pipe,bar,take}=tubes()
 for(let k of [-1,1]){
  pipe(black,.014,[k*.084,0,0],[k*.098,k*crankRadius,0],7)
  pipe(alloy,.008,[k*.095,k*crankRadius,0],[k*.166,k*crankRadius,0],6)
 }
 return take('曲柄')
}
function pair(){
 const {bar,take}=tubes()
 bar(graphite,0,0,0,.102,.016,.087)
 for(let j of [-1,1])bar(amber,0,0,j*.044,.068,.008,.004)
 return take('脚踏')
}
const versions=new Map()
function fixtures(color){
 let f=versions.get(color)
 if(!f){
  f={frame:[frame(true,color),frame(false,color)],fork:[fork(true,color),fork(false,color)],
   wheel:[wheel(true),wheel(false)],crank:crank(),pedal:pair()}
  versions.set(color,f)
 }
 return f
}
// Sample a continuous right-hand course from the same road centrelines as
// the map. Round every intersection in the lane, then resample by distance.
function course(points,offset){
 const path=new T.CurvePath(),P=points.map(([x,z])=>V(x,0,z))
 if(P.at(-1).distanceTo(P[0])<1e-5)P.pop()
 const curves=P.map((p,i)=>{
  const back=p.clone().sub(P.at(i-1)),ahead=P[(i+1)%P.length].clone().sub(p)
  const dist=Math.min(back.length(),ahead.length())
  const u=back.normalize(),v=ahead.normalize()
  const sharp=Math.acos(Math.min(1,Math.max(-1,u.dot(v))))
  const right=V(-u.z-v.z,0,u.x+v.x).normalize()
  const meet=p.clone().addScaledVector(right,offset/Math.max(.55,cos(sharp*.5)))
  const cut=Math.min(.396*dist,Math.max(.15,4.56*Math.tan(sharp*.5)))
  return [meet.clone().addScaledVector(u,-cut),meet,meet.clone().addScaledVector(v,cut)]
 })
 for(const [i,c]of curves.entries()){
  path.add(new T.LineCurve3(curves.at(i-1)[2],c[0]))
  const turn=new T.QuadraticBezierCurve3(...c)
  turn.arcLengthDivisions=28
  path.add(turn)
 }
 const length=path.getLength(),N=Math.ceil(length/.155),step=length/N
 const nodes=Array.from({length:N},(_,i)=>path.getPoint(i/N))
 for(let k=0;k<N;k++){
  const c=nodes[k],e=nodes[(k+4)%N],w=nodes.at(k-4),l=4*step
  const dx=e.x-w.x,dz=e.z-w.z,mag=hypot(dx,dz)
  c.u=dx/mag;c.v=dz/mag
  c.bend=(c.u*(e.z+w.z-2*c.z)-c.v*(e.x+w.x-2*c.x))/(l*l)
  c.speed=Math.min(4.18,Math.sqrt(1.94/Math.max(.01,Math.abs(c.bend))))
 }
 // Limit cornering and acceleration, including the wrap at the first node.
 for(let i=2*N-1;i>=0;i--){
  const node=nodes[i%N],v=nodes[(i+1)%N].speed
  node.speed=Math.min(node.speed,Math.sqrt(v*v+3.61*step))
 }
 function at(s){
  const a=((s%length)+length)%length/step,i=Math.min(N-1,Math.floor(a)),t=a-i,b=nodes[i],e=nodes[(i+1)%N]
  const x=b.x+(e.x-b.x)*t,z=b.z+(e.z-b.z)*t
  const u=b.u+(e.u-b.u)*t,v=b.v+(e.v-b.v)*t
  const yaw=Math.atan2(-u,-v)
  return {x,z,u,v,yaw,bend:b.bend+(e.bend-b.bend)*t,speed:b.speed+(e.speed-b.speed)*t}
 }
 return {length,nodes,at,step}
}

export function collegeRides(map){
 const m=new Map(map.roads.map(o=>[o.id,o.points]))
 const joint=(id,a=0,b=undefined)=>m.get(id).slice(a,b)
 return [
  ['河西图书馆',1.04,.144,[...joint('HX-LIB-W'),...joint('HX-SPINE',3,5),...joint('HX-WEST',5,7).reverse()]],
  ['河东学苑',.87,.573,[...joint('HD-AXIS',0,4),...joint('HD-SOUTH',1),...joint('R090',2),...joint('HD-ENTRY-S',3,4)]],
  ['南山景岳路',.797,.129,[...joint('NS-CENTRAL'),...joint('NS-GARDEN-LOOP',1,4),...joint('NS-JINGYUE',0,-1),[126.32,581.87],
   // Thread the middle pair of bollards, then follow the dormitory road.
   ...joint('NS-GYM-WALK').map(([x,z])=>[x+.797,z]),...joint('R115',-2),...joint('NS-AXIS',1).reverse()]],
  ['南山宿舍区',.943,.282,[...joint('NS-D-COURT').reverse(),...joint('NS-D-NORTH',3,4)]]
 ].map(([name,right,start,line])=>({name,start,line,...course(line,right)}))
}

// Four closed routes use campus roads only. The rider yields to walkers
// (including the local player). The capsule is active only for a visible
// rider, so an off-camera or weather-hidden model cannot block a passage.
export function bicycles(map,kit,env){
 const riders=collegeRides(map).map((line,i)=>{
  const person=kit.residents.spawn(kit.scene,3,i),bike=person.cycling(i)
  const {root}=person
  root.name='骑行 · '+line.name
  const cast=[]
  root.traverse(o=>{if(o.isMesh)cast.push(o)})
  const contact=new T.Mesh(new T.PlaneGeometry(1.017,2.75).rotateX(-PI/2),env.contact)
  contact.renderOrder=2;contact.name='车底软阴影';contact.position.set(0,.014,-.051);root.add(contact)
  const distance=line.start*line.length
   const r={person,bike,line,cast,contact,distance,pace:line.at(distance).speed,wheels:0,halt:0,bank:0}
   // Riders are never damageable. A dismounted bike keeps the exact fork,
   // crank and wheel transforms of its last frame, independent of the rig.
   const nodes=[]
   bike.group.traverse(m=>{if(m.isMesh)nodes.push(m)})
   const safe=V()
   function idle(){
    root.rotation.set(0,r.at.yaw,0,'YXZ')
    person.update(safe,r.at.yaw,0,0,0,0,false,false,0,seconds)
    root.updateWorldMatrix(true,true)
   }
   r.vehicle={
    id:'ride-'+i,cycle:true,nodes,span:1.25,
    active:()=>!!r.at&&!!(r.stop??root).visible,
    get center(){return (r.stop??root).position},
    prepare(){bike.group.updateWorldMatrix(true,true)},
    dismount(world){
     if(r.stop)return
     const {x,z,u,v}=r.at,at=root.position
     safe.copy(at)
     let best=Infinity
     for(const d of [.84,-.84,1.08,-1.08,1.38,-1.38,1.72,-1.72])for(const t of [0,.53,-.53]){
      const X=x+v*d+u*t,Z=z-u*d+v*t,y=world.ground(X,Z,at.y)
      if(!Number.isFinite(y)||Math.abs(y-at.y)>.36||!world.clear(X,y,Z,.34,1.78))continue
      const occupied=kit.crowdAgents?.some(q=>Math.hypot(q.pos.x-X,q.pos.z-Z)<.72)||
       kit.walkers?.pool?.some(q=>q.root.visible&&Math.hypot(q.root.position.x-X,q.root.position.z-Z)<.72)
      const actor=world.walker
      const cost=Math.abs(d)+Math.abs(t)+(occupied?4:0)+(actor&&Math.hypot(actor.x-X,actor.z-Z)<.79?8:0)
      if(cost<best){safe.set(X,y,Z);best=cost}
     }
     const stop=r.stop=new T.Group()
     stop.name='临时停车 · '+line.name
     stop.position.copy(at);stop.scale.copy(root.scale);stop.quaternion.copy(root.quaternion)
     root.parent.add(stop);stop.add(bike.group,contact)
     stop.updateWorldMatrix(true,true)
     r.pace=0;r.halt=1;r.bank=0
     this.contact=(...args)=>world.cycleContact(this,...args)
     idle()
    },
    wait:idle,
    resume(){
     if(!r.stop)return
     const at=r.stop
     root.add(bike.group,contact)
     root.quaternion.copy(at.quaternion)
     bike.sample(at.position,r.at.yaw,r.distance,r.wheels,0,0,false,1,seconds)
     root.updateWorldMatrix(true,true)
     at.removeFromParent();r.stop=null;delete this.contact
    }
   }
   return r
 })
 const pos=V()
 let seconds=0
 function blocksStep(x,z,y,from){
  for(const r of riders){
   if(!r.person.root.visible||Math.abs(y-r.person.root.position.y)>1.8)continue
   if(r.stop){
    const p=r.person.root.position
    const D=(x-p.x)**2+(z-p.z)**2
    if(D<.547**2&&D<(from.x-p.x)**2+(from.z-p.z)**2-.00001)return true
    if(r.vehicle.contact(x,y,z,.32,1.78)&&!r.vehicle.contact(from.x,from.y,from.z,.32,1.78))return true
    continue
   }
   const {x:a,z:b,u,v}=r.at
   const overlap=(x,z)=>Math.min(1.21-Math.abs((x-a)*u+(z-b)*v-.06),.545-Math.abs((z-b)*u-(x-a)*v))
   const h=overlap(x,z)
   if(h>0&&h>overlap(from.x,from.z)+.00001)return true
  }
  return false
 }
 function tick(dt,camera,quality,player,weather){
  seconds+=dt
  let clear=false,close=false
  for(const r of riders){
   const {line,person,bike}=r
   const last=person.root.visible&&r.shade
   let p=line.at(r.distance),target=p.speed,gap=Infinity
   const x=camera.position.x-p.x,z=camera.position.z-p.z
   const range=hypot(x,z,camera.position.y)
   const limit=[47,67,88,101][quality]
   const show=(weather<2||!!r.stop)&&range<limit+(person.root.visible?8:0)
   person.root.visible=show
   if(r.stop){
    r.stop.visible=show
    if(show){person.lod(range,quality);r.vehicle.wait();if(range<43)close=true}
    if(last&&!show)clear=true
    continue
   }
   if(show){
    // Check a fan of distances following the actual curve. A pedestrian
    // approaching head-on will be taken into account before a turn.
    function yieldTo(o,student){
     const node=o.root,ped=node?node.position:o
     if(Math.abs(ped.y)>2.34||hypot(ped.x-p.x,ped.z-p.z)>10.5)return
     // Reserve space for a box held forward while a student turns.
     // Use the curved course here, not the tangent of the current wheel.
     // The player and the street walkers keep their own approach speeds.
     const wide=student&&(student.action==='parcel'||student.gesture==='parcel'||student.action==='tray'||student.gesture==='tray')
     const clearance=wide?.954:student?.784:0
     const speed=o.speed||0,dx=-speed*sin(node?.rotation.y||0),dz=-speed*cos(node?.rotation.y||0)
     for(let d=.25;d<Math.min(9.9,gap+1);d+=.337){
      const w=line.at(r.distance+d),t=Math.min(.96,d/Math.max(r.pace,1.7))
      const a=ped.x-w.x,b=ped.z-w.z
      if(a*a+b*b<(student?clearance*clearance:.423)||(a+dx*t)**2+(b+dz*t)**2<.457){
       gap=Math.min(gap,d-.94)
       break
      }
     }
    }
    if(player){
     yieldTo(player)
     // A bicycle parked across the lane can reach it even with its
     // rider well beyond the normal pedestrian stopping distance.
     if(kit.playerCycle)for(const q of kit.playerCycle.probes)yieldTo(q)
    }
    for(const o of kit.walkers.pool)if(o.root.visible)yieldTo(o)
    for(const a of kit.crowdAgents||[])yieldTo(a.pos,a)
    if(gap<Infinity)target=Math.min(target,Math.sqrt(Math.max(0,gap-.64)*4.2))
   }
   const delta=Math.max(-4.26*dt,Math.min(target-r.pace,1.16*dt))
   let advance=Math.max(0,Math.min(gap,(r.pace+.5*delta)*dt))
   r.pace=advance>=gap?0:r.pace+delta
   r.distance+=advance
   r.wheels+=advance*TAU/4.079
   if(!show){
    if(last)clear=true
    continue
   }
   const near=range<43
   if(near!==r.shade){
    r.shade=near
    for(const mesh of r.cast)mesh.castShadow=near
    if(last)clear=true
   }
   if(near)close=true
   p=r.at=line.at(r.distance)
   // Wheel centres follow the road separately, including rubber humps.
   const surface=(s)=>{
    const {x,z}=line.at(r.distance+s)
    const h=kit.ground(x,z,0)
    return h+env.shoeLevel(x,z,h)
   }
   const a=surface(rear),b=surface(front),tilt=Math.atan2(b-a,wheelbase)
   const steer=-Math.atan(wheelbase*line.at(r.distance+.46).bend)
   const bank=-Math.atan(p.bend*r.pace*r.pace/9.81)
   const approach=(v,goal,rate)=>goal+(v-goal)*Math.exp(-dt*rate)
   r.bank=approach(r.bank,bank,6)
   r.halt=approach(r.halt,r.pace<.14?1:0,7)
   person.lod(range,quality)
   bike.sample(pos.set(p.x,(a*front-b*rear)/wheelbase,p.z),p.yaw,r.distance,r.wheels,steer,r.bank,range>29,r.halt,seconds)
   person.root.rotation.x=tilt
   r.contact.position.y=.014
  }
  return {close,clear}
 }
 return {riders,tick,blocksStep}
}

export function cityBike(parent,style=0){
 const source=fixtures([0x327c78,0x363c52,0x9b4931,0xcabd9c][style%4])
 const group=new T.Group()
 group.name='通勤单车';group.rotation.y=PI;parent.add(group)
 const parts=[]
 function copy(type,node=group){
  const base=source[type],model=Array.isArray(base)?base[0].clone():base.clone()
  if(Array.isArray(base))parts.push({model,base})
  node.add(model);return model
 }
 copy('frame')
 const bar=copy('fork')
 bar.position.set(0,wheelRadius,front)
 const back=copy('wheel'),nose=copy('wheel',bar)
 back.position.set(0,wheelRadius,rear)
 const crank=copy('crank')
 crank.position.y=bottom
 const pedals=[copy('pedal'),copy('pedal')]
 function roll(distance,angle,steer,far){
  for(const {model,base}of parts)model.geometry=base[far?1:0].geometry
  nose.rotation.x=back.rotation.x=distance/wheelRadius
  bar.rotation.y=steer
  crank.rotation.x=angle
  for(let n=0;n<2;n++){
   let k=1-2*n
   pedals[n].position.set(k*.144,bottom+k*crankRadius*cos(angle),k*crankRadius*sin(angle))
  }
 }
 function wrist(side){
  return V(side*grip,handleY+.048,handle-front-.067).applyQuaternion(bar.quaternion).add(V(0,0,front))
 }
 return {group,bar,crank,pedals,nose,back,roll,wrist,grip,handleY,handle,wheelbase,wheelRadius}
}
