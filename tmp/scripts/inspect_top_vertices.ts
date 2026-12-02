import fs from 'fs';

const content = fs.readFileSync('public/assets/doblo.obj', 'utf-8');
const lines = content.split('\n');

let topVertices: any[] = [];
for (const line of lines) {
  if (line.startsWith('v ')) {
    const parts = line.trim().split(/\s+/);
    const x = (parseFloat(parts[1]) - 11424.40) * 0.001;
    const y = (parseFloat(parts[3]) - 2.75) * 0.001;
    const z = -(parseFloat(parts[2]) - (-343.13)) * 0.001;

    if (y > 1.95) {
      topVertices.push({ x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3) });
    }
  }
}

console.log('Total vertices with y > 1.95:', topVertices.length);
topVertices.sort((a, b) => b.y - a.y);
console.log('Highest 10 vertices:', topVertices.slice(0, 10));

// Find x extent at y > 1.90
const y190 = topVertices.filter(v => v.y > 1.90);
const xVals = y190.map(v => Math.abs(v.x));
console.log('Max abs(x) at y > 1.90:', Math.max(...xVals));
console.log('Min abs(x) at y > 1.90:', Math.min(...xVals));
