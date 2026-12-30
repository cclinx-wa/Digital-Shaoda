// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 8a2c461952a66be5
// 北向浅弧墙按五张外景中的开口、院名、门高和分格重画。西侧参照 V13。
// 2024-06、07 为图片发布月份。没有实测进深，室内和浮雕人物为推拟。
import {collegeLetters} from './college_letters.js'
import {roofCut} from './roofPlants.js'
import * as T from './three.module.js'
import {glazing,plantPot,tube,entranceLeaves} from './rooms.js'
const {PI,sin,cos,ceil,round,min,max,abs,atan2,hypot}=Math
const H=PI/2,both=[-1,1],sash=0x363f43,brass=0x8b7453
const ivory=0xe2dfd4,ink=0x3b4443,soffit=0xd6d2c9,edge=0x858786
const dark=0x454849,jade=0x456150,bronze=0x5c3025,walnut=0x816248
const tee=0x674437
export function education(b,kit,tools,profile){
 const {Frame,detail,seedOf,global:root,finish,stone,concrete,window,duct}=tools
 const {punched,revealEntrance,ridge,rooftop}=profile
 const [X,Z,R,D]=b.projection
 const [W,E,S]=[-249.3,-162.2,494.4],high=19.94,floors=5
 const make=(x,z,a=0,w=0)=>new Frame({x,z,a,w})
 const middle=(l,r)=>(l+r)/2
 const side=(p,w,d=0)=>p.sub(0,d,w,0)
 const actor=seedOf(b.id),main=make(X,Z,PI,2*R)
 const clear=glazing(kit),light=tube(kit)
 const floor=.336, porch=6.89, glassLine=9.592, balcony=8.596, rad=7.318, depth=9.331
 const line=u=>.00352*u*u
 const front=finish('stone','杏坛浅米色弧墙',3.7,`
  vec2 p=vec2(sxP.x+sxP.z*.277,sxP.y);
  float v=sin(p.x*17.71)*.4+.4*sin(p.x*29.83+.4*p.y)+sin(p.x*43.37)*.28;
  float stain=(.134+.164*smoothstep(.25,.91,v))*exp(-max(0.,6.83-p.y)*5.42);
  float cap=1.-smoothstep(.14,.72,p.y);
  float d=abs(abs(sxP.x+228.3)-4.107);
  float line=smoothstep(.852,1.1,v+.59*sin(p.x*6.05))*(1.-smoothstep(.01,.62,d));
  float wash=stain+cap*.169+line*.107*exp(-abs(6.902-p.y));
  vec3 color=mix(vec3(.558,.482,.411),diffuseColor.rgb,.164);
  diffuseColor.rgb=color*(1.-wash+.013*cos(p.y*3.05+p.x*.48)+.009*sin(p.x*8.121-.49*p.y));
 `,0xc6b6a2)
 if(front.isMaterial){
  const shade=front.onBeforeCompile
  front.onBeforeCompile=(s,r)=>{
   shade.call(front,s,r)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float u7=abs(sxP.x+228.3);
    float dx7=u7-1.611*min(2.,floor(u7/1.611+.5));
    float drop7=abs(7.127-sxP.y);
    float spot7=.76*exp(-pow(abs(dx7)/(.262+drop7*.418),2.));
    spot7+=.31*(1.-smoothstep(4.41,6.137,u7));
    float throw7=(.77/(1.+drop7*.83))*smoothstep(.1,.53,drop7);
    outgoingLight+=diffuseColor.rgb*vec3(1.11,.97,.81)*(.051+sxNight*spot7*throw7);
    #include <opaque_fragment>`)
  }
 }
 const rendered=finish('granite','杏坛白楼',3.736,`
  vec2 p=vec2(abs(sxN.x)>.7?sxP.z:sxP.x,sxP.y);
  float line=abs(fract(p.y/1.954+.62)-.5);
  float split=abs(fract(p.x/1.556)-.5);
  float t=min(line,split),val=.934+.066*smoothstep(.001,.004+fwidth(t)*.558,t);
  float grit=.28*sin(29.12*p.x)+.421*sin(p.x*17.13)+.24*sin(45.4*p.x+.08*p.y)+.342*sin(12.43*p.x);
  float s=.075+.235*smoothstep(.32,1.,grit);
  float streak=s*max(exp(-5.138*abs(17.516-p.y)),exp(-4.72*abs(8.175-p.y)));
  diffuseColor.rgb=mix(vec3(.712,.726,.727),diffuseColor.rgb,.146)*val*(1.-streak);
 `,0xe6e5e1)
 b.collision=[]
 function hit(f,u,v,w,d,ymax=high,lo=-.14){
  b.collision.push({poly:f.rect(u,v,w,d),ymin:lo,ymax})
 }
 // Keep the fired clay and live root ball in separate batches. A short
 // ceramic chip should preserve the trunk and its support at floor level.
 const profiles=new Map()
 function course(f,tint,u,y,v,t,b,h,n,tag='vessel'){
  if(!kit.batch)return
  const scale=max(t,b),rt=+(t/scale).toFixed(2),rb=+(b/scale).toFixed(2)
  const key=[rt,rb,n].join()
  if(!profiles.has(key))profiles.set(key,new T.CylinderGeometry(rt,rb,1,n))
  const [x,z]=f.p(u,v)
  kit.batch(profiles.get(key),tint,x,y,z,scale,h,scale,0,null,tag)
 }
 function pot(p,x,z,h=1.05,y=floor){
  course(p,0x493a2a,x,y+.212,z,.333,.214,.43,15)
  course(p,0x271f19,x,y+.055,z,.236,.256,.095,15)
  course(p,0x796048,x,y+.395,z,.355,.354,.077,15)
  course(p,0x41291b,x,y+.448,z,.329,.333,.051,15,'cycadStem')
  plantPot(kit,p,x,y+.45,z,h,0x4b7729,true,x)
  course(p,0x523e2a,x,y+.219,z,.268,.181,.432,15,'cycadStem')
  p.obstacle(x,z,.251,y+h+.48,y,'leafPot')
 }
 // A frond bends forward from the top of a ringed trunk. The ribs and
 // separated leaflets use one shared, double-sided mesh in all planters.
 let cycadMesh,cycadMat
 function leafMesh(){
  const pos=[],uv=[],tint=[],faces=[]
  function strip(n,point){
   const m=pos.length/3
   for(let k=0;k<=n;k++)for(const side of both){
    const t=k/n,[x,y,z,light]=point(t,side)
    pos.push(x,y,z);uv.push(t,(side+1)*.5)
    tint.push(light,light,.84*light)
    if(side===1&&k){
     const i=m+k*2
     faces.push(i-2,i-1,i,i-1,i+1,i)
    }
   }
  }
  for(let j=0;j<32;j++){
   const a=j*2.399+.127*cos(j),c=cos(a),s=sin(a),f=j/31
   const r=(1.139-.42*f)*(.97+.114*cos(j*5.22))
   const blade=(t,h=0,side=0,size=0,shadow=0)=>{
    const length=t*r+size
    const y=(.805+.89*f)*t-(.914-.197*f)*t*t+.068*sin(PI*t)+h
    const tone=(.456+.634*f+.388*t)*(.923+.081*sin(j*5.12))*(1-shadow)
    return [c*length-s*side,y,s*length+c*side,tone]
   }
   strip(7,(t,d)=>blade(t,0,d*.012*(1.2-t)))
   for(let i=0;i<17;i++)for(const d of both){
    const u=.114+i*.052+.013*(d+1)
    const w=(.043+.158*sin(u*PI)**.617)*(1.-.21*f)
    strip(2,(t,k)=>blade(u,w*(.397*t-.745*t*t),d*t*w,(.26+.72*u)*w*t+k*(.0238-.017*t),.048*k+.046*(i%2)))
   }
  }
  const g=new T.BufferGeometry()
  for(const [key,a,size]of [['position',pos,3],['uv',uv,2],['color',tint,3]])g.setAttribute(key,new T.Float32BufferAttribute(a,size))
  g.setIndex(faces);g.computeVertexNormals();g.userData.distScale=.57
  return g
 }
 function cycad(f,x,z,y=floor,h=1){
  const c=0x62472e
  course(f,c,x,y+.065*h,z,.263*h,.219*h,.124*h,16)
  course(f,0x856444,x,y+.244*h,z,.342*h,.238*h,.311*h,16)
  course(f,0x4b3221,x,y+.414*h,z,.361*h,.357*h,.062*h,16)
  course(f,0x332a1c,x,y+.441*h,z,.328*h,.326*h,.05*h,16,'cycadStem')
  for(let i=0;i<10;i++)course(f,i%2?0x493824:0x5c472e,x+.049*h*i/10,y+h*(.488+i*.053),z,(.165-.007*cos(i))*h,.132*h,.073*h,9,'cycadStem')
  cycadMesh??=leafMesh()
  if(!cycadMat){
   cycadMat=kit.shade?new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.699,metalness:.018}):'generic'
   if(cycadMat.isMaterial){cycadMat.name='杏坛苏铁';kit.shade(cycadMat,0,cycadMat.name)}
  }
  const [a,b]=f.p(x+.062*h,z)
  kit.batch(cycadMesh,cycadMat,a,y+.973*h,b,h,h,h,x,y>1?0x779744:0xafbe41,'杏坛苏铁')
  course(f,0x523e2a,x,y+.216*h,z,.269*h,.191*h,.438*h,15,'cycadStem')
  f.obstacle(x,z,.237*h,y+h*1.57,y-.035,'cycad')
 }
 const outline=b.apron
 function facet([l,v],[r,w]){
  return main.sub(middle(l,r),middle(v,w),hypot(l-r,v-w),0,atan2(v-w,r-l))
 }
 // Main opening, taller end bays, shallow terrace and the two continuous
 // stone treads. The transparent lobby wall follows 3.8 m behind the name.
 function shell(){
  // Bluish cut stone and the shadow of the low valance on fine cross-joints.
  const flags=finish('stone','杏坛门垫与铺地',2.811,`
   vec2 p=vec2(sxP.x+228.3,sxP.z-462.269);
   vec2 cell=p/vec2(1.317,.635);
   vec2 gap=abs(fract(cell+.5)-.5),aa=fwidth(cell);
   vec2 line=1.-smoothstep(vec2(.0013),vec2(.003,.005)+aa*.68,gap);
   float joint=.246*max(line.x,line.y)*(1.-smoothstep(.03,.24,aa.y));
   float fleck=fract(815.371*sin(dot(floor(cell),vec2(12.098,4.123))));
   float direction=1.-smoothstep(.018,.029+aa.x,abs(fract(cell.x*.5+.5)-.5));
   float light=.603+.253*(1.-smoothstep(-.31,1.21,p.y))+.135*smoothstep(2.6,6.12,p.y);
   diffuseColor.rgb=mix(vec3(.486,.465,.419),diffuseColor.rgb,.18)*light*(.891+.116*fleck-joint-.426*direction);
  `,0xa7a59d)
  main.surface(flags,outline,floor)
  kit.grounds.push({poly:outline.map(([u,v])=>main.p(u,v)),height:floor})
  for(let i=1;i<outline.length;i++){
   const a=outline[i-1],c=outline[i],q=facet(a,c)
   const u=middle(a[0],c[0]),gap=abs(u)<7.986
   const side=u< -8.524&&u> -11.758||u>9.422&&u<11.758
   const bottom=gap?3.593:side?4.074:-.034
   q.box(front,0,(porch+bottom)/2,-.228,q.w+.024,porch-bottom,.452)
   q.box(0x9c968c,0,porch+.024,-.212,q.w+.027,.059,.489)
   q.box(0x666b69,0,porch+.067,-.228,q.w+.021,.029,.435)
   hit(q,0,-.225,q.w+.021,.455,porch+.084,bottom)
   if(!gap&&!side){
    q.box(0x625e56,0,.163,-.211,q.w+.027,.302,.489)
    if(abs(u)>14&&abs(u)<20)q.box(0x8b8175,0,porch*.48,-.002,.006,porch*.936,.018)
   }
   if(abs(u)>16.4)continue
   for(let k=0;k<2;k++){
    const y=k?floor:.194,d=(k?.852:1.285)+.206
    q.box(0x6f6961,0,(y-.019)*.5,d*.5-.206,q.w+.026,y+.021,d)
    q.box(0xc4bcab,0,y-.027,d-.196,q.w+.033,.039,.035)
    q.ground(0,d*.5-.206,q.w+.018,d,y)
   }
  }
  // A light soffit over the side returns. The low, deep reveal of the
  // central panel still admits sun into the glass hall.
  for(let s of both){
   const pts=outline.filter(([u])=>u*s>7.98)
   pts.push([s*7.986,0])
   main.surface(0x91928c,pts,6.711)
   const g=pts.map(([u,v])=>new T.Vector2(u,v))
   for(const face of T.ShapeUtils.triangulateShape(g,[]))main.face(soffit,face.map(i=>[pts[i][0],6.443,pts[i][1]]),[0,-1,0])
   main.box(sash,s*7.989,6.57,6.815,.086,.286,13.548)
   hit(main,s*14.16,6.132,12.346,12.237,6.733,6.431)
   main.box(front,s*8.228,2.713,13.577,.502,4.774,.831)
   main.box(0x90897f,s*8.228,5.116,13.587,.535,.054,.872)
   hit(main,s*8.228,13.577,.508,.842,5.138)
   for(let j=0;j<3;j++){
    const u=s*(9.894+j*4.118)
    main.cyl(ink,u,6.418,11.001,.219,.219,.071,16)
    main.cyl(light,u,6.381,11.001,.177,.176,.034,16)
   }
   cycad(main,s*4.481,14.069,floor,.992)
   cycad(main,s<0?-14.09:12.629,14.462,floor,.788)
  }
  main.box(soffit,0,3.673,12.942,16.01,.154,.794)
  main.box(0x9b9689,0,3.577,13.169,16.008,.033,.447)
  main.box(0x999389,0,6.817,12.936,16.24,.123,.524)
  for(let j=-2;j<=2;j++){
   const u=j*1.611,v=D+line(u)
   for(const s of both)main.beam(0x53534e,[u+s*.101,6.921,v-.057],[u+s*.101,7.142,v+.338],.043,.032)
   main.beam(ink,[u,7.051,v+.227],[u,7.192,v+.53],.449,.069)
   main.beam(light,[u,7.011,v+.253],[u,7.128,v+.501],.372,.02)
  }
 }
 // Distances along a return, measured from the centre of the inscription.
 function walkArc(offset){
  let a=abs(offset)
  const pts=outline.slice((outline.length-1)/2)
  const s=offset<0?-1:1
  for(let i=1;i<pts.length;i++){
   const [u,v]=pts[i-1],[x,z]=pts[i],l=hypot(u-x,v-z)
   if(a<=l||i===pts.length-1)return main.sub(s*(u+(x-u)*a/l),v+(z-v)*a/l,l,0,s*atan2(v-z,x-u))
   a-=l
  }
 }
 function vertical(p,u,v,y,word,w,h,plaque=false){
  const [x,z]=p.p(u,v)
  kit.label([...word].join('\n'),x,y,z,w,h,p.a,'#362921',null,{width:176,height:plaque?1792:1332,draw(g,W,H){
   g.fillStyle=plaque?'#242221':'#34271e';g.textAlign='center';g.textBaseline='middle'
   const advance=H/(plaque?word.length:7.22)
   g.font='bold '+Math.floor(min(W*.934,advance*1.077))+'px "STKaiti","KaiTi","Microsoft YaHei"'
   for(const [i,c]of [...word].entries())g.fillText(c,W*(c==='，'?.646:.5),advance*(i+.552),W*.967)
  }})
 }
 function lettering(){
  collegeLetters(kit,main.sub(0,D),line)
  const poem=['学而时习之，','不亦说乎？','有朋自远方来，','不亦乐乎？','人不知而不愠，','不亦君子乎？']
  for(let [i,t]of poem.entries()){
   const p=walkArc(-15.149-1.183*i)
   vertical(p,0,.077,3.078,t,.611,3.922)
   const div=walkArc(-14.563-1.183*i)
   div.box(0x483627,0,3.09,.026,.034,3.845,.052)
   if(i===5)walkArc(-21.66).box(0x483627,0,3.09,.023,.034,3.845,.052)
  }
  const plaques=walkArc(-13.077)
  for(let [i,word]of ['浙江省教师教育基地','绍兴文理学院教师教育学院'].entries()){
   const u=i*.539-.27
   plaques.box(0x49392f,u,2.008,.043,.401,2.478,.089)
   plaques.box(0xe6e4d8,u,2.008,.102,.392,2.447,.049)
   for(const s of both){
    plaques.box(0xf0efe9,u,2.008+s*1.242,.103,.31,.116,.043)
    for(const t of both)plaques.box(brass,u+t*.169,2.008+s*1.207,.136,.041,.037,.015)
   }
   vertical(plaques,u,.143,2.008,word,.219,2.297,true)
  }
 }
 // Inner wall and wood slats. The relief on this small blue roundel
 // represents an open book, simplifying details absent from the photo.
 function recess(){
  const p=main.sub(-10.182,9.947)
  p.box(rendered,0,3.319,0,5.836,6.614,.382)
  hit(p,0,0,5.847,.419,6.571)
  p.box(0x4c251e,0,2.074,.216,4.45,2.259,.123)
  for(let j=0;j<16;j++)p.box(j%3?0x873931:0x843b33,0,1.026+.139*j,.294,4.462,.131,.059)
  const rim=0xb9b5a4
  const [x,z]=p.p(0,.357)
  for(const [r,d,c]of [[.443,0,0x453830],[.421,.015,rim],[.396,.028,0x243452],[.329,.04,rim],[.317,.056,0x293e69]]){
   const g=new T.CylinderGeometry(r,r,.021,32)
   g.rotateX(H)
   kit.batch(g,c,x,2.531,z-d,1,1,1,p.a)
  }
  for(const s of both){
   p.box(ivory,.104*s,2.547,.448,.179,.107,.023)
   p.beam(ivory,[0,2.444,.456],[s*.196,2.479,.456],.019,.024)
  }
  p.box(ivory,0,2.389,.451,.466,.028,.023)
  p.sign('教师教育学院',0,1.558,.354,2.621,.371,'#33293b',null)
  const r=main.sub(10.628,9.529)
  r.box(0x293435,0,2.422,.052,4.975,4.371,.141)
  for(let i=-2;i<=2;i++){
   r.box(i===-2?0x324446:'darkglass',i*.969,2.53,.152,.931,3.22,.039)
   r.box(0x75726a,i*.969-.479,2.27,.221,.058,4.058,.107)
  }
  for(let y of [.437,1.426,3.444,4.241])r.box(edge,0,y,.221,4.841,.046,.089)
  for(let s of both){
   const p=main.sub(s*12.34,6.379,0,0,-s*H)
   p.box(rendered,0,3.315,0,12.637,6.614,.354)
   hit(p,0,0,12.643,.369,6.422)
   for(let i=-2;i<=2;i++)window(p,2.388*i,2.091,1.112,2.109,'glass',sash,.214,1,false)
  }
  fixtures(main.sub(17.221,9.794))
 }
 // Raised bronze silhouette in three relief planes. Every contour is
 // anchored to an individual facet of the curved wall.
 function relief(){
  const bronzeA=0x54251c,bronzeB=0x682e23,bronzeC=0x733826
  const e=walkArc(13.799)
  for(let s of both){
   e.box(bronzeA,0,1.9+s*.542,.171,1.482,.076,.133)
   e.box(bronzeA,s*.724,1.9,.168,.079,1.121,.123)
   e.box(bronzeA,0,1.902+s*.314,.175,1.408,.056,.121)
  }
  function emboss(shape){
   const path=new T.Shape()
   path.moveTo(...shape[0])
   for(let i=1;i<shape.length;i++)path.lineTo(...shape[i])
   path.closePath()
   const g=new T.ExtrudeGeometry(path,{depth:.046,bevelThickness:.006,bevelSize:.004,bevelSegments:1,steps:1})
   g.userData.distScale=.721
   return g
  }
  const gown=emboss([[-.214,.078],[-.189,.104],[-.17,.287],[-.192,.403],[-.213,.421],[-.192,.573],[-.154,.706],
   [-.128,.763],[-.068,.807],[-.047,.833],[.05,.821],[.072,.772],[.138,.722],[.184,.613],[.161,.418],
   [.172,.298],[.203,.142],[.22,.11],[.178,.104],[.201,.071],[.154,.05],[.109,.062],[.053,.047],[-.032,.076],[-.074,.061],[-.107,.071],[-.15,.057]])
  const head=emboss([[-.078,.794],[-.063,.845],[-.089,.89],[-.082,.931],[-.057,.973],[.003,.986],[.046,.971],[.074,.931],[.077,.905],
    [.102,.876],[.08,.867],[.068,.822],[.061,.766],[.031,.743],[.024,.71],[-.035,.76]])
  const cap=emboss([[-.096,.924],[-.088,.979],[-.059,.992],[-.043,1.046],[.024,1.072],[.057,1.058],[.02,1.007],[.073,.969],[.085,.929],[.058,.939],[-.004,.925],[-.059,.891]])
  const sleeve=emboss([[-.117,.728],[-.074,.688],[-.067,.644],[.008,.62],[.136,.678],[.185,.687],[.18,.561],
    [.205,.411],[.106,.378],[-.011,.423],[-.104,.464],[-.132,.539],[-.138,.633]])
  const lower=emboss([[-.091,.481],[.113,.494],[.194,.112],[.066,.073],[-.071,.092],[.008,.396]])
  const book=emboss([[.071,.645],[.165,.718],[.234,.733],[.274,.682],[.193,.668],[.141,.631],[.137,.596],[.033,.637],[-.025,.657],[-.004,.689]])
  const stone=emboss([[-.24,0],[-.202,.061],[-.098,.083],[.116,.072],[.222,.051],[.247,.013],[.214,-.007],[.036,-.013],[-.138,-.026]])
  function figure(t,h,y,facing,seated,style){
   const p=walkArc(t)
   const a=.061+style*.008,body=seated?.778:1
   function put(g,color,v,rise=0,w=1,height=body){
    const [x,z]=p.p(0,a+v)
    kit.batch(g,color,x,y+rise*h,z,w*h,height*h,h,p.a+(facing<0?PI:0))
   }
   put(stone,bronzeA,-.04,0,seated?1.282:1)
   put(gown,style%2?bronzeA:bronzeB,0,0,seated?1.204:1)
   put(lower,bronzeB,.044,0,seated?1.236:1)
   put(head,bronzeC,.078,-.808*(1-body),1,1)
   if(style!==0)put(cap,bronzeA,.166,-.808*(1-body),.96,1)
   else{
    // Hair knot and a narrow beard on the seated reader.
    p.cyl(bronzeA,-.063*h,y+h*(.983-.808*(1-body)),a+.134,.04*h,.057*h,.088*h,9)
    p.beam(bronzeA,[.072*h,y+.819*h,a+.191],[.026*h,y+.676*h,a+.252],.059*h,.049*h)
   }
   put(sleeve,style%2?bronzeB:bronzeC,.217,style%2?.035:-.014)
   if(style%3!==1)put(book,0x703123,.296,style%2?.018:-.03)
   detail(true)
   for(let j=-1;j<=1;j++){
    const u=facing*j*.079*h
    p.beam(0x472018,[u*.421,y+.419*h*body,a+.165],[u,y+.118*h*body,a+.165],.0115,.019)
   }
   detail(false)
  }
  figure(13.79,1.946,1.316,1,false,0)
  for(let [j,pose] of [[15.461,1.572,1.123,-1,false],[16.164,1.606,1.411,-1,false],
   [16.793,1.632,1.359,1,true],[17.447,1.479,1.431,1,false],[18.092,1.311,1.117,-1,true],
   [18.689,1.663,1.212,-1,false],[19.242,1.684,1.374,-1,false],[19.984,1.614,1.293,-1,false]].entries())figure(...pose,j+1)
 }
 function fixtures(p){
  // Blue vending machine and louvred twin outdoor unit in the recess.
  const q=p.sub(-6.526,.614)
  q.box(0x194376,0,1.525,0,1.29,2.294,.852)
  q.box(0x142334,-.15,1.614,.419,.907,1.719,.071)
  q.box(clear,-.147,1.625,.526,.92,1.591,.021)
  q.box(0x16212e,-.116,.624,.459,.756,.217,.084)
  q.box(0xb2c0c1,.453,1.841,.461,.188,.326,.045)
  q.box(0x547a89,.451,1.861,.49,.152,.196,.017)
  for(let i=0;i<5;i++){
   const y=.923+.303*i
   q.box(0xa8aeab,-.14,y-.014,.492,.891,.034,.051)
   q.box(light,-.135,y+.264,.502,.867,.029,.015)
   for(let j=0;j<6;j++){
    const x=-.478+.137*j
    q.cyl([0x91423b,0x67855a,0x766249,0xb7bbba,0x5a7daa][(i+j*2)%5],x,y+.117,.476,.048,.056,.197,7)
    q.cyl(0xe3dac7,x,y+.228,.476,.034,.034,.031,7)
   }
  }
  q.obstacle(0,0,.752,2.728)
  const ac=p.sub(-5.226,.464)
  ac.box(0xb8b7ac,0,1.093,0,.976,1.454,.684)
  for(const s of both){
   const y=1.088+s*.347
   ac.box(sash,-.083,y,.352,.595,.601,.021)
   for(let k=-6;k<=6;k++)ac.box(0x9d9f97,-.083,y+.046*k,.38,.597,.021,.018)
   ac.box(0x717570,.328,y+.134,.362,.109,.074,.013)
  }
  ac.obstacle(0,0,.554,1.816)
 }
 function glassCurtain(){
  if(!kit.shade)return 0x6587a1
  const g=new T.MeshStandardMaterial({color:0x547d93,roughness:.096,metalness:.456,envMapIntensity:1.148,transparent:true,opacity:.733,depthWrite:false})
  g.name='杏坛蓝灰幕墙'
  kit.shade(g,0,g.name)
  const shade=g.onBeforeCompile
  g.onBeforeCompile=(s,r)=>{
   shade.call(g,s,r)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eye=normalize(cameraPosition-sxP);
    vec3 ray=reflect(-eye,normalize(sxN));
    float fresnel=pow(1.-clamp(dot(eye,sxN),.0,1.),3.);
    float band=clamp(.28+1.13*ray.y,0.,1.);
    float day=(1.-sxNight);
    vec2 p=ray.xz/(.15+abs(ray.y))+.0021*sxTime;
    float sky=sin(p.x*2.24)*.418+sin(p.y*2.751-p.x*.75)*.662+.12*sin(p.x*11.+p.y*4.3);
    vec3 clouds=vec3(.197,.16,.121)*smoothstep(.64,1.17,sky);
    vec3 tone=mix(vec3(.055,.101,.144),vec3(.083,.276,.542)+clouds,band);
    float pane=fract(sin(3.227*floor(sxP.x/1.044)+.116*floor(sxP.y/1.782))*114.29);
    vec3 tint=mix(tone,tone*.598+vec3(.118,.13,.112),sxRain);
    outgoingLight=outgoingLight*.38+day*tint*(.871+.087*pane)+vec3(.011,.021,.033)*sxNight;
    diffuseColor.a=clamp(.422+fresnel*.296+.407*day-.209*(1.-smoothstep(3.,8.,distance(cameraPosition,sxP))),.25,.96);
    #include <opaque_fragment>`)
  }
  return g
 }
 function lobby(){
  const f=main.sub(0,glassLine),gold=0xa29c8e
  const opening=1.893,doorH=2.619,ceiling=7.793
  for(const s of both){
   const u=s*(opening+rad)*.5,w=rad-opening
   f.box(clear,u,4.085,.016,w-.03,7.563,.059)
   hit(f,u,0,w,.24,balcony)
   f.box(0x504f48,u,.417,.036,w,.164,.15)
   for(let j=0;j<=5;j++){
    const x=s*(opening+j*w/5)
    f.box(gold,x,4.11,.036,.066,7.522,.104)
   }
   for(let y of [2.199,3.146,4.748,6.341])f.box(gold,u,y,.04,w,.058,.098)
   f.box(0xd1c6ac,s*opening,1.742,.127,.157,2.891,.297)
   f.box(0x78796d,s*opening,.564,.166,.161,.442,.27)
   f.box(clear,s*opening*.744,1.668,.077,opening*.49,doorH,.059)
   hit(f,s*opening*.747,0,opening*.507,.244,3.241)
   // The mezzanine now continues through the west return. Keep the
   // original ground floor and a header over the new upper doorway.
   if(s>0){
    const z=Z-glassLine-474.30,a=z-.698,d=z+.698
    const strip=(lo,hi,y,h)=>{
     if(hi-lo<=.001)return
     f.box(rendered,rad,(y+h)*.5,(lo+hi)*.5,.268,h-y,hi-lo)
     hit(f,rad,(lo+hi)*.5,.269,hi-lo,h,y)
    }
    strip(-depth-.054,a,.0445,8.0475)
    strip(d,.054,.0445,8.0475)
    strip(a,d,.0445,4.248)
    strip(a,d,6.462,8.0475)
   }else{
    f.box(rendered,s*rad,4.047,-depth*.5,.268,8.001,depth+.108)
    hit(f,s*rad,-depth*.5,.269,depth,high)
   }
   f.box(rendered,s*7.643,4.015,.56,.59,7.963,1.134)
   hit(f,s*7.643,.561,.59,1.144,balcony)
   pot(f,s*5.672,-1.785,.932)
  }
  f.box(gold,0,3.047,.119,opening*2+.177,.213,.344)
  f.box(0xc1b89e,0,3.001,.299,opening*2+.046,.087,.02)
  f.box(ink,0,2.974,.311,.238,.073,.039)
  f.box(clear,0,5.431,.021,opening*2,4.673,.06)
  for(let y of [4.748,6.341])f.box(gold,0,y,.04,opening*2,.062,.098)
  f.box(gold,0,5.433,.039,.067,4.656,.096)
  entranceLeaves(kit,f,opening*2,floor,doorH)
  // The closest 1.10 m raster column is 40 cm to the east: the glass
  // overlap closes it by millimetres. Recheck only the actual walking
  // centreline with the player's radius, including both stone treads.
  b.groundLinks=[[f.p(0,7.384),f.p(0,-4.278)]]
  f.box(ivory,0,ceiling+.109,-depth/2,rad*2,.24,depth)
  f.box(rendered,0,3.981,-depth,rad*2,7.998,.179)
  hit(f,0,-depth,rad*2,.187,high)
  hit(f,0,-depth*.5,rad*2,depth,high,ceiling-.029)
  // Intermediate gallery looking down into a double-height foyer.
  f.box(0x918b7d,0,4.1175,-8.031,rad*2,.271,2.618)
  f.box(0x9d9e97,0,4.24,-6.726,rad*2,.097,.062)
  for(let j=-5;j<=5;j++)f.box(sash,j*1.362,4.774,-6.692,.032,1.093,.037)
  for(let j=0;j<5;j++)f.box(j?0x71757a:0x595858,0,5.286-j*.192,-6.691,rad*2,j?.022:.052,.046)
  for(let j=-3;j<=3;j++){
   f.box(0x59453b,j*1.934,5.778,-depth+.098,1.384,1.907,.083)
   f.box([0xa6b2aa,0x818579,0x607970,0x926f60][abs(j)],j*1.934,5.778,-depth+.151,1.295,1.819,.025)
  }
  f.box(walnut,0,2.02,-depth+.151,7.763,3.364,.219)
  for(let i=-21;i<=21;i++)f.box(0x573727,i*.175,1.992,-depth+.296,.056,3.28,.061)
  f.box(0xa49579,0,2.242,-depth+.35,3.868,1.542,.083)
  f.box(0xe2ddce,0,2.242,-depth+.401,3.719,1.44,.032)
  f.sign('学  而  不  厌',0,2.242,-depth+.424,3.432,.991,'#343a32',null)
  for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
   const u=i*2.849,z=-1.445-j*3.11
   f.box(0x878679,u,ceiling-.094,z,1.37,.132,.48)
   f.box(light,u,ceiling-.168,z,1.31,.032,.423)
   if(j===2)f.box(light,u,3.931,z,1.31,.041,.232)
  }
  for(const s of both){
   pot(f,s*4.472,-7.365,1.562)
   const v=-4.763,x=s*5.847
   const q=f.sub(x,v,0,0,-s*H)
   q.box(0x525952,0,.576,0,3.6,.298,1.251)
   q.box(0xb18860,0,.792,0,3.633,.185,1.261)
   q.box(0x855c42,0,1.019,-.508,3.583,.791,.243)
   hit(q,0,0,3.631,1.276,1.511)
   for(let i=-2;i<=2;i++)q.box(0xab8056,i*.71,1.222,-.351,.672,.757,.148)
   const t=f.sub(s*rad,-4.689,0,0,-s*H)
   t.box(0x6b5f4e,0,2.138,.133,4.31,1.58,.094)
   t.box(0xe2dbca,0,2.138,.202,4.114,1.448,.046)
   for(let j=-3;j<=3;j++){
    t.box([0x799183,0x8c533e,0x496475][(j+3)%3],j*.547,2.471,.237,.461,.374,.032)
    for(let k=0;k<5;k++)t.box(0x84857a,j*.547,2.155-.114*k,.248,k===4?.218:.466,.037,.017)
   }
  }
  // Unnamed bronze bust on a dark plinth seen through the entrance.
  const column=f.sub(0,-5.982)
  column.box(0x303534,0,.893,0,1.032,1.119,.844)
  column.box(0x423c32,0,1.479,0,1.115,.091,.934)
  column.box(brass,0,1.203,.426,.447,.224,.032)
  const g=new T.SphereGeometry(1,16,12),patina=0x46342a
  for(const [u,y,v,w,h,d,col]of [
   [0,1.604,0,.455,.203,.203,patina],[0,1.745,0,.354,.212,.195,patina],[0,1.971,.057,.121,.274,.126,patina],
   [0,2.166,.035,.198,.277,.222,0x564236],[0,2.258,-.027,.209,.212,.222,0x3e3125],
   [0,2.138,.25,.042,.085,.039,0x574135],[-.191,2.139,.001,.029,.063,.048,patina],[.191,2.139,.001,.029,.063,.048,patina]
  ]){
   const [x,z]=column.p(u,v)
   kit.batch(g,col,x,y,z,w,h,d,column.a)
  }
  hit(column,0,0,1.151,.977,2.517)
 }
  // Keep the double-height classroom behind the existing curtain,
  // including all 28 desks, the lectern, the blackboard and 15 lamps.
 function room(p){
  const w=14.486
  const y=8.597
  p.box(0xb6ab96,0,y+.006,-4.686,w,.173,9.301)
  p.box(soffit,0,y+6.866,-4.686,w,.149,9.261)
  const jamb=5.92,clear=.849,base=8.59,cap=15.526
  function rear(a,b,low=base){
   p.box(ivory,.5*(a+b),.5*(cap+low),-9.223,b-a,cap-low,.178)
  }
  rear(-w*.5,jamb-clear)
  rear(jamb-clear,jamb+clear,8.683+2.273)
  rear(jamb+clear,w*.5)
  for(const s of both)p.box(ivory,s*w*.5,(base+cap)*.5,-4.675,.251,cap-base,9.281)
  p.box(sash,0,y+1.716,-9.025,9.667,1.991,.143)
  p.box(0x204138,0,y+1.716,-8.933,9.501,1.821,.078)
  p.box(0x958a7a,0,y+.758,-8.871,9.535,.076,.24)
  p.box(walnut,0,y+.606,-7.307,2.118,1.026,.772)
  p.box(0xc19b73,0,y+1.158,-7.307,2.174,.096,.948)
  p.box(sash,.515,y+1.432,-7.175,.677,.411,.108)
  for(let v of [-1.272,-2.874,-4.476,-6.078]){
   for(let j=-3;j<=3;j++){
    const u=j*2.046
    p.box(0xcdb28f,u,y+.799,v,1.733,.081,.645)
    p.box(0xa29884,u,y+.473,v+.246,1.567,.561,.086)
    for(const s of both){
     p.box(sash,u+s*.698,y+.395,v,.116,.786,.544)
     p.box(0x835537,u+s*.408,y+.812,v+.549,.552,.344,.067)
     p.box(0x3b454e,u+s*.408,y+.498,v+.563,.468,.647,.111)
    }
   }
  }
  for(let j=-2;j<=2;j++)for(let k=0;k<3;k++){
   const u=j*2.94,v=-1.44-3.088*k
   p.box(edge,u,y+6.766,v,1.512,.072,.322)
   p.box(light,u,y+6.721,v,1.427,.063,.256)
  }
 }
 function condenser(f,x,y,v,s){
  f.box(0xc7c3b4,x,y,v,.858,.645,.369)
  f.box(0x474947,x-.08*s,y,v+.2,.537,.524,.036)
  for(let i=-4;i<=4;i++)f.box(0x9a9c93,x-.08*s,y+i*.058,v+.221,.543,.026,.018)
  for(let k of both)f.box(edge,x+k*.298,y-.346,v-.135,.067,.045,.633)
  f.beam(0xa1a099,[x+s*.444,y-.216,v],[x+s*.648,y-.316,v-.341],.045)
  f.box(0x746b60,x+s*.314,y+.178,v+.195,.113,.041,.024)
 }
 function rail(f,centre,v,w,level){
  for(let k=0;k<6;k++)f.box(0xa5a39b,centre,level+.084+.206*k,v,w,k===5?.045:.019,.042)
  for(let j=0,n=ceil(w/1.134);j<=n;j++)f.box(0x92938d,centre+w*(j/n-.5),level+.558,v,.037,1.121,.045)
 }
 function curtain(){
  const f=main,pane=glassCurtain(),al=0x616e72,v=8.981
  const h=15.916,w=14.612
  const glass=f.sub(0,v)
  // Continuous upper curtain, with fine mullions in front of one room.
  glass.box(pane,0,(h+balcony)/2,-.021,w,h-balcony,.062)
  for(let i=-7;i<=7;i++)glass.box(al,i*w/14,(h+balcony)/2,.016,.047,h-balcony,.091)
  for(const y of [8.639,10.608,12.496,14.381,h])glass.box(al,0,y,.022,w,.058,.133)
  glass.box(rendered,0,17.304,-4.309,w+.019,2.801,9.315)
  glass.box(soffit,0,15.714,-4.598,w,.391,9.19)
  glass.box(0xaaa99e,0,16.833,.381,w,.083,.116)
  glass.box(0x636968,0,18.735,.238,w+.281,.055,.248)
  for(let i=-8;i<=8;i++)glass.box(0x767a7b,i*.886,18.887,.285,.023,.23,.029)
  glass.box(0x777a75,0,18.993,.28,w+.176,.028,.034)
  f.box(rendered,0,8.215,6.021,15.26,.763,11.353)
  for(let j=-13;j<=13;j++)if(j%4){
   const d=.063+.549*actor(j,219)
   f.box(0x848682,j*.524,8.563-d*.5,11.701,.012+.043*actor(j,9),d,.01)
  }
  f.box(0xaaa9a0,0,balcony,9.317,15.36,.049,4.984)
  f.box(0x606360,0,7.827,11.665,15.354,.092,.078)
  rail(f,0,11.584,15.19,balcony)
  for(let j=-2;j<=2;j++)cycad(f,j*2.419,10.829,balcony+.023,.94+.044*cos(5*j))
  // One white service core to the east, paired punched bays to the west.
  for(let s of both){
   const long=s<0
   const inner=7.313,extent=19.463
   f.box(rendered,s*(extent+inner)/2,12.017,3.676,extent-inner,10.916,7.399)
   f.box(rendered,s*7.511,12.095,9.247,.447,11.138,4.635)
   hit(f,s*13.398,3.68,12.177,7.408,17.71,6.541)
   hit(f,s*7.511,9.247,.46,4.635,17.681,6.52)
   f.box(rendered,s*(long?9.101:11.233),13.047,9.187,long?3.587:7.822,11.163,4.952)
   f.box(0x959795,s*(long?9.101:11.233),18.669,9.171,long?3.637:7.862,.088,5.056)
   f.box(0x8b918c,s*13.396,17.481,3.669,12.297,.073,7.495)
   const q=glass.sub(6.35*s,.128)
   q.box(sash,0,9.779,0,1.749,2.203,.135)
   q.box(0x9e9993,0,9.792,.083,1.673,2.126,.051)
   for(let i=-6;i<=6;i++)q.box(i%4?0x827e76:0x756e68,i*.119,9.838,.117,.049,2.024,.027)
   q.box(al,0,9.782,.149,.072,2.261,.102)
   condenser(q,s*.868,11.062,.32,s)
   const p=main.sub(s*(long?12.779:17.326),7.421)
   p.box(0x384041,0,11.451,.057,3.64,9.264,.163)
   for(let j=0;j<2;j++){
    window(p,0,9.402+3.972*j,3.554,3.768,j?'glass':'lit',ink,.226,4,false)
    p.box(rendered,0,7.503+3.972*j,.538,3.78,.262,1.178)
    rail(p,0,1.09,3.667,7.609+3.972*j)
   }
   p.box(rendered,0,16.233,.574,3.847,.925,1.211)
   for(let k of both)p.box(rendered,1.91*k,11.759,.437,.227,9.575,.993)
   condenser(p,1.588,12.966,.618,1)
   condenser(p,-1.466,8.344,.583,-1)
   const face=long?f.sub(-17.106,7.414):f.sub(11.445,11.69)
   for(let i=-1;i<=1;i++){
    if(long&&i>0)continue
    const x=i*(long?2.939:2.406)
    for(let j=0;j<2;j++){
     const y=9.981+3.814*j
     const pair=j&&!long
     if(pair){
      for(let k of both){
       const u=x+k*.449
       face.box(0x313b40,u,y,.083,.732,1.974,.151)
       if((i===0&&k===-1)||i===1){
        window(face,u,y,.625,1.871,'glass',ink,.126,1,false)
       }else{
        face.box(0x969c9d,u,y,.131,.593,1.831,.073)
        for(let pleat=-3;pleat<=3;pleat++){
         face.box([0x92999a,0xb7b9b9,0xc9c8bc][(pleat+3)%3],u+pleat*.083,y,.193,.069,1.748,.046)
        }
        face.box(clear,u,y,.286,.658,1.859,.032)
        face.box(sash,u,y+.59,.303,.684,.041,.054)
       }
      }
     }else{
      face.box(0x495257,x,y,.065,1.797,2.104,.139)
      window(face,x,y,1.696,1.979,j||i?'glass':'lit',ink,.144,2,false)
      if(!i&&!j){
       const e=face.sub(x-.652,.264,0,0,-.482)
       face.box(0x263235,x-.428,y-.272,.279,.749,1.339,.035)
       e.box(0x566065,.251,y-.276,0,.506,1.402,.064)
       for(const k of both)e.box(ink,.255,y-.276+k*.673,.026,.509,.059,.074)
      }
     }
     face.box(0xa6a7a4,x,y-1.047,.216,1.866,.15,.437)
    }
   }
   if(long){
    for(let x of [-15.818,-18.555])condenser(f,x,13.179,7.872,1)
    f.box(0x89785b,-16.197,10.998,7.46,.073,7.795,.09)
   }else for(let j=0;j<2;j++)f.box(0x61513b,14.637+j*.234,10.671,11.742,.033,6.051,.066)
   // Service wings either side of the glass atrium, below the terrace.
   f.box(rendered,s*13.824,3.308,4.689,12.696,6.636,9.328)
   hit(f,s*13.824,4.683,12.696,9.343,6.647)
   f.box(rendered,s*7.887,3.764,9.875,.349,7.006,1.234)
  }
  hit(f,0,5.84,14.8,11.716,18.751,7.802)
  room(glass)
 }
 function wing(){
  const f=main
  // The actual back wall of the entrance is now forward of the old block.
  hit(root,(W+E)/2,(S+Z)/2,E-W,S-Z)
  const cut=roofCut(kit,b)
  if(cut)cut.box(root,rendered,(W+E)/2,high*.5,(S+Z)/2,E-W,high,S-Z)
  else root.box(rendered,(W+E)/2,high*.5,(S+Z)/2,E-W,high,S-Z)
  for(const [i,p]of [
   [0,make((W+E)/2,S,0,E-W)],
   [1,make(E,(Z+S)/2,H,S-Z)],
   [1,make(W,(Z+S)/2,-H,S-Z)]
  ]){
   punched(p,5,3.91,actor,false,i?5.61:4.016,i===1,false,7)
   ridge(p,high)
  }
  const left=make(-184.867,Z,PI,45.334)
  punched(left,5,3.91,actor,true,6.17,false,false,7)
  revealEntrance(b,left)
  ridge(make((W+E)/2,Z,PI,E-W),high)
  const roof=make((E+W)/2,(S+Z)/2,0,E-W)
  roof.d=S-Z
  rooftop(roof,high,actor,false,cut)
  // Retain the raised weather courses around the maintenance lane and pod.
  const lane=[[18.431,-9.31,43.56,-4.654],[18.431,-4.654,28.196,3.213]]
  const layer=(...a)=>cut?cut.box(roof,...a,lane):roof.box(...a)
  for(const s of both){
   layer(0x6e7273,0,high+.21,s*4.313,86.913,.278,8.345)
   layer(0x4a5256,0,high+.39,s*4.313,86.6,.119,8.432)
  }
 }
 shell()
 lettering()
 recess()
 relief()
 lobby()
 curtain()
 wing()
}

