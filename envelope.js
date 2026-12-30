// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 51d89234c9f34d6f
// Hollow only the inferred wings. The authored roof, masonry, outer piers,
// ornaments, glass reflections and courtyards stay in the campus model.
// The inner shell follows the actual sashes exported by apertures.survey.
import * as T from './three.module.js'
import {polygon} from './kit.js'
const {abs,min,max,hypot,floor,ceil}=Math
const offset=(p,u,x)=>[p[0]+u[0]*x,p[1]+u[1]*x]
const dot=(p,u,x,z)=>(x-p[0])*u[0]+(z-p[1])*u[1]
const local=(wall,x,v=0)=>offset(offset(wall.p,wall.u,x),wall.v,v)
const project=(wall,p)=>[dot(wall.p,wall.u,...p),dot(wall.p,wall.v,...p)]
const clamp=(v,a,b)=>min(b,max(a,v))
// Casement fittings on the two cloister courts are proud of the old
// glass by up to .288 m. Include them in that bay's opening only, and
// refit the sash against the working glazing plane in innerSkin.
const cloister=id=>/^HX-(LG|ZL)(?:-|$)/.test(id)
function rect(center,u,width,depth,y,Y,kind='core'){
 const [x,z]=center,w=width/2,d=depth/2,ux=u[0],uz=u[1],a=abs(ux)*w+abs(uz)*d,b=abs(uz)*w+abs(ux)*d
 return {x,z,y,Y,w,d,ux,uz,x0:x-a,x1:x+a,z0:z-b,z1:z+b,kind}
}
// Inset to the middle of the physical masonry. A world-axis raster of a
// sloping wall leaves a sawtooth of uncut original facade on the soffit.
// Triangulate the actual inset rings once and use their barycentric axes
// for both the collision predicate and the GPU discard test.
function inset(ring,hole){
 let twice=0
 for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[X,Z]=ring.at(i-1)
  twice+=X*z-Z*x
 }
 const d=.091*(twice>0?1:-1)*(hole?-1:1)
 const axes=ring.map(([x,z],i)=>{
  const [X,Z]=ring[(i+1)%ring.length],r=hypot(X-x,Z-z)||1
  return [(z-Z)/r,(X-x)/r]
 })
 return ring.map(([x,z],i)=>{
  const [a,b]=axes.at(i-1),[c,e]=axes[i]
  const s=d/max(.18,1+a*c+b*e)
  return new T.Vector2(x+(a+c)*s,z+(b+e)*s)
 })
}
function polygonCells(boxes,zone,y,Y){
 const outer=inset(zone.outline,false)
 const holes=zone.holes.map(ring=>inset(ring,true))
 const ids=T.ShapeUtils.triangulateShape(outer,holes),pts=outer.concat(...holes)
 for(const tri of ids){
  const [a,b,c]=tri.map(i=>pts[i])
  const x=a.x,z=a.y,u=b.x-x,v=b.y-z,m=c.x-x,n=c.y-z,D=u*n-m*v
  if(abs(D)<1e-7)continue
  boxes.push({kind:'core',tri:true,x,z,y,Y,ux:n/D,uz:-m/D,vx:-v/D,vz:u/D,
   x0:min(x,b.x,c.x),x1:max(x,b.x,c.x),z0:min(z,b.y,c.y),z1:max(z,b.y,c.y)})
 }
}
function contains(p,x,y,z,pad=0){
 if(y<p.y-pad||y>p.Y+pad||x<p.x0-pad||x>p.x1+pad||z<p.z0-pad||z>p.z1+pad)return false
 const dx=x-p.x,dz=z-p.z
 if(p.tri){
  const a=dx*p.ux+dz*p.uz,b=dx*p.vx+dz*p.vz
  return a>=-.00001&&b>=-.00001&&a+b<=1.00001
 }
 return abs(dx*p.ux+dz*p.uz)<=p.w+pad&&abs(dz*p.ux-dx*p.uz)<=p.d+pad
}
function rectangle(zone){
 if(zone.outline.length!==4||zone.holes.length)return null
 const [p,q,r,t]=zone.outline
 const w=hypot(p[0]-q[0],p[1]-q[1]),d=hypot(p[0]-t[0],p[1]-t[1])
 const u=[(q[0]-p[0])/w,(q[1]-p[1])/w]
 const err=abs(dot(p,u,...t))+hypot(r[0]-q[0]+p[0]-t[0],r[1]-q[1]+p[1]-t[1])
 if(err>.038||min(w,d)<.4)return null
 return {u,w,d,c:[(p[0]+r[0])/2,(p[1]+r[1])/2]}
}
function surfaceWalls(zone){
 const result=[]
 for(const ring of [zone.outline,...zone.holes]){
  for(let i=0;i<ring.length;i++){
   if(ring===zone.outline&&zone.omitEdge?.includes(i))continue
   const p=ring[i],q=ring[(i+1)%ring.length]
   const length=hypot(q[0]-p[0],q[1]-p[1])
   if(length<.018)continue
   const u=[(q[0]-p[0])/length,(q[1]-p[1])/length],n=[-u[1],u[0]],t=offset(p,u,length*.5)
   const [x,z]=offset(t,n,.027)
   const v=polygon(zone.outline,x,z)&&!zone.holes.some(h=>polygon(h,x,z))?n:[-n[0],-n[1]]
   result.push({p,u,v,length,holes:[]})
  }
 }
 return result
}
function closest(walls,p,u,depth){
 let edge,best=Infinity
 for(const w of walls){
  if(abs(u[0]*w.u[0]+u[1]*w.u[1])<.958)continue
  const [x,v]=project(w,p)
  if(x<-.2||x>w.length+.2||abs(v)>depth)continue
  if(abs(v)<best){edge={wall:w,t:x,v};best=abs(v)}
 }
 return edge
}
function indexGlass(panes){
 const byCell=new Map()
 for(const face of panes?.faces||[]){
  const {s,c,edge,y,h,b}=face
  for(const {w,pos} of face.parts){
   const x=c*pos+s*edge,z=c*edge-s*pos,p={x,z,w,h,y,u:[c,-s],bid:b.id}
   const k=floor(x/12)+4096*floor(z/12)
   let l=byCell.get(k)
   if(!l)byCell.set(k,l=[])
   l.push(p)
  }
 }
 return (s,fn)=>{
  for(let x=floor((s.x0-4)/12);x<=floor((s.x1+4)/12);x++)
  for(let z=floor((s.z0-4)/12);z<=floor((s.z1+4)/12);z++){
   const l=byCell.get(x+4096*z)
   if(l)for(const p of l)if(p.y+p.h*.5>s.l.y+.45&&p.y-p.h*.5<(s.top??s.l.top)-.34)fn(p)
  }
 }
}
// Where two surveyed wings overlap, an aperture may be on an adjacent
// structure, behind a cabinet or behind the stage. Keep the original
// display, stage curtains and lobby walls intact. Never draw new glass
// against those surfaces. Distances are map coordinates, in metres.
// Sightlines measured on the registered walls, before the decorative
// outer screen. Columns contain original bay centre (x,z), then the
// remaining interval along the wall's major map axis. The optional last value marks the upper
// storey limit. Keep the returns of the original peristyles and showcases.
// Each interval only clips its own opening. Never enlarge a surveyed bay.
const daylight={
 'HX-LIB-1':[[ -12.87,-181.55,-13.253,-11.216],[ -3.19,-181.55,-4.923,-3.377]],
 'HX-LIB-2':[[ -20.44,-150.45,-22.206,-21.054],[ -1.84,-150.45,-3.528,-2.152]],
 'HX-LIB-4':[[ -3.55,-151.55,-3.106,-1.862],[ -4.83,-180.45,-5.034,-3.307],
             [17.45,-159.02,-159.495,-157.386],[17.45,-172.98,-174.603,-172.568]],
 'HX-SERVICE':[[2.2,-563.53,-564.917,-564.078,1]],
 'HD-OLD1':[[393.03,-710.9,-712.624,-711.606,1],[393.02,-718.07,-717.383,-716.356,1]],
 'NS-COMMON-E':[[130.45,983.53,983.788,984.916,2]]
}
// Retain the original width of the storefront, high lobby and canopies.
// An internal reveal stops where the solid pier or a second wall begins.
const sidelights={
 'NS-HIGHBASE-1':[[167.44,523.45,167.071,169.203,2]],
 'NS-GYM':[[222.47,732.08,222.842,224.082,1],[215.50,732.08,213.934,214.909,1],
           [203.64,712.16,710.399,711.234,2]],
 'NS-RISE-A':[[24.98,955.15,23.635,24.834,1]],
 'NS-RISE-B':[[111.98,955.15,110.635,111.834,1]]
}
function reveal(s,wall,added,a,b){
 const rules=(added?daylight:sidelights)[s.b.id]
 if(!rules)return [a,b]
 const mid=(a+b)*.5,p=local(wall,mid),k=abs(wall.u[0])>.707?0:1
 for(const [x,z,lo,hi,last=Infinity] of rules){
  if(s.l.n>last||abs(x-p[0])>.185||abs(z-p[1])>.185)continue
  const begin=mid+(lo-p[k])/wall.u[k],end=mid+(hi-p[k])/wall.u[k]
  return [max(a,min(begin,end)),min(b,max(begin,end))]
 }
 return [a,b]
}
function backing(id,n,x,z,inferred){
 switch(id){
  case 'NS-GATE':return inferred&&abs(x-117.88)<.17&&abs(z-422.69)<.18
  case 'NS-HIGH':return n<=2&&abs(z-542.5)<.3&&x>144&&x<166.5
  case 'NS-HIGHBASE-1':return n<=2&&abs(z-523.5)<.3&&x>143.5&&x<166
  case 'NS-GYM':return abs(x-203.69)<.3&&z>715&&z<733
  // The community centre inscription occupies the full-height pier.
  case 'NS-COMMON-S':return abs(x-119.8)<1&&abs(z-1070)<.3||
    inferred&&abs(x-86.79)<.6&&abs(z-1046)<.21
  case 'HX-LIB-2':return inferred&&abs(z+150.5)<.35&&abs(x+11.15)<1.9
  case 'HX-OLD-3':return inferred&&abs(x-182.5)<.35&&abs(z+157)<2
  case 'HX-SERVICE':return inferred&&abs(x-16)<1.35&&abs(z+567)<2
  case 'HD-OLD1':return inferred&&abs(x-393.1)<.3&&abs(z+702)<2
  case 'HD-OLD4':return inferred&&abs(z+601.87)<.3&&x>400&&x<421
  case 'NS-D3':return inferred&&n===1&&z>916&&z<918&&x>80.5&&x<88.3
  case 'NS-W7':return inferred&&n===1&&abs(z-466.45)<.3&&abs(x+217.4)<1.83
 }
 return false
}
// Reuse the second-storey elevations from eastart.gallery and
// chronicle.eastMuseum. Only the inferred lining needs subdividing.
// The ground-floor exhibition, original roof, doors and sill all stay put.
function galleryWalls(s,faces){
 const art=s.id==='HD-ART-3@2',history=s.id==='HD-OLD1@2'
 if(!art&&!history)return faces
 return faces.flatMap(row=>{
  const {p,u,length}=row
  if(history){
   if(abs(p[1]+697.725)<.01&&u[0]>.999&&length>38)row.band='ribbon'
   return row
  }
  if(abs(p[0]-335.167)>.01||u[1]>-.999||abs(length-24.78)>.01){
   if(abs(length-19.087)<.01&&abs(u[0])>.999&&min(p[0],p[0]+u[0]*length)>316){
    row.band='gallery'
    row.length=335.571-316.08
    if(u[0]<0)row.p=[335.571,p[1]]
   }
   return row
  }
  // The centre of the continuous glazing is recessed by just over a
  // metre. Use the same twenty chords and the same flat central lights.
  // Each glass sheet sits 52 mm behind its supporting edge.
  const point=i=>[335.52-1.047+1.046*(max(2,abs(i))/10)**2+.052,-662.28-i*1.239]
  const front=[]
  for(let i=-10;i<10;i++){
   const a=point(i),b=point(i+1),d=hypot(b[0]-a[0],b[1]-a[1])
   const axis=[(b[0]-a[0])/d,(b[1]-a[1])/d]
   front.push({p:a,u:axis,v:[axis[1],-axis[0]],length:d,holes:[],band:'bow'})
  }
  return front
 })
}

