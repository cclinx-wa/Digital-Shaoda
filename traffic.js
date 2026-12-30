// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 550b8b9d56eff502
// Local traffic, independent of campus navigation. The lane centrelines,
// signal heads and stops share the same survey. Distances and speeds are SI.
import * as T from './three.module.js'
import {buildCoach} from './coach.js'
import {aspect,mainSignal,bound,deckLevel} from './avenues.js'
const {PI,sin,cos,abs,hypot,max,min,floor,ceil,atan2,sqrt}=Math
const smooth=v=>{v=bound(v,0,1);return v*v*(3-2*v)}
const mod=(s,n)=>((s%n)+n)%n
function track(axes,stops,links,laneIndex,retrace=false){
 const points=[],events=[],halts=[],bends=[],crossings=[]
 let cursor=0
 function add(x,y,z,u){points.push({x,y,z,s:cursor+u})}
 function part(label,truncate=0){
  const dir=label[0]==='-'?-1:1,A=axes.get(dir<0?label.slice(1):label)
  const {id,len,half,lane,events:open,at}=A
  const isBridge=A.r.type==='bridge'
  const laneMid=id==='WY2'?(1.216+(laneIndex+.5)*3.5415):id==='CHENGNAN-B'?.47+(laneIndex+.5)*3.52:
    id==='CX2'?.236+(laneIndex+.5)*2.283:half+(laneIndex+.5)*lane
  const l=len-truncate,n=ceil(l/1.4)
  for(let i=0;i<n;i++){
   let u=i*l/n,s=dir===1?truncate+u:len-u
   let middle=laneMid
   // Common approach width at the two ends of Changxi Bridge. The side
   // strips of the road become raised footpaths on the crossing.
   if(id==='CX1'||id==='CX3')middle+=(.236+(laneIndex+.5)*2.283-laneMid)*
      smooth(1-(id==='CX1'?len-s:s)/22)
   let p=at(s,dir*middle)
   let y=isBridge? deckLevel(A,s):.043
   add(p.x,y,p.z,u)
  }
  for(const e of open)if(e.k==='junction'||e.k==='cross'){
   for(const side of [-1,1]){
    const s=e.p+side*e.w
    if(s<1.433||s>len-1.433||s<truncate)continue
    const {x,z,c,s:q}=A.at(s)
    const p=cursor+(dir===1?s-truncate:len-s)
    crossings.push({x,z,c,q,p,edge:A.w+1.1,stop:p-(A.w>=8.2?3.789:3.079)-.881})
   }
  }
  for(let e of open){
   if(e.k!=='junction')continue
   const s=e.p-dir*e.w
   if(s<1.433||s>len-1.433)continue
   let line=(dir===1?s-truncate:len-s)-(A.w>=8.2?3.789:3.079)
   if(line>=0&&line<l)events.push({p:cursor+line,main:mainSignal(A,e),street:id,name:e.name})
  }
  if(dir===1)for(const b of stops)if(b.axis===id&&b.kind==='bus')
   halts.push({p:cursor+b.s-truncate-1.51,shift:b.t-3.39-laneMid,name:b.name})
  cursor+=l
  return {A,laneMid}
 }
 for(let link of links){
  if(retrace&&link==='-WY1'){
   const r=23.81,{A,laneMid:R}=part(link,r),n=ceil(PI*R/.89)
   bends.push({s:cursor,e:cursor+PI*R})
   for(let i=0;i<n;i++){
    const a=i*PI/n,p=A.at(r-R*sin(a),-R*cos(a))
    add(p.x,.043,p.z,R*a)
   }
   cursor+=PI*R
  }else part(link,retrace&&link==='WY1'?23.81:0)
 }
 // Blend the kerb offsets through changes in bearing. Only joins internal to
 // each road are interpolated, never the remote start and end of a lane.
 const seq=points.map((p,i)=>{
  let x=0,z=0,weight=0
  for(let k=-6;k<=6;k++){
   const q=points[bound(i+k,0,points.length-1)],w=7-abs(k)
   x+=q.x*w;z+=q.z*w;weight+=w
  }
  return {x:x/weight,y:p.y,z:z/weight,s:p.s}
 })
 const M=ceil(cursor/1.31),ds=cursor/M
 let n=0
 const data=Array.from({length:M+1},(_,i)=>{
  const s=i*ds
  while(n<seq.length-2&&seq[n+1].s<s)n++
  const a=seq[n],b=seq[n+1],t=(s-a.s)/(b.s-a.s)
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}
 })
 function locate(s,p,bus=false){
  const f=bound(s/ds,0,M),i=min(M-1,floor(f)),u=f-i
  const a=data[i],b=data[i+1],l=data[max(i-1,0)],r=data[min(M,i+2)]
  const dx=r.x-l.x,dz=r.z-l.z,d=hypot(dx,dz)||1
  let shift=0,axis=0
  if(bus)for(const h of halts){
   const delta=h.p-s
   if(abs(delta)>19.1)continue
   const v=(19.1-abs(delta))/14.6
   shift=h.shift*smooth(v)
   if(v<1)axis=(delta>0?1:-1)*h.shift*6*v*(1-v)/14.6
  }
  p.x=a.x+(b.x-a.x)*u-dz/d*shift;p.z=a.z+(b.z-a.z)*u+dx/d*shift
  p.y=a.y+(b.y-a.y)*u
  p.a=atan2(-dz,dx)-atan2(axis,1);p.grade=atan2(r.y-l.y,d)
  return p
 }
 return {length:cursor,events,halts,locate,laneIndex,bends,crossings}
}

