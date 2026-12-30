// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 98c1231fcb235aea
// The Blender build writes the triangles of the actual walking surfaces,
// including the steps, to hallplan.js. Heights in this file are sole heights.
import * as T from './three.module.js'
import plan from './hallplan.js'
import {createHallDisplay} from './interactionHall.js'
import {hallWalls,openHallRooms} from './hallRooms.js'
const [cx,cz]=plan.origin,[street,upper]=plan.levels
const polar=(a,r,d=0)=>[cx+Math.sin(a*Math.PI/180)*r,cz-d-Math.cos(a*Math.PI/180)*r]
const offset=(x,z)=>[x-cx,cz-z]
const at=(u,v)=>Math.floor(u)*192+Math.floor(v)
function terrain(){
 const hash=new Map()
 for(const [layer,u,v,y,...pairs] of plan.floor){
  for(let i=3;i<pairs.length;i+=3){
   const a=pairs[i-3]-u,b=pairs[i-2]-v,dy=pairs[i-1]-y
   const c=pairs[i]-u,d=pairs[i+1]-v,dv=pairs[i+2]-y,det=a*d-b*c
   if(Math.abs(det)<.000001)continue
   const cell={layer,u,v,y,ax:d/det,ay:-c/det,bx:-b/det,by:a/det,da:dy,db:dv}
   for(let x=Math.floor(u+Math.min(0,a,c));x<=u+Math.max(0,a,c);x++)
    for(let z=Math.floor(v+Math.min(0,b,d));z<=v+Math.max(0,b,d);z++){
     const h=at(x,z);if(!hash.has(h))hash.set(h,[])
     hash.get(h).push(cell)
    }
  }
 }
 return (x,z,foot=Infinity)=>{
  const u=x-cx,v=cz-z,bin=hash.get(at(u,v))
  if(!bin)return 0
  let h=0
  for(const q of bin){
   if(q.layer===1&&foot<upper-.474)continue
   const du=u-q.u,dv=v-q.v,a=du*q.ax+dv*q.ay,b=du*q.bx+dv*q.by
   if(a<-.00003||b<-.00003||a+b>1.00003)continue
   h=Math.max(h,q.y+a*q.da+b*q.db)
  }
  return h
 }
}
export function auditorium(b,kit){
 b.collision=hallWalls(kit,plan).map(([ymin,ymax,...pairs])=>{
  const poly=[]
  for(let j=0;j<pairs.length;j+=2)poly.push([cx+pairs[j],cz-pairs[j+1]])
  return {poly,ymin,ymax}
 })
 const height=terrain()
 kit.grounds.push({poly:[[cx-45,cz-61],[cx+45,cz-61],[cx+45,cz+45],[cx-45,cz+45]],height,layerQuery:true})
 kit.hall={height,upper,seats:plan.seats.length}
 kit.hall.stage=plan.stage
 const portals=[polar(-125,34.651),polar(125,34.651),polar(-20.54,38.8),polar(20.54,38.8)]
 b.access={roof:upper,entrances:portals,rampExit:[cx,cz-13.484],lookAt:[cx,cz+plan.stage.screen.r-plan.stage.screen.offset],
  label:'主会场',landing:'北坡广场',pitch:-.182,
  description:'沿座席旁的过道下到前排，从两侧木阶上台，或出门去一楼湖边。',
  indoors:new Gallery(kit.hall,portals)}
}