export function envelopes(ctx,sectors){
 const glass=indexGlass(ctx.panes)
 const nearby=sectors.filter(s=>!s.room&&!s.l.native)
 const counts={shells:0,panes:0,portals:0,inferredPanes:0,nonRect:0,walls:0}
 for(const s of sectors){
  if(s.room)continue
  const {l,b}=s,boxes=s.boxes=[],walls=s.walls=[],backs=s.backs=new Set()
  if(!l.native){
   counts.shells++
   for(const zone of s.zones){
    if(zone.retained)continue
    const top=zone.top??l.top,base=zone.y??l.y
    const faces=galleryWalls(s,surfaceWalls(zone))
    if(top!==l.top)for(const row of faces)row.top=top
    if(base!==l.y)for(const row of faces)row.y=base
    walls.push(...faces)
    // Omitted edges split one walkable space at ceiling-height changes.
    // Overlap the two core masks right up to the lower soffit only.
    for(const i of zone.omitEdge||[]){
     const ring=zone.outline,p=ring[i],q=ring[(i+1)%ring.length]
     const length=hypot(q[0]-p[0],q[1]-p[1])
     const other=s.zones.find(k=>k!==zone&&k.omitEdge?.some(j=>{
      const a=k.outline[j],b=k.outline[(j+1)%k.outline.length]
      return hypot(a[0]-q[0],a[1]-q[1],b[0]-p[0],b[1]-p[1])<.005
     }))
     if(!other||top>(other.top??l.top)||top===(other.top??l.top)&&s.zones.indexOf(zone)>s.zones.indexOf(other))continue
     const center=[(p[0]+q[0])*.5,(p[1]+q[1])*.5]
     boxes.push(rect(center,[(q[0]-p[0])/length,(q[1]-p[1])/length],length-.203,.47,max(base,other.y??l.y)-.062,top+.07))
    }
    const box=rectangle(zone)
    if(box)boxes.push(rect(box.c,box.u,box.w-.206,box.d-.206,base-.062,top+.07))
    else{
     counts.nonRect++
     polygonCells(boxes,zone,base-.062,top+.07)
    }
   }
  }
  counts.walls+=walls.length
  for(const e of s.entries){
   // For an authored, already hollow jamb only trim its immediate
   // reveal. The walk may extend metres beyond the lintel onto a lower
   // floor. A long navigation edge is not the shape of that opening.
   // The original upper study has two new hand-cut jambs. Preserve
   // the existing tile and the slab below the threshold.
   const crop=e.crop??(e.bay?.36:b.id==='NS-COMMON-E'&&l.n===2?.185:undefined)
   // Allow for the measured north face of the old slab coinciding
   // with the interior jamb at the top of a flight (single-sided fill).
   const lo=crop?-crop-(e.rise?.048:0):e.existing?-.33:min(e.t0,-.8),hi=crop??(e.existing?.42:max(e.t1,.8))
   // Cut the wall above the tile, not through the old walking surface.
   // A navigation segment can cross a long section of a real upper deck.
   const sill=e.y+(crop?.016:.012)
   if(!e.existing||l.release)boxes.push(rect(offset(e.c,e.v,(lo+hi)*.5),e.u,e.w+.012,hi-lo,sill,e.y+e.h+.021,'portal'))
   // The porch door belongs to a retained facade. Never project this
   // aperture onto the parallel wall of the stair tower behind it.
   if(e.gateLeaf){counts.portals++;continue}
   const q=closest(walls,e.c,e.u,4)
   if(q){
    const portal=({wall,t})=>wall.holes.push({a:max(0,t-e.w*.5),b:min(wall.length,t+e.w*.5),bottom:l.y,top:e.y+e.h,door:true,bay:!!e.bay})
    portal(q)
    // Linked zones can own the two faces of one shared wall. Both
    // casings must be open, including where the new room has a step.
    if(e.shared)for(const wall of walls){
     if(wall===q.wall||wall.v[0]*q.wall.v[0]+wall.v[1]*q.wall.v[1]>-.958)continue
     const pair=closest([wall],e.c,e.u,.15)
     if(pair)portal(pair)
    }
   }
   counts.portals++
  }
  function sash(wall,t,width,y0,y1,v,added){
   const [x,z]=local(wall,t)
   if(backing(b.id,l.n,x,z,added))return
   const jamb=wall.band&&wall.band!=='ribbon'?0:.145
   const [a,end]=reveal(s,wall,added,max(jamb,t-width*.5),min(wall.length-jamb,t+width*.5))
   const low=max((wall.y??l.y)+.263,y0),high=min((wall.top??l.top)-.147,y1)
   if(end-a<.27||high-low<.31)return
   const door=wall.holes.find(h=>h.door&&h.b>a-.035&&h.a<end+.035)
   if(door){
    // A surveyed run can span a new sliding door. Keep its sidelights.
    if(door.bay&&!added){
     const left=door.a-.055,right=door.b+.055
     if(left-a>=.27)sash(wall,(left+a)*.5,left-a,y0,y1,v,added)
     if(end-right>=.27)sash(wall,(right+end)*.5,end-right,y0,y1,v,added)
    }
    return
   }
   if(wall.holes.some(h=>!h.door&&min(end,h.b)-max(a,h.a)>.75*(end-a)&&abs(h.bottom-low)<.16))return
   // Open the rear skins of the serving hatches as well as the inner
   // lining, preserving the stainless counter, hood and jambs.
   const hatch=b.id==='HX-FOOD'&&l.n<=2&&added&&abs(x-11.55)<.113&&abs(z+522.54)<.109
   const edge=!added&&cloister(b.id)&&high-low>2.12&&end-a>1.56?.319:.061
   const face=min(hatch?-.688:added?-.565:-.12,v-edge),back=.36,depth=back-face
   const p=local(wall,(a+end)*.5,(face+back)*.5)
   boxes.push(rect(p,wall.u,end-a,depth,low,high,'pane'))
   wall.holes.push({a,b:end,top:high,bottom:low,added,face})
   if(added)counts.inferredPanes++
   else counts.panes++
  }
  if(!l.native){
   const shop=b.id==='NS-RISE-A'?30.5:b.id==='NS-RISE-B'?117.5:0
   glass(s,p=>{
    const q=closest(walls,[p.x,p.z],p.u,1.93)
    if(!q||q.v>.68)return
    // The low storefront projects 2 m in front of the residence.
    // Two wider public counters replace the old dormitory bays here.
    if(l.n===1&&shop&&abs(p.z-955)<2.2){
     if(abs(p.x-shop)<4.5)return
     if(shop>100&&p.x>122&&p.x<125&&abs(q.wall.u[0])>.99){
      const end=p.x+p.w*.5-.019,start=max(122.756,p.x-p.w*.5+.019)
      if(end>start)sash(q.wall,q.t+((start+end)*.5-p.x)*q.wall.u[0],end-start,p.y-p.h*.5+.018,p.y+p.h*.5-.018,q.v,false)
      return
     }
    }
    // The south return of building 6 occupies part of this original
    // ground-floor bay. The adjoining partition reaches x=72.451.
    if(b.id==='HX-ZL-1'&&l.n===1&&abs(p.x-73.176)<.17&&abs(p.z+347)<.54&&abs(q.wall.u[0])>.99){
     const end=p.x+p.w*.5-.019,start=72.536
     if(end>start)sash(q.wall,q.t+((start+end)*.5-p.x)*q.wall.u[0],end-start,p.y-p.h*.5+.018,p.y+p.h*.5-.018,q.v,false)
     return
    }
    sash(q.wall,q.t,p.w-.038,p.y-p.h*.5+.018,p.y+p.h*.5-.018,q.v,false)
   })
   // A single curtain wall also serves the short returns of the
   // neighbouring rooms. Reveal the complete ribbon, even at a
   // partition end, without opening the floor or the next storey.
   for(const wall of walls)if(wall.band){
    if(wall.band==='ribbon'){
     sash(wall,404.9-wall.p[0],29.54,5.189,6.873,-.079,false)
    }else{
     sash(wall,wall.length*.5,wall.length,4.667,11.598,-.132,false)
    }
   }
   for(const r of l.rooms){
    if(r.solidBack||r.native)continue
    const outer=offset(r.c,r.v,r.d*.5+.07),q=closest(walls,outer,r.u,.88)
    if(!q)continue
    const {wall,t}=q
    backs.add(r.id)
    if(shop&&l.n===1&&abs(r.c[0]-shop)<3.6&&abs(r.c[1]-959.09)<.5){
     sash(wall,t,r.w-.42,.433,2.594,-2.074,false)
     continue
    }
    // Keep blank end walls blank. New panes are restricted to unmeasured
    // room bays, with jambs and physically present frames on each side.
    if(wall.holes.some(o=>o.b>t-r.w*.45&&o.a<t+r.w*.45)||r.w<2.17||wall.length<3.55)continue
    const [ex,ez]=local(wall,t,-.83),base=r.y??wall.y??l.y
    const touchesOther=nearby.some(other=>other.l.y<base+1.8&&other.top>base+1.8&&
     ex>=other.x0&&ex<=other.x1&&ez>=other.z0&&ez<=other.z1&&
     other.zones.some(z=>(z.y??other.l.y)<base+1.8&&(z.top??other.l.top)>base+1.8&&polygon(z.outline,ex,ez)&&!z.holes.some(h=>polygon(h,ex,ez))))
    if(touchesOther)continue
    // The west administration terrace has a solid plinth and the
    // library stair covers the middle of its east frontage. Keep the
    // paving, slab, original stairs and all walking heights intact.
    // Offices below the stonework instead borrow light over the door.
    if(r.id==='HX-OLD-3-101'||r.id==='HX-OLD-3-102')continue
    const high=min(base+2.65,(wall.top??l.top)-.25)
    if(r.id==='HX-LIB-4-103'||r.id==='HX-LIB-4-104'){
     const z=r.id.endsWith('103')?-156.92:-175.08
     sash(wall,(z-wall.p[1])/wall.u[1],2.26,base+.936,high,-.23,true)
     continue
    }
    // Stop the shared library return before the taller archive wall.
    if(b.id==='HX-LIB-2'&&(l.n===3||l.n===4)&&abs(r.c[0]-16.762)<.01&&r.v[1]<-.99){
     sash(wall,(16.163-wall.p[0])/wall.u[0],2.382,base+.936,high,-.23,true)
     continue
    }
    const w=min(3.58,r.w*.57)
    sash(wall,t,w,base+.936,high,-.23,true)
   }
  }
 }
 function masking(s,x,y,z,r,patch=null,n=0){
  for(const box of s.boxes){
   // The centre of a swept ball stops a radius above the floor. Expanding
   // a doorway downwards as well as sideways would hide this first hit.
   if(box.kind==='portal'&&y<box.y+min(r,.18)-.0005)continue
   const pad=box.kind==='core'?0:min(r+.016,.18)
   if(!contains(box,x,y,z,pad))continue
   if(!patch)return true
   // Each opening is convex. Require the same mask to contain the
   // complete clipped piece. Two nearby panes cannot hide a mullion.
   let covered=true
   for(let i=0;i<n;i+=3)if(!contains(box,patch[i],patch[i+1],patch[i+2],pad)||
      box.kind==='portal'&&patch[i+1]<box.y-.0005){covered=false;break}
   if(covered)return true
  }
  return false
 }
 return {counts,masking}
}

