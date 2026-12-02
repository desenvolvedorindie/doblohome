import fs from 'fs';

const content = fs.readFileSync('public/assets/doblo.obj', 'utf-8');
const lines = content.split('\n');

let pts: { x: number; y: number; z: number }[] = [];
for (const line of lines) {
  if (line.startsWith('v ')) {
    const parts = line.trim().split(/\s+/);
    const x = (parseFloat(parts[1]) - 11424.40) * 0.001;
    const y = (parseFloat(parts[3]) - 2.75) * 0.001;
    const z = -(parseFloat(parts[2]) - (-343.13)) * 0.001;

    // Check near x = 0.55 (±0.05) and z between -1.95 and -0.20
    if (Math.abs(Math.abs(x) - 0.55) < 0.05 && z >= -1.95 && z <= -0.20 && y > 1.4) {
      pts.push({ x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3) });
    }
  }
}

pts.sort((a, b) => b.y - a.y);
console.log('Found points near |x|=0.55 on roof:', pts.length);
if (pts.length > 0) {
  console.log('Max Y near |x|=0.55:', Math.max(...pts.map(p => p.y)));
  console.log('Min Y near |x|=0.55:', Math.min(...pts.map(p => p.y)));
  console.log('Sample top points:', pts.slice(0, 10));
}
