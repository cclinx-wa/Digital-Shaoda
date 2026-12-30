// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 27c69857a2b67620
// Closed, flat-shaded fracture pieces. All faces have thickness and UVs,
// including the ends of the splinters and the back of each pane.
import * as T from './three.module.js'
const {sin,cos,abs,max,min,PI}=Math
export function sectionUV(g){
 const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2)
 for(let j=0;j<p.count;j++){
  const x=abs(n.getX(j)),y=abs(n.getY(j)),z=abs(n.getZ(j))
  uv[j*2]=x>z?p.getZ(j):p.getX(j)
  uv[j*2+1]=y>max(x,z)?x>z?p.getX(j):p.getZ(j):p.getY(j)
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 return g
}
// A chipped foot, irregular waist and fractured crown. Each version has
// a flat bearing face and a different slope.
// The resting offsets match the existing three pool variants so switching
// geometry does not invalidate the contact footprint used by old captures.
function rubble(face,index){
 const count=[6,7,8][index],sole=[1.1337558,1.0504612,1.0785506][index]
 const rings=[[],[],[]],pitch=.83*index+.43
 const noise=(i,j)=>.5+.5*sin(i*7.63+index*3.76+j*14.12+2.36*sin(7.1*i+j*.45))
 for(let i=0;i<count;i++){
  const angle=(i+.31*index+.32*(noise(i,0)-.5))*2*PI/count
  function point(band,r,y,tilt,drift){
   const a=angle+tilt
   rings[band].push([r*cos(a)+drift*cos(pitch),y,r*sin(a)+drift*sin(pitch)])
  }
  const ridge=cos(angle-pitch)
  point(0,.34+.29*noise(i,5),-sole,.14*(noise(i,2)-.5),-.044)
  point(1,.71+.26*noise(i,6),-.62+.67*noise(i,3),.22*(noise(i,7)-.27),0)
  point(2,.41+.30*noise(i,4),.474+.31*ridge+.24*noise(i,9),.24*(noise(i,8)-.66),.14)
 }
 const top=[.39*cos(pitch),1.01+.063*index,.39*sin(pitch)]
 for(let i=0;i<count;i++){
  const j=(i+1)%count
  face([0,-sole,0],rings[0][i],rings[0][j],.62)
  for(let k=0;k<2;k++){
   const [p,q]=[rings[k],rings[k+1]]
   const tone=.696+.15*noise(i,11+k)+k*.039
   if((index+i+k)%2){
    face(p[i],q[i],q[j],tone)
    face(p[i],q[j],p[j],tone+.066)
   }else{
    face(p[i],q[i],p[j],tone+.057)
    face(p[j],q[i],q[j],tone)
   }
  }
  face(rings[2][i],top,rings[2][j],.88+.091*noise(i,12))
 }
}
function shape(type,index){
 const wood=type==='wood',glass=type==='glass',metal=type==='metal',brick=type==='brick'
 const xyz=[],grey=[]
 function face(a,b,c,f){
  xyz.push(...a,...b,...c)
  for(let i=0;i<3;i++)grey.push(f,f,f)
 }
 function prism(points,warp){
  const high=[],low=[]
  for(let i=0;i<points.length;i++){
   const [x,z]=points[i],bump=warp(x,z)
   const h=glass?.77:.83+.145*sin(11*i+index)
   high.push([x,bump+h,z]);low.push([x,bump-h,z])
  }
  for(let i=0;i<points.length;i++){
   const j=(i+1)%points.length
   const tone=.564+.237*sin(i*4+index)
   face(high[i],high[j],low[i],tone)
   face(high[j],low[j],low[i],tone)
   if(i>0&&j){
    face(high[0],high[j],high[i],.918+.078*sin(i))
    face(low[0],low[i],low[j],.72)
   }
  }
 }
 if(wood){
  prism([[-.97,-.41],[-.67-.093*index,-.871],[.72,-.94],[.967,-.39],[.63+.132*index,.983],[-.894,.641]],()=>0)
 }else if(metal){
  // Each bent strip is closed independently along the torn edge.
  const k=.18+.051*index
  prism([[-1,-.83],[.06,-1],[.084,.98],[-.912,.93]],x=>-x*k)
  prism([[.06,-1],[.87,-.868],[1,.63],[.084,.98]],x=>x*2.24*k)
 }else if(type==='fabric'||type==='plastic'){
  const curl=type==='fabric'?.81:.24
  prism([[-.96,-.94],[.25,-.91],[.99,-.411],[.91,.93],[-.85,.77]],
   (x,z)=>curl*(.83*sin(2.43*x-.25*index)+z*.71))
 }else if(brick||type==='ceramic'){
  prism([[-1,-.843],[.487,-1],[.982,-.487],[.811,.901],[-.92,.758]],()=>0)
 }else if(glass){
  const pts=[[[-.96,-.946],[.988,-.627],[-.591,.923]],
    [[-.93,-.857],[.206,-.703],[1,.951],[-.653,.478]],
    [[-.516,-.956],[.911,-.242],[.33,.936],[-.869,.431]]]
  prism(pts[index],()=>0)
 }else{
  rubble(face,index)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(grey,3));g.computeVertexNormals()
 return sectionUV(g)
}
export function fracturePiece(type,index){
 const glass=type==='glass',wood=type==='wood',metal=type==='metal'
 const m=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,
  roughness:glass?.11:metal?.36:wood?.735:.894,metalness:metal?.758:.024,
  side:T.DoubleSide,transparent:glass,opacity:glass?.664:1,depthWrite:!glass})
 if(wood){
  m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 splinter;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n splinter=position;')
   shader.fragmentShader='varying vec3 splinter;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=splinter;
    float z=p.z+.012*sin(3.*p.x+1.5*p.z)+.024*p.y;
    float wave=58.*z+1.6*sin(6.*z+.62*p.x)+.6*sin(13.*z-2.7*p.x);
    float grain=sin(wave)+.37*sin(1.84*wave+.6*sin(8.*p.x+wave*.11));
    float pores=sin(3.93*wave+sin(7.2*wave+5.*p.x));
    float band=1.-smoothstep(.32,2.3,fwidth(wave));
    float fine=1.-smoothstep(.11,.66,fwidth(wave));
    diffuseColor.rgb*=.947+.036*sin(14.3*z-.81*p.x)+.069*grain*band+.028*pores*fine;`)
  }
 }
 // Grain stays in the rotating stone's local frame. Attenuate the fine
 // layer beyond pixel scale, including on narrow fracture faces.
 const mineral=type==='concrete'||type==='brick'||type==='ceramic'
 const finish=m.onBeforeCompile
 m.onBeforeCompile=shader=>{
  if(wood)finish(shader)
  if(mineral){
   shader.vertexShader='varying vec3 aggregate;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n aggregate=position;')
   shader.fragmentShader=`varying vec3 aggregate;
    float faultGrain(vec3 p){
     p=fract(p*.1031);
     p+=dot(p,p.yzx+33.33);
     return fract((p.x+p.y)*p.z);
    }
    float faultLayer(vec3 p){
     vec3 q=floor(p),u=fract(p);
     u*=u*(3.-2.*u);
     vec3 a=vec3(1.,0.,0.),b=a.yxz,c=a.yzx;
     return mix(mix(mix(faultGrain(q),faultGrain(q+a),u.x),
       mix(faultGrain(q+b),faultGrain(q+b+a),u.x),u.y),
       mix(mix(faultGrain(q+c),faultGrain(q+c+a),u.x),
       mix(faultGrain(q+c+b),faultGrain(q+c+b+a),u.x),u.y),u.z);
    }
   `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 site=aggregate*vec3(7.2,4.6,6.5);
    float cell=length(fwidth(site));
    float specks=faultLayer(site)-.5;
    float grit=faultLayer(4.3*site)-.5;
    diffuseColor.rgb*=1.+(.52*specks-.16*smoothstep(.22,.39,specks))*(1.-smoothstep(.29,1.2,cell))
       +.49*grit*(1.-smoothstep(.061,.321,cell));
   `)
  }
  // A close burst must not turn into a screen-sized opaque polygon
  // while the camera crosses a shard. Keep solid depth away from the eye.
  shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   if(vViewPosition.z<.74){
    float show=smoothstep(.29,.74,length(vViewPosition));
    float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(show<=threshold)discard;
   }
  `)
 }
 m.customProgramCacheKey=()=>wood?'grained-splinter':mineral?'mineral-chip':'near-chip'
 return {geometry:shape(type,index),material:m}
}
// During the last part of the fall, separate heavy stones near the same
// floor. Scan only the fixed-size debris pool. The ground, walls and player
// are still tested after this correction, and sleeping pieces stay asleep.
export function separateRubble(row,next,pool){
 if((row.bank.k!=='concrete'&&row.bank.k!=='brick')||next.y>row.land+row.r+.29)return
 const size=.364*(row.s.x+row.s.z)
 let closest=null,overlap=.002
 for(const other of pool){
  if(!other.live||!other.large||other===row||other.ttl<=1||
    (other.bank.k!=='concrete'&&other.bank.k!=='brick'))continue
  if(!other.sleep&&other.p.y>other.land+other.r+.12)continue
  const dy=next.y-other.p.y
  if(abs(dy)>row.r+other.r+.054)continue
  const limit=size+.364*(other.s.x+other.s.z)
  const dx=next.x-other.p.x,dz=next.z-other.p.z,d2=dx*dx+dz*dz
  if(d2>=limit*limit)continue
  const gap=limit-Math.sqrt(d2)
  if(gap>overlap){closest=other;overlap=gap}
 }
 if(!closest)return
 let x=next.x-closest.p.x,z=next.z-closest.p.z
 const d=Math.hypot(x,z)
 if(d>.0001){x/=d;z/=d}
 else{x=row.index%2?1:-1;z=0}
 const shift=min(.065,overlap*(closest.sleep?1:.5))
 next.x+=x*shift;next.z+=z*shift
 const v=row.v,normal=v.x*x+v.z*z
 if(normal<0){
  v.x-=normal*1.16*x;v.z-=normal*1.16*z
  row.w.z*=.72;row.w.x*=.67
 }
}

// A large piece should glance off a standing actor, not come to rest
// around both feet. Only change the piece, never the player. Apply this
// *before* the world sweep so a correction cannot skip a wall or step.
export function deflectPiece(row,next,actor,dt=0){
 if(!actor)return
 let x=next.x-actor.x,z=next.z-actor.z
 if(abs(x)>2||abs(z)>2)return
 const radius=row.s.x*.8+actor.radius+(dt?.026:.014)
 const d2=x*x+z*z
 // A shard settles on its broad face. Account for the raised centre of
 // the final pose before allowing it to sleep near a standing player's feet.
 const top=dt?max(next.y,row.land+row.bank.drop*row.s.y)+row.r:next.y+max(row.r,row.bank.drop*row.s.y)
 if(d2>=radius*radius||next.y-row.r>=actor.y+actor.height||top<=actor.y+.33)return
 const d=Math.sqrt(d2),v=row.v
 if(d>.00001){x/=d;z/=d}
 else{
  // Disambiguate a piece starting exactly on the capsule axis.
  const speed=Math.hypot(v.x,v.z)
  x=speed>.0001?-v.x/speed:1;z=speed>.0001?-v.z/speed:0
 }
 // During integration redirect the velocity through the swept step.
 // Callers without an integration interval use contact projection below.
 if(dt){
  const normal=v.x*x+v.z*z,along=v.z*x-v.x*z
  const turn=along+(along<0?-1:1)*max(0,-normal)*.78
  const speed=max(normal,max(.43,min(1.93,(radius-d)*12)))
  v.x=x*speed-z*turn;v.z=z*speed+x*turn
  row.w.y+=(turn-along)*1.36
  next.x=row.p.x+v.x*dt;next.z=row.p.z+v.z*dt
  return true
 }
 const separation=min(.096,radius-d)
 next.x+=x*separation;next.z+=z*separation
 const closing=-(x*v.x+z*v.z)
 if(closing>0){
  // Redirect part of the incident speed into a glancing motion.
  const side=x*v.z-z*v.x,sign=side===0?(row.index%2?1:-1):Math.sign(side)
  const turn=sign*min(closing*.68,max(0,closing*.72-abs(side)))
  v.x+=1.21*closing*x-turn*z
  v.z+=1.21*closing*z+turn*x
  row.w.y+=turn*1.36
 }
}

export function blocksPiece(b,x,y,z,r,h,from){
 if(!b.live||!b.large||!b.sleep||b.ttl<=1||b.p.y+b.r<=y+.33||b.p.y-b.r>=y+h)return false
 const range=(b.s.x*.8+r)**2,d=(b.p.x-x)**2+(b.p.z-z)**2
 if(d>=range)return false
 // A landing character or a newly settled piece can start overlapped.
 // Keep placement and inward moves solid. Permit only increasing clearance.
 if(!from||b.p.y+b.r<=from.y+.33||b.p.y-b.r>=from.y+h)return true
 return d<=(b.p.x-from.x)**2+(b.p.z-from.z)**2
}

export function shardSize(s,r,type,part,rot,large){
 if(part?.length){
  s.set(part.length*.498,min(.096,(part.thickness||part.width)*.53),min(.211,part.width*.5))
  rot.set(.1,part.yaw,part.vertical?PI*.49:.066)
 }else if(type==='glass')s.set(r*1.14,min(.007,r*.096),r*(.48+Math.random()*.56))
 else if(type==='wood')s.set(r*(large?1.89:1.44),min(.034,r*.264),r*(.23+Math.random()*.22))
 else if(type==='metal')s.set(r*1.34,r*.138,r*.671)
 else if(type==='brick')s.set(r,r*.45,r*.55)
 else if(type==='ceramic'||type==='fabric'||type==='plastic')s.set(r*.913,min(.014,r*.13),r*.74)
}
