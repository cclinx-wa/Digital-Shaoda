// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 8656c61f3701ea4c
// All movement, including the dry return spot, is a single owner of the
// walk controller. A tree never mutates a render instance or a save slot.
import * as T from './three.module.js'
import {createTreeAnchors,onStem} from './treeAnchors.js'
import {climbPose,holdPosition,branchPosition} from './climbPose.js'

const {abs,max,min,cos,sin,PI,atan2,hypot,sqrt,ceil}=Math
const wrap=a=>atan2(sin(a),cos(a))
const clamp=(a,l=0,h=1)=>max(l,min(h,a))
const ease=a=>(a=clamp(a),a*a*(3-2*a))
const approach=(a,b,t)=>a+clamp(b-a,-t,t)
const v=(...args)=>new T.Vector3(...args)
const up=v(0,1,0)

// Open a feathered sight line through leaves and the non-bearing twig
// mesh. All structural wood, shadows, wind and reflections stay intact.
function canopyWindow(kit){
 const focus={value:new T.Vector4(0,0,0,0)},seen=new Set()
 function wire(m){
  if(!m||seen.has(m))return
  // Both GLBs have a separate close-LOD twig mesh. A blade-like
  // silhouette used to sit across the face even with leaves parted.
  const twig=m.isMeshStandardMaterial&&m.name==='枝条 · 表皮'
  if(!twig&&(!m.isMeshLambertMaterial||!/^(?:复叶 · 小叶片|阔叶 · 折面与细枝|垂柳|银杏 · 扇叶|栾树 · 复叶|栾树 · 花与蒴果|针叶乔木 · 小枝|圆冠乔木 · 叶丛|园松小枝|山林 · 樟叶|jacaranda_tree|tree_small_02|woodland)$/.test(m.name)))return
  seen.add(m)
  const old=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+(twig?'-climb-twig-v3':'-climb-sight-v3')
  m.onBeforeCompile=function(shader,renderer){
   old.call(this,shader,renderer)
   shader.uniforms.sxTreeSight=focus
   shader.uniforms.sxTreeMirror=kit.reflecting
   shader.fragmentShader='uniform vec4 sxTreeSight; uniform float sxTreeMirror;\n'+shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     if(sxTreeSight.w>.001 && sxTreeMirror<.5){
      vec3 axis=(viewMatrix*vec4(sxTreeSight.xyz,1.)).xyz;
      vec3 up=viewMatrix[1].xyz;
      vec3 sight=vViewPosition-.4*dot(vViewPosition,up)*up;
      axis-=.4*dot(axis,up)*up;
      float t=clamp(-dot(sight,axis)/max(.003,dot(axis,axis)),0.,1.);
      float d=length(sight+t*axis);
      float fade=sxTreeSight.w*(1.-smoothstep(${twig?'.328,.647':'.58,1.02'},d));
      // When the camera is at eye height the normal sight cylinder
      // points back at the player. Clear a short, feathered cone out
      // of the local leaf cluster, leaving all wood and distant leaves.
      if(dot(axis,axis)<1.06 && vViewPosition.z>0.){
       float z=vViewPosition.z;
       float cone=(1.-smoothstep(${twig?'1.46,2.71':'2.65,4.72'},z))*
           (1.-smoothstep(.363+.323*z,.534+.606*z,length(vViewPosition.xy)));
       fade=max(fade,sxTreeSight.w*cone);
      }
      float noise=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
      if(noise<fade)discard;
     }`)
  }
  m.needsUpdate=true
 }
 if(kit.reflecting){
  for(const {m} of kit.levels)wire(m.material)
  for(const node of kit.scene.children||[])wire(node.material)
 }
 return (p,weight=0)=>{
  if(!p){focus.value.w=0;return}
  focus.value.set(p.x,p.y+.958,p.z,weight)
 }
}

// Frame the whole body above the controls. Try an alternative shoulder
// before retracting the third-person camera inside a fork. The viewing
// direction always remains under player control.
function climbCamera(ctx){
 const {camera,controls:c,follow,world}=ctx
 const choices=[[.305,.041],[-.321,.062],[.68,-.233],[-.66,-.233],
  [.725,.305],[-.738,.305],[.934,-.065],[-.928,.024],[0,-.421],
  [1.16,.21],[-1.16,.21],[.86,.68],[-.86,.68],[0,.88],[1.04,-.61],[-1.04,-.61]]
 const goal=v(),pivot=v(),alternative=v(),right=v(),ray=v(),chest=v()
 function obscured(from){
  ray.subVectors(goal,from)
  const n=ray.length()
  return n>.01&&ctx.kit.treeCast(from,ray.multiplyScalar(1/n),n,.086)
 }
 const anchors=[[0,.351],[0,-.309],[0,.474],[0,-.501],
  [.218,.198],[-.218,.198],[.269,.447],[-.269,.447],[.251,-.275],[-.251,-.275]]
 // Test other points on the torso before pulling the whole camera
 // against a fork resting across the chest. Both segments must clear.
 function arm(a,b){
  let reach=world.cameraEnd(a,b,.13)
  if(reach>1.996)return reach
  const full=a.distanceTo(b)
  for(const [side,lift] of anchors){
   alternative.copy(a).addScaledVector(right,side);alternative.y+=lift
   if(world.cameraEnd(a,alternative,.061)+.001<hypot(side,lift))continue
   const dist=alternative.distanceTo(b)
   if(world.cameraEnd(alternative,b,.102)>=dist-.001)return full
  }
  return reach
 }
 let pick=0,timer=0,offset=.305,height=.041,inside=false
 function reset(){inside=false;pick=0;timer=0;offset=.305;height=.041}
 function show(frame,eye,dt){
  if(!c.third||!camera||!world.cameraEnd){
   reset()
   return follow(eye,dt,{distance:3.36,offset,height})
  }
  right.set(1,0,0).applyQuaternion(camera.quaternion)
  // Blend into the normal walking camera during ground transfers.
  const k=frame.mount??1
  pivot.copy(frame.p)
  pivot.y+=1.70-(.677+.16*frame.landing+.072*frame.step)*k
  const distance=3.88-.49*k
  function clearance(x,y){
   goal.set(x,y,distance).applyQuaternion(camera.quaternion).add(pivot)
   return world.cameraEnd(pivot,goal,.114)
  }
  if((timer-=dt)<=0||frame.step>.05&&clearance(offset,height)<2.162){
   let best=-Infinity,next=0
   chest.copy(pivot);chest.y+=.151
   for(let j=0;j<choices.length;j++){
    const [x,y]=choices[j]
    const reach=clearance(x,y)
    // A clear line to the waist alone can still put the head behind
    // a load-bearing fork. Prefer a shoulder with both lines open.
    const occlusion=frame.rest>.21&&reach>1.84 ? (obscured(eye) ? .714 : 0)+(obscured(chest) ? .446 : 0) : 0
    const score=min(reach,2.986)-.274*abs(x)-.22*abs(y)-(j===pick?0:.197)-occlusion
    if(score>best){best=score;next=j}
    if(j===0&&reach>3.07&&!occlusion){next=0;break}
   }
   pick=next;timer=.181
  }
  const blend=1-Math.exp(-dt*11.6)
  offset+=(choices[pick][0]-offset)*blend
  height+=(choices[pick][1]-height)*blend
  const shown=follow(pivot,dt,{distance,offset:.57+(offset-.57)*k,height:.29+(height-.29)*k,clip:arm})
  // Retracting all the way to the torso crops the head and hides the
  // next branch. Use the eye line until the follow arm has room again.
  inside=!shown||camera.position.distanceTo(pivot)<(inside?1.774:1.426)
  if(inside){
   // A fully enclosed canopy really does require first-person framing.
   // Keep the lens on the open part of the way up to the eye.
   const span=max(.001,pivot.distanceTo(eye))
   camera.position.copy(pivot).lerp(eye,clamp(world.cameraEnd(pivot,eye,.072)/span))
  }
  return !inside
 }
 return {show,reset}
}

// Swept paths use the ordinary walking mask except for this one wood
// column. This is essential on bent trunks which deviate from the column.
function climberClear(ctx,e,p,r=.241,height=1.65,footing=null){
 const {world}=ctx,y=p.y+.045
 if(p.y<e.y+1.23&&world.ground(p.x,p.z,p.y)>p.y+.157)return false
 return !world.base.blocked(p.x,p.z,y,r,false,height,e.ob)&&
  !ctx.kit.treeCast.overlaps(p,.166,height,footing)&&!world.dynamic(p.x,y,p.z,r,height,ctx.controls.player)
}
function clearWalk(ctx,p){
 const {world,body}=ctx
 return Number.isFinite(p.x+p.y+p.z)&&world.clear(p.x,p.y,p.z,body.radius,body.height)&&
  !ctx.kit.treeCast.overlaps(p,.209,body.height)&&!world.dynamic(p.x,p.y,p.z,body.radius,body.height)
}
function through(ctx,e,a,b,r=.241,height=1.65,footing=null){
 const steps=max(1,ceil(a.distanceTo(b)/.118)),q=v()
 for(let i=1;i<=steps;i++){
  q.lerpVectors(a,b,i/steps)
  if(!climberClear(ctx,e,q,r,height,footing))return false
 }
 return true
}
// The return can be slower, or run with a different time step. An
// endpoint-only test on the way up can step over a grazing fork the
// downward sweep will then hit. Refine just the holds close to bark.
function betweenHolds(ctx,ride,next,lift,angle){
 const p=ride.hold.p,dy=lift-ride.lift,da=wrap(angle-ride.angle)
 const span=max(p.distanceTo(next),abs(da)*.61,abs(dy))
 const wood=ctx.kit.treeCast
 if(span<=.0018||!wood.overlaps(next,.174+span,1.65))return true
 const n=ceil(span/.0018)
 for(let j=1;j<n;j++){
  const h=holdPosition(ride,ride.lift+dy*j/n,ride.angle+da*j/n)
  if(wood.overlaps(h.p,.166,1.65))return false
 }
 return true
}
function moveAlong(ctx,ride,lift,angle){
 const q=holdPosition(ride,lift,angle)
 if(!climberClear(ctx,ride.e,q.p))return false
 if(ride.hold&&(!betweenHolds(ctx,ride,q.p,lift,angle)||
    q.p.distanceToSquared(ride.hold.p)>.0064&&!through(ctx,ride.e,ride.hold.p,q.p)))return false
 ride.lift=lift;ride.angle=angle;ride.hold=q
 return true
}
// Keep the actual succession of clear holds. A vertical-only history
// loses turns around partially blocking limbs and can strand the player.
function remember(ride){
 const {trail,lift,angle}=ride
 const distance=q=>(q.lift-lift)**2+(.463*wrap(q.angle-angle))**2
 if(distance(trail.at(-1))<.037**2)return
 for(let j=trail.length-2;j>=0;j--)if(distance(trail[j])<.028**2){
  trail.length=j+1
  return
 }
 trail.push({lift,angle})
}
function climbPlan(ctx,tree,player){
 const waist=onStem(tree.stem,player.y+.79)
 const dx=player.x-waist.x,dz=player.z-waist.z
 const angle=atan2(dz,dx)
 const direct=gripAt(ctx,tree,player,angle)
 if(direct||hypot(dx,dz)>waist.r+.83)return direct
 // Close to a fork, the radial hold can put a shoulder in the other
 // leader. Try the nearest reachable handholds on this same side.
 // Ground height, body sweep and room to climb are all rechecked.
 for(const turn of [.19,-.19,.38,-.38,.57,-.57]){
  const next=gripAt(ctx,tree,player,angle+turn)
  if(next&&next.hold.p.distanceTo(player)<.79)return next
 }
 return null
}
function gripAt(ctx,tree,player,angle){
 const e=tree.entry
 const other=tree.other&&tree.otherTop>player.y+2&&
  (tree.top<player.y+2||(e.c*cos(angle)-e.s*sin(angle))*.797+(e.s*cos(angle)+e.c*sin(angle))*.603<0)
 const axis=other?tree.other:tree.stem,top=other?tree.otherTop:tree.top
 const ride={tree,e,axis,other:!!other,ground:player.y,angle,startAngle:angle,lift:0,
  branch:null,turn:0,distance:0,trail:[]}
 const near=holdPosition(ride,0,angle)
 const y=ctx.world.ground(near.p.x,near.p.z,player.y)
 if(!Number.isFinite(y)||abs(y-player.y)>.4||abs(y-e.y)>.68)return null
 ride.ground=y;ride.limit=top-y-1.626
 if(ride.limit<.314)return null
 ride.hold=holdPosition(ride,0,angle)
 if(!through(ctx,e,player,ride.hold.p,.287,ctx.body.height))return null
 for(const step of [.08,.19,.315]){
  if(!climberClear(ctx,e,holdPosition(ride,min(step,ride.limit),angle).p))return null
 }
 ride.trail.push({lift:0,angle})
 return ride
}

function score(ctx,tree){
 const {controls:c}=ctx,{player:p}=c
 const target=onStem(tree.stem,p.y+1.21),x=p.x-target.x,z=p.z-target.z
 const d=hypot(x,z),distance=d-target.r
 if(distance>1.55||distance<.115||abs(p.y-tree.entry.y)>.78)return null
 const facing=(x*sin(c.yaw)+z*cos(c.yaw))/max(.01,d)
 if(facing<.12&&distance>.62||facing<-.46)return null
 const origin=p.clone().addScaledVector(up,1.38)
 const hit=ctx.world.cast(origin,target,.022,'solid')
 if(hit&&hit.distance<d-target.r-.035)return null
 const ride=climbPlan(ctx,tree,p)
 if(!ride)return null
 return {id:tree.entry.id,x:target.x,y:target.y,z:target.z,score:distance+.67*(1-facing),distance,label:'攀爬'+tree.entry.species}
}

function support(ctx,ride,b,s){
 const loc=branchPosition(ride.e,b,s)
 if(loc.surface==null||!climberClear(ctx,ride.e,loc.p,.225,ctx.body.height,b))return null
 // Reject a crouching space that catches the player as they stand.
 if(ctx.world.ceiling?.(loc.p.x,loc.p.y,loc.p.z,.19)<loc.p.y+ctx.body.height+.05)return null
 return loc
}
// Rise alongside the fork first. Bring the feet across the upper surface
// only once the knee is clear. The descending trajectory is exactly reversed.
function transfer(hold,landing,t){
 const p=hold.p.clone().lerp(landing.p,ease((t-.39)/.61))
 p.y=hold.p.y+(landing.p.y-hold.p.y)*ease(t/.759)+.147*sin(PI*t)
 return p
}
function approachBranch(ctx,ride,b,landing){
 const origin=onStem(ride.axis,landing.p.y)
 const a=atan2(landing.p.z-origin.z,landing.p.x-origin.x)
 const turns=[0,.59,-.59,.827,-.827,1.07,-1.07,1.29,-1.29]
  .map(d=>({turn:wrap(a+d-ride.angle),d}))
 const cost=({turn,d})=>abs(turn)+abs(d)*.255
 turns.sort((a,b)=>cost(a)-cost(b))
 for(const {turn} of turns){
  const n=max(1,ceil(abs(turn)/.115))
  let anchor
  for(let j=1;j<=n;j++){
   anchor=holdPosition(ride,ride.lift,ride.angle+turn*j/n)
   if(!climberClear(ctx,ride.e,anchor.p)){anchor=null;break}
  }
  if(!anchor||hypot(landing.p.x-anchor.p.x,landing.p.z-anchor.p.z)>1.034)continue
  // Bound the derivative of both smoothstep curves. Consecutive tests
  // are at most 4 cm apart. An extra 21 mm of radius covers the space
  // between them even when the reverse animation has a different FPS.
  const span=landing.p.clone().sub(anchor.p)
  const rate=hypot(2.47*hypot(span.x,span.z),1.98*abs(span.y)+.462)
  const m=max(4,ceil(rate/.04)),height=ctx.body.height
  let valid=true
  for(let j=0;j<=m;j++){
   const t=j/m,p=transfer(anchor,landing,t),footing=t>.73+1/m?b:null
   if(ctx.kit.treeCast.overlaps(p,.187,height+.021,footing)||
    !(j%2)&&!climberClear(ctx,ride.e,p,.267,height+.021,footing)){
    valid=false;break
   }
  }
  if(valid)return {branch:b,turn,landing,duration:clamp(.588+anchor.p.distanceTo(landing.p)*.591,.933,1.61)}
 }
 return null
}
function branchChoice(ctx,ride,b){
 const h=ride.ground+ride.lift
 const reach=min(1.817,ctx.body.height+.074)
 for(let s=b.start;s<=min(b.end-.097,b.start+.39);s+=.093){
  const landing=support(ctx,ride,b,s)
  if(!landing||landing.p.y-h>reach||!support(ctx,ride,b,min(b.end,s+.124)))continue
  // A neighbouring bough may block only the inner few centimetres.
  // Never extend past the last sufficiently thick section of this limb.
  const choice=approachBranch(ctx,ride,s===b.start?b:{...b,start:s},landing)
  if(choice)return choice
 }
 return null
}
function chooseBranch(ctx,ride){
 let selected=null,best=Infinity
 const h=ride.ground+ride.lift,c=ctx.controls
 for(const b of ride.tree.branches){
  if(b.alt!==ride.other)continue
  const rise=b.joint.y-h
  if(rise<-.19||rise>1.56)continue
  const angle=abs(wrap(b.angle-ride.angle))
  const heading=cos(b.angle)*sin(c.yaw)+sin(b.angle)*cos(c.yaw)
  const weight=abs(rise-.614)+angle*.31+heading*.092
  if(weight>=best)continue
  const choice=branchChoice(ctx,ride,b)
  if(choice){selected=choice;best=weight}
 }
 return selected
}

function landingPlace(ctx,ride){
 const ground=(x,z)=>ctx.world.ground(x,z,ride.ground)
 const mount=ride.lift<=.037?ride.hold:holdPosition(ride,0,ride.angle)
 for(const len of [.808,1.118,1.421])for(const offset of [0,-.36,.36,-.69,.69,-.97,.97]){
  const a=ride.angle+offset
  const x=ride.e.x+cos(a)*len,z=ride.e.z+sin(a)*len
  const p=v(x,ground(x,z),z)
  if(abs(p.y-ride.ground)>.41||!clearWalk(ctx,p))continue
  if(through(ctx,ride.e,mount.p,p,.283,ctx.body.height))return p
 }
 const p=ride.home.clone()
 if(clearWalk(ctx,p)&&abs(wrap(ride.angle-ride.startAngle))<1.2&&through(ctx,ride.e,mount.p,p))return p
 return null
}
function dropPosition(jump,t){
 const p=jump.from.clone().lerp(jump.to,t)
 // Vertical launch speed and flight time are tied to height difference.
 p.y=jump.from.y+jump.duration*t*(jump.up-4.905*jump.duration*t)
 return p
}
function jumping(ctx,ride,frame){
 const p=frame.p
 const angle=ride.branch?ride.branch.angle:ride.angle
 for(const offset of [0,.46,-.46,.897,-.897])for(const reach of [1.32,1.848,.814]){
  const x=p.x+reach*cos(angle+offset),z=p.z+reach*sin(angle+offset)
  const y=ctx.world.ground(x,z,ride.ground),h=p.y-y
  if(!Number.isFinite(h)||h<.12||h>4.45)continue
  const to=v(x,y,z)
  if(!clearWalk(ctx,to))continue
  const up=1.87,jump={from:p.clone(),to,up,duration:(up+sqrt(up*up+19.62*h))/9.81,yaw:frame.yaw}
  let ok=true
  for(let j=1;j<=34;j++){
   const q=dropPosition(jump,j/34)
   if(!climberClear(ctx,ride.e,q,.236,1.65)||q.y+.13<ctx.world.ground(q.x,q.z,q.y)){ok=false;break}
  }
  if(ok)return jump
 }
 return null
}

export function createClimbing(ctx){
 const {controls:c,kit,players,world,notify}=ctx
 const camera=climbCamera(ctx)
 const bank=createTreeAnchors(ctx),window=canopyWindow(kit),reached=new Set(),perches=new Set()
 kit.treeCast=bank.cast
 world.base.trunkContact=bank.cast.trunkContact
 let state='walk',ride=null,age=0,elapsed=0,speed=0,orbit=0,motion=0,frame=null
 let offer=null,recheck=0,footBeat=0,blockedAt=-10,walkSight=0
 // A very small number of outer verges use scenicTree without adding
 // a walk column. Only supply one where an uncovered, sufficiently tall
 // wooden stem is actually visible. Never duplicate the solid planters.
 const extra=[]
 for(const e of bank.entries){
  if(e.excluded||e.ob||world.base.onBridge(e.x,e.z,.015)||world.base.roadAt(e.x,e.z))continue
  const feet=world.ground(e.x,e.z,e.y)
  if(!Number.isFinite(feet)||abs(feet-e.y)>.173||world.base.blocked(e.x,e.z,feet,.17))continue
  const tree=bank.resolve(e),p=onStem(tree.stem,feet+.965)
  if(p.r<.062||world.base.blocked(p.x,p.z,feet,p.r))continue
  const ob={x:p.x,z:p.z,ymin:e.y-.054,ymax:tree.top,r:p.r,kind:'tree',trunk:true}
  e.ob=ob;extra.push(e.id);kit.obstacles.push(ob)
 }
 const resting=()=>state==='branchResting'||state==='backToTrunk'
 const active=()=>state!=='walk'
 function switchTo(next){state=next;age=0;recheck=0;offer=null;if(ride)ride.wait=0}
 function sound(volume){ctx.sound?.('leaves',c.player,volume)}
 function explain(text){if(elapsed-blockedAt>2){notify?.(text);blockedAt=elapsed}}
 // The camera can be in the canopy before the first grip. Fade the
 // same local foliage while the player faces a usable trunk.
 function approachSight(dt,visible){
  if(active()||!walkSight&&!visible)return
  walkSight=approach(walkSight,visible?1:0,min(.08,dt)*5.5)
  window(c.player,walkSight)
 }
 function candidate(){
  if(active()||!c.grounded||c.flying||c.photo||c.screening||c.paused)return null
  const {x,y,z}=c.player
  let match=null
  bank.near(x,z,2.56,e=>{
   if(e.excluded||abs(e.y-y)>.78)return
   const q=score(ctx,bank.resolve(e))
   if(q&&(!match||q.score<match.score))match=q
  })
  return match&&clearWalk(ctx,c.player)?match:null
 }
 function enter(target){
  if(active()||!target||!c.grounded||c.paused||c.flying||c.photo||c.screening)return false
  const tree=bank.resolve(bank.byId.get(target.id))
  if(!tree||!score(ctx,tree)||!clearWalk(ctx,c.player))return false
  ride=climbPlan(ctx,tree,c.player)
  if(!ride)return false
  ride.home=c.player.clone();ride.heading=c.yaw
  ride.duration=clamp(.324+ride.home.distanceTo(ride.hold.p)*.376,.463,.897)
  footBeat=speed=orbit=motion=0
  switchTo('gripping')
  if(!reached.has(ride.e.id)){bank.groups[ride.e.species].reached++;reached.add(ride.e.id)}
  sound(.48)
  return true
 }
 function finish(where){
  if(!active())return null
  const last=where.clone()
  c.player.copy(last)
  // Input and pose restoration belong to the shared interaction owner.
  ride=frame=null;walkSight=0;window(null);camera.reset()
  switchTo('walk')
  return last
 }
 function cancel(){
  if(!active())return null
  if(clearWalk(ctx,ride.home))return finish(ride.home)
  const p=landingPlace(ctx,ride)
  if(p)return finish(p)
  // Dynamic obstructions can occupy the mount after a long climb. The
  // ordinary safe() helper tests static geometry only, so revalidate it.
  for(let j=0;j<154;j++){
   const d=j<64 ? .45*sqrt(j) : 3.58+(j-64)*.216,a=2.399963*j
   const q=world.base.safe(ride.home.x+cos(a)*d,ride.home.z+sin(a)*d,ride.home.y)
   if(q&&clearWalk(ctx,q))return finish(v(q.x,q.y,q.z))
  }
  const fallback=world.base.safe(ride.home.x,ride.home.z,ride.home.y)
  return finish(fallback?v(fallback.x,fallback.y,fallback.z):ride.home)
 }
 function leave(){
  const to=landingPlace(ctx,ride)
  if(!to){explain('落脚处被挡住了，绕到另一侧再下树');switchTo('climbing');return false}
  ride.exit=to;speed=orbit=0
  switchTo('lowering');return true
 }
 function align(){
  const choice=chooseBranch(ctx,ride)
  if(!choice)return false
  const {branch,turn,landing}=choice
  ride.branch=branch;ride.turn=turn;ride.previous=ride.angle
  ride.distance=branch.start;ride.landing=landing;ride.track=[{...landing,s:branch.start}]
  ride.duration=abs(turn)/1.95;ride.pull=choice.duration
  speed=orbit=0
  switchTo('ascendingBranch');return true
 }
 function action(){
  if(!active())return false
  if(state==='climbing'){
   if(offer){
    if(!align()){offer=null;explain('主枝暂时受阻，请调整位置')}
    return true
   }
   if(ride.lift<.037)leave()
   else switchTo('descending')
  }else if(state==='branchResting'){
   // Do not carry forward momentum into the first return frame. The
   // player may already be one small step away from another bough.
   speed=min(0,speed);switchTo('backToTrunk')
  }
  else if(state==='backToTrunk'){speed=0;switchTo('branchResting')}
  else if(state==='descending'){speed=0;switchTo('climbing')}
  else if(state==='gripping'){
   const t=clamp(age/ride.duration)
   ride.exit=ride.home
   switchTo('lowering');age=(1-t)*.628
  }else if(state==='ascendingBranch'){
   const t=age-ride.duration
   if(t<=0){ride.branch=null;switchTo('climbing')}
   else{switchTo('returning');age=ride.pull-t}
  }
  return true
 }
 function climb(dt,f,s,fast){
  // A fork may have only a few centimetres of safe vertical travel.
  // Let the leading hand settle on it. Holding forward continues the
  // ascent after the beat, reversing or circling is always immediate.
  if(ride.forkPause>0){
   if(offer&&f>0&&abs(s)<.1){
    ride.forkPause-=dt
    f=0
   }else ride.forkPause=0
  }
  speed=approach(speed,f*(fast ? .963 : .761),dt*4.82)
  orbit=approach(orbit,-s*1.824,dt*10.91)
  const h=ride.lift,a=ride.angle
  if(abs(f)+abs(s)>.1)ride.justReturned=false
  const height=clamp(h+speed*dt,0,ride.limit),angle=a+orbit*dt
  if((height!==h||angle!==a)&&!moveAlong(ctx,ride,height,angle)&&
     !(angle!==a&&moveAlong(ctx,ride,h,angle))){
   speed=0
   if(f<-.3&&abs(s)<.1){switchTo('descending');explain('沿原路下树');return}
   explain('枝干附近空间不足，按 A / D 绕行')
  }
  remember(ride)
  if(f<-.1&&ride.lift<=.0001&&!leave())switchTo('descending')
 }
 function descend(dt){
  const trail=ride.trail
  speed=approach(speed,-.93,dt*5)
  let left=dt
  while(left>.00001&&trail.length){
   const last=trail.at(-1)
   const dy=last.lift-ride.lift,da=wrap(last.angle-ride.angle)
   const duration=max(abs(dy)/max(.12,-speed),abs(da)/2.52)
   const t=duration>0?min(1,left/duration):1
   const h=ride.lift+t*dy,angle=ride.angle+t*da
   if(!moveAlong(ctx,ride,h,angle)){
    switchTo('climbing');speed=0;explain('下方暂时被挡住，绕开再下树')
    return
   }
   if(t<1)return
   if(trail.length===1){leave();return}
   trail.pop()
   left-=duration
  }
 }
 // Sample a short stretch on demand. Reuse exactly the same foothold
 // polyline on the way back, independent of acceleration or frame rate.
 function walkOnBough(b,s){
  const knots=ride.track,step=.022
  const index=max(0,ceil((s-b.start)/step-1e-8))
  while(knots.length<=index){
   const t=min(b.end,b.start+knots.length*step)
   const loc=support(ctx,ride,b,t),prev=knots.at(-1)
   if(!loc||abs(loc.p.y-prev.p.y)>.046)return null
   const mid=loc.p.clone().lerp(prev.p,.5)
   if(!climberClear(ctx,ride.e,mid,.237,ctx.body.height,b)||
    kit.treeCast.overlaps(mid,.18,ctx.body.height+.014,b))return null
   knots.push({...loc,s:t})
  }
  if(!index)return knots[0]
  const a=knots[index-1],q=knots[index],t=clamp((s-a.s)/(q.s-a.s))
  const p=a.p.clone().lerp(q.p,t)
  if(!climberClear(ctx,ride.e,p,.225,ctx.body.height,b))return null
  return {p,yaw:a.yaw+wrap(q.yaw-a.yaw)*t,slope:a.slope+(q.slope-a.slope)*t}
 }
 function stepBranch(dt,f){
  const b=ride.branch,back=state==='backToTrunk'
  speed=approach(speed,(back?-1:f)*.551,dt*3.96)
  const s=clamp(ride.distance+speed*dt,b.start,b.end)
  if(s!==ride.distance){
   const landing=walkOnBough(b,s)
   if(landing){
    ride.distance=s;ride.landing=landing
   }
   else{
    speed=0
    if(back)switchTo('branchResting')
    explain('前方有遮挡，请沿主枝返回')
   }
  }
  if((back||f<-.28)&&ride.distance<=b.start+.0001){
   speed=0;switchTo('returning')
  }
 }
 function advance(dt,input){
  const f=input.forward||0,s=input.side||0
  age+=dt;elapsed+=dt
  const old=ride.lift,angle=ride.angle,dist=ride.distance
  if(state==='gripping'){
   const p=ride.home.clone().lerp(ride.hold.p,ease(age/ride.duration))
   if(!climberClear(ctx,ride.e,p,.287,ctx.body.height)){
    age=max(0,age-dt);action();explain('树前有人，请稍后再试')
   }else if(age>=ride.duration)switchTo('climbing')
  }else if(state==='climbing')climb(dt,f,s,!!input.fast)
  else if(state==='descending')descend(dt)
  else if(state==='lowering'){
   const p=ride.hold.p.clone().lerp(ride.exit,ease(age/.628))
   if(!climberClear(ctx,ride.e,p,.283,ctx.body.height)||age>.628&&!clearWalk(ctx,ride.exit)){
    age-=dt;ride.wait=(ride.wait||0)+dt
    explain('落脚处有人，请稍候')
    if(ride.wait>1.2){cancel();return}
   }else if(age>.628){finish(ride.exit);return}
  }else if(state==='ascendingBranch'){
   if(age-dt<=ride.duration){
    const t=ride.duration>0?ease(age/ride.duration):1
    if(!moveAlong(ctx,ride,ride.lift,ride.previous+ride.turn*t)){
     ride.branch=null;switchTo('climbing');return
    }
    remember(ride)
   }
   const t=clamp((age-ride.duration)/ride.pull)
   if(t>0&&!climberClear(ctx,ride.e,transfer(ride.hold,ride.landing,t),.244,ctx.body.height,t>.73?ride.branch:null)){
    action();explain('主枝有遮挡，正在返回树干');return
   }
   if(age>=ride.duration+ride.pull){
    switchTo('branchResting')
    perches.add(ride.e.id+'/'+ride.branch.k);sound(.31)
   }
  }else if(resting())stepBranch(dt,f)
  else if(state==='returning'){
   const t=1-clamp(age/ride.pull)
   if(!climberClear(ctx,ride.e,transfer(ride.hold,ride.landing,t),.244,ctx.body.height,t>.73?ride.branch:null)){
    age-=dt;ride.wait=(ride.wait||0)+dt
    if(ride.wait>1.2){cancel();return}
   }else if(age>=ride.pull){
    ride.branch=null;ride.justReturned=true;switchTo('climbing')
   }
  }else if(state==='preparingJump'){
   if(age>=.184)switchTo('dropping')
  }else if(state==='dropping'){
   if(!climberClear(ctx,ride.e,dropPosition(ride.jump,clamp(age/ride.jump.duration)),.236,1.65)){
    cancel();explain('落点被挡，已回到树旁');return
   }
   if(age>=ride.jump.duration){switchTo('landing');sound(.54)}
  }else if(state==='landing'&&age>=.396){
   if(clearWalk(ctx,ride.jump.to))finish(ride.jump.to);else cancel()
   return
  }
  const vertical=abs(ride.lift-old),lateral=abs(ride.angle-angle)*.34,step=vertical+lateral+abs(ride.distance-dist)
  motion=approach(motion,clamp(step/max(.00001,dt*.466)),dt*8.4)
  if(vertical+lateral>.00001){
   ride.vertical=vertical/(vertical+lateral)
   ride.lateral=1-ride.vertical
  }
  if((footBeat+=step)>.229){footBeat%=.229;sound(.17+motion*.15)}
 }
 function display(dt){
  let {p,yaw}=ride.hold
  let hold=1,rest=0,step=0,landing=0,air=0,approach=null,transferTime=0,mount=1
  if(state==='gripping'||state==='lowering'){
   const enter=state==='gripping'
   const t=enter?ease(age/ride.duration):1-ease(age/.628)
   mount=t
   p=p.clone().lerp(enter?ride.home:ride.exit,1-t)
   yaw+=wrap(ride.heading-yaw)*(1-ease(t*1.66))
   hold=ease((t-.24)/.76)
   const delta=ride.hold.p.clone().sub(enter?ride.home:ride.exit)
   delta.y=0
   const length=delta.length()
   if(length>.006)approach={distance:t*length,weight:sin(t*PI)*clamp(length/.427),
    direction:delta.normalize().applyAxisAngle(up,PI-yaw)}
  }else if(resting()){
   p=ride.landing.p;yaw=ride.landing.yaw;hold=0;rest=1
  }else if(state==='ascendingBranch'||state==='returning'){
   const t=state==='returning'?1-clamp(age/ride.pull):clamp((age-ride.duration)/ride.pull)
   transferTime=t
   p=transfer(ride.hold,ride.landing,t)
   yaw+=wrap(ride.landing.yaw-yaw)*ease((t-.316)/.684)
   rest=ease((t-.203)/.736);hold=1-rest;step=sin(PI*t)
  }else if(state==='preparingJump'||state==='dropping'||state==='landing'){
   const ready=state==='preparingJump'
   const u=ready?0:state==='landing'?1:clamp(age/ride.jump.duration)
   const release=1-ease(u/.222)
   p=dropPosition(ride.jump,u)
   yaw=ride.jump.yaw;hold=ride.branch?0:release;rest=ride.branch?release:0
   air=sin(PI*u)
   landing=ready ? .331*ease(age/.184) : state==='landing'?sin(PI*age/.396):.331*release
  }
  c.player.copy(p)
  frame={p,yaw,hold,rest,step,landing,air,approach,mount,transfer:transferTime,motion,time:elapsed,look:clamp(wrap(c.yaw-yaw),-1.18,1.18),
   pitch:clamp(c.pitch,-.91,.91),vertical:ride.vertical||0,lateral:ride.lateral||0}
  const eye=p.clone()
  eye.y+=ctx.body.height-.115-.156*hold-.112*rest-.232*landing-.126*step
  eye.x-=sin(yaw)*.083*hold;eye.z-=cos(yaw)*.083*hold
  const visible=camera.show(frame,eye,dt)
  window(p,state==='dropping'?1:state==='landing'?1-ease(age/.388):max(state==='gripping'?walkSight:0,hold,rest,step,clamp(hold+rest)))
  players.action('climbing',visible,dt,(actor,root)=>climbPose(actor,root,frame,ride))
 }
 function drive(dt,input){
  if(!active())return
  if(input.jump&&frame&&(state==='climbing'||state==='branchResting')){
   const jump=jumping(ctx,ride,frame)
   if(jump){ride.jump=jump;speed=orbit=0;switchTo('preparingJump')}
   else explain('没有安全落点，按 S 向下或沿主枝返回')
  }
  const d=clamp(dt,0,.08),steps=max(1,ceil(d/.02))
  for(let j=0;j<steps&&active();j++)advance(d/steps,input)
  if(!active())return
  if(state==='climbing'&&(recheck-=d)<=0){
   const next=ride.justReturned?null:chooseBranch(ctx,ride)
   if(next&&!offer&&speed>.12&&abs(orbit)<.1){
    ride.forkPause=.452
    speed=0
   }
   offer=next
   recheck=motion>.1||input.forward>.1 ? .094 : .284
  }
  display(d)
 }
 const names={gripping:'松手',ascendingBranch:'返回树干',branchResting:'返回树干',backToTrunk:'停在主枝',
  descending:'停在树干'}
 const help={returning:'返回树干',lowering:'回到地面',preparingJump:'准备起跳',dropping:'跳下',landing:'站稳'}
 return {candidate,enter,drive,action,cancel,reset:cancel,approachSight,
  get active(){return active()},get state(){return state},
  get anchor(){return ride&&{x:ride.home.x,y:ride.home.y,z:ride.home.z,yaw:ride.heading}},
  get hint(){return state==='climbing'?(offer?'转上主枝':'下树'):names[state]||''},
  get touchHelp(){return help[state]||(resting()?'前后沿枝走 · 点跳跃下树':'前后攀爬 · 左右绕树 · 点跳跃下树')},
  get help(){return help[state]||(resting()?'W / S 沿枝移动 · 空格跳下':'W / S 上下 · A / D 绕树 · 空格跳下')},
  get stats(){return {state,groups:bank.groups,total:bank.entries.length,extra,cache:bank.cached,
   reached:reached.size,perches:perches.size,id:ride?.e.id,angle:ride?.angle,climb:ride?.lift,
   limit:ride?.limit,other:ride?.other,branches:ride?.tree.branches.length,offer:offer?.branch.k,limb:ride?.branch?.k,
   distance:ride?.distance,span:ride?.branch?[ride.branch.start,ride.branch.end]:null}},
  survey:bank.survey}
}
