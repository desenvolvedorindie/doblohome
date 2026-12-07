import fs from 'fs';

const buf = fs.readFileSync('public/assets/pop110es/Pop110iES.glb');
const magic = buf.toString('utf8', 0, 4);
const version = buf.readUInt32LE(4);
const jsonLen = buf.readUInt32LE(12);
const jsonStr = buf.toString('utf8', 20, 20 + jsonLen);
const gltf = JSON.parse(jsonStr);

console.log({ magic, version, nodes: gltf.nodes?.length, meshes: gltf.meshes?.length, images: gltf.images?.length });

// Print node names and root transforms
(gltf.nodes || []).slice(0, 40).forEach((n, i) => {
  if (n.name || n.rotation || n.scale || n.translation) {
    console.log(`node[${i}]:`, n.name, { t: n.translation, r: n.rotation, s: n.scale, mesh: n.mesh });
  }
});

// Compute overall min/max from position accessors
let min = [Infinity, Infinity, Infinity];
let max = [-Infinity, -Infinity, -Infinity];
for (const mesh of gltf.meshes || []) {
  for (const prim of mesh.primitives || []) {
    const accIdx = prim.attributes?.POSITION;
    if (accIdx === undefined) continue;
    const acc = gltf.accessors[accIdx];
    if (acc?.min && acc?.max) {
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], acc.min[k]);
        max[k] = Math.max(max[k], acc.max[k]);
      }
    }
  }
}
console.log('Raw accessor min:', min.map((v) => +v.toFixed(4)));
console.log('Raw accessor max:', max.map((v) => +v.toFixed(4)));
console.log('Raw accessor size:', max.map((v, k) => +(v - min[k]).toFixed(4)));
