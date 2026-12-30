// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | dbaf46d817c2672f
// Runtime garment constraints and campus accessories. Rig space is +Z forward.
import * as T from './three.module.js'

const V=()=>new T.Vector3()
const s=V(),u=V(),v=V(),l=V(),r=V(),left=V(),right=V(),hip=V()
const inverse=new T.Matrix4(),pi=Math.PI
// Two octagonal rings weighted into the high pleats. The front and back
// envelopes follow BOTH legs, so the cloth does not simply split in half.
export function fitPleats(person,time=0,seated=false,ground=null){
 const b=person.bones
 if(!b.hem_0_0)return
 const h=b.hips
 const base=person.scale/.955
 inverse.copy(h.matrixWorld).invert()
 hip.setFromMatrixPosition(h.matrixWorld)
 l.setFromMatrixPosition(b.calf_L.matrixWorld)
 r.setFromMatrixPosition(b.calf_R.matrixWorld)
 left.setFromMatrixPosition(b.foot_L.matrixWorld)
 right.setFromMatrixPosition(b.foot_R.matrixWorld)
 for(let j=0;j<2;j++){
  const frac=j?.532:.024
  u.copy(l).lerp(left,frac)
  v.copy(r).lerp(right,frac)
  const centerX=(u.x+v.x)*.5
  const centerZ=(u.z+v.z)*.5
  const span=Math.abs(u.z-v.z),skew=Math.min(.045,span*.25)
  const front=(.161-j*.022)*seated+((.178+.021*j)*base+Math.max(0,span*.5-.064))*(1-seated)
  const side=(.242+.022*j)*base+Math.min(.04,Math.abs(u.x-v.x)*.08)
  const hemY=(u.y+v.y)*.5
  // When the rear heel folds high in flight a mid-calf envelope alone
  // misses the back of the free shin. Extend the rear pleats only then.
  const raised=Math.max(left.y,right.y)
  const flight=T.MathUtils.smoothstep(raised,.147,.276)*(1-seated)
  const extra=Math.max(0,centerZ-Math.min(left.z,right.z)+.149-front)*flight
  for(let k=0;k<8;k++){
   const a=k*pi*.25,cos=Math.cos(a),sin=Math.sin(a)
   const sway=.008*Math.sin(time*2.023+a*3+j*.5)
   const move=sin*Math.sign(u.z-v.z)*skew
   const bodyZ=cos<0?centerZ*(1-seated)+(.032+j*.055)*seated:centerZ
   const reach=cos<0?.127*seated+front*(1-seated)+extra:front
   s.set(centerX*.78+sin*(side+sway),hemY+.013*Math.sin(2*a+time*2.143)+
    (seated*(j?.01:.071)*Math.max(0,cos)),
    bodyZ+cos*(reach+sway)+move)
   // Keep the lower pleats just over the tread on either side of a
   // diagonal approach. Only the exposed hem can reach the stone.
   if(j&&ground&&!seated){
    const {position,scale,rotation}=person.root
    const sn=Math.sin(rotation.y),cs=Math.cos(rotation.y)
    const x=position.x-s.x*scale.x*cs-s.z*scale.z*sn
    const z=position.z+s.x*scale.x*sn-s.z*scale.z*cs
    // The cloth between two hem joints can project over a higher tread.
    const ledge=(dx,dz)=>ground(x+dx,z+dz,position.y)-position.y
    const gap=Math.max(ledge(0,0),ledge(.067,0),ledge(-.067,0),ledge(0,-.067),ledge(0,.067))
    if(gap>.105&&gap<.485)s.y+=clip((gap+.082)/scale.y-s.y,0,.162)
   }
   const panel=b['hem_'+j+'_'+k]
   panel.position.copy(s.applyMatrix4(inverse))
   panel.updateMatrixWorld(true)
  }
 }
}

import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
import {actor,glasses,daypack,phoneMesh,bend,axes,drive,basis,at,turn} from './people.js'

