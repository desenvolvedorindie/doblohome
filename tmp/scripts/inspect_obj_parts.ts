import fs from 'fs';

const content = fs.readFileSync('public/assets/doblo.obj', 'utf-8');
const lines = content.split('\n');

const objects = new Set<string>();
const groups = new Set<string>();
const materials = new Set<string>();

for (const line of lines) {
  if (line.startsWith('o ')) objects.add(line.trim());
  if (line.startsWith('g ')) groups.add(line.trim());
  if (line.startsWith('usemtl ')) materials.add(line.trim());
}

console.log('Objects:', Array.from(objects));
console.log('Groups:', Array.from(groups).slice(0, 20));
console.log('Materials:', Array.from(materials));
