// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 80fd3e670ae6f3f4
// Short-lived contact jobs, never a whole-scene work queue. Geometry and
// physics switch together in createDamage, once a fresh cast still agrees.
const {min,max,abs,floor}=Math
const shield=new Set(['person','swan','animal','tree','water','ground','lining','rock'])
export function damageable(h){
 return !!(h?.meta&&!h.meta.natural&&!h.part?.removed&&!h.meta.pillars?.[h.n]?.natural&&!shield.has(h.type))
}
export function surfaceKey(h){
 if(!h)return ''
 if(h.part)return 'room/'+(h.part.key||h.part.group||h.n)
 const m=h.meta
 if(!m)return h.type
 return [m.id,m.inst||m.pillars||m.local||m.vehicle||m.waterworks?h.n:'surface',h.type].join('/')
}
const equal=(a,b,r)=>a&&b&&surfaceKey(a)===surfaceKey(b)&&a.normal.dot(b.normal)>.922&&a.point.distanceToSquared(b.point)<r*r
const bucket=h=>[surfaceKey(h),...h.point.toArray().map(x=>floor(x*4)),...h.normal.toArray().map(x=>Math.round(2*x))].join(':')
export function createDamageScheduler({world,damage,snow,unlocked,prefs,notify},applied){
 const jobs=[],recent=new Map(),cap=26
 let tick=0,generation=0,lastBeam=null,debt=0
 const stats={attempts:0,merged:0,overdue:0,invalid:0,submitted:0,committed:0,interpolated:0,
  full:0,canceled:0,peak:0,ms:0,maxMs:0,frames:0,beamCommits:0,beamDelay:0,maxBeamDelay:0,faults:0,lastError:null,last:null}
 function add(hit,start,r,beam,secondary=false){
  if(!damageable(hit)||!damage.enabled||!unlocked())return
  stats.attempts++
  const key=bucket(hit),was=recent.get(key)
  if(was&&tick-was.time<.41&&equal(was.hit,hit,.21)){stats.merged++;return}
  // Different instances in one batch, or different sides of a wall, must
  // not be merged. Moving targets are always rechecked before committing.
  const job={hit,start:start.clone(),r,beam,secondary,key,epoch:generation,frame:stats.frames,
   version:damage.version??damage.stats.version,time:tick}
  const overlap=jobs.findIndex(q=>q.beam===beam&&equal(q.hit,hit,.183))
  if(overlap!==-1){
   stats.merged++
   if(secondary)return
   // The new sample owns the endpoint. Give it the same priority as
   // fresh contacts rather than inheriting a stale job's queue position.
   jobs.splice(overlap,1)
  }
  if(jobs.length>=cap){
   const expendable=jobs.findIndex(q=>q.secondary||q.beam)
   stats.full++
   if(expendable<0)return
   jobs.splice(expendable,1)
  }
  if(secondary)jobs.push(job)
  else{
   const i=jobs.findIndex(x=>x.beam)
   if(i<0)jobs.push(job);else jobs.splice(i,0,job)
  }
  stats.peak=max(stats.peak,jobs.length)
 }
 function observe(hit,start,r){
  if(!damageable(hit)){stopBeam();return}
  if(lastBeam&&(tick-lastBeam.time>.091||!equal(lastBeam.hit,hit,1.31)||
     abs(hit.point.clone().sub(lastBeam.hit.point).dot(hit.normal))>=.071||
     lastBeam.hit.material!==hit.material))stopBeam()
  if(lastBeam){
   const prev=lastBeam.hit
   const delta=hit.point.clone().sub(prev.point)
   // Do not sweep across a depth discontinuity. Every extra sample needs
   // its own unobstructed path and a matching material, object and normal.
   if(!hit.meta.vehicle){
    const n=min(3,Math.floor(delta.length()/.387))
    const inserts=[]
    for(let j=1;j<=n;j++){
     const weight=j/(n+1)
     const p=prev.point.clone().lerp(hit.point,weight)
     const a=lastBeam.start.clone().lerp(start,weight)
     const b=p.clone().addScaledVector(hit.normal,-.052)
     const h=world.cast(a,b,r,'snow')
     if(!equal(h,hit,1.31)||h.point.distanceToSquared(p)>.0073||h.material!==hit.material){inserts.length=0;break}
     inserts.push([h,a])
    }
    for(const [h,a]of inserts){add(h,a,r,true,true);stats.interpolated++}
   }
  }
  add(hit,start,r,true)
  lastBeam={start:start.clone(),hit,time:tick}
 }
 function stopBeam(){
  lastBeam=null
  for(let i=jobs.length-1;i>=0;i--)if(jobs[i].beam){jobs.splice(i,1);stats.canceled++}
 }
 function current(q){
  if(q.epoch!==generation||!damageable(q.hit))return null
  if(!q.hit.meta.vehicle&&q.frame===stats.frames-1&&q.version===(damage.version??damage.stats.version))return q.hit
  const p=q.hit.point,dir=p.clone().sub(q.start)
  const b=p.clone().addScaledVector(dir.normalize(),.056)
  const h=world.cast(q.start,b,q.r,'snow')
  return equal(q.hit,h,.086)?h:null
 }
 function update(dt){
  tick+=dt;stats.frames++
  debt=max(0,debt-1.45)
  if(!jobs.length)return
  if(!unlocked()||!damage.enabled){cancel();return}
  let skipped=0
  while(jobs.length&&debt<=.38&&skipped<4){
   const q=jobs.shift()
   const age=max(0,tick-dt-q.time)
   if(age>(q.beam?.113:.71)){stats.overdue++;skipped++;continue}
   const t=performance.now(),hit=current(q)
   if(!hit){stats.invalid++;skipped++;continue}
   let cut
   try{
    stats.submitted++
    cut=damage.breakAt(hit)
    if(cut){
     stats.committed++
     if(q.beam){
      stats.beamCommits++;stats.beamDelay+=age
      stats.maxBeamDelay=max(stats.maxBeamDelay,age)
     }
     stats.last={key:q.key,id:cut.id,parts:cut.parts.length,material:hit.material,position:hit.point.toArray(),beam:q.beam}
     const detail=snow.chunks.count>157?0:snow.chunks.count>96?min(1,prefs.debris):prefs.debris
     snow.chunks.spawn(cut,detail)
     applied?.(hit,cut)
    }
    recent.set(q.key,{hit,time:tick})
    if(recent.size>160)recent.delete(recent.keys().next().value)
   }catch(error){
    stats.faults++;stats.lastError=String(error)
    console.error('局部变化未完成',error)
    notify('当前部件无法加工，可在校园互动中恢复')
   }finally{
    const elapsed=performance.now()-t
    stats.ms+=elapsed;stats.maxMs=max(stats.maxMs,elapsed)
    debt+=min(14,max(0,elapsed-1.45))
   }
   break
  }
 }
 function cancel(){stats.canceled+=jobs.length;jobs.length=0;lastBeam=null}
 function reset(){generation++;cancel();recent.clear();debt=0}
 return {update,observe,stopBeam,reset,cancel,hit:(h,a,r)=>add(h,a,r,false),
  get stats(){return {...stats,pending:jobs.length,generation,cache:recent.size}}}
}
