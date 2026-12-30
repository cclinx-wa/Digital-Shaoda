// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | f2b2c1129ebba1d5
// 绍兴大学 / 建筑与运动场。所有几何来自 map.json 米制轮廓和可调构件。
// 图纸和照片的对应关系、估算项见 architecture.md。源照片没有用作建筑贴图。
import * as THREE from './three.module.js';
import {assembleDoors,glazing,tube,indoorFinish} from './rooms.js';
import {poolApron} from './underwaterDeck.js';
import {qingTeng} from './qingteng.js';
import {westLife} from './riverlife.js';
import {roofCut,plantWalls} from './roofPlants.js';
import {occupiedGate} from './gateEnds.js';
import {diningHalls} from './refectory.js';
import {sixthBuilding} from './nanshan6.js';
import {sportCentre,athletics} from './gymfloor.js';
import {arcades} from './arcade.js';
import {residence} from './residence.js';
import {eastArt} from './eastart.js';
import {exchangeCentre} from './exchange.js';
import {yangming} from './yangming.js';
import {caizhen} from './caizhen.js';
import {cloisters} from './cloisters.js';
import {lakesideStudios} from './studio.js';
import {oldOffice} from './oldoffice.js';
import {waterCourt} from './quay.js';
import {riverside} from './geology.js';
import {westCampus} from './southwest.js';

const {PI,sin,cos,atan2,hypot,max,min,abs,round,floor,ceil}=Math, T=PI*2;
const clamp=(a,l,h)=>max(l,min(h,a)), mix=(a,b,t)=>a+(b-a)*t;
const area=p=>p.reduce((s,[x,z],i)=>{const [a,b]=p[(i+1)%p.length];return s+x*b-z*a},0)*.5;
function clean(poly){
  return poly.filter(([x,z],i)=>{const [a,b]=poly[(i+1)%poly.length];return hypot(x-a,z-b)>.02});
}
function seedOf(s){
  let a=196613;
  for(let i=0;i<s.length;i++)a=Math.imul(16777619,a^s.charCodeAt(i));
  return (i=0,j=0)=>{let x=a^Math.imul(i+1,116429)^Math.imul(j+3,47901);x=Math.imul(x^(x>>>15),2246822519);x=Math.imul(x^(x>>>13),3266489917);return ((x^(x>>>16))>>>0)/4294967296};
}
// Identical conventions to THREE.RotationY. Local (+x,+z) is (right,front).
function axes(p,axis='long',forcedAngle){
  let best=Infinity,ang=0;
  if(forcedAngle!=null)ang=forcedAngle;
  else{
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[X,Z]=p[(i+1)%p.length],a=atan2(z-Z,X-x),s=sin(a),c=cos(a);
      const u=p.map(([x,z])=>x*c-z*s),v=p.map(([x,z])=>x*s+z*c);
      const w=max(...u)-min(...u),h=max(...v)-min(...v);
      if(w*h<best-.001){
        best=w*h;
        ang=a+((axis==='long'&&w<h)||(axis==='short'&&w>h)||(axis==='east'&&abs(c)<abs(s))?PI/2:0);
      }
    }
    if(cos(ang)<-.001||abs(cos(ang))<.001&&sin(ang)<0)ang+=PI;
  }
  const c=cos(ang),s=sin(ang),u=p.map(([x,z])=>x*c-z*s),v=p.map(([x,z])=>x*s+z*c);
  const a=(min(...u)+max(...u))*.5,b=(min(...v)+max(...v))*.5;
  return {x:c*a+s*b,z:-s*a+c*b,w:max(...u)-min(...u),d:max(...v)-min(...v),a:ang};
}
function framing(kit) {
  // Batch bespoke profiles in world space. Keep construction faces flat-shaded.
  const buffers=new Map();
  function flush(){
    for(const [m,raw] of buffers){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(raw.xyz,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(raw.uv,2));
      g.computeVertexNormals();
      const mat=typeof m==='number' ? (kit.mat(m)||new THREE.MeshStandardMaterial({color:m,roughness:.76})) : kit.mat(m);
      const mesh=new THREE.Mesh(g,mat);
      mesh.name='建筑构件_'+(m.name||m);
      mesh.receiveShadow=mesh.castShadow=true;kit.add(mesh);
    }
    buffers.clear();
  }
  function tri(m,a,b,c,n){
    const ab=b.map((d,i)=>d-a[i]),ac=c.map((d,i)=>d-a[i]);
    let nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];
    if(abs(nx)+abs(ny)+abs(nz)<.0000001)return;
    if(n&&nx*n[0]+ny*n[1]+nz*n[2]<0)[b,c]=[c,b];
    let raw=buffers.get(m);if(!raw){raw={xyz:[],uv:[]};buffers.set(m,raw)}
    raw.xyz.push(...a,...b,...c);
    const h=abs(ny)>max(abs(nx),abs(nz)),side=abs(nx)>abs(nz);
    for(const [x,y,z] of [a,b,c])raw.uv.push((h?x:side?z:x)/3,(h?z:y)/3);
  }
  class Frame{
    constructor({x=0,z=0,a=0,w=0,d=0}={}){
      this.x=x;this.z=z;this.w=w;this.d=d;this.a=a;this.c=cos(a);this.s=sin(a);
    }
    // Match the measured exterior frame rather than room numbering.
    // Several dorms have two angled wings with repeating window numbers.
    balconyDoors(b,family){
      const plans=kit.floorPlans?.buildings?.find(row=>row.id===b.id)
      if(!plans)return null
      const byFloor=[]
      for(const l of plans.levels){
        for(const e of l.links||plans.templates?.[l.t]?.links||[]){
          if(e.bay?.family!==family)continue
          const [u,v]=this.local(...e.c)
          if(abs(v)>.4||abs(u)>this.w*.5+.02||this.s*e.v[0]+this.c*e.v[1]<.99)continue
          const row=byFloor[l.n-1]??=[]
          row[e.bay.j]={u,y:l.y,w:e.w,h:e.h,ac:e.bay.ac,shared:e.bay.shared,lo:u-e.w*.5-.088,hi:u+e.w*.5+.088}
        }
      }
      return byFloor.length?byFloor:null
    }
    // Slice the source window at an actual door. Every remaining pane is
    // surveyed by the same aperture collector as the original glazing.
    sidelights(p,center,width,make){
      const lo=center-width*.5,hi=center+width*.5
      for(const [a,b] of [[lo,min(hi,p.lo)],[max(lo,p.hi),hi]]){
        if(b-a>=.53)make((a+b)*.5,b-a)
      }
    }
    p(u,v){return [this.x+u*this.c+v*this.s,this.z-u*this.s+v*this.c]}
    local(x,z){return [(x-this.x)*this.c-(z-this.z)*this.s,(x-this.x)*this.s+(z-this.z)*this.c]}
    vector([u,y,v]){return [u*this.c+v*this.s,y,-u*this.s+v*this.c]}
    xyz([u,y,v]){return [this.x+u*this.c+v*this.s,y,this.z-u*this.s+v*this.c]}
    sub(u,v,w,d,a=0){const [x,z]=this.p(u,v);return new Frame({x,z,w,d,a:this.a+a})}
    rect(u,v,w,d){return [[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]].map(([x,z])=>this.p(x,z))}
    box(m,u,y,v,w,h,d,angle=0){
      if(min(w,h,d)<.001)return;
      const [x,z]=this.p(u,v);kit.box(m,x,y,z,w,h,d,this.a+angle);
    }
    cyl(m,u,y,v,r,t,h,n=12){const [x,z]=this.p(u,v);kit.cyl(m,x,y,z,r,t,h,n)}
    sign(t,u,y,v,w,h,col='#efece0',bg='#3a4144',r=0){
      if(!t||w<=.1)return;
      const [x,z]=this.p(u,v);kit.label(t,x,y,z,w,h,this.a+r,col,bg);
    }
    face(m,pts,n){
      const p=pts.map(a=>this.xyz(a)),normal=n&&this.vector(n);
      for(let i=2;i<p.length;i++)tri(m,p[0],p[i-1],p[i],normal);
    }
    // A closed oriented rectangular beam. The cross-section stays horizontal
    // in its transverse direction, including along sloped walkways.
    beam(m,a,b,w,h=w){
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=hypot(dx,dz);
      if(abs(dy)<.0001){
        this.box(m,(a[0]+b[0])*.5,a[1],(a[2]+b[2])*.5,l,h,w,atan2(-dz,dx));return;
      }
      if(l<.0001){this.box(m,a[0],(a[1]+b[1])/2,a[2],w,abs(dy),h);return}
      const q=[dz/l,0,-dx/l],t=[dx/l,0,dz/l];
      function seg(p,s,Y){return [p[0]+s*q[0]*w/2,p[1]+Y*h/2,p[2]+s*q[2]*w/2]}
      for(const i of [-1,1]){
        this.face(m,[seg(a,-1,i),seg(a,1,i),seg(b,1,i),seg(b,-1,i)],[0,i,0]);
        this.face(m,[seg(a,i,-1),seg(a,i,1),seg(b,i,1),seg(b,i,-1)],q.map(x=>x*i));
        const p=i===1?b:a;
        this.face(m,[seg(p,-1,-1),seg(p,1,-1),seg(p,1,1),seg(p,-1,1)],t.map(x=>x*i));
      }
    }
    surface(m,pts,y){
      for(const face of THREE.ShapeUtils.triangulateShape(pts.map(([u,v])=>new THREE.Vector2(u,v)),[])){
        this.face(m,face.map(i=>[pts[i][0],y,pts[i][1]]),[0,1,0]);
      }
    }
    obstacle(u,v,r,ymax,ymin,garden){
      const [x,z]=this.p(u,v),o={x,z,r,ymax,ymin}
      if(garden){o.kind=garden==='rock'?'rock':'tree';o.garden=garden}
      kit.obstacles.push(o)
    }
    ground(u,v,w,d,height,multi=false){kit.grounds.push({poly:this.rect(u,v,w,d),height,multi})}
    slope(u0,v0,y0,u1,v1,y1,w,m='stone',multi=true,treads=null){
      const len=hypot(u1-u0,v1-v0),ang=atan2(v0-v1,u1-u0);
      if(len<.01)return;
      const f=this.sub((u1+u0)/2,(v1+v0)/2,len,w,ang);
      this.beam(m,[u0,y0-.11,v0],[u1,y1-.11,v1],w,.22);
      // Some sloped beams carry separately modelled stair treads.
      // Sample their horizontal tops for both travel and shoe placement.
      f.ground(0,0,len+.04,w,(x,z)=>{
        const t=f.local(x,z)[0]/len+.5;
        return treads?treads(t):mix(y0,y1,clamp(t,0,1));
      },multi);
      return f;
    }
  }
  const global=new Frame();
  function edges(poly){
    const p=area(poly)>0?poly.slice().reverse():poly;
    return p.map(([x,z],i)=>{
      const [X,Z]=p[(i+1)%p.length];
      return new Frame({x:(x+X)/2,z:(z+Z)/2,a:atan2(z-Z,X-x),w:hypot(X-x,Z-z)});
    }).filter(e=>e.w>.05);
  }
  return {Frame,flush,global,edges};
}

