// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 72bc8549b76125f3
// Landscape details surveyed from the university's campus galleries.
// Local dimensions, individual planting positions and colours are approximate.
import {woodland} from './woodland.js'
import {willowFrame} from './willow.js'
import {leafLight} from './grove.js'
import * as T from './three.module.js'
import {gatePoint,angle,polygon,limits,tex} from './kit.js'
const {PI,cos,sin,sqrt,floor,hypot,min,max}=Math,TAU=PI*2
function generator(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
// A closed layer deep inside the hedge and small bent sprays only near the
// viewer. Both use the *same* specimens from tools/sprays.py; change the
// hue at instance level for red tip, golden privet and dark undergrowth.
const hedgeKit=new WeakMap()
export function layeredHedge(kit){
 if(hedgeKit.has(kit))return hedgeKit.get(kit)
 const img=typeof document==='undefined'?()=>null:tex
 const random=generator(58122)
 const core=new T.SphereGeometry(1,12,7),coarse=new T.SphereGeometry(1,6,4)
 for(let mesh of [core,coarse]){
  const p=mesh.attributes.position,uv=mesh.attributes.uv
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const r=1+.061*sin(7*x+5*z+13*y)+.031*cos(z*21+x*12)
   p.setXYZ(i,.91*r*x,.895*y*(1-y*y*.169)+.02,.91*r*z)
   uv.setXY(i,uv.getX(i)*1.72,uv.getY(i)*.735)
  }
  mesh.computeVertexNormals()
 }
 core.farShell=coarse;core.userData.distScale=.422
 const sprays=[],uv=[],ix=[],normal=[]
 for(let j=0;j<52;j++){
  const theta=2.39996323*j,up=-.365+1.36*(j+.54)/52
  const R=sqrt(1-up*up),r=.698+random()*.171
  const x=R*cos(theta),z=R*sin(theta),n=new T.Vector3(x,up,z)
  const root=new T.Vector3(x*r,up*r*.893,z*r)
  const dir=n.clone().add(new T.Vector3(random()*.68-.34,.323+random()*.43,random()*.71-.355)).normalize()
  const side=new T.Vector3(-dir.z,0,dir.x).normalize().applyAxisAngle(dir,(random()-.5)*1.794)
  const l=.302+random()*.253,w=l*(.896+.195*random())
  const m=sprays.length/3,k=Math.floor(4*random())
  for(let row=0;row<=2;row++)for(let a of [0,1]){
   const t=row*.5
   const p=root.clone().addScaledVector(dir,l*t).addScaledVector(side,(a-.5)*w)
   p.y+=l*.144*sin(t*PI)
   sprays.push(p.x,p.y,p.z)
   normal.push(n.x,n.y,n.z)
   uv.push((k%2+.015+a*.97)*.5,((k<2?1:0)+.016+t*.968)*.5)
  }
  ix.push(m,m+1,m+2,m+2,m+1,m+3,m+2,m+3,m+4,m+4,m+3,m+5)
 }
 const g=new T.BufferGeometry()
 for(let [k,v,s] of [['position',sprays,3],['uv',uv,2],['normal',normal,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,s))
 g.setIndex(ix);g.userData.blades=true
 function surface(inner,continuous=false){
  const m=new T.MeshLambertMaterial({map:img(inner?'privet.webp':'camphor.webp',true),side:inner?T.FrontSide:T.DoubleSide,alphaTest:inner?0:.309})
  m.name=inner?'绿篱 · 内膛':'绿篱 · 新梢'
  leafLight(m,kit,'shrub')
  const source=m.onBeforeCompile
  m.onBeforeCompile=(s,r)=>{
   source.call(m,s,r)
   if(inner){
    // A spherical UV fan pinches at its poles, right at eye level. Project
    // the dense bed along all three local axes instead. UVs move with vertices.
    const decl='varying vec3 leafUVW,leafBlend;\n'
    s.vertexShader=decl+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     leafUVW=position*.418+.55+.011*instanceMatrix[3].xyz;
     leafBlend=abs(normal);
    `)
    s.fragmentShader=decl+s.fragmentShader.replace('#include <map_fragment>',`
     vec3 w=pow(leafBlend,vec3(7.));
     w/=max(dot(w,vec3(1.)),.00001);
     vec3 a=texture2D(map,leafUVW.zy).rgb;
     vec3 b=texture2D(map,leafUVW.xz).rgb;
     ${continuous?`
     // An isolated hole in the source foliage repeats as a square grid
     // on a broad cut surface. Bring through the underlying second layer.
     vec2 under=mat2(.6428,.7660,-.7660,.6428)*leafUVW.xz*1.18;
     vec3 lower=texture2D(map,under+vec2(.143,.317)).rgb;
     float open=1.-smoothstep(.017,.064,dot(b,vec3(.22,.706,.074)));
     b=mix(b,max(b,lower*.731),open);
     `:''}
     vec3 c=texture2D(map,leafUVW.xy).rgb;
     diffuseColor.rgb*=w.x*a+w.y*b+w.z*c;
    `)
   }
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    #if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)
     vec3 origColor=diffuseColor.rgb/max(vColor.rgb,vec3(.0001));
     float value=dot(origColor,vec3(.22,.719,.061));
     float vein=smoothstep(.05,.429,value);
     float exposed=smoothstep(-.317,.92,upperShoot.x);
     vec3 tone=mix(vColor.rgb,vec3(.43,.323,.122),.057*vein);
     tone=mix(tone,vec3(dot(tone,vec3(.274,.649,.077))),.11);
     diffuseColor.rgb=tone*value*${inner?'3.539':'5.217'}*(.61+.456*exposed);
     diffuseColor.rgb+=origColor*vec3(.062,.091,.051)*step(tone.r,tone.g)*exposed;
    #endif
   `)
  }
  m.customProgramCacheKey=()=>continuous?'privet-layers':inner?'privet-closed':'privet-open'
  return m
 }
 const result={base:core,accent:g,body:surface(true),leaves:surface(false),swept:surface(true,true)}
 hedgeKit.set(kit,result)
 return result
}
// The circle in the site plan is a planted traffic island. Keep the
// original road centrelines for routing. The three asphalt approaches
// meet a single, lighter paved court in the overhead view (ARCH11).
function zhilianIsland(kit,map){
 const ring=map.roads.find(o=>o.id==='HX-RING')
 if(!ring)return
 const {batch,box,cyl,obstacles,detail}=kit
 const [a,b]=[ring.points[0],ring.points[ring.points.length/2|0]]
 const X=(a[0]+b[0])*.5,Z=(a[1]+b[1])*.5
 const {base,accent,swept:body,leaves}=layeredHedge(kit)
 const r=generator(802615)
 const at=(theta,d)=>[X+d*cos(theta),Z+d*sin(theta)]
 function loft(n,m,point){
  const pos=[],uv=[],ix=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const [angle,radius,y]=point(i/n,j)
   const k=pos.length/3
   pos.push(cos(angle)*radius,y,sin(angle)*radius)
   uv.push(angle*radius*.317,radius*.385)
   if(j<m&&i<n)ix.push(k,k+m+1,k+1,k+1,k+m+1,k+m+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  return g
 }
 function trim(material,profile,tint=null){
  const g=loft(192,profile.length-1,(u,j)=>[u*TAU,...profile[j]])
  batch(g,material,X,0,Z,1,1,1,0,tint,'noshadow')
 }
 trim('pave',[[17.953,.042],[25.421,.042],[25.421,-.073]],new T.Color(1.182,1.374,1.572))
 trim('granite',[[24.987,.049],[25.386,.049],[25.413,.024]])
 trim('basalt',[[18.106,.05],[18.197,.05],[18.264,.047]])
 trim('stone',[[17.786,.025],[17.789,.189],[17.81,.215],[18.081,.215],[18.109,.191],[18.109,.042]],0xfff5e5)
 cyl('earth',X,.045,Z,17.811,17.811,.192,128)
 detail(true)
 for(let [n,width,d]of [[132,.309,17.957],[180,.375,25.191]]){
  for(let i=0;i<n;i++){
   const theta=TAU*(i+.19)/n,[x,z]=at(theta,d)
   box(0x776e65,x,d<20?.216:.051,z,width,.005,.012,-theta)
  }
 }
 detail(false)
 // Rounded radial hedging. Approximate the colour changes and clockwise
 // tips visible in the exposed part of ARCH11. No tall trees in the hub.
 // Only three swept meshes are needed for the whole rosette.
 const count=15,angle=TAU/count
 const colors=[0x663843,0x4c763f,0x82983a,0x3f5b42,0x668341]
 const profiles=[[0,.172],[.048,.43],[.108,.484],[.251,.512],[.485,.527],[.716,.516],[.895,.486],[.951,.439],[1,.168]]
 const edge=(u,p)=>1.053+angle*(p-.5)-u*(.478+.19*u)+sin(u*PI*2)*.037
 const radius=u=>3.127+u*13.445
 const lift=t=>.211*(1-t)**2
 function rosette(size){
  return loft(profiles.length-1,size,(f,j)=>{
   const u=j/size,[w,h]=profiles[Math.round(f*(profiles.length-1))]
   const d=radius(u),crease=.124/d
   const curve=edge(u,w)+crease*(1-2*w)
   const end=j===0||j===size
   const y=end?.162:h+lift(u)+.048*(r()-.51)+.025*sin(u*23+f*5)
   return [curve,d,y]
  })
 }
 const band=rosette(32)
 band.farShell=rosette(11);band.userData.distScale=.543
 // Shallow leaf sprays carry the nearby texture and respond to gusts.
 // Reuse the upper shoots only, so the underside costs no fill rate.
 const sprig=accent.clone()
 sprig.setIndex(Array.from(accent.index.array.subarray(39*12)))
 sprig.userData.blades=true;sprig.userData.limit=52
 const shoot=(theta,d,h,color,size)=>{
  const [x,z]=at(theta,d)
  batch(sprig,leaves,x,h-size*.47,z,size,size*.648,size,r()*TAU,color)
 }
 for(let p=0;p<count;p++){
  const tint=colors[p%colors.length],h=[1.085,.966,1.026,.993,1.034][p%5]
  batch(band,body,X,0,Z,1,h,1,-p*angle,tint)
  detail(true)
  for(let i=0;i<23;i++){
   const u=(i+.08+r()*.824)/23,d=radius(u),n=Math.round((d*angle-.14)/.559)
   for(let j=0;j<n;j++){
    const f=(j+.123+r()*.754)/n,theta=edge(u,f)+angle*p
    const y=h*(.467+lift(u)+.06*sin(PI*f)+.018*sin(u*29+p))
    shoot(theta,d,y,tint,.318+r()*.219)
   }
  }
  detail(false)
 }
 // Two narrow darker bands separate the centre, lobes and outside rim.
 for(const [d,w,y,h,tint] of [[2.982,.179,.411,.462,0x395335],[16.638,.229,.294,.312,0x354c2b],[17.182,.543,.263,.389,0x526b36]]){
  const n=Math.ceil(TAU*d/(w*1.066))
  for(let j=0;j<n;j++){
   const theta=TAU*j/n,[x,z]=at(theta,d+.061*(r()-.5))
   const scale=.897+r()*.204
   batch(base,body,x,y,z,w,h*scale,w*.928,-theta,tint)
   detail(true)
   if(d>17)batch(accent,leaves,x,y,z,w*.893,h*scale,w*.912,-theta,tint)
   else shoot(theta,d,y+.718*h*scale,tint,.322)
   detail(false)
  }
 }
 for(let i=0;i<58;i++){
  const theta=i*2.399963229,d=2.521*sqrt(i/57),[x,z]=at(theta,d)
  let h=.932-.259*(d/2.521)**2+.071*r(),tint=i%3===0?0x71934c:0x648844
  batch(base,body,x,.374,z,.564,h,.596,theta,tint)
  detail(true)
  batch(accent,leaves,x,.363,z,.54,h*.904,.51,theta,tint)
  detail(false)
 }
 obstacles.push({x:X,z:Z,r:18.095,ymax:1.093})
}
export function garden(kit,map,env){
 zhilianIsland(kit,map)
 const {inBlock,inRoad,clear,reserve,ao,keepOpen}=env
 const {box,batch,cyl,obstacles,detail,label}=kit,r=generator(22351)
 const stone=0xabaaa6,ash=0xb9b5ae,iron=0x354045
 const quad=new T.PlaneGeometry().rotateX(-PI/2)
 const {base:cap,accent:clump,body,leaves:blade}=layeredHedge(kit)
 function hedge(x,y,z,w,h,d,a,k){
  batch(cap,body,x,y,z,w,h,d,a,k)
  detail(true)
  batch(clump,blade,x,y,z,w,h,d,a,k)
  detail(false)
 }
 function round(x,z,r,crown=0,y=0){
   reserve(x,z,r)
   obstacles.push(crown?{x,z,r,kind:'tree',crown,ymin:y-.14,ymax:y+.74*crown,species:'willow'}:{x,z,r})
 }
 function local(k,u,y,v,w,h,d){const [x,z]=gatePoint(u,v);box(k,x,y,z,w,h,d,angle)}
 for(let side of [-1,1]){
  // Stacked folds of the retracted pedestrian barrier keep the passages clear.
  for(let c of [3.3,11.28]){
   const u=c*side
   const [x,z]=gatePoint(u,1.96)
   local(0x242928,u,.94,1.96,1.91,.79,.57)
   for(let i=-4;i<=4;i++)local(0x3c403f,u+i*.217,.96,1.96,.074,.955,.64)
   for(let i of [-1,1]){
    local(iron,u+i*.97,.978,1.96,.21,1.02,.724)
    local(0xb99454,u+i*.97,1.293,1.96,.221,.071,.743)
    round(...gatePoint(u+i*.51,1.96),.53)
   }
  }
 }
 // Inlaid stormwater gutters and slotted iron grates at the perimeter of the forecourt.
 detail(true)
 for(let i of [-1,1]){
  local(0x5c5c5b,i*16.55,.046,20,.16,.014,25.9)
  for(let n=0;n<245;n++)local(0x333836,i*16.55,.057,7.13+n*.105,.143,.012,.031)
 }
 detail(false)
 // Shuren Lake. Both inscriptions are redrawn from strokes in tools/Tablet.cs.
 const hw=2.52,h=1.27,d=.60,rock=new T.BoxGeometry(hw,h,d,58,29,12),pos=rock.attributes.position
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  if(rock.attributes.normal.getZ(i)<.98){
   let uv=rock.attributes.uv;uv.setXY(i,uv.getX(i)*.19,uv.getY(i)*.69+.15)
  }
  let corner=Math.pow(Math.abs(x)/(hw*.5),4)*Math.pow(Math.abs(y)/(h*.5),4)
  let edge=max(Math.abs(x)/(hw*.5),Math.abs(y)/(h*.5))
  let n=sin(19*x+8*z-16*y)*sin(31*x+7*z+22*y)+.44*cos(79*x+22*z+17*y)
  let noise=.008*sin(8*x+5*z+2*y)+.009*n
  let rim=Math.pow(edge,14)
  x+=x*(-.078*corner-.041*y)+noise*rim
  y+=y*(-.107*corner+noise*rim)
  z+=noise*(.035+.57*rim)+z*(-.142*corner)-rim*(.041+.018*n+.009*cos(x*14+y*33+z*11))
  pos.setXYZ(i,x,y,z)
 }
 rock.computeVertexNormals()
 const px=23.1,pz=-21.76,A=-.786
 const face=new T.MeshStandardMaterial({roughness:.89,color:0xfffaf5})
 if(typeof document!=='undefined'&&document.createElementNS){
  face.map=tex('tablet.png',true);face.bumpMap=face.map;face.bumpScale=.004
 }
 face.name='树人湖校名石'
 const m=new T.Mesh(rock,kit.shade(face))
 m.position.set(px,.598,pz);m.rotation.y=A
 kit.add(m)

 for(let j=-2;j<=2;j++)round(px+j*.466*cos(A),pz-j*.466*sin(A),.39)
 ao(px,pz,3.7,1.43,.059,A)
 // The IEC5 forecourt is laid out in eastgarden.js.
 // Floating spring beds, modelled in the same lake as the school's photographs.
 // Every raft shares one geometrical row of tulips, with six colourways.
 const beds=[[-82,554,17,.108],[-87.7,568.5,13,.021],[-90.3,571.6,10,.059],[-62.3,574.8,9,.58]]
 const lilySeed=generator(6158),pads=[]
 const bud=generator(8718),style=generator(73961)
 const tones=[0xe95e9c,0xd72d78,0xffc610,0xf276b3,0xd33984,0xac265c,0xffdf16,0xfcb010,0xf3a3c4,0xe63830]
 const pond=map.water.find(w=>w.id==='NS-LAKE')
 for(let [x,z,length,a] of beds){
  box(0x23596b,x,.033,z,length,.092,2.322,a)
  box('earth',x,.081,z,length-.077,.033,2.24,a)
  for(let side of [-1,1]){
   const t=1.141*side
   box(0x246d83,x+t*sin(a),.079,z+t*cos(a),length,.061,.061,a)
  }
  // Keep the rows in uneven colour belts, with green gaps between rafts.
  detail(true)
  for(let j=0;j<length*4;j++)for(let n=-3;n<=3;n++){
   const u=-length/2+.121+j*.25,v=n*.298+r()*.137,y=.383+r()*.256
   const spin=r()*TAU,hue=r(),a1=r()*TAU
   const sweep=cos(n*.357+.9)+.81*sin(j*.51)
   const hot=x===-82 ? Math.abs(j-8+sweep)<1.6+style()*1.21 :
      cos(j*.27-.19*n)*.514+sin(n*.7+.81*j)*.321+(style()-.5)*.62>.212
   for(let k=0;k<2;k++){
    const p=u+(k?.087:-.046)+.044*bud(),q=v+(k?.033:-.077)+bud()*.062
    const c=hue>.57?0x477b41:bud()>.4?0x598955:0x386b46
     const yellow=hot?style()>.18:style()<(x===-82?.024:.09)
     const group=yellow?[2,6,7][floor(style()*3)]:style()>.96&&x!==-82?9:[0,0,1,3,4,5,8][floor(style()*7)]
    kit.flowers?.lake?.(x+p*cos(a)+q*sin(a),z-p*sin(a)+q*cos(a),k?y*.57+.113+.153*bud():y,
      k?spin:a1,c,tones[group],.658+.478*bud(),floor(style()*3))
   }
  }
  detail(false)
  for(let j=0;j<139;j++){
   const q=lilySeed,u=(q()-.5)*length,v=(q()>.5?1:-1)*(1.475+q()**1.69*2.07)
   const X=x+u*cos(a)+v*sin(a),Z=z-u*sin(a)+v*cos(a)
   if(!polygon(pond.poly,X,Z)||beds.some(([b,c,d,e])=>Math.abs((X-b)*cos(e)-(Z-c)*sin(e))<d/2+.26&&Math.abs((X-b)*sin(e)+(Z-c)*cos(e))<1.406))continue
   const h=.084+q()*.134
   if(pads.some(([a,b,w])=>hypot(X-a,Z-b)<(w+h)*.953))continue
   pads.push([X,Z,h])
   const c=[0x5b863e,0x466d48,0x54793c,0x789643,0x3a6943][Math.floor(q()*5)]
   const tint=h>.117&&q()>.873?(q()<.4?0xe47595:0xffdee0):null
   kit.flowers?.waterlily?.(X,Z,h,TAU*q(),c,tint)
  }
 }
 // Hand-shaped waterside willows. Tile and blade details are distance culled.
 willows(kit,map,env,r,round)
 // Thicken the mountain canopy without blocking footpaths and terrace access.
 const forest=generator(9571)
 let extra=0
 for(let i=0;i<13200&&extra<1680;i++){
  const j=i%5===0,x=j?207+forest()*388:-783+forest()*731,z=j?521+forest()*348:460+forest()*818
  const ground=kit.heightAt?.(x,z)||0
  if(ground<2.5||kit.heightAt(x+4,z)<.48||kit.heightAt(x-4,z)<.48||kit.heightAt(x,z+4)<.48||kit.heightAt(x,z-4)<.48)continue
  if(env.plant(forest()<.67?0:1,x,z,6.4+forest()*6.7))extra++
 }
 console.log('Additional hillside trees',extra)
 woodland(kit)
}

export function willowTexture(){
 if(typeof window==='undefined')return null
 let c=document.createElement('canvas');c.width=256;c.height=512
 const g=c.getContext('2d'),r=generator(638)
 for(let j=0;j<19;j++){
  let x=14+r()*226,y=r()*34,z=(r()-.5)*37,L=160+r()*325
  const X=v=>x+v*z+5*cos(v*11+j)
  g.lineWidth=1+r()*1.3;g.strokeStyle='#777037';g.beginPath()
  for(let y0=0;y0<L;y0+=5)g.lineTo(X(y0/L),y+y0)
  g.stroke()
  for(let k=0;k<L;k+=3+r()*5){
   let u=X(k/L),v=y+k,w=(r()>.5?1:-1)*(3+r()*14),l=12+r()*19
   g.fillStyle=['#809148','#81903d','#c1ca63','#9caa4b','#82993e','#5d7834'][floor(r()*6)]
   g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+w*.7-4,v+l*.28,u+w,v+l)
   g.quadraticCurveTo(u+w*.7+3,v+l*.25,u,v);g.fill()
  }
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function willows(kit,map,env,r,round){
 const {clear,keepOpen,inRoad,inBlock,ao}=env
 const v=[],uv=[],idx=[],tip=new T.Vector3(),end=new T.Vector3(),tree=willowFrame()
 for(let i=0;i<21;i++){
  let a=i*2.4,h=.65+r()*.3,d=(1.24-h)*(.62+r()*.34)
  let p=new T.Vector3(cos(a)*d*.54,.47+r()*.25,sin(a)*d*.54)
  tip.set(cos(a)*d,h,sin(a)*d)
  tree.arm(i,a,p,tip)
  for(let j=0;j<7;j++){
   let u=(r()-.5)*.25,d1=d+r()*.14,x=cos(a)*d1+u*sin(a),z=sin(a)*d1-u*cos(a)
   let a1=a+(r()-.5)*2,bend=(r()-.5)*.16,y=h+r()*.086,l=.27+r()*.47
   end.set(x,y-.025,z);tree.twig(tip,end)
   const w=.063+r()*.092
   for(let k=0;k<4;k++){
    let t=k/3,ix=v.length/3
    for(let e of [-1,1]){
     let width=e*w*(1-t*.34),f=t*(2.-t)*.083
     v.push(x+cos(a)*f+width*sin(a1)+bend*t*t,y-t*Math.min(l,y-.095),z+sin(a)*f-width*cos(a1))
     uv.push((e+1)*.5,1-t)
    }
    if(k>0)idx.push(ix-2,ix-1,ix,ix,ix-1,ix+1)
   }
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const m=new T.MeshLambertMaterial({color:typeof window==='undefined'?0x72943a:0xe8ffd4,side:T.DoubleSide,map:willowTexture(),alphaTest:.35})
 m.name='垂柳'
 leafLight(m,kit,'willow')
 const {trunks,bark}=tree.finish()
 const simple=g.clone(),faces=[]
 for(let n=0;n<v.length/3;n+=8)faces.push(n,n+1,n+6,n+6,n+1,n+7)
 simple.setIndex(faces)
 g.farShell=simple;g.userData.distScale=.753
 let count=0
 // A shorter curtain cuts back the free tips at pedestrian height.
 // Upper twig positions stay aligned with the same bark and fork meshes.
 const pruned=g.clone()
 const cut=pruned.attributes.position
 for(let j=0;j<cut.count;j+=8){
  const top=cut.getY(j),end=cut.getY(j+6)
  const target=Math.max(end,.392+.028*sin(1.739*j)+.031*cos(.36*j))
  for(let i=2;i<8;i++){
   const y=cut.getY(i+j)
   cut.setY(i+j,top-(top-y)*(top-target)/(top-end))
  }
 }
 pruned.computeVertexNormals()
 const far=pruned.clone();far.setIndex(faces);pruned.farShell=far
 const rake=generator(711378)
 function specimen(a,b,h,A,palette,y=0){
  const rw=.754+rake()*.362,rd=.801+rake()*.337
  // SCHOOL3 and HALL18 show the lakeside wall between the willows.
  // Move only the trunks on the new path or inside the garden wing.
  if(a>41&&a<99&&b> -8&&b<50){
   if(b<2){env.reserve(a,b,.278);return}
   if(a>90&&b<13){a=92.34;b=15.348;h=6.06}
   if(a<81&&b>44){a=77.829;b=48.767;h=6.636}
   if(a<81&&b>30&&b<40){a=78.977;b=32.168;h=6.497}
   if(a<81&&b<8){a=42.804;b=6.615;h=6.869}
   if(a>90&&b>29&&b<41){a=92.354;b=36.42}
  }
  const w=h*rw,d=h*rd
  // V13, the low bridge: leave a view of the lawn and the smaller footbridge.
  if(b>458&&b<499&&a< -25&&a> -56)return
  kit.batch(trunks,bark,a,y,b,w,h,d,A,0xdecdbc)
  const canopy=inRoad(a,b,h*.698)?pruned:g
  kit.batch(canopy,m,a,y,b,w,h,d,A,palette)
  ao(a,b,6.54,5.9,.029+y,A);round(a,b,.278,h,y)
  count++
 }
 for(const [a,b]of kit.bankWillows||[]){
  specimen(a,b,8.9+rake()*3.28,rake()*TAU,[0xe3f5a9,0xf9ffbc,0xe0f6cd,0xfff8c8][Math.floor(rake()*4)])
 }
 for(let area of map.water){
  const poly=area.grove||area.poly
  for(let i=0;i<poly.length;i++){
   let [x,z]=poly[i],[u,w]=poly[(i+1)%poly.length],L=hypot(u-x,w-z)
   if(L<6||area.id==='FZJ'&&Math.abs(x-180)>135&&Math.abs(z+293)>72)continue
   for(let j=4+r()*2;j<L-1;j+=10+r()*5){
    for(let side of [-1,1]){
     let a=x+(u-x)*j/L+(z-w)*side*2.16/L,b=z+(w-z)*j/L+(u-x)*side*2.16/L
    if(inBlock(a,b,1.36)||inRoad(a,b,2.25)||keepOpen(a,b,3.3)||!clear(a,b,3.46)||kit.heightAt?.(a,b)>.02)continue
     if(a<0&&b<-800||a>622||a>47&&a<153&&b>-82&&b<-13||a>11&&a<37&&b>-45&&b<3)continue
     if(map.places.some(p=>hypot(a-p.x,b-p.z)<10))continue
     if(area.id==='NS-LAKE'&&a<-51&&b>543&&b<704)continue
     if(area.id==='FZJ'&&r()<.44)continue
     let h=6.95+r()*3.15,A=r()*TAU
     const tint=r()<.66?0xf2f6d2:0xc8edbe
    if(env.inCourt(a,b,1.81)){rake();rake();env.reserve(a,b,.278)}
    else specimen(a,b,h,A,tint)
     break
    }
   }
  }
 }
 if(map.buildings.some(b=>b.id==='HX-STAGE')){
  specimen(89.831,-307.422,8.46,2.153,0xe8f3c7,1.254)
  specimen(126.169,-307.422,8.967,1.548,0xe3efae,1.254)
 }
 console.log('Waterside willows',count)
}