export const members=['mint-man','mint-woman','campus-pony','campus-bob','campus-sport','sx-studio','sx-linen','sx-denim']
// Every row is a wardrobe assembled on one actual mesh. The programme can
// assign a context-specific hand prop independently of the worn equipment.
// body · vertical scale · equipment · shirt palette · lower palette · width
export const outfits=[
 [0,1.013,'',0,1,.989],[1,.97,'',0,0,1.011],[2,1.012,'pack',3,1,.99],[3,.958,'tote glasses',2,4,1.025],
 [4,1.027,'phones',6,2,1.019],[5,.973,'glasses pack',4,0,1.041],[6,1.018,'',0,1,.985],[7,.994,'pack',2,4,1.008],
 [0,.975,'pack glasses',4,2,1.015],[1,1.008,'tote',1,1,.975],[2,.962,'visor',5,2,1.01],[3,1.012,'pack',6,1,.968],
 [4,.989,'cap',1,4,.982],[5,1.026,'phones',3,3,.977],[6,.975,'tote glasses',4,2,1.011],[7,1.045,'cap glasses',5,2,.967],
 [0,.989,'phones',2,4,1.042],[1,.947,'glasses pack',5,3,1.015],[2,1.044,'glasses tote',1,4,.981],[3,.984,'phones',0,2,1.03],
 [4,.967,'pack glasses',4,3,1.02],[5,1.005,'cap',5,1,1.01],[6,.983,'pack',6,0,.96],[7,1.011,'tote',1,3,1.029],
 [0,1.038,'cap',5,3,.973],[1,.992,'phones',3,4,1.026],[2,.999,'',6,0,.965],[3,.996,'glasses',5,3,.988],
 [4,1.035,'',0,1,.995],[5,.986,'tote',0,4,1.03],[6,.965,'visor',1,2,1.016],[7,.981,'phones',4,0,1.035]
]
// Extra arrival cohorts. Pair a different outfit AND fitted accessory or
// headwear on each mesh. Pool entries are unique while in use, including
// when two independent routes cross after they were first activated.
const second=[
 ['glasses','visor','phones glasses','cap glasses','phones pack'],
 ['glasses','visor','cap glasses','tote glasses','phones pack'],
 ['phones','cap','glasses','visor glasses','cap glasses'],
 ['visor','cap','phones glasses','cap glasses','visor glasses'],
 ['visor','glasses','phones glasses','cap glasses','visor glasses'],
 ['visor','glasses','phones glasses','cap glasses','visor glasses'],
 ['phones','glasses','cap','cap glasses','visor glasses'],
 ['visor','glasses','cap','phones glasses','visor glasses']
]
for(let j=0;j<5;j++)for(let i=0;i<members.length;i++){
 const equip=second[i][j]
 outfits.push([i,[.988,1.014,.965,1.025,.979][(j+i)%5],equip,(2*i+3*j+1)%7,(i+2*j+1)%5,[1.025,.991,.977,1.032,1.022][(2*i+j)%5]])
}
const tops=[0xf4f4f0,0x7c9eab,0xd7937e,0xc8af86,0x607974,0x75829a,0xbfb9a3]
const bottoms=[0xf5f5f5,0xe9e2cf,0xb5bac2,0x909ba5,0xb1ada8]
const V3=(...a)=>new T.Vector3(...a)
const props=new Map()
const knit=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide})
function accessory(kind,tone=0){
 const key=kind==='tote'?kind+tone:kind
 if(props.has(key))return props.get(key).clone()
 const cells=[]
 const add=(color,g)=>{
  const part=g.index?g.toNonIndexed():g
  part.deleteAttribute('uv')
  const c=new T.Color(color),rgb=new Float32Array(part.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  part.setAttribute('color',new T.BufferAttribute(rgb,3))
  cells.push(part)
  if(g!==part)g.dispose()
 }
 function box(c,x,y,z,w,h,d,a=0){
  add(c,new T.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z))
 }
 function curve(c,r,pts,segments=14){
  add(c,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),segments,r,6,false))
 }
 function oval(c,x,y,z,w,h,d){
  add(c,new T.SphereGeometry(1,16,10).scale(w,h,d).translate(x,y,z))
 }
 switch(kind){
 case 'phones':
  curve(0x353a40,.011,[[-.104,.046,.009],[-.099,.112,-.005],[-.062,.155,-.009],[0,.172,-.014],[.062,.155,-.009],[.099,.112,-.005],[.104,.046,.009]],22)
  for(let s of [-1,1]){
   oval(0x25282a,.091*s,.038,-.002,.021,.05,.043)
   oval(0xc5c6ba,.103*s,.038,-.002,.014,.044,.04)
   oval(0x565551,.113*s,.037,-.002,.007,.029,.028)
  }
  break
 case 'visor':
 case 'cap':{
  const c=kind==='cap'?0x314656:0xe0dfcf
  if(kind==='cap'){
   // A tailored crown with a fuller brow leaves space for the fringe.
   const radius=t=>Math.sqrt(Math.max(0,1-Math.cos(t)**3.3))
   const crown=new T.SphereGeometry(1,24,12,0,pi*2,0,pi*.47)
   const a=crown.attributes.position
   for(let i=0;i<a.count;i++){
    const t=Math.acos(a.getY(i)),r=t?radius(t)/Math.sin(t):0
    a.setXYZ(i,a.getX(i)*r,a.getY(i),a.getZ(i)*r)
   }
   crown.computeVertexNormals()
   add(c,crown.scale(.119,.092,.12).translate(0,.091,-.005))
   oval(0x182b3a,0,.182,-.005,.009,.005,.009)
   for(let i=0;i<6;i++){
    const a=i*pi/3
    curve(0x506271,.0015,Array.from({length:5},(_,j)=>{
     const t=j*.37
     return [.119*Math.cos(a)*radius(t),.091+.092*Math.cos(t),-.005+.12*Math.sin(a)*radius(t)]
    }),8)
   }
  }
  add(c,new T.CylinderGeometry(.118,.12,.029,28,1,true).translate(0,.096,-.005))
  const bill=new T.SphereGeometry(1,24,8).scale(.094,.004,.064).translate(0,.089,.127)
  const pos=bill.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)-1.84*pos.getX(i)**2-.13*(pos.getZ(i)-.124))
  bill.computeVertexNormals()
  add(c,bill)
  curve(kind==='cap'?0x93a7aa:0x536a71,.0014,[[-.092,.073,.129],[-.068,.075,.17],[0,.081,.19],[.068,.075,.17],[.092,.073,.129]])
  break
 }
 case 'tote':{
  // Curved woven panel with a turned lip, folded base and two continuous
  // cotton straps. The opening stays behind the free arm.
  const [brim,cream,edge]=[[0x765947,0xdecfb1,0xb39170],[0x4d4940,0x97a992,0x677762],
     [0x514848,0xb89f92,0x84665a]][tone]
  const vertices=[],faces=[]
  const shape=t=>Math.sign(t)*Math.abs(t)**.374
  const contour=(i,h,r=1)=>{
   const t=i*pi/16,w=h/.314
   return [.288+r*(.035+.009*w)*shape(Math.sin(t))-.017*w+.002*Math.sin(3*t+w),
    -.411+h+.005*Math.cos(t*2)*w,-.027+r*(.143+.012*w)*shape(Math.cos(t))-.021*w]
  }
  for(let j=0;j<5;j++)for(let i=0;i<32;i++){
   const v=contour(i,[0,.015,.078,.267,.314][j],[.84,.97,1.025,1,.99][j])
   vertices.push(...v)
   if(j){
    const a=32*j+i,b=32*j+(i+1)%32
    faces.push(a-32,b-32,a,a,b-32,b)
   }
  }
  const panel=new T.BufferGeometry()
  panel.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  panel.setIndex(faces);panel.computeVertexNormals()
  add(cream,panel)
  for(const [h,tint] of [[.019,edge],[.296,edge],[.314,brim]])
   curve(tint,h>.31?.004:.0017,Array.from({length:33},(_,k)=>contour(k,h,1.014)),44)
  for(const s of [-1,1]){
   const x=.271+s*.031
   curve(brim,.006,[[x,-.122,-.134],[.252+.029*s,.065,-.113],[.195+.021*s,.218,-.056],
    [.151+.004*s,.246,.014],[.164+.015*s,.237,.082],[.209+.029*s,.129,.133],[x,-.121,.058]],20)
   for(const z of [-.134,.058])box(brim,x,-.131,z,.013,.059,.023)
  }
  box(0x58776b,.321,-.243,-.041,.004,.092,.131)
  for(let i=0;i<3;i++)box(0xece7cf,.324,-.226-i*.015,-.046,.003,.006,.094-i*.013)
  break
 }
 case 'book':
  for(let d of [-1,1]){
   const a=d*.293
   box(0x425e61,.070*d,0,.012,.148,.198,.017,a)
   box(0xeae3d1,.068*d,0,0,.143,.193,.019,a)
   for(let i=0;i<10;i++)box(0x7d827e,.069*d,.059-i*.012,-.0105,.093,.002,.001,a)
  }
  box(0xac8441,0,-.022,.014,.005,.188,.002)
  break
 case 'parcel':
  box(0xc3986a,0,0,0,.297,.174,.229)
  box(0x937454,0,0,0,.041,.176,.231)
  box(0xf1eee2,.064,.089,.003,.084,.002,.119)
  for(let i=0;i<9;i++)box(0x5d6362,.042+i*.004,.0902,-.018,.003,.001,.022)
  break
 case 'bottle':
  add(0x859c8f,new T.CylinderGeometry(.033,.034,.171,14).translate(0,.003,0))
  add(0xb9bcb1,new T.CylinderGeometry(.03,.032,.019,14).translate(0,.096,0))
  add(0x47675a,new T.CylinderGeometry(.025,.03,.021,14).translate(0,.112,0))
  break
 case 'tray':
  box(0x678b86,0,0,0,.325,.022,.242)
  add(0xe5dbc8,new T.CylinderGeometry(.075,.061,.039,16).translate(-.068,.029,0))
  add(0xf2eee3,new T.CylinderGeometry(.062,.036,.058,16).translate(.075,.04,-.005))
  oval(0xeaddbf,.075,.07,-.005,.058,.021,.057)
  for(let i=-1;i<=1;i++)oval(i===1?0x547344:0x9e5431,-.063+i*.021,.052,.013*i,.029,.015,.023)
  break
 default:throw new Error('Unknown accessory '+kind)
 }
 const merged=mergeGeometries(cells)
 for(let cell of cells)cell.dispose()
 const mesh=new T.Mesh(merged,knit)
 mesh.name='校园 · '+kind;mesh.castShadow=mesh.receiveShadow=true
 props.set(key,mesh)
 return mesh.clone()
}