const glass=new Set(['Curtain','Slide','Balustrade'])
const hidden=new Set(['Stage','Shell','Scrim','Rostrum','Upholstery'])
const grade=new Set(['Upholstery','Foyer','Inner','Cove','Portico','Scrim','Shell','Boards','Rostrum'])
const bark=new Set(['Trim','Grille','Boards','Joinery','Rostrum','Shell'])
const soil=new Set(['Dressed','Portico','Foyer','Cove'])
const interior=new Set([...hidden,'Glints','Guide','Slide','Balustrade','Inlay','Cove','Foyer','Inner','Boards','Joinery','Grille','Upholstery'])
const external=new Set(['Dressed','Portico','Sward'])
const structure=new Set(['Canopy','Dressed','Column','Flashing','Sward','Frame','Portico','Shell','Inner','Foyer','Boards'])
const drawSeat=(model,all)=>{
 const base=all[0],seat=new T.InstancedMesh(base.geometry,base.material,all.length)
 const tint=new T.Color()
 all.forEach((o,i)=>{
  o.updateMatrix()
  seat.setMatrixAt(i,o.matrix)
  const brightness=.875+.158*(.5+.5*Math.cos(i*15.116))
  seat.setColorAt(i,tint.setRGB(brightness,brightness,brightness*.966))
  o.removeFromParent()
 })
 seat.name='风则江大讲堂 · 曲排座'
 seat.receiveShadow=false;seat.castShadow=false
 seat.frustumCulled=true
 seat.computeBoundingSphere()
 model.add(seat)
 return seat
}
// From the lake, and while looking in through either lobby, preserve the
// silhouette of the sloping rows. Only the room needs the upholstered mesh.
function seatRows(model,master){
 const positions=[],colors=[],tint=new T.Color()
 const panel=(width,h,depth,y,z,lean,body,back,top)=>{
  const cube=new T.BoxGeometry(width,h,depth).toNonIndexed()
  cube.rotateX(lean);cube.translate(0,y,z)
  const a=cube.attributes.position
  for(let i=0;i<a.count;i++){
   positions.push(a.getX(i),a.getY(i),a.getZ(i))
   tint.setHex(i>=30?back:i>=12&&i<18?top:body)
   colors.push(tint.r,tint.g,tint.b)
  }
  cube.dispose()
 }
 panel(.464,.128,.453,.454,.096,0,0x62232a,0x673122,0x7c333b)
 panel(.475,.692,.15,.807,-.102,-.239,0x692630,0x8e583a,0x84313a)
 panel(.407,.419,.131,.209,-.06,0,0x362725,0x413433,0x3e2924)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const seat=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true}),master.count)
 seat.name='风则江大讲堂 · 远处座席'
 seat.instanceMatrix=master.instanceMatrix
 seat.instanceColor=master.instanceColor
 seat.computeBoundingSphere()
 model.add(seat)
 return seat
}
function downLights(model){
 // Tiny pools of glare, anchored to the two lamps of every recessed fitting.
 // Depth testing keeps them behind ribs, speakers and door lintels.
 const all=[]
 for(const [r,k] of [[1,0],[3.09,15],[5.589,10],[8.58,6],[11.218,5],[13.437,4]]){
  for(let i=0;i<(k?180:17);i+=k||1){
   const a=(k?i*2+1:i*360/17)*Math.PI/180
   for(const w of k?[-.12,.12]:[0]){
    all.push(new T.Matrix4().makeTranslation(Math.sin(a)*(r+w),k?14.179-r*.124:13.874,-Math.cos(a)*(r+w)))
   }
  }
 }
 const mat=new T.ShaderMaterial({
  depthTest:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  toneMapped:false,
  vertexShader:`
   varying vec2 dxy;
   varying float amount;
   void main(){
    vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    amount=1.-smoothstep(20.,33.,-c.z);
    // A slight flare in the line of sight. Collapse from above.
    vec4 source=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    amount*=smoothstep(.16,.746,normalize(source.xyz-cameraPosition).y);
    c.xy+=position.xy;dxy=uv-.5;gl_Position=projectionMatrix*c;
   }`,
  fragmentShader:`
   varying vec2 dxy;
   varying float amount;
   void main(){
    float r=length(dxy);
    float y=exp(-85.*r*r)*.409+exp(-17.4*r*r)*.122;
    float x=min(abs(dxy.x)*.82,abs(dxy.y));
    y+=.079*exp(-64.*x-8.8*r);
    gl_FragColor=vec4(.91,.949,1.,amount*y*(1.-smoothstep(.38,.5,r)));
   }`
 })
 const bloom=new T.InstancedMesh(new T.PlaneGeometry(1.87,1.87),mat,all.length)
 bloom.name='会场 · 筒灯透光'
 all.forEach((m,i)=>bloom.setMatrixAt(i,m))
 bloom.renderOrder=4
 bloom.computeBoundingSphere()
 model.add(bloom)
 return bloom
}
// Lettering is drawn locally so the strokes stay crisp in a close view.
function exitPlates(model){
 const c=document.createElement('canvas')
 c.width=512;c.height=164
 const g=c.getContext('2d')
 g.fillStyle='#143532';g.fillRect(0,0,512,164)
 g.strokeStyle='#9ae4c5';g.lineWidth=3;g.strokeRect(10,10,492,144)
 g.textAlign='center';g.fillStyle='#d4fff0'
 g.font='bold 80px "Microsoft YaHei",sans-serif'
 g.fillText('安全出口',256,94)
 g.font='bold 41px Arial';g.fillText('E X I T',256,139)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshBasicMaterial({map,toneMapped:false})
 const signs=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,8),basis=new T.Object3D()
 let i=0
 for(const sign of [-1,1]){
  for(const [angle,inside,foyer,z] of [[37.5,upper+3.364,upper+3.48,17.34],[130,street+3.248,street+3.342,15.51]]){
   const a=angle*sign*Math.PI/180
   for(const [r,h,f] of [[14.899,inside,0],[z+.163,foyer,1]]){
    basis.position.set(Math.sin(a)*r,h,-Math.cos(a)*r)
    basis.rotation.y=Math.PI*f-a
    basis.scale.set(.542,.181,1)
    basis.updateMatrix()
    signs.setMatrixAt(i++,basis.matrix)
   }
  }
 }
 signs.name='木门 · 出口灯箱'
 model.add(signs)
 return signs
}
function style(m,kind,kit,tex,lights){
 const timber=bark.has(kind),stone=soil.has(kind),turf=kind==='Sward'
 const scale=timber?2.54:stone?3.17:turf?3.61:0
 if(scale){
  const name=timber?'fine_grained_wood':turf?'grass_ground':'concrete_floor_02'
  m.map=tex(name+(timber?'_col':'_diff')+'_1k.jpg',true)
  m.normalMap=tex(name+'_nor_gl_1k.jpg')
  m.roughnessMap=tex(name+(turf?'_arm':'_rough')+'_1k.jpg')
  m.normalScale.setScalar(timber?.149:stone?.237:.53)
  m.color.multiplyScalar(timber?4.348:turf?2.478:2.315)
  m.roughness=timber?.769:turf?.953:.791
 }
 kit.shade(m,scale,m.name)
 if(glass.has(kind)){
  m.transparent=true;m.depthWrite=false
  m.side=T.DoubleSide
  m.envMapIntensity=kind==='Curtain'?1.375:.746
  m.opacity=kind==='Curtain'?.529:kind==='Slide'?.311:.247
  m.metalness=kind==='Curtain'?.377:.19
  m.roughness=kind==='Curtain'?.163:.115
  m.forceSinglePass=true
 }
 const useMaps=grade.has(kind)&&!!lights
 if(kind==='Guide'){m.emissive.setHex(0xffe4b6);m.emissiveIntensity=1.24}
 if(kind==='Letters'){m.emissive.setHex(0x83a7d2);m.emissiveIntensity=.628;m.color.setHex(0xb6c6d6)}
 if(kind==='Stage')m.roughness=.688
 if(hidden.has(kind))m.envMapIntensity=.095
 const program=m.onBeforeCompile,base=m.customProgramCacheKey()
 const family=({Glints:'Inlay',Flashing:'Frame',Balustrade:'Slide'})[kind]??kind
 m.customProgramCacheKey=()=>base+'-fz-'+family+(useMaps?'lit':'base')
 m.onBeforeCompile=(s,r)=>{
  program.call(m,s,r)
  s.uniforms.fzFilm=kit.hallProjection
  s.fragmentShader='uniform vec4 fzFilm;\n'+s.fragmentShader
  // The roof stays white in snow. Its underside, public stair and seats
  // never receive rain. Neither does the floor visible through the facade.
  if(interior.has(kind)||kind==='Curtain'||kind==='Column')s.fragmentShader=s.fragmentShader.replace('float wet=facing*sxRain*mix(.183,1.,skyAccess);','skyAccess=0.;float wet=0.;')
  if(useMaps){
   s.uniforms.sxLectureDay={value:lights[0]}
   s.uniforms.sxLectureNight={value:lights[1]}
   s.vertexShader='varying vec2 fzUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfzUv=uv;')
   s.fragmentShader='varying vec2 fzUv; uniform sampler2D sxLectureDay,sxLectureNight;\n'+s.fragmentShader
  }
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 fz=sxP-vec3(108.,0.,-110.);
   vec2 polar=fz.xz+vec2(0.,3.85);
   float insideRadius=length(fz.xz);
   float outsideRadius=length(polar);
   float hallFloor=step(6.733,fz.y);
   float fzY=fz.y-.304-hallFloor*6.48;
   float fzR=mix(insideRadius,outsideRadius,hallFloor);
   float localAngle=atan(fz.x,-fz.z-3.85*hallFloor);
   float pitch=mix(72.,48.,hallFloor);
   float rayCount=localAngle*pitch/6.2831853+hallFloor*.5;
   float spotDist=(fract(rayCount)-.5)*6.2831853*fzR/pitch;
   float reach=abs(fzR-(mix(27.6,22.56,hallFloor)+.691*fzY));
   float lampBase=exp(-1.219*spotDist*spotDist/(.127+.172*fzY*fzY));
   float boom=lampBase*(1.-smoothstep(.45,4.39,fzY))*exp(-.72*reach);
   ${useMaps?`
    vec3 station=mix(texture2D(sxLectureDay,fzUv).rgb,texture2D(sxLectureNight,fzUv).rgb,sxNight);
    vec3 textureDetail=clamp(diffuseColor.rgb/max(vColor.rgb,vec3(.012)),.41,1.63);
    vec3 indirect=station*(.874+sxNight*.097)*mix(vec3(1.),textureDetail,.284);
    ${kind==='Shell'?'indirect*=vec3(.57,.656,.75);':''}
    ${kind==='Rostrum'?`
     // Staggered maple boards stay in world space across all the atlas islands.
     float plankTop=step(.965,sxN.y)*(1.-smoothstep(.007,.023,abs(fz.y-${plan.stage.y.toFixed(4)})));
     vec2 band=fz.xz/vec2(2.178,.143);
     float row=floor(band.y);
     band.x+=mod(row,5.)*.403;
     vec2 footprint=max(fwidth(band),vec2(.00001));
     vec2 seam=abs(fract(band-.5)-.5);
     vec2 cut=1.-smoothstep(vec2(.0),vec2(.00104,.012)+footprint*.58,seam);
     cut*=min(vec2(1.),vec2(.0029,.021)/footprint);
     float dye=fract(sin(dot(floor(band),vec2(15.67,47.09)))*3271.129);
     float grain=texture2D(sxPowder,fz.xz*vec2(.396,4.09)).r-.49;
     float patina=(dye-.5)*.078+.136*grain-.168*max(cut.x,cut.y);
     indirect*=1.+patina*plankTop;
    `:''}
    ${kind==='Scrim'?`
     vec3 fine=texture2D(sxPowder,sxP.xz*vec2(.943,.897)).rgb;
     float weave=.859+.35*fine.r;
     indirect*=vec3(.456,.548,.654)*weave;
     float aisleR=length(fz.xz-vec2(0.,36.));
     float centre=1.-smoothstep(.465,.784,abs(aisleR-39.505));
     float pit=1.-smoothstep(1.44,1.874,abs(aisleR-29.27));
     float carpet=max(centre,pit)*smoothstep(.769,.96,abs(sxN.y));
     vec3 runner=vColor.rgb*vec3(.646,.703,.79)*(.977+.052*cos(aisleR*2.67))*weave;
     indirect=mix(indirect,runner,carpet*.783);
    `:''}
    ${kind==='Foyer'? `
     float pavement=step(.88,abs(sxN.y));
     vec2 tile=abs(fract((sxP.xz-vec2(108.,-110.))/.996-.5)-.5);
     float edge=1.-smoothstep(.0,.013,min(tile.x,tile.y));
     float insideMix=1.-smoothstep(19.1,25.,distance(cameraPosition,sxP));
     float clean=clamp(.95+.163*texture2D(sxPowder,sxP.xz*.329).r,.896,1.114);
     indirect*=mix(vec3(1.),vec3(.809,.844,.9)*(clean-.122*edge*insideMix),pavement);
    `:''}
    if(insideRadius<22.7&&fz.y>6.6)indirect*=vec3(.946,1.028,1.143);
    outgoingLight=indirect+outgoingLight*${hidden.has(kind)?'.038':kind==='Portico'?'.669':'.121'};
   `:''}
   ${!useMaps&&interior.has(kind)?`
    outgoingLight+=diffuseColor.rgb*vec3(.951,.748,.578)*(.317+.262*sxNight);
   `:''}
   ${kind==='Canopy'?`
    if(fz.y<7.16)outgoingLight=mix(outgoingLight,vec3(.082,.066,.062)*(1.-sxNight*.862),.631*(1.-sxSnow));
   `:''}
   ${kind==='Curtain'?`
    // The triangular outer baffle shades its adjacent pane. Near ground
    // the wall washers cast a warm pool opening out towards the eaves.
    float eye=1.-abs(dot(normalize(cameraPosition-sxP),normalize(sxN)));
    float low=1.-hallFloor;

    float fa=1.-step(33.72,length(cameraPosition.xz-vec2(108.,-110.)));
    float fromInside=fa*(1.-smoothstep(.0,.21,dot(normalize(cameraPosition-sxP),normalize(sxN))));
    diffuseColor.a=clamp(.556+.175*low+.184*eye*eye-.046*sxNight-.348*fromInside,.14,.898);
    outgoingLight*=.7+.241*eye;
    outgoingLight+=hallFloor*vec3(.927,.718,.428)*(.021+sxNight*.058)*(1.-fromInside);
    outgoingLight+=sxNight*(.037+boom*1.382)*vec3(.954,.707,.398)*(.812-.613*fromInside);
   `:''}
   ${kind==='Column'||kind==='Frame'||kind==='Flashing'?`
    outgoingLight+=sxNight*vec3(.855,.603,.374)*(.018+boom*.292);
   `:''}
   ${external.has(kind)?`
    outgoingLight+=sxNight*vec3(.916,.673,.398)*(.076*boom+.056*exp(-.367*reach));
   `:''}
   ${kind==='Guide'? `
    outgoingLight+=vec3(1.,.887,.698)*(1.764+sxNight);
    if(fz.y>12.&&insideRadius<14.9)outgoingLight=vec3(6.07,6.34,6.8);
   `:''}
   ${kind==='Grille'||kind==='Trim'?`
    vec3 timber=vColor.rgb*vec3(.472,.422,.317)*(.939-.44*sxNight);
    outgoingLight+=timber*(.507+.223*abs(sxN.y));
    if(fz.y>12.&&insideRadius<15.3)outgoingLight*=vec3(.603,.669,.737);
   `:''}
   ${kind==='Sward'?`
    float s=texture2D(sxPowder,sxP.xz*.0751).b;
    float grass=texture2D(sxPowder,sxP.zx*.424).b;
    float matting=texture2D(sxPowder,sxP.xz*.0197).r;
    float crossfall=dot(sxP.xz,vec2(.316,.094));
    float cut=sin(crossfall*3.74+grass*.24);
    outgoingLight*=vec3(.806,.857,.744)*(.851+.18*matting+.148*grass+.058*cut);
    float hue=.966+.137*s+.055*cos(sxP.x*.391);
    outgoingLight*=vec3(.864,1.064,.958)*hue;
   `:''}
   ${kind==='Dressed'?`
    float tone=clamp((vColor.r-.19)*1.31,.0,1.);
    vec3 concrete=vColor.rgb*(.067+.44*max(0.,sxN.y)+.19*abs(sxN.z))*(1.-sxNight*.924);
    outgoingLight=mix(outgoingLight,concrete*vec3(.987,1.057,1.116)+outgoingLight*.427,tone*.671);
   `:''}
   ${kind==='Stage'?`
    float t=(insideRadius-11.)*.34+.183*fz.y;
    outgoingLight=vec3(.004,.006,.009)+vec3(.005,.011,.017)*smoothstep(2.,8.,fz.y)*(.7+.3*cos(t));
   `:''}
   ${kind==='Upholstery'?`
    vec3 fibre=normalize(sxN);
    float edge=1.-abs(dot(fibre,normalize(cameraPosition-sxP)));
    float gloss=pow(max(0.,edge),4.);
    float seatBand=floor((fz.y-.319)/.36);
    float variation=.93+.068*sin(seatBand*.637+fz.x*.627)+.045*cos(fz.z*.777);
    float red=1.-smoothstep(.132,.337,vColor.g/max(vColor.r,.01));
    float grain=texture2D(sxPowder,vec2(sxP.x+sxP.z*.39,sxP.y)*6.781).g;
    outgoingLight=(outgoingLight*(.872+red*.032)+diffuseColor.rgb*(.083+.105*max(.0,fibre.y)))*variation;
    outgoingLight*=.91+.118*grain;
    outgoingLight*=mix(vec3(.843,1.019,1.226),vec3(.548,.614,.653),red);
    float sheen=dot(outgoingLight,vec3(.251,.663,.086));
    outgoingLight=mix(outgoingLight,vec3(sheen),.147*red);
    outgoingLight+=gloss*vec3(.025,.022,.021);
   `:''}
   ${kind!=='Stage'&&kind!=='Curtain'?`
    if(fzFilm.w>.001&&insideRadius<15.19&&fz.y<14.8){
     vec3 direction=vec3(0.,${(plan.stage.screen.base+plan.stage.screen.height*.5).toFixed(4)},${(plan.stage.screen.r-plan.stage.screen.offset-.71).toFixed(4)})-fz;
     float facingScreen=clamp(dot(normalize(sxN),normalize(direction))*.734+.34,.045,1.);
     float illumination=facingScreen/(.91+.009*dot(direction,direction));
     float houseLight=1.-fzFilm.w*${kind==='Guide'?'.889':kind==='Upholstery'?'.786':'.764'};
     outgoingLight*=houseLight;
     outgoingLight+=fzFilm.w*illumination*fzFilm.rgb*diffuseColor.rgb*2.26;
    }
   `:''}
   #include <opaque_fragment>`)
 }
}
export async function drawAuditorium(model,kit,tex,codec){
 openHallRooms(model,kit)
 const seats=[],mats=new Set(),pieces=[]
 kit.hallProjection={value:new T.Vector4(0,0,0,0)}
 const lights=codec?await Promise.all(['day','night'].map(p=>codec.loadAsync('assets/hall-'+p+'.ktx2'))):null
 if(lights)for(const l of lights){l.colorSpace=T.SRGBColorSpace;l.flipY=false;l.anisotropy=4}
 model.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,key=m.name.slice(2)
  if(key==='Sward')kit.raisedSward=o
  if(key==='Upholstery')seats.push(o)
  else pieces.push([o,key])
  o.castShadow=structure.has(key)
  o.receiveShadow=!hidden.has(key)
  m.side=T.DoubleSide
  if(!mats.has(m)){
   style(m,key,kit,tex,lights)
   mats.add(m)
  }
 })
 if(seats.length!==672)throw new Error('讲堂座位数据缺失')
 const chairs=drawSeat(model,seats),rows=seatRows(model,chairs),bloom=downLights(model),signs=exitPlates(model)
 const display=kit.hallDisplay=createHallDisplay(chairs,rows,bloom,signs,plan.seats)
 chairs.material.side=T.FrontSide
 kit.updateHall=(p,q)=>{
  const d=Math.hypot(p.x-108,p.z+110)
  const inner=d<27.4&&p.y<16.785
  signs.visible=d<54
  chairs.visible=inner
  bloom.visible=inner&&kit.hallProjection.value.w<.87
  rows.visible=!inner&&d<115&&p.y<22.62
  display.sync()
  for(const [o,key] of pieces){
   const range=key==='Guide'||key==='Inlay'||key==='Trim'||key==='Grille'?[92,158,224,313][q]:
    key==='Slide'||key==='Joinery'||key==='Balustrade'?77:key==='Letters'?417:Infinity
   o.visible=hidden.has(key)?d<115:range>=d
   o.castShadow=o.visible&&structure.has(key)&&d<116
  }
 }
}