// Emit real masonry around the union of the openings. A strip with two
// windows only keeps the sill, transom and mullion between their extents.
function singleGlazing(holes){
 // Adjacent facade surveys can overlap on one supporting wall.
 // Use the same union as the masonry, with one breakable glass layer.
 const panes=[]
 const area=h=>(h.b-h.a)*(h.top-h.bottom)
 for(const h of holes.filter(h=>!h.door).sort((a,b)=>area(b)-area(a))){
  let pending=[h]
  for(const q of panes){
   if(h.a>=q.b||h.b<=q.a||h.bottom>=q.top||h.top<=q.bottom)continue
   const next=[]
   for(const p of pending){
    const a=max(p.a,q.a),b=min(p.b,q.b),bottom=max(p.bottom,q.bottom),top=min(p.top,q.top)
    if(b<=a||top<=bottom){next.push(p);continue}
    if(p.a<a)next.push({...p,b:a})
    if(p.b>b)next.push({...p,a:b})
    if(p.bottom<bottom)next.push({...p,a,b,top:bottom})
    if(p.top>top)next.push({...p,a,b,bottom:top})
   }
   pending=next
   if(!pending.length)break
  }
  panes.push(...pending)
 }
 return panes
}
// A room at the end of a wing has both an exterior wall and a thin
// partition return. Cut the return to the *same* daylight opening, joined
// to the original sash with physical jambs. Never cut across a corridor,
// door, perpendicular wall, another storey or an adjoining room.
function windowReveal(w,facades,p,u,length,y,H,depth,tint,material,stairs=false){
 const half=length*.5,cap=y+H,holes=[]
 for(const wall of facades){
  if(abs(wall.u[0]*u[1]-wall.u[1]*u[0])>.212)continue
  const [x,v]=project(wall,p)
  if(x+half<=0||x-half>=wall.length)continue
  const dx=wall.u[0]*u[0]+wall.u[1]*u[1]
  const dv=wall.v[0]*u[0]+wall.v[1]*u[1]
  for(const h of wall.panes){
   const lip=h.b-h.a<.32?.016:.031
   const a=max(-half+.068,((dx>0?h.a:h.b)-x)/dx+lip)
   const b=min(half-.068,((dx>0?h.b:h.a)-x)/dx-lip)
   if(b-a<.097)continue
   const near=min(v+a*dv,v+b*dv),far=max(v+a*dv,v+b*dv)
   if(near<-.082||far>1.512||!stairs&&(near+far)>2.438)continue
   const low=max(h.bottom+.029,y+.188),high=min(h.top-.031,cap-.091)
   if(high-low<.135)continue
   holes.push({a,b,low,high,v,wall,dv,dx})
  }
 }
 if(!holes.length)return false
 const stops=[...new Set([y,cap,...holes.flatMap(h=>[h.low,h.high])])].sort((a,b)=>a-b)
 function place(role,a,b,lo,hi,d,color,mat,row=null,v=0){
  if(b-a<.001||hi-lo<.001||d<.001)return
  let pt=offset(p,u,(a+b)*.5)
  if(row)pt=offset(pt,row.v,v)
  w.box(role,[pt[0],(lo+hi)*.5,pt[1]],[b-a,hi-lo,d],u,color,mat)
 }
 holes.sort((a,b)=>a.a-b.a)
 for(let i=1;i<stops.length;i++){
  const lo=stops[i-1],hi=stops[i]
  let cursor=-half
  for(const h of holes)if(h.low<=lo&&h.high>=hi){
   place('wall',cursor,h.a,lo,hi,depth,tint,material)
   cursor=max(cursor,h.b)
  }
  place('wall',cursor,half,lo,hi,depth,tint,material)
 }
 for(const {a,b,low,high,v,wall,dv,dx} of holes){
  const reach=t=>max(.012,v+t*dv-.136+depth*.5*abs(dx))
  if(stairs){
   // A glazed guard remains flush with the stair lining. A high landing
   // must never allow the player to step into a recessed light well.
   place('rail',a,b,low,high,.024,0xc1d6da,'glass')
   const rail=clamp((low+high)*.5,low+.044,high-.044)
   place('rail',a,b,rail-.019,rail+.019,.055,0x7b8a86,'metal')
  }
  // A passage wider than a metre is usable space. Keep the inner guard
  // there without projecting a sill across that passage.
  if(max(reach(a),reach(b))>1.03){
   if(!stairs)place('rail',a,b,low,high,.031,0xacc2c6,'glass')
   continue
  }
  if(abs(dv)>.008){
   // The facade and room axes need not be exactly parallel. Connect
   // their corners with a trapezoid instead of exposing a crack.
   const pts=[a,b].map(t=>offset(offset(p,u,t),wall.v,depth*.5))
   const section=[...pts,offset(pts[1],wall.v,-reach(b)),offset(pts[0],wall.v,-reach(a))]
   w.slab('trim',section,[],low,.052,0xd6d3c7,'ceramic')
   w.slab('trim',section,[],high+.031,.031,0xe5e1d6,material)
  }else{
   const d=max(reach(a),reach(b)),mid=depth*.5-d*.5
   place('trim',a-.069,b+.069,low-.052,low,d+.043,0xd6d3c7,'ceramic',wall,mid+.021)
   place('trim',a-.024,b+.024,high,high+.029,d,0xe5e1d6,material,wall,mid)
  }
  for(const t of [a,b]){
   const d=reach(t)
   place('trim',t-.015,t+.015,low,high,d,0xeeeae1,material,wall,depth*.5-d*.5)
  }
 }
 return true
}
export function innerSkin(s,w){
 const facades=[]
 w.windowReveal=(...args)=>windowReveal(w,facades,...args)
 w.back=r=>s.backs.has(r.id)
 // Return the side partitions to the actual bowed glass. The flat
 // plan boundary remains valid for the slab and circulation grid.
 if(s.id==='HD-ART-3@2')w.facadeReturn=(p,v)=>{
  if(v[0]<.999||p[0]<334.6)return
  for(const row of s.walls){
   if(row.band!=='bow')continue
   const t=(p[1]-row.p[1])/row.u[1]
   if(t<-.001||t>row.length+.001)continue
   return row.p[0]+row.u[0]*t-p[0]-.131
  }
 }
 const {l}=s
 for(const row of s.walls){
  const holes=row.holes,axis=row.u,len=row.length
  function beam(role,x,y,v,width,h,d,tint,material){
   if(width<.002||h<.002||d<.001)return
   const pt=local(row,x,v)
   w.box(role,[pt[0],y,pt[1]],[width,h,d],axis,tint,material)
  }
  function region(lo,hi,open){
   let x=0
   function fill(a,b){
    beam('wall',(a+b)*.5,(lo+hi)*.5,.064,b-a,hi-lo,.143,0xece9e1,'concrete')
    if(lo===base)beam('trim',(a+b)*.5,lo+.053,.141,b-a,.106,.017,0x787e7a,'ceramic')
   }
   for(const h of open){fill(x,h.a);x=max(x,h.b)}
   fill(x,len)
  }
  const base=row.y??l.y,top=row.top??l.top,stops=new Set([base,top])
  for(const h of holes){stops.add(clamp(h.top,base,top));stops.add(clamp(h.bottom,base,top))}
  const list=[...stops].sort((a,b)=>a-b)
  holes.sort((a,b)=>a.a-b.a)
  for(let i=1;i<list.length;i++){
   const a=list[i-1],b=list[i],y=(a+b)*.5
   if(b-a>.001)region(a,b,holes.filter(h=>h.bottom<=y&&h.top>=y))
  }
  const panes=singleGlazing(holes)
  if(panes.length)facades.push({p:row.p,u:axis,v:row.v,length:len,panes})
  for(const h of panes){
   const W=h.b-h.a,H=h.top-h.bottom,x=(h.a+h.b)*.5,y=(h.top+h.bottom)*.5
   // The octagonal language labs have two lights per bay, the
   // long teaching wing three. Rebuild the cross rail at the same
   // height as the exterior transom so both sides see one sash.
   const language=s.b.id==='NS-W1'&&!h.added&&W>1.7&&W<2.56&&H>1.9&&H<2.35
   const ribbon=row.band==='ribbon',arc=row.band==='bow'
   const curtain=arc||ribbon||row.band==='gallery'
   const pieces=curtain?(ribbon?27:arc?1:13):language?(W>2.1?3:2):max(1,Math.round(W/1.28)),width=W/pieces
   const retail=h.face<-2.05&&(s.b.id==='NS-RISE-A'||s.b.id==='NS-RISE-B')
   const frame=retail?0xddd9c6:0x596663,edge=0xa5b0ab
   const leaf=!h.added&&cloister(s.b.id)&&W>1.56&&H>2.12
   const deep=clamp(.14-h.face,.15,2.31),v=.14-deep*.5
   if(W<.077||H<.087){beam('trim',x,y,v,W,H,deep,frame,'metal');continue}
   for(const t of [h.bottom,h.top])beam('trim',x,t,v,W+.031,.043,deep+.004,frame,'metal')
   beam('trim',x,h.bottom-.021,.141,W+.086,.047,.165,0xd8d6cb,'ceramic')
   if(retail){
    beam('trim',x,h.bottom-.023,h.face-.042,W+.126,.091,.234,0xcac4b4,'ceramic')
    for(const t of [h.a,h.b])beam('trim',t,y,h.face-.019,.049,H+.048,.091,0x967b50,'metal')
    for(const t of [h.top,h.bottom])beam('trim',x,t,h.face-.021,W+.096,.051,.097,0x967b50,'metal')
    for(const t of [-1,1])beam('trim',x+t*W*.282,h.top-.045,h.face+.323,.332,.034,.153,0xfff6ce,'glass')
   }
   if(leaf){
    // Tie both ends of each crossbar to the actual mullions. The latch
    // and hinges stay attached to the operable bay, even on short returns.
    const high=y+H*.216,low=high-1.087,frameMid=(high+low)*.5
    const left=h.b-width,ink=0x485958
    beam('trim',x,high,.023,W,.051,.083,ink,'metal')
    beam('trim',left+width*.5,low,.023,width,.052,.083,ink,'metal')
    for(const j of [left,h.b])beam('trim',j,frameMid,.015,.046,high-low,.093,ink,'metal')
    for(const j of [-1,1])beam('trim',h.b-.026,frameMid+j*.364,.081,.039,.124,.048,edge,'metal')
    beam('trim',left+.027,frameMid,.086,.043,.185,.066,edge,'metal')
    beam('trim',left+.087,frameMid+.034,.118,.144,.027,.029,0xd3d6cd,'metal')
   }
   for(let j=0;j<=pieces;j++){
    const t=h.a+width*j
    const side=j===0||j===pieces
    beam('trim',t,y,side?v:.055,curtain?.064:.039,H,side?deep:.059,frame,'metal')
    if(j<pieces){
     if(language||curtain){
      const mid=curtain?(ribbon?6.381:arc?7.241:8.067):y+H*.23,u=t+width*.5
      beam('trim',u,mid,.057,width-.036,.061,.085,frame,'metal')
      for(const [a,b] of [[h.bottom+.012,mid-.027],[mid+.027,h.top-.012]]){
       beam('window',u,(a+b)*.5,.052,width-.026,b-a,.018,0xb5d4d8,'glass')
      }
     }else beam('window',t+width*.5,y,.052,width-.026,H-.024,.018,0xb5d4d8,'glass')
     if(width>.63&&!leaf&&!curtain)beam('trim',t+.05,y+.01,.099,.026,.236,.04,edge,'metal')
    }
   }
  }
 }
}

