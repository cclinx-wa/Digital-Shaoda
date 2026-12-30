// Weather state and lightning adapted from PeterZh6/cuhk-campus-3d,
// src/scene/weather.ts (MIT, see CUHK-LICENSE.txt). The instanced, depth-tested
// streaks, motion field and shelter sampling below use this campus's geometry.
import * as THREE from './three.module.js'

const LIMIT=15000,HALF=21,DEPTH=26
const belt=(t,r)=>t-r*Math.floor(t/r+.5)

// One view-aligned strip per particle. A fixed shutter interval defines rain
// streak length in metres. Set the narrow dimension in screen pixels.
function precipitation(shelter){
 const mask={value:shelter??null},snow={value:0},breeze={value:0}
 const size={value:new THREE.Vector2(1920,1080)}
 const material=new THREE.ShaderMaterial({
  uniforms:{mask,snow,breeze,size,covered:{value:shelter?1:0}},
  transparent:true,depthTest:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,
  vertexShader:`
    uniform highp sampler2D mask;
    uniform float snow,covered,breeze;
    uniform vec2 size;
    attribute float speed;
    attribute vec3 start;
    varying vec2 v;
    varying vec2 fade;
    void main(){
     vec3 p=start+cameraPosition;
     vec2 region=(p.xz+vec2(590.,880.))/vec2(1280.,2112.);
     float y0=-.03;
     if(covered>.5&&min(region.x,region.y)>.0&&max(region.x,region.y)<1.){
      y0=max(y0,textureLod(mask,region,0.).r*63.75-.034);
     }
     float fy=abs(start.y+3.);
     float nearEdge=max(max(abs(start.x),abs(start.z)),fy*1.6153846154);
     float opacity=(1.-smoothstep(17.,21.,nearEdge))*smoothstep(y0+.014,y0+.23,p.y);
     vec4 eye=viewMatrix*vec4(p,1.);
     if(eye.z>-.21||opacity<.006){gl_Position=vec4(2.,2.,2.,1.);return;}
     float k=(speed-9.)*.125;
     opacity*=smoothstep(.37,1.75,-eye.z);
     vec4 clip=projectionMatrix*eye;
     v=position.xy*2.;
     if(snow<.5){
      vec3 fall=vec3(1.82+.42*sin(breeze),-speed,.594);
      vec3 stepView=mat3(viewMatrix)*fall;
      vec4 tail=projectionMatrix*vec4(stepView*.016,0.);
      vec2 along=(tail.xy*clip.w-clip.xy*tail.w)*size;
      vec2 tangent=normalize(vec2(-along.y,along.x)+vec2(1e-5));
      float width=clamp(4.72/-eye.z+1.14,1.21,2.72);
      clip+=tail*position.y;
      clip.xy+=(width*v.x*tangent/size)*clip.w;
      opacity*=mix(.179,.467,k)*(.64+.36*smoothstep(.03,2.,-eye.z));
     }else{
      float radius=clamp((.012+.02*k)*projectionMatrix[1][1]*.5*size.y/-eye.z,1.,8.1);
      clip.xy+=(2.*radius*v/size)*clip.w;
      opacity*=.61+.35*sin(3.2*breeze+k*57.);
     }
     fade=vec2(opacity,k);
     gl_Position=clip;
    }
  `,
  fragmentShader:`
    uniform float snow;
    varying vec2 v;
    varying vec2 fade;
    void main(){
     float a;
     if(snow<.5){
      float edge=1.-smoothstep(.03,.91,abs(v.x));
      a=edge*(1.-smoothstep(.21,1.,abs(v.y)))*(.92-.18*v.y);
     }else{
      a=1.-smoothstep(.018,.95,dot(v,v));
     }
     vec3 hue=mix(vec3(.52,.685,.882),vec3(.932,.977,1.),snow);
     gl_FragColor=vec4(hue,a*fade.x);
     #include <colorspace_fragment>
    }
  `
 })
 material.forceSinglePass=true
 return material
}