// The glazed stair is inset behind a second exterior elevation. The low
// end of 12, the higher stair of 13 and the open link frame the road.
export function westTowers(b,kit,tools){
 const {Frame,detail,window,rail,finish,duct}=tools
 const [x,z,X,Z]=b.parts[1].limits,w=Z-z,d=X-x
 const twelve=b.number===12,s=twelve?1:-1
 const f=new Frame({x:X,z:(z+Z)/2,a:H,w,d})
 const panel=finish('stone','教学楼白釉面',2.476,`
  vec2 p=vec2(abs(sxN.x)>.5?sxP.z:sxP.x,sxP.y);
  float seam=abs(fract(p.y/2.016+.41)-.5);
  float vg=.94+.06*smoothstep(.003,.008+.592*fwidth(p.y),seam);
  diffuseColor.rgb=mix(vec3(.782,.771,.755),diffuseColor.rgb,.123)*vg;
 `,0xf2f2eb)
 const wall=0xe4e2dc,high=19.94
 const c=3.679,half=w/2,U=w-c,pitch=3.91
 const y0=twelve?12.142:high
 const low=twelve?10.379:0
 const body=twelve?-low:0
 // The east wall, its stone gable and the glazed stair.
 f.box(panel,-s*c/2,(y0-.074)/2,-d/2,U,y0+.074,d)
 if(twelve)f.box(panel,-s*c/2,(high+y0)/2,-(d+low)*.5,U,high-y0,d-low)
 const op=f.sub(-s*c/2,-.035,U,0)
 for(let i of both)op.box(panel,i*(U/2-.218),y0/2,.141,.46,y0,.306)
 for(let y of [.173,y0-.167])op.box(0xc7c7bf,0,y,.118,U,.266,.248)
 if(twelve){
  const sx=4.924
  // Round blue & white number, high on the end visible from the bridge.
  const [px,pz]=op.p(sx,.244)
  kit.label('12',px,9.936,pz,1.943,1.943,op.a,'#ffffff','#232e49',{width:304,height:304,range:1.5,draw(g,W,H){
   g.clearRect(0,0,W,H)
   g.fillStyle='#212e46';g.beginPath();g.arc(W*.5,H*.5,147,0,PI*2);g.fill()
   g.fillStyle='#f7f5f0';g.fillRect(21,32,262,41)
   g.textAlign='center';g.textBaseline='middle';g.font='bold 179px Arial';g.fillText('12',152,180)
   g.font='bold 24px KaiTi';g.fillStyle='#263448';g.fillText('南 山',151,51)
  }})
  for(let i=0;i<3;i++){
   const u=-4.338,y=2.134+pitch*i
   window(op,u,y,2.166,2.487,'glass',sash,.171,2)
   op.box(0x7a8080,u,y-1.241,.237,2.264,.117,.327)
  }
  // Recessed upper balcony and pergola.
  const e=op.sub(0,body,0,0)
  for(let i=0;i<2;i++){
   const h=y0+i*3.892
   const width=6.193
   e.box(0x373f42,3.797,h+1.88,.038,width,3.496,.144)
   window(e,3.796,h+1.914,5.641,3.218,'darkglass',sash,.179,4)
   e.box(panel,3.792,h+.017,1.206,width+.389,.314,2.39)
   rail(e,0x919897,3.771,h+.195,2.214,width,.939,1.295)
   for(let k of both)e.box(panel,3.797+k*(width*.5+.136),h+1.89,1.337,.438,4.028,2.803)
   for(let j=0;j<2;j++)window(e,-1.626-j*3.49,h+1.911,2.652,2.732,'glass',sash,.191,3)
  }
  for(let i=0;i<6;i++)e.box(ink,.731+i*1.237,high+.063,1.211,.115,.192,2.483)
  e.box(panel,3.812,high+.221,2.482,7.171,.456,.314)
  e.box(panel,0,high+.303,.104,U,.609,.472)
 }else{
  const k=-3.66
  op.box(panel,k,high*.51,.216,5.011,high+.712,.539)
  op.box(ink,k,high*.525,.515,2.647,high-.62,.169)
  for(let i=0;i<5;i++){
   const y=2.42+pitch*i
   window(op,k,y,2.326,3.433,'darkglass',sash,.631,3,false)
   op.box(0x5c676d,k,y-1.782,.642,2.598,.189,.189)
   window(op,4.31,y,2.411,2.126,'glass',sash,.134,3)
  }
  op.box(panel,k,high+.611,.212,5.184,.341,.629)
  op.box(0x303d46,.443,3.771,.186,1.563,1.561,.107)
  op.sign('13',.443,3.761,.277,1.503,1.406,'#f7f8f6',null)
 }
 const side=f.sub(-s*half,-d/2,d,0,-s*H)
 const n=Math.max(3,round(d/4.21))
 for(let i=0;i<5;i++)for(let j=0;j<n;j++){
  const u=d*((j+.5)/n-.5),y=2.219+i*pitch
  const [a,b]=side.p(u,0)
  if(twelve&&i>2&&a>X-low-.421)continue
  window(side,u,y,d/n*.716,2.427,j%3?'glass':'lit',sash,.127,3)
 }
 for(let i=0;i<5;i++){
  const z0=twelve&&i>2?-low:0
  const width=d+z0
  const p=f.sub(s*(half-c*.5),z0,0,0)
  const y=i*pitch
  p.box(panel,0,y+.113,-width/2,c,.326,width)
  p.box(panel,0,y+3.861,-width/2,c,.299,width)
  for(const j of [0,1]){
   const u=(j-.5)*(c-.327)
   p.box(wall,u,y+2,-.183,.416,3.978,.389)
  }
  rail(p,0x838b89,0,y+.287,-.142,c-.373,.982,.868)
  const m=ceil(width/3.627),span=width/m
  for(let j=0;j<=m;j++){
   const v=-j*span
   p.box(panel,s*(c*.5-.184),y+2,v,.429,3.981,.318)
   if(j===m)continue
   const r=p.sub(s*(c*.5-.189),v-span*.5,span,0,s*H)
   r.box(panel,0,y+.601,0,span,.91,.219)
   r.box(0xb8b8ae,0,y+1.084,0,span,.104,.253)
   const inner=r.sub(0,-c+.348,span,0)
   if(j%3===0){
    inner.box(sash,0,y+1.633,.139,1.461,2.63,.158)
    inner.box(0x677779,.032,y+1.889,.228,1.272,1.863,.072)
   }else window(inner,0,y+2.183,span-.889,1.91,'glass',sash,.146,3)
  }
 }
 // High roof sits behind the recessed fascia, set back from the blue number.
 f.box(0x797d7a,0,high+.072,(body-d)*.5,w-.393,.215,d+body-.416)
 if(twelve)f.box(0x81817d,0,y0+.067,-low*.5,w-.58,.152,low-.34)
}


