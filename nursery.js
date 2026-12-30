// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | dfcf2ab6ead44c99
import * as T from './three.module.js'
import {gust} from './meadow.js'
const {cos,sin,PI}=Math,turn=2*PI
// Real-scale plants. Separate pigment and foliage batches make the source
// geometry and per-plant colours portable to the editable Blender scene.
function surface(){
 const pos=[],uv=[],index=[],traits=[]
 function vert(x,y,z,u,v,t,b,a=0){
  pos.push(x,y,z);uv.push(u,v);traits.push(t,b,a);return pos.length/3-1
 }
 function patch(rows,columns,sample){
  const start=pos.length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
   sample(i/columns,j/rows)
   if(j&&i){
    const k=start+j*(columns+1)+i
    index.push(k-columns-2,k-1,k,k-columns-2,k,k-columns-1)
   }
  }
 }
 function rod(x,z,y,u,v,h,r,top,shade,steps=5,w=0){
  patch(1,steps,(s,t)=>{
   const a=s*turn,d=r*(1-t)+top*t
   vert(x+(u-x)*t+cos(a)*d,y+(h-y)*t,z+(v-z)*t+sin(a)*d,s,t,(y+(h-y)*t)*2,shade*(.82+.18*t),w)
  })
 }
 function curve(angle,shape){
  for(let j=0;j<pos.length;j+=3){
   const y=Math.max(0,pos[j+1])
   const tilt=angle*y*y*(1.4+.47*y)
   pos[j]+=tilt;pos[j+2]+=shape*y*y*sin(y*6+.71)*.127
  }
 }
 function build(simple){
  let g=new T.BufferGeometry()
  for(let [name,a,n]of [['position',pos,3],['uv',uv,2],['habit',traits,3]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
  if(simple){g.farShell=simple;g.userData.distScale=.207}
  return g
 }
 return {vert,patch,rod,build,curve}
}

// The timesteps are shared by leaf, flower and shadow, so there is no gap
// between the floral cup and its stem as the flower bends.
function tissue(kit,tint){
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
 mat.name=tint?'花瓣':'叶脉与花茎'
 const id=tint?'flower':'sepals'
 function move(s){
  gust(s,kit)
  s.vertexShader='attribute vec3 habit; varying vec3 shape;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   shape=habit;
   float weight=clamp(habit.x,.0,1.14);
   vec3 base=instanceMatrix[3].xyz;
   float lean=.83+.17*sin(base.x*14.233+base.z*13.89);
   vec2 draft=vec2(.0047,.0032)*sin(4.47*gustTime+5.09*base.x+base.z*4.79);
   vec2 wind=(campusWind(base)*lean*.046+draft)*weight*weight;
   float reach=max(.01,length(instanceMatrix[1].xyz));
   transformed.y-=dot(wind,wind)*.87/(reach*reach*max(.28,weight));
   transformed.x+=dot(wind,instanceMatrix[0].xz)/max(.01,dot(instanceMatrix[0].xz,instanceMatrix[0].xz));
   transformed.z+=dot(wind,instanceMatrix[2].xz)/max(.01,dot(instanceMatrix[2].xz,instanceMatrix[2].xz));
  `)
 }
 mat.customProgramCacheKey=()=>id
 mat.onBeforeCompile=s=>{
  move(s)
  s.uniforms.petSnow=kit.snow;s.uniforms.petNight=kit.darkness
  s.vertexShader='varying vec2 petalST;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npetalST=uv;')
  s.fragmentShader='varying vec3 shape;varying vec2 petalST;uniform float petSnow,petNight;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 f=petalST;
     float t=f.y,fold=abs(f.x-.5);
     float grain=sin(47.*f.x+1.8*cos(2.74*t))*.036+.021*cos(87.*f.x-t*6.1);
     diffuseColor.rgb*=shape.y*(1.+grain);
     ${tint?`
      float rim=smoothstep(.605,1.,t+.055*sin(f.x*11.))*.637+smoothstep(.295,.5,fold)*.32;
      float magenta=smoothstep(.016,.39,diffuseColor.b);
      diffuseColor.rgb*=.63+.68*t;
      diffuseColor.rgb+=rim*rim*(vec3(.102,.027,.026)+magenta*vec3(.731,.701,.699));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.298,.037),smoothstep(.88,.98,shape.z));
     `:`
      float ridge=1.-smoothstep(.006,.031,fold);
      diffuseColor.rgb*=.79+.27*t+ridge*.28+.047*sin(83.*f.x+6.*t);
       diffuseColor.rgb+=vec3(.014,.016,.006)*smoothstep(.418,.5,fold);
     `}
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.765,.85,.89),petSnow*.817*smoothstep(.13,.88,shape.x));
    `)
    .replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(normal*.74+mat3(viewMatrix)*vec3(0.,.88,0.));`)
    .replace('#include <opaque_fragment>',`
     outgoingLight+=diffuseColor.rgb*vec3(1.,.9,.82)*(1.-petNight*.94)*${tint?'.189':'.097'};
     #include <opaque_fragment>`)
 }
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 depth.onBeforeCompile=move;depth.customProgramCacheKey=()=>id+'-wind'
 mat.userData.depth=depth;return mat
}