export function fleet(axes,stops){
 let seed=213177
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const all=[],lanes=[]
 function populate(name,links,trackIndex,count,speed,buses=[],retrace=false){
  const road=track(axes,stops,links,trackIndex,retrace)
  const line={...road,name,vehicles:[]}
  const step=road.length/count
  for(let i=0;i<count;i++){
   const scheduled=buses.find(j=>j.index===i),bus=!!scheduled
   const s=scheduled?.at??(i+.26+.45*rand())*step
   const top=(bus?.86:1)*speed*(.91+.114*rand())
   const car={id:all.length,kind:bus?4:floor(rand()*4),bus,s,top,v:top,front:bus?4.734:2.285,
    stopped:0,wait:0,last:-1,brake:0,turn:0,round:0,slowing:false}
   // Do not initialise a vehicle in a red-light crossing.
   for(const e of road.events)if(!aspect(e.main,0)&&car.s>=e.p-16&&car.s<e.p+49){
    car.s=e.p-car.front-1.044;car.v=0
   }
   line.locate(car.s,car,bus)
   line.vehicles.push(car);all.push(car)
  }
  line.vehicles.sort((a,b)=>a.s-b.s);lanes.push(line)
 }
 for(let k=0;k<3;k++){
  populate('城南大道东行',['CHENGNAN','CHENGNAN-B','CHENGNAN-E'],k,9-k,12.93-k*.895,
   k===2?[{index:2,at:549.16},{index:4,at:1234.8}]:[])
  populate('城南大道西行',['-CHENGNAN-E','-CHENGNAN-B','-CHENGNAN'],k,7+k,12.43-k*.735)
  populate('环城西路南行',['HC'],k,4,11.91-k*.77,
   k===2?[{index:1,at:262.28}]:[])
  populate('环城西路北行',['-HC'],k,3,11.68-k*.683)
 }
 for(let k=0;k<2;k++){
  populate('常禧路北行',['-X','CX1','CX2','CX3'],k,6,9.41-k*.633)
  populate('常禧路南行',['-CX3','-CX2','-CX1','X'],k,5,9.17-k*.493)
 }
 populate('文渊路往返',['-HCT','-WY3','-WY2','-WY1','WY1','WY2','WY3','HCT'],1,9,8.79,[],true)
 const target={}
 let prevX=NaN,prevZ=NaN
 function advance(dt,time,player=null){
  if(dt<=0)return
  // Fixed maximum step so that an infrequent photo or offline movie frame
  // still obeys the same braking distances and stop line constraints.
  const n=max(1,ceil(dt*30)),h=dt/n
  // Estimate lateral motion once per input frame. A teleport, a photo
  // cut or a lost frame must not be interpreted as a sprint.
  let vx=0,vz=0
  if(player&&dt<=.15&&hypot(player.x-prevX,player.z-prevZ)<10*dt){
   vx=(player.x-prevX)/dt;vz=(player.z-prevZ)/dt
  }
  prevX=player?.x??NaN;prevZ=player?.z??NaN
  // A pedestrian can arrive along the pavement, turning only at the kerb.
  // Pre-empt a queue starting into the zebra while the walker approaches.
  for(const l of lanes){
   l.yieldAt=null
   if(!player||player.y>2.3)continue
   for(const e of l.crossings){
    const dx=player.x-e.x,dz=player.z-e.z
    if(abs(dx)>27||abs(dz)>27)continue
    const u=dx*e.c-dz*e.q,v=dx*e.q+dz*e.c
    const du=vx*e.c-vz*e.q,dv=vx*e.q+vz*e.c
    const arrival=abs(du)>.3?bound(-u/du,0,1.16):0
    const on=abs(u)<3.12&&abs(v)<e.edge
    const entering=abs(u+arrival*du)<3.74&&abs(v+arrival*dv)<e.edge+1.98&&hypot(vx,vz)>.37
    if(on||entering){
     l.yieldAt=e
     break
    }
   }
  }
  for(let m=1;m<=n;m++){
   const t=time-dt+m*h
   for(const l of lanes){
    const cars=l.vehicles
    for(let i=0;i<cars.length;i++){
     const c=cars[i],next=cars[(i+1)%cars.length],front=c.s+c.front
     const gap=mod(next.s-c.s,l.length)-next.front-c.front
     let end=gap-2.166,limit=c.top,braking=false
     limit=min(limit,sqrt(max(0,next.v*next.v+3.81*(end-c.v*.819))))
     for(let bend of l.bends)if(c.s<bend.e)limit=min(limit,sqrt(12+max(0,bend.s-c.s)*3.8))
     for(let e of l.events){
      const space=e.p-front-.881
      if(space<-.01||space>63)continue
      const light=aspect(e.main,t)
      // An amber onset inside the existing braking distance clears normally.
      if(light===0||light===1&&space>c.v*c.v/6+.61)end=min(end,space)
     }
     if(l.yieldAt){
      const e=l.yieldAt,d=e.stop-front
      // Cars already over the zebra must clear it. Cars just rolling
      // beyond the stop bar still have room to yield before the stripes.
      if(d<63&&front<e.p-2.1)end=min(end,max(d,0))
     }
     // A stop constrains the actual position of the doors, not the bumper.
     if(c.bus){
      if(c.wait>0){c.wait=max(0,c.wait-h);end=0}
      for(let q of l.halts){
       const d=q.p-c.s
       if(c.last===q.p||d<-.011||d>51)continue
       if(d<.051&&c.wait<=0){
        c.wait=5.7;c.last=q.p;c.stopped++
       }
       end=min(end,d)
      }
     }
     if(player&&abs(c.y-player.y)<2.274){
      const dx=player.x-c.x,dz=player.z-c.z,L=dx*dx+dz*dz
      if(L<1600){
       const u=dx*cos(c.a)-dz*sin(c.a),v=dx*sin(c.a)+dz*cos(c.a)
       const reach=c.bus?2.426:1.86
       // If the nose has already gone past a pedestrian waiting beside a
       // vehicle, finish passing. Stopping there would pin the walker and
       // the driver against one another indefinitely.
       if(u>c.front+.27){
        // Begin yielding before a jogger steps into this lane. Project the
        // crossing along the lane tangent and recheck on the actual curve.
        const across=vx*sin(c.a)+vz*cos(c.a),along=vx*cos(c.a)-vz*sin(c.a)
        const t=across*v<0&&abs(across)>.36?bound(-v/across,0,1.17):0
        const ahead=u+along*t
        if(abs(v)<reach+.014*u){
         l.locate(min(l.length,c.s+u),target,c.bus)
         if(hypot(player.x-target.x,player.z-target.z)<reach+.011*u)end=min(end,max(0,u-c.front-1.284))
        }else if(t&&abs(v+t*across)<reach&&ahead>c.front+.27&&ahead+c.front>c.v*(t*.79)-1.5){
         l.locate(min(l.length,c.s+ahead),target,c.bus)
         if(hypot(player.x+vx*t-target.x,player.z+vz*t-target.z)<reach+.011*ahead)
          end=min(end,max(0,ahead-c.front-1.52))
        }
       }
      }
     }
     // Smooth acceleration out of a queue. Allow a shorter emergency stop
     // when the player moves sideways into the lane.
     limit=min(limit,sqrt(max(0,(c.bus?3.41:4.83)*end)))
     let v=bound(limit,max(0,c.v-h*3.54),c.v+h*(c.bus?1.39:1.852))
     const ds=min((c.v+v)*h*.5,max(0,end))
     if(ds<h*v-.0001||end<.001)v=ds/h
     braking=v<c.v-.006||v<.54
     c.delta=ds;c.after=v;c.slowing=braking
     c.brake=bound(c.brake+(braking?7:-4)*h,0,1)
    }
    let crossed=false
    for(let c of cars){
     c.s+=c.delta;c.v=c.after
     if(c.bus)c.roll=mod((c.roll||0)+c.delta/.439,PI*2)
     if(c.s>=l.length){c.s-=l.length;c.last=-1;c.round++;crossed=true}
     l.locate(c.s,c,c.bus)
    }
    if(crossed)cars.sort((a,b)=>a.s-b.s)
   }
  }
 }
 // The player sees a padded footprint at walking height. If a saved
 // location happens to be occupied, moving back out is always possible.
 function blocksStep(x,z,y,from){
  for(const c of all){
   const dx=x-c.x,dz=z-c.z
   if(abs(dx)>6||abs(dz)>6||y>c.y+(c.bus?3.32:1.61)||y+1.7<c.y)continue
   const p=cos(c.a),q=sin(c.a),w=c.bus?1.24:.942
   const depth=(X,Z)=>min(c.front+.293-abs(X*p-Z*q),w+.286-abs(X*q+Z*p))
   const d=depth(dx,dz)
   if(d>0&&d>depth(from.x-c.x,from.z-c.z)+.000001&&(!c.cutContact||c.cutContact(x,y,z,.295,1.7)))return true
  }
  return false
 }
 return {lanes,all,advance,blocksStep}
}