// A moving, sparse 3-D grid. Each entry indexes a short list of exact,
// oriented clip volumes. GPU clipping removes only the obsolete fill of
// the original building. Glazing, jambs and walls use ordinary geometry.
const glsl=`
varying vec3 campusOuter;
uniform sampler2D campusVoids;
uniform vec3 campusOrigin;
vec4 campusCell(int i){
 return texelFetch(campusVoids,ivec2(i&511,i>>9),0);
}
bool campusTrim(){
 vec3 coord=(campusOuter-campusOrigin)*vec3(.25,.25,.25);
 if(any(lessThan(coord,vec3(0.)))||any(greaterThanEqual(coord,vec3(24.,12.,24.))))return false;
 ivec3 k=ivec3(coord);
 vec2 info=campusCell(k.x+24*k.z+576*k.y).xy;
 for(int j=0;j<int(info.y);j++){
  int ix=int(info.x)+j*2;
  vec4 a=campusCell(ix);
  // Descending height endpoints encode a triangle, leaving the common
  // rectangle and each triangle at exactly two texture samples.
  if(campusOuter.y<min(a.z,a.w)||campusOuter.y>max(a.z,a.w))continue;
  vec4 axes=campusCell(ix+1);
  vec2 q=campusOuter.xz-a.xy;
  float u=dot(q,axes.xy),v=dot(q,axes.zw);
  if(a.z>a.w ? min(u,v)>=-.00001 && u+v<=1.00001 : abs(u)<1. && abs(v)<1.)return true;
 }
 return false;
}
`
export function shellMask({kit,scene}){
 const origin={value:new T.Vector3()},n=24*12*24
 const cells=Array.from({length:n},()=>[])
 const tex={value:null},materials=new Set(),shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 let capacity=0,size=0,maxCell=0
 function reserve(k){
  if(k<capacity)return
  tex.value?.dispose()
  capacity=max(16384,2**ceil(Math.log2(k+1)))
  const t=new T.DataTexture(new Float32Array(capacity*4),512,capacity/512,T.RGBAFormat,T.FloatType)
  t.generateMipmaps=false;t.minFilter=t.magFilter=T.NearestFilter
  tex.value=t;t.needsUpdate=true
 }
 reserve(n)
 function hook(m){
  if(!m||materials.has(m)||m.isShaderMaterial)return
  materials.add(m)
  const previous=m.onBeforeCompile,cache=m.customProgramCacheKey()
  m.onBeforeCompile=(s,r)=>{
   previous.call(m,s,r)
   s.uniforms.campusVoids=tex
   s.uniforms.campusOrigin=origin
   s.vertexShader='varying vec3 campusOuter;\n'+s.vertexShader.replace('#include <project_vertex>',`
     vec4 campusP=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       campusP=instanceMatrix*campusP;
     #elif defined(USE_BATCHING)
       campusP=batchingMatrix*campusP;
     #endif
     campusOuter=(modelMatrix*campusP).xyz;
     #include <project_vertex>`)
   s.fragmentShader=glsl+s.fragmentShader.replace('void main() {','void main() {\n if(campusTrim())discard;\n')
  }
  m.customProgramCacheKey=()=>cache+'-inside4'
  m.needsUpdate=true
 }
 hook(shadow)
 function apply(m){
  if(!m?.isMesh||m.isSkinnedMesh||m.geometry?.userData?.blades||m.material?.isShaderMaterial)return
  for(const a of Array.isArray(m.material)?m.material:[m.material]){
   if(/^(grass|earth|road|pave|asphalt|grassBlades|ground|water|lake|sky|traffic|patrolglass)$/i.test(a?.name||''))continue
   hook(a)
   if(!m.customDepthMaterial)m.customDepthMaterial=shadow
  }
 }
 for(const {m,tag} of kit.levels)if(!/^(tree|frond|bloom|broad|pool|fringe)/.test(tag))apply(m)
 for(const m of kit.signs||[])apply(m)
 for(const g of scene.children)if(['gate','nanshan','hedong','eastsquare','library','yue','hall'].includes(g.name))g.traverse(apply)
 function update(visible,camera){
  const ox=floor(camera.x/4)*4-48,oy=max(0,floor(camera.y/4)-6)*4-.22,oz=floor(camera.z/4)*4-48
  origin.value.set(ox,oy,oz)
  for(const cell of cells)cell.length=0
  size=n;maxCell=0
  for(const s of visible){
   if(s.room)continue
   for(const p of s.boxes){
    const x0=max(0,floor((p.x0-ox)/4)),x1=min(23,floor((p.x1-ox)/4))
    const y0=max(0,floor((p.y-oy)/4)),y1=min(11,floor((p.Y-oy)/4))
    const z0=max(0,floor((p.z0-oz)/4)),z1=min(23,floor((p.z1-oz)/4))
    if(x0>x1||z0>z1||y0>y1)continue
    for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
     const row=576*y+24*z
     for(let x=x0;x<=x1;x++){
      cells[row+x].push(p)
      size+=2
     }
    }
   }
  }
  reserve(size)
  const array=tex.value.image.data
  let j=n*4
  for(let k=0;k<n;k++){
   const list=cells[k],i=k*4
   maxCell=max(maxCell,list.length)
   array[i]=j/4;array[i+1]=list.length
   for(const p of list){
    array[j++]=p.x;array[j++]=p.z
    if(p.tri){
     array[j++]=p.Y;array[j++]=p.y
     array[j++]=p.ux;array[j++]=p.uz;array[j++]=p.vx;array[j++]=p.vz
    }else{
     array[j++]=p.y;array[j++]=p.Y
     array[j++]=p.ux/p.w;array[j++]=p.uz/p.w;array[j++]=-p.uz/p.d;array[j++]=p.ux/p.d
    }
   }
  }
  tex.value.needsUpdate=true
 }
 return {update,get stats(){return {size,capacity,maxCell,materials:materials.size}}}
}