// A red or pink six-tepalled cup with a curved central stem. The leaf wings
// sweep away from the stem and curl down as they reach the tapered point.
function tulip(coarse,form=1){
 const green=surface(),hue=surface()
 const R=[.0478,.053,.0592][form]
 green.rod(0,0,-.017,.008,.005,.216,.0062,.0056,.82,coarse?3:6)
 green.rod(.008,.005,.216,0,0,.425,.0056,.0039,1,coarse?3:6)
 for(let i=0;i<(coarse?4:6);i++){
  const a=i*2.399963,c=cos(a),s=sin(a),len=.256+.079*cos(i*2.16)
  const stem=.015+.022*i+.009*form
  green.patch(coarse?3:6,2,(u,v)=>{
   const q=u*2-1,reach=.023+.116*(.56+.48*cos(i*1.63+.75*form))
   const d=.001+reach*(.129*v+.87*v*v)+.004*q*q+.013*sin(v*5.+i)*v*v
   const h=stem+len*(v*1.46-.595*v*v)-.012*q*q
   const width=.031*(1-.156*(i%3))*(.176+sin(v*3.10))*(1-.59*v*v*v)
   const skew=q*width+.031*v*v*v*sin(2.1*i+.538*form)
   green.vert(c*d-s*skew,h,s*d+c*skew,u,v,2*h,.67+.68*v)
  })
 }
 const count=coarse?4:6
 for(let i=0;i<count;i++){
  const a=i*turn/count,inner=i%2
  hue.patch(coarse?3:6,coarse?2:4,(u,v)=>{
   const q=2*u-1,A=a+q*(coarse?1.01:.786)+.135*sin(v*3.05+i)
   const top=.447+(.088-form*.008)*(v-.5)*1.49
   const thickness=(.056+.687*sin(v*1.543)+.118*sin(v*4.21)+(.072+.228*form)*v*v*v*(.62+.377*sin(i*2.82)))
   const d=R*(thickness*(1.-.19*inner)+.076*sin(PI*v)+.061*q*q+.078*v*v*sin(A*5.+i))
   const y=top+v*(.011*sin(i*2.71)+.008*sin(A*3.))-(.009+.019*v)*q*q*v*v-.006*inner+.006*cos(A*7.7)*v*v
   hue.vert(cos(A)*d,y,sin(A)*d,u,v,y*2,(.84+.12*cos(i))*(.67+.37*v)*(1.-inner*.256))
  })
 }
 if(!coarse){
  for(let i=0;i<6;i++){
   let x=.012*cos(i*PI/3),z=.012*sin(i*PI/3)
   hue.rod(0,0,.401,x,z,.45,.0017,.0021,.8,4,1)
   hue.rod(x,z,.45,x*1.15,z*1.15,.461,.0036,.0016,.52,4,1)
  }
 }
 for(let part of [green,hue])part.curve([.063,.137,.096][form],form-1)
 return [green,hue]
}
// Exterior salvia spires, interior round petunia blooms and trailing foliage.
function pot(coarse,spikes){
 const green=surface(),flower=surface()
 for(let i=0;i<(coarse?7:15);i++){
  const a=i*2.39996,L=.085+.048*sin(1.141*i),y=.089+.069*cos(i*1.721)
  green.patch(coarse?1:4,2,(u,t)=>{
   const q=2*u-1,A=a+.141*t
   const d=.021+t*L,w=(.002+.035*sin(PI*(t*.912+.044)))*q
   const h=.016+.065*sin(t*PI*.89)+y*t-.017*q*q
   green.vert(cos(A)*d-sin(A)*w,h,sin(A)*d+cos(A)*w,u,t,h*1.15,.47+.39*t+.21*cos(a))
  })
 }
 for(let i=0;i<(coarse?3:6);i++){
  const a=i*2.41,d=i===0?.014:.054+.026*sin(i*1.61)
  const x=d*cos(a),z=d*sin(a),y=.123+.057*cos(i*1.27)
  if(!coarse)green.rod(0,0,0,x,z,y+.021,.0034,.0026,.76,4)
  if(spikes){
   // The blossoms open in whorls along a slightly curved axis. Shape each
   // tubular floret separately, including the asymmetric extended lower lip.
   const height=.067+.044*(.5+cos(i*3.2)*.5)
   const bend=.016+.033*cos(i*6.935)
   const X=x+bend*cos(a),Z=z+bend*sin(a)
   flower.rod(x,z,y-.008,X,Z,y+height,.0039,.0012,.47,4)
   for(let j=0;j<(coarse?4:10);j++){
    const t=(j+.1)/(coarse?4:10),b=j*2.432+i*.857
    const u=x+(X-x)*t,v=z+(Z-z)*t
    const R=(coarse?.0162:.0109)*(1.-.39*t),L=.022+.015*sin(PI*t+.65)
    const c=cos(b),s=sin(b)
    flower.patch(coarse?1:2,coarse?4:5,(p,q)=>{
     const U=turn*p,H=sin(U),E=cos(U),r=R*(q===0?.256:q===1?1.:.438)
     const lip=(q===1&&H<-.21?.01:0)+.0021*H
     const length=q*L+lip,reach=length*(.91-.43*t)-r*H*.83
     const h=y+height*t+length*(.46+.58*t)+H*r*.633
     flower.vert(u+reach*c-r*E*s,h,v+reach*s+r*E*c,p,q,h*1.54,.75+.26*cos(2.364*b))
    })
   }
  }else{
   const r=.042+.016*cos(1.39*i)
   flower.patch(coarse?2:3,coarse?6:15,(u,t)=>{
    const A=u*turn,b=.5-.5*cos(A*5.),L=r*(.021+t*t*(.93+.265*b))
    const h=y+.052*t-.011*t*t*b+.023*sin(A+i*.71)*t
    flower.vert(x+cos(A)*L,h,z+sin(A)*L,u,t,h*1.16,.51+.621*t,1.-t)
   })
  }
 }
 return [green,flower]
}

