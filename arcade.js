// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 7c8675fe679d1141
// 南山生活区。门面与窗后道具有真实进深，室内的铺位划分和次序是估计值。
// 以 2024 年迎新图楼号为索引。无可核实的新招牌时，只标明功能。
import * as T from './three.module.js'
import {glazing,tube,indoorFinish,chairShell} from './rooms.js'

const {PI,sin,min,floor}=Math
const trim=0x41494a,ink=0x252a2d,alloy=0xadaba4,wall=0xe5e4dd,
      birch=0xc29f72,oak=0x9c724a,red=0x9f4140,linen=0xeee9d9,prussian=0x355269,
      clover=0x467c70,sea=0x6ea39b,graphite=0x424750
const pair=[-1,1],Y=.134
const fronts={
 fruit:['水果',0xb6dcce,0x344e43],snack:['零食铺',0xb2d0d5,0x343945],
 print:['打印  复印',0x90bfca,0x293f50],tea:['茶饮',0xd4c3b7,0x684639],
 work:['青创空间',0xb9c8c8,0x345358],studio:['工作室',0x9eacb4,0x3a4548],
 stationery:['文具',0x96b9c7,0x363c4e],books:['书屋',0xbdb6a9,0x493526],
 clinic:['医务室',0xe4e6dd,0x016956],waiting:['候诊区',0xe4e6dd,0x166758],
 salon:['理发',0xb5aecb,0x544467]
}
const palette=[0x9d5b4a,0x6e9395,0xdda742,0xe8e2ca,0xbdbba5,0x774d45,0x61656a,0x405475]
const pick=(s,p=palette)=>p[floor(s*p.length)]

