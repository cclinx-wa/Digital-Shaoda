// Adapted from PeterZh6/cuhk-campus-3d/src/scene/lamps.ts. See CUHK-LICENSE.txt
/**
 * Street-lamp glows: warm additive points sampled along roads and footpaths,
 * faded in at night. One draw call.
 */
import * as THREE from "./three.module.js";

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255,196,120,0.9)");
  g.addColorStop(0.35, "rgba(255,170,90,0.35)");
  g.addColorStop(1, "rgba(255,150,70,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class Lamps {
    
  constructor(positions) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    this.mat = new THREE.PointsMaterial({
      size: 4.5,
      map: glowTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.visible = false;
    this.points.name = "lamps";
  }

  setNight(nightFactor) {
    this.mat.opacity = nightFactor * 0.85;
    this.points.visible = nightFactor > 0.02;
  }
}

