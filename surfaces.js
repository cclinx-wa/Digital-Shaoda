// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | b1cc5b173432b5f0
// The original images stay in assets for Blender and for systems without
// BPTC. Desktop WebGL can upload the existing BC7 blocks without decoding
// a full RGBA image in RAM, transcoders, or GPU mipmap generation.
import * as T from './three.module.js'

const native=new Map(),index=new WeakMap(),waiting=new Set()
const stats={format:'images',textures:0,bytes:0,raw:0,failed:[],reloaded:0}
export const surfaceStats=()=>({...stats,failed:stats.failed.slice(),waiting:waiting.size,
 buffered:[...native.values()].reduce((n,t)=>n+(t.mipmaps[0].data?.buffer.byteLength||0),0)})

function unpack(item,data){
 const {width:w,height:h,srgb,mips}=item
 if(data.byteLength!==item.bytes||data.byteLength<148)throw Error('size')
 const head=new Uint32Array(data,0,37)
 if(head[0]!==0x20534444||head[1]!==124||head[3]!==h||head[4]!==w||
    head[7]!==mips||head[21]!==0x30315844||head[32]!== (srgb?99:98)||
    head[33]!==3||head[35]!==1||(w|h)&3||mips!==1+Math.floor(Math.log2(Math.max(w,h))))throw Error('DDS header')
 const frames=[]
 let p=148
 for(let i=0;i<mips;i++){
  const width=Math.max(1,w>>i),height=Math.max(1,h>>i)
  const size=16*Math.ceil(width/4)*Math.ceil(height/4)
  frames.push({width,height,data:new Uint8Array(data,p,size)})
  p+=size
 }
 if(p!==item.bytes)throw Error('DDS chain')
 return frames
}
async function readFile(item){
 if(!/^bc7-[\w.-]+\.dds$/.test(item.file))throw Error('name')
 const res=await fetch('assets/'+item.file)
 if(!res.ok)throw Error(String(res.status))
 const data=await res.arrayBuffer()
 if(globalThis.crypto?.subtle){
  const digest=await crypto.subtle.digest('SHA-256',data)
  if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==item.sha256)throw Error('checksum')
 }
 return unpack(item,data)
}
// Do not hold a second copy of the entire texture bank on the JS heap.
// During a WebGL context reset Three allocates fresh immutable storage,
// skipping null data via Source.dataReady. Refill only requested sheets.
async function refill(t){
 if(waiting.has(t))return
 waiting.add(t)
 try{
  for(let n=0;n<3;n++){
   try{
    t.mipmaps=await readFile(index.get(t))
    t.source.dataReady=true
    t.needsUpdate=true
    stats.reloaded++
    return
   }catch(e){
    if(n===2){stats.failed.push(t.name);console.warn('无法恢复贴图',t.name,String(e))}
    else await new Promise(done=>setTimeout(done,200*(1+n)))
   }
  }
 }finally{waiting.delete(t)}
}
function submitted(t){
 if(!t.source.dataReady){refill(t);return}
 for(const layer of t.mipmaps)layer.data=null
 t.source.dataReady=false
}
function create(name,item,frames){
 const {width:w,height:h,srgb}=item
 const t=new T.CompressedTexture(frames,w,h,T.RGBA_BPTC_Format)
 index.set(t,item)
 t.onUpdate=submitted
 t.name=name
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
 // BC7 rows and each lower mip already have the right UV origin.
 t.flipY=false
 t.generateMipmaps=false
 t.minFilter=T.LinearMipmapLinearFilter
 t.magFilter=T.LinearFilter
 t.anisotropy=name==='probes.webp'?1:name==='elevations.webp'?8:4
 if(!/^(foyer[0-3]|probes)\.webp$/.test(name))t.wrapS=t.wrapT=T.RepeatWrapping
 t.needsUpdate=true
 return t
}
export async function prepareSurfaces(renderer){
 if(!renderer.extensions.has('EXT_texture_compression_bptc')||!T.RGBA_BPTC_Format)return
 let bank
 try{
  const r=await fetch('assets/surfaces.json')
  if(!r.ok)return
  bank=await r.json()
 }catch{return}
 const queue=Object.entries(bank).filter(([,m])=>Math.max(m.width,m.height)<=renderer.capabilities.maxTextureSize)
 let i=0
 async function read(){
  while(i<queue.length){
   const [name,rec]=queue[i++]
   try{
    const sheet=create(name,rec,await readFile(rec))
    renderer.initTexture(sheet)
    native.set(name,sheet)
    stats.textures++
    stats.bytes+=rec.bytes-148
    stats.raw+=rec.raw
   }catch(err){
    stats.failed.push(name)
    console.warn('回退到原纹理',name,String(err))
   }
  }
 }
 // Limit the simultaneous response bodies even for fast local file servers.
 await Promise.all(Array.from({length:5},read))
 if(native.size)stats.format='BC7'
}
export function packedSurface(n){return native.get(n)}