// 9 号楼西端，V13 约 111 秒，两期导览均有八角形低楼及向西北的连接廊。
// 周边窗型、低廊和门廊按实拍。实验室布置为用途推演，楼内不使用真实学生信息。
export function languages(b,kit,tools,trim){
 const {Frame,edges,global:root,window,rail,detail,finish,seedOf}=tools
 const {ridge,leader,revealEntrance,rooftop}=trim
 const frame=(x,z,w,d,a=0)=>new Frame({x,z,w,d,a})
 const [x,z,X,Z]=b.parts[0].limits,[A,B]=b.opening
 const depth=Z-z,len=X-x,tall=19.906,unit=3.918,lift=3.669
 const set=frame((X+x)/2,(Z+z)/2,len,depth)
 const cold=0x77817e,plinth=0x918c81,roof=0x616661,white=0xe7eae6
 const outside=finish('granite','外语楼白色面砖',4.13,`
 vec2 st=vec2(abs(sxN.x)>.554?sxP.z:sxP.x,sxP.y);
 vec2 width=fwidth(st);
 float course=abs(fract(st.y*2.889)-.5);
 float veil=.95+.047*smoothstep(.003,.011+width.y*.913,course);
 float dirt=.96+.041*sin(st.y*.79+.5);
 diffuseColor.rgb=mix(vec3(.748,.77,.766),diffuseColor.rgb,.097)*dirt*veil;
 `,0xecf0ed)
 const glass=glazing(kit),fluor=tube(kit),seed=seedOf(b.id)
 // The transparent classroom panels share a material with interior
 // display cases. Survey only exterior window calls and restore the
 // original tag before emitting any other part.
 function facadeWindow(...args){
  const info=glass?.userData
  if(!kit.floorPlans||!info)return window(...args)
  const saved=info.campusOpening
  info.campusOpening='glass'
  try{return window(...args)}
  finally{
   if(saved===undefined)delete info.campusOpening
   else info.campusOpening=saved
  }
 }
 const cut=roofCut(kit,b)
 const shell=(l,r,m,n,y,h,wall=outside)=>{
  const f=frame((l+r)/2,(m+n)/2,r-l,n-m)
  if(cut&&h===tall)cut.box(f,wall,0,(h+y)*.5,0,f.w,h-y,f.d)
  else f.box(wall,0,(h+y)*.5,0,f.w,h-y,f.d)
  b.collision.push({poly:f.rect(0,0,f.w,f.d),ymin:y,ymax:h})
  return f
 }
 b.collision=[{poly:b.head,ymin:-.11,ymax:8.363}]
 function lab(e,floor,w=7.97){
  const width=w*.5-.12,last=width-1.812,toe=4.373
  e.box(0xb2ada0,0,floor,-toe/2,2*width,.203,toe)
  e.box(ivory,0,floor+3.777,-toe/2,2*width,.217,toe)
  e.box(soffit,0,floor+1.871,-toe,2*last+.112,3.814,.176)
  e.box(ink,0,floor+1.653,-toe+.114,2.747,1.591,.162)
  e.box(0x28403e,0,floor+1.653,-toe+.203,2.617,1.461,.04)
  for(let s of both){
   e.beam(soffit,[s*width,floor+1.88,-.15],[s*last,floor+1.88,-toe],.169,3.828)
   for(let i of [0,1]){
    const p=e.sub(s*(1.859-.484*i),-1.263-1.554*i,0,0,-H)
    p.box(0xb39770,0,floor+.811,0,.667,.081,1.738)
    p.box(0xe4e0d1,-.29,floor+.607,0,.068,1.184,1.813)
    p.box(0xb3926a,.34,floor+.615,.841,.78,1.18,.073)
    for(let j of both){
     const d=j*.424
     p.box(0x6e6b64,.088,floor+.411,d,.473,.703,.057)
     p.box(ink,.066,floor+1.142,d,.089,.459,.624)
     p.box(0x54707c,.118,floor+1.168,d,.029,.367,.552)
     p.box(ink,.608,floor+.526,d,.384,.084,.387)
     p.box(0x365979,.876,floor+.825,d,.082,.448,.437)
    }
   }
   for(let n of [1,3]){
    e.box(edge,.988*s,floor+3.647,-n,1.313,.088,.369)
    e.box(fluor,.988*s,floor+3.59,-n,1.235,.045,.281)
   }
  }
 }
 function curtain(e,u,y,v,w,h,count=7){
  const m=.61*w/count
  detail(true)
  for(let i=0;i<count;i++){
   const o=u+(i%2?1:-1)*(w*.498-(Math.floor(i/2)+.5)*m)
   e.box(i%3===0?0xc8c7bd:0xdeddd4,o,y,v,m*1.04,h,.049)
   e.box(0xbdbcb5,o-.139*m,y,v+.033,.117*m,h,.042)
  }
  detail(false)
 }
 function octagon(){
  const all=edges(b.head)
  root.surface(roof,b.head,8.102)
  for(let e of all){
   const w=e.w,front=e.c>.977,display=front||e.c>.68
   const N=front?8.121:8.106
   if(!display)e.box(outside,0,N/2,-.134,w+.034,N,.325)
   e.box(white,0,8.164,-.019,w+.181,.389,.456)
   e.box(0xbac3be,0,8.392,-.011,w+.231,.086,.537)
   e.box(0xb6b9b6,0,4.111,.041,w+.077,.066,.045)
   e.box(plinth,0,.275,.076,w+.064,.584,.168)
   if(e.s>.974||e.c<-.677&&e.s<-.666)continue
   for(let j=0;j<=1;j++){
    if(front&&!j)continue
    const base=.35+j*3.835
    const view=display&&(front||j===0)
    if(view){
     // Cut the wall to the head and sill. Only one floor per face is open.
     const y=base+1.93,ww=1.884,h=2.116,dx=1.852
     // Rebuild this face in strips, aligned to the jambs.
     const ranges=[[-w*.5-.012,-dx-ww*.5],[-dx+ww*.5,dx-ww*.5],[dx+ww*.5,w*.5+.012]]
     for(let [l,r]of ranges)e.box(outside,(l+r)*.5,y,-.123,r-l,h+.012,.313)
     e.box(outside,0,(y-h*.5)/2,-.123,w+.025,y-h*.5,.314)
     e.box(outside,0,(N+y+h*.5)/2,-.123,w+.025,N-y-h*.5,.314)
     lab(e,base,w)
     for(let s of both){
      const u=s*dx
      facadeWindow(e,u,y,ww,h,glass,cold,.066,2)
      for(let i of both)e.box(cold,u+i*ww*.5,y,.082,.071,h+.116,.118)
      curtain(e,u,y,-.282,ww,h,s>0?3:5)
      e.box(cold,u,y+h*.5,.071,ww+.103,.111,.123)
     }
    }else for(let s of both){
     const u=1.852*s,y=base+1.934
     e.box(ink,u,y,.111,2.018,2.269,.24)
     curtain(e,u,y,.253,1.892,2.17,9)
     facadeWindow(e,u,y,1.917,2.142,glass,cold,.311,2)
    }
   }
   if(front){
    e.box(0xdde0da,0,2.174,.123,6.426,2.48,.192)
    e.box(0xb7bcb6,0,3.392,.183,6.426,.049,.135)
    // The new centre doors pass through the former single notice panel.
    // Keep both names and the English subtitle entirely on solid stone.
    e.sign('外语实验教学中心',-2.128,2.355,.241,1.927,.332,'#263135',null)
    e.sign('Language Teaching and Learning Center',-2.128,2.081,.242,1.947,.099,'#283436',null)
    for(const s of both)e.box(0x616d71,2.128*s,1.919,.235,1.796,.027,.026)
    e.sign('外 国 语 学 院',2.128,2.264,.242,1.744,.336,'#333d41',null)
   }
   if(e.c<-.664)continue
   for(let i=0;i<3;i++){
    const l=.943-.302*i,h=.159+.119*i
    e.box(i===2?0xa6a398:plinth,0,h/2,l-.079,w+l*.754,h,.322)
    e.ground(0,l-.079,w+l*.54,.326,h)
   }
  }
 }
 // A small bilingual gallery readable in both directions. The type and
 // illustrations are original, no timetables or unverified names of staff.
 function reading(q,i){
  const [title,english,items]=[
   ['水乡行舟','Along the canals',[['乌篷船','black-canopied boat'],['船桨','oar'],['石拱桥','stone arch bridge']]],
   ['江南书房','A scholar’s study',[['毛笔','writing brush'],['墨锭','ink stick'],['砚台','inkstone']]],
   ['一城山色','Hills in the mist',[['山脊','ridge'],['薄雾','mist'],['竹林','bamboo grove']]],
   ['水岸草木','By the water',[['垂柳','weeping willow'],['荷花','lotus'],['芦苇','reed']]],
   ['晴雨之间','Through the seasons',[['露珠','dewdrop'],['雨丝','drizzle'],['雪花','snowflake']]],
   ['校园一日','Around campus',[['讲堂','lecture hall'],['连廊','covered walkway'],['阅览室','reading room']]]
  ][i]
  const [x,z]=q.p(0,.215)
  kit.label(title,x,1.973,z,2.836,1.339,q.a,'#ffffff',null,{width:1152,height:544,gain:.69,draw(ctx,w,h){
   const tone=['#3b626a','#794737','#49554e','#4e6954','#435771','#376477'][i]
   const rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b)}
   function print(word,x,y,px,c,weight=500,max=330){
    ctx.fillStyle=c;ctx.font=weight+' '+px+'px "Microsoft YaHei",Arial'
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(word,x,y,max)
   }
   rect(0,0,w,h,'#e4e2da')
   rect(0,0,w,111,tone)
   print('绍兴词笺',37,56,47,'#fffdf6',650)
   print('SHAOXING    /    IN  WORDS',293,60,23,'#e8e3ce',500,538)
   print('0'+(i+1),w-107,54,52,'#efe8d6',400)
   rect(40,148,421,352,tone)
   const palette=['#729088','#a5b8ac','#c9c8b7']
   for(let j=2;j>=0;j--){
    ctx.beginPath();ctx.moveTo(40,500)
    for(let k=0;k<=70;k++){
     const t=k/70
     ctx.lineTo(40+t*421,425-47*j-45*sin(i+t*5+.7*j)*cos(t*9+4*j)+11*sin(t*31+i))
    }
    ctx.lineTo(461,500);ctx.closePath()
    ctx.fillStyle=palette[j];ctx.fill()
   }
   ctx.fillStyle='#f2c492';ctx.beginPath();ctx.arc(116+45*i,196,21,0,2*PI);ctx.fill()
   print(title,507,193,57,tone,650,591)
   print(english,511,259,34,'#51463e',500,617)
   items.forEach(([cn,en],j)=>{
    rect(513,301+65*j,595,1,'#a4a296')
    print(cn,519,337+65*j,30,tone,600)
    print(en,729,337+65*j,28,'#413f3a',400,374)
   })
  }})
 }
 function school(){
  shell(x,X,z,Z,lift,tall)
  shell(x,A,z,Z,-.097,lift-.001)
  shell(B,X,z,Z,-.097,lift-.001)
  const course=(...a)=>cut?cut.box(set,...a):set.box(...a)
  course(roof,0,tall+.014,0,len-.19,.081,depth-.24)
  course(0x919d9c,0,tall-.084,0,len+.876,.368,depth+.925)
  course(white,0,tall+.194,0,len+.621,.249,depth+.672)
  course(roof,0,tall+.321,0,len-.083,.171,depth-.081)
  rooftop(set,tall+.4,seed,false,cut)
  // Thin sills, open panes, light linen, exposed refrigerant lines.
  for(let s of both){
   const f=set.sub(0,s*depth/2,len,0,s>0?0:PI)
   for(let i=0;i<18;i++){
    const u=(i-8.5)*(len-1.14)/18
    const [wx]=f.p(u,0)
    for(let j=0;j<5;j++){
     const y=unit*j+1.991
     if(!j&&(wx<B+1.65||s>0&&abs(wx+196.6)<8.117))continue
     const tint=seed(i+52*s,j)
     f.box(0x727977,u,y,.089,2.636,2.528,.217)
     // The night light is a liner behind the clear pane, not a
     // second, larger opening. Restore the active building immediately.
     const liner=tint>.858&&kit.floorPlans&&kit.roomBlock
     if(liner)kit.roomBlock(null)
     try{f.box(tint>.858?'lit':0x4a5250,u,y,.211,2.497,2.399,.046)}
     finally{if(liner)kit.roomBlock(b)}
     if(tint<.858)curtain(f,u,y,.245,2.463,2.245,tint<.39?8:5)
     facadeWindow(f,u,y,2.491,2.277,glass,cold,.334,3,false)
     f.box(0xbabcb5,u,y-1.196,.271,2.765,.186,.699)
     f.box(0x8f9895,u,y-1.112,.269,2.835,.063,.735)
     if(j&&i%2===0&&tint<.862){
      const d=u+1.598
      f.box(0xbdbebc,d,y+1.763,.377,1.16,.813,.651)
      detail(true)
      f.box(white,d,y+1.793,.686,1.108,.659,.115)
      f.box(0x858988,d-.105,y+1.793,.753,.712,.57,.051)
      for(let k=-3;k<=3;k++)f.box(0xc3c5c5,d-.105,y+1.798+.073*k,.789,.699,.024,.034)
      f.box(0x656966,d,y+1.334,.383,1.109,.087,.743)
      f.beam(0x646461,[d,y+1.59,.111],[u,y+1.195,.217],.041)
      f.beam(0x787874,[d,y+1.59,.111],[d,y-1.734,.218],.053)
      detail(false)
     }
    }
   }
   leader(f,-len*.5+.29,tall,.268)
   leader(f,len*.5-.34,tall,.268)
   // A throughway below the west end. Its sign is mounted on the pier.
   if(s>0){
    const p=frame((A+x)/2,Z,A-x,0)
    p.box(0xb7bdb9,0,1.778,.147,3.833,1.426,.29)
    p.box(0xe5e4da,0,1.778,.283,3.751,1.372,.073)
    p.sign('外国语学院',0,1.974,.343,3.351,.645,'#25333b',null)
    p.sign('School of Foreign Languages',0,1.498,.344,3.141,.226,'#273235',null)
    revealEntrance(b,frame(-196.6,Z,24.078,0))
   }
   const e=frame(s>0?X:x,(z+Z)/2,depth,0,s*H)
   for(let row of [-1,1])for(let k=0;k<5;k++){
    if(k<2&&s<0)continue
    window(e,5.117*row,unit*k+2.111,2.587,2.201,'glass',cold,.156,3)
   }
   e.box(white,0,tall-1.182,2.343,depth+.51,.383,4.863)
   e.box(white,0,tall+1.34,.246,depth+.77,.339,1.059)
   for(let u of [-6.34,-1.938,1.938,6.34])e.box(white,u,tall+.098,.247,.351,2.31,.578)
  }
  const opening=frame((A+B)*.5,(z+Z)*.5,B-A,depth)
  opening.box(0xbbbbb4,0,lift,.008,opening.w,.192,depth)
  opening.box(0x969890,0,.067,0,opening.w,.117,depth+3.954)
  opening.ground(0,0,opening.w,depth+3.954,.125)
  for(let i of both){
   opening.box(0x8f9695,i*(opening.w/2-.07),.517,0,.163,.817,depth)
   for(let j=-1;j<=1;j++){
    const q=opening.sub(i*opening.w/2,5.288*j,3.517,0,-H*i)
    q.box(0x697877,0,1.981,.076,2.988,1.484,.138)
    q.box(0xeae7d8,0,1.981,.154,2.869,1.374,.047)
    q.box([0x7c998d,0x3d6779,0x365073][j+1],0,2.451,.189,2.783,.339,.021)
    reading(q,j+1+(i===1?3:0))
   }
  }
  for(let j=0;j<4;j++){
   const v=(j-1.5)*4.16
   opening.box(white,0,lift-.149,v,opening.w,.126,.4)
   opening.box(fluor,0,lift-.243,v,2.389,.096,.281)
   if(j===0||j===3)kit.lamps?.push(opening.x,lift-.253,opening.z+v)
  }
  // The granite bollards have regular gaps; leave a wider pair at the passage.
  const ring=[-224.175,-222.858,-221.507,-220.156,-218.805,-217.454,-216.103,-212.428,-211.077,-209.726]
  const globe=new T.SphereGeometry(1,16,10)
  for(let u of ring){
   root.cyl(0x959793,u,.185,388.287,.286,.284,.18,14)
   kit.batch(globe,0xbfc1bc,u,.498,388.287,.328,.328,.328,0)
   root.obstacle(u,388.287,.338,.852)
  }
 }
 function link(){
  const [l,n,r,m]=b.parts[1].limits
  // The octagon and the rectangular wing meet across a short open
  // terrace. Give the terrace its own walking plane above the ground steps.
  const floor=4.026,f=frame((l+r)/2,(n+m)/2,r-l,m-n)
  f.box(outside,0,(floor+3.59)/2,0,f.w,floor-3.59,f.d)
  f.ground(0,0,f.w+.03,f.d-.095,floor,true)
  shell(l,r,n,m,7.22,8.338)
  for(let s of both){
   const q=f.sub(0,s*f.d*.5,f.w,0,s>0?0:PI)
   rail(q,0x969d95,0,floor,-.147,f.w,1.019,1.111)
   q.box(0xc3c7c5,0,floor-.076,-.059,f.w,.354,.242)
  }
  f.box(plinth,0,.19,0,f.w,.379,f.d+.168)
  f.ground(0,0,f.w,f.d+.168,.38)
  for(let j=0;j<2;j++)for(let s of both){
   const v=s*(f.d/2+.631-.321*j)
   f.box(cold,0,.096+.052*j,v,f.w,.19+.104*j,.473)
   f.ground(0,v,f.w,.464,.19+.104*j)
  }
  // End the garden walk at the actual faces of the curved wing and the
  // octagon. This avoids projecting the planters into the existing labs.
  const curved=arcTerraces(kit)
  const dx=10.78,dz=8.612
  const q=frame(-246.475,366.999,Math.hypot(dx,dz)+.56,4.285,Math.atan2(-dz,dx))
  q.ground(0,0,q.w,q.d-.124,floor,true)
  q.box(outside,0,floor-.225,0,q.w,.45,q.d)
  // Leave the third-floor walk clear above the oblique junction.
  // Tuck the fascia behind the outer edge of the deck on both sides.
  const cap=curved?2.18:0
  q.box(outside,cap/2,7.851,0,q.w-cap,.703,q.d+.298)
  q.box(0xb3b8b7,cap/2,8.211,0,q.w-cap,.083,q.d+.326)
  if(curved)q.box(outside,(cap-q.w)/2,7.571,0,cap,.176,q.d+.298)
  for(let s of both){
   const v=s*1.873
   const cut=curved?1.665-.239*v:0
   rail(q,0xa4aaa8,cut/2,floor,v,q.w-cut,1.193,1.321)
   for(let j of [-q.w*.5+(curved?cut+.387:1.284),-.332,q.w*.5-2.773]){
    q.box(white,j,5.818,v,.49,3.721,.479)
    const [ux,uz]=q.p(j,v)
    // Open the two spans over NS-ARC and NS-NET.
    if((uz<362.92||ux< -250.6)&&ux< -249.901||ux> -244.723){
     q.box(outside,j,1.833,v,.506,3.773,.51)
     q.obstacle(j,v,.319,3.896)
    }
   }
   for(let j=-4;j<=4;j++){
    const trim=curved&&j===-4?(s<0?.987:.514):0
    const u=j*1.329+trim/2
    q.box(0x787866,u,floor+.207,v-s*.554,1.313-trim,.421,.521)
    q.box(0x819747,u,floor+.565,v-s*.542,1.302-trim,.443,.583)
    detail(true)
    for(let t of (trim>.8?[0]:both))q.cyl(j%3?0x92ab4e:0x72964c,u+(trim?.172:.281)*t,floor+.745,v-s*.569,.182,.357,.198+seed(t,j)*.421,7)
    detail(false)
   }
  }
 }
 octagon()
 school()
 link()
}

