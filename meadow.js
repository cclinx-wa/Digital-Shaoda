// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 993434d08ed993e3
// Ground cover and shelter are sampled from the same local WebGL geometry.
// The 25 cm planting grid stores surface height in units of 2.5 mm. The
// 50 cm shelter grid stores the topmost roof/ledge in quarter metres.
import * as T from './three.module.js'
import {commonApron} from './floorPlans.js'
const {PI,sin,cos,sqrt}=Math
const turn=2*PI
async function readField(name,w,h){
 const source=await fetch('assets/'+name+'.z')
 if(!source.ok)throw Error('Missing ground survey '+name)
 const bytes=new Uint8Array(await new Response(source.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
 if(bytes.length!==w*h)throw Error('Invalid field length: '+name)
 // The full 25 cm field is now 8448 rows. Split along the rows so
 // the largest texture axis stays below an 8192-pixel hardware limit.
 const t=name==='sward'?new T.DataArrayTexture(bytes,w,h/2,2):new T.DataTexture(bytes,w,h,T.RedFormat)
 t.format=T.RedFormat
 t.minFilter=t.magFilter=T.NearestFilter
 t.generateMipmaps=false;t.needsUpdate=true
 return t
}
export function canRoot(bytes){
 return (x,z,margin=0)=>{
  const i=Math.floor((x+590)*4),j=Math.floor((z+880)*4)
  if(i<=margin||i>=5119-margin||j<=margin||j>=8447-margin)return false
  const k=i+j*5120
  return !!(bytes[k]&&bytes[k+margin]&&bytes[k-margin]&&bytes[k+5120*margin]&&bytes[k-5120*margin])
 }
}
export async function fields(){
 const [sward,shelter,drip]=await Promise.all([readField('sward',5120,8448),readField('shelter',2560,4224),readField('dripline',2560,4224)])
 drip.minFilter=drip.magFilter=T.LinearFilter
 return {sward,shelter,drip}
}

// A gust front travels down the street and through both layers of the
// canopy. The integrated clock changes speed continuously when a shower
// starts. The delay parameter lets a willow tip follow its point of support.
export const breeze=`
 uniform float gustTime,gustStrength,gustSnow;
 uniform vec4 sxSnowTouch;
 vec2 passingGust(vec3 pos,float delay){
   vec2 p=pos.xz;
   float t=gustTime-delay;
   float pulse=sin(dot(p,vec2(.099,.062))-t*.622+.42*sin(p.y*.116-.414*t));
   float wave=sin(dot(p,vec2(.243,.121))-t*1.41+sin(p.y*.078-t*.64));
   float stream=.47+.302*wave+.191*sin(p.y*.429+p.x*.13-t*2.13);
   float gust=.866+.274*pulse;
   float swirl=sin(p.x*1.769+p.y*.807+pos.y*1.03-t*3.69);
   vec2 front=vec2(stream,.446*stream+.112*wave);
   vec2 eddy=vec2(.161,-.144)*swirl+vec2(.048,-.039)*sin(5.69*t-p.x*3.112+pos.y*2.21);
   float age=t-sxSnowTouch.z;
   vec2 wind=(front*gust+eddy*(.586+.67*gust))*gustStrength;
   if(age>0.&&age<2.9&&sxSnowTouch.w>0.){
    float falloff=1.-smoothstep(1.9,5.2,length(p-sxSnowTouch.xy));
    wind+=vec2(2.91,1.69)*sin(age*17.2+pos.y*.71)*falloff*exp(-age*1.66);
   }
   return wind;
 }
 vec2 campusWind(vec3 pos){return passingGust(pos,0.);}
`
export function gust(s,kit){
 Object.assign(s.uniforms,{sxSnowTouch:kit.airspeed?.snowTouch||{value:new T.Vector4(0,0,-100,0)},gustTime:kit.airspeed?.phase||kit.clock,gustStrength:kit.airspeed?.strength||{value:1},gustSnow:kit.snow})
 s.vertexShader=breeze+s.vertexShader
}

// Curved blades taper to a single vertex. A clump is only a few centimetres
// across. Petals, stamens, dry seed heads and three broad leaves have depth.
function clump(style){
 const g=new T.InstancedBufferGeometry(),p=[],n=[],ix=[],colors=[]
 let seed=1967
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const col=(rgb,a)=>new T.Color(rgb).multiplyScalar(a)
 function vertex(x,y,z,X,Y,Z,c){
  const k=p.length/3
  p.push(x,y,z)
  const L=Math.sqrt(X*X+Y*Y+Z*Z)||1
  n.push(X/L,Y/L,Z/L);colors.push(c.r,c.g,c.b);return k
 }
 function blade(x,z,h,w,a,d,k,rows){
  const X=cos(a),Z=sin(a),curl=.11+rand()*.86
  let prev
  for(let i=0;i<=rows;i++){
   const v=i/rows,reach=d*v*(.17+.83*v),r=w*(1.-v*v)*.5
   const y=h*(v+.22*v*v-.19*v*v*v)-.007
   const tint=col(k,.32+.56*v+.475*v*v)
   const P=vertex(x+X*reach-Z*r,y,z+Z*reach+X*r,X*curl,.95+.55*v,Z*curl,tint)
   if(i<rows)vertex(x+X*reach+Z*r,y,z+Z*reach-X*r,X*curl,1.06+.55*v,Z*curl,tint)
   if(i){ix.push(prev,prev+1,P);if(i<rows)ix.push(P,prev+1,P+1)}
   prev=P
  }
 }
 if(style===4){
  for(let i=0;i<9;i++){
   const a=i*2.39997+rand()*.46,d=.046*sqrt(rand())
   blade(cos(a)*d,sin(a)*d,.024+.036*rand(),.005+.0056*rand(),a+rand()*.61,.016+rand()*.035,
     [0x618331,0x718f32,0x617739,0x929c44,0x48672d,0x969b43][i%6],2)
  }
 }else if(style<2){
  const near=style===0
  for(let j=0;j<(near?8:9);j++){
   const a=2.39996*j+rand()*.64,d=(near?.069:.157)*sqrt(rand())
   const h=.046+rand()*.062
   blade(cos(a)*d,sin(a)*d,h,(near?.0056:.0114)*(1.+rand()*.78),a+rand()*.98,h*(.26+.65*rand()),
     [0x658c37,0x719341,0x8a9c42,0x54702d,0x768e3f][j%5],near?3:2)
  }
 }else{
  // A restrained flowering understorey in irregular patches.
  const seedHead=style===3
  for(let j=0;j<3;j++){
   const a=2.4*j,x=.098*cos(a),z=.094*sin(a),h=(seedHead?.127:.081)*(.85+.57*rand()),D=seedHead?.037:.023
   const u=x+D*cos(a),v=z+D*sin(a)
   for(let k=0;k<2;k++){
    const X=cos(a+1.571*k)*.00155,Z=sin(a+1.571*k)*.00155
    let e=vertex(x-X,-.006,z-Z,0,1,0,col(0x4e6525,.54))
    vertex(x+X,-.006,z+Z,0,1,0,col(0x4e6525,.54))
    vertex(u-X*.65,h,v-Z*.65,.32,1,.32,col(0x809136,1))
    vertex(u+X*.65,h,v+Z*.65,.32,1,.32,col(0x809136,1))
    ix.push(e,e+1,e+2,e+1,e+2,e+3)
   }
   if(seedHead){
    for(let i=0;i<6;i++){
     const A=a+i*2.3999,S=sin(A),C=cos(A),c=col(i<2?0xa39155:0xc5b477,.71+.05*i)
     const e=vertex(u,h-.039+i*.006,v,C,1,S,c)
     vertex(u+C*.006-S*.002,h-.032+i*.006,v+S*.006+C*.002,C,1,S,c)
     vertex(u+C*.006+S*.002,h-.032+i*.006,v+S*.006-C*.002,C,1,S,c)
     vertex(u+C*.013,h-.018+i*.006,v+S*.013,C,1,S,c)
     ix.push(e,e+1,e+2,e+3,e+2,e+1)
    }
    continue
   }
   for(let i=0;i<5;i++)blade(x,z,.041+rand()*.023,.022,a+i*1.254,.044,0x588840,2)
   // The flower heads tilt on separate axes. An inner whorl of shorter,
   // slightly upturned rays overlaps the gaps in the outer whorl.
   const disc=vertex(u,h+.00614,v,.021,1,.014,col(0xffcb28,1.16))
   const count=13,tone=j===1?0xffecae:j?0xfff9f1:0xfff2f1
   const skew=.071+rand()*.282
   const flowerVertex=(X,Z,Y,nx,nz,tint)=>vertex(u+X,h+Y+skew*(X*sin(a)-Z*cos(a)),v+Z,nx-skew*sin(a),1,nz+skew*cos(a),tint)
   const ring=disc+1
   for(let i=0;i<count;i++){
    const A=a+i*2*PI/count
    flowerVertex(.00554*cos(A),.00554*sin(A),.00162,.56*cos(A),.56*sin(A),col(i%3===1?0xffc328:0xe88d0d,1))
   }
   for(let i=0;i<count;i++){
    ix.push(disc,ring+(i+1)%count,ring+i)
    const A=a+i*2*PI/count+.052*rand(),X=cos(A),Z=sin(A)
    const l=(.0162+.0063*rand())*(i%2===1?.913:1.051)
    const w=.00343+rand()*.00092,up=rand()*.0056-.001+((i%2)*.00287)
    const ray=(d,cross,y,lean,k)=>{
     const q=cross*w,D=d*l
     return flowerVertex(D*X-Z*q,D*Z+X*q,y+up*d,-X*lean-.169*cross*Z,-Z*lean+.169*cross*X,col(tone,k))
    }
    const e=ray(.201,-.37,.0015,.57,.677)
    ray(.201,.37,.0015,.57,.691)
    ray(.596,-.94,.0036,.35,.95)
    ray(.596,.94,.0036,.35,.939)
    ray(.886,-.837,.00332,.124,1.11)
    ray(.886,.837,.00332,.124,1.096)
    ray(1.006,-.34,.00238,-.264,1.03)
    ray(1.03,.237,.00243,-.264,1.047)
    for(let s=e;s<e+6;s+=2)ix.push(s,s+1,s+2,s+2,s+1,s+3)
   }
  }
 }
 for(let [k,a]of [['position',p],['normal',n],['color',colors]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
 g.setIndex(ix)
 return g
}

// The active lattice follows the eye in blocks of whole cells. The
// physical root, tangent and blade variant depend on the world cell, never
// the camera. The outer two rings fade below ground before being recycled.
// The grass verge and northern bank reach well above the range of the
// flat-campus planting survey. Rasterize the slope once from the actual
// Blender mesh. Store elevation in RG (1/8192 m) and both gradients in BA.
// Project each blade separately, including its offset within the clump.
function slopingGrass(kit){
 const mesh=kit.raisedSward
 const W=640,H=736,hits=new Uint8Array(W*H*4),blocks=new Uint8Array(W*H/4)
 const texture=new T.DataTexture(hits,W,H)
 texture.needsUpdate=true
 if(!mesh)return {texture,blocks,count:0}
 mesh.updateWorldMatrix(true,false)
 const {index,attributes:{position:p}}=mesh.geometry
 const get=i=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld)
 for(let i=0,n=index?.count||p.count;i<n;i+=3){
  const a=get(i),b=get(i+1),c=get(i+2)
  const lowX=Math.max(0,Math.floor(8*(Math.min(a.x,b.x,c.x)-68)))
  const highX=Math.min(W-1,Math.floor(8*(Math.max(a.x,b.x,c.x)-68)))
  const lowZ=Math.max(0,Math.floor(8*(Math.min(a.z,b.z,c.z)+168)))
  const highZ=Math.min(H-1,Math.floor(8*(Math.max(a.z,b.z,c.z)+168)))
  b.sub(a);c.sub(a)
  const det=b.x*c.z-c.x*b.z
  if(Math.abs(det)<.00001)continue
  const X=(b.y*c.z-c.y*b.z)/det,Z=(c.y*b.x-b.y*c.x)/det
  const u=Math.max(1,Math.min(255,Math.round(128+X*112)))
  const v=Math.max(1,Math.min(255,Math.round(128+Z*112)))
  for(let j=lowZ;j<=highZ;j++)for(let k=lowX;k<=highX;k++){
   const x=68+(k+.5)/8,z=-168+(j+.5)/8,dx=x-a.x,dz=z-a.z
   const f=(dx*c.z-dz*c.x)/det,g=(dz*b.x-dx*b.z)/det
   if(f<0||g<0||f+g>1)continue
   const y=a.y+dx*X+dz*Z
   const l=4*(j*W+k),h=Math.round(y*8192)
   if(h<=0||h<=hits[l]*256+hits[l+1]||Math.abs(kit.hall.height(x,z)-h/8192)>.0125)continue
   hits[l]=h>>8;hits[l+1]=h&255;hits[l+2]=u;hits[l+3]=v
  }
 }
 // A narrow unplanted strip keeps stems off the stepped kerbs and rails.
 const seed=hits.slice()
 let count=0
 for(let j=1;j<H-1;j++)for(let k=1;k<W-1;k++){
  const q=4*(j*W+k)
  if(!seed[q])continue
  if(!(seed[q+4]&&seed[q-4]&&seed[q+4*W]&&seed[q-4*W])){
   hits.fill(0,q,q+4);continue
  }
  blocks[(j>>1)*(W>>1)+(k>>1)]=1
  count++
 }
 return {texture,blocks,count}
}
// The ground survey predates the furnished floors. Trim only 25 cm cells
// wholly inside a low indoor slab, after planting trees but before the first
// GPU upload. A cell crossed by any boundary (including a courtyard) stays
// untouched. The original survey file, upper decks and slope maps are intact.
export function trimIndoorMeadow(bytes,plans){
 if(!plans?.buildings||!bytes||bytes.length!==5120*8448)return 0
 const {min,max,floor,ceil}=Math
 const border=new Uint32Array(5120),cuts=[]
 let serial=0,removed=0
 for(const b of plans.buildings)for(const head of b.levels){
  if(head.n!==1)continue
  const l=head.t==null?head:{...b.templates?.[head.t],...head}
  if(l.native||l.crown)continue
  for(const a of l.zones||[l]){
   if(!a.outline?.length||a.noFloor||a.noCeiling||a.retained||a.deck||a.pool||a.crown)continue
   // The tallest seed head is .19223 m before maximum 1.34x growth.
   // The bank and bleacher overrides bypass the flat survey entirely.
   const y=a.y??l.y,low=ceil((y+.083-.258)*400),high=floor((y+.083)*400)
   if(!Number.isFinite(y)||low>255||high<1)continue
   const loops=[a.outline,...(a.holes||[])]
   let j0=8448,j1=0
   for(const [,z] of a.outline){j0=min(j0,floor((z+880)*4));j1=max(j1,ceil((z+880)*4))}
   for(let j=max(j0,0);j<min(8448,j1);j++){
    const z=j*.25-880
    serial++
    cuts.length=0
    for(const loop of loops)for(let k=0,t=loop.length-1;k<loop.length;t=k++){
     const p=loop[t],q=loop[k]
     if(min(p[1],q[1])>=z+.25||max(p[1],q[1])<=z)continue
     const dx=q[0]-p[0],dz=q[1]-p[1]
     const u=dz?p[0]+dx*max(0,min(1,(z-p[1])/dz)):p[0]
     const v=dz?p[0]+dx*max(0,min(1,(z+.25-p[1])/dz)):q[0]
     const left=max(0,floor((min(u,v)+590)*4)),right=min(5120,ceil((max(u,v)+590)*4))
     if(right>left)border.fill(serial,left,right)
     if((p[1]>z+.125)!==(q[1]>z+.125))cuts.push((590+p[0]+dx*(z+.125-p[1])/dz)*4)
    }
    cuts.sort((u,v)=>u-v)
    for(let k=1;k<cuts.length;k+=2){
     const left=max(0,ceil(cuts[k-1]-.5)),right=min(5120,ceil(cuts[k]-.5))
     for(let i=left;i<right;i++){
      const idx=j*5120+i,value=bytes[idx]
      if(!value||value<low||value>high||border[i]===serial)continue
      bytes[idx]=0
      removed++
     }
    }
   }
  }
 }
 return removed
}

// First-floor entry treads can project beyond a building's slab. Test
// intersection on both grid axes and both tread axes, including the cells
// crossed by the cut edge of the original planting bed. Like emitApron,
// allow 27.5 mm on each side of the opening. No changes to root placement.
export function trimApronMeadow(bytes,plans){
 if(!plans?.buildings||!bytes||bytes.length!==5120*8448)return 0
 const {min,max,abs,floor,ceil}=Math
 let removed=0
 for(const b of plans.buildings){
  const l=b.levels.find(row=>row.n===1)
  if(!l)continue
  for(const e of [...(b.entrances||[]),...(l.links??b.templates?.[l.t]?.links??[])]){
   if((e.n||1)!==1||e.terraceRise||e.junction||e.existing||e.rise||e.leadsTo||e.gateEnd||e.covered)continue
   const {c,u,v}=e,w=(e.w+.055)*.5
   for(const {start,end,h} of commonApron(e)){
    const s=(start+end)*.5,d=(end-start)*.5,x=c[0]+v[0]*s,z=c[1]+v[1]*s
    const rx=w*abs(u[0])+d*abs(v[0]),rz=w*abs(u[1])+d*abs(v[1])
    const ru=w+.125*(abs(u[0])+abs(u[1])),rv=d+.125*(abs(v[0])+abs(v[1]))
    const i0=max(0,floor((x-rx+590)*4)),i1=min(5120,ceil((x+rx+590)*4))
    const j0=max(0,floor((z-rz+880)*4)),j1=min(8448,ceil((z+rz+880)*4))
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
     const k=j*5120+i,value=bytes[k]
     if(!value||value*.0025-.083+.258<h)continue
     const X=i*.25-589.875-x,Z=j*.25-879.875-z
     if(abs(X*u[0]+Z*u[1])>=ru||abs(X*v[0]+Z*v[1])>=rv)continue
     bytes[k]=0;removed++
    }
   }
  }
 }
 return removed
}

export function meadow(kit,field){
 const bytes=field.sward.image.data
 const trimmed=trimIndoorMeadow(bytes,kit.floorPlans)+trimApronMeadow(bytes,kit.floorPlans)
 if(trimmed)field.sward.needsUpdate=true
 const bed=kit.standLawn
 const within=([x,z,X,Z])=>'('+['foot.x>'+x.toFixed(4),'foot.x<'+X.toFixed(4),'foot.y>'+z.toFixed(4),'foot.y<'+Z.toFixed(4)].join('&&')+')'
 const raised=bed?within(bed.box)+'&&!('+bed.holes.map(within).join('||')+')':'false'
 const slope=kit.bankGrass=slopingGrass(kit)
 const registry=[]
 for(let style=0;style<5;style++){
  const geo=clump(style)
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const control={value:new T.Vector4()}
  material.name=['草尖','草地','林下小花','草穗','草地底层'][style]
  material.customProgramCacheKey=()=>'meadow-'+style
  material.onBeforeCompile=s=>{
   gust(s,kit)
   s.uniforms.meadowNight=kit.darkness
   Object.assign(s.uniforms,{survey:{value:field.sward},bankMap:{value:slope.texture},ring:control})
   s.vertexShader=`
    attribute vec2 meadowCell;
    uniform vec4 ring;
    uniform highp sampler2DArray survey;
    uniform highp sampler2D bankMap;
    float rootHeight(ivec2 cell){
      if(cell.x<0||cell.x>=5120||cell.y<0||cell.y>=8448)return 0.;
      int slice=int(cell.y>=4224);
      return texelFetch(survey,ivec3(cell.x,cell.y-4224*slice,slice),0).r;
    }
    vec3 rootSeed(vec2 cell){
     vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
     p+=dot(p,p.yxz+33.33);
     return fract((p.xxy+p.yzz)*p.zyx);
    }
   `+s.vertexShader.replace('#include <begin_vertex>',`
    vec2 grid=meadowCell+vec2(gl_InstanceID%4,(gl_InstanceID/4)%4);
    vec3 rnd=rootSeed(grid+vec2(${style*103+789}.,${style*51+92}.));
    vec2 foot=(grid+rnd.xy)*ring.y;
    float distanceXZ=distance(foot,cameraPosition.xz);
    float fade=1.-smoothstep(ring.z*.674,ring.z,distanceXZ);

    ${style===1?'fade*=.12+.88*smoothstep(ring.w*.61,ring.w*.94,distanceXZ);':''}
    vec2 rel=foot+vec2(590.,880.);
    ivec2 tile=ivec2(floor(rel*4.));
    float h=rootHeight(tile)*255.;
    float groundY=h*.0025-.083;
    vec2 hSlope=vec2(0.);
    bool high=false;
    vec2 lookup=(foot-vec2(68.,-168.))*8.;
    if(all(greaterThanEqual(lookup,vec2(.0)))&&all(lessThan(lookup,vec2(640.,736.)))){
     vec4 surface=texelFetch(bankMap,ivec2(floor(lookup)),0)*255.;
     if(surface.r>.5){
      hSlope=(surface.ba-128.)/112.;
      groundY=dot(surface.rg,vec2(256.,1.))/8192.-.004+dot(hSlope,(fract(lookup)-.5)/8.);
      h=1.;high=true;
     }
    }
    bool bleacher= ${raised};
    if(bleacher){
     ${style===2?'gl_Position=vec4(2.,2.,2.,1.);return;':''}
     high=true;
     h=1.;
     groundY=${(bed?.y??0).toFixed(4)};
    }
    fade*=1.-smoothstep(ring.z*.48,ring.z*1.02,abs(cameraPosition.y-groundY));
    if(h<1.||fade<.007||any(lessThan(rel,vec2(.01)))||any(greaterThan(rel,vec2(1279.99,2111.99)))){
      gl_Position=vec4(2.,2.,2.,1.);return;
    }
    float patchiness=sin(.79*foot.x+.317*foot.y+sin(foot.y*1.52))*sin(.52*foot.y-.55*foot.x);
    float thicket=.6*patchiness+.4*cos(dot(foot,vec2(1.975,2.548)));
    ${style===2?'if(thicket+.22*rnd.y<.684||gustSnow>.4){gl_Position=vec4(2.,2.,2.,1.);return;}':''}
    ${style===3?'if(patchiness+.36*rnd.z<.343||gustSnow>.4){gl_Position=vec4(2.,2.,2.,1.);return;}':''}
    // At edges, shift a tuft away from the paving. Small offsets leave the
    // blade bases in the source cell rather than under the sidewalk.
    vec2 gridMid=(vec2(tile)+.5)*.25;
    float rim=0.;
    if(!high&&(rootHeight(tile+ivec2(1,0))<.001||rootHeight(tile+ivec2(-1,0))<.001||
       rootHeight(tile+ivec2(0,1))<.001||rootHeight(tile+ivec2(0,-1))<.001))rim=1.;
    foot=mix(foot,gridMid-vec2(590.,880.),rim*.65);
    float a=rnd.z*6.283185;
    mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
    float vigor=clamp(.744+.345*rnd.x+.283*thicket+.072*patchiness,.53,1.34);
    float width=(.71+.66*rnd.y)*(1.-rim*${(style===0||style===4)?'.4':'.72'});
    vec3 local=position;
    local.xz=rot*local.xz*width;
    vec2 imp=campusWind(vec3(foot.x,0.,foot.y));
    float flex=max(0.,local.y);
    vec2 lean=imp*min(.62,flex*2.56);
    local.xz+=lean*flex;
    local.y-=min(.23,dot(lean,lean)*.47)*flex;
    #ifndef FLAT_SHADED
     vec3 bladeNormal=normal;
     bladeNormal.xz=rot*normal.xz+lean*normal.y*.367;
     vNormal=normalize(normalMatrix*bladeNormal);
    #endif
    local.y*=fade*vigor*(1.-.31*gustSnow);
    if(high){
     local.y+=dot(hSlope,local.xz)*(1.-.4*smoothstep(.0,.16,flex));
     vColor.rgb*=vec3(1.074,1.038,.968);
    }
    if(bleacher){
     // Short blades, occasional seed heads and a close-cut margin on
     // both sides of the paving. There is no soil in the light shafts.
     local.y*=.587;
     local.xz*=.712;
     vColor.rgb*=vec3(1.091,.932,.751);
    }
    vec3 transformed=vec3(foot.x,groundY,foot.y)+local;
    vColor.rgb*=vec3(.82+.21*rnd.x+.15*patchiness,.81+.19*rnd.y,.88+.15*rnd.z);
    vColor.rgb=mix(vColor.rgb,vec3(.65,.74,.75),gustSnow*smoothstep(.015,.055,local.y));
   `)
   s.fragmentShader='uniform float meadowNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    // A little transmitted light at the tips and through translucent petals.
    ${(style===0||style===1||style===4)?`
    float soft=(1.-smoothstep(.016,.184,outgoingLight.g))*(1.-meadowNight);
    outgoingLight+=soft*(vec3(.014,.014,.006)+diffuseColor.rgb*vec3(.135,.129,.081));
    `:''}
    outgoingLight+=diffuseColor.rgb*(1.-.951*meadowNight)*${style===2?'.177':'.085'};
    #include <opaque_fragment>
   `).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal=normalize(.57*normal+mat3(viewMatrix)*vec3(0.,1.,0.));`)
  }
  const mesh=new T.Mesh(geo,material)
  mesh.name=material.name;mesh.frustumCulled=false;mesh.receiveShadow=true
  // Keep the tiny blades out of the reflected camera and shadow atlas.
  mesh.layers.set(1);mesh.matrixAutoUpdate=false;mesh.renderOrder=3
  kit.scene.add(mesh)
  // Largest ring is 107 cells in radius. Reserve a border on each
  // side for the partially visible outer blocks.
  const cells=new Int16Array(2*59*59)
  const offsets=new T.InstancedBufferAttribute(new Int16Array(cells.length),2,false,16)
  offsets.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('meadowCell',offsets)
  geo.instanceCount=0
  registry.push({mesh,geo,control,cells,offsets})
 }
 const lod=[
  [[.223,4.2],[.415,8.2],[.59,4.9],[.6,5.2],[.13,2.3]],
  [[.169,6.5],[.367,13.6],[.518,7.2],[.59,7.3],[.1,3.6]],
  [[.121,8.7],[.28,18.9],[.48,8.93],[.536,10.4],[.071,5.0]],
  [[.102,10.8],[.245,22.6],[.47,9.67],[.49,11.5],[.061,5.5]]
 ]
 // Cull 4 × 4 cells as one unit. Roots use integer world indices, so
 // crossing block boundaries or turning never re-seeds a blade. The same
 // 25 cm survey as in the shader allows empty paving to be skipped on CPU.
 const frustum=new T.Frustum(),clip=new T.Matrix4()
 const margins=new Float64Array(6),planes=frustum.planes
 let bank=false,stand=false
 function planted(x,z,size){
  if(bed&&x+size>=bed.box[0]&&x<=bed.box[2]&&z+size>=bed.box[1]&&z<=bed.box[3])return true
  const x0=Math.max(0,Math.floor((x+589.997)*4)),x1=Math.min(5119,Math.floor((x+size+590.003)*4))
  const z0=Math.max(0,Math.floor((z+879.997)*4)),z1=Math.min(8447,Math.floor((z+size+880.003)*4))
  for(let j=z0;j<=z1;j++)for(let k=5120*j+x0,end=5120*j+x1;k<=end;k++)if(bytes[k])return true
  if(x+size>=68&&x<=148&&z+size>=-168&&z<=-76){
   const lo=Math.max(0,x0-2632),hi=Math.min(319,x1-2632)
   for(let j=Math.max(0,z0-2848);j<=Math.min(367,z1-2848);j++)
    for(let k=lo;k<=hi;k++)if(slope.blocks[j*320+k])return true
  }
  return false
 }
 function visible(b,p,pitch,R){
  const size=4*pitch,half=size*.5,reach=R+half*Math.SQRT2+.002
  const a=Math.floor(p.x/size),c=Math.floor(p.z/size)
  if(a!==b.a||c!==b.c||pitch!==b.pitch){
   const r=Math.ceil(R/size)+1
   b.a=a;b.c=c;b.pitch=pitch;b.length=0
   for(let j=c-r;j<=c+r;j++)for(let i=a-r;i<=a+r;i++){
    if(!planted(i*size,j*size,size))continue
    b.cells[b.length++]=i*4;b.cells[b.length++]=j*4
   }
  }
  // The bounds include rim displacement, full gust deflection, rotating
  // blades, and the entire vertical range encoded by the survey.
  for(let k=0;k<6;k++){
   const {normal:u,constant:d}=planes[k]
   margins[k]=d+u.y*(u.y>0?bank?7.12:stand?bed.y+.39:.94:-.14)+(half+.68)*(Math.abs(u.x)+Math.abs(u.z))
  }
  let n=0
  const out=b.offsets.array
  blocks: for(let m=0;m<b.length;m+=2){
   const i=b.cells[m],j=b.cells[m+1],x=i*pitch+half,z=j*pitch+half
   const dx=x-p.x,dz=z-p.z
   if(dx*dx+dz*dz>reach*reach)continue
   for(let k=0;k<6;k++){
    const u=planes[k].normal
    if(u.x*x+u.z*z+margins[k]<0)continue blocks
   }
   out[n++]=i;out[n++]=j
  }
  if(n){
   b.offsets.clearUpdateRanges()
   b.offsets.addUpdateRange(0,n)
   b.offsets.needsUpdate=true
  }
  return n*8
 }
 let last=-1
 return (p,q,camera)=>{
  bank=p.x>44&&p.x<172&&p.z>-193&&p.z<-51
  stand=bed&&p.x>bed.box[0]-26&&p.x<bed.box[2]+26&&p.z>bed.box[1]-26&&p.z<bed.box[3]+26
  camera.updateMatrixWorld()
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(clip)
  for(let i=0;i<registry.length;i++){
   const {mesh,geo,control}=registry[i]
   const [pitch,R]=lod[q][i]
   if(q!==last)control.value.set(4,pitch,R,lod[q][0][1])
   mesh.visible=p.y<R*1.02+(bank?6.86:stand?bed.y:0)&&Math.abs(p.x-50)<642+R&&p.z>-880-R&&p.z<1232+R&&(i<2||!kit.snow.value)&&(i!==4||q>0)
   geo.instanceCount=mesh.visible?visible(registry[i],p,pitch,R):0
   mesh.visible=geo.instanceCount>0
  }
  last=q
 }
}
