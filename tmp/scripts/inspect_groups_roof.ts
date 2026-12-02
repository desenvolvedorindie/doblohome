import fs from 'fs';

const content = fs.readFileSync('public/assets/doblo.obj', 'utf-8');
const lines = content.split('\n');

let curGroup = '';
const groupStats: { [name: string]: { count: number; maxY: number; minY: number; maxZ: number; minZ: number; maxX: number } } = {};

for (const line of lines) {
  if (line.startsWith('g ')) {
    curGroup = line.trim();
    if (!groupStats[curGroup]) {
      groupStats[curGroup] = { count: 0, maxY: -Infinity, minY: Infinity, maxZ: -Infinity, minZ: Infinity, maxX: 0 };
    }
  } else if (line.startsWith('v ')) {
    const parts = line.trim().split(/\s+/);
    const x = (parseFloat(parts[1]) - 11424.40) * 0.001;
    const y = (parseFloat(parts[3]) - 2.75) * 0.001;
    const z = -(parseFloat(parts[2]) - (-343.13)) * 0.001;

    if (curGroup && groupStats[curGroup]) {
      const g = groupStats[curGroup];
      g.count++;
      if (y > g.maxY) g.maxY = y;
      if (y < g.minY) g.minY = y;
      if (z > g.maxZ) g.maxZ = z;
      if (z < g.minZ) g.minZ = z;
      if (Math.abs(x) > g.maxX) g.maxX = Math.abs(x);
    }
  }
}

for (const [k, v] of Object.entries(groupStats)) {
  if (v.maxY > 1.70) {
    console.log(k, 'maxY:', v.maxY.toFixed(3), 'minY:', v.minY.toFixed(3), 'maxX:', v.maxX.toFixed(3), 'zRange:', v.minZ.toFixed(2), 'to', v.maxZ.toFixed(2));
  }
}