// Only enable the through gallery with its matching doors. Model exports
// without an indoor plan keep the original landings and upper windows.
export function arcTerraces(kit){
 const b=kit.floorPlans?.buildings?.find(b=>b.id==='NS-W10')
 if(!b)return null
 const levels=b.levels.map(l=>({...b.templates?.[l.t],...l}))
 return levels.some(l=>l.n>2&&l.links?.some(e=>e.gallery))?levels:null
}

export function academicLink(b,kit,{Frame,rail,detail}){
 const p=new Frame({x:-293.5,z:447.75,a:H,w:25.02,d:3.57})
 const lower=4.026,upper=7.936,h=lower-.187,t=upper-.1995
 for(const level of [lower,upper])p.ground(0,0,p.w,p.d-.143,level,true)
 p.box(0xdedcd6,0,h-.118,0,p.w,.61,p.d)
 p.box(0x858582,0,h-.424,0,p.w,.059,p.d-.284)
 p.box(ivory,0,t-.246,0,p.w,.762,p.d+.21)
 p.box(edge,0,t+.15,0,p.w,.099,p.d+.291)
 for(const v of [-1.641,1.642]){
  rail(p,0x777f80,0,lower,v,p.w,1.055,1.479)
  rail(p,0x7b8082,0,upper,v,p.w,1.085,1.413)
  for(let j of [-9.918,2.654,10.97]){
   p.box(soffit,j,1.71,v,.483,3.494,.462)
   p.box(0x6f7471,j,.355,v,.527,.638,.521)
   p.box(ivory,j,5.565,v,.478,3.192,.438)
   p.obstacle(j,v,.326,t-.6)
  }
 }
 for(let i=-3;i<=3;i++){
  const u=i*3.713
  p.box(0x4e524f,u,h-.464,0,.437,.061,1.554)
  p.box('lit',u,h-.501,0,.284,.042,1.411)
  const [x,z]=p.p(u,0)
  kit.lamps?.push(x,h-.587,z)
 }
 for(let [i,label]of ['践行师德','学会教学','学会育人','学会发展'].entries())
  p.sign(label,(i-1.5)*4.474,t-.228,1.947,3.597,.838,'#3e3028',null)
}
