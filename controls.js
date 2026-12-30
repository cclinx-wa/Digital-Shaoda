// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | 3fa9a641dec96397
// 绍兴大学漫游 • 同一套米制坐标用于步行、相机、指北地图与本地路线规划。
// createControls({scene,camera,renderer,map,obstacles,spawn,ground,weather,setWeather,
//   setQuality,toggleNight,night,cycle,setCycle}) → 每帧 update(dt 秒)，包括菜单中。
// player 是脚底 Vector3。teleport(x,z,{tx,tz,yaw,pitch,y}?) 自动选择安全落脚点。
// setView(yaw,pitch=0) 使用 Three.js YXZ 弧度，yaw=0 沿 -Z（北）。
// 只读状态 paused, flying, third, photo, yaw, pitch, places。destinations 还包括架空场上层、讲堂主会场和餐厅二楼。
// blocked(x,z,y=0,r=.345)
// 供检测碰撞，route(start,target) 接受 {x,z,y?}，返回 [{x,y,z},...] 或 null。
// map.buildings 中 collision 可为 [poly,...] 或 [{poly,ymin,ymax},...]，空数组可穿行。
// ground(x,z,y) 以脚底高度区分上下层，省略 y 时选择顶部。两座架空运动场、风则江大讲堂和南山餐厅用 b.access 连接上下层。
import * as THREE from './three.module.js';

const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
const damp = (a,b,k,t) => a+(b-a)*(1-Math.exp(-k*t));
const hypot = Math.hypot, PI = Math.PI;
const distance = (a,b) => hypot(a.x-b.x,a.z-b.z);
const metres = m => m>=1000 ? (m/1000).toFixed(2)+' 公里' : Math.round(m)+' 米';
const bearing = (a,b) => Math.atan2(a.x-b.x,a.z-b.z);
const mod = (x,n) => (x%n+n)%n;
const STORAGE = 'sx-campus.explore.v3';
const R = 0.345, STEP = 0.45;
function inside(poly,x,z) {
  let yes=false;
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const a=poly[i], b=poly[j];
    if((a[1]>z)!==(b[1]>z) && x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) yes=!yes;
  }
  return yes;
}
function makeEdge([x,z],[u,v]) {
  const dx=u-x,dz=v-z;
  return {x,z,dx,dz,inv:1/(dx*dx+dz*dz || 1)};
}
function nearestOn(e,x,z) {return clamp(((x-e.x)*e.dx+(z-e.z)*e.dz)*e.inv,0,1)}
function dist2(e,x,z) {
  const t=nearestOn(e,x,z);
  return (x-e.x-t*e.dx)**2+(z-e.z-t*e.dz)**2;
}
function lines(poly,close) {
  const a=[];
  for(let i=1;i<poly.length;i++) a.push(makeEdge(poly[i-1],poly[i]));
  if(close) a.push(makeEdge(poly.at(-1),poly[0]));
  return a;
}
function extent(poly) {
  let a=Infinity,b=a,c=-a,d=c;
  for(const [x,z] of poly) {a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
  return [a,b,c,d];
}
function nearBounds([a,b,c,d],x,z,r) {return x>=a-r&&x<=c+r&&z>=b-r&&z<=d+r}
function polygon(poly) {
  return {poly,edges:lines(poly,true),bounds:extent(poly)};
}
function inPolygon(p,x,z,r=0) {
  if(!nearBounds(p.bounds,x,z,r)) return false;
  if(inside(p.poly,x,z)) return true;
  if(r>0) for(const e of p.edges) if(dist2(e,x,z)<r*r) return true;
  return false;
}

// A sparse spatial hash keeps cost proportional to *nearby* obstacles.
class Buckets {
  constructor() { this.bins=new Map() }
  add(obj,[a,b,c,d],pad=1) {
    for(let j=Math.floor((b-pad)/24);j<=Math.floor((d+pad)/24);j++)
      for(let i=Math.floor((a-pad)/24);i<=Math.floor((c+pad)/24);i++){
        const key=j*65536+i;
        let bin=this.bins.get(key);
        if(!bin) this.bins.set(key,bin=[]);
        bin.push(obj);
      }
  }
  at(x,z) { return this.bins.get(Math.floor(z/24)*65536+Math.floor(x/24)) }
}
function makeWorld(map,obstacles,ground) {
  const buildings=[],waters=[],bridges=[],roads=[],walls=[];
  const solid=new Buckets(),water=new Buckets(),spans=new Buckets(),street=new Buckets();
  const [x0,z0,x1,z1]=map.bounds;
  const occupied=new Set(map.buildings.map(o=>o.id));
  const context=(map.context||[]).filter(o=>!o.id||!occupied.has(o.id));
  for(const b of [...map.buildings,...context]) {
    if(b.collision===false)continue;
    for(const obstacle of (b.collision ?? [b.poly])) {
      const poly=obstacle.poly || obstacle;
      if(!poly||poly.length<3) continue;
      const p=polygon(poly);
      p.ymin=obstacle.ymin;p.ymax=obstacle.ymax;p.owner=b;
      const area=Math.abs(poly.reduce((s,[x,z],i)=>{const [u,v]=poly[(i+1)%poly.length];return s+x*v-z*u},0))*.5;
      p.thickness=area/Math.max(.001,...p.edges.map(e=>hypot(e.dx,e.dz)));
      buildings.push(p);solid.add(p,p.bounds);
    }
  }
  for(const wall of map.walls||[]) {
    if(wall.collision===false)continue;
    for(const e of lines(wall.points,false)){
      const r=Number(wall.width||.28)*.5;
      const item={e,r,ymin:wall.ymin,ymax:wall.ymax};
      walls.push(item);solid.add(item,extent([[e.x,e.z],[e.x+e.dx,e.z+e.dz]]),r+1);
    }
  }
  for(const w of map.water) {
    const p=polygon(w.poly);
    waters.push(p);water.add(p,p.bounds);
  }
  for(const road of map.roads) {
    const r=+(road.width||4)/2;
    const edges=lines(road.points,false)
    for(let i=0;i<edges.length;i++) {
      const e=edges[i]
      const box=extent([[e.x,e.z],[e.x+e.dx,e.z+e.dz]]);
      const item={e,r,type:road.type};
      roads.push(item);street.add(item,box,r+1);
      if(road.type==='bridge'||road.bridge===true){
        bridges.push(item);spans.add(item,box,r+1);
        const length=hypot(e.dx,e.dz);
        if(length>.3&&r>1)for(const s of [-1,1]){
          const offset=s*(r-.16)/length;
          const cut=road.railLines?.[s<0?0:1]
          const rail=cut?makeEdge(cut[i],cut[i+1]):{...e,x:e.x-e.dz*offset,z:e.z+e.dx*offset};
          const wall={e:rail,r:.135,ymax:road.galleries&&road.crest?road.crest+2.35:road.id==='HX-BRIDGE-E'||road.id==='HD-CHUANXIN'?5.8:4.2};
          walls.push(wall);
          solid.add(wall,extent([[rail.x,rail.z],[rail.x+rail.dx,rail.z+rail.dz]]),1);
        }
      }
    }
  }
  let indexed=0;
  function syncObstacles() {
    while(indexed<obstacles.length) {
      const o=obstacles[indexed++];
      if(Number.isFinite(o.x+o.z+o.r)) solid.add(o,[o.x,o.z,o.x,o.z],o.r+1);
    }
  }
  syncObstacles();
  function onBridge(x,z,r=R) {
    const bin=spans.at(x,z);
    if(bin) for(const b of bin) if(dist2(b.e,x,z)<Math.max(.3,b.r-r)**2) return !api.bridgeGap?.(x,z,r);
    return false;
  }
  function roadAt(x,z) {
    const bin=street.at(x,z);
    if(bin) for(const o of bin) if(dist2(o.e,x,z)<=o.r*o.r) return o;
    return null;
  }
  function isWater(x,z,r=0) {
    const w=water.at(x,z);
    return !!w&&!onBridge(x,z,r)&&w.some(p=>inPolygon(p,x,z,r));
  }
  function blocked(x,z,y=0,r=R,camera=false,height=1.65,ignore=null) {
    if(x<x0+r||x>x1-r||z<z0+r||z>z1-r) return true;
    if(api.inside){
      const own=api.inside.blocked(x,y,z,r,camera?.18:height,camera);
      if(own!=null)return own;
    }
    if(indexed<obstacles.length) syncObstacles();
    const bin=solid.at(x,z);
    if(bin) for(const o of bin) {
      if(o===ignore)continue;
      if(y>o.ymax||y+height<o.ymin) continue;
      const inside=o.poly?inPolygon(o,x,z,r):(o.e?dist2(o.e,x,z):(x-o.x)**2+(z-o.z)**2)<(r+o.r)**2;
      if(inside||(!camera&&(o.trunk||o.kind==='tree'||o.kind==='evergreen')&&api.trunkContact?.(o,x,y,z,r,height))){
        // Registered walking shapes are checked in fixture below. The
        // third-person camera sweeps the actual mesh with cameraEnd.
        if(r<=1&&api.parkedMesh?.(o))continue;
        if(api.opening?.(o,x,y,z,r,camera ? .18 : height))continue;
        if(api.above?.(o,x,y,z)||api.inside?.released(o,x,y,z,r,camera?.18:height))continue;
        return true;
      }
    }
    if(!camera) {
      const w=water.at(x,z);
      if(w&&!onBridge(x,z,r)) for(const p of w) if(inPolygon(p,x,z,r)) return true;
      if(api.fixture?.(x,y,z,r,height))return true;
    }
    return false;
  }
  // A lamp post is round. Dropping the X or Z component alone sticks a
  // runner to its diagonal faces. Project an oblique step onto the tangent
  // and let moveSegment re-test the full collision set, including traffic.
  function slideRound(p,dx,dz,move) {
    const bin=solid.at(p.x+dx,p.z+dz);
    if(!bin)return false;
    for(const o of bin){
      if(o.poly||o.e||p.y>o.ymax||p.y+1.65<o.ymin)continue;
      const x=p.x-o.x,z=p.z-o.z,r=R+o.r;
      if((x+dx)**2+(z+dz)**2>=r*r)continue;
      const d=x*x+z*z,n=dx*x+dz*z;
      if(d<.0001||n>=0)continue;
      const u=dx-x*n/d,v=dz-z*n/d;
      if(u*u+v*v<.01*(dx*dx+dz*dz))continue;
      if(move(p.x+u,p.z+v))return true;
    }
    return false;
  }
  function safe(x,z,y,clearHeight=1.65) {
    if(!Number.isFinite(x+z)) return null;
    x=clamp(x,x0+1,x1-1);z=clamp(z,z0+1,z1-1);
    function at(u,v) {
      const h=api.ground(u,v,y);
      return Number.isFinite(h)&&!blocked(u,v,h,R,false,clearHeight) ? {x:u,z:v,y:h} : null;
    }
    const here=at(x,z); if(here) return here;
    // Spiral out to the nearest usable landing. Try road centre-lines first per ring.
    for(let r=.65;r<=100;r+=r<8?.65:1.5) {
      let any=null;
      const n=Math.ceil(2*PI*r/1.1);
      for(let i=0;i<n;i++){
        const a=i*2*PI/n,u=x+r*Math.cos(a),v=z+r*Math.sin(a),p=at(u,v);
        if(p && roadAt(u,v)) return p;
        if(p && !any) any=p;
      }
      if(any) return any;
    }
    return null;
  }
  function waterDistance(x,z) {
    let d=55*55;
    for(const p of waters) if(nearBounds(p.bounds,x,z,55)){
      if(inside(p.poly,x,z))return 0;
      for(const e of p.edges) d=Math.min(d,dist2(e,x,z));
    }
    return Math.sqrt(d);
  }
  const elevated=map.buildings.filter(b=>b.access?.rampExit&&b.access?.entrances?.length);
  const groundLinks=map.buildings.flatMap(b=>b.groundLinks||[]);
  function enclosed(x,y,z){
    if(api.inside?.zoneAt(x,y,z))return false;
    const bin=solid.at(x,z);
    if(!bin)return false;
    return bin.some(o=>o.poly&&o.thickness>=1.65&&!(y>o.ymax||y<o.ymin)&&inPolygon(o,x,z,0));
  }
  const api={groundLinks,enclosed,walkSurfaces:map.walkSurfaces,isWater,blocked,slideRound,safe,ground,roadAt,waterDistance,onBridge,bridges,buildings,waters,walls,roads,obstacles,elevated,bounds:map.bounds};
  return api;
}

// Local, road-weighted A*. Raster cells are never used for player collisions.
// Bridges open holes in rivers first. Buildings, columns and tree trunks go on top.
function makeNavigation(world) {
  const [a,b,c,d]=world.bounds;
  const step=world.deckHeight ? (world.deckCell||.75) : Math.max(1.1,Math.sqrt((c-a)*(d-b)/2800000));
  const w=Math.ceil((c-a)/step)+1,h=Math.ceil((d-b)/step)+1,n=w*h;
  const cost=new Uint8Array(n);cost.fill(37);
  const px=i=>a+i%w*step, pz=i=>b+Math.floor(i/w)*step;
  const ix=x=>clamp(Math.round((x-a)/step),0,w-1), iz=z=>clamp(Math.round((z-b)/step),0,h-1);
  const cell=(x,z)=>ix(x)+iz(z)*w;
  const coord=i=>({x:px(i),z:pz(i)});
  function paintLine(e,r,value) {
    const x0=ix(Math.min(e.x,e.x+e.dx)-r),x1=ix(Math.max(e.x,e.x+e.dx)+r);
    const z0=iz(Math.min(e.z,e.z+e.dz)-r),z1=iz(Math.max(e.z,e.z+e.dz)+r);
    for(let j=z0;j<=z1;j++) for(let i=x0;i<=x1;i++)
      if(dist2(e,a+i*step,b+j*step)<=r*r){
        const m=j*w+i;
        if(value===-1){if(cost[m])fixtures.add(m)}
        else cost[m]=value;
      }
  }
  function paintPoly(p,r=0.55) {
    const xs=[];
    for(let j=iz(p.bounds[1]);j<=iz(p.bounds[3]);j++){
      const z=b+j*step; xs.length=0;
      for(const e of p.edges) if((e.z>z)!==(e.z+e.dz>z)) xs.push(e.x+(z-e.z)*e.dx/e.dz);
      xs.sort((x,y)=>x-y);
      for(let i=0;i<xs.length-1;i+=2) cost.fill(0,j*w+ix(xs[i]),j*w+ix(xs[i+1])+1);
    }
    for(const e of p.edges)paintLine(e,r,0);
  }
  for(const o of world.roads) paintLine(o.e,o.r, o.type==='street'?13:11);
  for(const o of world.roads) paintLine(o.e,Math.max(.64,o.r*.39),10);
  for(const p of world.waters) paintPoly(p);
  for(const o of world.bridges) paintLine(o.e,Math.max(.45,o.r-.48),10);
  if(world.walkSurfaces){
    const paint=(list,value)=>{
      for(const r of list)for(const e of lines(r.points,false))paintLine(e,r.width*.5,value)
    }
    const {pavement,lanes,crossings}=world.walkSurfaces;
    paint(pavement,10);
    paint(lanes,116);
    paint(crossings,11);
  }
  for(const p of world.buildings) if(!(p.ymin>1.65)) paintPoly(p);
  for(const o of world.walls) if(!(o.ymin>1.65))paintLine(o.e,Math.max(step*.76,o.r+.44),0);
  // Test against the actual walking surface. A raised deck, its support
  // beams and the pavement share plan coordinates with the route on top.
  const fixtures=new Set();
  for(const o of world.furniture||[])if(o.low<1.75&&o.high>.44)paintLine(o.edge,o.half+.49,-1);
  for(const m of fixtures){
    const x=px(m),z=pz(m),y=world.ground(x,z,0);
    if(!Number.isFinite(y)||world.blocked(x,z,y,R+.075))cost[m]=0;
  }
  fixtures.clear();
  for(const o of world.obstacles) {
    if(!Number.isFinite(o.r))continue;
    // Trees planted high on a hillside still block the ground grid.
    // Keep elevated pots and fixtures clear of paths below them.
    if(o.ymin>1.65 && !((o.kind==='tree'||o.kind==='evergreen')&&o.ymin<=(world.plantingHeight||world.ground)(o.x,o.z,0)+1.65))continue;
    paintLine({x:o.x,z:o.z,dx:0,dz:0,inv:1},o.r+.6,0);
  }
  // The conservative raster margins can seal a real doorway when the
  // column on one side and the fence on the other fall between samples.
  // Recheck only the ground cells on a surveyed passage against the actual
  // geometry. The regular swept path check still applies to every segment.
  for(const [[x,z],[X,Z]] of world.groundLinks||[]){
    const count=Math.max(1,Math.ceil(2*hypot(X-x,Z-z)/step));
    for(let j=0;j<=count;j++){
      const id=cell(x+(X-x)*j/count,z+(Z-z)*j/count);
      if(cost[id])continue;
      const u=px(id),v=pz(id),y=world.ground(u,v,0);
      if(Number.isFinite(y)&&!world.blocked(u,v,y,R+.1))cost[id]=37;
    }
  }
  if(world.passages)for(const pt of world.passages()){
    for(let j=iz(pt.z-3);j<=iz(pt.z+3);j++)for(let i=ix(pt.x-3);i<=ix(pt.x+3);i++){
      const m=j*w+i,x=px(m),z=pz(m);
      if(!cost[m]&&world.reopen(x,z)&&!world.blocked(x,z,world.ground(x,z,0),R+.06))cost[m]=37;
    }
  }
  // A hole can remove the walkable span above a river or an artificial
  // terrace. Recheck only its neighbourhood against current support.
  if(world.lostSurfaces)for(const pt of world.lostSurfaces()){
    for(let j=iz(pt.z-3);j<=iz(pt.z+3);j++)for(let i=ix(pt.x-3);i<=ix(pt.x+3);i++){
      const m=j*w+i,x=px(m),z=pz(m);
      if(!cost[m])continue;
      const y=world.ground(x,z,0);
      if(world.blocked(x,z,y,R+.065)||world.unsafeStep(x,z,y))cost[m]=0;
    }
  }
  if(world.deckHeight){
    for(let i=0;i<n;i++){
      const x=px(i),z=pz(i),y=world.ground(x,z,world.deckHeight);
      cost[i]=Math.abs(y-world.deckHeight)<.5&&!world.blocked(x,z,y,R+.06)?10:0;
    }
  }
  cost.fill(0,0,w);cost.fill(0,n-w);
  for(let j=0;j<h;j++){cost[j*w]=0;cost[j*w+w-1]=0}
  const score=new Float32Array(n), prev=new Int32Array(n),done=new Uint8Array(n);
  world.onGrid?.({w,h,step,a,b,cost,px,pz,ix,iz,cell});
  const heap=[],near=[-1,1,-w,w,-w-1,-w+1,w-1,w+1];
  function push(id,f) {
    const entry={id,f};
    let k=heap.length;
    while(k>0){
      const parent=(k-1)>>1;
      if(heap[parent].f<=f)break;
      heap[k]=heap[parent];k=parent;
    }
    heap[k]=entry;
  }
  function pop() {
    const first=heap[0],last=heap.pop();
    if(heap.length) {
      let i=0;
      while(i*2+1<heap.length) {
        let k=i*2+1;
        if(k+1<heap.length&&heap[k+1].f<heap[k].f)k++;
        if(heap[k].f>=last.f)break;
        heap[i]=heap[k];i=k;
      }
      heap[i]=last;
    }
    return first.id;
  }
  function astar(s,t) {
    const tx=t%w,tz=Math.floor(t/w);
    heap.length=0;score.fill(Infinity);done.fill(0);score[s]=0;prev[s]=-1;push(s,0);
    while(heap.length) {
      const i=pop();
      if(done[i]) continue;
      if(i===t) {
        const result=[];
        for(let j=i;j!==-1;j=prev[j])result.push(j);
        return result.reverse();
      }
      done[i]=1;
      for(let k=0;k<8;k++) {
        const m=i+near[k];
        if(done[m]||!cost[m]) continue;
        if(k>3 && (!cost[i+near[k&1]]||!cost[i+near[2+((k-4)>>1)]]))continue;
        const g=score[i]+cost[m]*(k>3?Math.SQRT2:1);
        if(g>=score[m]-.0001)continue;
        score[m]=g;prev[m]=i;
        const x=Math.abs(m%w-tx),z=Math.abs(Math.floor(m/w)-tz);
        push(m,g+10*(Math.max(x,z)+.414213562*Math.min(x,z)));
      }
    }
    return null;
  }
  function trace(p,q,roadsOnly=false) {
    const count=Math.max(1,Math.ceil(distance(p,q)/.26));
    let y=p.y ?? world.ground(p.x,p.z);
    for(let i=1;i<=count;i++){
      const r=i/count,x=p.x+(q.x-p.x)*r,z=p.z+(q.z-p.z)*r,h=world.ground(x,z,y);
      // Extra clearance covers the chord between discrete probes, especially at building corners.
      if((roadsOnly && (cost[cell(x,z)]>=60 || cost[cell(x,z)]>17&&!world.roadAt(x,z))) || world.blocked(x,z,h,R+.055) || !Number.isFinite(h) || Math.abs(h-y)>STEP) return {fail:cell(x,z)};
      // A stair run can meet a second flight across a narrow low seam.
      // Subdivide steep chords to avoid routing feet off their side edge.
      if(Math.abs(h-y)>.21){
        let floor=y;
        for(let j=1;j<8;j++){
          const t=(i-1+j/8)/count,xx=p.x+(q.x-p.x)*t,zz=p.z+(q.z-p.z)*t;
          const v=world.ground(xx,zz,floor);
          if(!Number.isFinite(v)||Math.abs(v-floor)>STEP)return {fail:cell(xx,zz)};
          floor=v;
        }
        if(Math.abs(h-floor)>STEP)return {fail:cell(x,z)};
      }
      y=h;
    }
    return {y};
  }
  function snap(p) {
    const cx=ix(p.x),cz=iz(p.z);
    for(let r=0;r<=10;r++) for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      if(Math.max(Math.abs(i),Math.abs(j))!==r||cx+i<=0||cz+j<=0||cx+i>=w-1||cz+j>=h-1)continue;
      const m=(cz+j)*w+cx+i;
      if(cost[m] && trace(p,coord(m)).fail==null) return m;
    }
    return -1;
  }
  function baseRoute(start,target) {
    const first=rasterRoute(start,target);
    if(first||!world.groundLinks?.length)return first;
    // A gate diagonal to the raster can contain just one isolated cell.
    // Walk to the nearer centreline, then try both real ends. Only use
    // links that pass continuous checks in both directions at foot height.
    function portals(p) {
      const paths=[[p]];
      for(const [a,b] of world.groundLinks){
        const edge=makeEdge(a,b);
        if(dist2(edge,p.x,p.z)>.9**2)continue;
        const r=nearestOn(edge,p.x,p.z);
        const m={x:edge.x+r*edge.dx,z:edge.z+r*edge.dz};
        const h=trace(p,m);
        if(h.fail!=null)continue;
        m.y=h.y;
        if(trace(m,p).fail!=null)continue;
        for(const [x,z]of [a,b]){
          const q={x,z},end=trace(m,q);
          if(end.fail!=null)continue;
          q.y=end.y;
          if(trace(q,m).fail==null)paths.push([p,m,q]);
        }
      }
      return paths;
    }
    const p=world.safe(start.x,start.z,start.y),q=world.safe(target.x,target.z,target.y);
    if(!p||!q)return null;
    const from=portals(p),to=portals(q);
    let best=null,cost=Infinity;
    for(const u of from)for(const v of to){
      if(u.length===1&&v.length===1)continue;
      const bridge=rasterRoute(u.at(-1),v.at(-1));
      if(!bridge)continue;
      const path=[...u,...bridge.slice(1),...v.slice(0,-1).reverse()]
          .filter((t,i,a)=>!i||distance(a[i-1],t)>.001);
      let d=0;
      for(let k=1;k<path.length;k++)d+=distance(path[k-1],path[k]);
      if(d<cost){best=path;cost=d}
    }
    return best;
  }
  function rasterRoute(start,target) {
    const p=world.safe(start.x,start.z,start.y),q=world.safe(target.x,target.z,target.y);
    if(!p||!q)return null;
    const targetY=q.y;
    const miss=(reason,from,to,at)=>{
      world.onRouteMiss?.({reason,p,q,from,to,at});
      return null;
    };
    if(distance(p,q)<8 && Math.abs(trace(p,q).y-targetY)<STEP) return [p,q];
    const changed=[];
    try{
      for(let attempt=0;attempt<16;attempt++){
        const s=snap(p),t=snap(q);
        if(s<0||t<0)return miss('snap',s,t);
        const raw=astar(s,t);if(!raw) return miss('separate',coord(s),coord(t));
        const points=[p,...raw.map(coord),q],path=[p];
        let failed=false;
        for(let i=0;i<points.length-1;) {
          let j=Math.min(i+16,points.length-1), hit;
          for(;j>i;j--) {
            const tight=j>i+2&&cost[cell(points[i].x,points[i].z)]<18;
            hit=trace(points[i],points[j],tight);
            if(hit.fail==null)break;
          }
          if(j===i) {
            const m=hit.fail;
            if(!cost[m])return miss('invalid',points[i],points[i+1],coord(m));
            miss('retry',points[i],points[i+1],coord(m));
            // Account for irregular baked geometry along the whole failed
            // frontage. Keep verified static obstructions until invalidation.
            if(!world.deckHeight&&world.fixture){
              const cx=m%w,cz=Math.floor(m/w);
              for(let y=Math.max(1,cz-14);y<=Math.min(h-2,cz+14);y++)
                for(let x=Math.max(1,cx-14);x<=Math.min(w-2,cx+14);x++){
                  const k=x+y*w;
                  if(!cost[k])continue;
                  const u=px(k),v=pz(k),height=world.ground(u,v,0);
                  if(world.fixture(u,height,v,R+.096,1.65))cost[k]=0;
                }
            }
            if(cost[m]){changed.push([m,cost[m]]);cost[m]=0;}
            failed=true;break;
          }
          if(j===points.length-1&&Math.abs(hit.y-targetY)>STEP)return miss('height',points[i],points[j],hit.y);
          points[j].y=hit.y;
          if(distance(points[j],path.at(-1))>.05)path.push(points[j]);
          i=j;
        }
        if(!failed)return path;
      }
      return miss('limit');
    } finally {for(const [k,v] of changed)cost[k]=v}
  }
  // A roof and the courts below share plan coordinates. Keep a separate walkable
  // layer and join it only at the ramp landings exposed by the architecture.
  const venueCache=new Map();
  function venueAt(p){
    return world.elevated?.find(b=>b.access.indoors?b.access.indoors.contains(p):inside(b.access.coverage||b.poly,p.x,p.z)&&(b.access.localFloor?Math.abs(p.y-b.access.roof)<.385:p.y>world.ground(p.x,p.z,0)+.48));
  }
  function venueInfo(b){
    if(venueCache.has(b))return venueCache.get(b);
    const {entrances,rampExit,roof}=b.access;
    const [x,z]=rampExit,ramps=[];
    for(let i=0;i<entrances.length;i++){
      const [xx,zz]=entrances[i];
      const points=[{x:xx,z:zz,y:world.ground(xx,zz,0)}];
      // The Hexi ramps turn at the two opposite ends of the stadium.
      if(b.id==='HX-TRACK'&&entrances.length===2){
        const [u,v]=entrances[1-i];
        points.push({x:x+(xx-u)*.5,z:z+(zz-v)*.5});
      }
      const path=b.access.paths?.[i];
      if(path)points.push(...path.slice(1).map(([x,z])=>({x,z})));
      else points.push({x,z});
      for(let k=1;k<points.length;k++){
        const result=trace(points[k-1],points[k]);
        if(result.fail!=null)break;
        points[k].y=result.y;
      }
      if(Math.abs(points.at(-1).y-roof)<STEP)ramps.push(points);
    }
    const info={ramps};venueCache.set(b,info);return info;
  }
  function deckRoute(b,p,q) {
    if(Math.abs(trace(p,q).y-q.y)<STEP)return [p,q];
    const info=venueInfo(b);
    if(!info.deck){
      const [x0,z0,x1,z1]=extent(b.access.coverage||b.poly);
      info.deck=makeNavigation({
        bounds:[x0-2,z0-2,x1+2,z1+2],deckHeight:b.access.roof,deckCell:b.access.cell??(b.access.paths?.4:.75),
        roads:[],buildings:[],walls:[],obstacles:[],waters:[],bridges:[],roadAt:()=>null,
        safe:world.safe,ground:world.ground,blocked:world.blocked,onRouteMiss:arg=>world.onRouteMiss?.({...arg,deck:b.id})
      });
    }
    return info.deck.route(p,q);
  }
  function descent(b,p,reverse=false){
    if(!b)return [[p]];
    if(b.access.indoors)return b.access.indoors.connect(trace,world,p,null,reverse);
    const info=venueInfo(b),chains=[];
    for(const points of info.ramps){
      for(let i=1;i<points.length;i++){
        const a=points[i-1],d=points[i],e=makeEdge([a.x,a.z],[d.x,d.z]);
        const t=nearestOn(e,p.x,p.z),proj={x:a.x+t*e.dx,z:a.z+t*e.dz};
        if(distance(p,proj)>2.35)continue;
        const hit=trace(p,proj);
        if(hit.fail!=null)continue;
        proj.y=hit.y;
        if(Math.abs(trace(proj,a).y-a.y)<STEP)chains.push([p,proj,...points.slice(0,i).reverse()]);
      }
    }
    if(chains.length)return chains;
    // The stair forecourts share the half-landing height but may be
    // several metres away from either flight. Retrace the open edge.
    for(const turn of b.access.turns||[])if(Math.abs(turn.level-p.y)<.07){
      const [x,z]=turn.from,start=info.ramps[turn.path]?.[0];
      const joint={x:p.x,z:p.z,y:p.y};joint.x=x;
      const hinge={x,z,y:p.y};
      if(start&&Math.abs(trace(p,joint).y-p.y)<.08&&Math.abs(trace(joint,hinge).y-p.y)<.08&&Math.abs(trace(hinge,start).y-start.y)<.08){
        chains.push([p,joint,hinge,start]);
      }
    }
    // A player already riding the escalator continues to the landing,
    // then joins the regular deck mesh. Never direct a descent against it.
    const lift=b.access.lift;
    if(lift&&Math.abs(p.x-lift.centre[0])<.67&&p.z>lift.top[1]+.28&&p.z<lift.bottom[1]-.28){
      const [x,z]=reverse?lift.bottom:lift.top;
      const q={x,z,y:world.ground(x,z,b.access.roof)};
      if(Math.abs(trace(p,q).y-q.y)<.12){
        if(reverse)chains.push([p,q]);
        else for(const path of descent(b,q))chains.push([p,...path]);
      }
    }
    if(p.y<b.access.roof-.5||chains.length)return chains;
    for(const points of info.ramps){
      const link=deckRoute(b,p,points.at(-1));
      if(link)chains.push([...link,...points.slice(0,-1).reverse()]);
    }
    return chains;
  }
  function route(start,target) {
    if(!world.elevated?.length)return baseRoute(start,target);
    const p=world.safe(start.x,start.z,start.y),q=world.safe(target.x,target.z,target.y);
    if(!p||!q)return null;
    const u=venueAt(p),v=venueAt(q);
    if(!u&&!v)return baseRoute(p,q);
    if(u&&u===v&&u.access.indoors){
      const path=u.access.indoors.connect(trace,world,p,q)[0];if(path)return path;
    }else if(u&&u===v&&Math.min(p.y,q.y)>=u.access.roof-.5){
      const path=deckRoute(u,p,q);if(path)return path;
    }
    const starts=descent(u,p),ends=descent(v,q,true);
    let best=null,length=Infinity;
    for(const from of starts)for(const to of ends){
      const link=baseRoute(from.at(-1),to.at(-1));if(!link)continue;
      const combined=[...from,...link.slice(1),...to.slice(0,-1).reverse()];
      const path=combined.filter((pt,i)=>!i||distance(pt,combined[i-1])>.01);
      const d=path.reduce((total,pt,i)=>i?total+distance(pt,path[i-1]):0,0);
      if(d<length){best=path;length=d}
    }
    return best;
  }
  return {route,trace,step};
}

