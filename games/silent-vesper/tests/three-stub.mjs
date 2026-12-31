// Minimal dependency-free stand-in for three.js so pure logic modules can be
// unit-tested in Node without WebGL or a browser.
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  normalize() { const n = Math.hypot(this.x,this.y,this.z) || 1; return this.set(this.x/n,this.y/n,this.z/n); }
}
export const MathUtils = {
  degToRad: (d) => d * Math.PI / 180,
  radToDeg: (r) => r * 180 / Math.PI,
};
export default { Vector3, MathUtils };
export class MeshStandardMaterial { constructor(options){Object.assign(this,options)} }
