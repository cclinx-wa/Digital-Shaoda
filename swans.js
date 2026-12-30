// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c6b12c2a7408cef3
// Shuren Lake black swans. Family and habitat are based on local reporting.
// The trajectory and individual shapes are an interpretation for the game.
import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const {sin,cos,hypot,atan2,PI,sqrt,max,min}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t))
const R=7.09,S=3.63,angle=.82,X=28.8,Z=-34.55,length=[0],N=720
for(let i=0;i<N;i++){
 const a=(i+.5)*2*PI/N
 length.push(length[i]+hypot(R*cos(a),S*sin(a))*2*PI/N)
}
const L=length.at(-1)
function route(s){
 s=(s%L+L)%L
 let lo=0,hi=N
 while(hi>lo+1){let m=(hi+lo)>>1;if(length[m]<s)lo=m;else hi=m}
 return 2*PI*(lo+(s-length[lo])/(length[hi]-length[lo]))/N
}
// Arc-length parametrisation keeps the family together through the turns.
export function glide(t,i){
 const juvenile=i>1,offset=[0,-3.631,-.98,-1.487,-2.011,-2.524][i]
 const delay=t*.445+.185*sin(t*.45)+offset+.078*sin(i*1.3+t*(juvenile?.88:.45))
 const p=route(delay),u=R*cos(p),v=-S*sin(p),d=hypot(u,v)
 const dx=(u*cos(angle)+v*sin(angle))/d,dz=(u*sin(angle)-v*cos(angle))/d
 const across=[0,.335,-.207,.182,-.195,.161][i]+.113*sin(t*.87+i*2.19)
 return {x:X+R*sin(p)*cos(angle)+S*cos(p)*sin(angle)-dz*across,
    z:Z+R*sin(p)*sin(angle)-S*cos(p)*cos(angle)+dx*across,dx,dz}
}
function parts(build){
 const rows=[]
 function part(color,x,y,z,w,h,d,rz=0,ry=0,rx=0,n=12){
  const g=new T.SphereGeometry(1,n,max(5,n>>1))
  g.scale(w,h,d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z)
  const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3)
  for(let j=0;j<a.length;j+=3)c.toArray(a,j)
  g.setAttribute('color',new T.BufferAttribute(a,3));rows.push(g)
 }
 build(part)
 return mergeGeometries(rows)
}
function plumage(young){
 return parts(add=>{
  if(young){
   add(0xb2b0ac,0,.029,0,.166,.093,.083,.01,0,0,18)
   add(0x9a9b96,-.118,.067,0,.068,.043,.041,-.19)
   for(let k of [-1,1]){
    add(0xb7b7b3,-.036,.071,.048*k,.119,.055,.039,.1)
    for(let j=0;j<8;j++)add(j%2?0xa5a59f:0xb6b4b2,-.103+j*.016,.088+.012*sin(j*.43),k*(.057+j*.0036),.058,.025,.009,.41-j*.034,.21*k,0,7)
   }
   return
  }
  add(0x222327,.014,.046,0,.447,.211,.222,.027,0,0,26)
  add(0x1d1c1f,.279,.116,0,.192,.168,.172,.13,0,0,20)
  add(0x201f24,-.24,.092,0,.309,.117,.174,-.052,0,0,18)
  for(let side of [-1,1]){
   add(0x29292f,-.074,.155,side*.122,.348,.128,.098,-.046,side*.101,0,21)
   // Lifted, overlapping secondaries and a folded wing tip.
   for(let j=0;j<5;j++){
    add(0x29282b,-.413+j*.025,.121+j*.028,side*(.041+j*.018),.158,.019,.038,-.182-.042*j,-.14*side,0,10)
   }
   for(let j=0;j<12;j++){
    const r=j/11,x=-.379+.497*r,h=.286+.043*cos(r*PI)-.035*r
    const color=[0x353439,0x2f2e32,0x39373b,0x29282b][j%4]
    add(color,x,h,side*(.091+.039*sin(PI*r)),.133-.038*r,.036,.061,-.65+.58*r,side*.125,.25*side,11)
    if(j<8)add(0x333237,x-.027,h+.031,side*(.06+r*.064),.084,.02,.042,-.919+r*.71,.063*side,.092,9)
   }
   for(let k=0;k<3;k++)for(let j=0;j<15;j++){
    const r=j/14,x=-.386+.647*r+.017*k,shape=sin(PI*r)
    const z=.12+.108*shape+.014*k-.012*k*k
    const hue=[0x302f34,0x323137,0x27272c,0x2b2a2e,0x39383b][(j*3+k)%5]
    add(hue,x, .119+.051*k+.01*shape,side*z,.108-.027*r,.042,.02,-.245+.32*r-.055*k,side*(.38-.72*r),side*.19,9)
   }
  }
 })
}
function face(young){
 const skin=young?0xb6b6b4:0x1b1c20
 return parts(add=>{
  const k=young?.665:1
  function p(c,x,y,z,w,h,d,a=0,n=12){add(c,x*k,y*k,z*k,w*k,h*k,d*k,a,0,0,n)}
  p(skin,.021,.009,0,.096,.067,.056,-.119,20)
  p(young?0xb1aca2:0x1a1a1f,.071,-.003,0,.059,.045,.041,-.294,16)
  p(young?0x656267:0xc63d2c,.132,-.023,0,.074,.024,.029,-.27,18)
  p(young?0x504f51:0xdd4d35,.103,-.004,0,.034,.026,.028,-.284)
  if(!young)p(0xe7dfd6,.168,-.034,0,.012,.022,.028,-.24)
  p(young?0x544f50:0xa32524,.189,-.043,0,.021,.013,.023,-.36)
  for(let s of [-1,1]){
   p(young?0x383232:0x803527,.062,.019,.049*s,.013,.012,.008)
   p(0x0d0d11,.064,.018,.052*s,.009,.009,.007)
   p(0xffffee,.066,.02,.058*s,.003,.003,.002)
   p(0x551f19,.131,-.012,.024*s,.011,.003,.002,-.172)
  }
 })
}
// Skin a tapered neck around the changing centre line. Local X is forward.
function neckSkin(young){
 const n=young?12:25,m=young?9:12
 const geo=new T.BufferGeometry(),idx=[]
 const pos=new T.BufferAttribute(new Float32Array((n+1)*m*3),3).setUsage(T.DynamicDrawUsage)
 const normal=new T.BufferAttribute(new Float32Array((n+1)*m*3),3).setUsage(T.DynamicDrawUsage)
 const color=new Float32Array(pos.array.length)
 for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
  const a=i*m+j,b=i*m+(j+1)%m
  if(i<n)idx.push(a,b,a+m,a+m,b,b+m)
  const tint=new T.Color(young?0xafb0ac:0x222327)
  tint.multiplyScalar(.91+.091*cos(i*2.13)).toArray(color,a*3)
 }
 geo.setIndex(idx);geo.setAttribute('position',pos);geo.setAttribute('normal',normal)
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geo.boundingSphere=new T.Sphere(V(.34,.405,0),.74)
 const knots=Array.from({length:6},()=>V()),curve=new T.CatmullRomCurve3(knots,false,'catmullrom',.48)
 const q=V(),dir=V(),across=V(),f=V(),up=V(0,0,1),rad=V()
 function bend(dip,twitch,turn){
  if(young){
   knots[0].set(.054,.061,0);knots[1].set(.086,.118,0);knots[2].set(.093+.014*dip,.134-.013*dip,.01*turn)
   knots[3].set(.094+.032*dip,.165-.024*dip,.012*turn);knots[4].set(.099+.039*dip,.186-.046*dip,.013*turn)
   knots[5].set(.119+.067*dip,.203+.009*twitch-.084*dip,.014*turn)
  }else{
   knots[0].set(.239,.115,0);knots[1].set(.302,.26,0);knots[2].set(.296+.113*dip,.431-.054*dip,.021*turn)
   knots[3].set(.216+.376*dip+.026*twitch,.614-.208*dip,.048*turn)
   knots[4].set(.257+.484*dip+.026*twitch,.769-.513*dip,.066*turn)
   knots[5].set(.344+.437*dip+.037*twitch,.8+.019*twitch-.717*dip,.105*turn)
  }
  for(let i=0;i<=n;i++){
   const u=i/n;curve.getPoint(u,q);curve.getTangent(u,dir)
   across.crossVectors(dir,up).normalize();f.crossVectors(dir,across).normalize()
   let r=young?.026+.029*(1-u)**2:.036+.077*(1-u)**3+.009*u**8
   for(let j=0;j<m;j++){
    const a=j*2*PI/m
    rad.copy(across).multiplyScalar(cos(a)).addScaledVector(f,sin(a))
    pos.setXYZ(i*m+j,q.x+rad.x*r,q.y+rad.y*r,q.z+rad.z*r)
    normal.setXYZ(i*m+j,rad.x,rad.y,rad.z)
   }
  }
  pos.needsUpdate=normal.needsUpdate=true
  return knots[5]
 }
 return {geo,bend}
}
export function blackSwans(scene,lake){
 const family=new T.Group();family.name='树人湖 · 黑天鹅';scene.add(family)
 const coats=[plumage(false),plumage(true)],heads=[face(false),face(true)]
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.69,side:T.DoubleSide})
 // Break up smooth highlights with fine, view-filtered feather shafts.
 mat.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 plumageP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    plumageP=position;`)
   s.fragmentShader='varying vec3 plumageP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=plumageP;
    float fur=sin(1198.*(p.y+.31*p.x-.08*abs(p.z))+.84*sin(251.*p.x+138.*p.y));
    float fine=fract(sin(dot(floor(p*377.),vec3(4.103,60.152,21.87)))*5314.97);
    float factor=1.-smoothstep(.001,.005,length(fwidth(p)));
    float lines=.131*fur+.3*(fine-.49)+.045*sin(p.y*427.);
    diffuseColor.rgb*=1.+factor*lines;
    `)
 }
 const birds=Array.from({length:6},(_,i)=>{
  const age=+(i>1),root=new T.Group(),skin=neckSkin(!!age)
  const head=new T.Mesh(heads[age],mat),body=new T.Mesh(coats[age],mat)
  const neck=new T.Mesh(skin.geo,mat)
  root.name=(age?'灰色雏鹅':'黑天鹅')+' '+(age?i-1:i+1)
  root.scale.setScalar([1,.945,1.03,.971,1,.915][i])
  root.add(body,head,neck)
  for(let mesh of root.children)mesh.receiveShadow=true
  family.add(root)
  return {root,skin,head}
 })
 const movement=birds.map(()=>new T.Vector4())
 const water=lake.material,uni=water.uniforms
 uni.flows={value:movement}
 uni.rippleTime={value:0}
 // Bending wave fronts in the actual water normal displace the reflected
 // trees, birds and hall. Bound the extra work to the active part of the lake.
 water.fragmentShader='uniform vec4 flows[6];uniform float rippleTime;\n'+water.fragmentShader
 water.fragmentShader=water.fragmentShader.replace('vec3 diffuseLight = vec3(0.0);',`
   float foamSwan=0.;
   vec2 deltaLake=worldPosition.xz-vec2(28.8,-34.55);
   if(dot(deltaLake,deltaLake)<151.&&rippleTime>=0.){
    vec2 wave=vec2(0.);
    for(int i=0;i<6;i++){
     vec2 dir=flows[i].zw;
     vec2 side=vec2(-dir.y,dir.x);
     vec2 delta=worldPosition.xz-flows[i].xy;
     float scale=i<2?1.:.4;
     float y=dot(delta,side)/scale;
     float x=dot(delta,dir)/scale;
     if(abs(x)<3.9&&abs(y)<1.97){
      float dst=length(vec2(.55*x,y));
      float q=dst+.195*x;
      float strength=(1.-smoothstep(.15,1.29,q))*(1.-smoothstep(-.24,.66,x));
      float k=sin(36.*q-5.26*rippleTime+.19*sin(x*8.))*strength;
      float wake=abs(y)+x*.316;
      float strip=(1.-smoothstep(.07,.6,abs(wake)))*(1.-smoothstep(1.2,3.8,-x))*(1.-smoothstep(-.22,.11,x));
      float crest=sin(39.*wake+1.3*rippleTime)*strip;
      wave+=.126*scale*(k*normalize(delta+vec2(.00001))+crest*(side*sign(y)+dir*.316));
      foamSwan+=max(0.,crest*.083+k*.078)*scale;
     }
    }
    surfaceNormal=normalize(surfaceNormal+vec3(wave.x,0.,wave.y));
   }
   vec3 diffuseLight = vec3(0.0);`).replace('vec3 outgoingLight = albedo;',`
    vec3 outgoingLight=albedo+vec3(.86,.92,.94)*foamSwan*min(1.,sunColor.r);`)
 let focusTime=null
 function update(time,eye){
  const t=focusTime??time,d=hypot(eye.x-X,eye.z-Z,eye.y)
  family.visible=d<147
  uni.rippleTime.value=family.visible?t:-1
  if(!family.visible)return false
  for(let i=0;i<birds.length;i++){
   const {root,skin,head}=birds[i],{x,z,dx,dz}=glide(t,i)
   const cycle=t+3.917*i
   const dip=smooth((sin(cycle*(i>1?.789:.386))-.85)/.147)
   const turn=.58*sin(cycle*1.042)+.29*cos(cycle*1.493)
   const twitch=sin(cycle*(i>1?3.09:1.715))
   head.position.copy(skin.bend(dip,twitch,turn))
   head.rotation.set(0,-.46*turn,.097*twitch-.74*dip,'YXZ')
   root.position.set(x,.009+sin(cycle*2.61)*(i>1?.004:.008),z)
   root.rotation.set(.027*sin(cycle*1.83),atan2(-dz,dx),.013*sin(cycle*1.68),'YXZ')
   movement[i].set(x,z,dx,dz)
  }
  return d<54
 }
 return {update,family,setShot(t){focusTime=t}}
}
