import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import * as fs from 'fs';

const objPath = fs.existsSync('assets/doblo.obj') ? 'assets/doblo.obj' : 'public/assets/doblo.obj';
const objText = fs.readFileSync(objPath, 'utf8');
const loader = new OBJLoader();
const obj = loader.parse(objText);

const scale = 0.001;
const offsetX = 11424.40;
const offsetY = -343.13;
const offsetZ = 2.75;

const overallBox = new THREE.Box3();
const rearUnderPts: THREE.Vector3[] = [];

obj.traverse((child: any) => {
  if (child.isMesh && child.geometry) {
    const pos = child.geometry.attributes.position;
    if (pos) {
      for (let i = 0; i < pos.count; i++) {
        const x_sk = pos.getX(i);
        const y_sk = pos.getY(i);
        const z_sk = pos.getZ(i);
        const x = (x_sk - offsetX) * scale;
        const y = (z_sk - offsetZ) * scale;
        const z = -(y_sk - offsetY) * scale;
        pos.setXYZ(i, x, y, z);
        overallBox.expandByPoint(new THREE.Vector3(x, y, z));
        if (z < -1.1 && Math.abs(x) < 0.55 && y < 0.7) {
          rearUnderPts.push(new THREE.Vector3(x, y, z));
        }
      }
      pos.needsUpdate = true;
      child.geometry.computeBoundingBox();
    }
    const name = child.name.toLowerCase();
    const bb = child.geometry.boundingBox;
    if (bb && /wheel|roda|pneu|tire|bumper|para|floor|assoalho|step|spare/i.test(name)) {
      console.log(`Mesh: ${child.name} | X:[${bb.min.x.toFixed(3)}, ${bb.max.x.toFixed(3)}] Y:[${bb.min.y.toFixed(3)}, ${bb.max.y.toFixed(3)}] Z:[${bb.min.z.toFixed(3)}, ${bb.max.z.toFixed(3)}]`);
    }
  }
});

console.log('Overall BB:', {
  x: [overallBox.min.x.toFixed(3), overallBox.max.x.toFixed(3)],
  y: [overallBox.min.y.toFixed(3), overallBox.max.y.toFixed(3)],
  z: [overallBox.min.z.toFixed(3), overallBox.max.z.toFixed(3)],
});

if (rearUnderPts.length > 0) {
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const p of rearUnderPts) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  console.log(`Rear underbody (z < -1.1, |x| < 0.55, y < 0.7): ${rearUnderPts.length} pts, Y:[${minY.toFixed(3)}, ${maxY.toFixed(3)}], Z:[${minZ.toFixed(3)}, ${maxZ.toFixed(3)}]`);
}