export function buildArchitecture(map,kit){
  const {Frame,flush,global,edges}=framing(kit);
  const detail=b=>kit.detail(b);
  const hash=seedOf('绍兴大学');
  const glass='glass',white='white',dark='dark',metal='metal';
  // Reduce the contrast of weathered source photos to match the much newer
  // finish visible in UAD photography. Normal/roughness maps remain active.
  function finish(key,name,scale,code,baseColor){
    const orig=kit.mat(key);
    if(!orig?.clone||!kit.shade)return baseColor;
    const m=orig.clone();m.name=name;m.color.setHex(baseColor);m.normalScale?.setScalar(.17);
    kit.shade(m,scale,name);
    const program=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{
      program.call(m,s,r);
      if(s.fragmentShader.includes('sxP'))s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+code+'\n');
    };
    return m;
  }
  const concrete=finish('concrete','清水混凝土',4.6,`
    diffuseColor.rgb=mix(vec3(.437,.446,.445),diffuseColor.rgb,.105);
    vec2 ap=abs(sxN.y)>.7?sxP.xz:vec2(abs(sxN.x)>.6?sxP.z:sxP.x,sxP.y);
    vec2 edge=abs(fract(ap/vec2(1.64,1.12)+.5)-.5);
    float lineWidth=.005;
    float groove=1.-smoothstep(lineWidth,lineWidth+max(.001,fwidth(ap.y)*.63),min(edge.x,edge.y));
    diffuseColor.rgb*=1.-.095*groove;
  `,0xe7e7e5);
  const stone=finish('stone','浅灰石材',3,`
    diffuseColor.rgb=mix(vec3(.497,.50,.489),diffuseColor.rgb,.23);
  `,0xd7d5cc);
  const roof=finish('roof','青灰瓦面',0,`
    float v=abs(sxN.x)>abs(sxN.z)?sxP.z:sxP.x;
    float t=abs(sxN.x)>abs(sxN.z)?sxP.x:sxP.z;
    float ribs=cos(v*27.31)*(1.-smoothstep(.05,.25,fwidth(v)));
    float breaks=smoothstep(.9,1.,fract(t*3.5))*(1.-smoothstep(.04,.25,fwidth(t)));
    diffuseColor.rgb*=1.+.145*ribs-.19*breaks;
  `,0x505357);
  const panel=finish('brick','温陶挂板',3.81,`
    diffuseColor.rgb=mix(vec3(.42,.122,.068),diffuseColor.rgb,.19);
  `,0xdd7962);
  const porcelain=0xe1ddd1, slate=0x43484b, brass=0x8a705b, charcoal=0x333b40,bronze=0x655146;
  const slab=0xbcc1bd, linen=0xded9cd, trim=0x716960, seal=0x812c28, ink=0x242c33;
  const buildingIds=new Set((map.buildings||[]).map(b=>b.id));

  const dim=(b,axis='long',forced)=>new Frame(axes(clean(b.poly),axis,forced));
  const block=(b,f,u,v,w,d,ymin,ymax)=>b.collision.push({poly:f.rect(u,v,w,d),ymin,ymax});
  function rail(f,m,u,y,z,len,height=1.05,spacing=1.7,foot=true){
    const count=max(1,ceil(len/spacing));
    kit.site?.('栏杆',f.p(u,z),y+height,.046);
    f.box(m,u,y+height,z,len,.07,.07);
    if(foot)f.box(m,u,y+.12,z,len,.07,.05);
    detail(true);
    f.box(m,u,y+height*.48,z,len,.04,.04);
    for(let i=0;i<=count;i++)f.box(m,u+len*(i/count-.5),y+height/2,z,.055,height,.055);
    detail(false);
  }
  // Hip / gable roof built as swept clay-tile surfaces. Profile rises at
  // corners and at the ridge. The soffit is modelled for first-person views.
  function tileRoof(frame,y,rise=2.1,hip=.8,over=1.04,up=.24,tile=roof,lux=false){
    let f=frame;
    if(f.d>f.w)f=frame.sub(0,0,frame.d,frame.w,PI/2);
    const X=f.w/2+over,Z=f.d/2+over,cap=max(0,X-hip*Z),eave=.19;
    const section=(u,t,dir)=>[u*mix(X,cap,t),y+rise*(.69*t+.31*t*t)+up*Math.pow(abs(u),10)*(1-.34*t),dir*Z*(1-t)];
    for(const side of [-1,1]){
      const n=lux?24:12;
      for(let i=0;i<n;i++){
        const l=i*2/n-1,r=(i+1)*2/n-1;
        for(let m=0;m<3;m++){
          const a=m/3,b=(m+1)/3;
          f.face(tile,[section(l,a,side),section(r,a,side),section(r,b,side),section(l,b,side)],[0,1,side]);
        }
        const A=section(l,0,side),B=section(r,0,side);
        f.beam(charcoal,A,B,.22,.21);f.face(dark,[A,B,[B[0],y-eave,B[2]],[A[0],y-eave,A[2]]],[0,0,side]);
        f.face(dark,[[l*X,y-eave,0],[r*X,y-eave,0],[r*X,y-eave,Z*side],[l*X,y-eave,Z*side]],[0,-1,0]);
      }
      // Gable end or hip closing the roof envelope.
      const top=[cap*side,y+rise+.66*up,0],a=[X*side,y+up,-Z],b=[X*side,y+up,Z];
      if(hip>.01){
        for(let i=0;i<3;i++){
          const A=section(side,i/3,-1),B=section(side,i/3,1),C=section(side,(i+1)/3,1),D=section(side,(i+1)/3,-1);
          f.face(tile,[A,B,C,D],[side,1,0]);f.beam(slate,A,D,.18,.2);f.beam(slate,B,C,.18,.2);
        }
      }else{
        f.face(white,[a,top,b],[side,0,0]);f.beam(slate,a,top,.25,.26);f.beam(slate,b,top,.25,.26);
      }
      f.face(hip>.01?dark:white,[a,b,[side*X,y-eave,Z],[side*X,y-eave,-Z]],[side,0,0]);
      f.box(slate,side*X,y+up,0,.18,.19,2*Z);
      const part=max(1,ceil(2*X/(lux?.33:.64)));
      detail(true);
      // Eave teeth and narrow ribs reinforce the depth at eye level.
      for(let j=0;j<=part;j++){
        const u=2*j/part-1;
        f.box(j%3===0?bronze:charcoal,u*(X-.12),y-.26,side*(Z-.42),.105,.14,.72);
        if(lux||j%3===0)for(let k=0;k<3;k++){
          const a=section(u,k/3,side),b=section(u,(k+1)/3,side);
          f.beam(slate,a,b,.04,.052);
        }
      }
      detail(false);
    }
    for(let i=0;i<8;i++){
      const u=2*i/8-1,v=u+.25;
      f.beam(charcoal,section(u,1,1),section(v,1,1),.29,.28);
    }
  }
  function shell(b,wall,h,base=-.12,top=roof){
    const poly=clean(b.poly),all=edges(poly);
    for(const f of all){
      const x=f.w/2,y=b.groundUses&&f.c>.998?3.113:base;
      f.face(wall,[[-x,y,0],[x,y,0],[x,h,0],[-x,h,0]],[0,0,1]);
    }
    // On roofs served by stairs, the wing owns the slabs and openings.
    if(top!==null)global.surface(top,poly,h);
    return all;
  }
  function window(f,u,y,w,h,m,frame=charcoal,offset=.09,split=2,withSill=true){
    f.box(m,u,y,offset,w,h,.122);
    detail(true);
    for(let i=1;i<split;i++)f.box(frame,u+w*(i/split-.5),y,offset+.085,.062,h,.086);
    if(h>1.4)f.box(frame,u,y+h*.23,offset+.09,w,.061,.08);
    if(withSill)f.box(slab,u,y-h/2,offset+.055,w+.14,.099,.26);
    detail(false);
  }
  function entry(f,b,span,h=3.9,depth=2.15,modern=false){
    if(f.w<3.3)return;
    const w=min(span,f.w-.6),e=h-.34;
    b.porch={x:f.x,z:f.z,a:f.a,d:depth,w,h};
    f.box(charcoal,0,e*.5,.18,w,e,.42);
    const dorm=b.type==='dorm',food=b.type==='canteen',side=b.id.startsWith('NS-'),v=seedOf(b.id)(32,4)
    const steel=0x677171, oak=side?0x895f43:modern?0x4a4c4d:0x725c46
    const frameColor=food?oak:dorm?(modern?ink:side?0x795d48:0x404f50):slate
    const n=max(2,2*round(w/3.34));
    const display=/艺术|体育|国际|博物|交流|工艺|展|书院/.test(b.name)
    const hall=dorm?1:food?2:display?3:0
    b.porch.hall=hall
    f.box('foyer',0,e*.47,.44,w-.045,e*.891,.13);
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5),panel=w/n,hand=x+((j%2)?-1:1)*(panel*.5-.17);
      f.box(frameColor,x,e-.074,.536,panel,.133,.099);
      f.box(frameColor,x-panel*.5+.019,e/2,.532,.062,e,.084);
      f.box(frameColor,x,min(2.59,e-.29),.533,panel,.089,.084);
      f.box(frameColor,x,.446,.538,panel,.146,.092);
      detail(true)
      // Door safety bands, brushed pull handles and latch mounts.
      f.box(food?0xbe8e57:0x96a9a3,x,1.315,.518,panel-.12,.068,.013)
      f.box(0xc7cbc5,x,1.235,.519,panel-.12,.018,.013)
      f.box(0xd0cdc5,hand,1.40,.63,.037,.873,.041)
      f.box(0x8b9091,hand+.012,1.40,.641,.011,.866,.024)
      f.box(0xe5e1d5,hand-.011,1.40,.65,.014,.857,.016)
      for(let k of [-1,1])f.box(steel,hand,1.405+k*.366,.568,.056,.053,.134)
      detail(false)
    }
    if(dorm||food){
      f.box(frameColor,0,h-.015,depth*.5,w+1.183,.282,depth+.073)
      f.box(0xaea291,0,h+.081,depth+.011,w+1.235,.043,.078)
      for(let side of [-1,1]){
        const u=side*(w*.5+.33)
        f.box(frameColor,u,e*.5,.234,.659,e,.53);
        f.box(0x989185,u,.33,.262,.703,.66,.66)
      }
      detail(true)
      for(let j=0;j<=floor((w+.95)/.174);j++)f.box(oak,j*.174-(w+.95)/2,h-.17,depth*.5,.104,.044,depth-.23)
      const num=b.name?.match(/(\d+)号/)
      if(num&&dorm){
        const x=-(w*.5+.316)
        f.box(0x253a38,x,1.82,.644,.551,.691,.105)
        f.sign(num[1],x,1.82,.706,.473,.51,'#f1e7c5',null)
      }
      const u=w*.5+.276
      f.box(ink,u,1.44,.71,.218,.338,.118)
      f.box(0x607f84,u,1.484,.778,.162,.122,.018)
      f.box(0x679972,u,1.342,.782,.087,.012,.017)
      if(f.w>w+4.86){
        // Small enclosed notice case, with layered paper inserts.
        const x=(v>.49?1:-1)*(w*.5+1.837)
        f.box(frameColor,x,1.58,.299,1.926,1.263,.086)
        f.box(0xa5a998,x,1.58,.357,1.827,1.166,.031)
        f.box(steel,x,2.233,.479,2.051,.064,.399)
        f.box(food?0x8a4640:0x44595c,x,1.985,.38,1.77,.235,.022)
        for(let i=0;i<4;i++){
          const X=x-.627+i*.417
          f.box([0xf0ebd5,0xcbd2c7,0xe5dac2,0xe3e2da][i],X,1.556,.404,.362,.523,.024)
          f.box(i%2?0x6b7472:0xa17960,X,1.747,.421,.226,.028,.011)
          for(let k=0;k<4;k++)f.box(0x99a09b,X,1.64-k*.061,.422,.244-.016*k,.013,.009)
        }
      }
      detail(false)
    }
    if(!food&&!dorm)f.box(modern?charcoal:stone,0,h,depth/2,w+1.1,.31,depth);
    f.box(brass,0,h-.15,depth-.06,w+1.18,.105,.14);
    f.box('lit',0,h-.19,depth-.35,w-.15,.075,.09);
    for(const i of [-1,1]){
      f.box(dorm||food?frameColor:modern?bronze:white,i*(w*.5+.14),e*.5+.09,.29,.32,e+.34,.66);
      if(depth>2.6){
        f.box(charcoal,i*(w*.5+.26),h/2,depth-.43,.17,h,.17);
        f.obstacle(i*(w*.5+.26),depth-.43,.115,h+.06);
      }
    }
    const count=Math.ceil((w+.52)/.387)
    for(let j=0;j<=count;j++)f.obstacle((j/count-.5)*(w+.52),.361,.236,h+.18)
    const title=b.sign||(b.id==='HX-GYM'?'马宝兴体育馆':b.name||map.places?.find(p=>p.id===b.id)?.name);
    if(title&&!/附属|估算|未识别|待核|周边|无名|轮廓|推定|配套用房/.test(title)){
      const s=title.replace(/（.*?）/g,'').replace(/(组团)?[-·][东南西北中0-9]+翼?$/,'').trim();
      const panel=min(w+.5,s.length*.58+.7);
      // Mount the lettering on the fascia, facing pedestrians in front of the canopy.
      const trimColor=b.type==='dorm'?0x283e3b:b.type==='canteen'?0x62432d:ink
      f.box(trimColor,0,h+.186,depth+.044,panel+.35,.799,.136);
      f.box(0xac9771,0,h+.58,depth+.111,panel+.366,.036,.047)
      f.box(0x9c8766,0,h-.207,depth+.111,panel+.363,.032,.047)
      f.sign(s,0,h+.188,depth+.132,panel+.13,.691,'#fff1cc',null);
    }
    for(let i=0;i<3;i++){
      const d=1.7-.43*i;
      f.box(stone,0,.06+i*.12,d*.5,w+.9,.125,d);
      f.ground(0,d*.5,w+.9,d,.13+i*.12);
    }
    detail(true);
    if(!dorm&&!food)for(const i of [-1,1])f.box(0xf1dba8,(w*.5+.26)*i,1.62,.67,.09,.48,.08);
    detail(false);
  }

  function facing(list,yaw,byLength=.23){
    // Prefer a long street façade unless a named entrance fixes the heading.
    const maxW=max(.001,...list.map(f=>f.w));
    return list.slice().sort((f,g)=>cos(g.a-yaw)-cos(f.a-yaw)+byLength*(g.w-f.w)/maxW)[0];
  }
  const notFirst=b=>/-([2-9]|\d\d+)$/.test(b.id||'')&&/^(HX-(LG|LIB|ZL|OLD|INT)|HD-ART)-/.test(b.id||'');
  function duct(f,u,y,v,w=2.2){
    f.box(slab,u,y+.39,v,w,.78,1.2);
    for(const k of [-1,1]){
      f.cyl(charcoal,u+k*w*.23,y+.81,v,.425,.425,.072,12);
      f.cyl(slate,u+k*w*.23,y+.86,v,.302,.302,.04,10);
    }
    f.box(trim,u,y+.30,v+.62,w-.18,.39,.052);
  }
  function academic(b){
    const f=dim(b),id=b.id||'',n=clamp(b.floors||5,1,20);
    const unit=4.1,H=n*unit+.22;
    const faces=shell(b,'wall',H),name=b.name||'';
    const yaw=b.front?atan2(b.front[0],b.front[1]):id.includes('LIB')?PI/2:id.includes('OLD')?-PI/2:0;
    const front=facing(faces,yaw);
    const isCentre=faces.length===4&&f.w*f.d<abs(area(clean(b.poly)))*1.1;
    for(const e of faces){
      const w=e.w,corner=min(2.45,w*.145);
      e.box(slate,0,.24,.115,w,.48,.26);
      e.box(porcelain,0,unit+.09,.15,w,.52,.42);
      e.box(porcelain,0,H-unit+.12,.14,w,.48,.38);
      e.box(charcoal,0,H-unit*.45,.08,w,unit-.11,.34);
      e.box(slate,0,H-.17,.17,w+.22,.47,.61);
      if(w<3)continue;
      const bays=max(1,round((w-corner*2)/3.8)),pitch=(w-2*corner)/bays;
      for(const side of [-1,1]){
        e.box(linen,side*(w-corner)*.5,(H-unit)*.5,.17,corner,H-unit,.36);
        detail(true);
        for(let j=1;j<floor(H-unit);j++)e.box(0xa69f96,side*(w-corner)*.5,j,.356,corner,.023,.024);
        e.box(0xa69f96,side*(w-corner)*.5,(H-unit)*.5,.351,.026,H-unit,.034);
        detail(false);
      }
      if(w<5)continue;
      for(let j=0;j<bays;j++){
        const u=(j+.5-bays*.5)*pitch,gap=pitch-.53;
        const lobby=e===front&&w>13&&abs(u)<4.2;
        e.box(charcoal,u,(H-unit)*.5,.15,pitch-.06,H-unit-.08,.35);
        const off=e===front&&abs(u-pitch/2)<4.2?unit:0;
        e.box(white,u-pitch/2,(H-unit+off)*.5,.325,.43,H-unit-off,.5);
        e.box(steelGray,u-pitch/2,H-unit*.46,.27,.17,unit-.36,.26);
        for(let k=0;k<n;k++){
          const y=(k+.5)*unit+.035;
          if(k===0&&lobby)continue;
          if(k===n-1&&w<17)continue;
          const pane=hash(j+round(e.x),k+round(e.z))<.16?'lit':glass;
          window(e,u,y,gap-.09,k===n-1?2.84:3.32,pane,ink,.398,3,false);
          if(k>0&&k<n-1){
            detail(true);
            for(const s of [-1,1])e.box(0x444344,u+s*(gap-.14)/2,y,.5,.088,3.36,.108);
            e.box(slate,u,y-1.735,.47,gap,.12,.25);
            detail(false);
          }
        }
      }
      e.box(linen,w/2-corner,(H-unit)*.5,.325,.43,H-unit,.5);
    }
    if(isCentre){
      tileRoof(f,H+.11,clamp(f.d*.145,1.28,3.55),.94,1.32,.35,roof,!notFirst(b));
    }else{
      for(const e of faces)e.box(roof,0,H+.16,0,e.w+.5,.45,1.17);
    }
    if(!notFirst(b)&&front&&front.w>9)entry(front,b,min(9.3,front.w*.57),3.76,3.62);
    return H;
  }
  const steelGray=0x576269;
  // Group tinted plaster by colour so wall geometry stays batched.
  const finishes=new Map()
  function residentialFinish(tint){
    if(finishes.has(tint))return finishes.get(tint)
    const m=finish('concrete','砂面墙砖',2.66,`
      vec2 p=sxP.xy;
      if(abs(sxN.x)>.6)p.x=sxP.z;
      p.x+=step(.5,fract(p.y*3.57))*.17;
      float d0=fwidth(p.y);
      vec2 joint=abs(fract(p*vec2(2.755,7.14)+.5)-.5);
      float depth=1.-smoothstep(.0,.029+min(.08,d0*4.),min(joint.x,joint.y));
      diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.17)*(.988-.19*depth*(1.-smoothstep(.009,.047,d0)));
      diffuseColor.rgb*=.985-.099*(1.-smoothstep(0.,1.3,p.y))+.013*sin(p.x*4.+.26*sin(p.y*2.5));
    `,tint);
    finishes.set(tint,m);return m
  }
  // IEC8 north-east oblique, SOUTH1 reverse view. Each bank of eight office
  // bays lines up with its own perforated roof screen. The dark ribbons are
  // continuous curtain walls, interrupted by a few pale awning vents.
  function highElevation(e,H,unit,n,facade,seed){
    const l=e.w,p=(l-2.96)/20,body=0xbbb8b1,shadow=0x62635f,caulk=0x8b8c88
    for(const side of [-1,1]){
      for(let j=1;j<=9;j++){
        const u=p*j*side
        e.box(shadow,u,H*.5,.169,.743,H,.247)
        e.box(body,u,H*.5,.366,j===9||j===1?.596:.479,H+.026,.504)
        detail(true)
        e.box(0xcecdca,u,H*.5,.621,.347,H,.027)
        for(let k=1;k<n;k++)e.box(caulk,u,k*unit,.642,.441,.045,.018)
        detail(false)
      }
      for(let j=1;j<=8;j++)for(let k=0;k<n;k++){
        const u=(j+.5)*p*side,y=k*unit,idx=side*28+j
        const outerWidth=p-.585,glazing=p-.961,gY=y+unit*.538
        const key=seed(63+idx,81+k)
        e.box(0x5d5953,u,gY,.069,glazing+.169,2.419,.127)
        e.box(key<.116?'lit':glass,u,gY,.168,glazing,2.227,.112)
        e.box(0x9e9c95,u,y+.43,.234,outerWidth+.164,.596,.343)
        e.box(0x737774,u,y+.686,.347,outerWidth+.183,.131,.511)
        e.box(0x686b69,u,y+3.056,.265,outerWidth+.054,.141,.51)
        detail(true)
        for(const s of [-1,1]){
          e.box(0x898576,u+glazing*.246*s,gY,.261,.052,2.216,.069)
          e.box(0x635951,u+(glazing/2+.071)*s,gY,.285,.14,2.385,.269)
        }
        e.box(0xa29585,u,gY+.891,.249,glazing,.054,.105)
        e.box(steelGray,u,y+.694,.631,outerWidth,.025,.103)
        e.box(0x55534f,u,y+.482,.592,outerWidth,.032,.053)
        if(k&&key<.64){
          const x=u+(seed(idx,11+k)>.5?.54:-.54)
          e.box(key<.4?0xc3c1b4:0xabaca3,x,y+.396,.49,.834,.586,.391)
          e.box(0x656861,x-.068,y+.418,.693,.564,.443,.017)
          for(let i=-2;i<=2;i++)e.box(0x9a9d93,x-.068,y+.418+.073*i,.71,.553,.033,.013)
          e.box(0x5f605a,x+.309,y+.526,.692,.085,.035,.031)
        }
        detail(false)
      }
    }
    // Slim vent panes and powder coated transoms read even from the track.
    for(const bank of [-1,0,1]){
      const centre=bank*(l*.5+9*p)*.5,width=bank?l*.5-9*p:2*p
      const base=bank===0&&facade?unit:0,spans=bank?4:6
      e.box(0x1a242e,centre,(H+base)*.5,.094,width,H-base,.163)
      e.box(0x414442,centre,H+.27,.189,width,.57,.59)
      for(let j=0;j<=spans;j++){
        const u=centre+(j/spans-.5)*width
        e.box(0x20282e,u,(H+base)*.5,.355,j%2?.066:.093,H-base,.121)
      }
      for(let k=base?1:0;k<n;k++){
        const y=k*unit
        e.box('darkglass',centre,y+unit*.524,.226,width-.156,unit-.04,.123)
        e.box(0x333738,centre,y+.091,.361,width-.081,.085,.078)
        e.box(0x2b3136,centre,y+1.65,.339,width-.123,.091,.069)
        detail(true)
        if(seed(bank+147,k+6)<.657){
          const cols=bank?1:2
          for(let j=0;j<cols;j++){
            const x=centre+width/spans*(j-(cols-1)/2+(bank?-.5*bank:0))
            e.box(0x626f72,x,y+1.282,.345,width/spans-.156,.639,.051)
            e.box(ink,x,y+.969,.389,width/spans-.119,.057,.092)
          }
        }
        detail(false)
      }
    }
  }
  // The lower frontage appears as horizontal ribbons, with grouped window
  // transoms below a continuous roof drip and a recessed service band.
  function podiumElevation(e,H,unit,n,facade){
    const l=e.w,N=round((l-2.8)/3.79),pitch=(l-2.8)/N
    e.box(warmStone,0,H/2,.093,l,H,.11)
    for(const s of [-1,1])e.box(warmStone,s*(l*.5-.664),H*.5,.237,1.334,H+.13,.378)
    for(let k=0;k<n;k++){
      const y=k*unit,strip=k===n-2
      const head=unit-.254,h=strip?2.02:k===n-1?1.762:2.164
      for(let j=0;j<N;j++){
        const x=(j+.5-N/2)*pitch
        if(!k&&facade&&abs(x)<3.42)continue
        const gap=strip?.087:(j%3===0?.565:.114)
        e.box(ink,x,y+head-h*.5,.205,pitch-.054,h+.066,.113)
        e.box(strip?'darkglass':glass,x,y+head-h*.5,.297,pitch-gap,h-.077,.123)
        if(!strip&&j%3===0)e.box(0xbab4a9,x-pitch/2,y+head-h*.5,.368,.508,h+.08,.38)
        detail(true)
        for(const s of [-1,1])e.box(0x3c4544,x+pitch*s/6,y+head-h*.5,.388,.064,h,.063)
        e.box(0x474b48,x,y+head-.471,.402,pitch,.063,.121)
        if(strip&&j%3===1){
          e.box(0xa8aaa4,x,y+.99,.63,.82,.581,.432)
          for(let i=-2;i<=2;i++)e.box(0x6b6b62,x-.067,y+.99+i*.109,.855,.539,.062,.045)
        }
        detail(false)
      }
      const ledge=y+head-h
      if(k){
        e.box(warmStone,0,y+(head-h-.16)*.5,.336,l-.134,head-h+.204,.404)
        e.box(0x9d9789,0,ledge,.398,l-.246,.115,strip?1.137:.464)
        e.box(0x766e63,0,y-.116,.349,l-.207,.127,.44)
        detail(true)
        for(let j=0;j<N*2;j++)e.box(0xaea99e,(j-N)*pitch/2,y+(head-h-.134)*.5,.549,.023,head-h+.057,.023)
        if(strip)for(let i=1;i<=2;i++)e.box(slate,0,ledge+.31*i,.947,l-.389,.043,.052)
        detail(false)
      }
      e.box(slate,0,y+head+.139,.348,l+.049,.154,.648)
    }
    e.box(0x4e5150,0,H-.046,.42,l+.424,.17,1.253)
    e.box(0xa39d93,0,H+.085,.561,l+.474,.071,1.08)
    detail(true)
    for(let i=0;i<N;i+=2)e.cyl(0x968f7d,(i+.54-N/2)*pitch,H+.26,-1.15,.066,.077,.54,7)
    detail(false)
  }
  // Two separate buildings flank the east end of the avenue. The local
  // v-axis points towards the other entrance. UAD: images 20, 31, 32.
  function sciencePair(b){
    const conference=b.id==='HX-TC',seed=seedOf(b.id)
    const a=conference?0:PI
    const W=conference?46.58:32.44,D=conference?15.862:35.1
    const f=new Frame({x:b.x,z:b.z+(conference?4.935:-17.097),a,w:W,d:D})
    const y0=conference?.966:.411,H=conference?9.72:14.09,Y=conference?5.17:5.60
    const graphite=0x28343b,black=0x1e252b,cap=0x808a8e,flange=0x414b52
    const width=conference?7.13:6.76
    const panelH=3.57,mid=y0+panelH/2+.012
    b.collision=[]
    block(b,f,0,-D*.5+.049,W+.143,D+.18,-.1,H)
    b.porch={x:f.x,z:f.z,a,d:conference?4.27:5.08,w:width,h:Y,hall:conference?3:0,pane:[.093,.065,width,mid,panelH,y0+.013]}
    // Thin returns on the mullions remain visible when walking across the front.
    const grid=(e,start,end,off,bottom,top,panes,frames=false)=>{
      const pitch=(end-start)/panes,h=top-bottom,mid=(bottom+top)/2
      for(let i=0;i<panes;i++){
        const u=start+i*pitch,bright=seed(i*5+floor(e.x),floor(e.z)+round(top))<(conference?.084:.174)
        e.box(bright?'lit':glass,u+pitch*.5,mid,off+.031,pitch-.022,h-.028,.107)
        e.box(black,u,mid,off+.088,.067,h,.162)
        detail(true)
        e.box(flange,u-.021,mid,off+.18,.013,h,.028)
        if(frames&&i%5===2){
          e.box(graphite,u+pitch*.5,top-.77,off+.125,pitch,.059,.091)
          for(const j of [-1,1])e.box(graphite,u+pitch*(.5+j*.431),top-.41,off+.114,.041,.76,.086)
        }
        detail(false)
      }
      e.box(black,end,mid,off+.092,.074,h,.162)
      for(let y of [bottom,top])e.box(black,(start+end)/2,y,off+.077,end-start+.05,.074,.176)
    }
    function frameSlab(e,u,y,v,w,d,h=.168){
      e.box(graphite,u,y,v,w,h,d)
      e.box(black,u,y-h*.5-.026,v,w-.27,.052,d-.27)
      detail(true)
      for(let j of [-1,1]){
        e.box(flange,u,y+.043,v+j*d/2,w+.036,.063,.028)
        e.box(flange,u+j*w/2,y+.043,v,.03,.063,d)
      }
      detail(false)
    }
    // Narrow columns both carry the cantilever and stop a player at their base.
    function pole(x,z,top,r=.093,base=0,foot=false){
      f.cyl(black,x,(top+base)*.5,z,r,r,top-base,12)
      detail(true)
      f.cyl(0x3f484f,x,top-.07,z,r+.034,r+.034,.14,12)
      f.cyl(flange,x,base+.07,z,r+.031,r+.031,.158,12)
      detail(false)
      if(base<1.55)f.obstacle(x,z,r+.026,top)
      if(foot){
        f.box(0x555d60,x,.152,z,.456,.326,.456)
        f.box(slate,x,.321,z,.462,.033,.462)
        f.obstacle(x,z,.259,.351)
      }
    }
    function pathLight(u,v){
      const silver=0xa6aaab,zinc=0x333c43
      f.cyl(zinc,u,1.309,v,.117,.101,2.618,16)
      f.cyl(black,u,.157,v,.155,.155,.314,16)
      f.cyl(0x2e393f,u,2.892,v,.072,.092,.622,14)
      f.cyl(0xbec4c1,u,3.158,v,.122,.304,.101,16)
      f.cyl(white,u,3.245,v,.302,.51,.091,24)
      f.cyl('lit',u,3.29,v,.521,.525,.033,24)
      f.cyl(silver,u,3.317,v,.529,.457,.025,24)
      f.obstacle(u,v,.166,3.34)
      detail(true)
      for(let i of [-1,1]){
        f.cyl(zinc,u+i*.123,2.462,v,.021,.021,.986,7)
        f.beam(zinc,[u+i*.123,2.931,v],[u+i*.23,3.213,v],.041)
        for(let k=0;k<13;k++)f.box(silver,u+i*.123,2.107+k*.061,v,.046,.015,.049)
      }
      detail(false)
      const [x,z]=f.p(u,v)
      kit.lamps?.push(x,3.213,z)
    }
    function doors(){
      const n=6,pitch=width/n
      f.box('foyer',0,mid,.093,2*pitch,panelH,.13)
      for(const i of [-2.5,-1.5,1.5,2.5])f.box('glass',i*pitch,mid,.093,pitch-.068,panelH-.088,.13)
      for(let i=0;i<=n;i++)f.box(black,(i-3)*pitch,mid,.201,i===0||i===6?.12:.068,panelH,.104)
      for(let y of [.06,2.763,3.53])f.box(black,0,y+y0,.192,width+.11,.072,.124)
      detail(true)
      for(let i=0;i<6;i++){
        // Only the operable middle pair carries pull handles (inside).
        const u=pitch*(i-2.5)
        f.box(0xa3a99f,u,y0+1.215,.168,pitch-.115,.057,.015)
        f.box(0xe4e5de,u,y0+1.161,.169,pitch-.115,.018,.015)
        if(i<2||i>=4)f.box(flange,u,y0+2.16,.191,pitch-.061,.044,.064)
        f.box(flange,u,y0+.103,.193,pitch-.09,.113,.096)
      }
      detail(false)
      f.box(black,0,(Y+y0+panelH)/2,.054,width,Y-y0-panelH,.148)
      if(!conference)grid(f,-width/2,width/2,.082,y0+panelH+.046,Y-.026,6)
    }
    // A shallow stair has a level landing. Each tread changes actual eye height.
    function steps(){
      const w=conference?8.56:11.06,n=conference?7:3,tread=conference?.342:.426
      const landing=conference?1.803:3.553,run=landing+n*tread
      for(let i=0;i<n;i++){
        const h=y0*(i+1)/n,d=run-i*tread
        f.box(stone,0,h*.5,d*.5,w,h,d)
        f.ground(0,d*.5,w,d,h)
        detail(true)
        f.box(0x8d9392,0,h-.038,d+.005,w+.012,.046,.018)
        for(let j=1;j<9;j++)f.box(0x8f9595,(j/9-.5)*w,h+.002,d-tread*.5,.006,.004,tread-.011)
        detail(false)
      }
      f.box(stone,0,y0-.035,landing*.5,w,.075,landing)
      const ramp=conference?3.519:4.656
      f.box('pave',0,.022,run+ramp/2,w+.31,.041,ramp)
      if(conference){
        for(let side of [-1,1]){
          const x=(w*.5+.141)*side
          f.box(0x8d9496,x,(y0+.09)*.5,landing/2,.292,y0+.09,landing+.013)
          f.beam(graphite,[x,y0+.929,.141],[x,y0+.929,landing],.061,.056)
          f.beam(graphite,[x,y0+.929,landing],[x,.962,run],.061,.056)
          for(let i=-1;i<=4;i++){
            const v=i===-1?.141:landing+(run-landing)*i/4,h=y0*(1-max(i,0)/4)
            f.box(black,x,h+.461,v,.044,.941,.044)
            f.obstacle(x,v,.108,h+1.04)
          }
          for(let level of [.228,.441,.653]){
            f.beam(black,[x,y0+level,.141],[x,y0+level,landing],.019,.021)
            f.beam(black,[x,y0+level,landing],[x,level+.044,run],.019,.021)
          }
        }
      }
    }
    f.box(black,0,(H-.16)/2,-D*.5,W,H+.16,D)
    f.box(0x4c5556,0,y0*.5,-D*.5,W+.163,y0,D+.14)
    for(const j of [-1,1])grid(f,j<0?-W/2:width/2,j<0?-width/2:W/2,0,y0-.002,Y-.057,conference?12:8)
    doors()
    steps()
    const canopyW=conference?16.47:28.59,projection=conference?4.257:5.01
    frameSlab(f,0,Y-.036,projection/2,canopyW,projection,.123)
    detail(true)
    for(let i=1;i<19;i++)f.box(0x3a4245,(i/19-.5)*canopyW,Y-.163,projection*.5,.016,.025,projection-.356)
    for(let i=-3;i<=3;i++)f.box('lit',i*1.35,Y-.214,1.71,.079,.037,.865)
    detail(false)
    const lowH=conference?H:9.878
    grid(f,-W/2,W/2,0,Y+.062,lowH-.27,conference?28:24,true)
    f.box(black,0,Y+.203,.169,W+.167,.304,.144)
    for(const g of [f.sub(0,-D,W,D,PI),f.sub(-W/2,-D/2,D,W,-PI/2),f.sub(W/2,-D/2,D,W,PI/2)]){
      for(const [lo,hi]of [[y0,Y-.146],[Y+.21,lowH-.23]]){
        grid(g,-g.w/2,g.w/2,0,lo,hi,round(g.w/1.817),true)
        g.box(flange,0,(lo+hi)/2,.219,.57,hi-lo,.27)
      }
      g.box(black,0,Y,.04,g.w,.5,.238)
      if(!conference){
        grid(g,-g.w/2,g.w/2,0,lowH+.16,H-.26,round(g.w/1.711))
        g.box(flange,0,lowH,.04,g.w,.41,.241)
      }
    }
    if(conference){
      // Staggered stone screen blocks. Open headers and a second, recessed leaf.
      const courses=(u,v,w,count)=>{
        const pitch=w/count,ht=.222,d=.271
        for(let row=0;row<12;row++){
          const offset=row%2?.5:0
          for(let j=-1;j<count;j++){
            const L=max(0,j+offset),R=min(count,j+1+offset)
            if(R<=L)continue
            const tint=[0x9ba1a4,0x8e959a,0x9a9fa2,0x92999c,0x878f93,0xa8acae][floor(seed(167+j+floor(u),row+6)*6)]
            const gap=row<3?.007:row<6?.022:.062
            f.box(tint,u+pitch*((L+R)*.5-count/2),ht*(row+.5)-.015,v,(R-L)*pitch-gap,ht-.006,d)
          }
        }
        block(b,f,u,v,w,d,-.1,ht*12)
        detail(true)
        f.box(0x848c8c,u,ht*12-.008,v,w+.019,.024,.289)
        detail(false)
      }
      for(const j of [-1,1]){
        courses(j*16.82,3.641,16.5,24)
        courses(j*9.868,1.719,7.86,12)
        for(const u of [7.876,11.814,16.448,20.721,24.85]){
          pole(j*u,3.139,H-.04,.078)
          if(u>20)pole(j*(u-.274),3.139,H-.04,.058)
        }
        for(const u of [6.531,7.72])pole(j*u,3.846,Y-.051,.068)
        pathLight(j*5.606,5.419)
        for(const v of [-1.28,-5.59,-10.1,-14.46,-16.852])pole(j*25.639,v,H-.045,.089)
        // The gap between the two leaves is a passage and has no solid backing.
        f.box(0x5b6162,j*14,y0/2,.17,19.7,y0,.226)
      }
      // Black name plate in the stonework. Two lines are separate raised faces.
      f.box(0x111b22,11.934,1.876,3.862,4.97,1.212,.191)
      f.sign('铁城科教馆',11.934,2.067,3.969,4.64,.769,'#f6f1e2',null)
      f.sign('TIECHENG  CONFERENCE  CENTER',11.934,1.541,3.969,4.544,.257,'#eae9dd',null)
      f.box(0x3e4545,11.934,2.51,3.908,5,.038,.168)
      // A lightweight roof over the ground floor with a set-back upper strip.
      frameSlab(f,0,H,-6.489,53.962,21.706,.235)
      f.box(0x545b5d,0,H+.17,-8.843,36.462,.176,13.18)
      f.box(0x535a5a,0,H+.195,-1.47,24.14,.206,4.96)
      for(let x of [-17.2,17.2])f.box(0x454c52,x,H+.246,-8.21,.378,.124,11.91)
      detail(true)
      const rail=(u,v,len,m=0)=>{
        const g=f.sub(u,v,len,.091,m)
        for(const dh of [.35,.824])g.box(0x7a8284,0,H+dh,0,len,.034,.036)
        const n=Math.ceil(len/1.643)
        for(let j=0;j<=n;j++)g.cyl(0x929b9b,(j/n-.5)*len,H+.473,0,.019,.019,.812,6)
      }
      rail(0,.882,24.11);rail(0,-15.31,36.169)
      for(let k of [-1,1]){
        rail(18.072*k,-8.845,12.914,PI/2)
        rail(12.046*k,-.733,3.23,PI/2)
        rail(15.041*k,-2.353,6.067)
      }
      detail(false)
    }else{
      // The south building steps back on each side of the tall glazed centre.
      grid(f,-W*.5,W*.5,0,lowH+.17,H-.306,24)
      frameSlab(f,0,lowH,-16.972,40.14,41.927,.22)
      frameSlab(f,0,H,-17.227,35.879,39.776,.204)
      for(let k of [-1,1]){
        const x=k*8.733,w=6.756
        f.box(black,x,(H+Y)*.5,1,w,H-Y,1.919)
        grid(f,x-w/2,x+w/2,1.949,Y+.049,lowH-.229,5,true)
        grid(f,x-w/2,x+w/2,1.949,lowH+.171,H-.271,5,true)
        f.box(flange,x,lowH,2.057,w+.109,.339,.256)
        for(let dx of [-1,1]){
          const t=f.sub(x+w*dx/2,1.04,1.991,w,PI/2*dx)
          for(const [low,hi]of [[Y+.05,lowH-.23],[lowH+.16,H-.28]])grid(t,-.98,.98,0,low,hi,2)
        }
        pathLight(10.091*k,8.547)
        for(const u of [7.147,10.038])for(const v of [2.105,4.647])pole(k*u,v,Y-.038,.096,0,true)
        for(let j=0;j<=6;j++)pole(k*19.21,3.018-j*6.191,lowH-.07,.112)
        for(const x of [14.21,16.22])pole(x*k,2.345,lowH-.032,.101)
        f.box(0x555f63,x,H+.348,-.147,w,.654,3.17)
        for(let j=-3;j<=3;j++)f.box(0x3d464a,x+j*.857,H+.348,1.446,.031,.604,.058)
        detail(true)
        for(let j=0;j<21;j++)f.box(flange,k*(12.775+j*.128),Y*.5,.35,.059,Y,.383)
        detail(false)
      }
      // The south service path and a sheltered threshold connect to R043.
      // A rear entrance is an inference, so it has no invented lettering.
      const back=f.sub(0,-D,5.4,4,PI)
      frameSlab(back,0,3.686,2.02,6.34,4.24,.162)
      back.box(black,0,1.794,.257,5.41,3.585,.174)
      for(let i=0;i<4;i++){
        const u=(i-1.5)*1.281,handle=u+(i%2?-.48:.48)
        back.box(glass,u,1.797,.362,1.212,3.427,.067)
        back.box(flange,u,2.669,.448,1.264,.068,.064)
        back.box(0x929ea1,u,1.212,.421,1.209,.065,.053)
        back.cyl(cap,handle,1.37,.52,.024,.024,.918,8)
        for(let y of [.962,1.795])back.box(flange,handle,y,.46,.045,.036,.162)
      }
      for(let side of [-1,1]){
        back.cyl(graphite,2.874*side,1.833,3.705,.102,.102,3.666,12)
        back.obstacle(2.874*side,3.705,.137,3.69)
      }
      back.box('lit',0,3.50,1.33,2.52,.033,.112)
      back.box('pave',0,.017,6.522,3.02,.023,13.115)
      block(b,back,0,.292,5.473,.273,-.10,3.59)
      // Flat upper cap and paired mechanical plant seen from above the river.
      for(const v of [-10.36,-25.202])duct(f,0,H+.051,v,3.97)
      f.box(black,4.928,1.845,.244,2.112,.67,.116)
      f.sign('科 教 楼',4.928,1.845,.321,1.889,.651,'#eee8d8',null)
    }
    detail(true)
    for(const j of [-1,1]){
      // Fine double eaves and a drip at the outer edge.
      f.box(0x758083,j*(conference?26.941:20.039),lowH+.087,conference?-6.489:-16.972,.059,.077,conference?21.712:41.958)
      f.box(0x535958,j*(conference?26.87:19.937),lowH-.15,conference?-6.489:-16.972,.134,.188,conference?21.55:41.823)
    }
    detail(false)
    return H
  }

  // The long stair on the street elevation can be seen from the eastern
  // window of No. 11. Its top landing now joins the second-floor passage.
  function laneFlight(b,f,unit,wall,pitch){
    const G=.079,Y=unit+.227,A=1.649,L=6.815,B=A+L,Z=2.719,S=1.416
    const N=21,tread=L/N,rise=(Y-G)/N,end=B+2.863
    const height=x=>Y-(Y-G)*clamp((x-A)/L,0,1)
    b.collision=b.collision||[b.poly]
    const lock=(x,z,w,d,h=Y+1.4)=>block(b,f,x,z,w,d,-.294,h)
    f.ground((end-1.701)*.5,Z,end+1.712,2*S+.055,(x,z)=>height(f.local(x,z)[0]))
    f.ground(0,.787,3.356,1.276,Y)
    f.box(0x8b8d88,0,Y*.5-.071,Z,3.339,Y-.092,2*S+.043)
    f.box('stone',0,Y-.062,Z,3.355,.125,2*S+.047)
    f.box('stone',0,Y-.062,.81,3.353,.125,1.257)
    f.box(wall,0,Y*.5-.08,.748,3.34,Y-.11,1.18)
    f.box(wall,B+1.43,G-.11,Z,2.913,.213,2*S+.032)
    f.box('pave',B+1.43,G-.044,Z,2.903,.088,2*S+.042)
    for(let j=0;j<N;j++){
      const x=A+(j+.5)*tread,h=Y-j*rise
      f.box(0x888b87,x,h*.5-.103,Z,tread+.003,h+.083,2*S)
      f.box(stone,x+.01,h-.036,Z,tread+.02,.072,2*S-.017)
      detail(true)
      for(let k of [0,1])f.box(0x6f7372,x+tread*.5-.024-.027*k,h+.004,Z,.012,.009,2*S-.106)
      detail(false)
    }
    for(let s of [-1,1]){
      const z=Z+S*s,y=.458
      if(s>0){
        f.box(wall,0,Y*.5+.173,z,3.347,Y+.564,.182)
        f.box(0xa4a59f,0,Y+y,z,3.348,.092,.221)
      }
      // Close the entire triangular cheek, including the short ground end.
      for(let k of [-1,1]){
        const v=z+.094*k
        f.face(wall,[[A,-.081,v],[B,-.081,v],[B,G+y,v],[A,Y+y,v]],[0,0,k])
      }
      f.beam(0x989d98,[A,Y+y,z],[B,G+y,z],.227,.102)
      f.beam(0x454946,[A,Y+y+.061,z],[B,G+y+.061,z],.182,.033)
      f.box(wall,B,.214,z,.169,.628,.182)
      for(let j=0;j<=12;j++){
        const x=A+L*j/12
        f.box(0x4a5250,x,height(x)+.83,z,.049,.746,.049)
      }
      for(let r of [.794,1.117])f.beam(r>.95?0x242c2d:0x515858,[A,Y+r,z],[B,G+r,z],r>.95?.079:.038)
      const start=s>0?-1.641:A
      lock((B+start)/2,z,B-start+.008,.192)
      if(s>0)rail(f,0x3b4544,0,Y+y,z,3.362,.683,.65,false)
    }
    f.box(wall,-1.656,Y*.5+.392,Z-.375,.193,Y+1.074,3.616)
    f.box(0x737979,-1.656,Y+.954,Z-.375,.238,.081,3.649)
    lock(-1.659,Z-.417,.205,3.751)
    f.box(wall,A,1.781,.685,.211,3.812,1.405)
    lock(A,.68,.212,1.399)
    // Beneath the balcony stack, a dark aluminium service door with a
    // glazed transom, narrow canopy, threshold and card reader.
    // The original door leaf belonged to the static shell. Keep the card
    // reader, glazed transom, canopy and side jambs. The live frame and
    // pair of leaves are shared with the upper floor in floorPlans.
    const half=2.045*.5
    function surround(m,total,depth,offset,top){
      const side=total*.5-half
      for(const sign of [-1,1]){
        const x=sign*(half+side*.5)
        f.box(m,x,Y+top*.5,offset,side,top,depth)
        block(b,f,x,offset,side,depth,Y-.116,Y+top)
      }
      f.box(m,0,Y+(2.159+top)*.5,offset,2*half,top-2.159,depth)
    }
    surround(0xa8aaa5,pitch-.076,.405,.177,2.742)
    surround(ink,2.235,.159,.41,2.639)
    // A 101 mm return from the original landing onto the inner floor.
    f.box(stone,0,Y-.061,.091,2.043,.119,.573)
    f.box(0x596866,0,Y-.005,.025,2.031,.012,.046)
    f.box('glass',0,Y+2.378,.545,2.057,.353,.114)
    f.box(0x394648,1.244,Y+1.285,.452,.183,.314,.116)
    f.box(0x5f928c,1.244,Y+1.343,.52,.13,.102,.03)
    f.box(0xe6e5dd,0,Y+2.711,1.046,3.355,.146,2.112)
    f.box(0x40484b,0,Y+2.789,1.068,3.439,.071,2.179)
    f.box('lit',0,Y+2.636,1.337,1.127,.053,.222)
    block(b,f,0,.234,2.045,.744,Y+2.159,Y+2.642)
    const t=f.sub(B+1.698,.663,2.78,1.17)
    t.box(wall,0,1.32,0,2.831,2.641,1.18)
    t.box(0x80847e,0,.228,0,2.864,.478,1.207)
    t.box(0xe7e7e0,0,2.591,0,2.97,.183,1.371)
    t.box(0x434b4b,0,2.721,0,2.994,.082,1.393)
    lock(B+1.698,.663,2.895,1.269,2.797)
  }
  const rowHouses=yangming(map,kit,{detail,shell,window,entry,block,laneFlight,seedOf,stone,Frame,market:(...args)=>market(...args)})
  const sixth=sixthBuilding({kit,map,detail,global,finish,block})
  function ordinary(b){
    const f=dim(b),id=b.id||'',name=b.name||'',tag=(b.type+' '+name).toLowerCase();
    const dorm=/宿舍|公寓|宿楼|寝室|dorm|residence/.test(tag);
    const meal=/餐厅|食堂|餐饮|dining|canteen/.test(tag);
    const modern=/国际|青年/.test(tag)||id.startsWith('HD-')&&dorm;
    const old=id.startsWith('NS-')&&dorm,besideTrack=id.startsWith('NS-D');
    const tower=id==='NS-HIGH'||(!dorm&&b.floors>=10);
    const auxiliary=/附属|门卫|泵房|维修|配电|库房|车棚|设备|后勤|auxiliary|utility|service|ancillary/.test(tag)&&!meal;
    const simple=/城市|街区|周边|背景|city|context|urban/.test(tag);
    const seed=seedOf(id+name),n=clamp(b.floors||(auxiliary?2:5),1,32);
    // Apparent top and parapet registered to the inbound and aerial views.
    // Preserve the provisional storey count, scale the high block only.
    const unit=b.height?(b.height-.86)/n:id==='NS-HIGH'?3.458:meal?4.26:dorm?3.27:auxiliary?3.45:simple?3.1:3.86;
    const H=n*unit+(simple?.3:.49),w=f.w,d=f.d;
    const baseWall=tower?0x92918a:modern?0xe6e1d6:meal?'wall':besideTrack?0xe3e2db:old?0xe3dac6:dorm?[0xd8d3c6,0xe1dfd5,0xddd4c1,0xd1d1c7][floor(seed(36,3)*4)]:auxiliary?'concrete':
      (simple?[0xd0cec3,0xccb9a1,0xb8b5a9,0xc8c5bc]:[linen,'wall',0xcdc5b9,0xdcdad0])[floor(seed(1,0)*4)];
    const wall=(simple||auxiliary||!kit.mat('concrete')?.clone)?baseWall:residentialFinish(baseWall==='wall'?0xe5e1d9:baseWall);
    if(besideTrack){rowHouses(b,f,H,n,unit,wall);return H}
    const plant=(id==='NS-HIGH'||/^NS-HIGHBASE-[123]$/.test(id))&&roofCut(kit,b)
    const served=plant?.deck?.source==='retained-high-plant'
    // Keep the original distant roof in four bands, just below the
    // occupied local deck. Both share the exact open stair rectangle.
    if(served)plant.surface(f,roof,0,0,w,d,H-.008)
    const all=shell(b,wall,H,-.12,served?null:roof),front=facing(all,b.front?atan2(b.front[0],b.front[1]):b.id==='HX-ARENA'?-2.4:b.id==='NS-W6'?-PI*.5:0,1.35),nearRect=abs(area(clean(b.poly)))>w*d*.92;
    if(id==='NS-HIGH')b.collision=[b.poly]
    const sideWin=seed(0,3)>.58;
    for(const e of all){
      const l=e.w,isWide=l>max(15,w*.62),edgeInset=min(1.48,l*.12);
      if(l<1.2)continue;
      if(simple){
        if(l>4)for(let j=0;j<n;j++)e.box(0x647179,0,unit*(j+.53),.072,l-2,unit*.45,.17);
        continue;
      }
      if(b.profile==='wenlan'&&!isWide){westWing.dormEnd(e,H,n,wall);continue}
      e.box(0x777870,0,.225,.12,l,.5,.25);
      e.box(roof,0,H+.08,.06,l+.14,.37,.45);
      e.box(tower?0x6f6e6b:slab,0,H-.26,.15,l+.19,.26,.39);
      if(id==='NS-HIGH'&&!isWide){
        sixth.gable(b,e,H,n,e.s<-.7)
        continue
      }
      if(id==='NS-HIGH'&&isWide){
        highElevation(e,H,unit,n,e===front,seed)
        continue
      }
      if(id==='NS-HIGHBASE-1'&&isWide){
        podiumElevation(e,H,unit,n,e===front)
        continue
      }
      if(l<3.5||(!isWide&&dorm&&!sideWin&&l<16)){
        if(l>3.4){
          const u=l*.14;
          e.box(slab,u,H*.5,.12,.12,H,.24);
          for(let k=1;k<n;k++)e.box(glass,u+.64,unit*k,.14,.87,1.07,.12);
        }
        continue;
      }
      const bay=meal?4.18:dorm?3.61:tower?3.86:4.1;
      const count=tower&&isWide?20:max(1,round((l-2*edgeInset)/bay)),pitch=(l-2*edgeInset)/count;
      const facade=e===front&&l>8;
      // Upper study links arrive in the projecting balcony, beyond the
      // facade cut. Return the old screen at the edges of that deck only.
      const landings=dorm&&isWide&&e===front?e.balconyDoors(b,'wen'):null
      const bridgeEnd=id==='NS-WEN-2'?e.local(-86.898,1107.235):id==='NS-WEN-4'?e.local(-26.384,1126.233):null;
      if(dorm&&isWide){
        const base=old?0x938076:modern?0x606969:0x736b63
        e.box(base,0,.393,.173,l,.786,.29)
        e.box(0xe1dacc,0,unit+.08,.245,l,.278,.41)
        e.box(0x9e9486,0,unit-.073,.236,l,.057,.48)
        for(const k of [-1,1])e.box(slab,k*(l*.5-.89),H*.5,.23,.13,H,.17)
      }
      if(meal||tower||modern)for(let level=0;level<n;level++){
        const y=unit*(level+1);
        e.box(tower?0xa19791:white,0,y,.21,l+.1,meal?.56:modern?.42:.27,modern?.77:.54);
      }
      for(let j=0;j<count;j++){
        const u=(j+.5-count/2)*pitch;
        const core=(tower&&isWide&&(abs(u)<l*.075||abs(u)>l*.44))||
            (!tower&&!dorm&&!meal&&!auxiliary&&isWide&&count>=8&&j===floor(count*.29));
        if(core){
          e.box(ink,u,H*.5,.21,pitch,H,.51);
          if(tower&&isWide){
            e.box(0x3d4244,u,H+.517,.11,pitch,1.072,.57);
            e.box(0x626263,u,H+1.122,.151,pitch+.043,.124,.711);
            for(let n=1;n<=4;n++)e.box(0x272f31,u,H+.179*n,.436,pitch-.104,.064,.043);
          }
          e.box(steelGray,u-pitch/2,H*.5,.36,.12,H,.44);
        }else if(modern||tower||meal){
          const y0=facade&&abs(u-pitch*.5)<(meal?7.26:dorm?5.74:3.57)?unit:0;
          e.box(tower?0x85817f:white,u-pitch/2,(H+y0)*.5,tower?.436:.32,modern?.44:tower?.403:.29,H-y0,tower?.88:.56);
        }
        for(let k=0;k<n;k++){
          if(!k&&facade&&abs(u)-pitch*.38<(meal?4.31:dorm?2.68:3.22))continue;
          const floorY=k*unit,y=floorY+unit*.517;
          const lit=seed(j+round(e.x),k+round(e.z))<(dorm?.31:.14)?'lit':glass;
          const bal=dorm&&isWide&&(e===front||modern)&&k>0;
          const winW=core?pitch-.14:meal?pitch-.47:bal?pitch*.8:old?pitch*.58:tower?pitch*.66:modern?pitch-.61:pitch*.69;
          const winH=(core||meal)?.81*unit:bal?.76*unit:unit*(modern?.75:tower?.602:.54);
          const door=bal&&landings?.[k]?.[j]
          if(door)e.sidelights(door,u,winW,(x,W)=>window(e,x,y,W,winH,lit,slate,.104,1,false))
          else window(e,u,y,winW,winH,lit,tower?0x4f504a:slate,core?.54:.104,meal?3:2,!bal&&!core);
          if(tower&&!core){
            e.box(0x4c4944,u,y,.245,.127,winH,.146);
            e.box(0x665e56,u,y-winH*.5-.053,.299,winW+.267,.17,.42);
          }
          if(bal){
            const out=modern?.87:1.23;
            if(k===1&&bridgeEnd&&abs(bridgeEnd[1])<.25&&abs(bridgeEnd[0]-u)<pitch/2+1.71){
              const mid=bridgeEnd[0];
              for(const [a,z] of [[u-pitch/2,mid-1.71],[mid+1.71,u+pitch/2]]){
                if(z-a<.04)continue;
                const c=(a+z)/2,len=z-a;
                const plate=door?door.y+.004:floorY+.245
                e.box(white,c,plate-.125,out/2,len,.25,out);
                e.box(old?0xbab2a2:0xa5a59d,c,(plate+floorY+.95)*.5,out-.085,len,floorY+.968-plate,.115);
                if(door){
                  const t=mid>c?z-.037:a+.037
                  e.box(slate,t,floorY+.656,out*.5,.074,1.087,out-.026)
                  e.box(charcoal,t,floorY+1.169,out*.5,.089,.063,out+.017)
                }
                e.box(charcoal,c,floorY+.96,out-.071,len,.055,.108);
                e.box(charcoal,c,floorY+1.17,out-.073,len,.062,.07);
                for(const s of [-1,1])e.box(charcoal,c+s*(len-.046)/2,floorY+.67,out-.072,.046,1.035,.058);
              }
              continue;
            }
            const slabTop=door?door.y+.004:floorY+.245
            e.box(white,u,slabTop-.125,out/2,pitch+.045,.25,out);
            const screen=modern?0x738386:old?0xbab2a2:0xa5a59d
            const railTop=floorY+.95
            e.box(screen,u,(slabTop+railTop)*.5,out-.085,pitch-.035,railTop-slabTop+.016,.115);
            e.box(old?0x665147:charcoal,u,floorY+.96,out-.071,pitch-.06,.055,.108)
            e.box(0xbeb9af,u,floorY-.042,out*.94,pitch,.074,.16)
            detail(true);
            e.box(charcoal,u,floorY+1.17,out-.073,pitch,.062,.07);
            for(let i=-1;i<=1;i++)e.box(charcoal,u+i*pitch*.43,floorY+.67,out-.072,.046,1.035,.058);
            if(!modern){
              e.box(slab,u-pitch*.5,y,.46,.135,unit,.97)
              if(door){
                // Close both ends of each private balcony. At the canopy
                // keep the original bridge landing and its width unchanged.
                for(const s of [-1,1]){
                  if(s<0&&landings[k][j-1])continue
                  const t=u+s*pitch*.5
                  e.box(slate,t,floorY+.656,out*.5,.074,1.087,out-.026)
                  e.box(charcoal,t,floorY+1.169,out*.5,.089,.063,out+.017)
                }
              }
            }
            // Recessed balcony doors, daylight curtains and individual heat exchangers.
            const roll=seed(j+round(e.x),k+283)
            if(!door){
              e.box(0x404849,u,y,.227,.075,winH,.072)
              e.box(0x3e4645,u,y+winH*.31,.211,winW,.073,.085)
            }
            const available=door?(door.u>u?-1:1):roll<.37?1:-1
            if(roll<.73){
              const f=available
              const mat=roll<.18?0xaba596:roll<.33?0x786f65:roll<.52?0x7d878b:0x999a8a
              e.box(mat,u+f*winW*.35,y+.146,.18,winW*.223,winH*.81,.008)
              for(let c=-2;c<=2;c++)e.box(0x6b6a61,u+f*winW*.35+.091*c,y+.136,.19,.015,winH*.79,.012)
            }
            // A minority of balconies carry a drying bar, folded towels and a hanger.
            const fabric=seed(j+round(e.z),k+81);
            if(fabric<.28&&!modern){
              const tint=[0x647b85,0xc8b8aa,0x8d999b,0xb3b6af,0xa67d6f,0x6b7479][floor(roll*6)]
              const x=door?u+available*(pitch*.5-.424):u-pitch*(roll-.37)*.51
              e.box(0x9a9c97,u,floorY+2.44,out*.68,pitch-.29,.031,.048)
              for(const s of [-1,1]){
                e.box(0x8f9391,u+s*(pitch/2-.186),floorY+2.85,out*.68,.028,.842,.027)
                e.beam(0x706861,[x,floorY+2.397,out*.68],[x+s*.203,floorY+2.224,out*.68],.016,.016)
              }
              const hem=floorY+1.45+.076*roll
              for(let c=0;c<8;c++){
                let a=x-.221+.055*c,h=2.238-(hem-floorY)+sin(c)*.019
                e.box(tint,a,hem+h*.5,out*.68+.033*cos(c*1.72),.061,h,.064)
              }
              if(roll>.52&&(!door||abs(u-available*pitch*.31-door.u)>.79)){
                const towel=door?u-available*pitch*.31:u+pitch*.218
                e.box(0xc6baa6,towel,floorY+1.845,out*.687,.534,1.218,.051)
                for(let s of [1,2])e.box(0x969898,towel,floorY+1.275+.041*s,out*.687+.031,.534,.017,.014)
              }
            }
            if(roll<.65&&!modern){
              const side=door?u+available*(pitch*.5-.535):u-pitch*.344
              e.box(0xd1cec0,side,floorY+1.37,.52,.682,.53,.424)
              e.box(0x646663,side,floorY+1.38,.74,.57,.39,.021)
              e.box(metal,side,floorY+1.083,.48,.749,.063,.62)
              for(let q=-2;q<3;q++)e.box(slab,side,floorY+1.38+q*.066,.756,.548,.029,.028)
            }
            detail(false);
          }
          // Condenser and louvred grille only on selected dorm / lab elevations.
          if(!meal&&!core&&k>0&&(tower||dorm||!auxiliary&&seed(j,k)<.3)&&
              (tower||dorm&&!bal||seed(j,k)<.31)){
            detail(true);
            const x=door?u+(door.u>u?-1:1)*(pitch*.5-.564):u+pitch*.34,acY=floorY+.7,oz=bal?.45:.26;
            e.box(linen,x,acY,oz,.76,.52,.45);
            e.box(0x575e5e,x-.073,acY,oz+.235,.49,.38,.036);
            // Thin horizontal louvres and the service panel stay in the near LOD.
            for(let r=-3;r<=3;r++)e.box(0xb7b9b2,x-.073,acY+r*.05,oz+.263,.49,.019,.022)
            e.box(0x788180,x+.274,acY+.113,oz+.229,.109,.044,.018)
            for(const c of [-.245,.245])e.box(0x585c5a,x+c,acY-.372,oz-.046,.059,.111,.486)
            e.box(slate,x,acY-.31,oz,.88,.069,.52);
            detail(false);
          }
        }
      }
      if(modern||tower||meal)e.box(tower?0x91908b:white,l/2-edgeInset,H*.5,.32,modern?.44:.29,H,.56);
      if(!auxiliary&&l>8) {
        detail(true);
        for(const i of [-1,1])e.box(0x958d7d,(l*.5-.56)*i,H*.49,.148,.084,H*.98,.093);
        detail(false);
      }
    }
    if(simple)return H;
    if(front&&front.w>5&&!notFirst(b))entry(front,b,meal?8:dorm?4.8:6,unit-.32,meal?3.62:2.35,modern);
    if(b.profile==='wenlan'||b.profile==='slopeHouse'){westWing.wenlan(b,f,H);return H}
    if(nearRect&&w>10&&d>5.5){
      if(tower){
        // IEC8 and the view from the inbound lanes show two open rooftop
        // screens, separated by the darker central bay of the high block.
        const run=(w-2.96)*.4,span=run/8;
        for(const side of [-1,1])for(const k of [-1,1]){
          const u=side*span*5,v=(d*.5-.214)*k;
          f.box(0x686665,u,H+4.692,v,run+.736,.687,.984);
          f.box(0x8a8884,u,H+5.045,v,run+.847,.105,1.053);
          for(let j=-4;j<=4;j++){
            const x=u+span*j;
            f.box(0x797671,x,H+2.177,v,abs(j)===4?.706:.465,4.774,.934);
            f.box(0x5f584e,x,H+.535,v,abs(j)===4?.837:.534,1.285,1.171);
          }
          f.box(0x6b645c,u,H+.51,v,run+.702,1.049,.891);
          for(let i of [-4,4]){
            const t=u+span*i;
            f.box(0x736e67,t,H+4.699,v*.738,.612,.639,d*.268);
            f.box(0x736f6b,t,H+2.211,v*.49,.61,4.769,.84);
          }
        }
      }
      if(!auxiliary&&n>2){
        if(served){
          const x=-w*.235,g=plant.deck.links[0]
          plantWalls(f,wall,x,.48,4.8,3.67,H,H+2.16,'+z',g.w,g.h)
          // Two recessed ventilation grilles in the side cladding. The
          // visible filter stays outside the service and door clearances.
          detail(true)
          for(const side of [-1,1]){
            const u=x+side*2.4
            f.box(0x525c60,u+side*.023,H+1.311,.438,.046,.804,1.574)
            for(const v of [-1,1]){
              f.box(0x9da09e,u+side*.051,H+1.311,.438+.772*v,.054,.818,.047)
              f.box(0x9da09e,u+side*.051,H+1.311+.395*v,.438,.056,.041,1.574)
            }
            for(let z=-3;z<=3;z++)f.box(0x838d8d,u+side*.06,H+1.311+.101*z,.438,.091,.041,1.49)
          }
          detail(false)
        }else f.box(wall,-w*.235,H+1.08,.48,4.8,2.26,3.67);
        if(served){
          // Folded metal coping remains outside. A continuous fibre-cement
          // soffit replaces the lowest 24 mm without lowering the clear height.
          const x=-w*.235
          f.box(metal,x,H+2.272,.48,5.1,.176,4)
          f.box(0xd7d7d1,x,H+2.172,.48,5.1,.024,4)
          detail(true)
          for(const t of [-1,1])f.box(0xaaa99f,x+1.425*t,H+2.157,.48,.014,.006,3.37)
          detail(false)
        }else f.box(metal,-w*.235,H+2.26,.48,5.1,.2,4);
        detail(true);
        for(let j=0;j<(meal||tower?4:2);j++)duct(f,clamp(w*.18+(j-1.5)*2.68,-w/2+1.2,w/2-1.2),H,0);
        detail(false);
      }
    }
    return H;
  }


  function eastGate(b){
    const f=dim(b,'long',PI/2),W=f.w,D=f.d;
    b.collision=[f.rect(0,0,W,D)];
    f.box(stone,0,1.05,0,W,2.1,D);
    f.box(white,0,1.1,D/2,W-.38,1.83,.082);
    f.box(slab,0,2.12,0,W+.12,.092,D+.14);
    for(const s of [-1,1])f.box(white,s*W*.325,2.34,0,.68,.53,D*.66);
    f.box(roof,0,2.34,0,W*.59,.43,D*.53);
    f.box(white,.46,2.65,.1,W*.72,.41,D*.75);
    f.box(porcelain,.46,2.89,.1,W*.735,.104,D*.77);
    f.sign('绍 兴 大 学',W*.082,1.16,D*.5+.075,W*.544,1.55,'#911d26',null);
    const q=f.sub(-W*.269,D*.5+.076,1,1,0);
    // Name seal is typographic, avoiding distribution of the school's artwork.
    for(let j=0;j<24;j++){
      const a=j*T/24,c=(j+1)*T/24;
      q.beam(seal,[.632*cos(a),1.15+.632*sin(a),0],[.632*cos(c),1.15+.632*sin(c),0],.036,.036);
    }
    q.sign('绍',0,1.15,.007,1.01,1.24,'#8c1f25',null);
    f.box(0x86837b,0,.11,D*.5+.33,W-.41,.22,.66);
    // Six inset planters and the lower border share the east court in yards.js.
  }
  const warmStone=finish('concrete','南山浅米色外墙',3.8,`
    float sxStreak=sin(dot(sxP.xz,vec2(14.71,-8.1)))+.51*cos(dot(sxP.xz,vec2(36.9,51.2)));
    float sxMarks=(.055*max(0.,sxStreak)+.036)*smoothstep(.38,1.,fract(sxP.y/3.48+.11));
    diffuseColor.rgb=mix(vec3(.714,.691,.628),diffuseColor.rgb,.094)*(1.-sxMarks);
  `,0xf0e8d9)
  // The long curved teaching wings and the perforated lintel are concentric.
  // Blender supplies the forecourt, the stone, and the powder-coated lettering
  // on the two faces. Shared coordinates also drive the playable approaches.
  // Clear, two-sided volumes. The return wall or the rear facade is
  // visible around the furniture from either side of these spaces.
  let displayPaint
  function setDisplay(value){
    if(!value){kit.paint?.(null);return}
    displayPaint??=indoorFinish(kit,'连廊与前厅',`
     float lift=mix(.315,1.013,sxNight);
     vec3 bounced=diffuseColor.rgb*vec3(1.,.816,.651);
     outgoingLight=outgoingLight*(1.-.13*sxNight)+bounced*lift;
    `)
    kit.paint?.(displayPaint)
  }
  function artLink(f,gap,d){
    setDisplay(true)
    const w=gap-.031,low=4.936,high=8.34,mid=-d*.249
    f.box(0xabb0a8,0,low-.067,mid,w,.12,.435*d)
    f.box(0xefe9d9,0,high,mid,w,.094,.464*d)
    for(let i=-6;i<=6;i++){
      const u=i*w/13
      f.box(0x625448,u,6.696,-d*.471,.061,3.504,.137)
      f.box(0x795341,u,high-.079,mid,.097,.14,.416*d)
    }
    f.box(0x655145,0,6.367,-d*.47,w,.076,.185)
    for(const side of [-1,1]){
      const x=side*3.618
      f.box(0xe2d7bf,x,5.467,-2.924,1.783,1.067,.811)
      f.box(0x905842,x,5.967,-2.924,1.816,.111,.843)
      f.box(0x42392c,x,5.061,-2.924,1.798,.235,.826)
      // Three stoneware profiles share a plinth, inspired by celadon.
      for(let i=-1;i<=1;i++){
        const u=x+.531*i,v=-2.911+.097*i,r=[.184,.237,.158][i+1],h=[.449,.652,.514][i+1]
        const glaze=[0x496c65,0xb8bf9b,0x7c8274][i+1]
        f.cyl(glaze,u,6.024+.262*h,v,r,r*.53,h*.524,18)
        f.cyl(glaze,u,6.024+.691*h,v,r*.38,r,h*.334,18)
        f.cyl(glaze,u,6.024+.92*h,v,r*.413,r*.358,.174*h,16)
        f.cyl(0x373527,u,6.027+1.009*h,v,r*.327,r*.32,.012,16)
      }
      const px=side*1.914
      f.box(0x79533d,px,6.38,-4.79,1.305,2.908,.152)
      for(const k of [-1,1]){
        const v=-4.79+k*.101
        f.box(0xe1d4b0,px,6.48,v,1.168,2.365,.051)
        f.box(0x576358,px,6.53,v+k*.038,.89,1.704,.021)
        for(let j=0;j<13;j++){
          const h=.13+.267*(1+sin(j*.426+side))+.18*cos(j*.897-side)
          f.box(0xbbbea5,px+(j-6)*.064,5.713+h*.5,v+k*.055,.066,h,.017)
        }
        f.box(0xb45032,px+.226*side,7.073,v+k*.073,.197,.197,.024)
      }
      for(let i=0;i<2;i++){
        const z=-1.616-i*3.831
        f.box(tube(kit),side*2.492,8.103,z,4.543,.059,.09)
        f.box(0x504b44,side*2.493,8.183,z,4.593,.099,.126)
      }
      f.box(0x6f5941,side*.772,5.143,-2.461,.14,.422,.64)
    }
    f.box(0xbf8a61,0,5.396,-2.461,1.957,.114,.614)
    f.box(0x86876b,0,5.483,-2.461,1.892,.093,.516)
    setDisplay(false)
  }
  function curvedLobby(f,served=false){
    setDisplay(true)
    const ink=0x2c3535
    f.box(0xddc5a3,0,2.062,.157,served?2.11:4.227,2.728,.115)
    const half=served?5:10
    for(let i=-half;i<=half;i++)f.box(0x836552,i*.196,2.055,.216,.053,2.734,.072)
    f.box(0x464c44,-.067,2.554,.287,1.59,.884,.104)
    for(let j=0;j<3;j++){
      f.box(0xdacebe,-.553+.483*j,2.559,.347,.419,.642,.016)
      f.box(0x938470,-.553+.483*j,2.669,.362,.318,.312,.018)
    }
    f.box(0x5e5145,0,.989,1.043,1.651,.657,.793)
    f.box(0xc0a47a,0,.956,1.382,1.573,.574,.043)
    f.box(0xe8e2d7,0,1.413,1.027,1.832,.079,.74)
    f.box(ink,-.278,1.582,.975,.113,.241,.089)
    f.box(ink,-.278,1.751,.909,.534,.316,.082)
    f.box(0x698590,-.278,1.756,.956,.472,.281,.028)
    f.box(ink,-.287,1.463,1.204,.42,.031,.127)
    for(const k of [-1,1]){
      f.cyl(0xdacbae,k*1.38,.91,.924,.291,.18,.496,12)
      if(!served){
        f.cyl(0x455943,k*1.38,1.447,.924,.278,.158,.627,9)
        f.cyl(0x698058,k*1.38,1.934,.924,.016,.287,.441,9)
      }
      f.cyl(tube(kit),k*.781,3.385,1.109,.153,.139,.053,14)
    }
    setDisplay(false)
  }
  function southGate(b){
    const f=new Frame({x:158.5,z:422.5,a:PI*.75});
    b.collision=[];
    // Centrelines on the 2026 nameplate, return windows and pillars.
    const gap=Math.asin(30.96/54.5),step=gap*2/7;
    const point=(a,d=0)=>[(54.5+d)*sin(a),12.2-(53.75+d)*cos(a)];
    function segment(l,r){
      const [x,z]=point(l),[y,v]=point(r);
      return f.sub((x+y)/2,(z+v)/2,hypot(y-x,v-z),13.62,atan2(z-v,y-x));
    }
    // The street and courtyard see opposite radii of a continuous
    // plaster fascia (I67–I69). Allow for runoff below joints and cap.
    const chalk=finish('concrete','南山浅米色外墙',3.671,`
      vec2 ngP=vec2(581.-sxP.x-sxP.z,264.+sxP.x-sxP.z)*.70710678;
      vec2 ngRadius=vec2(ngP.x,12.2-ngP.y);
      float ngAlong=atan(ngRadius.x,ngRadius.y)*54.;
      float ngBehind=step(54.,length(ngRadius));
      float ngY=sxP.y;
      float ngFlute=.49*sin(ngAlong*30.1)+.35*cos(ngAlong*12.28)+.16*cos(ngAlong*80.);
      float ngDust=smoothstep(.0,.73,ngFlute+.2*sin(ngY*19.+ngAlong*2.1))*.092;
      float ngWeather=max(0.,1.-abs(ngY-15.13)*.713)*ngBehind;
      float ngSeepage=1.-smoothstep(.013,.106,abs(ngAlong+11.727));
      float ngDown=1.-smoothstep(.1,.84,abs(ngY-14.701));
      float ngWire=1.-smoothstep(.006,.014+fwidth(ngY),abs(ngY-14.82));
      float ngA=1.-.049*max(0.,(1.-abs(ngY-11.121)))*
         smoothstep(.0,.82,ngFlute)-ngDust*ngWeather-.038*ngWire;
      ngA-=.42*ngBehind*ngDown*ngSeepage;
      ngA-=smoothstep(18.25,19.58,ngY)*ngDust*.6;
      ngA-=.128*(1.-smoothstep(.1,.87,ngY));
      diffuseColor.rgb=mix(vec3(.708,.701,.668),diffuseColor.rgb,.116)*ngA;
    `,0xe8e7e2);
    // Subdivide each span before sweeping the rail and its fascia. Use
    // the same angular stations for both faces so no wedge is left open.
    const radial=(a,y,t)=>[(54.5-t)*sin(a),y,12.2-(53.75-t)*cos(a)];
    function frieze(m,start,end,t1,t2,y0,y1,count){
      for(let k=0;k<count;k++){
        const l=mix(start,end,k/count),r=mix(start,end,(k+1)/count);
        const a=(l+r)/2;
        for(const sign of [-1,1]){
          const t=sign>0?t2:t1,y=sign>0?y1:y0;
          f.face(m,[radial(l,y0,t),radial(r,y0,t),radial(r,y1,t),radial(l,y1,t)],[-sign*sin(a),0,sign*cos(a)]);
          f.face(m,[radial(l,y,t1),radial(r,y,t1),radial(r,y,t2),radial(l,y,t2)],[0,sign,0]);
        }
      }
      for(const t of [start,end]){
        const sign=t===end?1:-1;
        f.face(m,[radial(t,y0,t1),radial(t,y1,t1),radial(t,y1,t2),radial(t,y0,t2)],[sign*cos(t),0,sign*sin(t)]);
      }
    }
    for(const k of [-1,1]){
      const u=k*5.865,a=2.5*step;
      frieze(chalk,-gap,gap,u-.371,u+.371,10.51,11.241,63);
      frieze(0xbfbdb6,-gap,gap,u-.335,u+.335,10.47,10.51,63);
      frieze(0xc7c1b3,-gap,gap,u-.304,u+.304,13.636,14.579,63);
      frieze(chalk,-gap,gap,u-.376,u+.376,14.513,14.81,63);
      frieze(chalk,-a,a,u-.376,u+.376,14.81,19.559,45);
      frieze(0xd6d5cf,-a,a,u-.406,u+.406,19.559,19.632,45);
      // The thin rooftop conductor is visible against the sky.
      detail(true);
      frieze(0x86877f,-a,a,u-.146,u-.104,19.792,19.827,45);
      for(let j=-15;j<=15;j++){
        const [x,y,z]=radial(a*j/15,19.698,u-.122);
        f.cyl(0x7a7a76,x,y,z,.018,.021,.209,6);
      }
      detail(false);
    }
    // Small ceiling-mounted fixture at the curved parapet, above 修德.
    const crown=f.sub(...point(step*.536,6.238),0,0,-step*.536);
    crown.box(0xb1afa5,0,19.431,-.176,.073,.071,.36);
    crown.box(0xcccac0,0,19.354,-.326,.227,.117,.17);
    crown.cyl(0x333438,0,19.243,-.326,.101,.077,.139,10);
    crown.cyl(0x242527,0,19.17,-.326,.062,.044,.052,10);
    function well(s,y,depth){
      const x=s.w/2,r=3.159,sz=48;
      // Project each radial segment onto the rectangular rim. Four additional
      // corner rays preserve the entire roof, including the mitred outer edge.
      const a=Math.atan2(depth,x),angles=Array.from({length:sz},(_,i)=>i*T/sz);
      angles.push(a,PI-a,PI+a,T-a);angles.sort((a,b)=>a-b);
      function ray(theta){
        const u=cos(theta),v=sin(theta);
        const edge=1/max(abs(u)/x,abs(v)/depth);
        return [[u*r,v*r],[u*edge*(1-v*edge/54.5),v*edge]];
      }
      for(let i=0;i<angles.length;i++){
        const [[x,z],[a,c]]=ray(angles[i]),[[u,v],[l,k]]=ray(angles[(i+1)%angles.length]);
        for(const d of [-1,1]){
          const h=y+d*.137;
          s.face(d===1?slab:warmStone,[[x,h,z],[a,h,c],[l,h,k],[u,h,v]],[0,d,0]);
        }
        s.face(warmStone,[[x,y+.203,z],[x,y-.233,z],[u,y-.233,v],[u,y+.203,v]],[-x,0,-z]);
        s.face(warmStone,[[x,y-.235,z],[x*1.045,y-.235,z*1.045],[u*1.045,y-.235,v*1.045],[u,y-.235,v]],[0,-1,0]);
        s.face(0xbbbaae,[[x,y+.206,z],[x*1.04,y+.206,z*1.04],[u*1.04,y+.206,v*1.04],[u,y+.206,v]],[0,1,0]);
      }
      s.box(0xb6b4a7,0,y-.176,0,r*2+.087,.26,.14);
      s.box(0xb6b4a7,0,y-.179,0,.137,.259,r*2+.084);
      s.cyl(0x665f53,0,y-.335,0,.184,.177,.107,16);
      s.cyl(0xffedbf,0,y-.403,0,.137,.122,.044,16);
    }
    for(let j=-3;j<=3;j++){
      const p=(j-.5)*step,q=p+step,s=segment(p,q),full=abs(j)<3;
      const H=full?19.63:14.82;
      well(s,13.996,5.85);
      for(const k of [-1,1]){
        const W=s.w*(1-k*.109);
        s.box(0xadada6,0,14.198,k*5.421,W,.129,.184);
        s.box(0xdcd9d2,0,13.811,k*4.089,W*(k>0?1.045:.969),.27,.242);
        s.box(0xbdbcaf,0,13.712,k*5.463,W,.111,.217);
      }
      const [x,z]=point(q),rib=f.sub(x,z,0,0,-q);
      if(j<3){
        for(const k of [-1,1]){
          rib.box(chalk,0,7.392,k*5.334,.625,14.784,1.788);
          block(b,rib,0,k*5.334,.635,1.798,0,14.79);
          // Local footage V13 shows short black protectors folded around
          // each outer corner, with four yellow reflective diagonals.
          detail(true);
          for(let side of [-1,1])for(let edge of [-1,1]){
            const v=k*5.334+edge*.894;
            rib.box(0x252627,side*.279,.539,v+edge*.008,.094,.987,.018);
            rib.box(0x252627,side*.321,.539,v-edge*.036,.019,.987,.109);
            for(let n=0;n<4;n++){
              const y=.126+n*.229;
              const x=side*.324;
              rib.face(0xe7bd66,[[x,y,v+edge*.021],[side*.233,y+.073,v+edge*.021],[side*.233,y+.187,v+edge*.021],[x,y+.114,v+edge*.021]],[0,0,edge]);
              rib.face(0xe7bd66,[[side*.334,y,v+edge*.018],[side*.334,y+.083,v-edge*.085],[side*.334,y+.197,v-edge*.085],[side*.334,y+.114,v+edge*.018]],[side,0,0]);
            }
            rib.box(0xf1dd96,side*.207,1.628,k*5.334+edge*.899,.064,.059,.014);
          }
          for(let y of [2.16,4.24,6.33,8.47])rib.box(0xc6c6be,0,y,k*5.334,.631,.013,1.792);
          detail(false);
        }
        rib.box(chalk,0,12.641,0,.621,4.203,11.922);
        if(full||j===-3)rib.box(chalk,0,17.047,0,.358,5.008,11.911);
      }
      block(b,s,0,0,s.w+.03,12.32,10.495,H);
    }
    for(const side of [-1,1]){
      const angle=side*(gap+.051),p=point(angle),tower=f.sub(...p,5.42,13.71,-angle);
      tower.box(chalk,0,11.552,0,5.42,23.104,13.708);
      tower.box(roof,0,23.169,0,5.52,.137,13.774);
      const u=side*1.38;
      for(const k of [-1,1]){
        kit.roomFace?.(tower.a+(k<0?PI:0))
        tower.box(glass,u,9.517,k*6.984,1.25,16.832,.31);
        kit.roomFace?.(null)
        tower.box(bronze,u,18.015,k*6.943,1.422,.188,.46);
        for(let a of [-1,1])tower.box(white,u+a*.635,9.579,k*7.115,.122,16.761,.23);
        for(let i=1;i<=5;i++)tower.box(0xa49a89,u,1.34+i*2.82,k*7.153,1.26,.116,.11);
      }
      function disc(t,m,u,y,v,r){
        for(let i=0;i<30;i++){
          const a=T*i/30,b=T*(i+1)/30;
          t.face(m,[[u,y,v],[u+r*cos(a),y+r*sin(a),v],[u+r*cos(b),y+r*sin(b),v]],[0,0,1]);
        }
      }
      if(side>0){
        const id=-.728;
        tower.box(0x343d44,id,7.892,6.931,.973,.907,.175);
        disc(tower,0xf0f0e6,id,7.892,7.025,.822);
        disc(tower,0x192e47,id,7.892,7.046,.753);
        tower.sign('1',id,7.917,7.073,.827,.945,'#fffdfa',null);
      }
      for(let x of [.453,1.661])tower.box(0x4d504d,side*x,22.945,6.918,.092,.563,.179);
      tower.box(0x4d504f,0,23.171,5.881,4.619,.029,.043);
      block(b,tower,0,0,5.42,13.7,0,23.239);
      // One semicircular bay in each terminal opening, both facing the
      // centre aisle. V20 shows the red fascia only on the rear view's left.
      const J=point(side*step*3),arc=f.sub(...J,0,0,-side*step*3);
      const frame=arc.sub(-side*1.648,.528,6.22,3.11,-side*PI/2);
      const coloured=side===1,base=coloured?0x932e3a:0xc6bfb4;
      const gatePlan=kit.floorPlans?.buildings?.find(l=>l.id===b.id)
      if(gatePlan?.entrances.some(e=>e.gateLeaf===side)){
        occupiedGate(frame,gatePlan,side,{kit,chalk,slab,base,white,detail,display:setDisplay,lobby:curvedLobby})
      }else{
        frame.box(chalk,0,1.952,-2.376,6.013,3.904,4.743);
        frame.box(0x85847d,0,3.934,-2.393,6.127,.118,4.9);
        frame.box(0xcac8be,0,12.562,-4.429,11.56,4.53,3.488);
        for(let s of [-1,1])frame.box(0xcac8be,4.354*s,4.11,-1.517,.258,.947,3.652);
        frame.box(chalk,0,4.003,-5.668,11.728,8.006,1.87);
        block(b,frame,0,-2.376,6.013,4.743,0,3.956);
        block(b,frame,0,-5.668,11.728,1.87,0,8.02);
        for(const s of [-1,1]){
          // Recessed glazing on the two flanks below the return terrace.
          const r=frame.sub(3.009*s,-2.618,0,0,s*PI/2);
          r.box(glass,0,1.483,0,3.934,2.893,.114);
          r.box(0x2f3334,0,2.43,.078,3.937,.083,.061);
          r.box(0x353637,0,.176,.078,3.936,.187,.066);
          for(let j=-2;j<=2;j++)r.box(0x484846,j*.972,1.482,.083,.055,2.896,.084);
          r.box(0xc5c2b8,s*.495,1.194,.153,.051,.523,.064);
          frame.box(slab,4.451*s,3.51,-2.207,2.961,.259,5.32);
          frame.box(0xcec9bd,4.451*s,4.081,.365,2.963,.972,.213);
          block(b,frame,4.451*s,-2.207,2.961,5.32,3.383,4.62);
          frame.box(0xbcb6a9,4.421*s,.216,-4.583,2.736,.282,.409);
        }
        frame.cyl(0xb7b2a6,0,.506,0,3.044,3.044,1.011,48);
        frame.cyl(0x8c877d,0,.166,0,3.061,3.061,.205,48);
        frame.cyl(0xc4bfb4,0,1.028,0,3.097,3.097,.092,48);
        frame.cyl(glazing(kit),0,2.239,0,3.016,3.016,2.365,48);
        curvedLobby(frame);
        frame.cyl(0xb6b2a7,0,3.482,0,3.076,3.076,.197,48);
        frame.cyl(0x898780,0,3.749,0,3.08,3.08,.431,48);
        // The fascia wraps the curved parapet only. The terrace floor,
        // including the return at the two windows, remains grey.
        for(let j=0;j<24;j++){
          const a=(j-11.5)*PI/24,h=frame.sub(3.096*sin(a),3.096*cos(a),0,0,a);
          h.box(base,0,4.054,0,.421,1.176,.124);
          h.box(coloured?0xa6575a:white,0,4.648,0,.431,.068,.168);
        }
        frame.cyl(0x83827c,0,3.998,0,3.059,3.059,.046,48);
        frame.cyl(coloured?0xb35f5e:0xc3beb2,0,3.518,0,3.174,3.174,.078,48);
        frame.cyl(0xbfb6a6,0,3.447,0,3.162,3.162,.053,48);
        frame.obstacle(0,0,3.014,4.664,0);
        for(let i=0;i<=16;i++){
          const a=(i-8)*PI/16;
          const local=frame.sub(3.011*sin(a),3.011*cos(a),0,0,a);
          local.box(0x454544,0,2.236,0,.048,2.36,.105);
          if(i===16)continue;
          const v=frame.sub(0,0,0,0,a+PI/32);
          v.box(0x343837,0,2.856,3.006,.62,.058,.061);
          v.box(0x6c6059,0,4.057,3.149,.013,1.053,.017);
          if(coloured||i<4||i>11){
            detail(true);
            for(let m=0;m<6;m++){
              const a0=a+PI/16*(m+.52)/6,fold=2.778+(m%2)*.036;
              const pleat=frame.sub(0,0,0,0,a0);
              pleat.box(m%2?0xd3d1c6:0xaba99e,0,2.273,fold,.113,2.284,.051,.554*(m%2?1:-1));
            }
            detail(false);
          }
        }
        // A second-storey window set well behind the parapet.
        frame.box(chalk,0,7.192,-4.61,11.632,6.721,2.532);
        frame.box(0xdad9d1,0,6.379,-3.27,3.512,2.103,.176);
        frame.box(glass,0,6.375,-3.174,3.221,1.879,.101);
        frame.box(0x7c7c76,0,6.868,-3.074,3.258,.06,.079);
        for(let i of [-1,1])frame.box(0x89867c,i*.533,6.375,-3.086,.091,1.888,.064);
        frame.box(0xbeb9ac,0,5.393,-3.068,3.521,.132,.471);
        frame.box(glass,.137,9.116,-3.235,4.967,2.326,.311);
        frame.box(steelGray,.137,9.116,-3.06,.091,2.315,.135);
        frame.box(0xaaa698,.137,7.953,-3.078,5.084,.152,.934);
      }
      // Splayed, radially mitred walls. Avoid the rectangular wedge overlap
      // that used to conceal the glazing on the most strongly curved sections.
      const num=12;
      for(let j=0;j<num;j++){
        const l=side*mix(gap+.093,PI/2,j/num),r=side*mix(gap+.093,PI/2,(j+1)/num);
        const s=segment(min(l,r),max(l,r)),H=17.92;
        const perimeter=[point(l,-6.83),point(r,-6.83),point(r,6.83),point(l,6.83)];
        b.collision.push({poly:perimeter.map(([u,v])=>f.p(u,v)),ymin:0,ymax:H+.55});
        f.surface(roof,perimeter,H+.183);
        if(j===num-1||j===0){
          const a=j===0?l:r,[x,z]=point(a),end=f.sub(x,z,0,0,-a);
          end.box(warmStone,0,H/2,0,.31,H,13.74);
          if(j===num-1){
            end.box(0xd9d5cc,side*.122,H/2,0,.157,H,13.763);
            // Recessed large blind opening and narrow vertical pane in the
            // wing returns. The joint line below them has a local rain stain.
            end.box(0x827869,side*.234,15.699,-3.42,.128,2.34,3.931)
            end.box(0x615c51,side*.304,15.699,-5.338,.058,2.34,.18)
            end.box(0xaea28c,side*.312,14.581,-3.44,.068,.144,3.923)
            end.box(glass,side*.239,15.7,.016,.152,2.347,1.926)
            end.box(steelGray,side*.329,15.7,.031,.084,2.381,.134)
            end.box(warmStone,side*.323,15.68,-1.199,.14,2.619,.513)
            end.box(0x504c42,side*.257,15.616,6.057,.163,3.888,1.021)
            end.box(0x5c574e,side*.256,7.576,6.057,.162,11.169,1.023)
            end.box(0xc3bdb0,side*.281,14.061,-3.41,.187,.158,4.559)
            for(let i=0;i<21;i++){
              const l=.442+hash(i,19)**3*2.103
              end.box(i%3===0?0xbeb5a5:0xcec7b7,side*.215,14.015-l*.5,-5.44+.211*i,.026,l,.024+.046*hash(i,12))
            }
            end.box(steelGray,side*.241,3.354,-3.064,.291,6.702,5.756);
          }
        }
        if(j%3===1){
          s.box(steelGray,0,H+.48,-2.7,1.61,.708,1.37);
          s.box(slab,0,H+.864,-2.7,1.75,.113,1.526);
        }
        for(let k of [-1,1]){
          const W=s.w*(1-k*.125),v=k*6.843;
          s.box(warmStone,0,H*.5,v-k*.327,W+.167,H,.595);
          s.box(warmStone,0,H+.272,v,W+.117,.563,.274);
          s.box(0xbdb8ae,-W*.5,9.151,v+.285*k,.557,18.151,.639);
          s.box(slab,0,H+.584,v,W+.12,.084,.346);
          s.box(white,-W*.5,8.937,v+.077*k,.44,H,.427);
          if(k===1&&j===0){
            // Recessed strip of dark stair glazing immediately beside the tower.
            s.box(0x343b40,0,9.136,v+.093,W+.131,17.745,.229);
            for(let i=0;i<5;i++){
              const y=1.814+i*3.48;
              kit.roomFace?.(s.a);
              s.box(glass,0,y,v+.248,W-.217,3.128,.092);
              kit.roomFace?.(null);
              s.box(0x696965,0,y+1.638,v+.274,W+.067,.223,.487);
              for(let u of [-.25,0,.25])s.box(0x383a38,u*W,y,v+.309,.074,3.193,.106);
              s.box(0x404242,0,y+.716,v+.318,W-.098,.076,.109);
            }
            continue;
          }
          if(k===1&&side===1&&j>=2){
            // The dark face in V20 is a raised panel across the second
            // floor. Reproduce the campus identifier without event text.
            const t=v+.878;
            s.box(0x142a2b,0,5.797,t,W+.058,1.939,.186);
            s.box(0x263736,0,6.773,t,W+.083,.074,.269);
            s.box(0x263736,0,4.833,t,W+.083,.074,.269);
            for(let sign of [-1,1])s.box(steelGray,sign*W*.381,5.792,v+.485,.082,.087,.69);
            if(j===3){
              disc(s,0xe0d7c0,.599,5.792,t+.104,.624);
              disc(s,0x853437,.599,5.792,t+.114,.47);
              disc(s,0xd8d1b8,.599,5.792,t+.121,.399);
              s.sign('绍',.599,5.797,t+.14,.538,.574,'#7b3031',null);
            }
            if(j>=4&&j<=8){
              const word=['绍兴','大学','南山','校区',''][j-4];
              if(word)for(let c=0;c<word.length;c++)
                s.sign(word[c],(c-.5)*W*.5,5.798,t+.115,.887,.928,'#b6b59f',null);
            }
          }
          for(let floor=0;floor<5;floor++){
            let y=floor*3.48;
            kit.roomFace?.(s.a+(k<0?PI:0))
            s.box(floor>0&&hash(j,floor+side)<.1?'lit':glass,0,1.859+y,v+.041*k,W-.44,2.349,.146);
            kit.roomFace?.(null)
            // Recessed paired openings, ventilator panel and drop shadow.
            s.box(warmStone,0,1.923+y,v+.254*k,.245,2.283,.416);
            s.box(0x918e85,0,2.996+y,v+.351*k,W-.365,.09,.364);
            if(floor>0&&k===1)s.box(0xbcb7a9,side*W*.277,1.143+y,v+.139,.116,2.274,.185);
            s.box(warmStone,0,.423+y,v+.119*k,W-.312,.664,.383);
            s.box(0xa69f8f,0,.778+y,v+.242*k,W-.317,.106,.399);
            s.box(0xb7ad9b,0,3.113+y,v+.137*k,W-.321,.175,.328);
            detail(true);
            for(let a of [-.22,0,.22])s.box(slate,a*W,1.892+y,v+.161*k,.065,2.484,.119);
            s.box(metal,0,2.346+y,v+.157*k,W-.447,.082,.114);
            s.box(0xd3cabc,0,1.321+y,v+.197*k,W-.452,.061,.088);
            if(floor>0&&(j+floor)%3!==1){
              let u=side*W*.254;
              s.box(0xc2c2b8,u,1.055+y,v+.479*k,.878,.556,.426);
              for(let a=-2;a<=2;a++)s.box(0x797976,u,1.046+y+a*.081,v+.695*k,.775,.025,.027);
              s.box(0x686764,u,.772+y,v+.477*k,.974,.052,.69);
            }
            detail(false);
          }
        }
      }
      // Separate footprints for the outer gate rooms and the passage canopies.
      block(b,f,33.6*side,37.32,6.57,6.516,0,4.27);
      block(b,f,26.14*side,37.32,9.16,7.14,3.398,3.72);
      for(const x of [-1,1])for(const z of [-1,1])block(b,f,26.14*side+x*4.235,37.32+z*2.926,.319,.319,0,3.61);
    }
    block(b,f,0,41.30,11.994,1.166,0,1.94);
    // Body/door collision follows the adapted sheet metal and glass.
    // Keep both real island steps, including the narrow threshold.
    f.ground(16.21,37.77,1.872,6.21,.2865);
    f.ground(16.21,37.77,1.349,1.83,.399);
    kit.site?.('金属岗亭转椅',f.p(15.898,38.164),.86,.092);
    kit.site?.('金属岗亭桌板',f.p(16.21,38.356),1.233,.039);
    f.obstacle(-31.14,39.99,1.31,3.43,0);
  }
  function mainGate(b){
    const f=dim(b,'long',-atan2(157,133));
    b.collision=[];
    f.box(stone,0,.11,0,34,.22,14.1);
    f.ground(0,0,34,14.1,.22);
    for(const u of [-13,-5,5,13]){
      const height=abs(u)<7?11.45:8.95;
      for(const v of [-2.83,2.83]){
        block(b,f,u,v,1.92,2.26);
        f.box(white,u,height/2,v,1.75,height,2.17);
        for(const y of [.39,1.15,height-1.6,height-.37])f.box(stone,u,y,v,2.05,.39,2.39);
        for(let j=1;j<height;j++)f.box(slab,u,j+.12,v,1.77,.026,2.18);
      }
      f.box(white,u,height-.78,0,1.86,1.85,7.41);
    }
    for(const u of [-9,0,9]){
      const high=!u,h=high?11.4:8.93,w=high?12.5:8.75;
      f.box(white,u,h-.8,0,w,1.85,7.82);
      tileRoof(f.sub(u,0,w,high?9.5:8.5),h+.3,high?3.19:2.55,0,.81,.32,roof,true);
    }
    f.sign('绍 兴 大 学',0,10.65,3.99,7.89,1.45,'#b18c48',null);
  }
  function hall(b){
    const f=dim(b,'long'),r=.49*min(f.w,f.d);
    b.collision=[Array.from({length:56},(_,i)=>f.p(.895*r*cos(i*T/56),.895*r*sin(i*T/56)))];
    f.cyl(stone,0,.28,0,1.04*r,1.07*r,.56,90);
    for(let k=0;k<2;k++){
      const Y=k*6.65+.56,R=r*(k?.79:1);
      f.cyl(ink,0,Y+3.15,0,R*.983,R*.855,6.3,108);
      f.cyl(roof,0,Y+6.65,0,R*.783,R,1.16,108);
      f.cyl(slate,0,Y+6.04,0,R*1.01,R*1.008,.225,108);
      for(let j=0;j<108;j++){
        const a=T*j/108,sub=f.sub(0,0,1,1,a);
        sub.beam(bronze,[-.42,Y,R*.865],[.41,Y+6.1,R],.23,.24);
        sub.beam(charcoal,[.44,Y,R*.865],[-.4,Y+6.1,R],.15,.17);
      }
    }
    f.cyl(slate,0,14.23,0,.1*r,.65*r,.95,108);
  }
  // Courtyard halls and the white gabled returns use studio.js.
  function pavilion(b){
    const f=dim(b);
    b.collision=[];
    f.box(stone,0,.12,0,f.w+.33,.43,f.d+.33);
    f.ground(0,0,f.w+.33,f.d+.33,.33);
    for(let j=0;j<=3;j++)for(let i of [-1,1]){
      const x=(f.w-.7)*(j/3-.5),z=(f.d-.64)/2*i;
      f.cyl(0x47352c,x,2.28,z,.147,.194,4.11,12);
      f.cyl(stone,x,.46,z,.29,.335,.44,12);
      f.box(0x493b31,x,4.13,z,.57,.31,.64);
      f.obstacle(x,z,.2);
    }
    for(const i of [-1,1]){
      f.box(bronze,0,4.26,i*(f.d-.61)/2,f.w,.41,.31);
      f.box(bronze,i*(f.w-.69)/2,4.26,0,.31,.41,f.d);
      rail(f.sub(i*(f.w-.69)/2,0,0,0,PI/2),bronze,0,.34,0,f.d-.46,.94,.55);
    }
    f.box(bronze,0,4.45,0,f.w+.37,.19,f.d+.26);
    tileRoof(f,4.59,2.31,.79,.98,.64,roof,true);
  }
  function upperGallery(road){
    const a=road.points[0],b=road.points.at(-1),x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5;
    const w=hypot(a[0]-b[0],a[1]-b[1])+(road.covered&&road.id?.startsWith('HX-LINK-')?11:0),d=clamp(road.width||4.2,3.3,6);
    if(w<4)return;
    const f=new Frame({x,z,w,d,a:atan2(a[1]-b[1],b[0]-a[0])});
    f.box(white,0,4.77,0,w,.72,d+.33);
    f.box(slate,0,5.11,0,w,.24,d+.53);
    // Recessed soffit, cross beams and light channels at pedestrian eye level.
    for(const i of [-1,1]){
      f.box(bronze,0,4.274,i*(d*.5-.29),w,.284,.39)
      f.box(0xab9775,0,4.124,i*(d*.5-.29),w,.036,.41)
      f.box(0x938775,0,4.382,i*d*.21,w,.088,.097)
    }
    const spacing=w/Math.max(2,Math.round(w/3.12))
    for(let j=spacing*.5;j<w;j+=spacing){
      f.box(0x574839,j-w*.5,4.277,0,.156,.263,d-.29)
      f.box(charcoal,j-w*.5,4.125,0,.247,.095,1.34)
      f.box('lit',j-w*.5,4.063,0,.172,.046,1.21)
    }
    f.box(slate,0,8.29,0,w,.38,d+.36);
    const num=max(2,round(w/5.68));
    for(const i of [-1,1]){
      rail(f,bronze,0,5.22,(d/2-.14)*i,w,1.02,.85);
      for(let j=0;j<=num;j++){
        const u=(j/num-.5)*(w-.52),v=(d/2-.22)*i;
        f.box(white,u,6.79,v,.34,3.49,.38);
        if(j%2===0||j===num){
          f.box(stone,u,2.04,v,.45,4.97,.48);
          f.obstacle(u,v,.22,4.56);
        }
      }
    }
    tileRoof(f,8.61,min(1.59,d*.254),0,.55,.14);
  }
  // Sport surfaces use physical ribbons, so the painted lines survive GLB
  // export without a browser canvas or a photo of the field.
  // Fine-grained playing surfaces. Local FOV and the height of the decks are
  // unchanged. Artificial grass is cut into longitudinal rolls in the IEC view.
  const courtMats=new Map()
  function sportFinish(tint,grass=false){
    if(courtMats.has(tint))return courtMats.get(tint)
    const m=finish(grass?'grass':'road',grass?'运动草皮':'弹性场地',grass?3.23:2.57,
      grass?`
       vec3 fibre=diffuseColor.rgb*vec3(1.79,1.24,2.19);
       diffuseColor.rgb=mix(diffuse,fibre,.384);
       float nap=texture2D(sxPowder,sxP.xz*.156).b;
       float thatch=texture2D(sxPowder,sxP.zx*1.861).g;
       diffuseColor.rgb*=.676+.312*nap+.243*thatch+.026*sin(sxP.z*.37+sxP.x*.23)+.021*cos(sxP.x*3.36);
       if(sxP.x>19.&&sxP.x<95.&&sxP.z>616.&&sxP.z<741.)
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.345,.274,.093),.073+.162*nap);
      `:`
       float grain=dot(diffuseColor.rgb,vec3(.3,.54,.16));
       if(sxP.z>594.&&sxP.z<779.&&sxP.x>4.&&sxP.x<113.){
          float wear=texture2D(sxPowder,sxP.xz*.082).g;
          float granules=texture2D(sxPowder,sxP.xz*1.877).g;
          diffuseColor.rgb+=.046*vec3(.895,.426,.252)*(.64+wear);
          grain+=.934*wear+1.179*granules-.74;
       }
       diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.158);
       diffuseColor.rgb*=.952+.038*sin(sxP.x*.72+sxP.z*.56)+.026*cos(sxP.x*.88-sxP.z*.44)+.14*grain;
      `,tint)
    // Downward sports luminaires: calculate the nearest two rows of fittings
    // directly in metres so adding six masts does not add per-object lights.
    if(m?.isMaterial){
      m.roughness=grass?.968:.917
      m.metalness=0
      m.normalScale?.setScalar(grass?.462:.273)
      const patch=m.onBeforeCompile
      m.onBeforeCompile=(s,r)=>{
        patch.call(m,s,r)
        s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
          if(sxNight>.001&&sxP.z>592.&&sxP.z<780.&&sxP.x>4.&&sxP.x<114.){
            vec2 inset=abs(sxP.xz-vec2(57.,687.));
            vec2 n=inset-vec2(33.71,56.15);
            float corner=exp(-dot(n*n,vec2(.000857,.000484)));
            float home=exp(-pow(abs(inset.x-41.)/9.74,2.));
            outgoingLight+=vec3(.93,.971,1.)*sxNight*(.163+corner*.773+.217*home)*diffuseColor.rgb;
          }
          if(sxNight>.001&&sxP.z>1044.&&sxP.z<1079.&&sxP.x>145.&&sxP.x<183.){
            // Four pairs of floodlights, aimed inward from the two long sides.
            vec2 pt=abs(sxP.xz-vec2(164.2,1061.3));
            vec2 dx=vec2(pt.x-10.82,pt.x+10.82)/11.13;
            vec2 dz=vec2(pt.y-8.118,pt.y+8.118)/9.4;
            vec2 xpool=exp(-dx*dx),zpool=exp(-dz*dz);
            float spill=(xpool.x+xpool.y)*(zpool.x+zpool.y);
            outgoingLight+=vec3(.93,.982,1.)*sxNight*(.119+spill*.596)*diffuseColor.rgb;
          }
          if(sxP.y>8.4&&sxNight>.001&&sxP.x>174.&&sxP.x<257.&&sxP.z>728.&&sxP.z<780.){
            vec2 fieldPoint=sxP.xz-vec2(221.27,753.68);
            float sep=abs(fieldPoint.y);
            float col=abs(fieldPoint.x);
            float a=exp(-pow(abs(sep-13.72)/12.4,2.))+.68*exp(-pow((sep+13.72)/12.4,2.));
            float b=exp(-pow(abs(col-32.72)/17.91,2.))+exp(-pow(col/17.91,2.));
            outgoingLight+=vec3(.962,1.,.894)*sxNight*(.124+1.136*a*b)*diffuseColor.rgb;
          }
          #include <opaque_fragment>`)
      }
    }
    courtMats.set(tint,m);return m
  }
  const line=0xeae9de,trackRed=sportFinish(0x993536),trackRust=sportFinish(0x9f4036);

  function arc(f,x,z,r,y,m=line,t=.095,a=0,b=T,count=48,inner=0){
    const u=i=>a+(b-a)*i/count;
    function point(i,w){return [x+w*cos(u(i)),y,z+w*sin(u(i))]}
    for(let i=0;i<count;i++){
      const radius=inner>0?inner:max(0,r-t);
      f.face(m,[point(i,radius),point(i,r),point(i+1,r),point(i+1,radius)],[0,1,0]);
    }
  }
  function border(f,x,z,w,d,y,t=.10,m=line){
    for(const sign of [-1,1]){
      f.box(m,x,y,z+sign*d/2,w+t,.013,t);
      f.box(m,x+sign*w/2,y,z,t,.013,d-t);
    }
  }
  function goal(f,z,y,w=7.32,height=2.44){
    kit.site?.('球门',f.p(w/2,z),y+height*.52,.059);
    const S=Math.sign(z),depth=min(1.8,w*.28);
    for(const i of [-1,1]){
      f.cyl(line,w*i/2,y+height/2,z,.059,.059,height,9);
      f.beam(line,[w*i/2,y+.063,z+S*depth],[w*i/2,y+height,z+S*.26],.059);
      f.box(line,w*i/2,y+.08,z+S*depth/2,.086,.077,depth);
      f.box(line,w*i/2,y+height,z+S*.16,.076,.077,.38);
    }
    f.box(line,0,y+height,z,w+.13,.126,.13);
    f.box(line,0,y+.075,z+S*depth,w,.052,.084);
    detail(true);
    for(let i=0;i<=26;i++){
      const x=w*(i/26-.5);
      f.beam(0xbac5b7,[x,y+.06,z+S*depth],[x,y+height,z+S*.26],.017);
    }
    for(let i=1;i<=9;i++){
      const u=i/10;
      f.box(0xbac5b7,0,y+.063+height*u,z+S*mix(depth,.26,u),w,.018,.015);
    }
    detail(false);
  }
  function football(f,y,w,d,sizes=true,longitudinal=false){
    const r=min(1,w/68,d/105),h=d/2;
    const stripes=longitudinal==='shared'?0:longitudinal?10:d>85?18:12;
    for(let i=0;i<stripes;i++){
      const u=(i+.5)/stripes-.5;
      if(longitudinal)f.box(sportFinish(i%2?0x4e9c3c:0x096039,true),u*w,y-.05,0,w/stripes+.005,.1,d+.43);
      else f.box(sportFinish(i%2?0x617634:0x56703b,true),0,y-.05,d*u,w+.51,.1,d/stripes+.004);
    }
    const p=y+.026;
    border(f,0,0,w,d,p,.145);f.box(line,0,p+.004,0,w,.014,.156);
    arc(f,0,0,r*9.15,p+.016,line,.126,0,T,52);
    f.cyl(line,0,p+.017,0,.19,.19,.02,10);
    const P=min(40.32*r,w*.78);
    for(const s of [-1,1]){
      for(const [width,dist] of [[P,r*16.5],[18.32*r,r*5.5]]){
        f.box(line,0,p+.009,s*(h-dist),width,.012,.137);
        for(let j of [-1,1])f.box(line,j*width/2,p+.007,s*(h-dist*.5),.137,.012,dist);
      }
      const a=s<0?PI*.5:-PI*.5;
      arc(f,0,s*(h-11*r),r*9.15,p+.019,line,.14,a-.91,a+.91,20);
      f.cyl(line,0,p+.022,s*(h-11*r),.171,.171,.012,9);
      if(sizes)goal(f,s*h,y,clamp(7.32*r,3.6,7.32),clamp(2.44*r,1.8,2.44));
    }
  }
  function track(f,y,roofed=false){
    const groundBase=y+.023;
    const scale=min(1,(f.w-.16)/92.80,(f.d-.44)/177.34);
    const half=42.195*scale,R=36.50*scale,lane=1.22*scale,outer=R+8*lane;
    // Two half circles and 84.39 m straights. The outer verge is deliberately
    // narrow on the elevated field. No separate angular marking texture.
    f.box(roofed?trackRed:trackRust,0,groundBase-.022,0,2*outer,.044,half*2);
    for(let i of [-1,1]){
      arc(f,0,half*i,outer,groundBase,roofed?trackRed:trackRust,outer,i>0?0:PI,i>0?PI:T,72);
      if(roofed)for(let j of [-1,1]){
        const u=j*15.8*scale;
        f.face(0x80956b,[[u-11.5,groundBase+.013,i*(half+13.1*scale)],[u+11.5,groundBase+.013,i*(half+13.1*scale)],[u,groundBase+.013,i*(half+28*scale)]],[0,1,0]);
      }
    }
    for(let k=0;k<=8;k++){
      const r=R+lane*k;
      for(const side of [-1,1]){
        f.box(line,r*side,groundBase+.011,0,k===0?.125:.075,.016,half*2);
        arc(f,0,side*half,r,groundBase+.018,line,k===0?.124:.082,side>0?0:PI,side>0?PI:T,82);
        if(k<8){
          f.box(line,(r+lane*.5)*side,groundBase+.012,half-.43,lane,.012,.13);
          f.box(line,(r+lane*.5)*side,groundBase+.014,-half+.44,lane,.012,.093);
        }
      }
    }
    football(f,groundBase+.037,68*scale,105*scale);
    if(!roofed){
      f.ground(0,0,f.w,f.d,groundBase+.039);
      athletics({kit,f,finish,detail,arc,sportFinish,red:trackRust,y:groundBase,half,R,lane});
    }
    if(roofed){
      detail(true);
      for(let side of [-1,1])for(let j of [-1,0,1])goal(f.sub(side*(34.82*scale),j*29.2*scale,0,0,side*PI/2),.11,groundBase+.04,3.2,1.94);
      detail(false);
    }
  }
  function hoop(f,s,y,L,groundColor,style){
    const stand=style?.blue??steelGray;
    const u=1.16;
    const z=s*(L/2+.72),rimZ=z-s*(u+.53);
    kit.site?.('篮球架',f.p(0,z),y+1.28,.092);
    f.box(style?.blue??0x2d4b63,0,y+.22,z,1.23,.42,1.16);
    f.box(stand,0,y+1.91,z,.16,3.63,.16);
    f.beam(stand,[0,y+1.75,z],[0,y+3.47,z-s*u],.127);
    f.box(0xb6c4c1,0,y+3.457,z-s*u,1.81,1.04,.065);
    f.box(0xc25330,0,y+3.05,z-s*(u+.171),.087,.055,.33);
    const rim=groundColor===line?0xbf4625:sportFinish(0xcf5324)
    const point=(i,layer,n)=>{
      const h=3.054-layer*.089
      const a=T*(i+(layer%2)*.5)/n,r=.218-layer*.021
      return [r*cos(a),y+h,rimZ+r*sin(a)]
    }
    for(let i=0;i<26;i++){
      const a=T*i/26,b=T*(i+1)/26
      f.beam(rim,[.232*cos(a),y+3.06,rimZ+.232*sin(a)],[.232*cos(b),y+3.06,rimZ+.232*sin(b)],.025,.021)
    }
    detail(true);
    for(let k of [-1,1]){
      f.box(0xffffff,0,y+3.27+k*.21,z-s*(u+.041),.62,.045,.028);
      f.box(0xffffff,k*.3,y+3.27,z-s*(u+.041),.041,.46,.027);
      f.box(0x515859,0,y+3.457+k*.524,z-s*u,1.842,.047,.089)
      f.box(0x515859,.903*k,y+3.457,z-s*u,.041,1.053,.073)
      f.beam(steelGray,[.061*k,y+3.411,z],[.56*k,y+3.557,z-s*(u-.072)],.053)
    }
    for(let j=0;j<4;j++)for(let i=0;i<12;i++){
      const p=point(i,j,12)
      for(let t of [0,j%2?1:-1])f.beam(groundColor,p,point(i+t,j+1,12),.008)
    }
    detail(false);
  }
  function court(f,y,kind='basketball',outside=false,line=0xeae9de,mat=null,style=null){
    const ball=kind==='basketball',bad=kind==='badminton',ten=kind==='tennis';
    const w=min(f.w-.9,ball?15:ten?10.97:bad?6.1:9),d=min(f.d-1.9,ball?28:ten?23.77:bad?13.4:18);
    if(w<2||d<3)return;
    const color=mat??(ball?(outside?sportFinish(0x187357):0xd59958):bad?0x436e8c:ten?sportFinish(0x18674a):0x47877a);
    const p=y+.038;
    f.box(color,0,y-.002,0,w+.63,.041,d+.75);
    border(f,0,0,w,d,p,.083,line);f.box(line,0,p+.002,0,w,.013,.081);
    if(ball){
      arc(f,0,0,min(w*.17,1.8),p+.015,line,.08,0,T,32);
      for(let s of [-1,1]){
        const R=min(5.79,d*.204);
        const w0=min(w*.36,4.89);
        f.box(style?.key??(outside?sportFinish(0xb63628):0x745f4b),0,p-.009,s*(d*.5-R*.5),w0,.01,R);
        border(f,0,s*(d*.5-R*.5),w0,R,p+.014,.068,line);
        arc(f,0,s*(d*.5-R),min(1.78,w*.15),p+.026,line,.074,0,T,28);
        arc(f,0,s*(d*.5-.93),min(w*.44,6.7),p+.023,line,.072,s<0?0:PI,s<0?PI:T,40);
        hoop(f,s,y,d,line,style);
      }
    }else{
      for(let s of [-1,1]){
        const h=ten?1.04:bad?1.54:2.16;
        f.box(line,0,p+.003,s*(ten?6.41:bad?2:3.05),w,.014,.075);
        f.box(line,(w/2-.55)*s,p+.007,0,.069,.011,d);
        kit.site?.('球网立柱',f.p(s*w*.522,0),y+h*.5,.044);
        f.cyl(metal,s*w*.522,y+h/2,0,.044,.044,h,7);
        f.box(line,0,y+h,0,w*1.044,.06,.048);
      }
    }
  }
  function residenceCourt(o){
    const f=new Frame({x:o.x,z:o.z,w:36.4,d:33.2}),sage=0x426253,
     green=0x306b5a,y=.132,port=1.389,H=PI*.5
    const net=finish('generic','场边围网',0,`
      vec2 st=vec2(abs(sxN.x)>.72?sxP.z:sxP.x,sxP.y);
      st=vec2(st.x+st.y,st.x-st.y)*8.1;
      vec2 d=abs(fract(st+.5)-.5);
      vec2 f=fwidth(st);
      vec2 mask=1.-smoothstep(vec2(0.),vec2(.052)+f*.686,d);
      diffuseColor.a=.737*mix(max(mask.x,mask.y),.182,smoothstep(.171,1.46,max(f.x,f.y)));
      if(diffuseColor.a<.019)discard;
    `,0x325942)
    if(net?.isMaterial){
      net.transparent=true;net.depthWrite=false;net.side=THREE.FrontSide
    }
    f.box(sportFinish(0xb35d51),0,.041,0,36.33,.106,33.19)
    f.ground(0,0,36.33,33.17,.102)
    const wash=indoorFinish(kit,'室外球架',`
outgoingLight+=sxNight*diffuseColor.rgb*vec3(.382,.413,.409)*(.885+.115*sxN.y);`)
    kit.paint?.(wash)
    for(let s of [-1,1]){
      const p=f.sub(9.04*s,0,17.1,31.7)
      p.box(sportFinish(0x508879),0,.09,0,16.31,.036,30.13)
      court(p,.105,'basketball',true,sportFinish(0xeae9de))
      for(const j of [-1,1]){
        const t=p.sub(0,14.711*j,0,0,j>0?0:PI)
        t.box(green,0,.488,.165,1.348,.649,1.852)
        t.box(green,0,1.24,0,.378,1.597,.477)
        t.box(0xeae9db,0,.657,-.812,.917,.077,.019)
        for(let k of [-1,1]){
          t.beam(green,[.475*k,.736,.883],[.074*k,2.632,0],.114)
          t.obstacle(.403*k,0,.404,2.071)
          t.obstacle(.396*k,.66,.423,1.121)
          t.obstacle(.356*k,-.521,.345,1.286)
        }
        t.box(steelGray,0,3.865,-.972,.165,.076,.211)
      }
    }
    function mesh(r,len){
      const height=4.86,N=ceil(len/3.176)
      r.box(net,0,y+height*.5,0,len,height,.018)
      r.box(sage,0,.168,0,len,.171,.176)
      for(let t of [.271,2.56,y+height])r.box(sage,0,t,0,len,.063,.066)
      for(let i=0;i<=N;i++){
        const u=len*(i/N-.5)
        r.cyl(0x2c513e,u,2.54,0,.056,.058,5.029,8)
        r.box(0x60685e,u,.161,0,.231,.259,.236)
      }
      const n=ceil(len/.472)
      for(let i=0;i<=n;i++)r.obstacle(len*(i/n-.5),0,.126,5)
    }
    for(let s of [-1,1]){
      const l=f.w/2-port
      mesh(f.sub(s*(port+l/2),-16.56),l)
      mesh(f.sub(18.1*s,0,0,0,H),33.15)
      const l2=f.w/2-.885
      mesh(f.sub(s*(.885+l2/2),16.536),l2)
      for(let j of [-1,1]){
        const q=f.sub(17.941*s,8.118*j)
        q.cyl(0x9fa49e,0,5.443,0,.061,.138,10.824)
        q.box(green,0,.721,0,.444,1.23,.444)
        q.box(steelGray,0,10.804,0,.113,.127,2.931)
        q.obstacle(0,0,.254,10.947)
        kit.lamps?.push(q.x-.292*s,10.628,q.z)
        for(let v of [-1,1]){
          q.box(metal,0,10.981,v*.861,.549,.231,.873)
          q.box(tube(kit),-.193*s,10.842,v*.861,.266,.114,.748)
        }
      }
    }
    const back=f.sub(0,16.56)
    for (const s of [-1,1]){
      const p=back.sub(.88*s,.824,0,0,H)
      mesh(p,1.67)
    }
    kit.paint?.()
  }
  function markedPitch(o){
    if(o.id==='HD-QING-BALL')return qing.pitch(o)
    if(o.id==='NS-D-BALL')return residenceCourt(o)
    if(o.id?.startsWith('HX-COURT-'))return life.pitch(o)
    const f=dim(o,'short'),type=(o.type||'').toLowerCase();
    if(/track|stadium|田径/.test(type))return track(f,.075);
    if(/soccer|football|足球/.test(type)){
      f.box(0x56714c,0,.033,0,f.w,.086,f.d);
      football(f,.088,min(68,f.w-2),min(105,f.d-4));return;
    }
    const kind=/tennis|网球/.test(type)?'tennis':/volley/.test(type)?'volleyball':'basketball';
    const across=round(f.w/17)||1,along=round(f.d/30)||1;
    f.box(0x9e5344,0,.039,0,f.w,.08,f.d);
    for(let i=0;i<across;i++)for(let j=0;j<along;j++)
      court(f.sub(f.w*((i+.5)/across-.5),f.d*((j+.5)/along-.5),f.w/across,f.d/along),.09,kind,true);
  }


  function fence(b,f,y,len,height=3.04,color=0xbac1c0,collision=true){
    kit.site?.('运动场围网',f.p(0,0),y+height*.52,.047);
    const n=max(1,ceil(len/3.32));
    f.box(color,0,y+height,0,len,.085,.086);
    f.box(color,0,y+height*.52,0,len,.067,.073);
    f.box(slab,0,y+.145,0,len,.255,.25);
    if(collision)block(b,f,0,0,len,.24,y-.15,y+height);
    for(let i=0;i<=n;i++)f.box(color,(i/n-.5)*len,y+height*.5,0,.079,height,.079);
    detail(true);
    for(let i=1;i<9;i++)f.box(color,0,y+i*height/9,0,len,.013,.015);
    for(let i=0;i<n;i++)for(let k=1;k<5;k++)f.box(color,((i+k/5)/n-.5)*len,y+height*.5,0,.012,height,.015);
    detail(false);
  }
  function walkway(b,f,x,z,h,X,Z,H,width,railMat=slab,openEnds=true){
    const low=min(h,H),high=max(h,H),s=f.slope(x,z,h,X,Z,H,width,concrete,true);
    if(!s)return;
    const len=s.w;
    const n=max(1,ceil(len/2.6));
    for(let side of [-1,1]){
      const v=side*(width-.095)*.5;
      for(const [dy,th] of [[.26,.43],[.74,.42],[1.11,.105]]){
        s.beam(dy>1?white:railMat,[-len*.5,h+dy,v],[len*.5,H+dy,v],.104,th);
      }
      for(let i=0;i<=n;i++){
        const y=mix(h,H,i/n),u=len*(i/n-.5);
        s.box(white,u,y+.56,v,.076,1.15,.139);
        if(i<n)block(b,s,u+len/(2*n),v,len/n,.119,y-.22,y+1.14);
      }
    }
    if(!openEnds){
      block(b,s,-len*.5,0,.18,width,h,h+1.1);
      block(b,s,len*.5,0,.18,width,H,H+1.1);
    }
    // A short infill under the low segment avoids trapping the camera
    // between the ramp underside and the level floor.
    if(low<.43&&high>2.2){
      const end=clamp((1.98-low)/(high-low),0,1);
      for(let i=0;i<8;i++){
        const u=(i+.5)*end/8;
        const y=mix(low,high,u);
        s.box(concrete,(h<H?1:-1)*len*(u-.5),y/2-.084,0,len*end/8+.02,y,width-.17);
      }
    }
  }
  function archBeam(f,y,len,depth,rise=2.52,m=concrete){
    // Quarter-ellipse haunches form the structural arcade. The central zone
    // remains level as in the roof section, leaving clearance for the courts.
    const L=len*.5;
    function point(i){
      const u=PI*i/16,q=cos(u);
      return [L*q,y-rise*(1-sin(u))];
    }
    for(let i=0;i<16;i++){
      const [a,h]=point(i),[b,k]=point(i+1);
      for(const side of [-1,1]){
        const z=side*depth*.5;
        f.face(m,[[a,h,z],[b,k,z],[b,y+.46,z],[a,y+.46,z]],[0,0,side]);
      }
      f.face(m,[[a,h,-depth*.5],[b,k,-depth*.5],[b,k,depth*.5],[a,h,depth*.5]],[0,-1,0]);
    }
  }
  function hexiStadium(b){
    const f=dim(b,'short'),X=f.w/2,Z=f.d/2,H=10.18,V=.073,shelf=4.15;
    b.collision=[];
    const xLo=-X+shelf,xHi=X-.16,span=xHi-xLo;
    // The stair-side roof is cut back so the ramps genuinely reach the field.
    f.box(concrete,shelf/2,H-.69,0,f.w-shelf,1.39,f.d);
    f.box(0xa9b2a5,shelf/2,H-.04,0,f.w-shelf-.37,.11,f.d-.36);
    f.ground(shelf/2,0,f.w-shelf,f.d,H+.076,true);
    f.box(0x9da29e,0,V-.068,0,f.w,.136,f.d);
    f.ground(0,0,f.w,f.d,V,false);
    track(f.sub(shelf/2,0,f.w-shelf-.35,f.d-.42),H+.023,true);
    const sideWest=xLo+.24,x0=xLo+span*.168,x1=xHi-3.31;
    const grid=[x0,...Array.from({length:4},(_,i)=>mix(x0,x1,(i+1)/4))];
    const nz=9,z0=-Z+1.45,z1=Z-1.45,pitch=(z1-z0)/nz;
    for(let i=0;i<=nz;i++){
      const v=z0+i*pitch;
      if(i===0||i===nz){
        archBeam(f.sub((sideWest+x0)/2,v,0,0),H-1.67,x0-sideWest-.84,1.14,2.89);
      }
      for(let j=0;j<grid.length;j++){
        const x=grid[j];
        f.box(concrete,x,4.05,v,1.19,8.12,1.22);
        f.box(slate,x,.18,v,1.31,.39,1.31);
        f.obstacle(x,v,.755,H-.36);
        if(j<4){
          const span=grid[j+1]-x;
          archBeam(f.sub(x+span*.5,v,0,0),H-1.68,span-1.16,1.17,i===0||i===nz?2.81:1.89,i===0||i===nz?concrete:0xbca587);
        }
        if(i<nz){
          archBeam(f.sub(x,v+pitch/2,0,0,PI/2),H-1.67,pitch-1.18,1.19,j===4?2.76:2,j===4?concrete:0xbca587);
        }
      }
      for(const x of [sideWest]){
        f.box(concrete,x,4.46,v,1.16,9.11,1.17);
        f.obstacle(x,v,.71,H-.39);
        if(i<nz)archBeam(f.sub(x,v+pitch/2,0,0,PI/2),H-1.68,pitch-1.18,1.13,2.61);
      }
    }
    // A warm-toned waffle ceiling and downlights span the column grid.
    const base=H-1.46;
    for(let j=1;j<=38;j++)f.box(0xb69e81,mix(x0,x1,j/39),base,0,.145,.42,f.d-4);
    for(let j=1;j<=82;j++)f.box(0xb6a188,(x0+x1)*.5,base,mix(z0,z1,j/83),x1-x0,.42,.141);
    detail(true);
    for(let j=0;j<8;j++)for(let i=0;i<18;i++){
      const u=mix(x0,x1,(j+.49)/8),v=mix(z0,z1,(i+.5)/18);
      f.cyl(0x353d41,u,H-1.93,v,.105,.31,.23,9);
      f.cyl('lit',u,H-2.067,v,.256,.231,.063,9);
    }
    detail(false);
    // Functional pattern from UAD ground plan: four basketball courts at
    // one end, a central badminton and tennis zone and volleyball opposite.
    const cw=(x1-x0)/4;
    for(let j=0;j<4;j++){
      const u=grid[j]+cw/2;
      court(f.sub(u,-Z+23.1,cw,31.4),V+.025,'basketball');
      for(let k=0;k<2;k++)court(f.sub(u,Z-16.9-20.21*k,cw,20.04),V+.024,'volleyball');
      if(j<3)for(let i=0;i<5;i++){
        const v=-Z+53+i*10.1;
        court(f.sub(u,v,8.1,cw-.8,PI/2),V+.024,'badminton');
      }
    }
    court(f.sub(grid[3]+cw/2,-Z+69,14.8,29.4),V+.024,'tennis');
    trainingRooms(b,f,grid,H,V);
    // The service spine stays clear of the ramp. Do not block the field above.
    for(let j=0;j<3;j++){
      const x=(sideWest+x0)/2,z=(j-1)*50,w=x0-sideWest-3.1;
      f.box(0x4a5d57,x,4.47,z,w,8.89,39);
      f.box(0xb3a38e,x,4.43,z,w+.56,.54,39.6);
      block(b,f,x,z,w,39,0,H-1);
      for(let k=0;k<11;k++)for(const side of [-1,1]){
        kit.roomFace?.(f.a+side*PI/2)
        f.box(glass,x+side*(w*.5+.07),6.69,z+(k-5)*3.4,.16,3.26,3.19);
        kit.roomFace?.(null)
      }
    }
    const west=-X+2.10,stop=min(12.6,Z*.17),W=3.6;
    f.box(concrete,west,H-.53,0,4.45,1.12,2*stop);
    f.ground(west,0,4.51,2*stop+.09,H+.034,true);
    for(const end of [-1,1]){
      const z=(Z-4.65)*end,m=4.88,landing=4.14;
      walkway(b,f,X-9.53,z,V+.02,west+landing/2,z,m,W);
      f.box(concrete,west,m-.13,z,landing,.26,landing);
      f.ground(west,z,landing+.08,landing+.08,m,true);
      walkway(b,f,west,z-end*landing/2,m,west,end*stop,H+.034,W);
      f.box(concrete,west,H*.551,end*(Z-1.59),1.28,H*1.102,1.41);
      f.box(concrete,west,H+.87,end*(Z-4.47),5.51,.52,8.43);
      // Keep a two metre clear lane on the inner side of the elevated landing.
      f.obstacle(west,end*(Z-1.59),.83,H+.46);
      const edge=f.sub(shelf*.5,end*(Z-.46),0,0);
      fence(b,edge,H+.07,f.w-shelf-.54,3.4);
      const shortEdge=f.sub(west,end*(stop-.02),0,0);
      // The ramp arrives between the guard returns. Keep the centre
      // lane clear in both the visible rail and its measured collision.
      for(const s of [-1,1])rail(shortEdge,slab,s*1.79,H+.04,0,.72,1.08,.8);
    }
    fence(b,f.sub(X-.48,0,0,0,PI/2),H+.07,2*Z-.91,3.38);
    fence(b,f.sub(west-1.97,0,0,0,PI/2),H+.06,2*stop,2.89);
    for(let sign of [-1,1]){
      const len=Z-stop-.64;
      fence(b,f.sub(xLo+.47,sign*(stop+len*.5),0,0,PI/2),H+.07,len,3.38);
    }
    for(let k=0;k<6;k++){
      const u=mix(xLo+.93,X-2.43,k/5);
      for(let j of [-1,1])f.box(0xb2ae9e,u,H-.82,j*(Z+.097),.43,.32,.49);
    }
    b.access={roof:H+.076,entrances:[-1,1].map(e=>f.p(X-7.4,e*(Z-4.65))),rampExit:f.p(west,0)};
  }


  function southSports(b){
    const f=new Frame(axes(clean(b.baseOutline),'short')),X=f.w/2,Z=f.d/2,H=8.53,V=.064;
    b.collision=[];
    poolApron(f,V,slab,kit.floorPlans?.buildings?.find(row=>row.id===b.id));
    // East retaining wall follows the hillside apron. The grass cannot
    // grow through the hard paving, including the triangular corner.
    const apron=[[56.27,-87.79],[61.94,-87.79],[61.94,-8.05],[89.91,26.74],[89.91,88.72],[56.27,88.72]]
    f.surface(0x53636b,apron,V+.001)
    kit.grounds.push({poly:apron.map(q=>f.p(...q)),height:V+.001})
    for(let j=-7;j<=7;j++){
      const z=11.7*j,l=min(89.91,max(61.94,61.94+(z+8.05)*.804))-56.5
      f.box(slab,56.5+l*.5,V+.007,z,l,.015,.17)
    }
    for(let j=5;j<=7;j++){
      const u=j*11.7,z=j===5?-87.79:(u-61.94)/.804-8.05
      f.box(slab,u,V+.008,(z+88.72)*.5,.17,.015,88.72-z)
    }
    for(const [u,v] of [[61.88,-37.94],[61.88,-13.37],[70.52,2.89],[82.61,18.11],[89.46,45.471],[89.46,78.261]]){
      f.box(0x3f4646,u,V+.009,v,.549,.026,.513)
      detail(true)
      for(let j=-3;j<=3;j++)f.box(0x8e9896,u+j*.064,V+.03,v,.023,.022,.435)
      detail(false)
    }
    const gymPlan=kit.floorPlans?.buildings?.find(row=>row.id===b.id)
    const restoredGates=gymPlan?.entrances?.some(e=>e.sportGate)
    const deck=(u,v,w,d,mat,h=H,web=false,recess=0)=>{
      const t=f.sub(u,v,w,d);
      t.box(white,0,h-.498,0,w,.98,d);
      t.box(mat,0,h-.035,0,w-.3,.098,d-.27);
      t.ground(0,0,w,d,h+.05,true);
      if(web==='open'){
        block(b,t,0,0,w-.14,d-.14,h-.966,h-.546)
        return t
      }
      const cols=max(1,round(w/11)),rows=max(1,round(d/11.5));
      for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
        const push=i===0&&(j===2||j===3)?recess:0;
        const x=(i/cols-.5)*(w-1.31)+push,z=(j/rows-.5)*(d-1.32);
        if(push)t.box(white,x-push/2,H-1.379,z,push+.56,.82,.59);
        if(i&&j&&i<cols&&j<rows&&!web)continue;
        // Two piers stood on the middle of the original service doors.
        // Pick up the same deck on twin jambs and a transfer beam.
        if(restoredGates&&web===true&&(i===0||i===cols)&&2*j===rows){
          for(const k of [-1,1]){
            const p=z+k*1.438
            t.box(white,x,(h-.71)*.5,p,.528,h-.69,.429)
            t.box(0x8a9293,x,.264,p,.566,.432,.458)
            t.obstacle(x,p,.336,h-.61)
          }
          t.box(white,x,h-1.361,z,.56,.793,3.347)
          continue
        }
        // At the east pool door a column on the narrow walkway fell
        // across the south half of the landing. Keep the bearing on the
        // same longitudinal axis beyond the jamb, tied to the old bay.
        const poolSide=restoredGates&&w===4.1&&i===cols&&abs(t.p(x,z)[1]-703.488)<.03
        const footZ=poolSide?z+1.282:z
        if(poolSide)t.box(white,x,h-1.158,z+.641,.563,.431,2.073)
        t.box(white,x,(h-.71)*.5,footZ,.61,h-.69,.61);
        t.obstacle(x,footZ,.387,h-.61);
      }
      if(web){
        t.box(0x466372,0,3.84,0,w-2,7.62,d-2);
        for(const side of [-1,1]){
          glazing(t.sub(0,side*(d*.5-.981),w-2,0,side>0?0:PI),h,3.412,w>23)
          glazing(t.sub(side*(w*.5-.987),0,d-2,0,side*PI/2),h,3.776,d>29)
        }
        block(b,t,0,0,w-2,d-2,0,H-.54);
      }
      return t;
    };
    const tan=sportFinish(0x7f6f35,true),green=sportFinish(0x16532a,true),red=sportFinish(0xb2382c);
    // SOUTH1 looks north from above the residence roofs. The end roofs
    // slope down to the track, with a green upper court over the grandstand.
    const planted=finish('grass','体育平台种植毯',4.671,`
      float sedumPatch=.043*sin(.67*sxP.z+sin(.91*sxP.x))+.051*sin(1.13*sxP.x+sin(sxP.z*.741));
      float sedum=clamp(.61+.18*sin(sxP.x*.71+sin(sxP.z*1.24))+.17*sin(sxP.z*.364+sin(sxP.x*.716)),0.,1.);
            float ag=sin(27.414*sxP.x+3.31*sin(34.12*sxP.z))*(1.-smoothstep(.013,.161,fwidth(sxP.z)));
      // The green lip next to the bleachers and the planted roof dry at
// different rates in SOUTH1 and IEC3. Render the wetter part and the
// laid path separately so the mats still show in backlight.
float lip=1.-smoothstep(132.54,132.84,sxP.x);
float groove=smoothstep(137.45,138.25,sxP.x)*(1.-smoothstep(139.98,140.59,sxP.x));
float patchiness=.065*sin(5.71*sxP.z+sin(4.71*sxP.x))+.15*sedum;
      float moisture=texture2D(sxPowder,sxP.xz*.192+vec2(.23,.41)).r;
float grassBand=smoothstep(635.86,636.4,sxP.z)*(1.-smoothstep(737.46,738.15,sxP.z));
float onWalk=grassBand*(1.-smoothstep(141.96,144.34,sxP.x));
vec3 young=mix(vec3(.061,.154,.028),vec3(.219,.223,.057),clamp(patchiness+.41+sedumPatch-.224*groove,0.,1.));
vec3 lichen=mix(vec3(.189,.201,.054),vec3(.325,.226,.081),sedum);
vec3 moss=mix(lichen,young,onWalk);
moss=mix(moss,vec3(.016,.096,.025),lip*onWalk);
      moss*=1.+onWalk*(-.195+.434*(moisture-.53)+.042*sin(5.3*sxP.x+.31*sxP.z));
float tooth=sin(28.459*sxP.x+sin(sxP.z*51.392))*cos(27.346*sxP.z)*(1.-smoothstep(.014,.11,fwidth(sxP.x)+fwidth(sxP.z)));
diffuseColor.rgb=moss*(.665+sedumPatch+.071*tooth+.039*ag)+diffuseColor.rgb*vec3(1.22,.586,1.531);
    `,0x92a555)
    const chalk=0xe9e9e3,obsidian=0x27363e,whiteSteel=0xd5d9d1
    function glazing(e,h=H,spacing=3.5,doors=false){
      kit.roomFace?.(e.a)
      const wide=e.w,n=max(1,round(wide/spacing)),pitch=wide/n,top=h-.955
      const service=doors?Math.floor(n*.473):-1
      e.box(0x454c50,0,top*.49,-.041,wide,top,.293)
      e.box(0x7d8281,0,.392,.146,wide,.72,.336)
      e.box(white,0,top+.044,.246,wide+.029,.219,.298)
      for(let i=0;i<n;i++){
        const x=(i+.5-n/2)*pitch
        const gate=service===i&&pitch>2
        const low=gate?.158:.657,jamb=gate?2.602:3.51
        e.box(glass,x,(jamb+low)*.5,.224,pitch-.077,jamb-low,.113)
        e.box(i%8===3?'lit':glass,x,(top+jamb)/2,.208,pitch-.079,top-jamb-.119,.116)
        e.box(obsidian,x-pitch*.5,top*.501,.258,.104,top,.21)
        e.box(obsidian,x,jamb,.247,pitch,.117,.215)
        detail(true)
        e.box(0x626d6f,x,top*.5,.306,.067,top-.09,.149)
        e.box(0x676e6e,x,top-.717,.313,pitch,.067,.144)
        if(gate){
          for(let side of [-1,1]){
            e.box(0xccccbe,x+.152*side,1.293,.393,.041,.719,.088)
            e.box(chalk,x+.245*pitch*side,1.346,.282,pitch*.427,.061,.036)
          }
           const [xx,zz]=e.p(x,.39)
           if(!restoredGates||abs(xx-218.985)>1.41||abs(zz-731.368)>1.25){
             e.box(0x434a4e,x,jamb+.21,.785,pitch+.24,.157,1.64)
             e.box('lit',x,jamb+.124,1.443,pitch-.156,.043,.113)
           }
        }else e.box(0xb5b8b3,x,.683,.314,pitch-.074,.111,.134)
        detail(false)
      }
      kit.roomFace?.(null)
    }
    const floor=sportCentre({b,f,H,V,X,Z,kit,slab,stone,planted,steelGray,block,detail,finish,sportFinish,court,glazing,deck})
    const first=-X+.35,stand=floor.grandstand(first)
    for(const side of [-1,1])floor.endCanopy(side)
    // Roof, glazing and changing lobby are registered to the same metre
    // station. The two ends of the tennis enclosure stay open for play.
    const poolV=b.poolZ-f.z,near=poolV-18.972,far=poolV+18.972;
    const axis=deck(-3.95,-.95,4.1,2*Z-2.3,planted);
    const [tennis1,tennis2]=b.roofCourts.filter(a=>a[4]===1).map(([x,z],i)=>deck(x,z,27.8,i?38:43,planted,H,"open"));
    floor.underCourts(tennis1,tennis2);
    // Square pipe caps and green mesh instead of parallel wires. The
    // collision segments still finish on either side of the two gates.
    const tennisFence=(g,len)=>{
      const height=3.139,iron=0x174838,n=Math.ceil(len/2.914);
      g.box(kit.sportFence,0,H+1.624,0,len,height,.032);
      g.box(0xb25e4e,0,H+.094,0,len,.121,.218);
      for(const y of [.22,1.478,3.183])g.box(iron,0,H+y,0,len,.065,.061);
      for(let i=0;i<=n;i++){
        const x=(i/n-.5)*len;
        g.box(iron,x,H+1.67,0,.081,3.24,.084);
        detail(true);
        g.box(0x41665a,x,H+3.295,0,.106,.074,.106);
        g.box(0x3c6356,x,H+.217,0,.143,.322,.144);
        for(let y of [.512,1.441,3.077])g.box(0x7e8f80,x,H+y,0,.108,.036,.102);
        detail(false);
      }
      block(b,g,0,0,len,.24,H-.104,H+height+.057);
    };
    for(const t of [tennis1,tennis2]){
      t.box(red,0,H+.021,0,23,.025,34);
      court(t.sub(0,0,15.8,29.44),H+.044,'tennis',true);
      for(const side of [-1,1]){
        tennisFence(t.sub(0,side*16.91,1,1),23);
        const len=14.921;
        for(const end of [-1,1])tennisFence(t.sub(side*11.49,end*9.37,1,1,PI/2),len);
      }
    }
    // In the south-looking ground view a single green leaf is open
    // against the north jamb. Leave both stone rows and the net gap clear.
    const leaf=tennis2.sub(-12.052,-1.902);
    leaf.box(kit.sportFence,0,H+1.093,0,1.073,1.961,.023);
    for(let s of [-1,1]){
      leaf.box(0x245047,.549*s,H+1.091,0,.043,2.018,.046);
      leaf.box(0x28524b,0,H+1.088+s*.996,0,1.136,.047,.051);
      leaf.cyl(0x667871,.55,H+1.11+s*.762,.042,.032,.031,.154,8);
    }
    leaf.box(0x416457,-.503,H+1.116,.051,.087,.121,.043);
    block(b,leaf,0,0,1.151,.138,H-.031,H+2.153);
    // The four courts sit on the narrower east gallery. The bridge passes
    // above the open badminton yard and leaves its original nets clear.
    const basket=deck(35.52,-50.42,39.18,74.64,red,H,false,6.37);
    const bx=basket.w*.5,bz=basket.d*.5;
    for(const [x,z,w,d] of b.roofCourts.filter(a=>a[4]===2))
      court(f.sub(x,z,d+.83,w,PI/2),H+.033,'basketball',true);
    for(const s of [-1,1]){
      const ends=s<0?[[-bx+.55,bx-.55]]:[[-bx+.55,9.5],[15.31,bx-.55]];
      for(const [a,c] of ends)fence(b,basket.sub((a+c)/2,s*(bz-.63),1,1),H+.032,c-a,3.14,steelGray);
      const runs=s>0?[[-bz+.63,bz-.63]]:[[-bz+.63,-4.1],[.66,bz-.63]];
      for(const [a,c] of runs)fence(b,basket.sub(s*(bx-.55),(a+c)/2,1,1,PI/2),H+.032,c-a,3.14,steelGray);
    }
    const catwalk=deck(7.287,-52.13,18.74,5.075,planted,H+.012,'open')
    for(let s of [-1,1]){
      const v=s*2.448
      const flank=catwalk.sub(0,v,18.246,0)
      flank.box(chalk,0,H-.444,0,18.25,.907,.169)
      flank.box(0x5a6466,0,H+.424,0,18.25,.664,.11)
      rail(flank,steelGray,0,H+.09,0,18.25,1.123,1.843,true)
      block(b,flank,0,0,18.23,.169,H-.19,H+1.26)
    }
    for(const u of [1.072,13.52]){
      // An exposed crossing needs a transverse rib, not piers in the yard.
      f.box(chalk,u,H-1.124,-52.13,.556,.397,4.974)
      f.box('lit',u,H-1.351,-52.13,.18,.058,2.297)
    }
    // The western end of this long gym hall carries a green apron. The
    // remaining width is a single turf sheet across two marked pitches.
    const foot=deck(45.504,66.263,82.054,44.477,green,H,true)
    const turf=f.sub(51.721,66.68,65.068,42.188)
    for(let i=0;i<10;i++){
      const z=(i-4.5)*3.96
      turf.box(sportFinish(i%2?0x469e39:0x125332,true),0,H+.037,z,63.958,.024,3.964)
    }
    for(const [x,z,w,d] of b.roofCourts.filter(a=>a[4]===3)){
      const pitch=f.sub(x,z,w,d)
      football(pitch,H+.056,w,d,true,'shared')
      // Rear net and side stanchions share the goal's position and span.
      for(let s of [-1,1]){
        block(b,pitch,0,s*(d*.5+1.013),3.652,.087,H-.04,H+1.879)
        for(let t of [-1,1])block(b,pitch,t*1.795,s*(d*.5+.518),.077,1.095,H-.04,H+1.879)
      }
    }
    // Openings line up with both the covered western link and the ramp.
    const low=45.451,high=87.834,L=18.95,R=84.382
    for(const [v,i,j] of [[high,L,R],[low,L,45.147],[low,50.826,R]])
      fence(b,f.sub((i+j)/2,v,0,0),H+.069,j-i,4.881,0x647674)
    for(const [u,i,j] of [[R,low,high],[L,low,61.372],[L,65.124,high]])
      fence(b,f.sub(u,(i+j)/2,0,0,PI/2),H+.069,j-i,4.881,0x647674)
    for(const u of [L,51.151,R])for(const k of [-1,1]){
      const x=u-45.504,z=.417+k*13.719
      foot.cyl(whiteSteel,x,H+4.657,z,.077,.146,9.332,10)
      foot.box(whiteSteel,x,H+9.224,z,1.638,.176,.225)
      for(let u of [-.55,0,.55]){
        foot.box(metal,x+u,H+9.355,z,.474,.246,.616)
        foot.box('lit',x+u,H+9.217,z,.397,.073,.503)
        detail(true)
        for(let q=-1;q<=1;q++)foot.box(0xb6bbb8,x+u+q*.109,H+9.193,z,.021,.056,.488)
        detail(false)
      }
      foot.cyl(slate,x,H+.627,z,.177,.219,1.156,10)
      foot.obstacle(x,z,.187,H+9.501,H-.17)
    }
    // The abutments overlap each floor. Railings end before the spine.
    const neck=deck(1.297,63.26,6.968,4.163,planted,H+.032)
    // The taller roof behind the pitch steps down toward the hill.
    // Its lower longitudinal floor is visible through a two-storey strip.
    const greenHigh=H+5.091,greenLo=H+.108
    function southBox(x,z,w,d,y,tall){
      const wing=f.sub(x,z,w,d)
      wing.box(0x516163,0,(y-.495)*.5,0,w-.807,y-.495,d-.85)
      wing.box(chalk,0,y-.25,0,w,.537,d)
      wing.box(green,0,y+.027,0,w-.422,.061,d-.43)
      wing.ground(0,0,w,d,y+.061,true)
      block(b,wing,0,0,w-.539,d-.622,0,y-.285)
      for(let k of [-1,1]){
        const e=wing.sub(0,k*(d/2-.498),w-.712,0,k>0?0:PI)
        glazing(e,H,3.648,k<0)
        e.box(white,0,H-.583,.269,w-.438,.609,.351)
        e.box(0x243335,0,H-.149,.147,w-.692,.217,.247)
        const count=Math.round(w/5.434)
        for(let j=0;j<=count;j++){
          const u=(j/count-.5)*(w-.61)
          e.box(chalk,u,H*.5,.306,.379,H-.177,.479)
        }
        if(tall){
          const a=wing.sub(k*(w/2-.455),0,d-.723,0,k*PI/2)
          glazing(a,H,3.8)
          a.box(0x2f4345,0,H+2.177,.21,d-.458,4.355,.178)
          for(let j=-2;j<=2;j++)a.box(0x596565,j*3.277,H+2.177,.322,.047,4.31,.112)
        }
        wing.box(chalk,k*(w-.27)/2,y+.109,0,.283,.236,d+.027)
        wing.box(chalk,0,y+.116,k*(d-.26)/2,w-.158,.237,.277)
      }
    }
    southBox(18.915,33.374,30.10,21.298,greenHigh,true)
    southBox(60.236,33.812,52.53,20.419,greenLo,false)
    // On the hill side a tall glazed ribbon continues around the corner.
    const east=f.sub(86.045,33.812,19.967,0,PI/2)
    glazing(east,H,3.307)
    for(let i=-2;i<=2;i++){
      east.box(white,i*3.944,H*.5,.33,.339,H-.36,.389)
      east.box(0x727878,i*3.944,.38,.34,.435,.679,.434)
    }
    for(let i=0;i<=5;i++){
      const u=5.141+i*5.496
      f.box(0x677879,u,H+2.21,22.762,5.491,4.696,.197)
      f.box(0x9aa39f,u,H+2.21,22.611,.093,4.708,.121)
    }
    // Lower green deck and field overlap at a flush sill. The court gate
    // is masked out of the fence collision polygons as well as the mesh.
    f.box(slab,48,H+.287,23.674,5.293,.137,.728)
    f.ground(48,23.674,5.297,.73,H+.356,true)
    f.box(0xa7ada4,48,H+.279,44.105,3.684,.143,.803)
    f.ground(48,44.105,3.684,.815,H+.351,true)
    const passage=deck(1.014,36.406,5.854,15.725,green,H+.008)
    // The outside staircase joins the three-metre roof walk. Each actual
    // tread has a separate contact face; the eastern ramp remains open.
    const coreX=.951,from=12.713,to=28.703,steps=46,width=3.691
    const stair=f.sub(coreX,from,0,0,0)
    const run=(to-from)/steps,rise=(H+.063-V)/steps
    for(let k=0;k<steps;k++){
      const z=(k+.5)*run,h=V+rise*(k+1)
      stair.box(chalk,0,h-.177,z,width,.353,run+.014)
      stair.box(stone,0,h+.005,z,width-.269,.034,run+.009)
      stair.ground(0,z,width,run+.007,h+.024,true)
      if(k<12){
        stair.box(white,0,h*.5-.183,z,width-.219,h-.278,run+.007)
        block(b,stair,0,z,width-.219,run+.006,-.019,h-.411)
      }
    }
    stair.beam(white,[0,V-.262,0],[0,H-.262,to-from],width,.341)
    for(let side of [-1,1]){
      const x=side*(width-.086)*.5
      for(const [lo,hi]of [[0,12],[12,23],[23,35],[35,46]]){
        const len=(hi-lo)*run,a=lo*run,t=hi*run,y=V+lo*rise,top=V+hi*rise
        stair.beam(white,[x,y+.411,a],[x,top+.411,t],.171,1.422)
        stair.beam(0x7c8282,[x,y+1.163,a],[x,top+1.163,t],.089,.082)
        block(b,stair,x,(lo+hi)*run*.5,.176,len,y-.41,top+1.321)
        if(lo>0){
          stair.box(chalk,x,y*.493,a,.214,y,.304)
          stair.obstacle(x,a,.148,y)
        }
      }
    }
    // Keep both edges flush for a player arriving at the crosswalk.
    rail(neck,whiteSteel,0,H+.081,-2.075,6.217,1.113,1.719)
    rail(neck,whiteSteel,0,H+.081,2.075,6.217,1.113,1.719)
    for(let i of [-1,1])block(b,neck,0,i*2.075,6.217,.13,H-.15,H+1.22)
    // Two-level white circulation core and a transverse open stair in the
    // centre of the block. The west grandstand remains a second approach.
    const x=-13.86,z=-Z+56;
    f.box(white,x,8.66,z,5.2,17.32,6.1);
    f.box(roof,x,17.426,z,5.36,.22,6.31);
    for(let i=0;i<6;i++)for(const side of [-1,1]){
      const aperture=f.sub(x+side*2.641,z,2.61,0,side*PI/2),y=1.61+i*2.786
      kit.roomFace?.(aperture.a)
      aperture.box(glass,0,y,0,2.61,1.38,.21)
      kit.roomFace?.(null)
      // Slim perimeter reveal follows the white core's original six bands.
      for(const s of [-1,1]){
        aperture.box(steelGray,1.309*s,y,.104,.048,1.432,.067)
        aperture.box(steelGray,0,y+s*.696,.105,2.637,.045,.066)
      }
    }
    block(b,f,x,z,5.2,6.1);
    // IEC3 shows a tan upper concourse between the two playing decks.
    // Keep the covered courtyard open below. Dimensions inferred from the image.
    const spine=deck(21.71,6.28,47.42,4.36,planted,H+.024)
    const cross=deck(48,5.237,5.6,37.214,planted,H+.051)
    function rim(p,len){
      rail(p,steelGray,0,H+.085,0,len,1.12,1.833,true)
      p.box(white,0,H+.084,0,len,.23,.177)
      block(b,p,0,0,len,.13,H-.16,H+1.24)
    }
    for(let sign of [-1,1])rim(spine.sub(0,sign*2.13,0,0),47.2)
    rim(cross.sub(2.69,0,0,0,PI/2),37.028)
    rim(cross.sub(-2.69,-9.797,0,0,PI/2),16.77)
    rim(cross.sub(-2.69,10.76,0,0,PI/2),14.606)
    // Dressed edges, high-contrast circulation bands and guardrails.
    for(let s of [-1,1]){
      spine.box(white,0,H-.268,s*2.186,47.23,.605,.157)
      cross.box(white,s*2.802,H-.268,0,.159,.643,37.082)
      spine.box(0xe1d59e,0,H+.052,s*1.89,47.36,.014,.071)
      cross.box(0xe1d59e,s*2.36,H+.085,0,.071,.014,37.012)
    }
    // Upper nets, matching the scale of the chain link beside the pitches.
    // Keep the steps level with the walk to the pitches.
    for(let s of [-1,1]){
      const e=passage.sub(s*2.88,0,0,0,PI/2)
      if(s<0)continue
      e.box(chalk,0,H+.106,0,15.497,.338,.246)
    }
    for(const [u,v,w,d] of [[-5.824,-33.61+poolV*.5,.18,30.063+poolV],[-2.059,16.121,.181,7.391],[-1.99,52.312,.18,17.059],[45.504,43.97,82.038,.181],[4.537,77.062,.182,23.313],[4.561,52.071,.194,16.84],[86.409,66.28,.21,44.35],[45.504,88.36,82.008,.178]]){
      f.box(white,u,H+.118,v,w,.216,d)
    }
    floor.lightWells(stand)
    // Tie beams, service conduits and sheltered lights beneath the upper
    // courts. The playable ground plane remains unobstructed between posts.
    const ivory=0xdddeda
    for(let j=-3;j<=3;j++){
      const v=j*((basket.d-1.32)/6)
      basket.box(chalk,0,H-1.147,v,basket.w-.632,.682,.491)
      basket.box(0x929e9e,0,H-1.479,v,basket.w-.82,.056,.341)
      detail(true)
      for(let a of [-1,0,1]){
        const t=a*10.515
        basket.box(0x61686c,t,H-1.527,v,2.72,.116,.337)
        basket.box('lit',t,H-1.601,v,2.512,.031,.26)
      }
      detail(false)
    }
    for(let i of [-2,-1,0,1,2]){
      const u=i*((basket.w-1.31)/4)
      basket.box(ivory,u,H-1.085,0,.334,.327,basket.d-.749)
      detail(true)
      basket.box(0x777d7c,u-.213,H-1.37,0,.117,.16,basket.d-.873)
      detail(false)
    }
    // Sleeves at the base of the exposed columns.
    for(let i=0;i<=4;i++){
      const x=(i/4-.5)*(basket.w-1.31)
      for(const side of [-1,1]){
        const z=side*(basket.d*.5-.66)
        basket.box(0x878d8c,x,.493,z,.668,.896,.662)
        basket.box(slab,x,.96,z,.676,.075,.68)
      }
    }
    floor.courtyard(basket)
    // Roof of the upper lobby is visible through the open notch.
    for(let k=0;k<4;k++){
      const z=-Z+56
      f.box(0x595f62,-13.72,17.568,z-1.8+k*1.26,3.671,.146,.812)
    }
    // The bottom pair of dark panels identify the new public entrance.
    for(const side of [-1,1]){
      const dx=-13.86+side*1.558
      f.box(0x1c414f,dx,1.737,-Z+59.126,1.012,.526,.091)
      f.sign(side<0?'观 景 廊':'体 育 中 心',dx,1.757,-Z+59.18,.934,.218,'#eef2ea',null)
      f.box(0xa69a72,dx,1.581,-Z+59.179,.789,.034,.019)
    }
    for(let k=1;k<=6;k++){
      f.box(0xb0b7b5,-13.86,.993+2.482*k,-Z+59.08,4.298,.194,.122)
      f.box(ink,-13.86,1.773+2.482*k,-Z+59.123,2.689,.913,.163)
      kit.roomFace?.(f.a)
      f.box(glass,-13.86,1.773+2.482*k,-Z+59.197,2.582,.843,.073)
      kit.roomFace?.(null)
    }
    // Survey the outer edges at roof height, leaving the ramp, steps,
    // landings and ball court gates unbroken. The covered walks remain
    // usable at ground level because these railings have a lower bound.
    function hand(x,z,X,Z){
      const len=hypot(X-x,Z-z)
      if(len<.19)return
      const g=f.sub((x+X)*.5,(z+Z)*.5,len,.118,atan2(z-Z,X-x))
      g.box(0xe4e4dc,0,H+.088,0,len,.246,.165)
      g.box(0x798381,0,H+1.156,0,len,.065,.066)
      block(b,g,0,0,len,.146,H-.091,H+1.224)
      const n=ceil(len/2.12)
      for(let j=0;j<=n;j++)g.box(0x88908d,len*(j/n-.5),H+.621,0,.053,1.168,.052)
      detail(true)
      for(let k=0;k<4;k++)g.box(0x8d9795,0,H+.314+.198*k,0,len,.022,.026)
      detail(false)
    }
    for(let [x,z,X,Z]of [
      [34.148,23.681,45.225,23.681],[50.722,23.681,86.329,23.681],[86.329,23.681,86.329,88.287],
      [86.33,88.287,4.632,88.287],[4.632,88.287,4.632,65.326],[4.632,61.205,4.632,44.137],
      [-29.596,-43.49,-29.596,near],[-29.596,far,-29.596,51.108],
      [-29.596,-43.49,-6.067,-43.49],[-6.067,-43.49,-6.067,near],[-29.596,near,-11.014,near],[-8.758,near,-6.067,near],
      [-29.596,far,-6.067,far],[-6.067,far,-6.067,51.108],[-29.596,51.108,-6.067,51.108],
      [-1.995,-13.374,-1.995,4.131],[-1.995,12.136,-1.995,28.601],[-1.995,44.106,-1.995,61.208],
      [-1.995,65.311,-1.995,86.734],[-1.995,86.734,-5.886,86.734],[-5.886,86.734,-5.886,88.823],
      [-25.049,88.823,-5.886,88.823],[-30.729,-86.31,-5.784,-86.31],
      [-1.96,28.601,-.787,28.601],[2.796,28.611,3.799,28.611],[3.831,44.116,-1.994,44.116],
      [-1.947,-87.596,-1.947,-54.521],[-1.947,-49.739,-1.947,-13.248],
      [15.986,-13.258,45.28,-13.258],[50.772,-13.258,54.984,-13.258],
      [54.984,-13.258,54.984,-87.551],[54.984,-87.551,16.089,-87.551],
    ])hand(x,z,X,Z)
    // Mesh gates are open in the tennis courts. Avoid trapping a player
    // behind the pole or under the low portion of either inclined roof.
    for(let side of [-1,1]){
      const u=side<0?-30.794:-25.16
      const z=side*(Z-.116)
      hand(u,z,u,side*51.018)
    }
    // Shadow joints around the white core and a slim band of glazing on
    // either end. Leave the upper landing open to the nearest crosswalk.
    for(let end of [-1,1]){
      const v=-Z+56+end*3.112
      f.box(0x747c7d,-13.86,17.161,v,5.254,.218,.129)
      for(let corner of [-1,1])f.box(0xededeb,-13.86+corner*2.53,8.66,v,.165,17.21,.216)
      if(end===1)continue
      for(let j=0;j<6;j++){
        const h=1.563+j*2.666
        f.box(0x4c5258,-13.86,h,v,2.869,1.153,.134)
        kit.roomFace?.(f.a+PI)
        f.box(glass,-13.86,h,v-.125,2.69,1.012,.128)
        kit.roomFace?.(null)
        detail(true)
        f.box(slab,-13.86,h,v-.198,.063,1.051,.074)
        f.box(chalk,-13.86,h-.567,v-.11,3.013,.114,.277)
        detail(false)
      }
    }
    // Pale expansion joints section the roof and the sloping end beds.
    for(let z of [53,66.73,80.1])f.box(white,-14.997,H+.116,z,18.176,.116,.387)
    // The east approach has a short threshold between paving and grass.
    // Match the long direction of the marking joints on the courtyard floor.
    f.box(0xa8a7a3,X+3.223,.012,10.31,6.509,.065,5.786)
    f.box(stone,X-.397,.097,10.31,.786,.087,5.808)
    detail(true)
    for(let j=-2;j<=2;j++)f.box(slate,X+3.223,.049,10.31+j*1.328,6.338,.011,.027)
    detail(false)
    const stairStart=41.5,stairEnd=-2;
    walkway(b,f,stairStart,10.31,V+.034,stairEnd,10.31,H+.068,3.52,white);
    const paths=[
      [[stairStart+1,10.31],[stairEnd,10.31]],
      [[.951,11.599],[.951,29.433]],
      [[-7.537,poolV-18.857],[-7.537,poolV-31.44],[-9.889,poolV-31.44],[-9.889,poolV-17.876]],
      ...[-32.276,-23.337,-7.041,7.62,22.504,37.47].map(z=>[[first-.546,z],[-38.47,z]])
    ].map(line=>line.map(([x,z])=>f.p(x,z)))
    b.access={roof:H+.064,entrances:paths.map(p=>p[0]),rampExit:paths[0][1],paths,cell:.451,
      description:'沿东侧坡道上来是屋顶球场。往西走到看台，顺着座椅之间的过道可下到田径场。'};
  }
  function trainingRooms(b,f,grid,H,V){
    const W=grid.at(-1)-grid[0];
    for(let j=0;j<2;j++){
      const width=W*.42,u=mix(grid[0],grid.at(-1),j?.737:.263),v=f.d*.17;
      const room=f.sub(u,v,width,19.12);
      room.box(steelGray,0,4.19,0,width,8.36,19.1);
      room.box(white,0,4.54,0,width+.71,.51,19.8);
      room.box(white,0,.4,0,width+.51,.71,19.6);
      block(b,room,0,0,width,19.1,0,H-.48);
      const n=ceil(width/2.66);
      for(let k=0;k<n;k++)for(let i of [-1,1]){
        const x=width*((k+.5)/n-.5);
        kit.roomFace?.(room.a+(i<0?PI:0))
        room.box(glass,x,2.54,9.64*i,width/n-.121,3.34,.19);
        room.box(glass,x,6.68,9.64*i,width/n-.121,3.35,.19);
        kit.roomFace?.(null)
        room.box(white,x-width/(2*n),4.2,9.76*i,.108,8.43,.21);
      }
    }
  }

  const market=arcades(kit,detail,seedOf);
  const commons=residence(map,kit,{Frame,shell,block,finish,seedOf,detail,roof,stone,duct});
  const dining=diningHalls(kit,{Frame,finish,detail,seedOf});
  const life=westLife(kit,{Frame,block,finish,detail,seedOf,stone,roof,duct,court});
 const qing=qingTeng(map,kit,{Frame,global,block,finish,detail,seedOf,entry,duct,window,court,sportFinish,stone});
 const art=eastArt(map,kit,{Frame,block,finish,seedOf,detail,stone,concrete,duct,artLink,entry});
 const traditional=lakesideStudios(kit,{Frame,global,detail,block,finish,stone,tileRoof,seedOf});
 const former=oldOffice(kit,{Frame,block,detail,stone,concrete,roof,tileRoof,seedOf,finish});
 const courts=cloisters(map,kit,{Frame,detail,block,finish,stone,roof,tileRoof,seedOf,rail});
 const canal=waterCourt(map,kit,{Frame,stone,detail,block,finish,roof});
 const bank=riverside(map,kit,{Frame,block,detail,finish,roof,stone,duct,court});
 const international=exchangeCentre(map,kit,{Frame,block,finish,seedOf,detail,stone,concrete,duct});
 const cz=caizhen(map,kit,{Frame,global,block,detail,finish,seedOf,stone,roof,dim,duct});
 const westWing=westCampus(map,kit,{Frame,global,edges,dim,finish,seedOf,shell,entry,window,rail,duct,detail,stone,concrete,roof,residentialFinish});
  for(const b of (map.buildings||[])){
    if(b.invisible||b.type==='collider'||!b.poly||b.poly.length<3)continue;
    const id=b.id||'',nm=b.name||'';
    if(map.blenderIds?.includes(id)||(map.blenderGate&&id==='HX-GATE'))continue;
    if(abs(area(clean(b.poly)))<.5)continue;
    detail(false);
    kit.object?.(b);kit.roomBlock?.(b);
    if(id==='HD-GATE')eastGate(b);
    else if(id==='NS-GATE')southGate(b);
    else if(id.startsWith('HX-OLD-'))former(b);
    else if(id==='HX-TC'||id==='HX-KX')sciencePair(b);
    else if(id==='NS-HIGHBASE-1'&&b.annex){
      const base={...b,poly:b.body}
      ordinary(base)
      b.porch=base.porch
      b.collision=[b.body]
      sixth.hall(b)
      sixth.links(b)
    }
    else if(id==='NS-A6')cz.newWing(b);
    else if(id==='NS-HILLSIDE')westWing.hillside(b);
   else if(id.startsWith('NS-')&&b.type==='canteen')dining(b);
    else if(id.startsWith('NS-RISE-')||id.startsWith('NS-COMMON-'))commons(b);
    else if(/^NS-A[123]$/.test(id))westWing.teaching(b);
    else if(b.profile&&b.profile!=='wenlan'&&b.profile!=='slopeHouse')westWing.west(b);
    else if(id==='HX-GATE')mainGate(b);
    else if(id==='HX-HALL'||nm==='风则江大讲堂')hall(b);
    else if(id==='HX-TRACK')hexiStadium(b);
    else if(id==='NS-GYM')southSports(b);
    else if(/^HX-(?:D[1-9]|SERVICE|FOOD)$/.test(id))life.build(b);
    else if(id==='HX-GYM')bank.hall(b);
    else if(id==='HX-ARENA')bank.training(b);
    else if(id==='HX-GEO'||id==='HX-GEO-E')bank.build(b);
    else if(id.startsWith('HD-ART-')||/^HD-D[123]$/.test(id)||id.startsWith('HD-OLD'))art(b);
    else if(id.startsWith('HX-INT-')||id==='HX-VISIT')international(b);
    else if(id.startsWith('HD-INT-')){qing.wing(b);if(id==='HD-INT-1')art(b)}
    else if(id==='HX-STAGE')canal.stage(b);
    else if(b.type==='pavilion')pavilion(b);
    else if(id.startsWith('HX-STUDIO-'))traditional(b);
    else if(/^HX-(ZL|LG)-/.test(id))courts.build(b);
    else if(/^HX-(LIB|OLD)-/.test(id))academic(b);
    else if(id==='NS-A4'||id==='NS-A5')cz.heritage(b);
    else ordinary(b);
    detail(false);flush();
  }
  kit.roomBlock?.(null);
  assembleDoors(kit);
 kit.object?.({id:'HX-GALLERIES',name:'教学组团庭院连廊'});
  courts.links();flush();
  for(const r of map.roads||[])if(r.covered&&!r.under&&r.points?.length>1){kit.object?.(r);if(r.id?.startsWith('HX-LINK-'))canal.crossing(r,rail,tileRoof);else upperGallery(r);flush()}
  for(const o of map.fields||[]){
    if(o.building&&buildingIds.has(o.building))continue;
    if(!o.poly||o.poly.length<3)continue;
    kit.object?.(o);markedPitch(o);flush();
  }
  detail(false);
}