// Open the shell only at the selected bays. The unused end rooms and the
// shared front entry keep their original glazing and occupancy volumes.
export function arcades(kit,detail,seedOf){
 const pane=glazing(kit),lamp=tube(kit),chair=chairShell(),round=new T.SphereGeometry(1,9,6)
 round.userData.distScale=.308
 chair.userData.distScale=.45
 const paint=indoorFinish(kit,'沿街店铺与医务室',`
float ceiling=mix(.34,.48,clamp(sxP.y*.304,0.,1.));
float u=.78+.22*clamp(sxN.y,-.25,1.);
float foot=.712+.288*smoothstep(.11,.492,sxP.y);
vec3 bounce=mix(vec3(.977,.973,.943),vec3(1.,.886,.742),sxNight);
outgoingLight*=.68;
outgoingLight+=diffuseColor.rgb*u*foot*(ceiling+sxNight*.587)*bounce;`)
 function stool(f,x,z,a=0,tint=graphite,work=null){
  const p=f.sub(x,z,1,1,a)
  kit.restPlaces?.push?.({type:'生活街座椅',x:p.x,z:p.z,a:p.a,y:Y,top:Y+.461,width:.45,desk:true,work})
  kit.batch?.(chair,paint,p.x,Y+.45,p.z,1.136,1.154,1.108,p.a,tint,'生活街 · 椅子')
  for(const s of pair)for(const k of pair)
   p.box(trim,s*.183,Y+.226,k*.164,.031,.454,.034)
  p.box(0x303236,0,Y+.404,0,.424,.062,.312)
 }
 function screen(f,x,z,y=.913,size=1){
  f.box(trim,x,y+.114,z,.072,.262,.083)
  f.box(ink,x,y+.014,z,.225,.038,.166)
  f.box(ink,x,y+.286,z,.547*size,.328*size,.052)
  f.box(prussian,x,y+.286,z+.029,.517*size,.285*size,.014)
  f.box(0xdee6eb,x-.057,y+.31,z+.039,.346*size,.206*size,.009)
  f.box(trim,x+.012,y+.018,z+.238,.408,.024,.121)
 }
 function register(f,u,kind,top=1.027){
  const p=f.sub(u,-1.496)
  p.box(kind==='fruit'?clover:kind==='tea'?0x81624c:0x69736b,0,.531,0,2.027,.863,.769)
  p.box(0xd8c7ae,0,.551,.392,1.896,.644,.023)
  p.box(linen,0,top-.057,0,2.11,.114,.838)
  p.box(ink,.164,top+.086,.074,.379,.16,.197)
  p.box(trim,.164,top+.248,.091,.341,.221,.047)
  p.box(0x508c87,.164,top+.237,.12,.298,.168,.016)
  p.box(0x272828,-.374,top+.053,.217,.218,.095,.156)
  p.box(0x6f9b84,-.736,top+.13,.267,.19,.27,.041)
  p.box(linen,-.736,top+.142,.292,.143,.141,.019)
 }
 function rack(f,width,kind,rnd){
  const book=kind==='books'||kind==='studio'||kind==='stationery'||kind==='work'
  const count=book?floor(width/.111):floor(width/.264)
  const shelf=book?oak:kind==='tea'?birch:0xafb3af
  f.box(book?0x584134:0x4f514f,0,1.299,-.171,width,2.281,.089)
  for(const s of pair)f.box(shelf,width*.493*s,1.298,.015,.052,2.267,.399)
  for(let j=0;j<6;j++){
   const y=.269+j*.421
   f.box(shelf,0,y,.022,width,.055,.397)
   detail(true)
   for(let k=0;k<count&&j<5;k++){
    const x=width*((k+.5)/count-.5)
    if(rnd(j,k)<.072)continue
    const h=book?.22+.128*rnd(k+61,j):.127+.216*rnd(k,j+42)
    const col=kind==='fruit'?pick(rnd(j+11,k+13),[0x935d32,0xd19b4c,0x6e8842,0xbd6241]):pick(rnd(j+11,k+13))
    if(kind==='tea'||kind==='snack'&&j===4){
     f.cyl(pick(rnd(j,k+77),[clover,linen,0xa37d55]),x,y+h*.5+.029,.087,.063,.074,h,8)
     f.cyl(ink,x,y+h+.042,.087,.068,.067,.029,8)
    }else{
     f.box(col,x,y+.023+h*.5,.048,width/count*.916,h,.193)
     if((!book&&kind!=='fruit')||k%4===2)f.box(linen,x,y+h*.623+.034,.15,width/count*.74,.053,.012)
    }
   }
   detail(false)
  }
 }
 function copier(f,x,z,i){
  const p=f.sub(x,z,.92,.78,.131*i)
  p.box(0xc3c5bd,0,.531,0,.819,.825,.71)
  p.box(trim,0,.966,.083,.797,.17,.651)
  p.box(0xd8d8d3,0,1.118,0,.884,.133,.769)
  p.box(ink,0,1.214,-.126,.642,.084,.339)
  p.box(0xe9e6dc,.065,1.26,-.144,.441,.024,.294)
  p.box(wall,-.367,1.207,-.111,.188,.143,.438)
  for(let j=0;j<3;j++){
   p.box(wall,0,.315+j*.203,.367,.724,.189,.041)
   p.box(trim,0,.351+j*.203,.395,.213,.037,.019)
  }
  p.box(ink,.265,1.174,.398,.247,.205,.109)
  p.box(0x668c8e,.265,1.174,.458,.203,.159,.021)
  p.box(linen,0,.903,.304,.419,.009,.274)
 }
 function office(f,w,kind,rnd){
  const print=kind==='print',n=print?2:3
  const length=min(w-2,4.238)
  rack(f.sub(-.613,-4.878),w-1.674,kind,rnd)
  // Keep both the approach and the path behind the workstations open.
  const p=f.sub(-.403,-3.309)
  p.box(birch,0,.873,0,length,.083,.931)
  p.box(oak,0,.596,.167,length-.141,.369,.099)
  for(let s of pair)p.box(oak,s*(length*.5-.116),.504,0,.079,.749,.882)
  for(let j=0;j<n;j++){
   const x=length*((j+.5)/n-.5)
   screen(p,x,.034)
   stool(p,x+.095,.812,.08-j*.09,j===1?0x97614a:0x4a5e60,{gap:.3465,top:.9145,bottom:.8315})
   p.box(linen,x-.408,.934,.097,.253,.042,.311,-.116)
  }
  if(print){
   copier(f,w*.5-1.058,-1.099,-1)
   copier(f,w*.5-1.246,-3.144,1)
   copier(f,-w*.5+.858,-1.251,1)
  }else{
   const r=f.sub(w*.5-.225,-2.945,1,1,-PI*.5)
   r.box(0xd1d9d1,0,1.767,0,2.841,1.267,.055)
   for(let i=0;i<5;i++)r.box(pick(rnd(i,87)),i*.497-1,1.774,.035,.312,.477,.024)
  }
 }
 function produce(f,w,rnd){
  const crates=[0xcd932f,0xb34b34,0x93a54f,0x889849,0x913d37,0xd8aa49,0xca7461]
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const y=.685+.236*j
   const p=f.sub((i-1)*.724-2.286,-1.184-j*.649)
   p.box(0x795331,0,y*.5+.052,0,.694,y-.03,.619)
   p.box(0xbb935a,0,y,0,.723,.207,.643)
   p.box(0x5e4731,0,y+.096,0,.677,.042,.604)
   p.box(linen,0,y,.33,.29,.121,.018)
   detail(true)
   for(let k=0;k<4;k++)for(let r=0;r<4;r++){
    const a=.078+.022*rnd(k+i,38+r+j),b=p.p((k-1.5)*.155,(r-1.5)*.138)
    kit.batch?.(round,paint,b[0],y+.133+.046*rnd(k,r),b[1],a,a*.968,a,p.a,crates[j*3+i],'生活街 · 果筐')
   }
   detail(false)
  }
  register(f,w*.5-1.336,'fruit')
  rack(f.sub(0,-4.86),w-1,'fruit',rnd)
 }
 function salon(f,w){
  for(let j=-1;j<=1;j++){
   const p=f.sub(j*w*.271,-3.833)
   p.box(0x634e46,0,1.443,-.833,1.239,2.236,.15)
   p.box(0x96a4a8,0,1.69,-.73,.991,1.523,.066)
   p.box(0x899996,0,1.134,-.68,.942,.347,.016)
   for(const s of pair)p.box(lamp,s*.502,1.679,-.668,.046,1.54,.039)
   p.box(0x916846,0,1.062,-.52,1.593,.148,.429)
   for(let k=1;k<4;k++)p.cyl(k%2?0xe8dab4:0x464746,.17*k,1.223,-.426,.05,.046,.197)
   p.cyl(trim,0,.216,.44,.397,.41,.078)
   p.cyl(alloy,0,.427,.44,.058,.078,.354)
   p.box(0x363435,0,.646,.44,.653,.149,.566)
   p.box(0x433839,0,.916,.701,.621,.624,.133)
   p.box(0x363435,0,1.299,.702,.316,.208,.133)
   for(const s of pair)p.box(0x393638,s*.314,.866,.485,.083,.144,.462)
  }
 }
 function clinic(f,w,waiting){
  const seaGreen=0x8bbeb5
  f.box(seaGreen,0,.648,-5.126,w,1.072,.053)
  if(waiting){
   for(let k=0;k<2;k++)for(let j=-2;j<=2;j++)stool(f,j*.711,-2.379-1.828*k,PI,0x5c989d)
   for(let k=-1;k<2;k++){
    f.box(0xb9d9d6,k*1.248,1.815,-5.083,.919,1.101,.073)
    for(let j=0;j<6;j++)f.box(j?wall:sea,k*1.248,2.079-.097*j,-5.037,.669,j?.047:.119,.028)
   }
  }else{
   const p=f.sub(-3.244,-2.238)
   p.box(wall,0,.532,0,2.921,.784,.9)
   p.box(sea,0,.927,0,3.064,.082,1.04)
   p.box(seaGreen,0,.552,.473,2.743,.443,.033)
   screen(p,-.285,0,.972)
   stool(p,.43,-.926,PI,sea,{gap:.406,top:.968,bottom:.886})
   stool(p,.634,.909,0,trim,{gap:.389,top:.968,bottom:.886})
   for(let j=0;j<2;j++){
    const q=p.sub(-.633+j*1.242,-2.421)
    q.box(0xd1d2c6,0,1.252,0,1.159,2.235,.532)
    q.box(0x8d9e9f,0,1.612,.281,1.036,1.387,.034)
    for(let k=0;k<4;k++){
     q.box(0xdde3d9,0,1.088+k*.324,.332,.991,.028,.095)
     for(let t=-2;t<=2;t++)q.box((k+t)%2?linen:0xb1c9c8,t*.191,1.191+k*.324,.348,.147,.162,.082)
    }
    q.box(linen,0,1.64,.404,.044,1.446,.037)
   }
   for(let j=0;j<30;j++)f.box(j%2?0xa1c6c2:0xc1d8cf,1.46+j*.09,1.605,-2.044+sin(j*1.86)*.086,.104,2.413,.098)
   f.box(alloy,2.693,2.861,-2.043,2.97,.059,.075)
  }
 }
 function fittings(f,w,kind,rnd){
  if(['work','studio','print'].includes(kind)){office(f,w,kind,rnd);return}
  if(kind==='fruit'){produce(f,w,rnd);return}
  if(kind==='salon'){salon(f,w);return}
  if(kind==='waiting'||kind==='clinic'){clinic(f,w,kind==='waiting');return}
  rack(f.sub(0,-4.84),w-.64,kind,rnd)
  register(f,w*.5-1.362,kind)
  if(kind==='tea'){
   // Move the bar, its equipment and pendant lamps together.
   f=f.sub(-.312,-1.007)
   for(let j=0;j<4;j++){
    const t=f.sub(-1.52+j*.816,-1.84)
    t.cyl(0x584d43,0,2.73,0,.016,.016,.592)
    t.cyl(0xc38e5a,0,2.371,0,.088,.193,.193)
    t.cyl(lamp,0,2.261,0,.117,.113,.064)
   }
   f.box(birch,-1.094,.607,-1.678,3.164,1.07,.791)
   f.box(wall,-1.087,1.149,-1.675,3.251,.074,.875)
   for(let j=0;j<5;j++)f.cyl(j%2?0xe2d3bd:0xb79864,-2.348+j*.187,1.316,-1.611,.069,.053,.254)
   f.box(ink,-.076,1.45,-1.783,.613,.622,.565)
   f.box(alloy,-.076,1.646,-1.482,.573,.171,.041)
  }else{
   rack(f.sub(-w/2+.386,-2.565,0,0,PI*.5),3.854,kind,rnd)
   rack(f.sub(-.837,-2.694,0,0,.1),2.303,kind,rnd)
  }
 }
 function name(f,w,kind){
  const [title,bg,fg]=fronts[kind],W=w-.113
  f.box(0x3e4242,0,2.878,1.187,w,.684,.359)
  f.box(bg,0,2.862,1.396,W,.578,.085)
  f.box(0xd9d8cf,0,3.188,1.388,w,.046,.167)
  const [x,z]=f.p(0,1.452)
  kit.label(title,x,2.853,z,W-.111,.538,f.a,'#e8f2ee',null,{
   range:.692,width:1472,height:134,gain:.91,draw(g,width,h){
    const text=title.replace(/ +/g,'·')
    g.font='bold 90px "Microsoft YaHei",sans-serif'
    g.shadowColor='rgba(18,21,19,.56)';g.shadowBlur=6;g.shadowOffsetY=6;g.shadowOffsetX=3
    g.fillStyle='#'+new T.Color(fg).getHexString()
    const stride=text.length>3?117:144
    for(let j=0;j<text.length;j++)g.fillText(text[j],width*.5+stride*(j-(text.length-1)*.5),h*.55)
   }
  })
 }
 function unit(f,w,kind,rnd){
  const active=kind==='waiting'||kind==='clinic',frame=active?0x829593:trim
  kit.paint?.(paint)
  f.box(0xc6c4bc,0,Y-.128,-2.568,w,.256,5.381)
  f.box(active?0xe0e7e5:0xd3cbc0,0,1.571,-5.251,w,3.211,.172)
  f.box(wall,0,3.082,-2.534,w,.183,5.247)
  for(const s of pair){
   f.box(0xcaccc8,s*(w*.5-.077),1.576,-2.525,.147,3.228,5.233)
   f.box(0x5c6261,s*(w*.5-.189),1.406,.209,.32,2.957,.628)
   for(let j=0;j<3;j++){
    f.box(alloy,s*(w*.241),2.919,-.927-1.664*j,1.412,.073,.133)
    f.box(lamp,s*(w*.241),2.864,-.927-1.664*j,1.324,.053,.079)
   }
  }
  detail(true)
  for(let j=0;j<7;j++)f.box(0xafafa9,0,Y+.003,-j*.735,w,.006,.012)
  for(let j=-4;j<=4;j++)f.box(0xafafa9,.712*j,Y+.003,-2.523,.011,.006,5.22)
  detail(false)
  fittings(f,w,kind,rnd)
  kit.paint?.()
  f.box(0x313b39,0,2.546,.115,w,.329,.295)
  f.box(0x7a7f7d,0,2.779,.657,w,.352,1.292)
  f.box(0x4c5252,0,2.582,1.218,w,.082,.167)
  // The shared floor plan owns the moving pair, its handles and its
  // collision/damage volumes. Only the four fixed display panes stay here.
  // Their outer track clears the moving handles by at least .012 m.
  const step=(w-.653)/6,flank=w*.5-step
  f.box(0x777779,0,.064,.244,w,.128,.527)
  for(const s of pair){
   const x=s*(step+flank*.5)
   f.box(0x777779,x,.147,.359,flank,.038,.296)
   f.box(0x5f6461,x,.151,.293,flank,.059,.159)
  }
  f.box(frame,0,2.369,.115,2*step,.026,.279)
  for(let j=0;j<=6;j++){
   if(j===3)continue
   const x=(j-3)*step
   // Keep the dark original returns just outside the new metal jambs.
   const shift=j===2?-.036:j===4?.036:0
   f.box(frame,x+shift,1.339,.269,.071,2.507,.125)
   if(j===2||j===6)continue
   const edge=j===1?-.036:j===4?.036:0
   const u=x+(step+edge)*.5,width=step-Math.abs(edge)
   f.box(pane,u,1.316,.268,width-.063,2.253,.031)
   f.box(frame,u,2.241,.262,width,.067,.094)
   f.box(frame,u,.377,.267,width,.087,.103)
   if(j===5&&!active){
    detail(true)
    f.box(linen,u,1.655,.232,step*.429,.492,.033)
    f.box(red,u,1.808,.259,step*.339,.064,.024)
    for(let k=0;k<4;k++)f.box(0x636766,u,1.718-.055*k,.253,step*.312,.013,.022)
    detail(false)
   }
  }
  f.box(0x6c655c,0,Y+.018,.704,1.972,.034,.759)
  name(f,w,kind)
 }
 return (b,e,wallM)=>{
  const ranges=[],w=e.w/2
  const rnd=seedOf(b.id+' shops')
  let last=-w
  function close(lo,hi){
   e.face(wallM,[[lo,-.12,0],[hi,-.12,0],[hi,3.113,0],[lo,3.113,0]],[0,0,1])
   e.box(0x787c79,(hi+lo)*.5,.31,.176,hi-lo,.679,.393)
  }
  b.groundUses.forEach((stores,i)=>{
   if(!stores.length)return
   const k=i?1:-1,right=i?w-1.281:-5.532,left=i?5.532:-w+1.281,step=(right-left)/stores.length
   close(last,left)
   ranges.push([left,right])
   stores.forEach((kind,j)=>{
    const p=e.sub(left+(j+.5)*step,0,step,5.334)
    unit(p,step,kind,(l,r)=>rnd(l+18*j+43*i,r))
   })
   for(const u of [left,right]){
    e.box(0x8e908c,u,1.544,.321,.294,3.109,.741)
   }
   const fc=e.sub((i?right:left)-k*.911,.999)
   fc.box(0xd9dad1,0,.607,0,1.034,.699,.442)
   fc.box(0x434948,-.071,.635,.229,.603,.547,.055)
   for(let j=-4;j<=4;j++)fc.box(0xa4a7a2,-.071,.632+.057*j,.262,.58,.021,.032)
   for(const s of pair){
    fc.box(0x535451,s*.34,.181,0,.071,.288,.37)
    fc.obstacle(s*.26,0,.281,1.119)
   }
   last=right
  })
  close(last,w)
  return (u,r=.097)=>ranges.some(([a,b])=>u+r>a&&u-r<b)
 }
}