// The auditorium cuts vertically through BOTH levels. Bake a sparse graph
// from its centre lines on first use. All links and the final path use the
// same collision and step tests as a walk in the assembled scene.
class Gallery {
 constructor(hall,portals){
  this.hall=hall;this.portals=portals
 }
 contains(q){
  const [x,v]=offset(q.x,q.z),r=Math.hypot(x,v)
  return r<28.916 || (r<35.09&&v>0&&Math.abs(x)<v*.751&&q.y>5.85)
 }
 prepare(trace,world){
  if(this.nodes)return
  const nodes=[]
  const add=([x,z],y=0)=>{
   const h=world.ground(x,z,y)
   if(world.blocked(x,z,h,.41))return null
   const q={x,y:h,z,index:nodes.length,adj:[]}
   nodes.push(q);return q
  }
  const polarPath=(lo,hi,n,fn,y)=>{
   for(let i=0;i<=n;i++)add(fn(lo+(hi-lo)*i/n),y)
  }
  const exits=this.portals.map((p,i)=>add(p,i>1?upper:0))
  this.exits=exits.filter(Boolean)
  polarPath(-32,32,13,a=>polar(a,30.55),upper)
  for(const s of [-1,1]){
   // Both sides of each outside handrail connect across the terrace.
   for(const angle of [20.54,24.47]){
    for(const r of [37.64,35.4,33.82,32.83,30.86,28.11])
     add(polar(angle*s,r),upper)
   }
   // Reference radii for glass doors, stairs and both entrances to the bowl.
   for(const r of [17.55,19.77,21.629,22.96,24.255,26.131])add(polar(s*22.5,r,plan.shift),upper)
   for(const r of [12.35,13.97,14.94,16.28,17.802,18.877,20.58,22.74])add(polar(s*37.5,r),upper)
   for(const r of [13.976,15.813,17.758,19.69,21.82,24.61,27.79,30.31,32.46]){
    add(polar(s*125,r))
    if(r<23)add(polar(s*130,r))
   }
   polarPath(46,97,11,a=>polar(s*a,20.36,plan.shift),0)
   for(const r of [18.142,18.78,20.24,21.45]){
    polarPath(0,180,23,t=>polar(t*s,r),0)
   }
   // The aisle arcs meet the curved stage and the rear rail tangentially.
   polarPath(29.735,48.396,13,r=>polar(s*6.304/r*180/Math.PI,r,-36),0)
   // Narrow side aisles descend along the curved acoustic wall.
   for(const r of [13.723,14.466])polarPath(36,128,23,a=>polar(s*a,r),upper)
   add(polar(0,13.484),upper)
  }
  // A route over the apron must use one of the side stairs.
  for(const s of [-1,1]){
   for(const [u,d] of [[11.32,9.489],[10.969,9.979],[10.08,9.979],[9,9.979],
    [8.175,10.051],[7.47,10.912],[6.624,11.32],[3.933,11.704],[2.314,9.987],[3.445,12.973]])
    add([cx+s*u,cz+d])
  }
  for(const d of [8.51,10.821,13.71])add([cx,cz+d])
  polarPath(-20.53,20.53,15,t=>polar(t,39.502,-36),0)
  polarPath(-24.12,24.12,15,t=>polar(t,29.692,-36),0)
  polarPath(-10.474,10.474,13,t=>polar(t,48.655,-36),upper)
  for(const r of [17.91,18.548,20.828]){
   polarPath(-177,180,54,t=>polar(t,r),upper)
  }
  // The narrow back of the eccentric ring is closer to the drum.
  polarPath(108,252,25,t=>polar(t,16.764),upper)
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y)
  const fits=(p,q)=>Math.abs(trace(p,q).y-q.y)<.378
  for(let i=0;i<nodes.length;i++){
   const a=nodes[i]
   for(let j=i+1;j<nodes.length;j++){
    const b=nodes[j]
    const dy=Math.abs(a.y-b.y)
    if(dy>2.76||Math.abs(a.x-b.x)>5.7||Math.abs(a.z-b.z)>5.7)continue
    const d=dist(a,b)
    if(d>5.7||dy>d*.584+.362||!fits(a,b)||!fits(b,a))continue
    a.adj.push([j,d]);b.adj.push([i,d])
   }
  }
  this.nodes=nodes
  this.fits=fits
  this.dist=dist
 }
 connect(trace,world,p,q,reverse=false){
  if(this.prev&&this.prev.p===p&&this.prev.q===q&&this.prev.reverse===reverse)return this.prev.paths
  this.prepare(trace,world)
  const {nodes,dist,fits}=this
  const best=new Float64Array(nodes.length),prev=new Int32Array(nodes.length)
  const todo=[]
  best.fill(Infinity);prev.fill(-1)
  for(const node of nodes){
   const d=dist(p,node)
   if(d<8.71&&fits(p,node)&&(!reverse||fits(node,p))){
    best[node.index]=d;todo.push(node.index)
   }
  }
  for(let k=0;k<todo.length;k++){
   const i=todo[k]
   for(const [j,d] of nodes[i].adj){
    if(best[i]+d>=best[j]-.001)continue
    best[j]=best[i]+d
    prev[j]=i;todo.push(j)
   }
  }
  const paths=[]
  for(const target of q?[q]:this.exits){
   let index=target.index??-1,near=target.index!=null?best[index]:Infinity
   if(q){
    if(fits(p,q)){paths.push([p,q]);continue}
    for(const node of nodes){
     const d=dist(node,q)
     if(d>8.71||d+best[node.index]>=near||!fits(node,q))continue
     near=d+best[node.index];index=node.index
    }
   }
   if(index<0||near===Infinity)continue
   const row=q?[q]:[]
   for(let i=index;i>=0;i=prev[i]){
    const {x,y,z}=nodes[i];row.push({x,y,z})
   }
   row.push(p);row.reverse()
   const path=[p]
   for(let i=0;i<row.length-1;){
    let j=row.length-1
    while(j>i+1&&!(fits(row[i],row[j])&&(!reverse||fits(row[j],row[i]))))j--
    path.push(row[j]);i=j
   }
   paths.push(path)
  }
  this.prev={p,q,reverse,paths}
  return paths
 }
}
