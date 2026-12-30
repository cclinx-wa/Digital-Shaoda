// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | cb4dacaa8ea9b13d
import * as T from './three.module.js'
import {tex} from './kit.js'
export function surfaceDetail(map,kit){
 // Red channel contains ambient contact occlusion, green tracks distance from the main campus footprints.
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=3264
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#ffff00';ctx.fillRect(0,0,2048,3264)
 ctx.setTransform(1.5,0,0,1.5,960,1392)
 function path(p){
  ctx.beginPath();for(let [x,z] of p)ctx.lineTo(x,z);ctx.closePath()
 }
 ctx.fillStyle='#ff0000';ctx.strokeStyle='#ff0000';ctx.lineWidth=18;ctx.lineJoin='round'
 for(let a of map.zones){path(a.poly);ctx.fill();ctx.stroke()}
 // Multiply only R, so that the zoning mask is untouched.
 ctx.globalCompositeOperation='multiply'
 for(let b of [...map.buildings,...map.context]){
  if(b.id==='HX-GATE'||b.type==='gate'||b.invisible)continue
  path(b.poly)
  for(let [w,c] of [[11,'#fcff00'],[6,'#f1ff00'],[3.7,'#edff00'],[2.4,'#d0ff00'],[1.3,'#90ff00']]){
   ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()
  }
 }
 // Ground contact of the measured canopy positions, including trees on sloping ground.
 const dot=document.createElement('canvas');dot.width=dot.height=64
 const d=dot.getContext('2d'),grad=d.createRadialGradient(32,32,.1,32,32,32)
 grad.addColorStop(0,'#63ff00');grad.addColorStop(.46,'#c1ff00');grad.addColorStop(1,'#ffff00')
 d.fillStyle=grad;d.fillRect(0,0,64,64)
 for(let {m,tag} of kit.levels){
  if(tag!=='treenear'&&m.material.name!=='垂柳')continue
  const a=m.instanceMatrix.array
  for(let j=0;j<m.count*16;j+=16){
   const x=a[j+12],z=a[j+14],h=a[j+5]*(m.material.name==='shrub_02'?.7:.56)
   if(h<.6)continue
   ctx.drawImage(dot,x-h,z-h,h*2,h*2)
  }
 }
 const site=new T.CanvasTexture(canvas)
 site.flipY=false;site.needsUpdate=true;site.generateMipmaps=true
 let sat=tex('sentinel_far.png',true);sat.flipY=false;sat.wrapS=sat.wrapT=T.ClampToEdgeWrapping
 for(let key of ['grass','road','pave','stone']){
  let mat=kit.mat(key),old=mat.onBeforeCompile
  mat.onBeforeCompile=(s,r)=>{
   old.call(mat,s,r)
   Object.assign(s.uniforms,{sxSite:{value:site},sxSat:{value:sat},sxOut:{value:kit.outsideGround||site}})
   if(key==='grass'){s.uniforms.sxLitter={value:tex('brown_mud_leaves_01_diff_1k.jpg',true)};s.fragmentShader='uniform sampler2D sxLitter;\n'+s.fragmentShader}
   if(key==='grass')s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight-=reflectedLight.directSpecular*(.91-.32*sxRain)+reflectedLight.indirectSpecular*.7;
    outgoingLight=max(outgoingLight,vec3(.0003));
    #include <opaque_fragment>`)
   s.fragmentShader='uniform sampler2D sxSite,sxSat,sxOut;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    vec2 reg=(sxP.xz*1.5+vec2(960.,1392.))/vec2(2048.,3264.);
    float fade=smoothstep(.0,.009,min(min(reg.x,reg.y),min(1.-reg.x,1.-reg.y)));
    vec2 siteData=mix(vec2(1.),texture2D(sxSite,reg).rg,fade);
    if(sxP.y<.175) diffuseColor.rgb*=max(.35,siteData.r);
    ${key==='grass'?`
     vec2 st=(sxP.xz+vec2(2050.,2110.))/vec2(4100.,4220.);
     float margin=smoothstep(0.,.055,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
     float heightBlend=smoothstep(37.,280.,cameraPosition.y);
     vec3 rad=texture2D(sxSat,st).rgb;
     vec3 tint=vec3(.14,.168,.114);
     tint=mix(tint,clamp(rad*.77+vec3(.049,.063,.048),.033,.31),margin);
     float outside=max(siteData.g,1.-margin);
     if(sxP.y>.174)diffuseColor.rgb*=siteData.r;
     if(sxP.y>.2) diffuseColor.rgb*=vec3(.62,.82,.57);
    // In the high woodland, blend the same forest-floor scan used by bare
    // earth through the pasture. The canopy contact mask deepens leaf litter
    // on the uphill side. Nothing changes on mapped paths or sports grounds.
    if(sxP.z>420.&&sxP.y>.45&&abs(sxP.x-77.)>115.){
     vec2 g=sxP.xz;
     float damp=.51+.173*sin(g.x*.872+sin(g.y*1.191))+.202*cos(g.y*1.31+g.x*.17)+.103*sin(g.x*3.17-g.y*2.81);
     float wood=smoothstep(.45,3.73,sxP.y)*(1.-smoothstep(25.,54.,distance(cameraPosition,sxP)));
     vec2 slopeUV=mat2(.831,.567,-.567,.831)*g;
     vec3 mulch=texture2D(sxLitter,slopeUV*.267).rgb;
     vec3 detailMoss=texture2D(sxLitter,g.yx*.539).rgb;
     float groundCover=smoothstep(.07,.991,damp+.58*(1.-siteData.r));
     vec3 moss=mix(vec3(.332,.564,.261),vec3(.789,.816,.694),groundCover);
     vec3 forest=(mulch*.819+detailMoss*.553)*moss*1.194*mix(.371,1.272,siteData.r);
     diffuseColor.rgb=mix(diffuseColor.rgb,forest,wood*(1.-sxSnow)*(.417+.561*groundCover));
    }
     float broad=(.888+.065*sin(sxP.x*.052+sin(sxP.z*.081))+.055*sin(sxP.x*.12+sxP.z*.23));
     float shadow=texture2D(sxOut,st).r;
     vec3 wide=mix(diffuseColor.rgb*.73+tint*.044,(.39*diffuseColor.rgb+.57*tint)*siteData.r,heightBlend);
     vec3 dst=mix(diffuseColor.rgb*vec3(.82,.978,.92),wide*mix(1.,shadow,margin)*broad,outside);
     diffuseColor.rgb=mix(dst,diffuseColor.rgb,sxSnow);
     diffuseColor.rgb*=1.+.036*sin(sxP.z*.39+sin(sxP.x*.25));
    `:''}
    #include <roughnessmap_fragment>
    ${key==='grass'?`roughnessFactor=max(roughnessFactor,.83-.2*sxRain);`:''}`)
  }
 }
}
export function ridges(scene){
 const TAU=Math.PI*2,m=480,n=32
 for(let row=0;row<2;row++){
  let p=[],f=[],colors=[]
  for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
   let a=i*TAU/m,t=j/n,u=a+.51*row,r=2750+row*660+1190*t+64*Math.sin(a*7.)
   let h=(43+row*56+124*Math.max(0,Math.cos(a-2.28)))*(1+.19*Math.sin(7*u)+.17*Math.cos(17*u)+.076*Math.sin(41*u))
   let y=-9+Math.sin(t*Math.PI)**1.73*h*(1+.27*Math.sin(t*9+4*Math.cos(9*u))+.034*Math.cos(97*u+5*t)+.025*Math.sin(125*u-18*t))
   p.push(r*Math.cos(a),y,r*Math.sin(a));let c=.72+.26*Math.sin(t*6+Math.sin(14*u))
   colors.push(.106*c,.148*c,.127*c)
   if(j<n&&i<m){let k=j*(m+1)+i;f.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)}
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(f);g.computeVertexNormals()
  let mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.name='远山轮廓 · 环境配景';scene.add(mesh)
 }
}