// Player model in metres, facing -Z. Flexible joint pivots keep the feet on the surface.
export function makeAvatar(scene) {
  const root=new THREE.Group();root.name='漫游者';scene.add(root);
  const cloth=new Map();
  function material(color) {
    if(!cloth.has(color)) cloth.set(color,new THREE.MeshStandardMaterial({color,roughness:.8}));
    return cloth.get(color);
  }
  function group(parent,x,y,z) {
    const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;
  }
  function mesh(parent,geo,color,x,y,z,sx=1,sy=1,sz=1) {
    const m=new THREE.Mesh(geo,material(color));
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;
    parent.add(m);return m;
  }
  const sphere=new THREE.SphereGeometry(1,18,12);
  function soft(parent,color,x,y,z,sx,sy,sz) {return mesh(parent,sphere,color,x,y,z,sx,sy,sz)}
  function shape(parent,color,points,depth,x=0,y=0,z=0) {
    const g=new THREE.LatheGeometry(points.map(([h,r])=>new THREE.Vector2(r,h)),22);
    g.computeVertexNormals();return mesh(parent,g,color,x,y,z,1,1,depth);
  }
  const coat=0xe5ded0, sleeve=0xd3cab8, indigo=0x243844, hair=0x24221f,skin=0xc48e6e;
  const hips=group(root,0,.9,0),upper=group(hips,0,0,0);
  soft(hips,indigo,0,-.008,0,.173,.116,.123);
  shape(upper,coat,[[0,.01],[.0,.175],[.04,.184],[.07,.172],[.13,.184],[.28,.169],[.424,.195],[.48,.198],[.543,.097],[.544,.015]],.686);
  shape(upper,sleeve,[[.505,.085],[.513,.122],[.56,.11],[.559,.075]],.8);
  soft(upper,skin,0,.565,0,.067,.09,.069);
  const head=group(upper,0,.673,-.018);
  soft(head,skin,0,.018,-.016,.095,.133,.103);
  // A single hair shell avoids intersecting spherical silhouettes from behind.
  const cap=new THREE.SphereGeometry(1,28,17,0,2*PI,0,2.35);
  const vertices=cap.getAttribute('position');
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const irregularity=Math.cos(24*x+3*z)*.012;
    const fringe=clamp((.57-z)*.9,0,1);
    vertices.setXYZ(i,x*(1+irregularity),y+.68*fringe*fringe*(1-y)+.065*x,z*(1+irregularity));
  }
  cap.computeVertexNormals();
  mesh(head,cap,hair,0,.018,.002,.112,.154,.126);
  soft(head,hair,-.02,.107,-.071,.088,.054,.055).rotation.z=.24;
  soft(head,skin,0,.006,-.112,.019,.021,.019);
  const bag=group(upper,0,.283,.119);
  shape(bag,0x354e4b,[[-.208,.002],[-.194,.114],[-.169,.155],[.104,.167],[.177,.127],[.206,.069],[.207,.003]],.62,0,0,.032);
  shape(bag,0x263938,[[-.183,.001],[-.173,.1],[-.147,.125],[-.04,.128],[-.01,.095],[0,.001]],.46,0,0,.103);
  soft(bag,0xbca075,0,.073,.134,.032,.026,.008);
  soft(bag,0x263938,0,.199,.036,.049,.035,.012);
  const limbs=[];
  for(const side of [-1,1]) {
    soft(head,skin,side*.097,.018,.005,.017,.034,.023);
    soft(head,hair,side*.044,.038,-.104,.014,.005,.004);
    soft(head,hair,side*.042,.018,-.108,.007,.005,.003);
    soft(upper,0x354e4b,.147*side,.418,.0,.026,.128,.108).rotation.z=.17*side;
    const leg=group(hips,side*.096,.002,0),knee=group(leg,0,-.423,0);
    shape(leg,indigo,[[-.455,.01],[-.429,.075],[-.366,.076],[-.209,.083],[-.064,.097],[.016,.084],[.025,.001]],1.09);
    shape(knee,indigo,[[-.396,.001],[-.387,.062],[-.342,.061],[-.316,.057],[-.245,.066],[-.15,.076],[.0,.074],[.026,.001]],1.1);
    const shoe=group(knee,0,-.381,0);
    soft(shoe,0xdfdbd1,0,-.034,-.049,.073,.061,.145);
    soft(shoe,0x747a77,0,-.071,-.05,.072,.021,.148);
    const arm=group(upper,side*.196,.427,0),elbow=group(arm,0,-.28,0);
    soft(bag,0x293a38,side*.143,-.09,.059,.038,.077,.046);
    soft(bag,0xc6b899,side*.119,-.033,.134,.006,.02,.007);
    shape(arm,coat,[[-.306,.0],[-.297,.055],[-.228,.063],[-.114,.068],[.007,.077],[.057,.052],[.077,.001]],1.06);
    shape(elbow,coat,[[-.234,.001],[-.226,.044],[-.181,.046],[-.16,.059],[-.067,.058],[.013,.056],[.031,.001]],1.13);
    soft(elbow,skin,0,-.264,0,.037,.08,.052);
    arm.rotation.z=side*.089;
    limbs.push({side,leg,knee,shoe,arm,elbow});
  }
  root.visible=false;
  function update(player,yaw,pitch,phase,weight,crouch,airborne,running=false,lift=0) {
    root.position.copy(player);root.rotation.y=yaw;
    root.position.y+=lift;
    // A planted foot moves backwards in local space at the walking speed.
    // Aim the two leg bones at the ankle, keeping the shoe flat during support.
    const A=.423,B=.381,reach=weight*(running?.332:.31)*(1-.32*crouch);
    const stance=running?.36:.5;
    hips.position.z=crouch*.082;
    hips.position.y=.888-.305*crouch-weight*(.009+.054*Math.cos(phase)**2)+(airborne?.026:0);
    upper.rotation.x=-(running?.143:.047)*weight-.32*crouch;
    upper.rotation.y=.097*weight*Math.cos(phase);
    head.rotation.x=pitch*.46+.19*crouch;
    for(const {side,leg,knee,shoe,arm,elbow} of limbs) {
      const t=mod(phase/(2*PI)+(side>0?0:.5),1);
      const v=clamp((t-stance)/(1-stance),0,1);
      const stride=t<stance?2*t/stance-1:1-2*v*v*(3-2*v);
      const swing=Math.sin(PI*v)**2*weight;
      const x=hips.position.z-stride*reach+(airborne?.113*side:0);
      const y=hips.position.y+.002-.092-swing*(running?.229:.109)-(airborne?.115:0);
      const k=-Math.acos(clamp((x*x+y*y-A*A-B*B)/(2*A*B),-.996,.99999));
      leg.rotation.x=Math.atan2(x,y)-Math.atan2(B*Math.sin(k),A+B*Math.cos(k));
      knee.rotation.x=k;
      shoe.rotation.x=-leg.rotation.x-k-.27*swing-(airborne?.3:0);
      arm.rotation.x=-(running?.66:.365)*weight*Math.cos(phase)*side-.154;
      elbow.rotation.x=.22+(running?.93:.36)*weight+.4*crouch;
    }
  }
  return {root,update};
}