export async function loadWardrobe(kit){
 const registry=new Map()
 for(const data of Object.values(kit.residents?.cache||{}))registry.set(data.id,data)
 const loader=new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder)
 if(kit.hallCodec)loader.setKTX2Loader(kit.hallCodec)
 const missing=[]
 await Promise.all(members.slice(0,5).map(async id=>{
  try{
   const files=await Promise.all([0,1,2].map(i=>loader.loadAsync('./assets/crowd/'+id+'-'+i+'.glb')))
   const skins=files.map(f=>{
    let mesh
    f.scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o})
    if(!mesh||!mesh.geometry.attributes._style||mesh.skeleton.bones.length!==(id==='mint-woman'?71:55))throw Error('Rig mismatch '+id)
    return mesh
   })
   const material=skins[0].material
   if(!material.map)throw Error('Missing fabric '+id)
   material.map.anisotropy=4
   for(let j=1;j<3;j++)skins[j].material=material
   registry.set(id,{id,name:id,model:files[0].scene,skins,animations:files[0].animations})
  }catch(e){
   console.warn('校园人群未能加载 '+id,e)
   missing.push(id)
  }
 }))
 // Prepare one shared footprint per rig while campus meshes load. The
 // first student on a staircase should only need a normal pose update.
 for(const id of members){
  const data=registry.get(id)
  if(data?.skins?.[0])data.treads??=treadSamples(data.skins[0])
 }
 return {registry,missing}
}

