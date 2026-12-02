import fs from 'fs';

// Read first few lines of assets/doblo.obj or search for high Y vertices
const content = fs.readFileSync('public/assets/doblo.obj', 'utf-8');
const lines = content.split('\n');
console.log('Total lines in doblo.obj:', lines.length);

// Let's find vertices with max/min coords after conversion:
// In DobloModel.ts:
// const scale = 0.001;
// const offsetX = 11424.40;
// const offsetY = -343.13;
// const offsetZ = 2.75;
// x_final = (x_sk - offsetX) * scale
// y_final = (z_sk - offsetZ) * scale
// z_final = -(y_sk - offsetY) * scale

let maxY = -Infinity;
let minY = Infinity;
let roofVertices: any[] = [];

for (const line of lines) {
  if (line.startsWith('v ')) {
    const parts = line.trim().split(/\s+/);
    const x_sk = parseFloat(parts[1]);
    const y_sk = parseFloat(parts[2]);
    const z_sk = parseFloat(parts[3]);

    const x = (x_sk - 11424.40) * 0.001;
    const y = (z_sk - 2.75) * 0.001;
    const z = -(y_sk - (-343.13)) * 0.001;

    if (y > maxY) maxY = y;
    if (y < minY) minY = y;

    // Look for points near roof rails (around x = ±0.6 to ±0.8, y > 1.8)
    if (y > 1.90 && Math.abs(x) > 0.60 && Math.abs(x) < 0.85 && (Math.abs(z - 0.9) < 0.2 || Math.abs(z - (-0.1)) < 0.2)) {
      roofVertices.push({ x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3) });
    }
  }
}

console.log('doblo.obj Y range:', minY.toFixed(3), 'to', maxY.toFixed(3));
console.log('Sample roof rail vertices near sapatas (count:', roofVertices.length, '):');
console.log(roofVertices.slice(0, 10));