// Web Audio only plays local samples. Foot contact follows the resolved gait.
function makeAudio(world,field) {
  let ctx,master,call=4,ambient=0,volume=.28,phase=0,inAir=0;
  function prepare(){
    if(ctx||volume<=0)return;
    try{
      ctx=new AudioContext({latencyHint:'interactive'});
      field?.prepare(ctx);
    }catch{ctx=null}
  }
  function wake(){
    if(volume<=0)return;
    try{
      prepare();
      if(!master&&ctx){
        master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);
        field?.activate(master);
      }
      if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
    }catch{ /* A browser without Web Audio can still run the game. */ }
  }
  function reset(){phase=0;inAir=0;ambient=0}
  function update(dt,p,speed,onFoot,wx,night,muted,gait=0,flying=false,crouch=0){
    const beat=Math.floor(gait/Math.PI),crossed=beat>phase;
    phase=beat;
    const landed=inAir>.15&&onFoot;
    inAir=onFoot||flying||muted?0:inAir+dt;
    if(!master||ctx.state!=='running'||volume<=0)return;
    ambient-=dt;
    if(ambient<=0){
      ambient=.19;
      master.gain.setTargetAtTime(volume*(muted?.21:1),ctx.currentTime,.15);
      field?.mix(p,wx,night);
    }
    if((call-=dt)<0){
      call=4+Math.random()*10;
      if(!night&&!muted&&wx!==2&&wx!==3&&p.y<45)field?.sing();
    }
    if(!muted&&onFoot&&(landed||crossed&&speed>.28)){
      field?.step(p,wx,beat%2,speed,landed,crouch,!!world.roadAt(p.x,p.z));
    }
  }
  return {wake,prepare,reset,update,bus:()=>master,setVolume(v){volume=clamp(v,0,1);if(master)master.gain.setTargetAtTime(volume,ctx.currentTime,.05)}};
}

// Screen-space map. The same Path2D layers feed the HUD and the atlas.
function makeAtlas(map,places) {
  const layers=[];
  function add(shapes,key,fill,night,stroke=null,lineWidth=0) {
    const path=new Path2D();
    for(const o of shapes){
      const p=o[key]; if(!p?.length)continue;
      path.moveTo(...p[0]);
      for(let i=1;i<p.length;i++)path.lineTo(...p[i]);
      if(key==='poly')path.closePath();
    }
    layers.push({path,fill,night,stroke,lineWidth});
  }
  add(map.context||[],'poly','#d2d1c8','#405252');
  add(map.zones||[],'poly','#cedcca','#304546');
  add(map.plazas||[],'poly','#e8e4d6','#586968');
  add(map.water,'poly','#89b9c9','#23576b');
  add(map.fields,'poly','#a9c8a1','#4d6755','#879e80',1);
  for(const r of map.roads.filter(o=>o.type==='bridge'))
    add([r],'points','#779c9f','#537079',null,(r.width||4)+3);
  // Draw the same pavements and crossing axes used by walking navigation.
  // Never offer a map marker for a private doorway or an estimated shop.
  const streetNames=[],stripes=new Path2D();
  for(const r of map.roads){
    const insideCampus=['NS-AXIS','NS-CENTRAL','NS-JINGYUE'].includes(r.id);
    if(!r.name||!insideCampus&&(!r.id.startsWith('CITY-')||r.type!=='street'))continue;
    let run=0;
    for(let i=1;i<r.points.length;i++){
      const [x,z]=r.points[i-1],[x1,z1]=r.points[i],d=hypot(x1-x,z1-z);
      let angle=Math.atan2(z1-z,x1-x);
      if(angle>PI/2)angle-=PI;
      if(angle<-PI/2)angle+=PI;
      const n=Math.max(1,Math.ceil(d/53));
      for(let k=0;k<n;k++){
        const t=(k+.5)/n;
        if(!insideCampus||d>18)streetNames.push({insideCampus,name:r.name,x:x+t*(x1-x),z:z+t*(z1-z),angle,run:run+d*t});
      }
      run+=d;
    }
  }
  for(const cross of map.walkSurfaces?.crossings||[]){
    const [[x,z],[X,Z]]=cross.points,l=hypot(X-x,Z-z);
    if(l<3)continue;
    const ax=(X-x)/l,az=(Z-z)/l,w=cross.width*.5;
    for(let i=1;i<l-1;i+=1.31){
      const u=x+i*ax,v=z+i*az;
      stripes.moveTo(u-az*w,v+ax*w);stripes.lineTo(u+az*w,v-ax*w);
    }
  }
  if(map.walkSurfaces)add(map.walkSurfaces.pavement,'points','#e7dac2','#6e8880',null,3.05);
  const roads=new Map();
  for(const r of map.roads) {
    const width=Math.round((r.width||4)*2)/2;
    if(!roads.has(width))roads.set(width,[]);
    roads.get(width).push(r);
  }
  for(const [width,arr] of roads) add(arr,'points','#faf8ec','#91a7a1',null,width);
  const footprints=map.buildings.filter(o=>!o.invisible).flatMap(o=>o.gardenWings?[o,...o.gardenWings]:[o]);
  add(footprints.filter(o=>o.type!=='gate'||o.collision==null),'poly','#b4b4a8','#728985','#9f9f94',.75);
  add(footprints.filter(o=>o.type==='gate'&&Array.isArray(o.collision)).flatMap(o=>o.collision.map(q=>({poly:q.poly||q}))),
    'poly','#ac9e85','#728985','#998b74',.82);
  const passages=footprints.flatMap(b=>b.openWalks||[]);
  const underpasses=[];
  for(const w of new Set(passages.map(r=>r.width))){
    const line=new Path2D();
    for(const r of passages.filter(r=>r.width===w)){
      line.moveTo(...r.points[0]);
      for(const p of r.points.slice(1))line.lineTo(...p);
    }
    underpasses.push([w,line]);
  }
  add(map.walls||[],'points','#8f9c92','#69817f',null,.62);
  // Track markings preserve orientation in the north-up map, including the raised track.
  const tracks=map.fields.filter(o=>o.type==='track'&&o.poly.length===4).map(({poly})=>{
    const [a,b,c]=poly,u=hypot(b[0]-a[0],b[1]-a[1]),v=hypot(c[0]-b[0],c[1]-b[1]);
    return {x:(a[0]+c[0])*.5,z:(a[1]+c[1])*.5,w:Math.max(u,v),d:Math.min(u,v),
      angle:Math.atan2(b[1]-a[1],b[0]-a[0])+(v>u?PI/2:0)};
  });
  // The two roof pitches lie south of the four basketball courts. Keep
  // these visible on the full map while choosing the upper arrival.
  const sports=footprints.find(b=>b.id==='NS-GYM');
  const underStand=map.roads.filter(r=>r.under==='NS-GYM');
  const courts=sports?.roofCourts??[];
  const north=(ctx,x,y,color)=>{
    ctx.save();ctx.translate(x,y);ctx.fillStyle=color;ctx.textAlign='center';
    ctx.font='600 11px Arial';ctx.fillText('N',0,0);
    ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(4,17);ctx.lineTo(0,14);ctx.lineTo(-4,17);
    ctx.closePath();ctx.fill();ctx.restore();
  };
  const [x0,z0,x1,z1]=map.bounds;
  let offsetX=(x0+x1)/2,offsetZ=(z0+z1)/2,zoom=1,anchor=null;
  const markers=[],targets=[];
  function draw(canvas,mini,player,yaw,path,selection,results) {
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(width<1||height<1)return;
    const pixelRatio=clamp(window.devicePixelRatio,mini?1.5:1,2);
    const pw=Math.round(width*pixelRatio),ph=Math.round(height*pixelRatio);
    if(pw!==canvas.width||ph!==canvas.height){canvas.width=pw;canvas.height=ph}
    const ctx=canvas.getContext('2d');
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    ctx.fillStyle=mini?'#293a3b':'#e5e6d9';ctx.fillRect(0,0,width,height);
    const fit=Math.min((width-54)/(x1-x0),(height-88)/(z1-z0));
    const s=mini ? width/(212+Math.max(0,player.y)*1.38) : Math.max(.045,fit)*zoom;
    const dx=width/2-(mini?player.x:offsetX)*s,dy=height/2-(mini?player.z:offsetZ)*s;
    ctx.save();ctx.translate(dx,dy);ctx.scale(s,s);
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const l of layers) {
      if(l.stroke||!l.lineWidth) {
        ctx.fillStyle=mini?l.night:l.fill;
        ctx.fill(l.path,'nonzero');
      }
      if(l.lineWidth&&(!l.stroke||!mini)){
        ctx.strokeStyle=mini?l.night:(l.stroke||l.fill);
        ctx.lineWidth=l.stroke?Math.max(.5/s,l.lineWidth):Math.max((mini?.9:1.45)/s,l.lineWidth);
        ctx.stroke(l.path);
      }
    }
    if(!mini&&s>.93){
      ctx.lineCap='butt';ctx.strokeStyle='#bdb5a4';ctx.lineWidth=.65;ctx.stroke(stripes);
      ctx.lineCap='round';
    }
    for(const {x,z,w,d,angle} of tracks){
      ctx.save();ctx.translate(x,z);ctx.rotate(angle);
      ctx.beginPath();ctx.roundRect(-.46*w,-.45*d,.92*w,.9*d,.45*d);
      ctx.fillStyle=mini?'#7e625c':'#c68872';ctx.fill();
      ctx.beginPath();ctx.roundRect(-.415*w,-.36*d,.83*w,.72*d,.36*d);
      ctx.fillStyle=mini?'#466957':'#8fbc8c';ctx.fill();
      ctx.strokeStyle=mini?'#b2c1af':'#e9f2e6';ctx.lineWidth=.7/s;
      ctx.strokeRect(-.276*w,-.302*d,.552*w,.604*d);
      ctx.beginPath();ctx.moveTo(0,-.302*d);ctx.lineTo(0,.302*d);ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,.088*d,0,2*PI);ctx.stroke();ctx.restore();
    }
    if(!mini&&selection?.id)for(const b of footprints) {
      if(b.type==='gate'||b.id!==selection.id&&b.group!==selection.id)continue;
      ctx.beginPath();ctx.moveTo(...b.poly[0]);
      for(let i=1;i<b.poly.length;i++)ctx.lineTo(...b.poly[i]);
      ctx.closePath();ctx.fillStyle='#d8a076';ctx.strokeStyle='#b97746';ctx.lineWidth=1.3/s;
      ctx.fill();ctx.stroke();
    }
    // The building footprint remains highlighted on either side of
    // its through-passage. This layer stays beneath the actual route.
    if(underpasses.length){
      ctx.save();
      ctx.strokeStyle=mini?'#abc2bc':'#faf8ec';
      for(const [w,line] of underpasses){
        ctx.lineWidth=Math.max((mini?.94:1.25)/s,w);
        ctx.stroke(line);
      }
      ctx.restore();
    }
    const lower=sports?.groundPlan&&Math.abs(player.x-sports.x)<98&&Math.abs(player.z-sports.z)<120&&
      player.y<4.2&&!(selection?.id===sports.id&&selection.y>7);
    if(lower&&s>.38){
      // Show what the pedestrian can actually reach under the slab. Keep
      // the east door in the outline and let the route remain on top.
      const {court,racquets,run}=sports.groundPlan,[[x,z],[X,Z]]=court.edge;
      const [cx,cz]=court.centre,{axis:[[a,b],[u,v]],width,pitch}=run;
      ctx.save();
      ctx.fillStyle=mini?'#844f4a':'#c76e5b';
      ctx.fillRect(x,z,X-x,Z-z);ctx.fillRect(a-width/2,b,width,v-b);
      ctx.fillStyle=mini?'#41847a':'#689985';
      for(const [x,z]of racquets)ctx.fillRect(x-4.36,z-8.48,8.72,16.96);
      ctx.strokeStyle=mini?'#a1b8b4':'#fff8df';ctx.lineWidth=.68/s;
      ctx.beginPath();ctx.moveTo(cx-7.5,cz);ctx.lineTo(cx+7.5,cz);
      for(let k=-3;k<=3;k+=s>1.77?1:3){ctx.moveTo(a+pitch*k,b);ctx.lineTo(u+pitch*k,v)}
      ctx.stroke();ctx.strokeRect(cx-7.5,cz-14,15,28);
      ctx.strokeStyle=mini?'#152d2e':'#436966';
      ctx.lineWidth=1/s;ctx.beginPath();ctx.moveTo(X,cz-1.66);ctx.lineTo(X,z);
      ctx.lineTo(x,z);ctx.lineTo(x,Z);ctx.lineTo(X,Z);ctx.lineTo(X,cz+1.66);ctx.stroke();
      ctx.fillStyle=ctx.strokeStyle;
      for(const [hx,hz]of court.hoops){ctx.beginPath();ctx.arc(hx,hz,1.14,0,2*PI);ctx.fill()}
      ctx.restore();
    }else if(!mini&&sports){
      ctx.save();ctx.translate(sports.x,sports.z);
      ctx.lineCap='butt';ctx.lineWidth=.86/s;
      for(const [x,z,w,d,kind] of courts){
        ctx.fillStyle=kind===3?'#699c71':kind===2?'#c78872':'#c59a78';
        ctx.fillRect(x-w/2,z-d/2,w,d);
        if(s<.62)continue;
        ctx.strokeStyle='#fff9ea';ctx.strokeRect(x-w/2,z-d/2,w,d);
        ctx.beginPath();
        if(w>d){ctx.moveTo(x,z-d/2);ctx.lineTo(x,z+d/2)}
        else {ctx.moveTo(x-w/2,z);ctx.lineTo(x+w/2,z)}
        ctx.stroke();
        if(kind===1)ctx.strokeRect(x-w*.34,z-d*.25,w*.68,d*.5);
        else {ctx.beginPath();ctx.arc(x,z,kind===2?2.3:3.2,0,PI*2);ctx.stroke()}
      }
      ctx.restore();
    }
    if(sports&&(!mini||s>.22)){
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
      for(const r of underStand){
        ctx.beginPath();ctx.moveTo(...r.points[0])
        for(let j=1;j<r.points.length;j++)ctx.lineTo(...r.points[j])
        ctx.lineWidth=Math.max(1.34/s,r.width)
        ctx.strokeStyle=mini?'#92b8af':'#fff9eb';ctx.stroke()
        if(!mini&&s>.65){
          ctx.strokeStyle='#9eaba3';ctx.lineWidth=.66/s;ctx.setLineDash([2.81,2.14]);ctx.stroke();ctx.setLineDash([])
        }
      }
      ctx.restore()
    }
    if(path?.length){
      ctx.beginPath();ctx.moveTo(player.x,player.z);
      for(const p of path)ctx.lineTo(p.x,p.z);
      ctx.strokeStyle=mini?'#193c44':'#f8fbf3';ctx.lineWidth=(mini?5:7)/s;ctx.stroke();
      ctx.strokeStyle=mini?'#74e6d7':'#007b72';ctx.lineWidth=(mini?2.4:3.8)/s;ctx.stroke();
    }
    ctx.restore();
    if(!mini){
      anchor={dx,dy,s};targets.length=0;markers.length=0;
      const zoneDisplays=map.zones||[];
      for(const zone of zoneDisplays){
        const [a,b,c,d]=extent(zone.poly);
        const x=(a+c)*s/2+dx,y=(b+d)*s/2+dy;
        ctx.font='bold '+clamp(16*zoom,14,32)+'px "Microsoft YaHei", sans-serif';
        ctx.textAlign='center';ctx.fillStyle='#204c4640';ctx.fillText(zone.name,x,y);
      }
    }
    const rank=p=>p===selection?100:p.source==='building'?0:
      /校门|正门|图书馆|大讲堂|体育中心/.test(p.name)?5:/食堂|宿舍|公寓|风雨操场|传信桥/.test(p.name)?4:2;
    const items=mini?places:results;
    const rows=selection?.parent?items.map(p=>p===selection.parent?selection:p):items;
    const prefer=mini?rows:[...rows].sort((a,b)=>rank(b)-rank(a));
    for(const p of prefer){
      const x=dx+p.x*s,y=dy+p.z*s;
      if(x<0||x>width||y<0||y>height) continue;
      const selected=p===selection;
      if(!mini){
        let gap=16;
        for(const other of targets){
          if(Math.abs(other.x-x)>=16||Math.abs(other.y-y)>=16)continue;
          const d=hypot(other.x-x,other.y-y);
          gap=Math.min(gap,d);other.gap=Math.min(other.gap,d);
        }
        targets.push({x,y,p,gap});continue;
      }
      ctx.beginPath();ctx.arc(x,y,selected?3.7:1.8,0,PI*2);
      ctx.fillStyle=selected?'#d57a38':'#d8e6de';ctx.fill();
      ctx.lineWidth=.58;ctx.strokeStyle='#233f40';ctx.stroke();
    }
    // Keep adjacent doors distinct at overview scale. Their centres always
    // coincide with the real arrival points, including when zoomed in.
    if(!mini)for(let i=targets.length-1;i>=0;i--){
      const {p,x,y,gap}=targets[i],selected=p===selection;
      const radius=Math.min(selected?6:3.6,Math.max(1.4,.425*gap));
      ctx.beginPath();ctx.arc(x,y,radius,0,PI*2);
      ctx.fillStyle=selected?'#d57a38':'#355a55';ctx.fill();
      ctx.lineWidth=Math.min(selected?2.5:1.55,.39*radius);
      ctx.strokeStyle='#faf9f4';ctx.stroke();
    }
    if(!mini)for(const {x,y,p} of targets) {
      const selected=p===selection;
      ctx.font=(selected?'bold 15':'500 12.5')+'px "Microsoft YaHei", sans-serif';
      const text=p.name,tw=ctx.measureText(text).width;
      const candidates=[[x-tw*.5,y-13],[x-tw*.5,y+24],[x+11,y+4],[x-11-tw,y+4]];
      if(rank(p)>=4)for(const offset of [19,39]){
        for(const sign of [-1,1])for(const side of [-1,1]){
          candidates.push([x+(side<0?-tw-offset:offset),y+sign*offset+4]);
        }
      }
      const choice=candidates.find(([l,t])=>{
        if(l<6||l+tw>width-5||t<21||t>height-33)return false;
        if(l<143&&t>height-75||l+tw>width-63&&(t<111||t>height-207))return false;
        if(markers.some(m=>m.r>l-9&&m.l<l+tw+9&&Math.abs(t-m.y)<24))return false;
        const clashes=(u,v,r)=>u>l-r&&u<l+tw+r&&v>t-14-r&&v<t+r;
        if(clashes(dx+player.x*s,dy+player.z*s,10))return false;
        return !targets.some(o=>o.p!==p&&clashes(o.x,o.y,7));
      });
      if(!choice&&!selected)continue;
      const [lx,ly]=choice||[clamp(x-tw*.5,6,width-tw-6),y>30?y-14:y+24];
      markers.push({l:lx,r:lx+tw,y:ly,p});
      if(choice&&candidates.indexOf(choice)>=4){
        const endX=lx>x?lx-2:lx+tw+2,endY=ly-5;
        const len=hypot(endX-x,endY-y);
        ctx.beginPath();ctx.moveTo(x+6*(endX-x)/len,y+6*(endY-y)/len);ctx.lineTo(endX,endY);
        ctx.strokeStyle='#5f7771';ctx.lineWidth=1;ctx.stroke();
      }
      ctx.textAlign='left';ctx.lineJoin='round';ctx.strokeStyle='#f8f7ef';ctx.lineWidth=selected?5:3.6;
      ctx.strokeText(text,lx,ly);ctx.fillStyle=selected?'#a0511e':'#263f3a';ctx.fillText(text,lx,ly);
    }
    if(!mini&&s>.27){
      // Secondary street labels follow the tangent and yield to destinations,
      // road junctions with names, route lines, the player and map controls.
      const tags=[],playerX=dx+player.x*s,playerY=dy+player.z*s;
      const labels=streetNames.map(t=>({...t,x:dx+t.x*s,y:dy+t.z*s}))
        .filter(q=>(!q.insideCampus||s>.54)&&q.x>39&&q.y>48&&q.x<width-53&&q.y<height-67)
        .sort((a,b)=>hypot(a.x-width/2,a.y-height/2)-hypot(b.x-width/2,b.y-height/2));
      ctx.font=(s>.85?'500 12':'500 11')+'px "Microsoft YaHei", sans-serif';
      for(const q of labels){
        const {x,y,angle,name}=q,tw=ctx.measureText(name).width/2;
        if(targets.some(m=>m.p.name===name&&hypot(m.x-x,m.y-y)<205))continue;
        const a=tw*Math.abs(Math.cos(angle))+10,b=tw*Math.abs(Math.sin(angle))+10;
        if(x<166&&y>height-107||x>width-94&&(y<124||y>height-251))continue;
        if(hypot(playerX-x,playerY-y)<tw+24||tags.some(o=>hypot(o.x-x,o.y-y)<(o.name===name?314:85)))continue;
        if(markers.some(m=>m.r>x-a&&m.l<x+a&&Math.abs(m.y-y-5)<b+11))continue;
        if(targets.some(o=>Math.abs(o.x-x)<a+8&&Math.abs(o.y-y)<b+8))continue;
        if(path?.some(o=>hypot(dx+o.x*s-x,dy+o.z*s-y)<a+b))continue;
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);
        ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#faf8ec';ctx.fillStyle='#685f50';
        ctx.strokeText(name,0,4);ctx.fillText(name,0,4);ctx.restore();
        tags.push(q);
      }
    }
    ctx.save();ctx.translate(player.x*s+dx,player.z*s+dy);ctx.rotate(-yaw);
    if(mini){
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,width*.42,-PI*.69,-PI*.31);ctx.closePath();
      ctx.fillStyle='#e4f5df22';ctx.fill();
    }
    ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();
    ctx.strokeStyle='#1f3c40';ctx.lineJoin='round';ctx.lineWidth=2.3;ctx.stroke();
    ctx.fillStyle='#ffcf77';ctx.fill();ctx.restore();
    if(mini){
      ctx.fillStyle='#142728ad';ctx.beginPath();ctx.arc(width*.5,11,10,0,PI*2);ctx.fill();
      ctx.font='bold 10px Arial';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('N',width*.5,15);
    } else {
      north(ctx,width-36,88,'#284440');
      const unit=[500,200,100,50,20,10,5,2,1].find(u=>u*s<115)||1;
      ctx.lineWidth=1.6;ctx.strokeStyle='#294d48';ctx.beginPath();
      ctx.moveTo(25,height-42);ctx.lineTo(25,height-36);ctx.lineTo(25+unit*s,height-36);
      ctx.lineTo(25+unit*s,height-42);ctx.stroke();
      ctx.font='12px "Segoe UI","Microsoft YaHei"';ctx.textAlign='left';
      ctx.fillStyle='#274943';ctx.fillText(unit+' 米',25,height-48);
    }
  }
  function hit(x,y) {
    // Text ranking is for layout only. At an entrance the closest dot
    // wins, even when another entrance has a higher-priority label.
    let target=null,best=81;
    for(const o of targets){
      const d=(o.x-x)**2+(o.y-y)**2;
      if(d<best){best=d;target=o.p}
    }
    if(best<=20.25)return target;
    return markers.find(m=>m.l<=x+4&&m.r>=x-4&&m.y-15<=y&&m.y+4>=y)?.p||target;
  }
  function setCentre(x,z) {offsetX=clamp(x,x0,x1);offsetZ=clamp(z,z0,z1)}
  function scale(factor,x,y) {
    if(!anchor)return;
    const next=clamp(zoom*factor,.8,14),k=1-zoom/next;
    if(x!=null&&y!=null)setCentre(offsetX+(x-offsetX)*k,offsetZ+(y-offsetZ)*k);
    zoom=next;
  }
  function zoomAt(factor,x,y){if(anchor)scale(factor,(x-anchor.dx)/anchor.s,(y-anchor.dy)/anchor.s)}
  function pan(x,y) {if(anchor)setCentre(offsetX-x/anchor.s,offsetZ-y/anchor.s)}
  function reset(){zoom=1;setCentre((x0+x1)/2,(z0+z1)/2)}
  function focus(p,z=2.6){zoom=Math.max(zoom,z);setCentre(p.x,p.z)}
  return {draw,hit,zoomAt,scale,pan,reset,focus};
}


