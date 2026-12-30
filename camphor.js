// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 67fa8f50bc1133bc
// Broad crowns in the foreground of the IEC entrance aerial.
// One unit from soil to outer shoots. The plant is only scaled at placement.
// Four genuinely different sub-branches from Shoots.blend share one atlas.
import * as T from './three.module.js'
import {sweep} from './willow.js'
import {gust} from './meadow.js'
import {leafLight} from './grove.js'
import {tex} from './kit.js'
const {sin,cos,PI,max,min,sqrt}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z),TAU=2*PI
const radial=(a,d,y)=>v(cos(a)*d,y,sin(a)*d)

export function leaves(low,needle=false,fruit=false,fan=false){
 const pos=[],norm=[],uv=[],ix=[],tints=[]
 function spray(root,direction,roll,length,width,kind,bend,shade){
  const side=v(-direction.z,0,direction.x).normalize().applyAxisAngle(direction,roll)
  const cross=side.clone().cross(direction).normalize()
  const n=root.clone().sub(v(0,needle?root.y-.018:.617,0)).normalize().lerp(direction,needle?.227:.454).normalize()
  const origin=needle||fruit||fan?.5:[.529,.563,.517,.459][kind]
  const N=low?2:3,W=low?1:2,start=pos.length/3
  for(let j=0;j<=N;j++){
   const f=j/N,t=f-.019
   for(let i=0;i<=W;i++){
    const a=i/W,h=a-origin
    const P=root.clone().addScaledVector(direction,length*t).addScaledVector(side,width*h)
    P.addScaledVector(cross,(.107*sin(t*PI)-.186*h*h)*length)
    P.y+=bend*t*t*length
    pos.push(P.x,P.y,P.z)
    const normal=n.clone().addScaledVector(side,.69*h).addScaledVector(cross,.394*(f-.5)).normalize()
    norm.push(normal.x,normal.y,normal.z)
    uv.push(((kind%2)+.008+a*.984)/2,((kind<2?1:0)+.008+.984*f)/2)
    const c=shade*(.618+.469*f)
    tints.push(c*(fruit?1.132:.813+.131*f),c,c*(.912+.066*f))
    if(i&&j){
     const k=start+(W+1)*j+i
     ix.push(k-W-2,k-W-1,k,k-W-2,k,k-1)
    }
   }
  }
 }
 function geometry(){
  const g=new T.BufferGeometry()
  for(const [name,a,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',tints,3]])
   g.setAttribute(name,new T.Float32BufferAttribute(a,size))
  g.setIndex(ix);g.computeBoundingSphere()
  return g
 }
 return {spray,geometry}
}
function specimen(seed,spread,arch,narrow=false,trusses=0,open=false){
 const heads=trusses&&leaves(false,false,true),headsLow=trusses&&leaves(true,false,true)
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const pick=(a,b)=>a+(b-a)*rand()
 const trunk=sweep(false),back=sweep(true),tip=leaves(false),far=leaves(true)
 function limb(points,sides=11,scale=.67){
  const a=pick(0,6.28)
  trunk.path(points,sides,scale,a)
  if(sides>=6)back.path(points.filter((r,i)=>i%2===0||i===points.length-1),sides,scale,a)
 }
 const path=[]
 for(let [y,w,j] of [[-.015,.042,.24],[.011,.038,.217],[.031,.032,.164],[.085,.026,.102],[.156,.024,.074],[.223,.024,.116],[.284,.021,.109],[.341,.019,.109],[.411,.015,.134],[.518,.012,.107],[.673,.007,.12],[.805,.003,.113]]){
  const p=v(.101*y*sin(y*17)*.42+arch*y,.01+y,.059*y*cos(y*16.7))
  if(narrow&&y<.335){
   w*=.664+min(.336,y*.929)
   p.x+=.056*sin(5.68*y)
   p.z+=.186*y*cos(4.381*y)
  }
  if(open){
   w*=.815
   p.x=.044*y*sin(y*9+arch*16)+arch*y
   p.z=.022*y*cos(y*7.78)+y*.067
  }
  path.push([p,w,j])
 }
 limb(path,28,.961)
 for(let j=0;j<(narrow?5:7);j++){
  const a=j*2.452,d=pick(.071,.124)
  if(narrow){
   limb([[path[2][0],.009],[radial(a,.02,.017),.009],[radial(a+.1,d*.41,.004),.006],[radial(a,d*.641,-.007),.002]],7,.268)
   continue
  }
  limb([[radial(a,.013,.079),.013],[radial(a+.119,.02,.043),.017],
   [radial(a-.082,.038,.017),.013],[radial(a-.05,d*.81,.005),.007],
   [radial(a+.1,d,-.006),.003]],9,.384)
 }
 // Upper and lower whorls connect directly into the trunk. Each terminal
 // cluster grows from a joint on a bough, including on the reduced mesh.
 let count=0
 for(let i=0;i<12;i++){
  const a=i*2.39996+pick(-.24,.24)
  const start=path[5+Math.floor(i*.487)][0]
  const top=i===11
  const crown=top?.844:(open?.568+i*.021:.432+i*.029)+pick(-.034,.034)
  const radius=top?.037:spread*pick(.175,.213)*(1-.42*(i/12)**3)
  const end=radial(a,radius,crown)
  const joint=start.clone().lerp(end,.376).add(radial(a+.84,pick(.012,.033),-.015))
  const elbow=joint.clone().lerp(end,.58).add(radial(a-.5,.017,.016))
  const p1=start.clone().lerp(joint,.478);p1.y+=.015
  const p2=elbow.clone().lerp(end,.518);p2.y-=.012
  const w=(.0144-i*.000697)*(open?.73:1)
  limb([[start,w],[p1,w*.96],[joint,w*.841],[elbow,w*.653],[p2,w*.552],[end,.0039]],12,.451)
  for(let j=0;j<7;j++){
   const base=[joint,p2,elbow,end,elbow,end,end][j]
   const angle=a+(j%2?-1:1)*(.299+(j%3)*.66)+pick(-.291,.291)
   const r=pick(.045,.107)*spread
   const bud=base.clone().add(radial(angle,r,pick(-.018,.098)))
   const k=bud.clone().lerp(base,.53).add(radial(angle-.668,.017,pick(-.013,.011)))
   limb([[base,.0051],[k,.0036],[bud,.0017]],7,.265)
   // No planar screens along the tree axis. Shoots spread, twist and droop.
   for(let t=0;t<4;t++){
    const pivot=t===3?k:bud
    const b=angle+t*2.29+pick(-.423,.423)
    const sprig=pivot.clone().add(radial(b,pick(.019,.063),pick(-.023,.048)))
    const limit=sqrt(max(.128,1.-((sprig.y-.636)/.395)**2))*.307*spread
    const reach=Math.hypot(sprig.x,sprig.z)
    if(reach>limit){sprig.x*=limit/reach;sprig.z*=limit/reach}
    sprig.y=min(.922,sprig.y)
    const midway=pivot.clone().lerp(sprig,.47);midway.y+=.006
    limb([[pivot,.0021],[midway,.0013],[sprig,.00054]],5,.249)
    const outward=sprig.clone().sub(v(0,.621,0)).normalize()
    const ao=max(.39,min(1.046,sprig.distanceTo(v(0,.635,0))*2.854+.213))
    if(trusses&&sprig.y>.388&&ao>.672&&rand()<.82){
     // The spur ends within the cluster of green leaflets. Two separate
     // branched tips lean in different directions from a common joint.
     const ext=outward.clone().multiplyScalar(.687).addScaledVector(radial(b,.93,.86),.666).normalize()
     const foot=sprig.clone().addScaledVector(ext,pick(.046,.099))
     limb([[sprig,.00167],[foot,.00043]],4,.17)
     const golden=trusses===2?rand()<.911:rand()<.055
     for(let m=0;m<2;m++){
      const dir=ext.clone().add(radial(b+2.827*m,.561,pick(.116,.742))).normalize()
      const len=pick(.047,.091),W=len*pick(.76,.994)
      const shape=(golden?2:0)+Math.floor(rand()*2),roll=m*1.36+pick(-.8,.82),drop=pick(-.313,.011)
      const lum=ao*pick(.941,1.462)
      heads.spray(foot,dir,roll,len,W,shape,drop,lum)
      headsLow.spray(foot,dir,roll,len,W,shape,drop,lum)
     }
    }
    for(let u=0;u<3;u++){
     const q=b+2.3*u+pick(-.761,.761)
     const dir=radial(q,1,pick(-.895,1.633)).normalize().lerp(outward,.457).normalize()
     const len=pick(.092,.153)*(open?.754:1),width=len*pick(.788,1.124)
     const rot=pick(-1.4,1.4),form=Math.floor(rand()*4),bend=pick(-.386,.064)
     const color=ao*pick(.84,1.187)
     if(open&&u===2&&j!==2)continue
    tip.spray(sprig,dir,rot,len,width,form,bend,color)
     if(u<2)far.spray(sprig,dir,rot,len*1.133,width*1.146,form,bend,color)
     count++
    }
   }
  }
 }
 const stem=trunk.geometry(),leaves3d=tip.geometry()
 stem.userData.distScale=.54;leaves3d.userData.distScale=.598
 stem.farShell=back.geometry();leaves3d.farShell=far.geometry()
 const tassels=trusses&&heads.geometry()
 if(tassels){tassels.farShell=headsLow.geometry();tassels.userData.distScale=.338}
 return {stem,leaves3d,count,tassels}
}
// SCHOOL5 records yellow and coral groups above a green crown. The cultivar,
// exact row and date are inferred. Geometry follows the same four variations
// in the game and the linked master assembly.
export function rainTrees(kit){
 const image=typeof document==='undefined'?()=>null:tex
 const groups=[]
 let shoots,clusters,bark
 return function row(x,z,height,angle,y=0){
  const key=Math.abs(sin(x*5.11+z*.513))
  const kind=key<.176?2:key>.976?3:x<0||x>30&&x<90||x>189?+(key>.56):+(key<.61)
  const {stem,leaves3d,tassels}=groups[kind]??=specimen([5765,9449,4401,5026][kind],[1.023,1.125,1.019,.952][kind],[.027,-.033,.033,-.032][kind],true,kind>1?2:1)
  if(!bark){
   const canopy=(name,file,threshold,form)=>{
    const mat=new T.MeshLambertMaterial({map:image(file+'.webp',true),alphaTest:threshold,vertexColors:true,side:T.DoubleSide})
    mat.name='栾树 · '+name
    return leafLight(mat,kit,form)
   }
   bark=timber(kit,'栾树 · 树皮','bark_brown_02')
   shoots=canopy('复叶','camphor',.224,'round')
   clusters=canopy('花与蒴果','panicles',.274,'round')
  }
  const h=Math.min(13.897,Math.max(8.91,2.869+height*.987))
  const w=h*(1.084+.094*sin(.33*z+7.394*x))
  const isGold=kind>1
  const tone=key<.41?0xefffa1:key<.76?0xd5fbbe:0xf3fba4
  const hue=isGold?0xfff975:key>.72?0xffb693:key>.52?0xff9e8b:0xff665e
  // The two classroom wings run close to the northern pavement. Keep the
  // long crown axis along the street and fit the back to its available depth.
  let depth=w
  if(z<-226&&(x>13.8&&x<79||x>137&&x<202)){
   angle=Math.cos(angle)>0?0:PI
   let back=.001
   for(const g of [stem,leaves3d,tassels]){
    if(!g.boundingBox)g.computeBoundingBox()
    back=Math.max(back,angle===0?-g.boundingBox.min.z:g.boundingBox.max.z)
   }
   depth=Math.min(w,(233.5+z-.58)/back)
  }
  const tiled=x>=58.5&&x<157.5||x>52.5&&x<55&&z>-217||x>181&&x<182&&z<-226
  if(tiled){
   // Cast-iron segments sit flush with the apron. Keep a central aperture
   // clear of the root flare. Granite lip and screws remain separate.
   const iron=0x40433b
   kit.box('earth',x,-.026,z,1.553,.079,1.553)
   for(const sign of [-1,1]){
    kit.box('granite',x+sign*.805,.018,z,.096,.061,1.701)
    kit.box('granite',x,.018,z+sign*.805,1.513,.061,.096)
    for(const j of [-1,1]){
     kit.box(iron,x+.589*sign,.029,z+.369*j,.328,.024,.062)
     kit.cyl(0x929388,x+.719*sign,.043,z+.708*j,.019,.018,.011,8)
    }
    for(let j=-11;j<=11;j++){
     let half=Math.abs(j)>6?.746:.312
     kit.box(iron,x+sign*(.752-half/2),.029,z+j*.066,half,.024,.041)
    }
    kit.box(iron,x+sign*.449,.027,z,.041,.024,.871)
    kit.box(iron,x,.027,z+sign*.444,.862,.024,.042)
   }
   y=.012
  }else y=-.026
  kit.batch(stem,bark,x,y,z,w,h,depth,angle,null,'broad')
  kit.batch(leaves3d,shoots,x,y,z,w,h,depth,angle,tone,'broad')
  kit.batch(tassels,clusters,x,y,z,w,h,depth,angle,hue,'broad')
  return h
 }
}
const groves=new WeakMap()

// The lightly foliated vertical trees in the gate views are modelled after
// Ginkgo. The branching angle and number of spurs vary with the trunk node.
function openSpire(seed){
 const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const t=sweep(false),small=sweep(true),sprays=leaves(false,false,false,true),light=leaves(true,false,false,true)
 function limb(path,sides,tile){
  const a=6.28*r()
  t.path(path,sides,tile,a)
  if(sides>4)small.path(path.filter((v,i)=>i%2===0||i===path.length-1),sides,tile,a)
 }
 const nodes=[]
 for(let j=0;j<=33;j++){
  const h=j===0?-.018:j===1?.012:(j-1)*.029
  const p=v(.012*h*sin(h*8.49+.65),h,.016*h*cos(h*9.8)+.017*h)
  nodes.push([p,.0014+.0097*(1-h)+.0083*Math.exp(-38*Math.abs(h)),j<4?.159:.072])
 }
 limb(nodes,16,.539)
 for(let j=0;j<5;j++){
  const a=j*2.399
  limb([[nodes[2][0],.008],[radial(a,.013,.016),.007],[radial(a+.144,.032,.002),.004],[radial(a,.053,-.009),.002]],6,.26)
 }
 function fan(o,theta,rise,size,base){
  const d=radial(theta,.57+r()*.659,rise).normalize()
  const angle=(r()-.5)*2.497,l=size*(.688+r()*.216),w=l*(.666+r()*.153),kind=Math.floor(r()*4)
  const bend=-.036-r()*.227,lum=.811+r()*.519
  sprays.spray(o,d,angle,l,w,kind,bend,lum)
  if(base)light.spray(o,d,angle,l*1.109,w*1.194,kind,bend,lum)
 }
 for(let j=8;j<33;j++){
  const a=j*2.39996+(r()-.5)*.624,origin=nodes[j][0],high=(j-8)/25
  const L=(.114+.061*r())*(1-.817*high*high),rise=(.178+r()*.073)*(1-.78*high**3)
  const arc=[origin]
  for(let i=1;i<=6;i++){
   const q=i/6,dir=a+.087*sin(q*7.4+.68)
   const p=origin.clone().add(radial(dir,L*q*(1.39-.39*q),rise*(.377*q+.623*q*q)))
   arc.push(p)
  }
  const R=.0021+.00181*(1-high)
  limb(arc.map((p,i)=>[p,(1-i*.145)*R]),7,.333)
  for(let i=1;i<=6;i++){
   const from=arc[i],q=i/6
   for(const k of [-1,1]){
    const direction=a+k*(.641+r()*.687)
    const v=high>.853?.54:1
    const p=from.clone().add(radial(direction,(.026+.021*r())*v,(.026+.018*r())*v))
    const end=p.clone().add(radial(direction+k*.031,(.006+.022*r())*v,(.026+.048*r())*v))
    limb([[from,.00118],[p,.00086],[end,.00031]],i%2===1?5:4,.218)
    if((i+j)%3!==1){
     const bud=p.clone().lerp(end,.69).add(radial(direction-k*.665,.013,.003))
     const tip=bud.clone().add(radial(direction-k*.914,.009+.011*q,.026-.014*q))
     t.path([[p,.00054],[bud,.00038],[tip,.00011]],4,.166,a)
    }
    fan(from,direction,.291+r()*.55,.038+.015*r(),i%2===1)
    fan(p,direction-.793*k,.64+r()*.777,.051+r()*.011,i%2===0)
    fan(end,direction+.39*k,.594+r()*.76,.047+r()*.01,true)
    if(i>2)fan(end,direction-1.89*k,.201+r()*.75,.04+r()*.019,false)
   }
   fan(from,a,.767+q,.054,q>.639)
  }
 }
 for(let i=0;i<7;i++)fan(nodes[33][0],i*2.513,.83+r(),.057,true)
 const stem=t.geometry(),feathers=sprays.geometry()
 stem.farShell=small.geometry();stem.userData.distScale=.48
 feathers.farShell=light.geometry();feathers.userData.distScale=.44
 return {stem,feathers}
}
export function ginkgo(kit,env){
 const mesh=[openSpire(228),openSpire(9917)]
 const bark=timber(kit,'银杏 · 树皮','bark_brown_02')
 const m=new T.MeshLambertMaterial({map:typeof document==='undefined'?null:tex('ginkgo.webp',true),alphaTest:.258,vertexColors:true,side:T.DoubleSide})
 m.name='银杏 · 扇叶'
 const green=leafLight(m,kit,'ginkgo')
 return (x,z,h,w,id,a,tint)=>{
  const {stem,feathers}=mesh[id]
  kit.batch(stem,bark,x,.074,z,h*w,h,h*w,a,null,'broad')
  kit.batch(feathers,green,x,.074,z,h*w,h,h*w,a,tint,'broad')
  kit.obstacles.push({x,z,r:.0122*h*w,kind:'tree',crown:h})
  env.reserve(x,z,h*.179)
  env.ao(x,z,h*.39,h*.364,.089)
  env.ao(x,z,h*.128,h*.129,.09)
 }
}

// Diffuse, normals and roughness for bark stay continuous across the wash
// boundary. Apply the lime tint in the lower metre, with a ragged top edge.
export function timber(kit,name,texture,lime=false){
 const image=typeof document==='undefined'?()=>null:tex
 const bark=new T.MeshStandardMaterial({map:image(texture+'_diff_1k.jpg',true),
  normalMap:image(texture+'_nor_gl_1k.jpg'),roughnessMap:image(texture+'_arm_1k.jpg'),side:T.DoubleSide,roughness:.895,color:0xe4dfd9})
 bark.name=name;bark.normalScale.setScalar(.739)
 const woodShadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 bark.userData.depth=woodShadow
 for(let mat of [bark,woodShadow]){
  mat.customProgramCacheKey=()=>'campus-wood-'+lime
  mat.onBeforeCompile=s=>{
   gust(s,kit)
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 worldLeaf=(instanceMatrix*vec4(position,1.)).xyz;
    vec2 shift=campusWind(worldLeaf)*(.066*smoothstep(.197,.889,position.y));
    transformed.x+=dot(shift,instanceMatrix[0].xz)/max(.021,dot(instanceMatrix[0].xz,instanceMatrix[0].xz));
    transformed.z+=dot(shift,instanceMatrix[2].xz)/max(.021,dot(instanceMatrix[2].xz,instanceMatrix[2].xz));
   `)
   if(mat!==bark||!lime)return
   s.vertexShader='varying vec2 limewash;\n'+s.vertexShader.replace('#include <project_vertex>',`
    limewash.x=worldLeaf.y-instanceMatrix[3].y;
    limewash.y=1.126+.131*sin(dot(instanceMatrix[3].xz,vec2(5.49,1.8)));
    #include <project_vertex>`)
   s.fragmentShader='varying vec2 limewash;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float fleck=smoothstep(.011,.184,dot(diffuseColor.rgb,vec3(.214,.706,.08)));
    float edge=.031*sin(vMapUv.x*11.676)+.042*fleck;
    float cover=(1.-smoothstep(limewash.y+edge,limewash.y+edge+.041,limewash.x))*
                  (.64+.23*fleck)*smoothstep(.046,.375,limewash.x+.146*fleck);
    vec3 chalk=vec3(.658,.642,.551)*(.69+.405*fleck);
    diffuseColor.rgb=mix(diffuseColor.rgb,chalk,cover);
   `)
  }
 }
 return bark
}

export function roundTrees(kit,env,white=false){
 const image=typeof document==='undefined'?()=>null:tex
 if(!groves.has(kit)){
  const groups=[]
  const m=new T.MeshLambertMaterial({map:image('camphor.webp',true),alphaTest:.241,vertexColors:true,side:T.DoubleSide})
  m.name='圆冠乔木 · 叶丛'
  groves.set(kit,{groups,shoots:leafLight(m,kit,'round'),wood:[]})
 }
 const {groups,shoots,wood}=groves.get(kit)
 const group=groups[+white]??=(white?[specimen(721,.977,.016,true),specimen(505,1.094,-.069,true)]:[specimen(1962,.954,.027),specimen(5688,1.166,-.034)])
 const bark=wood[+white]??=timber(kit,white?'圆冠乔木 · 涂白':'圆冠乔木 · 树皮','bark_brown_02',white)
 let total=0
 return function plant(x,z,h,width,form,yaw,tint=0xffffff,y=.071){
  if(form>=2&&!group[form]){
   // Tall trees in the narrow grass verge in front of the two glazed
   // blocks. Extend the branch tips out over the walk and prune the rear.
   const open=group[form]=specimen(form===2?14817:45031,form===2?1.16:1.096,form===2?.087:-.079,true,0,true)
   for(let geo of [open.stem,open.stem.farShell,open.leaves3d,open.leaves3d.farShell]){
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
     const h=pos.getY(i),z=pos.getZ(i)
     const d=z+Math.max(0,h-.27)*.17
     pos.setZ(i,d<-.039?-.039-.044*Math.tanh((-d-.039)/.044):d)
    }
    if(geo===open.stem||geo===open.stem.farShell)geo.computeVertexNormals()
    geo.computeBoundingSphere()
   }
  }
  const {stem,leaves3d}=group[form]
  const w=h*width
  kit.batch(stem,bark,x,y,z,w,h,w,yaw,null,'broad')
  kit.batch(leaves3d,shoots,x,y,z,w,h,w,yaw,tint,'broad')
  env.reserve(x,z,h*.309)
  kit.obstacles.push({x,z,r:.024*w,kind:'tree',crown:h})
  env.ao(x,z,w*.954,w*.89,y+.014)
  env.ao(x,z,w*.26,w*.227,y+.019)
  total++
  return total
 }
}