// Thrown terracotta, old leaf bases and grit. Use a small, fixed palette so
// exported painted meshes stay editable in Blender. All dimensions in metres.
function earthenware(kit){
 const clay=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79})
 kit.shade?.(clay,0,'generic')
 clay.name='陶盆与叶痕'
 function create(stem,simple){
  const xyz=[],palette=[],indices=[],color=new T.Color()
  let seed=1295817
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function v(a,r,h,c){
   xyz.push(Math.sin(a)*r,h,Math.cos(a)*r)
   color.setHex(c).toArray(palette,palette.length)
   return xyz.length/3-1
  }
  function wheel(profile,n){
   for(let [j,[r,y,c,lobe=0]] of profile.entries()){
    for(let i=0;i<n;i++){
     const a=i/n*turn,k=v(a,r+lobe*cos(a*18),y,c)
     if(j){
      const t=i+1===n?k+1-n:k+1
      indices.push(k-n,t-n,t,k-n,t,k)
     }
    }
   }
  }
  if(stem){
   // Crown in local coordinates (the two trees have different heights).
   const dark=0x3f3025
   wheel([[.099,0,dark],[.091,.16,0x5f4c3b],[.074,.44,dark],
    [.078,.851,0x615238],[.091,.934,0x695331],[.044,1.013,0x8e763c],[0,1.068,0x89703c]],simple?10:23)
   if(!simple){
    const bases=[0x736149,0x635343,0x54452e,0x87745b,0x755940,0x5f4637,0x6a573a]
    const tips=[0x9e8357,0xa89478,0x947955,0x746047]
    for(let i=0;i<257;i++){
     const t=i/259,y=.011+.965*t,a=i*2.399963+.118*rng()
     const R=.076+.019*(2*t-1)**2+.007*rng(),b=.12+.127*rng()
     const h=.068+.033*rng(),r=R+.016+rng()*.007
     const tint=bases[Math.floor(rng()*bases.length)],top=tips[Math.floor(rng()*tips.length)]
     const j=v(a,R-.011,y-h*.63,dark)
     v(a+b,R-.003,y-.22*h,0x453a29)
     v(a+.58*b,r-.004,y+h*.28,top)
     v(a,r+.003,y+h*(.45+.27*rng()),top)
     v(a-.54*b,r-.006,y+h*.28,tint)
     v(a-b,R-.002,y-.13*h,dark)
     v(a,r,y+h*.045,tint)
     v(a,R-.017,y+.22*h,dark)
     for(let q=0;q<6;q++)indices.push(j+q,j+(q+1)%6,j+6,j+(q+1)%6,j+q,j+7)
    }
    for(let i=0;i<92;i++){
     const a=i*2.4,r=.092*rng(),h=.949+rng()*.096,j=v(a-.153,r,h-.133,0x55402c)
     v(a+.164,r,h-.135,0x736044)
     v(a,r+.016,h-.04,0xc09e54)
     v(a+.091,r+.031,h,0xb49a58)
     indices.push(j,j+1,j+2,j,j+2,j+3)
    }
   }
  }else{
   const foot=0x633627,red=0x984f32,edge=0xc27b54,wet=0x7c3a23,light=0xb26345,earth=0x453122
   wheel(simple?[[.125,.045,foot],[.163,.126,wet],[.232,.367,red],
    [.251,.371,wet],[.245,.428,edge],[.2,.404,earth],[0,.414,earth]]:[
    [.121,.049,0x47261a],[.138,.089,foot],[.16,.095,wet],[.166,.099,red],[.166,.11,light],
    [.159,.116,red],[.151,.119,foot],[.153,.13,wet],[.156,.133,red],
    [.158,.146,red,.002],[.17,.162,light,.0045],[.191,.209,red,.005],
    [.211,.269,red,.006],[.221,.314,light,.0038],[.224,.327,red],
    [.224,.333,wet],[.23,.335,wet],[.232,.337,edge],[.232,.342,light],
    [.228,.345,wet],[.228,.352,red],[.23,.354,edge],[.229,.358,red],[.228,.36,foot],
    [.23,.37,foot],[.242,.371,wet],[.247,.374,red],[.248,.382,edge],[.245,.387,wet],
    [.245,.412,light],[.251,.413,red],[.253,.418,light],[.252,.426,light],
    [.248,.432,edge],[.239,.435,edge],[.224,.435,light],[.221,.432,red],
    [.219,.426,red],[.218,.406,foot],[.218,.399,0x2b211c],[.208,.402,earth],
    [.126,.416,earth],[.082,.416,0x2c201b],[0,.408,earth]],simple?18:90)
   if(!simple){
    const tones=[0x65503a,0x563627,0x895f43,0x997a5b,0x8d7e6d,0x37241b,0x412c22]
    for(let i=0;i<297;i++){
     const a=rng()*turn,r=.108+.105*rng(),h=.432-r*.148
     const c=tones[Math.floor(rng()*tones.length)],w=.002+rng()**2*.01
     const j=v(a,r-w,h,0x403524)
     v(a+w/r,r,h,c);v(a,r+w,h,earth);v(a-w/r,r,h,c);v(a,r,h+w*.84,c)
     indices.push(j+1,j,j+4,j+2,j+1,j+4,j+3,j+2,j+4,j,j+3,j+4)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(palette,3))
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere()
  if(!simple){geo.farShell=create(stem,true);geo.userData.distScale=.174}
  return geo
 }
 const vessel=create(false,false),base=create(true,false)
 // A clod of soil stays with the protected cycad if its pot is chipped.
 // Fit the narrow foot, flare and neck inside the thrown profile.
 const earthBall=new T.CylinderGeometry(.199,.102,.358,27,11)
 const loc=earthBall.attributes.position,tones=[],tone=new T.Color()
 for(let i=0;i<loc.count;i++){
  let x=loc.getX(i),y=loc.getY(i),z=loc.getZ(i)
  const d=Math.hypot(x,z),t=y/.358+.5
  const wave=Math.sin(56*x+21*y)*Math.cos(42*z-39*y)
  if(d>0){
   const r=(.103+.096*t+.017*Math.sin(t*Math.PI)+.004*wave)/d
   loc.setXYZ(i,r*x,y,r*z)
  }
  tone.setHex(wave>.37?0x5a3e2a:wave<-.45?0x32291d:0x483220).toArray(tones,tones.length)
 }
 earthBall.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 earthBall.computeVertexNormals()
 return (x,z,h,a)=>{
  kit.batch(vessel,clay,x,0,z,1,1,1,a,null,'terracotta')
  kit.batch(earthBall,clay,x,.226,z,1,1,1,a,null,'cycadStem')
  kit.batch(base,clay,x,.394,z,1,h-.018,1,a,null,'cycadStem')
 }
}

// A feathered cycad, with a curved rachis and paired lanceolate leaflets.
// The attachment point and the leaflet use the same bend weight.
function cycad(coarse){
 const g=surface()
 let seed=56567
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<26;i++){
  const azimuth=i*2.39996+r()*.361,c=cos(azimuth),s=sin(azimuth)
  const rise=i/25,len=(.593+r()*.174)*(1-.528*rise)
  const arch=.163+.42*rise,down=.461-.392*rise
  function spine(q){
   const v=q*len+.029
   return [c*v,arch*q-down*q*q+.136*sin(PI*q),s*v]
  }
  const n=coarse?5:9,thick=.008
  g.patch(n,4,(k,t)=>{
   const [x,y,z]=spine(t),w=thick*(1.041-.827*t)
   g.vert(x-s*w*cos(k*turn),y+w*sin(k*turn),z+c*w*cos(k*turn),k,t,t*.752,.84+.24*t)
  })
  const steps=coarse?11:32
  for(let j=0;j<steps;j++){
   for(let v of [-1,1]){
    const q=.06+(j+.156+.25*v)*.915/steps,[x,y,z]=spine(q)
    const w=(.034+.132*sin(.34+PI*q*.874))*(1.-.436*rise)
    const curve=r()*.42-.11
    g.patch(coarse?1:2,coarse?1:2,(k,t)=>{
     const forward=t*w*(.256+q*.44)+(k-.5)*(.034-.031*t*t)*(coarse?1.78:.624)
     const off=v*t*w
     const h=y+(.166*t-.317*t*t+curve*t-.116*Math.abs(k-.5))*w
     g.vert(x+forward*c-off*s,h,z+off*c+forward*s,k,t,
      (.762*q+.118*t),(.49+.438*q+.249*t)*(.852+.268*rise))
    })
   }
  }
 }
 return g
}