function drawRoute(scene,path,ground) {
  const marks=[];
  let next=1.5;
  for(let j=1;j<path.length;j++) {
    const a=path[j-1],b=path[j],length=distance(a,b);
    if(length<.01)continue;
    const yaw=bearing(a,b);
    for(;next<length;next+=4.2) {
      const t=next/length,x=a.x+t*(b.x-a.x),z=a.z+t*(b.z-a.z);
      const y=ground(x,z,a.y+(b.y-a.y)*t);
      marks.push({x,y,z,yaw});
    }
    next-=length;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
    -.45,0,.28, 0,0,-.12, 0,0,-.39, -.45,0,.28, 0,0,-.39, -.45,0,.02,
    .45,0,.28, 0,0,-.12, 0,0,-.39, .45,0,.28, 0,0,-.39, .45,0,.02
  ],3));
  const material=new THREE.MeshBasicMaterial({color:0x54e5d3,transparent:true,opacity:.91,
    side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const m=new THREE.InstancedMesh(geometry,material,marks.length);
  m.name='步行引导';m.renderOrder=6;
  const matrix=new THREE.Matrix4();
  marks.forEach(({x,y,z,yaw},i)=>{
    matrix.makeRotationY(yaw);matrix.setPosition(x,y+.14,z);
    m.setMatrixAt(i,matrix);
  });
  scene.add(m);
  return {mesh:m,dispose(){scene.remove(m);geometry.dispose();material.dispose();m.dispose()}};
}

const glyphs={
  pause:'<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  camera:'<path d="M8 6 10 3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>',
  grid:'<path d="M8 2v20M16 2v20M2 8h20M2 16h20"/>',
  view:'<path d="M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M7 18a5 5 0 0 1 10 0"/><circle cx="12" cy="8" r="3"/>',
  drone:'<path d="M7 18l5-6 5 6M6 8h12v4H6zM2 5h7m6 0h7M6 5v3m12-3v3"/><circle cx="12" cy="18" r="2.5"/>',
  jump:'<path d="M4 20h16M12 16V4m-6 6 6-6 6 6"/>',
  duck:'<path d="M4 21h16M12 16V3m-6 7 6 6 6-6"/>',
  image:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/>',
  sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.2 2.2m11.2 11.2 2.2 2.2m0-15.6-2.2 2.2M6.4 17.6l-2.2 2.2"/>',
  dusk:'<path d="M1 16h22m-19 4h16M6 16a6 6 0 0 1 12 0M12 3v3M2 8l3 2m17-2-3 2"/>',
  cloud:'<path d="M6.4 18.5a4.7 4.7 0 0 1-.57-9.35 6.22 6.22 0 0 1 12.12 .84A4.27 4.27 0 1 1 18.38 18.5Z"/>',
  rain:'<path d="M5 15a4.2 4.2 0 1 1 .3-8 6.5 6.5 0 0 1 12.5 1.4A3.4 3.4 0 1 1 19 15M9 14l-2 5m7-5-3 8m7-5-1 3"/>',
  snow:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3m-6 16 3-3 3 3M4 10l4-.3-1-4m13 8.3-4 .3 1 4M7 18.3l1-4L4 14m16-4-4-.3 1-4"/>',
  moon:'<path d="M20 16a9.4 9.4 0 0 1-12-13 9.5 9.5 0 1 0 12 13Z"/>',
  search:'<circle cx="10.4" cy="10.4" r="6.4"/><path d="m16 16 5 5"/>',
  target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',
  minus:'<path d="M5 12h14"/>',
  expand:'<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  navigate:'<path d="m4 11 16-7-7 16-2-7Z"/>',
  arrow:'<path d="M12 22V3m-7 7 7-7 7 7"/>',
  back:'<path d="m9 5-7 7 7 7M2 12h20"/>',
};
function icon(name){return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75">'+glyphs[name]+'</svg>'}
function makeUI() {
  const ui=document.createElement('div');ui.id='sx-controls';
  const help=[
    ['W A S D','移动'],['鼠标','环顾'],['Shift','奔跑'],['空格','跳跃 / 上升'],
    ['Ctrl / C','下蹲 / 下降'],['F','查看地点'],['M','校园地图'],['V','切换视角'],
    ['G','航拍模式'],['T','切换天气'],['N','切换昼夜'],['P','拍照模式'],
    ['E','互动 / 离开'],['X','释放 / 保存照片'],
    ['H','隐藏界面'],['Esc','暂停 / 返回'],
    ['K','角色选择'],['U','交通与互动'],['B','上下单车'],['Y','飞机驾驶'],
    ['I','冰雪装备'],['R','看书 / 下潜 / 补能'],
  ];
  ui.innerHTML=`
  <div id="sx-hud">
    <div class="sx-place"><div id="sx-zone"></div><strong id="sx-near"></strong></div>
    <div class="sx-sky"><span id="sx-camera"></span><span id="sx-weather"></span></div>
    <div id="sx-nav" hidden><span id="sx-heading">${icon('arrow')}</span><div><b id="sx-destination"></b><small id="sx-leg"></small></div></div>
    <div id="sx-hint"><span class="sx-hand">左手移动，推远奔跑　右手滑动环顾</span><span class="sx-kb"><kbd>单击</kbd> 环顾　<kbd>WASD</kbd> 移动　<kbd>K</kbd> 角色　<kbd>U</kbd> 交通　<kbd>Esc</kbd> 设置</span></div>
    <button class="sx-radar" id="sx-mini-open" aria-label="打开校园地图"><canvas id="sx-mini"></canvas><span><kbd>M</kbd> 地图</span></button>
    <button id="sx-focus" hidden><kbd>F</kbd><span id="sx-focus-name"></span></button>
  </div>
  <div id="sx-photo" hidden>
    <div id="sx-grid" hidden></div><div id="sx-lens"></div>
    <div class="sx-phototools"><kbd>X</kbd> 保存照片　<kbd>滚轮</kbd> 变焦　<kbd>Q / E</kbd> 倾斜　<kbd>J</kbd> 构图线　<kbd>H</kbd> 隐藏　<kbd>P</kbd> 退出</div>
  </div>
  <div id="sx-pad" hidden>
    <div class="sx-keys" id="sx-touch-views">
      <button id="sx-touch-view" aria-label="切换视角">${icon('view')}</button>
      <button id="sx-touch-fly" aria-label="航拍">${icon('drone')}</button>
      <button id="sx-touch-photo" aria-label="拍照模式">${icon('camera')}</button>
      <button id="sx-touch-pause" aria-label="暂停与设置">${icon('pause')}</button>
    </div>
    <div class="sx-keys" id="sx-touch-lens" hidden>
      <button id="sx-touch-grid" aria-label="构图线">${icon('grid')}</button>
      <button id="sx-touch-out" aria-label="缩小焦距">${icon('minus')}</button>
      <button id="sx-touch-in" aria-label="放大焦距">${icon('plus')}</button>
      <button id="sx-touch-exit" aria-label="退出拍照">${icon('close')}</button>
    </div>
    <div id="sx-touch-sit" hidden>
      <button id="sx-touch-screen">暂停</button>
      <button id="sx-touch-stand">离座</button>
    </div>
    <div id="sx-touch-move">
      <div id="sx-stick" aria-label="移动摇杆"><i id="sx-thumb"></i></div>
      <div class="sx-steps">
        <button id="sx-touch-shot" aria-label="保存照片" hidden>${icon('image')}</button>
        <button id="sx-touch-duck" aria-label="下蹲">${icon('duck')}</button>
        <button id="sx-touch-jump" aria-label="跳跃">${icon('jump')}</button>
      </div>
    </div>
  </div>
  <div id="sx-atlas" role="dialog" aria-label="校园地图" hidden>
    <aside class="sx-sidebar">
      <header><button id="sx-back" aria-label="返回">${icon('back')}</button><h1>校园地图</h1></header>
      <label class="sx-search">${icon('search')}<input id="sx-query" type="search" autocomplete="off" maxlength="60" placeholder="搜索地点" aria-label="搜索地点"></label>
      <div id="sx-categories"></div>
      <div id="sx-distance"><span>地点</span><span>直线距离</span></div><div id="sx-results"></div>
      <section id="sx-choice" hidden>
        <div><div id="sx-arrival" role="img" hidden></div><h2 id="sx-title"></h2><small id="sx-subtitle"></small><p id="sx-description" hidden></p></div>
        <div id="sx-floor" hidden><button id="sx-lower">地面入口</button><button id="sx-upper">上层平台</button></div>
        <div class="sx-row"><button id="sx-plan">${icon('navigate')} 步行导航</button><button id="sx-visit">传送至此</button></div>
        <button id="sx-favorite">设为出生点</button>
      </section>
      <button id="sx-end" hidden>结束导航</button>
    </aside>
    <section class="sx-overview">
      <canvas id="sx-full"></canvas>
      <button id="sx-return" aria-label="关闭地图">${icon('close')}</button>
      <div class="sx-zoom">
        <button id="sx-plus" aria-label="放大">${icon('plus')}</button>
        <button id="sx-minus" aria-label="缩小">${icon('minus')}</button>
        <button id="sx-all" aria-label="全图">${icon('expand')}</button>
        <button id="sx-locate" aria-label="当前位置">${icon('target')}</button>
      </div>
      <div class="sx-copyright"><span>仅供游戏漫游</span>　<div id="sx-attribution"></div></div>
    </section>
  </div>
  <div id="sx-pause" role="dialog" aria-label="漫游设置" hidden>
    <div class="sx-board">
      <section class="sx-setting">
        <header><h1>漫游设置</h1></header>
        <div class="sx-line"><span>画质</span><div class="sx-options" id="sx-quality">${['低','中','高','极致'].map((v,i)=>'<button data-level="'+i+'">'+v+'</button>').join('')}</div></div>
        <div class="sx-line"><span>天气</span><div class="sx-options" id="sx-wx">${['晴','黄昏','雨夜','雪','阴'].map((v,i)=>'<button data-wx="'+i+'">'+v+'</button>').join('')}</div></div>
        <div class="sx-line"><span>昼夜</span><div class="sx-options"><button id="sx-night"></button><button id="sx-cycle"></button></div></div>
        <label class="sx-line">环境音量<input type="range" id="sx-volume" min="0" max="100"></label>
        <label class="sx-line"><span id="sx-sense-label">鼠标灵敏度</span><input type="range" id="sx-sensitivity" min="2" max="25"></label>
        <div class="sx-line"><span>出生点</span><select id="sx-home" aria-label="出生点"></select></div>
        <div class="sx-actions"><button id="sx-resume">继续漫游</button><button id="sx-map">地图</button><button id="sx-reset">回到出生点</button></div>
      </section>
      <section class="sx-help"><h2>键鼠操作</h2><div>${help.map(([k,t])=>'<span><kbd>'+k+'</kbd>'+t+'</span>').join('')}</div></section>
    </div>
  </div>
  <div id="sx-message" role="status" hidden></div>`;
  document.body.appendChild(ui);
  const refs=Object.fromEntries(Array.from(ui.querySelectorAll('[id]'),e=>[e.id.slice(3),e]));
  return id=>refs[id];
}

function category(name) {
  if(/宿舍|公寓|学生村|寝室|学生楼|斋/.test(name))return '住宿';
  if(/餐|食堂|美食|超市|商店|咖啡/.test(name))return '餐饮';
  if(/体育|运动|球场|田径|操场|游泳|健身/.test(name))return '运动';
  if(/学院|教学|实验|教室|图书|讲堂|学术|研究|实训|工科|书院|学堂|报告厅|理科|文科|楼/.test(name))return '学习';
  return '地标';
}
// Search terms describe the same entrance. They do not create extra map points.
// The university's naming notice identifies 河西体育馆 as 马宝兴体育馆.
// https://www.usx.edu.cn/info/1138/55404.htm
const campusNames={
  'HX-GATE':'绍大 绍兴文理学院 绍兴文理 绍文理 文理学院 usx sxu 校门 大门 主入口 主校门 花坛 鲜花 盆花 河西门卫室 河西岗亭 非机动车入口 校名石 校训石 修德求真',
  'HX-STUDIO-1':'名家工作室 名家院落 书画室 湖畔院落','HX-LAKE':'黑天鹅 小天鹅 雏鹅 观鹅 湖边 shurenhu',
  'HX-FOOD':'河西餐厅 河西食堂 河西二楼 苏教服 美食城 咖啡 半份菜 食堂广场',
 'HX-D3':'河西宿舍 河西学生宿舍 河西生活区 河西公寓 河西寝室 宿舍区 传信桥西',
 'HX-HALL':'风则江讲堂 风则江报告厅 大讲堂 fengzejiang fzj',
  'HX-GYM':'马宝兴体育馆 马宝兴馆 mabaoxing mbx',
  'HX-GEO':'岩土中心 岩土中心大楼 岩土实验室 借小议大实验室 深部金属矿智能开采与装备全国重点实验室 土木工程学院 yantu yt',
  'HX-LIB':'图书楼 图书馆 自习室 library tsg',
  'HX-TC':'铁城会议中心 铁成报告厅 科学楼 tiecheng tckjg', 'HX-KX':'kejiao kjl',
  'HX-STAGE':'水院 水台 古戏台 水乡 社戏 埠头 木舟 戏台','HX-LG':'理工 lgl 理工楼大厅 理工楼穿堂 栾树 栾树道 林荫道','HX-ZL':'志廉 zll 志廉楼大厅 志廉楼沿河广场',
  'HX-TRACK':'田径场 运动场 风雨跑道 架空操场 篮球场 排球场',
  'HX-INT':'行政楼 新行政楼 行政大厅 办事大厅','HX-INT-2':'雷迪森维嘉 酒店 雷迪森 维嘉 国际交流 酒店入口','HX-OLD-1':'老行政楼 旧行政楼 马克思主义学院 马院',
  'HD-INT':'国际教育学院 青藤书院 国际教育组团 留学生公寓 国际学院','HD-QING-BALL':'青藤球场 河东篮球场 青藤书院 篮球 篮球架 国际教育学院运动场',
  'HD-OLD4':'月明音乐楼 音乐厅 月明 演播厅 琴房 河东音乐楼 音乐教室 练琴','HD-OLD1':'河东4号楼 河东四号楼 校史展览 校史馆','HD-ART':'12号楼 12幢 艺术楼 河东12号楼 河东十二号楼 河东艺术组团1号楼 越乔艺术楼 竹庭','HD-CHUANXIN':'河东 传信 桥梁',
  'NS-A6':'2号教学楼 教学楼 教室 二教 财贞楼 景岳路','NS-TRACK':'操场 运动场 跑步','NS-GYM':'南山体育馆 体育场 球场 篮球 网球 足球 看台 风雨跑道 架空层','NS-POOL':'游泳馆 游泳池 泳池 泳道 游泳 体育中心一楼',
  'NS-A2':'4号教学楼 教学楼 教室 四教 南山教学区 化工 实验室','NS-A1':'5号教学楼 教室 五教','NS-A3':'3号教学楼 三教 寅初路',
  'NS-HIGH':'6号综合楼 6号楼 商学院 综合楼A幢 综合楼B幢 综合楼C幢 景岳路','NS-D2':'水果 打印 奶茶 沿街店铺','NS-D5':'阳明广场 文印 打印 书店 理发 沿街店铺','NS-D6':'医务室','NS-W1':'西区 外院 外语学院 外国语学院 外语楼 外语实验教学中心 外语实验教学示范中心 八角楼 旧西区实验楼',
  'NS-W7':'南山报告厅 西区 报告厅 教师教育学院 教育与心理学院 录播教室 南山七号楼','NS-W2':'南山西区 教室 实验室',
  'NS-W10':'西区 弧形楼 弧形外廊','NS-W3':'西区 实验楼 图书馆南山分馆 南山图书馆 南山分馆 南山阅览室 南山自修室 南山书库 13号楼分馆','NS-W4':'西区 实验楼','NS-W5':'西区 实验楼',
  'NS-LABS-N':'南山西区实验楼 西区实验室 西区新楼 实验楼 生科组团',
  'NS-GATE':'1号楼 南山校门 校名石 大门 主入口 弧廊 修德求真',
  'NS-LAKE':'元培南路 阳明湖 郁金香 睡莲 花筏 垂柳 柳树 柳岸 栈道 木桥 亲水步道 湖面花海 花草',
  'HD-GATE':'雪松 针叶树 苏铁 绿岛 雕塑 河东大门',
  'NS-FOOD':'南山餐厅 学生餐厅 南山食堂 餐饮 就餐 悠然阁 蓝天美食城 食堂扶梯 食堂二楼 南山二层餐厅',
  'NS-RISE-A':'高层宿舍 高层公寓 新公寓 新宿舍 高楼 书院 二楼自习室 公寓自习室 11号楼 12号楼 13号楼 14号楼 11幢 12幢 13幢 14幢 十一幢 十二幢 十三幢 十四幢 公寓区球场 书院自习区 秀松书院 心理体验中心',
  'NS-WEN-1':'文澜 书院 宿舍 南侧小桥',
  'NS-POST':'岗亭 保安亭 保安室 门卫室 门岗 警卫室 进门口 门口岗亭 入口岗亭 行人闸机 道闸',
  'NS-WEST':'西门 西校门 常禧路 常禧路西门','NS-SIDE':'东门 侧门 加油站',
  'NS-BUS':'公交车站 公交站台 南山公交站 城南大道','HX-BUS':'公交车站 公交站台 河西公交站 城南大道',
  'CC-SHOPS':'沿街商铺 小店 小吃街 商店 南山路 西江桥 长城路口',
  'WY-LANG':'文渊路桥 风则江大桥 风泽江廊桥 文渊廊桥 步云 揽月 淳风 正则','WY-RD':'树人湖东 文渊路口','CN-STREET':'城南 街景 南山路口 斑马线',
  'HC-RD':'环城西路 文渊路口'
};
const searchTypes={住宿:'宿舍 学生宿舍 寝室 公寓 宿舍楼 宿舍区 学生公寓',学习:'教学楼 教室 学习',餐饮:'食堂 餐厅 吃饭 饭堂',运动:'运动 体育',地标:'地标',周边:'周边 街道 街景 校外'};
function placeWords(input){
  return input.normalize('NFKC').trim().toLowerCase()
    .replace(/^(?:绍兴文理学院|绍兴大学|绍大|绍文理|文理学院|usx)(?=.+)/,'')
    // Keep floor names out of the numbered building matcher.
    .replace(/(?:二|2)(?:楼|层)(?=\s*(?:自习|餐厅|食堂|美食|用餐))/g,' 上层 ')
    .replace(/(食堂|餐厅|公寓|宿舍)\s*(?:二|2)(?:楼|层)$/g,'$1 上层 ')
    .replace(/风泽江/g,'风则江').replace(/(?:屋顶|楼上|二层|2层)(?=跑道|平台|$)/g,'上层')
    .replace(/(河西|河东|南山)(?:校区)?/g,' $1 ')
    .replace(/(文澜(?:书院)?|仲申(?:书院)?)(?=\S)/g,'$1 ')
    .replace(/([一二三四五六七八九十\d]+)(?=\s*(?:寝室|宿舍|公寓|$))/g,'$1号')
    .replace(/(十[一二三四五六七八九]?|[一二三四五六七八九])(?=[号幢栋楼#])/g,n=>
      String((n.includes('十')?10:0)+'一二三四五六七八九'.indexOf(n.at(-1))+1))
    .replace(/(\d+)\s*(?:号楼|号|幢|栋|楼|#)/g,' $1号 ')
    .split(/[\s·，,、。]+/).filter(Boolean);
}
function placeText(p,deck) {
  const aliases=campusNames[p.id]||'',label=deck?.label||'';
  const plan=p.planYear&&p.planNumber?p.planNumber+'号':'';
  return [p.name+label,p.zone,p.type,searchTypes[p.type],aliases,plan,deck?'上层':''].join(' ').toLowerCase().replace(/(\d+号)/g,' $1 ');
}
// Arrive looking at an actual entrance rather than the nearest outline edge.
// Only use the geometry of the assembled scene. Surveyed map anchors remain unchanged.
function arrival(p,map,world){
  const byId=id=>map.buildings.find(o=>o.id===id)
  const fixed={
    'HX-HALL':[95.38,-175.89,108,-110,.106],
    'HX-STUDIO-1':[40.771,17.125,56,17.125,.063],
    'HX-LIB':[57,-176,36,-166,0.223],
    'HX-OLD-1':[152,-169,178,-169,0.2],
    'HX-VISIT':[-88,-8.92,-90.53,0.017,0.098],
    'HX-GEO-E':[-182.181,-303.928,-166.821,-311.235,0.3],
    'HX-D5':[-152,-537,-162.47,-542.44,0.197],
    'HX-D6':[-156.336,-531.78,-148.146,-524.741,0.224],
    'HX-D7':[-116.921,-496.7,-105.202,-495.312,0.206],
    'HX-D8':[-65.686,-533.367,-72.857,-541.444,0.224],
    'HX-D9':[-60.373,-536.973,-59.616,-527.398,0.251],
    'HX-TC':[254.35,-215.7,260.1,-230.6,.135],
    'HX-KX':[258.5,-224,256,-205.7,.227],
    'HX-LAKE':[20.65,-29.83,38,-43.71,-.069],
    'HX-LINK-W':[78,-270.7,78,-300,.106],
    'HX-STAGE':[108,-318.971,108,-308,-.031],
    'HX-ZL':[108,-376.094,108,-347,.119],
    'NS-GATE':[192.23,388.77,134.46,446.54,.07],
    'NS-POST':[176.35,372.9,173.75,384.33,.016],
    'NS-LAKE':[-47.62,572.5,-80,562,-.085],
    'NS-W1':[-226.85,405.441,-226.42,386.91,.119],
    'NS-W2':[-195.54,395.4,-181.9,411.85,0.167],
    'NS-W7':[-226.78,447.47,-228.3,462.44,0.229],
    'NS-W10':[-222.27,365,-243.6,352.7,0.169],
    'NS-W5':[-306.38,495.7,-318.4,510.8,0.163],
    'NS-W4':[-341.32,447.2,-322.55,460.1,0.191],
    'NS-W3':[-325.51,451.17,-307.8,435.4,0.168],
    'NS-LABS-N':[-405.56,375.72,-417.9,393.55,0.217],
    'NS-WEN-1':[-100.7,1047.28,-91.1,1062,0.175],
    'NS-A1':[46.47,357.2,65.8,340.2,0.172],
    'NS-A2':[69.72,401.21,55.7,390.9,0.156],
    'NS-A3':[50.34,452.62,53.35,432.45,0.179],
    'NS-HIGH':[122.42,537.56,141,533,.142],
    'NS-D1':[71.43,844.1,62.9,830.9,0.133],
    'NS-D2':[51.78,889.47,60.7,874.4,0.128],
    'NS-D3':[77.1,931.46,62.6,917.1,0.136],
    'NS-D4':[172.15,844.87,163.4,826.6,0.138],
    'NS-D5':[151.34,887.23,165.2,873.6,0.128],
    'NS-D6':[173.3,933,163,914.9,0.175],
    'NS-D7':[228.42,844.87,233.6,827.1,0.151],
    'NS-D8':[241.06,889.92,233.8,875.1,0.132],
    'NS-D9':[238.8,932,232.2,918.5,0.189],
    'NS-SERVICE':[-115.51,807.16,-109,792.1,0.161],
    'NS-WEN-2':[-111.07,1089.85,-106.2,1101.44,0.127],
    'NS-WEN-3':[-1.5,1077.29,4.91,1092.61,0.127],
    'NS-WEN-4':[0.06,1123.98,-7.63,1131.92,0.14],
    'NS-WEN-5':[-146.76,1147.16,-154.6,1153.94,0.176],
    'NS-TRACK':[59,593,97,666,.003],
    'NS-GYM':[128.5,590,131.56,606,.095],
    'NS-POOL':[153.171,675.147,153.674,682.612,.129],
    'NS-RISE-A':[109.112,994,72,991.16,.285],
    'NS-FOOD':[-9.22,902.47,-32.6,902.3,.142],
    'HD-ART':[379.09,-662.28,356.36,-662.28,.141],
    'HD-INT':[351,-526.73,344.78,-526.73,.192],
    'HD-QING-BALL':[398.48,-389.12,398.48,-367.46,.081],
    'HD-OLD4':[402.67,-644.232,402.67,-631.19,.248],
    'HD-D2':[209.13,-647.65,209.13,-659.09,.274],
    'HD-OLD1':[404.9,-689.472,404.9,-699.76,.156],
    'HX-TRACK':[-227,-362,-290,-368,.123]
  }
  if(fixed[p.id]){
    const [x,z,tx,tz,pitch]=fixed[p.id]
    const free=world.safe(x,z,p.id==='NS-POOL'?0:undefined)
    if(free&&hypot(free.x-x,free.z-z)<6)return {...p,...free,tx,tz,pitch}
  }
  if(['HX-GATE','HX-HALL','HX-LAKE','HX-LIB','HX-TRACK','HX-LG','HX-INT','HX-INT-2','NS-GATE','HD-GATE','HD-ART','NS-TRACK','NS-GYM','NS-LAKE','HX-STAGE'].includes(p.id))return p
  const b=byId(p.id)||map.buildings.find(o=>o.group===p.id&&o.porch)
  if(!b?.porch)return p
  const {x:tx,z:tz,a,d,h,w}=b.approach||b.porch
  const depth=clamp((b.floors||4)*2.2+5,12,24)
  let best=null,cost=Infinity
  for(const distance of [depth,depth+4,depth-3,depth+7,depth-6,9,7])for(const t of [0,.23,-.23,.47,-.47,.75,-.75,1,-1]){
    let x=tx+(Math.sin(a)+t*Math.cos(a))*distance,z=tz+(Math.cos(a)-t*Math.sin(a))*distance
    const y=world.ground(x,z,0)
    if(world.blocked(x,z,y,1.04)||y>.41)continue
    let exposed=true
    for(let l=1.5;l<distance;l+=.42){
      const u=tx+(x-tx)*l/distance,v=tz+(z-tz)*l/distance
      if(world.blocked(u,v,0,Math.min(.7,l*.33))){exposed=false;break}
    }
    if(!exposed)continue
    const L=hypot(x-tx,z-tz)
    let score=Math.abs(distance-depth)+Math.abs(t)*9.8+Math.min(50,hypot(p.x-x,p.z-z))*.026+(world.roadAt(x,z)?0:1.8)
    if(score>=cost)continue
    cost=score
    best={...p,x,z,y,tx,tz,pitch:clamp(Math.atan2(Math.max(1.3,h-.63),L-d*.45),.108,.36)}
  }
  return best||p
}
function makePlaces(map,world) {
  const places=[];
  function add(p,source) {
    if(!p?.name||!Number.isFinite(p.x+p.z))return;
    if(places.some(o=>o.name===p.name&&(source==='building'||distance(o,p)<12)))return;
    p=arrival(p,map,world);
    if(p.id==='HX-VISIT')p={...p,description:'访客中心在河西正门的玻璃门厅旁，入口设在短檐下。'};
    if(p.id==='HX-GEO-E')p={...p,description:'门口能看到实验室的名称。沿人行道可走到旁边的岩土楼。'};
    if(p.id==='HX-STUDIO-1')p={...p,description:'从石桥东边往里走，穿过两进院落。湖边的正房朝北，沿水能看见木格窗。'};
    if(p.id==='HX-OLD-1')p={...p,description:'正对河西图书馆。沿石墙两侧上楼，格栅后面是二楼平台。南楼是马克思主义学院。'};
    if(p.id==='HX-LIB')p={...p,description:'从南北两侧上楼，转身朝西就是二楼服务大厅。'};
    if(p.id==='HX-STAGE')p={...p,description:'沿两片水池中间的石板路上台。看台在河对岸，过桥后顺着石阶能走到埠头。'};
    if(p.id==='HX-LG')p={...p,description:'穿过两根黑柱中间的拱门，直走到石埠头。往西沿林荫道走，能看见栾树的花序和橙红色蒴果。'};
    if(p.id==='HX-ZL')p={...p,description:'从环岛往南穿过志廉楼。沿着月洞门可以去侧廊，向前直走便是戏台。'};
    if(p.id==='HX-HALL')p={...p,description:'沿草坡两边的台阶上二楼，穿过木质环廊就到主会场。湖边还有两个一楼入口。'};
    if(p.id==='HD-OLD4')p={...p,description:'艺术楼东侧草坪边，从北面的玻璃门厅进去，可到小演奏厅。'};
    if(p.id==='HD-GATE')p={...p,description:'环城西路一侧。穿过校门，两条车道绕过种着雪松的绿岛，往西通向越乔艺术楼。'};
    if(p.id==='HX-LAKE')p={...p,description:'从湖畔景石往水面看，能看到黑天鹅带着雏鹅。沿西岸步道可以去图书馆。'};
    const safe=world.safe(p.x,p.z,p.y);if(!safe)return;
    const zone=p.zone||map.zones?.find(z=>inside(z.poly,safe.x,safe.z))?.name||'';
    const type=({dorm:'住宿',canteen:'餐饮',sports:'运动',academic:'学习',library:'学习',lab:'学习',street:'周边'})[p.type]||category(p.name);
    places.push({...p,...safe,type,zone,source});
  }
  for(const p of map.places||[]) add(p,'place');
  for(const b of map.buildings) {
    if(!b.name||b.name.length>38||/未定|未知|^附房|^民房|^周边|^建筑[0-9]|^背景|^校外|^配楼|^附属|^无名/.test(b.name))continue;
    if(places.some(o=>o.name===b.name))continue;
    const [a,c,d,e]=extent(b.poly),tx=(a+d)*.5,tz=(c+e)*.5;
    let best,dist=Infinity;
    for(const o of world.roads){
      const t=nearestOn(o.e,tx,tz),x=o.e.x+t*o.e.dx,z=o.e.z+t*o.e.dz;
      const length=hypot(tx-x,tz-z);
      if(length<dist&&!world.blocked(x,z,world.ground(x,z))){best={x,z};dist=length}
    }
    if(best && dist<Math.max(65,hypot(d-a,e-c)*.8))add({id:b.id,name:b.name,...best,tx,tz},'building');
  }
  return places;
}

// The navigation point is a safe road position. A location label follows the actual
// footprint, so a walker under the gate is still at the gate, not a nearby entrance.
function makeLandmarkIndex(map,places) {
  const cells=new Buckets();
  const features=[...map.buildings,...map.fields,...map.water];
  for(const p of places) {
    for(const b of features) {
      if(b.invisible||!b.poly?.length)continue;
      if(!(p.id&&(b.id===p.id||b.group===p.id)||b.name===p.name))continue;
      const g=polygon(b.poly);
      cells.add({p,g},g.bounds,34);
    }
    for(const r of map.roads)if(r.type==='bridge'&&p.id&&r.id===p.id){
      for(const e of lines(r.points,false)){
        cells.add({p,e},extent([[e.x,e.z],[e.x+e.dx,e.z+e.dz]]),24);
      }
    }
  }
  return player=>{
    const {x,z}=player;
    let best=null,d=Infinity;
    for(const p of places) {
      const dist=distance(player,p);
      const penalty=p.source==='building'?Math.min(14,dist*.63):0;
      if(dist+penalty<d){best=p;d=dist+penalty}
    }
    if(d<.5)return {p:best,d};
    for(const {p,g,e} of cells.at(x,z)||[]){
      let dist=Infinity;
      if(e)dist=Math.sqrt(dist2(e,x,z));
      else if(inside(g.poly,x,z))dist=0;
      else{
        for(const edge of g.edges)dist=Math.min(dist,dist2(edge,x,z));
        dist=Math.sqrt(dist);
      }
      if(dist<d){best=p;d=dist}
    }
    return {p:best,d};
  };
}

function upperEntrances(places,world) {
  const upper=new Map();
  for(const b of world.elevated){
    if(b.access.localFloor)continue;
    const p=places.find(o=>o.id===b.id);
    if(!p)continue;
    const [x,z]=b.access.rampExit,y=world.ground(x,z,b.access.roof);
    if(world.blocked(x,z,y)||Math.abs(y-b.access.roof)>.5)continue;
    const label=b.access.label||(b.id==='NS-FOOD'?'二楼餐厅':b.id==='HX-TRACK'?'上层跑道':'上层平台');
    upper.set(p,{...p,parent:p,x,z,y,tx:b.access.lookAt?.[0]??b.x??p.tx,tz:b.access.lookAt?.[1]??b.z??p.tz,pitch:b.access.pitch??(b.id==='NS-FOOD'?.131:-.057),
      name:p.name+' · '+label,label,
      description:b.access.description||(b.id==='NS-FOOD'?'由南侧楼梯或扶梯上楼，穿过玻璃门进入就餐区。北边外廊通往广场的转角楼梯。':b.id==='HX-TRACK'?'从地面入口沿折返坡道上行，可到达屋顶跑道。':'沿东侧坡道上行，可到达球场旁的平台。')});
  }
  return upper;
}


export function createControls({
  scene,camera,renderer,map,projection=null,character=null,shoeLevel=null,ambience=null,obstacles=[],spawn,blocksStep=null,ground=()=>0,weather=()=>0,
  setWeather=()=>{},setQuality=()=>{},toggleNight=()=>{},night=()=>weather()===2,
  cycle=()=>false,setCycle=()=>{}
}) {
  const canvas=renderer.domElement,$=makeUI(),keys=new Set(),player=new THREE.Vector3();
  const conveyors=map.buildings.flatMap(b=>b.conveyor?[b.conveyor]:[]);
  const world=makeWorld(map,obstacles,ground),avatar=character||makeAvatar(scene),field=ambience?.(world),audio=makeAudio(world,field);
  const places=makePlaces(map,world),atlas=makeAtlas(map,places);
  const upper=upperEntrances(places,world),destinations=[...places,...upper.values()];
  const searchable=new Map(places.map(p=>[p,placeText(p,upper.get(p))]));
  const locate=makeLandmarkIndex(map,places);
  const [x0,z0,x1,z1]=map.bounds;
  const fallback=spawn||places[0]||{x:(x0+x1)*.5,z:(z0+z1)*.5,yaw:0};
  const signature=JSON.stringify(map.bounds)+'/'+map.buildings.length;
  let extension=null,arm=1,roofWalk=false;
  const foot=(x,z,y)=>roofWalk&&extension?extension.world.floor(x,z,y):world.ground(x,z,y);
  let yaw=0,pitch=0,roll=0,third=false,flying=false,photo=false,hidden=false,menu='',drag=null;
  let pendingPhoto=null,oldCamera=null,tracked=null,selected=null,categoryFilter='全部',visiblePlaces=places;
  let routeData=null,guide=null,navigation=null,routeCooldown=0,routeAttempt=0;
  const travel={reset:0,view:0,angle:0,distance:0,moving:false,aim:false}
  let heading=null,runBlend=0,leap=0,actorClock=0,strideBlend=0;
  let crouch=0,onFloor=true,vy=0,vx=0,vz=0,eyeHeight=1.7,phase=0,gait=0,weight=0,vertical=0;
  let stale=0,blockedFor=0,stuckX=0,stuckZ=0,lastSafe=null;
  let hint=8,zoomDrag=null,frame=0,toaster=0,saveTimer=0,radarTimer=0,statusTimer=0,looked=false;
  let touch=window.matchMedia('(pointer:coarse)').matches;
  const pad={x:0,z:0,fast:false,look:null,stick:null,lift:null,low:null};
  let quality=touch?0:(globalThis.navigator?.deviceMemory||8)<6?1:2,volume=28,sensitivity=11,home=-1;
  const initialFov=camera.fov;
  const nearCam=new THREE.Vector3(),goalCam=new THREE.Vector3();
  let saved={};
  try {saved=JSON.parse(localStorage.getItem(STORAGE)||'{}')||{}} catch {}
  // Both earlier campus layouts used this same local projection. Recheck
  // the saved spot against the new collision map in teleport() below.
  if(saved.mark!==signature){
    if(!['[-570,-866,670,1035]/100','[-570,-866,670,1160]/110'].includes(saved.mark))saved={};
    else if(saved.home==='南山西区实验楼')saved.home='南山9号楼';
    else if(saved.home==='科学楼')saved.home='科教楼';
  }
  if(Number.isFinite(saved.sensitivity))sensitivity=clamp(saved.sensitivity,2,25);
  if(Number.isFinite(saved.volume))volume=clamp(saved.volume,0,100);
  if(saved.home!=null)home=destinations.findIndex(p=>p.name===saved.home);
  if([0,1,2,3].includes(saved.quality))quality=saved.quality;
  if(quality!==1) setQuality(quality);
  if([0,1,2,3,4].includes(saved.weather)&&saved.weather!==weather())setWeather(saved.weather);
  if(typeof saved.night==='boolean'&&saved.night!==night()) toggleNight();
  if(typeof saved.cycle==='boolean'&&saved.cycle!==cycle())setCycle(saved.cycle);
  audio.setVolume(volume*.01);
  // Entering a row is a camera action. The walking body stays safely in the
  // aisle and resumes there with exactly its old view, also after a reload.
  let screening=null;
  const canSit=()=>!photo&&!flying&&onFloor&&projection?.nearby(player);
  function stand(failed=false){
    if(!screening)return;
    projection.stop();
    const before=screening;screening=null;
    resetMotion();camera.fov=before.fov;camera.updateProjectionMatrix();
    setView(before.yaw,before.pitch);
    toaster=0;placeCamera(0);hud();updateStatus();
    if(failed)toast('影片没有打开，已回到过道。');
  }
  function takeSeat(){
    if(screening){stand();return}
    if(!canSit())return;
    const seat=projection.watch(player,volume,stand);
    if(!seat)return;
    extension?.equipment?.stow();
    extension?.clearInput?.();
    screening={yaw,pitch,fov:camera.fov};
    resetMotion();hint=0;
    setView(seat.yaw,seat.pitch);placeCamera(0);hud();
    $('touch-screen').textContent='暂停';
    if(!touch)toast('空格 暂停　 E 离座',3.7);
  }
  function save() {
    if(frame===0)return;
    const p=extension?.savePosition?.()??((photo&&oldCamera&&!oldCamera.flying)?oldCamera.player:(flying?lastSafe:player));
    if(!p||!Number.isFinite(p.x+p.z))return;
    const data={mark:signature,x:p.x,z:p.z,y:p.y,
      yaw:photo?oldCamera.yaw:screening?.yaw??yaw,pitch:photo?oldCamera.pitch:screening?.pitch??pitch,quality,volume,sensitivity,
      home:destinations[home]?.name||null,weather:weather(),cycle:cycle(),night:night()};
    try {localStorage.setItem(STORAGE,JSON.stringify(data))}catch{}
  }
  function toast(text,seconds=2.3) {
    $('message').textContent=text;$('message').hidden=hidden&&!menu;toaster=seconds;
  }
  function locked() {return document.pointerLockElement===canvas}
  function unlock(){if(locked())document.exitPointerLock?.()}
  function lock() {
    if(menu||locked()||touch)return;
    try {canvas.requestPointerLock?.()?.catch?.(()=>{})} catch {}
  }
  function toggleWeather(index) {
    if(cycle())setCycle(false);
    setWeather(index);refreshSettings();updateStatus();save();
  }
  function toggleTime(){
    if(cycle())setCycle(false);
    toggleNight();refreshSettings();updateStatus();save();
  }
  function setView(y,p=0) {
    if(Number.isFinite(y))yaw=mod(y+PI,2*PI)-PI;
    if(Number.isFinite(p))pitch=clamp(p,-1.53,1.53);
    camera.rotation.set(pitch,yaw,roll,'YXZ');
  }
  function nearest() {
    const near=locate(player),roof=upper.get(near.p);
    if(roof&&player.y>roof.y-.5&&player.y<roof.y+1.5)return {p:roof,d:near.d};
    return near;
  }
  function hud() {
    $('hud').hidden=!!menu||hidden||photo||!!screening;
    $('photo').hidden=!!menu||hidden||!photo;
    $('pause').hidden=menu!=='pause';$('atlas').hidden=menu!=='map';
    $('message').hidden=toaster<=0||(!menu&&hidden);
    $('hint').hidden=hint<=0;
    padStatus();
    if(guide) guide.mesh.visible=!menu&&!hidden&&!photo&&!screening;
    radarTimer=0;statusTimer=0;
  }
  function updateStatus() {
    const {p,d}=nearest();
    const zone=map.zones?.find(z=>inside(z.poly,player.x,player.z))?.name;
    const campus=zone||p?.zone||'绍兴大学';
    if($('zone').textContent!==campus)$('zone').textContent=campus;
    const cinema=canSit(),place=cinema?'风则江大讲堂 · 主会场':(p&&d<80)?p.name:'';
    if($('near').textContent!==place)$('near').textContent=place;
    const wx=weather(),fn=['sun','dusk','rain','snow','cloud'][wx]||'sun';
    const conditions=night()?['晴夜','夜色','雨夜','雪夜','阴夜']:['晴','黄昏','雨','雪','阴天'];
    const condition=conditions[wx]||'晴';
    if($('weather').textContent!==condition)$('weather').innerHTML=icon(night()&&wx<2?'moon':fn)+'<span>'+condition+'</span>';
    $('camera').textContent=flying?'航拍  '+Math.round(player.y)+' m':third?'第三人称':'';
    if(cinema&&hint>0){hint=0;$('hint').hidden=true}
    $('focus').hidden=!(cinema||p&&d<12&&!flying&&!routeData&&hint<=0);
    $('focus').firstElementChild.textContent=cinema?'E':'F';
    if(touch)padStatus();
    const action=cinema?'入座观影':'地点详情';
    const label=cinema?action:action+' · '+(p?.name||'');
    if($('focus-name').textContent!==action)$('focus-name').textContent=action;
    if($('focus').ariaLabel!==label)$('focus').ariaLabel=label;
    $('lens').textContent=Math.round(camera.getFocalLength())+' mm　 '+Math.round(player.y+eyeHeight)+' m';
  }
  function resetMotion() {
    releasePad();keys.clear();vx=vy=vz=vertical=weight=crouch=0;onFloor=true;phase=gait=0;audio.reset();
    heading=null;runBlend=leap=strideBlend=0;solePoint=null;
    travel.reset++;travel.distance=0;travel.moving=false;
    blockedFor=stale=0;drag=null;
  }
  function teleport(x,z,look) {
    extension?.beforeTeleport?.();
    roofWalk=!!look?.roof;
    if(screening)stand();
    if(photo)leavePhoto();
    const target=roofWalk&&Number.isFinite(look?.y)?{x,z,y:look.y}:world.safe(x,z,look?.y);
    if(!target){toast('附近没有可用的落脚点');return false}
    resetMotion();flying=false;eyeHeight=1.7;toaster=0;$('message').hidden=true;
    player.set(target.x,target.y,target.z);
    if(Number.isFinite(look?.tx+look?.tz)){
      const elevations={'HX-HALL':.398,'HX-LIB':.147,'HX-TRACK':.105,'HX-GATE':.106,'NS-GATE':.116,
        'HX-LG':.174,'HX-INT':.171,'HX-INT-2':.139,'HX-ZL':.168,'NS-HIGH':.233,'HD-ART':.16,'HX-GYM':.196,'HX-GEO':.222,'NS-BUS':.044,'HX-BUS':.041,'CN-STREET':.046,'NS-WEST':.03};
      const tilt=look.pitch??elevations[look.id]??((look.type==='学习'||look.type==='住宿') ? .109 : .018);
      setView(bearing(player,{x:look.tx,z:look.tz}),tilt);
    } else if(Number.isFinite(look?.yaw)) setView(look.yaw,look.pitch??0);
    else setView(yaw,0);
    lastSafe=player.clone();
    stuckX=player.x;stuckZ=player.z;
    placeCamera(0);updateStatus();radarTimer=0;save();
    return true;
  }
  function returnHome() {
    const p=destinations[home]||fallback;
    stopRoute();teleport(p.x,p.z,p);
  }
  function land() {
    const perch=extension?.world.roofLanding(player.x,player.z,player.y+1.55,extension.body.height,extension.body.radius);
    if(perch){
      teleport(perch.x,perch.z,{yaw,pitch:clamp(pitch,-.2,.3),y:perch.y,roof:true});return
    }
    const target=world.safe(player.x,player.z)||lastSafe||fallback;
    teleport(target.x,target.z,{yaw,pitch:clamp(pitch,-.2,.3),y:target.y});
  }
  function toggleFly() {
    extension?.equipment?.stow();
    if(photo)return;
    extension?.clearInput?.();
    if(flying)land();
    else{resetMotion();flying=true;player.y+=2;pitch=Math.min(pitch,-.15)}
    updateStatus();toast(flying?(touch?'航拍 · 长按箭头升降':'航拍　空格上升　Ctrl 下降　Shift 加速'):'已返回地面',2.8);
  }
  function enterPhoto() {
    extension?.clearInput?.();
    extension?.equipment?.stow();
    oldCamera={player:player.clone(),yaw,pitch,third,flying,fov:camera.fov,eyeHeight};
    player.copy(camera.position);player.y-=1.7;
    resetMotion();eyeHeight=1.7;photo=flying=true;third=false;roll=0;
    avatar.root.visible=false;
    $('grid').hidden=true;$('touch-grid').classList.remove('held');toaster=0;hud();updateStatus();
  }
  function leavePhoto() {
    if(!oldCamera)return;
    resetMotion();player.copy(oldCamera.player);flying=oldCamera.flying;third=oldCamera.third;
    photo=false;roll=0;eyeHeight=oldCamera.eyeHeight;
    camera.fov=oldCamera.fov;camera.updateProjectionMatrix();
    setView(oldCamera.yaw,oldCamera.pitch);oldCamera=null;
    placeCamera(0);hud();updateStatus();
  }
  function shutter() {
    if(pendingPhoto)return;
    pendingPhoto=true;
    try{
      if(renderer.drawCampus)renderer.drawCampus();else renderer.render(scene,camera);
      canvas.toBlob(blob=>{
        pendingPhoto=null;
        if(!blob){toast('照片导出失败');return}
        const url=URL.createObjectURL(blob),a=document.createElement('a');
        a.href=url;a.download='绍兴大学_'+new Date().toISOString().replace(/[T:.]/g,'-').slice(0,23)+'.png';
        a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
        toast('已导出照片');
      },'image/png');
    }catch{pendingPhoto=null;toast('照片导出失败')}
  }
  function refreshSettings(){
    for(const b of $('quality').children)b.classList.toggle('chosen',+b.dataset.level===quality);
    for(const b of $('wx').children)b.classList.toggle('chosen',+b.dataset.wx===weather());
    $('night').textContent=night()?'夜间':'日间';
    $('cycle').textContent=cycle()?'自动循环 · 开':'自动循环 · 关';
    $('cycle').classList.toggle('chosen',cycle());
    $('volume').value=volume;$('sensitivity').value=sensitivity;
    $('home').value=home;
  }
  function openMenu(mode,focus) {
    if(screening){if(mode==='map')stand();else projection.suspend(true)}
    resetMotion();menu=mode;toaster=0;unlock();hud();save();extension?.pause?.(true,mode);
    if(mode==='pause'){refreshSettings();$('resume').focus({preventScroll:true})}
    if(mode==='map'){
      atlas.reset();categoryFilter='全部';$('query').value='';
      selected=focus||routeData?.target||null;
      if(focus)atlas.focus(focus);
      updateList();drawFull();
    }
  }
  function resume(capture=true) {
    document.activeElement?.blur?.();menu='';hud();resetMotion();
    if(screening)projection.suspend(false);
    extension?.pause?.(false,'');
    if(capture)lock();
  }
  function drawFull() {
    if(menu==='map')atlas.draw($('full'),false,player,yaw,routeData?.remaining,selected,visiblePlaces);
  }
  function updateChoice(){
    $('choice').hidden=!selected;
    $('end').hidden=!routeData;
    if(selected){
      $('title').textContent=(selected.parent||selected).name;
      // The contact sheet comes from each arrival's actual camera, in the
      // same order as destinations. No scene teleports during search.
      const n=destinations.indexOf(selected),preview=$('arrival');
      preview.hidden=n<0||destinations.length!==85;
      if(!preview.hidden){
        preview.style.backgroundPosition=((n%10)*100/9)+'% '+(Math.floor(n/10)*100/8)+'%';
        preview.setAttribute('aria-label',selected.name+' · 到达视角');
        preview.dataset.view=String(n);
      }
      const name=selected.id==='HX-GYM'?'马宝兴体育馆 · ':'';
      $('subtitle').textContent=name+(selected.zone?selected.zone+' · ':'')+'直线约 '+metres(distance(player,selected));
      $('description').hidden=!selected.description;
      $('description').textContent=selected.description||'';
      const deck=upper.get(selected.parent||selected);
      $('floor').hidden=!deck;
      if(deck){
        $('lower').classList.toggle('chosen',!selected.parent);
        $('upper').classList.toggle('chosen',!!selected.parent);
        $('upper').textContent=deck.label;
        $('lower').textContent=deck.id==='NS-RISE-A'?'公寓广场':deck.id==='HX-HALL'?'北坡广场':deck.id==='NS-FOOD'?'一楼广场':'地面入口';
      }
      $('favorite').textContent=destinations[home]===selected?'当前出生点':'设为出生点';
      $('favorite').disabled=destinations[home]===selected;
    }
  }
  function syncResult(button) {
    const p=places[+button.dataset.id];
    if(!p)return;
    const chosen=(selected?.parent||selected)===p;
    button.classList.toggle('chosen',chosen);
    button.lastElementChild.textContent=metres(distance(player,chosen?selected:p));
  }
  function choose(p,focus=true) {
    selected=p;
    if(touch)$('query').blur();
    if(focus)atlas.focus(p,p.id==='NS-POST'?6.2:p.type==='周边'?3.5:2.15);
    for(const button of $('results').children)syncResult(button);
    updateChoice();drawFull();
  }
  function updateList() {
    const query=placeWords($('query').value);
    visiblePlaces=places.filter(p=>{
      if(categoryFilter!=='全部'&&categoryFilter!==p.type)return false;
      const text=searchable.get(p);
      return query.every(word=>text.includes(/^\d+号$/.test(word)?' '+word+' ':word));
    });
    if(query.length&&visiblePlaces.length>1){
      const exact=visiblePlaces.filter(p=>placeWords(p.name).join('')===query.join(''));
      if(exact.length)visiblePlaces=exact;
      // A plain guardhouse query refers to the dedicated map point. Keep
      // qualified matches such as 河西门卫 and 南山岗亭 in their own zone.
      else if(/^(门卫室?|岗亭|保安室?|保安亭)$/.test(query.join(''))&&visiblePlaces.some(p=>p.id==='NS-POST'))
        visiblePlaces=visiblePlaces.filter(p=>p.id==='NS-POST');
      else if(query.join('')==='文澜')visiblePlaces=visiblePlaces.filter(p=>p.id==='NS-WEN-1');
      else if(query.some(s=>/^\d+号$/.test(s))){
        // 2024 residence numbers share digits with separate academic buildings.
        // An unqualified teaching-block match takes precedence over old numbers.
        const current=visiblePlaces.filter(p=>!p.planYear);
        if(current.length)visiblePlaces=current;
      }
    }
    if(selected&&!visiblePlaces.includes(selected.parent||selected))selected=null;
    const resultFor=p=>{
      const deck=upper.get(p);
      return deck&&query.some(word=>word==='上层'||deck.label.includes(word)||word.includes(deck.label)||deck.id==='NS-RISE-A'&&/自习/.test(word)||deck.id==='NS-FOOD'&&/蓝天|二楼|二层/.test(word))?deck:p;
    };
    if(query.length&&visiblePlaces.length===1){
      selected=resultFor(visiblePlaces[0]);
      atlas.focus(selected,selected.id==='NS-POST'?6.2:selected.type==='周边'?3.5:2.15);
    }
    const root=$('results');root.replaceChildren();
    for(const p of visiblePlaces) {
      const b=document.createElement('button'),name=document.createElement('span'),dist=document.createElement('small');
      name.textContent=p.name;b.append(name,dist);
      b.dataset.id=places.indexOf(p);syncResult(b);
      b.onclick=()=>choose(selected?.parent===p?selected:resultFor(p));root.append(b);
    }
    if(!visiblePlaces.length){
      const t=document.createElement('p');t.textContent=query.some(q=>q.includes('秀松'))?'秀松书院的现行楼号还有待核对。':'未找到匹配地点';root.append(t);
    }
    for(const b of $('categories').children)b.classList.toggle('chosen',b.textContent===categoryFilter);
    updateChoice();drawFull();
  }
  function route(start,target){
    const street=(a,b)=>{navigation??=makeNavigation(world);return navigation.route(a,b)};
    return extension?.inside?extension.inside.route(start,target,street):street(start,target);
  }
  function stopRoute() {
    guide?.dispose();guide=null;routeData=null;
    $('nav').hidden=true;$('end').hidden=true;routeCooldown=0;radarTimer=0;routeAttempt++;
  }
  function installRoute(path,target) {
    stopRoute();
    if(path.length<2||(distance(player,target)<(target.room?.84:3)&&Math.abs(player.y-target.y)<(target.room?.45:1.7))){toast('已到达 '+target.name);return}
    routeData={path,target,remaining:path};
    guide=drawRoute(scene,path,foot);
    $('destination').textContent=target.name;$('nav').hidden=false;hud();
    updateRoute();
  }
  function plan() {
    if(!selected)return;
    const target=selected,request=++routeAttempt;
    if(photo)leavePhoto();
    if(flying)land();
    $('plan').disabled=true;toast('正在查找步行路线',1);
    setTimeout(()=>{
      $('plan').disabled=false;
      if(request!==routeAttempt||menu!=='map')return;
      const path=route(player,target);
      if(!path){toast('此处暂未找到步行路线，可以传送至目的地',3.5);return}
      toaster=0;resume(false);installRoute(path,target);
    },25);
  }
  function updateRoute() {
    if(!routeData||photo||flying)return;
    const r=routeData;
    if(distance(player,r.target)<(r.target.room?.94:3.2)&&Math.abs(player.y-r.target.y)<(r.target.room?.49:1.7)){toast('已到达 '+r.target.name);stopRoute();return}
    let best=Infinity,k=1;
    for(let i=1;i<r.path.length;i++) {
      const a=r.path[i-1],b=r.path[i],e=makeEdge([a.x,a.z],[b.x,b.z]);
      const t=nearestOn(e,player.x,player.z);
      const d=dist2(e,player.x,player.z)+(player.y-a.y-t*(b.y-a.y))**2;
      if(d<=best){best=d;k=i}
    }
    if(best>7*7&&routeCooldown<=0){
      const path=route(player,r.target);routeCooldown=4;
      if(path){installRoute(path,r.target);return}
    }
    while(k<r.path.length-1&&distance(player,r.path[k])<2&&Math.abs(player.y-r.path[k].y)<1.7)k++;
    r.remaining=r.path.slice(k);
    let total=0,start=player;
    for(const p of r.remaining){total+=distance(start,p);start=p}
    $('leg').textContent='约 '+metres(total);
    $('heading').style.transform='rotate('+(yaw-bearing(player,r.remaining[0]))+'rad)';
  }
  function setHome(index) {
    home=clamp(index,-1,destinations.length-1);save();refreshSettings();updateChoice();toast('已设置出生点');
  }


  function bindUI() {
    const source=map.meta?.attribution||'© OpenStreetMap contributors (ODbL 1.0)';
    const osm=source.match(/© OpenStreetMap contributors(?: \(ODbL 1\.0\))?/i);
    if(osm){
      const link=document.createElement('a');
      link.href='https://www.openstreetmap.org/copyright';link.rel='noreferrer';link.target='_blank';
      link.textContent=osm[0];
      $('attribution').append(source.slice(0,osm.index),link,source.slice(osm.index+osm[0].length));
    } else $('attribution').textContent=source;
    $('mini-open').onclick=() => openMenu('map');
    $('return').onclick=$('back').onclick=$('resume').onclick=()=>resume();
    $('reset').onclick=()=>{returnHome();resume()};
    $('map').onclick=()=>openMenu('map');
    $('cycle').onclick=()=>{setCycle(!cycle());refreshSettings();save()};
    $('night').onclick=toggleTime;
    for(const b of $('quality').children)b.onclick=()=>{
      quality=+b.dataset.level;setQuality(quality);refreshSettings();save();
    };
    for(const b of $('wx').children)b.onclick=()=>toggleWeather(+b.dataset.wx);
    $('volume').oninput=e=>{volume=+e.target.value;projection?.volume(volume);audio.setVolume(volume*.01);audio.wake();save()};
    $('sensitivity').oninput=e=>{sensitivity=+e.target.value;save()};
    $('home').append(new Option('默认起点','-1'));
    destinations.forEach((p,i)=>$('home').append(new Option(p.name,String(i))));
    $('home').onchange=e=>setHome(+e.target.value);
    for(const name of ['全部','地标','学习','餐饮','住宿','运动','周边']){
      if(name!=='全部'&&!places.some(p=>p.type===name))continue;
      const b=document.createElement('button');b.textContent=name;
      b.onclick=()=>{categoryFilter=name;$('query').value='';atlas.reset();updateList()};
      $('categories').append(b);
    }
    $('query').oninput=()=>{if($('query').value.trim())categoryFilter='全部';atlas.reset();updateList()};
    $('query').onkeydown=e=>{
      if(e.code==='Enter'&&!e.isComposing&&visiblePlaces.length)$('results').firstElementChild.click();
    };
    $('lower').onclick=()=>choose(selected.parent||selected);
    $('upper').onclick=()=>choose(upper.get(selected.parent||selected));
    $('favorite').onclick=()=>setHome(destinations.indexOf(selected));
    $('plan').onclick=plan;
    $('visit').onclick=()=>{
      if(!selected)return;
      stopRoute();
      if(teleport(selected.x,selected.z,selected)){
        resume();
        if($('near').textContent!==selected.name)toast(selected.name);
      }
    };
    $('end').onclick=()=>{stopRoute();drawFull()};
    $('plus').onclick=()=>{atlas.scale(1.43);drawFull()};
    $('minus').onclick=()=>{atlas.scale(.7);drawFull()};
    $('locate').onclick=()=>{atlas.focus(player);drawFull()};
    $('all').onclick=()=>{atlas.reset();drawFull()};
    const atlasCanvas=$('full');
    atlasCanvas.onwheel=e=>{
      e.preventDefault();atlas.zoomAt(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY);drawFull();
    };
    const fingers=new Map();
    const centre=()=>{
      const [a,b]=fingers.values();
      return !a?null:!b?{...a,span:0}:
        {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:hypot(b.x-a.x,b.y-a.y)};
    };
    atlasCanvas.onpointerdown=e=>{
      if(e.button!==0||fingers.size===2)return;
      atlasCanvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,{x:e.offsetX,y:e.offsetY});
      zoomDrag={...centre(),d:fingers.size>1?Infinity:0};
    };
    atlasCanvas.onpointermove=e=>{
      if(!zoomDrag){
        const p=atlas.hit(e.offsetX,e.offsetY);
        atlasCanvas.title=p?.name||'';atlasCanvas.style.cursor=p?'pointer':'grab';
        return;
      }
      if(!fingers.has(e.pointerId))return;
      fingers.set(e.pointerId,{x:e.offsetX,y:e.offsetY});
      const p=centre(),dx=p.x-zoomDrag.x,dy=p.y-zoomDrag.y;
      if(p.span>6&&zoomDrag.span>6)atlas.zoomAt(p.span/zoomDrag.span,zoomDrag.x,zoomDrag.y);
      atlas.pan(dx,dy);
      zoomDrag={...p,d:zoomDrag.d+hypot(dx,dy)};
      drawFull();
    };
    const finishDrag=e=>{
      if(!fingers.delete(e.pointerId))return;
      if(zoomDrag&&zoomDrag.d<5&&e.type==='pointerup'){
        const p=atlas.hit(e.offsetX,e.offsetY);
        if(p)choose(p,false);
      }
      zoomDrag=fingers.size?{...centre(),d:Infinity}:null;
    };
    atlasCanvas.onpointerup=atlasCanvas.onpointercancel=atlasCanvas.onlostpointercapture=finishDrag;
    window.addEventListener('resize',()=>{radarTimer=0;drawFull()});
  }
  function releasePad() {
    pad.x=pad.z=0;pad.fast=false;
    pad.look=pad.stick=pad.lift=pad.low=null;
    $('thumb').style.transform='';
    $('stick').classList.remove('engaged');
    $('touch-jump').classList.remove('held');$('touch-duck').classList.remove('held');
  }
  function viewSpeed() {return sensitivity*.000185*(photo?camera.fov/initialFov:1)}
  function jump() {if(!extension?.explore?.active&&!flying&&onFloor){vy=4.85;onFloor=false}}
  function changeView(){
    if(!photo){third=!third;if(flying)land();updateStatus()}
  }
  function focal(d){
    camera.fov=clamp(camera.fov+d,14,102);
    camera.updateProjectionMatrix();updateStatus()
  }
  function pauseFilm(){
    const paused=projection.toggle();
    $('touch-screen').textContent=paused?'继续':'暂停';
    if(!touch)toast(paused?'已暂停　 空格 继续':'继续播放',1.6)
  }
  function padStatus(){
    $('pad').hidden=!touch||!!menu||hidden;
    if(!touch)return;
    $('touch-views').hidden=photo||!!screening;
    $('touch-sit').hidden=!screening;
    $('touch-lens').hidden=!photo;
    $('touch-move').hidden=!!screening;
    $('touch-shot').hidden=!photo;
    $('touch-fly').classList.toggle('held',flying);
    $('touch-view').classList.toggle('held',third&&!flying);
    const label=(k,text)=>{if($(k).getAttribute('aria-label')!==text)$(k).setAttribute('aria-label',text)};
    label('touch-fly',flying?'落地':'航拍');
    const ow=extension?.explore;
    label('touch-duck',ow?.swimming.active?'潜水':ow?.boat.active?'停船':flying?'下降':'下蹲');
    label('touch-jump',ow?.swimming.active?'上浮':ow?.boat.active?'跳入水中':ow?.climbing.active?'跳下':flying?'上升':'跳跃');
  }
  function bindPad(){
    const ui=$('pad').parentElement,mode=b=>{
      touch=b;ui.classList.toggle('coarse',b);
      $('sense-label').textContent=b?'转向灵敏度':'鼠标灵敏度';
      if(!b)releasePad();
      hud();
    };
    mode(touch);
    // Touchscreens on laptops can alternate between mouse and touch.
    // Pointer capture keeps the two thumbs independent at the screen edge.
    document.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'){
        if(!touch){mode(true);drag=null;unlock()}
        if(!menu){audio.wake();hint=Math.min(hint,2.4)}
      }else if(touch&&e.pointerType==='mouse'&&e.target===canvas)mode(false)
    },true);
    const end=(el,fn)=>{
      for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,fn)
    };
    canvas.addEventListener('pointerdown',e=>{
      if(menu||e.pointerType!=='touch'||pad.look)return;
      e.preventDefault();
      if(hidden){hidden=false;hud()}
      pad.look={id:e.pointerId,x:e.clientX,y:e.clientY};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      const p=pad.look;
      if(!p||p.id!==e.pointerId||menu)return;
      const factor=viewSpeed()*clamp(1300/Math.min(innerWidth,innerHeight),1.5,3.35);
      if(!extension?.mouse?.((e.clientX-p.x)*factor/.002,(e.clientY-p.y)*factor/.002))
        setView(yaw-(e.clientX-p.x)*factor,pitch-(e.clientY-p.y)*factor);
      p.x=e.clientX;p.y=e.clientY;
    });
    end(canvas,e=>{if(pad.look?.id===e.pointerId)pad.look=null});
    const stick=$('stick');
    function axes(e){
      const p=pad.stick;
      if(!p||e.pointerId!==p.id)return;
      const x=(e.clientX-p.x)/p.radius,y=(e.clientY-p.y)/p.radius,d=hypot(x,y);
      const norm=clamp((d-.1)/.74,0,1)/Math.max(.001,d);
      pad.x=x*norm;pad.z=-y*norm;
      pad.fast=d>(pad.fast?1:1.18);
      const length=p.radius/Math.max(1,d);
      $('thumb').style.transform='translate('+x*length+'px,'+y*length+'px)';
      stick.classList.toggle('engaged',pad.fast);
    }
    stick.onpointerdown=e=>{
      if(pad.stick||menu||e.button!==0)return;
      e.preventDefault();stick.setPointerCapture(e.pointerId);
      const box=stick.getBoundingClientRect();
      pad.stick={id:e.pointerId,x:box.left+box.width*.5,y:box.top+box.height*.5,radius:box.width*.4};
      axes(e);
    };
    stick.onpointermove=axes;
    end(stick,e=>{
      if(e.pointerId!==pad.stick?.id)return;
      pad.x=pad.z=0;pad.stick=null;pad.fast=false;
      $('thumb').style.transform='';stick.classList.remove('engaged');
    });
    for(const [id,key] of [['touch-jump','lift'],['touch-duck','low']]){
      const el=$(id);
      el.onpointerdown=e=>{
        if(menu||pad[key]!=null||e.button!==0)return;
        e.preventDefault();el.setPointerCapture(e.pointerId);
        pad[key]=e.pointerId;el.classList.add('held');
        if(key==='lift'&&!extension?.explore?.jumpWater?.())jump();
      };
      end(el,e=>{if(e.pointerId===pad[key]){pad[key]=null;el.classList.remove('held')}});
    }
    $('touch-pause').onclick=()=>openMenu('pause');
    $('touch-fly').onclick=toggleFly;
    $('touch-view').onclick=changeView;
    $('touch-photo').onclick=enterPhoto;
    $('touch-exit').onclick=leavePhoto;
    $('touch-grid').onclick=()=>{$('grid').hidden=!$('grid').hidden;$('touch-grid').classList.toggle('held',!$('grid').hidden)};
    $('touch-shot').onclick=shutter;
    $('touch-in').onclick=()=>focal(-7);$('touch-out').onclick=()=>focal(7);
    $('touch-screen').onclick=pauseFilm;
    $('touch-stand').onclick=()=>stand();
    $('focus').onclick=()=>canSit()?takeSeat():openMenu('map',nearest().p);
    window.addEventListener('resize',()=>{if(touch)releasePad()});
  }
  function bindInput() {
    canvas.addEventListener('pointerdown',e=>{
      if(menu||e.pointerType==='touch'||e.button!==0)return;
      audio.wake();looked=true;hint=Math.min(hint,2.5);extension?.press?.(true,e);
      if(!locked()){
        drag={x:e.clientX,y:e.clientY};lock();
      }
    });
    const releasePointer=e=>{
      if(e.pointerType!=='touch'&&(e.button===0||e.type==='pointercancel'))drag=null;
      extension?.press?.(false,e);
    };
    window.addEventListener('pointerup',releasePointer);
    window.addEventListener('pointercancel',releasePointer);
    document.addEventListener('pointerlockchange',()=>{
      if(locked()){looked=true;drag=null;if(menu)unlock()}
      else if(!menu&&looked) openMenu('pause');
    });
    document.addEventListener('mousemove',e=>{
      if(menu||(!locked()&&!drag))return;
      const dx=locked()?e.movementX:e.clientX-drag.x,dy=locked()?e.movementY:e.clientY-drag.y;
      if(drag){drag.x=e.clientX;drag.y=e.clientY}
      const factor=viewSpeed();
      if(!extension?.mouse?.(dx*sensitivity/11,dy*sensitivity/11))
        setView(yaw-dx*factor,pitch-dy*factor);
    });
    canvas.addEventListener('wheel',e=>{
      if(menu||!photo)return;
      e.preventDefault();focal(e.deltaY*.032);
    },{passive:false});
    window.addEventListener('keydown',e=>{
      const k=e.code;
      if(e.isComposing||e.altKey||e.metaKey)return;
      if(!e.repeat)audio.wake();
      if(extension?.key?.(e,menu)){
        if(e.target?.id!=='ex-code'||k==='Escape'||k==='Enter')e.preventDefault()
        return
      }
      if(k==='Escape'&&!e.repeat){
        e.preventDefault();
        if(menu)resume(false);
        else if(photo&&!locked())leavePhoto();
        else openMenu('pause');
        return;
      }
      if(menu){
        if(menu==='map'&&k==='KeyM'&&!e.repeat&&document.activeElement!==$('query'))resume(false);
        return;
      }
      if(e.ctrlKey&&!['ControlLeft','ControlRight','KeyW','KeyA','KeyS','KeyD','Space','KeyC'].includes(k))return;
      const known=['KeyW','KeyA','KeyS','KeyD','KeyC','ShiftLeft','ShiftRight','Space','ControlLeft','ControlRight',
        'KeyF','KeyM','KeyV','KeyG','KeyT','KeyN','KeyP','KeyH','KeyX','KeyJ','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
      if(!known.includes(k))return;
      if(screening&&!e.repeat){
        if(k==='Space'){
          e.preventDefault();pauseFilm();return;
        }
        if(['KeyW','KeyA','KeyS','KeyD','KeyV','KeyP','KeyG'].includes(k))stand();
      }
      e.preventDefault();keys.add(k);
      if(e.repeat)return;
      switch(k) {
        case 'Space':jump();break;
        case 'KeyM':openMenu('map');break;
        case 'KeyE':if(!photo)takeSeat();break;
        case 'KeyF':if(!photo)openMenu('map',nearest().p);break;
        case 'KeyV':changeView();break;
        case 'KeyG':toggleFly();break;
        case 'KeyT':toggleWeather(weather()===4?0:(weather()+1)%4);break;
        case 'KeyN':toggleTime();break;
        case 'KeyP':photo?leavePhoto():enterPhoto();break;
        case 'KeyH':hidden=!hidden;hud();break;
        case 'KeyX':if(photo)shutter();break;
        case 'KeyJ':if(photo)$('grid').hidden=!$('grid').hidden;break;
      }
    });
    window.addEventListener('keyup',e=>{keys.delete(e.code);extension?.keyUp?.(e.code)});
    window.addEventListener('blur',()=>{keys.clear();drag=null;releasePad();extension?.clearInput?.();save()});
    window.addEventListener('pagehide',()=>{if(screening)stand();save()});
    document.addEventListener('visibilitychange',()=>{if(screening)projection.suspend(!!menu||document.hidden);if(document.hidden){save();keys.clear();releasePad();extension?.clearInput?.()}});
  }
  function moveSegment(x,z) {
    const h=foot(x,z,player.y),py=Math.max(h,player.y),body=extension?.body;
    if(!Number.isFinite(h)||h>player.y+STEP||world.blocked(x,z,py,body?.radius??R,false,(body?.height??1.65)-.55*crouch))return false;
    if(extension?.blocksWalk?.(x,py,z,player,crouch))return false;
    if(blocksStep?.(x,z,Math.max(h,player.y),player))return false;
    player.x=x;player.z=z;
    // A short downward step can end inside a low seat or rail, even
    // with no horizontal movement. Keep the foot on top in that case.
    if(onFloor&&Math.abs(h-player.y)<=STEP&&
       (!body||h>=py||!world.blocked(x,z,h,body.radius,false,body.height-.55*crouch)))player.y=h;
    else if(h>player.y){player.y=h;vy=0;onFloor=true}
    return true;
  }
  // Check the heel at a broken edge, then resolve a swept foot against
  // the same obstacles as walking. A thin railing or a chair can have a
  // top higher than the floor the navigation system would report.
  const tip=new THREE.Vector3(),toe=new THREE.Vector3();
  const sole=Array.from({length:16},(_,j)=>[Math.cos(j*PI/8),Math.sin(j*PI/8)]);
  // A resting foot can keep a previously measured support point. Verify
  // the ray again so a cut or a moving object takes effect immediately.
  let solePoint=null;
  function down(x,z,from,to) {
    const world=extension.world;
    return world.cast(tip.set(x,from,z),toe.set(x,to,z),.001,'foot');
  }
  const upward=hit=>hit&&hit.normal.y>=.62&&!hit.meta?.natural&&hit.type!=='water';
  function descendingFloor(floor,drop,dt,travelled) {
    const {x,y,z}=player,body=extension.body,r=body.radius,height=body.height-.55*crouch;
    const bottom=Math.max(floor,y-drop);
    const blocked=level=>world.blocked(x,z,level,r,false,height);
    let top=floor;
    if(onFloor){
      if(solePoint&&solePoint.y===y&&hypot(x-solePoint.u,z-solePoint.v)<.00005&&!blocked(y)){
        const hit=down(solePoint.x,solePoint.z,y+.052,y-.036);
        if(upward(hit)&&Math.abs(hit.point.y-y)<.036)return y;
      }
      for(const [dx,dz]of sole){
        const level=foot(x+dx*(r-.009),z+dz*(r-.009),y);
        if(level<=y+.012&&level>=y-.018&&level>top)top=level;
      }
      if(top>=y-.018&&!blocked(top))return top;
    }
    solePoint=null;
    const collision=blocked(bottom);
    // Across a gap a toe can meet a neighbouring cap a few centimetres
    // above the heel. Allow a small step onto its upper face only while
    // the sole is still close to walking speed vertically.
    const lift=onFloor||vy> -1.36 ? .115 : .018;
    // Walking allows a 44 cm step. A thin coping on the structural
    // member can be a few centimetres higher, so begin the downward
    // surface test before the sole could already be inside it.
    if(!collision&&!blocked(bottom-.59))return floor;
    let band=bottom;
    if(collision&&!blocked(y)){
      // Recover only the admissible height. Check the visible surface
      // inside the sole separately before settling on a narrow support.
      let lo=bottom,hi=y;
      for(let i=0;i<12;i++){
        const mid=(lo+hi)*.5;
        if(blocked(mid))lo=mid;else hi=mid;
      }
      band=hi;
    }
    for(let i=-1;i<(collision?160:32);i++){
      if(i>=32&&top>=band)break;
      const d=i<0?0:(r-.009)*(1-Math.floor(i/32)*.2);
      const a=i*PI/16,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
      const hit=down(u,v,y+lift+.012,band-(collision?.036:.002));
      if(!upward(hit))continue;
      const level=hit.point.y-.001;
      if(level<band-(collision?.035:.0001)||level>y+lift)continue;
      const next=Math.max(band,level);
      if(next>top&&!blocked(next)){
        top=next;solePoint={x:u,y:top,z:v,u:x,v:z};
      }
    }
    if(top>=band&&(!collision||top>floor))return top;
    if(!collision)return floor;
    if(slideLanding(bottom,r,height,Math.max(0,dt-travelled/3.93))){
      const surface=foot(player.x,player.z,y);
      if(!world.blocked(player.x,player.z,Math.max(surface,y-drop),r,false,height)){
        // The lateral contact can expose a different, lower ledge.
        // Re-sweep the descent once at the new position before falling.
        return descendingFloor(surface,drop,0,0);
      }
      vy=0;return surface;
    }
    // With a low tread behind the heel and higher trim in front, the
    // capsule can stop on a vertical side, above any actual support.
    // Try the same tread used by a walking step, only within a shoe
    // radius. Require a clear rise and the ordinary descent speed limit.
    if(dt>0&&vy> -2.65&&!blocked(y)){
      let tread=Infinity;
      for(const [dx,dz]of sole){
        const u=x+dx*(r-.009),v=z+dz*(r-.009);
        const level=foot(u,v,y);
        if(level<y+.012||level>y+.235||level>=tread)continue;
        if(!blocked((y+level)*.5)&&!blocked(level))tread=level;
      }
      if(tread<Infinity)return tread;
    }
    return band;
  }
  // If the swept foot would run into a vertical face instead of a flat
  // top, resolve the contact along the nearest free direction. No
  // displacement step can exceed the horizontal walking substep, and a
  // clearance test is required for the whole body during the slide.
  function slideLanding(bottom,r,h,dt) {
    const {x,y,z}=player,angle=Math.atan2(vz,vx);
    const step=Math.min(.078,dt*3.93);
    if(step<.0001)return false;
    for(const seek of [.038,.075,.14,.225,.317,.415,.53,.68]){
      for(let n=0;n<16;n++){
        const a=angle+(n%2?-(n+1):n)*PI/16;
        const dx=Math.cos(a),dz=Math.sin(a);
        const X=x+dx*seek,Z=z+dz*seek;
        if(world.blocked(X,Z,bottom,r,false,h))continue;
        let free=true;
        const count=Math.ceil(seek/.066);
        for(let i=1;i<=count;i++){
          const u=x+dx*seek*i/count,v=z+dz*seek*i/count;
          if(world.blocked(u,v,y,r,false,h)||foot(u,v,y)>y+.015){free=false;break}
        }
        if(!free)continue;
        const d=Math.min(seek,step);
        if(!moveSegment(x+dx*d,z+dz*d))continue;
        const inward=vx*dx+vz*dz;
        if(inward<0){vx-=dx*inward;vz-=dz*inward}
        return true;
      }
    }
    return false;
  }

  function moveBody(dt) {
    const has=k=>keys.has(k);
    const fast=pad.fast||has('ShiftLeft')||has('ShiftRight');
    const low=pad.low!=null||has('KeyC')||has('ControlLeft')||has('ControlRight');
    const forward=pad.z+(+has('KeyW')-has('KeyS')),side=pad.x+(+has('KeyD')-has('KeyA'));
    const norm=Math.max(1,hypot(forward,side));
    const yawDelta=+has('ArrowLeft')-has('ArrowRight'),pitchDelta=+has('ArrowUp')-has('ArrowDown');
    if(photo)roll=clamp(roll+(+has('KeyQ')-has('KeyE'))*dt*.39,-.84,.84);
    setView(yaw+dt*yawDelta*1.65,pitch+dt*pitchDelta);
    const speed=flying?(photo?(fast?14:3.6):(fast?49:13.5)):(low?1.24:fast?5.9:2.18);
    const f=forward/norm*(flying?Math.cos(pitch):1),r=side/norm;
    const control=flying?7:onFloor?13:4.5;
    vx=damp(vx,speed*(r*Math.cos(yaw)-f*Math.sin(yaw)),control,dt);
    vz=damp(vz,speed*(-f*Math.cos(yaw)-r*Math.sin(yaw)),control,dt);
    if(flying){
      const up=+(pad.lift!=null||has('Space'))-(low?1:0);
      vertical=damp(vertical,speed*(up+forward/norm*Math.sin(pitch)),7,dt);
      player.x=clamp(player.x+vx*dt,x0+1,x1-1);player.z=clamp(player.z+vz*dt,z0+1,z1-1);
      const floor=ground(player.x,player.z,player.y);
      player.y=clamp(player.y+vertical*dt,(Number.isFinite(floor)?floor:0)-.8,640);
      return 0;
    }
    const x=player.x,z=player.z;
    // The escalator acts on the grounded body. Retain the ordinary
    // capsule and gravity solver, including walking against the belt.
    const ride=onFloor&&conveyors.find(b=>z<=b.from&&z>b.to&&Math.abs(x-b.x)<b.radius);
    const belt=ride?ride.speed:0;
    const steps=Math.max(1,Math.ceil(hypot(vx,vz-belt)*dt/.135));
    const dx=vx*dt/steps,dz=(vz-belt)*dt/steps;
    for(let i=0;i<steps;i++) {
      const sx=player.x,sz=player.z;
      if(!moveSegment(player.x+dx,player.z+dz)&&!world.slideRound(player,dx,dz,moveSegment)){
        if(dx!==0)moveSegment(player.x+dx,player.z);
        if(dz!==0)moveSegment(player.x,player.z+dz);
      }
      let y=foot(player.x,player.z,player.y);
      if(roofWalk&&player.y<=ground(player.x,player.z,player.y)+.3)roofWalk=false;
      vy-=12.9*dt/steps;
      if(vy>0&&extension){
        const limit=extension.world.ceiling(player.x,player.y,player.z)-(extension.body.height-.55*crouch);
        if(player.y+vy*dt/steps>=limit){player.y=Math.max(player.y,limit);vy=0}
      }
      if(extension&&vy<0&&y<player.y-.0001)y=descendingFloor(y,-vy*dt/steps,dt/steps,hypot(player.x-sx,player.z-sz));
      player.y+=vy*dt/steps;
      if(player.y<=y){player.y=y;vy=0;onFloor=true}else onFloor=false;
    }
    const carried=ride&&player.z<z?Math.min(z-player.z,belt*dt):0;
    const travelled=hypot(player.x-x,player.z-z+carried),actual=travelled/Math.max(dt,.00001);
    const holdLow=!low&&extension&&crouch>.12&&extension.world.ceiling(player.x,player.y,player.z)<player.y+extension.body.height;
    crouch=damp(crouch,+(low||holdLow),11,dt);
    weight=damp(weight,onFloor?Math.min(actual/2.5,1):0,13,dt);
    phase+=travelled*(fast?2.3:3.53);
    // Drive the gait from collision-resolved displacement. The camera
    // remains free to orbit while the body turns onto its path.
    actorClock+=dt;
    const moving=actual>.28,angle=moving?Math.atan2(x-player.x,z-player.z):yaw;
    if(heading===null||!dt)heading=angle;
    travel.angle=angle;travel.distance=travelled;travel.moving=moving
    const turn=angle-heading;
    heading+=damp(0,Math.atan2(Math.sin(turn),Math.cos(turn)),moving?14:7,dt);
    strideBlend=damp(strideBlend,Math.min(actual/(low?1.14:1.81),1),17,dt);
    runBlend=damp(runBlend,!low?clamp((actual-2.27)/2.35,0,1):0,15,dt);
    leap=damp(leap,!onFloor?1:0,onFloor?22:15,dt);
    gait+=travelled*2*PI/(1.342+1.408*runBlend-.412*crouch);
    stale+=dt;
    if(!Number.isFinite(player.x+player.y+player.z)||player.y< -24||player.y>500) {
      const p=lastSafe||fallback;teleport(p.x,p.z,p);toast('已返回安全位置');return 0;
    }
    if(hypot(player.x-stuckX,player.z-stuckZ)>.42||!(forward||side)){
      blockedFor=0;stuckX=player.x;stuckZ=player.z;
    } else blockedFor+=dt;
    // A falling capsule legitimately spans two storeys. Test recovery
    // only on a supported step. The finite/world bounds guard stays live.
    if(stale>.55&&onFloor) {
      stale=0;
      const stuck=world.blocked(player.x,player.z,player.y,(extension?.body.radius??R)-.024,false,(extension?.body.height??1.65)-.55*crouch);
      if(stuck||blockedFor>2.5){
        let escaped=false;
        for(let k=0;k<12&&!stuck;k++){
          const u=player.x+.39*Math.cos(k*PI/6),v=player.z+.39*Math.sin(k*PI/6);
          if(!world.blocked(u,v,player.y)&&Math.abs(foot(u,v,player.y)-player.y)<STEP){escaped=true;break}
        }
        if(!escaped){
          const p=(lastSafe&&distance(lastSafe,player)>1)?lastSafe:(tracked||fallback);
          teleport(p.x,p.z,p);toast('已回到可通行区域');
        }
        blockedFor=0;
      }else if(onFloor&&(!lastSafe||distance(lastSafe,player)>3.8))lastSafe=player.clone();
      if(onFloor&&world.roadAt(player.x,player.z)&&(!tracked||distance(tracked,player)>6))tracked=player.clone();
    }
    return actual;
  }
  function placeCamera(dt){
    if(screening){
      avatar.root.visible=false;
      const turn=+keys.has('ArrowLeft')-keys.has('ArrowRight'),tilt=+keys.has('ArrowUp')-keys.has('ArrowDown');
      setView(...projection.sit(camera,yaw+turn*dt*1.45,pitch+tilt*dt));
      return;
    }
    const eyeTarget=1.7-crouch*.58;
    eyeHeight=dt?damp(eyeHeight,eyeTarget,16,dt):eyeTarget;
    const bob=flying?0:Math.sin(phase*2)*.018*weight;
    nearCam.set(player.x,player.y+eyeHeight+bob,player.z);
    camera.position.copy(nearCam);
    avatar.root.visible=third&&!flying&&!photo;
    // On dismount the underlying first-person rig must also return to the
    // feet before blending out, even though this camera hides it.
    if(avatar.root.visible||extension?.equipment?.active||extension?.passage?.inward===false){
      const running=pad.fast||keys.has('ShiftLeft')||keys.has('ShiftRight');
      const lift=onFloor?(shoeLevel?.(player.x,player.z,player.y)??(player.y<.05&&world.roadAt(player.x,player.z) ? .029 : 0)):0;
      travel.view=yaw;travel.aim=!!(extension?.inHand||extension?.equipment?.active)
      avatar.update(player,heading??yaw,pitch,gait,strideBlend,crouch,!onFloor,running,lift,actorClock,{run:runBlend,jump:leap,travel});
    }
    if(avatar.root.visible){
      goalCam.set(.57,.29,3.88).applyQuaternion(camera.quaternion);
      let scale=1;
      for(let k=1;k<=28;k++){
        const t=k/28,x=nearCam.x+goalCam.x*t,y=nearCam.y+goalCam.y*t,z=nearCam.z+goalCam.z*t;
        // The chase samples describe the camera at eye level. Use the same
        // 18 cm clearance as the indoor probe. A full body here would also
        // test the lintel far above the lens. cameraEnd sweeps the lens below.
        if(world.blocked(x,z,y,.21,true,.18)||world.ground(x,z,y)>y-.17){scale=(k-1)/28;break}
      }
      if(extension){
        const length=goalCam.length();
        scale=Math.min(scale,extension.world.cameraEnd(nearCam,camera.position.copy(nearCam).add(goalCam),.16)/length);
        camera.position.copy(nearCam);
        arm=dt?Math.min(scale,damp(arm,scale,7.5,dt)):scale;scale=arm;
      }
      if(scale<.19)avatar.root.visible=false;
      else camera.position.addScaledVector(goalCam,scale);
    }
  }
  function update(delta) {
    const dt=clamp(Number.isFinite(delta)?delta:0,0,.1);
    frame++;
    if(toaster>0&&(toaster-=dt)<=0)$('message').hidden=true;
    if(menu){audio.update(dt,player,0,false,weather(),night(),true,gait,flying,crouch);return}
    if(extension?.drive?.(dt,{keys,pad,hidden})){
      audio.update(dt,player,0,false,weather(),night(),false,gait,true,0);
      if(extension?.explore?.active){
        if(hint>0&&(hint-=dt)<=0)$('hint').hidden=true;
        if((statusTimer-=dt)<=0){statusTimer=.22;updateStatus()}
        if((radarTimer-=dt)<=0&&!hidden){radarTimer=.13;atlas.draw($('mini'),true,player,yaw,null,null,places)}
      }
      if((saveTimer+=dt)>6){saveTimer=0;save()}
      return;
    }
    const speed=screening?0:moveBody(dt);
    placeCamera(dt);
    extension?.walkFrame?.(dt);
    if(hint>0&&(hint-=dt)<=0)$('hint').hidden=true;
    audio.update(dt,player,speed,!flying&&onFloor,weather(),night(),!!screening,gait,flying,crouch);
    if(screening)return;
    routeCooldown-=dt;
    if((statusTimer-=dt)<=0){statusTimer=.18;updateStatus();updateRoute()}
    if((radarTimer-=dt)<=0&&!photo&&!hidden){
      radarTimer=.094;
      atlas.draw($('mini'),true,player,yaw,routeData?.remaining,routeData?.target,places);
    }
    if((saveTimer+=dt)>6){saveTimer=0;save()}
  }
  bindUI();bindPad();bindInput();
  if(!(Number.isFinite(saved.x+saved.z)&&teleport(saved.x,saved.z,saved)))returnHome();
  refreshSettings();hud();update(0);
  return {
    world,toast,openMenu,resume,resetMotion,clearFooting(){solePoint=null},stopRoute,toggleFly,changeView,save,stand,leavePhoto,
    installRoute,
    install(value){
      extension=value;
      if(Number.isFinite(saved.x+saved.y+saved.z)&&world.inside?.at(saved.x,saved.y+.41,saved.z))
        teleport(saved.x,saved.z,saved);
    },
    invalidateNav(){
      solePoint=null;
      // The roaming camera has its own position. A wall restored during
      // a photograph can enclose the point where the walk would resume.
      // Revalidate the saved walk position without moving a flying camera.
      if(flying&&extension&&!extension.aircraft.active){
        const p=photo&&oldCamera&&!oldCamera.flying?oldCamera.player:lastSafe;
        const {radius,height}=extension.body;
        if(p&&world.blocked(p.x,p.z,p.y,radius,false,height)){
          const q=world.safe(p.x,p.z,p.y,height);
          if(q){p.copy(q);lastSafe=p.clone();save()}
        }
      }
      navigation=null;routeCooldown=0;
      const target=routeData?.target;
      if(!target)return;
      stopRoute();
      const job=routeAttempt;
      // Do not mark a removed floor or a restored wall as walkable even
      // for a single frame. Repeated impacts share the last pending request.
      setTimeout(()=>{
        if(job!==routeAttempt||flying||screening)return;
        const fresh=route(player,target);
        if(fresh)installRoute(fresh,target);
        else toast('通道已改变，当前路线暂不可用',3.1);
      },90);
    },
    get roofWalk(){return roofWalk},get hidden(){return hidden},get volume(){return volume},
    setThird(v){third=!!v;hud();updateStatus()},get menu(){return menu},
    get crouch(){return crouch},get grounded(){return onFloor},
    player,avatar,teleport,update,places,destinations,route,blocked:world.blocked,setView,prepareSound:audio.prepare,audioBus:audio.bus,soundAt:field?.read,soundStatus:field?.status,
    get screening(){return !!screening},get canSit(){return !!canSit()},get paused(){return !!menu},get flying(){return flying},get third(){return third},
    get photo(){return photo},get yaw(){return yaw},get pitch(){return pitch},
    get path(){return routeData?.path||null},
  };
}