function customise(material,model,shirt,pants){
 const former=material.onBeforeCompile
 const mint=model.startsWith('mint')
 const coat=new T.Color(tops[shirt]),jeans=new T.Color(bottoms[pants])
 if(model==='mint-man'){
  const factors=[[1,1,1],[.86,1.25,1.04],[2.5,1.39,1.09],[1.5,1.46,.913],[1.17,1.81,1.1],[1.6,1.81,2.1],[1.74,1.32,1.05]]
  coat.fromArray(factors[shirt])
 }
 material.customProgramCacheKey=()=>mint?'campus-knit-mint-3':'campus-knit-cohorts-2'
 material.onBeforeCompile=p=>{
  former(p)
  p.uniforms.sxCoat.value=coat;p.uniforms.sxJeans.value=jeans
  if(mint){
   p.uniforms.sxNavy={value:+(model==='mint-man')}
   // The source mesh has a continuous texture, including large triangles
   // crossing the neckline. Resolve the tint in rest space and by fabric
   // colour so that interpolated part IDs cannot create bright sawteeth.
   p.vertexShader='varying vec3 sxRest;\n'+p.vertexShader
    .replace('sxPart=_style;','sxPart=_style;sxRest=position;')
   p.fragmentShader='uniform float sxNavy; varying vec3 sxRest;\n'+p.fragmentShader
    .replace('if(abs(sxPart-5.)<.4)diffuseColor.rgb*=sxCoat;',`
    vec3 sxBase=diffuseColor.rgb;
    float sxPiece=smoothstep(2.72,4.98,sxPart);
    float sxCentre=1.-smoothstep(.154,.204,abs(sxRest.x));
    float sxShirt=smoothstep(.296,.56,sxBase.g);
    float sxGrey=smoothstep(.064,.116,sxBase.g)*(1.-smoothstep(.19,.287,sxBase.g));
    float sxDark=1.-smoothstep(.037,.118,sxBase.g);
    float sxWhite=smoothstep(.404,.675,min(sxBase.r,sxBase.g));
    // The pleats turn under the blouse. Restore a neutral skirt value
    // where the fused cuff was removed from the original waist.
    float sxFold=sxCentre*(1.-smoothstep(.173,.226,sxRest.y));
    float sxEdge=(1.-sxNavy)*sxFold*sxWhite*sxPiece;
    sxBase=mix(sxBase,vec3(.223,.256,.282),sxEdge*.91);
    vec3 sxWoman=mix(sxJeans,sxCoat,sxShirt*(1.-sxFold));
    vec3 sxMan=mix(mix(vec3(1.),sxCoat,sxDark),sxJeans,sxGrey);
    float sxShoe=smoothstep(-.902,-.871,sxRest.y);
    diffuseColor.rgb=sxBase*mix(vec3(1.),mix(sxWoman,sxMan,sxNavy),sxPiece*sxShoe);
    `)
    .replace('if(abs(sxPart-10.)<.4)diffuseColor.rgb*=sxJeans;','')
    .replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     roughnessFactor=max(.55,roughnessFactor);
    `)
  }
 }
}
// Local dimensions in metres, fitted to the eight packed head and shoulder
// profiles. The cap band, ear pads, handset and bag have different anchors.
// [cap half width, front-back radius, band y, crown y, rear shift, centre x,
//  headset x scale, ear height, phone distance, shoulder y, pack y scale]
const fitting=[
 [.103,.111,.098,.214, .001,   0,    1.063,.046,.088,.264,.987],
 [.114,.121,.088,.202,-.015,   0,    1.184,.043,.122,.219,.972],
 [.088,.113,.078,.17, -.015,   0,     .987,.041,.086,.225,.851],
 [.117,.127,.081,.182,-.009,-.006,  1.202,.043,.118,.233,.865],
 [.101,.124,.077,.18, -.008,-.005,  1.036,.041,.094,.252,.986],
 [.099,.121,.082,.189,-.004,-.003,  1.018,.042,.085,.269,1.017],
 [.095,.112,.079,.169,-.002,   0,    1.078,.04, .1,  .225,.867],
 [.089,.118,.08, .192,-.015,   0,     .983,.042,.083,.26, .983]
]
function wear(part,label,m){
 const [width,depth,band,top,offset,x,pads,ears,,shoulder]=fitting[m]
 if(label==='tote'){
   part.position.y=shoulder-.246
 }else if(label==='cap'||label==='visor'){
   const rise=label==='visor'?.024:.018,sy=(top-band-rise)/.088
   part.position.set(x,band+rise-.096*sy,offset+.009)
   part.scale.set(width/.119,sy,depth/.12)
   part.rotation.x=-.032
 }else if(label==='phones'){
   const sy=(top-ears)/.134
   part.scale.set(pads,sy,1)
   part.position.set(x,ears-.038*sy,.002)
 }
}

export function makeStudent(parent,registry,style,contact){
 const [m,h,extras,shirt,pants,w]=outfits[style],id=members[m]
 const data=registry.get(id)
 if(!data)return null
 // Reuse the production solver and inverse bind matrices without implicitly
 // dressing the old protagonist or rider. Props below are selected per cohort.
 const person=actor(parent,data.cohort??={...data,name:id},style)
 const {root,bones,figures,rig}=person
 root.name='校园学生 · '+id+' · '+style
 root.scale.set(h*w,h,h)
 const glassesOn=extras.includes('glasses')
 const fixed=[]
 for(const label of extras.split(' ')){
  if(!label||label==='pack')continue
  const part=label==='glasses'?glasses():accessory(label,(m+Math.floor(style/8))%3)
  wear(part,label,m)
  if(label==='tote'){
   bones.chest.add(part)
  }else{
   if(label==='glasses'){
    part.scale.setScalar(m===1?.94:.982)
    part.position.set(0,m<=1?.012:.003,m===1?.016:m===0?.013:-.002)
   }
   bones.head.add(part)
  }
  fixed.push(part)
 }
 let bag=null,lightbag=null
 if(extras.includes('pack')){
  bag=daypack((m+shirt)%3)
  lightbag=daypack((m+shirt)%3,true)
  for(const part of [bag,lightbag]){
   const thin=m===2||m===4
   part.scale.set(m<=1?.959:.918,fitting[m][10],thin?.85:m===5?1.037:.956)
   part.position.y=-.005
  }
  bones.chest.add(bag,lightbag)
 }
 for(const mesh of figures)customise(mesh.material,id,shirt,pants)
 const shadow=new T.Mesh(contact,contactMaterial)
 shadow.renderOrder=2;shadow.name='校园学生 · 接触阴影'
 root.add(shadow)
 const propCache=new Map()
 let umbrella,chosen=null
 function choose(label){
  if(chosen)chosen.visible=false
  if(!label){chosen=null;return null}
  if(!propCache.has(label)){
   const obj=label==='phone'?phoneMesh():accessory(label)
   obj.name='随身 · '+label
   rig.add(obj);propCache.set(label,obj)
  }
  chosen=propCache.get(label)
  chosen.visible=true
  return chosen
 }
 function visual(distance,q,inside,sit,rain,styleBias){
  person.lod(distance*styleBias,q)
  const near=figures[0].visible,middle=figures[1].visible
  for(const part of fixed)part.visible=(near||middle)&&(!sit||part.name!=='校园 · tote')
  if(bag){
   bag.visible=near&&!sit
   lightbag.visible=!near&&!sit
  }
  if(rain&&!umbrella)umbrella=person.equip(style%5)
  if(umbrella)umbrella.visible=rain
  for(const mesh of figures)mesh.castShadow=distance<[10,18,28,35][q]
  shadow.visible=!sit&&distance<31
  shadow.position.y=.013
  return near?0:middle?1:2
 }
 return {person,root,id,style,extras,choose,visual,glassesOn}
}
let contactMaterial
export function contactShadow(source){
 contactMaterial=source.clone()
 contactMaterial.opacity=.45
 return new T.PlaneGeometry(.78,.56).rotateX(-pi/2)
}

const callTilt=new T.Quaternion().setFromEuler(new T.Euler(.039,-1.433,.226,'YXZ'))
const hands={phone:'phone',call:'phone',book:'book',parcel:'parcel',drink:'bottle',tray:'tray'}
const rightAxis=V3(1,0,0),upAxis=V3(0,1,0)
const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const soften=x=>(x=clip(x),x*x*(3-2*x))
// Solve in the same pre-root frame as walking/cycling. Changes after the
// AnimationMixer sample are restored on the next sample by actor.restore().
export function gesture(s,action,time,mix=1,seated=false){
 const p=s.person
 const scale=p.scale
 const {head,chest}=p.bones
 const k=soften(mix)
 const h=seated?1.046:1.178
 const t=time+.45*s.style
 const lift=.009*Math.sin(t*2.1)
 const talking=action==='talk'||action==='call'
 // A headset user answers on speaker. Don't place a second rigid device
 // through the earcup. Keep the natural speech motion while checking the screen.
 if(action==='call'&&s.extras.includes('phones'))action='phone'
 const item=s.choose(k>.16?hands[action]:null)
 const read=action==='book'||action==='phone'
 const shade=s.extras.includes('cap')||s.extras.includes('visor')
 const beat=soften(1.65*Math.sin(t*1.04+.607*Math.sin(t*1.795))-.25)
 const water=action==='drink'?soften(1.45*Math.sin(t*1.1)+.05):0
 const stretch=action==='stretch'
 const wave=action==='wave'
 head.rotateY((.074*Math.sin(.95*t)+(talking?.114*Math.sin(.83*t):0))*k)
 head.rotateX(((read?(shade?.263:.392):0)+(talking?.071*Math.sin(t*3.21):0)-.15*water-.104*+stretch)*k)
 chest.rotateY(talking?.105*Math.sin(.76*t)*k:.019*Math.sin(.54*t)*k)
 chest.rotateX(.014*Math.sin(t*2.7)+.011*Math.sin(t*1.61))
 chest.updateMatrixWorld(true)
 if(item){
  const a=action
  if(a==='book'){
   item.position.set(0,h+.027+lift,.371)
   item.rotation.set(.624+.018*Math.sin(t*.82),.01,.022*Math.sin(t*.72))
  }else if(a==='phone'){
   item.position.set(-.082,h+.041+lift,.34)
   item.rotation.set(.423,-.19,.069+.027*Math.sin(.8*t))
  }else if(a==='call'){
   const orientation=basis(head),distance=fitting[outfits[s.style][0]][8]
   item.position.set(-distance,-.012,.028).applyQuaternion(orientation).add(at(head))
   item.quaternion.copy(orientation).multiply(callTilt)
  }else if(a==='parcel'||a==='tray'){
   item.position.set(0,h-(a==='parcel'?.106:.079)+lift,.329)
   item.rotation.set(.02*Math.sin(t*.7),.019*Math.sin(t*1.18),.015*Math.sin(t*.65))
  }else{
   item.position.set(-.187+.154*water,h-.184+.561*water+lift,.293-.115*water)
   item.rotation.set(-1.758*water,.024,.113-.263*water)
  }
  if(a!=='call')item.position.multiplyScalar(scale)
 }
 // Phone fades in and out during role changes or standing up. "call"
 // still drives head/chest, but its arm IK requires a visible handset.
 if(!item&&action!=='talk'&&!stretch&&!wave)return
 for(const limb of p.limbs){
  const {side,arm,forearm,hand,digits}=limb
  const both=['book','parcel','tray','stretch'].includes(action)
  if(side>0&&!both)continue
  let target,along,edge
  const palm=(x,y,z)=>V3(x,y,z).applyQuaternion(item.quaternion).add(item.position)
  if(action==='phone'){
   const m=outfits[s.style][0],small=m===1||m===2||m===3||m===6
   target=palm(small?-.106:-.113,-.055,small?-.003:-.0038)
   along=V3(.952,.28,.291).applyQuaternion(item.quaternion)
   edge=V3(-.266,.968,0).applyQuaternion(item.quaternion)
  }else if(action==='book'){
   target=palm(.179*side,-.074,-.052)
   along=V3(-side*.764,.225,.637)
   edge=V3(.077*side,.977,-.11)
  }else if(action==='tray'||action==='parcel'){
   target=palm(side*.182,action==='parcel'?-.061:-.026,-.043)
   along=V3(-.84*side,-.06,.583)
   edge=V3(-.046*side,.898,-.116)
  }else if(action==='call'){
   const m=outfits[s.style][0]
   target=palm(.011,-.094,m===1||m===2||m===3||m===6?.023:.0254)
   along=V3(-.193,.972,-.091).applyQuaternion(item.quaternion)
   edge=V3(.986,.196,0).applyQuaternion(item.quaternion)
  }else if(action==='drink'){
   target=palm(-.048,-.028,-.069)
   along=V3(.495,.002,.816).applyQuaternion(item.quaternion)
   edge=V3(-.04,1,.019).applyQuaternion(item.quaternion)
  }else if(stretch){
   const sw=.044*Math.sin(.947*t)
   target=V3((.098+sw)*side,2.03,.017+sw).multiplyScalar(scale)
   along=V3(-side*.686,.889,.121);edge=V3(-side,.458,.04)
  }else if(wave){
   target=V3(-.335+.074*Math.sin(6.31*t),1.672+.03*Math.sin(1.61*t),.19).multiplyScalar(scale)
   along=V3(.15*Math.sin(6.31*t),1,.13);edge=V3(.979,-.229,.018)
  }else{
   target=V3(-.264-.06*beat,1.031+.187*beat,.216+.071*beat).multiplyScalar(scale)
   along=V3(.43,.194+.252*beat,.734);edge=V3(-.42,.86,.1)
  }
  const elbowPole=action==='call'?V3(-.749,-1.035,1.22):action==='drink'?V3(-.718,-1,.927):
    stretch?V3(.794*side,.057,.482):wave?V3(-.728,-.931,.52):V3(.524*side,-.706,-.257)
  bend(arm,forearm,hand,at(hand).lerp(target,k),elbowPole)
  const src=axes(at(digits[0][0]).sub(at(digits[3][0])),at(digits[1][0]).sub(at(hand)))
  const dst=axes(edge,along)
  const start=basis(hand)
  drive(hand,start.clone().slerp(dst.multiply(src.invert()).multiply(start),k))
  if((action==='call'||action==='phone')&&limb.thumb[2]){
   const [thumb,,tip]=limb.thumb,pivot=at(thumb)
   const aim=action==='call'?palm(.05,-.025,.014):palm(-.009,.011+.005*Math.sin(t*2),-.0221)
   const toward=aim.sub(pivot).normalize()
   const align=new T.Quaternion().setFromUnitVectors(at(tip).sub(pivot).normalize(),toward)
   drive(thumb,new T.Quaternion().slerp(align,k).multiply(basis(thumb)))
  }
  if(action==='call'||action==='phone'){
   // A live animation may keep the fingers in an open pose. Bring the
   // finger pads onto the back and leave the thumb at the device edge.
   for(const [i,chain] of digits.entries()){
    const from=at(chain[2]).sub(at(chain[0])).normalize()
    const to=(action==='call'?V3(-.163-.036*i,.973,-.037):
      V3(.97,.254-.077*i,-.028)).normalize().applyQuaternion(item.quaternion)
    const q=new T.Quaternion().setFromUnitVectors(from,to)
    drive(chain[0],new T.Quaternion().slerp(q,k).multiply(basis(chain[0])))
   }
   continue
  }
  const bendRad=wave?-.32:stretch?-.16:talking?.006:.235
  if(p.figures[0].visible){
   const roll=at(digits[0][0]).sub(at(digits[3][0])).normalize().multiplyScalar(-side)
   for(const chain of digits)for(const bone of chain)drive(bone,turn(roll,k*bendRad).multiply(basis(bone)))
  }
 }
}

const shoeSample=V3()
// Keep the sole, heel and toe extrema for each shared mesh. The lowest
// point alone misses the riser when the toe reaches the next tread.
// Include heels primarily weighted to a calf on the fitted campus rigs.
function treadSamples(mesh){
 const {position,skinIndex,skinWeight}=mesh.geometry.attributes
 const bones=mesh.skeleton.bones,outline=[],cells=new Map(),sole=[[],[]],seen=new Set()
 for(const slope of [.37,1.54,6])for(let j=0;j<16;j++){
  const a=j*pi/8
  outline.push({x:slope*Math.cos(a),z:slope*Math.sin(a),li:-1,ri:-1,l:-Infinity,r:-Infinity})
 }
 for(let i=0;i<position.count;i++){
  const y=position.getY(i)
  if(y>-.601)continue
  let part=0
  for(let k=1;k<4;k++)if(skinWeight.getComponent(i,k)>skinWeight.getComponent(i,part))part=k
  const name=bones[skinIndex.getComponent(i,part)].name
  if(!/^(?:foot|toe|calf)_[LR]$/.test(name))continue
  const x=position.getX(i),z=position.getZ(i),left=name.endsWith('_L')
  const key=x+','+y+','+z
  if(!seen.has(key)){
   seen.add(key)
   sole[left?0:1].push(i)
  }
  // Store the dense pass separately so the normal outline stays small.
  if(y>-.761)continue
  // On a pitched shoe a tread may meet the midsole between hull points.
  if(y<-.811){
   const cell=Math.floor(x*56)*128+Math.floor(z*56)
   const prev=cells.get(cell)
   if(!prev||y<prev.y)cells.set(cell,{i,left,y})
  }
  for(const p of outline){
   const score=x*p.x+z*p.z-y
   if(left){
    if(score>p.l){p.l=score;p.li=i}
   }else if(score>p.r){p.r=score;p.ri=i}
  }
 }
 const samples=new Map()
 for(const {li,ri}of outline){
  if(li>=0)samples.set(li,{i:li,left:true})
  if(ri>=0)samples.set(ri,{i:ri,left:false})
 }
 for(const item of cells.values())samples.set(item.i,item)
 const list=[...samples.values()]
 list.sole=sole
 return list
}
// Sample the footprint in the same layered walk surface as the agent.
// Two adjoining flights may be crossed diagonally, so the toe and heel
// can reach different treads even when the ankle is level with the hips.
export function followGround(person,point,yaw,ground){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const {x:sx,y:sy,z:sz}=person.root.scale
 let lower=0,change=false,edge=false,drop=false
 for(const limb of person.limbs){
  const end=at(limb.foot)
  limb.anchor=end
  const x=point.x-end.x*sx*c-end.z*sz*s
  const z=point.z+end.x*sx*s-end.z*sz*c
  const sample=(along,side=0)=>{
   const y=ground(x-along*sz*s-side*sx*c,z-along*sz*c+side*sx*s,point.y)
   const gap=y-point.y
   if(gap<-.28)drop=true
   return gap>-.28&&gap<.484?gap:0
  }
  const heel=sample(-.084),ankle=sample(0),toe=sample(.194)
  const high=Math.max(ankle,heel,toe,sample(.161,.058),sample(.161,-.058),
   sample(.221,.073),sample(.221,-.073),sample(-.094,.056),sample(-.094,-.056),sample(.077,.061),sample(.077,-.061))
  const stair=high-Math.min(heel,ankle,toe)>.061
  if(stair||Math.abs(ankle)>.117)edge=true
  const step=stair?high:ankle
  limb.step=clip(step,-.19,.465)/sy
  limb.incline=stair?0:clip(Math.atan2(heel-toe,.278*sz),-.33,.33)
  if(Math.abs(step)>.007||Math.abs(limb.incline)>.012)change=true
 }
 // A road can meet the end of a bridge sideways, with two risers under
 // an outstretched toe. Keep both shoes back on the last bearing tread.
 let lean=0,back=0,rest=0
 if(edge&&!drop){
  const off=(x,z)=>ground(point.x+x,point.z+z,point.y)<point.y-.28
  drop=off(.184,0)||off(-.184,0)||off(0,.184)||off(0,-.184)
 }
 if(drop){
  const margin=(x,z)=>{
   const lost=d=>ground(point.x+x*d,point.z+z*d,point.y)-point.y<-.28
   let a=0,b=.146
   if(!lost(b)){
    if(!lost(.076))return 0
    b=.076
   }
   for(let i=0;i<5;i++){
    const t=(a+b)*.5
    if(lost(t))b=t
    else a=t
   }
   return .146-b
  }
  const dx=margin(-1,0)-margin(1,0),dz=margin(0,-1)-margin(0,1)
  const k=.139/Math.max(.139,Math.hypot(dx,dz))
  lean=k*(dz*s-dx*c)/sx
  back=-k*(dx*s+dz*c)/sz
  edge=true
 }
 if(!change&&!edge)return
 // A rear shoe swinging over a tread must not lift a second
 // time merely because a corner of its footprint projects above it.
 if(edge){
  const [left,right]=person.limbs
  left.low=right.low=Infinity
  left.contact=right.contact=-Infinity
  // Leave room for the inner edge of the shoe on a transverse step.
  for(const leg of person.limbs){
   const {x,z}=leg.anchor
   const h=(t)=>ground(point.x-(x+lean+t)*sx*c-(z+back)*sz*s,point.z+(x+lean+t)*sx*s-(z+back)*sz*c,point.y)-point.y
   const y=h(0)
   let t=0
   if(drop&&y<-.06&&y>-.28){
    rest=Math.min(rest,y/sy)
    const lo=h(-.068),hi=h(.068)
    if(lo>y+.07&&Math.abs(hi-y)<.036)t=.046
    else if(hi>y+.07&&Math.abs(lo-y)<.036)t=-.046
   }
   leg.shift=lean+t
  }
  const m=person.figures[0],p=shoeSample
  const samples=person.data.treads??=treadSamples(m)
  for(const q of samples){
   const leg=q.left?left:right
   m.getVertexPosition(q.i,p)
   // Allow for the swept outline between adjacent extrema.
   const px=(leg.shift+p.x+(p.x-leg.anchor.x)*.084)*sx
   const pz=(back+p.z+(p.z-leg.anchor.z)*.041)*sz
   const x=point.x-px*c-pz*s,z=point.z+px*s-pz*c
   const y=ground(x,z,point.y)-point.y
   if(y<=-.28||y>=.484)continue
   const lift=p.y*sy+person.root.position.y-point.y
   leg.low=Math.min(leg.low,lift)
   leg.contact=Math.max(leg.contact,y-lift)
  }
  for(const l of person.limbs)if(Number.isFinite(l.contact)){
   const gap=(lean||back) ? .005 : .002
   l.step=clip(l.contact+gap+.36*Math.min(.074,Math.max(0,l.low)),-.19,.465)/sy
  }
 }
 lower=Math.min(0,person.limbs[0].step,person.limbs[1].step)
 // Lower the pelvis when descending. Otherwise the trailing foot runs
 // out of reach before the shoe can settle on the lower tread.
 if(lean||back||rest){
  const reach=Math.min(.028,.014+1.5*(lean*lean+back*back))
  lower=Math.max(-.19,Math.min(rest,lower)-reach)
 }else lower=Math.max(-.145,lower*.87)
 if(lower){
  const hips=person.bones.hips
  hips.position.y+=lower
  hips.updateMatrixWorld(true)
 }
 for(const {thigh,calf,foot,side,step,incline,shift} of person.limbs){
  if(!(edge&&shift)&&!back&&Math.abs(step-lower)<.004&&Math.abs(incline)<.012)continue
  const end=at(foot),old=basis(foot)
  if(edge)end.x+=shift
  end.z+=back
  end.y+=step-lower
  bend(thigh,calf,foot,end,V3(.095*side,.04,1))
  drive(foot,turn(rightAxis,incline*.77).multiply(old))
 }
 // Only use the denser skin pass where a shoe could span two or more
 // levels. Flat roads and a normal single rise keep the small sample set.
 if(edge&&(drop||Math.abs(person.limbs[0].step-person.limbs[1].step)>.21)){
  settleAtEdge(person,point,c,s,ground)
 }
}

// Calf weights pull the heel sideways when the knee bends. Re-evaluate
// the posed vertices, including the lower trouser leg. If only the edge
// of a shoe clips a riser, try sliding it back before lifting it. Keep
// the actor, collision capsule and navigation path fixed throughout.
function settleAtEdge(person,point,c,s,ground){
 const {x:sx,y:sy,z:sz}=person.root.scale
 const m=person.figures[0],p=shoeSample
 for(const [index,l]of person.limbs.entries()){
  const {thigh,calf,foot,side}=l
  const sole=person.data.treads.sole[index]
  let settled=false
  for(let pass=0;pass<4;pass++){
   let sink=-Infinity,x0=0,z0=0,y0=0
   for(const i of sole){
    m.getVertexPosition(i,p)
    const x=point.x-p.x*sx*c-p.z*sz*s,z=point.z+p.x*sx*s-p.z*sz*c
    const y=ground(x,z,point.y)-point.y
    if(y<=-.28||y>=.484)continue
    const dy=y+point.y-person.root.position.y-p.y*sy
    if(dy>sink){sink=dy;x0=x;z0=z;y0=y+point.y}
   }
   // A foot in the swing phase keeps its clearance above the tread.
   const plant=pass<2&&sink<-.029&&Number.isFinite(sink)&&l.low<.07
   if(!plant&&sink<=.006)break
   const end=at(foot),old=basis(foot)
   if(plant){
    settled=true
    end.y+=Math.max(-.158,sink+.009+.36*Math.max(0,l.low))/sy
   }else{
    let dx=0,dz=0
    if((!pass||pass===1&&settled)&&sink>.018){
     const clear=(u,v)=>Number(ground(x0+u,z0+v,point.y)<y0-sink+.013)
     dx=clear(.022,0)-clear(-.022,0)
     dz=clear(0,.022)-clear(0,-.022)
    }
    if(dx||dz){
     end.x+=.022*(dz*s-dx*c)/sx
     end.z-=.022*(dx*s+dz*c)/sz
    }else end.y+=Math.min(.18,sink+.008)/sy
   }
   bend(thigh,calf,foot,end,V3(.095*side,.04,1))
   drive(foot,old)
  }
 }
}

// A bench uses two samples of the same retargeted rig. Blend locally, lean
// into the rise and plant both feet before the actor steps out onto a route.
export function benchPose(student,a,t){
 const {person,root}=student
 const {bones,rig,limbs}=person
 const u=a.standing
 root.position.copy(a.pos);root.rotation.y=a.yaw
 person.seated(t,a.base,.798,a.chair.seat/root.scale.y,.68,false,false)
 if(!u)return
 const hold=student.seatPose??=Object.values(bones).map(b=>({b,p:new T.Vector3(),q:new T.Quaternion()}))
 for(const {b,p,q} of hold){p.copy(b.position);q.copy(b.quaternion)}
 person.update(a.pos,a.yaw,0,a.phase,0,0,0,false,0,t,{look:.021})
 if(u===1)return
 for(const {b,p,q} of hold){
  b.position.lerp(p,1-u)
  b.quaternion.slerp(q,1-u)
 }
 bones.spine.rotateX(.311*Math.sin(pi*u))
 bones.chest.rotateX(.088*Math.sin(pi*u))
 rig.matrixWorld.identity()
 for(const child of rig.children)child.updateMatrixWorld(true)
 for(const limb of limbs){
  const {thigh,calf,foot,side}=limb
  const x=side*(.141-.057*u)
  const z=(.354+.043*side)*(1-u)-.041*Math.sin(pi*u)
  bend(thigh,calf,foot,V3(x,.081*person.scale,z),V3(.094*side,.18,1))
  drive(foot,turn(upAxis,.116*side).multiply(limb.flat))
 }
}