// A small, fixed set of GPU batches. Car paint and wheels come from the
// parked car library. Light intensity follows the continuous time of day.
export function traffic(kit,env){
 const {cars,finish,model}=env.motorPool
 const {axes,stops}=env.streets
 const sim=fleet(axes,stops),count=sim.all.length
 const batches=[],o=new T.Object3D(),color=new T.Color()
 function pool(g,m,cast=false,maxCount=count){
  const q=new T.InstancedMesh(g,m,maxCount)
  q.name='街道车辆';q.instanceMatrix.setUsage(T.DynamicDrawUsage)
  q.castShadow=cast;q.receiveShadow=!!m.isMeshStandardMaterial
  q.frustumCulled=false;q.count=0
  kit.scene.add(q);batches.push(q)
  return q
 }
 const busPaint=finish.clone();busPaint.name='车漆与玻璃';busPaint.onBeforeCompile=finish.onBeforeCompile
 const bus=buildCoach(model,busPaint,kit,pool)
 const models=cars.concat(bus.paintwork),close=models.map((g,i)=>pool(g,i===4?busPaint:finish,true)),far=models.map(g=>pool(g.farShell||g,finish))
 const glow=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false})
 const lights=pool(new T.BoxGeometry(),glow,false,4*count)
 const ao=pool(new T.PlaneGeometry().rotateX(-PI/2),env.contact,false,count*2)
 ao.renderOrder=2
 const spillMaterial=env.contact.clone()
 spillMaterial.color.setRGB(.879,.856,.726);spillMaterial.blending=T.AdditiveBlending
 spillMaterial.depthWrite=false;spillMaterial.transparent=true;spillMaterial.toneMapped=false
 const cast=pool(new T.PlaneGeometry().rotateX(-PI/2),spillMaterial,false,count*2)
 cast.renderOrder=3
 const base=new T.Object3D()
 function part(q,x,y,z,w,h,d,c=null){
  o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();o.matrix.premultiply(base.matrix)
  if(c)q.setColorAt(q.count,c)
  q.setMatrixAt(q.count++,o.matrix)
 }
 // Use the same matrices for a close-range contact and the rendered pose,
 // independently of the current camera's distance or LOD selection.
 function pieces(c,visit){
  base.position.set(c.x,c.y,c.z);base.rotation.set(0,c.a,c.grade,'YXZ');base.updateMatrix()
  visit(close[c.kind],base.matrix,0)
  if(c.bus){
   let i=0
   bus.show(c,base.matrix,true,(batch,m)=>visit(batch,m,++i))
  }
 }
 function patched(c){
  pieces(c,(batch,m,i)=>{
   const edit=c.panels.get(i)
   if(!edit)batch.setMatrixAt(batch.count++,m)
   else if(edit.mesh){
    edit.mesh.visible=true
    edit.mesh.setMatrixAt(0,m)
    edit.mesh.instanceMatrix.needsUpdate=true
   }
  })
 }
 let had=false
 function render(dt,t,camera,level,player){
  sim.advance(dt,t,player)
  const p=camera.position,night=kit.darkness.value,range=[54,83,107,129][level],farther=[254,395,496,599][level]
  let moving=false
  for(const q of batches)q.count=0
  spillMaterial.opacity=night*.354
  for(const c of sim.all){
   const dist=hypot(c.x-p.x,c.z-p.z,c.y-p.y)
   if(dist>farther){
    if(c.panels)for(const e of c.panels.values())if(e.mesh)e.mesh.visible=false
    continue
   }
   const coach=c.bus,high=dist<range
   const batch=(high?close:far)[c.kind]
   if(high&&c.v>.01)moving=true
   if(c.panels)patched(c)
   else{
    base.position.set(c.x,c.y,c.z);base.rotation.set(0,c.a,c.grade,'YXZ');base.updateMatrix()
    batch.setMatrixAt(batch.count++,base.matrix)
    if(coach)bus.show(c,base.matrix,high)
   }
   if(dist<range*1.7)part(ao,0,.063,0,coach?12.35:6.26,1,coach?4.03:3.391)
   if(dist>250)continue
   const wagon=c.kind===1||c.kind===2
   for(const k of [-1,1]){
    if(night>.035){
     const h=.264+night*1.29
     color.setRGB(h,h*.971,h*.862)
     part(lights,coach?4.719:2.28,coach?.734:.64,(coach?.807:.538)*k,.034,coach?.118:.085,coach?.129:.267,color)
     if(high)part(cast,c.front+2.473,.051,(coach?.88:.68)*k,8.213,1,2.84)
    }
    if(c.brake>.05||night>.035){
     const h=.26+night*.253+c.brake*.621
     color.setRGB(h,.019*h,.007*h)
     part(lights,coach?-4.67:-2.282,coach?1.013:.794+(wagon?.078:0),(coach?.927:.564)*k,.036,coach?.196:.078,coach?.103:.307,color)
    }
   }
  }
  for(const q of batches){
   q.visible=q.count>0
   if(q.count){
    q.instanceMatrix.needsUpdate=true
    if(q.instanceColor)q.instanceColor.needsUpdate=true
   }
  }
  kit.refreshVehicleGlass?.(p)
  const clear=had&&!moving
  had=moving
  return {close:moving,clear}
 }
 return {...sim,render,pieces}
}

