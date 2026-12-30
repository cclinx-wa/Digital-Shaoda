// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | c22c8606ce05435b
// Shared by tools/stackhall.py and the playable mesh. East is +x, the
// library axis is z = -166. The centre landing connects both side flights.
export const eastStair = {"curb":0.096,"top":4.22,"half":12,"run":0.342,"stop":1.369,"head":9,"inner":34.47,"outer":38.96,"wall":0.375,"lip":7.56,"bay":41.04,"door":18.301}

export function libraryWalkway(b,kit,rect){
 const {curb,top,half,run,stop,head,inner,outer,wall,lip,bay,door}=eastStair
 const turn=head+half*run,foot=turn+stop+half*run,step=(top-curb)/(2*half)
 const slab=(x0,x1,v0,v1)=>rect(.5*(x0+x1),-166+.5*(v0+v1),x1-x0,v1-v0)
 const wallbox=(x0,x1,v0,v1,ymin=-1,ymax=6)=>b.collision.push({poly:slab(x0,x1,v0,v1),ymin,ymax})
 const walk=(x0,x1,v0,v1,height)=>kit.grounds.push({poly:slab(x0,x1,v0,v1),height})
 walk(41.652,43.37,-24.32,24.32,curb)
 walk(33.79,41.652,-7.064,7.064,curb)
 walk(33.79,41.652,foot,24.32,curb)
 walk(33.79,41.652,-24.32,-foot,curb)
 walk(17.42,33.82,-15.5,15.5,curb)
 walk(door-.8,bay-2.13,-lip,lip,top)
 kit.grounds.push({poly:slab(bay-2.131,bay,-lip,lip),height:top,multi:true})
 wallbox(17.38,door,-6.46,6.46)
 wallbox(bay-.285,bay+.129,-lip,lip,3.47)
 for(const s of [-1,1]){
  const side=(x0,x1,a,d,...h)=>wallbox(x0,x1,s>0?a:-d,s>0?d:-a,...h)
  const width=(x0,x1,a,d,h)=>walk(x0,x1,s>0?a:-d,s>0?d:-a,h)
  side(17.47,inner,lip-.18,lip+.13)
  side(inner-wall,inner,lip,foot)
  // The outer stair cheek turns at the platform. Walkers can then turn
  // west to the doors and continue to either bank of the reading room.
  side(outer,outer+wall,lip-.07,foot)
  side(outer+.021,bay,lip-.261,lip+.102,3.49)
  side(37.407,bay-2.133,6.451,lip+.1,0,3.779)
  width(inner,outer,lip-.015,head+.001,top)
  width(inner,outer,head,foot,(x,z)=>{
   const u=foot-Math.abs(z+166)
   const n=Math.min(half,Math.ceil(u/run))+Math.max(0,Math.ceil((u-half*run-stop)/run))
   return curb+Math.min(2*half,Math.max(0,n))*step
  })
  side(39.24,39.69,12.714,13.13,0,7.125)
  side(33.826,34.31,12.714,13.13,0,7.125)
  side(33.812,34.426,7.02,7.59,0,7.42)
  side(38.954,39.354,7.03,7.59,3.83,7.42)
  side(19.05,32.44,7.63,7.958,0,3.91)
 }
 // The low plinth is solid only below the raised floor. Keep the
 // existing swept-height checks when finding a path out of the landing.
 const xs=(inner+outer)*.5
 b.groundLinks=[[-5.77,-3.28,0,3.28,5.77].map(y=>[[door+.96,-166+y],[xs,-166+y]]),
   [door+1.68,26.75,xs].map(x=>[[x,-172.4],[x,-159.6]]),
   [[[xs,-166-foot-1.792],[xs,-166+foot+1.792]]]].flat()
 // Solid front plinth and recessed toe. This also prevents the route
 // planner from mistaking the high parapet for a ground-level shortcut.
 wallbox(18.12,bay-2.138,-lip,lip,-1,3.99)
}