// A notched, shallow pad. Veins converge on a depressed stalk insertion.
// Petals and stamens have their own surfaces and share the pad's phase.
function lily(coarse){
 const pad=surface(),flower=surface()
 pad.patch(coarse?2:6,coarse?14:42,(u,v)=>{
  const a=u*(turn-.284)+.142
  const d=(.002+.166*v)*(1+.038*sin(a*8)+.019*cos(a*13.2))
  const rim=v*v*v*(.006+.0036*cos(5*a+.4)+.0028*sin(12*a))
  const lift=.001+v*.0022+rim+.0018*sin(a*3)*v
  pad.vert(d*cos(a),lift,d*sin(a)*.921,u,v,.038*v,.717+.27*v+.083*sin(3*a),-1)
 })
 const n=coarse?9:24
 for(let k=0;k<n;k++){
  const ring=coarse?0:k<10?0:k<18?1:2
  const a=k*2.39996+sin(k)*.073,c=cos(a),s=sin(a)
  flower.patch(coarse?2:5,coarse?2:4,(u,v)=>{
   const t=2*u-1,d=.003+v*(.088-.023*ring)*(.931+.096*sin(k*1.25))
   const w=t*(.002+(.018-.002*ring)*sin(PI*v)**.77)
   const h=.008+v*(.031+ring*.019)+v*v*.013+v*.007*cos(7*a)+t*t*.006*sin(v*PI)
   flower.vert(c*d-s*w,h,s*d+c*w,u,v,.082*v,.82+.32*v)
  })
 }
 if(!coarse){
  for(let j=0;j<25;j++){
   const r=.013*Math.sqrt((j+.5)/25),a=j*2.39996
   const x=r*cos(a),z=r*sin(a)
   flower.rod(x,z,.014,x*1.42,z*1.42,.053-.009*sin(a),.0022,.0013,1.36,4,1)
  }
 }
 return [pad,flower]
}
function floatingLayer(kit,petal){
 const mat=new T.MeshPhongMaterial({side:T.DoubleSide,shininess:32,specular:petal?0x29231b:0x586251})
 mat.name=petal?'睡莲花':'睡莲叶'
 mat.customProgramCacheKey=()=>petal?'nymphaea':'pad'
 function floatOnWater(s){
  gust(s,kit)
  s.vertexShader='attribute vec3 habit;varying vec3 phaseLily;varying vec2 veins;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float r=dot(base.xz,vec2(2.078,1.06));
   float ripple=sin(r-gustTime*1.78)+.54*cos(r*1.267+gustTime*2.94);
   transformed.y+=.00174*ripple+position.x*.014*sin(r*1.76-gustTime*1.46);
   vec2 shift=campusWind(base)*.014;
   transformed.xz+=vec2(dot(shift,instanceMatrix[0].xz),dot(shift,instanceMatrix[2].xz));
   phaseLily=habit;veins=uv;
  `)
 }
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 depth.onBeforeCompile=floatOnWater;depth.customProgramCacheKey=()=>'floating-depth'
 mat.userData.depth=depth
 mat.onBeforeCompile=s=>{
  floatOnWater(s)
  s.uniforms.lilyNight=kit.darkness
  s.fragmentShader='varying vec3 phaseLily; varying vec2 veins; uniform float lilyNight;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    float u=veins.x,v=veins.y;
    diffuseColor.rgb*=phaseLily.y;
    ${petal?`
     diffuseColor.rgb=mix(vec3(.97,.53,.379),diffuseColor.rgb,smoothstep(.04,.81,v));
     diffuseColor.rgb+=.094*v*v+.041*sin(u*25.+v);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.562,.041),step(.9,phaseLily.z));
    `:`
     float fork=u*15.+.086*sin(v*4.+3.*sin(31.*u));
     float rib=abs(fract(fork)-.5);
     float fine=abs(fract(v*11.+rib*.81)-.51);
     float atten=1.-smoothstep(.02,.16,fwidth(fork));
     float vein=(1.-smoothstep(.008,.037,rib))+.35*(1.-smoothstep(.01,.05,fine));
     diffuseColor.rgb*=.962+.041*sin(u*137.-v*77.)+.017*sin(u*277.+v*131.);
     diffuseColor.rgb+=vec3(.073,.083,.026)*atten*vein*(1.-v*.67);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.124,.042),.482*smoothstep(.948,1.,v));
    `}
   `)
   .replace('#include <opaque_fragment>',`
    outgoingLight+=.064*diffuseColor.rgb*(1.-.934*lilyNight);
    #include <opaque_fragment>
   `)
 }
 return mat
}

