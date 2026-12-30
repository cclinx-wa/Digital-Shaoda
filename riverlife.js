// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 857aca75b1e2828a
// 河西生活区 · 公示保留范围和旧楼几何见 spatial/west_life.py、life.md。
// v 指向各栋楼的门前。只有已确认的五个楼号写在建筑上。
import {glazing,indoorFinish,tube,entranceLeaves,plantPot} from './rooms.js'
import {westDining} from './westDining.js'
import {roofCut,plantWalls,plantLid} from './roofPlants.js'
const {PI,cos,sin,ceil,max,min,round,abs,hypot}=Math
const sides=[-1,1],slate=0x414c50,alloy=0x919995,frame=0x384449,gray=0xa6a599
const ink=0x262c31,ivory=0xe4e4da,rust=0x92452e,cedar=0xb1734b,cream=0xded7bb

export function westLife(kit,helpers){
 const {Frame,block,detail,finish,stone,roof,seedOf}=helpers
 const pane=glazing(kit),light=tube(kit)
 const oldTile=finish('concrete','河西老楼 · 面砖',3.7,`
vec3 p=sxP;
vec2 uv=vec2(abs(sxN.x)>.764?p.z:p.x,p.y)*vec2(7.4,14.15);
vec2 df=fwidth(uv);
vec2 seam=abs(fract(uv+.5)-.5);
vec2 line=(1.-smoothstep(vec2(.007),df*.7+vec2(.055),seam))*(1.-smoothstep(.083,.64,df));
float joint=max(line.x,line.y);
float stain=texture2D(sxPowder,p.xz*.055+p.yy*vec2(.001,.009)).g;
float damp=1.-smoothstep(.2,.95,sxP.y);
diffuseColor.rgb=mix(vec3(.613,.591,.52),diffuseColor.rgb,.167)*(.927+stain*.149-.21*joint-.162*damp);
`,0xe4e2d5)
 const stucco=finish('wall','河西老楼 · 山墙',5.6,`
vec2 wallUV=vec2(abs(sxN.x)>.766?sxP.z:sxP.x,sxP.y);
vec3 stains=texture2D(sxPowder,wallUV*vec2(.05,.028)).rgb;
float shade=pow(1.-fract((sxP.y+.01)/3.27),9.);
diffuseColor.rgb=mix(vec3(.655,.648,.616),diffuseColor.rgb,.111)*(.928+.168*stains.g-.058*shade);
`,0xe3ded1)
 const redFace=finish('concrete','河西老楼 · 褐色腰线',1.4,`
vec2 uv=vec2(abs(sxN.x)>.754?sxP.z:sxP.x,sxP.y)*vec2(4.8,10.8);
uv.x+=step(.5,fract(.5*floor(uv.y)))*.5;
vec2 df=fwidth(uv);
vec2 line=(1.-smoothstep(vec2(.009),df*.64+vec2(.045),abs(fract(uv+.5)-.5)))*(1.-smoothstep(.1,.65,df));
diffuseColor.rgb=mix(vec3(.281,.101,.047),diffuseColor.rgb,.128)+.095*max(line.x,line.y);
`,0x994832)
 // Fixed lights, a transom and two automatic leaves share the same
 // clear opening for graph, hand movement and entrance camera checks.
 function casing(b,p,y,w,h,door=false,sill=.492){
  const low=door?0:sill,l=door?2.598:h*.746
  const n=door?4:max(2,round(w/1.315)),step=w/n
  p.box(frame,0,y+low+.049,0,w,.098,.103)
  p.box(frame,0,y+l,0,w,.108,.124)
  p.box(frame,0,y+h-.062,0,w,.125,.142)
  for(let i=0;i<n;i++){
   const x=(i+.5-n/2)*step
   if(!door||i===0||i===n-1){
    p.box(pane,x,y+(low+l)/2,0,step-.028,l-low-.049,.023)
    if(door){
     block(b,p,x,0,step,.188,y-.16,y+h)
     p.box(0x458496,x,y+1.067,.0194,step-.016,.073,.012)
    }
   }
   if(i!==2||!door)p.box(frame,x-step/2,y+l/2,0,.051,l,.134)
   p.box(frame,x-step/2,y+l+(h-l)/2,0,.055,h-l,.122)
   p.box(pane,x,y+l+(h-l)/2,0,step-.039,h-l-.052,.027)
  }
  p.box(frame,w/2,y+h/2,0,.076,h,.143)
  if(!door){
   block(b,p,0,0,w,.188,y-.16,y+h)
   p.box(oldTile,0,y+low/2,0,w,low,.264)
   p.box(0x898d86,0,y+low,0,w,.082,.363)
   return
  }
  entranceLeaves(kit,p,w,y,l)
  p.box(alloy,0,y+.018,0,w/2,.036,.429)
  p.box(ink,0,y+l-.038,.098,w/2+.32,.181,.176)
  p.box(0x171d21,0,y+l-.021,.208,.152,.068,.078)
  p.box(0x395e50,0,y+l+.03,-.176,.095,.35,.119)
  p.box(0x438365,0,y+l-.199,-.255,.534,.194,.059)
  p.sign('安全出口',0,y+l-.195,-.294,.486,.153,'#eaffdb',null,PI)
 }
 function shrub(f,u,y,v,h,j){
  f.cyl(0xe1dad0,u,y+.133*h,v,.141*h,.103*h,.263*h,10)
  f.cyl(0x584a34,u,y+.258*h,v,.131*h,.133*h,.016*h,10)
  plantPot(kit,f,u,y+.245*h,v,h*.835,j%2?0x52923c:0x639944,j%3===1,j*1.77)
 }
 const sets={...helpers,pane,light,oldTile,stucco,redFace,casing,shrub}
 function origin(b){
  const angle=-b.angle*PI/180+(b.entrySide===-1?PI:0)
  return new Frame({x:b.x,z:b.z,a:angle,w:b.width,d:b.depth})
 }
 const campus=westDining(kit,sets)
 function build(b){
  const f=origin(b)
  b.collision=[]
  if(b.id==='HX-FOOD')campus(b,f)
  else if(b.id==='HX-SERVICE')service(b,f)
  else dorm(b,f)
 }
 const room=indoorFinish(kit,'河西公寓门廊',`
float gap=smoothstep(.18,.88,sxP.y);
outgoingLight+=diffuseColor.rgb*(.102+.268*sxNight)*(.66+.34*gap)*vec3(1.,.90,.82);
`)
 function condenser(f,u,y,v,s=1){
  detail(true)
  f.box(0xc0c6c0,u,y,v,.855*s,.574*s,.376*s)
  f.box(0x848981,u,y-.316*s,v,.976*s,.066*s,.46*s)
  f.box(0x827f74,u-.06*s,y,v+.192*s,.493*s,.444*s,.019)
  for(let i=-2;i<=2;i++)f.box(0xd2d5cc,u-.06*s,y+i*.078*s,v+.216*s,.488*s,.024,.039)
  f.box(0x567682,u+.28*s,y+.126*s,v+.21*s,.147*s,.056*s,.024)
  detail(false)
 }
 function unitWindow(p,w,d,y,v,h,lit,balcony,shade){
  const x=(w-.043)*.5
  kit.roomFace?.(p.a)
  p.box(lit?'lit':'blueglass',0,y,v,w,h,.089)
  kit.roomFace?.(null)
  p.box(slate,0,y+h*.294,v+.054,w,.059,.083)
  p.box(frame,0,y,v+.057,.052,h,.071)
  p.box(gray,0,y-h*.501,v+.034,w+.146,.086,.224)
  for(let t of sides){
   p.box(frame,x*t,y,v+.053,.055,h+.035,.067)
   if(w>2.27&&!balcony)p.box(slate,t*w*.25,y,v+.04,.047,h,.073)
  }
  if(shade)p.box(0x9b9b8c,0,y+h*.54,v+.162,w+.413,.096,.469)
 }
 function balcony(f,x,y,z,w,random,i,level,aged,front,gate){
  // Align the worn grey slab to its adjoining bedroom and hang the
  // line just inside the guard rather than across the doorway.
  if(gate)y=gate.y+.004-.1725
  const line=z+(gate?1.318:1.058),end=gate?(gate.u<x?1:-1)*(w*.5-.469):null
  const r=random(i+level,front?level+33:level+10)
  // Gray rims, concrete side cheeks and narrow steel guard bars. Laundry
  // appears only on selected bays with a recessed drying rail and clips.
  f.box(aged?0x9f9e93:0xb7b5a9,x,y+.064,z+.769,w,.217,1.711)
  f.box(aged?0x777875:0x8b877a,x,y+.304,z+1.551,w,.441,.147)
  f.box(aged?0xa7a9a0:0xd5cec0,x+w/2-.057,y+.78,z+.755,.119,1.48,1.594)
  f.box(0x59605e,x,y+1.156,z+1.533,w,.078,.084)
  f.box(0x79827e,x,y+.832,z+1.533,w,.038,.052)
  if(r<.354){
   const cloth=[0xe5d3b5,0x718797,0xb0b6b3,0x89524f,0x647677,0xe2e2de,0x445261,0xb2b2cd]
   f.box(alloy,x,y+2.565,line,w-.062,.033,.029)
   if(gate)for(const k of sides){
    const ox=x+k*(w*.5-.163)
    f.box(slate,ox,y+2.589,z+.667,.051,.052,1.339)
    f.box(frame,ox,y+2.501,z+.094,.075,.251,.085)
   }
   const n=r<.182?2:1
   for(let j=0;j<n;j++){
    const u=x+(j-.64)*.697+.182+r*.417,len=.946+random(i,level+j)*.542
    const tint=cloth[Math.floor(random(i-j+56,level)*cloth.length)]
    f.box(tint,u,y+2.546-len*.5,line+.001,.581,len,.052,-r*.181)
    f.box(tint,u,y+2.586,line-.001,.599,.078,.077)
    f.box(0x8c948a,u-.217,y+2.566,line+.036,.033,.116,.024)
    f.box(0x8c948a,u+.217,y+2.566,line+.036,.033,.116,.024)
   }
  }else if(r>.934){
   shrub(f,x+(end??.946),y+.178,z+.986,1.17,i)
  }else if(r>.825){
   const ox=x+(end??-1.084)
   f.box(0xb2bcb9,ox,y+.573,z+.983,.526,.807,.574)
   f.box(0x69757a,ox,y+.96,z+.983,.47,.113,.469)
   if(gate)f.box(0xc2c9c4,ox,y+.997,z+.967,.327,.056,.303)
  }
  detail(true)
  for(let k=-3;k<4;k++)f.box(0x636e69,x+k*w/7,y+.816,z+1.548,.03,.628,.035)
  detail(false)
 }
 // A continuous concrete return at the exposed edge of a bay.
 // Most left edges already share the preceding bay's right cheek.
 function closeEnd(f,x,y,z,depth,aged){
  f.box(aged?0xa7a9a0:0xd5cec0,x,y+.638,z+depth*.5,.119,1.28,depth)
  f.box(0x646967,x,y+1.293,z+depth*.5,.134,.039,depth+.022)
 }
 function dorm(b,f){
  const j=Number(b.id.slice(4)),bank=j<=4,single=j===3||j===4
  const h=3.27,bottom=.162,H=h*6+bottom
  const W=f.w,D=f.d,L=W/2,B=D/2,front=single?B-1.212:B-1.566,back=B-1.566
  const random=seedOf(b.id),pass=3.64
  const cut=bank?null:roofCut(kit,b)
  const skin=bank?stucco:oldTile,stair=bank?0x9a9e99:0x987862
  const eaveX=.675,eaveZ=.865
  for(const i of sides){
   const width=L-pass,u=(L+pass)/2*i
   if(cut)cut.box(f,skin,u,H/2,0,width,H,D-3.178)
   else f.box(skin,u,H/2,0,width,H,D-3.178)
   block(b,f,u,0,width,D-3.11,0,H)
  }
  f.box(skin,0,(H+h+.09)*.5,0,pass*2,H-h-.08,D-3.18)
  block(b,f,0,0,pass*2,D-3.112,h+.11,H)
  // Twin vents and single air conditioner on the gable facing the court.
  for(let side of sides){
   const end=f.sub(side*(L-.016),0,0,0,side*PI/2),span=D-2.566
   end.box(skin,0,H*.5,0,span,H,.117)
   end.box(0x787b73,0,.256,.073,span,.507,.122)
   for(let i=0;i<6;i++){
    const y=h*i+1.437
    for(let sign of sides){
     const u=sign*(bank?span*.182:span*.239)
     end.box(0x555f60,u,y,.097,.946,.207,.113)
     end.box(gray,u,y-.117,.143,1.062,.045,.191)
     detail(true)
     end.box(0xa7abc1,u,y+.023,.173,.892,.018,.053)
     end.box(0x606460,u,y,.172,.026,.195,.032)
     detail(false)
    }
   }
   for(let i of sides)end.box(0xabaea7,i*(span/2-.19),H*.496,.124,.093,H,.104)
   if(bank)condenser(end,-span*.121,H-.483,.32,1.251)
   else{
    end.box(stair,0,H*.507,.079,.643,H*.977,.082)
    if(b.number)end.sign(String(b.number),0,H-2.427,.162,1.27,1.486,'#9e3420','#efece2')
   }
   if(bank){
    const rise=single?1.532:2.056
    end.face(skin,[[-span/2,H-.044,.064],[span/2,H-.044,.064],[0,H+rise,.064]],[0,0,1])
   }
  }
  if(bank){
   const rise=single?1.532:2.056
   for(let i of sides){
    const r=H+rise,edge=(B+eaveZ)*i
    f.face(roof,[[-L-eaveX,H-.043,edge],[L+eaveX,H-.043,edge],[L+eaveX,r,0],[-L-eaveX,r,0]],[0,1,0])
    f.face(0x78776d,[[-L-eaveX,H-.106,edge],[L+eaveX,H-.106,edge],[L+eaveX,r-.061,0],[-L-eaveX,r-.061,0]],[0,-1,0])
    f.box(0x555a58,0,H-.084,edge,W+eaveX*2+.04,.246,.181)
    for(let k of sides)f.beam(0x814939,[k*(L+eaveX),r+.037,0],[k*(L+eaveX),H-.074,edge],.228,.231)
   }
   f.box(0x595957,0,H+rise+.072,0,W+eaveX*2+.1,.201,.221)
  }else{
   if(cut)cut.box(f,0x828378,0,H,0,W+.576,.311,D+.628)
   else f.box(0x828378,0,H,0,W+.576,.311,D+.628)
   for(let i of sides){
    f.box(stone,i*L,H+.322,0,.148,.644,D)
    f.box(stone,0,H+.322,i*B,W,.644,.148)
    f.box(0x9b7765,0,H+.711,i*B,W+.275,.155,.273)
    // Both end pods keep their original position and projecting roof.
    if(cut){
     plantWalls(f,0xd1cdbd,i*W*.281,-.741,3.839,4.216,cut.deck.y,H+2.4885,'+z',1.50,2.18)
     plantLid(f,0x5f6460,i*W*.281,H+2.614,-.741,4.374,.251,4.688,3.539,3.916)
    }else{
     f.box(0xd1cdbd,i*W*.281,H+1.274,-.741,3.839,2.541,4.216)
     f.box(0x5f6460,i*W*.281,H+2.614,-.741,4.374,.251,4.688)
    }
    helpers.duct(f,i*W*.172,H+.17,1.425,1.886)
   }
  }
  for(let side of sides){
   const e=f.sub(0,0,W,D,side<0?PI:0)
   const depth=side>0?front:back,run=single&&side>0
   const count=2*max(4,round(W/7.32)),pitch=W/count
   const facade=e.sub(0,depth,W,D),doors=facade.balconyDoors(b,'hexi')
   if(!doors)e.box(skin,0,H*.5+1.69,depth-.197,W,H-3.322,.412)
   const levelY=k=>doors?.[k]?.find(Boolean)?.y??(bottom+k*h)
   if(run){
    for(let k=1;k<6;k++){
     const y=doors?levelY(k)+.004-.0875:bottom+k*h
     e.box(0x929387,0,y,depth+.646,W+.174,.175,1.421)
     e.box(0xb6b9b2,0,y+.487,depth+1.265,W,.814,.146)
     // Short rails have a fixture per span. Keep the common gallery
     // continuously walkable behind the full row of exterior posts.
     for(let j=0;j<count;j++)e.box(slate,-L+pitch*(j+.5),y+1.067,depth+1.265,pitch,.063,.059)
     for(let j=0;j<=count;j++)e.box(0xb6b5a6,-L+pitch*j,y+h*.5,depth+1.273,.163,h,.181)
     for(const s of sides)closeEnd(e,s*(L-.012),y+.0875,depth,1.244,true)
    }
   }
   for(let i of sides){
    e.box(skin,i*(L+pass)*.5,1.72,depth-.227,L-pass,3.409,.454)
    e.box(0x979389,i*(L+pass)*.5,.319,depth+.02,L-pass,.646,.164)
   }
   for(let n=0;n<count;n++){
    const u=-L+pitch*(n+.5),isStair=!bank&&(n===2||n===count-3)
    const bay=run||isStair
    const bottomFloor=abs(u)-pitch*.5<pass-.056?1:0

    if(isStair)e.box(stair,u,H*.5+.1,depth+.137,pitch-.08,H,.326)
    for(let level=bottomFloor;level<6;level++){
     const y=bottom+h*level
     const bal=!bay&&level>0,lit=random(n+15*side,level+8)<.251
     const u0=bal?u+.014:u
     const v=depth+(isStair?.339:.055),w=pitch*(bal?.717:isStair?.634:run?.474:.693)
     const p=e.sub(u0,0)
     const gate=doors?.[level]?.[n]
     if(doors&&level>0){
      const low=level===1?3.351:levelY(level),high=level===5?H+.029:levelY(level+1)
      const section=(a,b,lo=low,hi=high)=>facade.box(skin,(a+b)*.5,(lo+hi)*.5,-.197,b-a,hi-lo,.412)
      if(gate){
       const a=gate.u-gate.w*.5,d=gate.u+gate.w*.5
       section(u-pitch*.5,a);section(d,u+pitch*.5);section(a,d,gate.y+gate.h)
       section(a,d,low,gate.y)
      }else section(u-pitch*.5,u+pitch*.5)
     }
     if(gate){
      facade.sidelights(gate,u,pitch-.33,(cx,width)=>{
       const pane=facade.sub(cx,0)
       unitWindow(pane,width,D,gate.y+1.374,.092,1.635,lit,true,false)
      })
     }else unitWindow(p,w,D,y+(bal?1.337:1.662),v,bal?2.336:isStair?2.343:run?1.286:1.798,lit,bal,!bal&&!run)
     if(bal){
      balcony(e,u,y,depth,pitch,random,n,level,bank,side===1,gate)
      if(n===0||!bank&&(n===3||n===count-2)){
       closeEnd(e,u-pitch*.5+.057,gate?gate.y+.004:y+.1725,depth,1.552,bank)
      }
     }
     if(run&&!gate){
      e.box(0x50676a,u-pitch*.362,y+1.038,depth+.091,.769,2.068,.071)
      e.box(alloy,u-pitch*.312,y+1.136,depth+.145,.088,.064,.053)
     }else if(!run&&!isStair&&random(n+side*4,level)>.193){
      condenser(e,u-pitch*.328,y+2.766,depth+.361,.784)
     }
    }
    if(n%2===0&&abs(u-pitch/2)>pass-.236){
     const pipe=depth+(run?1.423:1.663),x=u-pitch/2+.054
     e.cyl(0x878d87,x,H*.504,pipe,.051,.051,H-.056,7)
     for(let y of [1.16,4.61,10.978,17.825]){
      e.box(0x7c8178,x,y,pipe,.129,.066,.155)
      if(y<3)e.box(0x878c84,x,y,(pipe+depth)/2,.049,.052,pipe-depth)
     }
     e.box(0x818881,x,H+.058,pipe-.04,.121,.284,.191)
    }
   }
   if(!run)e.box(0xa6a597,-L+.077,H*.567,depth+.702,.14,H*.824,1.563)
   for(let s of sides){
    const u=s*(pass+.145)
    e.box(oldTile,u,1.676,depth+.009,.294,3.332,.496)
    e.box(0x83857c,u,.266,depth+.09,.318,.545,.436)
   }
  }
  lounge(b,f,front,back,pass,bank,bottom)
 }
 function lounge(b,f,F,B,P,bank,y){
  const length=F+B-.042,offset=(F-B)*.5,short=length<9
  const sign=b.number?b.number+' 号公寓':'学生公寓'
  for(const i of sides){
   const v=i>0?F:B,e=f.sub(0,0,0,0,i<0?PI:0)
   const inset=v-.068
   casing(b,e.sub(0,inset),y,5.626,2.944,true)
   for(let k of sides){
    e.box(oldTile,k*3.25,1.706,inset,.923,3.419,.241)
    block(b,e,k*3.25,inset,.923,.263,0,3.447)
    e.box(oldTile,k*3.447,1.548,v+1.737,.386,3.106,.396)
    e.box(gray,k*3.447,.29,v+1.737,.411,.604,.439)
    block(b,e,k*3.447,v+1.737,.407,.437,0,3.319)
    e.box(light,k*1.943,2.966,v+1.053,.863,.041,.192)
   }
   e.box(0x898b84,0,3.183,v+1.148,8.329,.385,2.989)
   e.box(0xe0dbd0,0,2.991,v+1.148,8.137,.062,2.917)
   e.box(bank?0x294341:0x643729,0,3.233,v+2.629,8.321,.632,.092)
   if(i>0)e.sign(sign,0,3.241,v+2.694,b.number?2.637:2.227,.526,'#fff0cc',null)
   e.box(stone,0,y-.084,v+1.309,8.064,.159,3.119)
   e.ground(0,v+1.348,8.1,3.197,y)
   e.box(0x545750,0,y+.013,v+.524,2.794,.018,.582)
   e.box(0x888980,0,y*.376,v+3.098,8.078,y*.71,.488)
   e.ground(0,v+3.089,8.09,.557,y*.566)
   for(let k of sides)shrub(e,k*2.791,y,v+.697,1.113,k+2)
  }
  kit.paint?.(room)
  f.box(0xb8b9ac,0,y-.084,offset,2*P,.158,length+.468)
  f.ground(0,offset,2*P,length+.414,y)
  f.box(0xe1ded3,0,3.237,offset,2*P,.149,length+.193)
  // The parcel shelf, keyed cubbies, lists, duty desk and mat are visible
  // beyond the automatic leaves. Keep a 2.7 m passage down the centre.
  for(let i of sides){
   const e=f.sub(i*P,offset,0,0,-i*PI/2)
   e.box(0xe4dfcf,0,1.706,.017,length,3.078,.091)
   e.box(0x858b81,0,.636,.059,length,.945,.076)
   e.box(0x434d43,0,.209,.093,length,.149,.058)
   e.box(0x767d76,0,1.122,.086,length,.048,.107)
   // The cabinet, bench and shelf are now separate collision meshes.
   // Keep the coarse wall at the plaster instead of blocking empty air.
   block(b,e,0,.056,length-.117,.148,0,2.13)
   for(let j=0;j<ceil(length/3.9);j++){
    let u=(j+.5)*length/ceil(length/3.9)-length/2
    e.box(0xb5b9b3,u,3.132,2.244,1.243,.083,.309)
    e.box(light,u,3.083,2.244,1.185,.027,.26)
   }
   if(i===1){
    const t=length*.127
    e.box(0xbaac96,t,.651,1.556,2.866,.945,.724)
    e.box(0xe4d9c4,t,1.128,1.556,3.042,.079,.817)
    e.box(0x854f38,t,.723,1.924,2.856,.742,.037)
    block(b,e,t,1.556,3.032,.79,0,1.442)
    e.box(ink,t-.549,1.199,1.488,.374,.056,.259)
    e.box(ink,t-.549,1.385,1.534,.064,.331,.048)
    e.box(ink,t-.55,1.536,1.588,.63,.377,.057)
    e.box(0x495953,t-.55,1.54,1.62,.212,.168,.036)
    e.box(0x393a34,t-.534,1.177,1.31,.541,.037,.171)
    e.box(0xe9e6db,t+.54,1.19,1.512,.392,.055,.318,.167)
    shrub(e,t+1.11,1.198,1.625,.357,i)
    e.sign('值 班 室',t,1.926,.129,1.59,.435,'#324942',null)
    for(let s of sides)e.box(0x75766b,t+s*1.12,1.842,.098,.049,1.15,.038)
    // The two short lobbies have side doors exactly where the parcel rack
    // used to stand. Keep four compartments in two tiers beside the counter.
    const width=short?1.026:1.959,x=short?length*.5-.744:-length*.312
    e.box(0x675849,x,.463,.42,width-.078,.611,.66)
    e.box(0xc2b298,x,.817,.42,width,.107,.639)
    for(let j=0;j<4;j++){
     const u=short?(j%2-.5)*.437:(j-1.5)*.432
     const h=short?.323+.273*(j>>1):.562
     e.box(0xf6e6cf,x+u,h,.759,.363,short?.233:.275,.027)
    }
   }else{
    // Preserve all 715 keyed boxes. The long banks break on both sides
    // of the new passage. In D3 / D4 transpose 9 x 5 into 5 x 9 so each
    // column is still wide enough to receive ordinary letters.
    const centre=short?1.311-length/2:length*-.268
    const n=max(6,round(length/.816)),edge=centre+1.256
    function boxes(left,right,cols,rows=5,first=0){
     const width=min((right-left)/cols,length*.481/n)
     const x=(left+right)*.5,pitch=1.985/rows
     e.box(0x5e6b70,x,1.212,.348,cols*width,2.112,.449)
     detail(true)
     for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
      const X=x+(k+.5-cols/2)*width,Y=1.206+(r+.5-rows/2)*pitch
      e.box((r+k+first)%9?0xc5cac5:0x6b8b8b,X,Y,.581,width-.022,pitch-.015,.044)
      e.box(ink,X+.271*width,Y+.039,.608,.032,.062,.011)
     }
     detail(false)
    }
    if(short)boxes(edge,.793,5,n)
    else{
     const a=.336,b=2.847,last=length*.5-.196
     const count=round(n*(a-edge)/(a-edge+last-b))
     boxes(edge,a,count)
     boxes(b,last,n-count,5,count)
    }
    e.box(0x456258,centre,1.76,.124,2.21,1.35,.083)
    for(let k=-2;k<=2;k++){
     e.box(0xede7d5,centre+.39*k,1.762,.175,.348,.541,.024)
     detail(true)
     for(let m=0;m<4;m++)e.box(m?0x9b9a91:0xa36952,centre+.39*k,1.958-.092*m,.197,.267,.022,.015)
     detail(false)
    }
    e.sign('公  告  栏',centre,2.253,.186,.896,.204,'#ffefd8',null)
    e.box(0x9a6943,centre,.596,.388,2.346,.088,.536)
    for(let t of sides)e.box(0x695441,centre+.868*t,.394,.388,.078,.404,.47)
   }
  }
  kit.paint?.()
  const route=[F+3.556,F+.572,-B-.653,-B-3.68].map(v=>f.p(0,v))
  b.groundLinks=route.slice(1).map((p,k)=>[route[k],p])
 }
 function service(b,f){
  const back=8.517
  const screen=b.sheds[1][0]-.73
  for(const [i,[u,,w,d]] of b.sheds.entries()){
   const outer=i===0||i===3,y=outer?6.572:i===1?3.934:4.731
   const e=f.sub(u-.73,0,w,d)
   if(i===1){
    // Sheltered pickup lobby facing the back of the canteen.
    e.box(oldTile,0,y*.5,-2.129,w,y,d-4.506)
    block(b,e,0,-2.129,w,d-4.506,0,y)
    for(let t of sides){
     e.box(oldTile,t*(w/2-.148),y*.493,6.202,.29,y*.986,4.553)
     block(b,e,t*(w/2-.148),6.202,.29,4.533,0,y)
     casing(b,e.sub(t*4.326,8.271),.136,3.536,2.943)
    }
    casing(b,e.sub(0,8.271),.136,5.19,2.943,true)
    e.box(0x7a8281,0,.058,6.721,w,.144,5.091)
    e.ground(0,6.721,w,5.121,.134)
    e.box(0xe3dbc4,0,3.402,6.214,w,.716,4.434)
    kit.paint?.(room)
    for(let n=0;n<3;n++){
     const X=(n-1)*3.659
     e.box(frame,X,1.262,4.643,3.457,2.474,.646)
     for(let t of sides)e.box(alloy,X+t*1.747,1.343,4.974,.061,2.515,.067)
     for(let j=0;j<5;j++){
      e.box(0xb5ae9b,X,.236+.481*j,4.693,3.464,.048,.793)
      for(let k=0;k<8;k++){
       const x=X+(k-3.5)*.415,h=.132+.267*seedOf('收发柜'+i)(n*7+j,k)
       e.box([0xb58e64,0xceb08d,0xe3c69e,0x93a2a1][(k+j)%4],x,.262+.481*j+h/2,4.787,.376,h,.522)
       e.box(0xeeeae0,x,.262+.481*j+h/2,5.057,.165,h*.43,.023)
      }
     }
     e.box(light,X,3.012,6.303,1.576,.072,.291)
    }
    block(b,e,0,4.509,w,1.384,0,2.582)
    kit.paint?.()
    e.box(0x49747a,0,3.43,8.68,w-.115,.741,.12)
    e.sign('收 发 处',0,3.432,8.764,2.45,.59,'#fff6dd',null)
    continue
   }
   e.box(oldTile,0,y*.5,0,w,y,d-.366)
   block(b,e,0,0,w,d-.366,0,y)
   for(let t of sides){
    const q=e.sub(0,0,0,0,t<0?PI:0)
    for(let k=0;k<round(w/3.51);k++){
     const x=w*((k+.5)/round(w/3.51)-.5)
     if(outer||k>1){
      if(k===1&&t>0){
       q.box(slate,x,1.429,back,3.23,2.815,.162)
       detail(true)
       for(let n=0;n<16;n++)q.box(alloy,x,.147+.169*n,back+.094,3.154,.151,.024)
       detail(false)
      }else unitWindow(q.sub(x,0),2.139,0,2.071,back,1.48,false,false,false)
      if(outer)unitWindow(q.sub(x,0),1.976,0,4.877,back,1.516,k%3===1,false,false)
     }else{
      q.box(0x536260,x,1.648,back,2.832,2.544,.163)
      for(let n=0;n<12;n++)q.box(0x7e8681,x,.421+n*.214,back+.125,2.753,.122,.091)
     }
    }
    q.box(oldTile,0,y+.392,back,w,.734,.266)
    q.box(gray,0,y+.786,back,w+.15,.089,.392)
    q.box(0xada28b,0,.218,back-.122,w,.457,.201)
    q.box(0x575f5f,0,3.018,back+.354,w+.13,.213,1.123)
    e.box(oldTile,t*(w/2-.055),y+.329,0,.147,.781,d-.113)
   }
   e.box(0x878d85,0,y+.017,0,w+.197,.113,d-.199)
   if(i===2){
    for(let j of [-3.23,3.23]){
     helpers.duct(e,j,y+.09,.578,3.119)
     e.cyl(slate,j,y+1.426,-3.612,.501,.501,2.737)
     e.cyl(gray,j,y+2.831,-3.612,.706,.41,.295)
    }
   }
  }
  f.box(0xa2a89d,screen,3.926,0,12.754,.348,17.261)
  f.box(0xa1a295,screen,3.887,8.826,13,.161,1.21)
  b.groundLinks=[[f.p(screen,10.76),f.p(screen,6.232)]]
 }
 const hard=finish('concrete','河西后场 · 水泥地',3,`
vec2 p=sxP.xz*.116;
float fleck=texture2D(sxPowder,p).r;
vec2 q=vec2(.882947*sxP.x-.469472*sxP.z,.469472*sxP.x+.882947*sxP.z)/5.774;
vec2 mark=1.-smoothstep(vec2(.001),fwidth(q)+.002,abs(fract(q)-.5));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.232,.213,.188),.783)*(.834+.359*fleck-.21*max(mark.x,mark.y));
`,0x8b8983)
 const stripe=finish('concrete','河西后场 · 白漆',1.31,`
float fleck=texture2D(sxPowder,sxP.xz*.658).b;
diffuseColor.rgb=mix(vec3(.227,.218,.188),vec3(.656,.664,.619),smoothstep(.135,.685,fleck));
`,0xcdcec5)
 const chain=finish('generic','河西后场 · 镀锌网',0,`
vec2 v=vec2(abs(sxN.x)>.8?sxP.z:sxP.x,sxP.y);
vec2 o=vec2(v.x+v.y,v.x-v.y)*9.8;
vec2 fr=fwidth(o);
vec2 bar=1.-smoothstep(vec2(0.),vec2(.04)+.645*fr,abs(fract(o+.5)-.5));
diffuseColor.a=.791*mix(max(bar.x,bar.y),.17,smoothstep(.133,.956,max(fr.x,fr.y)));
if(diffuseColor.a<.017)discard;
`,0x43524e)
 if(chain?.isMaterial){chain.transparent=true;chain.depthWrite=false}
 function mesh(f,l){
  const h=2.512
  f.box(chain,0,h/2+.13,0,l,h,.027)
  for(let y of [.148,1.325,h+.162])f.box(0x676e68,0,y,0,l,.054,.068)
  const n=ceil(l/2.641),m=ceil(l/.457)
  for(let k=0;k<=n;k++){
   const a=l*(k/n-.5)
   f.cyl(0x555c5b,a,1.356,0,.039,.044,2.718,7)
   f.box(0x888783,a,.119,0,.2,.21,.2)
  }
  for(let k=0;k<=m;k++)f.obstacle(l*(k/m-.5),0,.086,2.711,0)
 }
 function pitch(o){
  const f=new Frame({x:o.x,z:o.z,w:17,d:31,a:-o.angle*PI/180})
  const id=+o.id.slice(-1)
  f.box(hard,0,.049,0,17,.101,32.42)
  f.ground(0,0,17,32.42,.112)
  helpers.court(f,.102,'basketball',true,stripe,hard,{blue:0x316296,key:hard})
  for(let i of sides){
   f.obstacle(0,i*14.948,.653,3.881)
   f.box(0x316296,0,.38,i*15.269,1.264,.518,1.419)
   for(let t of sides){
    f.beam(0x43688a,[t*.467,.623,i*15.825],[0,3.464,i*14.731],.048)
    f.beam(0x31669c,[t*.113,3.87,i*14.71],[t*.686,4.031,i*13.534],.069)
   }
   mesh(f.sub(0,i*16.06),17.02)
  }
  if(id===1||id===4){
   const k=id===1?-1:1
   for(let i of sides)mesh(f.sub(k*8.443,i*8.88,0,0,PI*.5),14.36)
  }
 }
 return {build,pitch}
}
