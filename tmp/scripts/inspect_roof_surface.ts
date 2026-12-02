import fs from 'fs';

const content = fs.readFileSync('public/assets/doblo.obj', 'utf-8');
const lines = content.split('\n');

let roofVertices: any[] = [];
for (const line of lines) {
  if (line.startsWith('v ')) {
    const parts = line.trim().split(/\s+/);
    const x = (parseFloat(parts[1]) - 11424.40) * 0.001;
    const y = (parseFloat(parts[3]) - 2.75) * 0.001;
    const z = -(parseFloat(parts[2]) - (-343.13)) * 0.001;

    if (y > 1.70 && y < 1.95 && Math.abs(x) > 0.40) {
      roofVertices.push({ x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3) });
    }
  }
}

console.log('Roof vertices (y 1.70-1.95, |x| > 0.40):', roofVertices.length);
let maxY = Math.max(...roofVertices.map(v => v.y));
let maxX = Math.max(...roofVertices.map(v => Math.abs(v.x)));
console.log('Max Y:', maxY, 'Max |X|:', maxX);

// Vertices near z = 0.9 and z = -0.1
const nearZ09 = roofVertices.filter(v => Math.abs(v.z - 0.9) < 0.1);
const nearZ01 = roofVertices.filter(v => Math.abs(v.z - (-0.1)) < 0.1);
console.log('Near z=0.9 count:', nearZ09.length, 'sample:', nearZ09.slice(0, 5));
console.log('Near z=-0.1 count:', nearZ01.length, 'sample:', nearZ01.slice(0, 5));