export function nursery(kit){
 const green=tissue(kit,false),bloom=tissue(kit,true)
 const pad=floatingLayer(kit,false),lilies=floatingLayer(kit,true)
 const bundle=fn=>{
  const low=fn(true),hi=fn(false)
  return hi.map((g,i)=>g.build(low[i].build()))
 }
 const spikes=bundle(c=>pot(c,true)),cups=bundle(c=>pot(c,false)),stems=[0,1,2].map(i=>bundle(low=>tulip(low,i)).map(g=>{g.userData.cultivar=i;return g}))
 const aquatic=bundle(lily)
 const planter=earthenware(kit)
 const fronds=cycad(false).build(cycad(true).build())
 function pair(g,x,y,z,a,s,h,k,t){
  const tag=stems.includes(g)?'bloom.tulip':g===spikes?'bloom.spike':'bloom.cup'
  kit.batch(g[0],green,x,y,z,s,h,s,a,k,tag)
  kit.batch(g[1],bloom,x,y,z,s,h,s,a,t,tag)
 }
 return {
  waterlily(x,z,h,a,k,t){
   const size=h/.166
   kit.batch(aquatic[0],pad,x,.014,z,size,size,size,a,k,'pool')
   if(t)kit.batch(aquatic[1],lilies,x,.014,z,size,size,size,a,t,'pool')
  },
  lake(x,z,h,a,k,t,s,kind=1){
   pair(stems[kind],x,.093,z,a,s,(h-.019)/.47,k,t)
  },
  flower(x,y,z,a,s,h,red,k,t){
   pair(red?spikes:cups,x,y,z,a,s,h,k,t)
  },
  cycad(f,u,v,H,a){
   const [x,z]=f.p(u,v)
   planter(x,z,H,a)
   kit.batch(fronds,green,x,.376+H,z,1.05,1.097,1.05,a,0x496929,'frond')
   f.ao(u,v,1.289,1.226,.118)
  },
  wall(f,W,D,random){
   for(let i=0;i<6;i++){
    const u=(i/5-.5)*(W-1.54),v=D/2+.768
    f.cyl(0xb8ab94,u,.357,v,.214,.137,.269,18)
    f.cyl(0xe2dcc9,u,.502,v,.237,.234,.048,18)
    f.cyl(0x453025,u,.522,v,.174,.171,.018,16)
    for(let j=0;j<7;j++){
     let a=j*2.39996,r=j?.104:0
     const [x,z]=f.p(u+cos(a)*r,v+sin(a)*r)
     pair(cups,x,.522,z,a,.816,j?.752:1.231,j%2?0x608336:0x5f763c,j%3?0xce1c48:0xa90b50)
    }
   }
   for(let i=0;i<52;i++){
    const u=(i/51-.5)*(W-.73)
    for(let j=0;j<3;j++){
     const [x,z]=f.p(u+.065*random(i,j+5),D*.5+.672+.221*j)
     pair(cups,x,.182,z,6.28*random(j,i),.967,.771+.521*random(i,j),j%2?0x618438:0x527622,
       [0xcd2066,0xf582a8,0xe34096,0xffb3bf][Math.floor(4*random(i+15,j))])
    }
   }
  }
 }
}
