// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 8355f53578777104
// Frost comet — a fictional campus toy. No target acquisition or damage to
// people, animals, living trees or natural terrain. All effects belong to one session.
import {fracturePiece,shardSize,deflectPiece,blocksPiece,separateRubble} from './destructionDebris.js'
import * as T from './three.module.js'
const V=T.Vector3,{PI,cos,sin,abs,min,max,floor}=Math,up=new V(0,1,0)
const grey=new T.Color()
const profile=[[0,-.64],[.058,-.635],[.098,-.609],[.121,-.548],[.134,-.486],[.165,-.379],[.185,-.253],[.191,-.12],[.186,.023],[.166,.168],[.135,.288],[.09,.427],[.042,.57],[.014,.66],[0,.685]]
function cometShape(){
 const p=new T.CatmullRomCurve3(profile.map(([r,y])=>new V(r,y,0)))
 const hull=new T.LatheGeometry(p.getPoints(68).map(q=>new T.Vector2(max(0,q.x),q.y)),56)
 const tex=document.createElement('canvas');tex.width=512;tex.height=512
 const g=tex.getContext('2d')
 let seed=88
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<512;i++){
  const f=157+rand()*20
  g.fillStyle='rgb('+f+','+(f+8)+','+(f+14)+')';g.fillRect(0,i,512,1)
 }
 g.lineWidth=1
 for(let j of [152,345,350,406,430]){
  g.fillStyle='#475967';g.fillRect(0,j,512,1.5)
  g.fillStyle='#d4e3ea';g.fillRect(0,j+2,512,1)
 }
 for(let j=0;j<8;j++){
  g.fillStyle='rgba(39,63,74,.28)';g.fillRect(j*64,152,1,193)
  g.fillStyle='#37515d';g.fillRect(j*64+17,355,30,8)
  for(let k=0;k<3;k++){
   g.fillStyle='#c6f2ff';g.fillRect(j*64+22+k*8,357,4,4)
  }
  g.save();g.translate(j*64+32,244);g.scale(.97,.78);g.strokeStyle='#e2f6ff';g.lineWidth=2
  for(let k=0;k<6;k++){
   g.rotate(PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,19);g.moveTo(-5,10);g.lineTo(0,14);g.lineTo(5,10);g.stroke()
  }
  g.restore()
 }
 for(let k=0;k<3300;k++){
  const y=rand()**2*162
  g.fillStyle='rgba(245,253,255,'+(.06+rand()*.47)+')'
  g.fillRect(rand()*512,y,1+rand()*2,1+rand()*3)
 }
 const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const metal=new T.MeshStandardMaterial({color:0xdce7ef,metalness:.74,roughness:.294,envMapIntensity:2.1,map})
 const body=new T.Group();body.name='霜星 · 钢漆与冰纹'
 const skin=new T.Mesh(hull,metal);skin.castShadow=skin.receiveShadow=true;body.add(skin)
 const rim=new T.MeshStandardMaterial({color:0x546671,metalness:.86,roughness:.32,envMapIntensity:1.85})
 const glow=new T.MeshBasicMaterial({color:0xcbf6ff})
 for(const [y,r,s,m] of [[-.555,.12,.008,rim],[-.588,.11,.006,glow],[-.328,.176,.004,rim],[.237,.151,.003,glow]]){
  const ring=new T.Mesh(new T.TorusGeometry(r,s,8,56),m)
  ring.rotation.x=PI/2;ring.position.y=y;body.add(ring)
 }
 return body
}
const fireVS=`
 uniform float time;
 uniform float phase;
 varying vec2 fUV;
 varying float pulse;
 varying float radial;
 void main(){
  fUV=uv;
  float t=time*24.+phase;
  float k=uv.y;
  float w=sin(11.*k-t*1.35)+.48*sin(18.*k-t*.82);
  pulse=.75+.21*sin(t*1.59+k*7.)+.12*sin(t*3.11);
  vec3 p=position;
  p.xz*=1.+w*(.05+.19*k)+.12*sin(8.*uv.x*6.283+t-14.*k);
  radial=abs(dot(normalize(mat3(modelViewMatrix)*vec3(p.x+.00001,0.,p.z)),normalize((modelViewMatrix*vec4(p,1.)).xyz)));
  p.x+=k*k*.082*sin(12.*k-t);
  p.z+=k*.041*cos(t*.8-10.*k);
  p.y*=(1.06+.16*sin(t)+.08*sin(t*2.53));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const fireFS=`
 varying vec2 fUV;
 varying float pulse;
 varying float radial;
 uniform float time;
 uniform float phase;
 void main(){
  float v=fUV.y;
  float n=sin(6.283*7.*fUV.x-16.*v+4.*sin(v*20.-time*27.+phase));
  float heat=clamp((1.-v)*.63+.54*pow(radial,2.8)+.11*n+.10*pulse,0.,1.);
  vec3 c=mix(vec3(.97,.065,.002),vec3(1.0,.26,.008),smoothstep(.13,.58,heat));
  c=mix(c,vec3(1.,.73,.091),smoothstep(.57,.94,heat));
  c=mix(c,vec3(.88,.98,1.),smoothstep(.88,1.,heat)*smoothstep(.45,.92,radial));
  float detail=.59+.33*radial+.085*n+.074*pulse;
  gl_FragColor=vec4(c,(1.-smoothstep(.31+.13*n,1.,v))*detail);
  #include <colorspace_fragment>
 }`
function flame(t,i){
 const shape=[]
 for(let k=0;k<=28;k++){
  const t=k/28
  shape.push(new T.Vector2((.086+.052*sin(PI*t))*(1-t**1.05),-1.55*t))
 }
 const geo=new T.LatheGeometry(shape,24)
 const mat=new T.ShaderMaterial({uniforms:{time:t,phase:{value:5.37*i}},vertexShader:fireVS,fragmentShader:fireFS,side:T.DoubleSide,
  blending:T.NormalBlending,depthWrite:false,transparent:true})
 const plume=new T.Mesh(geo,mat)
 // Keep the coloured silhouette in daylight and a softer halo in darkness.
 const glowMat=mat.clone()
 glowMat.uniforms=mat.uniforms
 glowMat.side=T.FrontSide;glowMat.blending=T.AdditiveBlending
 glowMat.fragmentShader=fireFS.replace('gl_FragColor=vec4(c,','gl_FragColor=vec4(vec3(1.,.29,.032),.164*')
 const halo=new T.Mesh(geo,glowMat)
 halo.scale.set(1.48,1.04,1.48);halo.frustumCulled=false;halo.renderOrder=152
 plume.add(halo)
 plume.position.y=-.578;plume.frustumCulled=false;plume.renderOrder=153
 return plume
}
function spray(group){
 const N=1450,g=new T.BufferGeometry(),data=new Float32Array(4*N),rgb=new Float32Array(3*N),pos=new Float32Array(3*N)
 const speed=new Float32Array(3*N),ages=new Float32Array(N),life=new Float32Array(N),down=new Float32Array(N)
 let cursor=0,count=0
 for(const [key,a,k] of [['position',pos,3],['tint',rgb,3],['fx',data,4]])g.setAttribute(key,new T.BufferAttribute(a,k).setUsage(T.DynamicDrawUsage))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:false,uniforms:{height:{value:1080}},
  vertexShader:`
  attribute vec4 fx; attribute vec3 tint;
  varying vec4 col; varying float type;
  uniform float height;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp(fx.x*height/max(.05,-p.z),1.,210.);
   col=vec4(tint,fx.y); type=fx.z;
  }`,
  fragmentShader:`
  varying vec4 col; varying float type;
  void main(){
   vec2 d=gl_PointCoord-.5;
   float t=length(d)*2.;
   if(t>=1.||col.a<.002)discard;
   float alpha=type>1.5?pow(1.-t,1.65):type>.5?1.-smoothstep(.22,1.,t):1.-smoothstep(.46,.93,t);
   gl_FragColor=vec4(col.rgb,col.a*alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})
 const points=new T.Points(g,m);points.visible=false;points.frustumCulled=false;points.renderOrder=156;group.add(points)
 function add(p,x,y,z,color,size,ttl,gravity=4,type=0,a=1){
  const i=cursor++%N,k=i*3,j=i*4
  pos[k]=p.x;pos[k+1]=p.y;pos[k+2]=p.z
  speed[k]=x;speed[k+1]=y;speed[k+2]=z
  ages[i]=ttl;life[i]=ttl;down[i]=gravity
  grey.setHex(color).toArray(rgb,k)
  data[j]=size;data[j+1]=a;data[j+2]=type;data[j+3]=a
 }
 function tick(dt,height){
  m.uniforms.height.value=height;count=0
  for(let i=0;i<N;i++){
   if(ages[i]<=0)continue
   const k=3*i,j=4*i
   ages[i]-=dt
   if(ages[i]<=0){data[j+1]=0;continue}
   count++
   speed[k+1]-=down[i]*dt
   for(let n=0;n<3;n++)pos[k+n]+=speed[k+n]*dt
   data[j+1]=data[j+3]*min(1,ages[i]/life[i]*1.65)
   if(data[j+2]===2)data[j]*=1+dt*.95
  }
  points.visible=count>0
  if(count)for(const a of Object.values(g.attributes))a.needsUpdate=true
 }
 return {add,tick,reset(){ages.fill(0);data.fill(0);points.visible=false;count=cursor=0},get count(){return count}}
}
function fragments(group,world,touchPlayer=()=>true){
 const colors={concrete:[0xb8ac96,0x878475,0xcec2ab],brick:[0xa56850,0x8a5c4c,0xbc7453],glass:[0x99d6e4,0xcee9ef],metal:[0x65717a,0x808486],wood:[0x8d6039,0x967347],
  fabric:[0x576f81,0x5b6a86],plastic:[0x98a9ac,0xd1d6d8],ceramic:[0xdad5c2,0xb9b7a8]}
 const banks=[]
 for(let [k,palette] of Object.entries(colors))for(let i=0;i<3;i++){
  const {material,geometry}=fracturePiece(k,i)
  const m=new T.InstancedMesh(geometry,material,128)
  m.castShadow=k!=='glass';m.receiveShadow=true;m.visible=false;m.frustumCulled=false;m.count=0;m.name='碎片 · '+k
  // setColorAt would otherwise request a new shader variant only at
  // first impact, after the scene's two warm-up passes have finished.
  m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3)
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  geometry.computeBoundingBox()
  const drop=-geometry.boundingBox.min.y
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);banks.push({k,m,palette,drop})
 }
 const variants=Object.fromEntries(Object.keys(colors).map(k=>[k,banks.filter(a=>a.k===k)]))
 const N=192,all=Array.from({length:N},()=>({live:false,p:new V(),last:new V(),v:new V(),w:new V(),rot:new T.Euler(),s:new V()}))
 let cursor=0,count=0,moving=0,dirty=false
 const shape=new T.Object3D(),a=new V(),b=new V(),downward=new V(0,-1,0)
 function support(row){
  const {p}=row
  const y=world.ground(p.x,p.z,p.y)
  row.land=y>p.y+.28?0:y
  if(row.large&&p.y>row.land+.12){
   const surface=world.cast(a.copy(p).setY(p.y+.027),b.copy(p).setY(row.land-.046),.009,'roof')
   if(surface&&surface.point.y<p.y+.031)row.land=max(row.land,surface.point.y-.009)
  }
  if(row.desk&&world.inside?.cast&&p.y>row.land){
   // The walking floor deliberately ignores desktops and shelves.
   // A small loose prop can come to rest on those non-walkable faces.
   const pad=.002,tip=a.copy(p).setY(p.y+.027)
   const face=world.inside.cast(tip,downward,pad,tip.y-row.land+pad,'solid')
   if(face?.normal.y>.72&&face.point.y<=p.y+.013)row.land=max(row.land,face.point.y-pad)
  }
  row.revision=world.revision;row.cutCount=world.cuts.length
 }
 function spawn(cut,q){
  const kScale=cut.scale||1,count=max(4+(cut.detached?.length||0),Math.round([12,23,34][q]*kScale)),random=Math.random
  for(let i=0;i<count;i++){
   const row=all[cursor++%N],large=i<4&&kScale>.44
   // Use a few slots from the same pool for detached fixtures. They
   // fall at their own location instead of bursting from the wall centre.
   const t=i-4,group=cut.detached
   const part=group&&t>=0&&t<group.length*(cut.fixture||cut.assembly||cut.parked?1:2)?group[t%group.length]:null
   const type=part?.material||cut.material,k=type in colors?type:'concrete'
   const bank=variants[k][i%3]
   const R=kScale*((large?.206:.06)+random()*(large?.206:.109)),angle=random()*2*PI
   const {p,v,w,s,rot}=row
   p.copy(cut.center).addScaledVector(cut.u,cos(angle)*random()*1.05*kScale).addScaledVector(cut.v,sin(angle)*random()*kScale).addScaledVector(cut.n,(.22+random()*.27)*kScale)
   v.copy(cut.n).multiplyScalar(random()*2.6+1.34).addScaledVector(cut.u,random()*3.2-1.6);v.y+=random()*2.7-.54
   if(part){
    p.set(part.x,part.y,part.z).addScaledVector(cut.u,(random()-.5)*(part.source?.044:.24))
    v.multiplyScalar(.21);v.y=-.25-random()*.47
   }
   w.set(random()*11-5,random()*8-4,random()*10-5)
   rot.set(random()*PI,random()*PI,random()*PI)
   s.set(R,R*(k==='glass'?.07:k==='metal'?.28:.42+random()*.42),R*(.71+random()*.4))
   shardSize(s,R,k,part,rot,i<4)
   Object.assign(row,{bank,desk:!!part?.desk,sleep:false,live:true,delay:0,ttl:(large?27:7)+random()*6,index:i,
    r:max(.018,s.y*.69),col:part?.color??bank.palette[i%bank.palette.length],steps:0,large:large||!part?.desk&&part?.length>.208})
   row.last.copy(p)
   support(row)
  }
  dirty=true
 }
 function tick(dt,eye){
  if(!dirty&&!count)return
  count=moving=0
  for(const {m} of banks)m.count=0
  for(const row of all)if(row.live){
   if((row.ttl-=dt)<=0){row.live=false;continue}
   const {p,v,w,rot,r,bank:{m},s}=row
   if(row.revision!==world.revision){
    // An impact can remove the roof, desktop or deck under resting pieces.
    // Only revisit fragments in a changed area, even under sustained fire.
    let nearby=false
    for(let i=row.cutCount;i<world.cuts.length;i++){
     if(world.cuts[i].center.distanceToSquared(p)<19){nearby=true;break}
    }
    row.revision=world.revision;row.cutCount=world.cuts.length
    if(nearby){
     const before=row.land
     support(row)
     if(row.sleep&&row.land<before-.045){
      row.sleep=false;row.steps=0;row.last.copy(p);v.set(0,-.126,0)
     }
    }
   }
   if(!row.sleep){
    moving++;row.delay+=dt
    if(row.delay>=.067||p.distanceToSquared(eye)<110**2){
     let left=row.delay;row.delay=0
     while(left>1e-6&&!row.sleep){
      const h=min(left,1/72);left-=h;v.y-=10.3*h
      b.copy(p).addScaledVector(v,h)
      const sweep=row.large&&(++row.steps%3===0||b.y<=row.land+r)
      if(sweep)separateRubble(row,b,all)
      const near=row.large&&touchPlayer()&&deflectPiece(row,b,world.pedestrian,h)
      if(sweep||near){
       // Sweep the whole interval, including skipped substeps and the
       // player's deflection. The intended end point never skips a wall.
       const obstacle=world.cast(row.last,b,.018,'solid')
       if(obstacle&&obstacle.distance>.0001&&v.dot(obstacle.normal)<-.1){
        if(obstacle.normal.y>.72&&v.y<0){
         row.land=obstacle.point.y-.018
         b.y=row.land+min(.012,r*.67)
        }else{
         b.copy(obstacle.point).addScaledVector(obstacle.normal,.006)
         v.reflect(obstacle.normal).multiplyScalar(.44)
        }
       }
       const y=world.ground(b.x,b.z,p.y)
       if(y<p.y+.18&&y>row.land)row.land=y
       else if(y<row.land-.05&&b.y<row.land+r+.23){
        // Keep only a real horizontal support at the new horizontal position.
        const top=world.cast(a.copy(b).setY(row.land+.122),shape.position.copy(b).setY(y-.032),.009,'roof')
        row.land=top?max(y,top.point.y-.009):y
       }
       row.last.copy(b)
      }
      p.copy(b)
      rot.x+=w.x*h;rot.y+=w.y*h;rot.z+=w.z*h
      // The initial support belongs to the launch point. Small chips
      // can cross an opening during flight without a swept collision.
      if(!row.large&&p.y<=row.land+r&&v.y<=0)support(row)
      if(p.y<row.land+r&&v.y<=0){
       p.y=row.land+r;v.y*=-.174;v.x*=.58;v.z*=.58;w.multiplyScalar(.53)
       row.last.copy(p);row.steps=0
       rot.x=Math.atan2(sin(rot.x),cos(rot.x))*.34
       rot.z=Math.atan2(sin(rot.z),cos(rot.z))*.34
       if(v.y<.49&&!near){row.sleep=true;rot.x=0;rot.z=0;p.y=row.land+s.y*row.bank.drop}
      }
     }
    }
   }
   if(m.count>=m.instanceMatrix.count)continue
   shape.position.copy(p);shape.rotation.copy(rot);shape.scale.copy(s).multiplyScalar(min(1,row.ttl*1.5))
   if(row.sleep)shape.position.y=row.land+shape.scale.y*row.bank.drop
   shape.updateMatrix()
   m.setColorAt(m.count,grey.setHex(row.col));m.setMatrixAt(m.count++,shape.matrix);count++
  }
  for(const {m} of banks){
   m.visible=!!m.count
   if(m.visible){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
  }
  dirty=false
 }
 function blocks(x,y,z,r,h=1.65,from=null){
  if(!count)return false
  return all.some(b=>blocksPiece(b,x,y,z,r,h,from))
 }
 return {spawn,tick,blocks,get count(){return count},get moving(){return moving},reset(){for(const s of all)s.live=false;dirty=true;tick(0,new V());cursor=0}}
}
export function createSnow({scene,world,damage,aircraft,camera,renderer,unlocked,controls,kit,onFoot=()=>false}){
 const group=new T.Group();group.name='霜星 · 本次游玩';scene.add(group)
 const clock={value:0},body=cometShape(),dust=spray(group),chunks=fragments(group,world,()=>!controls.flying&&!aircraft.active&&!controls.photo)
 const stock=[],rings=[]
 let count=0,remaining=0,shots=0,hits=0,last=null,held=false,quality=2,enabled=true,detail=2,extra=false
 const tail=new V(),front=new V(),v=new V(),pt=new V(),random=Math.random
 for(let i=0;i<10;i++){
  const model=body.clone();model.add(flame(clock,i))
  group.add(model);model.visible=false
  stock.push({model,dir:new V(),ttl:0,trail:0})
 }
 const ringGeo=new T.RingGeometry(.92,1,64),ice=new T.CircleGeometry(1,42)
 const frost=document.createElement('canvas');frost.width=frost.height=192
 const ctx=frost.getContext('2d'),pixels=ctx.createImageData(192,192)
 for(let y=0,k=0;y<192;y++)for(let x=0;x<192;x++,k+=4){
  const dx=(x-96)/96,dy=(y-96)/96,d=Math.hypot(dx,dy),theta=Math.atan2(dy,dx)
  const edge=.82+.039*sin(theta*11)+.063*sin(theta*7)+.029*cos(theta*21)
  pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=255
  pixels.data[k+3]=255*max(0,min(1,(edge-d)*2.5))*(.36+.64*random())
 }
 ctx.putImageData(pixels,0,0)
 const iceMap=new T.CanvasTexture(frost)
 for(let i=0;i<12;i++){
  let m=new T.Mesh(ice,new T.MeshBasicMaterial({color:0xdbf5ff,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  m.rotation.x=-PI/2;group.add(m);m.visible=false;rings.push({m,t:0})
 }
 const launchPos=new V(),cone=new V()
 function fire(){
  const hand=onFoot()
  if(!unlocked()||!(aircraft.active||hand)||controls.paused||remaining>0||!enabled||aircraft.active&&aircraft.stats.hit)return false
  const s=stock.find(s=>s.ttl<=0)
  if(!s)return false
  s.hand=hand;s.fresh=hand
  const p=launchPos
  if(hand){
   camera.getWorldDirection(s.dir)
   p.copy(controls.player);p.y+=1.568-controls.crouch*.58
   // Third person looks past the shoulder. The first swept segment starts
   // at the player, even when the camera is behind a wall or a table.
   if(controls.third){
    const end=cone.copy(camera.position).addScaledVector(s.dir,36)
    const contact=world.cast(camera.position,end,.024,'camera')
    const target=contact&&contact.distance>camera.position.distanceTo(p)+.17?contact.point:end
    s.dir.subVectors(target,p).normalize()
   }
  }else{s.dir.copy(aircraft.direction).normalize();p.copy(aircraft.muzzle)}
  s.model.scale.setScalar(hand?.31:1)
  s.model.position.copy(p);s.model.quaternion.setFromUnitVectors(up,s.dir);s.model.visible=true
  s.speed=hand?18:73+Math.max(0,aircraft.speed)*.73
  s.ttl=hand?2.6:4.3;s.trail=.04;remaining=hand?.43:.34;shots++;count++
  for(let i=0;i<8;i++)dust.add(p,random()*2-1,random()*2,random()*2-1,0xffdc82,.093,.13+random()*.15,0,1)
  return true
 }
 function impact(hit){
  const p=hit.point,n=hit.normal,kind=hit.type
  const cut=damage.breakAt(hit)
  if(cut)chunks.spawn(cut,detail)
  last={position:p.toArray(),type:kind,building:hit.owner?.b.id,cut:cut?.id,material:cut?.material||hit.material}
  hits++
  const wet=kind==='water',leaves=kind==='tree'
  if(leaves)kit.airspeed.snowTouch.value.set(p.x,p.z,kit.airspeed.phase.value,1)
  const size=[22,49,84][quality]
  const a=p.clone().addScaledVector(n,.13)
  for(let i=0;i<size;i++){
   const mag=1.6+random()*4.7
   v.set(random()*2-1,random()*1.9-.65,random()*2-1).normalize().addScaledVector(n,.91).multiplyScalar(mag)
   if(wet)v.y=abs(v.y*.59)
   const leaf=leaves&&i%3===0
   dust.add(a,v.x,v.y,v.z,leaf?0x739647:wet?0x8fe4ff:i%3?0xe5faff:0x9bcfea,.027+random()*.091,.34+random()*.98,leaf?3:7,0)
  }
  for(let i=0;i<(cut?size*.36:size*.13);i++){
   const smoke=cut&&hit.material!=='glass'
   dust.add(a,random()*2.8-1.4,random()*(smoke?2.8:1.46),random()*2.8-1.4,smoke?0xc4af96:0xcbe9f4,.36+random()*1.51,.34+random()*1.31,.49,2,.551)
  }
  dust.add(a,0,0,0,0xfff1da,cut?1.48:.63,.115,0,2,.82)
  if(wet||kind==='ground'){
   const rec=rings[hits%rings.length];rec.t=wet?2.1:5.6;rec.wet=wet;rec.m.geometry=wet?ringGeo:ice
   rec.m.material.map=wet?null:iceMap;rec.m.material.needsUpdate=true
   rec.m.position.copy(p);rec.m.position.y=max(.056,p.y-.081)
   rec.m.visible=true
  }
 }
 function update(dt){
  clock.value+=dt;remaining=max(0,remaining-dt)
  const burstsBefore=hits
  if(held)fire()
  for(const s of stock){
   if(s.ttl<=0)continue
   const {model,dir}=s
   const size=s.hand?.31:1
   front.copy(model.position).addScaledVector(dir,s.fresh?0:.64*size)
   pt.copy(model.position).addScaledVector(dir,.64*size+s.speed*dt)
   s.fresh=false
   const h=world.cast(front,pt,.092*size,'snow')
   s.ttl-=dt
   const [x,z,X,Z]=world.base.bounds
   if(h||s.ttl<=0||pt.x<x-42||pt.z<z-42||pt.x>X+42||pt.z>Z+42){
    model.visible=false;s.ttl=0;count--
    if(h)impact(h)
    continue
   }
   model.position.addScaledVector(dir,s.speed*dt)
   tail.copy(model.position).addScaledVector(dir,-.64*size)
   s.trail+=dt
   while(s.trail>0){
    pt.copy(tail).addScaledVector(dir,-min(3.3,s.trail*s.speed))
    s.trail-=[.019,.012,.007][quality]
    dust.add(pt,random()-.5,1+random(),random()-.5,random()<.51?0xffb131:0xffe38a,.038+random()*.047,.088+random()*.18,5,1)
    dust.add(pt,random()-.5,.6+random(),random()-.5,0xafc7cb,.162+random()*.17,.21+random()*.33,-.47,2,.315)
   }
  }
  for(const s of rings)if(s.t>0){
   s.t-=dt;s.m.visible=s.t>0;s.m.material.opacity=min(.46,s.t*.41)
   const k=s.wet?.14+(2.1-s.t)*1.6:1.08
   s.m.scale.set(k,k*(s.wet?1:.68),1)
  }
  const bursts=hits!==burstsBefore
  if(count||dust.count||bursts||extra) dust.tick(dt,renderer.domElement.height)
  extra=false
  // spawn() marks the pool dirty. The first tick can precede count > 0,
  // including when several local surface hits share the same update.
  chunks.tick(dt,camera.position)
 }
 function reset(){
  for(const s of stock){s.ttl=0;s.model.visible=false}
  for(const s of rings){s.t=0;s.m.visible=false}
  kit.airspeed.snowTouch.value.w=0
  dust.reset();chunks.reset();held=extra=false;count=remaining=shots=hits=0;last=null
 }
 return {group,fire,reset,update,stock,chunks,
  spray(...args){if(enabled&&unlocked()){dust.add(...args);extra=true}},
  press(v){held=!!v&&!!unlocked()&&(aircraft.active||onFoot());if(held)fire()},
  get enabled(){return enabled&&unlocked()},set enabled(b){enabled=!!b;if(!enabled)held=false},
  get remaining(){return remaining},setFX(n){quality=n},setDebris(n){detail=n},
  get stats(){return {shots,hits,last,active:count,fragments:chunks.count,awake:chunks.moving,particles:dust.count}}}
}