export class WeatherFX {
 group=new THREE.Group()
 activeCount=0
 time=0
 lightningEnabled=false
 flashUntil=0
 nextFlash=Infinity
 baseHemi=0
 constructor(hemi,shelter){
  this.hemiRef=hemi
  this.last=new THREE.Vector3()
  this.follow=false
  const geometry=new THREE.InstancedBufferGeometry()
  const quad=new THREE.PlaneGeometry(1,1)
  geometry.index=quad.index
  geometry.setAttribute('position',quad.attributes.position)
  const positions=new Float32Array(LIMIT*3)
  this.speeds=new Float32Array(LIMIT)
  let seed=2289
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  for(let i=0;i<LIMIT;i++){
   positions.set([HALF*(2*rnd()-1),DEPTH*(rnd()-.5)-3,HALF*(2*rnd()-1)],i*3)
   this.speeds[i]=9+rnd()*8
  }
  const offsets=new THREE.InstancedBufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('start',offsets)
  geometry.setAttribute('speed',new THREE.InstancedBufferAttribute(this.speeds,1))
  geometry.instanceCount=0
  // This is also the live particle-position stream observed by review/weather.py.
  this.geo=new THREE.BufferGeometry()
  this.geo.setAttribute('position',offsets)
  this.rainMat=precipitation(shelter)
  this.rain=new THREE.Mesh(geometry,this.rainMat)
  this.rain.onBeforeRender=renderer=>renderer.getDrawingBufferSize(this.rainMat.uniforms.size.value)
  this.rain.frustumCulled=false
  this.rain.visible=false
  this.rain.renderOrder=35
  this.group.add(this.rain)
  this.group.name='weather-fx'
 }
 setWeather(w){
  this.snow=w.snow
  this.rainMat.uniforms.snow.value=Number(this.snow)
  this.activeCount=Math.min(w.rainCount,LIMIT)
  this.rain.geometry.instanceCount=this.activeCount
  this.rain.visible=this.activeCount>0
  this.follow=false
  this.lightningEnabled=!!w.lightning
  this.nextFlash=this.lightningEnabled?this.time+3+Math.random()*8:Infinity
 }
 update(dt,camera){
  this.time+=dt
  if(this.rain.visible){
   const pos=this.geo.getAttribute('position'),arr=pos.array
   const o=camera.position
   if(!this.follow)this.last.copy(o)
   const dx=o.x-this.last.x,dy=o.y-this.last.y,dz=o.z-this.last.z
   const gust=this.time*1.245
   this.rainMat.uniforms.breeze.value=gust
   const forward=dt*(this.snow?.556:1.82+.42*Math.sin(gust)),side=dt*(this.snow?.31:.594)
   for(let i=0;i<this.activeCount;i++){
    const n=3*i
    const stir=this.snow?dt*Math.sin(.617*i+gust*.79+this.speeds[i]*.47)*.75:0
    arr[n]=belt(arr[n]+forward-dx+stir,HALF*2)
    arr[n+1]=belt(arr[n+1]+3-dy-this.speeds[i]*dt*(this.snow?.086:1),DEPTH)-3
    arr[n+2]=belt(arr[n+2]+side-dz-.71*stir,HALF*2)
   }
   this.last.copy(o);this.follow=true
   pos.clearUpdateRanges();pos.addUpdateRange(0,this.activeCount*3)
   pos.needsUpdate=true
  }
    if (this.lightningEnabled) {
      const flashing = this.time < this.flashUntil;
      if (!flashing && this.baseHemi > 0) {
        // flash just ended — restore the sky system's value
        this.hemiRef.intensity = this.baseHemi;
        this.baseHemi = 0;
      }
      if (this.time >= this.nextFlash) {
        this.baseHemi = this.hemiRef.intensity;
        this.flashUntil = this.time + 0.12 + Math.random() * 0.15;
        this.nextFlash = this.time + 4 + Math.random() * 14;
        this.hemiRef.intensity = this.baseHemi + 2.8;
        this.onThunder?.(0.5 + Math.random() * 4);
      }
    }
  }
}
