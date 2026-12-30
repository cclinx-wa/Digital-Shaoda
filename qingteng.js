// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 95e3a3c61b7c6f49
// 青藤书院 · 河东校区。PLAN is stored on each building in map.json.
// DORM0, DORM1, DORM2, V14 and later campus visits give the architectural
// vocabulary. Individual room assignments and planting remain illustrative.
import {roofCut,plantWalls,plantLid} from './roofPlants.js'
import * as THREE from './three.module.js'
import {glazing,tube,plantPot,indoorFinish} from './rooms.js'
import {inscription} from './geology.js'
import {school} from './rock_letters.js'

const {PI,cos,sin,round,max,min,ceil,abs}=Math, sides=[-1,1],halfPI=PI/2
const clamp=(a,l,h)=>max(l,min(h,a))
const glass='glass',metal='metal'
const ink=0x242c33,slate=0x43484b,frame=0x3e4649,alum=0x9a9e9e,edge=0x252c31
const xPath=351,west=-467.57,low=-428.28,high=-507.38

export function qingTeng(map,kit,{Frame,global,block,finish,detail,seedOf,entry,duct,window,court,sportFinish,stone}){
  const positions=id=>map.buildings?.find(b=>b.id==='HD-INT-'+id)?.pavilions
  const frontOf=(f,s=1)=>f.sub(0,s*f.d/2,f.w,0,s>0?0:PI)
  const endOf=(f,s=1)=>f.sub(s*f.w/2,0,f.d,0,s*halfPI)
  const solid=(b,f,y,H)=>block(b,f,0,0,f.w,f.d,y,H)
  function panel(b,f,x,y,z,w,h,d,m){
    f.box(m,x,y,z,w,h,d)
    block(b,f,x,z,w,d,y-h/2,y+h/2)
  }
  function paver(f,m,x,z,w,d,y=.067){
    f.box(m,x,(y-.078)/2,z,w,y+.078,d)
    f.ground(x,z,w,d,y)
  }
  function pavilion([x,z,X,Z,,kind]){
    return new Frame({x:(x+X)/2,z:(z+Z)/2,
      w:kind==='turn'?Z-z:X-x,d:kind==='turn'?X-x:Z-z,a:kind==='turn'?-halfPI:0})
  }
  let chalk,louver,parapet
  function materials(){
    if(chalk)return
    chalk??=finish('concrete','河东细砂粉刷',3.21,`
      diffuseColor.rgb=mix(vec3(.759,.751,.723),diffuseColor.rgb,.139);
      diffuseColor.rgb*=1.-.095*(1.-smoothstep(.04,.587,sxP.y));
    `,0xe9e8e3)
    louver??=finish('concrete','铝格栅',1.36,`
      float blade=fract(sxP.y*14.);
      float slit=smoothstep(.04,.12,blade)*(1.-smoothstep(.71,.866,blade));
      float glint=1.-smoothstep(.024,.14,abs(blade-.67));
      float close=1.-smoothstep(.018,.095,fwidth(sxP.y));
      diffuseColor.rgb=vec3(.084,.09,.092)*mix(1.,.536+.61*slit+.69*glint,close)+diffuseColor.rgb*.032;
    `,0x515659)
    parapet??=finish('concrete','夹胶栏板',1.8,`
      vec3 d=normalize(cameraPosition-sxP);
      float fres=pow(1.-max(.0,abs(dot(d,normalize(sxN)))),3.);
      diffuseColor.rgb=mix(vec3(.17,.233,.263),vec3(.38,.464,.489),.71*fres+.093*sin(sxP.y*1.51))+.049*diffuseColor.rgb;
    `,0x899ca4)
  }
  // Retain balcony panels outside the two glazed gallery returns.
  // Cut the actual source boxes as well as the door in the rear facade:
  // piers, sill, grille fins and the balustrade all project past the door.
  function returnBay(f,x){
    const frame=Object.create(f),lo=x-1.02,hi=x+1.02,Y=3.617,H=6.081
    frame.box=(m,u,y,v,w,h,d,r)=>{
      const a=u-w*.5,b=u+w*.5,c=y-h*.5,t=y+h*.5
      if(a>=hi||b<=lo||t<=Y||c>=H||r)return f.box(m,u,y,v,w,h,d,r)
      const emit=(left,right,low,high)=>{
        if(right-left>.002&&high-low>.002)f.box(m,(left+right)*.5,(low+high)*.5,v,right-left,high-low,d)
      }
      emit(a,lo,c,t);emit(hi,b,c,t)
      emit(max(lo,a),min(hi,b),c,Y);emit(max(lo,a),min(hi,b),H,t)
    }
    // This original cross-wing landing sits above the room's balcony slab.
    const reach=1.647
    f.ground(x,reach*.5,2.043,reach,Y,true)
    f.box(chalk,x,Y-.123,reach*.5,2.04,.246,reach)
    for(const s of sides){
      f.box(alum,x+s*1.038,4.85,reach*.5,.062,2.469,reach)
      f.box(ink,x+s*.979,4.597,reach*.5,.067,.052,reach)
    }
    f.box(alum,x,H+.028,reach*.5,2.131,.069,reach)
    return frame
  }
  function home(b,part,i){
    const f=pavilion(part),index=+b.id.at(-1),key=part[5],main=i===0
    const n=b.floors,unit=3.276,H=part[4]-.029*i,podium=unit+.203
    const level=(H-podium-.413)/(n-1),seed=seedOf(b.id+'-'+key)
    const shadow=0x7c807f,plinth=0x666865,bright=0xc0c6c7
    const across=f.w>47,span=4.8
    solid(b,f,-.117,H)
    const plant=roofCut(kit,b)
    if(plant){
      const body=plant.deck.y-.684
      f.box(chalk,0,(body-.119)/2,0,f.w,body+.119,f.d)
      plant.box(f,chalk,0,(body+H)/2,0,f.w,H-body,f.d)
      const cap=plant.deck.y+.004
      plant.box(f,edge,0,(H+cap-.009)/2,0,f.w-.006,cap-H+.009,f.d-.006)
    }else{
      f.box(chalk,0,(H-.119)/2,0,f.w,H+.119,f.d)
      f.box(edge,0,H+.042,0,f.w-.006,.103,f.d-.006)
    }
    const turn=key==='turn',tail=i===b.pavilions.length-1
    const front=frontOf(f,main&&index===5?-1:1)
    const walls=[front,frontOf(f,main&&index===5?1:-1)]
    if(main||turn)walls.push(endOf(f,-1))
    if(tail)walls.push(endOf(f))
    for(const original of walls){
      const gallery=main&&(index===2&&abs(original.z+518.81)<.015||index===3&&abs(original.z+496.27)<.015)
      const e=gallery?returnBay(original,original.local(index===2?390.196:390.742,original.z)[0]):original
      const w=e.w,side=w<f.w-.3,paired=main&&original===front
      const u=w*.5,v=side?.362:1.476
      e.box(plinth,0,.13,.124,w+.16,.317,.303)
      e.box(chalk,0,H-.218,.138,w+.19,.462,.361)
      e.box(frame,0,H+.048,.14,w+.362,.128,.436)
      if(side){
        // Blank end walls return into the taller dark staircase reveal.
        const p=Math.sign(e.s+e.c)
        e.box(chalk,0,(H+.274)*.5,.177,w+.22,H-.274,.31)
        const t=(index%2?-1:1)*p*(w*.5-3.673)
        e.box(edge,t,(H-.186)/2,.382,1.246,H-.186,.096)
        for(let j=0;j<n;j++){
          const wide=(j+index)%3!==0
          e.box(wide?glass:louver,t,unit*(j+.495),.417,1.092,unit-.215,.094)
          detail(true)
          e.box(metal,t,j*unit+.143,.478,1.166,.052,.078)
          if(wide)e.box(frame,t-.224,unit*(j+.509),.487,.053,unit-.089,.071)
          detail(false)
        }
        detail(true)
        for(const dx of [-1,1])e.box(frame,t+dx*.63,H*.491,.479,.049,H*.982,.148)
        for(const dx of [-1,1])e.box(alum,dx*(w*.5-1.037),H*.472,.355,.076,H*.934,.096)
        detail(false)
        continue
      }
      const doors=e.balconyDoors(b,'vine')
      const deck=k=>doors?.[k]?.find(Boolean)?.y
      const lowest=deck(1)
      const trim=Number.isFinite(lowest)?podium+.1435-lowest+.012:0
      const pilaster=.526
      const split=across?(index===2?3.65:4.07):2.78
      const shoulder=(w-split)*.5,columns=max(1,round(shoulder/3.9)),pitch=(shoulder-.44)/columns
      const skinY=(H+podium)*.5
      const recess=H-podium
      // Floor-to-ceiling glazing, shallow plinth and black shadow gap.
      e.box(ink,0,podium-.566,.253,w,.698,.524)
      e.box(chalk,0,podium-.191-trim,.402,w+.31,.497,.843)
      e.box(edge,0,podium-.493,.537,w+.33,.112,.914)
      const half=paired?span*.5+.378:.025
      const panes=max(1,round((u-half)/1.706))
      const gw=(u-half-.215)/panes
      for(let sign of [-1,1]){
        for(let bay=0;bay<panes;bay++){
          const center=sign*(half+gw*(bay+.5))
          const tint=bay%7===4&&index%2?'darkglass':glass
          const high=podium-.78
          kit.roomFace?.(e.a)
          e.box(tint,center,.245+high/2,.136,gw-.007,high,.172)
          kit.roomFace?.(null)
          e.box(frame,center+sign*gw*.5,high*.5+.235,.269,.081,high+.012,.163)
          if(bay%4===0)e.box(chalk,center+sign*gw*.5,high*.5+.091,.287,.34,high+.328,.566)
          detail(true)
          e.box(frame,center,.275,.248,gw,.077,.105)
          e.box(alum,center,1.317,.228,gw,.028,.026)
          e.box(0xb9babc,center,1.348,.228,gw,.012,.02)
          if(bay%5===3)e.box(frame,center,high-.323,.28,gw,.065,.083)
          detail(false)
        }
        e.box(chalk,sign*(u-.151),podium*.5,.28,.366,podium,.576)
      }
      // Setback landing breaks the two banks of deep loggias.
      e.box(slate,0,skinY,.181,split+.362,recess,.459)
      for(let y=1;y<n;y++){
        const Y=podium+(y-.5)*level
        if(index===4||key==='end'||turn){
          e.box(glass,0,Y,.432,split-.495,level-.382,.141)
          e.box(ink,0,Y+.242,.538,split-.364,.083,.103)
          for(let j=-1;j<=1;j++)e.box(frame,j*(split-.501)*.254,Y,.538,.071,level-.296,.118)
        }else{
          e.box(louver,0,Y,.437,split-.123,level-.052,.152)
          e.box('darkglass',-.163*split,Y,.541,split*.416,level-.132,.136)
          e.box(frame,-.163*split,Y,.632,split*.441,.078,.081)
        }
      }
      for(let j of [-1,1])e.box(shadow,j*(split*.5-.081),skinY,.776,.064,recess,.644)
      for(let j of [-1,1]){
        const cx=j*(split*.5+shoulder*.5)
        const ledgeH=level*.145,deep=v+(index===5?-.123:0)
        const frontedge=deep-.101
        // Each bay is a short recess with a soffit, floor drain, and side return.
        e.box(chalk,cx,H-.292,deep*.5,shoulder,.587,deep)
        e.box(frame,cx,H+.032,deep*.5,shoulder+.055,.109,deep+.131)
        e.box(chalk,cx,podium-.052-trim,deep*.5,shoulder,.391,deep)
        e.box(frame,cx,podium-.258-trim,deep*.5,shoulder+.037,.058,deep+.052)
        for(let k=0;k<=columns;k++){
          const border=k===0||k===columns
          const x=cx+pitch*(k-columns*.5)
          e.box(chalk,x,skinY,deep*.5,border?.598:pilaster,recess-.168,deep)
          if(border)continue
          detail(true)
          for(let sign of [-1,1])e.box(0xdbdcd7,x+sign*pilaster*.466,skinY,deep-.031,.033,recess-.36,.093)
          detail(false)
        }
        for(let k=1;k<n;k++){
          const row=doors?.[k],base=deck(k)
          const y=base==null?podium+(k-1)*level:base+.004-ledgeH*.5
          const bottom=y+ledgeH*.5
          const soffit=k===n-1?H-.5855:deck(k+1)==null?podium+k*level-ledgeH*.5:deck(k+1)+.004-ledgeH
          const h=base==null?level-ledgeH:soffit-bottom,mid=bottom+h*.5
          e.box(chalk,cx,y,deep*.5,shoulder,ledgeH,deep)
          detail(true)
          e.box(0x8c9090,cx,y-ledgeH*.51,deep-.114,shoulder-.052,.026,.047)
          e.box(0xb8bbba,cx,y+ledgeH*.498,deep-.107,shoulder-.068,.031,.072)
          detail(false)
          for(let col=0;col<columns;col++){
            const x=cx+pitch*(col+.5-columns*.5),open=pitch-pilaster
            const gate=row?.[j<0?col:col+columns]
            // The west return meets the solid end of the adjacent wing.
            // In those shared bays a full-height pane would look straight
            // at the edge of a masonry post only half a metre away.
            if(plant&&turn&&e.s<-.98&&!gate&&j>0&&
              (index===3&&col===0||index===5&&col===1)){
              e.box(chalk,x,mid,.104,open+.029,h+.041,.208)
              continue
            }
            const ac=gate?.ac??(((col+index)%2===1?1:-1)*j)
            // Near the gallery the left return is only a shallow service strip.
            const reveal=gate&&ac*(x+ac*open*.5-(gate.u+ac*(gate.w*.5+.093)))
            const equipment=gate?.shared?clamp(reveal,.122,.932):clamp(open*.235,.684,.932)
            const light=open-equipment
            const l=x-ac*equipment*.5,r=x+ac*light*.5
            const tint=seed(k+col*83,j)>.789?'lit':glass
            // Shared workroom at the bend in the last housing wing.
            if(!gate&&(turn||index===5)&&col===2){
              e.box(ink,x,mid,.648,open+.006,h,.213)
              window(e,x,mid,open-.154,h-.162,tint,frame,.777,3,false)
              e.box(alum,x,mid-h*.5+.049,.997,open,.093,.46)
              continue
            }
            const floor=bottom
            if(gate){
              e.sidelights(gate,l,light-.024,(a,width)=>{
                kit.roomFace?.(e.a)
                e.box(tint,a,mid,.179,width,h-.074,.097)
                kit.roomFace?.(null)
                detail(true)
                for(const sign of sides)e.box(frame,a+sign*(width-.032)*.5,mid,.233,.032,h,.059)
                if(width>.588)e.box(frame,a,mid,.235,.043,h,.073)
                for(const offset of [.041,h*.746,h-.041])e.box(frame,a,bottom+offset,.239,width,.052,.071)
                detail(false)
              })
            }else{
              e.box(edge,x,mid,.103,open+.029,h+.041,.208)
              kit.roomFace?.(e.a)
              e.box(tint,l,mid,.224,light-.041,h-.078,.113)
              kit.roomFace?.(null)
            }
            e.box(shadow,r,mid,.297,equipment,h-.031,.553)
            e.box(louver,r,mid,frontedge-.103,equipment-.043,h-.059,.142)
            e.box(frame,x,mid+h*.5-.041,frontedge-.024,open,.091,.094)
            e.box(frame,x,mid-h*.5+.046,frontedge-.024,open,.091,.12)
            e.box(parapet,l,floor+.525,frontedge,light-.053,.899,.053)
            e.box(bright,l,floor+1.009,frontedge+.015,light+.017,.059,.077)
            e.box(alum,l-ac*light*.488,floor+.548,frontedge+.011,.053,.998,.062)
            e.box(frame,l+ac*light*.49,mid,frontedge-.066,.086,h,.151)
            detail(true)
            if(!gate){
              e.box(frame,l,mid,.319,.057,h,.111)
              e.box(frame,l,mid+h*.245,.324,light,.059,.102)
            }
            e.box(alum,l,floor+.567,frontedge+.029,.041,.909,.043)
            e.box(frame,l,floor+.109,frontedge+.042,light,.064,.027)
            for(let dy of [0,1]){
              e.box(alum,r,mid+(dy-.5)*(h-.109),frontedge-.02,equipment-.045,.035,.055)
              for(let sign of [-1,1])e.box(0xacaeac,l+sign*light*.359,floor+.206+.643*dy,frontedge+.031,.053,.068,.044)
            }
            // Real fins for grazing angles complement the distant shader pattern.
            const count=Math.ceil(h/.181)
            for(let t=0;t<count;t++)e.box(0x74797b,r,floor+(t+.5)*h/count,frontedge-.01,equipment-.092,.022,.104)
            detail(false)
          }
        }
      }
    }
    if(main){
      entry(front,b,span,unit-.32,2.35,true)
      paver(front,walk,0,3.52,6.191,7.1,.054)
    }
    if(f.w<21)return
    // Keep the perimeter curb, leaving clear paths between attached wings.
    if(plant&&main)for(const [p,q] of plant.deck.zones[0].guard){
      const a=global.sub((p[0]+q[0])/2,(p[1]+q[1])/2,Math.hypot(p[0]-q[0],p[1]-q[1]),0,
        Math.atan2(p[1]-q[1],q[0]-p[0]))
      a.box(chalk,0,H+.192,0,a.w+.112,.404,.228)
      a.box(metal,0,H+.418,0,a.w+.126,.058,.313)
    }
    for(let i of [-1,1]){
      if(!plant){
        const x=i*(f.w*.5-1.462)
        f.box(chalk,x,H+.192,0,.228,.404,f.d-.562)
        f.box(metal,x,H+.418,0,.331,.058,f.d-.449)
        f.box(chalk,0,H+.184,i*(f.d*.5-.33),f.w-.43,.384,.227)
        f.box(frame,0,H+.394,i*(f.d*.5-.33),f.w-.356,.053,.313)
      }
      const a=f.w*(.174+(index%3)*.035)
      const service=plant&&turn&&index===3&&i>0?1.746:1.52
      f.box(0x888d8d,i*a,H+.131,service,6.301,.266,2.62)
      detail(true)
      for(let k=-1;k<=1;k++)duct(f,i*a+1.894*k,H+.266,service,1.689)
      detail(false)
    }
    if(plant){
      // The two horizontal louvers remain on the long walls. The short
      // end takes the service entrance. Keep at least 2.15 m headroom.
      const e=plant.deck.links.find(e=>e.pump&&Math.hypot(e.c[0]-f.x,e.c[1]-f.z)<2.8)
      const side=f.local(...e.c)[0]>0?'+x':'-x'
      plantWalls(f,chalk,.15,-.11,4.681,4.036,plant.deck.y,H+2.304,side,e.w,e.h)
    }else f.box(chalk,.15,H+1.105,-.11,4.681,2.236,4.036)
    if(plant)plantLid(f,frame,.15,H+2.358,-.11,4.92,.109,4.35,4.381,3.736)
    else f.box(frame,.15,H+2.288,-.11,4.92,.109,4.35)
    for(let i of [-1,1])f.box(louver,.15,H+1.659,-.11+i*2.014,3.567,.619,.057)
  }

  // The two faces of each gate share the same clear width. A second
  // dark frame hangs a short distance forward of the pale lintel.
  function arch(b,x,z,left,right,gap=11.266,d=3.762){
    const wall=chalk,full=right-left
    const f=new Frame({x,z,w:full,d,a:-halfPI})
    const mid=(left+right)/2,Y=3.162,H=3.886
    const coping=0x313639,rail=0x848c8d,base=0x78756e
    // The projecting balcony carries over the end of each masonry pier.
    // Step the coping down under the original slab and retain the full arch.
    const crest=full-4.46
    f.box(wall,mid,(H+Y)/2,0,crest,H-Y,d)
    f.box(coping,mid,H+.068,0,crest+.022,.127,d+.226)
    f.box(0xbabcb9,mid,H+.157,0,crest-.077,.064,d-.341)
    f.box(0x929392,0,Y-.047,0,gap,.094,d-.281)
    block(b,f,mid,0,crest,d,Y-.122,H+.171)
    for(let sign of [-1,1]){
      const end=sign>0?right:left
      const w=Math.abs(end)-gap/2,x=sign*(gap+w)*.5
      f.box(wall,x,Y*.493,0,w,Y*1.015,d)
      f.box(base,x,.162,0,w+.026,.346,d+.016)
      f.box(0xa8acab,sign*(gap/2+.009),Y*.499,0,.032,Y*.972,d-.076)
      block(b,f,x,0,w,d,-.182,Y+.032)
      f.box(coping,end-sign*1.115,Y+.062,0,2.23,.108,d+.056)
      detail(true)
      for(let side of [-1,1]){
        const z=side*(d/2+.006)
        f.box(0xbdbcb5,mid,H-.091,z,crest-.238,.049,.027)
        f.box(0xbcbcb5,x,.492,z,w-.116,.018,.021)
        for(let i=1;i<=3;i++)f.box(0xbcbdb5,x+w*(i/4-.5),Y*.597,z,.013,Y*.87,.015)
        f.box(coping,0,Y-.092,z,gap+.042,.146,.206)
        f.box(rail,0,Y+.023,z+side*.107,gap+.12,.065,.061)
        f.box(base,end-sign*1.064,Y*.453,z+side*.034,.081,Y*.902,.079)
        // A slim fitting at each end of the white walk.
        const u=sign*(gap*.5+.641)
        f.box(slate,u,1.899,z,.168,.543,.224)
        f.box('lit',u,1.929,z+side*.117,.061,.437,.019)
      }
      detail(false)
    }
    detail(true)
    for(let i=-10;i<=10;i++){
      const v=i*d/23.111
      f.box(i%3?0xaba699:0xbeb8af,0,Y-.123,v,gap-.021,.063,.149)
    }
    for(const side of [-1,1]){
      const x=side*gap*.293
      f.box(coping,x,Y-.151,0,.162,.042,2.646)
      f.box('lit',x,Y-.17,0,.087,.028,2.427)
    }
    detail(false)
    for(const s of sides){
      f.box(coping,0,Y-.091,s*(d/2+.315),gap+.88,.181,.632)
      for(const side of sides){
        const u=side*(gap/2+.073)
        f.box(slate,u,Y*.5,s*(d/2+.113),.141,Y,.201)
      }
    }
  }
  const walk=finish('stone','河东院地花岗岩',2.836,`
      vec2 p=sxP.xz-vec2(378.72,-467.57);
      p.y+=.217;
      p/=vec2(.931,.747);
      vec2 block=floor(p);
      float t=fract(sin(dot(block,vec2(43.632,52.19)))*5172.41);
      vec2 seams=abs(fract(p+.5)-.5);
      float dist=min(seams.x,seams.y);
      float rect=1.-smoothstep(.001,.009+min(.064,.45*fwidth(dist)),dist);
      vec3 stone=mix(vec3(.421,.394,.343),diffuseColor.rgb,.326);
      diffuseColor.rgb=stone*(.965+.079*t-.301*rect*(1.-smoothstep(.025,.183,fwidth(p.x))));
    `,0xd6cec1)

  const facade=finish('stone','青藤学院浅灰石',3.614,`
    vec2 wall=abs(sxN.x)>.66?sxP.zy:sxP.xy;
    vec2 u=abs(fract((wall+vec2(.167,-.212))/vec2(1.34,.529)+.5)-.5);
    float j=1.-smoothstep(.001,.004+min(.071,.44*fwidth(wall.y)),min(u.x,u.y));
    diffuseColor.rgb=mix(vec3(.588,.592,.587),diffuseColor.rgb,.206)*(1.-.171*j-.089*(1.-smoothstep(.18,.51,sxP.y)));
  `,0xd7d7d2)
  const darkPave=finish('stone','青藤院内乌金石',2.194,`
    vec2 u=(sxP.xz-vec2(303.,-500.))/vec2(.693,.471);
    float variation=fract(sin(dot(floor(u),vec2(31.371,37.15)))*4726.3119);
    vec2 seam=abs(fract(u+.5)-.5);
    float groove=1.-smoothstep(.002,.005+min(.1,.37*fwidth(u.x)),min(seam.x,seam.y));
    diffuseColor.rgb=(.026+.202*diffuseColor.rgb)*vec3(.907,.979,1.14)*(.81+variation*.42+.48*groove*(1.-smoothstep(.05,.272,fwidth(u.x))));
  `,0x383e43)
  if(darkPave?.isMaterial){darkPave.roughness=.398;darkPave.metalness=.063}
  const light=tube(kit),clear=glazing(kit)
  const colour=indoorFinish(kit,'青藤书院接待室',`
    vec3 key=vec3(1.,.849,.677);
    outgoingLight+=diffuseColor.rgb*mix(vec3(.124,.131,.142),.316*key,sxNight);
  `)
  function schoolLetters(f){
    const x=.33
    f.box(facade,0,2.224,.133,9.241,4.488,.343)
    f.box(0xb3afa5,0,.155,.268,9.246,.311,.096)
    f.box(0x82837c,0,.304,.326,9.251,.063,.075)
    const navy=0x17427b
    inscription(kit,f,school,x,2.461,.304,3.829,.514,.064,navy)
    // An original simplified globe badge. The small type is represented
    // by a ring and stars, not a claim to reproduce the official seal.
    if(kit.batch){
      const plate=new THREE.CircleGeometry(.5,56)
      const pos=(w,v,m)=>{let [X,Z]=f.p(x,v);kit.batch(plate,m,X,3.344,Z,w,w,1,f.a)}
      pos(.741,.312,0x454b55)
      pos(.701,.332,0xeff2ee)
      pos(.639,.334,0x275280)
      pos(.628,.337,0xf2f1ec)
      pos(.438,.339,navy)
      for(let k=0;k<36;k++){
        const a=k*PI/18
        f.box(k%4?navy:0x769dbe,x+.266*cos(a),3.344+.266*sin(a),.342,.018,k%5?.031:.045,.008)
      }
      const islands={length:1,rings:[
        [[-481,98,-374,244,-291,263,-210,387,-125,369,-124,238,15,321,149,294,278,398,389,206,327,140,269,188,222,49,167,109,129,21,34,15,130,-108,57,-176,-20,-47,-67,-108,-103,-18,-227,42,-182,93,-242,155,-278,89,-390,39]],
        [[-444,-44,-352,12,-233,-24,-131,-52,-130,-126,-6,-143,-130,-245,-162,-336,-219,-393,-295,-289,-299,-188,-383,-170]],
        [[163,-250,253,-209,309,-231,347,-321,231,-374,209,-338,125,-327]],
        [[193,-79,267,-138,361,-117,346,-169,260,-171,146,-133]]
      ]}
      inscription(kit,f,islands,x,3.344,.342,.428,.408,.009,0xeff3ed)
    }
    const [u,v]=f.p(x,.352)
    kit.label('School of International Education',u,2.029,v,3.788,.328,f.a,'#171e2b',null,{
      width:1600,height:144,draw(ctx,w,h){
        ctx.font='bold italic 109px Georgia,serif'
        ctx.fillText('School of International Education',w/2,h/2,w*.994)
      }
    })
    detail(true)
    for(const s of sides){
      f.box(0x474b47,x+s*1.86,4.243,.413,.18,.139,.286)
      f.box(light,x+s*1.86,4.174,.461,.144,.019,.134)
    }
    detail(false)
  }
  function vase(f,x,y,z,h,tint=0x527a45){
    f.cyl(0x83786b,x,y+h*.136,z,h*.163,h*.113,h*.273,13)
    f.cyl(0xc8bda7,x,y+h*.267,z,h*.167,h*.169,h*.046,13)
    f.cyl(0x53412e,x,y+h*.291,z,h*.144,h*.146,h*.013,13)
    plantPot(kit,f,x,y+h*.279,z,h*.887,tint)
  }
  // The volume behind the glazing has a reception corner and a long
  // seminar table. Furnishings are not cutouts of the visiting group.
  function salon(f,H){
    const L=f.w,D=f.d,e=endOf(f),chairs=6
    const lining=0xede8e1,pale=0xd4cabd,brown=0xa77551,rim=0x524338
    kit.paint?.(colour)
    e.box(pale,0,.076,-D/2+1,D,.149,D-2)
    e.box(lining,0,4.297,-D/2+1,D,.337,D-2)
    e.box(lining,0,4.391,-D+1.907,D,8.836,.257)
    for(const s of sides)e.box(lining,s*(D*.5-.161),4.39,-D/2+.937,.341,8.771,D-2.1)
    e.box(0xa08d71,-3.17,1.372,-D+2.113,7.233,2.496,.539)
    e.box(rim,-3.17,1.681,-D+2.382,6.716,1.707,.035)
    const seed=seedOf('study')
    for(let j=0;j<6;j++){
      const x=-5.941+j*1.106
      e.box(brown,x+.531,1.681,-D+2.481,.053,1.704,.323)
      for(let k=0;k<3;k++){
        e.box(brown,x,.823+k*.571,-D+2.466,1.107,.048,.475)
        for(let i=0;i<7;i++){
          const a=seed(i+7*j,k)
          e.box([0x9c4a38,0x927354,0xb4a783,0x71563b,0x344053][Math.floor(a*5)],
            x-.414+i*.103,1.017+.571*k,-D+2.533,.088,.311+.092*a,.251)
        }
      }
    }
    const q=e.sub(-3.646,-6.827)
    q.box(brown,0,.914,0,1.634,.073,7.481)
    q.box(rim,0,.843,0,1.536,.078,7.311)
    for(const s of sides){
      for(const z of [-3.41,0,3.41])q.box(rim,s*.644,.49,z,.081,.757,.136)
      for(let i=0;i<chairs;i++){
        const z=i*1.144-2.814+s*.071
        const p=q.sub(s*(1.174+.05*sin(i*2)),z)
        p.box(0x43372e,0,.576,0,.499,.091,.553)
        p.box(0x38332f,s*.233,.793,0,.108,.528,.553)
        p.box(0x645447,s*.24,1.057,0,.097,.069,.554)
        detail(true)
        for(const t of sides){
          p.box(0x676361,.012,.631,t*.282,.422,.036,.032)
          for(const a of sides)p.box(0x55565a,a*.184,.351,t*.216,.032,.409,.037)
        }
        q.box(0xf7eedc,s*.574,.959,z,.307,.011,.216,.021*i)
        q.box(0x6d7074,s*.593,.966,z+.152,.136,.009,.013)
        q.cyl(0xf2ece0,s*.341,1.013,z-.19,.044,.041,.112,9)
        detail(false)
      }
      q.box(light,s*.71,4.109,0,.061,.048,7.145)
    }
    e.box(0xb08863,3.366,.636,-3.191,4.973,.994,.839)
    e.box(0xefe0c9,3.366,1.158,-3.157,5.131,.098,.957)
    e.box(0x795b41,3.366,.441,-2.76,4.814,.076,.018)
    e.box(0x2e353a,4.59,1.521,-3.299,.876,.472,.071)
    e.box(0x363738,4.59,1.284,-3.361,.081,.196,.055)
    e.box(0x50534f,4.59,1.216,-3.361,.413,.029,.217)
    e.box(0xefdacc,3.541,2.114,-5.862,7.591,4.171,.217)
    e.box(rim,3.532,2.169,-5.73,5.28,1.507,.083)
    // The named photo exhibit is now on the usable wall inside room 113.
    detail(true)
    for(let j=0;j<12;j++)for(let k=0;k<4;k++){
      const x=1.169+j*.429,y=1.653+k*.342,v=seed(k,j)
      const p=e.sub(x,-5.662)
      p.box(0xeee2d3,0,y,0,.387,.289,.021)
      p.box([0x945146,0xbb7679,0x525456,0xb79563][Math.floor(v*4)],0,y,.012,.356,.253,.008)
      p.box(0xdec69f,.031,y-.024,.017,.117+v*.134,.049,.005)
    }
    for(let j=0;j<4;j++){
      const x=1+j*1.596
      e.cyl(ink,x,4.011,-4.428,.053,.066,.197,9)
      e.cyl(light,x,3.91,-4.428,.053,.052,.014,9)
    }
    detail(false)
    vase(e,6.375,.159,-1.898,1.816)
    vase(e,.626,.159,-2.396,1.342,0x487a42)
    // Shelving, cabinet fronts and benches on the upper landing.
    for(const s of sides){
      e.box(0xd4c6b6,3.41*s,5.558,-6.637,5.886,2.282,.785)
      for(let j=0;j<4;j++){
        e.box(0x60564a,3.41*s,4.76+j*.481,-6.187,5.881,.054,.38)
        e.box(brown,(1.154+j*1.614)*s,4.837,-2.842,1.422,.088,.731)
        e.box(rim,(1.154+j*1.614)*s,4.661,-2.842,1.234,.374,.566)
      }
      e.box(light,s*3.817,H-.396,-4.712,5.184,.044,.073)
    }
    kit.paint?.(null)
    e.box(clear,0,H*.49,.016,D-.126,H-.206,.068)
    for(let j=0;j<=10;j++)e.box(ink,D*(j/10-.5),H*.49,.024,.108,H-.141,.252)
    for(let h of [.217,2.882,4.082,4.462,H-.236])e.box(ink,0,h,.038,D,.112,.234)
    for(let j=0;j<5;j++)e.box(edge,0,4.122+j*.092,.168,D,.053,.049)
    f.box(ink,0,H-.181,0,L+4.642,.346,D+5.912)
    f.box(0x31373b,0,H+.027,0,L+4.778,.145,D+6.048)
    for(const s of sides)for(let j=0;j<=6;j++)e.box(slate,s*(.236+1.439*j),H-.386,.966,.073,.074,2.579)
    for(const s of sides)f.box(chalk,0,H*.484,s*(D*.5-.051),L,H-.363,.176)
    f.box(chalk,-L*.5,H*.488,0,.199,H-.232,D)
    f.box(chalk,-D*.5+.867,H*.48,0,L-D+1.786,H-.39,D)
    paver(e,walk,0,1.089,D+1.262,2.306,.107)
  }

  function schoolWing(b,part){
    const f=pavilion(part),H=part[4],name=part[5],W=f.w,D=f.d
    solid(b,f,-.097,H)
    if(name==='black'){salon(f,H);return}
    const cap=H>6?2:1,height=(H-.326)/cap
    f.box(chalk,0,H*.5-.068,0,W,H+.139,D)
    f.box(ink,0,H-.034,0,W+.126,.095,D+.126)
    f.box(0x383a3e,0,H+.023,0,W-.349,.053,D-.349)
    if(cap===2&&W>14){
      for(const s of sides)duct(f,s*W*.204,H+.056,-1.436,1.176)
    }
    const facing={
      meeting:['north','west'],school:['sign','north'],annex:['west'],low:['portico'],
      library:['west','south','east'],studio:['east'],glass:['east','west'],
      forum:['front','north','east','west'],south:['north','south','west']
    }
    for(const face of facing[name]){
      const e=face==='west'?endOf(f,-1):face==='east'||face==='sign'?endOf(f):frontOf(f,face==='north'?-1:1)
      const W=e.w,facadeEdge=face==='sign',glazed=name==='glass'||name==='library'&&face==='east'
      const sunken=face==='north'&&name==='south'||name==='low'
      e.box(0xb4aa99,0,.164,.071,W,.339,.199)
      kit.roomFace?.(e.a)
      for(let i=0;i<cap;i++){
        const y=i*height+.079
        const start=face==='front'&&!i?3.591:facadeEdge&&!i?4.64:.027
        const pier=sunken?5.442:glazed||facadeEdge?1.443:3.373
        const cnt=max(1,round((W/2-start-.09)/pier)),pitch=(W/2-start-.09)/cnt
        const z=glazed||facadeEdge?.29:.154
        const h=sunken?1.812:glazed||facadeEdge?height-.392:height-1.069
        for(const s of sides){
          for(let k=0;k<cnt;k++){
            const x=s*(start+pitch*(.5+k)),tint=sunken?'darkglass':(i+k+name.length)%5===3&&!facadeEdge?'lit':glass
            const mid=y+height/2+.071,w=pitch-(sunken?.546:glazed||facadeEdge?.031:.439)
            e.box(edge,x,mid,z*.7,w+.077,h+.046,.172)
            window(e,x,mid,w,h,tint,frame,z+.063,max(1,round(w/1.351)),!glazed)
            if(glazed||facadeEdge){
              e.box(ink,x+s*w*.5,mid,z+.158,.071,h+.192,.187)
              e.box(ink,x,mid+h*.5,z+.139,pitch,.127,.214)
              e.box(ink,x,mid-h*.5,z+.117,pitch,.088,.162)
            }else{
              e.box(chalk,x,mid-h/2-.136,z+.239,w+.278,.144,.581)
              e.box(0x9b998e,x,mid-h/2-.056,z+.362,w+.348,.052,.346)
            }
          }
        }
        if(glazed||facadeEdge&&i===1){
          e.box(ink,0,y+height-.019,.27,W+.271,.207,.525)
          e.box(ink,0,y+.136,.248,W+.118,.326,.487)
        }
      }
      kit.roomFace?.(null)
      if(facadeEdge)schoolLetters(e)
      if(sunken){
        const n=round(W/5.413)
        for(let j=0;j<=n;j++)panel(b,e,(j/n-.5)*(W-.472),1.889,1.861,.589,3.874,.757,chalk)
        panel(b,e,0,3.77,1.094,W,.68,2.212,chalk)
        e.box(ink,0,4.137,1.104,W+.151,.092,2.268)
        paver(e,walk,0,1.185,W,2.48,.138)
      }
      if(face==='front'){
        b.sign='国际教育学院'
        entry(e,b,6.046,3.359,2.184,true)
        delete b.sign
        paver(e,walk,0,2.286,12.177,4.689,.076)
      }
    }
  }
  // A real, see-through upper gallery. It turns east of the gate axis.
  function bridge(b,f,cross=false){
    const y=3.346,H=6.988,W=f.w,d=f.d,h=H-y,level=y+.2755
    // Taper the cross piece into both source returns. Doors and rails of
    // the adjoining loggias remain outside the gallery slab and roof.
    if(cross)for(const s of sides){
      const u=s*(W*.5-.034),mid=s<0?0:-.546
      for(const [a,z] of [[-d*.5,mid-1.018],[mid+1.018,d*.5]]){
        const w=z-a,v=(a+z)*.5
        f.box(clear,u,5.195,v,.070,3.162,w)
        f.box(ink,u,4.568,v,.124,.077,w)
        for(const k of [a,z])f.box(ink,u,5.201,k,.114,3.157,.075)
      }
      f.box(edge,u,6.438,mid,.124,.709,2.071)
    }
    // Only the deck and roof are full rectangles. The long glass sides
    // are individually indexed and cropped at the T, including rails.
    solid(b,f,y-.2395,level-.018)
    solid(b,f,H-.2085,H+.2545)
    f.ground(0,0,W+.012,d,level,true)
    f.box(edge,0,y,0,W,.479,d+.051)
    f.box(0x272e31,0,H,0,W+.124,.417,d+.442)
    f.box(0x172123,0,H+.173,0,W+.116,.163,d+.686)
    f.box(0x656660,0,y+.236,0,W,.079,d-.113)
    const n=ceil(W/1.442)
    for(let s of sides){
      const ranges=cross&&s>0?[[-W*.5,-2.402-2.67],[-2.402+2.67,W*.5]]:[[-W*.5,W*.5]]
      for(const [start,end] of ranges){
        const centre=(start+end)*.5,width=end-start,m=ceil(width/1.442)
        f.box(clear,centre,y+h*.5,s*(d*.5-.053),width,h-.259,.073)
        for(let j=0;j<=m;j++)f.box(ink,start+width*j/m,y+h*.503,s*d*.5,.077,h-.154,.194)
        for(const a of [.418,.593,1.309,h-.331])f.box(ink,centre,y+a,s*d*.5,width,.081,.188)
        kit.site?.('青藤书院玻璃连廊',f.p(start+width*.5/m,s*(d*.5-.053)),y+2.12,.052)
      }
      for(let j=0;j<=n-1;j+=3){
        const v=W*((j+.5)/n-.5)
        f.box(light,v,H-.229,1.338*s,.847,.052,.037)
      }
      detail(true)
      for(let j=0;j<10;j++)f.box(0x343a3c,0,y-.221,s*(.133+j*.21),W,.093,.084)
      detail(false)
    }
    for(let j=0;j<n;j+=4){
      f.box(0x292f33,W*((j+.5)/n-.5),y-.227,0,.235,.146,2.669)
      f.box(light,W*((j+.5)/n-.5),y-.303,0,.112,.021,2.627)
    }
  }
  function gateLane(b){
    const westLink=new Frame({x:365.71,z:-509.91,w:43.664,d:5.521})
    bridge(b,westLink)
    bridge(b,new Frame({x:390.196,z:-507.508,w:19.402,d:5.302,a:-halfPI}),true)
    // The west hall stands 504.5 mm higher than the suspended deck.
    // Return the window sill and a continuous handrail along both sides.
    const base=3.6215,landing=4.126,z0=-509.91,X=345.18,run=1.54/3
    for(let i=-1;i<=2;i++){
      const a=i<0?343.884:X+run*i,c=X+run*(i+1),w=c-a,x=(a+c)*.5
      const y=landing-(landing-base)*max(0,i)/3
      global.box(0x96928c,x,(y+base)/2-.033,z0,w,y-base-.018,5.282)
      global.box(0xb3afa5,x,y-.021,z0,w-.001,.042,5.277)
      global.ground(x,z0,w+.001,5.306,y,true)
      if(i>=0)global.box(0x525457,c-.044,y+.001,z0,.031,.002,5.235)
    }
    for(const s of sides){
      const v=z0+s*2.505
      global.beam(alum,[343.93,landing+.923,v],[X+run*.82,landing+.923,v],.048,.05)
      global.beam(alum,[X+run*.82,landing+.923,v],[346.98,base+.923,v],.048,.05)
      for(let i=0;i<=3;i++)global.box(alum,X+i*run,landing+.394-i*(landing-base)/3,v,.042,1.046,.042)
    }
    // Under the two occupied ends the old block hid a complete run of
    // low windows. Keep its load path and footprint with paired piers.
    // Physical footings, beam and render instances share every dimension.
    const occupied=kit.floorPlans?.buildings?.some(q=>q.id===b.id)
    for(const [x,z,l,d]of [[345.87,-509.91,1.026,5.229],[389.86,-498.623,4.78,1.523]]){
      if(!occupied){
        panel(b,global,x,1.568,z,l,3.347,d,chalk)
        global.box(0x999791,x,.171,z,l+.041,.337,d+.036)
        continue
      }
      const f=global.sub(x,z,max(l,d),min(l,d),l>d?0:halfPI)
      const post=.692
      panel(b,f,0,2.944,0,f.w,.596,f.d,chalk)
      for(const side of sides){
        const u=side*(f.w-post)*.5
        panel(b,f,u,1.325,0,post,2.65,f.d,chalk)
        f.box(0x999791,u,.174,0,post+.046,.342,f.d+.048)
        f.box(0x989e9c,u,2.626,0,post+.047,.071,f.d+.041)
        f.box(ink,u-side*.378,1.95,0,.052,.428,.165)
        f.box(light,u-side*.409,1.949,0,.016,.31,.102)
      }
      kit.site?.('青藤书院连廊端柱',f.p((f.w-post)*.5,0),1.77,.051)
    }
    for(const [x,z,l,d]of [[364.29,-511.985,1.348,1.179],[389.232,-514.848,2.936,1.512]]){
      panel(b,global,x,1.568,z,l,3.347,d,chalk)
      global.box(0x999791,x,.171,z,l+.041,.337,d+.036)
    }
    paver(global,walk,356.377,-522.76,23.188,29.784,.071)
    paver(global,darkPave,356.804,-506.81,24.591,5.914,.068)
    paver(global,walk,xPath,-492.235,4.797,30.705,.073)
    paver(global,darkPave,347.307,-490.241,4.41,26.104,.048)
    paver(global,walk,364.885,-501.17,28.333,3.748,.075)
    paver(global,darkPave,368.861,-504.118,29.831,2.671,.056)
    paver(global,walk,410.763,high,86.72,5.349,.078)
    for(const x of [352.781,354.629,356.51,358.392,360.243,362.093]){
      global.box(0x373a38,x,.111,-512.686,1.384,.117,.258)
      global.box(alum,x,.168,-512.672,1.391,.032,.205)
    }
    paver(global,darkPave,311.472,-504.239,19.254,23.524,.069)
    paver(global,walk,312.024,-491.178,19.347,2.328,.072)
    paver(global,walk,319.401,-496.124,3.336,14.493,.082)
    paver(global,walk,327.385,-496.007,18.715,4.603,.084)
    paver(global,walk,291.035,-494.928,21.641,12.436,.067)
    for(const [x,z,w,d]of [[315.131,-512.143,4.732,4.418],[286.159,-496.218,3.92,3.588]]){
      global.box(0x55554f,x,.198,z,w,.331,d)
      global.box(slate,x,.361,z,w+.114,.082,d+.147)
      global.box('grass',x,.412,z,w-.433,.067,d-.389)
      global.ground(x,z,w,d,.411)
      for(const s of sides)global.box(0x7b756b,x+w*.217*s,.426,z+d*.437,.89,.063,.42)
    }
    // Stepping slabs on the garden side of the central court.
    for(const [x,z,w,d]of [[360.93,-491.992,12.876,2.899],[360.442,-488.472,9.461,2.796],
      [360.324,-483.86,12.146,3.765],[362.592,-479.943,8.803,1.936],[360.232,-476.866,10.112,1.526]]){
      global.box(0x85817b,x,.047,z,w+.36,.082,d+.461)
      for(const s of sides)global.box(0x484a44,x+w*.51*s,.077,z,.127,.109,d+.301)
      const n=round(w/3.22),step=w/n
      for(let j=0;j<n;j++){
        const v=x+step*(j+.5-n/2),alt=(j+Math.round(z))%2===0
        const y=alt?.26:.208
        paver(global,alt?stone:0x98978d,v,z,step-.052,d,y)
        global.box(0x706c64,v,y-.061,z+d/2,step-.074,.023,.016)
      }
    }
    for(const s of sides){
      const z=-487.466+2.194*s
      global.box(0x52524a,361,.237,z,5.438,.293,.841)
      global.box(0x847b70,361,.394,z,5.706,.126,.917)
      global.ground(361,z,5.71,.92,.455)
    }
  }

  function garden(b){
    // Connect each court to the two wings. All measurements are metres.
    arch(b,388.613,west,-11.31,10.283)
    arch(b,406.049,west,-11.253,9.714,10.45,3.218)
    arch(b,432.126,west,-11.217,9.691,10.38,3.418)
    arch(b,373.946,low,-12.369,14.544,9.784,3.985)
    arch(b,410.557,low,-11.037,14.049,10.863,3.138)
    arch(b,404.154,high,-11.481,11.153,10.529,3.338)
    // The low transom turns out to the stone bench along the north walk.
    const glassBay=global.sub(384.362,-475.859,5.675,6.343)
    glassBay.box(ink,0,.211,0,5.66,.339,6.238)
    glassBay.box(chalk,0,3.439,0,5.692,.693,6.356)
    glassBay.box(edge,0,3.833,0,5.77,.118,6.458)
    solid(b,glassBay,0,.355)
    solid(b,glassBay,3.093,3.927)
    glassBay.ground(0,0,5.666,6.244,.3805,true)
    const westEnd=endOf(glassBay,-1)
    for(const frame of [frontOf(glassBay),westEnd,frontOf(glassBay,-1)]){
      const w=frame.w,entry=frame===westEnd
      const gap=.807,h=2.707
      if(entry){
        frame.box(clear,0,(h+3.124)*.5,.003,gap*2,3.124-h,.051)
        frame.box(ink,0,h+.031,.047,gap*2,.062,.124)
      }
      for(const [a,end] of entry?[[-w/2,-gap],[gap,w/2]]:[[-w/2,w/2]]){
        frame.box(clear,(a+end)/2,1.731,.003,end-a,2.786,.051)
        for(let i=0;i<= (entry?2:4);i++)
          frame.box(ink,a+(end-a)*i/(entry?2:4),1.746,.047,.083,2.849,.124)
        for(const y of [.417,2.473,3.108])frame.box(ink,(a+end)*.5,y,.052,end-a,.078,.118)
        block(b,frame,(a+end)*.5,.003,end-a,.091,.357,3.121)
      }
    }
    const back=endOf(glassBay)
    back.box(chalk,0,1.737,-.058,6.285,2.729,.122)
    back.box(frame,0,.507,-.147,6.26,.251,.087)
    back.box(0x976249,0,1.922,-.142,3.416,1.251,.081)
    for(let i=-3;i<=3;i++)back.box(i%3?0xebebdf:0xb6cfc7,.468*i,1.932,-.193,.386,.797,.011)
    block(b,back,0,-.058,6.285,.122,.371,3.112)
    for(const s of sides){
      // Keep the original stone tables, moving just the western one
      // out of the aperture. Its two matching stools face the garden.
      const dz=s<0?-1.612:-.186
      glassBay.box(0xbba17f,s*1.451,.936,dz,1.992,.069,1.277)
      glassBay.box(0x705f4c,s*1.451,.664,dz,1.461,.53,.874)
      kit.site?.('花园休息室石桌',glassBay.p(s*1.451,dz),.931,.108)
      for(const k of sides){
        const u=s*1.451+k*.476,z=dz+(s<0?-1:1)*.954
        glassBay.cyl(0x996d4d,u,.817,z,.239,.237,.077,20)
        glassBay.cyl(edge,u,.581,z,.056,.057,.402,12)
        glassBay.cyl(alum,u,.398,z,.217,.223,.035,16)
      }
      glassBay.box(light,0,3.077,s*1.305,2.589,.049,.073)
      vase(glassBay,s*2.12,.39,2.176,1.568,0x43582f)
    }
    paver(global,walk,373.728,west,150.279,5.612,.084)
    paver(global,walk,386.43,low,87.67,5.203,.081)
    paver(global,walk,378.72,-487.483,4.227,39.806,.077)
    paver(global,walk,378.522,-462.316,3.279,5.969,.082)
    paver(global,walk,368.46,-513.62,4.986,7.453,.079)
    for(const [x,z,len]of [[383.898,-471.041,4.998],[399.274,-470.948,5.312],
      [420.341,-464.03,6.511],[395.126,-431.64,6.193],[418.495,-504.104,4.846]]){
      const g=global.sub(x,z,len,.603)
      paver(g,0x9e9a8d,0,0,len+.406,1.231,.127)
      g.box(0x665e53,0,.162,0,len-.318,.249,.473)
      g.box(stone,0,.353,0,len,.225,.663)
      block(b,g,0,0,len+.039,.701,0,.47)
      detail(true)
      for(let i=-2;i<=2;i++)g.box(0x8b897d,i*len/5,.352,0,.013,.236,.675)
      detail(false)
    }
    for(const [x,z]of [[381.574,-463.685],[384.612,-504.071],[393.232,-463.61],
      [399.291,-432.66],[411.511,-463.551],[368.765,-464.053],[396.216,-503.637],
      [414.62,-511.12],[367.418,-432.27],[351.474,-424.59],[401.66,-419.958]]){
      global.cyl(slate,x,.384,z,.054,.078,.743,9)
      global.cyl(ink,x,.759,z,.097,.139,.096,9)
      global.cyl(light,x,.826,z,.091,.106,.077,9)
      global.cyl(slate,x,.876,z,.167,.176,.066,9)
      global.obstacle(x,z,.13,.931)
    }
  }
  function fence(f,len,h=4.163){
    const n=ceil(len/2.98),poles=0x343b37
    f.box(kit.sportFence??0x2c3b35,0,h*.5+.123,0,len,h,.016)
    for(let y of [.143,2.117,h+.102])f.box(poles,0,y,0,len,.047,.066)
    for(let j=0;j<=n;j++){
      const x=len*(j/n-.5)
      f.cyl(poles,x,h*.5+.046,0,.042,.044,h+.242,8)
      f.box(0x5c645d,x,.178,0,.158,.241,.154)
    }
    const m=ceil(len/.521)
    for(let i=0;i<=m;i++)f.obstacle(len*(i/m-.5),0,.132,h+.175)
  }
  function pitch(o){
    const f=new Frame({x:o.x,z:o.z,w:36.08,d:32.84})
    paver(f,sportFinish(0x9c5843),0,0,f.w,f.d,.094)
    const green=sportFinish(0x357763),post=0x2e7460,line=0xebdfbf
    for(const t of sides){
      const p=f.sub(t*9.02,0,17.949,32.811)
      court(p,.108,'basketball',true,line,green,{key:sportFinish(0xb96b4c),blue:post})
      p.cyl(0xc69a77,0,.135,0,1.673,1.673,.012,42)
      for(const s of sides){
        p.obstacle(0,s*14.719,.713,3.811)
        for(const j of sides){
          p.beam(post,[j*.479,.531,s*15.111],[j*.061,3.116,s*14.636],.073)
          p.beam(post,[j*.071,3.743,s*14.414],[j*.703,3.793,s*13.614],.061)
        }
      }
      fence(f.sub(t*18.03,0,0,0,halfPI),32.81)
      fence(f.sub(t*9.866,-16.421),16.345)
    }
    fence(f.sub(0,16.422),36.06)
    paver(f,walk,0,-19.149,3.811,5.731,.104)
  }
  function wing(b){
    materials()
    b.collision=[]
    if(b.id==='HD-INT-1'){
      for(const part of b.pavilions)schoolWing(b,part)
      gateLane(b)
    }else{
      b.pavilions.forEach((part,i)=>home(b,part,i))
      if(b.id==='HD-INT-3'&&positions(2)&&positions(4)&&positions(5))garden(b)
    }
  }
  return {wing,pitch}
}
